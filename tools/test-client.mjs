#!/usr/bin/env node
/**
 * Abre o Minecraft com o pack dos jogadores (mirai-pack.json), montado como o Mirai Launcher monta, para testar
 * a entrada no servidor e ajustar configs padrão. Tudo fica em .cache/client/:
 *   minecraft/  versões, bibliotecas e assets (como a pasta compartilhada do launcher)
 *   instance/   a pasta do jogo (mods/, config/, options.txt, logs/)
 *
 *   node tools/test-client.mjs                          abre no menu principal
 *   node tools/test-client.mjs --join=localhost:25599   entra direto no servidor (rode test-server.mjs --stay antes)
 *   node tools/test-client.mjs --world="Novo mundo"     entra direto num mundo local da instância
 *   node tools/test-client.mjs --fresh                  apaga config/ e options.txt da instância (= primeira instalação)
 *   node tools/test-client.mjs --instance=DIR           abre uma pasta já instalada (ex.: o .mrpack instalado por
 *                                                       mrpack-export.mjs --install), sem sincronizar com o pack
 *   opções: --name=MiraiTeste  --mem=6144  --size=1600x900  --install-only
 *           --jvm-arg=X  argumento a mais para a JVM (repetível), ex.: --jvm-arg=-javaagent:.survival-plus/agente.jar
 *                        para testar o Survival Plus Updater como um launcher o chamaria
 *
 * A janela não aparece e o jogo fica mudo (regra do usuário; ver janela.mjs). Quando ele precisar ver ou ouvir:
 *   --visivel      abre na tela, sem a música e com o mouse e o teclado dele
 *   --tela-cheia   começa em tela cheia
 *
 * Login offline: só entra em servidor com online-mode=false (o de teste é assim).
 * Servidor de verdade (online-mode=true + authlib-injector), como o launcher faz:
 *   node tools/test-client.mjs --session=192.168.18.189:25585 --join=192.168.18.189 --name=TesteSurvival
 *   registra o nick no servidor de sessão do Mirai Launcher (--password= se ele exigir) e abre o jogo com o
 *   authlib-injector apontando para ele.
 *   --quit-after=30   fecha o jogo 30 s depois de entrar no mundo (teste automático: sai com 0 só se entrou
 *                     e continuou conectado até lá; queda por tempo esgotado ou expulsão = falha).
 *                     Sem --join: fecha 30 s depois de chegar ao menu principal (sai com 0 se chegou).
 */
import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir } from './janela.mjs'
import { download, ensureJava, UA, WIN } from './lib/java.mjs'
import { materialize, readManifest } from './lib/packfiles.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache')
const MC = join(CACHE, 'client', 'minecraft')
const arg = (name, def) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? def
const CUSTOM_INST = arg('instance', null)
const INST = CUSTOM_INST ? resolve(CUSTOM_INST) : join(CACHE, 'client', 'instance')
const has = (name) => process.argv.includes(`--${name}`)
const NAME = arg('name', 'MiraiTeste')
const MEM = Number(arg('mem', '6144'))
const [WIDTH, HEIGHT] = arg('size', '1600x900').split('x')
const JOIN = arg('join', null)
const SESSION = arg('session', null)
const QUIT_AFTER = Number(arg('quit-after', '0'))
const EXTRA_JVM = process.argv.filter((a) => a.startsWith('--jvm-arg=')).map((a) => a.slice('--jvm-arg='.length))

const sha1 = (buf) => createHash('sha1').update(buf).digest('hex')
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'))
const getJson = async (url) => {
  const r = await fetch(url, { headers: UA })
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
  return r.json()
}

/** Baixa se faltar ou não bater (sha1 e/ou tamanho). */
async function ensure(url, dest, hash, size) {
  if (existsSync(dest)) {
    if (size != null && statSync(dest).size !== size) rmSync(dest)
    else if (hash && sha1(readFileSync(dest)) !== hash) rmSync(dest)
    else return false
  }
  if (!url) throw new Error(`${dest} não existe e não tem URL (o instalador do NeoForge deveria ter gerado).`)
  const r = await fetch(url, { headers: UA })
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
  const buf = Buffer.from(await r.arrayBuffer())
  if (hash && sha1(buf) !== hash) throw new Error(`${url}: SHA-1 não confere`)
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, buf)
  return true
}

async function pool(items, fn, n = 16) {
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]) }))
}

/* ---------------------------------------------------------------- regras do json de versão */

