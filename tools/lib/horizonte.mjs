/**
 * O mod da página Horizontes (horizontes.json na raiz): o catálogo que vai no mirai-pack.json para o launcher e a
 * configuração pronta de quem joga sem ele. O porquê de cada valor está no CONFIGS.md, "Horizontes".
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const QUALITIES = ['minima', 'baixa', 'media', 'alta']

const isTable = (t) => !!t && typeof t === 'object' && Object.keys(t).length > 0 && Object.entries(t).every(([k, v]) => /^\d+$/.test(k) && Number.isFinite(v))
/** Distância de renderização -> tabela por distância do horizonte. */
const isGrid = (t) => !!t && typeof t === 'object' && Object.keys(t).length > 0 && Object.entries(t).every(([k, v]) => /^\d+$/.test(k) && isTable(v))
const isSettings = (t) => !!t && typeof t === 'object' && Object.keys(t).length > 0 && Object.values(t).every((v) => ['string', 'number', 'boolean'].includes(typeof v))
/** Shader -> opções dele que só valem com o horizonte ligado. */
const isFog = (t) => !!t && typeof t === 'object' && Object.values(t).every((o) => isSettings(o) && Object.entries(o).every(([k, v]) => /^\w+$/.test(k) && typeof v === 'string' && /^[\w.+-]+$/.test(v)))

/** Lê o horizontes.json e diz o que falta nele. */
export function readHorizon(root, ref) {
  const h = JSON.parse(readFileSync(join(root, ref), 'utf8'))
  const problems = []
  const need = (ok, text) => ok || problems.push(text)
  need(/^config\/[\w./-]+\.toml$/.test(h.config?.file ?? '') && h.config.version > 0, 'config precisa de file e version.')
  need(['distance', 'overdraw', 'threads'].every((k) => h.config?.keys?.[k]), 'config.keys precisa de distance, overdraw e threads.')
  need(isSettings(h.config?.always), 'config.always vazio ou inválido.')
  need(h.overdraw?.nenhum && h.overdraw?.outro, 'overdraw precisa de "nenhum" (sem shader) e "outro".')
  need(h.fog === undefined || isFog(h.fog), 'fog inválido: shader -> { opção: "valor" }.')
  need(h.steps?.length && h.steps.every((s) => s.distance > 0 && QUALITIES.includes(s.quality) && s.renderDistance >= 6 && s.renderDistance <= 12), 'steps vazio ou inválido.')
  need(h.mapKm > 0 && h.minRamMb > 0 && h.cost?.plainMs > 0, 'faltam mapKm, minRamMb ou cost.plainMs.')
  const keys = Object.keys(h.config?.qualities?.[QUALITIES[0]] ?? {}).sort().join()
  for (const q of QUALITIES) {
    need(isSettings(h.config?.qualities?.[q]), `config.qualities.${q} vazia ou inválida.`)
    // Uma chave a menos deixaria no jogo o valor da qualidade anterior.
    need(Object.keys(h.config?.qualities?.[q] ?? {}).sort().join() === keys, `config.qualities.${q} não tem as mesmas chaves das outras.`)
    need(isTable(h.cost?.vramMb?.[q]), `cost.vramMb.${q} vazia ou inválida.`)
    need(isTable(h.cost?.cpuMs?.[q]), `cost.cpuMs.${q} vazia ou inválida.`)
  }
  for (const kind of ['plain', 'shader']) {
    need(isTable(h.cost?.[kind]?.renderDistance), `cost.${kind}.renderDistance vazia ou inválida.`)
    for (const q of QUALITIES) need(isGrid(h.cost?.[kind]?.horizon?.[q]), `cost.${kind}.horizon.${q} vazia ou inválida.`)
  }
  return { horizon: h, problems }
}

/** Bloco client.horizon do mirai-pack.json: o jar é o mesmo do servidor, com o endereço e o hash travados. */
export function horizonCatalog(h, mod) {
  return {
    name: h.name,
    version: h.version,
    author: h.author,
    page: h.page,
    file: mod.path.replace(/^mods\//, ''),
    url: mod.url,
    sha1: mod.sha1,
    size: mod.size,
    mapKm: h.mapKm,
    minRamMb: h.minRamMb,
    config: h.config,
    overdraw: h.overdraw,
    fog: h.fog ?? {},
    steps: h.steps,
    cost: h.cost
  }
}

/** Configuração de quem joga sem o Mirai Launcher: o mod completa o que falta. */
export function horizonToml(h, { distance, quality, shader, threads }, header) {
  const settings = {
    ...h.config.always,
    ...h.config.qualities[quality],
    [h.config.keys.distance]: distance,
    [h.config.keys.overdraw]: h.overdraw[shader] ?? h.overdraw.outro,
    [h.config.keys.threads]: threads
  }
  const sections = new Map()
  for (const [path, value] of Object.entries(settings)) {
    const at = path.lastIndexOf('.')
    const section = path.slice(0, at)
    if (!sections.has(section)) sections.set(section, [])
    sections.get(section).push(`${path.slice(at + 1)} = ${typeof value === 'string' ? JSON.stringify(value) : value}`)
  }
  const blocks = [...sections].sort(([a], [b]) => a.localeCompare(b)).map(([name, lines]) => `[${name}]\n${lines.map((l) => `\t${l}`).join('\n')}`)
  return `${header.map((l) => `# ${l}`).join('\n')}\n_version = ${h.config.version}\n\n${blocks.join('\n\n')}\n`
}
