# Livro de missões (FTB Quests)

O livro de missões guia os jogadores pelos mods do pack. Ele abre com a tecla **L** ou pelo botão no inventário.

O livro é gerado por código: a fonte fica em `quests-src/`, e `node tools/build.mjs` grava `config/ftbquests/quests/`. **Ninguém edita `config/ftbquests/quests/` à mão nem pelo editor do jogo.** A pasta é regravada inteira a cada build: o build apaga os arquivos que deixaram de existir, e o servidor e o launcher fazem o mesmo ao atualizar.

## Como gerar

| Comando | O que faz |
|---|---|
| `node tools/quests.mjs` | Gera e valida só o livro, em segundos. Usa os jars que o build já deixou em `.cache/jars`. |
| `node tools/quests.mjs --no-check` | Gera sem conferir os ids contra os jars. |
| `node tools/build.mjs` | Build completo do pack. Gera o livro antes de montar os manifestos. |

Com erro de validação, a pasta de saída não é tocada, e o build termina com ERROS.

## Estrutura

```
quests-src/
  pack.mjs                 título, ícone, configurações gerais e grupos (ordem dos grupos)
  chapters/NN-nome.mjs     um capítulo por arquivo, na ordem do nome
  lib/portal.mjs           gerador dos capítulos de portal + dicas de cada chefe (HINTS)
  lib/refs.mjs             ligações que dependem da config do DP: dpQuest, dpFind, boss, bossKey
  lib/faixas.mjs           faixa(): moldura com o nome de uma região, nos capítulos desenhados em grade
resourcepacks-src/Mirai Livro/   tema do livro (cores, fundo, painéis) e as texturas das molduras e plaquinhas
tools/art/livro-fundo.py   gera as texturas de resourcepacks-src/Mirai Livro (python + Pillow)
tools/lib/quests.mjs       compilador: IDs, layout, validação e gravação
tools/lib/quests/          dsl.mjs (ajudantes), snbt.mjs, registry.mjs (ids dos jars), vanilla.mjs, dp.mjs
```

## Escrever uma missão

```js
import { adv, check, give, item, levels, quest, xp } from '../../tools/lib/quests/dsl.mjs'

quest('mochila', {
  title: 'Uma mochila de verdade',
  subtitle: 'Sophisticated Backpacks',
  icon: 'sophisticatedbackpacks:backpack',
  deps: ['intro'],                   // chaves do mesmo capítulo, ou 'capitulo/quest'
  desc: ['Linha 1', '', 'Linha 3'],  // '' = linha em branco; cores com &e ... &r
  tasks: [item('sophisticatedbackpacks:backpack')],
  rewards: [xp(100)]
})
```

**Tarefas:**
- `item(id, { count })`: ter o item; não consome.
- `kill(entidade, n)`.
- `adv(conquista)`: retroativa, conta o que o jogador já fez.
- `structure(id)`, `dim(id)`, `biome(id)`: estar no lugar.
- `stage(tag)`: ter a tag de jogador.
- `check()`: o jogador marca depois de ler.

**Recompensas:** `xp(pontos)`, `levels(n)`, `give(id, n)`.

**Opções da missão:**
- `x`, `y`: posição manual; sem elas, o layout é automático, pela profundidade das dependências;
- `kind`: o papel da missão, que define formato, tamanho e cor (ver "Visual"); `size` e `shape` explícitos ainda vencem;
- `optional`;
- `secret`: missão secreta (coração lilás), que só aparece depois que as dependências se completam. É sempre opcional;
- `tags`: tags extras para o tema;
- `hideDeps`;
- `minDeps`;
- `invisible`.

**Grupos:** Início, Jornada (a espinha, com os portais do DP), Aventura (um capítulo por mod de chefes e exploração), Casa e Tecnologia. A ordem fica em `pack.mjs`.

