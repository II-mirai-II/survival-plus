<!--
Canal 🎮・como-jogar do Discord: o passo a passo para entrar no servidor, por todos os caminhos.
As mensagens são do bot (World Bot), postadas e editadas por `node tools/discord.mjs como-jogar --publicar`, que
grava os ids delas em divulgacao/discord.json. Assim dá para corrigir o canal sem apagar nada, inclusive o
código do CurseForge, que vence a cada 7 dias.

Regras deste arquivo:
- Cada mensagem fica entre linhas com só "---". Limite do Discord: 2000 caracteres (a ferramenta confere).
- Mensagem de bot não converte :atalhos: em emoji: use o emoji de verdade (🎮, 1️⃣...).
- <@id> e <#id> aparecem como menção, mas ninguém é notificado (a ferramenta manda sem notificação).
- Os links do Mirai Launcher, do Updater, do .mrpack e do zip são fixos. Muda a cada versão do pack ou a cada
  7 dias: a versão, o link, o código e a validade do CurseForge (mensagem 3).
- A versão antiga, escrita pelo mirai, está em divulgacao/historico/como-jogar-2026-12-22-mirai.md.
-->

# 🎮 Como jogar no Survival Plus
Dois passos: o **Tailscale**, que liga o seu PC ao servidor, e o **Mirai Launcher**, que instala tudo e abre o jogo. Não precisa ter Minecraft original.
-# Windows 10 ou 11, 64 bits.

**1️⃣ Tailscale**
1. Instale e crie sua conta (pode ser com Google ou Microsoft): <https://tailscale.com/download>
2. Peça o **link de convite** ao <@293809450790420480>, abra com a mesma conta e clique em **Accept**. Ele liga o seu PC só ao servidor do grupo, por um caminho direto e protegido.
3. Deixe o Tailscale **ligado** sempre que for jogar. A janela não precisa ficar aberta: basta o ícone perto do relógio.

**2️⃣ Mirai Launcher**
1. Baixe e instale: <https://github.com/II-mirai-II/mirai-launcher/releases/latest/download/Mirai-Launcher-Setup.exe>
-# O link entrega sempre a versão mais nova. Se aparecer "O Windows protegeu o computador", clique em **Mais informações > Executar assim mesmo**.
2. Escolha **nick**, **skin** e **capa** e clique em **Jogar**. Na primeira vez, ele baixa o Java, o Minecraft e o modpack, o que leva alguns minutos.
3. Na primeira vez também aparece **"Falta só o mirai te liberar"**: o pedido chega sozinho para ele no Discord. Deixe a janela aberta e, quando ele liberar, clique em **Jogar**. O jogo abre já dentro do servidor.
-# Daqui em diante, o launcher atualiza a si mesmo e o modpack ao abrir: é só clicar em Jogar.

**🛡️ Tem vírus?** Não. A cada versão, o Mirai Launcher, o Updater, o modpack e o instalador do Tailscale passam por cerca de 70 antivírus no VirusTotal. Os resultados e as explicações estão em <#1585055319770276153>.

**🕘 Aberto todos os dias, das 8h às 4h** (horário de Brasília)
O chat avisa 5 minutos antes de fechar, e o nome do canal <#1431237847163080825> mostra se o servidor está no ar.

---

# 📦 Sem o Mirai Launcher
Para quem tem **Minecraft original** (conta Microsoft) e joga pelo **Prism**, pelo **Modrinth App**, pelo **CurseForge** ou pelo **Minecraft Launcher**. Faça o passo **1️⃣ Tailscale** e baixe o **Survival Plus Updater**:
<https://github.com/II-mirai-II/survival-plus/releases/download/updater/Survival-Plus-Updater.exe>
Ele instala o modpack no seu launcher e deixa a **atualização automática** ligada: ao clicar em Jogar, confere se saiu versão nova e atualiza antes de o jogo abrir, sem mexer nas suas teclas, no seu vídeo nem nos seus mods.
-# Na primeira vez, o Windows mostra "O Windows protegeu o computador": **Mais informações > Executar assim mesmo**. Ele não pede administrador.

Ao abrir, ele mostra os launchers do seu PC:
- **Prism:** feche o Prism e clique em **Instalar aqui**. Depois, inicie a instância **Survival Plus** no Prism.
- **Minecraft Launcher:** abra-o uma vez com a sua conta e feche. No Updater, **Instalar aqui** (ele instala o NeoForge e cria o perfil **Survival Plus**, numa pasta só dele). Depois, escolha o perfil ao lado do Jogar.
- **Modrinth App:** **Instalar aqui** e confirme a importação no app. Para ligar a atualização automática, cole a linha que o Updater mostra em **⚙ da instância > Java e memória > Argumentos Java personalizados**.
- **CurseForge:** importe o perfil pelo código da próxima mensagem e, no Updater, clique em **Atualizar** no perfil: ele completa os mods do grupo, que o CurseForge não leva. Antes de jogar, abra o atalho **Atualizar o Survival Plus** da Área de Trabalho. Nunca use o **Update all** do CurseForge.
-# No Modrinth App e no CurseForge, confira a memória pela RAM do seu PC: **6144 MB** (16 GB ou mais), **5120 MB** (12 GB) ou **4096 MB** (8 GB).

