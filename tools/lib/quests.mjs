/**
 * Gerador do livro de quests (FTB Quests 2101) a partir de quests-src/.
 *
 * Entrada: quests-src/pack.mjs (configurações e grupos) e quests-src/chapters/*.mjs (um capítulo por arquivo, na
 * ordem do nome). Saída: config/ftbquests/quests/ (data.snbt, chapter_groups.snbt, chapters/*.snbt e
 * lang/pt_br.snbt), que ninguém edita à mão: cada build regrava a pasta inteira e apaga o que sobrou.
 * Também grava, no texture pack Mirai Livro, quais capítulos usam cada fundo animado (ver writeScenes).
 *
 * IDs: saem de sha1 da chave (capítulo, quest, tarefa, recompensa), então são os mesmos a cada build. O progresso
 * dos jogadores (world/ftbquests/ no servidor) fica preso a eles: mudar a chave de uma quest publicada zera o
 * progresso dela.
 *
 * Validação (com os jars do pack + o Minecraft): itens, entidades, conquistas, estruturas, dimensões e biomas que
 * não existem; IDs repetidos; dependências inexistentes ou em ciclo; quests sobrepostas. Com erro, a pasta de
 * saída não é tocada.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { addJar, addLangJson, addResourceFiles, emptyRegistry, nameOf, textureExists } from './quests/registry.mjs'
import { byte, dbl, inline, lng, toSnbt } from './quests/snbt.mjs'
import { vanillaJar, vanillaPtBr } from './quests/vanilla.mjs'
import { mobTexture } from './quests/dsl.mjs'
import { readDpRequirements } from './quests/dp.mjs'

export const QUESTS_DIR = 'config/ftbquests/quests'
const FILE_ID = '0000000000000001'
const LOCALE = 'pt_br'

/* ------------------------------------------------------------------ IDs */

const usedIds = new Map()

/** Long positivo em 16 dígitos hexadecimais, estável para a mesma semente. */
function makeId(seed) {
  let s = seed
  for (;;) {
    const h = createHash('sha1').update(s).digest('hex').slice(0, 16).toUpperCase()
    const id = (parseInt(h[0], 16) & 7).toString(16).toUpperCase() + h.slice(1)
    if (id !== FILE_ID && id !== '0000000000000000') return id
    s += '#'
  }
}

/* ------------------------------------------------------------------ registro */

/** Registro de ids do pack. `jars`: lista de Buffers (mods); o Minecraft entra aqui. */
export async function loadRegistry(root, mc, jars) {
  const reg = emptyRegistry()
  addJar(reg, await vanillaJar(root, mc))
  const pt = await vanillaPtBr(root, mc).catch(() => null)
  if (pt) addLangJson(reg, pt, 'pt_br')
  for (const buf of jars) addJar(reg, buf)
  // texturas dos texture packs do grupo (o tema do livro traz as dele)
  const rp = join(root, 'resourcepacks-src')
  if (existsSync(rp)) for (const d of readdirSync(rp)) addResourceFiles(reg, listFiles(join(rp, d)))
  return reg
}

/* ------------------------------------------------------------------ fonte */

async function loadSource(root, ctx) {
  const src = join(root, 'quests-src')
  const packMod = await import(pathToFileURL(join(src, 'pack.mjs')).href)
  const pack = typeof packMod.default === 'function' ? await packMod.default(ctx) : packMod.default
  const dir = join(src, 'chapters')
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort() : []
  const chapters = []
  for (const f of files) {
    const mod = await import(pathToFileURL(join(dir, f)).href)
    const def = typeof mod.default === 'function' ? await mod.default(ctx) : mod.default
    if (!def) continue // capítulo que decidiu não existir (ex.: portal sem requisitos)
    chapters.push({ ...def, file: `quests-src/chapters/${f}` })
  }
  return { pack, chapters }
}

/* ------------------------------------------------------------------ layout */

const HGAP = 0.75
const VGAP = 0.5
const SNAP = 0.75 // meia casa da grade de 1,5 dos capítulos desenhados à mão
const round = (v) => Math.round(v * 100) / 100
const snapUp = (v) => Math.ceil(v / SNAP - 1e-9) * SNAP
const snap = (v) => Math.round(v / SNAP) * SNAP

/**
 * Desenho feito à mão, para o capítulo em que o automático embaralha as linhas:
 * - pos: { chave: [x, y] } (chave da quest ou 'capitulo/quest' do link);
 * - explorar: { y, quests: [...], x (padrão 0), nome } -> fileira das opcionais avulsas, dentro de uma moldura e sem as
 *   linhas até a primeira quest (elas continuam dependendo dela).
 */
function posicionar(ch, errors) {
  const nodes = new Map([...ch.quests, ...ch.links].map((q) => [q.key, q]))
  const por = (key, x, y) => {
    const q = nodes.get(key)
    if (!q) errors.push(`${ch.file}: posição para "${key}", que não é quest nem link do capítulo.`)
    else Object.assign(q, { x, y })
    return q
  }
  for (const [key, [x, y]] of Object.entries(ch.pos ?? {})) por(key, x, y)
  if (ch.explorar) {
    const { quests, x = 0, y, nome = 'Para explorar', color = '#E8B85A' } = ch.explorar
    quests.forEach((key, i) => {
      const q = por(key, x + i * 1.5, y)
      if (q && !q.link) q.hideDeps = true
    })
    const area = { x: [x - 0.5, x + (quests.length - 1) * 1.5 + 0.5], y: [y - 0.5, y + 0.5] }
    ch.images = [...(ch.images ?? []), { moldura: { nome, color, area, rotulo: 'topo', key: 'explorar' } }]
  }
}

/**
 * `centrar: true`: leva o meio do capítulo para o ponto (0, 0). É para o primeiro capítulo do livro: ao abrir, o FTB
 * mostra esse ponto e ignora o autofocus.
 */
function centrar(ch) {
  const nodes = [...ch.quests, ...ch.links]
  for (const k of ['x', 'y']) {
    const vs = nodes.map((n) => n[k])
    const meio = snap((Math.min(...vs) + Math.max(...vs)) / 2)
    for (const n of nodes) n[k] = round(n[k] - meio)
    for (const { moldura: m } of ch.images ?? []) if (m) m.area = { ...m.area, [k]: m.area[k].map((v) => v - meio) }
  }
}

/**
 * Colunas pela profundidade das dependências dentro do capítulo; em cada coluna, cada quest tenta ficar na altura
 * média das que ela depende, e as que colidem são empurradas para baixo. Tudo cai numa grade de 0,75.
 * - link: na coluna logo antes da primeira quest local que depende dele (a linha fica curta);
 * - opcional: entra depois do caminho principal da coluna, no primeiro vão livre perto da altura que ela queria;
 * - intro solta (sem dependências nem dependentes no capítulo): à esquerda de tudo, na altura do meio.
 * x/y manuais ficam como estão.
 */
