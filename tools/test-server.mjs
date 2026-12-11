#!/usr/bin/env node
/**
 * Sobe um servidor NeoForge local com exatamente o que está em mirai-server.json e confere se ele chega ao "Done".
 *
 *   node tools/test-server.mjs          mundo novo a cada teste (testa a geração de mundo)
 *   node tools/test-server.mjs --keep   reaproveita o mundo do teste anterior
 *   node tools/test-server.mjs --fresh  apaga config/ do servidor antes (= primeira instalação, aplica os configs do pack)
 *   node tools/test-server.mjs --stay=30  fica ligado até 30 min para um cliente entrar (porta 25599, offline);
 *                                         desliga antes se o arquivo .cache/stop-server aparecer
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
const TIMEOUT_MIN = 15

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
writeServerProperties(serverDir, { force: { ...SERVER_PROPERTIES, 'online-mode': 'false', 'server-port': '25599', 'spawn-protection': '0' } })
if (!KEEP) rmSync(join(serverDir, 'world'), { recursive: true, force: true })

console.log(`Subindo servidor com ${count} mods (até ${TIMEOUT_MIN} min)...`)
const started = Date.now()
const proc = spawn(java, ['-Xmx6G', `@${argsFile}`, 'nogui'], { cwd: serverDir })
let done = false
let tail = []
const onLine = (line) => {
  tail.push(line)
  if (tail.length > 80) tail = tail.slice(-80)
  if (/\b(ERROR|FATAL)\b|Exception|Mod Loading has failed/.test(line)) console.log('  ' + line)
  if (done && STAY_MIN && /joined the game|left the game|lost connection|logged in with|<[^>]+>|Disconnecting|kicked/i.test(line)) console.log('  ' + line)
  if (!done && /Done \([\d.,]+s\)! For help/.test(line)) {
    done = true
    console.log(`\nOK: servidor iniciou em ${((Date.now() - started) / 1000).toFixed(0)} s.${STAY_MIN ? ` Aguardando jogadores em localhost:25599 por até ${STAY_MIN} min.` : ' Desligando...'}`)
    if (!STAY_MIN) proc.stdin.write('stop\n')
    else {
      rmSync(STOP_FILE, { force: true })
      const stopAt = Date.now() + STAY_MIN * 60_000
      const poll = setInterval(() => {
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
