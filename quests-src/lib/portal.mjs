/**
 * Capítulos de portal, gerados dos requisitos do Dynamic Portals (config/dynamicportals-common.toml).
 *
 * Cada requisito ativo vira uma quest com tarefa de tag (a dp.* que o DP 3.1 grava quando o requisito está cumprido,
 * pela party ou sozinho). Ao lado dela, quando dá, uma quest opcional de "encontrar" a estrutura onde o chefe vive.
 * As quests de requisito não têm dependências: no modo flexible a quest só se completa depois delas.
 * No fim, "Portal liberado" (tag dp.<dim>.unlocked) e "Entre" (tarefa de dimensão).
 *
 * Chave das quests: sai do alvo (req_<alvo>, find_<alvo>), então mudar a ordem da config ou tirar um chefe não
 * muda o ID dos outros. Requisito sem dica em HINTS ainda gera a quest (texto genérico) e um AVISO no build.
 */
import { adv, check, dim, image, levels, mob, mobTexture, placa, quest, stage, structure, xp } from '../../tools/lib/quests/dsl.mjs'
import { unlockedTag } from '../../tools/lib/quests/dp.mjs'

const PEDESTAL = 'survivalplus:textures/gui/livro/pedestal.png'
export const BUSSOLA =
  'A &6Bússola do Explorador&r acha a estrutura para você: clique com o botão direito (&b[LT]&r), escolha a estrutura na lista e siga a agulha.'
export const NOVO_TERRENO = '&7As estruturas do Ice and Fire só existem em terreno novo: no nosso mundo, a mais de 2.000 blocos do centro.&r'

const K = (s) => s.replace(/[^a-z0-9]+/g, '_')

/* ------------------------------------------------------------------ dicas por alvo */
// region: cor do pedestal e da plaquinha. find: { adv } ou { structure } para a quest opcional. eye: olho do Cataclysm
// que aponta a estrutura. icon: ícone da quest do chefe. trofeu: o que ele deixa cair (ícone quando o retrato 3D já
// está no pedestal). tamanho: lado do retrato em casas (3,3; mais para bicho comprido). tier: mob | mini | boss | top.

