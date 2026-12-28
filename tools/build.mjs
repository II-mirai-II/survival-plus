#!/usr/bin/env node
/**
 * Monta o modpack a partir de pack.config.json.
 *
 *   node tools/build.mjs            resolve (mantendo versões travadas), confere e gera os arquivos
 *   node tools/build.mjs --update   atualiza todos os mods para a versão mais nova compatível
 *   node tools/build.mjs --no-check pula o download dos jars e a checagem de dependências
 *
 * Gera: mods.lock.json (versões travadas), mirai-pack.json (manifesto do Mirai Launcher) e MODS.md (lista).
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { horizonCatalog, readHorizon } from './lib/horizonte.mjs'
import { compareVersions, inRange, readJarInfo } from './lib/modinfo.mjs'
import { buildLocalResourcePacks } from './lib/packzip.mjs'
import { buildQuests } from './lib/quests.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ARGS = new Set(process.argv.slice(2))
const UPDATE = ARGS.has('--update')
const CHECK = !ARGS.has('--no-check')
const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }
const API = 'https://api.modrinth.com/v2'
const CACHE = join(ROOT, '.cache')

const cfg = JSON.parse(readFileSync(join(ROOT, 'pack.config.json'), 'utf8'))
const lockPath = join(ROOT, 'mods.lock.json')
const oldLock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, 'utf8')) : { mods: [] }
const locked = new Map(oldLock.mods.map((m) => [m.projectId, m]))

const errors = []
const warnings = []
const sha1 = (buf) => createHash('sha1').update(buf).digest('hex')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/* ------------------------------------------------------------------ HTTP */

