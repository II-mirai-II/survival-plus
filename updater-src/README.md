# Survival Plus Updater

Instala e atualiza o Survival Plus para quem joga **sem o Mirai Launcher**: no Prism Launcher, no Modrinth App, no Minecraft original e no CurseForge. É um único `.exe` de cerca de 550 KB, em C# com WPF, para o .NET Framework 4.8 (que já vem no Windows 10 e 11). O visual segue o do Mirai Launcher.

O jogador baixa o `Survival-Plus-Updater.exe` uma vez e abre. A janela mostra:

- **Suas instâncias:** as que já têm o Survival Plus, de qualquer launcher, com o botão Atualizar;
- **Instalar o Survival Plus:** um cartão por launcher encontrado no PC.

Depois da primeira vez, o pack **se atualiza sozinho ao clicar em Jogar**, e o `.exe` baixado pode ser apagado.

## Como funciona

### Fonte: o `.mrpack` do Release

O Updater lê o mesmo `Survival-Plus.mrpack` do Release mais recente, o mesmo arquivo que quem importa à mão usa.

- **Versão nova:** a tag vem pelo redirecionamento de `releases/latest`, que não conta no limite da API do GitHub.
- **Arquivo a mais:** o `tools/mrpack-export.mjs` grava o `survival-plus.json` na raiz do zip. Os launchers não o usam: o Prism 12 o deixa na raiz da instância, ao lado do `instance.cfg` e fora da pasta do jogo (visto em 22/12/2026). Ele traz:
  - **`rules`:** o que fazer com cada arquivo de `overrides/`. `sempre` = o pack manda (as configs gerenciadas). `primeira` = só grava se faltar (as outras configs, o `options.txt`, o `servers.dat`). É a mesma regra do `NO_OVERWRITE` do `tools/build.mjs`.
  - **`client`:** as teclas e os texture packs do `mirai-pack.json`.
  - **`keybindsHistory`:** o mapa de teclas de cada revisão já publicada, tirado do histórico git.
  - **`known`:** todo sha1 já publicado para cada caminho, tirado do histórico git e do `.mrpack` anterior. Serve para reconhecer, numa instância importada sem o Updater (sem registro), o que é do pack e o que o jogador mudou.

O Updater só funciona com um `.mrpack` que tenha o `survival-plus.json`. O da v1.9.0 ganhou o arquivo em 22/12/2026: foi exportado de novo no commit 1a0225e e trocado no Release, com os mesmos arquivos de antes (só os links do GitHub passaram do commit 9c306e3 para o 1a0225e). Os `.mrpack` mais antigos não têm.

### Regras de atualização

São as mesmas do Mirai Launcher, portadas para C# em `app/Core/`. Os testes de paridade conferem cada função contra o próprio TypeScript do launcher:

| Arquivo | O que o Updater faz |
|---|---|
| Mods, resource packs, shaders e configs `sempre` | Troca quando o sha1 é diferente |
| Configs `primeira`, `options.txt` | Só grava se faltar |
| Saiu do pack e está intacto | Vai para o backup |
| Saiu do pack e foi mexido pelo jogador | Fica, e aparece no resumo |
| Jar do jogador | Fica. Se repetir o `modId` de um mod do pack, o Updater avisa e oferece mover para `mods-desativados/` (com os dois, o NeoForge não abre) |
| `.jar.disabled` (o Prism e o Modrinth desligam assim) | Continua desligado, inclusive na versão nova do mod |
| Teclas e texture packs no `options.txt` | Regra por revisão do launcher: aplica o que o pack mudou e mantém o que o jogador trocou |

A troca nunca fica pela metade:

1. Tudo é baixado em `.survival-plus/baixando` e conferido (tamanho, sha1, sha512).
2. O que vai sair ou ser trocado vai para `.survival-plus/backup/<versão>_<data>` (ficam os 2 últimos).
3. Só então os arquivos novos entram. Arquivo travado (jogo aberto): tudo volta do backup, e o Updater avisa.

### Atualizar ao clicar em Jogar

O agente Java (`agente/`, cerca de 3 KB, embutido no `.exe`) entra nos argumentos da JVM:

```
-javaagent:.survival-plus/agente.jar
```