export const HINTS = {
  /* Overworld: frio */
  'mowziesmobs:frostmaw': {
    region: 'frio', icon: 'mowziesmobs:frostmaw_spawn_egg', trofeu: 'mowziesmobs:ice_crystal', tier: 'boss',
    find: { structure: 'mowziesmobs:frostmaw_spawn', title: 'Encontre o Frostmaw dormindo' },
    where: 'Dorme encolhido em biomas gelados do Overworld, parecendo um monte de neve com pelo branco.',
    tip: 'Ele sopra gelo e ataca em área: lute em campo aberto, saia da frente do sopro e use arco quando der.'
  },
  'block_factorys_bosses:yeti': {
    region: 'frio', icon: 'block_factorys_bosses:yeti_spawn_egg', tier: 'boss',
    find: { structure: 'block_factorys_bosses:yeti_hideout', title: 'Encontre o esconderijo do Yeti' },
    where: 'Vive no Esconderijo do Yeti, nas planícies nevadas.',
    tip: 'Use a &eesquiva (Z)&r do Bosses\'Rise para escapar dos ataques em área.'
  },
  'legendary_monsters:frostbitten_golem': {
    region: 'frio', icon: 'legendary_monsters:frostbitten_golem_spawn_egg', tier: 'boss',
    find: { adv: 'legendary_monsters:locate_frostbitten_temple', title: 'Encontre o Templo Gélido' },
    where: 'Guarda o Templo Gélido, em planícies nevadas, taigas nevadas e picos de gelo.',
    tip: 'Leve comida boa e ataque nas pausas entre os golpes.'
  },
  'cataclysm:aptrgangr': {
    region: 'frio', icon: 'cataclysm:aptrgangr_spawn_egg', tier: 'mini',
    find: { adv: 'cataclysm:find_frosted_prison', title: 'Encontre a Prisão do Gelo' },
    eye: 'cataclysm:cursed_eye',
    where: 'Minichefe dos draugr: anda pelos andares da Prisão do Gelo e pelas ruínas abandonadas em volta dela, nas planícies nevadas.',
    tip: 'Ele bate forte e a prisão está cheia de draugr: limpe o caminho antes e não lute cercado.'
  },

  /* Overworld: seco */
  'block_factorys_bosses:sandworm': {
    region: 'seco', icon: 'block_factorys_bosses:sandworm_spawn_egg', trofeu: 'block_factorys_bosses:sandworm_gauntlet', tier: 'boss',
    find: { structure: 'block_factorys_bosses:sandworm_nest', title: 'Encontre o ninho do Verme da Areia' },
    where: 'Vive no Ninho do Verme, nos desertos.',
    tip: 'Ele se esconde na areia: fique em movimento e use a &eesquiva (Z)&r do Bosses\'Rise.'
  },
  'legendary_monsters:dune_sentinel': {
    region: 'seco', icon: 'legendary_monsters:dune_sentinel_spawn_egg', tier: 'boss',
    find: { adv: 'legendary_monsters:locate_ruined_pyramid', title: 'Encontre a Pirâmide Arruinada' },
    where: 'Desperta na Pirâmide Arruinada, nos desertos.',
    tip: 'É uma máquina de guerra resistente: leve a melhor arma que tiver e golpes críticos.'
  },
  'cataclysm:kobolediator': {
    region: 'seco', icon: 'cataclysm:kobolediator_spawn_egg', trofeu: 'cataclysm:kobolediator_skull', tier: 'mini',
    find: { adv: 'cataclysm:find_cursed_pyramid', title: 'Encontre a Pirâmide Amaldiçoada' },
    eye: 'cataclysm:desert_eye',
    where: 'O gladiador dos cobóletos fica nos andares de baixo da Pirâmide Amaldiçoada (deserto). Também aparece no Templo do Deserto do Cataclysm.',
    tip: 'Os cobóletos da pirâmide roubam itens da sua mão: as Luvas Grudentas do Cataclysm impedem.'
  },

  /* Overworld: verde */
  'legendary_monsters:overgrown_colossus': {
    region: 'verde', icon: 'legendary_monsters:overgrown_colossus_spawn_egg', trofeu: 'legendary_monsters:nature_crystal', tier: 'boss',
    find: { adv: 'legendary_monsters:locate_mossy_temple', title: 'Encontre o Templo Musgoso' },
    where: 'Dorme no Templo Musgoso, no meio das selvas.',
    tip: 'Cada golpe joga longe: lute longe de beiradas e mantenha distância entre os ataques.'
  },
  'legendary_monsters:ancient_guardian': {
    region: 'verde', icon: 'legendary_monsters:ancient_guardian_spawn_egg', tier: 'boss',
    find: { adv: 'legendary_monsters:locate_ancient_stronghold', title: 'Encontre o Forte Ancestral' },
    where: 'Guarda o Forte Ancestral, em florestas escuras e taigas.',
    tip: 'Ande de lado e ataque depois de cada golpe; não fique parado na frente dele.'
  },
  'mowziesmobs:umvuthi': {
    region: 'verde', icon: 'mowziesmobs:sol_visage', tier: 'boss',
    find: { structure: 'mowziesmobs:umvuthana_grove', title: 'Encontre um Bosque Umvuthana' },
    where: 'O pássaro do sol mora no alto do Bosque Umvuthana, nas savanas, cercado pelos guerreiros mascarados.',
    tip: 'Derrote os guardas antes, ou entre disfarçado com uma máscara Umvuthana na cabeça.'
  },
  'mowziesmobs:ferrous_wroughtnaut': {
    region: 'verde', icon: 'mowziesmobs:wrought_helmet', tier: 'boss',
    find: { structure: 'mowziesmobs:wrought_chamber', title: 'Encontre a Câmara do Wroughtnaut' },
    where: 'Fica parado numa câmara de pedra subterrânea do Overworld, com uma grade na entrada.',
    tip: 'A armadura dele só cede pelas costas. Desvie quando ele erguer o machado: depois do golpe ele fica preso e vulnerável.'
  },

  'iceandfire:cyclops': {
    region: 'agua', icon: 'iceandfire:cyclops_spawn_egg', trofeu: 'iceandfire:cyclops_eye', tier: 'boss',
    find: { structure: 'iceandfire:cyclops_cave', title: 'Encontre a caverna do Ciclope' },
    where: 'Mora em cavernas à beira-mar, nas praias, guardando o rebanho de ovelhas dele. De vez em quando um ciclope anda solto pelas planícies.',
    tip: 'Uma flecha no olho o deixa cego: ele perde você de vista e bate pior. Não deixe que ele o agarre, a mordida é fortíssima.'
  },

  /* Overworld: água e vilas */
  'minecraft:elder_guardian': {
    region: 'agua', icon: 'minecraft:sponge', tamanho: 4.6, tier: 'mini',
    find: { structure: 'betteroceanmonuments:ocean_monument', title: 'Encontre um Monumento Oceânico' },
    where: 'Há três em cada Monumento Oceânico, nos oceanos profundos.',
    tip: 'Leve poção de respiração aquática e leite: ele aplica Fadiga de Mineração em quem está por perto.'
  },
  'minecraft:pillager': {
    region: 'agua', icon: 'minecraft:crossbow', tier: 'mob',
    find: { structure: 'minecraft:pillager_outpost', title: 'Encontre um Posto Avançado' },
    where: 'Ficam nos Postos Avançados e andam em patrulhas pelo mundo.',
    tip: 'O capitão (com o estandarte) deixa cair a Garrafa Sinistra. Bebê-la perto de uma vila começa uma invasão: só faça isso se quiser a briga.'
  },

  /* Nether e invocações (portal do End) */
  'minecraft:wither': {
    region: 'nether', icon: 'minecraft:nether_star', tier: 'top',
    where: 'Não existe no mundo: é invocado com 4 blocos de areia ou terra das almas em forma de T e 3 crânios de esqueleto wither em cima.',
    tip: 'Invoque longe da base e das vilas, de preferência no subsolo. Leve leite contra o Efeito Wither, poções de cura e muita comida.'
  },
  'minecraft:warden': {
    region: 'nether', icon: 'minecraft:echo_shard', tier: 'top',
    find: { adv: 'deeperdarker:main/find_ancient_city', title: 'Encontre uma Cidade Ancestral' },
    where: 'Surge na Cidade Ancestral, no Abismo Profundo (bem abaixo do nível do mar), quando os guinchadores de sculk são ativados três vezes.',
    tip: 'Ele é cego e acha você pelo som e pelo cheiro. Para o Dynamic Portals ele precisa morrer: prepare armadura de diamante ou netherita e arco.'
  },
  'minecraft:blaze': {
    region: 'nether', icon: 'minecraft:blaze_rod', tier: 'mob',
    find: { structure: 'betterfortresses:fortress', title: 'Encontre uma Fortaleza do Nether' },
    where: 'Nascem nos geradores das Fortalezas do Nether.',
    tip: 'Poção de resistência ao fogo resolve metade da luta. As varas de blaze servem para poções e para os Olhos do Ender.'
  },
  'minecraft:wither_skeleton': {
    region: 'nether', icon: 'minecraft:wither_skeleton_skull', tier: 'mob',
    find: { structure: 'betterfortresses:fortress', title: 'Encontre uma Fortaleza do Nether', share: 'minecraft:blaze' },
    where: 'Patrulham as Fortalezas do Nether.',
    tip: 'Guarde os crânios que caírem: três deles invocam o Wither. Pilhagem (Looting) aumenta a chance.'
  },
  'minecraft:ghast': {
    region: 'nether', icon: 'minecraft:ghast_tear', tier: 'mob',
    where: 'Voam pelos Ermos do Nether e pelos Vales das Almas.',
    tip: 'Rebata a bola de fogo com um golpe ou uma flecha. Um arco com Força resolve de longe.'
  },
  'minecraft:piglin_brute': {
    region: 'nether', icon: 'minecraft:golden_axe', tier: 'mini',
    find: { structure: 'minecraft:bastion_remnant', title: 'Encontre um Bastião em Ruínas' },
    where: 'Guarda os Bastiões em Ruínas.',
    tip: 'Ao contrário dos piglins comuns, armadura de ouro não o acalma. Ele não renasce: lute com calma.'
  },
  'cataclysm:ignis': {
    region: 'nether', icon: 'cataclysm:ignis_spawn_egg', trofeu: 'cataclysm:ignitium_ingot', tamanho: 4, tier: 'top',
    find: { adv: 'cataclysm:find_burning_arena', title: 'Encontre a Arena do Fogo' },
    eye: 'cataclysm:flame_eye',
    where: 'A luta acontece na Arena do Fogo, nos Ermos do Nether: ponha Cinzas Flamejantes no Altar de Fogo para invocá-lo. As cinzas caem dos Fantasmas Incendiados da arena.',
    tip: 'Resistência ao fogo é obrigatória. Leve poções de cura e escudo.'
  },
  'cataclysm:netherite_monstrosity': {
    region: 'nether', icon: 'cataclysm:netherite_monstrosity_spawn_egg', trofeu: 'cataclysm:monstrous_horn', tamanho: 4, tier: 'top',
    find: { adv: 'cataclysm:find_soul_black_smith', title: 'Encontre a Forja das Almas' },
    eye: 'cataclysm:monstrous_eye',
    where: 'Dorme na Forja das Almas, no Nether, e acorda quando você chega perto.',
    tip: 'Resistência ao fogo e espaço para correr. Ataque quando ela terminar uma investida.'
  },
  'block_factorys_bosses:underworld_knight': {
    region: 'nether', icon: 'block_factorys_bosses:underworld_knight_spawn_egg', tier: 'top',
    find: { structure: 'block_factorys_bosses:underworld_arena', title: 'Encontre a Arena do Submundo' },
    where: 'Helvar espera numa arena subterrânea dos Ermos do Nether e dos Vales das Almas.',
    tip: 'Use a &eesquiva (Z)&r do Bosses\'Rise contra as investidas.'
  },
  'legendary_monsters:lava_eater': {
    region: 'nether', icon: 'legendary_monsters:lava_eater_spawn_egg', tier: 'top',
    find: { adv: 'legendary_monsters:locate_lava_eater', title: 'Encontre o Ninho do Devora-Lava' },
    where: 'Vive no Ninho do Devora-Lava, nos Ermos do Nether.',
    tip: 'Resistência ao fogo é obrigatória. Atraia-o para longe da lava.'
  },
  'legendary_monsters:withered_abomination': {
    region: 'nether', icon: 'legendary_monsters:withered_horn', tier: 'top',
    find: { adv: 'legendary_monsters:locate_soul_fortress_remains', title: 'Encontre as Ruínas da Fortaleza da Alma' },
    where: 'Guarda as Ruínas da Fortaleza da Alma, nos Vales das Almas e Ermos do Nether.',
    tip: 'Ele aplica Wither: leve leite e poções de cura.'
  },

  /* Overworld difícil (portal do End) */
  'cataclysm:ancient_remnant': {
    region: 'seco', icon: 'cataclysm:ancient_remnant_spawn_egg', trofeu: 'cataclysm:remnant_skull', tamanho: 4, tier: 'top',
    find: { adv: 'cataclysm:find_cursed_pyramid', title: 'Encontre a Pirâmide Amaldiçoada', share: 'cataclysm:kobolediator' },
    eye: 'cataclysm:desert_eye',
    where: 'Dorme no fundo da Pirâmide Amaldiçoada, no deserto. Para acordá-lo, escave com o pincel a areia suspeita da câmara dele.',
    tip: 'Ele é enorme e investe: use as colunas da câmara para se proteger.'
  },
  'cataclysm:maledictus': {
    region: 'frio', icon: 'cataclysm:maledictus_spawn_egg', tier: 'top',
    find: { adv: 'cataclysm:find_frosted_prison', title: 'Encontre a Prisão do Gelo', share: 'cataclysm:aptrgangr' },
    eye: 'cataclysm:cursed_eye',
    where: 'O cavaleiro espectral desperta no Túmulo Amaldiçoado, no andar mais fundo da Prisão do Gelo.',
    tip: 'Leve escudo, poções de cura e Proteção na armadura.'
  },
  'cataclysm:the_harbinger': {
    region: 'verde', icon: 'cataclysm:the_harbinger_spawn_egg', trofeu: 'cataclysm:witherite_block', tamanho: 4, tier: 'top',
    find: { adv: 'cataclysm:find_ancient_factory', title: 'Encontre a Fábrica Ancestral' },
    eye: 'cataclysm:mech_eye',
    where: 'Está desligado no fundo da Fábrica Ancestral, no subsolo do Overworld. Uma Estrela do Nether o liga: derrote o Wither antes.',
    tip: 'Ele dispara lasers: mantenha-se em movimento e ataque quando ele parar.'
  },
  'cataclysm:the_leviathan': {
    region: 'agua', icon: 'cataclysm:the_leviathan_spawn_egg', tier: 'top',
    find: { adv: 'cataclysm:find_sunken_city', title: 'Encontre a Cidade Abissal' },
    eye: 'cataclysm:abyss_eye',
    where: 'A luta é na Cidade Abissal, no fundo dos oceanos profundos: ponha um Sacrifício Abissal no Altar do Abismo.',
    tip: 'Respiração aquática, Proteção e Agilidade Aquática são obrigatórias. Tridente com Lealdade rende muito.'
  },
  'block_factorys_bosses:kraken': {
    region: 'agua', icon: 'block_factorys_bosses:kraken_spawn_egg', trofeu: 'block_factorys_bosses:kraken_tooth', tier: 'top',
    find: { structure: 'block_factorys_bosses:kraken_ship', title: 'Encontre o Navio do Kraken' },
    where: 'Nerakyss ataca perto do Navio do Kraken, nos oceanos profundos.',
    tip: 'Lute do convés, não na água. Respiração aquática garante se cair.'
  },
  'iceandfire:fire_dragon': {
    region: 'nether', icon: 'iceandfire:fire_dragon_spawn_egg', trofeu: 'iceandfire:dragonbone', tamanho: 4.6, tier: 'top',
    find: { structure: 'iceandfire:fire_dragon_roost', title: 'Encontre o ninho de um Dragão de Fogo' },
    where: 'Os mais novos pousam em ninhos de terra queimada, a céu aberto, em desertos, planícies, selvas e mesas. Os antigos dormem em cavernas, no subsolo dos mesmos biomas, sobre uma montanha de ouro. Qualquer idade vale.',
    tip: 'Resistência ao fogo, arco e armadura boa. Ele destrói o terreno em volta: lute longe da base. O capítulo &6Ice and Fire&r ensina a se preparar.'
  },
  'block_factorys_bosses:infernal_dragon': {
    region: 'verde', icon: 'block_factorys_bosses:infernal_dragon_spawn_egg', tier: 'top',
    find: { structure: 'block_factorys_bosses:dragon_tower', title: 'Encontre a Torre do Dragão' },
    where: 'Ashlord mora no alto da Torre do Dragão, em planícies, selvas, pântanos e savanas.',
    tip: 'Ele cospe fogo do alto: resistência ao fogo, arco e muitas flechas.'
  },
  'legendary_monsters:cloud_golem': {
    region: 'frio', icon: 'legendary_monsters:cloud_golem_spawn_egg', trofeu: 'legendary_monsters:air_rune', tier: 'top',
    find: { adv: 'legendary_monsters:locate_cloudy_temple', title: 'Encontre o Templo Nebuloso' },
    where: 'Guarda o Templo Nebuloso, nos picos e prados das montanhas.',
    tip: 'Ele lança raios. Leve blocos para não cair da montanha e Queda Suave nas botas.'
  },
  'legendary_monsters:posessed_paladin': {
    region: 'verde', icon: 'legendary_monsters:posessed_paladin_spawn_egg', trofeu: 'legendary_monsters:soul_great_sword', tamanho: 4, tier: 'top',
    find: { adv: 'legendary_monsters:locate_abandoned_crypt', title: 'Encontre a Cripta Abandonada' },
    where: 'Fica na arena da Cripta Abandonada, um reino desmoronado no subsolo de florestas e planícies.',
    tip: 'Ele aguenta muito: espada com Afiação alta e poções de força.'
  }
}

