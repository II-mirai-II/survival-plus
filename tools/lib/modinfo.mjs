import { openZip } from './zip.mjs'

/* ------------------------------------------------------------------ TOML (subconjunto) */

function stripComment(s) {
  let q = null
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '\\' && q === '"') i++
      else if (c === q) q = null
    } else if (c === '"' || c === "'") q = c
    else if (c === '#') return s.slice(0, i)
  }
  return s
}

function parseScalar(raw) {
  const s = stripComment(raw).trim()
  if (s.startsWith('"')) {
    const end = s.lastIndexOf('"')
    try {
      return JSON.parse(s.slice(0, end + 1))
    } catch {
      return s.slice(1, end)
    }
  }
  if (s.startsWith("'")) return s.slice(1, s.indexOf("'", 1))
  if (s === 'true') return true
  if (s === 'false') return false
  return s
}

/** Profundidade de [ ] e { } em aberto, ignorando o que está dentro de strings. */
function depth(s) {
  let d = 0
  let q = null
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '\\' && q === '"') i++
      else if (c === q) q = null
    } else if (c === '"' || c === "'") q = c
    else if (c === '[' || c === '{') d++
    else if (c === ']' || c === '}') d--
  }
  return d
}

/** Valor TOML: string, booleano, número/texto solto, array [..] ou tabela inline {..}. */
function parseValue(s, p) {
  const ws = () => {
    while (p.i < s.length && /[\s,]/.test(s[p.i])) p.i++
  }
  ws()
  const c = s[p.i]
  if (c === '[' || c === '{') {
    const close = c === '[' ? ']' : '}'
    const out = c === '[' ? [] : {}
    p.i++
    for (;;) {
      ws()
      if (p.i >= s.length) throw new Error('fim inesperado')
      if (s[p.i] === close) {
        p.i++
        return out
      }
      if (Array.isArray(out)) out.push(parseValue(s, p))
      else {
        const m = /^\s*["']?([A-Za-z0-9_.\-]+)["']?\s*=\s*/.exec(s.slice(p.i))
        if (!m) throw new Error('chave inválida')
        p.i += m[0].length
        out[m[1]] = parseValue(s, p)
      }
    }
  }
  if (c === '"' || c === "'") {
    let j = p.i + 1
    while (j < s.length && s[j] !== c) j += c === '"' && s[j] === '\\' ? 2 : 1
    const raw = s.slice(p.i, j + 1)
    p.i = j + 1
    if (c === "'") return raw.slice(1, -1)
    try {
      return JSON.parse(raw)
    } catch {
      return raw.slice(1, -1)
    }
  }
  const m = /^[^,\]}\s]+/.exec(s.slice(p.i))
  p.i += m ? m[0].length : 1
  const v = m?.[0] ?? ''
  return v === 'true' ? true : v === 'false' ? false : v
}

function attach(root, header, isArray) {
  const keys = header.split('.').map((k) => k.trim().replace(/^["']|["']$/g, ''))
  let node = root
  for (const k of keys.slice(0, -1)) {
    if (Array.isArray(node[k])) node = node[k][node[k].length - 1]
    else node = node[k] ??= {}
  }
  const last = keys[keys.length - 1]
  const obj = {}
  if (isArray) (node[last] ??= []).push(obj)
  else Object.assign((node[last] ??= {}), obj)
  return isArray ? obj : node[last]
}

/** Lê o subconjunto de TOML usado em neoforge.mods.toml (tabelas, arrays de tabelas, strings, booleanos). */
export function parseTomlLite(text) {
  const root = {}
  let cur = root
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('#')) continue
    let m
    if ((m = /^\[\[\s*([^\]]+?)\s*\]\]/.exec(line))) {
      cur = attach(root, m[1], true)
      continue
    }
    if ((m = /^\[\s*([^\]]+?)\s*\]/.exec(line))) {
      cur = attach(root, m[1], false)
      continue
    }
    m = /^["']?([A-Za-z0-9_.\-]+)["']?\s*=\s*(.*)$/.exec(line)
    if (!m) continue
    const [, key, rest] = m
    const triple = ["'''", '"""'].find((q) => rest.startsWith(q))
    if (triple) {
      let body = rest.slice(3)
      while (!body.includes(triple) && i + 1 < lines.length) body += '\n' + lines[++i]
      cur[key] = body.slice(0, body.indexOf(triple))
      continue
    }
    if (rest.startsWith('[') || rest.startsWith('{')) {
      let body = stripComment(rest)
      while (depth(body) > 0 && i + 1 < lines.length) body += '\n' + stripComment(lines[++i])
      try {
        cur[key] = parseValue(body, { i: 0 })
      } catch {
        cur[key] = body
      }
      continue
    }
    cur[key] = parseScalar(rest)
  }
  return root
}

