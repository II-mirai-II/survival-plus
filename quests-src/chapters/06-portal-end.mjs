import { give, levels, xp } from '../../tools/lib/quests/dsl.mjs'
import { portalChapter } from '../lib/portal.mjs'

// Gerado dos requisitos do Dynamic Portals para o End (config/dynamicportals-common.toml).
export default (ctx) =>
  portalChapter(ctx, {
    key: 'portal_end',
    group: 'jornada',
    dim: 'minecraft:the_end',
    title: 'Portal do End',
    subtitle: 'O Nether e os chefes difíceis que abrem o End',
    icon: 'minecraft:end_portal_frame',
    introTitle: 'O portal do End também está trancado',
    intro: [
      'Achar a Fortaleza (stronghold) e encher o portal com Olhos do Ender não basta: o &6Dynamic Portals&r só deixa entrar no End depois dos requisitos desta página.',
      '',
      'Desta vez a lista mistura o Nether (blazes, esqueletos wither, ghasts, piglin bárbaro) com os chefes mais duros do Overworld e do Nether, mais o Wither e o Warden.',
      '',
      'Acompanhe tudo no painel do Dynamic Portals com &e[P]&r &b[Radial › Portais]&r. Com party, cada chefe derrotado conta para todos.',
      '',
      'As missões de &7"Encontre..."&r são opcionais e mostram onde cada um mora.'
    ],
    unlockedTitle: 'Portal do End liberado',
    unlockedText: [
      'Todos os requisitos foram cumpridos. Agora o portal da Fortaleza funciona: ponha os 12 Olhos do Ender na moldura e pule.',
      '',
      '&cAtenção:&r no End não há volta pelo portal até matar o Dragão ou morrer. Leve blocos, arco, muitas flechas, abóbora na cabeça contra os endermen e poções de queda suave se tiver.'
    ],
    unlockedRewards: [levels(15), give('minecraft:ender_eye', 4)],
    enterTitle: 'Entre no End',
    enterIcon: 'minecraft:end_stone',
    enter: [
      'Pule no portal. Você chega numa plataforma de obsidiana perto da ilha central, onde o Dragão do Ender espera.',
      '',
      'O próximo capítulo, &6Era do End&r, explica a luta e o que vem depois.'
    ],
    enterRewards: [xp(300), give('minecraft:carved_pumpkin')]
  })