// cor de cada região (pedestal, plaquinha)
const REGION_COLOR = { verde: '#7BCB5B', seco: '#E0B04A', frio: '#8FD8FF', agua: '#4FA3E0', nether: '#F0703A' }

const REWARD = {
  mob: () => [xp(100)],
  mini: () => [levels(5)],
  boss: () => [levels(10)],
  top: () => [levels(15)]
}

/**
 * Moldura desenhada com imagens em volta da quest "Portal liberado" (no centro, em y = mid). Cada bloco ocupa uma
 * casa do livro. O miolo (o portal aceso) só aparece depois que o portal é liberado.
 */
const PORTAL_FRAME = {
  // portal do Nether de pé: 5 × 6 blocos de obsidiana, miolo 3 × 4 (a engrenagem de "Portal liberado", tamanho 2,
  // fica com folga dentro)
  'minecraft:the_nether': {
    halfW: 2.5,
    halfH: 3,
    images: (mid) => [
      image('minecraft:block/nether_portal', { key: 'miolo', x: 0, y: mid, w: 3, h: 4, alpha: 220, after: 'unlocked' }),
      ...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].flatMap((r) => [-2, 2].map((c) => image('minecraft:block/obsidian', { key: `obs_${c}_${r}`, x: c, y: mid + r }))),
      ...[-1, 0, 1].flatMap((c) => [-2.5, 2.5].map((r) => image('minecraft:block/obsidian', { key: `obs_${c}_${r}`, x: c, y: mid + r })))
    ]
  },
  // portal do End visto de cima: anel de 12 molduras (5 × 5 sem os cantos), miolo 3 × 3 de estrelas
  'minecraft:the_end': {
    halfW: 2.5,
    halfH: 2.5,
    images: (mid) => {
      const ring = []
      for (let c = -2; c <= 2; c++) for (let r = -2; r <= 2; r++) if ((Math.abs(c) === 2) !== (Math.abs(r) === 2)) ring.push([c, r])
      return [
        image('minecraft:textures/entity/end_portal.png', { key: 'miolo', x: 0, y: mid, w: 3, h: 3, alpha: 230, after: 'unlocked' }),
        ...ring.map(([c, r]) => image('minecraft:block/end_portal_frame_top', { key: `moldura_${c}_${r}`, x: c, y: mid + r })),
        // o olho em cada moldura acende junto com o portal
        ...ring.map(([c, r]) => image('minecraft:block/end_portal_frame_eye', { key: `olho_${c}_${r}`, x: c, y: mid + r, order: 1, after: 'unlocked' }))
      ]
    }
  }
}

