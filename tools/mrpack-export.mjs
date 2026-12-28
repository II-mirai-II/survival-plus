#!/usr/bin/env node
/**
 * Gera o Survival Plus no formato .mrpack (modpack do Modrinth), para quem não usa o Mirai Launcher.
 * O Prism Launcher e o Modrinth App importam o arquivo direto (o Prism aceita até o link).
 *
 *   node tools/mrpack-export.mjs                 gera .cache/modpack/Survival-Plus.mrpack (rode depois do build e do push)
 *   node tools/mrpack-export.mjs --check-urls    também confere que cada link de download responde
 *   node tools/mrpack-export.mjs --install=DIR   instala o .mrpack gerado em DIR, como o Prism faria (teste)
 *   node tools/mrpack-export.mjs --allow-unpushed  gera mesmo com o commit fora do GitHub (só para teste local)
 *   node tools/mrpack-export.mjs --sem-anterior    não lê o .mrpack publicado para o histórico (só para teste local)
 *
 * O .mrpack não leva jar: cada arquivo aponta para o MESMO link e o MESMO hash que o Mirai Launcher baixa
 * (Modrinth, ou o repositório no GitHub preso ao commit, para os jars do CurseForge e os mods do grupo).
 * Por isso a instalação sai igual à do launcher. Vão em overrides/ só os textos do pack: configs,
 * options.txt, servers.dat e os arquivos de gráficos.
 *
 * O que o launcher faz por máquina vira um padrão fixo: gráficos no nível "medio" (shader Complementary no
 * perfil LOW, e os outros shaders do pack já ajustados para o mesmo nível), teclas do keybinds.json (o build já as grava no options.txt) e os resource packs ligados.
 * Só no .mrpack: CustomSkinLoader, para ver as skins de quem usa o launcher (servidor de sessão, rota /csl/).
 *
 * Também vai na raiz do zip o survival-plus.json, lido pelo Survival Plus Updater (updater-src/): a regra de cada
 * arquivo de overrides/ ("sempre" ou "primeira", a marca overwrite do mirai-pack.json, a mesma do launcher), as
 * teclas e os resource packs do pack e "known", os sha1 já publicados de cada caminho (histórico git do
 * mirai-pack.json e o .mrpack anterior). O Prism e o Modrinth App ignoram arquivos fora de overrides/.
 *
 * Rode numa cópia limpa do que está publicado (o commit precisa estar no GitHub, senão os links dos
 * arquivos do repositório não existem).
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateRawSync } from 'node:zlib'
import { horizonToml, readHorizon } from './lib/horizonte.mjs'
import { openZip } from './lib/zip.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache')
const OUT = join(CACHE, 'modpack', 'Survival-Plus.mrpack')
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=')
const has = (name) => process.argv.includes(`--${name}`)
const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }

const cfg = JSON.parse(readFileSync(join(ROOT, 'pack.config.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(join(ROOT, 'mirai-pack.json'), 'utf8'))

/** Nível de gráficos fixo (o launcher escolhe pela máquina; aqui não dá). */
const PRESET = 'medio'
/**
 * O horizonte para quem puser o Distant Horizons à mão: longe, no ajuste que pesa menos (a distância quase não pesa). Os
 * fios são os do launcher num PC de 12 (horizonThreads); a metade, que é o padrão do mod, pesa demais na primeira vez.
 */
const HORIZON = { distance: 256, quality: 'baixa', shader: 'complementary', threads: 3 }
const SESSION_CSL = 'http://100.96.77.4:25585/csl/'
/** Formato de resource pack do Minecraft 1.21.1. */
const PACK_FORMAT = 34

const errors = []
const base = (p) => p.slice(p.lastIndexOf('/') + 1)
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim()
const sha = (algo, buf) => createHash(algo).update(buf).digest('hex')

/* ------------------------------------------------------------------ commit publicado */

const commit = git('rev-parse', 'HEAD')
const repo = cfg.repo ?? 'II-mirai-II/survival-plus'
if (!has('allow-unpushed')) {
  git('fetch', '-q', 'origin')
  if (git('rev-parse', 'origin/main') !== commit) errors.push(`O commit ${commit.slice(0, 7)} não é o origin/main: rode numa cópia limpa do que está publicado.`)
  if (git('status', '--porcelain', '--untracked-files=no')) errors.push('Há mudanças sem commit: rode numa cópia limpa do que está publicado.')
}
const rawUrl = (path) => `https://raw.githubusercontent.com/${repo}/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`

