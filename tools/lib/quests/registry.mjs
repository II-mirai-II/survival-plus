/**
 * Ids que existem no jogo com o pack instalado, lidos direto dos jars (mods + Minecraft), para validar as quests:
 * item (modelo de item), entidade (chave entity.*), estrutura, conquista, dimensão e
 * bioma (arquivos em data/). Também guarda o nome de itens e entidades, em pt_br quando o mod (ou o Minecraft)
 * traz a tradução, senão em en_us.
 */
import { openZip } from '../zip.mjs'

const RE = {
  itemModel: /^assets\/([^/]+)\/models\/item\/([^/]+)\.json$/,
  lang: /^assets\/([^/]+)\/lang\/(en_us|pt_br)\.json$/,
  advancement: /^data\/([^/]+)\/advancement\/(.+)\.json$/,
  structure: /^data\/([^/]+)\/worldgen\/structure\/(.+)\.json$/,
  dimension: /^data\/([^/]+)\/dimension\/(.+)\.json$/,
  biome: /^data\/([^/]+)\/worldgen\/biome\/(.+)\.json$/,
  texture: /^assets\/([^/]+)\/(textures\/.+\.png)$/
}
const LANG_KEY = /^(item|block|entity)\.([a-z0-9_-]+)\.([a-z0-9_-]+)$/

function parseJson(buf) {
  try {
    return JSON.parse(buf.toString('utf8').replace(/^﻿/, ''))
  } catch {
    return null
  }
}

export function emptyRegistry() {
  return {
    items: new Set(),
    entities: new Set(),
    advancements: new Set(),
    structures: new Set(),
    dimensions: new Set(['minecraft:overworld', 'minecraft:the_nether', 'minecraft:the_end']),
    biomes: new Set(),
    /** 'ns:textures/caminho.png' (imagens dos capítulos) */
    textures: new Set(),
    /** id -> { en, pt } (itens, blocos e entidades) */
    names: new Map()
  }
}

function addName(reg, id, lang, text) {
  if (typeof text !== 'string' || !text) return
  const cur = reg.names.get(id) ?? {}
  if (lang === 'pt_br') cur.pt = text
  else cur.en = text
  reg.names.set(id, cur)
}

function addLang(reg, json, lang) {
  if (!json || typeof json !== 'object') return
  for (const [k, v] of Object.entries(json)) {
    const m = LANG_KEY.exec(k)
    if (!m) continue
    const id = `${m[2]}:${m[3]}`
    // Item só vale pelo modelo (abaixo): chaves item.* também servem para dicas (ex.: item.mod.capacete1).
    if (m[1] === 'entity') reg.entities.add(id)
    addName(reg, id, lang, v)
  }
}

/** Lê um jar (Buffer) e soma o que ele registra. */
export function addJar(reg, buf) {
  const zip = openZip(buf)
  for (const name of zip.names()) {
    let m
    if ((m = RE.itemModel.exec(name))) reg.items.add(`${m[1]}:${m[2]}`)
    else if ((m = RE.lang.exec(name))) addLang(reg, parseJson(zip.read(name)), m[2])
    else if ((m = RE.advancement.exec(name))) reg.advancements.add(`${m[1]}:${m[2]}`)
    else if ((m = RE.structure.exec(name))) reg.structures.add(`${m[1]}:${m[2]}`)
    else if ((m = RE.dimension.exec(name))) reg.dimensions.add(`${m[1]}:${m[2]}`)
    else if ((m = RE.biome.exec(name))) reg.biomes.add(`${m[1]}:${m[2]}`)
    else if ((m = RE.texture.exec(name))) reg.textures.add(`${m[1]}:${m[2]}`)
  }
}

/** Soma as texturas de um texture pack do grupo (resourcepacks-src/<Nome>), lido da pasta. */
export function addResourceFiles(reg, paths) {
  for (const name of paths) {
    const m = RE.texture.exec(name)
    if (m) reg.textures.add(`${m[1]}:${m[2]}`)
  }
}

/**
 * Imagem de capítulo existe? 'ns:textures/x.png' é arquivo; 'ns:block/x' (sem .png) é sprite do atlas de blocos,
 * que o FTB desenha animado (portal, água, lava).
 */
export function textureExists(reg, image) {
  const m = /^([a-z0-9_.-]+):([a-z0-9_./-]+)$/.exec(image)
  if (!m) return false
  return m[2].endsWith('.png') ? reg.textures.has(image) : reg.textures.has(`${m[1]}:textures/${m[2]}.png`)
}

/** Soma uma tradução já lida (o pt_br.json do Minecraft, que fica nos assets e não no jar). */
export function addLangJson(reg, json, lang) {
  addLang(reg, json, lang)
}

/** Nome para mostrar: pt_br, senão en_us, senão o próprio id. */
// Erros de digitação nas traduções pt_br dos próprios mods (o livro mostra o nome certo).
const PT_FIX = new Map([['Abominação Decompostad', 'Abominação Decomposta']])

export function nameOf(reg, id) {
  const n = reg.names.get(id)
  const pt = n?.pt && (PT_FIX.get(n.pt) ?? n.pt)
  return pt ?? n?.en ?? id
}