- **Caminho relativo:** a pasta de trabalho do Java é a pasta do jogo em todo launcher, então a mesma linha serve em todos.
- **Quando roda:** o `premain` roda antes de o NeoForge ler `mods/`. Ele grava as propriedades do Java em `.survival-plus/jvm.txt` e chama `.survival-plus/SurvivalPlusUpdater.exe --sincronizar <pasta> --agente --jvm=<jvm.txt>`.
- **O agente não decide nada, de propósito:** enquanto o jogo roda, o Java prende o `agente.jar`, e o Windows não deixa trocá-lo (medido em 22/12/2026). Toda a lógica, inclusive descobrir a versão do NeoForge pelo `jvm.txt`, fica no `.exe`, que se atualiza. Se o agente precisar mudar um dia, ele só é trocado quando o Updater roda com o jogo fechado (janela principal, atalho do CurseForge).
- **Pack em dia:** sai em cerca de 0,5 s, sem janela. Uma vez por dia, ele também confere se há versão nova do próprio Updater.
- **Versão nova:** uma janelinha atualiza, com Cancelar (o jogo abre na versão atual). Antes do pack, ela confere e atualiza o próprio Updater (veja "Autoatualização").
- **Sem internet, sem o `.exe` ou com qualquer erro:** o jogo abre normalmente.
- **NeoForge de outra versão:** sai com o código 3, e o agente fecha o jogo.

| Launcher | Como o agente é ligado |
|---|---|
| Prism | O Updater liga sozinho: `OverrideJavaArgs` e `JvmArgs` no `instance.cfg`, partindo dos argumentos globais do Prism, com o Prism fechado |
| Minecraft original | O Updater liga sozinho: `javaArgs` do perfil no `launcher_profiles.json`, com o launcher fechado e uma cópia `.antes-survival-plus` |
| Modrinth App | O jogador cola a linha nos argumentos Java da instância (o app guarda isso num SQLite) |
| CurseForge | Atalho "Atualizar o Survival Plus" na Área de Trabalho. O CurseForge só tem um campo global de argumentos, e um caminho relativo lá quebraria os outros modpacks do jogador |

### Instalar

| Launcher | O que o Updater faz |
|---|---|
| Prism | Cria a instância (`instance.cfg`, `mmc-pack.json` e ícone) e o Prism completa o resto ao abrir |
| Modrinth App | Abre o `.mrpack` no app (só se for o Modrinth que abre `.mrpack`; senão pede para arrastar), espera a importação e "adota" o perfil |
| Minecraft original | Roda o instalador oficial do NeoForge (`--install-client`), com o Java do próprio launcher ou o Temurin 21 baixado. Depois cria o perfil "Survival Plus" numa pasta separada (`%APPDATA%\Survival Plus`) |
| CurseForge | O jogador cria um perfil personalizado vazio (1.21.1 + NeoForge), e o Updater o acha e preenche |

**"Procurar pasta…":** para Prism portátil, launcher fora do lugar padrão ou outra pasta de jogo.

A detecção olha só as pastas conhecidas de cada launcher e nunca varre o disco. As instâncias do Mirai Launcher ficam de fora.

### Dentro de cada instância: `.survival-plus/`

- `SurvivalPlusUpdater.exe`: cópia escrita byte a byte, sem a marca "baixado da internet", e por isso sem aviso do Windows;
- `agente.jar`;
- `estado.json`: versão, arquivos instalados e o registro das teclas e dos texture packs;
- `backup/`;
- `updater.log`;
- `ultimo-gancho.txt`: a última vez que o agente rodou;
- `jvm.txt`: as propriedades do Java da última abertura, gravadas pelo agente.

Nada vai para o Registro, para a inicialização do Windows nem para fora da instância. A exceção é o Java baixado e o instalador do NeoForge, que ficam em `%TEMP%\Survival Plus Updater`.

### Autoatualização

O Updater se atualiza pelo Release `updater` do GitHub: o `updater.json` diz a versão, o sha256 e o tamanho do `.exe` mais novo.

**Quando confere:**

| Onde | Quando |
|---|---|
| Ao clicar em Jogar, pack em dia | No máximo uma vez a cada 20 h (`lastSelfCheck` no `estado.json`) |
| Ao clicar em Jogar, pack novo | Sempre, **antes** de aplicar o pack. Com versão nova, ele se troca e abre o novo com os mesmos argumentos (mais `--atualizado`); o novo aplica o pack, e o código de saída dele vai para o jogo |
| Janela principal e atalho do CurseForge (`--instancia`) | Ao abrir. Parada, ela se atualiza sozinha e se reabre igual; no meio de uma instalação, mostra o aviso com o botão Atualizar |

**Como troca:**