/* ------------------------------------------------------------------ arquivos */

async function download(url) {
  const res = await fetch(url, { headers: UA })
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`)
  return Buffer.from(await res.arrayBuffer())
}

/** Conteúdo de um arquivo do manifesto: do repositório, da instância do test-client ou baixado. */
const contentCache = new Map()
async function content(f) {
  if (contentCache.has(f.path)) return contentCache.get(f.path)
  let buf = null
  if (!f.url) buf = readFileSync(join(ROOT, f.path))
  else {
    const local = join(CACHE, 'client', 'instance', f.path)
    if (existsSync(local)) {
      const b = readFileSync(local)
      if (sha('sha1', b) === f.sha1) buf = b
    }
    buf ??= await download(f.url)
  }
  if (f.sha1 && sha('sha1', buf) !== f.sha1) throw new Error(`${f.path}: SHA-1 diferente do manifesto`)
  contentCache.set(f.path, buf)
  return buf
}

const files = [] // entradas do modrinth.index.json
const overrides = new Map() // caminho no jogo -> Buffer

async function pool(items, fn, n = 8) {
  const queue = [...items]
  await Promise.all(Array.from({ length: n }, async () => {
    while (queue.length) await fn(queue.shift())
  }))
}

await pool(manifest.files, async (f) => {
  const top = f.path.split('/')[0]
  const binary = ['mods', 'resourcepacks', 'shaderpacks'].includes(top)
  if (f.path === 'options.txt') return
  if (!binary) return void overrides.set(f.path, await content(f))
  const buf = await content(f)
  files.push({
    path: f.path,
    hashes: { sha1: sha('sha1', buf), sha512: sha('sha512', buf) },
    env: { client: 'required', server: 'unsupported' },
    downloads: [f.url ?? rawUrl(f.path)],
    fileSize: buf.length
  })
})

// Só no .mrpack: CustomSkinLoader (versão mais nova para o Minecraft e o NeoForge do pack, no Modrinth).
{
  const q = `loaders=${encodeURIComponent('["neoforge"]')}&game_versions=${encodeURIComponent(JSON.stringify([manifest.minecraft]))}`
  const res = await fetch(`https://api.modrinth.com/v2/project/customskinloader/version?${q}`, { headers: UA }).catch(() => null)
  const versions = res?.ok ? await res.json() : []
  const v = versions.find((x) => x.version_type === 'release') ?? versions[0]
  const file = v?.files.find((x) => x.primary) ?? v?.files[0]
  if (!file) errors.push('CustomSkinLoader: nenhuma versão para este Minecraft e NeoForge no Modrinth.')
  else {
    files.push({
      path: `mods/${file.filename}`,
      hashes: { sha1: file.hashes.sha1, sha512: file.hashes.sha512 },
      env: { client: 'required', server: 'unsupported' },
      downloads: [file.url],
      fileSize: file.size
    })
    overrides.set('CustomSkinLoader/ExtraList/SurvivalPlus.json', Buffer.from(`${JSON.stringify({ name: 'SurvivalPlus', type: 'CustomSkinAPI', root: SESSION_CSL }, null, 2)}\n`))
  }
}

/* ------------------------------------------------------------------ options.txt, shader e Iris no nível fixo */

