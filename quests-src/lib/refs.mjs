/**
 * Ligações entre capítulos que dependem da config do Dynamic Portals.
 *
 * Os chefes que o DP pede já têm missão nos capítulos de portal (gerados do toml). Os capítulos de cada mod de
 * chefes mostram essa mesma missão por link, sem copiar: o progresso é um só. Se um chefe sair da config do DP, a
 * missão do portal deixa de existir, e o capítulo do mod passa a ter a missão própria (fallback) no lugar do link.
 */
import { adv, levels, link, mobTexture, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'
import { BUSSOLA, HINTS, NOVO_TERRENO } from './portal.mjs'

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

/**
 * Link para a missão do DP que pede o chefe ou, se ele não está no DP, a missão local `fallback`, com o "onde fica" e
 * a dica de HINTS no texto (os mesmos do capítulo de portal).
 */
export function boss(ctx, target, fallback, linkOpts = {}) {
  const q = dpQuest(ctx, target)
  if (q) return link(q, linkOpts)
  const h = HINTS[target]
  return h ? { ...fallback, desc: [h.where, '', `&7Dica:&r ${h.tip}`] } : fallback
}

/** Chave para usar em deps: a missão do DP, ou a local quando o chefe não está no DP. */
export const bossKey = (ctx, target, localKey) => dpQuest(ctx, target) ?? localKey

/** Ícone de um chefe: o ovo de invocação (que o gerador troca pelo retrato 3D, quando há) ou o de HINTS. */
export function bossIcon(ctx, target) {
  const egg = `${target}_spawn_egg`
  if (!ctx.reg || ctx.reg.textures.has(mobTexture(target)) || ctx.reg.items.has(egg)) return egg
  return HINTS[target]?.icon ?? egg
}

/**
 * Ajudantes dos capítulos de mod de chefes. `nivel`: níveis de experiência pagos por chefe que não está no DP.
 *   chefe(alvo, chave, título, tarefa, posição, texto): link para a missão do DP ou a missão própria
 *   covil(alvo, posição): "encontre o covil" (link para a do DP ou uma própria), em lista, para usar com ...
 *   k(alvo, chave): a chave para usar em deps
 */
export function chefes(ctx, { nivel = 10 } = {}) {
  return {
    chefe: (target, key, title, task, pos, desc) =>
      boss(ctx, target, quest(key, { title, icon: bossIcon(ctx, target), kind: 'chefe', ...pos, desc, tasks: [task], rewards: [levels(nivel)] }), { ...pos }),
    covil: (target, pos) => {
      const f = dpFind(ctx, target)
      if (f) return [link(f, pos)]
      const h = HINTS[target]
      if (!h?.find) return []
      return [
        quest(`find_${K(target)}`, {
          title: h.find.title,
          icon: 'explorerscompass:explorerscompass',
          optional: true,
          ...pos,
          desc: [
            h.where,
            '',
            BUSSOLA,
            ...(h.eye ? [`Atalho: o &6${ctx.name(h.eye)}&r do Cataclysm, quando jogado, voa na direção dela.`] : []),
            ...(target.startsWith('iceandfire:') ? ['', NOVO_TERRENO] : [])
          ],
          tasks: [h.find.adv ? adv(h.find.adv) : structure(h.find.structure)],
          rewards: [xp(50)]
        })
      ]
    },
    k: (target, local) => bossKey(ctx, target, local)
  }
}
