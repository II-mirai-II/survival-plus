import { adv, check, item, levels, link, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'
import { boss, bossKey, dpFind } from '../lib/refs.mjs'
import { faixa } from '../lib/faixas.mjs'

// Mowzie's Mobs. Os três chefes do Portal do Nether (Frostmaw, Wroughtnaut, Umvuthi) entram por link; o resto do
// mod (o Escultor, as criaturas menores e o equipamento) mora aqui. Uma faixa por lugar do mundo.
const G = 1.5
const at = (col, row) => ({ x: col * G, y: row * G })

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
    key: 'mowzies',
    group: 'aventura',
    title: "Mowzie's Mobs",
    subtitle: 'O Escultor, o Sol e as criaturas do mundo',
    icon: 'mowziesmobs:wrought_helmet',
    autofocus: 'intro',
    images: [
      ...faixa('Neve', { color: '#7FD4FF', rows: [0], cols: [0, 3], hover: 'Biomas nevados: o Frostmaw dorme encolhido, parecendo um monte de neve.' }),
      ...faixa('Subsolo', { color: '#A8A8B8', rows: [1], cols: [0, 3], hover: 'Uma câmara de pedra subterrânea, com uma grade na entrada: o Wroughtnaut.' }),
      ...faixa('Savana', { color: '#D9A441', rows: [2, 3], cols: [0, 3], hover: 'O Bosque Umvuthana, nas savanas: os guerreiros mascarados e, no alto, o Umvuthi.' }),
      ...faixa('Picos', { color: '#9FB8C8', rows: [4.5], cols: [0, 3], hover: 'O mosteiro de pedra no alto dos picos: a casa do Escultor, com Bluffs nos corredores.' }),
      ...faixa('Selva', { color: '#6BCB5B', rows: [6], cols: [0, 3], hover: 'Nas selvas.' }),
      ...faixa('Costa', { color: '#4FA3E0', rows: [7], cols: [0, 3], hover: 'Costas rochosas: a Naga ataca à noite, de longe e mergulhando.' }),
      ...faixa('À noite', { color: '#7E6BB5', rows: [8], cols: [0, 3], hover: 'Cavernas e florestas à noite.' })
    ],
    quests: [
      quest('intro', {
        title: "Criaturas do Mowzie",
        icon: 'mowziesmobs:wrought_helmet',
        kind: 'intro',
        x: -2,
        y: -2,
        desc: [
          'Criaturas com animação caprichada e lutas de padrão: observe o golpe, desvie, ataque na brecha.',
          '',
          'Três chefes do Mowzie\'s estão no &6Portal do Nether&r (Frostmaw, Wroughtnaut e Umvuthi) e aparecem aqui por link. O resto é opcional: o desafio do Escultor, a bênção do Sol e as criaturas menores, cada uma com um item útil.',
          '',
          'Todos os itens do mod explicam o uso na dica do inventário.'
        ],
        tasks: [check()],
        rewards: [xp(50)]
      }),

      /* Neve: Frostmaw */
      ...covil('mowziesmobs:frostmaw', at(0, 0)),
      chefe('mowziesmobs:frostmaw', 'frostmaw', 'Frostmaw', adv('mowziesmobs:kill_frostmaw'), at(1, 0), [
        'O gigante de gelo dorme encolhido nos biomas nevados.'
      ]),
      quest('cristal', {
        title: 'Cristal de Gelo',
        icon: 'mowziesmobs:ice_crystal',
        ...at(2, 0),
        desc: [
          'O Frostmaw carrega um &6Cristal de Gelo&r. Ele cai quando o Frostmaw morre, mas dá para roubá-lo antes, enquanto ele dorme.',
          '',
          'Segure o botão direito &b[LT]&r para soltar um redemoinho de gelo. Ele recarrega no inventário.'
        ],
        tasks: [item('mowziesmobs:ice_crystal')],
        rewards: [levels(3)]
      }),

      /* Subsolo: Wroughtnaut */
      ...covil('mowziesmobs:ferrous_wroughtnaut', at(0, 1)),
      chefe('mowziesmobs:ferrous_wroughtnaut', 'wroughtnaut', 'Wroughtnaut Ferroso', adv('mowziesmobs:kill_ferrous_wroughtnaut'), at(1, 1), [
        'O cavaleiro de ferro espera numa câmara subterrânea com uma grade na entrada.'
      ]),
      quest('machado', {
        title: 'Machado de Mil Metais',
        icon: 'mowziesmobs:wrought_axe',
        deps: [k('mowziesmobs:ferrous_wroughtnaut', 'wroughtnaut')],
        ...at(2, 1),
        desc: [
          'O Wroughtnaut deixa cair o machado e o elmo dele. Nenhum dos dois quebra.',
          '',
          'Botão direito: golpe largo em arco. Agachado + botão direito: bate no chão e solta uma onda de choque.'
        ],
        tasks: [item('mowziesmobs:wrought_axe')],
        rewards: [levels(3)]
      }),

      /* Savana: Umvuthana e Umvuthi */
      ...covil('mowziesmobs:umvuthi', at(0, 2)),
      chefe('mowziesmobs:umvuthi', 'umvuthi', 'Umvuthi, o Pássaro do Sol', adv('mowziesmobs:kill_umvuthi'), at(1, 2), [
        'O pássaro do sol mora no alto do Bosque Umvuthana, nas savanas.'
      ]),
      quest('visagem', {
        title: 'Visagem Solar',
        icon: 'mowziesmobs:sol_visage',
        deps: [k('mowziesmobs:umvuthi', 'umvuthi')],
        ...at(2, 2),
        desc: [
          'O Umvuthi deixa cair a &6Visagem Solar&r, a máscara dele, que não quebra.',
          '',
          'Vista-a e clique com o botão direito segurando uma máscara Umvuthana: um guerreiro mascarado aparece para lutar por você. Botão direito nele o devolve à máscara.'
        ],
        tasks: [item('mowziesmobs:sol_visage')],
        rewards: [levels(3)]
      }),
      quest('bencao', {
        title: 'A bênção do Sol',
        icon: 'minecraft:sunflower',
        optional: true,
        ...at(1, 3),
        desc: [
          'Os guerreiros Umvuthana deixam cair máscaras: cada uma dá um efeito (velocidade, pressa, resistência, salto, força ou vida extra).',
          '',
          'Com uma máscara na cabeça, dá para entrar no bosque disfarçado. Lá em cima, o Umvuthi aceita uma oferenda em troca da &6Bênção do Sol&r: de mão vazia, você chama raios de sol, empurra inimigos e dispara um feixe.',
          '',
          'Faça isso &cantes&r de derrotá-lo: o Portal do Nether pede o Umvuthi morto.'
        ],
        tasks: [adv('mowziesmobs:suns_blessing')],
        rewards: [levels(5)]
      }),

      /* Picos: o Escultor */
      quest('mosteiro', {
        title: 'O mosteiro do Escultor',
        icon: 'minecraft:chiseled_stone_bricks',
        ...at(0, 4.5),
        desc: ['No alto dos picos das montanhas há um mosteiro de pedra. É a casa do &6Escultor&r, e os Bluffs rondam os corredores.'],
        tasks: [structure('mowziesmobs:monastery')],
        rewards: [xp(200)]
      }),
      quest('bluff', {
        title: 'Vara de Bluff',
        icon: 'mowziesmobs:bluff_rod',
        deps: ['mosteiro'],
        ...at(1, 4.5),
        desc: ['Derrote um &6Bluff&r e pegue a &6Vara de Bluff&r: é o pagamento para o desafio do Escultor (e conserta os itens do Geomante).'],
        tasks: [adv('mowziesmobs:kill_bluff')],
        rewards: [xp(200)]
      }),
      quest('desafio', {
        title: 'O desafio do Escultor',
        icon: 'mowziesmobs:earthrend_gauntlet',
        kind: 'chefe',
        deps: ['bluff'],
        ...at(2, 4.5),
        desc: [
          'Entregue a Vara de Bluff ao Escultor e comece o teste: ele ergue uma coluna de pedra e você precisa chegar ao topo antes do tempo acabar. Cair pode matar.',
          '',
          'O prêmio é a &6Manopla Rasga-Terra&r: arranca e arremessa rochas, cava túneis e ergue pilares (agachar + pular).'
        ],
        tasks: [adv('mowziesmobs:sculptor_challenge')],
        rewards: [levels(10)]
      }),
      quest('geomante', {
        title: 'Peças do Geomante',
        icon: 'mowziesmobs:geomancer_robe',
        optional: true,
        ...at(3, 4.5),
        desc: [
          'Derrotar o próprio Escultor rende uma peça aleatória: o Cajado do Geomante ou uma das roupas (contas, manto, cinto e sandálias).',
          '',
          'Cada roupa reforça o estilo da Manopla: socos mais fortes, rochas que surgem no combate, defesa quando lento, velocidade depois de uma queda.'
        ],
        tasks: [item('mowziesmobs:geomancer_robe')],
        rewards: [levels(3)]
      }),

      /* Selva */
      quest('foliaath', {
        title: 'A flor com dentes',
        icon: 'mowziesmobs:foliaath_seed',
        ...at(0, 6),
        desc: [
          'Nas selvas, à noite, o &6Foliaath&r se esconde como uma planta e morde quem passa.',
          '',
          'A semente dele vira um Foliaath seu: plante na grama e jogue carne a cada meio dia. Em 2 dias ele cresce e guarda o lugar.'
        ],
        tasks: [adv('mowziesmobs:kill_foliaath')],
        rewards: [xp(100)]
      }),
      quest('elokosa', {
        title: 'Uivador Elokosa',
        icon: 'mowziesmobs:elokosa_paw_full',
        ...at(1, 6),
        desc: [
          'Os Uivadores Elokosa andam pelas selvas. Às vezes deixam cair uma pata, que enfraquece os monstros perto de você quando usada.',
          '',
          'A pata muda com a fase da lua: de dia sai a da Lua Nova (Eclipse); à noite, a da fase do momento (Fraqueza, Lentidão, Cansaço ou Fragilidade).'
        ],
        tasks: [adv('mowziesmobs:kill_elokosa_howler')],
        rewards: [xp(100)]
      }),
      quest('lanca', {
        title: 'Lança',
        icon: 'mowziesmobs:spear',
        optional: true,
        ...at(2, 6),
        desc: ['Pederneira, pena e graveto. Alcança 1,5 bloco a mais e tem chance de abater um animal de uma vez: ótima para caçar.'],
        tasks: [item('mowziesmobs:spear')],
        rewards: [xp(100)]
      }),

      /* Costa */
      quest('naga', {
        title: 'Naga',
        icon: 'mowziesmobs:naga_fang',
        ...at(0, 7),
        desc: ['A serpente alada das costas rochosas ataca à noite, de longe e mergulhando. Leve arco.', '', 'Ela deixa cair a &6Presa de Naga&r.'],
        tasks: [adv('mowziesmobs:kill_naga')],
        rewards: [xp(200)]
      }),
      quest('zarabatana', {
        title: 'Zarabatana e dardos',
        icon: 'mowziesmobs:blowgun',
        optional: true,
        deps: ['naga'],
        ...at(1, 7),
        desc: [
          'A zarabatana (bambu e linha) carrega rápido, tem alcance curto e só atira dardos. Os dardos (presa de Naga, graveto e pena) envenenam.',
          '',
          'A presa também faz a &6Adaga de Presa de Naga&r (veneno e dano dobrado pelas costas) e a poção de resistência ao veneno.'
        ],
        tasks: [item('mowziesmobs:dart')],
        rewards: [xp(200)]
      }),

      /* Cavernas e florestas à noite */
      quest('grottol', {
        title: 'Grottol',
        icon: 'minecraft:diamond',
        ...at(0, 8),
        desc: [
          'Uma pedrinha viva com diamantes nas costas, no fundo das cavernas (abaixo de Y 16).',
          '',
          'Use uma picareta: ele deixa cair diamante. Fortuna e Toque Suave rendem conquistas secretas.'
        ],
        tasks: [adv('mowziesmobs:kill_grottol')],
        rewards: [xp(200)]
      }),
      quest('lanterna', {
        title: 'Lanterna',
        icon: 'mowziesmobs:glowing_jelly',
        optional: true,
        ...at(1, 8),
        desc: ['As Lanternas flutuam nas florestas à noite. A geleia delas, comida, dá visão noturna por um tempo.'],
        tasks: [item('mowziesmobs:glowing_jelly')],
        rewards: [xp(100)]
      }),

      quest('segredo_fortuna', {
        title: 'O dobro ou nada!',
        icon: 'minecraft:amethyst_shard',
        secret: true,
        optional: true,
        ...at(2, 8),
        deps: ['grottol'],
        desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'O Grottol muda o que deixa cair conforme a picareta. Uma com Fortuna...'],
        tasks: [adv('mowziesmobs:kill_grottol_fortune')],
        rewards: [xp(150)]
      }),
      quest('segredo_toque', {
        title: 'Você vem comigo',
        icon: 'minecraft:amethyst_shard',
        secret: true,
        optional: true,
        ...at(3, 8),
        deps: ['grottol'],
        desc: ['&dUm segredo do mod.&r Você achou a pista:', '', '...e uma com Toque Suave?'],
        tasks: [adv('mowziesmobs:kill_grottol_silk_touch')],
        rewards: [xp(150)]
      }),
      quest('segredo_ninho', {
        title: 'Um estranho no ninho',
        icon: 'minecraft:amethyst_shard',
        secret: true,
        optional: true,
        ...at(2, 3),
        deps: ['intro'],
        desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'Os guerreiros do Bosque Umvuthana atacam quem é de fora. E quem se parece com eles?'],
        tasks: [adv('mowziesmobs:sneak_grove')],
        rewards: [xp(150)]
      })
    ]
  }
}