const OS = WIN ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux'
const ARCH = process.arch === 'x64' ? 'x86_64' : process.arch === 'ia32' ? 'x86' : process.arch
function allowed(rules) {
  if (!rules?.length) return true
  let ok = false
  for (const r of rules) {
    if (r.features) return false // demo, resolução, quick play: tratamos à parte
    const osOk = !r.os || ((!r.os.name || r.os.name === OS) && (!r.os.arch || r.os.arch === ARCH))
    if (osOk) ok = r.action === 'allow'
  }
  return ok
}
const libKey = (name) => {
  const [g, a, , c] = name.split(':')
  return `${g}:${a}${c ? ':' + c : ''}`
}
const libPath = (name) => {
  const [g, a, v, c] = name.split(':')
  const [ver, ext = 'jar'] = v.split('@')
  return `${g.replace(/\./g, '/')}/${a}/${ver}/${a}-${ver}${c ? '-' + c : ''}.${ext}`
}

/* ---------------------------------------------------------------- instalação */

async function installVanilla(mc) {
  const dir = join(MC, 'versions', mc)
  const jsonPath = join(dir, `${mc}.json`)
  if (!existsSync(jsonPath)) {
    const manifest = await getJson('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json')
    const entry = manifest.versions.find((v) => v.id === mc)
    if (!entry) throw new Error(`Minecraft ${mc} não existe no manifesto da Mojang.`)
    await ensure(entry.url, jsonPath, entry.sha1)
  }
  const v = readJson(jsonPath)
  if (await ensure(v.downloads.client.url, join(dir, `${mc}.jar`), v.downloads.client.sha1, v.downloads.client.size)) console.log(`Minecraft ${mc}: client.jar baixado.`)
  return v
}

async function installNeoForge(neoforge) {
  const id = `neoforge-${neoforge}`
  const jsonPath = join(MC, 'versions', id, `${id}.json`)
  if (existsSync(jsonPath)) return readJson(jsonPath)
  console.log(`Instalando NeoForge ${neoforge} (cliente)...`)
  const url = `https://maven.neoforged.net/releases/net/neoforged/neoforge/${neoforge}/neoforge-${neoforge}-installer.jar`
  const installer = join(CACHE, `neoforge-${neoforge}-installer.jar`)
  const expected = (await (await fetch(`${url}.sha1`, { headers: UA })).text()).trim().split(/\s+/)[0]
  if (!existsSync(installer) || sha1(readFileSync(installer)) !== expected) await download(url, installer)
  const profiles = join(MC, 'launcher_profiles.json')
  if (!existsSync(profiles)) writeFileSync(profiles, JSON.stringify({ profiles: {}, version: 3 }))
  const java = await ensureJava(CACHE)
  await new Promise((ok, fail) => {
    const p = spawn(java, ['-jar', installer, '--installClient', MC], { cwd: MC, windowsHide: true })
    let tail = ''
    const keep = (d) => (tail = (tail + d.toString()).slice(-3000))
    p.stdout.on('data', keep)
    p.stderr.on('data', keep)
    p.on('close', (code) => (code === 0 && existsSync(jsonPath) ? ok() : fail(new Error(`Instalador do NeoForge falhou (${code}):\n${tail}`))))
  })
  return readJson(jsonPath)
}

async function installLibraries(child, parent) {
  const seen = new Set()
  const libs = []
  for (const lib of [...child.libraries, ...parent.libraries]) {
    if (!allowed(lib.rules)) continue
    const key = libKey(lib.name)
    if (seen.has(key)) continue
    seen.add(key)
    const art = lib.downloads?.artifact
    libs.push({ name: lib.name, path: join(MC, 'libraries', art?.path ?? libPath(lib.name)), url: art?.url || null, sha1: art?.sha1, size: art?.size })
  }
  let n = 0
  await pool(libs, async (l) => { if (await ensure(l.url, l.path, l.sha1, l.size)) n++ }, 8)
  if (n) console.log(`${n} biblioteca(s) baixada(s).`)
  return libs
}

async function installAssets(parent) {
  const idx = parent.assetIndex
  const idxPath = join(MC, 'assets', 'indexes', `${idx.id}.json`)
  await ensure(idx.url, idxPath, idx.sha1)
  const objects = Object.values(readJson(idxPath).objects)
  const missing = objects.filter((o) => !existsSync(join(MC, 'assets', 'objects', o.hash.slice(0, 2), o.hash)))
  if (missing.length) {
    console.log(`Baixando ${missing.length} assets do Minecraft (só na primeira vez)...`)
    await pool(missing, (o) => ensure(`https://resources.download.minecraft.net/${o.hash.slice(0, 2)}/${o.hash}`, join(MC, 'assets', 'objects', o.hash.slice(0, 2), o.hash), o.hash, o.size))
  }
  return idx.id
}

/* ---------------------------------------------------------------- argumentos */

function offlineUuid(name) {
  const h = createHash('md5').update(`OfflinePlayer:${name}`).digest()
  h[6] = (h[6] & 0x0f) | 0x30
  h[8] = (h[8] & 0x3f) | 0x80
  return h.toString('hex')
}