/**
 * Lugar de cada chefe em volta do portal, que fica no centro (0, 0). Até 5: um arco por cima. Mais que isso: fileiras
 * dos dois lados (e um no alto, se sobrar).
 */
function slots(n, halfH) {
  if (n <= 5) {
    const arco = { 1: [0], 2: [-2, 2], 3: [-2, 0, 2], 4: [-3, -2, 2, 3], 5: [-3, -2, 0, 2, 3] }[n]
    const at = { 0: [0, -halfH - 3.75], 2: [6.75, -3.75], 3: [12, 0] }
    return arco.map((s) => ({ x: Math.sign(s) * at[Math.abs(s)][0], y: at[Math.abs(s)][1] }))
  }
  const top = n % 2 ? [{ x: 0, y: -halfH - 3.75 }] : []
  const half = (n - top.length) / 2
  const rows = half <= 4 ? 2 : 3
  const cols = Math.ceil(half / rows)
  const out = []
  for (let r = 0; r < rows; r++) {
    const y = (r - (rows - 1) / 2) * 6 - 0.75
    const line = Array.from({ length: cols }, (_, c) => r + c * rows).filter((i) => i < half)
    const xs = line.map((_, c) => 6.75 + c * 5.25)
    out.push(...[...xs].reverse().map((x) => ({ x: -x, y })), ...xs.map((x) => ({ x, y })))
  }
  return [...top, ...out]
}