async function fetchRetry(url, opts = {}, tries = 5) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60_000), ...opts })
      if (res.status === 429 || res.status >= 500) throw Object.assign(new Error(`HTTP ${res.status}`), { retry: true })
      return res
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${e.message}`)
      await sleep(1000 * i * i)
    }
  }
}

async function getJson(url) {
  const res = await fetchRetry(url)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

async function pool(queue, worker, n = 8) {
  const running = new Set()
  await new Promise((done, fail) => {
    const next = () => {
      while (running.size < n && queue.length) {
        const p = worker(queue.shift())
          .catch(fail)
          .finally(() => {
            running.delete(p)
            next()
          })
        running.add(p)
      }
      if (!running.size && !queue.length) done()
    }
    next()
  })
}

/* ------------------------------------------------------------------ Modrinth */

const projectCache = new Map()

async function getProjects(ids) {
  const out = []
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50)
    out.push(...((await getJson(`${API}/projects?ids=${encodeURIComponent(JSON.stringify(chunk))}`)) ?? []))
  }
  for (const p of out) projectCache.set(p.id, p)
  return out
}

async function getProject(id) {
  if (!projectCache.has(id)) projectCache.set(id, await getJson(`${API}/project/${id}`))
  return projectCache.get(id)
}

function loadersFor(type) {
  if (type === 'shader') return ['iris']
  if (type === 'resourcepack') return ['minecraft']
  return ['neoforge']
}

function folderFor(type) {
  if (type === 'shader') return 'shaderpacks'
  if (type === 'resourcepack') return 'resourcepacks'
  return 'mods'
}

/**
 * Lado de um projeto pelo que o autor declara no Modrinth, corrigível em pack.config.json ("sides").
 * "optional" de um lado e "required" do outro = funciona sem estar naquele lado: fica só onde é obrigatório.
 */
function sideOf(p) {
  const override = cfg.sides?.[p.slug]
  if (override) return override
  if (p.project_type !== 'mod') return 'cliente'
  const c = p.client_side
  const s = p.server_side
  if (c === 'unsupported') return 'servidor'
  if (s === 'unsupported') return 'cliente'
  if (c === 'optional' && s === 'required') return 'servidor'
  if (c === 'required' && s === 'optional') return 'cliente'
  return 'ambos'
}

const onSide = (side, where) => side === 'ambos' || side === where
const SIDES = ['cliente', 'servidor']

/**
 * Lado final: escolhidos ficam no lado próprio; dependências vão para todo lado em que algum mod que as exige
 * estiver (transitivo), sem entrar num lado que o autor declara "unsupported". O lado escrito em "sides" é a
 * palavra final: a dependência não o amplia (ex.: os binários do Watermedia, que o neoforge.mods.toml exige só
 * no cliente, mas o Modrinth marca nos dois lados).
 */
function applySides(mods) {
  const need = new Map()
  for (const m of mods) {
    const fixed = m.explicit || cfg.sides?.[m.slug]
    need.set(m.slug, new Set(fixed ? SIDES.filter((w) => onSide(m.ownSide, w)) : []))
  }
  for (let changed = true; changed; ) {
    changed = false
    for (const m of mods) {
      if (cfg.sides?.[m.slug]) continue
      const mine = need.get(m.slug)
      for (const by of m.requiredBy) {
        for (const w of need.get(by) ?? []) {
          if (!mine.has(w) && m.allowed.includes(w)) {
            mine.add(w)
            changed = true
          }
        }
      }
    }
  }
  for (const m of mods) {
    const n = need.get(m.slug)
    m.side = n.size === 2 ? 'ambos' : n.size === 1 ? [...n][0] : m.ownSide
  }
}

/* ------------------------------------------------------------------ Resolução */

async function resolveAll() {
  const wanted = []
  for (const [category, list] of Object.entries(cfg.mods)) for (const slug of list) wanted.push({ slug, category })

  const dup = wanted.map((w) => w.slug).filter((s, i, a) => a.indexOf(s) !== i)
  if (dup.length) errors.push(`Slugs repetidos em pack.config.json: ${[...new Set(dup)].join(', ')}`)

  const projects = await getProjects(wanted.map((w) => w.slug))
  const bySlug = new Map(projects.map((p) => [p.slug, p]))
  const byId = new Map(projects.map((p) => [p.id, p]))

  const queue = []
  for (const w of wanted) {
    const p = bySlug.get(w.slug) ?? byId.get(w.slug)
    if (!p) errors.push(`"${w.slug}" não existe no Modrinth (confira o slug).`)
    else queue.push({ project: p, category: w.category, explicit: true, by: null })
  }

  const seen = new Set()
  const requiredBy = new Map()
  const chosen = new Map()
  const incompatible = []

  await pool(queue, async ({ project: p, category, explicit, by }) => {
    if (by) (requiredBy.get(p.id) ?? requiredBy.set(p.id, new Set()).get(p.id)).add(by)
    if (seen.has(p.id)) return
    seen.add(p.id)

    const q = `loaders=${encodeURIComponent(JSON.stringify(loadersFor(p.project_type)))}&game_versions=${encodeURIComponent(JSON.stringify([cfg.minecraft]))}`
    const versions = (await getJson(`${API}/project/${p.id}/version?${q}`)) ?? []
    if (!versions.length) {
      errors.push(`${p.title} (${p.slug}) não tem versão para ${cfg.minecraft} ${loadersFor(p.project_type)[0]}${by ? ` (exigido por ${by})` : ''}.`)
      return
    }

    const pin = cfg.pins?.[p.slug]
    const lock = locked.get(p.id)
    let v
    if (pin) {
      v = versions.find((x) => x.version_number === pin || x.id === pin)
      if (!v) errors.push(`Versão fixada "${pin}" de ${p.slug} não encontrada.`)
    } else if (lock && !UPDATE) v = versions.find((x) => x.id === lock.versionId)
    v ??= versions.find((x) => x.version_type === 'release') ?? versions.find((x) => x.version_type === 'beta') ?? versions[0]
    if (v.version_type !== 'release') warnings.push(`${p.title}: usando versão ${v.version_type} (${v.version_number}).`)

    const file = v.files.find((f) => f.primary) ?? v.files[0]
    chosen.set(p.id, {
      slug: p.slug,
      title: p.title,
      projectId: p.id,
      type: p.project_type,
      category: explicit ? category : 'dependências',
      explicit,
      ownSide: sideOf(p),
      allowed: p.project_type !== 'mod' ? ['cliente'] : SIDES.filter((w) => (w === 'cliente' ? p.client_side : p.server_side) !== 'unsupported'),
      versionId: v.id,
      versionNumber: v.version_number,
      versionType: v.version_type,
      published: v.date_published.slice(0, 10),
      path: `${folderFor(p.project_type)}/${file.filename}`,
      url: file.url,
      sha1: file.hashes.sha1,
      size: file.size,
      latest: versions[0].id === v.id ? undefined : versions[0].version_number
    })

    for (const d of v.dependencies ?? []) {
      let pid = d.project_id
      if (!pid && d.version_id) pid = (await getJson(`${API}/version/${d.version_id}`))?.project_id
      if (!pid) continue
      if (d.dependency_type === 'required') {
        const dp = await getProject(pid)
        if (dp) queue.push({ project: dp, category: 'dependências', explicit: false, by: p.slug })
      } else if (d.dependency_type === 'incompatible') incompatible.push({ from: p, pid })
    }
  })

  for (const { from, pid } of incompatible) {
    if (chosen.has(pid)) warnings.push(`Modrinth: ${from.title} se declara incompatível com ${chosen.get(pid).title}.`)
  }
  const mods = [...chosen.values()]
  for (const m of mods) m.requiredBy = [...(requiredBy.get(m.projectId) ?? [])].sort()
  applySides(mods)
  for (const m of mods) {
    delete m.allowed
    if (m.ownSide === m.side) delete m.ownSide
  }
  return mods.sort((a, b) => a.slug.localeCompare(b.slug))
}

/* ------------------------------------------------------------------ CurseForge (API oficial com CF_API_KEY, senão CFWidget) */

const CF_KEY = process.env.CF_API_KEY
const CF_CLASS = { 'mc-mods': 6, 'texture-packs': 12, shaders: 6552 }

async function lookupCurseforge(section, cfSlug) {
  if (CF_KEY) {
    const url = `https://api.curseforge.com/v1/mods/search?gameId=432&classId=${CF_CLASS[section]}&slug=${encodeURIComponent(cfSlug)}`
    const res = await fetchRetry(url, { headers: { ...UA, 'x-api-key': CF_KEY, Accept: 'application/json' } })
    if (!res.ok) throw new Error(`CurseForge API: HTTP ${res.status}`)
    const hit = (await res.json()).data?.[0]
    return hit ? { title: hit.name, downloads: hit.downloadCount, at: Date.now() } : null
  }
  const res = await fetchRetry(`https://api.cfwidget.com/minecraft/${section}/${cfSlug}`)
  const j = res.status === 200 ? await res.json() : null
  return j?.downloads?.total != null ? { title: j.title, downloads: j.downloads.total, at: Date.now() } : null
}

