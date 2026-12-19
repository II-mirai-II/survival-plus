import { adv, dim, give, item, kill, levels, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'

// Depois do portal: fortaleza, bastião, netherita, Wither e o caminho até a Fortaleza do End.
export default {
  key: 'nether',
  group: 'jornada',
  cena: 'nether',
  title: 'Era do Nether',
  subtitle: 'Fortalezas, netherita e o caminho para o End',
  icon: 'minecraft:netherrack',
  autofocus: 'chegada',
  pos: {
    chegada: [0, 0.75],
    fortaleza: [2.25, -1.5],
    vara_blaze: [4.5, -2.25],
    pocoes: [6.75, -3.75],
    olho_ender: [6.75, -2.25],
    stronghold: [9, -2.25],
    cranio: [4.5, -0.75],
    wither: [6.75, -0.75],
    sinalizador: [9, -0.75],
    cacada: [4.5, 0.75],
    piglins: [2.25, 0],
    bastiao: [2.25, 1.5],
    barbaro: [4.5, 2.25],
    detritos: [2.25, 3],
    netherita: [4.5, 3.75]
  },
  explorar: { y: 6, quests: ['ghasts', 'mns', 'calabouco_nether', 'strider'] },
  quests: [
    quest('chegada', {
      title: 'Bem-vindo ao Nether',
      icon: 'minecraft:netherrack',
      kind: 'intro',
      desc: [
        'Este capítulo começa quando você pisa no Nether pela primeira vez.',
        '',
        'Daqui em diante: a fortaleza (blazes e esqueletos wither), os piglins e seus bastiões, a netherita, o Wither e, no fim, o caminho até a Fortaleza do End.'
      ],
      tasks: [dim('minecraft:the_nether')],
      rewards: [xp(200)]
    }),
    quest('fortaleza', {
      title: 'Fortaleza do Nether',
      subtitle: "YUNG's Better Nether Fortresses",
      icon: 'minecraft:nether_bricks',
      deps: ['chegada'],
      desc: [
        'As fortalezas foram refeitas: maiores, com salas novas, mais baús e mais perigo. É nelas que vivem os &6blazes&r e os &6esqueletos wither&r, que dão os crânios para invocar o Wither.',
        '',
        'A Bússola do Explorador funciona no Nether: procure a fortaleza na lista.'
      ],
      tasks: [structure('betterfortresses:fortress')],
      rewards: [levels(3)]
    }),
    quest('vara_blaze', {
      title: 'Varas de blaze',
      icon: 'minecraft:blaze_rod',
      deps: ['fortaleza'],
      desc: [
        'Os blazes nascem nos geradores das fortalezas. As varas viram pó de blaze, que alimenta a destilaria e faz os Olhos do Ender.',
        '',
        'Uma poção de resistência ao fogo (creme de magma) deixa a luta fácil.'
      ],
      tasks: [item('minecraft:blaze_rod')],
      rewards: [xp(150)]
    }),
    quest('pocoes', {
      title: 'Alquimia',
      icon: 'minecraft:brewing_stand',
      deps: ['vara_blaze'],
      desc: [
        'Destilaria + verruga do Nether + garrafas de água = poção estranha, a base de quase tudo.',
        '',
        'As que mais salvam vidas aqui: resistência ao fogo, cura, força, respiração aquática e visão noturna. O &e[U]&r &b[X]&r do JEI num ingrediente mostra o que ele faz.'
      ],
      tasks: [adv('minecraft:nether/brew_potion')],
      rewards: [xp(150), give('minecraft:nether_wart', 8)]
    }),
    quest('cranio', {
      title: 'Crânio de esqueleto wither',
      icon: 'minecraft:wither_skeleton_skull',
      deps: ['fortaleza'],
      desc: ['Os esqueletos wither às vezes deixam cair o crânio. Junte três para invocar o Wither.', '', 'Pilhagem (Looting) na espada aumenta a chance.'],
      tasks: [item('minecraft:wither_skeleton_skull')],
      rewards: [xp(150)]
    }),
    quest('wither', {
      title: 'Invocar o Wither',
      icon: 'minecraft:nether_star',
      kind: 'chefao',
      deps: ['cranio'],
      desc: [
        'Quatro blocos de areia (ou terra) das almas em T e os três crânios em cima. Ele explode ao nascer e destrói blocos: invoque longe de tudo, de preferência no subsolo.',
        '',
        'Derrotá-lo conta para o Portal do End e dá a &6Estrela do Nether&r, que faz o sinalizador e liga o Wither Robô-Mecânico (o Harbinger) do Cataclysm.'
      ],
      tasks: [adv('minecraft:nether/summon_wither')],
      rewards: [levels(5)]
    }),
    quest('sinalizador', {
      title: 'Sinalizador',
      icon: 'minecraft:beacon',
      optional: true,
      deps: ['wither'],
      desc: ['Estrela do Nether, vidro e obsidiana, em cima de uma pirâmide de blocos de minério (ferro, ouro, esmeralda, diamante ou netherita).', '', 'Dá efeitos como Pressa e Força a quem estiver perto. Ótimo na base.'],
      tasks: [adv('minecraft:nether/create_beacon')],
      rewards: [levels(5)]
    }),

    quest('piglins', {
      title: 'Ouro acalma piglins',
      icon: 'minecraft:gold_ingot',
      deps: ['chegada'],
      desc: [
        'Com uma peça de ouro na armadura, os piglins deixam você passar. Jogue um lingote de ouro perto de um piglin: ele troca por pérolas do ender, fogo, poções e outros itens.',
        '',
        'Nunca abra baús nem quebre blocos de ouro perto deles.'
      ],
      tasks: [adv('minecraft:nether/distract_piglin')],
      rewards: [xp(150)]
    }),
    quest('bastiao', {
      title: 'Bastião em Ruínas',
      icon: 'minecraft:gilded_blackstone',
      deps: ['chegada'],
      desc: [
        'Castelos dos piglins, cheios de ouro e de piglins bárbaros, que não se acalmam com ouro.',
        '',
        'Os baús dos bastiões são o melhor lugar para achar o Modelo de Melhoria de Netherita.'
      ],
      tasks: [adv('minecraft:nether/find_bastion')],
      rewards: [levels(3)]
    }),
    quest('cacada', {
      title: 'Caçada na fortaleza',
      icon: 'minecraft:blaze_spawn_egg',
      optional: true,
      deps: ['fortaleza'],
      desc: ['Por curiosidade (nenhum portal pede): 10 blazes e 10 esqueletos wither. Resistência ao fogo resolve metade, e leite tira o efeito Wither.'],
      tasks: [kill('minecraft:blaze', 10), kill('minecraft:wither_skeleton', 10)],
      rewards: [levels(5)]
    }),
    quest('ghasts', {
      title: 'Devolver ao remetente',
      icon: 'minecraft:ghast_tear',
      optional: true,
      deps: ['chegada'],
      desc: ['Rebata a bola de fogo do ghast com um golpe ou uma flecha. Três ghasts derrotados fecham a missão.'],
      tasks: [kill('minecraft:ghast', 3)],
      rewards: [levels(3)]
    }),
    quest('barbaro', {
      title: 'Piglin bárbaro',
      icon: 'minecraft:golden_axe',
      optional: true,
      deps: ['bastiao'],
      desc: ['Guarda os bastiões. Ouro não o acalma, e ele não renasce: lute com calma, um de cada vez.'],
      tasks: [kill('minecraft:piglin_brute')],
      rewards: [levels(3)]
    }),
    quest('detritos', {
      title: 'Detritos ancestrais',
      icon: 'minecraft:ancient_debris',
      deps: ['chegada'],
      desc: [
        'O minério mais raro do jogo, entre Y=8 e Y=22 no Nether. Aguenta explosões: camas e TNT são um jeito clássico de achar.',
        '',
        'Funda os detritos para virar restos de netherita; 4 restos + 4 lingotes de ouro = 1 lingote de netherita.'
      ],
      tasks: [adv('minecraft:nether/obtain_ancient_debris')],
      rewards: [levels(3)]
    }),
    quest('netherita', {
      title: 'Netherita',
      icon: 'minecraft:netherite_ingot',
      kind: 'marco',
      deps: ['detritos'],
      desc: [
        'Na mesa de ferraria: Modelo de Melhoria de Netherita + equipamento de diamante + lingote de netherita. O encantamento continua.',
        '',
        'Duplique o modelo com 7 diamantes e um bloco de netherrack antes de gastar o único que tiver.'
      ],
      tasks: [item('minecraft:netherite_ingot')],
      rewards: [levels(5)]
    }),

    /* passeios opcionais */
    quest('mns', {
      title: 'Estruturas do Nether',
      subtitle: "Moog's Nether Structures",
      icon: 'minecraft:crimson_nylium',
      optional: true,
      deps: ['chegada'],
      desc: ['O Nether ganhou arenas, mansões nos fungos, torres, ossadas gigantes e espiras penduradas no teto das cavernas.', '', 'Encontre qualquer uma delas.'],
      tasks: [adv('mns:root')],
      rewards: [xp(150)]
    }),
    quest('calabouco_nether', {
      title: 'Calabouço do Nether',
      icon: 'minecraft:blackstone',
      optional: true,
      deps: ['chegada'],
      desc: ['Os calabouços do YUNG\'s também aparecem no Nether, pequenos e cheios de baús.'],
      tasks: [adv('betterdungeons:small_nether_dungeon')],
      rewards: [xp(150)]
    }),
    quest('strider', {
      title: 'Passeio na lava',
      icon: 'minecraft:warped_fungus_on_a_stick',
      optional: true,
      deps: ['chegada'],
      desc: ['Sele um strider e guie com um fungo distorcido na vara: ele anda sobre a lava.'],
      tasks: [adv('minecraft:nether/ride_strider')],
      rewards: [xp(150)]
    }),

    /* rumo ao End */
    quest('olho_ender', {
      title: 'Olho do Ender',
      icon: 'minecraft:ender_eye',
      deps: ['vara_blaze'],
      desc: [
        'Pó de blaze + pérola do ender. Jogue o olho: ele voa na direção da Fortaleza (stronghold) e às vezes quebra.',
        '',
        'O portal do End precisa de 12 olhos, menos os que já estiverem na moldura. As pérolas vêm dos endermen e das trocas com piglins e aldeões clérigos.'
      ],
      tasks: [item('minecraft:ender_eye', { count: 12 })],
      rewards: [levels(3)]
    }),
    quest('stronghold', {
      title: 'A Fortaleza',
      subtitle: "YUNG's Better Strongholds",
      icon: 'minecraft:end_portal_frame',
      kind: 'marco',
      deps: ['olho_ender'],
      desc: [
        'Siga os olhos até a Fortaleza: um labirinto subterrâneo enorme, com biblioteca, armadilhas e a sala do portal do End.',
        '',
        'O portal só funciona depois dos requisitos do capítulo &6Portal do End&r.'
      ],
      tasks: [structure('betterstrongholds:stronghold')],
      rewards: [levels(5)]
    })
  ]
}
