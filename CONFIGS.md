# Configs do Survival Plus

O pack só distribui os arquivos de `config/` que ele muda. Os outros o jogo gera sozinho, com o padrão de cada mod. Cada arquivo é uma cópia do que o mod gera na versão do pack, com as linhas abaixo trocadas; os comentários originais continuam lá.

- **Quando entram:** na primeira instalação. Depois disso o launcher não sobrescreve um config que o jogador ajustou. A exceção são os arquivos de `managedConfigs` no `pack.config.json` (`bcc-common.toml`, `dynamicportals-common.toml`, `walljump.json5` e os perfis de servidor do Xaero), que são sempre regravados. São regras do servidor: precisam chegar também a quem já tem o pack instalado.
- **Para quem vão:** a coluna *Lado* diz quem recebe cada arquivo. A regra fica no README, em *Cliente e servidor*.
- **Critério:** custo-benefício. O que pesa no FPS ou no TPS e quase não aparece sai. O que aparece e custa pouco fica. O que é jogabilidade escolhida pelo grupo fica com o padrão do mod.

## Gráficos (só jogadores)

| Arquivo | Mudança | Por quê |
|---|---|---|
| `sodiumdynamiclights-client.toml` | `entities = true`, `tnt = "FANCY"`, `creeper = "FANCY"` (o modo já é `REALTIME`) | É o "fancy" do Dynamic Lights: tocha na mão de outros jogadores e mobs, blaze, item no chão, creeper e TNT acendendo ao explodir. O cálculo é por fonte de luz próxima, barato num Ryzen 5 / GTX 1660. |
| `moreculling.toml` | `leavesCullingMode = "DEPTH"` | Esconde as folhas internas das copas e mantém 2 camadas visíveis: florestas continuam cheias e o FPS sobe bastante. O modo padrão só esconde faces totalmente cobertas. |
| `particle_core_config.toml` | `maxParticlesPerSheet = 8192`, `turnOffPotionParticlesV2 = ["SELF"]` | O teto pela metade só aparece em explosões e máquinas em massa, que são justamente os picos de lag. As partículas da sua própria poção atrapalham a visão em primeira pessoa; as dos outros continuam visíveis. |
| `waveycapes.json` | `windMode = "WAVES"` | A capa balança com o vento. O custo é desprezível. |
| `iris.properties` | `disableUpdateMessage = true` | O launcher é quem cuida das versões. |
| `cataclysm-client.toml` | `showLoginNotice = false` | Tira o aviso do Cataclysm no chat a cada login. |
| `neoforge-client.toml` | `logUntranslatedConfigurationWarnings = false` | Só polui o log. |

As configs de Sodium, Sodium Extra, ImmediatelyFast, Entity Culling, Better Block Entities, BadOptimizations, 3D Skin Layers, Not Enough Animations e Sound Physics foram revisadas e ficam no padrão: ele já é o melhor equilíbrio para o pack.

O resto do visual fica no `options.txt` (README, *Padrões do jogador*): Fancy, distância 12, simulação 8, escala 2, mipmap 4, mistura de bioma 2 e partículas no máximo.

## Xaero's Minimap e World Map (só jogadores)

| Arquivo | Mudança | Por quê |
|---|---|---|
| `xaero/minimap/default_radar_categories_client.json` | Seres vivos com `icons = 2` (cabeça sempre); jogadores com cabeça e nome; `displayNameWhenIconFails = false`; `entityNumber = 200`; itens no chão e "outras entidades" escondidos | Cabeça de mobs e jogadores no minimapa e no mapa-múndi (o World Map mostra o radar do minimapa). Nome só de jogador. Mob de mod com modelo GeckoLib não vira cabeça: aparece como losango, sem o nome escrito em cima do mapa. O teto de 200 (eram 1000) e os itens e outras entidades fora do radar cortam o que o minimapa desenha a cada quadro, a parte cara do radar. |
| `xaero/minimap/profiles/default.cfg` | `minimap_shape = 1` (redondo); `tracked_players_in_world = false` | Minimapa redondo. Os amigos aparecem nos mapas, mas não como marcador flutuando no mundo através das paredes. Para ligar, use a opção In-World Tracked Players do minimapa. |
| `xaero/minimap/client.cfg`, `xaero/world-map/client.cfg` | `update_notifications = false` | O launcher cuida das versões. |

O modo caverna fica proibido pelo perfil do servidor (em *Os dois lados*): a troca de camada ao entrar numa caverna derrubava o FPS.

No World Map, o radar do minimapa e os jogadores rastreados já vêm ligados, e o resto do minimapa já estava no modo barato. Fica como está:

- ele reaproveita os chunks do World Map (`minimap_display_world_map_chunks`), em vez de desenhar o mapa duas vezes;
- grade de chunks, slime chunks e camada de luz estão desligadas;
- o desenho do mapa acontece em outra thread.

## Controle (só jogadores)

