# Survival Plus, o mod do grupo

Um mod só, nos dois lados, com tudo o que o grupo fez para o servidor. **Tudo o que for novo entra aqui**, como mais um pacote; ficam de fora só o Dynamic Portals e o Soul Debt, que têm repositório próprio (decisão do mirai em 23/12/2026).

| Parte | Pacote | Lado | O que faz |
|---|---|---|---|
| [Títulos](docs/titulos.md) | `net.mirai.titulos` | ambos | Título abaixo do nick e no Tab, com um efeito pequeno e três inscrições que abrem com o tempo de uso; o progresso é de cada pessoa, não do time, e o ping do Tab a cada 2 s |
| [Ranking](docs/ranking.md) | `net.mirai.ranking` | ambos | Placares do servidor (Shift+Tab), com um prêmio pequeno e um título de campeão para o 1º lugar de cada um |
| [Claim Guard](docs/claim-guard.md) | `net.mirai.claimguard` | servidor | Os monstros do Ice and Fire não quebram blocos dentro de um terreno |
| [Escavar](docs/escavar.md) | `net.mirai.escavar` | ambos | O modo de quebrar do Effortless Building vale para qualquer bloco, respeitando terrenos, com limite, durabilidade e fome conforme a ferramenta |
| [Aljava](docs/aljava.md) | `net.mirai.aljava` | ambos | Guarda as flechas e abastece o arco e a besta sozinha, no inventário ou vestida num espaço de acessório próprio |
| [Upgrader](docs/upgrader.md) | `net.mirai.upgrader` | ambos | Os preços, a lista e as regras do mod Upgrader (aposta de itens), para ele não furar os portais, os chefes nem as máquinas |
| [Medidor de FPS](docs/medidor.md) | `net.mirai.medidor` | cliente | FPS, uso e temperatura do processador e da placa de vídeo num canto da tela; quem configura é o Mirai Launcher |
| [Fluidez](docs/fluidez.md) | `net.mirai.fluidez` | cliente | Resposta rápida (menos atraso entre o mouse e a tela) e upscaler com o FSR 1 da AMD, em qualquer placa; quem decide é o Mirai Launcher |
| [Horizonte](docs/horizonte.md) | `net.mirai.horizonte` | cliente | Avisa quando o mapa distante (Distant Horizons) está chegando do servidor e quando termina, porque o jogo fica mais pesado nesse tempo |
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
| Sodium 0.8.15 com Iris 1.8.14 | Com shader ligado, toda criatura era desenhada pelo caminho lento. O Sodium só usa o rápido no formato de vértices do Minecraft, e o Iris troca esse formato. Numa base cheia de animais, isso tomava cerca de um terço do processador (24/12/2026). | `CriaturasRapidasMixin`, só no jogador: o Sodium aceita também o formato do Iris e usa o conversor que o próprio Iris registra. Medido com o Complementary no Médio: de 80–96 para 94–101 FPS na base do mirai. Se o Sodium ou o Iris mudarem, a correção se desliga sozinha e avisa no log. Para desligar à mão: `-Dsurvivalplus.criaturasRapidas=false`. |
| Distant Horizons 3.5.0 com Iris 1.8.14 | Para cada pedaço do horizonte (centenas por quadro), o mod ligava o programa dele, o Iris trocava pelo do shader e os buffers eram desligados no fim. Trocar de programa é das coisas mais caras para o driver: o horizonte tomava 18% do tempo do quadro (28/12/2026). | `HorizonteLeveMixin` e `HorizonteDoShaderMixin`, só no jogador: a preparação acontece uma vez por passada, e de um pedaço para outro muda só a posição. Medido na base do mirai, junto com o Minimapa leve: de 108–113 para 132–140 FPS, com a mesma imagem. Para desligar à mão: `-Dsurvivalplus.horizonteLeve=false`. |
| Xaero's Minimap 26.6.0 | O mapa dentro do minimapa era redesenhado a cada quadro, com as criaturas e as marcações. | `MinimapaLeveMixin`, só no jogador: até 60 vezes por segundo; nos quadros do meio vale o desenho anterior. A moldura, as coordenadas e a hora seguem a cada quadro. Para desligar à mão: `-Dsurvivalplus.minimapaLeve=false`. |
| Minecraft 1.21.1 | A cada tick, o jogo do jogador procurava o bioma de até 1.334 blocos em volta, só para saber se ele solta partículas no ar (cinzas e esporos do Nether). Era um quinto do tick, e os quadros mais lentos são os que têm tick (25/12/2026). | `AmbienteLeveMixin`, só no jogador: se nenhum bioma por perto solta partículas, as buscas são puladas. O que aparece na tela é igual. Medido: o tick foi de 3,44 para 3,23 ms, e o 1% mais lento, de 56 para 57 FPS. |
| Sodium Dynamic Lights 2.0.2 | A cada tick, passava por todas as máquinas e baús procurando blocos com luz dinâmica, e nenhum mod do pack registra um: 3 a 4% do tick do jogador à toa | `LuzesDeBlocos` (não é mixin): ao abrir o jogo, desliga essa busca se ninguém a usa |
| Minecraft 1.21.1 com NeoForge | Em tela cheia, a barra de tarefas ficava por cima do jogo até o primeiro clique (26/12/2026). A janela de carregamento abre maximizada (`fml.toml` do pack), e o Windows não esconde a barra para uma janela que ainda conta como maximizada, nem para uma que não está na frente. | `TelaCheiaMixin`, só no jogador: a janela deixa de ser maximizada antes de virar tela cheia e recebe o foco. Ao sair com F11, volta a ser maximizada. |
| WaterFrames 3.0.0-alpha.2 | O som das telas era alto demais, mesmo sem defeito (pedido do mirai em 23/12/2026). | `VolumeTelaMixin`, só no jogador: 60% da força, então o 100% da tela vale o antigo 60%. Para mudar, troque `FATOR`. O `maxVolume` do mod só corta o topo. |

