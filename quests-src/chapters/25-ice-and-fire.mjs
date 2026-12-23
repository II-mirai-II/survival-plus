import { adv, check, item, kill, levels, mob, quest, structure, xp } from '../../tools/lib/quests/dsl.mjs'
import { chefes } from '../lib/refs.mjs'
import { faixa } from '../lib/faixas.mjs'
import { BUSSOLA, NOVO_TERRENO } from '../lib/portal.mjs'

// Ice and Fire Community Edition. De cima para baixo, na ordem em que dá para fazer: preparo, companheiros, monstros,
// dragões, criação e forja. Nenhuma criatura daqui é requisito do DP: tudo é escolha do jogador.
const G = 1.5
const at = (col, row) => ({ x: col * G, y: row * G })
const IF = 'iceandfire'
const conquista = (nome) => adv(`${IF}:${IF}/${nome}`)

export default (ctx) => {
  const { chefe, covil, k } = chefes(ctx)
  const fogo = k(`${IF}:fire_dragon`, 'dragao_fogo')
  // "encontre a estrutura", na primeira coluna
  const achar = (key, title, id, pos, onde) =>
    quest(key, {
      title,
      icon: 'explorerscompass:explorerscompass',
      optional: true,
      ...pos,
      desc: [onde, '', BUSSOLA, '', NOVO_TERRENO],
      tasks: [structure(`${IF}:${id}`)],
      rewards: [xp(50)]
    })

  return {
    key: 'ice_and_fire',
    colunas: [['Preparo', 'Companheiros', 'Monstros'], ['Dragões', 'Criação', 'Forja']],
    colunasTopo: 1.5, // os três dragões ficam em cima da segunda coluna
    group: 'aventura',
    cena: 'gelo_fogo',
    title: 'Ice and Fire',
    subtitle: 'Dragões de fogo, gelo e raio, e as feras dos mitos',
    icon: `${IF}:dragon_skull_fire`,
    autofocus: 'intro',
    images: [
      mob(`${IF}:fire_dragon`, { key: 'vitrine_fogo', x: 10.6, y: -1.15, size: 3.4, quest: fogo, hover: ['Dragão de Fogo', 'Desertos, planícies, selvas e mesas.'] }),
      mob(`${IF}:ice_dragon`, { key: 'vitrine_gelo', x: 14, y: -1.15, size: 3.4, quest: 'dragao_gelo', hover: ['Dragão de Gelo', 'Planícies nevadas, taigas e picos.'] }),
      mob(`${IF}:lightning_dragon`, { key: 'vitrine_raio', x: 17.4, y: -1.15, size: 3.4, quest: 'dragao_raio', hover: ['Dragão de Raio', 'Pântanos, selvas, savanas e mesas.'] }),
      ...faixa('Preparo', { color: '#E8B85A', rows: [0], cols: [0, 5], hover: 'O que levar na mochila antes de sair atrás de fera.' }),
      ...faixa('Companheiros', { color: '#7BCB5B', rows: [1, 2], cols: [0, 5], hover: 'Criaturas que dá para domar.' }),
      ...faixa('Monstros', { color: '#B48CFF', rows: [3, 6], cols: [0, 5], hover: 'Cada um tem um truque. Nenhum portal pede estes: é desafio por conta própria.' }),
      ...faixa('Dragões', { color: '#FF7043', rows: [7, 8], cols: [0, 5], hover: 'Os três elementos e o que fazer com o que eles deixam.' }),
      ...faixa('Criação', { color: '#8FD8FF', rows: [9, 10], cols: [0, 5], hover: 'Do ovo ao dragão montado.' }),
      ...faixa('Forja', { color: '#F0703A', rows: [11], cols: [0, 5], hover: 'Aço dracônico, o metal mais forte do mod.' })
    ],
    quests: [
      quest('intro', {
        title: 'Aqui há dragões',
        subtitle: 'Ice and Fire: Community Edition',
        icon: `${IF}:dragon_skull_fire`,
        kind: 'intro',
        x: -2.5,
        y: -2,
        desc: [
          'Dragões de verdade: nascem pequenos, crescem por meses, guardam tesouro e &cqueimam tudo em volta&r quando brigam. Dá para caçá-los ou para criar o seu desde o ovo.',
          '',
          'Em volta deles vivem as feras dos mitos: hipogrifos, fadas, sereias, uma górgona, uma hidra. Cada uma tem um jeito certo de enfrentar, e este capítulo conta qual.',
          '',
          '&6Onde procurar:&r as estruturas do mod só aparecem em terreno novo. No nosso mundo, isso é &ea mais de 2.000 blocos do centro&r.',
          '',
          '&cAviso:&r não traga um dragão bravo atrás de você para perto das casas. Ele não escolhe alvo.'
        ],
        tasks: [check()],
        rewards: [xp(50)]
      }),

      /* Preparo */
      quest('bestiario', {
        title: 'Bestiário',
        icon: `${IF}:bestiary`,
        ...at(0, 0),
        desc: ['Três &6Manuscritos&r (dos baús das estruturas do mod) viram o &6Bestiário&r: o livro que explica cada criatura, com desenho e tudo.'],
        tasks: [conquista('bestiary')],
        rewards: [xp(100)]
      }),
      quest('atril', {
        title: 'Atril de Bestiário',
        icon: `${IF}:lectern`,
        kind: 'estacao',
        deps: ['bestiario'],
        ...at(1, 0),
        desc: ['Um manuscrito e duas tábuas. Ponha o Bestiário no atril e gaste manuscritos para abrir páginas novas.'],
        tasks: [conquista('lectern')],
        rewards: [xp(100)]
      }),
      quest('prata', {
        title: 'Prata',
        icon: `${IF}:silver_ingot`,
        ...at(2, 0),
        desc: ['Minério fundo, na altura do ouro. A &6Espada de Prata&r machuca mais os mortos-vivos e é a certa contra fantasmas.'],
        tasks: [item(`${IF}:silver_ingot`)],
        rewards: [xp(100)]
      }),
      quest('venda', {
        title: 'Venda',
        icon: `${IF}:blindfold`,
        ...at(3, 0),
        desc: ['Linha, couro, linha. Com ela nos olhos, o olhar da &6Górgona&r e o da &6Cocatrice&r não fazem efeito. Você também quase não enxerga: lute perto.'],
        tasks: [item(`${IF}:blindfold`)],
        rewards: [xp(50)]
      }),
      quest('protetores', {
        title: 'Protetores de Ouvido',
        icon: `${IF}:earplugs`,
        ...at(4, 0),
        desc: ['Duas tábuas. Quem usa não ouve o canto da &6Sereia&r, que puxa os marinheiros para a ilha dela.'],
        tasks: [item(`${IF}:earplugs`)],
        rewards: [xp(50)]
      }),
      quest('safira', {
        title: 'Safira',
        icon: `${IF}:sapphire_gem`,
        optional: true,
        ...at(5, 0),
        desc: ['A pedra azul dos biomas nevados.'],
        tasks: [item(`${IF}:sapphire_gem`)],
        rewards: [xp(100)]
      }),

      /* Companheiros */
      quest('hipogrifo', {
        title: 'Hipogrifo',
        icon: `${IF}:hippogryph_spawn_egg`,
        ...at(0, 1),
        desc: [
          'Metade águia, metade cavalo. Vive em colinas, picos, savanas e taigas.',
          '',
          'Jogue &6pés de coelho&r no chão perto dele até ele aceitar. Agachado + botão direito abre o inventário (sela, baú e armadura), e um graveto o manda ficar ou seguir. É a montaria voadora mais fácil de conseguir.'
        ],
        tasks: [conquista('tame_hippogryph')],
        rewards: [levels(5)]
      }),
      quest('hipocampo', {
        title: 'Hipocampo',
        icon: `${IF}:hippocampus_spawn_egg`,
        ...at(1, 1),
        desc: ['O cavalo do mar. Dê &6alga&r para domar e ponha uma sela: não há nada mais rápido na água. As &6Escamas Brilhantes&r que ele deixa fazem poção de respiração aquática.'],
        tasks: [conquista('tame_hippocampus')],
        rewards: [levels(3)]
      }),
      quest('anfiptero', {
        title: 'Anfíptero',
        icon: `${IF}:amphithere_feather`,
        ...at(2, 1),
        desc: ['A serpente emplumada das selvas. Derrube-a com flechas, suba nas costas dela e aguente firme até ela se acalmar.'],
        tasks: [conquista('tame_amphithere')],
        rewards: [levels(5)]
      }),
      quest('ovo_podre', {
        title: 'Ovo Podre',
        icon: `${IF}:rotten_egg`,
        optional: true,
        ...at(3, 1),
        desc: ['Um ovo que passou do ponto. Jogado, pode sair dele um filhote de cocatrice.'],
        tasks: [conquista('rotten_egg')],
        rewards: [xp(100)]
      }),
      quest('cocatrice', {
        title: 'Duelo de olhares',
        icon: `${IF}:cockatrice_spawn_egg`,
        ...at(4, 1),
        desc: ['A cocatrice das savanas fere só de olhar. Encare-a de volta, sem desviar, até ela ceder: ela vira sua. Se não quiser o duelo, use a Venda.'],
        tasks: [conquista('tame_cockatrice')],
        rewards: [levels(3)]
      }),
      achar('vila_fadas', 'Encontre uma vila das fadas', 'pixie_village', at(0, 2), 'Casinhas de cogumelo em florestas escuras, floridas e de bétulas.'),
      quest('fada', {
        title: 'Uma fada amiga',
        icon: `${IF}:pixie_wings`,
        ...at(1, 2),
        desc: ['Ofereça &6bolo&r a uma fada: ela passa a seguir você e dá efeitos bons.'],
        tasks: [conquista('tame_pixie')],
        rewards: [levels(3)]
      }),
      quest('frasco', {
        title: 'Fada no frasco',
        icon: `${IF}:pixie_dust`,
        optional: true,
        ...at(2, 2),
        desc: ['Um &6Frasco&r (vidro e tábuas) prende uma fada, que produz &6Pó de Fada&r com o tempo. O pó entra na &6Ambrosia&r.'],
        tasks: [conquista('jar_pixie')],
        rewards: [xp(200)]
      }),
      quest('varinha', {
        title: 'Varinha de Fada',
        icon: `${IF}:pixie_wand`,
        optional: true,
        ...at(3, 2),
        desc: ['Asas de fada, diamante e vara de blaze. Dispara raios e gasta Pó de Fada como munição.'],
        tasks: [conquista('pixie_wand')],
        rewards: [levels(3)]
      }),

      /* Monstros */
      ...covil(`${IF}:cyclops`, at(0, 3)),
      chefe(`${IF}:cyclops`, 'ciclope', 'Ciclope', conquista('kill_cyclops'), at(1, 3), ['Mora em cavernas à beira-mar, com as ovelhas dele.']),
      quest('disfarce', {
        title: 'Ninguém é meu nome',
        icon: `${IF}:sheep_chestplate`,
        optional: true,
        ...at(2, 3),
        desc: ['O truque de Ulisses: vestido com o &6Disfarce de Ovelha&r e andando agachado, o Ciclope acha que você é do rebanho.'],
        tasks: [item(`${IF}:sheep_chestplate`)],
        rewards: [xp(100)]
      }),
      quest('troll', {
        title: 'Troll',
        icon: `${IF}:troll_spawn_egg`,
        kind: 'chefe',
        ...at(3, 3),
        desc: ['Florestas, montanhas e cavernas geladas, à noite. Flecha quase não fura o couro dele: lute de perto, ou segure até o amanhecer, porque o &6sol o transforma em pedra&r.', '', 'O couro faz armadura contra projéteis.'],
        tasks: [conquista('kill_troll')],
        rewards: [levels(5)]
      }),
      quest('verme', {
        title: 'Verme da Areia',
        icon: `${IF}:deathworm_egg`,
        kind: 'chefe',
        ...at(4, 3),
        desc: ['Nada por baixo da areia dos desertos e engole quem anda em cima. Ele adora &6TNT&r: deixe uma acesa no caminho.', '', 'A quitina faz armadura, e um ovo dele choca um verme domado.'],
        tasks: [conquista('kill_deathworm')],
        rewards: [levels(5)]
      }),
      quest('estinfalo', {
        title: 'Pássaros de Estínfalo',
        icon: `${IF}:stymphalian_bird_spawn_egg`,
        kind: 'chefe',
        ...at(5, 3),
        desc: ['Bandos de bronze nos pântanos, que atiram as próprias penas. Leve escudo.', '', 'As penas viram a &6Flecha de Estínfalo&r, que voa reto, sem cair.'],
        tasks: [conquista('kill_stymphalian_bird')],
        rewards: [levels(5)]
      }),
      achar('templo', 'Encontre o Templo da Górgona', 'gorgon_temple', at(0, 4), 'Um templo em ruínas nas praias, cheio de estátuas que já foram aventureiros.'),
      quest('gorgona', {
        title: 'Cabeça de Górgona',
        icon: `${IF}:gorgon_spawn_egg`,
        kind: 'chefao',
        deps: ['venda'],
        hideDeps: true,
        ...at(1, 4),
        desc: [
          'Olhar nos olhos dela é morrer na hora, &cpetrificado&r. Entre com a &6Venda&r.',
          '',
          'A cabeça que ela deixa faz o mesmo com os outros: segure o botão direito e o alvo vira pedra. Só funciona uma vez.'
        ],
        tasks: [conquista('gorgon_head')],
        rewards: [levels(10)]
      }),
      achar('covil_hidra', 'Encontre a caverna da Hidra', 'hydra_cave', at(3, 4), 'Uma toca rasa nos pântanos, com crânios na entrada.'),
      quest('hidra', {
        title: 'Hidra',
        icon: `${IF}:hydra_spawn_egg`,
        kind: 'chefao',
        ...at(4, 4),
        desc: [
          'Corte uma cabeça e nascem duas. O remédio é &6fogo&r: com a hidra em chamas, o pescoço não cresce de novo. Ela só morre quando sobra uma cabeça.',
          '',
          'Deixa a presa (flecha que suga vida) e o &6Coração de Hidra&r, que regenera quem o carrega na barra quando está ferido.'
        ],
        tasks: [conquista('kill_hydra')],
        rewards: [levels(10)]
      }),
      achar('ilha', 'Encontre a ilha das Sereias', 'siren_island', at(0, 5), 'Ilhotas de pedra no meio do oceano. Se ouvir um canto, você está perto.'),
      quest('sereia', {
        title: 'Sereia',
        icon: `${IF}:siren_spawn_egg`,
        kind: 'chefe',
        deps: ['protetores'],
        hideDeps: true,
        ...at(1, 5),
        desc: ['O canto puxa você para o mar, e é lá que ela mostra os dentes. Vá de &6Protetores de Ouvido&r.'],
        tasks: [conquista('kill_siren')],
        rewards: [levels(5)]
      }),
      quest('serpente', {
        title: 'Serpente Marinha',
        icon: `${IF}:sea_serpent_spawn_egg`,
        kind: 'chefao',
        ...at(3, 5),
        desc: [
          'A dona do alto-mar, e &6muito rara&r por aqui: quase ninguém vai cruzar com uma. Quando ela saltar, acerte no ar.',
          '',
          'As escamas fazem a &6armadura da Maré&r, e as presas, o tridente.'
        ],
        tasks: [conquista('kill_sea_serpent')],
        rewards: [levels(15)]
      }),
      quest('tridente', {
        title: 'Tridente da Maré',
        icon: `${IF}:tide_trident`,
        kind: 'marco',
        deps: ['serpente'],
        ...at(4, 5),
        desc: ['Três Presas de Serpente Marinha, escamas, um diamante e um Osso de Dragão. Arremesse-o para completar.'],
        tasks: [conquista('use_tide_trident')],
        rewards: [levels(10)]
      }),
      achar('cemiterio', 'Encontre um cemitério', 'graveyard', at(0, 6), 'Lápides e uma capela em ruínas. Existe em quase todo bioma de terra.'),
      quest('fantasma', {
        title: 'Fantasma',
        icon: `${IF}:ghost_ingot`,
        deps: ['prata'],
        hideDeps: true,
        ...at(1, 6),
        desc: ['Só aparece nos cemitérios, à noite, e atravessa paredes. Espada de Prata.'],
        tasks: [conquista('kill_ghost')],
        rewards: [levels(3)]
      }),
      quest('lamina_fantasma', {
        title: 'Lâmina Fantasmagórica',
        icon: `${IF}:ghost_sword`,
        optional: true,
        deps: ['fantasma'],
        ...at(2, 6),
        desc: ['Espada de Osso de Dragão + &6Lingote Fantasmagórico&r (dos baús do cemitério). Cada golpe solta uma lâmina espectral.'],
        tasks: [item(`${IF}:ghost_sword`)],
        rewards: [levels(3)]
      }),
      achar('mausoleu', 'Encontre o Mausoléu', 'mausoleum', at(3, 6), 'Uma tumba de pedra escura nos biomas nevados, onde o Pavor espera.'),
      quest('lich', {
        title: 'Lich do Pavor',
        icon: `${IF}:dread_lich_spawn_egg`,
        kind: 'chefe',
        ...at(4, 6),
        desc: ['O mago morto do Mausoléu. Ele chama servos sem parar: passe por eles e vá direto nele.'],
        tasks: [kill(`${IF}:dread_lich`)],
        rewards: [levels(5)]
      }),

      /* Dragões */
      ...covil(`${IF}:fire_dragon`, at(0, 7)),
      chefe(`${IF}:fire_dragon`, 'dragao_fogo', 'Dragão de Fogo', kill(`${IF}:fire_dragon`), at(1, 7), ['Pousa em ninhos de terra queimada.']),
      quest('dragao_gelo', {
        title: 'Dragão de Gelo',
        icon: `${IF}:ice_dragon_spawn_egg`,
        kind: 'chefao',
        ...at(2, 7),
        desc: ['Planícies nevadas, taigas e picos. O sopro congela você num bloco de gelo. Ele nada, então água não é abrigo.', '', NOVO_TERRENO],
        tasks: [kill(`${IF}:ice_dragon`)],
        rewards: [levels(15)]
      }),
      quest('dragao_raio', {
        title: 'Dragão de Raio',
        icon: `${IF}:lightning_dragon_spawn_egg`,
        kind: 'chefao',
        ...at(3, 7),
        desc: ['Pântanos, selvas, savanas e mesas. O sopro é um raio contínuo: fique atrás de alguma coisa sólida e ataque quando ele parar.', '', NOVO_TERRENO],
        tasks: [kill(`${IF}:lightning_dragon`)],
        rewards: [levels(15)]
      }),
      quest('ossos', {
        title: 'O que sobra de um dragão',
        icon: `${IF}:dragonbone`,
        deps: [fogo],
        ...at(0, 8),
        desc: [
          'O corpo fica no chão. Clique nele com o &6botão direito&r várias vezes: saem escamas, ossos, carne e, no fim, o crânio e o coração.',
          '',
          '&6Antes de esvaziar,&r use garrafas de vidro no corpo para tirar o &csangue&r. Ele entra nas armas e no aço dracônico.'
        ],
        tasks: [item(`${IF}:dragonbone`)],
        rewards: [xp(200)]
      }),
      quest('ferramenta', {
        title: 'Ferramenta de osso',
        icon: `${IF}:dragonbone_sword`,
        deps: ['ossos'],
        ...at(1, 8),
        desc: ['Ossos de Dragão com cabo de &6Osso de Wither&r: melhor que diamante.'],
        tasks: [conquista('dragonbone_tool')],
        rewards: [levels(3)]
      }),
      quest('espada_sangue', {
        title: 'Espada batizada',
        icon: `${IF}:dragonbone_sword_fire`,
        deps: ['ferramenta'],
        ...at(2, 8),
        desc: ['Espada de osso + &6sangue de dragão&r. O de fogo queima, o de gelo congela, o de raio eletrocuta.'],
        tasks: [conquista('dragonbone_flaming_sword')],
        rewards: [levels(5)]
      }),
      quest('escamas', {
        title: 'Vestir as escamas',
        icon: `${IF}:dragonscales_red`,
        optional: true,
        deps: ['ossos'],
        ...at(3, 8),
        desc: ['As escamas fazem armadura da cor do dragão. O conjunto protege do sopro.'],
        tasks: [item(`${IF}:dragonscales_red`, { title: 'Escamas de dragão (qualquer cor serve para a armadura)' })],
        rewards: [levels(3)]
      }),

      /* Criação */
      quest('ovo', {
        title: 'Ovo de dragão',
        icon: `${IF}:dragonegg_red`,
        kind: 'marco',
        ...at(0, 9),
        desc: [
          'Quem guarda ovos são as fêmeas adultas, que dormem nas cavernas. Cada elemento choca de um jeito, em uns 3 dias:',
          '&6Fogo:&r o ovo em cima de um fogo que não apaga (netherrack).',
          '&bGelo:&r o ovo dentro d\'água. Ela congela em volta.',
          '&dRaio:&r o ovo a céu aberto, na chuva.',
          '',
          'Fique por perto quando chocar: o filhote é de quem estiver ali.'
        ],
        tasks: [conquista('dragon_egg')],
        rewards: [levels(10)]
      }),
      quest('refeicao', {
        title: 'Refeição de Dragão',
        icon: `${IF}:dragon_meal`,
        deps: ['ovo'],
        ...at(1, 9),
        desc: ['Ossos e carne. Faz o dragão crescer na hora, sem esperar os dias. Carne comum também serve, só que aos poucos.'],
        tasks: [conquista('dragon_meal')],
        rewards: [xp(200)]
      }),
      quest('cajado', {
        title: 'Cajado de Comando',
        icon: `${IF}:dragon_stick`,
        deps: ['ovo'],
        ...at(2, 9),
        desc: ['Um crânio de dragão na ponta de gravetos. Botão direito no seu dragão: ficar, seguir ou passear.'],
        tasks: [conquista('dragon_staff')],
        rewards: [xp(200)]
      }),
      quest('montar', {
        title: 'Montar no dragão',
        subtitle: 'A partir da terceira fase',
        icon: 'minecraft:saddle',
        kind: 'leitura',
        deps: ['refeicao'],
        ...at(3, 9),
        desc: [
          'Com o dragão crescido, agache e clique com o botão direito nele para subir.',
          '',
          '&6Pular&r decola e sobe, &e[X]&r desce, &e[R]&r solta o sopro, &e[V]&r morde e &e[F7]&r troca a câmera. Estas teclas só valem montado.',
          '',
          'O sopro do seu dragão também &cdestrói blocos&r. Terreno protegido (tecla &e[~]&r) não é atingido; o resto da casa é.'
        ],
        tasks: [check()],
        rewards: [xp(100)]
      }),
      quest('armadura_dragao', {
        title: 'Armadura de dragão',
        icon: `${IF}:dragonarmor_iron_head`,
        optional: true,
        deps: ['montar'],
        ...at(4, 9),
        desc: ['Quatro peças (cabeça, pescoço, corpo e cauda), do cobre ao aço dracônico, feitas de blocos de metal. Ponha pelo inventário do dragão.'],
        tasks: [conquista('dragonarmor')],
        rewards: [levels(3)]
      }),
      quest('flauta', {
        title: 'Flauta de osso',
        icon: `${IF}:dragon_flute`,
        optional: true,
        ...at(0, 10),
        desc: ['Dois Ossos de Dragão e um ferro. Faz os dragões domados em volta pousarem.'],
        tasks: [conquista('dragon_flute')],
        rewards: [xp(200)]
      }),
      quest('chifre', {
        title: 'Chifre de Dragão',
        icon: `${IF}:dragon_horn`,
        optional: true,
        ...at(1, 10),
        desc: ['Guarda o seu dragão inteiro no bolso. Botão direito nele para recolher, no chão para soltar. É o jeito educado de visitar a casa dos outros.'],
        tasks: [conquista('dragon_horn')],
        rewards: [levels(3)]
      }),
      quest('cristal', {
        title: 'Cristal de Invocação',
        icon: `${IF}:summoning_crystal_fire`,
        optional: true,
        ...at(2, 10),
        desc: ['Sangue de dragão, pérola do Ender, diamante e esmeralda. Botão direito liga o cristal ao seu dragão; depois, um clique o traz até você, desde que os dois estejam na mesma dimensão.'],
        tasks: [item(`${IF}:summoning_crystal_fire`)],
        rewards: [levels(3)]
      }),
      quest('mistura', {
        title: 'Aumentar a família',
        icon: `${IF}:fire_lily`,
        optional: true,
        deps: ['ovo'],
        ...at(3, 10),
        desc: ['Um casal adulto do mesmo elemento. Dê a &6Mistura de Lírio&r (tigela, vara de blaze e lírios do elemento deles) ao macho e depois à fêmea: ela faz um ninho e põe um ovo.'],
        tasks: [item(`${IF}:fire_stew`, { title: 'Mistura de Lírio (a do elemento do seu casal)' })],
        rewards: [levels(3)]
      }),

      /* Forja */
      quest('tijolo', {
        title: 'Tijolo de Forja',
        icon: `${IF}:dragonforge_fire_brick`,
        deps: ['ossos'],
        hideDeps: true,
        ...at(0, 11),
        desc: ['Tijolos de pedra com escamas de dragão. Use sempre o mesmo elemento na forja inteira: a forja de fogo só aceita sopro de fogo.'],
        tasks: [conquista('dragon_forge_brick')],
        rewards: [xp(200)]
      }),
      quest('nucleo', {
        title: 'Núcleo da Forja',
        icon: `${IF}:dragonforge_fire_core_disabled`,
        kind: 'estacao',
        deps: ['tijolo'],
        ...at(1, 11),
        desc: [
          'Oito tijolos em volta de um &6Coração de Dragão&r.',
          '',
          'A forja é um cubo de 3 × 3 × 3: o núcleo no centro, Blocos de Ossos de Dragão nos oito cantos, uma &6Abertura&r no meio de um dos lados e tijolos no resto.'
        ],
        tasks: [conquista('dragon_forge_core')],
        rewards: [levels(5)]
      }),
      quest('aco', {
        title: 'Aço Dracônico',
        icon: `${IF}:dragonsteel_fire_ingot`,
        kind: 'marco',
        deps: ['nucleo'],
        ...at(2, 11),
        desc: ['Lingote de ferro + sangue do mesmo elemento dentro da forja. Deixe o seu dragão de frente para a Abertura: ele sopra nela sozinho e o metal fica pronto.'],
        tasks: [conquista('dragonsteel')],
        rewards: [levels(10)]
      }),
      quest('arma_aco', {
        title: 'Forjado por dragão',
        icon: `${IF}:dragonsteel_fire_sword`,
        kind: 'final',
        size: 1.5,
        deps: ['aco'],
        ...at(3.25, 11),
        desc: ['Qualquer arma ou ferramenta de aço dracônico. Você caçou, criou e forjou: o capítulo é seu.'],
        tasks: [conquista('dragonsteel_weapon')],
        rewards: [levels(20)]
      })
    ]
  }
}
