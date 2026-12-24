# Survival Plus, o mod do grupo

Um mod só, nos dois lados, com tudo o que o grupo fez para o servidor. **Tudo o que for novo entra aqui**, como mais um pacote; ficam de fora só o Dynamic Portals e o Soul Debt, que têm repositório próprio (decisão do mirai em 23/12/2026).

| Parte | Pacote | Lado | O que faz |
|---|---|---|---|
| [Títulos](docs/titulos.md) | `net.mirai.titulos` | ambos | Título abaixo do nick e no Tab, com um efeito pequeno, e o ping do Tab a cada 2 s |
| [Ranking](docs/ranking.md) | `net.mirai.ranking` | ambos | Placares do servidor (Shift+Tab), com um prêmio pequeno e um título de campeão para o 1º lugar de cada um |
| [Claim Guard](docs/claim-guard.md) | `net.mirai.claimguard` | servidor | Os monstros do Ice and Fire não quebram blocos dentro de um terreno |
| [Escavar](docs/escavar.md) | `net.mirai.escavar` | servidor | O modo de quebrar do Effortless Building vale para qualquer bloco, respeitando terrenos e ferramentas |
| [Obeliscos](docs/obeliscos.md) | `net.mirai.obeliscos` | servidor, e uma tela no cliente | O obelisco (Waystones) que alguém coloca ou ativa entra na lista de viagem de todos |
| [Boas-vindas](docs/boas-vindas.md) | `net.mirai.boasvindas` | servidor | Mensagem no chat de quem entra (`config/boasvindas.json`) |
| Correções | `net.mirai.correcoes` | ambos | Falhas de outros mods, corrigidas por mixin (tabela abaixo) |

Até o pack 1.9.0, Títulos, Claim Guard e Boas-vindas eram mods separados (`titulos`, `claimguard` e `boasvindas`). Os ids que já estão no mundo e na rede não mudaram: `titulos.dat`, os pacotes e a tecla `titulos:`, e a tag `claimguard:guarded`. **Não os renomeie:** os jogadores perderiam os títulos e a tecla.

## Correções

| Mod | Falha | Correção |
|---|---|---|
| Mowzie's Mobs 1.8.2 | As Elokosas seguidoras travavam o servidor por segundos (22/12/2026). Para escolher um salto, elas avaliam milhares de blocos, e em cada um procuravam o líder do bando duas vezes entre as criaturas em volta. | `ElokosaFollowerMixin`: a busca do líder é feita uma vez por tick. O comportamento da criatura não muda. |
| Create 6.0.10 | O servidor abria a tela errada nos pedidos do Painel de Estoque, com um espaço a mais que a do jogador: itens apareciam duplicados e quem tinha no 9º espaço um item que muda (uma relíquia, por exemplo) caía. | `StockKeeperMenuMixin`: abre a tela certa, como o Create já faz na branch de desenvolvimento. Apague quando sair a versão com isso. |
| Relics 0.10.7.8 | Ler a descrição de qualquer item no servidor (busca, filtro) derrubava o servidor (issue 252). | `ItemTooltipMixin`, só no servidor. |
| Relics 0.10.7.8 | Um esporo sem item de origem não podia ser salvo (issue 263). | `SporeEntityMixin` |
| WaterFrames 3.0.0-alpha.2 | O som das telas era alto demais, mesmo sem defeito (pedido do mirai em 23/12/2026). | `VolumeTelaMixin`, só no jogador: 60% da força, então o 100% da tela vale o antigo 60%. Para mudar, troque `FATOR`. O `maxVolume` do mod só corta o topo. |

Se uma versão nova do mod mudar o método corrigido, o jogo não abre. Veja se o autor resolveu a falha: se resolveu, apague o mixin. As outras falhas do Relics foram conferidas uma a uma em 23/12/2026 (veja *Relics* no `CONFIGS.md` do pack).

## Acrescentar uma parte

1. Crie um pacote em `net.mirai.<parte>` e ligue-o em `SurvivalPlus.java`, dentro do `if` do servidor se ele não tiver nada para o jogador.
2. Mixins: um `<parte>.mixins.json` próprio, citado no `neoforge.mods.toml`. Só de servidor vai em `"server"`, só de jogador em `"client"`.
3. O texto explicando a parte vai em `docs/`, com uma linha na tabela acima.

## Levar uma versão nova para o pack

1. Suba `mod_version` em `gradle.properties`.
2. Rode `gradlew build` nesta pasta. Os jars do FTB e do Dynamic Portals vêm de `mirai-pack/mods/`; o Architectury e o Open Parties and Claims, do `.cache/jars` do pack (se faltarem, rode antes `node tools/build.mjs` na raiz do pack).
3. Copie `build/libs/survivalplus-X.jar` para `mirai-pack/mods/` e apague o antigo.
4. Rode `node tools/build.mjs` e suba a versão do pack.
