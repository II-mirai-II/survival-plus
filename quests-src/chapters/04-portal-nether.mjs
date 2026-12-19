import { give, levels, xp } from '../../tools/lib/quests/dsl.mjs'
import { portalChapter } from '../lib/portal.mjs'

// Gerado dos requisitos do Dynamic Portals para o Nether (config/dynamicportals-common.toml).
export default (ctx) =>
  portalChapter(ctx, {
    key: 'portal_nether',
    group: 'jornada',
    cena: 'nether',
    dim: 'minecraft:the_nether',
    title: 'Portal do Nether',
    subtitle: 'Cinco chefes do Overworld abrem o Nether',
    icon: 'minecraft:obsidian',
    introTitle: 'O portal está apagado',
    intro: [
      'Neste servidor o portal do Nether &cnão acende&r de cara. O &6Dynamic Portals&r só libera a viagem depois que você derrota os chefes desta página.',
      '',
      'Aperte &e[P]&r &b[Radial › Portais]&r para abrir o painel do Dynamic Portals: ele mostra o que falta, com a contagem de cada requisito.',
      '',
      '&6Party:&r no mesmo painel dá para formar uma party. O progresso passa a ser de todos: um chefe derrotado por qualquer membro conta para a party inteira, e o portal abre para todos juntos.',
      '',
      'As missões desta página se completam sozinhas conforme o Dynamic Portals marca cada chefe, mesmo os derrotados antes de você abrir o livro.',
      '',
      'As missões de &7"Encontre..."&r são opcionais: servem para mostrar onde cada chefe mora.'
    ],
    unlockedTitle: 'Portal do Nether liberado',
    unlockedText: [
      'Todos os chefes foram derrotados. Agora o portal do Nether acende normalmente: moldura de obsidiana 4×5 e isqueiro.',
      '',
      'Leve armadura boa, comida e blocos para fazer pontes. Bússola comum não funciona lá dentro: marque o portal com um waypoint (&e[N]&r, ou &b[X]&r no mapa-múndi) antes de sair andando.'
    ],
    unlockedRewards: [levels(10), give('minecraft:flint_and_steel')],
    enterTitle: 'Entre no Nether',
    enterIcon: 'minecraft:netherrack',
    enter: [
      'Atravesse o portal. O Nether é quente, apertado e cheio de lava.',
      '',
      'Dicas para o primeiro passeio:',
      '&7-&r cama explode lá dentro; use âncora de renascimento se quiser renascer no Nether;',
      '&7-&r use ouro em alguma peça da armadura para os piglins não te atacarem;',
      '&7-&r o próximo capítulo, &6Era do Nether&r, mostra o caminho.'
    ],
    enterRewards: [xp(200), give('minecraft:golden_helmet')]
  })
