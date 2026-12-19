import { adv, check, item, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Os addons do Create: energia elétrica (Crafts and Additions), experiência e encantamento (Enchantment Industry),
// peças extras (Connected) e a cozinha automática (Central Kitchen).
export default {
  key: 'create_addons',
  group: 'tecnologia',
  title: 'Create: energia e magia',
  subtitle: 'Crafts and Additions, Enchantment Industry, Connected, Central Kitchen',
  icon: 'createaddition:alternator',
  autofocus: 'intro',
  // um link também desenha a linha da missão original: o fabricador fica entre as três trilhas que saem dele
  pos: {
    intro: [-3, 3.75],
    // energia
    connected: [2.25, -1.5],
    'create/revestimento': [0, 0],
    laminador: [2.25, 0],
    alternador: [4.5, 0],
    motor_eletrico: [6.75, -0.75],
    acumulador: [6.75, 0.75],
    tesla: [8.25, 0.75],
    'create_latao/fabricador': [2.25, 1.5],
    // cozinha
    'create_latao/braco': [6.75, 2.25],
    'overworld/comida': [6.75, 3.75],
    central_kitchen: [9, 3],
    // experiência
    'create_latao/rodas_moer': [0, 6],
    pepitas_xp: [2.25, 6],
    segredo_banho: [4.5, 3],
    escotilha: [4.5, 4.5],
    mo: [4.5, 6],
    'create_latao/queimador': [2.25, 7.5],
    encantador: [4.5, 7.5],
    'create_latao/latao': [2.25, 9],
    impressora: [4.5, 9]
  },
  quests: [
    quest('intro', {
      title: 'Além da rotação',
      icon: 'createaddition:electric_motor',
      kind: 'intro',
      desc: [
        'Quatro addons esticam o Create:',
        '&7-&r &6Crafts and Additions&r: transforma rotação em energia elétrica (FE) e de volta;',
        '&7-&r &6Enchantment Industry&r: experiência líquida, encantamento e cópia de livros por máquina;',
        '&7-&r &6Create: Connected&r: caixas de transmissão, embreagens, baterias e blocos imitadores;',
        '&7-&r &6Central Kitchen&r: as máquinas do Create cozinham as receitas do Farmer\'s Delight.',
        '',
        'A maioria precisa de latão: faça antes o capítulo &6Create: latão e trens&r.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* Crafts and Additions */
    link('create/revestimento'),
    link('create_latao/fabricador'),
    quest('laminador', {
      title: 'Laminador',
      subtitle: 'Crafts and Additions',
      icon: 'createaddition:rolling_mill',
      deps: ['create/revestimento'],
      desc: ['O &6Laminador&r transforma lingotes em hastes e chapas em fios. Os fios de cobre enrolados num carretel ligam os conectores.'],
      tasks: [item('createaddition:rolling_mill')],
      rewards: [xp(100)]
    }),
    quest('alternador', {
      title: 'Alternador',
      icon: 'createaddition:alternator',
      kind: 'marco',
      deps: ['laminador', 'create_latao/fabricador'],
      desc: [
        'O &6Alternador&r (montado no Fabricador Mecânico) gira com a rede do Create e gera &6energia elétrica (FE)&r. Ligue-o aos &6Conectores&r com o carretel de fio de cobre para levar a energia até as máquinas.',
        '',
        'FE é a energia comum dos mods: as máquinas do &6Ad Astra&r também aceitam.'
      ],
      tasks: [item('createaddition:alternator')],
      rewards: [levels(5)]
    }),
    quest('motor_eletrico', {
      title: 'Motor Elétrico',
      icon: 'createaddition:electric_motor',
      deps: ['alternador'],
      desc: ['O caminho contrário: o &6Motor Elétrico&r consome FE e gira a rede do Create. Dá para gerar energia num lugar e usar a força longe dali.'],
      tasks: [item('createaddition:electric_motor')],
      rewards: [xp(200)]
    }),
    quest('acumulador', {
      title: 'Acumulador',
      icon: 'createaddition:modular_accumulator',
      deps: ['alternador'],
      desc: ['O &6Acumulador Modular&r guarda energia. Encoste vários para formar um banco maior.'],
      tasks: [item('createaddition:modular_accumulator')],
      rewards: [xp(200)]
    }),
    quest('tesla', {
      title: 'Bobina de Tesla',
      icon: 'createaddition:tesla_coil',
      optional: true,
      deps: ['acumulador'],
      desc: ['Com energia, a &6Bobina de Tesla&r carrega itens que passam embaixo dela (por exemplo, ouro vira electrum) e recarrega o que tem bateria.'],
      tasks: [item('createaddition:tesla_coil')],
      rewards: [xp(200)]
    }),

    /* Enchantment Industry */
    link('create_latao/rodas_moer'),
    link('create_latao/queimador'),
    link('create_latao/latao'),
    quest('pepitas_xp', {
      title: 'Pepitas de Experiência',
      subtitle: 'Enchantment Industry',
      icon: 'create:experience_nugget',
      deps: ['create_latao/rodas_moer'],
      desc: [
        'Triturar minério nas Rodas de Moer solta &6Pepitas de Experiência&r. Nove viram um &6Bloco de Experiência&r, a base das máquinas deste addon.',
        '',
        'Parecido com o &6XP Tome&r: experiência guardada fora da barra.'
      ],
      tasks: [adv('create_enchantment_industry:experienced_engineer')],
      rewards: [xp(200)]
    }),
    quest('escotilha', {
      title: 'Escotilha de Experiência',
      icon: 'create_enchantment_industry:experience_hatch',
      deps: ['pepitas_xp'],
      desc: ['Guarde a sua experiência na &6Escotilha&r como fluido, num tanque, e tire de volta quando quiser.'],
      tasks: [adv('create_enchantment_industry:spirit_taking')],
      rewards: [xp(200)]
    }),
    quest('mo', {
      title: 'Mó Mecânica',
      icon: 'create_enchantment_industry:mechanical_grindstone',
      deps: ['pepitas_xp'],
      desc: ['A &6Mó Mecânica&r tira os encantamentos dos itens que passam por ela e devolve experiência líquida. Destino certo para o equipamento encantado ruim que sai dos baús.'],
      tasks: [adv('create_enchantment_industry:gone_with_the_foil')],
      rewards: [xp(200)]
    }),
    quest('encantador', {
      title: 'Encantador Blaze',
      icon: 'create_enchantment_industry:blaze_enchanter',
      kind: 'marco',
      deps: ['pepitas_xp', 'create_latao/queimador'],
      desc: [
        'Queimador de Blaze + mesa de encantamento, na mesa de ferraria. Alimentado com experiência líquida, o &6Encantador Blaze&r encanta itens sozinho, com o encantamento que você escolher num &6Template de Encantamento&r.',
        '',
        'O &6Forjador Blaze&r (queimador + bigorna) junta itens e aplica templates.'
      ],
      tasks: [adv('create_enchantment_industry:blazing_enchantment')],
      rewards: [levels(5)]
    }),
    quest('impressora', {
      title: 'Impressora',
      icon: 'create_enchantment_industry:printer',
      deps: ['pepitas_xp', 'create_latao/latao'],
      desc: ['A &6Impressora&r copia livros escritos e, com experiência líquida, &6livros encantados&r. Um bom livro vira vários.'],
      tasks: [adv('create_enchantment_industry:copiable_mystery')],
      rewards: [levels(5)]
    }),

    /* Connected */
    quest('connected', {
      title: 'Peças extras',
      subtitle: 'Create: Connected',
      icon: 'create_connected:kinetic_battery',
      optional: true,
      deps: ['create/revestimento'],
      desc: [
        'O &6Create: Connected&r traz caixas de transmissão de latão, embreagens, freios, a &6Bateria Cinética&r (guarda rotação para depois) e mais formatos de &6blocos imitadores&r, que copiam a aparência de qualquer bloco.',
        '',
        'Carregue uma Bateria Cinética até o fim.'
      ],
      tasks: [adv('create_connected:kinetic_battery')],
      rewards: [xp(200)]
    }),

    /* Central Kitchen */
    link('overworld/comida'),
    link('create_latao/braco'),
    quest('central_kitchen', {
      title: 'Cozinha automática',
      subtitle: 'Create: Central Kitchen',
      icon: 'farmersdelight:cooking_pot',
      optional: true,
      deps: ['overworld/comida', 'create_latao/braco'],
      desc: [
        'Com o &6Central Kitchen&r, o Create automatiza a cozinha do Farmer\'s Delight:',
        '&7-&r o &6Braço Mecânico&r põe ingredientes na Tábua, no fogão e na frigideira, leva tigelas para a Panela e tira os pratos prontos; a &6Empacotadora&r manda os ingredientes para a Panela;',
        '&7-&r um &6Implantador&r com faca (ou a &6Serra Mecânica&r) corta na Tábua;',
        '&7-&r o &6Queimador de Blaze&r serve de fogão e cozinha mais rápido quanto mais quente;',
        '&7-&r o braço serve porções de banquetes e fatias de tortas.',
        '',
        'O &6Ponder&r (&e[W]&r) da Panela e da Tábua mostra cada montagem.'
      ],
      tasks: [check()],
      rewards: [levels(3)]
    }),

    quest('segredo_banho', {
      title: 'Uma "experiência" de banho',
      icon: 'minecraft:amethyst_shard',
      secret: true,
      optional: true,
      deps: ['escotilha'],
      desc: ['&dUm segredo do mod.&r Você achou a pista:', '', 'Experiência líquida também vaza de cano quebrado.'],
      tasks: [adv('create_enchantment_industry:a_shower_experience')],
      rewards: [xp(150)]
    })
  ]
}