**Primeira entrada:** o servidor **Survival Plus** já aparece em **Multijogador**. Na primeira vez, a entrada é recusada e o pedido chega sozinho ao mirai no Discord. Quando ele liberar, entre de novo.
-# O nick é o da sua conta Microsoft.

---

# 🧰 Outras formas de baixar
Também para quem tem Minecraft original.

**CurseForge:** perfil do Survival Plus 2.4.2, válido até **04/01**
<https://www.curseforge.com/minecraft/share/RkkzLjCz>
No app: **Import > Use Profile Code** > `RkkzLjCz`. Depois, o **Atualizar** no Updater (mensagem acima), senão o servidor recusa a entrada.
-# Código vencido? Crie no CurseForge um perfil vazio (**Minecraft 1.21.1** e **NeoForge 21.1.268**) e, no Updater, use **Instalar aqui > Usar este perfil**.

**.mrpack (Prism e Modrinth App, sem o Updater)**
<https://github.com/II-mirai-II/survival-plus/releases/latest/download/Survival-Plus.mrpack>
No Prism: **Adicionar instância > Importar** e marque **I trust this modpack**. No Modrinth App: **+ > Do arquivo**. Sem o Updater, é preciso importar de novo a cada versão.

**Pack completo em zip, a última opção**
<https://github.com/II-mirai-II/survival-plus/releases/latest/download/Survival-Plus-Completo.zip>
Os arquivos do pack (590 MB), para extrair na pasta do jogo, com um LEIA-ME que ensina a instalar, a atualizar à mão e onde baixar os shaders.
-# Os links do Updater, do .mrpack e do zip entregam sempre a versão mais nova.

---

# 🆘 Deu problema?
- **Cliquei em Jogar e nada aparece:** espere. O jogo carrega sem mostrar nada, e a janela dele pode levar até um minuto.
- **O jogo fechou sozinho:** o Mirai Launcher mostra uma janela com o erro. Clique em **Mandar para o mirai** e aperte **Enter**: os registros chegam para ele no Discord.
- **Não acha o servidor ou dá tempo esgotado:** o Tailscale está ligado? Você aceitou o convite? O servidor abre das **8h às 4h**.
- **Versão diferente da do servidor ou mods incompatíveis:** no Mirai Launcher, feche o jogo e clique em **Jogar** de novo. Nos outros launchers, abra o Updater e clique em **Atualizar**.
- **O antivírus ou o Windows reclamou:** veja as análises e o porquê do aviso em <#1585055319770276153>.
- **O Updater não achou o meu launcher** (portátil ou noutra pasta): **Procurar pasta…** e escolha a pasta da instância.
- **Jogo pesado:** a tecla **K** liga e desliga o shader, e **Opções > Vídeo** tem a distância de renderização. No Mirai Launcher, a página **Shaders** tem níveis prontos e mostra o recomendado para o seu PC.
Outro problema? Mande um print para o <@293809450790420480>.

**📎 Links úteis**
- O que é o servidor e as regras da casa: <#1431237847163080825>
- Análise de antivírus de tudo o que você baixa: <#1585055319770276153>
- Novidades de cada versão: <#1581369139795206184>
- Chat do jogo, mortes e conquistas: <#1581368827826937966>
- Lista completa de mods: <https://github.com/II-mirai-II/survival-plus/blob/main/MODS.md>
- O Mirai Launcher é código aberto: <https://github.com/II-mirai-II/mirai-launcher>

---

# 🔭 Horizontes: ver a quilômetros (opcional)
O mod **Distant Horizons** desenha montanhas, vilas e construções muito além do que o jogo mostra sozinho. O servidor já tem o terreno pronto até **6 km** do centro. Sem o mod, tudo continua igual.

**No Mirai Launcher:** abra **Horizontes** no menu e clique em **Baixar e ligar**. A sugestão já é feita para o seu PC, com o FPS esperado.

**Nos outros launchers** (pack 2.4.0 ou mais novo):
1. Baixe exatamente esta versão, do site oficial: <https://cdn.modrinth.com/data/uCdwusMi/versions/tEprc6zx/DistantHorizons-3.5.0-1.21.1-fabric-neoforge.jar>
2. Com o jogo fechado, ponha o arquivo na pasta **mods** da sua instância do Survival Plus.
3. Abra o jogo. A configuração já vem pronta: 4 km de horizonte, num ajuste leve. Em **Opções > Vídeo**, deixe a **Distância de renderização** em até 10.
4. Com o shader Complementary, a neblina esconde parte do horizonte: nas opções do shader, em **Atmosphere > Fog**, ponha **Atmospheric Fog Distance** em 300.
-# Outra versão do mod pode não funcionar no servidor. O Updater não apaga esse arquivo.
-# Seu pack já passou pela 2.4.0 ou 2.4.1? Apague **config/DistantHorizons.toml** e clique em Jogar: ele volta com o ajuste novo, bem mais leve.

**Ficou pesado?** Em **Opções**, o botão ao lado do campo de visão abre o menu do mod: baixe a **qualidade** ou a **distância**. Para desligar de vez, tire o arquivo da pasta **mods**.
-# Na primeira vez, o jogo fica mais pesado por uns 3 minutos, enquanto o terreno chega: um aviso aparece no canto da tela. Depois, ele fica guardado no seu PC e aparece na hora.