1. Baixa o `.exe` novo ao lado do atual (`SurvivalPlusUpdater.novo.exe`) e confere o sha256.
2. Abre o novo com `--autoteste`: ele confere o agente embutido, o JSON e as telas, e responde a versão. Só entra se responder a versão que o `updater.json` promete. Um `.exe` que não abre, ou que diz outra versão, é descartado, e fica o atual.
3. O `.exe` em uso é renomeado para `.old.exe` (o Windows deixa renomear um programa aberto), e o novo entra no lugar. O `.old.exe` sai na próxima vez.

A janela principal também leva a versão dela para as cópias de todas as instâncias que acha (só para cima: uma cópia mais nova fica), e troca o agente se ele mudou.

**Pack que depende de um ajuste no Updater:** o `survival-plus.json` traz `minUpdater` (a constante `MIN_UPDATER` em `tools/mrpack-export.mjs`) e `formatVersion`. Se o pack pedir um Updater mais novo que a cópia, ela se atualiza antes de aplicá-lo. Sem versão nova disponível, a janelinha avisa e o jogo abre na versão atual do pack.

## Avisos do Windows

- **SmartScreen:** aparece uma vez, no `.exe` baixado ("Mais informações" e depois "Executar assim mesmo"). Sem certificado, não dá para evitar. As cópias dentro das instâncias e a autoatualização não levam a marca de download, então não avisam.
- **Administrador (UAC):** nunca (`asInvoker`). Tudo fica nas pastas do usuário.
- **Firewall:** nunca. Só há conexões de saída, e só para estes endereços:
  - `github.com` e `*.githubusercontent.com`;
  - `cdn.modrinth.com` e `api.modrinth.com`;
  - `maven.neoforged.net`;
  - `api.adoptium.net`.
- **Antivírus:**
  - nada de compactador, PowerShell, cmd, inicialização com o Windows ou varredura do disco;
  - informações de versão e ícone preenchidos;
  - o build passa o `.exe` no Defender (`MpCmdRun`).
- **Controle Inteligente de Aplicativos** (Windows 11 novo): bloqueia `.exe` sem assinatura, como já acontece com o Mirai Launcher. Só um certificado resolve.

## Código

- `app/Core/`: regras e formatos, sem interface. Coberto pelos testes. Tem as regras de sincronização (`Syncer`, `SyncPlanner`), as teclas, os texture packs, o `options.txt`, o JSON, os downloads e o registro.
- `app/Launchers/`: detecção, Prism, Minecraft original, CurseForge, Modrinth, o gancho (agente e atalho) e a autoatualização.
- `app/Ui/`: o tema (`Theme.xaml`, mesmas cores do launcher), o fundo animado, a janela principal e a janelinha do Jogar.
- `agente/`: o agente Java.
- `testes/`: xUnit. `ParityTests` compara com o TypeScript do launcher (casos em `paridade.json`, gerados por `paridade/gerar.mjs`). `SyncerTests` cobre a instalação, a atualização, a instância sem registro, o mod desligado, o arquivo travado e o mod repetido. `AutoatualizacaoTests` cobre o `minUpdater`, o `jvm.txt` e a linha de comando da reabertura (conferida pelo próprio Windows). `IniFileTests` cobre o `instance.cfg` do Prism.

## Build e publicação

Precisa do .NET SDK 8 e de um JDK.

```
node tools/updater.mjs              # agente + .exe + testes + Defender -> .cache/updater/
node tools/updater.mjs --publicar   # e sobe no Release "updater" (só com o OK do mirai)
```

O Release `updater` é um **pré-lançamento** (`--latest=false`), para nunca virar o "latest" e não roubar o link `releases/latest/download/Survival-Plus.mrpack`. O link fixo do Updater é:

`https://github.com/II-mirai-II/survival-plus/releases/download/updater/Survival-Plus-Updater.exe`

**Versão nova do Updater:**

1. Suba `<Version>`, `<AssemblyVersion>` e `<FileVersion>` em `app/SurvivalPlusUpdater.csproj`.
2. Teste a troca antes de publicar (veja "Testar": feed local).
3. Publique com `--publicar`. O script sobe primeiro o `.exe` e depois o `updater.json`.
4. Se o pack depender do ajuste, suba `MIN_UPDATER` em `tools/mrpack-export.mjs` e só **depois** publique o pack.

As cópias nas instâncias se atualizam sozinhas: na hora, quando sai pack novo, e em até um dia nos outros casos. O `.exe` baixado se atualiza ao ser aberto.

**Nunca tire o `--autoteste`** do `App.xaml.cs` nem mude o que ele escreve (`SurvivalPlusUpdater <versão>`): é por ele que as cópias antigas aceitam a versão nova. Uma versão sem ele seria recusada por todas, depois de abrir a janela principal por 30 s.