function layout(chapter) {
  const links = chapter.links ?? []
  const qs = [...chapter.quests, ...links]
  const byKey = new Map(qs.map((q) => [q.key, q]))
  const isLink = (q) => Boolean(q.link)
  const localDeps = (q) => (q.deps ?? []).filter((d) => byKey.has(d))
  const dependents = new Map()
  for (const q of chapter.quests) for (const d of localDeps(q)) (dependents.get(d) ?? dependents.set(d, []).get(d)).push(q)
  const loneIntro = (q) => q.kind === 'intro' && !localDeps(q).length && !dependents.has(q.key)

  // profundidade sem contar os links; o link fica uma coluna antes do dependente mais à esquerda
  const depth = new Map()
  const visiting = new Set()
  const depthOf = (q) => {
    if (depth.has(q.key)) return depth.get(q.key)
    if (isLink(q)) {
      const ds = (dependents.get(q.key) ?? []).map(depthOf)
      depth.set(q.key, ds.length ? Math.min(...ds) - 1 : 0)
      return depth.get(q.key)
    }
    if (visiting.has(q.key)) return 0 // ciclo: a validação acusa
    visiting.add(q.key)
    const ps = localDeps(q).filter((k) => !isLink(byKey.get(k)))
    const d = ps.length ? Math.max(...ps.map((k) => depthOf(byKey.get(k)))) + 1 : 0
    visiting.delete(q.key)
    depth.set(q.key, d)
    return d
  }
  // quest que só depende de links começa uma coluna depois deles
  for (const q of chapter.quests) if (localDeps(q).length && localDeps(q).every((k) => isLink(byKey.get(k)))) depth.set(q.key, 1)
  const auto = qs.filter((q) => (q.x === undefined || q.y === undefined) && !loneIntro(q))
  const minDepth = Math.min(0, ...auto.map(depthOf))
  const cols = []
  for (const q of auto) (cols[depthOf(q) - minDepth] ??= []).push(q)
  const { dx = HGAP, dy = VGAP } = chapter.layout ?? {}
  const sizeOf = (q) => q.size ?? 1
  const gap = (a, b) => (sizeOf(a) + sizeOf(b)) / 2 + dy
  let x = 0
  let prevMax = 0
  let first = true
  for (let c = 0; c < cols.length; c++) {
    const col = cols[c] ?? []
    if (!col.length) continue
    const maxSize = Math.max(...col.map(sizeOf))
    x = first ? 0 : snapUp(x + (prevMax + maxSize) / 2 + dx)
    first = false
    prevMax = maxSize
    const want = col.map((q, i) => {
      // a altura que ela quer: a média das quests de que depende (ou, para um link, das que dependem dele)
      const ps = (isLink(q) ? [] : localDeps(q).map((k) => byKey.get(k))).filter((p) => p.y !== undefined)
      return { q, i, y: ps.length ? ps.reduce((s, p) => s + p.y, 0) / ps.length : null }
    })
    // sem pai posicionado: segue a ordem do arquivo depois dos que têm
    let next = Math.max(-Infinity, ...want.filter((w) => w.y !== null).map((w) => w.y))
    next = Number.isFinite(next) ? next + 1 : 0
    for (const w of want) if (w.y === null) w.y = next++
    want.sort((a, b) => a.y - b.y || a.i - b.i)
    const main = want.filter((w) => !w.q.optional)
    const extra = want.filter((w) => w.q.optional)
    const placed = []
    for (const w of main) {
      const prev = placed[placed.length - 1]
      placed.push({ q: w.q, want: w.y, y: snap(Math.max(w.y, prev ? prev.y + gap(prev.q, w.q) : -Infinity)) })
    }
    // centraliza o caminho principal na altura que ele queria (sem sair da grade)
    const shift = main.length ? snap(placed.reduce((s, p) => s + (p.want - p.y), 0) / placed.length) : 0
    for (const p of placed) p.y += shift
    for (const w of extra) {
      let y = snap(w.y)
      while (placed.some((p) => Math.abs(p.y - y) < gap(p.q, w.q) - 1e-9)) y += SNAP
      placed.push({ q: w.q, want: w.y, y })
    }
    for (const p of placed) {
      p.q.x = round(x)
      p.q.y = round(p.y)
    }
  }
  // links automáticos: na altura média dos dependentes, no vão livre mais perto disso dentro da coluna
  for (const l of links.filter((q) => auto.includes(q))) {
    const ds = dependents.get(l.key) ?? []
    if (!ds.length) continue
    const target = snap(ds.reduce((s, d) => s + d.y, 0) / ds.length)
    const others = qs.filter((o) => o !== l && o.x !== undefined && o.y !== undefined && Math.abs(o.x - l.x) < (sizeOf(o) + sizeOf(l)) / 2 + dx)
    const free = (y) => others.every((o) => Math.abs(o.y - y) >= gap(o, l) - 1e-9 || Math.abs(o.x - l.x) >= (sizeOf(o) + sizeOf(l)) / 2)
    for (let k = 0; k < 200; k++) {
      const y = target + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * SNAP
      if (free(y)) {
        l.y = round(y)
        break
      }
    }
  }
  // intro solta: à esquerda, na altura do meio do capítulo
  const placedAll = qs.filter((q) => q.x !== undefined && q.y !== undefined && !loneIntro(q))
  for (const q of qs.filter(loneIntro)) {
    if (q.x !== undefined && q.y !== undefined) continue
    if (!placedAll.length) {
      q.x = 0
      q.y = 0
      continue
    }
    const ys = placedAll.map((p) => p.y)
    q.x = round(Math.min(...placedAll.map((p) => p.x - sizeOf(p) / 2)) - SNAP - sizeOf(q) / 2 - dx)
    q.x = round(Math.floor(q.x / SNAP) * SNAP)
    q.y = round(snap((Math.min(...ys) + Math.max(...ys)) / 2))
  }
}

/* ------------------------------------------------------------------ compilação */

// opções de quest() (dsl.mjs) que o compilador entende; id, x e y são preenchidos aqui
const QUEST_KEYS = new Set(['key', 'id', 'title', 'subtitle', 'desc', 'icon', 'tasks', 'rewards', 'deps', 'x', 'y', 'size', 'shape', 'optional', 'hideDeps', 'minDeps', 'invisible', 'kind', 'tags', 'secret'])

/**
 * Linguagem visual do livro: o papel da quest decide a forma, o tamanho e as tags que o tema (resourcepacks-src/
 * Mirai Livro) usa para colorir. shape/size escritos na quest ganham do papel.
 */
export const KINDS = {
  intro: { shape: 'hexagon', size: 1.5, tags: ['intro'] }, // abertura do capítulo
  chefe: { shape: 'diamond', size: 1.25, tags: ['chefe'] },
  chefao: { shape: 'diamond', size: 1.5, tags: ['chefe'] }, // chefe de fim de etapa (Wither, Dragão, Warden...)
  marco: { shape: 'gear', size: 1.5, tags: ['marco'] }, // conquista que abre uma etapa nova
  final: { shape: 'gear', size: 2, tags: ['marco'] }, // fecho do capítulo
  estacao: { shape: 'gear', size: 1 }, // bloco de trabalho (mesa, forno, máquina)
  leitura: { shape: 'rsquare', size: 1 }, // só ler e marcar (o padrão das quests só com checkmark)
  segredo: { shape: 'heart', size: 0.8, tags: ['segredo'] }, // escondida até as dependências: veja `secret`
  opcional: { shape: 'circle', size: 0.8, tags: ['opcional'] } // o padrão das opcionais sem papel
}