Se uma versão nova do mod mudar o método corrigido, o jogo não abre (as exceções são as de desempenho, que só se desligam: `CriaturasRapidasMixin`, `AmbienteLeveMixin`, `HorizonteLeveMixin`, `HorizonteDoShaderMixin` e `MinimapaLeveMixin`). Veja se o autor resolveu a falha: se resolveu, apague o mixin. As outras falhas do Relics foram conferidas uma a uma em 23/12/2026 (veja *Relics* no `CONFIGS.md` do pack).

**Tentado e recusado (28/12/2026):** dividir as telas de rascunho do shader entre os programas do Iris e adiar a volta para a tela principal entre um grupo de criaturas e outro. O ganho ficou entre 0 e 4%, e o jogo caía ao mudar o tamanho da imagem (`Tried to use a destroyed GlResource`): cada programa apaga a tela dele, e os outros ficavam com uma tela que não existe mais.

## Acrescentar uma parte

1. Crie um pacote em `net.mirai.<parte>` e ligue-o em `SurvivalPlus.java`, dentro do `if` do servidor se ele não tiver nada para o jogador.
2. Mixins: um `<parte>.mixins.json` próprio, citado no `neoforge.mods.toml`. Só de servidor vai em `"server"`, só de jogador em `"client"`.
3. O texto explicando a parte vai em `docs/`, com uma linha na tabela acima.

## Levar uma versão nova para o pack

1. Suba `mod_version` em `gradle.properties`.
2. Rode `gradlew build` nesta pasta. Os jars do FTB e do Dynamic Portals vêm de `mirai-pack/mods/`; o Architectury e o Open Parties and Claims, do `.cache/jars` do pack (se faltarem, rode antes `node tools/build.mjs` na raiz do pack).
3. Copie `build/libs/survivalplus-X.jar` para `mirai-pack/mods/` e apague o antigo.
4. Rode `node tools/build.mjs` e suba a versão do pack.