**Links entre capítulos:** `link('capitulo/quest', { x, y, size, shape })` põe no capítulo uma cópia visual de uma missão de outro capítulo. O progresso é o da original: nada se completa duas vezes. Use link em vez de repetir uma missão: um chefe aparece na espinha e no capítulo do mod dele, mas a missão é uma só. No layout automático, o link entra como nó sem dependências, e a missão local que depende do alvo fica à direita dele.

**Chefes do DP:** nunca escreva `portal_end/req_...` à mão. Use `quests-src/lib/refs.mjs`:
- `boss(ctx, alvo, missaoLocal, pos)`: link para a missão do portal, ou a missão local quando o chefe sai da config do DP;
- `bossKey(ctx, alvo, chaveLocal)`: a chave certa para `deps`;
- `dpFind(ctx, alvo)`: a missão "encontre o covil" do portal, ou `null`.

Capítulos que usam isso exportam uma função `(ctx) => ({ ... })` em vez de um objeto.

**Dependências travam a conclusão.** O livro usa o modo `flexible`: a tarefa conta fora de ordem, mas a missão só se completa depois que as dependências se completam. Por isso:
- uma missão que o jogador pode cumprir a qualquer momento (requisito do DP, chefe, estrutura) não depende de leitura nem de missão opcional;
- missão opcional nunca é dependência de outra;
- as laterais de um capítulo dependem da raiz dele, não umas das outras. Os capítulos Nether e End começam por "chegar na dimensão" justamente para isso;
- dependência de outro capítulo só quando a tarefa já implica a outra missão: o saque de um chefe depende do chefe; um item do Nether depende de `nether/chegada`. Se não implica, a missão fica sem dependência e só é posta ao lado (posição manual ou link);
- a introdução de cada capítulo novo é uma missão de leitura solta, sem dependentes.

**Escolha da tarefa:** prefira a que conta o passado. Use `adv` quando o mod tem conquista ("derrotar X", "encontrar Y"), `item` sem consumir, e `check` para as missões só de leitura.

**Recompensas modestas:**
- missão simples: 50 a 100 de XP;
- etapa média: 3 a 5 níveis;
- chefe: 10 a 20 níveis.

Itens só quando ajudam no próximo passo. Nunca saque de chefe nem equipamento de fim de jogo.

**Texto:** em pt-BR. O jogo chama as quests de "missões". Cada missão diz o que é, onde achar, a tecla e uma dica. Nada de inventar mecânica: confira no jar (lang, conquistas, estruturas) ou deixe genérico.

- Rótulos em dourado separam as partes de um texto longo: `'&6Onde:&r ...'`.
- Uma linha só com `---` vira quebra de página. Texto com mais de 800 caracteres e sem `---` é quebrado sozinho, no parágrafo mais perto do meio.
- A introdução de cada capítulo ganha no topo a textura do ícone dela, quando ele é um item com textura própria.
- Ícone no meio da frase não existe no FTB Quests 1.21.1: só imagem em linha própria (`{image:ns:textures/... width:32 height:32 align:center}`).

## Visual

**Papéis (`kind`):** o formato diz o que a missão é, sem precisar ler. A legenda para o jogador é a missão "Como ler o livro", no Bem-vindo.

| `kind` | Formato | Uso |
|---|---|---|
| `intro` | hexágono 1.5 | apresentação do capítulo (sozinha, à esquerda) |
| `chefe` / `chefao` | losango 1.25 / 1.5, contorno vermelho | chefes; `chefao` para os de fim de jogo |
| `marco` / `final` | engrenagem 1.5 / 2, contorno dourado | etapas grandes; `final` para o fim de um capítulo |
| `estacao` | engrenagem 1 | bancadas e máquinas |
| `leitura` | quadrado arredondado | só `check()` (automático) |
| `opcional` | círculo 0.8, apagado | automático com `optional` |
| `segredo` | coração 0.8, lilás | automático com `secret` |

As cores por papel saem das tags (`chefe`, `marco`, `opcional`, `segredo`) no tema do resource pack **Mirai Livro**. Com duas tags na mesma missão, vale a seção que vem primeiro no arquivo do tema. O tema é global: fundo, cores das linhas e dos textos valem para todos os capítulos.

