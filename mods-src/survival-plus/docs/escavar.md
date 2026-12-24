# Escavar

Parte do mod único do grupo ([README](../README.md)).

Só no servidor: o modo de quebrar do **Effortless Building** vale para qualquer bloco, e não só para os que o jogador colocou naquela sessão.

## Regras

A cada abertura do servidor, a parte define três opções do Effortless Building, por cima do que estiver em `world/effortlessbuilding/server_config.json`:

| Opção | Valor | O que faz |
|---|---|---|
| `survivalOnlyPlacedBlocks` | `false` | Qualquer bloco pode ser escavado |
| `survivalRequireTools` | `true` | Precisa da ferramenta certa no inventário |
| `survivalUseDurability` | `true` | Cada bloco gasta a durabilidade dela |

Elas moram no código, e não no arquivo do mundo, para nunca valerem sem as travas abaixo. O alcance (32 blocos) e o limite (2.000 blocos por vez) são os do mod.

## Travas

O Effortless Building troca os blocos direto, sem avisar os outros mods. Sozinha, a liberação deixaria qualquer um desmontar a base protegida dos outros. Por isso:

- **Terrenos do Open Parties and Claims:** ficam de fora os blocos que o jogador não poderia mexer à mão. Vale para quebrar, colocar, desfazer e refazer. Dono, party e exceções do terreno passam normalmente. Antes desta parte, já dava para *colocar* blocos em terreno alheio.
- **Blocos inquebráveis** (bedrock, moldura do portal do End) e líquidos ficam.
- **Ferramenta que acaba no meio:** a escavação para nos blocos que precisam dela.
- **Conteúdo:** a mochila ou a shulker quebrada vem com o que tinha dentro. Blocos com conteúdo só entram se o jogador desligar a proteção deles no menu do mod.
- **Desfazer:** só devolve o que vale 1 item. Trigo maduro, laje dupla e um bloco trocado por outro não voltam, porque o mod cobrava 1 item e devolvia o bloco inteiro.

Bloco escavado assim não dá experiência nem conta no Ranking.

## Código

- `Escavar`: as regras e as travas.
- `ConstraintSystemMixin`: filtra os blocos antes de quebrar ou colocar.
- `PacketHandlerMixin`: a ferramenta que acaba no meio e os itens com conteúdo.
- `UndoManagerMixin`: desfazer e refazer.

Antes de atualizar o Effortless Building, compile e abra o servidor: se um desses métodos mudar, ele não abre.