/** Forma, tamanho e tags finais da quest (papel + opcional + o que foi escrito nela). */
function visualOf(q) {
  const onlyCheck = q.tasks?.length && q.tasks.every((t) => t.type === 'checkmark')
  const kind = q.kind ? KINDS[q.kind] : q.secret ? KINDS.segredo : q.optional ? KINDS.opcional : onlyCheck ? KINDS.leitura : null
  const tags = [...(kind?.tags ?? []), ...(q.optional && !kind?.tags?.includes('opcional') ? ['opcional'] : []), ...(q.tags ?? [])]
  return { shape: q.shape ?? kind?.shape, size: q.size ?? kind?.size, tags: [...new Set(tags)] }
}

const splitLines = (v) => (v === undefined ? undefined : Array.isArray(v) ? v : String(v).split('\n'))

const PAGE = '{@pagebreak}'
const LONG_DESC = 800 // caracteres: acima disso a descrição ganha uma segunda página

/**
 * Descrição pronta para o FTB: '---' sozinho na linha vira quebra de página; sem '---', a descrição longa quebra
 * na linha em branco mais perto do meio. A missão com retrato 3D ganha o retrato no topo; a abertura do
 * capítulo (kind intro), o ícone grande, quando o
 * item tem textura própria (textures/item).
 */
function descLines(q, reg) {
  let lines = splitLines(q.desc)
  if (!lines) return undefined
  lines = lines.map((l) => (l.trim() === '---' ? PAGE : l))
  const size = (ls) => ls.reduce((s, l) => s + l.length, 0)
  if (!lines.includes(PAGE) && size(lines) > LONG_DESC) {
    let best = -1
    let bestDiff = Infinity
    for (let i = 1; i < lines.length - 1; i++) {
      if (lines[i] !== '') continue
      const before = size(lines.slice(0, i))
      const after = size(lines.slice(i + 1))
      if (before < 250 || after < 250) continue
      const diff = Math.abs(before - after)
      if (diff < bestDiff) {
        bestDiff = diff
        best = i
      }
    }
    if (best >= 0) lines = [...lines.slice(0, best), PAGE, ...lines.slice(best + 1)]
  }
  const retrato = portrait(q.icon, reg)?.components?.['ftbquests:icon']
  if (retrato) lines = [`{image:${retrato} width:80 height:80 align:center}`, '', ...lines]
  const icon = iconItemId(q.icon)
  if (q.kind === 'intro' && icon && reg) {
    const [ns, path] = icon.split(':')
    const tex = `${ns}:textures/item/${path}.png`
    if (reg.textures.has(tex)) lines = [`{image:${tex} width:32 height:32 align:center}`, '', ...lines]
  }
  return lines
}

function itemStack(id, components) {
  return components ? { components, count: 1, id } : { count: 1, id }
}

function iconOf(icon) {
  if (!icon) return undefined
  if (typeof icon === 'string') return { id: icon }
  return icon.components ? { components: icon.components, id: icon.id } : { id: icon.id }
}

const iconItemId = (icon) => (typeof icon === 'string' ? icon : icon?.id)

/**
 * Ovo de invocação como ícone vira o retrato 3D da criatura, quando ele existe no Mirai Livro. O ícone é o item
 * custom_icon do FTB apontando para a textura: passa pelo servidor dedicado, que não conhece ícones de entidade.
 */
const RETRATO_MIN = 1.5
const RETRATO_ESCALA = 1.45
function portrait(icon, reg) {
  const m = /^([a-z0-9_.-]+:[a-z0-9_./-]+)_spawn_egg$/.exec(iconItemId(icon) ?? '')
  // criatura comprida fica nos pés do quadro (para pisar no pedestal); como ícone, a cópia "_icone" vem no meio
  const pes = m && mobTexture(m[1])
  const meio = pes?.replace(/\.png$/, '_icone.png')
  const tex = meio && reg?.textures.has(meio) ? meio : pes
  return tex && reg?.textures.has(tex) ? { id: 'ftbquests:custom_icon', components: { 'ftbquests:icon': tex } } : icon
}

/* ------------------------------------------------------------------ molduras e plaquinhas */

/*
 * Escala das imagens. O FTB posiciona tudo numa grade em que 1 casa vale (1,5 + quest_spacing / 4) × zoom pixels,
 * mas desenha imagem e quest com largura × 1,5 × zoom (QuestPanel.alignWidgets e QuestScreen.getQuestButtonSize):
 * com o quest_spacing padrão (1,0, do tema do FTB; o Mirai Livro não muda), uma imagem de 10 casas cobre só 8,6.
 * O gerador grava largura e altura × IMG_K, para a imagem ocupar exatamente as casas pedidas: moldura fecha com a
 * posição das quests e ladrilhos (estrada, obsidiana, fundo) encostam sem fresta. Pela mesma conta, uma quest de
 * tamanho s ocupa s / IMG_K casas. Se o tema mudar o quest_spacing, mude aqui também.
 */
const QUEST_SPACING = 1
const IMG_K = (1.5 + QUEST_SPACING / 4) / 1.5
const fine = (v) => Math.round(v * 10000) / 10000

const LIVRO = 'survivalplus:textures/gui/livro'
const TEX = {
  fundo: `${LIVRO}/moldura.png`, // miolo da moldura: degradê suave, estica sem deformar
  linha: `${LIVRO}/linha.png`, // traço da borda
  rebite: `${LIVRO}/rebite.png`, // enfeite dos cantos
  placa: `${LIVRO}/placa.png`, // miolo escuro das plaquinhas
  vazio: `${LIVRO}/vazio.png` // transparente: só carrega o texto
}

// Avanço de cada caractere na fonte padrão do Minecraft, em pixels (com o espaço entre letras); o resto é 6.
const FONT_PX = { ' ': 4, '!': 2, '"': 5, "'": 3, '(': 5, ')': 5, '*': 5, ',': 2, '.': 2, ':': 2, ';': 2, '<': 5, '>': 5, '@': 7, I: 4, '[': 4, ']': 4, '`': 3, f: 5, i: 2, í: 3, k: 5, l: 3, t: 4, '{': 5, '|': 2, '}': 5, '~': 7 }
const textPx = (s) => Math.max(0, [...String(s).replace(/&[0-9a-fk-or]/gi, '')].reduce((w, c) => w + (FONT_PX[c] ?? 6), 0) - 1)
// O FTB encolhe o texto até caber na imagem (pela largura ou pela altura, o que apertar primeiro). Com a largura
// calculada pelo texto, quem aperta é a altura: toda plaquinha com a mesma altura de texto tem a mesma letra.
const textW = (s, th) => (textPx(s) * th * 1.08) / 9

/**
 * Caixa: o miolo esticado e quatro traços por cima. O FTB arredonda posição e tamanho de cada imagem para pixels
 * inteiros: peças lado a lado deixariam fresta ou sobreposição; traço por cima do miolo não. Uma textura única
 * esticada deformaria a borda (mais grossa no lado comprido).
 */