**Layout automático:** grade de 0.75. As colunas seguem a profundidade das dependências (da esquerda para a direita); as opcionais ficam abaixo da principal de que dependem; um link fica na altura média das missões que dependem dele; a introdução solta fica à esquerda, centrada.

**Imagens no capítulo:** `images: [image(textura, opções)]`. A textura é um png (`ns:textures/....png`) ou um sprite do atlas de blocos (`minecraft:block/obsidian`); o build confere se ela existe. Opções:
- `x`, `y`, `w`, `h`, `rotation`, `color`, `alpha` (0 a 255), `order` (quem fica por cima);
- `near: 'chave'`: posição relativa a uma missão ou link, depois do layout;
- `hover`: texto ao passar o mouse; `text`: escrito em cima da imagem (`align`, `shadow`);
- `quest: 'chave'`: clicar abre a missão;
- `after: 'chave'`: a imagem só aparece depois que essa missão se completa (o portal acende, por exemplo).

O FTB desenha as linhas de dependência por baixo das imagens: não ponha imagem opaca em cima de um caminho.

**Escala:** `w` e `h` usam a mesma medida de `x` e `y`, então duas imagens 1 × 1 a uma casa de distância encostam. O FTB desenha imagens e missões menores que a grade: com o `quest_spacing` padrão do tema (1,0), uma imagem de 10 casas cobre só 8,6. Por isso o gerador grava o tamanho multiplicado por 1,75/1,5 (`IMG_K` em `tools/lib/quests.mjs`). Pela mesma conta, uma missão de tamanho 1 ocupa 0,86 casa na tela. Se o tema mudar o `quest_spacing`, mude `QUEST_SPACING` no gerador.

**Fundo do capítulo:** `fundo: { texture, alpha, color, tile, margin }` cobre a área das missões com uma textura do jogo, apagada nas bordas. Cada capítulo usa a de seu tema (estantes no Bem-vindo, netherrack no Portal do Nether, invólucro de andesito no Create...).

