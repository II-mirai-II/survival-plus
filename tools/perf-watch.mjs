#!/usr/bin/env node
/**
 * Acompanha uma sessão de jogo e aponta o que está roubando FPS (Windows).
 *
 *   node tools/perf-watch.mjs              15 minutos (terminal de ADMINISTRADOR, por causa do PresentMon)
 *   node tools/perf-watch.mjs --min=5      outra duração
 *   node tools/perf-watch.mjs --sem-fps    sem o PresentMon (não precisa de administrador; não mede FPS)
 *   node tools/perf-watch.mjs --pid=1234   usa esse processo do jogo em vez de procurar
 *   node tools/perf-watch.mjs --analisar=.cache/perf/<pasta>   só refaz o relatório de uma captura já feita
 *
 * Abra o jogo pelo launcher (antes ou depois de rodar o script) e jogue normalmente. Durante a captura:
 *   m + Enter          marca o momento ("travou aqui"); dá para escrever um texto depois do m
 *   q + Enter          encerra antes do tempo
 *
 * O que é coletado, em paralelo:
 *   JFR (Java Flight Recorder, via jcmd)      amostras de CPU de cada thread, alocação de memória e pausas do GC
 *   PresentMon (fixado e conferido por hash)  tempo de cada quadro (FPS, 1% low, engasgos)
 *   nvidia-smi                                 uso da GPU, VRAM, clock e temperatura a cada 2 s
 *   PowerShell                                 CPU e RAM do processo do jogo a cada 2 s
 *   logs/latest.log                            linhas novas durante a captura
 *
 * Tudo fica em .cache/perf/<data>/: relatorio.md mais os arquivos brutos (gravacao.jfr, quadros.csv, ...).
 * Só precisa do Node e de um JDK no PATH (jcmd e jfr); sem dependências.
 */
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, statSync, closeSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, basename } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { download } from './lib/java.mjs'
import { readJarInfo } from './lib/modinfo.mjs'
import { openZip } from './lib/zip.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache')
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=')
const MINUTES = Number(arg('min') ?? 15)
const NO_FPS = process.argv.includes('--sem-fps')
const PID_ARG = arg('pid') ? Number(arg('pid')) : null
const ANALYZE_ONLY = arg('analisar')

const PRESENTMON = {
  version: '2.6.0',
  url: 'https://github.com/GameTechDev/PresentMon/releases/download/v2.6.0/PresentMon-2.6.0-x64.exe',
  sha256: 'b2a706bc6ad475749e3b7e3409263aa1e6906d45bdcf993f6dbc0f660188f1af'
}
/** Quadro acima disso conta como engasgo. */
const STUTTER_MS = 50
const BIG_STUTTER_MS = 100
/** Quadro acima disso é tela de carregamento ou janela minimizada: fica fora das estatísticas. */
const IGNORE_FRAME_MS = 3000

if (process.platform !== 'win32') {
  console.error('Este script é para Windows (PresentMon, nvidia-smi e PowerShell).')
  process.exit(1)
}