function caixa(key, { x0, y0, x1, y1, color, alpha, fundo, line, lineAlpha = 230, rebites = false, order, hover, quest }) {
  const w = x1 - x0
  const h = y1 - y0
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  const out = [
    { texture: fundo, key: `${key}_fundo`, x: cx, y: cy, w, h, color, alpha, order, hover, quest },
    { texture: TEX.linha, key: `${key}_borda_c`, x: cx, y: y0 + line / 2, w, h: line, color, alpha: lineAlpha, order: order + 1 },
    { texture: TEX.linha, key: `${key}_borda_b`, x: cx, y: y1 - line / 2, w, h: line, color, alpha: lineAlpha, order: order + 1 },
    { texture: TEX.linha, key: `${key}_borda_e`, x: x0 + line / 2, y: cy, w: line, h, color, alpha: lineAlpha, order: order + 1 },
    { texture: TEX.linha, key: `${key}_borda_d`, x: x1 - line / 2, y: cy, w: line, h, color, alpha: lineAlpha, order: order + 1 }
  ]
  if (rebites) {
    const r = 0.3
    for (const [i, [x, y]] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].entries()) {
      out.push({ texture: TEX.rebite, key: `${key}_rebite${i}`, x: x + (x === x0 ? r / 2 : -r / 2), y: y + (y === y0 ? r / 2 : -r / 2), w: r, h: r, color, order: order + 2 })
    }
  }
  return out
}

// Plaquinha com texto: largura pelo texto, para a letra sair do mesmo tamanho em todas.
const PLACA_TH = 0.28 // altura do texto
function placaImgs(key, { x, y, text, color, th = PLACA_TH, w, order = 3, quest, hover }) {
  const tw = textW(text, th)
  const pw = w ?? tw + 0.5
  const ph = th + 0.28
  return {
    w: pw,
    h: ph,
    images: [
      ...caixa(key, { x0: x - pw / 2, y0: y - ph / 2, x1: x + pw / 2, y1: y + ph / 2, color, alpha: 235, fundo: TEX.placa, line: 0.06, lineAlpha: 255, order, hover, quest }),
      { texture: TEX.vazio, key: `${key}_texto`, x, y, w: tw, h: th, text, order: order + 3, quest }
    ]
  }
}
const placaW = (text, th = PLACA_TH) => textW(text, th) + 0.5

const MOLDURA_KEYS = ['nome', 'color', 'hover', 'area', 'rotulo', 'alinhar', 'pad', 'alpha', 'key']
const PLACA_KEYS = ['text', 'x', 'y', 'near', 'color', 'quest', 'hover', 'key', 'th', 'after']

/**
 * Resolve as entradas especiais de `images` depois do layout (devolve a lista de imagens comuns):
 * - { placa: { text, x, y, near, color, quest, hover, key, th } }: plaquinha com texto (ver placaImgs);
 * - { moldura: { nome, color, hover, area: { x: [a, b], y: [c, d] }, rotulo: 'esquerda' | 'topo', alinhar, pad,
 *   alpha, key } }: moldura em volta de tudo cujo centro cai na área (quests, links e imagens), do tamanho real de
 *   cada coisa, com o nome dentro: numa coluna à esquerda ou numa plaquinha sobre a borda de cima.
 *   Molduras com o mesmo `alinhar` dividem as bordas da esquerda e da direita e a largura da coluna do nome, e
 *   ficam com o mesmo vão entre si: a de baixo sobe ou desce, junto com tudo que está abaixo dela.
 */
function decorations(ch, errors) {
  const where = ch.file
  const nodes = [...(ch.quests ?? []), ...ch.links]
  const entries = ch.images ?? []
  const ext = (q) => (q.size ?? 1) / IMG_K / 2 // o tamanho com que o FTB desenha a quest, em casas
  const inside = (a, p) => p.x >= a.x[0] && p.x <= a.x[1] && p.y >= a.y[0] && p.y <= a.y[1]
  const nodeOf = (k) => nodes.find((o) => o.key === k || o.link === k)

  const frames = []
  for (const e of entries) {
    if (!e.moldura) continue
    const f = { ...e.moldura }
    for (const k of Object.keys(f)) if (!MOLDURA_KEYS.includes(k)) errors.push(`${where}: moldura "${f.nome}" com opção desconhecida "${k}".`)
    if (!f.area?.x || !f.area?.y) errors.push(`${where}: moldura "${f.nome}" sem área.`)
    f.members = f.area?.x ? nodes.filter((q) => inside(f.area, q)) : []
    f.pad ??= 0.3
    f.rotulo ??= 'esquerda'
    frames.push(f)
  }

  /* colunas: [[nomes da esquerda], [nomes da direita]] põe as molduras lado a lado (a página alta demais cabe na tela) */
  if (ch.colunas) {
    const box0 = (fs) => ({ x0: Math.min(...fs.flatMap((f) => f.members.map((q) => q.x - ext(q)))), x1: Math.max(...fs.flatMap((f) => f.members.map((q) => q.x + ext(q)))), y0: Math.min(...fs.flatMap((f) => f.members.map((q) => q.y - ext(q)))) })
    const cols = ch.colunas.map((nomes) => nomes.map((n) => frames.find((f) => f.nome === n) ?? errors.push(`${where}: colunas: moldura "${n}" não existe.`)).filter((f) => f.members?.length))
    for (const f of frames) if (!cols.some((c) => c.includes(f))) errors.push(`${where}: moldura "${f.nome}" fora de colunas.`)
    cols.forEach((fs, c) => {
      for (const f of fs) f.alinhar = `${f.alinhar}:${c}`
      if (!c) return
      const prev = box0(cols[c - 1])
      const lw = Math.max(...fs.map((f) => placaW(f.nome))) + 0.4 // a coluna do nome, à esquerda das quests
      const dx = Math.round((prev.x1 + 2 * fs[0].pad + lw + 0.7 - box0(fs).x0) * 4) / 4
      const dy = round(box0(cols[0]).y0 + (ch.colunasTopo ?? 0) - box0(fs).y0)
      for (const f of fs) {
        for (const q of f.members) ((q.x = round(q.x + dx)), (q.y = round(q.y + dy)))
        f.area = { x: f.area.x.map((v) => v + dx), y: f.area.y.map((v) => v + dy) }
      }
    })
  }

  /* empilhadas: o mesmo vão entre todas (a de baixo sobe ou desce, junto com tudo que está abaixo dela) */
  const GAP = 0.5
  const box = (list) => ({
    x0: Math.min(...list.map((b) => b.x0)),
    x1: Math.max(...list.map((b) => b.x1)),
    y0: Math.min(...list.map((b) => b.y0)),
    y1: Math.max(...list.map((b) => b.y1))
  })
  const nodeBox = (q) => ({ x0: q.x - ext(q), x1: q.x + ext(q), y0: q.y - ext(q), y1: q.y + ext(q) })
  const groups = new Map()
  for (const f of frames) if (f.alinhar && f.members.length) groups.set(f.alinhar, [...(groups.get(f.alinhar) ?? []), f])
  for (const fs of groups.values()) {
    fs.sort((a, b) => box(a.members.map(nodeBox)).y0 - box(b.members.map(nodeBox)).y0)
    for (let i = 1; i < fs.length; i++) {
      const above = box(fs[i - 1].members.map(nodeBox)).y1 + fs[i - 1].pad
      const top = box(fs[i].members.map(nodeBox)).y0 - fs[i].pad
      const delta = Math.round((above + GAP - top) * 4) / 4
      if (delta === 0) continue
      const from = Math.min(...fs[i].members.map((q) => q.y)) - 1e-6
      const above0 = Math.max(...fs[i - 1].members.map((q) => q.y))
      const move = ch.colunas ? new Set(fs.slice(i).flatMap((f) => f.members)) : nodes
      for (const q of move) if (q.y >= from && q.y > above0) q.y = round(q.y + delta)
    }
  }

  /* plaquinhas e imagens comuns, já com a posição final */
  const out = []
  const placed = [] // { key, x, y, x0, x1, y0, y1 } das imagens, para as molduras
  for (const e of entries) {
    if (e.moldura) continue
    if (e.placa) {
      const p = e.placa
      for (const k of Object.keys(p)) if (!PLACA_KEYS.includes(k)) errors.push(`${where}: placa "${p.text}" com opção desconhecida "${k}".`)
      let x = p.x ?? 0
      let y = p.y ?? 0
      if (p.near !== undefined) {
        const q = nodeOf(p.near)
        if (!q) errors.push(`${where}: placa "${p.text}": near "${p.near}" não é quest nem link deste capítulo.`)
        else ((x = q.x + x), (y = q.y + y))
      }
      const pl = placaImgs(p.key ?? `placa_${p.text}`, { ...p, x, y })
      out.push(...(p.after ? pl.images.map((im) => ({ ...im, after: p.after })) : pl.images))
      placed.push({ x, y, x0: x - pl.w / 2, x1: x + pl.w / 2, y0: y - pl.h / 2, y1: y + pl.h / 2 })
      continue
    }
    out.push(e)
    const q = e.near !== undefined ? nodeOf(e.near) : null
    const x = (q?.x ?? 0) + (e.x ?? 0)
    const y = (q?.y ?? 0) + (e.y ?? 0)
    const w = e.w ?? 1
    const h = e.h ?? 1
    placed.push({ x, y, x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 })
  }

  /* molduras */
  const content = (f) => {
    const list = [...f.members.map(nodeBox), ...(f.area?.x ? placed.filter((p) => inside(f.area, p)) : [])]
    return list.length ? box(list) : null
  }
  const shared = new Map() // alinhar -> { x0, x1, lw }
  for (const [k, fs] of groups) {
    const bs = fs.map(content).filter(Boolean)
    shared.set(k, { x0: Math.min(...bs.map((b) => b.x0)), x1: Math.max(...bs.map((b) => b.x1)), lw: Math.max(...fs.map((f) => placaW(f.nome))) })
  }
  for (const f of frames) {
    const c = content(f)
    if (!c) {
      errors.push(`${where}: moldura "${f.nome}" sem nada dentro da área.`)
      continue
    }
    const key = f.key ?? `moldura_${f.nome}`
    const s = shared.get(f.alinhar)
    const lw = s?.lw ?? placaW(f.nome)
    let x0 = (s?.x0 ?? c.x0) - f.pad
    const x1 = (s?.x1 ?? c.x1) + f.pad
    let y0 = c.y0 - f.pad
    let y1 = c.y1 + f.pad
    let px
    let py
    if (f.rotulo === 'esquerda') {
      const ph = PLACA_TH + 0.28
      if (y1 - y0 < ph + 0.5) ((y0 -= (ph + 0.5 - (y1 - y0)) / 2), (y1 = y0 + ph + 0.5))
      x0 -= lw + 0.4
      px = x0 + 0.25 + lw / 2
      py = (y0 + y1) / 2
    } else {
      // a plaquinha fica sobre a borda de cima, com metade para dentro: a folga de cima conta essa metade
      y0 -= (PLACA_TH + 0.28) / 2 + 0.1
      px = x0 + 0.35 + lw / 2
      py = y0
    }
    out.push(...caixa(key, { x0, y0, x1, y1, color: f.color, alpha: f.alpha ?? 45, fundo: TEX.fundo, line: 0.1, rebites: true, order: -6, hover: f.hover }))
    out.push(...placaImgs(`${key}_nome`, { x: px, y: py, text: f.nome, color: f.color, w: lw, order: 3 }).images)
  }
  return out
}