function expand(list, vars) {
  const out = []
  for (const a of list ?? []) {
    if (typeof a === 'string') out.push(a)
    else if (allowed(a.rules)) out.push(...[a.value].flat())
  }
  return out.map((s) => s.replace(/\$\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)))
}

/** O java.exe lê o argfile na code page ANSI (cp1252 em pt-BR), não em UTF-8: ver java-args.ts do launcher. */
function writeArgfile(path, args) {
  const text = args.map((a) => `"${a.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`).join('\n') + '\n'
  const bytes = Buffer.alloc(text.length)
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    if (c > 0xff || (c >= 0x80 && c < 0xa0)) throw new Error('Caminho com caractere fora do cp1252: mova o pack para outra pasta.')
    bytes[i] = c
  }
  writeFileSync(path, bytes)
}

/* ---------------------------------------------------------------- main */

const manifest = readManifest(ROOT, 'mirai-pack.json')
mkdirSync(MC, { recursive: true })
const parent = await installVanilla(manifest.minecraft)
const child = await installNeoForge(manifest.neoforge)
const id = child.id
const libs = await installLibraries(child, parent)
const assetIndex = await installAssets(parent)
const versionJar = join(MC, 'versions', id, `${id}.jar`)
if (!existsSync(versionJar)) copyFileSync(join(MC, 'versions', manifest.minecraft, `${manifest.minecraft}.jar`), versionJar)

if (has('fresh')) {
  rmSync(join(INST, 'config'), { recursive: true, force: true })
  rmSync(join(INST, 'options.txt'), { force: true })
  console.log('Instância limpa (config/ e options.txt).')
}
// Pasta já instalada (--instance): abre como está, sem trocar mods nem configs.
const count = CUSTOM_INST ? '(instância própria)' : await materialize(ROOT, manifest, INST)
// Como o launcher: tira da incompatibleResourcePacks os packs compatíveis. O Minecraft, ao achar um pack
// compatível nessa lista, só o remove dela e deixa de ligá-lo naquela abertura.
{
  const opts = join(INST, 'options.txt')
  if (existsSync(opts)) {
    const text = readFileSync(opts, 'utf8')
    const fixed = text.replace(/^incompatibleResourcePacks:.*$/m, 'incompatibleResourcePacks:[]')
    if (fixed !== text) writeFileSync(opts, fixed)
  }
}
console.log(`${manifest.name} ${manifest.version}: ${count} mods em ${INST}`)
if (has('install-only')) process.exit(0)

/** Login pelo servidor de sessão do Mirai Launcher: mesmo registro e mesmo authlib-injector que o launcher usa. */
async function sessionLogin(address) {
  const root = `http://${address}`
  const idFile = join(CACHE, 'client', 'client-id')
  if (!existsSync(idFile)) writeFileSync(idFile, randomUUID())
  const res = await fetch(`${root}/mirai/register`, {
    method: 'POST',
    headers: { ...UA, 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname: NAME, clientId: readFileSync(idFile, 'utf8').trim(), model: 'classic', password: arg('password', '') }),
    signal: AbortSignal.timeout(10_000)
  })
  if (!res.ok) throw new Error(`O servidor de sessão ${root} recusou o registro: HTTP ${res.status} ${await res.text()}`)
  const { uuid, accessToken } = await res.json()
  const jar = join(CACHE, 'authlib-injector.jar')
  const meta = await getJson('https://authlib-injector.yushi.moe/artifact/latest.json')
  const ok = existsSync(jar) && createHash('sha256').update(readFileSync(jar)).digest('hex') === meta.checksums.sha256
  if (!ok) {
    await download(meta.download_url, jar)
    if (createHash('sha256').update(readFileSync(jar)).digest('hex') !== meta.checksums.sha256) throw new Error('authlib-injector: SHA-256 não confere')
  }
  console.log(`Sessão ${root}: ${NAME} registrado (${uuid}).`)
  return { uuid: uuid.replace(/-/g, ''), token: accessToken, agent: `-javaagent:${jar}=${root}` }
}
const login = SESSION ? await sessionLogin(SESSION) : null

