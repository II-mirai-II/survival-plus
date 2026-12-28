# Configs do Survival Plus

O pack só distribui os arquivos de `config/` que ele muda. Os outros o jogo gera sozinho, com o padrão de cada mod. Cada arquivo é uma cópia do que o mod gera na versão do pack, com as linhas abaixo trocadas; os comentários originais continuam lá.

- **Quando entram:** na primeira instalação. Depois disso o launcher não sobrescreve um config que o jogador ajustou. A exceção são os arquivos de `managedConfigs` no `pack.config.json` (`bcc-common.toml`, `dynamicportals-common.toml`, `souldebt-common.toml`, `upgrader-common.toml`, `upgrader-materiais.json`, `openpartiesandclaims-server.toml`, `iceandfire/iaf-common.json`, `immersive_melodies.json`, `carryon-common.toml`, `immersive_optimization.json`, `enhancedai/server.toml`, `dimensionviewer-common.toml`, `walljump.json5`, `waterframes-server.toml`, `watermedia.toml`, os perfis de servidor do Xaero e o livro de missões em `ftbquests/quests/`), que são sempre regravados. São regras do servidor: precisam chegar também a quem já tem o pack instalado.
- **Para quem vão:** a coluna *Lado* diz quem recebe cada arquivo. A regra fica no README, em *Cliente e servidor*.
- **Critério:** custo-benefício. O que pesa no FPS ou no TPS e quase não aparece sai. O que aparece e custa pouco fica. O que é jogabilidade escolhida pelo grupo fica com o padrão do mod.

## Gráficos (só jogadores)

| Arquivo | Mudança | Por quê |
|---|---|---|
| `sodiumdynamiclights-client.toml` | `entities = true`, `tnt = "FANCY"`, `creeper = "FANCY"` (o modo já é `REALTIME`) | É o "fancy" do Dynamic Lights: tocha na mão de outros jogadores e mobs, blaze, item no chão, creeper e TNT acendendo ao explodir. O cálculo é por fonte de luz próxima, barato num Ryzen 5 / GTX 1660. O `block_entities` quem desliga é o mod do grupo ao abrir o jogo (`LuzesDeBlocos`), se nenhum bloco usar: o mod passava por todas as máquinas e baús a cada tick (3 a 4% do tick do jogador) à toa. Não está neste arquivo porque ele é do jogador, e o pack não o troca em quem já joga. |
| `moreculling.toml` | `leavesCullingMode = "DEPTH"` | Esconde as folhas internas das copas e mantém 2 camadas visíveis: florestas continuam cheias e o FPS sobe bastante. O modo padrão só esconde faces totalmente cobertas. |
| `particle_core_config.toml` | `maxParticlesPerSheet = 8192`, `turnOffPotionParticlesV2 = ["SELF"]` | O teto pela metade só aparece em explosões e máquinas em massa, que são justamente os picos de lag. As partículas da sua própria poção atrapalham a visão em primeira pessoa; as dos outros continuam visíveis. |
| `waveycapes.json` | `windMode = "WAVES"` | A capa balança com o vento. O custo é desprezível. |
| `iris.properties` | `disableUpdateMessage = true` | O launcher é quem cuida das versões. |
| `cataclysm-client.toml` | `showLoginNotice = false` | Tira o aviso do Cataclysm no chat a cada login. |
| `neoforge-client.toml` | `logUntranslatedConfigurationWarnings = false` | Só polui o log. |

As configs de Sodium, Sodium Extra, ImmediatelyFast, Entity Culling, Better Block Entities, 3D Skin Layers, Not Enough Animations e Sound Physics foram revisadas e ficam no padrão: ele já é o melhor equilíbrio para o pack.

O resto do visual fica no `options.txt` (README, *Padrões do jogador*): Fancy, distância 12, simulação 8, escala 2, mipmap 4, mistura de bioma 2 e partículas no máximo. Esses são os valores de quem instala; o launcher ajusta o shader e o vídeo ao nível do PC (*Gráficos por PC*, abaixo).

## Xaero's Minimap e World Map (só jogadores)

| Arquivo | Mudança | Por quê |
|---|---|---|
| `xaero/minimap/default_radar_categories_client.json` | Seres vivos com `icons = 2` (cabeça sempre); jogadores com cabeça e nome; `displayNameWhenIconFails = false`; `entityNumber = 200`; itens no chão e "outras entidades" escondidos | Cabeça de mobs e jogadores no minimapa e no mapa-múndi (o World Map mostra o radar do minimapa). Nome só de jogador. Mob de mod com modelo GeckoLib não vira cabeça: aparece como losango, sem o nome escrito em cima do mapa. O teto de 200 (eram 1000) e os itens e outras entidades fora do radar cortam o que o minimapa desenha a cada quadro, a parte cara do radar. |
| `xaero/minimap/profiles/default.cfg` | `minimap_shape = 1` (redondo); `tracked_players_in_world = false` | Minimapa redondo. Os amigos aparecem nos mapas, mas não como marcador flutuando no mundo através das paredes. Para ligar, use a opção In-World Tracked Players do minimapa. |
| `xaero/minimap/client.cfg`, `xaero/world-map/client.cfg` | `update_notifications = false` | O launcher cuida das versões. |

O modo caverna fica liberado (perfil do servidor em *Os dois lados*). Cada jogador decide: por padrão ele liga sozinho debaixo da terra (Auto Cave Mode), e quem sentir o FPS cair na troca de camada pode desligar nas configurações do minimapa (Shift+Y).

No World Map, o radar do minimapa e os jogadores rastreados já vêm ligados, e o resto do minimapa já estava no modo barato. Fica como está:

- ele reaproveita os chunks do World Map (`minimap_display_world_map_chunks`), em vez de desenhar o mapa duas vezes;
- grade de chunks, slime chunks e camada de luz estão desligadas;
- o desenho do mapa acontece em outra thread.

## Controle (só jogadores)

O Controlify dá suporte a controle (Xbox, PlayStation, Switch, Steam Deck e genéricos): mira com analógico, teclado na tela, menu radial, vibração e os ícones dos botões do controle conectado. Os padrões do grupo não ficam em `config/`, porque o `controlify.json` guarda as teclas por controle (pelo ID de cada aparelho) e não dá para prever quais o grupo tem. Por isso vão no resource pack **Mirai Controles**, ligado por padrão. A fonte fica em `resourcepacks-src/Mirai Controles/`, e o build gera o zip. O Controlify empilha os padrões de cada resource pack sobre os dele, então o pack só traz o que muda. Quem remapear no jogo fica com a própria escolha.

| Arquivo (dentro do pack) | Mudança | Por quê |
|---|---|---|
| `assets/controlify/controllers/default_bind/default.json` | **B** abre a mochila; **analógico direito pressionado** também segura o Wall Jump; **View** (segurar) escava em veio com o Ore Excavation; **D-pad ←** (segurar) fala no Simple Voice Chat | O B era o único botão de rosto livre no jogo, e a mochila é o atalho mais usado (é o B no teclado também). O Wall Jump usa a mesma tecla de agachar (Shift), então no controle vai junto do agachar. Escavar e falar precisam ser segurados, então não cabem no radial: vão para os botões que o controle quase não usava (trocar a câmera, que foi para o radial, e escolher bloco). |
| `assets/controlify/controllers/default_config/default.json` | Menu radial (**D-pad →**): Mapa, Portais, Marcar local (ping), Missões (livro do FTB Quests), Construção (Effortless), Habilidade do capacete (Cataclysm), Sair da aeronave e Câmera | O radial padrão repetia ações que já têm botão (chat, trocar de mão, escolher bloco). Os atalhos de mods vão para ele. O Controlify exige exatamente 8 ações: o livro entrou no lugar do Novo waypoint, que no controle se cria pelo mapa-múndi (**X** no lugar). |

O resto é o padrão do Controlify, parecido com o do Bedrock:
- **Movimento:** analógico esquerdo anda, e pressionado corre; o direito mira, e pressionado agacha (os dois alternam, sem precisar segurar).
- **Ações:** A pula, RT ataca, LT usa ou coloca, LB/RB trocam o item da mão, Y abre o inventário e X troca de mão.
- **D-pad:** ↑ chat e ↓ solta o item.
- **Botões do meio:** Menu pausa. No DualSense, o botão do microfone muda o microfone do voice (padrão do Controlify).

Sem botão, mas dá para ligar em *Opções → Controlify → (controle) → Controles*, na seção das teclas de mods: zoom, habilidades das armaduras (H/J/X), rolamento de esquiva, acessórios e terminal sem fio.

## Visual do livro de missões (só jogadores)

O tema do FTB Quests vem no resource pack **Mirai Livro**, ligado por padrão. A fonte fica em `resourcepacks-src/Mirai Livro/`, e o build gera o zip. As texturas saem de `tools/art/livro-fundo.py`.