function setOption(text, key, value) {
  const re = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:.*$`, 'm')
  return re.test(text) ? text.replace(re, () => `${key}:${value}`) : `${text.replace(/\n?$/, '\n')}${key}:${value}\n`
}

function parseProperties(text) {
  const out = new Map()
  for (const line of text.replace(/\r\n/g, '\n').replace(/\\\n\s*/g, '').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#') || t.startsWith('!')) continue
    const m = t.match(/^([^=:\s]+)\s*[=:\s]\s*(.*)$/)
    if (m) out.set(m[1], m[2])
  }
  return out
}

/** Opções de um perfil do shaders.properties (mesma regra do launcher: profile.X pode incluir outro perfil). */
function profileOptions(propsText, profile) {
  const props = parseProperties(propsText)
  const expand = (name, seen) => {
    const raw = props.get(`profile.${name}`)
    if (raw === undefined || seen.has(name)) return raw === undefined ? null : {}
    seen.add(name)
    const out = {}
    for (const token of raw.split(/\s+/).filter(Boolean)) {
      if (token.startsWith('profile.')) Object.assign(out, expand(token.slice(8), seen) ?? {})
      else if (/^!?program\./.test(token)) continue
      else if (token.startsWith('!')) out[token.slice(1)] = 'false'
      else {
        const m = token.match(/^([^=:]+)[=:](.*)$/)
        if (m) out[m[1]] = m[2]
        else out[token] = 'true'
      }
    }
    return out
  }
  return expand(profile, new Set())
}

const preset = cfg.client?.presets?.[PRESET]
if (!preset) errors.push(`pack.config.json: client.presets.${PRESET} não existe.`)

let options = readFileSync(join(ROOT, 'options.txt'), 'utf8').replace(/\r\n/g, '\n')
for (const [k, v] of Object.entries(preset?.options ?? {})) options = setOption(options, k, v)

// Resource pack de formato antigo: o Minecraft só o liga se ele também estiver em incompatibleResourcePacks.
{
  const incompatible = []
  for (const f of manifest.files.filter((x) => x.path.startsWith('resourcepacks/'))) {
    const meta = openZip(await content(f)).read('pack.mcmeta')
    const pack = meta ? JSON.parse(meta.toString('utf8').replace(/^\uFEFF/, '')).pack : null
    if (!pack) continue
    const r = pack.supported_formats
    const [min, max] = Array.isArray(r) ? r : r && typeof r === 'object' ? [r.min_inclusive, r.max_inclusive] : typeof r === 'number' ? [r, r] : [pack.pack_format, pack.pack_format]
    if (!(PACK_FORMAT >= Math.min(min, pack.pack_format) && PACK_FORMAT <= Math.max(max, pack.pack_format))) incompatible.push(`file/${base(f.path)}`)
  }
  options = setOption(options, 'incompatibleResourcePacks', JSON.stringify(incompatible))
}
overrides.set('options.txt', Buffer.from(options))

// Um .txt do Iris para cada shader do pack, no nível fixo: quem trocar de shader no jogo já o encontra no ponto certo.
async function shaderSettings(shaderPath, { profile, shaderOptions }) {
  const sf = manifest.files.find((x) => x.path === shaderPath)
  let prof = {}
  if (profile) {
    const props = sf ? openZip(await content(sf)).read('shaders/shaders.properties') : null
    prof = props ? profileOptions(props.toString('utf8'), profile) : null
  }
  if (!sf || !prof) return void errors.push(`Shader: perfil ${profile} não encontrado em ${shaderPath}.`)
  const values = { ...prof, ...(shaderOptions ?? {}) }
  const txt = [`# ${profile ? `Perfil ${profile}` : 'Ajustes'} do Survival Plus (nivel ${PRESET})`, ...Object.entries(values).map(([k, v]) => `${k}=${v}`)].join('\n')
  overrides.set(`shaderpacks/${base(shaderPath)}.txt`, Buffer.from(`${txt}\n`))
}
const defaultShader = manifest.client?.presets?.[PRESET]?.shader
for (const s of manifest.client?.shaders ?? []) if (s.source.type === 'pack' && s.file !== defaultShader) await shaderSettings(s.file, s.levels[PRESET])

// Shader do nível: o perfil do Complementary, e o shader escolhido no iris.properties.
if (preset?.shader) {
  const shaderPath = defaultShader ?? manifest.client?.graphics?.[PRESET]?.shader ?? manifest.files.find((x) => x.path.startsWith('shaderpacks/'))?.path
  await shaderSettings(shaderPath, preset)
  if (shaderPath) {
    const name = base(shaderPath)
    const iris = readFileSync(join(ROOT, 'config/iris.properties'), 'utf8')
      .replace(/^shaderPack=.*$/m, `shaderPack=${name}`)
      .replace(/^enableShaders=.*$/m, 'enableShaders=true')
    overrides.set('config/iris.properties', Buffer.from(iris))
  }
}

// Opções do Sodium do nível (o launcher as grava no jogo de cada um). O que não está aqui o Sodium completa com o padrão.
if (Object.keys(preset?.sodium ?? {}).length) {
  const sodium = {}
  for (const [path, value] of Object.entries(preset.sodium)) {
    const keys = path.split('.')
    let node = sodium
    for (const k of keys.slice(0, -1)) node = node[k] ??= {}
    node[keys.at(-1)] = /^-?\d+$/.test(value) ? Number(value) : value === 'true' || value === 'false' ? value === 'true' : value
  }
  overrides.set('config/sodium-options.json', Buffer.from(`${JSON.stringify(sodium, null, 2)}\n`))
}

