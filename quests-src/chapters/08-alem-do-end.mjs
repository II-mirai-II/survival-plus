import { adv, check, kill, levels, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'

// Fim de jogo: a dimensão do Deeper and Darker, os chefes fora do Dynamic Portals e as conquistas de "todos os chefes".
export default {
  key: 'alem_do_end',
  group: 'jornada',
  cena: 'end',
  title: 'Além do End',
  subtitle: 'Os desafios que sobram',
  icon: 'minecraft:dragon_egg',
  autofocus: 'intro',
  pos: {
    intro: [0, 0],
    eco_reforcado: [2.25, -5.25],
    coracao: [2.25, -3.75],
    otherside: [4.5, -3.75],
    otherside_todo: [4.5, -5.25],
    templo_ancestral: [7.5, -6.75],
    armadura_warden: [7.5, -5.25],
    cajado: [7.5, -3.75],
    transmissor: [7.5, -2.25],
    scylla: [2.25, -1.5],
    todos_cataclysm: [4.5, -1.5],
    invocador: [2.25, 0],
    obliterador: [2.25, 1.5],
    todos_bosses_rise: [2.25, 3],
    lenda: [9.75, 0.75]
  },
  explorar: { y: 5.25, quests: ['acropole', 'forte_ilager', 'estacao'] },
  quests: [
    quest('intro', {
      title: 'Fim de jogo',
      icon: 'minecraft:nether_star',
      kind: 'intro',
      desc: [
        'Estes desafios não trancam nada: são para quem quer ver tudo o que o pack tem.',
        '',
        'São os chefes mais difíceis. Vá em grupo, com equipamento de netherita encantado, poções e muita comida.'
      ],
      tasks: [check()],
      rewards: [xp(100)]
    }),

    /* Deeper and Darker */
    quest('coracao', {
      title: 'Coração das profundezas',
      subtitle: 'Deeper and Darker',
      icon: 'deeperdarker:heart_of_the_deep',
      deps: ['intro'],
      desc: [
        'O Warden deixa cair o &6Coração das profundezas&r. Ele é a chave da dimensão escondida debaixo da Cidade Ancestral.',
        '',
        'Os baús da cidade e do Templo Ancestral trazem os materiais do equipamento de sculk.'
      ],
      tasks: [adv('deeperdarker:main/kill_warden')],
      rewards: [levels(5)]
    }),
    quest('otherside', {
      title: 'O Otherside',
      icon: 'minecraft:sculk',
      kind: 'marco',
      deps: ['coracao'],
      desc: [
        'Use o Coração das profundezas no grande portal de pedra no centro da Cidade Ancestral para abrir o &6Otherside&r: uma dimensão escura, tomada pelo sculk, com criaturas próprias.',
        '',
        'Lá ficam o Templo Ancestral e os materiais do melhor equipamento de sculk. Leve visão noturna e ande devagar.'
      ],
      tasks: [adv('deeperdarker:main/enter_otherside')],
      rewards: [levels(10)]
    }),
    quest('templo_ancestral', {
      title: 'Templo Ancestral',
      icon: 'minecraft:reinforced_deepslate',
      optional: true,
      deps: ['otherside'],
      desc: ['Uma câmara escura nas profundezas do Otherside, com os melhores baús da dimensão.'],
      tasks: [adv('deeperdarker:main/find_ancient_temple')],
      rewards: [levels(5)]
    }),
    quest('armadura_warden', {
      title: 'Armadura do Defensor',
      icon: 'deeperdarker:warden_chestplate',
      optional: true,
      deps: ['otherside'],
      desc: ['O equipamento do Warden, feito com a carapaça dele e fragmentos de eco reforçados. Use a armadura completa.', '', '&e[J]&r e &e[V]&r usam as habilidades dos itens de sculk. No controle elas começam sem botão: ligue em &eOpções > Controlify > Controles&r.'],
      tasks: [adv('deeperdarker:main/warden_armor')],
      rewards: [levels(10)]
    }),
    quest('eco_reforcado', {
      title: 'Fragmento de eco reforçado',
      icon: 'deeperdarker:reinforced_echo_shard',
      optional: true,
      deps: ['coracao'],
      desc: ['Carapaça do Warden, fragmento de eco e membranas de phantom. É o que transforma netherita em equipamento do Defensor, na mesa de ferraria.'],
      tasks: [adv('deeperdarker:main/obtain_reinforced_echo_shard')],
      rewards: [levels(5)]
    }),
    quest('cajado', {
      title: 'Cajado sonoro',
      icon: 'deeperdarker:sonorous_staff',
      optional: true,
      deps: ['otherside'],
      desc: [
        'Ossos de sculk e Cristais das almas do Otherside, mais um Coração das profundezas: o cajado dispara o grito sônico do Warden.',
        '',
        'Os mesmos materiais e um élitro fazem os &6Élitros das almas&r, com impulso no &e[J]&r.'
      ],
      tasks: [adv('deeperdarker:main/obtain_sonorous_staff')],
      rewards: [levels(5)]
    }),
    quest('transmissor', {
      title: 'Transmissor de sculk',
      icon: 'deeperdarker:sculk_transmitter',
      optional: true,
      deps: ['otherside'],
      desc: ['Achado nos baús do Templo Ancestral. Ligue-o a um baú e, com &e[V]&r, abra esse baú de longe.'],
      tasks: [adv('deeperdarker:main/obtain_sculk_transmitter')],
      rewards: [levels(5)]
    }),
    quest('otherside_todo', {
      title: 'Ecolocalização',
      icon: 'minecraft:sculk_sensor',
      optional: true,
      deps: ['otherside'],
      desc: ['Visite todos os biomas do Otherside e derrote uma criatura de cada tipo de sculk.'],
      tasks: [adv('deeperdarker:main/explore_otherside'), adv('deeperdarker:main/kill_all_sculk_mobs')],
      rewards: [levels(10)]
    }),

    /* chefes fora do Dynamic Portals */
    quest('scylla', {
      title: 'Scylla, a Imperatriz da Tempestade',
      subtitle: "L_Ender's Cataclysm",
      icon: 'cataclysm:scylla_spawn_egg',
      kind: 'chefe',
      deps: ['intro'],
      desc: [
        'Mora na &6Acrópole&r, uma cidade submersa nos oceanos quentes (o &6Olho da Tempestade&r aponta o caminho). Ficou fora do Dynamic Portals por estar longe demais do spawn.',
        '',
        'É a luta mais difícil do Cataclysm: respiração aquática, Agilidade Aquática e tridente.'
      ],
      tasks: [adv('cataclysm:kill_scylla')],
      rewards: [levels(20)]
    }),
    quest('acropole', {
      title: 'Acrópole',
      icon: 'cataclysm:storm_eye',
      optional: true,
      deps: ['intro'],
      desc: ['Encontre a Acrópole, nos oceanos quentes.'],
      tasks: [adv('cataclysm:find_acropolis')],
      rewards: [xp(200)]
    }),
    quest('invocador', {
      title: 'O Invocador',
      subtitle: 'Illager Invasion',
      icon: 'minecraft:totem_of_undying',
      kind: 'chefe',
      deps: ['intro'],
      desc: [
        'O chefe dos ilagers mora no &6Forte Ilager&r, a maior estrutura do Illager Invasion. É um mago poderoso, cercado de outros ilagers: limpe o forte antes de chegar nele.',
        '',
        'Ficou fora do Dynamic Portals por estar longe do spawn.'
      ],
      tasks: [kill('illagerinvasion:invoker')],
      rewards: [levels(15)]
    }),
    quest('forte_ilager', {
      title: 'Forte Ilager',
      icon: 'minecraft:dark_oak_log',
      optional: true,
      deps: ['intro'],
      desc: ['Encontre o Forte Ilager. A Bússola do Explorador acha.'],
      tasks: [structure('illagerinvasion:illager_fort')],
      rewards: [xp(200)]
    }),
    quest('obliterador', {
      title: 'O Obliterador',
      subtitle: 'Legendary Monsters',
      icon: 'minecraft:end_crystal',
      kind: 'chefe',
      deps: ['intro'],
      desc: ['O monstro do fim mora na &6Estação Espacial&r, nas ilhas de fora do End.'],
      tasks: [adv('legendary_monsters:defeat_the_obliterator')],
      rewards: [levels(20)]
    }),
    quest('estacao', {
      title: 'Estação Espacial',
      icon: 'minecraft:end_rod',
      optional: true,
      deps: ['intro'],
      desc: ['Encontre a Estação Espacial do Legendary Monsters, nas ilhas de fora do End.'],
      tasks: [adv('legendary_monsters:locate_space_station')],
      rewards: [xp(200)]
    }),

    /* todos os chefes */
    quest('todos_cataclysm', {
      title: 'Soberania Cataclísmica',
      icon: 'cataclysm:ignitium_ingot',
      kind: 'marco',
      deps: ['scylla'],
      desc: ['Derrote todos os chefes do Cataclysm: Ignis, Leviatã, Fóssil Ancestral, Wither Robô-Mecânico (Harbinger), Monstruosidade de Netherita, Guardião Ender, Maledictus e Scylla.', '', 'Vale a conquista do próprio mod: chefes derrotados antes contam.'],
      tasks: [adv('cataclysm:kill_all_bosses')],
      rewards: [levels(30)]
    }),
    quest('todos_bosses_rise', {
      title: 'Sem amarras',
      subtitle: "Bosses'Rise",
      icon: 'block_factorys_bosses:infernal_dragon_spawn_egg',
      kind: 'marco',
      deps: ['intro'],
      desc: ['Derrote os cinco chefes do Bosses\'Rise: Skor, Sirok, Nerakyss, Helvar e Ashlord.'],
      tasks: [adv('block_factorys_bosses:kill_all_bosses')],
      rewards: [levels(25)]
    }),

    quest('lenda', {
      title: 'Lenda do Survival Plus',
      icon: 'minecraft:dragon_head',
      kind: 'final',
      deps: ['otherside', 'todos_cataclysm', 'todos_bosses_rise', 'invocador', 'obliterador'],
      desc: ['Você viu o pior que este pack tem a oferecer e voltou para contar. Mande print no Discord!'],
      tasks: [check()],
      rewards: [levels(30)]
    })
  ]
}
