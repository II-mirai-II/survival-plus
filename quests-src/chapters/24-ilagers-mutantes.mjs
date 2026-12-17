import { adv, check, item, kill, levels, link, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'
import { boss } from '../lib/refs.mjs'
import { faixa } from '../lib/faixas.mjs'

// Illager Invasion, Guard Villagers e os ataques do vanilla; depois o Mutant Monsters. O Invocador e o Forte Ilager
// já estão em Além do End (links).
const G = 1.5
const at = (col, row) => ({ x: col * G, y: row * G })
const II = 'illagerinvasion'
const MM = 'mutantmonsters'

export default (ctx) => ({
  key: 'ilagers',
  group: 'aventura',
  title: 'Ilagers e mutantes',
  subtitle: 'Ataques às vilas, magos ilagers e monstros mutantes',
  icon: 'minecraft:crossbow',
  autofocus: 'intro',
    images: [
      ...faixa('Vilas', { color: '#6BCB5B', rows: [0], cols: [0, 4], hover: 'Vilas, guardas e ataques.' }),
      ...faixa('Ilagers', { color: '#8C8C9E', rows: [1.5, 3.5], cols: [0, 4], hover: 'As estruturas e a magia do Illager Invasion.' }),
      ...faixa('Mutantes', { color: '#9CCC65', rows: [5, 9], cols: [0, 4], hover: 'Mutant Monsters.' })
    ],
  quests: [
    quest('intro', {
      title: 'Inimigos de sempre, mais fortes',
      icon: 'minecraft:ominous_bottle',
      kind: 'intro',
      x: -2,
      y: -2,
      desc: [
        'O &6Illager Invasion&r trouxe ilagers novos (feiticeiros, necromantes, inquisidores, chamadores de fogo) e estruturas para eles. O &6Guard Villagers&r dá guardas às vilas.',
        '',
        'O &6Mutant Monsters&r cria versões gigantes dos monstros comuns. Eles aparecem raramente onde os monstros comuns aparecem, e cada um deixa um item único.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* Vilas e ataques */
    quest('recruta', {
      title: 'Novo recruta',
      subtitle: 'Guard Villagers',
      icon: 'minecraft:iron_sword',
      ...at(0, 0),
      desc: [
        'As vilas têm guardas que lutam contra monstros e ilagers. Para ganhar mais um, dê uma espada a um aldeão desempregado (sem bloco de profissão).'
      ],
      tasks: [adv('guardvillagers:adventure/recruit_guard')],
      rewards: [xp(100)]
    }),
    boss(
      ctx,
      'minecraft:pillager',
      quest('saqueadores', {
        title: 'Saqueadores',
        icon: 'minecraft:crossbow',
        ...at(1, 0),
        desc: ['Os saqueadores vivem nos postos avançados e atacam quem passa perto.'],
        tasks: [kill('minecraft:pillager')],
        rewards: [xp(100)]
      }),
      at(1, 0)
    ),
    quest('heroi', {
      title: 'Herói da vila',
      icon: 'minecraft:emerald',
      kind: 'marco',
      ...at(2, 0),
      desc: [
        'Beba um &6Frasco Sinistro&r (cai dos capitães de saqueadores e dos Marauders do Illager Invasion) e entre numa vila: começa um ataque. Vença todas as ondas.',
        '',
        'Os ilagers novos também atacam. Chame os guardas e lute com eles. Os aldeões dão descontos ao herói.'
      ],
      tasks: [adv('minecraft:adventure/hero_of_the_village')],
      rewards: [levels(10)]
    }),
    quest('platina', {
      title: 'Platina',
      icon: `${II}:platinum_chunk`,
      ...at(3, 0),
      desc: ['Saqueadores, devastadores e inquisidores às vezes deixam cair &6Pedras Preciosas de Platina&r. Quatro fazem uma &6Chapa de Platina&r.'],
      tasks: [item(`${II}:platinum_chunk`)],
      rewards: [xp(100)]
    }),
    quest('chapa', {
      title: 'Acabamento de platina',
      icon: `${II}:platinum_sheet`,
      optional: true,
      deps: ['platina'],
      ...at(4, 0),
      desc: ['A Chapa de Platina é material de acabamento de armadura (mesa de ferraria): além da cor, dá um efeito extra, como agilidade, resistência, leveza ou percepção.'],
      tasks: [item(`${II}:platinum_sheet`)],
      rewards: [xp(200)]
    }),

    /* Estruturas e magia do Illager Invasion */
    link('alem_do_end/forte_ilager', at(0, 1.5)),
    link('alem_do_end/invocador', { ...at(1, 1.5), size: 1.25 }),
    quest('essencia', {
      title: 'Essência Primordial',
      icon: `${II}:primal_essence`,
      deps: ['alem_do_end/invocador'],
      ...at(2, 1.5),
      desc: ['O Invocador deixa a &6Essência Primordial&r, o coração da Mesa de Imbuir.'],
      tasks: [item(`${II}:primal_essence`)],
      rewards: [levels(3)]
    }),
    quest('mesa_imbuir', {
      title: 'Mesa de Imbuir',
      icon: `${II}:imbuing_table`,
      kind: 'estacao',
      deps: ['essencia'],
      ...at(3, 1.5),
      desc: [
        'Cobre, carvalho escuro, papel, frasco de experiência e a Essência Primordial.',
        '',
        'Ela leva um encantamento &6além do nível máximo&r: ponha o item encantado e um livro com só esse encantamento, já no nível máximo.'
      ],
      tasks: [item(`${II}:imbuing_table`)],
      rewards: [levels(10)]
    }),
    quest('torre_ilusionista', {
      title: 'Torre do Ilusionista',
      icon: `${II}:illusionary_dust`,
      ...at(0, 2.5),
      desc: ['O Ilusionista cria cópias de si mesmo. Ele e os baús da torre deixam &6Pó Ilusionário&r.'],
      tasks: [structure(`${II}:illusioner_tower`)],
      rewards: [xp(200)]
    }),
    quest('cabana_feiticeiro', {
      title: 'Cabana do Feiticeiro',
      icon: `${II}:unusual_dust`,
      ...at(1, 2.5),
      desc: ['O Feiticeiro e os baús da cabana deixam &6Pó Incomum&r.'],
      tasks: [structure(`${II}:sorcerer_hut`)],
      rewards: [xp(200)]
    }),
    quest('gema', {
      title: 'Gema Sagrada',
      icon: `${II}:hallowed_gem`,
      ...at(2, 2.5),
      desc: ['Pó Ilusionário + Pó Incomum + ametista + diamante.'],
      tasks: [item(`${II}:hallowed_gem`)],
      rewards: [levels(3)]
    }),
    quest('chifre', {
      title: 'Chifre da Visão',
      icon: `${II}:horn_of_sight`,
      optional: true,
      deps: ['gema'],
      ...at(3, 2.5),
      desc: ['Gema Sagrada, ouro e um chifre de cabra. Tocado, revela as criaturas em volta, até atrás das paredes.'],
      tasks: [item(`${II}:horn_of_sight`)],
      rewards: [levels(3)]
    }),
    quest('labirinto', {
      title: 'Labirinto',
      icon: 'minecraft:mossy_stone_bricks',
      optional: true,
      ...at(0, 3.5),
      desc: ['Um labirinto subterrâneo dos ilagers, com baús de mapa no caminho.'],
      tasks: [structure(`${II}:labyrinth`)],
      rewards: [xp(200)]
    }),
    quest('vela', {
      title: 'Vela Perdida',
      icon: `${II}:lost_candle`,
      optional: true,
      deps: ['labirinto'],
      ...at(1, 3.5),
      desc: ['Achada nos baús do labirinto. Ela avisa quando há minério por perto.'],
      tasks: [item(`${II}:lost_candle`)],
      rewards: [xp(200)]
    }),
    quest('cabana_fogo', {
      title: 'Cabana do Chamador de Fogo',
      icon: 'minecraft:fire_charge',
      optional: true,
      ...at(2, 3.5),
      desc: ['O Chamador de Fogo ataca com fogo mágico. Leve resistência ao fogo.'],
      tasks: [structure(`${II}:firecaller_hut`)],
      rewards: [xp(200)]
    }),

    /* Mutant Monsters */
    quest('zumbi_mutante', {
      title: 'Zumbi Mutante',
      icon: `${MM}:mutant_zombie_spawn_egg`,
      kind: 'chefe',
      ...at(0, 5),
      desc: ['Bate no chão e lança ondas de choque. Quando cai, ele se levanta de novo: termine o serviço enquanto está no chão.'],
      tasks: [kill(`${MM}:mutant_zombie`)],
      rewards: [levels(5)]
    }),
    quest('martelo', {
      title: 'Martelo do Hulk',
      icon: `${MM}:hulk_hammer`,
      deps: ['zumbi_mutante'],
      ...at(1, 5),
      desc: ['O Zumbi Mutante deixa o &6Martelo do Hulk&r: botão direito no chão solta a mesma onda de choque dele.'],
      tasks: [item(`${MM}:hulk_hammer`)],
      rewards: [levels(3)]
    }),
    quest('queime', {
      title: 'Queime, zumbi, queime!',
      icon: 'minecraft:flint_and_steel',
      optional: true,
      deps: ['zumbi_mutante'],
      ...at(2, 5),
      desc: ['Com o Zumbi Mutante caído, acenda-o com isqueiro: é o jeito de ele não voltar.'],
      tasks: [adv(`${MM}:burn_zombie_burn`)],
      rewards: [xp(200)]
    }),
    quest('esqueleto_mutante', {
      title: 'Esqueleto Mutante',
      icon: `${MM}:mutant_skeleton_skull`,
      kind: 'chefe',
      ...at(0, 6),
      desc: ['Atira flechas poderosas e bate forte de perto. Quando morre, desmonta em ossos que viram armadura.'],
      tasks: [kill(`${MM}:mutant_skeleton`)],
      rewards: [levels(5)]
    }),
    quest('armadura_esqueleto', {
      title: 'Armadura de Esqueleto Mutante',
      icon: `${MM}:mutant_skeleton_chestplate`,
      deps: ['esqueleto_mutante'],
      ...at(1, 6),
      desc: ['Junte as partes (crânio, costelas, membros, ombreiras e pélvis) na bancada: o JEI mostra cada peça.'],
      tasks: [item(`${MM}:mutant_skeleton_chestplate`)],
      rewards: [levels(3)]
    }),
    quest('osso_duro', {
      title: 'Osso duro de roer',
      icon: 'minecraft:crossbow',
      optional: true,
      deps: ['armadura_esqueleto'],
      ...at(2, 6),
      desc: ['Com a armadura completa de Esqueleto Mutante, derrote outro Esqueleto Mutante usando besta.'],
      tasks: [adv(`${MM}:no_bones_about_it`)],
      rewards: [levels(5)]
    }),
    quest('creeper_mutante', {
      title: 'Creeper Mutante',
      icon: `${MM}:creeper_shard`,
      kind: 'chefe',
      ...at(0, 7),
      desc: ['Pula e explode várias vezes: lute de longe. Os Pedaços de Creeper e os ovos de Creeper Minion vêm dele.'],
      tasks: [kill(`${MM}:mutant_creeper`)],
      rewards: [levels(5)]
    }),
    quest('minion', {
      title: 'Bombástico!',
      icon: `${MM}:creeper_minion_tracker`,
      optional: true,
      deps: ['creeper_mutante'],
      ...at(1, 7),
      desc: ['Choque um Creeper Minion do ovo. Ele é seu: o Rastreador (Pedaço de Creeper + ferro) ajusta a explosão dele e até o põe no seu ombro.'],
      tasks: [adv(`${MM}:you_da_bomby`)],
      rewards: [xp(200)]
    }),
    quest('enderman_mutante', {
      title: 'Enderman Mutante',
      icon: `${MM}:mutant_enderman_spawn_egg`,
      kind: 'chefe',
      ...at(0, 8),
      desc: ['Arremessa blocos, teleporta e cria clones. Não olhe para ele à toa.'],
      tasks: [kill(`${MM}:mutant_enderman`)],
      rewards: [levels(5)]
    }),
    quest('mao_enderalma', {
      title: 'Mão de Enderalma',
      icon: `${MM}:endersoul_hand`,
      deps: ['enderman_mutante'],
      ...at(1, 8),
      desc: ['O Enderman Mutante deixa a &6Mão de Enderalma&r: ela pega e arremessa blocos e criaturas, e teleporta você para onde estiver olhando.'],
      tasks: [item(`${MM}:endersoul_hand`)],
      rewards: [levels(3)]
    }),
    quest('elemento_x', {
      title: 'Elemento X',
      icon: 'minecraft:brewing_stand',
      optional: true,
      ...at(0, 9),
      desc: ['Uma poção que muta criaturas. O JEI mostra como preparar.'],
      tasks: [adv(`${MM}:gunpowder_spice`)],
      rewards: [xp(200)]
    }),
    quest('golem_neve', {
      title: 'Golem de Neve Mutante',
      icon: 'minecraft:carved_pumpkin',
      optional: true,
      ...at(1, 9),
      desc: ['Jogue Elemento X num golem de neve: ele vira um aliado mutante que arremessa blocos de gelo.'],
      tasks: [adv(`${MM}:frosty_the_snow_golem`)],
      rewards: [xp(200)]
    }),
    quest('porco_aranha', {
      title: 'Porco-Aranha',
      icon: 'minecraft:fermented_spider_eye',
      optional: true,
      ...at(2, 9),
      desc: ['Dê um olho de aranha fermentado a um porco e jogue Elemento X nele.'],
      tasks: [adv(`${MM}:spider_pig_spider_pig`)],
      rewards: [xp(200)]
    })
  ]
})
