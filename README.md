# Survival Plus

Modpack de **Minecraft Java 1.21.1 com NeoForge**, feito para o servidor do grupo de mesmo nome: survival no modo difícil, com engenharia, exploração, chefes e viagem espacial. São 185 mods escolhidos (mais 42 dependências): 161 vão para os jogadores e 173 para o servidor. A lista completa, com versões, está em [MODS.md](MODS.md); o que o pack muda nas configs, e por quê, está em [CONFIGS.md](CONFIGS.md).

Este repositório também guarda a configuração do servidor dedicado (`servidor-linux/`), que se atualiza sozinho a partir daqui.

## Como jogar

O pack é instalado e atualizado pelo **[Mirai Launcher](https://github.com/II-mirai-II/mirai-launcher)**, que já vem configurado para ele: o jogador escolhe nick, skin e capa e clica em **Jogar**. O launcher também ajusta os gráficos ao PC de cada um e aplica as teclas do pack sem apagar as do jogador. O passo a passo, com o convite para a rede do servidor (Tailscale), está no [TUTORIAL-AMIGOS.md](https://github.com/II-mirai-II/mirai-launcher/blob/main/TUTORIAL-AMIGOS.md).

Quem joga por outro launcher (Prism, Modrinth App, Minecraft original ou CurseForge) usa o **Survival Plus Updater** (`updater-src/`): um `.exe` que instala o pack no launcher da pessoa e o atualiza sozinho ao clicar em Jogar, com as mesmas regras do Mirai Launcher. Link fixo: `https://github.com/II-mirai-II/survival-plus/releases/download/updater/Survival-Plus-Updater.exe`. Veja [updater-src/README.md](updater-src/README.md).

O launcher e o pack são projetos separados. O pack decide o conteúdo, as configs, as teclas e os níveis de gráficos; o launcher lê o `mirai-pack.json` publicado aqui e aplica tudo no PC do jogador. Ele instala qualquer modpack que publique esse manifesto.

## O que tem no pack

| Área | Destaques |
|---|---|
| **Engenharia** | Create 6 com Central Kitchen, Connected, Enchantment Industry e Crafts & Additions (eletricidade); Iron Furnaces |
| **Espaço e veículos** | Ad Astra (Lua, Marte, Vênus, Mercúrio e Glacio) e Immersive Aircraft |
| **Chefes e criaturas** | L_Ender's Cataclysm, Mowzie's Mobs, Bosses'Rise, Legendary Monsters, Ice and Fire (dragões), Mutant Monsters, Illager Invasion, Deeper and Darker; Enhanced AI, Guard Villagers, Naturalist, Hybrid Aquatic |
| **Progressão** | Livro de missões (FTB Quests, tecla L): guia do primeiro dia ao fim de jogo, com os chefes de cada portal, retratos 3D e fundos animados. Dynamic Portals: o Nether e o End começam trancados e abrem conforme os chefes caem (tecla P). Soul Debt, mod do grupo: morrer não derruba os itens, mas o jogador perde 1 de 2 pilhas sorteadas, à escolha dele |
| **Relíquias** | Relics: itens raros de baú, com habilidades que evoluem |
| **Mundo** | Tectonic, 12 mods YUNG's, Towns and Towers, Villages&Pillages, Tidal Towns, Luki's Crazy Chambers, estruturas do Moog no Nether e no End |
| **Culinária** | Farmer's Delight com Ocean's, My Nether's e Ender's Delight |
| **Armazenamento** | Sophisticated Backpacks, Storage Drawers, Tom's Simple Storage (rede e terminal sem fio) |
| **Qualidade de vida** | Waystones, Carry On, Effortless Building, Ore Excavation, RightClickHarvest, Easy Anvils, Easy Magic, Elytra Slot, Wall-Jump, Cosmetic Armor Reworked, YDM's Weapon Master, Crawl on Demand (rastejar, Shift+Z) e outros |
| **Interface** | JEI, Jade, Xaero's Minimap e World Map, Ping Wheel, Chat Heads, F3 organizado (BetterF3), Tab com ping em número e o título de cada um, ranking do servidor (Shift+Tab), Inventory Sorter; jogo completo no controle (Controlify, com os botões do resource pack **Mirai Controles**) |
| **Visual e som** | Iris com oito shaders para escolher (o padrão é o Complementary Reimagined), horizonte distante opcional (Distant Horizons, ligado pelo launcher), Sodium Dynamic Lights, 3D Skin Layers, Not Enough Animations, Sound Physics Remastered, vidros conectados (Fusion) e texture packs. Animações: mãos e itens (Punchy), câmera (Camera Overhaul), élitro (Elytra Physics), telas (Smooth Gui), avisos (Fancy Toasts), descrições (Legendary Tooltips) e ponteiro do mouse (Cursors Extended) |
| **Decoração** | Handcrafted, Immersive Paintings, WaterFrames (imagens e vídeos em telas) |
| **Voz** | Simple Voice Chat, por proximidade |
| **Desempenho** | 34 mods, entre eles Sodium, Lithium, ModernFix, FerriteCore, ScalableLux, Entity Culling e ImmediatelyFast; só no servidor, C2ME, Noisium, Smooth Chunk Save e Get It Together, Drops! |
| **Servidor** | Simple Discord Link (chat, mortes e liga/desliga no Discord, com nick e cabeça da skin), Chunky (pré-geração do mapa) |

## Publicar uma versão nova

1. Mude o que quiser (mods em `pack.config.json`, configs em `config/`, `options.txt`, teclas em `keybinds.json`).
2. Aumente `version` em `pack.config.json` e rode `node tools/build.mjs`. Leia os ERROS e AVISOS.
3. `git add -A && git commit -m "Survival Plus x.y.z" && git push`.
4. Para quem joga sem o launcher (Survival Plus Updater, Prism e Modrinth App), numa cópia limpa do que foi publicado: `node tools/mrpack-export.mjs --check-urls`, que gera `.cache/modpack/Survival-Plus.mrpack`. Confira a linha `survival-plus.json:` no fim: é o arquivo que o Survival Plus Updater lê (regras das configs, teclas e o histórico de hashes). Ele lê o `.mrpack` do Release anterior para o histórico; se esse download falhar, o export para com erro.
5. Gere o pack completo em zip: `node tools/pack-completo.mjs`, que lê esse `.mrpack` e grava `.cache/modpack/Survival-Plus-Completo.zip` (uns 590 MB: todos os arquivos do pack, mods inclusos, mais um LEIA-ME com a instalação e a atualização à mão). É a última opção, para quem não consegue usar nem o Updater nem o `.mrpack`.
6. Publique os dois arquivos num Release, com os nomes **sempre iguais**, para os links fixos do Discord (`releases/latest/download/Survival-Plus.mrpack` e `releases/latest/download/Survival-Plus-Completo.zip`) e o Survival Plus Updater acharem a versão nova:
   `gh release create vX.Y.Z .cache/modpack/Survival-Plus.mrpack .cache/modpack/Survival-Plus-Completo.zip -R II-mirai-II/survival-plus --target <commit> --title "<ícone> Survival Plus vX.Y - <título curto>" --notes "..."`.
   O Updater dos jogadores pega a versão nova sozinho, no próximo Jogar.
7. Discord: gere o link novo do perfil do CurseForge, troque a versão, o link, o código e a validade na mensagem 3 de `divulgacao/como-jogar.md` e rode `node tools/discord.mjs como-jogar --publicar` (edita as mensagens do bot no canal 🎮・como-jogar). A novidade da versão vai como rascunho para o 🍀・dev, o canal particular do mirai, que a posta no 🔁・novidades: `node tools/discord.mjs rascunho divulgacao/novidade-X.Y.Z.md --publicar`.
8. Antivírus: `node tools/virustotal.mjs` passa no VirusTotal o que mudou (o `.mrpack` e o zip, que leva os mods do grupo, e também o Mirai Launcher e o Updater quando saem versões deles), tira as fotos e monta o canal 👾・confiabilidade. Confira as fotos em `.cache/virustotal/fotos/` e publique com `node tools/discord.mjs confiabilidade --publicar`. A chave da API fica no Gerenciador de Credenciais do Windows (alvo `SurvivalPlus-virustotal`).

Pronto: os jogadores recebem a versão nova na próxima vez que abrirem o launcher, e o servidor dedicado a instala sozinho em até 10 minutos (avisa no chat e reinicia; com gente online, espera 5 minutos). Um commit que não muda o `mirai-server.json` (só docs, scripts ou arquivos dos jogadores) não reinicia o servidor. Veja [Servidor do grupo](#servidor-do-grupo-survival-plus).

## Como o pack é montado

| Arquivo | Papel | Edita à mão? |
|---|---|---|
| `pack.config.json` | Nome, versão, Minecraft/NeoForge e a lista de mods (slugs do Modrinth) por categoria | **Sim** |
| `mods.lock.json` | Versão exata escolhida de cada mod e dependência | Não (gerado) |
| `mirai-pack.json` | Manifesto dos **jogadores** (o launcher lê este) | Não (gerado) |
| `mirai-server.json` | Manifesto do **servidor dedicado** | Não (gerado) |
| `MODS.md` | Lista legível do pack | Não (gerado) |
| `options.txt` | Padrões do jogador: gráficos, idioma e teclas (só na primeira instalação, ou para todos na versão de `resetOptionsIn`) | Sim |
| `keybinds.json` | Mapa de teclas do pack. O build grava as linhas `key_` do `options.txt` e copia o mapa para o `mirai-pack.json`; o launcher aplica em quem já joga sem apagar as teclas do jogador | **Sim** (suba `revision`) |
| `shaders.json` | Catálogo de shaders da página Shaders do launcher: de onde vem cada um, o perfil de cada nível e o peso medido (como acrescentar: [CONFIGS.md](CONFIGS.md)) | **Sim** |
| `horizontes.json` | O mod opcional da página Horizontes do launcher: as chaves da configuração, os pares sugeridos e os custos medidos (como medir: [CONFIGS.md](CONFIGS.md)). O mod entra no pack só do lado do servidor; o jogador que liga baixa o mesmo jar | **Sim** |
| `fluidez.json` | O upscaler do mod do grupo na sugestão do launcher: os tamanhos da imagem, quanto cada um perde em beleza e quanto cada shader ganha com eles (como medir: [CONFIGS.md](CONFIGS.md)). |
| `servers.dat` | Lista de Multijogador com o servidor do grupo (só na primeira instalação) | Raramente |
| `servidor-linux/` | Cópia da configuração do servidor dedicado do grupo (não vai para os jogadores) | Sim, junto com o servidor |
| `config/`, `defaultconfigs/` | Configs distribuídas, só os arquivos que o pack muda (o que e por quê: [CONFIGS.md](CONFIGS.md)) | Sim |
| `global_packs/` | Datapack do pack: spawn e estruturas que não têm config (só o servidor usa) | Sim |
| `mods/` | Só para jars que **não existem no Modrinth** (`node tools/cf-fetch.mjs` baixa do CurseForge) | Não (script) |
| `resourcepacks-src/` | Resource packs do próprio grupo, em texto (hoje: **Mirai Controles**, os botões do controle, e **Mirai Livro**, o visual do livro de missões). O build gera `resourcepacks/<Nome>.zip`, que entra em `client.resourcePacks` pelo caminho | **Sim** |
| `resourcepacks/` | Os zips gerados a partir de `resourcepacks-src/` | Não (gerado) |
| `quests-src/` | Fonte do livro de missões: um arquivo por capítulo; os de portal saem da config do Dynamic Portals (como escrever e a regra dos IDs: [QUESTS.md](QUESTS.md)) | **Sim** |
| `config/ftbquests/quests/` | O livro gerado a partir de `quests-src/` | Não (gerado) |
| `divulgacao/` | Banners (gerados de `banners.html` por `render.sh`), ícone e textos de divulgação do servidor. Não vai para jogadores nem para o servidor | Sim |

Os mods do Modrinth **não ficam no repositório**: o manifesto aponta para o CDN do Modrinth e o launcher baixa de lá, conferindo o SHA-1.

> Não use o botão **Gerar mirai-pack.json** do launcher neste repositório: ele só enxerga arquivos locais e apagaria os links do Modrinth. Use sempre o script abaixo.

## Requisitos

- Node.js 20 ou mais novo.

## Adicionar ou remover um mod

1. Ache o slug no Modrinth (o final da URL: `modrinth.com/mod/<slug>`).
2. Coloque ou tire o slug na categoria certa de `pack.config.json`.
3. Rode `node tools/build.mjs`.
4. Leia os **ERROS** (impedem o jogo de abrir) e os **AVISOS**.
5. Aumente `version` em `pack.config.json`, rode de novo e faça commit/push.

As dependências obrigatórias entram sozinhas. O script baixa os jars para `.cache/` e confere, pelo `neoforge.mods.toml` de cada um, dependências faltando, versões fora da faixa e incompatibilidades declaradas.

### Comandos

```bash
node tools/build.mjs             # resolve, confere e gera os arquivos (mantém as versões travadas)
node tools/build.mjs --update    # atualiza tudo para a versão mais nova compatível
node tools/build.mjs --no-check  # pula o download/checagem (mais rápido)
node tools/quests.mjs            # gera e valida só o livro de missões (rápido; o build também gera)
node tools/cf-fetch.mjs          # baixa os jars só do CurseForge para mods/ (--update troca pelo mais novo)
node tools/server-pack.mjs       # monta dist/server/ com o que o servidor precisa (ou: server-pack.mjs <pasta>)
node tools/test-server.mjs       # sobe um servidor NeoForge local com mirai-server.json e confere se inicia
node tools/test-server.mjs --stay=30              # deixa o servidor de teste ligado (localhost:25599, offline)
node tools/test-client.mjs --join=localhost:25599 # abre o jogo com mirai-pack.json e entra no servidor de teste
node tools/test-server.mjs --seed=<seed> --cmd="locate structure cataclysm:acropolis"  # comandos no console do teste
node tools/perf-watch.mjs        # acompanha 15 min de jogo e aponta o que rouba FPS (terminal de administrador)
```

`perf-watch.mjs`: rode num terminal de **administrador** (o PresentMon mede o tempo de cada quadro), abra o jogo pelo launcher e jogue normalmente. `m` + Enter marca um momento ("travou aqui"), `q` + Enter encerra antes. O relatório sai em `.cache/perf/<data>/relatorio.md`: FPS, 1% low e engasgos minuto a minuto; CPU por mod na Render thread (geral e só nos engasgos); quem mais aloca memória; pausas do GC; uso da GPU; e as opções de vídeo em uso. `--min=5` muda a duração, `--sem-fps` dispensa o administrador (sem FPS) e `--analisar=<pasta>` refaz o relatório de uma captura.

## Regras do pack

- **Mínimo de 1 milhão de downloads no CurseForge** para os mods escolhidos (as dependências não contam). O script avisa quem estiver abaixo.
  - Por padrão os números vêm do CFWidget, que não conhece todos os projetos. Com uma chave gratuita da API do CurseForge (console.curseforge.com), defina `CF_API_KEY` e o script usa a API oficial.
  - Se o slug no CurseForge for diferente do Modrinth, registre em `curseforgeSlugs`.
  - Número conferido à mão no site: registre em `curseforgeManual` (`"slug": 12345678`).
- Para travar um mod numa versão: `"pins": { "slug": "número-da-versão" }`.

## Cliente e servidor

Cada mod tem um lado, e o build gera um manifesto para cada um:

| Lado | Vai em | Exemplos |
|---|---|---|
| **ambos** | jogadores e servidor | mods com blocos, itens ou mobs; Create; Farmer's Delight; bibliotecas usadas pelos dois lados |
| **cliente** | só `mirai-pack.json` | Sodium, Iris, interface, animações, sons, skins de itens |
| **servidor** | só `mirai-server.json` | geração de mundo e estruturas (YUNG's, Moog's, Tectonic), IA, otimização do servidor, Discord |

- O lado vem do que o autor declara no Modrinth. Quando é "opcional" de um lado e "obrigatório" do outro, o mod fica só onde é obrigatório.
- `sides` no `pack.config.json` corrige casos em que o Modrinth erra ou em que o mod é útil nos dois lados. O motivo de cada correção está em `tools/review/notes.json` (`sides`).
- As dependências vão para todo lado em que algum mod que as exige estiver.
- Jars do CurseForge levam `"side"` na entrada `manual` (padrão: ambos).
- Arquivos de `config/`: nome com `client` (`x-client.toml`, `xaero/minimap/client.cfg`) vai só para os jogadores; o resto vai para os dois lados, inclusive `*-server.toml`, para o mundo single-player ter o mesmo ajuste. `configSides` no `pack.config.json` corrige os outros casos (configs de mods só de cliente ou só de servidor).
- O build confere as dependências **separadamente** para o conjunto do cliente e para o do servidor, lendo o `neoforge.mods.toml` de cada jar (inclusive `side="CLIENT"` e `side="SERVER"`). Foi assim que apareceu o Lithostitched: o Modrinth o marca como só servidor, mas o Hybrid Aquatic o exige nos dois lados.
- Mod só de servidor não pode registrar blocos ou itens nem canal de rede obrigatório; senão o jogador que não o tem é recusado ao entrar. Antes de marcar um mod novo como `servidor`, confira isso.
- Quem já tinha o pack instalado perde os mods de servidor sozinho na próxima sincronização: o launcher apaga o que ele mesmo instalou e saiu do manifesto.

### Servidor dedicado

1. Instale uma vez o servidor NeoForge da versão do pack (`neoforge` no `pack.config.json`).
2. A cada atualização do pack: `node tools/server-pack.mjs <pasta do servidor>`. Ele substitui `mods/` inteira e copia `config/` e `defaultconfigs/`, sem sobrescrever configs que já existem lá (menos as de `managedConfigs`). Não mexe no mundo. No `server.properties` só acrescenta o que faltar: `view-distance=12`, `simulation-distance=8`, `allow-flight=true` (sem isso o servidor expulsa quem voa com jet suit ou habilidade de armadura) e `motd`.
3. Sem acesso direto à pasta do servidor: rode sem argumento e envie `dist/server/`.

`node tools/server-pack.mjs --baixar` só baixa e confere os jars em `.cache/jars`. O script baixa tudo antes de apagar `mods/`: se um download falhar, a pasta do servidor fica como estava.

### Servidor do grupo (Survival Plus)

O Ubuntu do grupo (`192.168.18.189` na rede de casa, `100.96.77.4` no Tailscale) faz os passos acima sozinho. Tudo fica em `~/survival` (guia completo em `~/survival/LEIA-ME.txt`):

| Pasta | O que é |
|---|---|
| `servidor/` | Minecraft + NeoForge. `servidor/.pack/` é um clone deste repositório. |
| `sessao/` | Servidor de sessão do Mirai Launcher (skins, capas, login), porta 25585. |
| `energia/` | Horários de funcionamento, suspensão com despertar pelo RTC e Wake-on-LAN. |
| `scripts/` | `iniciar.sh`, `parar.sh`, `console.sh`, `atualizar-pack.sh`, `status.py`, `whitelist.sh`, `backup.sh`, `restaurar-backup.sh`, `discord-status.py`, `horizonte.sh`. |
| `horizonte/` | As áreas e o pedido do mapa do horizonte, feito de madrugada numa cópia do mundo pelo `scripts/horizonte.sh`. |
| `backups/` | Cópias do mundo por hardlink: de hora em hora com gente online e toda noite antes de dormir. |

- `survival-pack.timer` roda `scripts/atualizar-pack.sh` a cada 10 minutos: com commit novo no GitHub que muda o `mirai-server.json`, baixa os jars (`--baixar`), avisa no chat e reinicia; os outros commits só são registrados. Antes de abrir o mundo, `scripts/iniciar.sh` sincroniza (`git` + `server-pack.mjs`) e instala o NeoForge se a versão mudou. O mundo e o `server.properties` nunca são tocados.
- Uma versão que falhou não reinicia o servidor de novo (histórico em `journalctl -t survival-pack`).
- Serviços: `survival-minecraft`, `survival-sessao`, `survival-pack`, `survival-dia`/`survival-noite` (horários), `survival-acordar`, `survival-vigia`, `survival-wol`, `survival-backup`.
- Horários (`energia/horarios.conf`): todos os dias, das 8h às 4h. Fora disso a máquina dorme e acorda sozinha pelo RTC; o Wake-on-LAN acorda antes, se preciso.
- Entrada só por whitelist, pela rede do Tailscale. Liberar, tirar e banir jogadores: [servidor-linux/COMO-LIBERAR-JOGADOR.md](servidor-linux/COMO-LIBERAR-JOGADOR.md).
- Discord: o Simple Discord Link manda chat, mortes e liga/desliga por webhook, com a cabeça da skin de cada jogador. O `discord-status.py` renomeia o canal de status (online, offline, manutenção) com o bot do próprio Simple Discord Link. Os segredos (URL do webhook e token) ficam só no servidor, nunca neste repositório.

## Mod que só existe no CurseForge

1. Ache o slug no CurseForge (`curseforge.com/minecraft/mc-mods/<slug>`) e adicione uma entrada em `manual` no `pack.config.json`: `name`, `curseforge` (o slug), `match` (pedaço do nome do arquivo), `category` e `side`.
2. Rode `node tools/cf-fetch.mjs`. Ele pega no CFWidget o arquivo mais novo para a versão do pack e baixa do CDN público do CurseForge, conferindo o tamanho.
3. Rode `node tools/build.mjs`. O jar entra no manifesto e o launcher o baixa do GitHub.

## Testar como jogador

`node tools/test-client.mjs` monta o jogo como o launcher monta (Minecraft, NeoForge, bibliotecas, assets e `mirai-pack.json`) em `.cache/client/` e abre com login offline.

1. `node tools/test-server.mjs --stay=30` num terminal (`--fresh` apaga antes o `config/` do servidor de teste, para aplicar os configs do pack). Espere o "Aguardando jogadores".
2. `node tools/test-client.mjs --join=localhost:25599` em outro. O jogo abre e entra direto no servidor.
3. Para desligar o servidor antes do prazo, crie o arquivo `.cache/stop-server`.

Opções: `--fresh` (apaga `config/` e `options.txt` da instância, como numa primeira instalação), `--name=`, `--mem=` (MB), `--size=1600x900`, `--install-only`.

O jogo de teste não aparece na tela e fica mudo: `tools/janela.mjs` o abre numa área de trabalho separada do Windows. Com `--visivel`, ele abre na tela, sem a música e com o mouse e o teclado do mirai; `--tela-cheia` começa em tela cheia.

Para testar o `.mrpack` como o Prism o instala: `node tools/mrpack-export.mjs --install=<pasta>` e depois `node tools/test-client.mjs --instance=<pasta> --join=localhost:25599 --quit-after=60` (abre a pasta como está, sem sincronizar com o pack).

Para testar o Survival Plus Updater no jogo: `--jvm-arg=-javaagent:.survival-plus/agente.jar` abre a pasta como um launcher com o agente ligado, e `--quit-after=N` sem `--join` fecha o jogo N segundos depois do menu principal. Veja [updater-src/README.md](updater-src/README.md#testar).

Depois da primeira abertura, `config/` tem as configs geradas. O `options.txt` só passa a listar **todas** as teclas registradas pelos mods quando o jogo salva as opções (abra e feche *Opções* no menu). É de lá que saem os padrões abaixo.

## Padrões do jogador (`options.txt`)

Parcial de propósito: só o que muda. O jogo completa o resto com os próprios padrões. Mantenha a linha `version:` (sem ela o Minecraft roda a conversão de opções antigas). O launcher só aplica o arquivo na primeira instalação e nunca sobrescreve o do jogador. A exceção é a versão em `resetOptionsIn` no `pack.config.json`: nela o build tira a proteção e o arquivo substitui o de todos (teclas, vídeo e som voltam ao padrão do pack). Na versão seguinte a proteção volta sozinha. O build grava as linhas `resourcePacks` e `incompatibleResourcePacks` com os texture packs do pack, para que ninguém fique com eles desligados depois da troca, e as linhas `key_` com o mapa de `keybinds.json` (ver abaixo).

- `servers.dat` (também só na primeira instalação): a lista de Multijogador já traz o **Survival Plus** (`100.96.77.4`, o IP do servidor no Tailscale).
- Português, interface em escala 2 (em 1080p o automático daria 4, grande demais; o 2 deixa a tela livre e o texto ainda legível), distância de renderização 12, simulação 8, gráficos Fancy, VSync desligado (com ele, qualquer queda abaixo da taxa do monitor vira metade do FPS, e o atraso do mouse aumenta).
- Vídeo por PC: o Mirai Launcher (2.4+) escolhe um dos seis níveis de `client.presets` pela placa de vídeo, processador, RAM e monitor, e ajusta o shader escolhido (o padrão é o Complementary Reimagined), a distância, entidades, partículas, nuvens, folhas e chuva. O que o jogador mudar no jogo continua dele. `client.videoBaseline` são os valores deste `options.txt`: é a referência para saber, na primeira vez, o que o jogador já tinha mudado.
- Sem tutorial, sem a tela de acessibilidade da primeira vez, sem aviso de multijogador e sem notificações do Realms. Atalho do narrador (Ctrl+B) desligado.

### Teclas

A base é o padrão do jogo e de cada mod. O pack só muda o que colide e tira a tecla do que não é jogabilidade (configurações, cosméticos, atalhos de tela que já têm botão). Conflitos só ficam onde não colidem na prática: habilidades da mesma peça de armadura (um capacete por vez), ações só dentro de veículo, e teclas que só valem com uma tela aberta (JEI, Trash Slot). O mapa completo fica em `keybinds.json`; quem já joga recebe as mudanças pelo launcher sem perder as próprias teclas (regras em [CONFIGS.md](CONFIGS.md#teclado-só-jogadores)). Mudou o mapa? Suba `revision`.

| Tecla | Ação |
|---|---|
| B / Shift+B | Abrir a mochila / despejar a mochila no baú olhado |
| C | Zoom |
| G / Ctrl+G | Menu de modos do Effortless Building / modificadores |
| Ctrl+Z / Ctrl+Y | Desfazer / refazer construção |
| Z | Rolamento de esquiva (Bosses'Rise) |
| H | Habilidade do capacete (Cataclysm, Legendary Monsters) |
| L | Livro de missões (FTB Quests). As conquistas do vanilla ficam sem tecla, no menu de pausa |
| P | Hub do Dynamic Portals: o que falta para liberar o Nether e o End |
| ~ (ao lado do Ç; no teclado americano, ') | Menu de terrenos (Open Parties and Claims): proteger o chunk onde você está, ver limites e ajustar o que os outros podem fazer no seu terreno. No mapa (M), clique com o botão direito ou arraste com ele para marcar vários chunks |
| Shift no ar, encostado na parede | Agarrar a parede e pular de novo (Wall Jump): escala paredes e cercas |
| J | Habilidade do peitoral (Cataclysm, Legendary Monsters, voo do traje do Ad Astra, boost da Soul Elytra) |
| X | Habilidade das botas (Cataclysm, Legendary Monsters) |
| V | Transmissor do Deeper Darker |
| O | Menu do Simple Voice Chat. Na primeira vez ele mesmo pergunta push-to-talk ou ativação por voz, e a tecla de falar (o mod vem sem tecla de falar) |
| R (segurar) | Escavar o veio ou a árvore inteira (Ore Excavation); dentro do rover do Ad Astra, abre o rádio |
| ` / Shift+` | Trocar / editar a forma de escavação |
| I | Acessórios (Curios) |
| Y / Shift+Y | Terminal sem fio do Tom's Storage / configurações do minimapa |
| M / U / N | Mapa / waypoints / novo waypoint |
| Botão lateral 5 | Marcar local (Ping Wheel) |
| Clique do meio no inventário | Ordenar (Inventory Sorter) |
| K | Ligar e desligar os shaders (Iris) |
| Ctrl (no avião) | Boost do Immersive Aircraft |

Sem tecla: interações sociais (o `P` ficou com o Dynamic Portals, cujo padrão `H` batia com o capacete), recarregar shaders e escolher shader (fica em *Vídeo › Shaders*), menu do Just Zoom, aumentar o minimapa, configurações do Xaero e waypoint instantâneo, salvar ou carregar a barra do criativo, o "ordenar" da mochila (o clique do meio fica só com o Inventory Sorter), alternar upgrades da mochila, rastros e asas do Placebo, as teclas do Jade no teclado numérico (o Shift para detalhes continua), a tela de party do Open Parties and Claims (padrão G, do Effortless; as parties do pack são as do FTB Teams), e no voice: falar, mutar, desligar, grupos e esconder ícones (o padrão de mutar era o M do mapa, de desligar o N do waypoint, de grupos o G do Effortless e de esconder ícones o H do capacete; tudo isso está no menu do voice).
