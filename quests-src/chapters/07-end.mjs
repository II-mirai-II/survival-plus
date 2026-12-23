import { adv, check, dim, give, item, levels, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// O End: Dragão, portais de passagem, cidades, élitros e as estruturas dos mods nas ilhas de fora.
export default {
  key: 'end',
  group: 'jornada',
  cena: 'end',
  title: 'Era do End',
  subtitle: 'O Dragão, as cidades e os élitros',
  icon: 'minecraft:end_stone',
  autofocus: 'chegada',
  pos: {
    chegada: [0, 0.75],
    dragao: [2.25, -1.5],
    ovo: [4.5, -1.5],
    passagem: [2.25, 3],
    cidade: [4.5, 0],
    elitros: [6, -0.75],
    shulker: [6, 0.75],
    alem: [8.25, 0],
    cidadela: [4.5, 2.25],
    guardiao_ender: [6, 2.25],
    mes: [4.5, 3.75],
    mega_navio: [6, 3.75],
    torre_shulker: [4.5, 5.25],
    shulker_mimico: [6, 5.25],
    torre_ancestral: [4.5, 6.75],
    sentinela_coro: [6, 6.75]
  },
  quests: [
    quest('chegada', {
      title: 'Bem-vindo ao End',
      icon: 'minecraft:end_stone',
      kind: 'intro',
      desc: [
        'Este capítulo começa quando você chega no End.',
        '',
        'Se o Dragão ainda estiver vivo, não há volta: derrote-o ou morra. Se alguém já o derrotou, o portal de saída no centro da ilha leva de volta ao Overworld.'
      ],
      tasks: [dim('minecraft:the_end')],
      rewards: [xp(200)]
    }),
    quest('dragao', {
      title: 'O Dragão do Ender',
      icon: 'minecraft:dragon_head',
      kind: 'chefao',
      size: 2,
      deps: ['chegada'],
      desc: [
        'Os pilares de obsidiana têm Cristais do End que curam o Dragão: destrua-os primeiro (flechas, ou escalando os que têm grade). A ilha central foi refeita pelo &6YUNG\'s Better End Island&r.',
        '',
        'Quando ele pousar no portal do meio, é a hora de bater com tudo. Cuidado com o sopro roxo no chão.',
        '',
        '&7O Dragão é um só no servidor. Se alguém já o derrotou, ele volta com 4 Cristais do End colocados na beirada do portal de saída, um de cada lado.'
      ],
      tasks: [adv('minecraft:end/kill_dragon')],
      rewards: [levels(15)]
    }),
    quest('ovo', {
      title: 'O ovo do dragão',
      icon: 'minecraft:dragon_egg',
      optional: true,
      deps: ['dragao'],
      desc: ['Depois da primeira morte do Dragão, um ovo aparece em cima do portal. Ele se teletransporta se você bater nele: empurre com um pistão ou quebre o bloco de baixo com uma tocha no chão.'],
      tasks: [adv('minecraft:end/dragon_egg')],
      rewards: [xp(200)]
    }),
    quest('passagem', {
      title: 'Portal de passagem',
      icon: 'minecraft:ender_pearl',
      deps: ['chegada'],
      desc: [
        'Cada vez que o Dragão morre, um portal de passagem aparece na beira da ilha. Jogue uma pérola do ender dentro dele para ir às ilhas de fora, onde ficam as cidades.',
        '',
        'Leve blocos: as ilhas de fora são separadas pelo vazio.'
      ],
      tasks: [adv('minecraft:end/enter_end_gateway')],
      rewards: [xp(200)]
    }),
    quest('cidade', {
      title: 'Cidade do End',
      icon: 'minecraft:purpur_block',
      deps: ['passagem'],
      desc: [
        'Torres roxas com shulkers e os melhores baús do End. Algumas têm um navio voador com os &6Élitros&r.',
        '',
        'A bala do shulker faz você levitar: um balde de leite cancela, e um bloco por perto evita a queda.'
      ],
      tasks: [adv('minecraft:end/find_end_city')],
      rewards: [levels(5)]
    }),
    quest('elitros', {
      title: 'Asas!',
      icon: 'minecraft:elytra',
      kind: 'marco',
      deps: ['cidade'],
      desc: [
        'Os élitros ficam no navio voador de algumas cidades do End. Use-os no espaço próprio do Curios (&e[I]&r, ou o botão do Curios no inventário) e mantenha o peitoral.',
        '',
        'Pule de um lugar alto e aperte pulo (&b[A]&r) de novo para planar. Foguetes de fogos dão impulso.'
      ],
      tasks: [adv('minecraft:end/elytra')],
      rewards: [levels(5), give('minecraft:firework_rocket', 32)]
    }),
    quest('shulker', {
      title: 'Caixas de shulker',
      icon: 'minecraft:shulker_box',
      deps: ['cidade'],
      desc: ['Duas cascas de shulker + um baú = uma caixa que guarda os itens dentro quando quebrada. Passe o mouse nela para ver o que tem dentro.'],
      tasks: [item('minecraft:shulker_box')],
      rewards: [xp(200)]
    }),

    /* estruturas dos mods nas ilhas de fora */
    quest('mes', {
      title: 'Mais estruturas no End',
      subtitle: "Moog's End Structures",
      icon: 'minecraft:end_stone_bricks',
      optional: true,
      deps: ['passagem'],
      desc: ['O End ganhou fortalezas, cidadelas fantasmas, arcos místicos, mega navios (alguns caídos) e o bosque raro de Enderskog. Encontre qualquer um.'],
      tasks: [adv('mes:root')],
      rewards: [xp(200)]
    }),
    quest('mega_navio', {
      title: 'Mega Navio',
      icon: 'minecraft:chest',
      optional: true,
      deps: ['mes'],
      desc: ['Suba a bordo de um Mega Navio e saqueie o baú do tesouro.'],
      tasks: [adv('mes:mega_ship')],
      rewards: [xp(200)]
    }),
    quest('cidadela', {
      title: 'Cidadela Arruinada',
      subtitle: "L_Ender's Cataclysm",
      icon: 'cataclysm:void_core',
      deps: ['passagem'],
      desc: [
        'Ruínas nas terras altas do End, com o &6Guardião Ender&r, um dos chefes do Cataclysm. O &6Olho do Vazio&r do Cataclysm aponta a cidadela.',
        '',
        'Ele não está no Dynamic Portals: é desafio para quem quer o equipamento dele.'
      ],
      tasks: [adv('cataclysm:find_ruined_citadel')],
      rewards: [levels(3)]
    }),
    quest('guardiao_ender', {
      title: 'O Guardião Ender',
      icon: 'cataclysm:ender_guardian_spawn_egg',
      kind: 'chefe',
      optional: true,
      deps: ['cidadela'],
      desc: ['Um guardião blindado e resistente: escudo, armadura de netherita e poções de cura.', '', 'Deixa cair a Manopla do Guardião Ender.'],
      tasks: [adv('cataclysm:kill_ender_guardian')],
      rewards: [levels(15)]
    }),
    quest('torre_shulker', {
      title: 'Torre de Shulker',
      subtitle: 'Legendary Monsters',
      icon: 'minecraft:shulker_shell',
      optional: true,
      deps: ['passagem'],
      desc: ['Uma torre sem gravidade nas ilhas de fora, com o &6Shulker Mímico&r no topo.'],
      tasks: [adv('legendary_monsters:locate_shulker_tower')],
      rewards: [xp(200)]
    }),
    quest('shulker_mimico', {
      title: 'Shulker Mímico',
      icon: 'minecraft:shulker_box',
      optional: true,
      deps: ['torre_shulker'],
      desc: ['O chefe da torre finge ser uma caixa de shulker até você chegar perto. O Capacete de Shulker do Legendary Monsters protege da levitação.'],
      tasks: [adv('legendary_monsters:defeat_shulker_mimic')],
      rewards: [levels(10)]
    }),
    quest('torre_ancestral', {
      title: 'Restos da Torre Ancestral',
      subtitle: 'Legendary Monsters',
      icon: 'minecraft:chorus_flower',
      optional: true,
      deps: ['passagem'],
      desc: ['Ruínas tomadas pelo coro, guardadas pela &6Sentinela do Coro&r. A Máscara do Coro protege da infecção das criaturas do coro.'],
      tasks: [adv('legendary_monsters:locate_ancient_tower_remains')],
      rewards: [xp(200)]
    }),
    quest('sentinela_coro', {
      title: 'Sentinela do Coro',
      icon: 'legendary_monsters:endersent_spawn_egg',
      optional: true,
      deps: ['torre_ancestral'],
      desc: ['A guardiã alta das ruínas do coro.'],
      tasks: [adv('legendary_monsters:defeat_endersent')],
      rewards: [levels(10)]
    }),

    quest('alem', {
      title: 'E agora?',
      icon: 'minecraft:end_crystal',
      kind: 'marco',
      deps: ['elitros', 'shulker'],
      desc: [
        'Você fechou a jornada principal. Ainda sobra muito: a dimensão escondida do Deeper and Darker, os chefes que ficaram fora do Dynamic Portals e o desafio de derrotar todos os chefes de cada mod.',
        '',
        'Veja o capítulo &6Além do End&r.'
      ],
      tasks: [check()],
      rewards: [levels(5)]
    })
  ]
}
