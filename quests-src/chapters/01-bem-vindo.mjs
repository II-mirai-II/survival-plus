import { check, give, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Primeiro contato: o livro, as regras da casa e as teclas que todo mundo precisa conhecer.
export default {
  key: 'bem_vindo',
  group: 'inicio',
  title: 'Bem-vindo ao Survival Plus',
  subtitle: 'Comece por aqui',
  icon: 'ftbquests:book',
  autofocus: 'mapa',
  centrar: true, // é o capítulo que abre com o livro
  // quem leva a outra missão fica no meio; quem vai direto para "Comece" fica nas pontas, e nenhuma linha cruza ícone
  pos: {
    livro: [0, 0.75],
    servidor: [2.25, -5.25],
    soul_debt: [2.25, -3.75],
    dynamic_portals: [2.25, -2.25],
    jei: [2.25, -0.75],
    mapa: [2.25, 1.5],
    voz: [2.25, 3.75],
    graficos: [2.25, 5.25],
    legenda: [2.25, 6.75],
    party: [3.75, -2.25],
    jade: [3.75, -0.75],
    waystones: [3.75, 0.75],
    terrenos: [3.75, 2.25],
    ping: [3.75, 3.75],
    comecar: [11.25, 0.75]
  },
  explorar: { x: 6.75, y: 6.75, quests: ['titulos', 'ranking', 'controle'], nome: 'Para conhecer' },
  quests: [
    quest('livro', {
      title: 'O livro de missões',
      subtitle: 'Seu guia pelos mods do pack',
      icon: 'ftbquests:book',
      kind: 'intro',
      desc: [
        'Este pack tem mais de 150 mods. O livro de missões existe para você não se perder: cada capítulo mostra um pedaço do jogo, na ordem em que ele costuma aparecer.',
        '',
        '&e[L]&r abre e fecha o livro (&b[Radial › Missões]&r no controle). Também há um botão no canto do inventário.',
        '',
        'Teclas em &e[amarelo]&r são do teclado; em &b[azul]&r, do controle. O &b[Radial]&r é o menu redondo do &b[D-pad →]&r.',
        '',
        '&6Como funciona:&r',
        '&7-&r a maioria das missões se completa sozinha quando você faz o que ela pede (pegar um item, achar um lugar, derrotar um chefe), até coisas feitas antes de abrir o livro;',
        '&7-&r as missões só de leitura têm uma caixinha: clique nela quando terminar de ler;',
        '&7-&r recompensas não caem sozinhas: clique nelas para resgatar;',
        '&7-&r a ordem é sugestão. O que você fizer fora de ordem também conta.',
        '',
        'Dentro do livro: &eCtrl+F&r procura uma missão, e clicar num item da missão (&b[A]&r) abre a receita dele no JEI.'
      ],
      tasks: [check()],
      rewards: [xp(50), give('minecraft:bread', 8)]
    }),

    quest('servidor', {
      title: 'Regras da casa',
      icon: 'minecraft:clock',
      deps: ['livro'],
      desc: [
        'O servidor fica ligado &etodos os dias, das 8h às 4h da madrugada&r. Fora disso a máquina dorme e o jogo não conecta.',
        '',
        'O chat do jogo aparece no Discord do grupo, com a cabeça da sua skin, e o canal de status mostra se o servidor está aberto. Segure &e[Tab]&r para ver quem está jogando, com o ping e o título de cada um.',
        '',
        'O mundo tem cópia de segurança de hora em hora enquanto há gente online. Mesmo assim, nada de destruir o que é dos outros.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('soul_debt', {
      title: 'Morrer aqui custa caro',
      subtitle: 'Soul Debt: a dívida da alma',
      icon: 'minecraft:totem_of_undying',
      deps: ['livro'],
      desc: [
        'Ao morrer, &ao inventário não cai no chão&r: você renasce com tudo.',
        '',
        'Em troca, você paga uma &cdívida&r: uma tela mostra duas pilhas sorteadas do seu inventário, e você escolhe uma delas para perder. Cada tipo de item entra uma vez só no sorteio.',
        '',
        '&aNunca entram no sorteio:&r mochilas, veículos, netherita, relíquias e o que vem de chefes, dragões e criaturas raras. O resto, até o equipamento de diamante, pode ser cobrado.',
        '',
        'Moral da história: carregar muita coisa valiosa diferente aumenta o que está em jogo. Guarde o que não precisa no baú (ou na mochila).'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('dynamic_portals', {
      title: 'Portais trancados',
      subtitle: 'Dynamic Portals',
      icon: 'minecraft:obsidian',
      deps: ['livro'],
      desc: [
        'O Nether e o End começam &ctrancados&r. O portal só acende depois que você (ou sua party) derrota uma lista de chefes.',
        '',
        '&e[P]&r &b[Radial › Portais]&r abre o painel do Dynamic Portals, com o que falta para cada portal.',
        '',
        'Os capítulos &6Portal do Nether&r e &6Portal do End&r, no grupo Jornada, mostram cada chefe da lista, onde ele mora e como enfrentá-lo.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('party', {
      title: 'Jogar em grupo',
      subtitle: 'Duas parties diferentes',
      icon: 'minecraft:white_banner',
      deps: ['dynamic_portals'],
      desc: [
        'Existem &6duas&r parties no pack, e vale a pena criar as duas com as mesmas pessoas:',
        '',
        '&6Party do Dynamic Portals&r (&e[P]&r &b[Radial › Portais]&r): divide o progresso dos portais. Um chefe derrotado por qualquer membro conta para todos.',
        '',
        '&6Equipe do FTB&r (botão de equipe no inventário, ou &e/ftbteams party create <nome>&r e depois &e/ftbteams party invite <jogador>&r): divide o progresso deste livro. As missões completadas valem para a equipe inteira, e cada um resgata a própria recompensa.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('jei', {
      title: 'Como se faz isso?',
      subtitle: 'JEI e Advanced Loot Info',
      icon: 'minecraft:crafting_table',
      deps: ['livro'],
      desc: [
        'A lista de itens à direita do inventário é o &6JEI&r. Passe o mouse num item e use:',
        '&7-&r &e[R]&r: como fabricar;',
        '&7-&r &e[U]&r: para que serve;',
        '&7-&r &e[A]&r: favoritar (aparece à esquerda);',
        '&7-&r &eCtrl+F&r: procurar. Comece com &e@&r para buscar por mod, como &e@cataclysm&r.',
        '',
        'No controle, leve o cursor até um item da lista: &b[A]&r mostra como fabricar e &b[X]&r para que serve.',
        '',
        'O &6Advanced Loot Info&r põe no JEI o que cai de cada criatura e o que vem nos baús de cada estrutura. Use &e[U]&r &b[X]&r num item para descobrir onde achá-lo.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('jade', {
      title: 'O que é isso?',
      subtitle: 'Jade',
      icon: 'minecraft:spyglass',
      deps: ['jei'],
      desc: [
        'Olhe para qualquer bloco ou criatura: o &6Jade&r mostra no topo da tela o nome, o mod de onde veio e informações úteis (vida, progresso de fornalhas, crescimento de plantas).',
        '',
        'Segure &e[Shift]&r para ver mais detalhes.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('mapa', {
      title: 'Nunca mais se perder',
      subtitle: 'Minimapa e mapa-múndi do Xaero',
      icon: 'minecraft:filled_map',
      deps: ['livro'],
      desc: [
        'O minimapa fica no canto da tela e mostra os outros jogadores a qualquer distância.',
        '',
        '&7-&r &e[M]&r &b[Radial › Mapa]&r: mapa-múndi, com tudo o que você já explorou;',
        '&7-&r &e[N]&r: cria um waypoint (marcador) onde você está. No controle, abra o mapa-múndi e use &b[X]&r no lugar para criar o waypoint;',
        '&7-&r &e[U]&r: lista dos waypoints;',
        '&7-&r &eShift+Y&r: ajustes do minimapa.',
        '',
        'Marque sua base, os portais e cada estrutura interessante. Quando morrer, um waypoint marca o lugar sozinho.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('terrenos', {
      title: 'Proteja sua base',
      subtitle: 'Open Parties and Claims',
      icon: 'minecraft:oak_fence_gate',
      deps: ['mapa'],
      desc: [
        'Marque os chunks da sua casa e só você e a sua equipe do FTB mexem neles. Ninguém de fora abre baú, quebra ou põe bloco; explosão, fogo e até &cdragão&r também não quebram nada ali.',
        '',
        '&7-&r No mapa-múndi (&e[M]&r &b[Radial › Mapa]&r), clique com o &ebotão direito&r num chunk para protegê-lo, ou arraste com ele para marcar vários;',
        "&7-&r &e[~]&r (ao lado do Ç; no teclado americano é &e[']&r) abre o menu de terrenos, com os limites e o que os outros podem fazer no seu.",
        '',
        'Cada jogador protege até 500 chunks. Um monstro ainda entra e ataca você: a proteção é dos blocos.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('waystones', {
      title: 'Viagem rápida',
      subtitle: 'Obeliscos (Waystones)',
      icon: 'waystones:waystone',
      deps: ['mapa'],
      desc: [
        'Os &6Obeliscos&r aparecem nas vilas e também podem ser fabricados. Clique com o botão direito para ativar. &aObelisco ativado ou colocado por alguém entra na lista de todo mundo&r: de qualquer um você viaja para os outros, sem precisar ir até lá antes.',
        '',
        'A viagem custa um pouco de experiência, conforme a distância. Os do Nether e do End aparecem depois que você abre o portal deles.',
        '',
        'Quer um reservado? Use &eShift + clique direito&r no seu obelisco e troque &fVisível para Todos&r por &fVisível ao Ativar&r: ele só aparece para quem for até lá.',
        '',
        'O &6Pergaminho de Retorno&r leva você de volta ao último obelisco usado; o &6Pergaminho de Teletransporte&r abre a lista de destinos de qualquer lugar.'
      ],
      tasks: [check()],
      rewards: [xp(50), give('waystones:return_scroll')]
    }),

    quest('voz', {
      title: 'Fale com a galera',
      subtitle: 'Simple Voice Chat',
      icon: 'minecraft:note_block',
      deps: ['livro'],
      desc: [
        'O chat de voz é de proximidade: quem está perto ouve você, e o som vem da direção certa.',
        '',
        '&e[O]&r abre o menu do chat de voz: escolha o microfone, o modo (falar segurando a tecla ou por detecção de voz) e o volume de cada pessoa.',
        '',
        'No controle, segure &b[D-pad ←]&r para falar.',
        '',
        'No mesmo menu dá para criar um grupo de voz e conversar com os amigos a qualquer distância.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('ping', {
      title: 'Olha ali!',
      subtitle: 'Ping Wheel',
      icon: 'minecraft:target',
      deps: ['voz'],
      desc: [
        'O &6Ping Wheel&r marca um ponto no mundo para todo mundo ver: aperte o &ebotão lateral do mouse&r (Botão 5) olhando para o lugar, ou use &b[Radial › Marcar local]&r. Dá para trocar a tecla em Controles.',
        '',
        'Ótimo para apontar um minério, um baú ou o chefe que vocês vão enfrentar.',
        '',
        'Quer marcar só para o seu grupo? Combinem um nome e cada um digita &e/pingwheel channel <nome>&r. Para voltar a marcar para todos: &e/pingwheel channel ""&r.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('graficos', {
      title: 'Bonito ou rápido',
      subtitle: 'Shader e desempenho',
      icon: 'minecraft:glass',
      deps: ['livro'],
      desc: [
        '&e[K]&r liga e desliga o shader. Se o jogo ficar pesado numa luta, desligar o shader é o jeito mais rápido de ganhar FPS.',
        '',
        'No Mirai Launcher, a página &eShaders&r tem oito shaders com fotos para comparar e o nível certo para o seu PC. Em &eConfigurações&r, dá para ligar um medidor de FPS no canto da tela.',
        '',
        'Tocha na mão ilumina o caminho, e o som ecoa nas cavernas. &e[F3]&r mostra FPS e coordenadas, em português.',
        '',
        'Segure &e[C]&r para dar zoom.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('controle', {
      title: 'Prefere controle?',
      subtitle: 'Controlify',
      icon: 'minecraft:lever',
      optional: true,
      deps: ['graficos'],
      desc: [
        'Ligue um controle de Xbox, PlayStation ou similar: o &6Controlify&r reconhece sozinho, com mira assistida e menus adaptados. Os textos do livro usam os nomes do Xbox; no PlayStation, &bA&r = Xis, &bB&r = Bola, &bX&r = Quadrado e &bY&r = Triângulo.',
        '',
        '&6No mundo:&r &b[A]&r pula, &b[RT]&r ataca, &b[LT]&r usa, &b[LB]&r/&b[RB]&r trocam o item, &b[Y]&r abre o inventário, &b[X]&r troca de mão, &b[B]&r abre a mochila e &b[View]&r (segurar) escava o veio inteiro. O analógico esquerdo pressionado corre; o direito pressionado agacha.',
        '',
        '&6D-pad:&r &b[↑]&r chat, &b[↓]&r solta o item, &b[←]&r (segurar) fala no voice, &b[→]&r abre o &b[Radial]&r: Mapa, Portais, Marcar local, Missões, Construção, Habilidade do capacete, Sair da aeronave e Câmera.',
        '',
        '&6Nos menus:&r &b[A]&r clica, &b[X]&r é o botão direito, &b[Y]&r move a pilha e &b[B]&r volta.',
        '',
        'Zoom, shader, habilidades de armadura e outras teclas de mods começam sem botão: ligue em &eOpções > Controlify > Controles&r.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('titulos', {
      title: 'Títulos',
      subtitle: 'Um nome abaixo do seu nick',
      icon: 'minecraft:name_tag',
      optional: true,
      deps: ['livro'],
      desc: [
        'Todo mundo começa como &7Novato&r. Cada capítulo completo deste livro dá um título novo, e alguns marcos também: derrotar o Dragão do Ender, 100 horas de jogo...',
        '',
        'O livro anda com o time inteiro, mas &6o título é só de quem fez&r: junte os itens, ajude a derrotar os chefes, entre nas estruturas e abra as missões de leitura você também. Só os dois capítulos de portal valem para o time todo.',
        '',
        '&e[Shift+L]&r ou &e/titulo&r abre a tela de títulos. Escolha qual usar: ele aparece abaixo do seu nick para quem estiver perto, e no &e[Tab]&r para todo mundo.',
        '',
        'Cada título dá um &aefeito pequeno&r enquanto está em uso (um pouco mais de alcance, de armadura, de fôlego...). Só vale o título em uso, então escolha o que combina com o que você vai fazer.',
        '',
        'Cada título tem &6três inscrições&r: a segunda abre com 3 dias de uso, e a terceira, com 7. Escolha qual mostrar nos três botões do alto da tela.',
        '',
        'Na tela, passe o mouse num título para ver o efeito e o que falta para você.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('ranking', {
      title: 'Ranking do servidor',
      subtitle: 'Quem está no topo ganha um prêmio',
      icon: 'minecraft:golden_helmet',
      optional: true,
      deps: ['livro'],
      desc: [
        '&e[Shift+Tab]&r ou &e/ranking&r abre os placares: horas de jogo, criaturas, chefes, blocos quebrados, itens fabricados, distância, peixes, títulos e mortes.',
        '',
        'O &61º lugar&r de cada placar ganha um &aprêmio pequeno&r enquanto ficar no topo: um pouco mais de armadura, de velocidade, de XP... A tela mostra o prêmio de cada um. Só o de mortes não dá nada.',
        '',
        'O líder também ganha um &6título de campeão&r, com uma coroa, para mostrar abaixo do nick (escolha no &e[Shift+L]&r). Ele também tem três inscrições, que abrem com 3 e com 7 dias seguidos no topo, e some quando outra pessoa assume.',
        '',
        'Vale tudo o que você já fez no servidor, desde o primeiro dia. Chefe derrotado conta para todos que ajudaram na luta.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('legenda', {
      title: 'Como ler o livro',
      subtitle: 'Formas e cores',
      icon: 'minecraft:spyglass',
      deps: ['livro'],
      desc: [
        'A forma de cada missão diz o que ela é:',
        '',
        '&7-&r &ehexágono&r: a abertura do capítulo;',
        '&7-&r &closango&r: um chefe (o contorno fica vermelho até ele cair);',
        '&7-&r &6engrenagem grande&r: um marco, o fim de uma etapa;',
        '&7-&r engrenagem pequena: uma bancada ou máquina nova;',
        '&7-&r quadrado de cantos redondos: só ler e marcar;',
        '&7-&r círculo pequeno e apagado: opcional, para quem quer ir além;',
        '&7-&r &dcoração&r: um segredo. Ele só aparece depois da missão anterior.',
        '',
        'As cores das linhas e dos contornos:',
        '&7-&r &averde&r: feito;',
        '&7-&r &6dourado&r: dá para fazer agora;',
        '&7-&r &bciano&r: em andamento;',
        '&7-&r &7cinza&r: ainda trancado.',
        '',
        'Clique numa missão para ver o caminho dela: as linhas que levam até ela e as que saem dela começam a andar.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    quest('comecar', {
      title: 'Pronto para começar',
      icon: 'minecraft:oak_sapling',
      kind: 'marco',
      deps: ['servidor', 'soul_debt', 'party', 'jade', 'waystones', 'terrenos', 'ping', 'graficos', 'legenda'],
      desc: [
        'Você já conhece o básico. O livro tem cinco grupos de capítulos:',
        '',
        '&aInício&r: este capítulo e a &6Qualidade de vida&r (mochila, mineração em veio, construção rápida).',
        '&6Jornada&r: a espinha do pack, do primeiro dia no Overworld até depois do End, com os chefes que abrem cada portal. Comece pela &6Era do Overworld&r.',
        '&cAventura&r: um capítulo por mod de chefes e exploração (Cataclysm, Mowzie\'s, Legendary Monsters, Bosses\'Rise, Ice and Fire, oceanos, estruturas, fauna, ilagers).',
        '&dCasa&r: cozinha, armazenamento e decoração.',
        '&bTecnologia&r: Create e seus addons, aviação e o Ad Astra, até outros planetas.',
        '',
        'Os capítulos conversam entre si: uma missão com seta é um atalho para a mesma missão em outro capítulo.'
      ],
      tasks: [check()],
      rewards: [xp(200), give('minecraft:cooked_beef', 16)]
    })
  ]
}
