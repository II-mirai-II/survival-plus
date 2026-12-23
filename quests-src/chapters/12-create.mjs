import { adv, check, item, give, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Create, primeira metade: rotação, processamento, esteiras, engenhocas e fluidos. Tudo dá para fazer no Overworld;
// o latão (e o resto) precisa do Queimador de Blaze, que mora no capítulo seguinte.
export default {
  key: 'create',
  group: 'tecnologia',
  title: 'Create: andesito e cobre',
  subtitle: 'Máquinas movidas a rotação',
  icon: 'create:cogwheel',
  autofocus: 'intro',
  layout: { dx: 0.6 },
  quests: [
    quest('intro', {
      title: 'Engenharia sem eletricidade',
      icon: 'create:wrench',
      kind: 'intro',
      desc: [
        'No &6Create&r as máquinas giram. Uma fonte (roda d\'água, moinho de vento, motor a vapor) cria rotação, eixos e engrenagens levam essa rotação adiante, e cada máquina consome um pouco da &6força&r (o "stress") que a fonte aguenta.',
        '',
        '&6Ponder:&r com o mouse em cima de qualquer item do Create, segure &e[W]&r para ver uma animação que explica como ele funciona. É o melhor manual do mod. No controle, essa tecla começa sem botão: ligue em &eOpções > Controlify > Controles&r.',
        '',
        'Este capítulo cobre o que dá para fazer no Overworld. O latão, os trens e a logística ficam em &6Create: latão e trens&r, que começa no Nether.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* começo */
    link('overworld/ferro'),
    quest('liga', {
      title: 'Liga de Andesito',
      icon: 'create:andesite_alloy',
      kind: 'marco',
      deps: ['overworld/ferro'],
      desc: [
        'Andesito com pepita de ferro (ou de zinco) vira &6Liga de Andesito&r, o material de quase todas as peças básicas: eixos, engrenagens, máquinas.',
        '',
        'O &6minério de zinco&r do Create aparece no subsolo, do fundo do mundo até Y=70. Guarde: ele vira latão mais tarde.'
      ],
      tasks: [adv('create:andesite_alloy')],
      rewards: [xp(100), give('minecraft:andesite', 16)]
    }),
    quest('revestimento', {
      title: 'Revestimento de Andesito',
      icon: 'create:andesite_casing',
      deps: ['liga'],
      desc: ['Clique com a liga em madeira descascada: vira &6Revestimento de Andesito&r, a carcaça das máquinas básicas (caixa de transmissão, ventilador, prensa).'],
      tasks: [adv('create:andesite_casing')],
      rewards: [xp(100)]
    }),

    /* força */
    quest('roda_dagua', {
      title: 'Roda d\'água',
      icon: 'create:water_wheel',
      deps: ['liga'],
      desc: ['A fonte mais simples: água corrente passando pela &6Roda d\'água&r faz ela girar. Coloque várias no mesmo eixo para somar força.'],
      tasks: [adv('create:water_wheel')],
      rewards: [xp(100)]
    }),
    quest('moinho', {
      title: 'Moinho de vento',
      icon: 'create:windmill_bearing',
      deps: ['roda_dagua'],
      desc: [
        'Um &6Rolamento de Moinho&r com velas (ou blocos de lã) colados na frente vira um moinho. Clique no rolamento para ligar.',
        '',
        'Quanto mais velas, mais força. Funciona em qualquer lugar, sem água.'
      ],
      tasks: [adv('create:windmill')],
      rewards: [xp(100)]
    }),
    quest('marchas', {
      title: 'Mudança de marcha',
      icon: 'create:large_cogwheel',
      deps: ['moinho'],
      desc: [
        'Engrenagem grande ligada a uma pequena dobra a velocidade (ou corta pela metade, no outro sentido). Mais rápido = máquina trabalha mais rápido, mas gasta mais força.',
        '',
        'Os &6Óculos de Engenheiro&r mostram a velocidade e a força de cada peça.'
      ],
      tasks: [adv('create:shifting_gears')],
      rewards: [xp(100)]
    }),
    quest('oculos', {
      title: 'Óculos e chave',
      icon: 'create:goggles',
      optional: true,
      deps: ['marchas'],
      desc: [
        'Com os &6Óculos de Engenheiro&r na cabeça, olhar para uma máquina mostra a força que ela usa e a que a rede aguenta. A &6Chave-inglesa&r gira peças e as desmonta (agachado).',
        '',
        'O &6Tensômetro&r mostra a força da rede inteira: se a rede passar do limite, tudo para.'
      ],
      tasks: [adv('create:stressometer')],
      rewards: [xp(200)]
    }),

    /* processamento */
    quest('moedor', {
      title: 'Moedor',
      icon: 'create:millstone',
      deps: ['revestimento'],
      desc: ['O &6Moedor&r mói o que cai nele: trigo vira farinha, flores viram corante, cascalho vira sílex, osso vira farinha de osso. Para dobrar minério, o caminho são as &6Rodas de Moer&r, no próximo capítulo.'],
      tasks: [adv('create:millstone')],
      rewards: [xp(100)]
    }),
    quest('prensa', {
      title: 'Prensa Mecânica',
      icon: 'create:mechanical_press',
      deps: ['revestimento'],
      desc: [
        'A &6Prensa&r amassa lingotes em chapas: ferro, cobre, ouro, latão. Muita receita do Create pede chapa.',
        '',
        'Ela também faz as chapas de aço e de desh do &6Ad Astra&r, no lugar do compressor de lá.'
      ],
      tasks: [adv('create:mechanical_press')],
      rewards: [xp(200)]
    }),
    quest('ventilador', {
      title: 'Ventilador Revestido',
      icon: 'create:encased_fan',
      deps: ['prensa'],
      desc: ['O &6Ventilador&r empurra (ou puxa) entidades e itens. Na frente dele, um bloco muda o vento: água lava, fogo defuma, lava derrete, fogo de alma assombra.'],
      tasks: [adv('create:encased_fan')],
      rewards: [xp(100)]
    }),
    quest('processamento', {
      title: 'Lavar, defumar, derreter',
      icon: 'minecraft:soul_campfire',
      deps: ['ventilador'],
      desc: [
        'Jogue itens no vento do ventilador:',
        '&7-&r com &6água&r: cascalho vira sílex e pepitas, minério triturado vira pepitas de metal;',
        '&7-&r com &6fogo&r: comida assa;',
        '&7-&r com &6lava&r: minério e areia derretem como na fornalha;',
        '&7-&r com &6fogo de alma&r: alguns itens mudam de forma (veja no JEI).'
      ],
      tasks: [adv('create:fan_processing')],
      rewards: [xp(200)]
    }),
    quest('serra', {
      title: 'Serra Mecânica',
      icon: 'create:mechanical_saw',
      deps: ['processamento'],
      desc: ['Virada para cima, a &6Serra&r processa o que passa por ela: tora vira tábuas (mais que na bancada) e madeira vira peças. Virada para o lado, corta árvores.'],
      tasks: [adv('create:saw_processing')],
      rewards: [xp(100)]
    }),
    quest('compactacao', {
      title: 'Prensa e Bacia',
      icon: 'create:basin',
      deps: ['serra'],
      desc: ['A prensa em cima de uma &6Bacia&r compacta itens: blocos de metal, chapas e outras receitas de "compactar" do JEI.'],
      tasks: [adv('create:compacting')],
      rewards: [xp(100)]
    }),
    quest('misturador', {
      title: 'Batedeira Mecânica',
      icon: 'create:mechanical_mixer',
      kind: 'marco',
      deps: ['compactacao'],
      desc: [
        'A &6Batedeira&r em cima da bacia mistura ingredientes: massa, concreto, ligas. Com fogo embaixo da bacia ela faz as receitas &6aquecidas&r.',
        '',
        'O &6latão&r é a receita aquecida mais importante, e o calor forte vem do &6Queimador de Blaze&r: próximo capítulo.'
      ],
      tasks: [adv('create:mechanical_mixer')],
      rewards: [levels(5)]
    }),

    /* esteiras */
    quest('pedra_metal', {
      title: 'Cobre e zinco sem minerar',
      subtitle: 'Receitas do servidor',
      icon: 'create:asurine',
      optional: true,
      deps: ['misturador'],
      desc: [
        'O &6Misturador&r faz as duas pedras que dão metal, com 3 bolas de argila e 1 sílex:',
        '&7-&r com &bágua&r (um quarto de balde): &6Asurina&r, que os trituradores transformam em &6zinco&r;',
        '&7-&r com &6lava&r (um vigésimo de balde): &6Veridium&r, que vira &6cobre&r.',
        '',
        'Argila e sílex saem de máquinas (cascalho lavado, por exemplo), então dá para montar uma fábrica que nunca para. As receitas estão no JEI (&e[R]&r).'
      ],
      tasks: [item('create:asurine')],
      rewards: [xp(200)]
    }),
    quest('esteira', {
      title: 'Esteira Mecânica',
      icon: 'create:belt_connector',
      deps: ['revestimento'],
      desc: ['Clique em dois eixos com a &6Esteira&r para ligá-los. Ela carrega itens (e você) e leva força de um eixo ao outro. Máquinas em cima da esteira processam o que passa.'],
      tasks: [adv('create:belt')],
      rewards: [xp(100)]
    }),
    quest('funil', {
      title: 'Funil e calha',
      icon: 'create:andesite_funnel',
      deps: ['esteira'],
      desc: ['O &6Funil&r tira e põe itens em baús e na esteira; a &6Calha&r leva itens para baixo (e, com ventilador, para cima). Juntos, formam a linha de produção.'],
      tasks: [adv('create:chute')],
      rewards: [xp(100)]
    }),

    /* engenhocas */
    quest('cola', {
      title: 'Supercola',
      icon: 'create:super_glue',
      deps: ['revestimento'],
      desc: ['Blocos colados com &6Supercola&r se movem juntos: ponha num pistão mecânico, num rolamento ou num carrinho e vira uma &6engenhoca&r que anda, gira ou sobe.'],
      tasks: [adv('create:super_glue')],
      rewards: [xp(100)]
    }),
    quest('engenhoca', {
      title: 'Movimento com propósito',
      icon: 'create:mechanical_drill',
      deps: ['cola'],
      desc: ['Brocas, serras, coletores e arados numa engenhoca trabalham enquanto ela se move: túneis automáticos, fazendas que se colhem sozinhas, desmatamento.'],
      tasks: [adv('create:contraption_actors')],
      rewards: [levels(3)]
    }),

    /* cobre e fluidos */
    quest('cobre', {
      title: 'Revestimento de Cobre',
      icon: 'create:copper_casing',
      deps: ['revestimento'],
      desc: ['Cobre em madeira descascada vira &6Revestimento de Cobre&r, à prova d\'água: a base das máquinas de fluidos.'],
      tasks: [adv('create:copper_casing')],
      rewards: [xp(100)]
    }),
    quest('bomba', {
      title: 'Canos e bomba',
      icon: 'create:mechanical_pump',
      deps: ['cobre'],
      desc: ['A &6Bomba Mecânica&r empurra fluidos pelos canos, na direção da seta. Use a chave num cano para ver o que corre nele.'],
      tasks: [adv('create:mechanical_pump_0')],
      rewards: [xp(100)]
    }),
    quest('bica', {
      title: 'Bica e dreno',
      icon: 'create:spout',
      deps: ['bomba'],
      desc: ['A &6Bica&r enche garrafas, baldes e itens que passam embaixo dela; o &6Dreno de Item&r esvazia. Mel, chocolate, poções e lava em linha de produção.'],
      tasks: [adv('create:drain')],
      rewards: [xp(100)]
    }),
    quest('roldana', {
      title: 'Roldana de mangueira',
      icon: 'create:hose_pulley',
      optional: true,
      deps: ['bica'],
      desc: ['Desce uma mangueira num lago e drena (ou enche) o lago inteiro. Num lago de lava grande o bastante, a lava nunca acaba.'],
      tasks: [adv('create:hose_pulley')],
      rewards: [xp(200)]
    }),
    quest('motor_vapor', {
      title: 'A usina',
      icon: 'create:steam_engine',
      kind: 'marco',
      deps: ['bica'],
      desc: [
        'Um tanque de fluidos com água e calor embaixo vira &6caldeira&r; o &6Motor a Vapor&r encostado nele gira um eixo com muita força.',
        '',
        'Fogo, lava, magma ou fogueira embaixo do tanque dão o mínimo. Força de verdade vem do &6Queimador de Blaze&r alimentado, no capítulo seguinte.'
      ],
      tasks: [adv('create:steam_engine')],
      rewards: [levels(5)]
    }),
    quest('mochila_tanque', {
      title: 'Mochila-tanque',
      icon: 'create:copper_backtank',
      deps: ['cobre'],
      desc: ['A &6Mochila-tanque de Cobre&r guarda ar comprimido (encoste-a num eixo girando para encher). Com o &6Capacete de Mergulho&r, vira tanque de oxigênio.'],
      tasks: [adv('create:backtank')],
      rewards: [xp(200)]
    }),
    quest('mergulho', {
      title: 'Pronto para as profundezas',
      icon: 'create:copper_diving_helmet',
      optional: true,
      deps: ['mochila_tanque'],
      desc: [
        'Capacete de mergulho + mochila-tanque cheia: você respira debaixo d\'água enquanto houver ar. As botas de mergulho fazem afundar e andar no fundo.',
        '',
        'Útil para os chefes e as ruínas do capítulo &6Oceanos&r.'
      ],
      tasks: [adv('create:diving_suit')],
      rewards: [levels(3)]
    }),

    quest('segredo_manivela', {
      title: 'Sessão de Malhação',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['liga'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'Uma Manivela gira as máquinas no braço. Até onde vai o seu fôlego?'],
      tasks: [adv('create:hand_crank_000')],
      rewards: [xp(150)]
    }),
    quest('segredo_funis', {
      title: 'Nada supera o amor',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['funil'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'Dois funis numa esteira, um de frente para o outro...'],
      tasks: [adv('create:belt_funnel_kiss')],
      rewards: [xp(150)]
    }),
    quest('segredo_fluxos', {
      title: 'Não cruze os fluxos!',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['bomba'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'O que acontece quando dois fluidos diferentes se encontram no mesmo cano?'],
      tasks: [adv('create:cross_streams')],
      rewards: [xp(150)]
    }),
    quest('segredo_tensao', {
      title: 'Tensão máxima',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['oculos'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'O Tensômetro mede a carga da rede. Leve-o ao limite, sem passar dele.'],
      tasks: [adv('create:stressometer_maxed')],
      rewards: [xp(150)]
    })
  ]
}