// Horizonte distante: no launcher é um botão; aqui, o jogador põe o jar à mão se quiser (o link está no LEIA-ME do zip e
// no 🎮・como-jogar). A configuração já vai pronta e, sem o mod, não faz nada.
if (cfg.client?.horizon) {
  const { horizon } = readHorizon(ROOT, cfg.client.horizon)
  overrides.set(horizon.config.file, Buffer.from(horizonToml(horizon, HORIZON, [
    'Survival Plus: configuração do Distant Horizons, um mod opcional que desenha o terreno a quilômetros de distância.',
    'Sem o mod na pasta mods, este arquivo não faz nada. O mod completa o que falta aqui com o padrão dele.'
  ])))
}

/* ------------------------------------------------------------------ survival-plus.json (Survival Plus Updater) */

/** O que o .mrpack grava além do mirai-pack.json: a regra de cada um. */
const EXTRA_RULES = { 'CustomSkinLoader/ExtraList/SurvivalPlus.json': 'sempre' }

/**
 * Versão mínima do Survival Plus Updater para este pack. Suba quando o pack depender de um ajuste do Updater (regra
 * nova, correção na sincronização): quem tem uma cópia mais velha se atualiza pelo Release "updater" antes de aplicar
 * o pack. Publique o Updater novo ANTES do pack que pede por ele.
 */
const MIN_UPDATER = '1.0.0'

/** Caminho -> sha1 já publicados (o atual, o de cada versão do launcher e o de cada .mrpack). */
const known = new Map()
const addKnown = (path, sha1) => {
  if (!path || !/^[0-9a-f]{40}$/i.test(sha1 ?? '')) return
  if (!known.has(path)) known.set(path, new Set())
  known.get(path).add(sha1.toLowerCase())
}

/**
 * Mapa de teclas de cada revisão do keybinds.json. Numa instância sem registro (importada só pelo .mrpack), o
 * Updater descobre por ele qual revisão está no options.txt e, daí, quais teclas o jogador trocou.
 */
const keybindsHistory = {}