O Controlify dá suporte a controle (Xbox, PlayStation, Switch, Steam Deck e genéricos): mira com analógico, teclado na tela, menu radial, vibração e os ícones dos botões do controle conectado. Os padrões do grupo não ficam em `config/`, porque o `controlify.json` guarda as teclas por controle (pelo ID de cada aparelho) e não dá para prever quais o grupo tem. Por isso vão no resource pack **Mirai Controles**, ligado por padrão. A fonte fica em `resourcepacks-src/Mirai Controles/`, e o build gera o zip. O Controlify empilha os padrões de cada resource pack sobre os dele, então o pack só traz o que muda. Quem remapear no jogo fica com a própria escolha.

| Arquivo (dentro do pack) | Mudança | Por quê |
|---|---|---|
| `assets/controlify/controllers/default_bind/default.json` | **B** abre a mochila; **analógico direito pressionado** também segura o Wall Jump | O B era o único botão de rosto livre no jogo, e a mochila é o atalho mais usado (é o B no teclado também). O Wall Jump usa a mesma tecla de agachar (Shift), então no controle vai junto do agachar. |
| `assets/controlify/controllers/default_config/default.json` | Menu radial (**D-pad →**): Mapa, Portais, Marcar local (ping), Novo waypoint, Construção (Effortless), Sair da aeronave, Jogadores e Screenshot | O radial padrão repetia ações que já têm botão (câmera, chat, trocar de mão, escolher bloco). Os atalhos de mods vão para ele. |

O resto é o padrão do Controlify, parecido com o do Bedrock:
- **Movimento:** analógico esquerdo anda, e pressionado corre; o direito mira, e pressionado agacha (os dois alternam, sem precisar segurar).
- **Ações:** A pula, RT ataca, LT usa ou coloca, LB/RB trocam o item da mão, Y abre o inventário e X troca de mão.
- **D-pad:** ↑ chat, ↓ solta o item e ← escolhe o bloco.
- **Botões do meio:** View troca a câmera, Menu pausa.

Sem botão, mas dá para ligar em *Opções → Controlify → (controle) → Controles*, na seção das teclas de mods: zoom, habilidades das armaduras (H/J/X/V), rolamento de esquiva, acessórios e terminal sem fio.

## Os dois lados

