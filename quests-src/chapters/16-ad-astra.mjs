import { adv, check, give, item, levels, link, quest, structure, xp, image } from '../../tools/lib/quests/dsl.mjs'

// Ad Astra: energia e aço no Overworld, depois um planeta por nível de foguete. Venus pede o traje de netherita.
export default {
  key: 'ad_astra',
  group: 'tecnologia',
  cena: 'espaco',
  title: 'Ad Astra',
  subtitle: 'Foguetes, trajes e planetas',
  icon: 'ad_astra:tier_1_rocket',
  // cada planeta aparece atrás da missão de chegar nele (texturas do céu do Ad Astra)
  images: [
    image('ad_astra:textures/environment/moon.png', { near: 'lua', w: 1.5, h: 1.5, alpha: 150 }),
    image('ad_astra:textures/environment/mars.png', { near: 'marte', w: 1.5, h: 1.5, alpha: 150 }),
    image('ad_astra:textures/environment/venus.png', { near: 'venus', w: 1.5, h: 1.5, alpha: 150 }),
    image('ad_astra:textures/environment/mercury.png', { near: 'mercurio', w: 1.5, h: 1.5, alpha: 150 }),
    image('ad_astra:textures/environment/glacio.png', { near: 'glacio', w: 1.5, h: 1.5, alpha: 150 })
  ],
  autofocus: 'intro',
  // da Terra à Lua na fileira de cima; de Marte a Glacio, voltando para a esquerda, na de baixo
  pos: {
    intro: [-2.25, 0],
    'overworld/ferro': [0, 0],
    'create_addons/alternador': [0, 1.5],
    gerador: [1.5, 0],
    compressor: [3, -0.75],
    petroleo: [3, 0.75],
    aco: [4.5, -0.75],
    nasa: [6, -2.25],
    foguete1: [7.5, -2.25],
    traje: [6, -0.75],
    combustivel: [6, 0.75],
    lua: [9, -0.75],
    queijo: [10.5, -2.25],
    desh: [10.5, -0.75],
    solar: [12, -1.5],
    base_lua: [12, 0],
    foguete2: [10.5, 1.5],
    marte: [10.5, 3.75],
    ostrum: [8.25, 3.75],
    cryo: [8.25, 5.25],
    'nether/chegada': [7.5, 2.25],
    traje_netherita: [5.25, 2.25],
    mercurio: [5.25, 3.75],
    foguete3: [5.25, 5.25],
    venus: [3, 3.75],
    jetpack: [1.5, 2.25],
    calorita: [1.5, 3.75],
    foguete4: [0, 3.75],
    glacio: [-2.25, 3.75]
  },
  quests: [
    quest('intro', {
      title: 'Rumo às estrelas',
      icon: 'ad_astra:space_helmet',
      kind: 'intro',
      desc: [
        'O &6Ad Astra&r leva você para o espaço: a Lua, Marte, Vênus, Mercúrio e Glacio, num outro sistema solar. Cada nível de foguete abre um destino novo, e cada destino traz o metal do foguete seguinte.',
        '',
        'O caminho: energia, compressor e aço; a &6Bancada da NASA&r; combustível de petróleo; traje espacial com oxigênio; e o primeiro foguete.',
        '',
        '&cNo espaço não há ar.&r Sem o traje cheio de oxigênio, você sufoca.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* Overworld */
    link('overworld/ferro'),
    quest('gerador', {
      title: 'Gerador a carvão',
      icon: 'ad_astra:coal_generator',
      deps: ['overworld/ferro'],
      desc: [
        'As máquinas do Ad Astra funcionam com energia (FE). O &6Gerador a Carvão&r é o jeito mais simples: carvão dentro, energia fora. Leve a energia até as máquinas com &6Cabos de Aço&r.',
        '',
        'Já tem o Create? O &6Alternador&r do Crafts and Additions também gera FE para estas máquinas.'
      ],
      tasks: [adv('ad_astra:carbon_footprint')],
      rewards: [xp(100), give('minecraft:coal', 16)]
    }),
    link('create_addons/alternador'),
    quest('compressor', {
      title: 'Compressor',
      icon: 'ad_astra:compressor',
      deps: ['gerador'],
      desc: ['O &6Compressor&r prensa lingotes em chapas. A Prensa Mecânica do Create faz o mesmo com as chapas de aço e de desh.'],
      tasks: [adv('ad_astra:under_pressure')],
      rewards: [xp(100)]
    }),
    quest('aco', {
      title: 'Aço',
      icon: 'ad_astra:steel_ingot',
      deps: ['compressor'],
      desc: ['O &6Alto-forno Etriônico&r, ligado na energia, liga ferro e carvão em &6Lingote de Aço&r. Aço é o metal do primeiro foguete e do primeiro traje.'],
      tasks: [adv('ad_astra:smart_blasting')],
      rewards: [xp(200)]
    }),
    quest('nasa', {
      title: 'Bancada da NASA',
      icon: 'ad_astra:nasa_workbench',
      kind: 'marco',
      deps: ['aco'],
      desc: ['Os foguetes são montados na &6Bancada da NASA&r: ponta, tanques, motor, aletas e o corpo de blocos do metal do nível. O JEI mostra cada foguete.'],
      tasks: [adv('ad_astra:rocket_science')],
      rewards: [levels(3)]
    }),
    quest('petroleo', {
      title: 'Petróleo',
      icon: 'ad_astra:oil_bucket',
      deps: ['gerador'],
      desc: [
        'Os &6poços de petróleo&r ficam no fundo dos oceanos. Encha um balde.',
        '',
        'A &6Refinaria de Combustível&r, com energia, transforma o petróleo em &6Combustível de foguete&r.'
      ],
      tasks: [adv('ad_astra:ocean_cleanup')],
      rewards: [xp(200)]
    }),
    quest('combustivel', {
      title: 'Combustível',
      icon: 'ad_astra:fuel_bucket',
      deps: ['petroleo', 'aco'],
      desc: ['Refine o petróleo. O foguete se abastece pelo balde ou por canos. Leve combustível extra: a volta também gasta.'],
      tasks: [item('ad_astra:fuel_bucket')],
      rewards: [xp(200)]
    }),
    quest('traje', {
      title: 'Traje espacial',
      icon: 'ad_astra:space_suit',
      deps: ['aco'],
      desc: [
        'Capacete, traje, calças e botas espaciais, todos de aço. O traje guarda oxigênio, e o &6Carregador de Oxigênio&r (com energia e água) o enche.',
        '',
        'A &6TI-69&r mostra oxigênio, temperatura e gravidade de onde você está.'
      ],
      tasks: [adv('ad_astra:astronaut')],
      rewards: [levels(3)]
    }),
    quest('foguete1', {
      title: 'Foguete Nível 1',
      icon: 'ad_astra:tier_1_rocket',
      kind: 'marco',
      deps: ['nasa'],
      desc: [
        'Coloque o foguete na &6Plataforma de Lançamento&r, abasteça, sente-se e aperte &e[Espaço]&r &b[A]&r para decolar. Lá em cima, escolha o destino.',
        '',
        'O nível 1 vai até a &6Lua&r.'
      ],
      tasks: [adv('ad_astra:tier_1_rocket')],
      rewards: [levels(5)]
    }),

    /* Lua */
    quest('lua', {
      title: 'Um pequeno passo',
      icon: 'ad_astra:moon_sand',
      kind: 'marco',
      deps: ['foguete1', 'traje', 'combustivel'],
      desc: ['Pouse na &6Lua&r. A gravidade é baixa e não há ar. O minério de &6desh&r de lá leva ao foguete seguinte.'],
      tasks: [adv('ad_astra:moon')],
      rewards: [levels(10)]
    }),
    quest('desh', {
      title: 'Desh',
      icon: 'ad_astra:desh_ingot',
      deps: ['lua'],
      desc: ['Minere e funda o &6desh&r da Lua. Ele faz o foguete nível 2, o rover e as máquinas de oxigênio.'],
      tasks: [item('ad_astra:desh_ingot')],
      rewards: [xp(200)]
    }),
    quest('queijo', {
      title: 'Queijo lunar',
      icon: 'ad_astra:cheese',
      optional: true,
      deps: ['lua'],
      desc: ['Dizem que a Lua é feita de queijo. Explore as estruturas de lá e descubra.'],
      tasks: [adv('ad_astra:moon_cheese')],
      rewards: [xp(100)]
    }),
    quest('base_lua', {
      title: 'Respire fundo',
      icon: 'ad_astra:oxygen_distributor',
      optional: true,
      deps: ['desh'],
      desc: ['O &6Distribuidor de Oxigênio&r enche um ambiente fechado de ar: uma base na Lua onde dá para tirar o capacete. O &6Normalizador de Gravidade&r acerta a gravidade.'],
      tasks: [adv('ad_astra:oxygen_distributor')],
      rewards: [levels(3)]
    }),
    quest('solar', {
      title: 'Energia limpa',
      icon: 'ad_astra:solar_panel',
      optional: true,
      deps: ['desh'],
      desc: ['O &6Painel Solar&r gera energia de dia, sem combustível: bom para uma base longe de casa.'],
      tasks: [adv('ad_astra:solar_panel')],
      rewards: [xp(200)]
    }),

    /* Marte */
    quest('foguete2', {
      title: 'Foguete Nível 2',
      icon: 'ad_astra:tier_2_rocket',
      deps: ['desh'],
      desc: ['Corpo de blocos de desh, tanques e motor de desh. Vai até &6Marte&r.'],
      tasks: [adv('ad_astra:tier_2_rocket')],
      rewards: [levels(5)]
    }),
    quest('marte', {
      title: 'O marciano',
      icon: 'ad_astra:mars_sand',
      kind: 'marco',
      deps: ['foguete2'],
      desc: ['Pouse em &6Marte&r. O minério de &6ostrum&r de lá faz o foguete nível 3 e o traje de netherita.'],
      tasks: [adv('ad_astra:mars')],
      rewards: [levels(10)]
    }),
    quest('ostrum', {
      title: 'Ostrum',
      icon: 'ad_astra:ostrum_ingot',
      deps: ['marte'],
      desc: ['Minere e funda o &6ostrum&r de Marte.'],
      tasks: [item('ad_astra:ostrum_ingot')],
      rewards: [xp(200)]
    }),
    quest('cryo', {
      title: 'Combustível criogênico',
      icon: 'ad_astra:cryo_fuel_bucket',
      optional: true,
      deps: ['ostrum'],
      desc: ['O &6Congelador Criogênico&r faz &6Combustível Criogênico&r a partir de gelo: rende três vezes mais que o combustível comum.'],
      tasks: [adv('ad_astra:cryo_fuel')],
      rewards: [levels(3)]
    }),

    /* calor */
    link('nether/chegada'),
    quest('traje_netherita', {
      title: 'Traje de netherita',
      icon: 'ad_astra:netherite_space_suit',
      kind: 'marco',
      deps: ['ostrum', 'nether/chegada'],
      desc: [
        'Vênus e Mercúrio queimam: o traje comum não aguenta. O &6Traje Espacial de Netherita&r (ostrum, peças de netherita do Nether e tanques maiores) protege do calor extremo.'
      ],
      tasks: [adv('ad_astra:doom_slayer')],
      rewards: [levels(5)]
    }),
    quest('foguete3', {
      title: 'Foguete Nível 3',
      icon: 'ad_astra:tier_3_rocket',
      deps: ['ostrum'],
      desc: ['Corpo de blocos de ostrum. Vai até &6Vênus&r e &6Mercúrio&r.'],
      tasks: [adv('ad_astra:tier_3_rocket')],
      rewards: [levels(5)]
    }),
    quest('venus', {
      title: 'Venusiano',
      icon: 'ad_astra:venus_sand',
      kind: 'marco',
      deps: ['foguete3', 'traje_netherita'],
      desc: ['Pouse em &6Vênus&r, com o traje de netherita. A chuva é ácida e o calor é extremo. O minério de &6calorita&r de lá leva ao último foguete.'],
      tasks: [adv('ad_astra:venus')],
      rewards: [levels(10)]
    }),
    quest('mercurio', {
      title: 'Bronzeado e tanto',
      icon: 'ad_astra:mercury_stone',
      optional: true,
      deps: ['foguete3', 'traje_netherita'],
      desc: ['Pouse em &6Mercúrio&r, o planeta mais perto do Sol.'],
      tasks: [adv('ad_astra:mercury')],
      rewards: [levels(5)]
    }),
    quest('calorita', {
      title: 'Calorita',
      icon: 'ad_astra:calorite_ingot',
      deps: ['venus'],
      desc: ['Minere e funda a &6calorita&r de Vênus.'],
      tasks: [item('ad_astra:calorite_ingot')],
      rewards: [xp(200)]
    }),
    quest('foguete4', {
      title: 'Foguete Nível 4',
      icon: 'ad_astra:tier_4_rocket',
      deps: ['calorita'],
      desc: ['Corpo de blocos de calorita: o único que sai do sistema solar.'],
      tasks: [adv('ad_astra:tier_4_rocket')],
      rewards: [levels(5)]
    }),
    quest('glacio', {
      title: 'Interestelar',
      icon: 'ad_astra:glacio_stone',
      kind: 'final',
      deps: ['foguete4'],
      desc: ['Chegue a &6Glacio&r, um planeta gelado em outro sistema solar. O fim da corrida espacial.'],
      tasks: [adv('ad_astra:interstellar')],
      rewards: [levels(15)]
    }),
    quest('jetpack', {
      title: 'Homem-foguete',
      icon: 'ad_astra:jet_suit',
      optional: true,
      deps: ['calorita', 'traje_netherita'],
      desc: [
        'O &6Traje a Jato&r (calorita sobre o traje de netherita) voa. &e[J]&r liga e desliga o voo.',
        '',
        'No controle, a tecla começa sem botão: ligue em &eOpções > Controlify > Controles&r.'
      ],
      tasks: [adv('ad_astra:rocket_man')],
      rewards: [levels(10)]
    })
  ]
}
