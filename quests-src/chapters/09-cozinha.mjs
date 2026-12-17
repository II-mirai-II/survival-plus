import { adv, check, give, item, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'
import { dpQuest } from '../lib/refs.mjs'

// Farmer's Delight e os três addons (mar, Nether e End): cada prato novo puxa o jogador para uma dimensão.
export default (ctx) => {
  const elder = dpQuest(ctx, 'minecraft:elder_guardian')
  return {
    key: 'cozinha',
    group: 'casa',
    title: 'Cozinha',
    subtitle: "Farmer's Delight e os pratos de cada dimensão",
    icon: 'farmersdelight:cooking_pot',
    fundo: { texture: 'minecraft:block/oak_planks', alpha: 32 },
    autofocus: 'intro',
    quests: [
      quest('intro', {
        title: 'Comer bem',
        icon: 'farmersdelight:tomato',
        kind: 'intro',
        desc: [
          'O &6Farmer\'s Delight&r troca o pão e a carne assada por refeições de verdade. Os pratos da Panela enchem mais e dão efeitos como &6Nutrição&r e &6Conforto&r, que seguram a fome nas viagens longas e nas lutas contra chefes.',
          '',
          'Cada dimensão tem a sua cozinha: o mar (&6Ocean\'s Delight&r), o Nether (&6My Nether\'s Delight&r) e o End (&6Ender\'s Delight&r). As missões delas aparecem quando você chegar lá.',
          '',
          'Não sabe de onde vem um ingrediente? Passe o mouse em cima e aperte &e[R]&r (receita) ou &e[U]&r (usos) no JEI.'
        ],
        tasks: [check()],
        rewards: [xp(50)]
      }),

      /* faca e tábua */
      quest('faca', {
        title: 'A faca',
        icon: 'farmersdelight:iron_knife',
        desc: [
          'A &6Faca&r é a ferramenta da cozinha. Com ela na mão, animais deixam cortes extras (presunto de porcos e hoglins, por exemplo), e capim, trigo e arroz cortados viram &6Palha&r.',
          '',
          'A faca de pederneira sai no começo do jogo; as de metal duram mais.'
        ],
        tasks: [adv('farmersdelight:main/craft_knife')],
        rewards: [xp(50)]
      }),
      quest('tabua', {
        title: 'Tábua de corte',
        icon: 'farmersdelight:cutting_board',
        deps: ['faca'],
        desc: [
          'Coloque um ingrediente na &6Tábua de corte&r e clique nela com a ferramenta certa: faca para comida, machado para madeira, picareta para pedra.',
          '',
          'É assim que carne vira fatia, peixe vira filé e repolho vira folhas.'
        ],
        tasks: [adv('farmersdelight:main/use_cutting_board')],
        rewards: [xp(100)]
      }),
      quest('faca_netherita', {
        title: 'Faca de netherita',
        icon: 'farmersdelight:netherite_knife',
        optional: true,
        deps: ['tabua'],
        desc: ['Gaste um lingote de netherita para melhorar a faca de diamante na mesa de ferraria. A netherita vem do Nether (capítulo &6Era do Nether&r).'],
        tasks: [adv('farmersdelight:main/obtain_netherite_knife')],
        rewards: [levels(5)]
      }),

      /* lavoura */
      quest('palha', {
        title: 'Palha',
        icon: 'farmersdelight:straw',
        deps: ['faca'],
        desc: ['Corte capim, trigo ou arroz com a faca. A &6Palha&r vira fardo, corda e, principalmente, composto.'],
        tasks: [adv('farmersdelight:main/harvest_straw')],
        rewards: [xp(50)]
      }),
      quest('composto', {
        title: 'Composto orgânico',
        icon: 'farmersdelight:organic_compost',
        deps: ['palha'],
        desc: ['Coloque o &6Composto orgânico&r no chão. Com o tempo ele vira &6Solo rico&r; perto de água, luz e cogumelos, vira mais rápido.'],
        tasks: [adv('farmersdelight:main/place_organic_compost')],
        rewards: [xp(50)]
      }),
      quest('solo_rico', {
        title: 'Solo rico',
        icon: 'farmersdelight:rich_soil',
        deps: ['composto'],
        desc: [
          'Plantações no &6Solo rico&r (arado com enxada) crescem mais rápido. Cogumelos plantados nele viram &6Colônias&r, que dão vários cogumelos de uma vez.',
          '',
          'Junto com a chuva (as plantas crescem mais rápido nela) e o botão direito que colhe e replanta, a fazenda quase se cuida sozinha.'
        ],
        tasks: [adv('farmersdelight:main/get_rich_soil')],
        rewards: [levels(3)]
      }),
      quest('hortas', {
        title: 'Hortas silvestres',
        icon: 'farmersdelight:wild_cabbages',
        desc: [
          '&6Repolho, tomate, cebola e arroz&r nascem soltos pelo mundo, cada um no seu clima: repolho e cebola em planícies e praias, tomate em savanas e desertos, arroz em pântanos e rios.',
          '',
          'Quebre a horta silvestre para pegar a semente. Os baús das vilas também costumam ter.'
        ],
        tasks: [adv('farmersdelight:main/get_fd_seed')],
        rewards: [xp(100)]
      }),
      quest('arroz', {
        title: 'Arroz',
        icon: 'farmersdelight:rice',
        deps: ['hortas'],
        desc: ['O arroz só cresce numa poça de água rasa (um bloco de fundo). Ele é a base de vários pratos da Panela.'],
        tasks: [adv('farmersdelight:main/plant_rice')],
        rewards: [xp(50)]
      }),
      quest('tomate', {
        title: 'Tomate na corda',
        icon: 'farmersdelight:rope',
        deps: ['hortas'],
        desc: ['Pendure uma &6Corda&r em cima do pé de tomate: ele sobe por ela e dá mais frutos.', '', 'Tomate podre também serve: jogue num invasor e veja.'],
        tasks: [adv('farmersdelight:main/harvest_ropelogged_tomato')],
        rewards: [xp(50)]
      }),

      /* cozinhar */
      link('overworld/comida'),
      quest('frigideira', {
        title: 'Frigideira',
        icon: 'farmersdelight:skillet',
        desc: ['A &6Frigideira&r cozinha em qualquer lugar perto de uma fonte de calor, e ainda serve de arma. Agachado, dá para colocá-la no chão como bloco.'],
        tasks: [adv('farmersdelight:main/use_skillet')],
        rewards: [xp(50)]
      }),
      quest('nutritivo', {
        title: 'Refeição completa',
        icon: 'farmersdelight:beef_stew',
        deps: ['overworld/comida'],
        desc: [
          'Coma um prato da &6Panela&r: ensopado, sopa, massa ou arroz. Eles dão &6Nutrição&r, que segura a fome por um bom tempo.',
          '',
          'Antes de uma luta de chefe, leve uma pilha deles.'
        ],
        tasks: [adv('farmersdelight:main/eat_nourishing_food')],
        rewards: [xp(100), give('farmersdelight:rice', 4)]
      }),
      quest('banquete', {
        title: 'Banquete',
        icon: 'farmersdelight:roast_chicken_block',
        deps: ['nutritivo'],
        desc: ['Alguns pratos são grandes demais para uma pessoa: coloque-os na mesa e sirva cada porção numa tigela. Bom para quando a party se reúne antes de uma expedição.'],
        tasks: [adv('farmersdelight:main/place_feast')],
        rewards: [levels(3)]
      }),
      quest('mestre_cuca', {
        title: 'Mestre-cuca',
        icon: 'farmersdelight:honey_glazed_ham_block',
        kind: 'marco',
        optional: true,
        deps: ['banquete'],
        desc: ['Coma uma porção de cada refeição do Farmer\'s Delight. A conquista do próprio mod mostra o que falta (&e[L]&r fecha o livro; as conquistas ficam no menu de pausa).'],
        tasks: [adv('farmersdelight:main/master_chef')],
        rewards: [levels(10)]
      }),

      /* outras cozinhas */
      quest('mar', {
        title: 'Frutos do mar',
        subtitle: "Ocean's Delight",
        icon: 'oceansdelight:squid_rings',
        optional: true,
        deps: ['tabua'],
        desc: [
          'Com a faca na mão, lulas deixam &6Tentáculos&r, e guardiões deixam o corpo inteiro, que a Tábua corta em cauda. Baiacu cortado vira fatias de &6Fugu&r.',
          '',
          'Faça qualquer um dos pratos do mar do &6Ocean\'s Delight&r. Lula fica fácil em qualquer oceano; os guardiões, nos Monumentos Oceânicos.'
        ],
        tasks: [item('oceansdelight:squid_rings', { title: 'Anéis de lula (ou outro prato do mar)' })],
        rewards: [xp(100)]
      }),
      quest('guardiao_anciao', {
        title: 'Um peixe grande',
        subtitle: "Ocean's Delight",
        icon: 'oceansdelight:elder_guardian_roll',
        optional: true,
        deps: elder ? [elder, 'tabua'] : ['tabua'],
        desc: [
          'Derrote o &6Guardião Ancião&r com a faca na mão: ele deixa um pedaço inteiro, que a Tábua de corte divide em nove fatias.',
          '',
          elder ? 'Ele é um dos requisitos do &6Portal do Nether&r: dá para resolver os dois de uma vez.' : 'Ele vive no centro dos Monumentos Oceânicos.'
        ],
        tasks: [item('oceansdelight:elder_guardian_slice')],
        rewards: [levels(3)]
      }),
      quest('nether', {
        title: 'Cozinha do Nether',
        subtitle: "My Nether's Delight",
        icon: 'mynethersdelight:hoglin_loin',
        optional: true,
        deps: ['nether/chegada', 'faca'],
        desc: [
          'No Nether, a faca tira &6Lombo de Hoglin&r dos hoglins e fatias dos striders. Lá também nasce a &6Pimenta-bala&r, e o &6Composto de Leteos&r faz o papel do composto orgânico.',
          '',
          'Os pratos picantes e os hambúrgueres do Nether estão no JEI: procure &e@mynethersdelight&r.'
        ],
        tasks: [item('mynethersdelight:hoglin_loin')],
        rewards: [xp(200)]
      }),
      quest('end', {
        title: 'Cozinha do End',
        subtitle: "Ender's Delight",
        icon: 'endersdelight:chorus_stew',
        optional: true,
        deps: ['end/chegada', 'overworld/comida'],
        desc: [
          'Fruta do coro, shulkers e endermites viram comida no &6Ender\'s Delight&r. Faça um &6Ensopado de Coro&r na Panela.',
          '',
          'O &6Fogão de pedra do End&r leva sopro do dragão: guarde um frasco quando enfrentar o Dragão.'
        ],
        tasks: [item('endersdelight:chorus_stew', { title: 'Ensopado de Coro' })],
        rewards: [xp(200)]
      }),
      link('create_addons/central_kitchen')
    ]
  }
}
