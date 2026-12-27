import { adv, check, give, item, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Mods que mudam o dia a dia: direto ao ponto, uma missão por assunto.
export default {
  key: 'qualidade_de_vida',
  group: 'inicio',
  title: 'Qualidade de vida',
  subtitle: 'Os atalhos que fazem falta no vanilla',
  icon: 'sophisticatedbackpacks:backpack',
  autofocus: 'intro',
  // à direita, os assuntos com continuação; à esquerda, os avulsos
  pos: {
    intro: [0, 0],
    mochila: [2.25, -3],
    mochila_ferro: [3.75, -3],
    ore_excavation: [2.25, -0.75],
    construcao: [3.75, -1.5],
    carry_on: [3.75, 0],
    encantar: [2.25, 1.5],
    xp_tome: [3.75, 1.5],
    trocas: [2.25, 3],
    guardas: [3.75, 3],
    organizar: [-2.25, -3],
    curios: [-2.25, -1.5],
    aljava: [-3.75, -1.5],
    movimento: [-2.25, 0],
    rastejar: [-3.75, 0],
    fazenda: [-2.25, 1.5],
    detalhes: [-2.25, 3],
    aparencia: [-0.75, -3],
    cavalo: [-0.75, 3],
    upgrader: [0.75, 3]
  },
  quests: [
    quest('intro', {
      title: 'Facilidades do pack',
      icon: 'minecraft:emerald',
      kind: 'intro',
      desc: [
        'Muitos mods do pack não acrescentam aventura, só tornam o jogo mais prático. Cada missão deste capítulo apresenta um deles, com a tecla certa.',
        '',
        'Se alguma tecla não funcionar, confira em &eOpções > Controles > Teclas&r: lá dá para procurar e trocar qualquer uma. No controle, os botões ficam em &eOpções > Controlify&r.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* inventário */
    quest('mochila', {
      title: 'Uma mochila de verdade',
      subtitle: 'Sophisticated Backpacks',
      icon: 'sophisticatedbackpacks:backpack',
      deps: ['intro'],
      desc: [
        'A receita da &6Mochila&r está no JEI (&e[R]&r). Use-a nas costas (ou no espaço de costas do Curios) e abra com &e[B]&r &b[B]&r sem tirar do corpo.',
        '',
        'O que a torna especial são os &6módulos&r: coleta automática, ímã, alimentação automática, fornalha, bancada e muito mais. Procure &e@sophisticatedbackpacks&r no JEI.'
      ],
      tasks: [item('sophisticatedbackpacks:backpack')],
      rewards: [xp(100)]
    }),
    quest('mochila_ferro', {
      title: 'Mais espaço',
      subtitle: 'Níveis da mochila',
      icon: 'sophisticatedbackpacks:iron_backpack',
      optional: true,
      deps: ['mochila'],
      desc: [
        'Mochilas sobem de nível com o material em volta dela na bancada (cobre, ferro, ouro, diamante); a de netherita sai da mesa de ferraria. Cada nível tem mais espaço e mais vagas de módulo.',
        '',
        'Os itens e módulos continuam dentro quando ela sobe de nível.'
      ],
      tasks: [item('sophisticatedbackpacks:iron_backpack')],
      rewards: [xp(100)]
    }),
    quest('organizar', {
      title: 'Inventário em ordem',
      subtitle: 'Inventory Sorter, Mouse Tweaks, TrashSlot, Stack Refill',
      icon: 'minecraft:chest',
      deps: ['intro'],
      desc: [
        '&7-&r &eclique do meio&r num baú ou no inventário: organiza tudo;',
        '&7-&r arraste com o botão do mouse apertado para espalhar ou juntar itens, e use a &eroda do mouse&r para mover itens entre baú e inventário;',
        '&7-&r &e[T]&r no inventário mostra a lixeira; &e[Delete]&r apaga o item sob o mouse (&eShift+Delete&r apaga todos daquele tipo);',
        '&7-&r quando uma pilha acaba ou uma ferramenta quebra, a barra de atalhos repõe sozinha com outra igual do inventário;',
        '&7-&r passe o mouse numa caixa de shulker para ver o que tem dentro.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('curios', {
      title: 'Espaços extras',
      subtitle: 'Curios, Elytra Slot, Charm of Undying',
      icon: 'minecraft:totem_of_undying',
      deps: ['intro'],
      desc: [
        '&e[I]&r abre os espaços do Curios: colares, anéis, costas, amuletos. No controle, use o botão do Curios ao lado do seu boneco no inventário (&b[Y]&r).',
        '',
        '&7-&r os &6Élitros&r têm um espaço próprio, e o peitoral fica livre para armadura;',
        '&7-&r o &6Totem da Imortalidade&r funciona no espaço de amuleto (charm), sem ocupar a mão;',
        '&7-&r vários itens de chefes do Cataclysm e do Legendary Monsters vão nesses espaços;',
        '&7-&r as &6relíquias&r também: veja o capítulo Relíquias.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('aparencia', {
      title: 'A armadura que você quer mostrar',
      subtitle: "Cosmetic Armor Reworked, YDM's Weapon Master",
      icon: 'minecraft:armor_stand',
      optional: true,
      deps: ['intro'],
      desc: [
        'No inventário, clique na &6camiseta&r ao lado do seu boneco: ela abre os espaços de &6armadura cosmética&r. O que você puser ali é o que os outros veem; a proteção continua sendo a da armadura de verdade. Dá também para esconder só uma peça, como o capacete.',
        '',
        'As armas e ferramentas da sua barra de atalhos aparecem presas no corpo: espada na cintura, arco nas costas. Não precisa configurar nada.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('aljava', {
      title: 'Flechas fora do inventário',
      subtitle: 'Aljava',
      icon: 'survivalplus:aljava',
      optional: true,
      deps: ['curios'],
      desc: [
        'Feita com couro, pena e linha. &6Basta estar no seu inventário&r: o arco e a besta puxam as flechas dela sozinhos, e as que você pega do chão já vão para lá.',
        '',
        'Na mão, o &ebotão direito&r (&b[LT]&r) a veste no espaço de acessório dela: libera o inventário, e ela aparece na sua cintura.',
        '',
        'No inventário, o &ebotão direito&r na aljava abre os 9 espaços. A flecha mais à esquerda sai primeiro.'
      ],
      tasks: [item('survivalplus:aljava')],
      rewards: [xp(50), give('minecraft:arrow', 32)]
    }),

    /* mineração e construção */
    quest('ore_excavation', {
      title: 'Minerar o veio inteiro',
      subtitle: 'Ore Excavation',
      icon: 'minecraft:iron_pickaxe',
      deps: ['intro'],
      desc: [
        'Segure &e[R]&r &b[View]&r enquanto quebra um bloco: o veio inteiro (ou a árvore inteira) sai de uma vez. Gasta durabilidade e fome por bloco.',
        '',
        "&e[']&r (a tecla à esquerda do 1) troca o formato da escavação; com &eShift&r, edita o formato."
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('construcao', {
      title: 'Construir rápido',
      subtitle: 'Effortless Building, Bridging Mod',
      icon: 'minecraft:bricks',
      deps: ['ore_excavation'],
      desc: [
        '&e[G]&r &b[Radial › Construção]&r abre a roda do &6Effortless Building&r: linhas, paredes, pisos, cubos e espelhamento, colocando muitos blocos de uma vez. &eCtrl+Z&r desfaz e &eCtrl+Y&r refaz.',
        '',
        'Com uma forma escolhida, o &ebotão esquerdo&r (&b[RT]&r) &6escava&r do mesmo jeito, em qualquer bloco. Quanto melhor a ferramenta na mão, mais sai por vez: 256 blocos com ferro, 512 com diamante, 1.024 com netherita. Sem a ferramenta certa, só 16. Gasta durabilidade e fome, para antes de a ferramenta quebrar e não funciona no terreno protegido de outra pessoa.',
        '',
        '&e[,]&r (vírgula) liga o modo de ponte do &6Bridging Mod&r: dá para colocar bloco na frente do bloco em que você está pisando, sem agachar na beirada.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('carry_on', {
      title: 'Levar o baú junto',
      subtitle: 'Carry On',
      icon: 'minecraft:barrel',
      deps: ['ore_excavation'],
      desc: [
        'Com as mãos vazias, &eShift + botão direito&r (&bagachado + [LT]&r) num baú pega o baú inteiro, com tudo dentro. Funciona com fornalhas e animais também. Clique de novo para colocar.',
        '',
        'Geradores de monstros, cofres, blocos de altar do Cataclysm e outros jogadores não podem ser carregados.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* movimento */
    quest('movimento', {
      title: 'Parkour',
      subtitle: 'Wall-Jump, Better Climbing',
      icon: 'minecraft:feather',
      deps: ['intro'],
      desc: [
        'No ar, encostado numa parede, segure &e[Shift]&r &b[analógico direito]&r para se agarrar nela e deslizar devagar. Pule para saltar dela; dá para subir entre duas paredes.',
        '',
        'Escadas de mão e trepadeiras também ficam mais rápidas de subir.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('rastejar', {
      title: 'De barriga no chão',
      subtitle: 'Crawl on Demand',
      icon: 'minecraft:leather_boots',
      optional: true,
      deps: ['movimento'],
      desc: [
        '&e[Shift+Z]&r deita e levanta. Deitado, você passa por um &6túnel de 1 bloco&r.',
        '',
        'Se levantar num lugar baixo, seu personagem continua deitado até ter espaço. No controle, ligue o botão em &eOpções > Controlify > Controles&r.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* encantamento */
    quest('encantar', {
      title: 'Bigorna e encantamento sem sofrimento',
      subtitle: 'Easy Anvils, Easy Magic, Enchantment Descriptions',
      icon: 'minecraft:enchanting_table',
      deps: ['intro'],
      desc: [
        'Os itens ficam na bigorna e na mesa de encantamento quando você fecha a tela.',
        '',
        'A mesa de encantamento mostra mais do que vai sair e deixa sortear as opções de novo.',
        '',
        'Passe o mouse num livro encantado para ler o que cada encantamento faz.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('xp_tome', {
      title: 'Experiência guardada',
      subtitle: 'XP Tome',
      icon: 'xpbook:xp_tome',
      deps: ['encantar'],
      desc: [
        'O &6XP Tome&r guarda sua experiência para usar depois, sem perder nada ao morrer ou ao encantar no meio do caminho.',
        '',
        'A receita está no JEI e o próprio item explica como guardar e retirar.'
      ],
      tasks: [item('xpbook:xp_tome')],
      rewards: [xp(100)]
    }),

    /* fazenda */
    quest('fazenda', {
      title: 'Fazenda sem esforço',
      subtitle: 'Right Click Harvest, Universal Bone Meal, Crops Love Rain',
      icon: 'minecraft:wheat',
      deps: ['intro'],
      desc: [
        '&7-&r &ebotão direito&r numa plantação madura colhe e já replanta;',
        '&7-&r farinha de osso funciona em cana-de-açúcar, cacto, fungo do Nether e outras plantas que o vanilla não aceita;',
        '&7-&r as plantações crescem mais rápido na chuva;',
        '&7-&r os aldeões fazendeiros replantam o que colhem.'
      ],
      tasks: [check()],
      rewards: [xp(50), give('minecraft:bone_meal', 16)]
    }),

    /* vilas */
    quest('trocas', {
      title: 'Trocas melhores',
      subtitle: 'Trade Cycling',
      icon: 'minecraft:emerald',
      deps: ['intro'],
      desc: [
        'Na tela de troca de um aldeão que ainda não negociou com ninguém, &e[C]&r sorteia outras ofertas. Repita até aparecer o livro encantado que você quer.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('guardas', {
      title: 'Aliste um guarda',
      subtitle: 'Guard Villagers',
      icon: 'minecraft:iron_sword',
      deps: ['trocas'],
      desc: [
        'Dê uma espada (ou besta) a um aldeão desempregado: ele vira &6guarda&r e passa a proteger a vila. Cada vila pode ter até 8 guardas.',
        '',
        'Os guardas atacam monstros, protegem aldeões e golens, e os ferreiros e clérigos da vila os curam e consertam o equipamento.'
      ],
      tasks: [adv('guardvillagers:adventure/recruit_guard')],
      rewards: [xp(100)]
    }),

    /* montaria e bichos */
    quest('cavalo', {
      title: 'Seu cavalo, sempre por perto',
      subtitle: 'Horseman, Followers Teleport Too',
      icon: 'horseman:copper_horn',
      optional: true,
      deps: ['intro'],
      desc: [
        'O &6Chifre de Cobre&r chama seu cavalo: &eShift + usar&r (&bagachado + [LT]&r) no cavalo para vinculá-lo, depois &eusar&r &b[LT]&r em qualquer lugar para chamá-lo.',
        '',
        'Animais de estimação que te seguem (cachorro, gato, cavalo na guia) acompanham você nos teletransportes dos obeliscos e dos portais.'
      ],
      tasks: [item('horseman:copper_horn')],
      rewards: [xp(100)]
    }),

    /* aposta */
    quest('upgrader', {
      title: 'Dobro ou nada',
      subtitle: 'Upgrader',
      icon: 'upgrader:upgrader',
      optional: true,
      deps: ['intro'],
      desc: [
        'O &6Upgrader&r aposta materiais: você põe um item, escolhe o que quer no lugar e gira. Se ganhar, leva; &cse perder, a aposta some&r. Quanto mais ela vale perto do prêmio, maior a chance, que vai até 80%.',
        '',
        'Gire &6quantas vezes quiser&r: cada giro aproveita no máximo o valor de 5 diamantes. O que passar disso volta para você. Itens do Nether e do End só aparecem depois que você abre o portal; itens de chefe, relíquias e máquinas não entram.',
        '',
        'Alguns prêmios a bancada não faz: &6discos de música&r, &6moldes de enfeite de armadura&r, fragmentos de cerâmica e cabeças. Bom destino para a sobra da sua fazenda de ferro. E, se você ganhar algo caro com pouca chance, o servidor inteiro fica sabendo.'
      ],
      tasks: [item('upgrader:upgrader')],
      rewards: [xp(100)]
    }),

    /* detalhes */
    quest('detalhes', {
      title: 'Pequenos detalhes',
      icon: 'minecraft:shield',
      deps: ['intro'],
      desc: [
        '&7-&r o escudo levanta na hora, sem atraso;',
        '&7-&r dá para atacar através de grama e flores;',
        '&7-&r as folhas somem logo depois que você corta a árvore;',
        '&7-&r quando duas receitas usam os mesmos ingredientes, um botão na bancada deixa escolher qual sai;',
        '&7-&r os itens ficam à vista em cima da bancada;',
        '&7-&r suportes de armadura ganham braços;',
        '&7-&r você vê quando alguém está digitando ou mexendo no inventário;',
        '&7-&r voltar pelo portal do Nether leva ao portal de onde você saiu;',
        '&7-&r o Totem da Imortalidade funciona no espaço de amuleto do Curios (&e[I]&r), sem ocupar a mão;',
        '&7-&r subir escadas e trepadeiras ficou mais fácil;',
        '&7-&r os aldeões fazendeiros replantam o que colhem.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    })
  ]
}