/**
 * Monta os arquivos. Devolve { files: Map(caminho relativo -> texto), errors, warnings, stats }.
 * `reg` pode ser null (sem validação de ids).
 */
export function compileQuests({ pack, chapters }, reg) {
  const errors = []
  const warnings = []
  const lang = {}
  const files = new Map()
  usedIds.clear()
  // link() (dsl.mjs) vai na mesma lista das quests; aqui ele se separa: vira quest_links no capítulo
  for (const ch of chapters) {
    const all = ch.quests ?? []
    ch.links = all.filter((q) => q.link).map((l) => ({ ...l, key: l.link }))
    ch.quests = all.filter((q) => !q.link)
  }
  const claim = (id, what) => {
    const prev = usedIds.get(id)
    if (prev) errors.push(`Quests: ID ${id} repetido (${prev} e ${what}). Mude uma das chaves.`)
    else usedIds.set(id, what)
    return id
  }
  const text = (key, value) => {
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) return
    // O FTB lê "&" + letra como código de cor e, com uma letra que não é código, mostra "Invalid formatting!" no
    // lugar do texto. Códigos válidos: 0-9, a-f, k-o e r. Para o símbolo em si, escreva "e" ou "and".
    for (const line of [value].flat()) {
      const bad = /&(?![0-9a-fk-or])(.?)/i.exec(String(line))
      if (bad) errors.push(`Quests: ${usedIds.get(key.split('.')[1]) ?? key}: "&${bad[1]}" não é código de cor do FTB, em "${String(line).slice(0, 60)}...".`)
    }
    lang[key] = value
  }

  /* grupos */
  const groups = new Map()
  for (const g of pack.groups ?? []) {
    if (groups.has(g.key)) errors.push(`Quests: grupo "${g.key}" repetido em quests-src/pack.mjs.`)
    const id = claim(makeId(`group:${g.key}`), `grupo ${g.key}`)
    groups.set(g.key, { ...g, id, order: groups.size })
    text(`chapter_group.${id}.title`, g.title)
  }

  /* chaves e IDs de todas as quests primeiro (dependências entre capítulos) */
  const chapterKeys = new Set()
  const questIndex = new Map() // 'capitulo/quest' -> { id, chapter, quest }
  for (const ch of chapters) {
    const where = ch.file
    if (!ch.key || !/^[a-z0-9_]+$/.test(ch.key)) errors.push(`${where}: capítulo sem "key" válida (só a-z, 0-9 e _).`)
    if (chapterKeys.has(ch.key)) errors.push(`${where}: capítulo "${ch.key}" repetido.`)
    chapterKeys.add(ch.key)
    if (!groups.has(ch.group)) errors.push(`${where}: grupo "${ch.group}" não existe em quests-src/pack.mjs.`)
    ch.id = claim(makeId(`chapter:${ch.key}`), `capítulo ${ch.key}`)
    const keys = new Set()
    for (const q of ch.quests ?? []) {
      if (!q.key || !/^[a-z0-9_]+$/.test(q.key)) errors.push(`${where}: quest sem "key" válida (só a-z, 0-9 e _): ${JSON.stringify(q.key)}.`)
      if (keys.has(q.key)) errors.push(`${where}: quest "${q.key}" repetida.`)
      keys.add(q.key)
      q.id = claim(makeId(`quest:${ch.key}/${q.key}`), `quest ${ch.key}/${q.key}`)
      questIndex.set(`${ch.key}/${q.key}`, { id: q.id, chapter: ch, quest: q })
      // papel visual antes do layout: o tamanho entra no espaçamento
      if (q.kind && !KINDS[q.kind]) errors.push(`${where}: quest "${q.key}" com kind "${q.kind}" desconhecido (${Object.keys(KINDS).join(', ')}).`)
      const v = visualOf(q)
      // criatura em miniatura não se reconhece: o retrato 3D pede uma missão maior
      const size = portrait(q.icon, reg) !== q.icon ? Math.max(v.size ?? 1, RETRATO_MIN) : v.size
      q.shape = v.shape
      q.size = size === 1 ? undefined : size
      q.tags = v.tags
    }
  }
  // link sem tamanho próprio fica do tamanho da quest original
  for (const ch of chapters) for (const l of ch.links) if (l.size === undefined) l.size = questIndex.get(l.link)?.quest.size

  /* validação de ids contra o pack */
  const known = (set, id) => !reg || id.startsWith('#') || set.has(id)
  const checkId = (where, kind, set, id) => {
    if (typeof id !== 'string' || !/^#?[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(id)) errors.push(`${where}: ${kind} "${id}" não é um id válido.`)
    else if (!known(set, id)) errors.push(`${where}: ${kind} "${id}" não existe no pack.`)
  }

  /* dependências: resolvidas e sem ciclo */
  const resolveDep = (ch, d) => questIndex.get(d.includes('/') ? d : `${ch.key}/${d}`)
  for (const ch of chapters) {
    for (const q of ch.quests ?? []) {
      for (const d of q.deps ?? []) if (!resolveDep(ch, d)) errors.push(`${ch.file}: quest "${q.key}" depende de "${d}", que não existe.`)
    }
    const seen = new Set()
    for (const l of ch.links) {
      const t = questIndex.get(l.link)
      if (!/^[a-z0-9_]+\/[a-z0-9_]+$/.test(l.link) || !t) errors.push(`${ch.file}: link para "${l.link}", que não existe (use 'capitulo/quest').`)
      else if (t.chapter === ch) errors.push(`${ch.file}: link para "${l.link}", que já é deste capítulo.`)
      if (seen.has(l.link)) errors.push(`${ch.file}: link para "${l.link}" repetido.`)
      seen.add(l.link)
      l.id = claim(makeId(`link:${ch.key}/${l.link}`), `link ${ch.key} -> ${l.link}`)
      l.target = t?.id
    }
  }
  const state = new Map()
  const visit = (key, path) => {
    const st = state.get(key)
    if (st === 'done') return
    if (st === 'open') {
      errors.push(`Quests: dependências em ciclo: ${[...path.slice(path.indexOf(key)), key].join(' -> ')}.`)
      return
    }
    state.set(key, 'open')
    const { chapter, quest } = questIndex.get(key)
    for (const d of quest.deps ?? []) {
      const r = resolveDep(chapter, d)
      if (r) visit(`${r.chapter.key}/${r.quest.key}`, [...path, key])
    }
    state.set(key, 'done')
  }
  for (const key of questIndex.keys()) visit(key, [])

  /* capítulos */
  const scenes = new Map() // id do capítulo -> cena (fundo animado)
  const orderInGroup = new Map()
  let nQuests = 0
  let nTasks = 0
  for (const ch of chapters) {
    const where = ch.file
    const g = groups.get(ch.group)
    const order = orderInGroup.get(ch.group) ?? 0
    orderInGroup.set(ch.group, order + 1)
    text(`chapter.${ch.id}.title`, ch.title)
    text(`chapter.${ch.id}.chapter_subtitle`, splitLines(ch.subtitle))
    if (ch.icon) checkId(`${where}: ícone do capítulo`, 'item', reg?.items, iconItemId(portrait(ch.icon, reg)))
    if (!ch.title) warnings.push(`${where}: capítulo sem título.`)

    const scene = ch.cena ?? g?.cena
    if (scene) scenes.set(ch.id, scene)
    if (ch.fundo) errors.push(`${where}: "fundo" não existe mais; o fundo do capítulo é a cena animada ("cena").`)

    posicionar(ch, errors)
    layout(ch)
    if (ch.centrar) centrar(ch)
    const decor = decorations(ch, errors) // molduras podem descer quests: antes de gravar as posições
    const quests = []
    for (const q of ch.quests ?? []) {
      const qw = `${where}: quest "${q.key}"`
      nQuests++
      text(`quest.${q.id}.title`, q.title)
      text(`quest.${q.id}.quest_subtitle`, q.subtitle)
      text(`quest.${q.id}.quest_desc`, descLines(q, reg))
      for (const k of Object.keys(q)) if (!QUEST_KEYS.has(k)) errors.push(`${qw}: opção desconhecida "${k}".`)
      if (q.icon) checkId(`${qw}, ícone`, 'item', reg?.items, iconItemId(portrait(q.icon, reg)))
      if (!q.tasks.length) errors.push(`${qw}: sem tarefas (o FTB a daria como completa de cara).`)

      const tasks = q.tasks.map((t, i) => {
        const tk = t.key ?? `t${i}`
        const id = claim(makeId(`task:${ch.key}/${q.key}/${tk}`), `tarefa ${ch.key}/${q.key}/${tk}`)
        const tw = `${qw}, tarefa ${i + 1}`
        nTasks++
        text(`task.${id}.title`, t.title)
        const out = { id, type: t.type }
        if (t.optional) out.optional_task = true
        switch (t.type) {
          case 'item':
            checkId(tw, 'item', reg?.items, t.id)
            out.item = inline(itemStack(t.id, t.components))
            if (t.count > 1) out.count = lng(t.count)
            break
          case 'kill':
            checkId(tw, 'entidade', reg?.entities, t.entity)
            out.entity = t.entity
            out.value = lng(t.value)
            break
          case 'advancement':
            checkId(tw, 'conquista', reg?.advancements, t.advancement)
            out.advancement = t.advancement
            out.criterion = t.criterion
            break
          case 'structure':
            checkId(tw, 'estrutura', reg?.structures, t.structure)
            out.structure = t.structure
            break
          case 'dimension':
            checkId(tw, 'dimensão', reg?.dimensions, t.dimension)
            out.dimension = t.dimension
            break
          case 'biome':
            checkId(tw, 'bioma', reg?.biomes, t.biome)
            out.biome = t.biome
            break
          case 'gamestage':
            if (!/^[A-Za-z0-9._+-]+$/.test(t.stage ?? '')) errors.push(`${tw}: tag "${t.stage}" inválida.`)
            out.stage = t.stage
            break
          case 'checkmark':
            break
          default:
            errors.push(`${tw}: tipo de tarefa desconhecido "${t.type}".`)
        }
        return out
      })

      const rewards = q.rewards.map((r, i) => {
        const rk = r.key ?? `r${i}`
        const id = claim(makeId(`reward:${ch.key}/${q.key}/${rk}`), `recompensa ${ch.key}/${q.key}/${rk}`)
        const rw = `${qw}, recompensa ${i + 1}`
        text(`reward.${id}.title`, r.title)
        // Regra do servidor: nenhuma recompensa sai pelo "coletar todas" do livro; cada uma se pega na própria missão.
        const out = { id, type: r.type, exclude_from_claim_all: true }
        switch (r.type) {
          case 'xp':
            out.xp = r.xp
            break
          case 'xp_levels':
            out.xp_levels = r.xp_levels
            break
          case 'item':
            checkId(rw, 'item', reg?.items, r.id)
            out.item = itemStack(r.id, r.components)
            if (r.count > 1) out.count = r.count
            break
          default:
            errors.push(`${rw}: tipo de recompensa desconhecido "${r.type}".`)
        }
        return out
      })

      const deps = (q.deps ?? []).map((d) => resolveDep(ch, d)?.id).filter(Boolean)
      quests.push({
        dependencies: deps.length ? deps : undefined,
        hide_dependency_lines: q.hideDeps ? true : undefined,
        icon: iconOf(portrait(q.icon, reg)),
        // o quadro do retrato tem sobra dos lados; crescendo, o bicho enche a forma
        icon_scale: portrait(q.icon, reg) !== q.icon ? dbl(RETRATO_ESCALA) : undefined,
        id: q.id,
        invisible: q.invisible ? true : undefined,
        min_required_dependencies: q.minDeps,
        optional: q.optional ? true : undefined,
        rewards: rewards.length ? rewards : undefined,
        hide_until_deps_complete: q.secret ? true : undefined,
        shape: q.shape,
        size: q.size !== undefined ? dbl(q.size) : undefined,
        tags: q.tags.length ? q.tags : undefined,
        tasks,
        x: dbl(q.x),
        y: dbl(q.y)
      })
    }

    /* sobreposição */
    const qs = [...(ch.quests ?? []), ...ch.links]
    for (let i = 0; i < qs.length; i++) {
      for (let j = i + 1; j < qs.length; j++) {
        const a = qs[i]
        const b = qs[j]
        const lim = (((a.size ?? 1) + (b.size ?? 1)) / 2) * 0.9
        if (Math.abs(a.x - b.x) < lim && Math.abs(a.y - b.y) < lim) errors.push(`${where}: quests "${a.key}" e "${b.key}" se sobrepõem (${a.x}, ${a.y}).`)
      }
    }

    /* imagens: mesmo formato do ChapterImage.writeData do FTB (padrões omitidos, o id entra junto) */
    const images = decor.map((im, i) => {
      const iw = `${where}: imagem ${i + 1} (${im.texture})`
      for (const k of Object.keys(im)) if (!['texture', 'x', 'y', 'w', 'h', 'rotation', 'color', 'alpha', 'order', 'hover', 'text', 'align', 'shadow', 'quest', 'after', 'near', 'key'].includes(k)) errors.push(`${iw}: opção desconhecida "${k}".`)
      if (typeof im.texture !== 'string' || (reg && !textureExists(reg, im.texture))) errors.push(`${iw}: textura que não existe no pack.`)
      // near: posição relativa a uma quest (ou link) do capítulo, já depois do layout automático
      let ix = im.x
      let iy = im.y
      if (im.near !== undefined) {
        const q = [...(ch.quests ?? []), ...ch.links].find((o) => o.key === im.near || o.link === im.near)
        if (!q) errors.push(`${iw}: near "${im.near}" não é quest nem link deste capítulo.`)
        else {
          ix = q.x + (im.x ?? 0)
          iy = q.y + (im.y ?? 0)
        }
      } else if (typeof im.x !== 'number' || typeof im.y !== 'number') errors.push(`${iw}: sem x/y.`)
      const id = claim(makeId(`image:${ch.key}/${im.key ?? i}`), `imagem ${ch.key}/${im.key ?? i}`)
      // text: escrito em cima da imagem (e no hover); hover: só ao passar o mouse
      const title = im.text ?? im.hover
      text(`image.${id}.title`, title === undefined ? undefined : [title].flat().join('\\n'))
      if (im.align !== undefined && !['start', 'middle', 'end'].includes(im.align)) errors.push(`${iw}: align é start, middle ou end.`)
      let color
      if (im.color !== undefined) {
        const m = /^#([0-9a-fA-F]{6})$/.exec(im.color)
        if (!m) errors.push(`${iw}: cor "${im.color}" não é #RRGGBB.`)
        else if (m[1].toUpperCase() !== 'FFFFFF') color = parseInt(m[1], 16)
      }
      if (im.alpha !== undefined && !(Number.isInteger(im.alpha) && im.alpha >= 0 && im.alpha <= 255)) errors.push(`${iw}: alpha vai de 0 a 255.`)
      let click
      if (im.quest) {
        const t = resolveDep(ch, im.quest)
        if (!t) errors.push(`${iw}: quest "${im.quest}" não existe.`)
        else click = `open_quest:${t.id}`
      }
      let dependency
      if (im.after) {
        const t = resolveDep(ch, im.after)
        if (!t) errors.push(`${iw}: quest "${im.after}" (after) não existe.`)
        else dependency = t.id
      }
      return {
        alpha: im.alpha !== undefined && im.alpha !== 255 ? im.alpha : undefined,
        click_action: click,
        color,
        dependency,
        height: dbl(fine((im.h ?? 1) * IMG_K)), // em casas da grade (ver IMG_K)
        id,
        image: im.texture,
        order: im.order ? im.order : undefined,
        rotation: dbl(im.rotation ?? 0),
        text_h_align: im.text !== undefined && im.align && im.align !== 'middle' ? im.align : undefined,
        text_on_image: im.text !== undefined ? byte(true) : undefined, // putBoolean do vanilla: 1b
        text_shadow: im.text !== undefined && im.shadow ? byte(true) : undefined,
        width: dbl(fine((im.w ?? 1) * IMG_K)),
        x: dbl(round(ix ?? 0)),
        y: dbl(round(iy ?? 0))
      }
    })

    const autofocus = ch.autofocus ? centerFrom(ch, questIndex.get(`${ch.key}/${ch.autofocus}`)?.quest) : undefined
    if (ch.autofocus && !autofocus) errors.push(`${where}: autofocus "${ch.autofocus}" não é uma quest do capítulo.`)
    files.set(
      `chapters/${ch.key}.snbt`,
      toSnbt({
        autofocus_id: autofocus,
        default_hide_dependency_lines: false,
        default_quest_shape: ch.shape ?? '',
        filename: ch.key,
        group: g?.id ?? '',
        icon: iconOf(portrait(ch.icon, reg)),
        id: ch.id,
        images,
        order_index: order,
        // mesmo formato do QuestLink.writeData do FTB (o id entra junto)
        quest_links: ch.links.map((l) => ({
          hide_dependency_lines: l.hideDeps ? true : undefined,
          id: l.id,
          linked_quest: l.target ?? '',
          shape: l.shape,
          // o FTB omite o tamanho padrão (1) ao gravar: escrever igual evita que o servidor regrave o arquivo
          size: l.size && l.size !== 1 ? dbl(l.size) : undefined,
          x: dbl(l.x),
          y: dbl(l.y)
        })),
        quests
      })
    )
  }

  /* data.snbt, grupos e tradução */
  const d = pack.data ?? {}
  if (pack.icon) checkId('quests-src/pack.mjs: ícone', 'item', reg?.items, iconItemId(pack.icon))
  files.set(
    'data.snbt',
    toSnbt({
      default_autoclaim_rewards: d.autoclaim ?? 'disabled',
      default_consume_items: false,
      default_quest_disable_jei: false,
      default_quest_shape: d.shape ?? 'circle',
      default_reward_team: false,
      detection_delay: d.detectionDelay ?? 20,
      disable_gui: false,
      drop_book_on_death: false,
      drop_loot_crates: false,
      emergency_items_cooldown: 300,
      fallback_locale: LOCALE,
      grid_scale: dbl(d.gridScale ?? 0.5),
      hide_excluded_quests: false,
      icon: iconOf(pack.icon),
      lock_message: '',
      loot_crate_no_drop: { boss: 0, monster: 600, passive: 4000 },
      pause_game: false,
      presets: {
        goal: { shape: 'hexagon', size: dbl(2) },
        info: { shape: 'gear', size: dbl(1) },
        normal: { shape: 'square', size: dbl(1) }
      },
      progression_mode: d.progression ?? 'flexible',
      show_lock_icons: true,
      verify_on_load: false,
      version: 13
    })
  )
  text(`file.${FILE_ID}.title`, pack.title)
  files.set('chapter_groups.snbt', toSnbt({ chapter_groups: [...groups.values()].map((g) => inline({ id: g.id })) }))
  files.set(`lang/${LOCALE}.snbt`, toSnbt(lang))

  return { files, scenes, errors, warnings, stats: { groups: groups.size, chapters: chapters.length, quests: nQuests, tasks: nTasks } }
}

