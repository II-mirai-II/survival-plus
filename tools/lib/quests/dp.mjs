/**
 * Requisitos do Dynamic Portals (config/dynamicportals-common.toml) e as tags de jogador que o DP 3.1 grava para
 * cada um. As tags precisam ser idênticas às do mod (net.mirai.dynamicportals.progress.ProgressTags):
 *   dp.<dimensão>.unlocked
 *   dp.<dimensão>.<kill|item|adv>.<alvo>        (":" de todo id vira ".")
 * Linhas com "example:" são exemplos desligados, que o DP ignora; aqui também. Os ids vão para minúsculas, como no DP.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const sanitize = (id) => id.replace(/:/g, '.')
export const unlockedTag = (dim) => `dp.${sanitize(dim)}.unlocked`
export const requirementTag = (dim, type, target) => `dp.${sanitize(dim)}.${type}.${sanitize(target)}`

function tomlArray(text, name) {
  const m = new RegExp(`^\\s*${name}\\s*=\\s*\\[([\\s\\S]*?)\\]`, 'm').exec(text)
  if (!m) return []
  return [...m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => x[1].trim())
}

/**
 * { '<dimensão>': [ { type: 'kill'|'item'|'adv', target, count, tag } ] }, na ordem da config.
 * Também devolve os problemas de formato (o DP avisa no log e pula a linha).
 */
export function readDpRequirements(root) {
  const path = join(root, 'config', 'dynamicportals-common.toml')
  const out = {}
  const problems = []
  if (!existsSync(path)) return { portals: out, problems: [`${path} não existe.`] }
  const text = readFileSync(path, 'utf8')
  const add = (dim, req) => (out[dim] ??= []).push({ ...req, tag: requirementTag(dim, req.type, req.target) })
  const off = (...ids) => ids.some((id) => id.startsWith('example:'))

  for (const [name, type] of [
    ['killRequirements', 'kill'],
    ['itemRequirements', 'item']
  ]) {
    for (const line of tomlArray(text, name)) {
      const [dim, target, count, extra] = line.split('|').map((s) => s.trim().toLowerCase())
      if (extra !== undefined || !dim || !target || !count) {
        problems.push(`${name}: linha "${line}" fora do formato dimensão|alvo|quantidade.`)
        continue
      }
      if (off(dim, target)) continue
      const n = Number(count)
      if (!Number.isInteger(n) || n <= 0) {
        problems.push(`${name}: quantidade inválida em "${line}".`)
        continue
      }
      add(dim, { type, target, count: n })
    }
  }
  for (const line of tomlArray(text, 'advancementRequirements')) {
    const [dim, target, extra] = line.split('|').map((s) => s.trim().toLowerCase())
    if (extra !== undefined || !dim || !target) {
      problems.push(`advancementRequirements: linha "${line}" fora do formato dimensão|conquista.`)
      continue
    }
    if (off(dim, target)) continue
    add(dim, { type: 'adv', target, count: 1 })
  }
  return { portals: out, problems }
}