**Molduras e plaquinhas** (em `images`, calculadas pelo gerador depois do layout):
- `moldura('Nome', { color, area: { x: [a, b], y: [c, d] }, rotulo, alinhar, hover })`: moldura em volta de tudo cujo centro cai na área (missões, links, plaquinhas, imagens), do tamanho real de cada coisa e com folga. O nome fica dentro: numa coluna à esquerda (`rotulo: 'esquerda'`, o padrão) ou numa plaquinha sobre a borda de cima (`'topo'`). Molduras com o mesmo `alinhar` dividem as bordas laterais e a coluna do nome, e ficam com o mesmo vão entre si: o gerador sobe ou desce a de baixo, junto com tudo que está abaixo dela.
- `placa('Texto', { x, y, near, color, quest })`: plaquinha com texto. A largura sai do texto, então a letra tem o mesmo tamanho em todas. Com `quest`, clicar abre a missão.
- `...faixa('Nome', { color, rows: [r0, r1], cols: [c0, c1], hover })` de `quests-src/lib/faixas.mjs`: a moldura de uma região nos capítulos em grade de 1.5 (os covis do Cataclysm, os biomas do Mowzie's), com `alinhar` comum a todas as faixas do capítulo.

A borda é montada em pedaços (miolo esticado, quatro traços por cima e um rebite em cada canto): uma textura só, esticada, deixaria a borda mais grossa no lado comprido. O FTB encolhe o texto de uma imagem até caber nela; por isso o texto vai numa imagem transparente do tamanho exato dele.

**Capítulos de portal:** a moldura (obsidiana no Nether, o anel do portal do End) é desenhada com imagens em volta de "Portal liberado". O miolo do portal acende quando o portal é liberado (`after`).

**Mapa do livro** (`01b-mapa.mjs`): um capítulo-índice com links para a entrada de cada capítulo, na estrada da Jornada, e os grupos Aventura, Casa e Tecnologia em volta. Capítulo novo: ponha um link nele.

**Missões secretas:** para conquistas escondidas dos mods (as piadas do Create, por exemplo). Ficam invisíveis até a dependência se completar, e o texto dá só uma pista.

**Ver sem abrir o jogo:** o tema precisa do resource pack. Para conferir de verdade, `test-server --stay` com `test-client --join=localhost:25599`.

## IDs: a regra que não pode quebrar

O ID de cada capítulo, missão, tarefa e recompensa sai da **chave** (sha1 de `capítulo/missão/t0`...). O progresso dos jogadores fica salvo no servidor (`world/ftbquests/`) preso a esses IDs. Por isso:

- **nunca mude a chave** de um capítulo ou de uma missão já publicada: isso zera o progresso dela;
- tarefas e recompensas usam a posição na lista (`t0`, `r0`...). Para reordenar sem perder o progresso, passe `{ key: 't0' }` com a chave antiga;
- trocar título, texto, ícone, posição, dependências ou recompensa não mexe no progresso.

## Validação

O build recusa:
- item, criatura, conquista, estrutura, dimensão ou bioma que não existem nos jars do lado do servidor (mods `ambos` e `servidor`, mais `mods/`) nem no Minecraft;
- chave repetida, dependência inexistente ou em ciclo;
- missões sobrepostas;
- missão sem tarefa;
- opção desconhecida em `quest()` ou `image()`, `kind` desconhecido;
- textura de imagem ou de fundo que não existe nos jars, no Minecraft ou em `resourcepacks-src/`.

## Dynamic Portals

Os capítulos **Portal do Nether** e **Portal do End** saem de `config/dynamicportals-common.toml`. Para cada requisito ativo, o gerador cria:
- uma missão com tarefa de tag, sem dependências (ver "Dependências travam a conclusão");
- ao lado dela, quando a tabela `HINTS` de `quests-src/lib/portal.mjs` conhece o lugar, uma missão opcional de "encontrar" a estrutura onde o chefe vive. As duas não se ligam: a de "encontrar" é só a dica de onde ir.

O capítulo termina em "Portal liberado" (depende de todos os requisitos) e "Entre na dimensão".

O DP 3.1 grava o progresso como tags de jogador (`:` vira `.`):
- `dp.<dimensão>.unlocked`: o portal está liberado para o jogador;
- `dp.<dimensão>.kill.<alvo>`, `dp.<dimensão>.item.<alvo>`, `dp.<dimensão>.adv.<alvo>`: o requisito está cumprido. Com party, vale o progresso da party.

A tarefa de tag do FTB Quests confere essas tags sozinha a cada poucos segundos. Sem um mod de stages, o FTB Library lê as tags de jogador do vanilla.

Para ver as tags de alguém: `/tag <jogador> list`.

`/dp debug reset` tira as tags, mas não desfaz as missões já completas: o FTB não volta atrás. Para isso, use `/ftbquests change_progress`.

**Mudou a config do DP? Rode o build de novo.** Um chefe novo sem dica em `HINTS` gera um AVISO, e a missão sai com texto genérico: escreva a dica.

## Equipes

O progresso do livro é por equipe do FTB Teams (`/ftbteams party create <nome>`), e cada jogador resgata a própria recompensa (`default_reward_team: false`). Isso não tem relação com a party do Dynamic Portals (tecla P). O capítulo Bem-vindo explica as duas aos jogadores.

## Comandos de op úteis

| Comando | Para |
|---|---|
| `/ftbquests editing_mode` | Liga o modo de edição no livro. Só para testar: as edições somem no próximo build. |
| `/ftbquests change_progress <jogador> reset\|complete <id>` | Zera ou completa uma missão de alguém. |
| `/ftbquests reload` | Relê `config/ftbquests/quests/` sem reiniciar. |
| `/dp debug complete nether <jogador>` | Completa os requisitos do portal; as missões do capítulo de portal acompanham. |
