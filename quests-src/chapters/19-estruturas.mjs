import { adv, check, levels, link, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'
import { dpFind } from '../lib/refs.mjs'
import { faixa } from '../lib/faixas.mjs'

// Atlas dos mods de estrutura. O que já tem quest em outro capítulo aparece por link; aqui ficam só as que faltavam.
// Posições à mão: uma faixa por região (Overworld, mar, Nether, End), com as quests à direita do link de que dependem.
const G = 1.5 // passo da grade
const at = (col, row) => ({ x: col * G, y: row * G })

export default (ctx) => {
  const outpost = dpFind(ctx, 'minecraft:pillager')
  return {
    key: 'estruturas',
    group: 'aventura',
    title: 'Estruturas do mundo',
    subtitle: 'O atlas da exploração',
    icon: 'explorerscompass:explorerscompass',
    autofocus: 'intro',
    images: [
      ...faixa('Overworld', { color: '#6BCB5B', rows: [0, 2], cols: [0, 4], hover: 'Vilas, minas, templos e masmorras do Overworld.' }),
      ...faixa('Mar', { color: '#4FA3E0', rows: [3], cols: [0, 4], hover: 'Cidades e vilas do fundo do mar.' }),
      ...faixa('Nether', { color: '#FF7043', rows: [4, 5], cols: [0, 4], hover: 'Fortalezas, bastiões e as estruturas do Moog\'s Nether.' }),
      ...faixa('End', { color: '#B48CFF', rows: [6.5], cols: [0, 4], hover: 'Cidades do End e as estruturas do Moog\'s End.' })
    ],
    quests: [
      quest('intro', {
        title: 'O que há por aí',
        icon: 'minecraft:filled_map',
        kind: 'intro',
        x: -2,
        y: -2,
        desc: [
          'Quase toda estrutura do vanilla foi trocada por uma versão maior e mais perigosa (YUNG\'s, Towns and Towers, Hopo, Moog\'s, Luki\'s), e o &6Tectonic&r refez o relevo: montanhas altas, cânions e ilhas. Até as pontes de rio e as ilhas do End ganharam versões novas.',
          '',
          'A &6Bússola do Explorador&r acha qualquer estrutura desta página: clique com o botão direito &b[LT]&r, escolha na lista e siga a agulha.',
          '',
          'As quests com seta moram em outros capítulos; aqui elas aparecem para você ver o mapa inteiro.'
        ],
        tasks: [check()],
        rewards: [xp(50)]
      }),

      /* Overworld */
      link('overworld/bussola_explorador', at(0, 0)),
      link('overworld/vila', at(1, 0)),
      quest('vilas', {
        title: 'Vilas de todo canto',
        subtitle: 'Towns and Towers',
        icon: 'minecraft:bell',
        deps: ['overworld/vila'],
        ...at(2, 0),
        desc: ['As vilas mudam com o bioma: há vilas ibéricas, mediterrâneas, nórdicas, tudor, rústicas e muitas outras. Entre em qualquer uma.'],
        tasks: [structure('#minecraft:village')],
        rewards: [xp(100)]
      }),
      quest('vila_bruxas', {
        title: 'Vila das bruxas',
        subtitle: 'Villages and Pillages',
        icon: 'minecraft:cauldron',
        optional: true,
        ...at(3, 0),
        desc: ['Uma vila inteira de bruxas, escondida nos pântanos. Cuidado com as poções.'],
        tasks: [structure('villagesandpillages:village_witch')],
        rewards: [xp(200)]
      }),
      ...(outpost ? [link(outpost, at(4, 0))] : []),

      quest('mina', {
        title: 'Minas abandonadas',
        subtitle: "YUNG's Better Mineshafts",
        icon: 'minecraft:rail',
        ...at(0, 1),
        desc: ['As minas abandonadas ganharam variantes de cada bioma (gelo, deserto, selva, cogumelos, cavernas exuberantes), com trilhos, pontes, baús e minério à vista. As teias de aranha da Bússola do Explorador saem daqui.'],
        tasks: [structure('#bettermineshafts:better_mineshafts')],
        rewards: [xp(100)]
      }),
      link('overworld/calabouco', at(1, 1)),
      quest('calaboucos', {
        title: 'Todos os calabouços',
        subtitle: "YUNG's Better Dungeons",
        icon: 'minecraft:spawner',
        optional: true,
        deps: ['overworld/calabouco'],
        ...at(2, 1),
        desc: ['Além da sala de monstros, há a catacumba de esqueletos, o ninho de aranhas e o calabouço de zumbis, maiores e com mais saque. Visite os quatro.'],
        tasks: [adv('betterdungeons:all_dungeons')],
        rewards: [levels(5)]
      }),
      quest('templo_selva', {
        title: 'Templo da Selva',
        subtitle: "YUNG's Better Jungle Temples",
        icon: 'minecraft:mossy_cobblestone',
        ...at(3, 1),
        desc: ['Maior, com quebra-cabeças e armadilhas. Olhe onde pisa.'],
        tasks: [structure('betterjungletemples:jungle_temple')],
        rewards: [xp(200)]
      }),
      quest('cabana_bruxa', {
        title: 'Cabana da Bruxa',
        subtitle: "YUNG's Better Witch Huts",
        icon: 'minecraft:brewing_stand',
        ...at(4, 1),
        desc: ['A cabana do pântano ficou maior e mais sinistra.'],
        tasks: [structure('betterwitchhuts:witch_hut')],
        rewards: [xp(100)]
      }),

      link('overworld/templo_deserto', at(0, 2)),
      quest('farao', {
        title: 'Sono eterno',
        icon: 'minecraft:chiseled_sandstone',
        optional: true,
        deps: ['overworld/templo_deserto'],
        ...at(1, 2),
        desc: ['No fundo do Templo do Deserto dorme o &6Faraó&r. Desarme as armadilhas, chegue à câmara dele e derrote-o para livrar o templo da maldição.'],
        tasks: [adv('betterdeserttemples:temple_clear')],
        rewards: [levels(5)]
      }),
      link('overworld/trial', at(2, 2)),
      quest('portal_arruinado', {
        title: 'Portal arruinado',
        subtitle: 'Hopo Better Ruined Portals',
        icon: 'minecraft:crying_obsidian',
        optional: true,
        ...at(3, 2),
        desc: ['Restos de portais do Nether, agora em cavernas, pântanos e nas profundezas. Os baús têm ouro.', '', 'Lembre: o portal do Nether só acende depois dos chefes do &6Portal do Nether&r.'],
        tasks: [adv('hopo:minecraft/adventure/locate_portal_ruined')],
        rewards: [xp(100)]
      }),
      link('nether/stronghold', at(4, 2)),

      /* Mar */
      link('oceanos/cidade_submersa', at(0, 3)),
      link('oceanos/vila_mar', at(1, 3)),

      /* Nether */
      link('nether/fortaleza', at(0, 4.5)),
      link('nether/bastiao', at(1, 4.5)),
      link('nether/mns', at(2, 4.5)),
      quest('mns_arena', {
        title: 'Arena do Nether',
        subtitle: "Moog's Nether Structures",
        icon: 'minecraft:blackstone',
        optional: true,
        deps: ['nether/mns'],
        ...at(3, 4.5),
        desc: ['Pise numa das arenas do Nether: a pequena, a grande ou a do dragão.'],
        tasks: [adv('mns:arena')],
        rewards: [xp(200)]
      }),
      quest('tesouro_dragao', {
        title: 'Tesouro do dragão',
        icon: 'minecraft:gold_block',
        optional: true,
        deps: ['mns_arena'],
        ...at(4, 4),
        desc: ['A Arena do Dragão guarda um baú épico. Saqueie-o.'],
        tasks: [adv('mns:dragon_hoard')],
        rewards: [levels(5)]
      }),
      quest('mns_tour', {
        title: 'Turnê infernal',
        icon: 'minecraft:netherite_scrap',
        optional: true,
        deps: ['mns_arena'],
        ...at(4, 5),
        desc: ['Encontre uma arena, uma Torre Suspensa no teto de uma caverna, um esqueleto gigante, um marco dos fungos (Mansão ou Biblioteca Carmesim, Cidadela ou Torre Distorcida), a Torre do Nether, a Torre de Cobre e o Trem.'],
        tasks: [adv('mns:nether_tour')],
        rewards: [levels(10)]
      }),

      /* End */
      link('end/cidade', at(0, 6.5)),
      link('end/mes', at(1, 6.5)),
      link('end/mega_navio', at(2, 6.5)),
      quest('tesouro_navio', {
        title: 'Tesouro do Mega Navio',
        icon: 'minecraft:chest',
        optional: true,
        deps: ['end/mega_navio'],
        ...at(3, 6.5),
        desc: ['Ache o baú do tesouro de um Mega Navio e saqueie-o.'],
        tasks: [adv('mes:ship_treasure')],
        rewards: [xp(200)]
      }),
      quest('mes_tour', {
        title: 'De ponta a ponta',
        icon: 'minecraft:purpur_block',
        optional: true,
        deps: ['end/mes'],
        ...at(4, 6.5),
        desc: ['Encontre todos os marcos do Moog\'s End: o Pátio de Enderkeep, a Cidadela Fantasma, o Arco Místico, um Mega Navio, Enderskog (o bosque mais raro do End), o Starlight Voyager e o Jardim Mítico.'],
        tasks: [adv('mes:all_landmarks')],
        rewards: [levels(10)]
      })
    ]
  }
}