/* ------------------------------------------------------------------ gravação */

function listFiles(dir, base = dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name)
    return e.isDirectory() ? listFiles(p, base) : [relative(base, p).split('\\').join('/')]
  })
}

/** Grava só o que mudou e apaga o que não é mais gerado. Devolve quantos arquivos mudaram. */
function writeTree(dir, files) {
  let changed = 0
  for (const rel of listFiles(dir)) {
    if (!files.has(rel)) {
      rmSync(join(dir, rel))
      changed++
    }
  }
  for (const [rel, content] of files) {
    const p = join(dir, rel)
    if (existsSync(p) && readFileSync(p, 'utf8') === content) continue
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, content)
    changed++
  }
  // pastas que ficaram vazias
  const prune = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) prune(join(d, e.name))
    if (d !== dir && !readdirSync(d).length) rmSync(d, { recursive: true })
  }
  if (existsSync(dir)) prune(dir)
  return changed
}

/**
 * Onde o capítulo abre. O FTB põe a missão do autofocus no meio da tela; com a abertura no canto, metade da tela sairia
 * vazia. O centro vai para a missão (ou link) mais perto do meio do capítulo, sem que a de `autofocus` saia da tela.
 * 12 × 6 casas para cada lado cabem numa janela de 1920 × 1080 com a interface no tamanho 2 (o padrão do pack).
 */
