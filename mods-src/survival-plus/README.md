# Survival Plus, o mod do grupo

Um mod só, nos dois lados, com tudo o que o grupo fez para o servidor. **Tudo o que for novo entra aqui**, como mais um pacote; ficam de fora só o Dynamic Portals e o Soul Debt, que têm repositório próprio (decisão do mirai em 23/12/2026).

| Parte | Pacote | Lado | O que faz |
|---|---|---|---|
| [Títulos](docs/titulos.md) | `net.mirai.titulos` | ambos | Título abaixo do nick, com um efeito pequeno, e o ping do Tab a cada 2 s |
| [Claim Guard](docs/claim-guard.md) | `net.mirai.claimguard` | servidor | Os monstros do Ice and Fire não quebram blocos dentro de um terreno |
| [Boas-vindas](docs/boas-vindas.md) | `net.mirai.boasvindas` | servidor | Mensagem no chat de quem entra (`config/boasvindas.json`) |
| Correções | `net.mirai.correcoes` | ambos | Falhas de outros mods, corrigidas por mixin (tabela abaixo) |

Até o pack 1.9.0, os três primeiros eram mods separados (`titulos`, `claimguard` e `boasvindas`). Os ids que já estão no mundo e na rede não mudaram: `titulos.dat`, os pacotes e a tecla `titulos:`, e a tag `claimguard:guarded`. **Não os renomeie:** os jogadores perderiam os títulos e a tecla.

## Correções

| Mod | Falha | Correção |
|---|---|---|
| Mowzie's Mobs 1.8.2 | As Elokosas seguidoras travavam o servidor por segundos (22/12/2026). Para escolher um salto, elas avaliam milhares de blocos, e em cada um procuravam o líder do bando duas vezes entre as criaturas em volta. | `ElokosaFollowerMixin`: a busca do líder é feita uma vez por tick. O comportamento da criatura não muda. |

Se uma versão nova do mod mudar o método corrigido, o jogo não abre. Veja se o autor resolveu a falha: se resolveu, apague o mixin.

## Acrescentar uma parte

1. Crie um pacote em `net.mirai.<parte>` e ligue-o em `SurvivalPlus.java`, dentro do `if` do servidor se ele não tiver nada para o jogador.
2. Mixins: um `<parte>.mixins.json` próprio, citado no `neoforge.mods.toml`. Só de servidor vai em `"server"`, só de jogador em `"client"`.
3. O texto explicando a parte vai em `docs/`, com uma linha na tabela acima.

## Levar uma versão nova para o pack

1. Suba `mod_version` em `gradle.properties`.
2. Rode `gradlew build` nesta pasta. Os jars do FTB e do Dynamic Portals vêm de `mirai-pack/mods/`; o Architectury e o Open Parties and Claims, do `.cache/jars` do pack (se faltarem, rode antes `node tools/build.mjs` na raiz do pack).
3. Copie `build/libs/survivalplus-X.jar` para `mirai-pack/mods/` e apague o antigo.
4. Rode `node tools/build.mjs` e suba a versão do pack.
