import { adv, check, item, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'
import { boss, bossKey, dpFind } from '../lib/refs.mjs'
import { faixa } from '../lib/faixas.mjs'

// Legendary Monsters. Oito chefes do mod estão nos portais (links); os do End estão na Era do End e em Além do End
// (links também). Aqui fica o saque de cada templo e os monstros que só este capítulo apresenta.
const G = 1.5
const at = (col, row) => ({ x: col * G, y: row * G })

export default (ctx) => {
  const chefe = (target, key, title, task, pos, desc) =>
    boss(
      ctx,
      target,
      quest(key, { title, icon: `${target}_spawn_egg`, kind: 'chefe', ...pos, desc, tasks: [task], rewards: [levels(10)] }),
      { ...pos }
    )
  const covil = (target, pos) => {
    const f = dpFind(ctx, target)
    return f ? [link(f, pos)] : []
  }
  const k = (target, local) => bossKey(ctx, target, local)
  const LM = 'legendary_monsters'

  return {
    key: 'legendary',
    group: 'aventura',
    title: 'Legendary Monsters',
    subtitle: 'Templos, chefes e o equipamento deles',
    icon: `${LM}:frozen_rune`,
    autofocus: 'intro',
    images: [
      ...faixa('Templo Gélido', { color: '#7FD4FF', rows: [0], cols: [0, 3], hover: 'Planícies nevadas, taigas nevadas e picos de gelo.' }),
      ...faixa('Pirâmide', { color: '#E8C170', rows: [1], cols: [0, 3], hover: 'A Pirâmide Arruinada, nos desertos.' }),
      ...faixa('Templo Musgoso', { color: '#6BCB5B', rows: [2], cols: [0, 3], hover: 'No meio das selvas.' }),
      ...faixa('Forte Ancestral', { color: '#8FA07A', rows: [3], cols: [0, 3], hover: 'Florestas escuras e taigas.' }),
      ...faixa('Cripta', { color: '#8C8C9E', rows: [4, 5], cols: [0, 3], hover: 'A Cripta Abandonada: um reino desmoronado no subsolo de florestas e planícies.' }),
      ...faixa('Nether', { color: '#FF7043', rows: [6.5, 8.5], cols: [0, 3], hover: 'Ermos do Nether e Vales das Almas.' }),
      ...faixa('Templo Nebuloso', { color: '#B0C4DE', rows: [10], cols: [0, 3], hover: 'Picos e prados das montanhas.' }),
      ...faixa('End', { color: '#B48CFF', rows: [11.5, 12.5], cols: [0, 3], hover: 'Ilhas do End.' })
    ],
    quests: [
      quest('intro', {
        title: 'Monstros lendários',
        icon: `${LM}:frozen_rune`,
        kind: 'intro',
        x: -2,
        y: -2,
        desc: [
          'Cada templo do Legendary Monsters tem um chefe, e cada chefe deixa um material que vira arma, escudo ou armadura.',
          '',
          'Os chefes que o Dynamic Portals pede aparecem por link, com o caminho até o templo. Os do End estão na &6Era do End&r e em &6Além do End&r.',
          '',
          '&6Achar os templos:&r cada um tem um &6Olho&r próprio (pérola do Ender + material do bioma; veja no JEI) que, jogado, voa na direção dele.',
          '',
          '&6Habilidades:&r &e[H]&r capacete do Aniquilador, &e[J]&r peitoral Musgoso, &e[X]&r botas Flamejantes. A dica de alguns itens fala em C ou R, que são as teclas originais do mod: no pack, valem H e J. No controle, ligue-as em &eOpções > Controlify > Controles&r.'
        ],
        tasks: [check()],
        rewards: [xp(50)]
      }),

      /* Templo Gélido */
      ...covil(`${LM}:frostbitten_golem`, at(0, 0)),
      chefe(`${LM}:frostbitten_golem`, 'golem_gelido', 'Golem Gélido', adv(`${LM}:defeat_frostbitten_golem`), at(1, 0), ['Guarda o Templo Gélido, nos biomas nevados.']),
      quest('geada', {
        title: 'A Grande Geada',
        icon: `${LM}:the_great_frost`,
        deps: [k(`${LM}:frostbitten_golem`, 'golem_gelido')],
        ...at(2, 0),
        desc: [
          'O Golem Gélido deixa a &6Runa Congelada&r e &6Fragmentos de Gelo Primitivo&r.',
          '',
          'Com uma espada de ferro, eles fazem a &6Grande Geada&r; com um escudo, o &6Escudo Gélido&r.'
        ],
        tasks: [item(`${LM}:the_great_frost`)],
        rewards: [levels(3)]
      }),

      /* Pirâmide Arruinada */
      ...covil(`${LM}:dune_sentinel`, at(0, 1)),
      quest('bomber', {
        title: 'Bombardeiro',
        icon: `${LM}:ancient_sandstone_shard`,
        ...at(1, 1),
        desc: ['Os Bombardeiros da Pirâmide Arruinada deixam cair pólvora e &6Fragmentos de Arenito Antigo&r, que o equipamento da Sentinela pede.'],
        tasks: [adv(`${LM}:defeat_bomber`)],
        rewards: [xp(200)]
      }),
      chefe(`${LM}:dune_sentinel`, 'sentinela_duna', 'Sentinela das Dunas', adv(`${LM}:defeat_dune_sentinel`), at(2, 1), ['Desperta na Pirâmide Arruinada, nos desertos.']),
      quest('canhao', {
        title: 'Canhão de Areia',
        icon: `${LM}:sand_cannon`,
        deps: [k(`${LM}:dune_sentinel`, 'sentinela_duna'), 'bomber'],
        ...at(3, 1),
        desc: [
          'A Sentinela deixa o &6Cristal da Tempestade de Areia&r. Com fragmentos de arenito e pólvora, vira o &6Canhão de Areia&r (segure 1,5 segundo para disparar uma bomba de arenito); com fragmentos e ouro, o &6Capacete de Arenito Antigo&r.',
          '',
          'Mais tarde, no End, o canhão evolui para o Canhão do Coro.'
        ],
        tasks: [item(`${LM}:sand_cannon`)],
        rewards: [levels(3)]
      }),

      /* Templo Musgoso */
      ...covil(`${LM}:overgrown_colossus`, at(0, 2)),
      chefe(`${LM}:overgrown_colossus`, 'colosso', 'Colosso do Musgo', adv(`${LM}:defeat_overgrown_colossus`), at(1, 2), ['Dorme no Templo Musgoso, no meio das selvas.']),
      quest('totem_musgo', {
        title: 'Totem do Musgo',
        icon: `${LM}:totem_of_moss`,
        deps: [k(`${LM}:overgrown_colossus`, 'colosso')],
        ...at(2, 2),
        desc: [
          'O Colosso deixa o &6Cristal da Natureza&r. Com sementes e pedregulho, vira o &6Totem do Musgo&r: botão direito num bloco invoca um Golem Musgoso domado, que luta ao seu lado e acelera as plantações por perto. Se ele morrer, dá para chamar de novo; agachado + botão direito nele o deixa esperando.',
          '',
          'O cristal também faz o &6Martelo Musgoso&r (botão direito num bloco fere e envenena tudo em volta; também serve de picareta).'
        ],
        tasks: [item(`${LM}:totem_of_moss`)],
        rewards: [levels(3)]
      }),
      quest('peitoral_musgoso', {
        title: 'Peitoral Musgoso',
        icon: `${LM}:mossy_chestplate`,
        optional: true,
        deps: [k(`${LM}:overgrown_colossus`, 'colosso')],
        ...at(3, 2),
        desc: ['Cristal da Natureza, musgo, tijolos de pedra talhados e um bloco de ferro.', '', '&e[J]&r solta nuvens de veneno à sua volta, que ferem os monstros e curam você.'],
        tasks: [item(`${LM}:mossy_chestplate`)],
        rewards: [levels(3)]
      }),

      /* Forte Ancestral */
      ...covil(`${LM}:ancient_guardian`, at(0, 3)),
      chefe(`${LM}:ancient_guardian`, 'guardiao_ancestral', 'Guardião Ancestral', adv(`${LM}:defeat_the_ancient_guardian`), at(1, 3), ['Guarda o Forte Ancestral, nas florestas escuras e taigas.']),
      quest('ancora', {
        title: 'Âncora Monstruosa',
        icon: `${LM}:monstrous_anchor`,
        deps: [k(`${LM}:ancient_guardian`, 'guardiao_ancestral')],
        ...at(2, 3),
        desc: ['O Guardião deixa a &6Haste de Âncora&r. Com ferro, vira a &6Âncora Monstruosa&r; na fornalha, vira Metal Derretido.'],
        tasks: [item(`${LM}:monstrous_anchor`)],
        rewards: [levels(3)]
      }),
      quest('escudo_espinhos', {
        title: 'Escudo de Espinhos',
        icon: `${LM}:spiky_shield`,
        optional: true,
        deps: [k(`${LM}:ancient_guardian`, 'guardiao_ancestral')],
        ...at(3, 3),
        desc: [
          'O forte tem mais dois monstros: o &6Emboscador&r e o &6Verme-Espinho&r.',
          '',
          'Um escudo + o Espinho Antigo do verme + o Fragmento de Espeleotema do Emboscador + Metal Derretido (da haste do Guardião) fazem o &6Escudo de Espinhos&r: bloqueando, ele devolve parte do dano e pode causar sangramento.'
        ],
        tasks: [item(`${LM}:spiky_shield`)],
        rewards: [levels(3)]
      }),

      /* Cripta Abandonada */
      ...covil(`${LM}:posessed_paladin`, at(0, 4)),
      quest('cavaleiros', {
        title: 'Cavaleiros assombrados',
        icon: `${LM}:knights_sword`,
        optional: true,
        ...at(1, 4),
        desc: [
          'O reino desmoronado tem uma sequência de lutas: o Cavaleiro Assombrado, depois o Ressuscitado e o Decapitado.',
          '',
          'As metades de lâmina do Cavaleiro Assombrado fazem a &6Espada do Cavaleiro&r; as do Guarda Assombrado, a &6Alabarda Dourada&r.'
        ],
        tasks: [adv(`${LM}:defeat_beheaded_knight`)],
        rewards: [levels(3)]
      }),
      chefe(`${LM}:posessed_paladin`, 'paladino', 'Paladino Possuído', adv(`${LM}:defeat_posessed_paladin`), at(2, 4), ['Espera na arena da Cripta Abandonada, no subsolo.']),
      quest('espada_almas', {
        title: 'Grande Espada das Almas',
        icon: `${LM}:soul_great_sword`,
        deps: [k(`${LM}:posessed_paladin`, 'paladino')],
        ...at(3, 4),
        desc: [
          'O Paladino deixa a &6Grande Espada das Almas&r (segure o botão direito para a Fúria da Alma: mais velocidade de ataque e armadura por 10 segundos) e uma &6Alma Corrompida&r.',
          '',
          'A alma, com ferro e a Espada do Cavaleiro (ou a Alabarda Dourada), faz um &6Invocador&r: botão direito num bloco chama um cavaleiro (ou um guarda) que protege você. Se ele morrer, barras de ferro no invocador o trazem de volta.'
        ],
        tasks: [item(`${LM}:soul_great_sword`)],
        rewards: [levels(3)]
      }),
      quest('apostolo', {
        title: 'Apóstolo Fraturado',
        icon: 'minecraft:book',
        optional: true,
        ...at(1, 5),
        desc: ['Na mesma cripta, o Guarda Assombrado leva ao Fraturado e ao &6Apóstolo Fraturado&r, um mago.'],
        tasks: [adv(`${LM}:defeat_fractured_apostle`)],
        rewards: [levels(5)]
      }),

      /* Nether */
      ...covil(`${LM}:lava_eater`, at(0, 6.5)),
      chefe(`${LM}:lava_eater`, 'devora_lava', 'Devora-Lava', adv(`${LM}:defeat_lava_eater`), at(1, 6.5), ['Vive no Ninho do Devora-Lava, nos Ermos do Nether.']),
      quest('botas_flamejantes', {
        title: 'Botas Flamejantes',
        icon: `${LM}:fiery_boots`,
        deps: [k(`${LM}:lava_eater`, 'devora_lava')],
        ...at(2, 6.5),
        desc: [
          'A &6Pele do Devora-Lava&r, com creme de magma, faz as &6Botas Flamejantes&r: &e[X]&r espalha fogo por onde você anda.',
          '',
          'A pele também faz a &6Mandíbula Flamejante&r: botão direito empurra quem está perto e faz você cuspir fogo.'
        ],
        tasks: [item(`${LM}:fiery_boots`)],
        rewards: [levels(3)]
      }),
      ...covil(`${LM}:withered_abomination`, at(0, 7.5)),
      chefe(`${LM}:withered_abomination`, 'abominacao', 'Abominação Decomposta', adv(`${LM}:defeat_withered_abomination`), at(1, 7.5), ['Guarda as Ruínas da Fortaleza da Alma.']),
      quest('foice', {
        title: 'Foice Decomposta',
        icon: `${LM}:withered_scythe`,
        deps: [k(`${LM}:withered_abomination`, 'abominacao')],
        ...at(2, 7.5),
        desc: ['A Abominação deixa &6Ossos&r e &6Chifres Decompostos&r. Com um bloco de ouro, viram a &6Foice Decomposta&r (segure o botão direito para avançar ferindo quem estiver no caminho); sozinhos, a &6Caixa Torácica Decomposta&r, um peitoral que protege do efeito wither e o devolve a quem ataca você.'],
        tasks: [item(`${LM}:withered_scythe`)],
        rewards: [levels(3)]
      }),
      quest('ninho_esqueletossauro', {
        title: 'Ninho do Esqueletossauro',
        icon: `${LM}:dinosaur_bone`,
        optional: true,
        ...at(0, 8.5),
        desc: ['Um esqueleto de dinossauro gigante vive num ninho de ossos no Nether.'],
        tasks: [adv(`${LM}:locate_skeletosaurus_nest`)],
        rewards: [xp(200)]
      }),
      quest('esqueletossauro', {
        title: 'Esqueletossauro',
        icon: `${LM}:dinosaur_bone_club`,
        kind: 'chefe',
        optional: true,
        ...at(1, 8.5),
        desc: [
          'Ele deixa &6Ossos de Dinossauro&r: viram porrete, escudo ou um &6Ovo de Esqueletossauro&r (com basalto e bloco de osso).',
          '',
          'O ovo é seu para chocar.'
        ],
        tasks: [adv(`${LM}:defeat_skeletosaurus`)],
        rewards: [levels(5)]
      }),
      quest('fungussus', {
        title: 'Fungoso Distorcido',
        icon: `${LM}:warped_mushroom_cap_part`,
        optional: true,
        ...at(2, 8.5),
        desc: ['Um cogumelo que se teleporta, no Nether. Pedaços do chapéu dele fazem o &6Teleportador de Entidades&r, que puxa para você tudo num raio de 4 blocos.'],
        tasks: [adv(`${LM}:defeat_warped_fungussus`)],
        rewards: [xp(200)]
      }),

      /* Templo Nebuloso */
      ...covil(`${LM}:cloud_golem`, at(0, 10)),
      chefe(`${LM}:cloud_golem`, 'golem_nuvem', 'Cumulonimbus, o Golem das Nuvens', adv(`${LM}:defeat_cloud_golem`), at(1, 10), ['Guarda o Templo Nebuloso, nos picos e prados das montanhas.']),
      quest('varinha_nuvens', {
        title: 'Varinha das Nuvens',
        icon: `${LM}:wand_of_clouds`,
        deps: [k(`${LM}:cloud_golem`, 'golem_nuvem')],
        ...at(2, 10),
        desc: [
          'O Cumulonimbus deixa a &6Runa do Ar&r e pode deixar as Botas Atmosféricas. As Varas de Nuvem vêm dos Furacões Flutuantes do templo e dos baús.',
          '',
          'Runa + vara + ferro: &6Varinha das Nuvens&r (botão direito numa criatura faz nuvens explodirem sobre ela). Runa + ferro: &6Machado do Relâmpago&r (chama um raio). Runa + varas + diamantes: &6Botas Atmosféricas&r.'
        ],
        tasks: [item(`${LM}:wand_of_clouds`)],
        rewards: [levels(3)]
      }),

      /* End */
      link('end/shulker_mimico', at(0, 11.5)),
      quest('capacete_shulker', {
        title: 'Capacete de Shulker',
        icon: `${LM}:shulker_helmet`,
        optional: true,
        ...at(1, 11.5),
        desc: ['O Shulker Mímico deixa a &6Casca de Shulker Grande&r. Com diamantes, vira o &6Capacete de Shulker&r, que protege da levitação; com pedra do End, o &6Escudo de Shulker&r.'],
        tasks: [item(`${LM}:shulker_helmet`)],
        rewards: [levels(3)]
      }),
      link('end/sentinela_coro', at(2, 11.5)),
      quest('lamina_coro', {
        title: 'Lâmina do Coro',
        icon: `${LM}:chorus_blade`,
        optional: true,
        ...at(3, 11.5),
        desc: [
          'A Sentinela do Coro deixa o &6Cristal do Coro&r; as Criaturas do Coro das ruínas, a &6Fruta do Coro Infectada&r.',
          '',
          'Com uma espada de ferro: &6Lâmina do Coro&r (botão direito teleporta você para perto, bom para desviar). Com frutas do coro: &6Máscara do Coro&r. Com o Canhão de Areia e ouro: &6Canhão do Coro&r.'
        ],
        tasks: [item(`${LM}:chorus_blade`)],
        rewards: [levels(3)]
      }),

      link('alem_do_end/estacao', at(0, 12.5)),
      quest('enderitio', {
        title: 'Enderítio',
        icon: `${LM}:enderitium_ingot`,
        ...at(1, 12.5),
        desc: [
          'Na Estação Espacial, o Olho Ambulante, a Sentinela Flamejante, os Guardas e Guerreiros Flamejantes e o Acusador da Aniquilação protegem o caminho até o Obliterador. Eles deixam &6Gemas de Enderítio&r: nove fazem uma barra.',
          '',
          'Enderítio + pedra do End + Frasco de Aniquilação (olho do Ender numa garrafa) fazem o &6Molde do Aniquilador&r.'
        ],
        tasks: [item(`${LM}:enderitium_ingot`)],
        rewards: [levels(3)]
      }),
      link('alem_do_end/obliterador', { ...at(2, 12.5), size: 1.25 }),
      quest('aniquilador', {
        title: 'Armadura do Aniquilador',
        icon: `${LM}:annihilator_helmet`,
        kind: 'marco',
        deps: ['alem_do_end/obliterador', 'enderitio'],
        ...at(3, 12.5),
        desc: [
          'O Obliterador deixa o &6Fragmento de Portal&r. Na mesa de ferraria: peça de netherita + fragmento + Molde do Aniquilador.',
          '',
          '&6Capacete:&r os endermen não se irritam com o seu olhar, e &e[H]&r teleporta você até onde está olhando (até 15 blocos).', '&6Peitoral:&r com metade da vida ou menos, explode uma supernova e você fica 3 segundos invulnerável.', '', 'O fragmento também faz o Tesseract e o Divisor de Átomos.'
        ],
        tasks: [item(`${LM}:annihilator_helmet`)],
        rewards: [levels(10)]
      })
    ]
  }
}