/* ------------------------------------------------------------------ Versões (estilo Maven) */

// Porte do ComparableVersion do Maven, que é o que o NeoForge/FML usa para checar faixas.
// "." separa itens, "-" (e a troca dígito<->letra) abre uma sublista; qualquer outro caractere
// (como "+") faz parte do texto. Inteiro > sublista > texto.
const KNOWN = ['alpha', 'beta', 'milestone', 'rc', 'snapshot', '', 'sp']
const ALIASES = { ga: '', final: '', release: '', cr: 'rc' }

function qualifierKey(s, followedByDigit) {
  if (followedByDigit && s.length === 1) s = { a: 'alpha', b: 'beta', m: 'milestone' }[s] ?? s
  s = ALIASES[s] ?? s
  const i = KNOWN.indexOf(s)
  return i >= 0 ? String(i) : `${KNOWN.length}-${s}`
}

function parseVersion(v) {
  v = String(v).toLowerCase()
  const root = []
  let list = root
  const stack = [root]
  let start = 0
  let isDigit = false
  const isZeroLike = (it) => it === 0 || (it && it.s !== undefined && it.k === qualifierKey('', false)) || (Array.isArray(it) && it.length === 0)
  const normalize = (l) => {
    for (let i = l.length - 1; i >= 0; i--) {
      if (isZeroLike(l[i])) l.splice(i, 1)
      else if (!Array.isArray(l[i])) break
    }
  }
  const item = (s, digit, nextIsDigit) => (digit ? Number(s) : { s, k: qualifierKey(s, nextIsDigit) })
  const push = (s, digit, nextIsDigit) => list.push(s === '' ? 0 : item(s, digit, nextIsDigit))
  const sub = () => {
    const l = []
    list.push(l)
    list = l
    stack.push(l)
  }
  for (let i = 0; i < v.length; i++) {
    const c = v[i]
    const d = c >= '0' && c <= '9'
    if (c === '.') {
      push(v.slice(start, i), isDigit, false)
      start = i + 1
    } else if (c === '-') {
      push(v.slice(start, i), isDigit, false)
      start = i + 1
      sub()
    } else if (d) {
      if (!isDigit && i > start) {
        list.push(item(v.slice(start, i), false, true))
        start = i
        sub()
      }
      isDigit = true
    } else {
      if (isDigit && i > start) {
        list.push(Number(v.slice(start, i)))
        start = i
        sub()
      }
      isDigit = false
    }
  }
  if (v.length > start) push(v.slice(start), isDigit, false)
  for (let i = stack.length - 1; i >= 0; i--) normalize(stack[i])
  return root
}

