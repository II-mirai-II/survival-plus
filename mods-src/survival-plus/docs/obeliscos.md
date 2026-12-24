# Obeliscos

Parte do mod único do grupo ([README](../README.md)).

Os obeliscos do **Waystones** são de todos: quando alguém coloca um ou ativa um que achou no mundo, ele entra na lista de viagem do servidor inteiro. Ninguém precisa ir até lá antes.

## O que é config e o que é código

A regra é do próprio Waystones, em `config/waystones-common.toml` (gerenciada, só no servidor, que a manda para quem entra):

| Opção | Valor | Por quê |
|---|---|---|
| `defaultVisibility` | `GLOBAL` (era `ACTIVATION`) | Obelisco colocado ou ativado passa a ser de todos |
| `warpRequirements` | sem o `[target_is_global] multiply_xp_cost(0)` | No padrão do mod, viajar para um obelisco de todos é grátis. Sem essa linha, o custo continua o de sempre, em pontos de experiência: 1 a cada 100 blocos, até 27, e 27 para outra dimensão (uns 3 níveis para quem está no zero) |

O código faz o que a config não faz:

- **Abre os que já existiam.** Uma vez por mundo, os que têm dono (alguém já ativou ou colocou) passam a ser de todos. Fica anotado em `world/data/survivalplus_obeliscos.dat`, para não desfazer a escolha de quem fechar o dele depois. Os que estavam em "time" não mudam.
- **Esconde as dimensões trancadas.** Os obeliscos do Nether e do End só aparecem para quem já abriu o portal no Dynamic Portals. O Dynamic Portals já barraria a viagem, mas o Waystones cobraria a experiência assim mesmo.
- **Esconder no lugar de remover.** Na tela de organizar a lista, o mod oferecia "remover para todos" em cada obelisco. O servidor não obedece (só no criativo), e o dono perdia o dele. No lugar aparece o botão de esconder da própria lista.

Os que ninguém achou ainda não aparecem para ninguém.

## Para os donos

- Só o dono muda o nome e a visibilidade.
- Para tirar um obelisco da lista dos outros: abrir a edição dele e trocar **Visível para Todos** por **Visível ao Ativar**. Ele passa a aparecer só para quem for até ele e o ativar.
- O terreno protegido continua protegido: quem chega pelo obelisco só passeia.

## Código

- `Obeliscos`: a abertura dos antigos e o filtro das dimensões.
- `ManageWaystonesScreenMixin` (só no jogo de cada um): o botão de esconder.

Usa classes internas do Waystones (`WaystoneManagerImpl` e `WaystoneIndexManager`): antes de atualizá-lo, compile e abra o servidor e o jogo.