function centerFrom(ch, start) {
  if (!start) return undefined
  const nodes = [...ch.quests.filter((q) => !q.secret && !q.invisible), ...ch.links]
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b)
  const middle = (k, half) => {
    const vs = nodes.map((n) => n[k])
    const [lo, hi] = [Math.min(...vs), Math.max(...vs)]
    // capítulo maior que a tela: o meio da primeira tela, e não o do capítulo
    const m = hi - lo > 2 * half ? lo + half + 1 : (lo + hi) / 2
    return clamp(m, start[k] - half + 1, start[k] + half - 1)
  }
  const [x, y] = [middle('x', 14.5), middle('y', 7.5)]
  const far = (n) => Math.hypot(n.x - x, n.y - y)
  return nodes.reduce((a, b) => (far(b) < far(a) - 1e-6 ? b : a), start).id
}

/* ------------------------------------------------------------------ fundos animados */

const BOOK_PACK = 'resourcepacks-src/Mirai Livro/assets'
const SHADERS = `${BOOK_PACK}/survivalplus/shaders/core`

/**
 * Liga cada capítulo à sua cena, para o Certain Questing Additions (o mod lê chapter_shaders.json do texture pack).
 * Cena = resourcepacks-src/Mirai Livro/assets/survivalplus/shaders/core/livro_<cena>.fsh, escrita à mão; o .json de
 * cada uma (uniforms, igual para todas) e o mapa saem daqui. Sem o mod, o livro usa o fundo do tema.
 */
