# Escavar

Parte do mod único do grupo ([README](../README.md)).

O modo de quebrar do **Effortless Building** vale para qualquer bloco, e não só para os que o jogador colocou naquela sessão, com um preço e um tamanho justos para cada ferramenta. Quem decide é o servidor; o limite e a escolha da ferramenta valem também no jogo de cada um, para a prévia mostrar o que vai sair.

## Regras

A cada abertura do servidor, a parte define quatro opções do Effortless Building, por cima do que estiver em `world/effortlessbuilding/server_config.json`:

| Opção | Valor | O que faz |
|---|---|---|
| `survivalOnlyPlacedBlocks` | `false` | Qualquer bloco pode ser escavado |
| `survivalRequireTools` | `true` | Precisa da ferramenta certa no inventário |
| `survivalUseDurability` | `true` | Cada bloco gasta a durabilidade dela |
| `survivalMaxHardness` | `50` | A obsidiana (50) sai; a ardósia reforçada das cidades ancestrais (55), não |

Elas moram no código, e não no arquivo do mundo, para nunca valerem sem as travas abaixo. O alcance (32 blocos) e o limite para **colocar** (2.000 blocos por vez) são os do mod: construir já custa os próprios blocos.

## O preço de escavar

| Na mão | Blocos por vez |
|---|---|
| Nada (com a ferramenta certa no inventário), madeira ou ouro | 64 |
| Pedra | 128 |
| Ferro | 256 |
| Diamante | 512 |
| Netherita | 1.024 |

- **Sem ferramenta que sirva, 16 por vez.** Terra, areia e madeira saem sem ferramenta, só com fome. Sem este limite, compensava mais não ter pá nem machado. Vale para o bloco sem a ferramenta certa no inventário, com a mão vazia ou com outra coisa na mão. Uma picareta na mão escava terra pelo limite dela, porque gasta a própria durabilidade.
- **O nível sai do que a ferramenta minera,** e não do nome dela: assim valem as ferramentas dos outros mods. O número fica perto da durabilidade de cada uma: uma ação grande gasta de um terço a metade da ferramenta de diamante ou netherita.
- **A ferramenta da mão vem primeiro.** Se ela não serve para o bloco, vale a primeira do inventário que servir (a pá para a terra no meio da pedra). O mod olhava só a ordem do inventário e podia gastar uma picareta guardada.
- **A ferramenta nunca quebra na escavação:** com 1 ponto de durabilidade ela é poupada, a escavação para e o jogador é avisado. Na terra e na madeira, saem no máximo mais 16 depois disso.
- **Fome:** 0,02 por bloco, 4 vezes a de quebrar à mão, porque sai tudo de uma vez. Uma ação de 1.024 blocos vale uns 5 pontos de comida (2 coxas e meia).
- Flores, tochas e mato não gastam durabilidade, como no jogo.

Os números estão no alto de `Escavar.java`. Medido no servidor de teste em 25/12/2026: 1.024 blocos em 57 ms, 512 em 42 ms.

## Mão vazia e bloco recusado

Com uma forma escolhida (inclusive a Single), o clique esquerdo é do mod quando a mão está vazia ou com bloco, balde ou ferramenta. Com espada, arco ou comida na mão, vale o clique normal.

- **Mão vazia:** usa a ferramenta certa que estiver no inventário, no limite de 64.
- **Bloco que o mod recusa** (pedra sem picareta, baú, bloco duro demais): vale a quebra normal do jogo. Antes, o mod recusava e também travava a quebra normal, e o clique não fazia nada.

## Travas

O Effortless Building troca os blocos direto, sem avisar os outros mods. Sozinha, a liberação deixaria qualquer um desmontar a base protegida dos outros. Por isso:

- **Terrenos do Open Parties and Claims:** ficam de fora os blocos que o jogador não poderia mexer à mão. Vale para quebrar, colocar, desfazer e refazer. Dono, party e exceções do terreno passam normalmente. Antes desta parte, já dava para *colocar* blocos em terreno alheio.
- **Blocos inquebráveis** (bedrock, moldura do portal do End) e líquidos ficam.
- **Conteúdo:** a mochila ou a shulker quebrada vem com o que tinha dentro. Blocos com conteúdo só entram se o jogador desligar a proteção deles no menu do mod.
- **Desfazer:** só devolve o que vale 1 item. Trigo maduro, laje dupla e um bloco trocado por outro não voltam, porque o mod cobrava 1 item e devolvia o bloco inteiro.

Bloco escavado assim não dá experiência nem conta no Ranking.

## Código

- `Escavar`: as regras e as travas.
- `ConstraintSystemMixin`: filtra os blocos antes de quebrar ou colocar.
- `InventoryHelperMixin`: qual ferramenta usar e quanto ela gasta.
- `CliqueRecusadoMixin`: no jogador, devolve ao jogo o clique no bloco recusado.
- `PacketHandlerMixin`: a ferramenta que chega ao fim e os itens com conteúdo.
- `UndoManagerMixin`: desfazer e refazer.

Antes de atualizar o Effortless Building, compile e abra o servidor: se um desses métodos mudar, ele não abre.
