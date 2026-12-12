#!/usr/bin/env node
/** Gera .cache/review/index.html (página de revisão da lista) a partir de mods.lock.json + notes.json. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..', '..')
const cfg = JSON.parse(readFileSync(join(ROOT, 'pack.config.json'), 'utf8'))
const lock = JSON.parse(readFileSync(join(ROOT, 'mods.lock.json'), 'utf8'))
const notes = JSON.parse(readFileSync(join(HERE, 'notes.json'), 'utf8'))

const LEADS = {
  performance: 'Rodar bem em PCs medianos. Mexer aqui com cuidado: cada um cobre uma parte diferente do jogo.',
  interface: 'Informação na tela e conforto no inventário.',
  'qualidade de vida': 'Pequenas facilidades, sem fugir muito do vanilla.',
  armazenamento: 'Guardar e transportar itens.',
  conteúdo: 'Os mods que trazem conteúdo de verdade.',
  'chefes e criaturas': 'Desafios de combate.',
  mundo: 'Só estruturas: nenhum destes cria ou muda biomas.',
  'visual e som': 'Capricho visual e sonoro.',
  'addons do create': 'Só addons com função de jogo, nada só decorativo.',
  "addons do farmer's delight": 'Comida com função: cada addon cobre uma parte do mundo (oceano, Nether, End).',
  decoração: 'Blocos e móveis para construir.',
  servidor: 'Ferramentas do servidor e do multiplayer.'
}

const outSlugs = notes.out.map((o) => o.slug)
const ids = [...lock.mods.filter((m) => m.explicit).map((m) => m.slug), ...outSlugs]
const projects = []
for (let i = 0; i < ids.length; i += 50) {
  const url = `https://api.modrinth.com/v2/projects?ids=${encodeURIComponent(JSON.stringify(ids.slice(i, i + 50)))}`
  const res = await fetch(url, { headers: { 'User-Agent': 'mirai-pack-builder/0.1' } })
  projects.push(...(await res.json()))
}
const desc = new Map(projects.map((p) => [p.slug, p.description]))
const ptype = new Map(projects.map((p) => [p.slug, p.project_type]))

const deps = lock.mods.filter((m) => !m.explicit)
const reqOf = (slug) => deps.filter((d) => d.requiredBy.includes(slug)).map((d) => d.title)
const item = (m) => ({
  slug: m.slug,
  title: m.title,
  ver: m.versionNumber,
  side: m.side,
  cf: m.curseforge?.downloads ?? null,
  desc: desc.get(m.slug) ?? '',
  note: notes.mods[m.slug] ?? '',
  url: `https://modrinth.com/${m.type}/${m.slug}`,
  req: reqOf(m.slug)
})

const manualPath = join(ROOT, '.cache', 'manual.json')
const manual = existsSync(manualPath) ? JSON.parse(readFileSync(manualPath, 'utf8')) : []
const manualItem = (x) => ({
  slug: x.cfSlug,
  title: x.name,
  ver: x.file ? 'jar manual no pack' : 'jar manual: falta baixar',
  cf: x.curseforge?.downloads ?? null,
  desc: '',
  note: notes.mods[x.cfSlug] ?? '',
  url: `https://www.curseforge.com/minecraft/mc-mods/${x.cfSlug}`,
  req: []
})
const cats = Object.keys(cfg.mods).map((name) => ({
  name: name[0].toUpperCase() + name.slice(1),
  lead: LEADS[name] ?? '',
  mods: [
    ...cfg.mods[name].map((slug) => lock.mods.find((m) => m.slug === slug)).filter(Boolean).map(item),
    ...manual.filter((x) => x.category === name).map(manualItem)
  ]
}))
cats.push({
  name: 'Fora do pack',
  lead: 'Removidos ou não recomendados. Marque "Adicionar" se quiser algum de volta.',
  mods: notes.out.map((o) => ({ slug: o.slug, title: o.title, out: true, desc: desc.get(o.slug) ?? '', note: o.why, url: `https://modrinth.com/${ptype.get(o.slug) ?? 'mod'}/${o.slug}` }))
})

/* ---------------- recomendações */
const UA = { 'User-Agent': 'mirai-pack-builder/0.1' }
const getJson = async (url) => (await fetch(url, { headers: UA })).json()
const recsCfg = JSON.parse(readFileSync(join(HERE, 'recs.json'), 'utf8'))
const recSlugs = recsCfg.cats.flatMap((c) => c.items.map((i) => i.slug))
// Categoria com "kind": texture pack, shader ou datapack em vez de mod (versão por outro loader, sem CurseForge)
const KINDS = {
  mod: { loaders: ['neoforge'], side: null },
  resourcepack: { loaders: ['minecraft'], side: 'cliente' },
  shader: { loaders: ['iris'], side: 'cliente' },
  datapack: { loaders: null, side: 'servidor' } // mod NeoForge ou datapack puro (global_packs): mostra os dois
}
const kindOf = new Map(recsCfg.cats.flatMap((c) => c.items.map((i) => [i.slug, c.kind ?? 'mod'])))
const recProjects = []
for (let i = 0; i < recSlugs.length; i += 50) recProjects.push(...(await getJson(`https://api.modrinth.com/v2/projects?ids=${encodeURIComponent(JSON.stringify(recSlugs.slice(i, i + 50)))}`)))
const recBySlug = new Map(recProjects.map((p) => [p.slug, p]))
const cfCachePath = join(ROOT, '.cache', 'curseforge.json')
const cfCache = existsSync(cfCachePath) ? JSON.parse(readFileSync(cfCachePath, 'utf8')) : {}
const inPackIds = new Set(lock.mods.map((m) => m.projectId))
const depTitles = new Map()
const recInfo = new Map()
await Promise.all(
  recSlugs.map(async (slug) => {
    const p = recBySlug.get(slug)
    if (!p) return
    const { loaders } = KINDS[kindOf.get(slug)]
    const q = `${loaders ? `loaders=${encodeURIComponent(JSON.stringify(loaders))}&` : ''}game_versions=${encodeURIComponent('["1.21.1"]')}`
    const versions = await getJson(`https://api.modrinth.com/v2/project/${p.id}/version?${q}`)
    const pick = (l) => {
      const vs = l ? versions.filter((x) => x.loaders.includes(l)) : versions
      return vs.find((x) => x.version_type === 'release') ?? vs[0]
    }
    let v = pick(null)
    let formats = []
    if (!loaders) {
      // datapack: prefere o mod NeoForge (entra em mods/ como os outros); senão o datapack puro
      const nf = pick('neoforge')
      const dp = pick('datapack')
      v = nf ?? dp
      formats = [nf && 'mod NeoForge', dp && 'datapack'].filter(Boolean)
    }
    const deps = (v?.dependencies ?? []).filter((d) => d.dependency_type === 'required' && d.project_id).map((d) => d.project_id)
    recInfo.set(slug, { ver: v?.version_number ?? null, vtype: v?.version_type, date: v?.date_published?.slice(0, 7) ?? null, deps, formats })
  })
)
const allDeps = [...new Set([...recInfo.values()].flatMap((r) => r.deps))]
for (let i = 0; i < allDeps.length; i += 50) {
  for (const p of await getJson(`https://api.modrinth.com/v2/projects?ids=${encodeURIComponent(JSON.stringify(allDeps.slice(i, i + 50)))}`)) depTitles.set(p.id, p.title)
}
// downloads do CurseForge que ainda não estão em cache (CFWidget)
const cfMissing = recsCfg.cats.flatMap((c) => c.items).filter((it) => kindOf.get(it.slug) === 'mod' && !cfCache[`mc-mods/${it.cf ?? it.slug}`])
await Promise.all(
  cfMissing.map(async (it) => {
    try {
      const res = await fetch(`https://api.cfwidget.com/minecraft/mc-mods/${it.cf ?? it.slug}`, { headers: UA, signal: AbortSignal.timeout(20000) })
      const j = res.status === 200 ? await res.json() : null
      if (j?.downloads?.total != null) cfCache[`mc-mods/${it.cf ?? it.slug}`] = { title: j.title, downloads: j.downloads.total, at: Date.now() }
    } catch {}
  })
)
writeFileSync(cfCachePath, JSON.stringify(cfCache, null, 2))
const recs = {
  round: recsCfg.round,
  intro: recsCfg.intro ?? '',
  cats: recsCfg.cats.map((c) => ({
    name: c.name,
    lead: c.lead ?? '',
    items: c.items.map((it, idx) => {
      const p = recBySlug.get(it.slug)
      const info = recInfo.get(it.slug) ?? { deps: [] }
      const cf = cfCache[`mc-mods/${it.cf ?? it.slug}`]?.downloads ?? null
      // Só no CurseForge: os dados vêm do recs.json (o jar entra à mão em mods/)
      if (it.cfOnly)
        return {
          slug: it.slug,
          rank: idx + 1,
          title: it.title,
          desc: it.desc ?? '',
          note: it.note,
          side: it.side ?? 'ambos',
          cf,
          mr: null,
          ver: `${it.ver} · só CurseForge (jar manual)`,
          beta: false,
          newDeps: it.deps ?? [],
          url: `https://www.curseforge.com/minecraft/mc-mods/${it.cf ?? it.slug}`
        }
      const kind = c.kind ?? 'mod'
      return {
        slug: it.slug,
        kind,
        rank: idx + 1,
        title: p?.title ?? it.slug,
        desc: p?.description ?? '',
        note: it.note,
        side: KINDS[kind].side ?? (p ? (p.client_side === 'unsupported' ? 'servidor' : p.server_side === 'unsupported' ? 'cliente' : 'ambos') : ''),
        cf: kind === 'mod' ? cf : null,
        mr: p?.downloads ?? null,
        ver: info.ver,
        date: info.date ?? null,
        formats: info.formats ?? [],
        beta: info.vtype && info.vtype !== 'release',
        newDeps: info.deps.filter((d) => !inPackIds.has(d)).map((d) => depTitles.get(d) ?? d),
        url: `https://modrinth.com/${kind === 'mod' ? 'mod' : (p?.project_type ?? kind)}/${it.slug}`
      }
    })
  }))
}
const missing = recs.cats.flatMap((c) => c.items).filter((i) => !i.ver).map((i) => `${i.slug} (${i.kind ?? 'mod'})`)
if (missing.length) console.warn('Sem versão para 1.21.1:', missing.join(', '))

const now = new Date()
const data = {
  generated: now.toLocaleDateString('pt-BR'),
  pack: {
    name: cfg.name,
    version: cfg.version,
    minecraft: cfg.minecraft,
    neoforge: cfg.neoforge,
    chosen: lock.mods.filter((m) => m.explicit).length + manual.length,
    deps: deps.length,
    mb: Math.round(lock.mods.reduce((s, m) => s + m.size, 0) / 1024 / 1024),
    min: cfg.minCurseForgeDownloads ?? 0
  },
  cats,
  recs,
  deps: deps.map((d) => ({ title: d.title, by: d.requiredBy }))
}

const json = JSON.stringify(data).replace(/</g, '\\u003c')
const html = readFileSync(join(HERE, 'page.html'), 'utf8').replace('/*DATA*/', () => json)
const out = join(ROOT, '.cache', 'review', 'index.html')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
console.log(out)