async function curseforgeDownloads(mods) {
  const cachePath = join(CACHE, 'curseforge.json')
  const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, 'utf8')) : {}
  const week = 7 * 24 * 3600 * 1000
  const section = { mod: 'mc-mods', resourcepack: 'texture-packs', shader: 'shaders' }

  await pool(
    mods.filter((m) => m.explicit),
    async (m) => {
      const cfSlug = cfg.curseforgeSlugs?.[m.slug] ?? m.slug
      const manual = cfg.curseforgeManual?.[m.slug]
      if (manual) return void (m.curseforge = { slug: cfSlug, title: m.title, downloads: manual, manual: true })
      const key = `${section[m.type] ?? 'mc-mods'}/${cfSlug}`
      let hit = cache[key]
      if (!hit || Date.now() - hit.at > week) {
        hit = null
        for (let i = 0; i < 2 && !hit?.downloads; i++) {
          if (i) await sleep(3000)
          try {
            hit = await lookupCurseforge(section[m.type] ?? 'mc-mods', cfSlug)
          } catch (e) {
            warnings.push(`CurseForge: ${e.message}`)
          }
        }
        if (hit?.downloads) cache[key] = hit
      }
      m.curseforge = hit?.downloads ? { slug: cfSlug, title: hit.title, downloads: hit.downloads } : { slug: cfSlug, downloads: null }
    },
    4
  )
  mkdirSync(CACHE, { recursive: true })
  writeFileSync(cachePath, JSON.stringify(cache, null, 2))

  const min = cfg.minCurseForgeDownloads ?? 0
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')
  for (const m of mods.filter((x) => x.explicit)) {
    const cf = m.curseforge
    if (cf.downloads == null) warnings.push(`CurseForge: não achei "${cf.slug}" (${m.title}). Defina curseforgeSlugs["${m.slug}"].`)
    else {
      if (cf.downloads < min) warnings.push(`CurseForge: ${m.title} tem ${cf.downloads.toLocaleString('pt-BR')} downloads (mínimo ${min.toLocaleString('pt-BR')}).`)
      const [a, b] = [norm(cf.title), norm(m.title)]
      if (!a.includes(b.slice(0, 6)) && !b.includes(a.slice(0, 6))) warnings.push(`CurseForge: "${cf.slug}" é "${cf.title}", confira se é o mesmo que "${m.title}".`)
    }
  }
}

/* ------------------------------------------------------------------ Arquivos locais */

