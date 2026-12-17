import { adv, check, item, kill, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'
import { boss, bossKey, dpFind } from '../lib/refs.mjs'
import { faixa } from '../lib/faixas.mjs'

// L_Ender's Cataclysm. Achar e invocar cada chefe já está nos capítulos de portal (aqui por link); este capítulo é o
// "depois": o saque de cada covil e o que ele vira. Uma faixa por covil: encontrar | chefe | saque | equipamento.
const G = 1.5
const at = (col, row) => ({ x: col * G, y: row * G })

export default (ctx) => {
  // chefe: link para a missão do DP ou, se ele saiu da config, uma missão própria no mesmo lugar
  const chefe = (target, key, title, task, pos, desc) =>
    boss(
      ctx,
      target,
      quest(key, { title, icon: `${target}_spawn_egg`, kind: 'chefe', ...pos, desc, tasks: [task], rewards: [levels(15)] }),
      { ...pos }
    )
  const covil = (target, pos) => {
    const f = dpFind(ctx, target)
    return f ? [link(f, pos)] : []
  }
  const k = (target, local) => bossKey(ctx, target, local)

  return {
    key: 'cataclysm',
    group: 'aventura',
    title: "L_Ender's Cataclysm",
    subtitle: 'Covis, saque e o arsenal dos chefes',
    icon: 'cataclysm:ignitium_ingot',
    autofocus: 'intro',
    images: [
      ...faixa('Prisão do Gelo', { color: '#7FD4FF', rows: [0, 1], cols: [0, 6], hover: 'Planícies nevadas. Aptrgangr nos andares e ruínas em volta; Maledictus no Túmulo Amaldiçoado, no fundo.' }),
      ...faixa('Pirâmide', { color: '#E8C170', rows: [2, 3], cols: [0, 6], hover: 'A Pirâmide Amaldiçoada, no deserto. Kobolediator nos andares de baixo; o Remanescente Ancestral na câmara do fundo.' }),
      ...faixa('Arena do Fogo', { color: '#FF7043', rows: [4], cols: [0, 6], hover: 'Ermos do Nether. Ignis vem com Cinzas Flamejantes no Altar de Fogo.' }),
      ...faixa('Forja das Almas', { color: '#C0563A', rows: [5], cols: [0, 6], hover: 'No Nether. A Monstruosidade de Netherita acorda quando você chega perto.' }),
      ...faixa('Fábrica Ancestral', { color: '#A8A8B8', rows: [6, 7], cols: [0, 6], hover: 'Subsolo do Overworld. O Harbinger liga com uma Estrela do Nether.' }),
      ...faixa('Cidade Abissal', { color: '#3FB5A8', rows: [8], cols: [0, 6], hover: 'Fundo dos oceanos profundos. O Leviatã vem com um Sacrifício Abissal no Altar do Abismo.' }),
      ...faixa('Acrópole', { color: '#6FA8DC', rows: [9], cols: [0, 6], hover: 'Cidade submersa nos oceanos quentes, onde mora a Scylla.' }),
      ...faixa('Cidadela (End)', { color: '#B48CFF', rows: [10], cols: [0, 6], hover: 'Ruínas nas terras altas do End, com o Guardião Ender.' })
    ],
    quests: [
      quest('intro', {
        title: 'O Cataclysm',
        icon: 'cataclysm:ignitium_ingot',
        kind: 'intro',
        x: -2,
        y: -2,
        desc: [
          'O mod de chefes mais pesado do pack: oito chefes com covil próprio, e cada um deixa um saque que vira arma ou armadura única.',
          '',
          'Os chefes que o Dynamic Portals pede aparecem aqui por link: é a mesma missão do capítulo do portal, com o caminho até o covil e como invocar. Este capítulo cuida do depois.',
          '',
          '&6Achar os covis:&r cada um tem um &6Olho&r do Cataclysm (receita com Olho do Ender, veja no JEI) que, jogado, voa na direção dele.',
          '',
          '&6Armaduras:&r &e[H]&r usa a habilidade do capacete, &e[J]&r a do peitoral e &e[X]&r a das botas. No controle, a do capacete está no &b[Radial]&r; as outras se ligam em &eOpções > Controlify > Controles&r.',
          '',
          '&6Armas:&r quase todas usam o botão direito &b[LT]&r. Segure &eShift&r sobre o item para ler o que ele faz.'
        ],
        tasks: [check()],
        rewards: [xp(50)]
      }),

      /* Prisão do Gelo: Aptrgangr e Maledictus */
      ...covil('cataclysm:aptrgangr', at(0, 0)),
      chefe('cataclysm:aptrgangr', 'aptrgangr', 'Aptrgangr', kill('cataclysm:aptrgangr'), at(1, 0), [
        'O minichefe dos draugr, na Prisão do Gelo (planícies nevadas).'
      ]),
      quest('aco_preto', {
        title: 'Aço Preto',
        icon: 'cataclysm:black_steel_ingot',
        ...at(2, 0),
        desc: [
          'Os draugr da Prisão do Gelo e o Aptrgangr deixam cair pepitas e lingotes de &6Aço Preto&r. Nove pepitas fazem um lingote.',
          '',
          'Ele entra no molde de Maldímio e nas armas do Maledictus.'
        ],
        tasks: [item('cataclysm:black_steel_ingot')],
        rewards: [xp(200)]
      }),
      quest('tarja', {
        title: 'Tarja de Aço Preto',
        icon: 'cataclysm:black_steel_targe',
        optional: true,
        deps: ['aco_preto'],
        ...at(3, 0),
        desc: ['Um escudo de aço preto: tábuas, pepitas e um lingote.'],
        tasks: [item('cataclysm:black_steel_targe')],
        rewards: [xp(100)]
      }),
      chefe('cataclysm:maledictus', 'maledictus', 'Maledictus', adv('cataclysm:kill_maledictus'), at(1, 1), [
        'O cavaleiro espectral do andar mais fundo da Prisão do Gelo.'
      ]),
      quest('maldimio', {
        title: 'Maldímio',
        icon: 'cataclysm:cursium_ingot',
        deps: [k('cataclysm:maledictus', 'maledictus')],
        ...at(2, 1),
        desc: ['O Maledictus deixa cair &6Lingotes de Maldímio&r.'],
        tasks: [item('cataclysm:cursium_ingot')],
        rewards: [levels(3)]
      }),
      quest('armadura_maldimio', {
        title: 'Armadura de Maldímio',
        icon: 'cataclysm:cursium_helmet',
        deps: ['maldimio', 'aco_preto'],
        ...at(3, 1),
        desc: [
          'Na mesa de ferraria: peça de netherita + lingote de maldímio + &6Molde de Maldímio&r (molde de netherita com ouro e aço preto).',
          '',
          '&6Capacete:&r &e[H]&r faz brilhar as criaturas atrás das paredes.',
          '&6Peitoral:&r ao morrer, você volta com 5 de vida e fica 5 segundos invencível (depois, 6 minutos sem esse efeito).',
          '&6Calças:&r chance de ignorar um ataque, maior contra projéteis.',
          '&6Botas:&r menos dano de queda, e &e[X]&r dá um passo para trás.'
        ],
        tasks: [item('cataclysm:cursium_helmet')],
        rewards: [levels(5)]
      }),
      quest('aniquilador', {
        title: 'O arsenal do Maledictus',
        icon: 'cataclysm:the_annihilator',
        optional: true,
        deps: ['maldimio', 'aco_preto'],
        ...at(4, 1),
        desc: [
          'Maldímio e aço preto fazem três armas:',
          '&6Aniquilador:&r com a outra mão vazia, carregue 2 segundos para um golpe em área.',
          '&6Renderizador de Almas:&r investida; agachado, invoca alabardas fantasmas.',
          '&6Arco Amaldiçoado:&r dispara três flechas fantasmas.'
        ],
        tasks: [item('cataclysm:the_annihilator')],
        rewards: [levels(3)]
      }),

      /* Pirâmide Amaldiçoada: Kobolediator e Remanescente Ancestral */
      ...covil('cataclysm:kobolediator', at(0, 2)),
      chefe('cataclysm:kobolediator', 'kobolediator', 'Kobolediator', kill('cataclysm:kobolediator'), at(1, 2), [
        'O gladiador dos cobóletos, nos andares de baixo da Pirâmide Amaldiçoada (deserto).'
      ]),
      quest('metal_ancestral', {
        title: 'Metal Ancestral',
        icon: 'cataclysm:ancient_metal_ingot',
        ...at(2, 2),
        desc: ['Os cobóletos e o Kobolediator deixam cair pepitas e lingotes de &6Metal Ancestral&r.'],
        tasks: [item('cataclysm:ancient_metal_ingot')],
        rewards: [xp(200)]
      }),
      quest('lanca', {
        title: 'Lança Ancestral',
        icon: 'cataclysm:ancient_spear',
        optional: true,
        deps: ['metal_ancestral'],
        ...at(3, 2),
        desc: ['Três lingotes de metal ancestral. Cada ataque dispara uma tempestade de areia.'],
        tasks: [item('cataclysm:ancient_spear')],
        rewards: [xp(200)]
      }),
      chefe('cataclysm:ancient_remnant', 'remanescente', 'Remanescente Ancestral', adv('cataclysm:kill_remnant'), at(1, 3), [
        'Dorme no fundo da Pirâmide Amaldiçoada. Escave com o pincel a areia suspeita da câmara dele.'
      ]),
      quest('tempestade', {
        title: 'Tempestade na garrafa',
        icon: 'cataclysm:sandstorm_in_a_bottle',
        deps: [k('cataclysm:ancient_remnant', 'remanescente')],
        ...at(2, 3),
        desc: [
          'O Remanescente deixa cair a &6Tempestade de Areia na Garrafa&r: o botão direito invoca duas tempestades que giram à sua volta.',
          '',
          'Na Bigorna de Fusão, com o Arco Amaldiçoado, ela vira a Fúria do Deserto.'
        ],
        tasks: [item('cataclysm:sandstorm_in_a_bottle')],
        rewards: [levels(3)]
      }),

      /* Arena do Fogo: Ignis */
      ...covil('cataclysm:ignis', at(0, 4)),
      quest('fantasma', {
        title: 'Cinzas para o altar',
        icon: 'cataclysm:burning_ashes',
        optional: true,
        ...at(1, 4),
        desc: ['Os Fantasmas Incendiados guardam a Arena do Fogo e deixam cair as &6Cinzas Flamejantes&r, que invocam o Ignis no Altar de Fogo.'],
        tasks: [adv('cataclysm:kill_revenant')],
        rewards: [xp(200)]
      }),
      chefe('cataclysm:ignis', 'ignis', 'Ignis', adv('cataclysm:kill_ignis'), at(2, 4), [
        'Invocado com Cinzas Flamejantes no Altar de Fogo da Arena do Fogo (Nether).'
      ]),
      quest('ignitio', {
        title: 'Ignítio',
        icon: 'cataclysm:ignitium_ingot',
        deps: [k('cataclysm:ignis', 'ignis')],
        ...at(3, 4),
        desc: ['O Ignis deixa cair &6Lingotes de Ignítio&r.'],
        tasks: [item('cataclysm:ignitium_ingot')],
        rewards: [levels(3)]
      }),
      quest('armadura_ignitio', {
        title: 'Armadura de Ignítio',
        icon: 'cataclysm:ignitium_helmet',
        deps: ['ignitio'],
        ...at(4, 4),
        desc: [
          'Na mesa de ferraria: peça de netherita + lingote de ignítio + &6Molde de Ignítio&r (molde de netherita com pó de blaze e tijolos do Nether).',
          '',
          '&6Capacete:&r &e[H]&r aplica a Marca Flamejante.',
          '&6Botas:&r andam sobre a lava.',
          '&6Peitoral:&r na Bigorna de Fusão, junta-se a um élitro.'
        ],
        tasks: [item('cataclysm:ignitium_helmet')],
        rewards: [levels(5)]
      }),
      quest('escudo_chamas', {
        title: 'Escudo das Chamas',
        icon: 'cataclysm:bulwark_of_the_flame',
        optional: true,
        deps: ['ignitio'],
        ...at(5, 4),
        desc: [
          'Escudo de ignítio. Agachado, segure e solte o &b[LT]&r para investir: quem estiver na frente leva dano, e quem bater numa parede fica atordoado.',
          '',
          'O ignítio também faz o &6Incinerador&r (espada de netherita: segure 3 segundos e solte um golpe de fogo) e a &6Luva Flamejante&r.'
        ],
        tasks: [item('cataclysm:bulwark_of_the_flame')],
        rewards: [levels(3)]
      }),

      /* Forja das Almas: Monstruosidade de Netherita */
      ...covil('cataclysm:netherite_monstrosity', at(0, 5)),
      chefe('cataclysm:netherite_monstrosity', 'monstruosidade', 'Monstruosidade de Netherita', adv('cataclysm:kill_monstrosity'), at(2, 5), [
        'Dorme na Forja das Almas, no Nether, e acorda quando você chega perto.'
      ]),
      quest('forja_infernal', {
        title: 'Forja Infernal',
        icon: 'cataclysm:infernal_forge',
        deps: [k('cataclysm:netherite_monstrosity', 'monstruosidade')],
        ...at(3, 5),
        desc: ['A Monstruosidade deixa cair a &6Forja Infernal&r, um martelo que também é picareta: o botão direito num bloco causa dano em área.'],
        tasks: [item('cataclysm:infernal_forge')],
        rewards: [levels(3)]
      }),
      quest('elmo_monstruoso', {
        title: 'Capacete da Monstruosidade',
        icon: 'cataclysm:monstrous_helm',
        optional: true,
        deps: [k('cataclysm:netherite_monstrosity', 'monstruosidade')],
        ...at(4, 5),
        desc: ['Capacete de netherita + Chifre da Monstruosidade, com o molde de netherita. Abaixo de meia vida, empurra quem está perto e dá defesa, resistência a repulsão e regeneração.'],
        tasks: [item('cataclysm:monstrous_helm')],
        rewards: [levels(3)]
      }),

      /* Fábrica Ancestral: Harbinger e a Bigorna de Fusão */
      ...covil('cataclysm:the_harbinger', at(0, 6)),
      chefe('cataclysm:the_harbinger', 'harbinger', 'Harbinger', adv('cataclysm:kill_harbinger'), at(2, 6), [
        'Desligado no fundo da Fábrica Ancestral. Uma Estrela do Nether o liga.'
      ]),
      quest('witherita', {
        title: 'Witherita',
        icon: 'cataclysm:witherite_ingot',
        deps: [k('cataclysm:the_harbinger', 'harbinger')],
        ...at(3, 6),
        desc: ['O Harbinger deixa cair um &6Bloco de Witherita&r. Desmonte-o em lingotes na bancada.'],
        tasks: [item('cataclysm:witherite_ingot')],
        rewards: [levels(3)]
      }),
      quest('bigorna', {
        title: 'Bigorna de Fusão Mecânica',
        icon: 'cataclysm:mechanical_fusion_anvil',
        kind: 'estacao',
        deps: ['witherita'],
        ...at(4, 6),
        desc: [
          'Witherita, blocos de redstone e uma bigorna. Ela funde duas peças do Cataclysm numa só: as receitas de fusão estão no JEI.',
          '',
          'Exemplos: Peitoral de Ignítio + Élitro, Forja Infernal + Núcleo do Vazio, Arco Amaldiçoado + Tempestade na Garrafa.'
        ],
        tasks: [item('cataclysm:mechanical_fusion_anvil')],
        rewards: [levels(5)]
      }),
      quest('arma_assalto', {
        title: 'Arma de Assalto de Wither',
        icon: 'cataclysm:wither_assault_shoulder_weapon',
        optional: true,
        deps: ['witherita'],
        ...at(5, 6),
        desc: [
          'Um lançador de ombro: o botão direito dispara mísseis wither; agachado, obuses.',
          '',
          'A witherita também faz a &6Metralhadora a Laser&r (recarrega com redstone do inventário) e o &6Triturador&r.'
        ],
        tasks: [item('cataclysm:wither_assault_shoulder_weapon')],
        rewards: [levels(3)]
      }),
      quest('peitoral_elitro', {
        title: 'Ignítio com asas',
        icon: 'cataclysm:ignitium_elytra_chestplate',
        optional: true,
        deps: ['bigorna', 'armadura_ignitio'],
        ...at(5, 7),
        desc: ['Na Bigorna de Fusão: Peitoral de Ignítio + Élitro. Armadura e voo na mesma peça.'],
        tasks: [item('cataclysm:ignitium_elytra_chestplate')],
        rewards: [levels(5)]
      }),
      quest('forja_vazio', {
        title: 'Forja do Vazio',
        icon: 'cataclysm:void_forge',
        optional: true,
        deps: ['bigorna', 'forja_infernal', 'nucleo_vazio'],
        ...at(6, 7),
        desc: ['Na Bigorna de Fusão: Forja Infernal + Núcleo do Vazio. O golpe no bloco passa a invocar runas do vazio em leque.'],
        tasks: [item('cataclysm:void_forge')],
        rewards: [levels(5)]
      }),

      /* Cidade Abissal: Leviatã */
      ...covil('cataclysm:the_leviathan', at(0, 8)),
      chefe('cataclysm:the_leviathan', 'leviata', 'Leviatã', adv('cataclysm:kill_leviathan'), at(2, 8), [
        'Invocado com um Sacrifício Abissal no Altar do Abismo da Cidade Abissal, no fundo dos oceanos profundos.'
      ]),
      quest('garras', {
        title: 'Garra das Marés',
        icon: 'cataclysm:tidal_claws',
        deps: [k('cataclysm:the_leviathan', 'leviata')],
        ...at(3, 8),
        desc: ['O Leviatã deixa cair a &6Garra das Marés&r: o botão direito lança um gancho que puxa você, e o ataque dispara um tentáculo.'],
        tasks: [item('cataclysm:tidal_claws')],
        rewards: [levels(3)]
      }),

      /* Acrópole: Scylla */
      link('alem_do_end/acropole', at(0, 9)),
      quest('clawdian', {
        title: 'Caranguejo da Acrópole',
        icon: 'cataclysm:chitin_claw',
        optional: true,
        ...at(1, 9),
        desc: ['Os Clawdians, caranguejos gigantes da Acrópole, deixam cair Garras de Quitina e &6Lágrimas&r.'],
        tasks: [adv('cataclysm:kill_clawdian')],
        rewards: [xp(200)]
      }),
      link('alem_do_end/scylla', { ...at(2, 9), size: 1.25 }),
      quest('astrape', {
        title: 'Armas da tempestade',
        icon: 'cataclysm:astrape',
        deps: ['alem_do_end/scylla'],
        ...at(3, 9),
        desc: [
          'A Scylla deixa cair a &6Essência da Tempestade&r. Com &6Lágrimas&r (dos monstros do mar do Cataclysm), ela vira:',
          '&6Astrape:&r o botão direito lança uma lança de raio.',
          '&6Ceraunus:&r arremesse a âncora; agachado, ondas em leque.'
        ],
        tasks: [item('cataclysm:astrape')],
        rewards: [levels(5)]
      }),

      /* Cidadela Arruinada (End): Guardião Ender */
      link('end/cidadela', at(0, 10)),
      quest('nucleo_vazio', {
        title: 'Núcleo do Vazio',
        icon: 'cataclysm:void_core',
        ...at(1, 10),
        desc: ['Os Golens Ender da Cidadela Arruinada deixam cair o &6Núcleo do Vazio&r: o botão direito faz runas do vazio brotarem do chão. Ele também entra em fusões.'],
        tasks: [item('cataclysm:void_core')],
        rewards: [levels(3)]
      }),
      link('end/guardiao_ender', { ...at(2, 10), size: 1.25 }),

      link('alem_do_end/todos_cataclysm', { ...at(7.75, 5), size: 1.5 })
    ]
  }
}