**Mudou alguma regra do launcher** (`planSync`, teclas, texture packs, memória automática): rode `node updater-src/paridade/gerar.mjs` e os testes. Se a paridade quebrar, porte a mudança.

## Testar

- **Sem janela:** `SurvivalPlusUpdater.exe --testar-sincronizacao <pasta> [--mrpack=<arquivo>] [--fonte-local=<pasta>]`. Sincroniza, deixa a cópia do Updater e o agente, e escreve o resumo. Sem `--mrpack`, usa o Release de verdade. `--fonte-local` copia os arquivos de uma instância pronta (como a `.cache/client/instance`), em vez de baixar.
- **No jogo de verdade:** `node tools/test-client.mjs --instance=<pasta> --jvm-arg=-javaagent:.survival-plus/agente.jar --quit-after=5` abre a pasta como um launcher faria e fecha 5 s depois do menu. Com `SPU_TESTE_MRPACK=<arquivo>`, o Updater chamado pelo agente usa esse `.mrpack` em vez do Release.
- **Pelo Release de verdade** (22/12/2026, depois da troca do `.mrpack` da v1.9.0), com o `.exe` baixado pelo link fixo:
  - pasta vazia: instalou a 1.9.0 em 22 s, 240 arquivos idênticos aos que o `.mrpack` instala;
  - jogo pelo agente nessa pasta: "Survival Plus 1.9.0 em dia", a conferência diária do Updater não achou versão nova, e o jogo chegou ao menu;
  - instância instalada como o Prism instala o `.mrpack`: 240 arquivos reconhecidos sem registro, teclas na revisão 5, "nada a mudar", nenhum arquivo alterado.
- **Launchers falsos:** `SPU_TESTE_RAIZ=<pasta>` troca o perfil do usuário (AppData, Área de Trabalho) por uma pasta, onde dá para montar um Prism, uma `.minecraft` e um CurseForge falsos.
- **Prism de verdade:** o Prism portátil (zip do GitHub) extraído em `<raiz>\AppData\Roaming\PrismLauncher` vira o Prism que o Updater acha com `SPU_TESTE_RAIZ=<raiz>`. Na primeira abertura aparece o Quick Setup. Abrir o jogo pelo Prism exige conta Microsoft. Visto com o Prism 12.0.0 em 22/12/2026:
  - a instância criada pelo Updater aparece na lista, e o Prism regrava o `instance.cfg` mantendo os argumentos do agente;
  - uma instância importada à mão pelo `.mrpack` é reconhecida sem registro (240 arquivos, "nada a mudar", `options.txt` intacto), e o "Ligar" grava o agente no `instance.cfg` dela;
  - ao importar o `.mrpack` à mão, o Prism 12 mostra o aviso **"Easy There!"** para os jars que não estão no Modrinth nem no CurseForge (os do GitHub do pack) e só segue com **I trust this modpack** marcado. A instância criada pelo Updater não passa por esse aviso.
- **Imagem da janela:**
  - `--captura=<png> [--captura-ms=4000]` desenha a janela fora da tela e grava a imagem;
  - `--fotos=<pasta>` deixa a janela fora da tela e grava uma imagem a cada pedido. Os cliques são feitos pela automação de interface do Windows.
- `--sem-autoatualizacao` desliga a conferência de versão nova do Updater. Com `--mrpack=` (ou `SPU_TESTE_MRPACK`), ela também fica desligada, a não ser com o feed local abaixo.
- **Autoatualização sem publicar:** `node tools/updater.mjs --versao=1.0.1 --feed=<pasta>` compila uma versão de teste na pasta, com o `updater.json` dela, sem mexer no `.cache/updater` nem publicar. Com `SPU_TESTE_ATUALIZACAO=<pasta>`, o Updater usa essa pasta no lugar do Release. Testado em 22/12/2026:
  - jogo de verdade pelo agente: a cópia 1.0.0 viu o pack novo, virou 1.0.1, reabriu, a nova aplicou o pack, e o jogo chegou ao menu;
  - pack em dia: a conferência diária trocou a cópia em uso, e o `.old.exe` saiu na abertura seguinte;
  - `minUpdater` acima da cópia: com o feed, ela se atualiza antes; sem versão nova, a janelinha avisa e o jogo abre;
  - `.exe` que não abre e `.exe` que diz outra versão: recusados, fica o atual;
  - `.exe` baixado e atalho do CurseForge (caminho com espaço): se trocaram e se reabriram com os mesmos argumentos.