| Arquivo | Mudança | Por quê |
|---|---|---|
| `xaero/lib/common.cfg` | `allow_internet_access = false`; `everyone_tracks_everyone = true` | A biblioteca do Xaero não consulta a internet (checagem de versão e Patreon). Como o pack não tem mod de grupos, "todos rastreiam todos" é o que põe a cabeça de cada jogador no minimapa e no mapa-múndi a qualquer distância, e não só quando está perto. Quem decide é o servidor. |
| `fml.toml` | `versionCheck = false`; janela de carregamento 1280×720, `earlyWindowMaximized = true` | Sem checagem de versão de cada mod ao abrir. O launcher não define o tamanho da janela, então o jogo abria em 854×480. Agora abre maximizado. |
| `serilum/collective.json` | `enableUpdateChecker = false` | Mesma ideia: não procura atualização dos mods da Serilum. |
| `bcc-common.toml` | `modpackName = "Survival Plus"`, `modpackVersion` = versão do pack | O Better Compatibility Checker mostra o pack e a versão na lista de servidores e avisa quando o jogador está com outra versão. O build mantém os dois valores iguais ao `pack.config.json`, e o arquivo é sempre regravado. |
| `xaero/minimap/server_profiles/default.cfg`, `xaero/world-map/server_profiles/default.cfg` | `minimap_cave_mode_allowed = false`; `cave_mode_allowed = false` | O Xaero aplica o perfil `default` do servidor a todos os jogadores, por cima do que cada um escolheu. O minimapa fica sempre no modo de superfície: a troca para a camada de caverna redesenhava o mapa inteiro e derrubava o FPS. O World Map também para de gerar a camada de caverna, que o minimapa reaproveita. |
| `dynamicportals-common.toml` | Requisitos do nível Equilibrado; `consumeBypassItems = []` | Portal do Nether: chefes médios do Overworld (Mowzie's, Skor e Sirok, os quatro templos do Legendary Monsters, minichefes do Cataclysm, Guardião Ancião e 5 saqueadores). Portal do End: Wither, Warden e o Nether (blazes, esqueletos wither, ghasts, piglin bruto), mais os chefes difíceis do Overworld e do Nether (Cataclysm, Helvar, Nerakyss, Ashlord e os do Legendary Monsters). Todos têm estrutura no mundo, conferida com `/locate` na seed do servidor (o mais longe fica a ~4,3 mil blocos do spawn). Ficaram de fora a Scylla e o Invoker (Acropolis a 16 mil e Illager Fort a 8,9 mil blocos nessa seed), os chefes que só existem no End e os mutantes (spawn raro). Sem atalho por item: creme de magma e fruta do coro só existem nas próprias dimensões. Op destrava alguém com `/dp debug complete nether <jogadores>` (ou `end`). |
| `walljump.json5` | `enableDoubleJump = false`; `enableSpeedBoost = false` | O grupo pediu só o wall jump: agarrar, deslizar e pular de parede em parede (e de cercas). Pulo duplo e impulso de corrida mudariam a movimentação de tudo. |
| `carryon-common.toml` | `pickupPlayers = false`; bloqueados: spawner, trial spawner, vault, ametista brotante e blocos do Cataclysm | Carregar spawner, vault e ametista brotante quebra o equilíbrio (são blocos que não se movem no vanilla). Mexer nos altares do Cataclysm quebra as lutas. Carregar outro jogador é só convite a trollagem. Waystones, Create e Farmer's Delight já vinham bloqueados. |
| `ad_astra.jsonc` | `planetRandomTickSpeed = 10` (era 20) | É o random tick dos planetas: plantas secando, água congelando. 20 é quase 7× o vanilla em cada chunk carregado num planeta. Com 10 o efeito continua visível e custa metade. |
| `enhancedai/server.toml` | `Max visited nodes multiplier = 2.0` (era 4.0) | É quantos blocos um mob pode testar ao procurar caminho até você. O vanilla é 1. Com 2 os mobs continuam achando caminhos longos e o pior caso de pathfinding no servidor cai pela metade. |

### Guard Villagers: vilas protegidas de verdade

`guardvillagers-startup.toml`:
- vida 40 (era 20);
- alcance de perseguição 32 (era 20).

`guardvillagers-common.toml`:

| Mudança | Era |
|---|---|
| 8 guardas por vila | 6 |
| regeneração 2 | 1 |
| alcance da besta 14 | 8 |
| equipamento gasta na metade da velocidade | — |
| clérigo cura o guarda 6×/dia | 3 |
| ferreiros consertam o equipamento 6×/dia | 3 |
| flecha de guarda não fere aldeão, golem nem outro guarda | — |
| guarda morto por zumbi não vira zumbi | — |

Continuam valendo:
- guardas atacam qualquer mob hostil;
- ignoram creeper e enderman, para não explodir a vila nem irritar o enderman;
- protegem aldeões, golens e outros guardas;
- formam falange com escudo;
- o sino chama os guardas;
- a patrulha natural continua desligada, porque o próprio mod avisa que ela pesa com muitos guardas.

### Conserto dos golens

O Enhanced AI já faz o que o Golems Are Friends Not Fodder faria:
- o armeiro, o ferreiro de armas e o ferramenteiro vão até o golem ferido e o consertam, 25 de vida a cada 2 s, quando não há inimigo por perto;
- o golem muito ferido vai sozinho até o ferreiro mais próximo.

O Guard Villagers tinha um conserto parecido, só abaixo de 60 de vida e 3 vezes por dia. Foi desligado (`Have it so blacksmiths heal golems under 60 health? = false`) para não ter dois comportamentos fazendo a mesma coisa. Por isso o Golems Are Friends Not Fodder não entrou no pack.

## Só servidor

| Arquivo | Mudança | Por quê |
|---|---|---|
| `immersive_optimization.json` | Fora da redução de tick: chefes (`#c:bosses`), Cataclysm, Mowzie's, Legendary Monsters, Block Factory's Bosses, Mutant Monsters, aviões do Immersive Aircraft e foguetes do Ad Astra | O mod reduz o tick de entidades longe ou fora da visão, o que é ótimo para o TPS. Num chefe que está te atacando pelas costas, ou num veículo, isso vira travada na luta ou no voo. São poucas entidades, então o custo é desprezível. |
| `structure_layout_optimizer.jsonc` | `deduplicateShuffledTemplatePoolElementList = true` | Gera as estruturas um pouco mais rápido, o que pesa com YUNG's, Towns and Towers e Moog's juntos. O layout continua correto; só deixa de bater com a mesma seed do vanilla puro. |
| `neoforge-server.toml` | `advertiseDedicatedServerToLan = false` | Não anuncia o servidor dedicado na rede local. |

O `server-pack.mjs` também completa o `server.properties` com `view-distance=12`, `simulation-distance=8`, `allow-flight=true` e `motd=Survival Plus`, sem trocar o que já estiver definido.

## Revisados e mantidos no padrão

Os demais mods foram revisados e ficam no padrão. Em todos eles o padrão já é o equilíbrio certo ou é a jogabilidade escolhida.

- **Desempenho:** ModernFix, FerriteCore, Lithium, ScalableLux, Packet Fixer, AllTheLeaks, FastSuite, Krypton, Neruina, Let Me Despawn, Tectonic, Chunky.
- **Interface:** Jade, JEI, chat, Mindful Darkness, Immersive UI.
- **Conteúdo:**
  - Create e addons;
  - Farmer's Delight e addons;
  - Storage Drawers, Tom's, Sophisticated, Iron Furnaces, Waystones;
  - Curios, Charm of Undying, Ore Excavation, XP Tome, Horseman, Carry On (fora o acima);
  - Naturalist, Hybrid Aquatic, Variants and Ventures, Revamped Wolf, Nyf's Spiders, Illager Invasion;
  - chefes (Cataclysm, Mowzie's, Legendary Monsters, Mutant Monsters, Deeper Darker, Block Factory's Bosses);
  - Immersive Aircraft, Melodies e Paintings;
  - Dummmmmmy, WATUT, InsaneLib, Moonlight;
  - estruturas (YUNG's, Towns and Towers, Moog's).
