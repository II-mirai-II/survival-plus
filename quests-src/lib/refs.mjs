/**
 * Ligações entre capítulos que dependem da config do Dynamic Portals.
 *
 * Os chefes que o DP pede já têm missão nos capítulos de portal (gerados do toml). Os capítulos de cada mod de
 * chefes mostram essa mesma missão por link, sem copiar: o progresso é um só. Se um chefe sair da config do DP, a
 * missão do portal deixa de existir, e o capítulo do mod passa a ter a missão própria (fallback) no lugar do link.
 */
import { link } from '../../tools/lib/quests/dsl.mjs'
import { HINTS } from './portal.mjs'

const PORTAL = { 'minecraft:the_nether': 'portal_nether', 'minecraft:the_end': 'portal_end' }
const K = (s) => s.replace(/[^a-z0-9]+/g, '_')

/** 'portal_x/req_y' da missão do DP que pede para derrotar `target`, ou null se ele não está na config. */
export function dpQuest(ctx, target) {
  for (const [dim, reqs] of Object.entries(ctx.dp ?? {})) {
    const r = reqs.find((r) => r.type === 'kill' && r.target === target)
    if (r && PORTAL[dim] && (!ctx.reg || ctx.reg.entities.has(target))) return `${PORTAL[dim]}/req_${K(target)}`
  }
  return null
}

/**
 * 'portal_x/find_y' da missão opcional "encontre o covil" que o capítulo de portal gera para `target`, ou null.
 * Segue a regra do portalChapter: com `share`, a missão é a do outro alvo, quando ele está no mesmo portal.
 */
export function dpFind(ctx, target) {
  if (!dpQuest(ctx, target)) return null
  const f = HINTS[target]?.find
  if (!f) return null
  for (const [dim, reqs] of Object.entries(ctx.dp ?? {})) {
    if (!PORTAL[dim] || !reqs.some((r) => r.type === 'kill' && r.target === target)) continue
    const owner = f.share && reqs.some((r) => r.type === 'kill' && r.target === f.share) ? f.share : target
    return `${PORTAL[dim]}/find_${K(owner)}`
  }
  return null
}

/** Link para a missão do DP que pede o chefe ou, se ele não está no DP, a missão local `fallback`. */
export function boss(ctx, target, fallback, linkOpts = {}) {
  const q = dpQuest(ctx, target)
  return q ? link(q, linkOpts) : fallback
}

/** Chave para usar em deps: a missão do DP, ou a local quando o chefe não está no DP. */
export const bossKey = (ctx, target, localKey) => dpQuest(ctx, target) ?? localKey
