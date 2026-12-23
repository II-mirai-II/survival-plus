import { check, give, item, levels, quest, xp } from '../../tools/lib/quests/dsl.mjs'
import { faixa } from '../lib/faixas.mjs'

// Relics: itens com habilidades, que só saem de baú. Uma faixa por região de onde cada uma aparece mais.
// As relíquias são opcionais (o baú decide); o capítulo pede a leitura e juntar algumas, quaisquer que sejam.
const G = 1.5
const at = (col, row) => ({ x: col * G, y: row * G })
const RELIQUIAS = []
const reliquia = (id, title, onde, col, row, desc) => {
  RELIQUIAS.push(id)
  return quest(id, {
    title,
    subtitle: onde,
    icon: `relics:${id}`,
    optional: true,
    ...at(col, row),
    desc,
    tasks: [item(`relics:${id}`)],
    rewards: [levels(2)]
  })
}
const ATIVA = 'Habilidade ativa: segure &e[X]&r, escolha com a roda do mouse e use com o &ebotão esquerdo&r.'

const relics = [
  /* Overworld */
  reliquia('leather_belt', 'Leather Belt', 'Cinto, baús do Overworld', 0, 1, ['Um cinto com lugar para mais amuletos. Quanto mais ele evolui, mais espaços de amuleto você ganha no Curios.']),
  reliquia('hunter_belt', 'Hunter Belt', 'Cinto, baús do Overworld', 1, 1, ['Mais espaços de amuleto e mais dano para os &6seus animais&r. Bom para quem anda com lobos.']),
  reliquia('roller_skates', 'Roller Skates', 'Pés, baús do Overworld', 2, 1, ['Patins: quanto mais tempo correndo sem parar, mais rápido. Tudo fica escorregadio, então freie antes do penhasco.']),
  reliquia('infinity_ham', 'Infinite Ham', 'Baús de vilas e de postos de saqueadores', 3, 1, [
    'Um presunto que cresce de volta depois de comido. Funciona na mão e até dentro da mochila com o módulo de alimentação.',
    '',
    'Clique nele com uma &6poção&r no inventário para temperar: cada mordida passa a dar o efeito dela. Também serve de porrete.'
  ]),
  reliquia('magic_mirror', 'Magic Mirror', 'Baús de minas e de cavernas', 4, 1, ['Use para voltar ao seu ponto de renascimento, se ele estiver dentro do alcance. Depois é preciso esperar um tempo. O alcance cresce com a evolução.']),
  reliquia('holy_locket', 'Holy Locket', 'Colar, baús de desertos e mesas', 5, 1, ['Rouba parte da cura das criaturas em volta, ou machuca quem se cura perto de você. Com evolução, também fere mais os mortos-vivos.', '', ATIVA]),
  reliquia('spore_sack', 'Spore Sack', 'Amuleto, baús de selvas', 6, 1, ['Quando sua vida cai abaixo da metade, solta esporos que perseguem os inimigos e impedem que eles se curem.']),

  /* Água */
  reliquia('drowned_belt', 'Drowned Belt', 'Cinto, baús de mar, praia e rio', 0, 2, ['Mais amuletos, mais dano debaixo d\'água e o &6Correnteza&r do tridente funcionando no seco. Em troca, você afunda rápido.']),
  reliquia('amphibian_boot', 'Amphibian Boot', 'Pés, baús de mar, praia e rio', 1, 2, ['Nade cada vez mais rápido e, na chuva, corra mais. Com evolução, o fôlego também dura mais.']),
  reliquia('aqua_walker', 'Aqua Walker', 'Pés, baús de mar, praia e rio', 2, 2, ['Ande sobre a água por um tempo. &cQuando a bota encharca, ela puxa você para o fundo&r: saia da água antes para secar.']),
  reliquia('jellyfish_necklace', 'Jellyfish Necklace', 'Colar, baús de mar, praia e rio', 3, 2, ['Você não afunda, e encostar em alguém dá choque. Com evolução, o choque paralisa.', '', ATIVA]),

  /* Neve e montanha */
  reliquia('ice_skates', 'Ice Skates', 'Pés, baús de terras geladas', 0, 3, ['Deslize no gelo cada vez mais rápido. Bater em alguém nessa velocidade machuca.']),
  reliquia('ice_breaker', 'Ice Breaker', 'Pés, baús de neve, taiga e montanha', 1, 3, ['Caia de propósito: segurar a habilidade durante a queda solta uma onda de choque no pouso, maior quanto maior a altura.', '', ATIVA]),
  reliquia('wool_mitten', 'Wool Mitten', 'Mãos, baús de neve, taiga e montanha', 2, 3, ['Com a mão vazia, clique com o botão direito na neve para juntar uma bola dura. Quanto maior, mais ela machuca e atordoa.']),
  reliquia('springy_boot', 'Springy Boot', 'Pés, baús de montanhas', 3, 3, ['Todo chão vira slime: você quica em vez de se machucar.', '', ATIVA]),

  /* Nether */
  reliquia('blazing_flask', 'Blazing Flask', 'Baús do Nether e de portais arruinados', 0, 4, ['Use num bloco cercado de &6fogo&r para criar uma área onde você voa. Quanto mais fogo, maior a área. Ótimo para obras.']),
  reliquia('magma_walker', 'Magma Walker', 'Pés, baús do Nether e de portais arruinados', 1, 4, ['Ande sobre a lava por alguns segundos. Depois disso a bota esquenta e queima você: saia da lava para esfriar.']),
  reliquia('rage_glove', 'Rage Glove', 'Mãos, baús do Nether e de portais arruinados', 2, 4, ['Cada golpe seguido aumenta seu dano, e também o que você recebe. Com evolução, ganha uma investida que atravessa os inimigos.', '', ATIVA]),
  reliquia('reflection_necklace', 'Reflecting Necklace', 'Colar, baús do Nether e de portais arruinados', 3, 4, ['Guarda o dano que você leva e explode em estilhaços de obsidiana 5 segundos depois do último golpe.']),
  reliquia('space_dissector', 'Space Dissector', 'Baús do Nether e de portais arruinados', 4, 4, ['Segure o botão direito para abrir um portal, solte mirando em outro lugar para abrir o segundo. Os dois ficam ligados por um tempo.']),
  reliquia('bastion_ring', 'Bastion Ring', 'Anel, baús de bastiões', 5, 4, ['Os piglins deixam você em paz, apontam o bastião mais próximo e às vezes dão troca em dobro.']),

  /* End */
  reliquia('enders_hand', 'Ender Hand', 'Mãos, baús do End e da Fortaleza', 0, 5, ['Os Endermen não atacam mais, e dá para trocar de lugar com quem está na sua mira.', '', ATIVA]),
  reliquia('shadow_glaive', 'Shadow Glaive', 'Amuleto, baús do End e da Fortaleza', 1, 5, ['Seus golpes podem soltar uma lâmina que quica entre os inimigos. Com evolução, ela se multiplica.']),
  reliquia('midnight_robe', 'Midnight Robe', 'Costas, baús do End e da Fortaleza', 2, 5, ['No escuro, você some e corre mais. Atacar invisível dói muito mais, mas revela você.', '', ATIVA]),
  reliquia('elytra_booster', 'Elytra Booster', 'Costas, baús do End e da Fortaleza', 3, 5, ['Um motor para o Élitro: clique nele com combustível de fornalha no inventário e acelere no ar, sem gastar foguete.', '', ATIVA]),
  reliquia('chorus_inhibitor', 'Chorus Inhibitor', 'Anel, baús do End e da Fortaleza', 4, 5, ['A Fruta do Coro passa a levar você para onde está olhando.']),
  reliquia('phantom_boot', 'Phantom Boot', 'Pés, baús do End e da Fortaleza', 5, 5, ['Ande no ar: uma ponte fantasma surge embaixo dos seus pés. Parado, você cai. Agachar também desce.', '', ATIVA])
]

