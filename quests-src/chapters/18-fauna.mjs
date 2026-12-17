import { adv, check, item, kill, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Os bichos do mundo: Naturalist (animais por bioma), Variants and Ventures (monstros de cada clima), lobos e cavalos.
export default {
  key: 'fauna',
  group: 'aventura',
  title: 'Fauna',
  subtitle: 'Animais e monstros de cada bioma',
  icon: 'naturalist:butterfly',
  fundo: { texture: 'minecraft:block/moss_block', alpha: 32 },
  autofocus: 'intro',
  quests: [
    quest('intro', {
      title: 'Um mundo mais vivo',
      icon: 'minecraft:spyglass',
      kind: 'intro',
      desc: [
        'O &6Naturalist&r espalha animais de verdade pelos biomas: ursos, veados, leões, elefantes, girafas, hipopótamos, cobras, borboletas, vagalumes e muitos outros. Alguns são perigosos.',
        '',
        'O &6Variants and Ventures&r troca zumbis e esqueletos comuns por versões de cada clima, e o &6Nyf\'s Spiders&r deixa as aranhas andarem pelas paredes e tetos.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* Naturalist */
    quest('rede', {
      title: 'Rede de captura',
      subtitle: 'Naturalist',
      icon: 'naturalist:capture_net',
      desc: ['Bambu e linha fazem a &6Rede de Captura&r. Com ela, borboletas, vagalumes, lagartas e caracóis viram itens que você leva para casa e solta onde quiser.'],
      tasks: [item('naturalist:butterfly', { title: 'Uma borboleta capturada' })],
      rewards: [xp(100)]
    }),
    quest('urso', {
      title: 'Ursos gostam de mel',
      icon: 'minecraft:honeycomb',
      desc: ['Jogue um favo de mel para um urso. Eles ficam nas florestas, e um urso bravo machuca muito: não chegue perto dos filhotes.'],
      tasks: [adv('naturalist:husbandry/feed_bear_honeycomb')],
      rewards: [xp(100)]
    }),
    quest('hipopotamo', {
      title: 'Hipopótamos famintos',
      icon: 'minecraft:melon',
      desc: ['Dê um bloco de melancia a um hipopótamo, nos rios e lagos das savanas.'],
      tasks: [adv('naturalist:husbandry/feed_hippo_melon')],
      rewards: [xp(100)]
    }),
    quest('girafa', {
      title: 'Um mundo inteiro',
      icon: 'minecraft:filled_map',
      desc: ['Monte numa girafa e abra um mapa lá de cima: o pescoço comprido dela mostra mais do mapa.'],
      tasks: [adv('naturalist:husbandry/ride_giraffe_with_map')],
      rewards: [xp(200)]
    }),
    quest('apito', {
      title: 'Apito',
      icon: 'naturalist:whistle',
      optional: true,
      desc: ['O &6Apito&r (cobre e linha) alterna os seus animais entre seguir você e passear por perto.'],
      tasks: [item('naturalist:whistle')],
      rewards: [xp(100)]
    }),

    /* lobos e cavalos */
    quest('armadura_lobo', {
      title: 'Lobo blindado',
      subtitle: 'RevampedWolf',
      icon: 'revampedwolf:iron_wolf_armor',
      desc: ['O lobo ganha armaduras de couro, ferro, ouro, diamante e netherita. Um lobo blindado aguenta lutas que antes o matariam.'],
      tasks: [item('revampedwolf:iron_wolf_armor')],
      rewards: [xp(200)]
    }),
    link('qualidade_de_vida/cavalo'),

    /* Variants and Ventures */
    quest('variantes', {
      title: 'Monstros de cada clima',
      subtitle: 'Variants and Ventures',
      icon: 'minecraft:zombie_head',
      kind: 'marco',
      desc: [
        'Derrote as quatro variantes novas:',
        '&7-&r &6Gélido&r: zumbi das terras geladas;',
        '&7-&r &6Verdejante&r: zumbi das selvas;',
        '&7-&r &6Musgoso&r: esqueleto das selvas;',
        '&7-&r &6Afundado&r: esqueleto dos oceanos quentes.',
        '',
        'Elas também aparecem nos spawners dos calabouços desses climas.'
      ],
      tasks: [kill('variantsandventures:gelid'), kill('variantsandventures:thicket'), kill('variantsandventures:verdant'), kill('variantsandventures:murk')],
      rewards: [levels(5)]
    })
  ]
}
