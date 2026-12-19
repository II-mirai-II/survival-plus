import { adv, check, kill, levels, link, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'
import { boss, bossKey } from '../lib/refs.mjs'

// O mar inteiro: Hybrid Aquatic (criaturas, mergulho, dois chefes próprios), as estruturas submersas e o caminho
// até os chefes do mar que o Dynamic Portals pede.
export default (ctx) => ({
  key: 'oceanos',
  group: 'aventura',
  cena: 'oceano',
  title: 'Oceanos',
  subtitle: 'Mergulho, tubarões e os chefes do mar',
  icon: 'hybrid_aquatic:diving_helmet',
  autofocus: 'intro',
  pos: {
    // preparo, uma trilha por linha
    intro: [-3, 3],
    raiz: [0, 3],
    peso: [2.25, 0],
    roupa: [4.5, 0],
    roupa_melhorada: [6.75, 0],
    'create/mergulho': [6.75, -1.5],
    bastao: [2.25, 1.5],
    enxofre: [4.5, 1.5],
    anzol: [2.25, 3],
    anzol_sinistro: [4.5, 3],
    karkinos: [6.75, 3],
    concha_sinistra: [2.25, 4.5],
    fera_conchas: [4.5, 4.5],
    argonauta: [6.75, 5.25],
    tubarao: [2.25, 6],
    tridente: [4.5, 6],
    // chefes
    [bossKey(ctx, 'minecraft:elder_guardian', 'guardiao_anciao')]: [9, 0],
    [bossKey(ctx, 'block_factorys_bosses:kraken', 'bosses_rise/nerakyss')]: [9, 1.5],
    [bossKey(ctx, 'cataclysm:the_leviathan', 'cataclysm/leviata')]: [9, 5.25],
    'alem_do_end/scylla': [9, 6.75],
    mar_dominado: [11.25, 3.75]
  },
  explorar: { y: 8.25, quests: ['perola', 'coral', 'cidade_submersa', 'vila_mar', 'baleia', 'cozinha/mar'] },
  quests: [
    quest('intro', {
      title: 'O mar mudou',
      icon: 'minecraft:heart_of_the_sea',
      kind: 'intro',
      desc: [
        'O &6Hybrid Aquatic&r enche o mar de vida: mais de cem peixes, caranguejos, águas-vivas, lulas gigantes e &ctubarões que caçam você&r. Águas-vivas queimam, e no fundo do mar a luz acaba.',
        '',
        'Este capítulo prepara o mergulho e leva até os chefes do mar, inclusive os dois que o &6Dynamic Portals&r pede: o Guardião-Mestre (Nether) e o Kraken (End).',
        '',
        'Olhe para uma criatura e o &6Jade&r mostra o nome dela; no JEI, &e[U]&r num item mostra para que ele serve.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('raiz', {
      title: 'Debaixo das ondas',
      subtitle: 'Hybrid Aquatic',
      icon: 'hybrid_aquatic:moon_jellyfish_hat',
      desc: ['Mergulhe e veja o mar novo: recifes, águas fundas, rios e manguezais têm criaturas diferentes.'],
      tasks: [adv('hybrid_aquatic:root')],
      rewards: [xp(50)]
    }),

    /* mergulho */
    quest('peso', {
      title: 'Peso de mergulho',
      icon: 'hybrid_aquatic:diving_weight',
      deps: ['raiz'],
      desc: ['O &6Peso de Mergulho&r faz afundar rápido. É também a peça que leva à roupa de mergulho.'],
      tasks: [adv('hybrid_aquatic:diving_weight')],
      rewards: [xp(100)]
    }),
    quest('roupa', {
      title: 'Roupa de mergulho',
      icon: 'hybrid_aquatic:diving_suit',
      kind: 'marco',
      deps: ['peso'],
      desc: [
        'Capacete, roupa, calças e botas de mergulho: respire e enxergue melhor debaixo d\'água, e ande no fundo.',
        '',
        'O Create tem outro caminho (capacete de cobre e mochila-tanque). Os dois servem.'
      ],
      tasks: [adv('hybrid_aquatic:diving_suit')],
      rewards: [levels(3)]
    }),
    link('create/mergulho'),
    quest('roupa_melhorada', {
      title: 'Mais fundo',
      icon: 'hybrid_aquatic:reinforced_diving_helmet',
      optional: true,
      deps: ['roupa'],
      desc: ['O &6Molde de Melhoria de Mergulho&r aparece em baús e caixotes do mar. Com ele, a roupa fica reforçada (mais proteção) ou luminosa (brilha no escuro do fundo).'],
      tasks: [adv('hybrid_aquatic:diving_upgrade')],
      rewards: [xp(200)]
    }),
    quest('bastao', {
      title: 'Bastão Luminoso',
      icon: 'hybrid_aquatic:glowstick',
      deps: ['raiz'],
      desc: ['Tocha não acende debaixo d\'água; o &6Bastão Luminoso&r, sim. Leve uma pilha para o fundo.'],
      tasks: [adv('hybrid_aquatic:glowstick')],
      rewards: [xp(100)]
    }),
    quest('enxofre', {
      title: 'Cavernas de enxofre',
      icon: 'hybrid_aquatic:sulfur',
      optional: true,
      deps: ['bastao'],
      desc: ['As &6Cavernas Sulfúricas&r têm &6Enxofre&r. Ele faz a &6Carga de Profundidade&r, que explode debaixo d\'água.'],
      tasks: [adv('hybrid_aquatic:sulfur')],
      rewards: [xp(200)]
    }),

    /* pesca e coleta */
    quest('anzol', {
      title: 'Anzóis',
      icon: 'hybrid_aquatic:barbed_hook',
      deps: ['raiz'],
      desc: ['Os anzóis vão na outra mão enquanto você pesca: um pesca mais rápido de dia, outro à noite, outro aumenta a chance de tesouro.'],
      tasks: [adv('hybrid_aquatic:hook')],
      rewards: [xp(100)]
    }),
    quest('perola', {
      title: 'Pérola',
      icon: 'hybrid_aquatic:pearl',
      optional: true,
      deps: ['raiz'],
      desc: ['Os &6Moluscos Gigantes&r do fundo do mar guardam pérolas. Às vezes, uma pérola negra.'],
      tasks: [adv('hybrid_aquatic:pearl')],
      rewards: [xp(200)]
    }),
    quest('coral', {
      title: 'Ferramentas de coral',
      icon: 'hybrid_aquatic:coral_pickaxe',
      optional: true,
      deps: ['raiz'],
      desc: ['Tosquie um &6Caranguejo Decorador&r para tirar pedaços de coral. Ferramentas de coral se consertam sozinhas debaixo d\'água; as de concha de náutilo cavam mais rápido lá.'],
      tasks: [adv('hybrid_aquatic:coral_tools')],
      rewards: [xp(200)]
    }),
    quest('tubarao', {
      title: 'Vamos precisar de um barco maior',
      icon: 'hybrid_aquatic:great_white_shark_plushie',
      deps: ['raiz'],
      desc: ['Derrote um tubarão. Eles atacam quem está na água: não mergulhe sem armadura.'],
      tasks: [adv('hybrid_aquatic:bigger_boat')],
      rewards: [levels(3)]
    }),
    quest('tridente', {
      title: 'Tridente',
      icon: 'minecraft:trident',
      optional: true,
      deps: ['tubarao'],
      desc: ['Afogados de tridente deixam a arma de vez em quando. Com &6Canalização&r, chama raios na tempestade; com &6Correnteza&r, você voa na chuva.'],
      tasks: [adv('hybrid_aquatic:trident')],
      rewards: [levels(3)]
    }),

    /* chefes do Hybrid Aquatic */
    quest('anzol_sinistro', {
      title: 'Gancho Sinistro',
      icon: 'hybrid_aquatic:ominous_hook',
      deps: ['anzol'],
      desc: [
        'Junte uma garra de cada um dos nove caranguejos e faça o &6Gancho Sinistro&r. Ele não pesca peixe: ele chama o &6Karkinos&r.',
        '',
        '&6Onde estão os caranguejos:&r',
        '&7-&r praias de areia: de Coco, Fantasma e Dungeness;',
        '&7-&r praias de pedra: Aratu-Vermelho;',
        '&7-&r mangues e pântanos: Chora-maré e Flor;',
        '&7-&r selvas e rios tropicais: Vampiro;',
        '&7-&r mares frios e temperados: Caranguejo-Aranha;',
        '&7-&r fossas dos oceanos frios e gelados: Yeti.',
        '',
        '&7Dica:&r às vezes a pesca traz um &6Crab Pot&r. Ponha no chão e quebre com machado: dentro vêm garras de qualquer tipo.'
      ],
      tasks: [adv('hybrid_aquatic:ominous_hook')],
      rewards: [xp(200)]
    }),
    quest('karkinos', {
      title: 'Karkinos',
      icon: 'hybrid_aquatic:karkinos_claw',
      kind: 'chefe',
      deps: ['anzol_sinistro'],
      desc: ['Um caranguejo gigante e blindado. Vá com armadura boa, comida e poções; a garra dele é o troféu.'],
      tasks: [adv('hybrid_aquatic:kill_karkinos')],
      rewards: [levels(10)]
    }),
    quest('concha_sinistra', {
      title: 'Concha Sinistra',
      icon: 'hybrid_aquatic:ominous_conch',
      deps: ['raiz'],
      desc: ['O &6Caranguejo Ermitão&r troca conchas: dê as certas a ele e ganhe a &6Concha Sinistra&r. Assoprada, ela chama a &6Fera das Conchas&r.'],
      tasks: [adv('hybrid_aquatic:ominous_conch')],
      rewards: [xp(200)]
    }),
    quest('fera_conchas', {
      title: 'Fera das Conchas',
      icon: 'minecraft:nautilus_shell',
      kind: 'chefe',
      deps: ['concha_sinistra'],
      desc: ['Ela atira de longe e aguenta muito. Escudo e poções de cura ajudam. Ela deixa uma concha de náutilo enorme.'],
      tasks: [adv('hybrid_aquatic:shell_beast')],
      rewards: [levels(10)]
    }),
    quest('argonauta', {
      title: 'Argonauta',
      icon: 'hybrid_aquatic:argonaut',
      optional: true,
      deps: ['fera_conchas'],
      desc: ['Com a concha enorme da Fera, construa o &6Argonauta&r: um barco com nadadeiras, baú, barril e fornalha a bordo.'],
      tasks: [adv('hybrid_aquatic:argonaut')],
      rewards: [levels(5)]
    }),

    /* estruturas do mar */
    quest('cidade_submersa', {
      title: 'Cidade submersa',
      subtitle: 'Hopo Better Underwater Ruins',
      icon: 'minecraft:prismarine_bricks',
      optional: true,
      deps: ['raiz'],
      desc: ['As ruínas submersas do pack são maiores: de pequenas ruínas a uma cidade inteira no fundo do mar, com baús.'],
      tasks: [adv('hopo:minecraft/adventure/locate_underwater_city')],
      rewards: [xp(200)]
    }),
    quest('vila_mar', {
      title: 'Vila do mar',
      subtitle: 'Tidal Towns',
      icon: 'minecraft:oak_boat',
      optional: true,
      deps: ['raiz'],
      desc: ['Vilas no meio do oceano, com aldeões. Um bom ponto de apoio para explorar o mar.'],
      tasks: [structure('joshie:village_ocean')],
      rewards: [xp(200)]
    }),
    quest('baleia', {
      title: 'Carcaça de baleia',
      icon: 'minecraft:bone_block',
      optional: true,
      deps: ['raiz'],
      desc: ['O esqueleto de uma baleia no fundo do mar, cheio de vida em volta.'],
      tasks: [structure('hybrid_aquatic:whale_fall')],
      rewards: [xp(100)]
    }),

    /* chefes do mar: link para a missão do DP ou para a do capítulo do mod */
    boss(
      ctx,
      'minecraft:elder_guardian',
      quest('guardiao_anciao', {
        title: 'Guardião-Mestre',
        icon: 'minecraft:elder_guardian_spawn_egg',
        kind: 'chefe',
        desc: ['O chefe dos Monumentos Oceânicos.'],
        tasks: [kill('minecraft:elder_guardian')],
        rewards: [levels(5)]
      })
    ),
    boss(
      ctx,
      'block_factorys_bosses:kraken',
      link('bosses_rise/nerakyss')
    ),
    boss(
      ctx,
      'cataclysm:the_leviathan',
      link('cataclysm/leviata')
    ),
    link('alem_do_end/scylla'),
    quest('mar_dominado', {
      title: 'Senhor dos mares',
      icon: 'minecraft:conduit',
      kind: 'marco',
      optional: true,
      deps: [
        'karkinos',
        'fera_conchas',
        bossKey(ctx, 'minecraft:elder_guardian', 'guardiao_anciao'),
        bossKey(ctx, 'block_factorys_bosses:kraken', 'bosses_rise/nerakyss'),
        bossKey(ctx, 'cataclysm:the_leviathan', 'cataclysm/leviata'),
        'alem_do_end/scylla'
      ],
      desc: [
        'Derrote todos os chefes do mar: Karkinos, Fera das Conchas, Guardião-Mestre, Kraken, Leviatã e Scylla.',
        '',
        'Marque quando todos estiverem derrotados. Para comemorar, um &6Conduíte&r dá respiração e visão debaixo d\'água em volta dele.'
      ],
      tasks: [check()],
      rewards: [levels(15)]
    }),
    link('cozinha/mar')
  ]
})