export default {
  key: 'relics',
  group: 'aventura',
  title: 'Relíquias',
  subtitle: 'Relics: itens raros que evoluem com você',
  icon: 'relics:magic_mirror',
  autofocus: 'intro',
  images: [
    ...faixa('Como usar', { color: '#E8B85A', rows: [0], cols: [0, 6], hover: 'Onde achar, vestir, pesquisar e evoluir.' }),
    ...faixa('Overworld', { color: '#6BCB5B', rows: [1], cols: [0, 6], hover: 'Baús do Overworld, de vilas, minas, desertos e selvas.' }),
    ...faixa('Água', { color: '#4FA3E0', rows: [2], cols: [0, 6], hover: 'Baús em oceanos, praias e rios.' }),
    ...faixa('Neve', { color: '#8FD8FF', rows: [3], cols: [0, 6], hover: 'Baús em montanhas, taigas e terras geladas.' }),
    ...faixa('Nether', { color: '#FF7043', rows: [4], cols: [0, 6], hover: 'Baús do Nether e de portais arruinados.' }),
    ...faixa('End', { color: '#B48CFF', rows: [5], cols: [0, 6], hover: 'Baús do End e da Fortaleza.' })
  ],
  quests: [
    quest('intro', {
      title: 'Itens com vontade própria',
      subtitle: 'Relics',
      icon: 'relics:magic_mirror',
      kind: 'intro',
      x: -3,
      y: -1.5,
      desc: [
        '&6Relíquias&r são itens com habilidades que nenhum outro tem: andar sobre a lava, voar numa área, voltar para casa com um espelho. Elas ganham experiência conforme você as usa, e cada uma pode ficar bem melhor do que quando saiu do baú.',
        '',
        'Não há receita: &etoda relíquia sai de baú&r. Este capítulo mostra as 27, separadas pelo lugar onde cada uma aparece mais.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* Como usar */
    quest('onde', {
      title: 'Onde procurar',
      icon: 'minecraft:chest',
      ...at(0, 0),
      desc: [
        'Cerca de &e1 em cada 3 baús&r de estruturas que ninguém abriu ainda traz uma relíquia. A que sai depende do lugar: a dimensão, o bioma e o tipo de estrutura.',
        '',
        'Baú já aberto por alguém não conta. Vale mais explorar estruturas novas do que revirar as antigas.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('vestir', {
      title: 'Vestir',
      icon: 'relics:leather_belt',
      ...at(1, 0),
      desc: [
        'Quase todas vão nos espaços do &6Curios&r (&e[I]&r): pés, cinto, mãos, colar, anel, amuleto e costas.',
        '',
        '&cAtenção:&r as de costas (Midnight Robe e Elytra Booster) disputam o lugar com a &6mochila&r. Magic Mirror, Blazing Flask, Space Dissector e Infinite Ham se usam na mão.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('pesquisar', {
      title: 'Pesquisar',
      icon: 'minecraft:spyglass',
      ...at(2, 0),
      desc: [
        'Uma habilidade só funciona depois de pesquisada. No inventário, passe o mouse na relíquia e &esegure [Shift]&r até a barra encher: abre a tela dela.',
        '',
        'Escolha a habilidade e ligue as &6estrelas&r escondidas na névoa para formar o desenho do fundo. Está difícil? O botão de dica liga uma por você, em troca de experiência.'
      ],
      tasks: [check()],
      rewards: [levels(3)]
    }),
    quest('evoluir', {
      title: 'Evoluir',
      icon: 'minecraft:experience_bottle',
      ...at(3, 0),
      desc: [
        'Usar a relíquia dá experiência &epara ela&r. Cada nível dá um ponto, que você gasta (junto com a sua experiência) para melhorar uma habilidade ou liberar outra.',
        '',
        'Os números de cada relíquia são sorteados: por isso duas iguais nunca são iguais. Na mesma tela dá para &6sortear de novo&r, até chegar às cinco estrelas.'
      ],
      tasks: [check()],
      rewards: [xp(50), give('relics:relic_experience_bottle', 2)]
    }),
    quest('ativar', {
      title: 'Habilidades ativas',
      icon: 'relics:rage_glove',
      ...at(4, 0),
      desc: [
        'Algumas habilidades funcionam sozinhas. As &6ativas&r você liga:',
        '',
        '&7-&r segure &e[X]&r para abrir a lista;',
        '&7-&r gire a &eroda do mouse&r para escolher;',
        '&7-&r &ebotão esquerdo&r para usar. Algumas são de segurar, outras ligam e desligam.',
        '',
        'A tecla se troca em Controles > Relics.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('primeira', {
      title: 'A primeira relíquia',
      icon: 'relics:roller_skates',
      ...at(5, 0),
      deps: RELIQUIAS,
      minDeps: 1,
      hideDeps: true,
      desc: ['Ache qualquer relíquia deste capítulo e volte aqui para marcar.'],
      tasks: [check()],
      rewards: [levels(3)]
    }),
    quest('colecao', {
      title: 'Uma pequena coleção',
      icon: 'relics:holy_locket',
      kind: 'marco',
      ...at(6, 0),
      deps: RELIQUIAS,
      minDeps: 5,
      hideDeps: true,
      desc: ['Encontre &ecinco relíquias diferentes&r, de qualquer lugar. O time soma: o que cada um achar conta para todos.'],
      tasks: [check()],
      rewards: [levels(10)]
    }),
    ...relics
  ]
}