function cmpItem(x, y) {
  const kind = (it) => (it === undefined ? 'null' : typeof it === 'number' ? 'int' : Array.isArray(it) ? 'list' : 'str')
  const kx = kind(x)
  const ky = kind(y)
  if (kx === 'null') return -cmpItem(y, undefined) || 0
  if (kx === 'int') {
    if (ky === 'null') return x === 0 ? 0 : 1
    if (ky === 'int') return Math.sign(x - y)
    return 1
  }
  if (kx === 'str') {
    if (ky === 'null') return x.k < qualifierKey('', false) ? -1 : x.k > qualifierKey('', false) ? 1 : 0
    if (ky === 'str') return x.k < y.k ? -1 : x.k > y.k ? 1 : 0
    return -1
  }
  // lista
  if (ky === 'null') return x.length === 0 ? 0 : cmpItem(x[0], undefined)
  if (ky === 'int') return -1
  if (ky === 'str') return 1
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const c = cmpItem(x[i], y[i])
    if (c !== 0) return c
  }
  return 0
}

export function compareVersions(a, b) {
  return Math.sign(cmpItem(parseVersion(a), parseVersion(b)))
}

/** Aceita a sintaxe de faixa do Maven/FML: "[1.0,2.0)", "[1.0,)", "[1.0]", "*", ou versão solta (= qualquer). */
export function inRange(version, spec) {
  spec = String(spec ?? '').trim()
  if (!spec || spec === '*' || !/[[(]/.test(spec)) return true
  const re = /([[(])([^\])]*)([\])])/g
  let m
  while ((m = re.exec(spec))) {
    const body = m[2]
    const [lo, hi] = body.includes(',') ? body.split(',').map((s) => s.trim()) : [body.trim(), body.trim()]
    let ok = true
    if (lo) {
      const c = compareVersions(version, lo)
      ok = m[1] === '[' ? c >= 0 : c > 0
    }
    if (ok && hi) {
      const c = compareVersions(version, hi)
      ok = m[3] === ']' ? c <= 0 : c < 0
    }
    if (ok) return true
  }
  return false
}

/* ------------------------------------------------------------------ Metadados do JAR */

const asArray = (v) => (Array.isArray(v) ? v : v ? [v] : [])

/**
 * Lê os mods declarados num jar NeoForge, suas dependências e os mods embutidos (jar-in-jar).
 * Devolve { mods: [{modId, version}], deps: [{owner, modId, type, range, side}], embedded: [{modId, version}] }.
 */
export function readJarInfo(buf, depth = 0) {
  const zip = openZip(buf)
  const manifest = zip.read('META-INF/MANIFEST.MF')?.toString('utf8') ?? ''
  const out = { mods: [], deps: [], embedded: [], modType: /^FMLModType:\s*(\S+)/m.exec(manifest)?.[1] ?? null }
  const toml = zip.read('META-INF/neoforge.mods.toml') ?? zip.read('META-INF/mods.toml')
  if (toml) {
    const t = parseTomlLite(toml.toString('utf8'))
    const jarVersion = /^Implementation-Version:\s*(.+)$/m.exec(manifest)?.[1]?.trim() ?? '0'
    for (const mod of asArray(t.mods)) {
      if (!mod.modId) continue
      let version = String(mod.version ?? '0')
      if (version.includes('${file.jarVersion}')) version = jarVersion
      out.mods.push({ modId: String(mod.modId), version })
    }
    for (const [owner, list] of Object.entries(t.dependencies ?? {})) {
      for (const d of asArray(list)) {
        if (!d.modId) continue
        const type = d.type ? String(d.type).toLowerCase() : d.mandatory === false ? 'optional' : 'required'
        out.deps.push({ owner, modId: String(d.modId), type, range: d.versionRange ?? '*', side: String(d.side ?? 'BOTH').toUpperCase() })
      }
    }
  }
  const jarjar = zip.read('META-INF/jarjar/metadata.json')
  if (jarjar && depth < 3) {
    for (const j of JSON.parse(jarjar.toString('utf8')).jars ?? []) {
      const inner = zip.read(j.path)
      if (!inner) continue
      try {
        const info = readJarInfo(inner, depth + 1)
        out.embedded.push(...info.mods, ...info.embedded)
      } catch {
        // biblioteca embutida que não é um jar legível: irrelevante para a checagem
      }
    }
  }
  return out
}
