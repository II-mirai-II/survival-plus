import { adv, check, item, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'
import { boss, bossKey, dpFind } from '../lib/refs.mjs'
import { faixa } from '../lib/faixas.mjs'

// Bosses'Rise (Block Factory's Bosses). Os cinco chefes estão nos portais (links); aqui fica o saque de cada um, as
// chaves da Arena do Submundo e os desafios do próprio mod.
const G = 1.5
const at = (col, row) => ({ x: col * G, y: row * G })
const NS = 'block_factorys_bosses'

export default (ctx) => {
  const chefe = (target, key, title, task, pos, desc) =>
    boss(
      ctx,
      target,
      quest(key, { title, icon: `${target}_spawn_egg`, kind: 'chefe', ...pos, desc, tasks: [task], rewards: [levels(10)] }),
      { ...pos }
    )
  const covil = (target, pos) => {
    const f = dpFind(ctx, target)
    return f ? [link(f, pos)] : []
  }
  const k = (target, local) => bossKey(ctx, target, local)

  return {
    key: 'bosses_rise',
    group: 'aventura',
    title: "Bosses'Rise",
    subtitle: 'Skor, Sirok, Helvar, Nerakyss e Ashlord',
    icon: `${NS}:knight_sword`,
    autofocus: 'intro',
    images: [
      ...faixa('Skor', { color: '#7FD4FF', rows: [0], cols: [0, 3], hover: 'O Esconderijo do Yeti, nas planícies nevadas.' }),
      ...faixa('Sirok', { color: '#E8C170', rows: [1], cols: [0, 3], hover: 'O Ninho do Verme, nos desertos.' }),
      ...faixa('Helvar', { color: '#FF7043', rows: [2], cols: [0, 3], hover: 'Uma arena subterrânea dos Ermos do Nether e dos Vales das Almas.' }),
      ...faixa('Nerakyss', { color: '#3FB5A8', rows: [3], cols: [0, 3], hover: 'Perto do Navio do Kraken, nos oceanos profundos.' }),
      ...faixa('Ashlord', { color: '#D9A441', rows: [4], cols: [0, 3], hover: 'No alto da Torre do Dragão, em planícies, selvas, pântanos e savanas.' }),
      ...faixa('Desafios', { color: '#E8B85A', rows: [5.5], cols: [0, 3], hover: 'Os desafios do Bosses\'Rise.' })
    ],
    quests: [
      quest('intro', {
        title: 'Os cinco',
        icon: `${NS}:knight_sword`,
        kind: 'intro',
        x: -2,
        y: -2,
        desc: [
          'Cinco chefes, cada um no seu covil, e cada um deixa uma arma ou armadura. Todos estão nos portais do Dynamic Portals: aqui eles aparecem por link.',
          '',
          '&6Esquiva:&r &e[Z]&r faz um rolamento rápido para escapar dos golpes. No controle, ligue em &eOpções > Controlify > Controles&r.',
          '',
          'As armas do mod explicam o uso na dica do inventário.'
        ],
        tasks: [check()],
        rewards: [xp(50)]
      }),

      /* Skor */
      ...covil(`${NS}:yeti`, at(0, 0)),
      chefe(`${NS}:yeti`, 'skor', 'Skor, o Yeti', adv(`${NS}:kill_yeti`), at(2, 0), ['Vive no Esconderijo do Yeti, nas planícies nevadas.']),
      quest('manopla_gelo', {
        title: 'Manopla de Skor',
        icon: `${NS}:ice_gauntlet`,
        deps: [k(`${NS}:yeti`, 'skor')],
        ...at(3, 0),
        desc: [
          'O golpe congela o alvo. Agachado, segure e solte o botão direito para uma onda de espinhos de gelo; pule segurando o botão direito para um salto que esmaga o chão.',
          '',
          'Também serve de escudo.'
        ],
        tasks: [item(`${NS}:ice_gauntlet`)],
        rewards: [levels(3)]
      }),

      /* Sirok */
      ...covil(`${NS}:sandworm`, at(0, 1)),
      chefe(`${NS}:sandworm`, 'sirok', 'Sirok, o Verme da Areia', adv(`${NS}:kill_sandworm`), at(2, 1), ['Vive no Ninho do Verme, nos desertos.']),
      quest('manopla_verme', {
        title: 'Manopla de Sirok',
        icon: `${NS}:sandworm_gauntlet`,
        deps: [k(`${NS}:sandworm`, 'sirok')],
        ...at(3, 1),
        desc: ['Segure o botão direito para cuspir veneno.'],
        tasks: [item(`${NS}:sandworm_gauntlet`)],
        rewards: [levels(3)]
      }),

      /* Helvar */
      ...covil(`${NS}:underworld_knight`, at(0, 2)),
      quest('chave_arena', {
        title: 'Chave da Arena',
        icon: `${NS}:underworld_arena_key`,
        ...at(1, 2),
        desc: [
          'A Arena do Submundo tem spawners de desafio, como os das Câmaras de Teste. Vencendo as ondas de esqueletos de alma e cavaleiros wither, eles dão a &6Chave da Arena do Submundo&r e &6Chaves do Teste Antigo&r, que abrem os cofres da arena.'
        ],
        tasks: [item(`${NS}:underworld_arena_key`)],
        rewards: [xp(200)]
      }),
      chefe(`${NS}:underworld_knight`, 'helvar', 'Helvar, o Cavaleiro do Submundo', adv(`${NS}:kill_underworld_knight`), at(2, 2), ['Espera na Arena do Submundo, no Nether.']),
      quest('espada_helvar', {
        title: 'Espada de Helvar',
        icon: `${NS}:knight_sword`,
        deps: [k(`${NS}:underworld_knight`, 'helvar')],
        ...at(3, 2),
        desc: ['O botão direito lança um corte poderoso à distância.'],
        tasks: [item(`${NS}:knight_sword`)],
        rewards: [levels(3)]
      }),

      /* Nerakyss */
      ...covil(`${NS}:kraken`, at(0, 3)),
      chefe(`${NS}:kraken`, 'nerakyss', 'Nerakyss, o Kraken', adv(`${NS}:kill_kraken`), at(2, 3), ['Ataca perto do Navio do Kraken, nos oceanos profundos.']),
      quest('tridente_kraken', {
        title: 'Tridente do Kraken',
        icon: `${NS}:kraken_trident`,
        deps: [k(`${NS}:kraken`, 'nerakyss')],
        ...at(3, 3),
        desc: [
          'Nerakyss deixa &6Dentes de Kraken&r. Com um graveto, viram o &6Tridente do Kraken&r: onde ele bate, fere e puxa quem está perto.',
          '',
          'Só os dentes fazem o &6Tentáculo Imortal&r: o uso prende você a um bloco (ou puxa uma criatura até você); agachado, invoca tentáculos que lutam por você.'
        ],
        tasks: [item(`${NS}:kraken_trident`)],
        rewards: [levels(3)]
      }),

      /* Ashlord */
      ...covil(`${NS}:infernal_dragon`, at(0, 4)),
      chefe(`${NS}:infernal_dragon`, 'ashlord', 'Ashlord, o Dragão Infernal', adv(`${NS}:kill_dragon`), at(2, 4), ['Mora no alto da Torre do Dragão.']),
      quest('ossos_dragao', {
        title: 'Armadura de Ossos de Dragão',
        icon: `${NS}:dragon_bones_chestplate`,
        deps: [k(`${NS}:infernal_dragon`, 'ashlord')],
        ...at(3, 4),
        desc: [
          'Ashlord deixa &6Ossos de Dragão&r (peitoral, calças e botas) e o &6Crânio de Ashlord&r, que vai na cabeça.',
          '',
          'O conjunto completo dá resistência ao fogo e outros bônus de combate.'
        ],
        tasks: [item(`${NS}:dragon_bones_chestplate`)],
        rewards: [levels(5)]
      }),

      /* desafios do mod */
      quest('rapido', {
        title: 'Acelerado',
        icon: 'minecraft:clock',
        optional: true,
        ...at(1, 5.5),
        desc: ['Derrote qualquer chefe do Bosses\'Rise em menos de um minuto.'],
        tasks: [adv(`${NS}:kill_boss_under_minute`)],
        rewards: [levels(5)]
      }),
      quest('intocavel', {
        title: 'Intocável',
        icon: 'minecraft:totem_of_undying',
        kind: 'marco',
        optional: true,
        ...at(2, 5.5),
        desc: ['Derrote cada um dos cinco sem levar um golpe sequer. A esquiva &e[Z]&r é sua melhor amiga.'],
        tasks: [
          adv(`${NS}:no_hit_yeti`),
          adv(`${NS}:no_hit_sandworm`),
          adv(`${NS}:no_hit_underworld_knight`),
          adv(`${NS}:no_hit_kraken`),
          adv(`${NS}:no_hit_dragon`)
        ],
        rewards: [levels(15)]
      }),
      link('alem_do_end/todos_bosses_rise', { ...at(3, 5.5), size: 1.25 })
    ]
  }
}