/**
 * opts: key, group, dim, title, subtitle, icon, intro (texto da primeira quest), unlockedText, enter (texto da
 * quest de entrar), enterRewards, unlockedRewards, cena (fundo animado)
 */
export function portalChapter(ctx, opts) {
  // Como o DP: criatura ou item que não existe no jogo é ignorado (o DP avisa no log e pula a linha).
  const exists = (r) => !ctx.reg || r.type === 'adv' || (r.type === 'kill' ? ctx.reg.entities : ctx.reg.items).has(r.target)
  const all = ctx.dp[opts.dim] ?? []
  for (const r of all.filter((r) => !exists(r))) ctx.warn(`${opts.key}: ${r.target} não existe no pack; o Dynamic Portals ignora esse requisito, e a missão não foi criada.`)
  const reqs = all.filter(exists)
  if (!reqs.length) return null // portal sem requisitos: o DP não trava, o capítulo não existe
  const frame = PORTAL_FRAME[opts.dim] ?? PORTAL_FRAME['minecraft:the_nether']
  const pos = slots(reqs.length, frame.halfH)
  const topo = pos.some((p) => p.x === 0) // há um chefe acima do portal
  const quests = [
    quest('intro', {
      title: opts.introTitle,
      subtitle: `${reqs.length} requisitos do Dynamic Portals`,
      icon: opts.icon,
      kind: 'intro',
      x: topo ? -12 : 0,
      y: topo ? -frame.halfH - 3.75 : -frame.halfH - 2.25,
      desc: opts.intro,
      tasks: [check()],
      rewards: [xp(50)]
    })
  ]
  const images = frame.images(0)
  const finds = new Map() // alvo compartilhado -> chave da quest de encontrar
  const reqKeys = []
  // a ordem dos chefes no desenho é a da lista do toml
  reqs.forEach((r, i) => {
    const h = HINTS[r.target]
    const name = ctx.name(r.target)
    const { x, y } = pos[i]
    if (!h) ctx.warn(`${opts.key}: requisito ${r.type} ${r.target} sem dica em quests-src/lib/portal.mjs (a missão sai com texto genérico).`)
    const rk = `req_${K(r.target)}`
    reqKeys.push(rk)
    const color = REGION_COLOR[h?.region] ?? '#E8B85A'
    const retrato = r.type === 'kill' && (!ctx.reg || ctx.reg.textures.has(mobTexture(r.target)))
    if (!retrato) ctx.warn(`${opts.key}: ${r.target} sem retrato 3D em resourcepacks-src/Mirai Livro (livro/mobs): o pedestal sai vazio.`)
    const baixo = retrato ? 2.25 : 0 // a missão fica no pé do pedestal
    // o chefe acima do portal tem a linha saindo por baixo: nele, o nome vai para o lado da missão
    const noTopo = x === 0 && reqs.length > 1
    const nomeEm = noTopo ? { x: x - 1.8, y: y + baixo - 0.1 } : { x, y: y + baixo + 1.05 }
    const feitoEm = noTopo ? { x: x - 1.8, y: y + baixo + 0.5 } : { x, y: y + baixo + 1.65 }
    images.push(
      image(PEDESTAL, { key: `pedestal_${rk}`, x, y: y + 1.35, w: 3.4, h: 1.1, color, alpha: 210, order: 1 }),
      ...(retrato ? [mob(r.target, { key: `retrato_${rk}`, x, y: y + 1.45 - (h?.tamanho ?? 3.3) / 2, size: h?.tamanho ?? 3.3, order: 2, quest: rk, hover: name })] : []),
      placa(name.split(',')[0], { key: `nome_${rk}`, ...nomeEm, color, quest: rk, th: 0.26 }),
      placa('Derrotado', { key: `feito_${rk}`, ...feitoEm, color: '#5FD36A', quest: rk, th: 0.22, after: rk })
    )

    // Sem dependências: no modo flexible a missão só se completa depois das dependências, e o requisito do DP
    // não pode esperar por uma missão opcional (nem pelo "lido" da introdução). A de "encontrar" fica ao lado.
    if (h?.find && !(h.find.share && finds.has(h.find.share))) {
      const fk = `find_${K(r.target)}`
      finds.set(r.target, fk)
      const eyeLine = h.eye ? [`Atalho: o &6${ctx.name(h.eye)}&r do Cataclysm, quando jogado, voa na direção dela.`] : []
      quests.push(
        quest(fk, {
          title: h.find.title,
          icon: 'explorerscompass:explorerscompass',
          optional: true,
          x: x + (x < 0 ? -1.5 : 1.5), // do lado de fora: a linha até o portal sai pelo de dentro
          y: y + baixo,
          desc: [
            h.where,
            '',
            BUSSOLA,
            ...eyeLine,
            ...(r.target.startsWith('iceandfire:') ? ['', NOVO_TERRENO] : [])
          ],
          tasks: [h.find.adv ? adv(h.find.adv) : structure(h.find.structure)],
          rewards: [xp(50)]
        })
      )
    }

    const what =
      r.type === 'kill' ? (r.count > 1 ? `Derrote ${r.count} × ${name}` : `Derrote: ${name}`) : r.type === 'item' ? `Obtenha: ${name}` : `Conquista: ${r.target}`
    quests.push(
      quest(rk, {
        title: what,
        subtitle: h ? undefined : r.target,
        icon: (retrato && h?.trofeu) || h?.icon || (r.type === 'item' ? r.target : 'minecraft:iron_sword'),
        // mob comum (ou vários): círculo; chefe: losango, maior no topo da lista
        kind: r.count > 1 || !h || h.tier === 'mob' ? undefined : h.tier === 'top' ? 'chefao' : 'chefe',
        size: 1.25,
        x,
        y: y + baixo,
        desc: [
          ...(h ? [h.where, '', `&7Dica:&r ${h.tip}`, ''] : []),
          r.count > 1
            ? `O Dynamic Portals conta as mortes da party inteira. Quando o total chegar a ${r.count}, esta missão se completa sozinha.`
            : 'Quando você (ou alguém da sua party do Dynamic Portals) derrotar, esta missão se completa sozinha.'
        ],
        tasks: [stage(r.tag, { title: r.count > 1 ? `${r.count} × ${name} (Dynamic Portals)` : `${name} (Dynamic Portals)` })],
        rewards: (REWARD[h?.tier ?? 'boss'] ?? REWARD.boss)()
      })
    )
  })

  quests.push(
    quest('unlocked', {
      title: opts.unlockedTitle,
      icon: opts.icon,
      kind: 'final',
      x: 0,
      y: 0,
      deps: reqKeys,
      desc: opts.unlockedText,
      tasks: [stage(unlockedTag(opts.dim), { title: 'Portal liberado (Dynamic Portals)' })],
      rewards: opts.unlockedRewards ?? [levels(10)]
    }),
    quest('enter', {
      title: opts.enterTitle,
      icon: opts.enterIcon ?? opts.icon,
      kind: 'marco',
      x: 0,
      y: frame.halfH + 1.5,
      deps: ['unlocked'],
      desc: opts.enter,
      tasks: [dim(opts.dim)],
      rewards: opts.enterRewards ?? [xp(200)]
    })
  )

  return {
    key: opts.key,
    group: opts.group,
    title: opts.title,
    subtitle: opts.subtitle,
    icon: opts.icon,
    cena: opts.cena,
    autofocus: 'unlocked', // a tela abre com o portal no meio e os chefes em volta
    quests,
    images
  }
}

