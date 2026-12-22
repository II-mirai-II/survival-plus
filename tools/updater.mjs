#!/usr/bin/env node
/**
 * Build do Survival Plus Updater (updater-src/): o instalador e atualizador para quem joga sem o Mirai Launcher.
 *
 *   node tools/updater.mjs              compila o agente Java e o .exe, roda os testes, confere com o Defender e
 *                                       deixa em .cache/updater/ o Survival-Plus-Updater.exe e o updater.json
 *   node tools/updater.mjs --sem-testes pula os testes (só para iterar na interface)
 *   node tools/updater.mjs --publicar   além disso, sobe os dois arquivos no Release "updater" (pré-lançamento) do
 *                                       survival-plus, com o gh (primeiro o .exe, depois o updater.json). Só com o OK
 *                                       do mirai. As cópias nas instâncias se atualizam sozinhas por esse Release.
 *   node tools/updater.mjs --versao=1.0.1 --feed=<pasta>
 *                                       versão de teste da autoatualização: compila com outra versão e grava o .exe e o
 *                                       updater.json na pasta, que vira o "Release" com SPU_TESTE_ATUALIZACAO=<pasta>.
 *                                       Não mexe no .cache/updater nem publica nada.
 *
 * Precisa do .NET SDK 8 (dotnet) e de um JDK (o do Gradle em ~/.gradle/jdks serve). O .exe usa o .NET Framework 4.8,
 * que já vem no Windows 10 e 11.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'updater-src')
const OUT = join(ROOT, '.cache', 'updater')
const has = (name) => process.argv.includes(`--${name}`)
const opt = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const TEST_VERSION = opt('versao')
const FEED = opt('feed') ? resolve(opt('feed')) : null
if ((TEST_VERSION && !FEED) || (FEED && !TEST_VERSION)) {
  console.error('ERRO: --versao= e --feed= andam juntos (versão de teste num feed local).')
  process.exit(1)
}
if (FEED && has('publicar')) {
  console.error('ERRO: versão de teste não se publica.')
  process.exit(1)
}
if (TEST_VERSION && !/^\d+\.\d+\.\d+$/.test(TEST_VERSION)) {
  console.error('ERRO: --versao= no formato 1.2.3.')
  process.exit(1)
}
const REPO = 'II-mirai-II/survival-plus'
const TAG = 'updater'
const EXE_NAME = 'Survival-Plus-Updater.exe'

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts })
  if (r.error) throw r.error
  if (r.status !== 0) {
    console.error(`ERRO: ${cmd} ${args.join(' ')} saiu com ${r.status}`)
    process.exit(1)
  }
}

/* ------------------------------------------------------------------ ferramentas */

function findJdk() {
  const candidates = []
  if (process.env.JAVA_HOME) candidates.push(process.env.JAVA_HOME)
  const gradle = join(homedir(), '.gradle', 'jdks')
  if (existsSync(gradle)) for (const d of readdirSync(gradle)) candidates.push(join(gradle, d))
  for (const dir of candidates) if (existsSync(join(dir, 'bin', 'javac.exe')) && existsSync(join(dir, 'bin', 'jar.exe'))) return dir
  console.error('ERRO: não achei um JDK (javac). Defina JAVA_HOME ou rode um build do Gradle uma vez.')
  process.exit(1)
}

function findDotnet() {
  for (const exe of ['dotnet', 'C:\\Program Files\\dotnet\\dotnet.exe']) {
    try {
      execFileSync(exe, ['--version'], { stdio: 'ignore' })
      return exe
    } catch {}
  }
  console.error('ERRO: .NET SDK não encontrado. Instale com: winget install Microsoft.DotNet.SDK.8')
  process.exit(1)
}

/* ------------------------------------------------------------------ agente Java */

const jdk = findJdk()
const agentDir = join(SRC, 'agente')
const classes = join(agentDir, 'build', 'classes')
rmSync(join(agentDir, 'build'), { recursive: true, force: true })
mkdirSync(classes, { recursive: true })
const javaFiles = []
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) walk(join(d, e.name))
    else if (e.name.endsWith('.java')) javaFiles.push(join(d, e.name))
  }
}
walk(join(agentDir, 'src'))
console.log(`agente: ${javaFiles.length} arquivo(s) Java com o JDK de ${jdk}`)
run(join(jdk, 'bin', 'javac.exe'), ['--release', '8', '-encoding', 'UTF-8', '-nowarn', '-d', classes, ...javaFiles])
// Data fixa: o jar sai igual a cada build, e o .exe que o embute também.
run(join(jdk, 'bin', 'jar.exe'), ['--create', '--file', join(agentDir, 'build', 'agente.jar'), '--manifest', join(agentDir, 'MANIFEST.MF'), '--date=2026-01-01T00:00:02Z', '-C', classes, '.'])

