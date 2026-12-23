import { adv, check, give, item, levels, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Do primeiro dia ao portal do Nether: sobrevivência, equipamento, exploração e as estruturas pelo caminho.
export default {
  key: 'overworld',
  group: 'jornada',
  title: 'Era do Overworld',
  subtitle: 'Do primeiro dia ao primeiro portal',
  icon: 'minecraft:grass_block',
  autofocus: 'primeiro_dia',
  pos: {
    primeiro_dia: [0, 0],
    comida: [-1.5, 1.5],
    cama: [2.25, -1.5],
    ferro: [2.25, 0],
    fornalha_ferro: [2.25, 1.5],
    armadura_ferro: [3.75, -2.25],
    escudo: [3.75, 0],
    bussola_explorador: [3.75, 1.5],
    bussola_natureza: [3.75, 3],
    diamante: [5.25, -2.25],
    encantar: [6.75, -3.75],
    armadura_diamante: [6.75, -2.25],
    obsidiana: [6.75, -0.75],
    rumo_ao_nether: [9, 0],
    vila: [0, 2.25],
    calabouco: [-1.5, 3.75],
    templo_deserto: [0, 3.75],
    trial: [1.5, 3.75]
  },
  quests: [
    quest('primeiro_dia', {
      title: 'Primeiro dia',
      icon: 'minecraft:crafting_table',
      kind: 'intro',
      desc: [
        'Madeira, bancada, ferramentas de pedra e um abrigo antes de escurecer: o começo de sempre.',
        '',
        '&cMas atenção:&r os monstros deste pack são mais espertos. Zumbis podem quebrar blocos e montar torres para chegar até você, esqueletos se reposicionam, e as aranhas andam por paredes e tetos. Um buraco na terra não é mais abrigo seguro.'
      ],
      tasks: [item('minecraft:crafting_table')],
      rewards: [xp(50), give('minecraft:torch', 16)]
    }),
    quest('cama', {
      title: 'Pular a noite',
      icon: 'minecraft:red_bed',
      deps: ['primeiro_dia'],
      desc: ['Durma numa cama: o ponto de renascimento passa a ser nela.'],
      tasks: [adv('minecraft:adventure/sleep_in_bed')],
      rewards: [xp(50)]
    }),
    quest('ferro', {
      title: 'Idade do Ferro',
      icon: 'minecraft:iron_ingot',
      deps: ['primeiro_dia'],
      desc: ['Ferro é a base de quase tudo: ferramentas, armadura, baldes, escudo e trilhos.', '', 'Minério de ferro aparece em qualquer altura, mais em montanhas e perto do nível Y=16.'],
      tasks: [item('minecraft:iron_ingot')],
      rewards: [xp(100)]
    }),
    quest('fornalha_ferro', {
      title: 'Fornalhas melhores',
      subtitle: 'Iron Furnaces',
      icon: 'ironfurnaces:iron_furnace',
      optional: true,
      deps: ['ferro'],
      desc: [
        'O &6Iron Furnaces&r tem fornalhas de cobre, ferro, ouro, diamante e outros materiais, cada uma mais rápida que a anterior.',
        '',
        'Os &6Kits de Melhoria&r transformam a fornalha que já está no lugar, sem perder o que está dentro.'
      ],
      tasks: [item('ironfurnaces:iron_furnace')],
      rewards: [xp(100)]
    }),
    quest('armadura_ferro', {
      title: 'Vestido para a briga',
      icon: 'minecraft:iron_chestplate',
      deps: ['ferro'],
      desc: ['Faça qualquer peça de armadura de ferro e vista.'],
      tasks: [adv('minecraft:story/obtain_armor')],
      rewards: [xp(100)]
    }),
    quest('escudo', {
      title: 'Escudo',
      icon: 'minecraft:shield',
      deps: ['ferro'],
      desc: [
        'O escudo é a melhor defesa contra flechas, creepers e muitos golpes de chefe. Aqui ele levanta na hora.',
        '',
        'Use na mão secundária (&e[F]&r &b[X]&r troca de mão) e segure o botão direito &b[LT]&r para defender.'
      ],
      tasks: [item('minecraft:shield')],
      rewards: [xp(100)]
    }),
    quest('diamante', {
      title: 'Diamantes!',
      icon: 'minecraft:diamond',
      deps: ['armadura_ferro'],
      desc: ['Diamante fica no fundo do mundo, abaixo de Y=0, mais perto de Y=-58.', '', 'Lembre do &e[R]&r &b[View]&r do Ore Excavation: o veio inteiro sai de uma vez.'],
      tasks: [adv('minecraft:story/mine_diamond')],
      rewards: [levels(3)]
    }),
    quest('encantar', {
      title: 'Primeiro encantamento',
      icon: 'minecraft:enchanting_table',
      deps: ['diamante'],
      desc: [
        'Mesa de encantamento: livro, 2 diamantes e 4 obsidianas. Estantes em volta (com um bloco de ar entre elas e a mesa) liberam encantamentos mais fortes; 15 estantes é o máximo.',
        '',
        'Passe o mouse nos livros para ver o que cada encantamento faz.'
      ],
      tasks: [adv('minecraft:story/enchant_item')],
      rewards: [levels(3), give('minecraft:lapis_lazuli', 16)]
    }),
    quest('armadura_diamante', {
      title: 'Coberto de diamante',
      icon: 'minecraft:diamond_chestplate',
      deps: ['diamante'],
      desc: ['Uma armadura de diamante completa é o mínimo para os chefes do Portal do Nether.'],
      tasks: [adv('minecraft:story/shiny_gear')],
      rewards: [levels(5)]
    }),

    /* exploração */
    quest('bussola_explorador', {
      title: 'Bússola do Explorador',
      icon: 'explorerscompass:explorerscompass',
      deps: ['ferro'],
      desc: [
        'A ferramenta mais importante para achar os chefes. Clique com o botão direito &b[LT]&r, escolha uma estrutura da lista (de qualquer mod) e a agulha aponta para a mais próxima.',
        '',
        'Receita: bússola, teias de aranha e tijolos de pedra rachados. Teias aparecem em minas abandonadas e cavernas de aranha.'
      ],
      tasks: [item('explorerscompass:explorerscompass')],
      rewards: [levels(3)]
    }),
    quest('bussola_natureza', {
      title: 'Bússola da Natureza',
      icon: 'naturescompass:naturescompass',
      deps: ['ferro'],
      desc: [
        'Faz o mesmo que a do Explorador, mas para biomas: escolha deserto, selva, planície nevada e siga a agulha.',
        '',
        'Receita: bússola, troncos e mudas.'
      ],
      tasks: [item('naturescompass:naturescompass')],
      rewards: [xp(100)]
    }),
    quest('vila', {
      title: 'Vizinhos',
      subtitle: 'Vilas do pack',
      icon: 'minecraft:bell',
      deps: ['primeiro_dia'],
      desc: [
        'O pack tem muitos tipos de vila: as do vanilla, as dos &6Towns and Towers&r, as vilas de bruxas do &6Villages and Pillages&r e as vilas no mar do &6Tidal Towns&r.',
        '',
        'Quase toda vila tem um &6Obelisco&r: ative-o para voltar depois. O sino chama os guardas, e os aldeões trocam esmeraldas por livros, ferramentas e comida.'
      ],
      tasks: [check()],
      rewards: [xp(100), give('minecraft:emerald', 4)]
    }),

    /* estruturas pelo caminho (opcionais) */
    quest('calabouco', {
      title: 'Calabouços',
      subtitle: "YUNG's Better Dungeons",
      icon: 'minecraft:spawner',
      optional: true,
      deps: ['vila'],
      desc: [
        'Os calabouços foram refeitos: catacumbas de zumbis, cavernas de aranhas, fortalezas dos mortos-vivos e salas de monstros melhoradas, com bons baús.',
        '',
        'Comece por uma Sala de Monstros melhorada, a mais comum. As outras têm conquistas próprias.'
      ],
      tasks: [adv('betterdungeons:small_dungeon')],
      rewards: [xp(150)]
    }),
    quest('templo_deserto', {
      title: 'Uma tumba antiga',
      subtitle: "YUNG's Better Desert Temples",
      icon: 'minecraft:sandstone',
      optional: true,
      deps: ['vila'],
      desc: [
        'Os templos do deserto viraram tumbas com armadilhas e salas escondidas. No fundo, o Faraó guarda o tesouro.',
        '',
        'Cuidado com as armadilhas pelo caminho.'
      ],
      tasks: [adv('betterdeserttemples:temple_entry')],
      rewards: [xp(150)]
    }),
    quest('trial', {
      title: 'Câmaras do Desafio',
      icon: 'minecraft:trial_key',
      optional: true,
      deps: ['vila'],
      desc: [
        'Câmaras subterrâneas cheias de geradores de desafio. Derrote as ondas para ganhar Chaves do Desafio e abrir os cofres.',
        '',
        'O pack aumenta essas câmaras com salas novas.'
      ],
      tasks: [adv('minecraft:adventure/minecraft_trials_edition')],
      rewards: [xp(150)]
    }),
    quest('comida', {
      title: 'Comida de verdade',
      subtitle: "Farmer's Delight",
      icon: 'farmersdelight:cooking_pot',
      optional: true,
      deps: ['primeiro_dia'],
      desc: [
        'A &6Panela&r do Farmer\'s Delight faz ensopados e pratos que alimentam muito mais que pão. Coloque-a em cima de uma fonte de calor (fogueira ou fogão).',
        '',
        'Comida boa faz diferença nas lutas longas contra os chefes. O capítulo &6Cozinha&r (grupo Casa) continua daqui.'
      ],
      tasks: [item('farmersdelight:cooking_pot')],
      rewards: [xp(100)]
    }),

    /* rumo ao Nether */
    quest('obsidiana', {
      title: 'Obsidiana',
      icon: 'minecraft:obsidian',
      deps: ['diamante'],
      desc: [
        'Água corrente sobre lava parada vira obsidiana, e só picareta de diamante a quebra.',
        '',
        'Para o portal: 10 obsidianas (14 com os cantos).'
      ],
      tasks: [adv('minecraft:story/form_obsidian')],
      rewards: [xp(100)]
    }),
    quest('rumo_ao_nether', {
      title: 'Rumo ao Nether',
      icon: 'minecraft:flint_and_steel',
      kind: 'marco',
      deps: ['obsidiana', 'armadura_diamante', 'bussola_explorador', 'escudo', 'encantar'],
      desc: [
        'Você está pronto para os chefes que trancam o Nether.',
        '',
        'Abra o capítulo &6Portal do Nether&r: lá está a lista do Dynamic Portals, onde cada chefe mora e como enfrentá-lo. Melhor ir em grupo.'
      ],
      tasks: [check()],
      rewards: [levels(5), give('minecraft:golden_apple', 2)]
    })
  ]
}