/* ------------------------------------------------------------------ utilidades */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ps = (script) => {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `[Console]::OutputEncoding = [Text.Encoding]::UTF8; ${script}`], { encoding: 'utf8', windowsHide: true })
  return (r.stdout ?? '').trim()
}
const fmt = (n, d = 1) => (n == null || Number.isNaN(n) ? '—' : Number(n).toFixed(d))
const pct = (part, total) => (total ? (100 * part) / total : 0)
const quantile = (sorted, q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : null)
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null)
const stamp = () => {
  const d = new Date()
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}`
}
const clock = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour12: false })

/** Data e hora locais "2026-12-12 14:03:22.123..." ou "2026/12/12 14:03:22.123" → ms. */
function parseLocalDateTime(s) {
  const m = /(\d{4})[-/](\d\d)[-/](\d\d)[ T](\d\d):(\d\d):(\d\d)(?:\.(\d+))?/.exec(s)
  if (!m) return null
  const frac = m[7] ? Number(`0.${m[7]}`) * 1000 : 0
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() + frac
}

/**
 * Relógios de ferramentas diferentes podem sair em UTC ou no fuso local. Se a primeira marca de tempo cair
 * longe do instante em que a coleta começou, corrige pelo múltiplo de 15 min mais próximo (fuso horário).
 */
function zoneFix(firstMs, expectedMs) {
  const diff = firstMs - expectedMs
  if (Math.abs(diff) < 10 * 60_000) return 0
  return -Math.round(diff / (15 * 60_000)) * 15 * 60_000
}

function isAdmin() {
  return ps('([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)') === 'True'
}

/** Sem custo (não abre PowerShell): o próprio jogo está sendo medido. */
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return e.code === 'EPERM'
  }
}

function which(exe) {
  const r = spawnSync('where.exe', [exe], { encoding: 'utf8', windowsHide: true })
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null
}

/* ------------------------------------------------------------------ preparação */

async function ensurePresentMon() {
  const dir = join(CACHE, 'tools')
  const exe = join(dir, `PresentMon-${PRESENTMON.version}-x64.exe`)
  const ok = () => existsSync(exe) && createHash('sha256').update(readFileSync(exe)).digest('hex') === PRESENTMON.sha256
  if (ok()) return exe
  mkdirSync(dir, { recursive: true })
  console.log(`Baixando PresentMon ${PRESENTMON.version}...`)
  await download(PRESENTMON.url, exe)
  if (!ok()) throw new Error(`PresentMon baixado não confere com o SHA-256 fixado (${PRESENTMON.sha256}). Apague ${exe} e tente de novo.`)
  return exe
}

/**
 * Argumentos do processo. O Mirai Launcher (e o test-client) passam tudo por um @argfile quando a linha de comando
 * fica longa: um argumento por linha, entre aspas, com \\ e \" escapados, na code page ANSI do Windows.
 */
function processArgs(cmdLine) {
  const tokens = [...cmdLine.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2])
  const out = []
  for (const tok of tokens) {
    if (tok.startsWith('@') && existsSync(tok.slice(1))) {
      const buf = readFileSync(tok.slice(1))
      let text = buf.toString('utf8')
      if (text.includes('\uFFFD')) text = buf.toString('latin1')
      for (const line of text.split(/\r?\n/)) {
        const l = line.trim()
        if (!l) continue
        out.push(l.startsWith('"') && l.endsWith('"') ? l.slice(1, -1).replace(/\\(.)/g, '$1') : l)
      }
    } else out.push(tok)
  }
  return out
}

/** Processos java/javaw que parecem o Minecraft (têm --gameDir). Prefere os abertos pelo Mirai Launcher. */
function findGames() {
  const out = ps(`Get-CimInstance Win32_Process -Filter "Name='javaw.exe' or Name='java.exe'" | Select-Object ProcessId,ExecutablePath,CommandLine | ConvertTo-Json -Compress`)
  if (!out) return []
  const games = []
  for (const p of [].concat(JSON.parse(out))) {
    if (!p.CommandLine) continue
    const args = processArgs(p.CommandLine)
    const i = args.indexOf('--gameDir')
    if (i < 0) continue
    const all = args.join(' ')
    games.push({
      pid: p.ProcessId,
      java: p.ExecutablePath,
      gameDir: args[i + 1] ?? null,
      xmx: /-Xmx(\d+[mMgG])/.exec(all)?.[1] ?? null,
      mirai: /MiraiLauncher|mirai-launcher/i.test(all + p.CommandLine)
    })
  }
  return games.sort((a, b) => Number(b.mirai) - Number(a.mirai))
}

async function waitForGame() {
  let warned = false
  for (;;) {
    const games = findGames()
    const g = PID_ARG ? games.find((x) => x.pid === PID_ARG) : games[0]
    if (g) return g
    if (PID_ARG && !warned) console.log(`Processo ${PID_ARG} não encontrado (ou não é o Minecraft). Esperando...`)
    else if (!warned) console.log('Esperando o Minecraft abrir (abra pelo launcher)...')
    warned = true
    await sleep(3000)
  }
}

/** jcmd/jfr: primeiro os do próprio Java do jogo (se for um JDK), depois os do PATH. */
function jdkTool(name, gameJava) {
  const local = gameJava ? join(dirname(gameJava), `${name}.exe`) : null
  if (local && existsSync(local)) return local
  return which(name)
}

/* ------------------------------------------------------------------ captura */

async function capture() {
  const admin = isAdmin()
  if (!NO_FPS && !admin) {
    console.error('O PresentMon precisa de um terminal de ADMINISTRADOR (Windows Terminal → botão direito → Executar como administrador).')
    console.error('Para capturar sem FPS (só CPU por mod, GC e GPU), rode com --sem-fps.')
    process.exit(1)
  }
  const presentmon = NO_FPS ? null : await ensurePresentMon()

  const game = await waitForGame()
  const jcmd = jdkTool('jcmd', game.java)
  const outDir = join(CACHE, 'perf', stamp())
  mkdirSync(outDir, { recursive: true })
  console.log(`Jogo: PID ${game.pid}${game.mirai ? ' (Mirai Launcher)' : ''}, -Xmx${game.xmx ?? '?'}`)
  console.log(`Pasta do jogo: ${game.gameDir ?? '?'}`)
  console.log(`Gravando em: ${outDir}`)

  const seconds = Math.round(MINUTES * 60)
  const meta = { game, minutes: MINUTES, startMs: Date.now(), markers: [], tools: {} }
  const children = []
  const logStart = (() => {
    const p = game.gameDir && join(game.gameDir, 'logs', 'latest.log')
    return p && existsSync(p) ? { path: p, size: statSync(p).size } : null
  })()

  // JFR
  const jfrFile = join(outDir, 'gravacao.jfr')
  if (jcmd) {
    const r = spawnSync(jcmd, [String(game.pid), 'JFR.start', 'name=miraiperf', 'settings=profile', `duration=${seconds + 5}s`, `filename=${jfrFile}`], { encoding: 'utf8', windowsHide: true })
    meta.tools.jfr = r.status === 0 && /Started recording/i.test(r.stdout)
    meta.jfrStartMs = Date.now()
    if (!meta.tools.jfr) console.log(`AVISO: JFR não começou (segue sem CPU por mod):\n${(r.stdout + r.stderr).trim()}`)
  } else console.log('AVISO: jcmd não encontrado (instale um JDK 21+ e ponha no PATH). Segue sem JFR.')

  // PresentMon
  if (presentmon) {
    const csv = join(outDir, 'quadros.csv')
    meta.pmStartMs = Date.now()
    const pm = spawn(presentmon, ['--process_id', String(game.pid), '--output_file', csv, '--v2_metrics', '--date_time', '--no_console_stats', '--timed', String(seconds), '--terminate_after_timed', '--session_name', 'MiraiPerf', '--stop_existing_session'], { windowsHide: true })
    let err = ''
    pm.stderr.on('data', (d) => (err += d))
    pm.on('exit', (code) => code && console.log(`AVISO: PresentMon saiu com código ${code}. ${err.trim()}`))
    children.push(pm)
    meta.tools.presentmon = true
  }

  // nvidia-smi
  const smi = which('nvidia-smi')
  if (smi) {
    const out = createWriteStream(join(outDir, 'gpu.csv'))
    const p = spawn(smi, ['--query-gpu=timestamp,name,utilization.gpu,memory.used,memory.total,clocks.gr,temperature.gpu,power.draw', '--format=csv,noheader,nounits', '-lms', '2000'], { windowsHide: true })
    p.stdout.pipe(out)
    children.push(p)
    meta.tools.gpu = true
  }

  // CPU e RAM do processo
  {
    const out = createWriteStream(join(outDir, 'processo.csv'))
    const script = `$c=[Environment]::ProcessorCount; while($true){ $p=Get-Process -Id ${game.pid} -ErrorAction SilentlyContinue; if(-not $p){break}; $l=(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average; [string]::Format([Globalization.CultureInfo]::InvariantCulture, "{0},{1},{2},{3},{4},{5}", [DateTimeOffset]::Now.ToUnixTimeMilliseconds(),$p.TotalProcessorTime.TotalMilliseconds,$p.WorkingSet64,$p.PrivateMemorySize64,$l,$c); Start-Sleep -Milliseconds 2000 }`
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true })
    p.stdout.pipe(out)
    children.push(p)
  }

  // marcações pelo teclado
  const rl = createInterface({ input: process.stdin })
  let stopEarly = false
  rl.on('line', (line) => {
    const t = line.trim()
    if (/^q$/i.test(t)) stopEarly = true
    else if (/^m\b/i.test(t)) {
      meta.markers.push({ ms: Date.now(), text: t.slice(1).trim() })
      console.log(`  marcado às ${clock(Date.now())}`)
    }
  })

  console.log(`\nCapturando por ${MINUTES} min. Jogue normalmente. "m" + Enter marca um momento; "q" + Enter encerra antes.\n`)
  const endAt = meta.startMs + seconds * 1000
  let lastPrint = 0
  while (Date.now() < endAt && !stopEarly) {
    if (!alive(game.pid)) {
      console.log('O jogo fechou: encerrando a captura.')
      break
    }
    if (Date.now() - lastPrint > 60_000) {
      lastPrint = Date.now()
      console.log(`  ${Math.ceil((endAt - Date.now()) / 60_000)} min restantes`)
    }
    await sleep(2000)
  }
  meta.endMs = Date.now()
  rl.close()

  if (meta.tools.jfr) {
    const r = spawnSync(jcmd, [String(game.pid), 'JFR.stop', 'name=miraiperf', `filename=${jfrFile}`], { encoding: 'utf8', windowsHide: true })
    if (r.status !== 0) console.log(`AVISO: JFR.stop falhou: ${(r.stdout + r.stderr).trim()}`)
  }
  for (const c of children) c.kill()
  await sleep(1500)

  if (logStart && existsSync(logStart.path)) {
    const size = statSync(logStart.path).size
    const from = size >= logStart.size ? logStart.size : 0
    const fd = openSync(logStart.path, 'r')
    const buf = Buffer.alloc(size - from)
    readSync(fd, buf, 0, buf.length, from)
    closeSync(fd)
    writeFileSync(join(outDir, 'latest-trecho.log'), buf)
  }
  writeFileSync(join(outDir, 'captura.json'), JSON.stringify(meta, null, 2))
  return outDir
}

/* ------------------------------------------------------------------ atribuição a mods */

const BASE = [
  [/^net\.minecraft\.|^com\.mojang\.(?!blaze3d)/, 'minecraft'],
  [/^com\.mojang\.blaze3d\./, 'minecraft (blaze3d)'],
  [/^net\.neoforged\.|^cpw\.mods\.|^net\.minecraftforge\./, 'neoforge'],
  [/^org\.lwjgl\./, 'lwjgl (OpenGL / driver)'],
  [/^org\.spongepowered\.|^com\.llamalad7\.mixinextras\./, 'mixin'],
  [/^java\.|^javax\.|^jdk\.|^sun\.|^com\.sun\./, 'java'],
  [/^io\.netty\./, 'netty (rede)'],
  [/^it\.unimi\.dsi\.fastutil\.|^com\.google\.|^org\.joml\.|^org\.apache\.|^org\.slf4j\.|^ca\.weblite\./, 'bibliotecas']
]
const isBase = (owner) => BASE.some(([, n]) => n === owner)
/** Métodos injetados por mixin: handler$zza000$sodium$onRender, wrapOperation$zzb000$iris$x, ... */
const MIXIN_RE = /^[a-zA-Z]+\$[a-z]{3}\d{3}\$([a-z0-9_]+)\$/

/** Índice pacote → mod, lido dos jars da pasta mods/ da instância. */
function buildModIndex(modsDir) {
  const index = new Map()
  if (!modsDir || !existsSync(modsDir)) return index
  const addJar = (buf, owner, depth) => {
    const zip = openZip(buf)
    for (const name of zip.names()) {
      if (name.endsWith('.class') && !name.startsWith('META-INF/')) {
        const pkg = name.slice(0, name.lastIndexOf('/')).replaceAll('/', '.')
        if (pkg && !index.has(pkg)) index.set(pkg, owner)
      } else if (depth < 2 && name.startsWith('META-INF/jarjar/') && name.endsWith('.jar')) {
        try {
          addJar(zip.read(name), owner, depth + 1)
        } catch {}
      }
    }
  }
  for (const f of readdirSync(modsDir).filter((f) => f.endsWith('.jar'))) {
    try {
      const buf = readFileSync(join(modsDir, f))
      let owner = f.replace(/\.jar$/, '')
      try {
        owner = readJarInfo(buf).mods[0]?.modId ?? owner
      } catch {}
      addJar(buf, owner, 0)
    } catch {}
  }
  return index
}

function makeOwnerOf(index) {
  const cache = new Map()
  return (cls) => {
    let o = cache.get(cls)
    if (o) return o
    for (const [re, n] of BASE) if (re.test(cls)) o = n
    if (!o) {
      let pkg = cls.slice(0, cls.lastIndexOf('.'))
      while (pkg && !(o = index.get(pkg))) pkg = pkg.includes('.') ? pkg.slice(0, pkg.lastIndexOf('.')) : ''
    }
    o ??= 'desconhecido'
    cache.set(cls, o)
    return o
  }
}

/** "net.minecraft.client.Minecraft.runTick(boolean) line: 123" → { cls, method } */
function parseFrame(line) {
  const t = line.trim()
  const paren = t.indexOf('(')
  const head = paren > 0 ? t.slice(0, paren) : t.split(' ')[0]
  const dot = head.lastIndexOf('.')
  return { cls: head.slice(0, dot), method: head.slice(dot + 1), head }
}

/* ------------------------------------------------------------------ leitura dos dados */

function readFrames(dir, meta) {
  const csvPath = join(dir, 'quadros.csv')
  if (!existsSync(csvPath)) return null
  const lines = readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) return { frames: [], columns: lines[0] ?? '' }
  const head = lines[0].split(',')
  const col = (...names) => names.map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1
  const iTime = col('CPUStartDateTime', 'CPUStartTime', 'TimeInDateTime', 'TimeInSeconds', 'CPUStartQPCTime')
  const iFt = col('FrameTime', 'MsBetweenAppStart', 'MsBetweenPresents')
  const iGpu = col('GPUBusy', 'MsGPUBusy', 'MsGPUActive')
  const iCpu = col('CPUBusy', 'MsCPUBusy')
  const iDisp = col('DisplayedTime', 'MsBetweenDisplayChange')
  const iMode = col('PresentMode')
  const frames = []
  const num = (v) => (v == null || v === 'NA' || v === '' ? null : Number(v))
  for (let k = 1; k < lines.length; k++) {
    const c = lines[k].split(',')
    const raw = c[iTime]
    let t = raw && /\d{4}[-/]\d\d/.test(raw) ? parseLocalDateTime(raw) : num(raw)
    frames.push({ t, ft: num(c[iFt]), gpu: num(c[iGpu]), cpu: num(c[iCpu]), disp: num(c[iDisp]), mode: c[iMode] })
  }
  const valid = frames.filter((f) => f.t != null && f.ft != null)
  if (!valid.length) return { frames: [], columns: lines[0] }
  // tempo absoluto em ms
  const isDate = /\d{4}[-/]\d\d/.test(lines[1].split(',')[iTime])
  if (isDate) {
    const fix = zoneFix(valid[0].t, meta.pmStartMs ?? meta.startMs)
    for (const f of valid) f.t += fix
  } else {
    const last = valid[valid.length - 1].t
    const scale = /Seconds/.test(head[iTime]) || last < (meta.endMs - meta.startMs) / 100 ? 1000 : 1
    for (const f of valid) f.t = (meta.pmStartMs ?? meta.startMs) + f.t * scale
  }
  return { frames: valid, columns: lines[0], presentMode: mostCommon(valid.map((f) => f.mode)) }
}

function mostCommon(list) {
  const m = new Map()
  for (const x of list) if (x) m.set(x, (m.get(x) ?? 0) + 1)
  return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

function readGpu(dir, meta) {
  const p = join(dir, 'gpu.csv')
  if (!existsSync(p)) return []
  const rows = readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => l.split(',').map((x) => x.trim()))
    .map(([ts, name, util, memUsed, memTotal, clk, temp, power]) => ({ t: parseLocalDateTime(ts), name, util: +util, memUsed: +memUsed, memTotal: +memTotal, clk: +clk, temp: +temp, power: Number(power) }))
    .filter((r) => r.t)
  if (rows.length) {
    const fix = zoneFix(rows[0].t, meta.startMs)
    for (const r of rows) r.t += fix
  }
  return rows
}

function readProc(dir) {
  const p = join(dir, 'processo.csv')
  if (!existsSync(p)) return []
  const rows = readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => l.split(',').map(Number))
    .map(([t, cpuMs, ws, priv, sysLoad, cores]) => ({ t, cpuMs, ws, priv, sysLoad, cores }))
  const out = []
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]
    out.push({ t: b.t, cpuPct: (100 * (b.cpuMs - a.cpuMs)) / (b.t - a.t) / b.cores, cpuCores: (b.cpuMs - a.cpuMs) / (b.t - a.t), ws: b.ws, priv: b.priv, sysLoad: b.sysLoad, cores: b.cores })
  }
  return out
}

/** Pausas do GC e heap: eventos pequenos, lidos em JSON (que já traz o fuso). */
function readGc(jfr, jfrBin) {
  const r = spawnSync(jfrBin, ['print', '--json', '--events', 'jdk.GarbageCollection,jdk.GCHeapSummary', jfr], { encoding: 'utf8', maxBuffer: 1 << 30, windowsHide: true })
  if (r.status !== 0) return { gcs: [], heap: [] }
  const events = JSON.parse(r.stdout).recording?.events ?? []
  const dur = (d) => {
    if (typeof d === 'number') return d / 1e6
    const m = /PT(?:(\d+)M)?([\d.]+)S/.exec(d ?? '')
    return m ? (Number(m[1] ?? 0) * 60 + Number(m[2])) * 1000 : 0
  }
  const gcs = [], heap = []
  for (const e of events) {
    const v = e.values
    if (e.type === 'jdk.GarbageCollection') gcs.push({ t: Date.parse(v.startTime), name: v.name, cause: v.cause, pauseMs: dur(v.sumOfPauses), longestMs: dur(v.longestPause) })
    else if (e.type === 'jdk.GCHeapSummary' && v.when === 'After GC') heap.push({ t: Date.parse(v.startTime), used: v.heapUsed, committed: v.heapSpace?.committedSize })
  }
  return { gcs, heap }
}

/**
 * Amostras de CPU (jdk.ExecutionSample) e de alocação (jdk.ObjectAllocationSample), lidas em texto e em fluxo
 * (o JSON delas tem gigabytes numa captura de 15 min).
 */
async function readSamples(jfr, jfrBin, ownerOf, stutterAt, startMs) {
  const p = spawn(jfrBin, ['print', '--events', 'jdk.ExecutionSample,jdk.NativeMethodSample,jdk.ObjectAllocationSample', '--stack-depth', '48', jfr], { windowsHide: true })
  const rl = createInterface({ input: p.stdout, crlfDelay: Infinity })
  const res = {
    threads: new Map(), // thread → amostras
    native: { render: 0, renderStutter: 0, byTop: new Map() },
    render: { total: 0, stutter: 0, byMod: new Map(), byModStutter: new Map(), byTop: new Map(), byTopStutter: new Map(), byMethod: new Map() },
    other: { total: 0, byMod: new Map(), byThreadMod: new Map() },
    alloc: { total: 0, byMod: new Map() },
    timeFix: null
  }
  const inc = (m, k, n = 1) => m.set(k, (m.get(k) ?? 0) + n)
  let ev = null
  const finish = () => {
    if (!ev || !ev.stack.length) return
    let time = ev.time
    if (time != null) {
      if (res.timeFix == null) res.timeFix = zoneFix(time, startMs)
      time += res.timeFix
    }
    const frames = ev.stack.map(parseFrame)
    // mod "responsável": o primeiro frame (de cima para baixo) que não é do jogo/Java; mixin conta para o mod dele
    let mod = null
    for (const f of frames) {
      const mx = MIXIN_RE.exec(f.method)
      if (mx) { mod = mx[1]; break }
      const o = ownerOf(f.cls)
      if (!isBase(o)) { mod = o; break }
    }
    const top = ownerOf(frames[0].cls)
    mod ??= top
    if (ev.type === 'native') {
      if (ev.thread === 'Render thread') {
        res.native.render++
        inc(res.native.byTop, (frames.find((f) => !f.cls.startsWith('org.lwjgl.system.')) ?? frames[0]).head)
        if (time != null && stutterAt(time)) res.native.renderStutter++
      }
      return
    }
    if (ev.type === 'alloc') {
      res.alloc.total += ev.weight
      inc(res.alloc.byMod, mod, ev.weight)
      return
    }
    inc(res.threads, ev.thread)
    if (ev.thread === 'Render thread') {
      const r = res.render
      r.total++
      inc(r.byMod, mod)
      inc(r.byTop, top)
      inc(r.byMethod, frames[0].head)
      if (time != null && stutterAt(time)) {
        r.stutter++
        inc(r.byModStutter, mod)
        inc(r.byTopStutter, top)
      }
    } else {
      res.other.total++
      inc(res.other.byMod, mod)
      const group = ev.thread.replace(/[\s#-]*\d+$/, '').trim() || ev.thread
      inc(res.other.byThreadMod, `${group}\u0000${mod}`)
    }
  }
  const unit = { bytes: 1, byte: 1, kB: 1024, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 }
  let inStack = false
  for await (const line of rl) {
    if (line.startsWith('jdk.ExecutionSample {')) { finish(); ev = { type: 'cpu', stack: [], thread: '', time: null }; inStack = false; continue }
    if (line.startsWith('jdk.NativeMethodSample {')) { finish(); ev = { type: 'native', stack: [], thread: '', time: null }; inStack = false; continue }
    if (line.startsWith('jdk.ObjectAllocationSample {')) { finish(); ev = { type: 'alloc', stack: [], thread: '', time: null, weight: 0 }; inStack = false; continue }
    if (!ev) continue
    if (inStack) {
      const t = line.trim()
      if (t === ']') inStack = false
      else if (t && t !== '...') ev.stack.push(t)
      continue
    }
    const s = line.trim()
    if (s.startsWith('startTime =')) {
      const m = /(\d\d):(\d\d):(\d\d)\.(\d+) \((\d{4})-(\d\d)-(\d\d)\)/.exec(s)
      if (m) ev.time = new Date(+m[5], +m[6] - 1, +m[7], +m[1], +m[2], +m[3]).getTime() + Number(`0.${m[4]}`) * 1000
    } else if (s.startsWith('sampledThread =') || s.startsWith('eventThread =')) {
      const m = /= "(.*)" \(/.exec(s)
      if (m && (s.startsWith('sampledThread') || !ev.thread)) ev.thread = m[1]
    } else if (s.startsWith('weight =')) {
      const m = /= ([\d.,]+) (\w+)/.exec(s)
      if (m) ev.weight = Number(m[1].replace(',', '.')) * (unit[m[2]] ?? 1)
    } else if (s.startsWith('stackTrace = [')) inStack = true
  }
  finish()
  await new Promise((r) => (p.exitCode != null ? r() : p.on('exit', r)))
  return res
}

/* ------------------------------------------------------------------ relatório */

function readOptions(gameDir) {
  const out = {}
  const p = gameDir && join(gameDir, 'options.txt')
  if (p && existsSync(p)) for (const l of readFileSync(p, 'utf8').split(/\r?\n/)) {
    const i = l.indexOf(':')
    if (i > 0) out[l.slice(0, i)] = l.slice(i + 1)
  }
  return out
}

function readProps(path) {
  const out = {}
  if (existsSync(path)) for (const l of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = /^([^#=]+)=(.*)$/.exec(l)
    if (m) out[m[1].trim()] = m[2].trim()
  }
  return out
}

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n')
const topN = (map, n) => [...map].sort((a, b) => b[1] - a[1]).slice(0, n)
const mb = (b) => (b / 1024 ** 2).toFixed(0)

async function analyze(dir) {
  const meta = JSON.parse(readFileSync(join(dir, 'captura.json'), 'utf8'))
  const game = meta.game
  const L = []
  const say = (s = '') => L.push(s)
  const durMin = (meta.endMs - meta.startMs) / 60_000

  say(`# Relatório de desempenho: ${new Date(meta.startMs).toLocaleString('pt-BR')}`)
  say()
  say(`Duração: ${fmt(durMin)} min · PID ${game.pid}${game.mirai ? ' (Mirai Launcher)' : ''} · -Xmx${game.xmx ?? '?'}`)
  say(`Coletado: ${[meta.tools.jfr && 'JFR', meta.tools.presentmon && 'PresentMon', meta.tools.gpu && 'nvidia-smi', 'CPU/RAM do processo'].filter(Boolean).join(', ')}`)
  if (meta.markers.length) say(`Marcações: ${meta.markers.map((m) => `${clock(m.ms)}${m.text ? ` (${m.text})` : ''}`).join(', ')}`)
  say()
  const summaryAt = L.length

  // --- quadros
  const fr = readFrames(dir, meta)
  const frames = fr?.frames ?? []
  const playFrames = frames.filter((f) => f.ft < IGNORE_FRAME_MS)
  const stutters = playFrames.filter((f) => f.ft >= STUTTER_MS)
  const windows = stutters.map((f) => [f.t, f.t + f.ft]).sort((a, b) => a[0] - b[0])
  const stutterAt = (t) => {
    let lo = 0, hi = windows.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (windows[mid][1] < t) lo = mid + 1
      else if (windows[mid][0] > t) hi = mid - 1
      else return true
    }
    return false
  }
  const gpuRows = readGpu(dir, meta)
  const proc = readProc(dir)

  const summary = []
  if (fr) {
    say('## FPS (PresentMon)')
    say()
    if (!playFrames.length) {
      say(`Nenhum quadro capturado. Colunas do CSV: \`${fr.columns}\``)
      say('O PresentMon precisa de administrador e do jogo em primeiro plano; confira se a janela não ficou minimizada.')
    } else {
      const fts = playFrames.map((f) => f.ft).sort((a, b) => a - b)
      const totalMs = fts.reduce((s, x) => s + x, 0)
      const avgFps = (1000 * fts.length) / totalMs
      const worst = (q) => {
        const n = Math.max(1, Math.floor(fts.length * q))
        const slice = fts.slice(fts.length - n)
        return 1000 / mean(slice)
      }
      say(table(['Medida', 'Valor'], [
        ['FPS médio', fmt(avgFps)],
        ['1% low (média do pior 1% dos quadros)', fmt(worst(0.01))],
        ['0,1% low', fmt(worst(0.001))],
        ['Tempo de quadro p50 / p95 / p99', `${fmt(quantile(fts, 0.5))} / ${fmt(quantile(fts, 0.95))} / ${fmt(quantile(fts, 0.99))} ms`],
        [`Engasgos ≥ ${STUTTER_MS} ms / ≥ ${BIG_STUTTER_MS} ms`, `${stutters.length} / ${stutters.filter((f) => f.ft >= BIG_STUTTER_MS).length} (${fmt(stutters.length / durMin)} por minuto)`],
        ['Pior quadro', `${fmt(fts[fts.length - 1], 0)} ms`],
        [`Quadros ignorados (≥ ${IGNORE_FRAME_MS / 1000} s: carregamento ou janela minimizada)`, String(frames.length - playFrames.length)],
        ['Modo de apresentação', fr.presentMode ?? '—']
      ]))
      say()
      summary.push(`FPS médio ${fmt(avgFps, 0)}, 1% low ${fmt(worst(0.01), 0)}, ${stutters.length} engasgos ≥ ${STUTTER_MS} ms.`)

      // gargalo por quadro (GPUBusy vs FrameTime)
      const withGpu = playFrames.filter((f) => f.gpu != null && f.ft > 0)
      if (withGpu.length) {
        const gpuBound = withGpu.filter((f) => f.gpu >= 0.9 * f.ft).length
        say(`Quadros em que a GPU ficou ocupada ≥ 90% do tempo do quadro (gargalo de GPU): **${fmt(pct(gpuBound, withGpu.length))}%**.`)
        say()
        summary.push(pct(gpuBound, withGpu.length) > 50 ? 'Gargalo principal: GPU (shader, distância de renderização, resolução).' : 'Gargalo principal: CPU (Render thread: mods, entidades, chunks).')
      }

      // linha do tempo
      say('### Minuto a minuto')
      say()
      const rows = []
      for (let m = 0; m < Math.ceil(durMin); m++) {
        const a = meta.startMs + m * 60_000, b = a + 60_000
        const f = playFrames.filter((x) => x.t >= a && x.t < b).map((x) => x.ft).sort((x, y) => x - y)
        const g = gpuRows.filter((x) => x.t >= a && x.t < b)
        const c = proc.filter((x) => x.t >= a && x.t < b)
        const mk = meta.markers.filter((x) => x.ms >= a && x.ms < b)
        const fps = f.length ? (1000 * f.length) / f.reduce((s, x) => s + x, 0) : null
        const low = f.length ? 1000 / mean(f.slice(f.length - Math.max(1, Math.floor(f.length * 0.01)))) : null
        rows.push([`${m + 1} (${clock(a)})`, fmt(fps, 0), fmt(low, 0), f.length ? fmt(f[f.length - 1], 0) : '—', String(f.filter((x) => x >= STUTTER_MS).length), fmt(mean(g.map((x) => x.util)), 0), fmt(mean(c.map((x) => x.cpuCores)), 1), mk.map((x) => `📍${x.text || clock(x.ms)}`).join(' ')])
      }
      say(table(['Minuto', 'FPS', '1% low', 'Pior quadro (ms)', 'Engasgos', 'GPU %', 'CPU (núcleos)', 'Marcações'], rows))
      say()
    }
  }

  // --- GPU e processo
  if (gpuRows.length || proc.length) {
    say('## GPU, CPU e memória')
    say()
    const rows = []
    if (gpuRows.length) {
      const u = gpuRows.map((r) => r.util).sort((a, b) => a - b)
      rows.push(['GPU', gpuRows[0].name])
      rows.push(['Uso da GPU médio / p95', `${fmt(mean(u), 0)}% / ${fmt(quantile(u, 0.95), 0)}%`])
      rows.push(['VRAM usada (pico)', `${Math.max(...gpuRows.map((r) => r.memUsed))} de ${gpuRows[0].memTotal} MiB`])
      rows.push(['Clock / temperatura (média)', `${fmt(mean(gpuRows.map((r) => r.clk)), 0)} MHz / ${fmt(mean(gpuRows.map((r) => r.temp)), 0)} °C`])
      if (!fr) summary.push(mean(u) > 90 ? 'GPU perto de 100% quase o tempo todo: gargalo de GPU.' : `GPU com folga (média ${fmt(mean(u), 0)}%): o limite está na CPU (Render thread).`)
    }
    if (proc.length) {
      const cores = proc[0].cores
      rows.push(['CPU do jogo (média / pico)', `${fmt(mean(proc.map((r) => r.cpuCores)), 1)} / ${fmt(Math.max(...proc.map((r) => r.cpuCores)), 1)} núcleos de ${cores}`])
      rows.push(['CPU do sistema todo (média)', `${fmt(mean(proc.map((r) => r.sysLoad)), 0)}%`])
      rows.push(['RAM do processo (pico, working set)', `${mb(Math.max(...proc.map((r) => r.ws)))} MB`])
    }
    say(table(['Medida', 'Valor'], rows))
    say()
  }

  // --- JFR
  const jfrFile = join(dir, 'gravacao.jfr')
  const jfrBin = jdkTool('jfr', game.java)
  if (existsSync(jfrFile) && jfrBin) {
    console.log('Lendo o JFR (pode levar alguns minutos)...')
    const modsDir = game.gameDir && join(game.gameDir, 'mods')
    const ownerOf = makeOwnerOf(buildModIndex(modsDir))
    const { gcs, heap } = readGc(jfrFile, jfrBin)
    const s = await readSamples(jfrFile, jfrBin, ownerOf, stutterAt, meta.jfrStartMs ?? meta.startMs)
    const r = s.render

    say('## CPU por mod (JFR)')
    say()
    say('"Responsável" = o primeiro código de mod na pilha, de cima para baixo (mixins contam para o mod que os injetou).')
    say('Quando nenhum mod aparece, conta o dono do código que estava rodando (minecraft, java, lwjgl...).')
    say('"lwjgl (OpenGL / driver)" alto na Render thread = o jogo esperando a GPU ou o driver.')
    say()
    if (!r.total) say('Nenhuma amostra da Render thread (jogo no menu, minimizado ou JFR sem dados).')
    else {
      say(`### Render thread (o que segura o FPS): ${r.total} amostras`)
      say()
      const rows = topN(r.byMod, 20).map(([m, n]) => {
        const st = r.byModStutter.get(m) ?? 0
        const lift = r.stutter && st ? pct(st, r.stutter) / pct(n, r.total) : null
        return [m, `${fmt(pct(n, r.total))}%`, r.stutter ? `${fmt(pct(st, r.stutter))}%` : '—', lift ? `${fmt(lift, 2)}×` : '—']
      })
      say(table(['Mod responsável', '% do tempo', '% durante engasgos', 'Peso nos engasgos'], rows))
      say()
      if (r.stutter) say(`Amostras dentro de engasgos: ${r.stutter}. "Peso nos engasgos" acima de 1,5× = suspeito de causar os travamentos.`)
      else if (fr) say('Nenhuma amostra caiu dentro de engasgos (ou não houve engasgos).')
      say()
      const sus = topN(r.byMod, 30).filter(([m, n]) => !isBase(m) && m !== 'desconhecido' && pct(n, r.total) >= 2).slice(0, 5)
      if (sus.length) summary.push(`Mods que mais pesam na Render thread: ${sus.map(([m, n]) => `${m} (${fmt(pct(n, r.total))}%)`).join(', ')}.`)
      const stSus = r.stutter >= 20 ? topN(r.byModStutter, 30).filter(([m, n]) => !isBase(m) && pct(n, r.stutter) / pct(r.byMod.get(m) ?? 1, r.total) >= 1.5 && pct(n, r.stutter) >= 3) : []
      if (stSus.length) summary.push(`Aparecem muito mais durante os engasgos: ${stSus.map(([m]) => m).join(', ')}.`)

      say('### Métodos mais quentes da Render thread (topo da pilha)')
      say()
      say(table(['Método', '%', 'Dono'], topN(r.byMethod, 15).map(([m, n]) => [`\`${m}\``, fmt(pct(n, r.total)), MIXIN_RE.exec(parseFrame(m).method)?.[1] ?? ownerOf(parseFrame(m).cls)])))
      say()
    }

    if (s.native.render) {
      const tot = s.native.render + r.total
      say(`### Render thread em código nativo (OpenGL, driver, troca de quadro): ${fmt(pct(s.native.render, tot))}% das amostras`)
      say()
      say('Alto (acima de ~60%) com FPS baixo = a CPU está esperando a GPU ou o driver: o gargalo é gráfico (shader, distância, resolução), não os mods. Baixo = o tempo vai em código Java (tabela acima). `glfwWaitEventsTimeout` é o jogo ocioso (menu, pausa ou limite de FPS): não é gargalo; `glfwSwapBuffers` alto é esperar a GPU.')
      if (s.native.renderStutter) say(`Durante os engasgos: ${fmt(pct(s.native.renderStutter, s.native.renderStutter + r.stutter))}% nativo.`)
      say()
      say(table(['Chamada nativa mais comum', '%'], topN(s.native.byTop, 6).map(([m, n]) => [`\`${m}\``, fmt(pct(n, s.native.render))])))
      say()
    }

    say('### Outras threads')
    say()
    say(table(['Thread', 'Amostras'], topN(s.threads, 12).map(([t, n]) => [t, String(n)])))
    say()
    if (s.other.total) {
      say(table(['Thread (grupo) · mod responsável', '% das amostras fora da Render thread'], topN(s.other.byThreadMod, 15).map(([k, n]) => [k.replace('\u0000', ' · '), fmt(pct(n, s.other.total))])))
      say()
    }

    if (s.alloc.total) {
      say('### Quem mais aloca memória (pressão no GC)')
      say()
      say(table(['Mod responsável', '% da alocação'], topN(s.alloc.byMod, 12).map(([m, n]) => [m, fmt(pct(n, s.alloc.total))])))
      say()
    }

    say('## Coleta de lixo (GC)')
    say()
    if (gcs.length) {
      const pauses = gcs.map((g) => g.longestMs).sort((a, b) => a - b)
      const big = gcs.filter((g) => g.longestMs >= 50)
      const inStutter = gcs.filter((g) => stutterAt(g.t)).length
      const rows = [
        ['Coletas', `${gcs.length} (${fmt(gcs.length / durMin)} por minuto)`],
        ['Pausa típica / p99 / pior', `${fmt(quantile(pauses, 0.5))} / ${fmt(quantile(pauses, 0.99))} / ${fmt(pauses[pauses.length - 1])} ms`],
        ['Pausas ≥ 50 ms', String(big.length)],
        ['Tipos', [...new Set(gcs.map((g) => g.name))].join(', ')]
      ]
      if (fr && stutters.length) rows.push(['Engasgos com GC no mesmo instante', `${inStutter} de ${stutters.length}`])
      if (heap.length) {
        const peak = Math.max(...heap.map((h) => h.used))
        rows.push(['Heap após GC (pico)', `${mb(peak)} MB de -Xmx${game.xmx ?? '?'}`])
        const xmxMb = game.xmx ? Number(game.xmx.slice(0, -1)) * (/g/i.test(game.xmx) ? 1024 : 1) : null
        if (xmxMb && peak / 1024 ** 2 > 0.85 * xmxMb) summary.push('Heap quase cheio depois do GC: memória do jogo apertada (subir -Xmx ou cortar mods pesados).')
      }
      say(table(['Medida', 'Valor'], rows))
      if (big.length > 3) summary.push(`${big.length} pausas de GC ≥ 50 ms: travadas de memória.`)
    } else say('Sem eventos de GC no JFR.')
    say()
  } else if (!existsSync(jfrFile)) {
    say('## CPU por mod')
    say()
    say('Sem gravação JFR (jcmd ausente ou recusado pelo Java do jogo).')
    say()
  }

  // --- contexto
  say('## Contexto')
  say()
  const o = readOptions(game.gameDir)
  const iris = game.gameDir ? readProps(join(game.gameDir, 'config', 'iris.properties')) : {}
  const graphicsFile = game.gameDir && join(game.gameDir, '.mirai-graphics.json')
  const rows = [
    ['Distância de renderização / simulação', `${o.renderDistance ?? '?'} / ${o.simulationDistance ?? '?'}`],
    ['Gráficos (0 rápido, 1 bonito, 2 fabuloso)', o.graphicsMode ?? '?'],
    ['FPS máximo (260 = ilimitado) · VSync', `${o.maxFps ?? '?'} · ${o.enableVsync ?? '?'}`],
    ['Partículas (0 todas, 2 mínimas) · sombras de entidades', `${o.particles ?? '?'} · ${o.entityShadows ?? '?'}`],
    ['Mistura de biomas · nuvens', `${o.biomeBlendRadius ?? '?'} · ${o.renderClouds ?? '?'}`],
    ['Shader', iris.enableShaders === 'true' ? iris.shaderPack ?? '?' : 'desligado'],
    ['Perfil do launcher', graphicsFile && existsSync(graphicsFile) ? readFileSync(graphicsFile, 'utf8').replace(/\s+/g, ' ').slice(0, 200) : '—']
  ]
  const cpuName = ps('(Get-CimInstance Win32_Processor | Select-Object -First 1).Name')
  const ramGb = Number(ps('(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory')) / 1024 ** 3
  rows.push(['Processador / RAM', `${cpuName} / ${fmt(ramGb, 0)} GB`])
  say(table(['Item', 'Valor'], rows))
  say()

  // --- log
  const logPath = join(dir, 'latest-trecho.log')
  if (existsSync(logPath)) {
    const counts = new Map()
    for (const l of readFileSync(logPath, 'utf8').split(/\r?\n/)) {
      const m = /\[[^\]]*\/(WARN|ERROR)\] \[([^\]/]+)/.exec(l)
      if (m) counts.set(`${m[1]} ${m[2]}`, (counts.get(`${m[1]} ${m[2]}`) ?? 0) + 1)
    }
    say('## Avisos no log durante a captura')
    say()
    if (counts.size) say(table(['Nível e origem', 'Linhas'], topN(counts, 15).map(([k, n]) => [k, String(n)])))
    else say('Nenhum WARN ou ERROR.')
    const spam = topN(counts, 1)[0]
    if (spam && spam[1] > 200) summary.push(`Log com spam: ${spam[0]} (${spam[1]} linhas). Escrever log em excesso também custa FPS.`)
    say()
  }

  L.splice(summaryAt, 0, '## Resumo', '', ...(summary.length ? summary.map((x) => `- ${x}`) : ['- Dados insuficientes para conclusões.']), '')
  const out = join(dir, 'relatorio.md')
  writeFileSync(out, L.join('\n'))
  return out
}

/* ------------------------------------------------------------------ main */

const dir = ANALYZE_ONLY ? resolve(ANALYZE_ONLY) : await capture()
const report = await analyze(dir)
console.log(`\nRelatório: ${report}`)
process.exit(0)
