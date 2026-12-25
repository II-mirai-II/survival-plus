import { adv, check, item, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Create, segunda metade: começa no Nether (o Blaze do Queimador) e vai até trens e a rede de pacotes.
export default {
  key: 'create_latao',
  group: 'tecnologia',
  title: 'Create: latão e trens',
  subtitle: 'Automação, ferrovias e logística',
  icon: 'create:brass_ingot',
  autofocus: 'intro',
  // três fileiras para caber na tela: pacotes em cima, a linha principal no meio e, voltando para a esquerda, os trens
  pos: {
    intro: [-2.25, -3],
    'nether/chegada': [0, -3.75],
    'create/misturador': [0, -2.25],
    queimador: [2.25, -3.75],
    motor_forte: [2.25, -5.25],
    latao: [4.5, -3],
    papelao: [6, -5.25],
    empacotadora: [7.5, -5.25],
    pacote_fluido: [6, -6.75],
    pacote_energia: [7.5, -6.75],
    separar_pacotes: [9, -6.75],
    pedido: [9, -5.25],
    loja: [10.5, -6.75],
    cururu: [10.5, -5.25],
    fabrica: [12, -5.25],
    revestimento_latao: [6, -3],
    quartzo_rosa: [7.5, -3],
    implantador: [9, -3],
    segredo_soquinho: [9, -1.5],
    mecanismo: [10.5, -3],
    braco: [12, -3],
    fabricador: [12, 0],
    rodas_moer: [10.5, 0],
    chapa_resistente: [9, 0],
    trilhos: [7.5, 0],
    trem: [6, 0],
    trem_portal: [5.25, 1.5],
    segredo_atropelo: [6.75, 1.5],
    maquinista: [4.5, 0],
    sinal: [3, 0],
    segredo_sinal: [3, 1.5]
  },
  quests: [
    quest('intro', {
      title: 'A Idade do Latão',
      icon: 'create:brass_casing',
      kind: 'intro',
      desc: [
        'O latão abre o resto do Create: implantadores, braços mecânicos, trens e a rede de pacotes.',
        '',
        'Para fazer latão é preciso calor forte, e calor forte vem de um &6Blaze&r preso no Queimador. Por isso este capítulo começa no &6Nether&r.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* calor */
    link('nether/chegada'),
    link('create/misturador'),
    quest('queimador', {
      title: 'Queimador de Blaze',
      icon: 'create:blaze_burner',
      kind: 'marco',
      deps: ['nether/chegada'],
      desc: [
        'Faça o &6Queimador vazio&r (leva netherrack) e clique com ele num &6Blaze&r (os spawners ficam nas fortalezas do Nether) para prendê-lo lá dentro.',
        '',
        'Embaixo da bacia ou da caldeira, alimente o queimador com carvão ou madeira: ele aquece. Com &6Bolo de Blaze&r, fica superaquecido.'
      ],
      tasks: [adv('create:burner')],
      rewards: [levels(5)]
    }),
    quest('latao', {
      title: 'Latão',
      icon: 'create:brass_ingot',
      kind: 'marco',
      deps: ['queimador', 'create/misturador'],
      desc: ['Cobre e zinco na bacia, com a batedeira em cima e o queimador aceso embaixo: sai &6Lingote de Latão&r.'],
      tasks: [adv('create:brass')],
      rewards: [levels(5)]
    }),
    quest('revestimento_latao', {
      title: 'Revestimento de Latão',
      icon: 'create:brass_casing',
      deps: ['latao'],
      desc: ['Latão em madeira descascada: a carcaça das máquinas avançadas.'],
      tasks: [adv('create:brass_casing')],
      rewards: [xp(100)]
    }),
    quest('motor_forte', {
      title: 'Vapor a todo vapor',
      icon: 'create:steam_engine',
      optional: true,
      deps: ['queimador', 'create/motor_vapor'],
      desc: ['Caldeira grande, vários queimadores alimentados e motores em volta: a caldeira chega ao nível máximo, e a força dá para uma fábrica inteira.'],
      tasks: [adv('create:steam_engine_maxed')],
      rewards: [levels(5)]
    }),

    /* automação */
    quest('quartzo_rosa', {
      title: 'Quartzo rosa',
      icon: 'create:polished_rose_quartz',
      deps: ['revestimento_latao'],
      desc: ['Quartzo do Nether com redstone vira &6Quartzo Rosa&r. Polido com lixa, ele vai nos circuitos das máquinas de latão.'],
      tasks: [adv('create:rose_quartz')],
      rewards: [xp(100)]
    }),
    quest('implantador', {
      title: 'Implantador',
      icon: 'create:deployer',
      deps: ['quartzo_rosa'],
      desc: ['O &6Implantador&r é uma mão mecânica: usa o item que segura no bloco ou no item à frente. Coloca blocos, aplica revestimentos, monta peças.'],
      tasks: [adv('create:deployer')],
      rewards: [xp(200)]
    }),
    quest('mecanismo', {
      title: 'Mecanismo de Precisão',
      icon: 'create:precision_mechanism',
      deps: ['implantador'],
      desc: ['Uma &6montagem em sequência&r: a peça passa várias vezes por implantadores, prensa e bica numa esteira até ficar pronta. O JEI mostra cada etapa.'],
      tasks: [adv('create:precision_mechanism')],
      rewards: [levels(3)]
    }),
    quest('braco', {
      title: 'Braço Mecânico',
      icon: 'create:mechanical_arm',
      deps: ['mecanismo'],
      desc: ['Com o braço na mão, clique nas origens e nos destinos antes de colocá-lo. Ele pega de baús, esteiras e máquinas e entrega onde você mandou.'],
      tasks: [adv('create:mechanical_arm')],
      rewards: [xp(200)]
    }),
    quest('fabricador', {
      title: 'Fabricador Mecânico',
      icon: 'create:mechanical_crafter',
      deps: ['braco'],
      desc: ['Uma grade de &6Fabricadores&r monta receitas de qualquer tamanho, inclusive as grandes do Create e dos addons.'],
      tasks: [adv('create:mechanical_crafter')],
      rewards: [xp(200)]
    }),
    quest('rodas_moer', {
      title: 'Rodas de Moer',
      icon: 'create:crushing_wheel',
      kind: 'marco',
      deps: ['fabricador'],
      desc: [
        'Duas &6Rodas de Moer&r girando uma contra a outra trituram minério: cada minério vira minério triturado com chance de extra. Lavado no ventilador e fundido, rende bem mais lingotes.',
        '',
        'Também é o caminho da obsidiana triturada, que leva aos trens.'
      ],
      tasks: [adv('create:crushing_wheel')],
      rewards: [levels(5)]
    }),

    /* trens */
    quest('chapa_resistente', {
      title: 'Chapa Resistente',
      icon: 'create:sturdy_sheet',
      deps: ['rodas_moer'],
      desc: ['As rodas transformam obsidiana em pó. Numa montagem em sequência (lava pela bica, duas prensadas), o pó vira &6Chapa Resistente&r: o material das peças de trem.'],
      tasks: [adv('create:sturdy_sheet')],
      rewards: [xp(200)]
    }),
    quest('trilhos', {
      title: 'Trilhos de trem',
      icon: 'create:track',
      deps: ['chapa_resistente'],
      desc: ['Trilhos do Create fazem curvas suaves e sobem ladeiras: clique no primeiro ponto e depois no segundo. O &6Revestimento de Trem&r vem da chapa.'],
      tasks: [adv('create:track_0')],
      rewards: [xp(200)]
    }),
    quest('trem', {
      title: 'Todos a bordo!',
      icon: 'create:controls',
      kind: 'marco',
      deps: ['trilhos'],
      desc: [
        'Uma &6Estação&r no trilho, bogies (revestimento de trem nos trilhos), blocos colados em cima e os &6Controles de Trem&r: monte o trem pela estação e dirija.',
        '',
        'Trens ligam bases distantes sem gastar comida, levam carga e passam por portais do Nether.'
      ],
      tasks: [adv('create:train')],
      rewards: [levels(10)]
    }),
    quest('maquinista', {
      title: 'Maquinista',
      icon: 'create:schedule',
      deps: ['trem'],
      desc: ['Escreva uma &6Programação&r (destinos e esperas) e dê a um maquinista sentado no trem: qualquer criatura serve. O trem passa a rodar sozinho.'],
      tasks: [adv('create:conductor')],
      rewards: [xp(200)]
    }),
    quest('sinal', {
      title: 'Sinal de trem',
      icon: 'create:track_signal',
      deps: ['maquinista'],
      desc: ['Com mais de um trem na mesma linha, os &6Sinais&r dividem o trilho em trechos e evitam batidas.'],
      tasks: [adv('create:track_signal')],
      rewards: [xp(200)]
    }),
    quest('trem_portal', {
      title: 'Transporte dimensional',
      icon: 'minecraft:obsidian',
      optional: true,
      deps: ['trem'],
      desc: ['Passe com o trem por um portal do Nether. Uma linha pelo Nether encurta oito vezes a viagem no Overworld.'],
      tasks: [adv('create:train_portal')],
      rewards: [levels(3)]
    }),

    /* logística */
    quest('papelao', {
      title: 'Papelão',
      icon: 'create:cardboard',
      deps: ['latao'],
      desc: ['A batedeira faz polpa com água (cana, papel, folhas e similares), e a prensa transforma a polpa em &6Papelão&r: a matéria-prima da rede de pacotes.'],
      tasks: [adv('create:cardboard')],
      rewards: [xp(100)]
    }),
    quest('empacotadora', {
      title: 'Empacotadora',
      icon: 'create:packager',
      deps: ['papelao'],
      desc: ['A &6Empacotadora&r encostada num baú embala os itens em pacotes com endereço, e desembala os que chegam.'],
      tasks: [adv('create:packager')],
      rewards: [xp(200)]
    }),
    quest('pedido', {
      title: 'Olha o pedido!',
      icon: 'create:stock_ticker',
      deps: ['empacotadora'],
      desc: ['O &6Painel de Estoque&r, com um "funcionário" (qualquer criatura presa ao lado), mostra tudo o que as empacotadoras ligadas guardam. Peça, e os pacotes saem.'],
      tasks: [adv('create:stock_ticker')],
      rewards: [xp(200)]
    }),
    quest('cururu', {
      title: 'Cururu Entregador',
      icon: 'create:package_frogport',
      deps: ['pedido'],
      desc: ['O &6Cururu&r pega pacotes de uma corrente que corre por cima e entrega no endereço. Linhas de corrente levam pacotes pela base inteira.'],
      tasks: [adv('create:frogport')],
      rewards: [xp(200)]
    }),
    quest('fabrica', {
      title: 'Alta logística',
      icon: 'create:factory_gauge',
      deps: ['cururu'],
      desc: ['Os &6Indicadores de Fábrica&r pedem ingredientes sozinhos quando o estoque baixa: uma fábrica que se reabastece.'],
      tasks: [adv('create:factory_gauge')],
      rewards: [levels(5)]
    }),
    quest('loja', {
      title: 'Loja aberta',
      icon: 'create:white_table_cloth',
      optional: true,
      deps: ['pedido'],
      desc: ['Coloque itens à venda num &6Pano de Mesa&r ligado ao Painel de Estoque: os outros jogadores compram sem você estar lá. Comércio no servidor!'],
      tasks: [adv('create:table_cloth_shop')],
      rewards: [xp(200)]
    }),

    /* Create: Repackaged */
    quest('pacote_fluido', {
      title: 'Fluidos pelo correio',
      subtitle: 'Create: Repackaged',
      icon: 'repackaged:fluid_packager',
      optional: true,
      deps: ['empacotadora'],
      desc: [
        'A &6Empacotadora de Fluidos&r (Fluid Packager) encostada num tanque engarrafa o líquido e manda pela mesma rede dos pacotes. Lava, água, experiência líquida: tudo aparece no Painel de Estoque e se pede igual a um item.',
        '',
        'O &6Fluid Gauge&r é o Indicador de Fábrica dos líquidos: pede mais sozinho quando o tanque baixa.'
      ],
      tasks: [item('repackaged:fluid_packager')],
      rewards: [xp(200)]
    }),
    quest('pacote_energia', {
      title: 'Energia pelo correio',
      subtitle: 'Create: Repackaged',
      icon: 'repackaged:battery_charger',
      optional: true,
      deps: ['empacotadora'],
      desc: [
        'O &6Battery Charger&r encostado num banco de energia (o Acumulador Modular, por exemplo) enche &6baterias&r com FE e as despacha pela rede de pacotes. Serve para levar energia longe sem puxar fio.',
        '',
        'Encher leva um tempo, conforme a velocidade do banco.'
      ],
      tasks: [item('repackaged:battery_charger')],
      rewards: [xp(200)]
    }),
    quest('separar_pacotes', {
      title: 'Cada pacote no seu lugar',
      subtitle: 'Create: Repackaged',
      icon: 'repackaged:packager_connector',
      optional: true,
      deps: ['empacotadora'],
      desc: [
        'O &6Packager Connector&r liga uma empacotadora à outra: o pacote que uma recusa segue pela linha até achar a certa. Acerte a direção com a &6Chave Inglesa&r.',
        '',
        'A &6Package Shelf&r junta os pacotes de um pedido grande que vêm de lugares diferentes e só solta quando chegar tudo. O &6Ponder&r (&e[W]&r) mostra as duas funcionando.',
        '',
        'O &6Connection Brush&r liga medidores, links e blocos sem abrir menu: clique no primeiro, desenhe o caminho e clique no que recebe.'
      ],
      tasks: [item('repackaged:packager_connector'), item('repackaged:package_shelf')],
      rewards: [xp(200)]
    }),

    quest('segredo_soquinho', {
      title: 'Bate aqui, mano!',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['implantador'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'Dois Implantadores, frente a frente. Eles se cumprimentam?'],
      tasks: [adv('create:fist_bump')],
      rewards: [xp(150)]
    }),
    quest('segredo_sinal', {
      title: 'Motorista especialista',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['sinal'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'O sinal vermelho existe por um motivo. Ou não?'],
      tasks: [adv('create:red_signal')],
      rewards: [xp(150)]
    }),
    quest('segredo_atropelo', {
      title: 'Atropelamento',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['trem'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'Monstro parado nos trilhos não tem vez.'],
      tasks: [adv('create:train_roadkill')],
      rewards: [xp(150)]
    })
  ]
}
