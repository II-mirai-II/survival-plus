#!/usr/bin/env node
/**
 * Sobe um servidor NeoForge local com exatamente o que está em mirai-server.json e confere se ele chega ao "Done".
 *
 *   node tools/test-server.mjs          mundo novo a cada teste (testa a geração de mundo)
 *   node tools/test-server.mjs --keep   reaproveita o mundo do teste anterior
 *   node tools/test-server.mjs --fresh  apaga config/ do servidor antes (= primeira instalação, aplica os configs do pack)
 *   node tools/test-server.mjs --stay=30  fica ligado até 30 min para um cliente entrar (porta 25599, offline);
 *                                         desliga antes se o arquivo .cache/stop-server aparecer
 *   node tools/test-server.mjs --seed=-8139222075805587533   mundo novo com essa seed (ex.: a do servidor do grupo)
 *   node tools/test-server.mjs --cmd="gamerule keepInventory" --cmd="locate structure minecraft:monument"
 *                                         manda comandos ao console quando o servidor termina de abrir e mostra a
 *                                         resposta (pode repetir). Com --stay, linhas gravadas em .cache/server-cmd
 *                                         também viram comandos enquanto o servidor estiver ligado.
 *
 * Usa .cache/ para o Java 21, o servidor e os jars (rode tools/build.mjs antes).
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { download, ensureJava as ensureJavaIn, WIN } from './lib/java.mjs'
import { materialize, readManifest, SERVER_PROPERTIES, writeServerProperties } from './lib/packfiles.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache')
const KEEP = process.argv.includes('--keep')
const FRESH = process.argv.includes('--fresh')
const STAY_MIN = Number(process.argv.find((a) => a.startsWith('--stay'))?.split('=')[1] ?? (process.argv.includes('--stay') ? 30 : 0))
const STOP_FILE = join(CACHE, 'stop-server')
const CMD_FILE = join(CACHE, 'server-cmd')
const SEED = process.argv.find((a) => a.startsWith('--seed='))?.slice('--seed='.length) ?? ''
const CMDS = process.argv.filter((a) => a.startsWith('--cmd=')).map((a) => a.slice('--cmd='.length).replace(/^\//, ''))
const TIMEOUT_MIN = 15
/** Até quando mostrar todas as linhas do console (resposta dos comandos enviados). */
let echoUntil = 0

const lock = JSON.parse(readFileSync(join(ROOT, 'mods.lock.json'), 'utf8'))
const serverDir = join(CACHE, `server-${lock.neoforge}`)

async function ensureServer(java) {
  const argsFile = join(serverDir, 'libraries', 'net', 'neoforged', 'neoforge', lock.neoforge, WIN ? 'win_args.txt' : 'unix_args.txt')
  if (existsSync(argsFile)) return argsFile
  console.log(`Instalando servidor NeoForge ${lock.neoforge}...`)
  const installer = join(CACHE, `neoforge-${lock.neoforge}-installer.jar`)
  await download(`https://maven.neoforged.net/releases/net/neoforged/neoforge/${lock.neoforge}/neoforge-${lock.neoforge}-installer.jar`, installer)
  const r = spawnSync(java, ['-jar', installer, '--installServer', serverDir], { stdio: 'inherit' })
  if (r.status !== 0 || !existsSync(argsFile)) throw new Error('Falha ao instalar o servidor NeoForge.')
  return argsFile
}

const java = await ensureJavaIn(CACHE)
const argsFile = await ensureServer(java)
if (FRESH) rmSync(join(serverDir, 'config'), { recursive: true, force: true })
const count = await materialize(ROOT, readManifest(ROOT, 'mirai-server.json'), serverDir)
writeFileSync(join(serverDir, 'eula.txt'), 'eula=true\n')
// O teste usa os valores do pack mais o necessário para entrar sem conta Microsoft.
writeServerProperties(serverDir, { force: { ...SERVER_PROPERTIES, 'online-mode': 'false', 'server-port': '25599', 'spawn-protection': '0', 'level-seed': SEED } })
if (!KEEP) rmSync(join(serverDir, 'world'), { recursive: true, force: true })

console.log(`Subindo servidor com ${count} mods (até ${TIMEOUT_MIN} min)...`)
const started = Date.now()
const proc = spawn(java, ['-Xmx6G', `@${argsFile}`, 'nogui'], { cwd: serverDir })
let done = false
let tail = []
const sendCommand = (cmd) => {
  console.log(`> ${cmd}`)
  echoUntil = Date.now() + 30_000
  proc.stdin.write(`${cmd}\n`)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
/** Comandos de --cmd, um por vez (locate pode levar alguns segundos para responder). */
async function runCommands() {
  for (const cmd of CMDS) {
    sendCommand(cmd)
    await sleep(8000)
  }
  if (CMDS.length) await sleep(15_000)
}
const onLine = (line) => {
  tail.push(line)
  if (tail.length > 80) tail = tail.slice(-80)
  if (done && Date.now() < echoUntil) console.log('  ' + line)
  else if (/\b(ERROR|FATAL)\b|Exception|Mod Loading has failed/.test(line)) console.log('  ' + line)
  else if (done && STAY_MIN && /joined the game|left the game|lost connection|logged in with|<[^>]+>|Disconnecting|kicked/i.test(line)) console.log('  ' + line)
  if (!done && /Done \([\d.,]+s\)! For help/.test(line)) {
    done = true
    console.log(`\nOK: servidor iniciou em ${((Date.now() - started) / 1000).toFixed(0)} s.${STAY_MIN ? ` Aguardando jogadores em localhost:25599 por até ${STAY_MIN} min.` : ''}`)
    if (!STAY_MIN) {
      void runCommands().then(() => {
        console.log('Desligando...')
        proc.stdin.write('stop\n')
      })
    } else {
      rmSync(STOP_FILE, { force: true })
      rmSync(CMD_FILE, { force: true })
      void runCommands()
      const stopAt = Date.now() + STAY_MIN * 60_000
      const poll = setInterval(() => {
        if (existsSync(CMD_FILE)) {
          const lines = readFileSync(CMD_FILE, 'utf8').split(/\r?\n/).map((l) => l.trim().replace(/^\//, '')).filter(Boolean)
          rmSync(CMD_FILE, { force: true })
          lines.forEach(sendCommand)
        }
        if (Date.now() < stopAt && !existsSync(STOP_FILE)) return
        clearInterval(poll)
        rmSync(STOP_FILE, { force: true })
        console.log('Desligando o servidor...')
        proc.stdin.write('stop\n')
      }, 2000)
    }
  }
}
let buf = ''
for (const s of [proc.stdout, proc.stderr]) {
  s.on('data', (d) => {
    buf += d.toString()
    const lines = buf.split(/\r?\n/)
    buf = lines.pop()
    lines.forEach(onLine)
  })
}
const timer = setTimeout(() => {
  console.log(`\nTempo esgotado (${TIMEOUT_MIN} min).`)
  proc.kill()
}, (TIMEOUT_MIN + STAY_MIN) * 60_000)
proc.on('exit', (code) => {
  clearTimeout(timer)
  if (done) return
  console.log(`\nFALHOU: o servidor encerrou (código ${code}) antes de terminar de iniciar. Últimas linhas:\n`)
  console.log(tail.join('\n'))
  const crash = join(serverDir, 'crash-reports')
  if (existsSync(crash)) console.log(`\nRelatórios de crash em ${crash}`)
  process.exitCode = 1
})