// O que o Mirai Launcher instalou em cada versão: histórico do mirai-pack.json no git (sem a API do GitHub).
for (const c of git('log', '--format=%H', '--', 'mirai-pack.json').split('\n').filter(Boolean)) {
  try {
    const old = JSON.parse(execFileSync('git', ['show', `${c}:mirai-pack.json`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))
    for (const f of old.files ?? []) addKnown(f.path, f.sha1)
    const kb = old.client?.keybinds
    if (kb?.revision && kb.keys && !keybindsHistory[kb.revision]) keybindsHistory[kb.revision] = kb.keys
  } catch {
    // commit com o arquivo quebrado ou ausente: não há o que aproveitar
  }
}

// O que o .mrpack publicado gravou (options.txt e iris.properties do nível fixo, o .txt do shader, o CustomSkinLoader),
// mais o histórico que ele já trazia.
if (!has('sem-anterior')) {
  const url = `https://github.com/${repo}/releases/latest/download/Survival-Plus.mrpack`
  try {
    const prev = openZip(await download(url))
    const index = JSON.parse(prev.read('modrinth.index.json').toString('utf8'))
    for (const f of index.files ?? []) addKnown(f.path, f.hashes?.sha1)
    for (const name of prev.names()) {
      if (name.startsWith('overrides/') && !name.endsWith('/')) addKnown(name.slice('overrides/'.length), sha('sha1', prev.read(name)))
    }
    const meta = prev.read('survival-plus.json')
    if (meta) for (const [p, list] of Object.entries(JSON.parse(meta.toString('utf8')).known ?? {})) for (const h of list) addKnown(p, h)
  } catch (err) {
    errors.push(`Não deu para ler o .mrpack publicado (${url}): ${err.message}. Sem ele o Updater não reconhece os arquivos do .mrpack anterior (use --sem-anterior só em teste).`)
  }
}

for (const f of files) addKnown(f.path, f.hashes.sha1)
for (const [p, data] of overrides) addKnown(p, sha('sha1', data))

const rules = {}
for (const p of overrides.keys()) {
  const f = manifest.files.find((x) => x.path === p)
  rules[p] = f ? (f.overwrite === false ? 'primeira' : 'sempre') : (EXTRA_RULES[p] ?? 'primeira')
}

const updaterMeta = {
  formatVersion: 1,
  minUpdater: MIN_UPDATER,
  name: manifest.name,
  version: manifest.version,
  commit,
  minecraft: manifest.minecraft,
  neoforge: manifest.neoforge,
  rules: Object.fromEntries(Object.entries(rules).sort(([a], [b]) => a.localeCompare(b))),
  client: {
    ...(manifest.client?.keybinds ? { keybinds: manifest.client.keybinds } : {}),
    resourcePacks: manifest.client?.resourcePacks ?? []
  },
  keybindsHistory: { ...keybindsHistory, ...(manifest.client?.keybinds ? { [manifest.client.keybinds.revision]: manifest.client.keybinds.keys } : {}) },
  known: Object.fromEntries([...known].sort(([a], [b]) => a.localeCompare(b)).map(([p, set]) => [p, [...set].sort()]))
}

/* ------------------------------------------------------------------ conferências */

if (has('check-urls')) {
  await pool(files, async (f) => {
    const res = await fetch(f.downloads[0], { method: 'HEAD', headers: UA, redirect: 'follow' }).catch(() => null)
    if (!res?.ok) errors.push(`${f.path}: o link não responde (${res?.status ?? 'sem resposta'}): ${f.downloads[0]}`)
  })
}

if (errors.length) {
  console.error(`ERROS (${errors.length}):`)
  for (const e of errors) console.error(`  - ${e}`)
  console.error('O .mrpack não foi gerado.')
  process.exit(1)
}

/* ------------------------------------------------------------------ .mrpack */

const index = {
  formatVersion: 1,
  game: 'minecraft',
  versionId: manifest.version,
  name: manifest.name,
  summary: 'Servidor Survival Plus do grupo do mirai. Para entrar, você precisa do convite do Tailscale e da liberação do mirai.',
  files: files.sort((a, b) => a.path.localeCompare(b.path)),
  dependencies: { minecraft: manifest.minecraft, neoforge: manifest.neoforge }
}

function zip(list) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const { name, data } of list) {
    const nameBuf = Buffer.from(name, 'utf8')
    const packed = deflateRawSync(data, { level: 9 })
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(8, 8)
    local.writeUInt16LE(33, 12) // 1980-01-01
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(packed.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    locals.push(local, nameBuf, packed)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt16LE(33, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(packed.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt32LE(offset, 42)
    centrals.push(central, nameBuf)
    offset += 30 + nameBuf.length + packed.length
  }
  const size = centrals.reduce((n, b) => n + b.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(list.length, 8)
  end.writeUInt16LE(list.length, 10)
  end.writeUInt32LE(size, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, ...centrals, end])
}

const entries = [
  { name: 'modrinth.index.json', data: Buffer.from(`${JSON.stringify(index, null, 2)}\n`) },
  { name: 'survival-plus.json', data: Buffer.from(`${JSON.stringify(updaterMeta)}\n`) },
  ...[...overrides].map(([p, data]) => ({ name: `overrides/${p}`, data }))
].sort((a, b) => (a.name < b.name ? -1 : 1))

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, zip(entries))
const fromRepo = files.filter((f) => f.downloads[0].includes('raw.githubusercontent.com')).length
console.log(`OK: ${OUT}`)
console.log(`  ${manifest.name} ${manifest.version} (commit ${commit.slice(0, 7)}), Minecraft ${manifest.minecraft}, NeoForge ${manifest.neoforge}`)
console.log(`  ${files.length} arquivos para baixar (${fromRepo} do repositório no GitHub, o resto do Modrinth), ${overrides.size} em overrides`)
console.log(`  survival-plus.json: ${Object.values(rules).filter((r) => r === 'sempre').length} overrides "sempre", ${Object.values(rules).filter((r) => r === 'primeira').length} "primeira", ${known.size} caminhos com histórico`)
console.log('Agora gere o pack completo em zip (a última opção, tudo à mão), que vai no mesmo Release: node tools/pack-completo.mjs')

/* ------------------------------------------------------------------ teste: instalar como o Prism */

const target = arg('install')
if (target) {
  const dir = resolve(target)
  await pool(files, async (f) => {
    const buf = await download(f.downloads[0])
    if (sha('sha512', buf) !== f.hashes.sha512) throw new Error(`${f.path}: SHA-512 diferente ao baixar ${f.downloads[0]}`)
    mkdirSync(dirname(join(dir, f.path)), { recursive: true })
    writeFileSync(join(dir, f.path), buf)
  })
  for (const [p, data] of overrides) {
    mkdirSync(dirname(join(dir, p)), { recursive: true })
    writeFileSync(join(dir, p), data)
  }
  console.log(`Instalado em ${dir}: ${files.length} baixados (hashes conferidos) e ${overrides.size} de overrides.`)
}
