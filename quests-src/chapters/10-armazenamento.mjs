import { check, give, item, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Da mochila ao terminal: guardar e achar as coisas sem passar a tarde abrindo baú.
export default {
  key: 'armazenamento',
  group: 'casa',
  title: 'Armazenamento',
  subtitle: 'Mochila, gavetas e terminal',
  icon: 'toms_storage:storage_terminal',
  fundo: { texture: 'minecraft:block/barrel_side', alpha: 30 },
  autofocus: 'intro',
  quests: [
    quest('intro', {
      title: 'Onde eu guardei aquilo?',
      icon: 'minecraft:chest',
      kind: 'intro',
      desc: [
        'Três mods resolvem a bagunça, cada um num momento do jogo:',
        '&7-&r a &6Mochila&r (Sophisticated Backpacks) vai com você e trabalha sozinha com os módulos;',
        '&7-&r as &6Gavetas&r (Storage Drawers) guardam muito de poucos itens, com o item à vista na frente;',
        '&7-&r o &6Terminal&r (Tom\'s Simple Storage) junta todos os baús numa tela só, com busca.',
        '',
        'Na tela de qualquer baú ou da mochila, &e[[]&r manda os itens iguais do inventário para dentro e &e[]]&r traz de volta.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* mochila */
    link('qualidade_de_vida/mochila'),
    link('qualidade_de_vida/mochila_ferro'),
    quest('ima', {
      title: 'Módulo de Ímã',
      icon: 'sophisticatedbackpacks:magnet_upgrade',
      deps: ['qualidade_de_vida/mochila'],
      desc: [
        'Os módulos vão nas vagas do lado direito da mochila. O &6Ímã&r puxa os itens do chão para dentro dela, e o &6Módulo de Coleta&r (o de antes) pega o que você passa por cima.',
        '',
        'Todo módulo começa pela &6Base de Módulo&r; o JEI mostra a receita de cada um.'
      ],
      tasks: [item('sophisticatedbackpacks:magnet_upgrade')],
      rewards: [xp(100)]
    }),
    quest('alimentacao', {
      title: 'Módulo de Alimentação',
      icon: 'sophisticatedbackpacks:feeding_upgrade',
      deps: ['qualidade_de_vida/mochila'],
      desc: ['Com comida dentro da mochila, o &6Módulo de Alimentação&r come por você quando a fome aperta. Combina com os pratos do capítulo &6Cozinha&r.'],
      tasks: [item('sophisticatedbackpacks:feeding_upgrade')],
      rewards: [xp(100)]
    }),
    quest('bancada', {
      title: 'Bancada e fornalha no bolso',
      icon: 'sophisticatedbackpacks:crafting_upgrade',
      deps: ['qualidade_de_vida/mochila'],
      desc: ['O &6Módulo de Bancada&r abre uma bancada 3×3 dentro da mochila. O &6Módulo de Fornalha&r (e os de defumador e alto-forno) cozinha enquanto você anda.'],
      tasks: [item('sophisticatedbackpacks:crafting_upgrade')],
      rewards: [xp(100)]
    }),
    quest('empilhamento', {
      title: 'Pilhas maiores',
      icon: 'sophisticatedbackpacks:stack_upgrade_tier_1',
      deps: ['qualidade_de_vida/mochila_ferro'],
      desc: ['O &6Módulo de Empilhamento&r multiplica o tamanho das pilhas dentro da mochila. Os níveis mais altos levam ouro, diamante e netherita.'],
      tasks: [item('sophisticatedbackpacks:stack_upgrade_tier_1')],
      rewards: [xp(200)]
    }),
    quest('mochila_diamante', {
      title: 'Mochila de diamante',
      icon: 'sophisticatedbackpacks:diamond_backpack',
      deps: ['qualidade_de_vida/mochila_ferro'],
      desc: ['Na bancada, cerque a mochila de ferro com ouro, e depois a de ouro com diamantes. Mais espaço e mais vagas de módulo; nada sai de dentro.'],
      tasks: [item('sophisticatedbackpacks:diamond_backpack')],
      rewards: [levels(3)]
    }),
    quest('mochila_netherita', {
      title: 'Mochila de netherita',
      icon: 'sophisticatedbackpacks:netherite_backpack',
      optional: true,
      deps: ['mochila_diamante', 'nether/chegada'],
      desc: ['O último nível: mochila de diamante e lingote de netherita na mesa de ferraria, como as ferramentas. A netherita vem do Nether.'],
      tasks: [item('sophisticatedbackpacks:netherite_backpack')],
      rewards: [levels(5)]
    }),

    /* gavetas */
    quest('gaveta', {
      title: 'Gavetas',
      subtitle: 'Storage Drawers',
      icon: 'storagedrawers:oak_full_drawers_1',
      desc: [
        'Uma &6Gaveta&r guarda muitos itens de um tipo só e mostra o item e a quantidade na frente. Clique com o item para guardar; clique duas vezes rápido para guardar todos os iguais do inventário. Bater nela tira os itens de volta.',
        '',
        'Há gavetas de 1, 2 e 4 divisões, inteiras ou rasas.'
      ],
      tasks: [item('storagedrawers:oak_full_drawers_1')],
      rewards: [xp(100)]
    }),
    quest('controlador', {
      title: 'Controlador de Gaveta',
      icon: 'storagedrawers:controller',
      deps: ['gaveta'],
      desc: ['Encoste o &6Controlador&r numa parede de gavetas: clicar nele guarda o item na gaveta certa, e um funil ou cano ligado a ele abastece todas.'],
      tasks: [item('storagedrawers:controller')],
      rewards: [xp(200)]
    }),
    quest('compactadora', {
      title: 'Gavetas Compactadoras',
      icon: 'storagedrawers:compacting_drawers_3',
      deps: ['gaveta'],
      desc: ['Guarde pepitas, lingotes ou blocos e ela converte sozinha entre as três formas. Ótima para ferro, ouro e redstone.'],
      tasks: [item('storagedrawers:compacting_drawers_3')],
      rewards: [xp(200)]
    }),
    quest('upgrade_gaveta', {
      title: 'Gavetas maiores',
      icon: 'storagedrawers:gold_storage_upgrade',
      optional: true,
      deps: ['gaveta'],
      desc: ['Os &6Upgrades de Armazenamento&r multiplicam a capacidade da gaveta. A &6Chave de Gaveta&r trava o tipo de item, para a gaveta continuar reservada mesmo vazia.'],
      tasks: [item('storagedrawers:gold_storage_upgrade')],
      rewards: [xp(200)]
    }),

    /* terminal */
    quest('conector', {
      title: 'Conector de Inventário',
      subtitle: "Tom's Simple Storage",
      icon: 'toms_storage:inventory_connector',
      desc: [
        'O &6Conector de Inventário&r junta todos os baús, barris e gavetas encostados nele (ou ligados por &6Cabo de Inventário&r) num estoque só.',
        '',
        'Sozinho ele não mostra nada: falta o terminal.'
      ],
      tasks: [item('toms_storage:inventory_connector')],
      rewards: [xp(100)]
    }),
    quest('terminal', {
      title: 'Terminal de Armazenamento',
      icon: 'toms_storage:storage_terminal',
      deps: ['conector'],
      desc: ['Encoste o &6Terminal&r no conector ou num cabo: ele mostra tudo o que está guardado, com busca por nome. Clique num item para tirar.'],
      tasks: [item('toms_storage:storage_terminal')],
      rewards: [levels(3)]
    }),
    quest('terminal_criacao', {
      title: 'Terminal de Criação',
      icon: 'toms_storage:crafting_terminal',
      deps: ['terminal'],
      desc: ['O terminal com bancada: monte receitas puxando os ingredientes direto do estoque. Com o JEI aberto, o botão &6+&r da receita preenche a bancada sozinho.'],
      tasks: [item('toms_storage:crafting_terminal')],
      rewards: [xp(200)]
    }),
    quest('terminal_sem_fio', {
      title: 'Terminal sem Fio',
      icon: 'toms_storage:wireless_terminal',
      optional: true,
      deps: ['terminal'],
      desc: [
        'Clique com o &6Terminal sem Fio&r num terminal para ligá-los. Depois, &e[Y]&r abre o estoque de qualquer lugar dentro do alcance.',
        '',
        'No controle, a tecla começa sem botão: ligue em &eOpções > Controlify > Controles&r.'
      ],
      tasks: [item('toms_storage:wireless_terminal')],
      rewards: [levels(3), give('minecraft:ender_pearl', 2)]
    })
  ]
}