| Arquivo (dentro do pack) | Mudança | Por quê |
|---|---|---|
| `assets/ftbquests/ftb_quests_theme.txt` | Fundo escuro com grade de mapa, painéis no mesmo tom, textos claros e destaques em dourado. Contorno por papel da missão: chefe em vermelho, marco em dourado, opcional apagado, segredo em lilás. Linhas de dependência finas, paradas, animadas só na missão selecionada | O tema padrão do FTB é cinza e todas as missões têm a mesma cor. Com 26 capítulos, a forma e a cor precisam dizer o que cada missão é. O tema do pack só sobrescreve o que muda: o FTB empilha o arquivo de cada resource pack sobre o dele. |
| `assets/survivalplus/shaders/core/livro_*.fsh` | Dez fundos animados, um por grupo do livro, mais Nether, End, oceano, espaço e Ice and Fire | Desenhados pelo Certain Questing Additions (só cliente). Quem tirar o mod vê o fundo liso do tema. Detalhes no [QUESTS.md](QUESTS.md). |
| `assets/survivalplus/textures/gui/livro/mobs/` | Retratos 3D animados das criaturas | Filmados no jogo. Sem o mod, ficam parados no primeiro quadro. |
| `assets/dynamicportals/textures/gui/mob_heads/` | Ícones dos chefes de mods no painel dos portais (tecla P) | O Dynamic Portals só traz os do vanilla; os outros apareciam como uma letra. |
| `assets/iceandfire/lang/pt_br.json` | As 69 frases que faltavam em português no Ice and Fire | O jogo junta as traduções de todos os resource packs. |
| `assets/voicechat/lang/pt_br.json` | O aviso de entrada do Simple Voice Chat diz "para configurar seu microfone" | O original dizia só "Pressione O para configurar". Ele some quando o jogador configura. |
| `assets/survivalplus/textures/gui/livro/` | `fundo.png` e `painel.png` (o tema); `moldura.png`, `linha.png` e `rebite.png` (miolo, borda e cantos das molduras); `placa.png` (as plaquinhas de nome); `vazio.png` (transparente, só carrega um texto) | As molduras e plaquinhas dos capítulos usam essas texturas. Quem desligar o resource pack vê o livro sem tema e as molduras sem textura. |

## Gráficos por PC (só jogadores)