function writeScenes(root, scenes, fallback, errors) {
  const dir = join(root, SHADERS)
  const have = existsSync(dir) ? readdirSync(dir).filter((f) => /^livro_.+\.fsh$/.test(f)).map((f) => f.slice(6, -4)) : []
  for (const s of new Set([...scenes.values(), fallback])) if (!have.includes(s)) errors.push(`Quests: cena "${s}" não existe (${SHADERS}/livro_${s}.fsh).`)
  const mat = { type: 'matrix4x4', count: 16, values: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }
  const write = (path, data) => {
    const full = join(root, path)
    const text = JSON.stringify(data, null, 2) + '\n'
    if (existsSync(full) && readFileSync(full, 'utf8') === text) return
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, text)
  }
  for (const s of have) {
    write(`${SHADERS}/livro_${s}.json`, {
      blend: { func: 'add', srcrgb: 'one', dstrgb: 'zero' },
      vertex: 'minecraft:position_tex',
      fragment: `survivalplus:livro_${s}`,
      samplers: [],
      attributes: ['Position', 'UV0'],
      uniforms: [
        { name: 'ModelViewMat', ...mat },
        { name: 'ProjMat', ...mat },
        { name: 'size', type: 'float', count: 2, values: [1920, 1080] },
        { name: 'scrollOffset', type: 'float', count: 2, values: [0, 0] },
        { name: 'scrollSize', type: 'float', count: 2, values: [0, 0] },
        { name: 'time', type: 'float', count: 1, values: [0] },
        { name: 'zoom', type: 'float', count: 1, values: [16] }
      ]
    })
  }
  write(`${BOOK_PACK}/certain_questing_additions/chapter_shaders.json`, {
    default: `survivalplus:livro_${fallback}`,
    chapters: Object.fromEntries([...scenes].map(([id, s]) => [id, `survivalplus:livro_${s}`]))
  })
}

/**
 * Gera config/ftbquests/quests/ a partir de quests-src/.
 * opts: mc (versão do Minecraft), jars (Buffers dos mods; null pula a validação de ids), errors, warnings.
 */
export async function buildQuests(root, { mc, jars, errors, warnings }) {
  if (!existsSync(join(root, 'quests-src', 'pack.mjs'))) return null
  const reg = jars ? await loadRegistry(root, mc, jars) : null
  if (!reg) warnings.push('Quests: ids de itens, criaturas e estruturas não conferidos (--no-check).')
  const dp = readDpRequirements(root)
  for (const p of dp.problems) warnings.push(`Dynamic Portals: ${p}`)
  const ctx = { root, reg, name: (id) => (reg ? nameOf(reg, id) : id), dp: dp.portals, warn: (m) => warnings.push(`Quests: ${m}`) }
  const source = await loadSource(root, ctx)
  const out = compileQuests(source, reg)
  warnings.push(...out.warnings)
  errors.push(...out.errors)
  if (out.errors.length) {
    console.log(`Quests: ${out.errors.length} erro(s); ${QUESTS_DIR}/ não foi tocada.`)
    return out
  }
  writeScenes(root, out.scenes, source.pack.cena, errors)
  const changed = writeTree(join(root, QUESTS_DIR), out.files)
  const s = out.stats
  console.log(`Quests: ${s.groups} grupos, ${s.chapters} capítulos, ${s.quests} quests, ${s.tasks} tarefas${changed ? ` (${changed} arquivo(s) de ${QUESTS_DIR}/ atualizado(s))` : ''}.`)
  return out
}
