/**
 * Gravador de SNBT no estilo do FTB Library (o formato dos arquivos do FTB Quests): chaves em ordem alfabética,
 * um campo por linha, tab de recuo, sem vírgulas; lista de valores simples só fica numa linha com um elemento. Números com tipo: dbl(1.5) vira 1.5d e lng(3) vira 3L;
 * número comum é int; byte(true) vira 1b (o putBoolean do vanilla, que o FTB usa em alguns campos). inline({...}) grava o composto numa linha só, como o FTB faz com itens.
 */

class Typed {
  constructor(kind, value) {
    this.kind = kind
    this.value = value
  }
}
class Inline {
  constructor(obj) {
    this.obj = obj
  }
}

export const dbl = (n) => new Typed('d', n)
export const lng = (n) => new Typed('L', n)
export const byte = (b) => new Typed('b', b ? 1 : 0)
export const inline = (obj) => new Inline(obj)

const SIMPLE_KEY = /^[A-Za-z0-9._+-]+$/

function str(s) {
  return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'
}

function key(k) {
  return SIMPLE_KEY.test(k) ? k : str(k)
}

function num(n, suffix) {
  if (!Number.isFinite(n)) throw new Error(`SNBT: número inválido ${n}`)
  if (suffix === 'd') return (Number.isInteger(n) ? n.toFixed(1) : String(n)) + 'd'
  if (suffix === 'L') return Math.trunc(n) + 'L'
  if (suffix === 'b') return Math.trunc(n) + 'b'
  if (!Number.isInteger(n)) throw new Error(`SNBT: ${n} não é inteiro (use dbl())`)
  return String(n)
}

const isPrimitive = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v) || v instanceof Typed

function primitive(v) {
  if (typeof v === 'string') return str(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'number') return num(v)
  if (v instanceof Typed) return num(v.value, v.kind)
  throw new Error(`SNBT: valor sem tipo conhecido: ${v}`)
}

const entries = (obj) =>
  Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort()
    .map((k) => [k, obj[k]])

function inlineCompound(obj) {
  return '{ ' + entries(obj).map(([k, v]) => `${key(k)}: ${value(v, '')}`).join(', ') + ' }'
}

function value(v, indent) {
  if (isPrimitive(v)) return primitive(v)
  if (v instanceof Inline) return inlineCompound(v.obj)
  if (Array.isArray(v)) return list(v, indent)
  return compound(v, indent)
}

function compound(obj, indent) {
  const inner = indent + '\t'
  const lines = entries(obj).map(([k, v]) => `${inner}${key(k)}: ${value(v, inner)}`)
  return lines.length ? `{\n${lines.join('\n')}\n${indent}}` : '{ }'
}

function list(arr, indent) {
  if (!arr.length) return '[ ]'
  const inner = indent + '\t'
  if (arr.every(isPrimitive)) {
    const parts = arr.map(primitive)
    if (parts.length === 1) return `[${parts[0]}]`
    return `[\n${parts.map((p) => inner + p).join('\n')}\n${indent}]`
  }
  if (arr.length === 1 && !(arr[0] instanceof Inline)) return `[${compound(arr[0], indent)}]`
  return `[\n${arr.map((v) => inner + value(v, inner)).join('\n')}\n${indent}]`
}

/** Documento SNBT completo (um composto na raiz), com quebra de linha no fim. */
export function toSnbt(root) {
  return compound(root, '') + '\n'
}
