import { check, image, link, moldura, placa, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Mapa do livro: o livro inteiro numa tela só. A estrada é a Jornada; acima dela, a Aventura; abaixo, a Casa e a
// Tecnologia, cada capítulo na altura da Jornada em que costuma começar. Cada ponto é um link para a abertura do
// capítulo (clicar leva até lá), com o nome numa plaquinha que também é clicável. As molduras dos grupos saem do
// tamanho real dos pontos e das plaquinhas (o gerador calcula depois do layout).
const JORNADA = [
  ['bem_vindo/livro', 'Bem-vindo', 0],
  ['overworld/primeiro_dia', 'Overworld', 3.75],
  ['portal_nether/intro', 'Portal do Nether', 7.5],
  ['nether/chegada', 'Nether', 11.25],
  ['portal_end/intro', 'Portal do End', 15],
  ['end/chegada', 'End', 18.75],
  ['alem_do_end/intro', 'Além do End', 22.5]
]
// espalhados ao longo da estrada, do Overworld até a ponta da Tecnologia
const AVENTURA = [
  ['fauna/intro', 'Fauna'],
  ['estruturas/intro', 'Estruturas'],
  ['relics/intro', 'Relíquias'],
  ['ilagers/intro', 'Ilagers'],
  ['mowzies/intro', "Mowzie's"],
  ['legendary/intro', 'Legendary'],
  ['bosses_rise/intro', "Bosses'Rise"],
  ['oceanos/intro', 'Oceanos'],
  ['cataclysm/intro', 'Cataclysm'],
  ['ice_and_fire/intro', 'Ice and Fire']
].map(([t, n], i, all) => [t, n, Math.round((3.75 + (i * 19.75) / (all.length - 1)) * 100) / 100])
const CASA = [
  ['cozinha/intro', 'Cozinha', 3.75],
  ['armazenamento/intro', 'Armazenamento', 6.5],
  ['decoracao/intro', 'Decoração', 9.25]
]
const TECNOLOGIA = [
  ['create/intro', 'Create', 12.5],
  ['aviacao/intro', 'Aviação', 15.25],
  ['create_latao/intro', 'Latão e trens', 18],
  ['create_addons/intro', 'Energia e magia', 20.75],
  ['ad_astra/intro', 'Ad Astra', 23.5]
]
const Y = { aventura: -4, jornada: 0, casa: 4 }
const COR = { aventura: '#E05555', jornada: '#E8B85A', casa: '#D070C0', tecnologia: '#4FD1E8' }

export default (ctx) => {
  // capítulo de portal só existe se o Dynamic Portals trava aquela dimensão
  const temPortal = (dim) => (ctx.dp?.[dim] ?? []).length > 0
  const jornada = JORNADA.filter(([t]) => (t.startsWith('portal_nether') ? temPortal('minecraft:the_nether') : t.startsWith('portal_end') ? temPortal('minecraft:the_end') : true))

  const pontos = [
    ...jornada.map(([t, n, x]) => [t, n, x, Y.jornada, COR.jornada]),
    ['qualidade_de_vida/intro', 'Qualidade de vida', 0, Y.casa, COR.jornada],
    ...AVENTURA.map(([t, n, x]) => [t, n, x, Y.aventura, COR.aventura]),
    ...CASA.map(([t, n, x]) => [t, n, x, Y.casa, COR.casa]),
    ...TECNOLOGIA.map(([t, n, x]) => [t, n, x, Y.casa, COR.tecnologia])
  ]
  const fim = Math.max(...pontos.map((p) => p[2]))
  // moldura de um grupo: tudo o que está entre x0 e x1 na fileira da altura y (pontos, plaquinhas, a estrada)
  const grupo = (nome, color, x0, x1, y, hover) => moldura(nome, { color, hover, rotulo: 'topo', area: { x: [x0, x1], y: [y - 1, y + 1.6] } })

  return {
    key: 'mapa',
    group: 'inicio',
    title: 'Mapa do livro',
    subtitle: 'Todos os capítulos numa tela',
    icon: 'minecraft:filled_map',
    autofocus: 'mapa',
    images: [
      // a estrada da Jornada, de ponta a ponta
      ...Array.from({ length: Math.ceil(fim) + 2 }, (_, i) =>
        image('minecraft:block/dirt_path_top', { key: `estrada_${i}`, x: i - 1, y: Y.jornada, alpha: 230, order: -5 })
      ),
      grupo('Jornada', COR.jornada, -1.6, fim + 1.6, Y.jornada, 'A espinha do livro: do primeiro dia até depois do End, com os dois portais trancados no caminho.'),
      grupo('Aventura', COR.aventura, 2.5, fim + 1.6, Y.aventura, 'Um capítulo por mod de chefes e exploração. Comece quando a Jornada chegar perto.'),
      grupo('Casa', COR.casa, 2.5, CASA[CASA.length - 1][2] + 1.6, Y.casa, 'Cozinha, armazenamento e decoração: para fazer a qualquer hora.'),
      grupo('Tecnologia', COR.tecnologia, TECNOLOGIA[0][2] - 1.6, fim + 1.6, Y.casa, 'Create e seus addons, aviação e o Ad Astra.'),
      // nome de cada capítulo embaixo do ponto (clicar também abre)
      ...pontos.map(([t, n, x, y, color]) => placa(n, { key: `placa_${t.split('/')[0]}`, x, y: y + 1.15, color, quest: t, th: 0.24 }))
    ],
    quests: [
      quest('mapa', {
        title: 'O mapa do livro',
        icon: 'minecraft:filled_map',
        kind: 'intro',
        x: -3.5,
        y: Y.jornada,
        desc: [
          'O livro inteiro numa tela. Clique num ponto (ou no nome embaixo dele) para ir ao capítulo.',
          '',
          '&6A estrada&r é a &6Jornada&r: do primeiro dia até depois do End, com os dois portais trancados pelo Dynamic Portals no caminho.',
          '&cEm cima&r, a &cAventura&r: cada capítulo fica na altura da Jornada em que costuma começar.',
          '&dEmbaixo&r, a &dCasa&r e a &bTecnologia&r: dá para fazer a qualquer hora, no seu ritmo.'
        ],
        tasks: [check()],
        rewards: [xp(25)]
      }),
      ...pontos.map(([t, , x, y]) => link(t, { x, y }))
    ]
  }
}