const natives = join(MC, 'natives', id)
mkdirSync(natives, { recursive: true })
const vars = {
  auth_player_name: NAME,
  version_name: id,
  game_directory: INST,
  assets_root: join(MC, 'assets'),
  assets_index_name: assetIndex,
  auth_uuid: login?.uuid ?? offlineUuid(NAME),
  auth_access_token: login?.token ?? '0',
  clientid: '0',
  auth_xuid: '0',
  user_type: login ? 'mojang' : 'legacy',
  user_properties: '{}',
  version_type: 'release',
  natives_directory: natives,
  launcher_name: 'MiraiPackTest',
  launcher_version: '1',
  classpath: [...libs.map((l) => l.path), versionJar].join(WIN ? ';' : ':'),
  classpath_separator: WIN ? ';' : ':',
  library_directory: join(MC, 'libraries')
}
const jvm = [`-Xmx${MEM}M`, `-Xms${Math.min(1024, MEM)}M`, ...(login ? [login.agent] : []), ...EXTRA_JVM, ...expand(parent.arguments.jvm, vars), ...expand(child.arguments.jvm, vars)]
const game = [...expand(parent.arguments.game, vars), ...expand(child.arguments.game, vars), '--width', WIDTH, '--height', HEIGHT]
if (JOIN) game.push('--quickPlayMultiplayer', JOIN)
else if (arg('world', null)) game.push('--quickPlaySingleplayer', arg('world', null))
const leftover = [...jvm, ...game].filter((a) => /\$\{\w+\}/.test(a))
if (leftover.length) console.log(`Aviso: argumentos sem valor: ${leftover.join(' ')}`)

const argfile = join(CACHE, 'client', 'launch-args.txt')
writeArgfile(argfile, [...jvm, child.mainClass, ...game])
const java = await ensureJava(CACHE, { gui: true })
mkdirSync(join(INST, 'logs'), { recursive: true })
console.log(`Abrindo Minecraft ${manifest.minecraft} + NeoForge ${manifest.neoforge} como ${NAME}${JOIN ? `, entrando em ${JOIN}` : ''}...`)
const started = Date.now()
const proc = abrir(java, [`@${argfile}`], { inst: INST, visivel: has('visivel'), telaCheia: has('tela-cheia'), cwd: INST })
const secs = () => ((Date.now() - started) / 1000).toFixed(0)
let buf = ''
let connecting = false
let joined = false
let dropped = null
let closedByUs = false
const onLine = (line) => {
  if (/ConnectScreen\]: Connecting to /.test(line)) connecting = true
  // Já está no mundo do servidor: o cliente recebeu as conquistas (todo servidor manda ao entrar) ou alguma
  // mensagem de chat. O servidor nem sempre manda chat na entrada, então só o chat não basta.
  if (!joined && JOIN && connecting && /AdvancementTree\/?\]: Loaded \d+ advancements|\[CHAT\]/.test(line)) {
    joined = true
    console.log(`  [${secs()} s] Dentro do servidor${QUIT_AFTER > 0 ? `; o jogo fecha em ${QUIT_AFTER} s` : ''}.`)
    if (QUIT_AFTER > 0) setTimeout(() => { closedByUs = true; proc.kill() }, QUIT_AFTER * 1000)
  }
  if (!joined && !JOIN && QUIT_AFTER > 0 && /Sound engine started/.test(line)) {
    joined = true
    console.log(`  [${secs()} s] No menu principal; o jogo fecha em ${QUIT_AFTER} s.`)
    setTimeout(() => { closedByUs = true; proc.kill() }, QUIT_AFTER * 1000)
  }
  // Queda vinda do servidor ou da rede (tempo esgotado, expulsão). Sair pelo menu não gera esta linha.
  if (joined && !dropped && /Client disconnected with reason: /.test(line)) dropped = line.slice(line.indexOf('reason: ') + 8).slice(0, 160)
  if (/\b(FATAL)\b|Mod Loading has failed|Crash report saved|Exception in thread "main"|Failed to (load|start)/.test(line)) console.log('  ' + line)
  else if (/Connecting to |Joining|Disconnected|disconnect|Loaded \d+ mods|Stopping!|Started the game|Sound engine started|Reloading ResourceManager/.test(line)) console.log(`  [${secs()} s] ${line.slice(0, 220)}`)
}
for (const s of [proc.stdout, proc.stderr]) {
  s.on('data', (d) => {
    buf += d.toString()
    const lines = buf.split(/\r?\n/)
    buf = lines.pop()
    lines.forEach(onLine)
  })
}
proc.on('exit', (code) => {
  console.log(`\nMinecraft fechou (código ${code}) depois de ${secs()} s. Log: ${join(INST, 'logs', 'latest.log')}`)
  if (QUIT_AFTER > 0) {
    if (!joined) console.log(JOIN ? 'Falhou: não chegou a entrar no servidor.' : 'Falhou: não chegou ao menu principal.')
    else if (dropped) console.log(`Falhou: caiu do servidor antes de ${QUIT_AFTER} s (${dropped}).`)
    else if (!closedByUs) console.log(`O jogo foi fechado antes de ${QUIT_AFTER} s, sem queda de conexão.`)
    else console.log(JOIN ? `Passou: ficou ${QUIT_AFTER} s no servidor sem cair.` : 'Passou: chegou ao menu principal.')
    process.exitCode = joined && !dropped && (closedByUs || code === 0) ? 0 : 1
  } else if (code) process.exitCode = 1
})