const LOCAL_DIRS = ['mods', 'config', 'defaultconfigs', 'global_packs', 'kubejs', 'resourcepacks', 'shaderpacks']
const LOCAL_ROOT_FILES = ['options.txt', 'servers.dat']
/** Glob simples: ** atravessa pastas, * fica dentro de um nome. */
const globRe = (g) => new RegExp('^' + g.split('**').map((p) => p.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*') + '$')
const matchesAny = (path, globs = []) => globs.some((g) => globRe(g).test(path))
const MANAGED = (p) => matchesAny(p, cfg.managedConfigs)
/** Versão em que o options.txt do pack substitui o de todos os jogadores (uma vez: nas seguintes volta a ser preservado). */
const RESET_OPTIONS = cfg.resetOptionsIn && cfg.resetOptionsIn === cfg.version
const NO_OVERWRITE = (p) =>
  (/^(config|defaultconfigs)\//.test(p) && !MANAGED(p)) || (LOCAL_ROOT_FILES.includes(p) && !(p === 'options.txt' && RESET_OPTIONS))

/** Lado de um config/: regra em "configSides", senão nome com "client" vai só para os jogadores. */
function configSide(path) {
  for (const side of SIDES) if (matchesAny(path, cfg.configSides?.[side])) return side
  return /(^|[-_/.])client\.[^/]+$/.test(path) ? 'cliente' : 'ambos'
}

/** Lado de um arquivo local. Jars de mods/ seguem o "side" da entrada em "manual" (padrão: ambos). */
function localSide(path) {
  if (/^(resourcepacks|shaderpacks)\//.test(path) || LOCAL_ROOT_FILES.includes(path)) return 'cliente'
  // o FTB Library copia daqui para local/ quando o arquivo ainda não existe: configs de cliente do livro de missões
  if (path.startsWith('defaultconfigs/certain_questing_additions/')) return 'cliente'
  // global_packs/: o datapack do pack (GlobalPacks). Mundo e spawn são decididos no servidor.
  if (path.startsWith('defaultconfigs/') || path.startsWith('global_packs/')) return 'servidor'
  if (path.startsWith('config/')) return configSide(path)
  if (path.startsWith('mods/')) {
    const entry = (cfg.manual ?? []).find((x) => path.toLowerCase().includes(x.match.toLowerCase()))
    if (!entry) warnings.push(`${path} está em mods/ mas não tem entrada em "manual" no pack.config.json (vai para os dois lados).`)
    return entry?.side ?? 'ambos'
  }
  return 'ambos'
}

function walk(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.')) return []
    const full = join(dir, e.name)
    return e.isDirectory() ? walk(full) : [full]
  })
}

/** Better Compatibility Checker mostra nome e versão do pack na lista de servidores: mantém iguais ao pack.config.json. */
function syncBccConfig() {
  const file = join(ROOT, 'config', 'bcc-common.toml')
  if (!existsSync(file)) return
  const old = readFileSync(file, 'utf8')
  const text = old
    .replace(/^(\s*modpackName\s*=\s*)".*"/m, (_, k) => `${k}${JSON.stringify(cfg.name)}`)
    .replace(/^(\s*modpackVersion\s*=\s*)".*"/m, (_, k) => `${k}${JSON.stringify(cfg.version)}`)
  if (text !== old) {
    writeFileSync(file, text)
    console.log(`config/bcc-common.toml atualizado para ${cfg.name} ${cfg.version}.`)
  }
}

/** Entrada de client.resourcePacks que é um zip do próprio repositório (resourcepacks-src/ gera), não um slug. */
const isLocalPack = (entry) => /^resourcepacks\/[^/]+\.zip$/.test(entry)

/**
 * Texture packs ligados no options.txt do pack, na ordem de client.resourcePacks (o último fica por cima).
 * O launcher liga cada pack uma vez só; um options.txt que substitui o do jogador (resetOptionsIn) precisa
 * trazer a lista, senão quem já os tinha ganhos ficaria com todos desligados. incompatibleResourcePacks leva
 * todos: o jogo não descarta um pack de outra versão que esteja ali, e o launcher tira os compatíveis da lista.
 */
function syncOptionsResourcePacks(mods) {
  const file = join(ROOT, 'options.txt')
  if (!existsSync(file) || !cfg.client?.resourcePacks) return
  const ids = cfg.client.resourcePacks
    .map((entry) => (isLocalPack(entry) ? (existsSync(join(ROOT, entry)) ? entry : null) : mods.find((m) => m.slug === entry && m.type === 'resourcepack')?.path))
    .filter(Boolean)
    .map((path) => `file/${path.slice('resourcepacks/'.length)}`)
  const lines = {
    resourcePacks: JSON.stringify(['vanilla', 'mod_resources', ...ids]),
    incompatibleResourcePacks: JSON.stringify(ids)
  }
  const old = readFileSync(file, 'utf8')
  let text = old
  for (const [key, value] of Object.entries(lines)) {
    const re = new RegExp(`^${key}:.*$`, 'm')
    text = re.test(text) ? text.replace(re, () => `${key}:${value}`) : text.replace(/^(version:\d+\r?\n)/, (v) => `${v}${key}:${value}\n`)
  }
  if (text !== old) {
    writeFileSync(file, text)
    console.log('options.txt: lista de texture packs atualizada.')
  }
}

/**
 * Linhas key_ do options.txt do pack = o mapa de teclas (instalação nova já nasce com ele; quem já joga recebe a
 * mescla do launcher, que preserva as teclas do jogador).
 */
function syncOptionsKeybinds() {
  const file = join(ROOT, 'options.txt')
  const map = cfg.client?.keybinds ? loadKeybinds() : null
  if (!existsSync(file) || !map?.keys) return
  const old = readFileSync(file, 'utf8')
  const eol = old.includes('\r\n') ? '\r\n' : '\n'
  const lines = old.split(/\r?\n/).filter((l) => !l.startsWith('key_'))
  while (lines.length && lines[lines.length - 1] === '') lines.pop()
  const text = [...lines, ...Object.entries(map.keys).map(([a, k]) => `key_${a}:${k}`)].join(eol) + eol
  if (text !== old) {
    writeFileSync(file, text)
    console.log('options.txt: teclas atualizadas pelo mapa do pack.')
  }
}

function localFiles(mods) {
  syncBccConfig()
  for (const path of buildLocalResourcePacks(ROOT)) console.log(`${path} gerado a partir de resourcepacks-src/.`)
  syncOptionsResourcePacks(mods)
  syncOptionsKeybinds()
  const files = [...LOCAL_DIRS.flatMap((d) => walk(join(ROOT, d))), ...LOCAL_ROOT_FILES.map((f) => join(ROOT, f)).filter(existsSync)]
  return files.map((full) => {
    const buf = readFileSync(full)
    const path = relative(ROOT, full).split('\\').join('/')
    return { path, sha1: sha1(buf), size: statSync(full).size, full, side: localSide(path) }
  })
}

/* ------------------------------------------------------------------ Checagem de dependências (neoforge.mods.toml) */

async function downloadJars(mods) {
  const dir = join(CACHE, 'jars')
  mkdirSync(dir, { recursive: true })
  const todo = mods.filter((m) => !existsSync(join(dir, `${m.sha1}.jar`)))
  if (todo.length) console.log(`Baixando ${todo.length} arquivo(s) para a checagem...`)
  await pool(
    [...todo],
    async (m) => {
      const res = await fetchRetry(m.url)
      if (!res.ok) throw new Error(`${m.title}: HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      if (sha1(buf) !== m.sha1) throw new Error(`${m.title}: SHA-1 não confere`)
      writeFileSync(join(dir, `${m.sha1}.jar`), buf)
    },
    6
  )
  return (m) => readFileSync(join(dir, `${m.sha1}.jar`))
}

/** Jars do lado do servidor, um de cada vez (para não segurar todos na memória). */
async function questJars(mods) {
  const read = await downloadJars(mods.filter((m) => m.type === 'mod'))
  const server = mods.filter((m) => m.type === 'mod' && onSide(m.side, 'servidor'))
  const local = existsSync(join(ROOT, 'mods')) ? readdirSync(join(ROOT, 'mods')).filter((f) => f.endsWith('.jar')) : []
  return (function* () {
    for (const m of server) yield read(m)
    for (const f of local) yield readFileSync(join(ROOT, 'mods', f))
  })()
}

/** Confere as dependências do conjunto que roda em `side` ("cliente" ou "servidor"). */
async function checkDependencies(mods, manualJars, side) {
  const read = await downloadJars(mods.filter((m) => m.type === 'mod'))
  const jars = [
    ...mods.filter((m) => m.type === 'mod' && onSide(m.side, side)).map((m) => ({ label: m.title, buf: read(m) })),
    ...manualJars.filter((f) => onSide(f.side, side)).map((f) => ({ label: f.path, buf: readFileSync(f.full) }))
  ]
  const tag = `[${side}] `
  const tomlSide = side === 'cliente' ? 'CLIENT' : 'SERVER'

  const provided = new Map([
    ['minecraft', { version: cfg.minecraft, from: 'Minecraft' }],
    ['neoforge', { version: cfg.neoforge, from: 'NeoForge' }]
  ])
  const infos = []
  for (const j of jars) {
    let info
    try {
      info = readJarInfo(j.buf)
    } catch (e) {
      warnings.push(`Não consegui ler ${j.label}: ${e.message}`)
      continue
    }
    if (!info.mods.length && !info.modType) warnings.push(`${j.label} não declara nenhum mod NeoForge (neoforge.mods.toml ausente).`)
    infos.push({ ...j, info })
    for (const mod of info.mods) {
      const prev = provided.get(mod.modId)
      if (prev && !prev.embedded) errors.push(`${tag}Mod "${mod.modId}" duplicado: ${prev.from} e ${j.label}.`)
      provided.set(mod.modId, { version: mod.version, from: j.label })
    }
  }
  for (const { label, info } of infos) {
    for (const e of info.embedded) {
      const prev = provided.get(e.modId)
      if (!prev || (prev.embedded && compareVersions(e.version, prev.version) > 0)) provided.set(e.modId, { version: e.version, from: `${label} (embutido)`, embedded: true })
    }
  }

  for (const { label, info } of infos) {
    for (const d of info.deps) {
      if (d.modId === d.owner) continue
      if (d.side !== 'BOTH' && d.side !== tomlSide) continue
      const have = provided.get(d.modId)
      if (d.type === 'required') {
        if (!have) errors.push(`${tag}${label} exige "${d.modId}" ${d.range}, que não está no pack.`)
        // Vários mods de 1.21.1 (JEI, Iris, Nature's Compass...) declaram minecraft "[1.21,1.21.1)" e o
        // NeoForge 21.1 os carrega normalmente (confirmado no servidor de teste em 2026-12-11): ignorar.
        else if (d.modId === 'minecraft') continue
        else if (!inRange(have.version, d.range)) errors.push(`${tag}${label} exige "${d.modId}" ${d.range}, mas o pack tem ${have.version} (${have.from}).`)
      } else if (d.type === 'incompatible' && have && inRange(have.version, d.range)) {
        errors.push(`${tag}${label} é incompatível com "${d.modId}" ${d.range} (${have.from} ${have.version}).`)
      } else if (d.type === 'discouraged' && have && inRange(have.version, d.range)) {
        warnings.push(`${tag}${label} desaconselha "${d.modId}" ${d.range} (${have.from} ${have.version}).`)
      } else if (d.type === 'optional' && have && !inRange(have.version, d.range)) {
        errors.push(`${tag}${label} só aceita "${d.modId}" ${d.range}, mas o pack tem ${have.version} (${have.from}); o jogo recusa a combinação.`)
      }
    }
  }
}

/* ------------------------------------------------------------------ Saídas */

const GRAPHICS_TIERS = ['forte', 'medio', 'fraco', 'muito-fraco']
/** Presets do Mirai Launcher 2.4+ (do mais pesado ao mais leve). client.graphics fica para launchers antigos. */
const GRAPHICS_PRESETS = ['ultra', 'alto', 'medio', 'baixo', 'muito-baixo', 'minimo']
const KEY_VALUE = /^key\.(keyboard|mouse)\.[a-z0-9._]+(:(SHIFT|CONTROL|ALT))?$/

/** Mapa de teclas (client.keybinds aponta para um JSON na raiz do repositório). */
function loadKeybinds() {
  const ref = cfg.client?.keybinds
  if (!ref) return null
  const map = typeof ref === 'string' ? JSON.parse(readFileSync(join(ROOT, ref), 'utf8')) : ref
  if (!Number.isInteger(map.revision) || map.revision < 1) errors.push('client.keybinds: "revision" precisa ser um inteiro >= 1.')
  for (const field of ['keys', 'baseline']) {
    for (const [action, key] of Object.entries(map[field] ?? {})) {
      if (!KEY_VALUE.test(key)) errors.push(`client.keybinds.${field}: "${action}" tem tecla inválida (${key}).`)
      if (/[\r\n:]/.test(action)) errors.push(`client.keybinds.${field}: nome de ação inválido "${action}".`)
    }
  }
  if (!Object.keys(map.keys ?? {}).length) errors.push('client.keybinds: "keys" vazio.')
  return map
}

/**
 * Catálogo da página Shaders do launcher (shaders.json na raiz). O shader marcado com "presets" é o dos níveis do pack
 * (client.presets): os perfis dele saem de lá, e aqui só entra o peso medido.
 */
function shaderCatalog(ref, presets, fileOf) {
  const { shaders } = JSON.parse(readFileSync(join(ROOT, ref), 'utf8'))
  const ids = new Set()
  return shaders.map((s) => {
    const fail = (text) => errors.push(`${ref}: ${s.id}: ${text}`)
    if (!/^[a-z0-9-]+$/.test(s.id) || ids.has(s.id)) fail('id inválido ou repetido.')
    ids.add(s.id)
    const kinds = ['slug', 'download', 'match'].filter((k) => s[k])
    if (kinds.length !== 1) fail('use um só: slug (no pack), download (arquivo oficial) ou match (baixado pelo jogador).')
    if (!s.about?.pt || !s.about?.en) fail('falta a descrição (about) em pt e en.')
    const out = { id: s.id, name: s.name, author: s.author, page: s.page }
    if (s.slug) Object.assign(out, { file: fileOf(s.slug, 'shader'), source: { type: 'pack' } })
    else if (s.download) {
      const { file, url, sha1: hash, size } = s.download
      if (!/^https:/.test(url ?? '') || !/^[0-9a-f]{40}$/.test(hash ?? '') || !(size > 0) || !/\.zip$/.test(file ?? '')) fail('download precisa de file (.zip), url, sha1 e size.')
      Object.assign(out, { file: `shaderpacks/${file}`, source: { type: 'download', url, sha1: hash, size } })
    } else out.source = { type: 'page', match: s.match }
    if (s.about) out.about = s.about
    out.levels = {}
    for (const name of GRAPHICS_PRESETS.filter((p) => p !== 'minimo')) {
      const level = s.levels?.[name]
      const base = s.presets ? presets?.[name] : level
      if (!base?.profile && !base?.shaderOptions) fail(`falta o nível "${name}".`)
      if (!level?.gpuMs && !s.match) warnings.push(`${ref}: ${s.id}.${name} sem gpuMs: o launcher não estima o FPS nem recomenda pelo peso.`)
      out.levels[name] = { ...(base?.profile ? { profile: base.profile } : {}), ...(base?.shaderOptions ? { shaderOptions: base.shaderOptions } : {}), ...(level?.gpuMs ? { gpuMs: level.gpuMs } : {}) }
    }
    return out
  })
}

/**
 * Página Horizontes do launcher (horizontes.json). O mod está no pack só do lado do servidor: quem joga baixa pelo
 * launcher, se quiser, exatamente o mesmo jar.
 */
function horizonBlock(ref, mods, shaders) {
  const { horizon, problems } = readHorizon(ROOT, ref)
  for (const p of problems) errors.push(`${ref}: ${p}`)
  const mod = mods.find((m) => m.slug === horizon.slug)
  if (!mod) {
    errors.push(`${ref}: "${horizon.slug}" não está na lista do pack.`)
    return undefined
  }
  if (mod.side !== 'servidor') errors.push(`${ref}: ${mod.title} precisa ser só do servidor (sides); nos jogadores ele é opcional e vem pelo launcher.`)
  if (mod.versionNumber !== horizon.measured) errors.push(`${ref}: o pack travou o ${mod.title} ${mod.versionNumber}, mas as chaves e os custos são da ${horizon.measured}. Meça a nova e troque "measured".`)
  const ids = new Set(shaders.map((s) => s.id))
  for (const id of ids) if (!(id in (horizon.cost?.factor ?? {}))) warnings.push(`${ref}: cost.factor sem o shader "${id}" (o launcher usa o peso do Complementary).`)
  for (const id of ['overdraw', 'fog'].flatMap((k) => Object.keys(horizon[k] ?? {})).concat(Object.keys(horizon.cost?.factor ?? {}))) {
    if (!ids.has(id) && !['nenhum', 'outro'].includes(id)) errors.push(`${ref}: "${id}" não é um shader do catálogo.`)
  }
  return horizonCatalog(horizon, mod)
}

/**
 * Upscaler e resposta rápida do mod do grupo (fluidez.json): o que o launcher precisa para pôr o tamanho da imagem na
 * mesma sugestão dos gráficos. Quem desenha é a parte Fluidez do Survival Plus.
 */
function fluidityBlock(ref, shaders) {
  const f = JSON.parse(readFileSync(join(ROOT, ref), 'utf8'))
  const fail = (text) => errors.push(`${ref}: ${text}`)
  if (!f.steps?.length || !f.steps.every((s) => Number.isInteger(s.scale) && s.scale >= 50 && s.scale < 100 && s.loss > 0)) fail('steps precisa de scale (de 50 a 99) e loss.')
  if (!(f.passMs >= 0)) fail('falta passMs.')
  const share = Object.entries(f.pixels ?? {})
  if (!share.every(([, v]) => v >= 0 && v <= 1) || f.pixels?.outro === undefined || f.pixels?.nenhum === undefined) fail('pixels precisa de "nenhum", "outro" e valores de 0 a 1.')
  const ids = shaders.map((s) => s.id)
  for (const id of ids) if (!(id in (f.pixels ?? {}))) warnings.push(`${ref}: pixels sem o shader "${id}" (o launcher usa "outro").`)
  for (const [id] of share) if (!ids.includes(id) && !['nenhum', 'outro'].includes(id)) fail(`"${id}" não é um shader do catálogo.`)
  return { steps: f.steps, passMs: f.passMs, pixels: f.pixels }
}

/**
 * Bloco "client" do mirai-pack.json (lido pelo launcher): troca os slugs de pack.config.json pelo caminho
 * do arquivo no pack. Assim, quando um shader ou texture pack muda de versão (e de nome de arquivo),
 * o manifesto acompanha sozinho.
 */
function clientDefaults(mods) {
  const fileOf = (slug, type) => {
    if (type === 'resourcepack' && isLocalPack(slug)) {
      if (!existsSync(join(ROOT, slug))) errors.push(`client: ${slug} não existe (a fonte fica em resourcepacks-src/).`)
      return slug
    }
    const m = mods.find((x) => x.slug === slug)
    if (!m) errors.push(`client: "${slug}" não está na lista do pack.`)
    else if (m.type !== type) errors.push(`client: "${slug}" é ${m.type}, esperado ${type}.`)
    return m?.path
  }
  const client = { resourcePacks: (cfg.client.resourcePacks ?? []).map((s) => fileOf(s, 'resourcepack')).filter(Boolean) }
  if (cfg.client.graphics) {
    client.graphics = {}
    for (const tier of GRAPHICS_TIERS) {
      const t = cfg.client.graphics[tier]
      if (!t) {
        errors.push(`client.graphics: falta a faixa "${tier}".`)
        continue
      }
      client.graphics[tier] = {
        shader: fileOf(t.shader, 'shader'),
        profile: t.profile,
        ...(t.enabled === false ? { enabled: false } : {}),
        ...(t.renderDistance ? { renderDistance: t.renderDistance } : {})
      }
    }
  }
  if (cfg.client.presets) {
    client.presets = {}
    // Toda opção de vídeo citada em algum preset precisa estar em todos: senão, ao trocar de nível, a do nível
    // anterior ficaria para trás.
    const optionKeys = new Set(GRAPHICS_PRESETS.flatMap((p) => Object.keys(cfg.client.presets[p]?.options ?? {})))
    const sodiumKeys = new Set(GRAPHICS_PRESETS.flatMap((p) => Object.keys(cfg.client.presets[p]?.sodium ?? {})))
    for (const name of GRAPHICS_PRESETS) {
      const p = cfg.client.presets[name]
      if (!p) {
        errors.push(`client.presets: falta o nível "${name}".`)
        continue
      }
      for (const k of optionKeys) if (!(k in (p.options ?? {}))) errors.push(`client.presets.${name}: falta a opção "${k}" (os outros níveis definem).`)
      for (const k of sodiumKeys) if (!(k in (p.sodium ?? {}))) errors.push(`client.presets.${name}: falta "sodium.${k}" (os outros níveis definem).`)
      for (const k of Object.keys(p.options ?? {})) if (k.startsWith('key_')) errors.push(`client.presets.${name}: teclas vão em client.keybinds, não em options.`)
      client.presets[name] = {
        shader: fileOf(p.shader, 'shader'),
        profile: p.profile,
        ...(p.enabled === false ? { enabled: false } : {}),
        ...(p.shaderOptions && Object.keys(p.shaderOptions).length ? { shaderOptions: p.shaderOptions } : {}),
        ...(p.options ? { options: p.options } : {}),
        ...(p.sodium ? { sodium: p.sodium } : {})
      }
    }
    for (const k of [...[...optionKeys].map((k) => `options:${k}`), ...[...sodiumKeys].map((k) => `sodium:${k}`)]) {
      if (!(k in (cfg.client.videoBaseline ?? {}))) warnings.push(`client.videoBaseline: falta "${k}" (sem ela, o launcher não sabe se o jogador mudou essa opção na primeira vez).`)
    }
  }
  if (cfg.client.shaders) client.shaders = shaderCatalog(cfg.client.shaders, client.presets, fileOf)
  if (cfg.client.horizon) client.horizon = horizonBlock(cfg.client.horizon, mods, client.shaders ?? [])
  if (cfg.client.fluidity) client.fluidity = fluidityBlock(cfg.client.fluidity, client.shaders ?? [])
  if (cfg.client.videoBaseline) client.videoBaseline = cfg.client.videoBaseline
  const keybinds = loadKeybinds()
  if (keybinds) {
    client.keybinds = {
      revision: keybinds.revision,
      keys: keybinds.keys,
      ...(keybinds.baseline ? { baseline: keybinds.baseline } : {}),
      ...(keybinds.guiOnly ? { guiOnly: keybinds.guiOnly } : {}),
      ...(keybinds.vehicleOnly ? { vehicleOnly: keybinds.vehicleOnly } : {}),
      ...(keybinds.shared ? { shared: keybinds.shared } : {})
    }
  }
  return client
}

function writeOutputs(mods, locals, manualList) {
  writeFileSync(lockPath, JSON.stringify({ minecraft: cfg.minecraft, neoforge: cfg.neoforge, mods }, null, 2) + '\n')

  const remote = new Set(mods.map((m) => m.path.toLowerCase()))
  for (const f of locals) if (remote.has(f.path.toLowerCase())) errors.push(`${f.path} existe localmente e também vem do Modrinth.`)

  // Um manifesto por lado: mirai-pack.json (jogadores, lido pelo launcher) e mirai-server.json (servidor dedicado).
  const manifestFor = (side) => {
    const files = [
      ...mods.filter((m) => onSide(m.side, side)).map((m) => ({ path: m.path, sha1: m.sha1, size: m.size, url: m.url })),
      ...locals.filter((f) => onSide(f.side, side)).map((f) => ({ path: f.path, sha1: f.sha1, size: f.size, ...(NO_OVERWRITE(f.path) ? { overwrite: false } : {}) }))
    ].sort((a, b) => a.path.localeCompare(b.path))
    const out = { formatVersion: 1, name: cfg.name, version: cfg.version, minecraft: cfg.minecraft, neoforge: cfg.neoforge, files }
    if (side === 'cliente' && cfg.client) out.client = clientDefaults(mods)
    return out
  }
  const manifest = manifestFor('cliente')
  const serverManifest = manifestFor('servidor')
  writeFileSync(join(ROOT, 'mirai-pack.json'), JSON.stringify(manifest, null, 2) + '\n')
  writeFileSync(join(ROOT, 'mirai-server.json'), JSON.stringify(serverManifest, null, 2) + '\n')

  const fmt = (n) => (n == null ? '?' : n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} mi` : `${Math.round(n / 1e3)} mil`)
  const link = (m) => `[${m.title}](https://modrinth.com/${m.type}/${m.slug})`
  const mb = (list) => (list.reduce((t, f) => t + f.size, 0) / 1024 / 1024).toFixed(0)
  const jars = (mf) => mf.files.filter((f) => f.path.startsWith('mods/')).length
  const count = (side) => mods.filter((m) => m.side === side).length + manualList.filter((x) => (x.side ?? 'ambos') === side).length
  let md = `# ${cfg.name} ${cfg.version}\n\nMinecraft ${cfg.minecraft} · NeoForge ${cfg.neoforge} · ${mods.length + manualList.length} projetos (${mods.filter((m) => m.explicit).length + manualList.length} escolhidos + ${mods.filter((m) => !m.explicit).length} dependências)\n\n> Gerado por \`node tools/build.mjs\`. Não edite à mão.\n`
  md += `\n## Cliente e servidor\n\n| Manifesto | Quem usa | Mods | Download |\n|---|---|---|---|\n`
  md += `| \`mirai-pack.json\` | Jogadores (launcher) | ${jars(manifest)} | ${mb(manifest.files)} MB |\n`
  md += `| \`mirai-server.json\` | Servidor dedicado (\`node tools/server-pack.mjs\`) | ${jars(serverManifest)} | ${mb(serverManifest.files)} MB |\n`
  md += `\nLado: **ambos** (${count('ambos')}) vai nos dois; **cliente** (${count('cliente')}) só nos jogadores (visual, interface, som); **servidor** (${count('servidor')}) só no servidor (geração de mundo, IA, otimização do servidor). Os mods de servidor não precisam estar no jogador: não registram blocos nem itens e seus canais de rede são opcionais.\n`
  const cats = [...Object.keys(cfg.mods), 'dependências']
  for (const cat of cats) {
    const list = mods.filter((m) => m.category === cat)
    if (!list.length) continue
    md += `\n## ${cat[0].toUpperCase() + cat.slice(1)} (${list.length})\n\n`
    if (cat === 'dependências') {
      md += '| Projeto | Versão | Lado | Exigido por |\n|---|---|---|---|\n'
      for (const m of list) md += `| ${link(m)} | ${m.versionNumber} | ${m.side} | ${m.requiredBy.join(', ')} |\n`
    } else {
      md += '| Projeto | Versão | Lado | Downloads CF |\n|---|---|---|---|\n'
      for (const m of list) md += `| ${link(m)} | ${m.versionNumber} | ${m.side} | ${fmt(m.curseforge?.downloads)} |\n`
    }
  }
  if (manualList.length) {
    md += `\n## Jars em \`mods/\`: só no CurseForge ou do grupo (${manualList.length})\n\n| Projeto | Arquivo | Categoria | Lado | Downloads CF |\n|---|---|---|---|---|\n`
    for (const x of manualList) {
      const page = x.page ?? `https://www.curseforge.com/minecraft/mc-mods/${x.cfSlug}`
      const downloads = x.local || x.own ? 'mod do grupo' : fmt(x.curseforge?.downloads)
      md += `| [${x.name}](${page}) | ${x.file ? x.file.slice(5) : '**faltando**'} | ${x.category} | ${x.side ?? 'ambos'} | ${downloads} |\n`
    }
  }
  writeFileSync(join(ROOT, 'MODS.md'), md)
  return { manifest, serverManifest }
}

/* ------------------------------------------------------------------ main */

console.log(`Resolvendo ${cfg.name} (${cfg.minecraft} / NeoForge ${cfg.neoforge})${UPDATE ? ' com --update' : ''}...`)
const mods = await resolveAll()
// Jars em mods/: os só do CurseForge (cf-fetch.mjs baixa) e os "local", compilados por nós (sem CurseForge).
// Aqui só conferimos presença e downloads; mods do grupo ("own" ou "local") ficam fora da regra de downloads.
const manual = (cfg.manual ?? []).map((x) => ({ ...x, cfSlug: x.curseforge, slug: x.curseforge ?? x.match, title: x.name, type: 'mod', explicit: true }))
await curseforgeDownloads([...mods, ...manual.filter((x) => !x.local && !x.own)])
// Livro de quests (quests-src/ -> config/ftbquests/quests/), antes de listar os arquivos locais. Valida os ids
// contra os jars que rodam no servidor (os de "ambos" e "servidor", mais os de mods/).
await buildQuests(ROOT, { mc: cfg.minecraft, jars: CHECK ? await questJars(mods) : null, errors, warnings })
const locals = localFiles(mods)
for (const x of manual) {
  x.file = locals.find((f) => f.path.startsWith('mods/') && f.path.toLowerCase().includes(x.match.toLowerCase()))?.path ?? null
  if (x.file) continue
  if (x.local) warnings.push(`Falta o jar de ${x.name}: compile o projeto (${x.page ?? 'repositório do mod'}) e copie o jar para mods/.`)
  else warnings.push(`Falta o jar manual de ${x.name}: rode node tools/cf-fetch.mjs ou baixe a versão ${cfg.minecraft} NeoForge em https://www.curseforge.com/minecraft/mc-mods/${x.cfSlug} e coloque em mods/.`)
}
if (RESET_OPTIONS) console.log(`options.txt sem "overwrite": false nesta versão (${cfg.version}): substitui o de todos os jogadores.`)
writeFileSync(join(CACHE, 'manual.json'), JSON.stringify(manual, null, 2))
if (CHECK) for (const side of SIDES) await checkDependencies(mods, locals.filter((f) => f.path.startsWith('mods/') && f.path.endsWith('.jar')), side)
const { manifest, serverManifest } = writeOutputs(mods, locals, manual)

const sizeMb = (mf) => (mf.files.reduce((s, f) => s + f.size, 0) / 1024 / 1024).toFixed(0)
const nJars = (mf) => mf.files.filter((f) => f.path.startsWith('mods/')).length
console.log(`\n${mods.length} projetos do Modrinth, ${locals.length} arquivos locais.`)
console.log(`Jogadores (mirai-pack.json):  ${nJars(manifest)} mods, ${sizeMb(manifest)} MB`)
console.log(`Servidor (mirai-server.json): ${nJars(serverManifest)} mods, ${sizeMb(serverManifest)} MB`)
const outdated = mods.filter((m) => m.latest)
if (outdated.length && !UPDATE) console.log(`${outdated.length} projeto(s) com versão mais nova disponível (rode com --update).`)
if (warnings.length) console.log(`\nAVISOS (${warnings.length}):\n${[...new Set(warnings)].map((w) => '  - ' + w).join('\n')}`)
if (errors.length) {
  console.log(`\nERROS (${errors.length}):\n${[...new Set(errors)].map((e) => '  - ' + e).join('\n')}`)
  process.exitCode = 1
} else console.log(CHECK ? '\nOK: dependências e versões conferem.' : '\nOK (checagem de dependências pulada).')