O Mirai Launcher (2.4+) mede o PC e escolhe um nível de `client.presets` (em `pack.config.json`). O shader recomendado é o **Complementary Reimagined**; os outros sete estão em [Shaders para escolher](#shaders-para-escolher-só-jogadores).

| Nível | Complementary | Distância | Entidades | Outros |
|---|---|---|---|---|
| Ultra | HIGH | 12 | 100% | Fancy, mipmap 4 |
| Alto | MEDIUM, com sombra de entidades e sem FXAA | 12 | 100% | Fancy, mipmap 4 |
| Médio | LOW, com sombra de entidades | 10 | 90% | Fancy, mipmap 4 |
| Baixo | VERYLOW | 10 | 75% | Partículas reduzidas, folhas Fast |
| Muito baixo | POTATO | 8 | 60% | Mipmap 2, mistura de bioma 1, nuvens Fast, folhas e chuva Fast |
| Mínimo | POTATO, **desligado** (K liga) | 7 | 50% | Gráficos Fast, sem nuvens e sem sombra de entidade |

- **Como o launcher escolhe:** cada placa de vídeo tem uma nota (GTX 1060 = 100) numa tabela de NVIDIA, AMD, Intel e Apple, com desconto para notebook e para o OpenGL das AMD antigas e das Intel Arc. A nota é dividida pelo peso do monitor (1440p pesa ~1,5×, 4K ~2,8×) e cai 5% com monitor de 120 Hz ou mais (10% até o launcher 2.5.3) e 10% em notebook com bateria. Faixas: 320 ultra, 175 alto, 105 médio, 70 baixo, 45 muito baixo.
- **Sombra de entidades** (`ENTITY_SHADOW`): os perfis LOW e MEDIUM vêm sem ela, e as criaturas parecem flutuar. Numa GTX 1660 com Ryzen 5 3600 e 96 criaturas à vista, custou 0,1 ms na placa e 0,3 a 0,4 ms no processador.
- **FXAA desligado no Alto** (`FXAA_DEFINE`): o perfil MEDIUM passa duas suavizações de bordas, o TAA e o FXAA. O TAA sozinho já cuida das bordas, e o LOW já vem assim. Numa GTX 1660 em 1080p, tirar o FXAA poupa de 0,65 a 0,75 ms por quadro (uns 7% do tempo da placa) e deixa as texturas um pouco mais nítidas (medido em 24/12/2026).
- **Fila de quadros** (`advanced.cpu_render_ahead_limit` do Sodium): 1 em todos os níveis (o padrão é 3). Com a placa no limite, o atraso caiu de 24,5 para 16,2 ms e o FPS médio foi de 114 para 112. O Sodium desaconselha valores baixos, e só medimos em NVIDIA: se alguém reclamar de engasgo, comece por aqui.
- **Limite de FPS:** quem cuida é o launcher (depois da 2.5.3), pelo monitor de cada jogador: o dobro dos Hz abaixo de 120 Hz, e um pouco abaixo dos Hz em monitor de 120 Hz ou mais com G-Sync ou FreeSync ligado. Não ponha `maxFps` nos níveis: os dois ajustes brigariam.
- **Tetos:** pouca VRAM (menos de 7,5 GB tira o ultra, menos de 5,5 GB o alto...) e pouca RAM (menos de 11 GB: médio; com vídeo integrado, muito baixo). O processador limita a distância e as entidades, e o shader fica no máximo um nível acima do que ele segura.
- **Placa fora da tabela:** estima pela VRAM e o launcher mede a placa uma vez (WebGL, alguns segundos, só em PC sem vídeo híbrido). O botão "Medir de novo" fica na página Shaders do launcher.
- **Ajustes do jogador:** cada opção do shader, do vídeo e do Sodium que o jogador mudar no jogo continua dele, mesmo quando o nível muda. "Restaurar recomendado" volta tudo ao nível.
- A distância não passa de 12: o servidor usa `view-distance=12`, e acima disso não aparece nada.
- `client.graphics` (4 faixas, só Complementary) continua para o launcher antigo durante a atualização.

## Shaders para escolher (só jogadores)

Pedido do mirai em 25/12/2026. O launcher tem uma página **Shaders** com oito opções, fotos do mesmo lugar para comparar e um nível recomendado para cada um. Tudo sai do `shaders.json`, que o build copia para `client.shaders` no `mirai-pack.json`.

| Shader | De onde vem | Ultra | Alto | Médio | Baixo | Muito baixo |
|---|---|---|---|---|---|---|
| [Complementary Reimagined](https://modrinth.com/shader/complementary-reimagined) | no pack (Modrinth) | 11,4 | 9,2 | 7,8 | 6,5 | 6,2 |
| [Photon](https://modrinth.com/shader/photon-shader) | no pack (Modrinth) | 11,8 | 9,9 | 9,0 | 8,2 | 7,3 |
| [Bliss](https://modrinth.com/shader/bliss-shader) | no pack (Modrinth) | 16,2 | 10,0 | 9,8 | 8,9 | 8,9 |
| [Eclipse](https://github.com/Merlin1809/Eclipse-Shader) | baixado do autor, só para quem escolhe | 41,1 | 14,1 | 12,7 | 10,3 | 9,2 |
| [Solas](https://modrinth.com/shader/solas-shader) | no pack (Modrinth) | 17,7 | 14,8 | 8,7 | 7,6 | 7,6 |
| [Hysteria](https://modrinth.com/shader/hysteria-shaders) | no pack (Modrinth) | 17,4 | 11,5 | 10,0 | 7,9 | 7,7 |
| [Derivative](https://www.curseforge.com/minecraft/shaders/derivative-remastered) | baixado do autor, só para quem escolhe | 12,6 | 10,9 | 10,5 | 10,1 | 9,5 |
| [iterationT](https://www.minegraph.cn/shaderpacks/12) | o jogador baixa no site do autor | 24,3 | 19,5 | 15,9 | 11,7 | 11,0 |

Os números são milissegundos da placa por quadro numa GTX 1660 em 1080p, na base do mirai, no mais pesado de dois pontos (sem shader: 3,9). O launcher parte deles para recomendar o nível e estimar o FPS.

- **As opções de vídeo do jogo** (distância, entidades, nuvens) são as mesmas para todos e continuam em `client.presets`. O `shaders.json` só muda o shader.
- **Perfis do autor, com poucos ajustes nossos:**
  - o **Bliss** não tem perfis: os cinco níveis são nossos (sombra, neblina, nuvens e resolução interna);
  - o **Hysteria** usa a mesma distância de sombra em todos os perfis; aqui ela cai de 192 para 80 blocos conforme o nível. O borrão de movimento fica desligado;
  - o **Derivative** vem com desfoque de fundo, que atrapalha o jogo: desligado;
  - o **iterationT** vem com borrão de movimento e, nos dois níveis de cima, com desfoque de fundo: os dois desligados;
  - o **Photon** e o **Solas** não têm um quinto nível: o *Muito baixo* é o *Baixo* com sombra mais curta (e, no Photon, resolução interna de 65%).
- **Licenças:**
  - Complementary, Bliss, Solas e Hysteria ficam **fora** do `Survival-Plus-Completo.zip`, que nós hospedamos: os três últimos só podem ser baixados da página oficial, e a licença do Complementary só cita o Modrinth e o CurseForge (decisão do dono do servidor em 25/12/2026). O LEIA-ME traz o link de cada um, e o jogo abre sem shader até o jogador pôr o arquivo. Nos outros canais eles são links do Modrinth, o que os autores permitem.
  - Quem pode ir no zip tem `"zip": true` no `shaders.json`. Hoje é só o Photon.
  - Eclipse e Derivative não estão no Modrinth: o launcher baixa do GitHub e do CurseForge do autor, conferindo o SHA-1. Quem joga por outro launcher baixa à mão.
  - iterationT: não vai no pack, no zip nem dentro do launcher. O autor não autoriza republicar (o manual da versão 2.0.0 pede para não espalhar o arquivo em plataformas de fora da China) e só libera no site dele. O launcher abre a página numa janela própria, mostra onde clicar e instala o que for baixado. Se um dia o autor autorizar, ele vira `download` ou `slug`, como os outros.
- **iterationT com o Create (medido na 3.2.0):** as peças que giram aparecem, mas não fazem sombra, e o Colorwheel avisa no chat que o shader tem partes quebradas. É do shader: na sombra, ele cria uma variável com o mesmo nome da textura do jogo (`tex`), e a adaptação do Colorwheel não compila. O jogo segue normal.
- **Qual Eclipse e qual Derivative:** o Eclipse é o do Merlin1809 (feito a partir do Bliss), preso a um commit. O Derivative é o *Derivative Remastered*, do CurseForge: o original não está mais disponível.

**Acrescentar ou trocar um shader:**
1. Uma entrada no `shaders.json`: `slug` (e o slug em `mods.shaders` do `pack.config.json`), `download` ou `page` com `match`; `about` em pt e en; e os cinco níveis.
2. Meça os cinco níveis e preencha `gpuMs`. Sem isso ele funciona, mas o launcher não estima o FPS.
3. Fotos no launcher: `src/renderer/assets/shaders/<id>_<nível>_<cena>.avif`, 1280×720, nas cenas `dia` (2500), `tarde` (12350) e `noite` (15000), com a câmera em `-1258 70 -1440`, giro 75 e inclinação 4, no mundo de testes `estudio`. As ferramentas estão em `.cache/ajudantes-teste/shaders/` (`gera.py`, `roda.sh`, `tabela.py` e `converte.py`).

## Horizontes (opcional: o jogador liga no launcher)

Pedido do mirai em 27/12/2026. A página **Horizontes** do launcher liga o [Distant Horizons](https://modrinth.com/mod/distanthorizons) (LGPL-3.0), que desenha o terreno a quilômetros de distância. Vem desligado: quem não liga não baixa nada. Tudo o que o launcher precisa está no `horizontes.json`, que o build copia para `client.horizon` no `mirai-pack.json`.

**Por que o Distant Horizons,** entre os três analisados:

| Mod | Situação em 27/12/2026 |
|---|---|
| **Distant Horizons 3.5.0** | Versão para 1.21.1 com NeoForge, lado do servidor próprio e suporte nos oito shaders do launcher. **Escolhido.** |
| Voxy | Sem versão para o nosso jogo e sem lado do servidor. |
| SGVK (SeedGen Vulkanite) | Ainda não funciona por inteiro em multiplayer. |

### O par: distância de renderização × horizonte

As duas opções disputam o mesmo tempo da placa, então o launcher escolhe as duas juntas. Medido em 28/12/2026, já com as correções do mod do grupo (Horizonte leve e Minimapa leve), numa GTX 1660 com Ryzen 5 3600, 1080p, ligado a um servidor. Em FPS, com 4 km de horizonte:

| Lugar | Distância de renderização | Sem horizonte | Baixa | Média | Alta |
|---|---|---|---|---|---|
| O mais pesado, Alto | 8 | 124 | | 86 | |
| | 10 | 122 | | 89 | |
| | 12 | 111 a 121 | 90 | 85 a 88 | 74 |
| Base do mirai, Alto | 10 | 129 a 141 | | 110 | 94 |
| Base do mirai, Médio | 10 | 147 a 161 | 133 | 128 | 115 |
| Base do mirai, sem shader | 10 | 326 | 256 | 229 | 165 |

O que isso decide:

- **Baixar a distância de renderização não devolve o FPS do horizonte.** De 12 para 8, a diferença com ele ligado some no ruído. Por isso a sugestão usa 10, e 8 só no par mais leve: perto do jogador, o terreno de verdade é mais bonito que o do mod.
- **12 perde no voo:** o 1% mais lento cai de 40 a 43 FPS para 24 a 39, porque há mais chunks para montar. Só o par mais bonito, para PC com folga, usa 12.
- **A distância do horizonte quase não pesa.** De 2 para 4 km, na base, o Médio vai de 134 para 133 FPS na Baixa e de 133 para 128 na Média. Por isso os pares começam em 4 km.
- **O que pesa é ligar:** no lugar mais pesado, 2,4 ms na placa com a Baixa, 2,9 com a Média e 4,9 com a Alta. O processador também paga, de 0,7 a 1,9 ms, porque decide o que desenhar de longe.
- **Sem shader é barato:** de 0,8 ms (Baixa) a 3 ms (Alta).

**A conta do launcher contra a realidade:** com esta tabela (`cost`), ela foi comparada com 71 medições em três lugares. Nos dois mais pesados, erra de -5 a +4%. Na base do mirai, mais leve, fica de 3% acima a 28% abaixo do real. A tabela anterior, feita antes das correções e com a janela de carregamento do NeoForge no caminho, chegava a ficar 39% abaixo com o horizonte e prometia até 13% a mais sem ele.

**Os pares (`steps`), do mais bonito ao mais leve:**

| Horizonte | Qualidade | Distância de renderização |
|---|---|---|
| 4 km | Alta | 12 |
| 4 km | Média | 10 |
| 4 km | Baixa | 10 |
| 2 km | Baixa | 8 |

O launcher estima o FPS de cada par em cada nível do shader e fica com o mais bonito que entrega os quadros do monitor do jogador, ou o mais perto disso (a regra está no README do launcher, "A sugestão"). A distância de renderização do par nunca passa da que o nível já usava. Se nem o par mais leve segura o piso (60 FPS, ou 85 em monitor de 120 Hz ou mais), a sugestão é deixar desligado.

**A Mínima fica fora da sugestão:** é a mais leve (1 ms), mas o mar vira uma chapa azul e as torres viram blocos. Quem quiser escolhe à mão.

**Os outros shaders (`cost.factor`)** pagam uma fração do que o Complementary paga: Hysteria 0,26, Derivative 0,30, iterationT 0,32, Photon 0,63, Eclipse 0,77, Bliss 0,81 e Solas 1,11.

**A conta acerta?** Em seis combinações que não entraram nela, cinco ficaram a menos de 10% do medido. A sexta (Complementary no Baixo) saiu 14% mais pesada do que é, e assim o erro vai para o lado seguro. Só há medição em placa NVIDIA.

**Com o upscaler** (28/12/2026, Complementary no Médio, já com o horizonte carregado):

| Par | Imagem inteira | A 77% |
|---|---|---|
| Sem horizonte, distância 10 | 143 FPS | 181 |
| 4 km, Alta, distância 12 | 83 | 101 |
| 4 km, Média, distância 10 | 100 | 126 |
| 4 km, Baixa, distância 10 | 106 | 134 |
| 2 km, Baixa, distância 8 | 115 | 151 |

### Qualidades

As quatro partem das predefinições do mod, com ajustes que saíram das medições (`config.qualities`). As predefinições só existem na tela dele, então cada valor está escrito.

| Qualidade | O que muda da predefinição do mod | Como fica |
|---|---|---|
| Mínima | detalhe horizontal `LOW` | Só o topo do terreno: construções sem vãos e água opaca. |
| Baixa | blocos de 2 em 2 (`TWO_BLOCKS`) e detalhe vertical `MEDIUM` | Vãos e pontes aparecem. Água opaca. |
| Média | `TWO_BLOCKS` e detalhe vertical `HIGH` | Água transparente, sombra nos cantos e formas dos blocos. |
| Alta | descarte de cavernas ligado | Bloco a bloco, com o detalhe indo mais longe. |

O que se aprendeu, em ms por quadro da placa (Complementary no Médio, 2 km):

- **Cavernas:** a predefinição Alta desenha o que está embaixo da terra. Custa 5,5 ms, e ninguém vê.
- **De 2 em 2 blocos** poupa 1,2 ms, e de longe a diferença não aparece.
- **Detalhe vertical** acima do `MEDIUM` quase não custa na placa, e é ele que segura torres, pontes e árvores.
- **Mistura de biomas, textura de ruído e formato dos blocos** não mudam o tempo: ficam como no mod.

### Emenda entre o jogo e o horizonte

O mod desenha o horizonte também por trás do terreno de verdade. O `overdrawPrevention` diz onde ele começa, em fração da distância de renderização; fica no automático (`-1.0`), que o mod ajusta na hora: 0,2 com shader e de 0,3 a 0,9 sem ele. Um número fixo pouparia de 0,2 a 0,4 ms com shader, mas quem desligasse o shader dentro do jogo (tecla K) veria o terreno simplificado por cima do de verdade a 50 blocos de distância: aconteceu com 0,4 nas fotos de 28/12/2026.

### Neblina

Os shaders escondem o que está longe com uma neblina pensada para poucos chunks. Com o horizonte ligado, o launcher grava só estas opções por cima do nível (`fog`); ao desligar, elas voltam. Os valores saíram de fotos do mesmo lugar, com 4 km à frente, de dia e no fim da tarde.

| Shader | Opção | De fábrica | Com o horizonte |
|---|---|---|---|
| Complementary | `ATM_FOG_DISTANCE` | 100 | 300 |
| Photon | `OVERWORLD_FOG_INTENSITY` | 1.00 | 0.50 |
| Bliss e Eclipse | `Haze_amount` | 1.0 | 0.4 |
| Solas | `FOG_DENSITY` e `FOG_DISTANCE` | 0.5 e 120 | 0.2 e 200 |
| Hysteria | `WEATHER_D0_FOGGINESS` a `D11` | 4.50 | 0.20 |
| Hysteria | `AIR_FOG_MIE_DENSITY_*` (cinco) | 0.0050 a 0.0370 | 0.0030 |
| Derivative | `BORDER_FOG` | desligado | ligado: esconde a borda do mapa |
| iterationT | | | de fábrica já combina |

O Hysteria era o caso grave: o `FOGGINESS` multiplica a neblina por 10 em todos os climas, e o horizonte inteiro sumia. Baixar só a densidade não resolve.

### No servidor

O mod entra no pack só no servidor (`sides`). Quem não o tem entra normalmente e não recebe nada. A configuração é a `config/DistantHorizons.toml`:

| Chave | Valor | Por quê |
|---|---|---|
| `savedLodsOnly` | `true` | O servidor só manda o que já está pronto. No padrão do mod, ele geraria terreno com gente jogando. |
| `generatorPlan`, `chunkGeneratorMode` | `CHUNKS_ONLY`, `PRE_EXISTING_ONLY` | Com o primeiro em `DISABLED`, de qualquer um dos lados, os pedidos do jogador não são atendidos. |
| `numberOfThreads` | 2 | O processador é do jogo. |
| `serverId`, `serverKey` | fixos | São o nome do mapa no PC de cada jogador. Se mudarem, todos baixam o horizonte de novo. Num mundo novo, troque o `serverKey`. |
| `generationRequestRateLimit` | 100 | Quantos pedaços do mapa cada jogador pede por segundo. Vale o menor entre o servidor e o jogador, e por isso está também no `horizontes.json` (`config.always`). |
| `playerBandwidthLimit`, `globalBandwidthLimit` | 2.000 e 6.000 KB/s | A internet da casa, que manda uns 10.000 KB/s (medido em 28/12/2026). O limite do jogador é tirado pelo launcher (abaixo). |
| `realTimeUpdateDistanceRadiusInChunks` | 384 | O que alguém constrói aparece no horizonte dos outros. |
| `enableAutoUpdater` | `false` | A versão precisa ser a do pack. |

**A primeira vez** (medido em 28/12/2026 na base do mirai, com o servidor de teste no mesmo PC; Ryzen 5 3600, 4 km na Média). O mirai viu 60 FPS onde o launcher prometia 100, e o culpado era este carregamento:

| | Padrão do mod | Como ficou |
|---|---|---|
| Paisagem completa | 40 s | 30 a 45 s |
| Processador livre de novo | uns 18 minutos (estimado pelo ritmo) | **3 minutos** |
| Pedaços baixados | uns 14 mil | **354** |
| Espaço no PC do jogador | 480 MB | **153 MB** |
| Núcleos ocupados enquanto carrega | 6,5 | 3,5 |
| FPS depois de 1 minuto | 76 a 86 | 101 a 121 |

O que muda isso, tudo em `config.always` do `horizontes.json`, menos o último:

- **`surfaceRegenMaxDistancePercent = "0.0"`: o que mais pesa.** Com a paisagem pronta, o mod continuava baixando o detalhe máximo de **toda** a área, até do que está a 4 km e aparece simplificado. O texto dele diz que a opção só vale para outro modo de geração, mas o código também a usa no que vem do servidor. O detalhe de um lugar continua chegando quando o jogador se aproxima.
- **`playerBandwidthLimit = 0` no jogador:** ele tem um limite próprio, de 500 KB/s, e vale o menor entre o dele e o do servidor. Sem tirar o dele, mudar o do servidor não faz nada.
- **Um quarto dos núcleos** (`horizonThreads`, no launcher), e não a metade: 6 fios em vez de 3 só adiantavam o mapa em 20%.

O mod do grupo avisa na tela quando o mapa começa a chegar e quando ele chegou (`docs/horizonte.md` do mod).

**Aviso inofensivo no log, uma vez por abertura:** `Failed to create cached rough sampler` (`ClassCastException` com o C2ME). É de um modo de geração que não usamos, e o próprio mod troca de método sozinho.

O mapa (6 km em volta do centro, com o terreno que ninguém explorou, e 2 km em volta das bases distantes; desde 28/12/2026 o pedido é de 12 km, que ficam prontos em cerca de duas madrugadas) é feito de madrugada, numa cópia do mundo, pelo `scripts/horizonte.sh` do servidor. Está no `servidor-linux/LEIA-ME.txt`, seção *Horizonte*. As coordenadas das bases ficam só no servidor: este repositório pode ser lido por qualquer launcher.

### Quem joga sem o Mirai Launcher

O `.mrpack` e o zip levam a `config/DistantHorizons.toml` pronta, com o par de um PC médio (`HORIZON`, em `tools/mrpack-export.mjs`). Sem o mod, ela não faz nada. O jar o jogador baixa à mão, na versão exata: o link está no 🎮・como-jogar e no LEIA-ME do zip. O Updater não mexe nele.

### Trocar a versão do mod

1. Mude o `pins` do `distanthorizons` e rode o build: ele dá ERRO até o `horizontes.json` ser conferido.
2. Confira se as chaves de `config` ainda existem na configuração que o mod novo gera, e a `_version` dela.
3. Meça de novo (ferramentas em `.cache/ajudantes-teste/horizonte/`: `lotes.py` gera os roteiros, `roda.sh` abre o jogo oculto e `tabelas.py` monta as tabelas), preencha `cost` e troque `measured` e `version`.
4. O jar do servidor e o do jogador trocam juntos: o launcher lê o endereço e o hash do mesmo registro.

## Fluidez: upscaler e resposta rápida (só jogadores)

Pedido do mirai em 27/12/2026: mais FPS e menos atraso entre o mouse e a tela, em qualquer placa. As duas partes são do mod do grupo (como funcionam: `mods-src/survival-plus/docs/fluidez.md`), e quem decide é o Mirai Launcher, na mesma conta do shader, da distância de renderização e do horizonte. O que ele precisa saber está no `fluidez.json`, que o build copia para `client.fluidity` no `mirai-pack.json`.

- **Resposta rápida:** ligada para todos. Sem o launcher, também: o mod nasce com ela ligada.
- **Upscaler:** o mundo é desenhado a 77% ou a 67% da tela e ampliado com o FSR 1. Entra **só quando compensa**: quando a imagem inteira não alcança os quadros do monitor e a menor permite um nível mais bonito, ou o horizonte. Sem o launcher, o mundo sai no tamanho da tela.

**Os valores do `fluidez.json`:**

- **`steps`:** os tamanhos e quanto cada um perde em beleza, contado em níveis do shader. A 77%, meio nível: o Alto a 77% ganha do Médio inteiro. A 67%, 1,2: o Alto a 67% só entra se o Médio inteiro também não couber. Foi julgado por fotos do mesmo lugar, em 1080p. Em 1440p e 4K o launcher desconta menos, porque sobra mais pixel. Abaixo de 67% a sugestão não vai: as folhas e o que está longe viram ruído.
- **`passMs`:** o que a ampliação custa por quadro (medido: 0,33 ms).
- **`pixels`:** a parte do tempo da placa que depende dos pixels, em cada shader. O resto (sombras, criaturas, vértices) não encolhe com a imagem.

| Shader | Imagem inteira | A 77% | A 67% | Parte dos pixels |
|---|---|---|---|---|
| Complementary (Ultra) | 10,4 ms | 7,9 ms | 6,9 ms | 0,63 |
| Photon | 8,3 ms | 6,5 ms | 5,8 ms | 0,62 |
| Bliss | 8,2 ms | 6,8 ms | 6,2 ms | 0,52 |
| Eclipse | 12,4 ms | 9,2 ms | 7,9 ms | 0,69 |
| Solas | 8,2 ms | 6,4 ms | 5,7 ms | 0,64 |
| Hysteria | 8,5 ms | 6,8 ms | 6,2 ms | 0,56 |
| Derivative | 8,0 ms | 6,9 ms | 6,3 ms | 0,45 |
| iterationT | 15,2 ms | 11,1 ms | 9,3 ms | 0,71 |

Medido em 28/12/2026 na base do mirai (GTX 1660, 1080p, nível Médio dos shaders sem nível citado), já com o passe incluído e sem a janela de carregamento do NeoForge. Vale sempre a menor parte entre os dois tamanhos (no Complementary, entre todos os níveis), para a estimativa errar para o lado seguro.

**Medir de novo** (shader novo ou atualizado): em `.cache/fps-estudo/sessoes/`, `gera.py pixels3` escreve o roteiro, `CONFS="$PWD/conf-semjanela" roda.sh pixels3 r-pixels3.txt` abre o jogo oculto e `partes3.py res-pixels3 p3` faz a conta. Ela mede o mesmo lugar com a imagem inteira e com a menor: `parte = (1 − (tempo menor − passe) ÷ tempo inteiro) ÷ (1 − tamanho²)`. **Cuidado com dois enganos:** no modo oculto, a placa da NVIDIA segura os quadros no ritmo do monitor (o roteiro usa `troca nao` para evitar), e com a janela de carregamento ligada a imagem menor sai mais lenta do que deveria.

**A janela de carregamento:** desligada para todo mundo (`earlyWindowControl = false` no `fml.toml`, que é gerenciado desde a 2.4.1). Com ela, qualquer mudança de tamanho da imagem deixava o jogo uns 20% mais lento até fechar. Isso foi medido em NVIDIA; AMD e Intel podem ter o mesmo problema, e o usuário preferiu não arriscar. O porquê está em `mods-src/survival-plus/docs/fluidez.md`. Enquanto o jogo carrega, nada aparece na tela por até um minuto.

## Vidros conectados (só jogadores)

Desde a 2.1.0, o mod **Fusion** com o resource pack **Fusion Connected Glass** tira as bordas entre vidros iguais que se tocam: comum, colorido e escurecido, em bloco e em vidraça. O desenho do vidro continua o do Minecraft (escolha do dono do servidor em 24/12/2026).

- O launcher liga o resource pack uma vez. Quem o desligar no jogo continua sem ele.
- Fica antes dos dois do Mirai na lista, para não cobrir nada deles.
- Os vidros do Create já se conectavam sozinhos e não mudam.

## Animações da tela, da mão e do corpo (só jogadores)

Desde a 2.3.0, escolha do dono do servidor depois de testar no jogo (27/12/2026). A análise, com o que ficou de fora e as medições, é o `ESTUDO-MODS-VISUAIS.md`, na pasta de cima.

| Mod | O que faz |
|---|---|
| Punchy | Mãos e itens animados em primeira pessoa: andar, correr, cair, nadar, comer, abrir portas |
| Camera Overhaul | A câmera inclina de leve com o movimento |
| Elytra Physics | O élitro balança como uma capa |
| Smooth Gui | As telas abrem com movimento |
| Fancy Toasts | Os avisos de conquista e de missão animados |
| Legendary Tooltips | Moldura na descrição dos itens, pela raridade (traz o Iceberg e o Prism) |
| Cursors Extended | O ponteiro do mouse muda conforme o que está embaixo |
| Crawl on Demand | Rastejar (Shift+Z). Este fica também no servidor, que recusa quem não o tem: por isso a 2.3.0 obriga todo mundo a atualizar |

Texturas, ligadas uma vez pelo launcher (quem desligar continua sem elas): Cubic Sun & Moon, Enchant Icons, Create Style Sophisticated Backpacks, Torches Reimagined e Better Lanterns.

- **`config/cameraoverhaul.toml`:** o movimento a uns 65% do padrão do mod, a pedido. Não é gerenciado: quem quiser mais ou menos muda em *Mods → Camera Overhaul* e continua assim.
- **`config/punchy/punchy_config.json`:** `itemBlacklist` com os instrumentos do Immersive Melodies, que têm a pose deles. O resto é o padrão.
- **`config/badoptimizations.txt` (gerenciado):** `enable_toast_optimizations: false`. O ajuste do BadOptimizations pula o desenho dos avisos quando a lista do Minecraft está vazia, e o Fancy Toasts usa uma lista própria: os dele não apareciam.
- **Custo medido** (GTX 1660): a média de FPS não muda, os quadros mais lentos pioram uns 6%, e o jogo usa perto de 0,9 GB a mais de memória, quase tudo do Punchy.

## Teclado (só jogadores)

A `baseline` é o padrão de cada ação: o `options.txt` original do pack, o padrão do Minecraft e, para o resto, o padrão de cada mod lido no próprio jar. O `keys` só difere dela no que colide e no que não precisa de tecla (tabela abaixo). O mapa de teclas fica em `keybinds.json`, ligado em `pack.config.json` por `client.keybinds`. O build copia o mapa para o `mirai-pack.json` e para as linhas `key_` do `options.txt` do pack (instalação nova já nasce com ele). Quem já joga recebe uma mescla do Mirai Launcher (2.4+) na primeira abertura depois de cada `revision` nova:
- tecla que o jogador não mudou (igual à `baseline`, o padrão de antes do mapa) recebe a do mapa;
- tecla que o jogador mudou e que o mapa também mudou recebe a do mapa (o mapa novo tem prioridade);
- tecla que o jogador mudou e que o mapa não mexeu continua a do jogador, a menos que bata com outra ação no mesmo contexto: aí volta para a do mapa, ou fica sem tecla se a do mapa já for outra tecla do jogador. O log do launcher lista o que mudou.

`guiOnly` (JEI, TrashSlot, ordenação, Trade Cycling, Ponder) só vale com uma tela aberta e `vehicleOnly` (Immersive Aircraft, rádio do Ad Astra) só dentro de um veículo: não colidem com as teclas do mundo. `shared` são as que dividem a tecla de propósito (wall jump e detalhes do Jade no Shift, modificadores do Create, Carry On).

| Tecla | Ação | Por quê |
|---|---|---|
| **H / J / X** | Habilidade do capacete / do peitoral / das botas (Cataclysm, Legendary Monsters; no J também o impulso do élitro de alma do Deeper Darker e o voo do traje do Ad Astra) | Uma peça de armadura por vez em cada parte do corpo: as ações da mesma tecla nunca disparam juntas, mesmo aparecendo em vermelho na tela de Controles. O `options.txt` do pack já punha o voo do Ad Astra no J, mas com o id antigo (`Toggle Suit Flight`), e ele ficava no padrão V. |
| **L** | Livro de missões (FTB Quests) | O FTB Quests vem sem tecla. O L era das conquistas do vanilla, que o livro substitui como guia; as conquistas continuam no menu de pausa e ficam sem tecla (`revision` 2). |
| **Shift+Tab** | Ranking do servidor (mod do grupo) | Pedido do mirai para a 2.0.0. O Tab sozinho continua sendo a lista de jogadores. O painel da Steam usa o mesmo atalho: quem abre o jogo por ela troca um dos dois (`revision` 7). |
| **X** (segurar) | Habilidades ativas do Relics | O padrão do mod é o Alt esquerdo, que trava a roda do mouse nas ferramentas e nos moldes do Create (issue 328 do Relics). No X ficam as habilidades de bota, uma peça que ninguém usa junto com frequência, e a do Relics só age com uma relíquia ativa equipada. Pesquisar (Shift sobre o item) é só de inventário (`revision` 7). |
| **V** | Transmissor do Deeper Darker. A "habilidade" do Cataclysm também fica no V, mas nenhum item do mod usa essa tecla nesta versão (conferido no jar); as armas dele funcionam pelo botão direito. | Sem mudança (é o que o `options.txt` do pack já fazia). |
| **O** | Menu do Simple Voice Chat | O padrão do mod é o V, que no pack é da habilidade do item. O O fica junto dos outros menus (U, I, P). Na primeira entrada no servidor o mod avisa no chat "aperte O para configurar" e pergunta push-to-talk ou ativação por voz e a tecla de falar, por isso o pack não escolhe tecla de falar (o mod também vem sem). |
| **R**, **'** (à esquerda do 1) | Escavar em veio (segurar), forma da escavação | Sem mudança. O rádio do Ad Astra também é R, mas só abre dentro do rover. |
| **Shift+Z** | Deitar e levantar (Crawl on Demand) | Os padrões do mod batiam com o pack: o Alt esquerdo é do Create e da visão livre das aeronaves, e o Z é o rolamento do Bosses'Rise. A segunda tecla dele, de segurar, fica sem uso (`revision` 8). |
| **G**, **Ctrl+G** | Menu radial e modificadores do Effortless Building | Sem mudança. |
| **Z / C / B / Y / I / P / N / U / M** | Rolamento, zoom, mochila, terminal sem fio, acessórios, portais, novo waypoint, waypoints, mapa | Sem mudança. |
| **~** (ao lado do Ç) | Menu de terrenos do Open Parties and Claims | O id é `key.keyboard.apostrophe`, a posição do apóstrofo no teclado americano; no ABNT2 essa tecla é o `~`. Sem mudança: é o padrão do mod e estava livre (`revision` 3). A tela de party dele (padrão G) fica sem tecla: o G é do Effortless Building e as parties do pack são as do FTB Teams. |
| Sem tecla | Mutar, desligar o voice, grupos e esconder ícones (padrões M, N, G e H, que batiam com mapa, waypoint, Effortless e capacete); rastros e asas do Placebo (8 e 9 do teclado numérico); alternar upgrades da mochila (Alt+Z/X); escolher shader (O); teclas do Jade no teclado numérico; configurações do Xaero (]) e waypoint instantâneo (+ do teclado numérico); menu, inspecionar e as duas animações de espada do Punchy (F8, I, G e J, que batiam com acessórios, Effortless e peitoral) e o menu do Fancy Toasts (K, que é do shader) (`revision` 8) | Não é jogabilidade: tem botão no menu do próprio mod ou em *Vídeo*, ou é cosmético. Dá para ligar em *Opções → Controles*. |

## Os dois lados

| Arquivo | Mudança | Por quê |
|---|---|---|
| `xaero/lib/common.cfg` | `allow_internet_access = false`; `everyone_tracks_everyone = true` | A biblioteca do Xaero não consulta a internet (checagem de versão e Patreon). "Todos rastreiam todos" é o que põe a cabeça de cada jogador no minimapa e no mapa-múndi a qualquer distância, e não só quando está perto (sem isso, só os da mesma party do FTB Teams apareceriam de longe). Quem decide é o servidor. |
| `fml.toml` | `versionCheck = false`; janela de carregamento 1280×720, `earlyWindowMaximized = true` | Sem checagem de versão de cada mod ao abrir. O launcher não define o tamanho da janela, então o jogo abria em 854×480. Agora abre maximizado. Desde a 2.4.1, `earlyWindowControl = false` (ver *Fluidez*): a janela de carregamento não aparece, e quem abre o jogo maximizado é o mod do grupo. |
| `serilum/collective.json` | `enableUpdateChecker = false` | Mesma ideia: não procura atualização dos mods da Serilum. |
| `bcc-common.toml` | `modpackName = "Survival Plus"`, `modpackVersion` = versão do pack | O Better Compatibility Checker mostra o pack e a versão na lista de servidores e avisa quando o jogador está com outra versão. O build mantém os dois valores iguais ao `pack.config.json`, e o arquivo é sempre regravado. |
| `xaero/minimap/server_profiles/default.cfg`, `xaero/world-map/server_profiles/default.cfg` | Só o nome do perfil, sem impor nenhum valor (até 20/12/2026: `minimap_cave_mode_allowed = false` e `cave_mode_allowed = false`) | O Xaero aplica o perfil `default` do servidor a todos os jogadores, por cima do que cada um escolheu. Ele proibia o modo caverna, porque a troca de camada derrubava o FPS. Em 20/12/2026 o dono do servidor liberou: cada jogador escolhe no próprio minimapa. Os arquivos continuam gerenciados para a liberação chegar também ao servidor já instalado. Para mudar com o servidor ligado, sem reiniciar: um operador abre "Minimap Server Settings" e as configurações de servidor do World Map, de dentro do jogo. |
| `dynamicportals-common.toml` | 12 requisitos (eram 32); `consumeBypassItems = []` | Lista fechada pelo dono do servidor: chefes de verdade (com barra de chefe ou marcados assim pelo mod), espalhados por biomas diferentes, com um do Minecraft puro em cada portal (Guardião-Mestre e Wither); os outros chefes viraram desafio por curiosidade no livro de missões. **Nether (5):** Guardião-Mestre (Elder Guardian), Frostmaw, Sirok (Sandworm), Colosso do Musgo (Overgrown Colossus) e Cobóleto Gladiador (Kobolediator). **End (7):** Wither, Monstruosidade de Netherita, Ignis, Nerakyss (Kraken), Fóssil Ancestral (Ancient Remnant), Wither Robô-Mecânico (The Harbinger) e Paladino Possuído (Possessed Paladin). Ficaram de fora por decisão: Warden (não é bem um chefe), dragões, Ciclope, Hidra, Umvuthi, Helvar, Invocador e Karkinos. A ordem da lista é a ordem no desenho do livro. Acrescentar um requisito depois que uma party abriu o portal tranca de novo para ela. Sem atalho por item: creme de magma e fruta do coro só existem nas próprias dimensões. Op destrava alguém com `/dp debug complete nether <jogadores>` (ou `end`). |
| `ftbquests/quests/` | Livro de missões inteiro, gerado de `quests-src/` pelo build: `fallback_locale` pt_br, progressão `flexible` (o que for feito fora de ordem conta), recompensa individual (`default_reward_team = false`), sem resgate automático, sem caixas de saque e sem itens de emergência; desde a 1.9.0, nenhuma recompensa sai pelo "coletar todas" (`exclude_from_claim_all` em todas) | O pack tem mais de 150 mods e os jogadores se perdiam. O "coletar todas" despejava de uma vez as recompensas de capítulos inteiros; agora cada uma se pega na própria missão (pedido do dono do servidor, 21/12/2026). É regra do servidor (`managedConfigs`) e o servidor apaga a pasta antes de copiar, para não sobrar capítulo antigo. Como escrever e a regra dos IDs: [QUESTS.md](QUESTS.md). |
| `souldebt-common.toml` | `protected_items.ids` com 301 regras, que cobrem 986 itens (o padrão do mod tem 34 e cobre 77) | Os itens que nunca entram na Dívida de Alma. O padrão do mod não cita os mods de chefe, então a arma de um chefe podia ser cobrada numa morte. Detalhes em *Itens protegidos da Dívida de Alma*. |
| `upgrader-common.toml` | `houseEdge = 0.8` e `maxChance = 0.8` (eram 0.9); `minChance = 0` (era 0.001); `attemptLimit = 8` por `attemptWindowSeconds = 3600` (não havia limite) | A aposta de itens do Upgrader. A chance é 80% do valor apostado dividido pelo do prêmio, e no máximo 80%. Sem chance mínima, porque com ela um bloco de terra teria 0,1% de chance em qualquer coisa. Detalhes em *Upgrader*. |
| `upgrader-materiais.json` | Arquivo nosso: o preço de 342 materiais e colecionáveis, o teto por giro (2.000) e as exceções | Substitui a tabela de preços do mod, que dava um ovo de dragão por 3 pedregulhos. |
| `openpartiesandclaims-server.toml` | `primaryPartySystem = "ftb_teams"`; parties próprias do OPAC desligadas (`[serverConfig.parties] enabled = false`); `permissionSystem = "permission_api"`; `forcedBlockProtectionExceptionList` com `waystones:*`. O resto é o padrão do mod: até 500 chunks protegidos e 10 mantidos carregados (forceload) por jogador, só enquanto o dono está online (`offlineForceload` fica desligado e só op muda), proteção contra quem não é da party (baús, portas, fornalhas, quebrar e pôr blocos, animais), contra explosões, fogo, pistões, líquidos e as máquinas do Create; PvP continua valendo dentro do terreno; terreno de quem fica um ano sem entrar expira | Cada um protege a própria base (inclusive dos dragões: veja o Claim Guard, no mod do grupo: `mods-src/survival-plus/`): tecla `~`, ao lado do Ç (menu), ou botão direito no mapa do Xaero (M). Party é uma só, a do FTB Teams (a mesma das missões): quem é da party tem acesso total ao terreno do outro. As waystones continuam usáveis por todos dentro de terreno alheio (só usar, não quebrar). É regra do servidor (`managedConfigs`). O OPAC não tem tradução pt_br: a tela dele fica em inglês. Falha conhecida: com o Create Aeronautics (fora do pack), Honey Glue mais Physics Assembler levaria blocos de terreno alheio. |
| `walljump.json5` | `enableDoubleJump = false`; `enableSpeedBoost = false` | O grupo pediu só o wall jump: agarrar, deslizar e pular de parede em parede (e de cercas). Pulo duplo e impulso de corrida mudariam a movimentação de tudo. |
| `carryon-common.toml` | `pickupPlayers = false`; bloqueados: spawner, trial spawner, vault, ametista brotante e blocos do Cataclysm; nenhuma criatura do Ice and Fire | Carregar spawner, vault e ametista brotante quebra o equilíbrio (são blocos que não se movem no vanilla). Mexer nos altares do Cataclysm quebra as lutas. Carregar outro jogador é só convite a trollagem. Um dragão no colo também não. Waystones, Create e Farmer's Delight já vinham bloqueados. |
| `watermedia.toml` | Lista de sites ligada (`player.whitelist`), com 35 domínios: YouTube, Twitch, Kick, TikTok, X, Bluesky, Instagram, Facebook, Streamable, Medal, BiliBili, Odysee, SoundCloud, Imgur, Gyazo, Lightshot, Tenor, Giphy, Discord, Google Drive, Dropbox, MediaFire e links diretos de imagem (Pinterest, Flickr, Wikimedia, Reddit, miniaturas do YouTube); `trustLocal = false`; `defaultQuality = "HIGH"` (era `HIGHER`); `cacheBudget = 2048` (era 8192) | O WaterMedia 3 é quem toca as telas do WaterFrames 3, e a lista de sites saiu do WaterFrames para cá. A lista é conferida no jogo de quem assiste, então vale para todos (`managedConfigs`). Entram só os sites que o WaterMedia sabe abrir: página de Vimeo, Dailymotion, Reddit, Pinterest e Flickr não toca, então ficou de fora para não prometer o que não funciona. Conteúdo adulto continua bloqueado (`platforms.allowMatureContent = false`). `trustLocal` desligado: com ele, um link podia apontar para arquivos do PC ou para a rede de casa de quem está olhando a tela. 1080p (`HIGH`) em vez de 1440p: numa tela do jogo não se vê diferença, e cada tela gasta menos banda, CPU e placa de vídeo. O cache de mídia fica na pasta temporária do Windows e podia chegar a 8 GB; 2 GB bastam. |
| `waterframes-server.toml` | Padrões do WaterFrames 3 (telas até 40×40 blocos, som até 64 blocos) | O arquivo do WaterFrames 2 tinha outro formato e a lista de sites. A versão 3 ignora as chaves antigas, então o pack manda o arquivo novo, sempre regravado (`managedConfigs`). O volume das telas sai com 60% da força em todos os jogos, mas isso não é config: é uma correção do mod do grupo (`VolumeTelaMixin`), porque o `maxVolume` daqui só corta o topo. |
| `ad_astra.jsonc` | `planetRandomTickSpeed = 10` (era 20) | É o random tick dos planetas: plantas secando, água congelando. 20 é quase 7× o vanilla em cada chunk carregado num planeta. Com 10 o efeito continua visível e custa metade. |
| `enhancedai/server.toml` | `Max visited nodes multiplier = 2.0` (era 4.0); `Enable Drowned attack during day = false`; `Enable Sun resistant drowned = false`; `Enable Drowning targets = false` (desde a 2.1.0) | O primeiro é quantos blocos um mob pode testar ao procurar caminho até você. O vanilla é 1. Com 2 os mobs continuam achando caminhos longos e o pior caso de pathfinding no servidor cai pela metade. Os dois seguintes devolvem o Afogado ao vanilla: queima no sol e de dia só ataca quem está na água. O último tira a morte sem saída no fundo do mar. Veja *Afogados*. |
| datapack do pack, `data/enhancedai/tags/entity_type/mobs/pick_up_and_throw/` (só no servidor) | Tira o Piglin Zumbificado das listas `can_pick_up` e `can_be_picked_up` | O Enhanced AI faz 5 a 10% dos zumbis pegarem outro nas costas para arremessar no alvo, e contava o Piglin Zumbificado como zumbi. Numa fazenda de ouro eles vivem bravos, e os empilhados travavam a fazenda. Os zumbis comuns continuam arremessando. |
| `iceandfire/iaf-common.json` | `seaSerpent.spawnChance = 0.0004` (era 0.004); `troll.spawnWeight = 15` (era 60) | **Serpente Marinha dez vezes mais rara**, mas não removida: só ela dá as escamas da armadura da Maré e as presas do Tridente da Maré. O troll tinha 60 de peso, contra 95 do zumbi: de noite, metade do que aparecia nas florestas era troll. Os dragões seguem o padrão do mod, inclusive **quebrando blocos** (`griefing`, `tamedGriefing`), selvagens e domados. |
| `iceandfire/iaf-client.json` (só jogadores) | `customMainMenu = false` | O mod troca a tela inicial do jogo pela dele. O arquivo é sempre regravado, então o menu fica fixo no padrão do Minecraft. |
| `immersive_melodies.json` | `instrumentVolumeFactor = 0.4` (era 1.0) | Instrumentos 60% mais baixos. O volume é de quem ouve, e o servidor não manda nele; por isso o arquivo é sempre regravado. |

### Itens protegidos da Dívida de Alma

`config/souldebt-common.toml`, sempre regravado. Quem sorteia é o servidor. A lista foi refeita em 24/12/2026 a partir dos dados do próprio jogo: os 5.781 itens, as 6.737 receitas e as 3.983 tabelas de saque do pack.

**Entra na lista o item que:**
- guarda outras coisas dentro (mochilas, caixas de ferramentas e pacotes do Create, gavetas, cristal de invocação de dragão);
- só sai de chefe ou de criatura rara, ou é feito com o que eles soltam;
- só aparece em baús, com chance baixa, e não tem receita;
- é veículo, foguete ou traje espacial (perder o traje em outro planeta mata de novo);
- leva netherita ou é equipamento de fim de jogo.

**Fica de fora, de propósito:** ferro, ouro, diamante e esmeralda, comida, blocos comuns, flechas e o equipamento de diamante, mesmo encantado. A morte precisa custar alguma coisa.

**Ao atualizar ou acrescentar um mod de chefes, relíquias ou mochilas,** confira se os itens novos dele estão na lista. As regras aceitam `*`, então `cataclysm:ignitium_*` já cobre as peças novas de ignítio.

### Upgrader

Avaliado em 25/12/2026, a pedido do mirai. O mod tinha 899 mil downloads no CurseForge naquele dia, um pouco abaixo da regra de 1 milhão.

**Como ele vem não serve para o pack.** Ele dá preço a todos os itens, e onde não acha receita chuta pela raridade: latão, mecanismo de precisão e ovo de dragão por 3 (o preço de 3 pedregulhos), armas do Cataclysm e motor criativo por uns 6 diamantes, e netherita antes de o Nether abrir. Fechar isso com a lista de bloqueio dele exigiria milhares de ids, refeitos a cada atualização.

**Por isso a regra é a contrária:** só entra o que se faz na bancada, no forno ou no cortador de pedra com os materiais de `config/upgrader-materiais.json`. São cerca de 2.300 itens dos 5.300, quase todos blocos, mobília, ferramentas e materiais. A parte Upgrader do mod do grupo cuida disso, dos portais e do limite (`mods-src/survival-plus/docs/upgrader.md`).

**Os colecionáveis são a graça da lista:** discos, moldes de enfeite de armadura, fragmentos de cerâmica, desenhos de estandarte e cabeças não se fazem na bancada e não deixam ninguém mais forte. Custam caro de propósito (de 16% a 53% de chance com a aposta cheia), e quem ganha algo de 1.000 ou mais com até 25% de chance aparece no chat.

**Os números** (aprovados pelo dono do servidor em 25/12/2026): 1 diamante vale 400, 1 ferro 25, 1 ouro 50, 1 esmeralda 10 (era 40 até a revisão de 26/12/2026: os aldeões a dão fácil) e 1 lingote de netherita 10.200. Cada giro aproveita no máximo 2.000: em média, 4 diamantes por 80 ferros. O limite de 8 giros por hora saiu em 25/12/2026, a pedido dele.

**Ao acrescentar um mod,** não é preciso fazer nada: item sem preço não entra. Para liberar os blocos dele, ponha o material de partida em `livre`, `nether` ou `end`.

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
| `immersive_optimization.json` | Fora da redução de tick: chefes (`#c:bosses`), Cataclysm, Mowzie's, Legendary Monsters, Block Factory's Bosses, Mutant Monsters, Ice and Fire, aviões do Immersive Aircraft e foguetes do Ad Astra | O mod reduz o tick de entidades longe ou fora da visão, o que é ótimo para o TPS. Num chefe que está te atacando pelas costas, ou num veículo, isso vira travada na luta ou no voo. São poucas entidades, então o custo é desprezível. |
| `structure_layout_optimizer.jsonc` | `deduplicateShuffledTemplatePoolElementList = true` | Gera as estruturas um pouco mais rápido, o que pesa com YUNG's, Towns and Towers e Moog's juntos. O layout continua correto; só deixa de bater com a mesma seed do vanilla puro. |
| `neoforge-server.toml` | `advertiseDedicatedServerToLan = false` | Não anuncia o servidor dedicado na rede local. |
| `global_packs/required_data/survival-plus/` | Datapack do pack, carregado pelo GlobalPacks: limite de densidade do Afogado (`neoforge:add_spawn_costs`) e cidade submersa do Hopo; conquista raiz do Ice and Fire sem anúncio no chat; carne podre na composteira (`data_maps/item/compostables.json`, 50% de chance por item, como a fatia de melancia); asurine e veridium no misturador do Create (`recipe/mixing/`: 3 bolas de argila, 1 sílex e 250 mB de água dão asurine; com 50 mB de lava no lugar da água, veridium) | Veja *Afogados*. A composteira usa o data map da NeoForge, sem mod a mais. A conquista se ganha só por entrar no mundo, e o anúncio ia para todo mundo. As duas receitas dão cobre e zinco renováveis: o Create já mói as duas pedras (asurine dá zinco, veridium dá cobre), só não havia como fabricá-las. São as receitas do mod Create: Copper & Zinc, que ficou fora porque não traz mais nada; as dele estão no formato antigo do Create, e aqui usam o do 6.0.10. Na conta do Create, cada asurine rende em média 3 pepitas de zinco e cada veridium umas 8 de cobre (moendo e lavando), e lavar o cobre moído devolve argila metade das vezes. Como as receitas vêm do servidor, valem para todo jogador, de qualquer launcher, e aparecem no JEI. |
| `pingwheel.server.json` | `defaultChannelMode = "GLOBAL"` (era `AUTO`) | No modo `AUTO`, a marcação do Ping Wheel só chegava a quem estava no mesmo grupo de voz, no mesmo time do FTB Teams ou no mesmo time do placar: quem tinha party não via a marcação de quem não tinha, e vice-versa. Por isso "às vezes não aparecia para todos". Com `GLOBAL`, chega a todos. Quem quiser marcar só para um grupo combina um canal: `/pingwheel channel <nome>`. A versão está fixada em 1.12.2 (`pins`): a 1.13 é uma beta de 20/12/2026, com opções novas no servidor; confira a config antes de soltar. |
| `mowziesmobs-common.toml` | Naga: `spawn_rate = 14` (era 20). O resto é o padrão do mod | 30% menos Nagas (pedido de 21/12/2026). O arquivo vai para os dois lados, mas só o servidor decide o spawn. |
| (gamerule, no mundo) | `playersSleepingPercentage = 25` (era 50) | Basta 1 em cada 4 jogadores online dormir para pular a noite. Não é arquivo do pack: fica gravada no `level.dat` do mundo e foi aplicada pelo console em 21/12/2026. Mundo novo precisa de `gamerule playersSleepingPercentage 25` de novo. |
| `boasvindas.json` | Textos da parte Boas-vindas do mod do grupo | O que cada jogador lê no chat ao entrar, conforme a situação dele: o Livro de Missões, quantos chefes faltam para o próximo portal, o convite para a party aberta do mirai no Dynamic Portals e uma dica sorteada. O convite some para quem já tem party, e para todos quando ela lota (20 pessoas) ou acaba. Se o código da party mudar, troque `party.codigo`. Detalhes em `mods-src/survival-plus/docs/boas-vindas.md`. |
| `waystones-common.toml` (só no servidor) | `defaultVisibility = "GLOBAL"` (era `ACTIVATION`); `warpRequirements` sem o `[target_is_global] multiply_xp_cost(0)` (desde a 2.1.0) | O obelisco que alguém coloca ou ativa entra na lista de viagem de todos (pedido de 24/12/2026). A segunda mantém o custo de experiência: no padrão do mod, viajar para um obelisco de todos é grátis. O resto fica no mod do grupo: `mods-src/survival-plus/docs/obeliscos.md`. |
| `world/effortlessbuilding/server_config.json` (na pasta do mundo, fora do pack) | `showWelcomeMessage = false` | O Effortless Building dava boas-vindas em inglês a cada jogador novo. A dica dele entrou no Boas-vindas. As regras de escavar (`survivalOnlyPlacedBlocks`, `survivalRequireTools`, `survivalUseDurability` e `survivalMaxHardness`) **não valem por este arquivo** desde a 2.1.0: a parte Escavar do mod do grupo as define a cada abertura do servidor. Desde a 2.2.0, ela também limita o tamanho da escavação pela ferramenta na mão (de 64 a 1.024 blocos, e só 16 sem a ferramenta certa), cobra fome e nunca deixa a ferramenta quebrar (`mods-src/survival-plus/docs/escavar.md`). |

### Relics

**Versão presa na 0.10.7.8,** a última estável para 1.21.1 (fevereiro de 2026). A 0.11 e a 0.12 são beta, têm falhas abertas graves e **trocam as relíquias por outras**: o autor avisa que não são compatíveis com a versão anterior e que o progresso se perde. Não suba a versão sem avisar os jogadores.

Não há config nossa: valem os padrões do mod (33% dos baús de estrutura têm uma relíquia, sorteada pela dimensão, pelo bioma e pelo tipo de baú).

As falhas abertas no GitHub do mod foram conferidas no código da 0.10.7.8 e no servidor de teste em 23/12/2026:

| Falha | Aqui |
|---|---|
| Relíquia na barra + Painel de Estoque do Create: item duplicado e queda (345, 368) | A causa é do Create 6.0.10. **Corrigida** no mod do grupo. |
| Ler a descrição de um item no servidor derruba o servidor (252) | Acontecia com qualquer item. **Corrigida** no mod do grupo. |
| Esporo sem item de origem não pode ser salvo (263) | **Corrigida** no mod do grupo. |
| O Alt esquerdo atrapalha o Create (328) | A tecla foi para o X. |
| Absorção que não acaba (372) | Não acontece: testado, vai a 8 e volta a 0. |
| Servidor travado com a Serpente Marinha do Ice and Fire (260) | Não acontece: a 0.10.7.8 já confere se o chunk está carregado antes. |
| Relíquias dentro da mochila pesando no servidor (322, 329) e queda na tela de pesquisa (288, 295) | O código é da 0.11 e da 0.12. |
| Constelação que mata várias vezes (373), Manto Bugado (343, 356) | As duas relíquias não existem na 0.10.7.8. |

### Afogados

Havia Afogado demais, e nenhum mod aumentava o peso dele. Eram três coisas somadas:
- **Cidades submersas do Hopo:** dentro delas só nascia Afogado, sem limite: 65 a 70 de uma vez.
- **Rios e oceanos profundos escuros** (Tectonic): água sem luz gera Afogado de dia e de noite.
- **Enhanced AI:** os de dia não queimavam e iam atrás do jogador em terra.

O datapack do pack (`global_packs/required_data/survival-plus/`) dá um *custo* a cada Afogado: perto de um, o próximo tem menos chance de nascer. O efeito é um teto por região, sem mexer na chance do tridente. São dois tetos:
- **`drowned_spawn_cost.json`** (0,084, apertado; era 0,12): rios e os outros oceanos.
- **`drowned_spawn_cost_cidades.json`** (0,3, folgado; era 0,6): oceano profundo e oceano profundo frio, os biomas em que a cidade do Hopo nasce. O teto vale por bioma, então é ele que decide quão cheia a cidade fica.

Medido no servidor de teste com a seed do servidor, a até 160 blocos do jogador:

| Lugar | Sem limite | 1.8 (0,12 e 0,6) | 1.9 (0,084 e 0,3) |
|---|---|---|---|
| Cidade submersa do Hopo | 65 a 70 | 35 a 36 | 21 a 23 |
| Oceano profundo | 8 a 18 | 12 a 18 | 6 a 9 |
| Rio | 3 a 9 | 1 a 4 | 2 a 4 |

Na 1.9.0 o dono do servidor pediu 30% menos Afogados. Cortar o teto em 30% (0,42) tirou só uns 15% na cidade (29 a 32): por isso o teto da cidade foi a 0,3, que dá uns 35% a menos. Com 0,12 também no oceano profundo, a cidade ficava com 5 a 7 e deixava de ser uma dungeon. Nos rios os números são pequenos e variam muito de uma medida para outra. Os moradores fixos da cidade (com tridente, armadura de ouro e espada, esqueletos e guardiões) vêm com a construção e não entram nesta conta.

**Agarrar o jogador (desligado na 2.1.0).** Com o jogador quase sem ar (5 s ou menos), o Enhanced AI fazia o Afogado carregá-lo nas costas até o fundo e cancelava o Shift. Só acabava com a morte de um dos dois. `Enable Drowning targets = false` tira só isso. O roubo de ar (`Enable Air steal`) continua: o Afogado segue perigoso, mas dá para nadar e fugir. O Afogado que já estava salvo no mundo também para, porque o mod só devolve esse comportamento com a opção ligada.

### Erros conhecidos no log do servidor

- `Couldn't parse element ... minecraft:chests/illager_mansion/library_chest` e `.../secret_room` (desde a 1.9.0): o DnT Ancient City Overhaul traz cópias das loot tables da Mansão Illager do Dungeons and Taverns completo, que citam um encantamento dele (`nova_structures:illagers_bane`) ausente no pack. Nenhuma estrutura do pack usa essas duas tabelas: as barracas da Cidade Ancestral usam só a `ancient_city_raid_chest`, que carrega normalmente. É só ruído.

### Ping no Tab

O Better Ping Display só desenha o número que o servidor manda; quem mede é o servidor. No pack, a medida era lenta por duas razões:
- O vanilla mede o ping com o keepalive, a cada 15 s. O **Packet Fixer** troca esse intervalo pelo próprio `timeout` (120 s no servidor), para não derrubar quem tem conexão ruim. Com isso, o ping só era medido a cada 2 minutos.
- O vanilla manda os pings para o Tab a cada 600 ticks (30 s).

Desde a 1.9.0, a parte **Títulos** do mod do grupo (`mods-src/survival-plus/`) mede a cada 2 s e manda para o Tab a cada 40 ticks (2 s). Ele só manda um keepalive a mais quando não há outro esperando resposta, e não mexe no prazo de desconexão do Packet Fixer. A média do vanilla continua, então o número muda suave.

Para proibir de vez uma criatura (de spawn natural, de gerador ou as duas coisas), use o **Bad Mobs**, em `config/badmobs-common.toml` no servidor (o arquivo se cria sozinho, com tudo liberado). Ele só liga e desliga: redução é com o datapack ou com a config do mod dono da criatura.

O `server-pack.mjs` também completa o `server.properties` com `view-distance=12`, `simulation-distance=8`, `allow-flight=true` e `motd=Survival Plus`, sem trocar o que já estiver definido.

## Revisados e mantidos no padrão

Os demais mods foram revisados e ficam no padrão. Em todos eles o padrão já é o equilíbrio certo ou é a jogabilidade escolhida.

- **Desempenho:** ModernFix, FerriteCore, Lithium, ScalableLux, Packet Fixer, AllTheLeaks, FastSuite, Krypton, Neruina, Let Me Despawn, Tectonic, Chunky, C2ME (alpha; gera chunks 2,3× mais rápido na seed do servidor), Smooth Chunk Save (espalha o autosave), Get It Together, Drops! (junta itens num raio de 2 blocos, também acima e abaixo).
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