/* ------------------------------------------------------------------ .exe */

const dotnet = findDotnet()
const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' }
const versionProps = TEST_VERSION ? [`/p:Version=${TEST_VERSION}`, `/p:AssemblyVersion=${TEST_VERSION}.0`, `/p:FileVersion=${TEST_VERSION}.0`] : []
run(dotnet, ['build', join(SRC, 'app', 'SurvivalPlusUpdater.csproj'), '-c', 'Release', '-nologo', '-v', 'quiet', '/p:ContinuousIntegrationBuild=true', ...versionProps], { env })
if (!has('sem-testes')) run(dotnet, ['test', join(SRC, 'testes', 'SurvivalPlusUpdater.Tests.csproj'), '-c', 'Release', '-nologo', '-v', 'quiet'], { env })

const built = join(SRC, 'app', 'bin', 'Release', 'net48', 'SurvivalPlusUpdater.exe')
const dest = FEED ?? OUT
mkdirSync(dest, { recursive: true })
const exe = join(dest, EXE_NAME)
copyFileSync(built, exe)
const data = readFileSync(exe)
const sha256 = createHash('sha256').update(data).digest('hex')
const version = TEST_VERSION ?? /<Version>([^<]+)<\/Version>/.exec(readFileSync(join(SRC, 'app', 'SurvivalPlusUpdater.csproj'), 'utf8'))[1]
writeFileSync(join(dest, 'updater.json'), `${JSON.stringify({ version, sha256, size: data.length }, null, 2)}\n`)
if (TEST_VERSION) {
  // O próximo build normal recompila com a versão do .csproj; este garante que o bin/ não fique com a de teste.
  run(dotnet, ['build', join(SRC, 'app', 'SurvivalPlusUpdater.csproj'), '-c', 'Release', '-nologo', '-v', 'quiet', '/p:ContinuousIntegrationBuild=true'], { env })
  console.log(`Versão de teste ${version} em ${dest}. Use com SPU_TESTE_ATUALIZACAO=${dest}`)
}
console.log(`OK: ${exe}`)
console.log(`  versão ${version}, ${(data.length / 1024).toFixed(0)} KB, sha256 ${sha256}`)

/* ------------------------------------------------------------------ Defender */

const mp = 'C:\\Program Files\\Windows Defender\\MpCmdRun.exe'
if (existsSync(mp)) {
  const r = spawnSync(mp, ['-Scan', '-ScanType', '3', '-File', exe, '-DisableRemediation'], { encoding: 'utf8' })
  if (r.status === 0) console.log('  Defender: nenhuma ameaça encontrada.')
  else {
    console.error(`ERRO: o Defender acusou o .exe (código ${r.status}):\n${r.stdout}`)
    process.exit(1)
  }
} else console.log('  (MpCmdRun.exe não encontrado: a análise do Defender foi pulada)')

/* ------------------------------------------------------------------ publicar */

if (has('publicar')) {
  const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  let exists = true
  try {
    gh('release', 'view', TAG, '-R', REPO)
  } catch {
    exists = false
  }
  if (!exists) {
    const notes = join(OUT, 'release-notes.md')
    writeFileSync(notes, [
      '**Survival Plus Updater**: instala e atualiza o Survival Plus no Prism, no Modrinth App, no Minecraft original e no CurseForge, para quem joga sem o Mirai Launcher.',
      '',
      `Baixe o \`${EXE_NAME}\` e abra. Na primeira vez, o Windows pode avisar: clique em **Mais informações** e depois em **Executar assim mesmo**.`,
      '',
      'Este Release fica fixo: o link de download é sempre o mesmo.'
    ].join('\n'))
    run('gh', ['release', 'create', TAG, '-R', REPO, '--prerelease', '--latest=false', '--title', 'Survival Plus Updater', '--notes-file', notes])
  }
  // O .exe antes do updater.json: quem ler o updater.json novo já acha o .exe que bate com ele.
  run('gh', ['release', 'upload', TAG, '-R', REPO, '--clobber', exe])
  run('gh', ['release', 'upload', TAG, '-R', REPO, '--clobber', join(OUT, 'updater.json')])
  console.log(`Publicado: https://github.com/${REPO}/releases/download/${TAG}/${EXE_NAME}`)
}
