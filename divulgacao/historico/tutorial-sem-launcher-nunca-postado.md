<!--
Tutorial fixo do Discord para quem joga SEM o Mirai Launcher (Prism, Modrinth App, Minecraft original ou CurseForge).
São 3 mensagens (limite de 2000 caracteres cada), separadas por "---": poste na ordem e fixe a primeira.
Os três links são fixos (o do Updater, o do .mrpack e o do zip completo): não precisa editar o post a cada atualização.
A mensagem 3 está perto do limite (cerca de 1975 caracteres): ao mexer nela, confira o tamanho.
O link do perfil do CurseForge vale só 7 dias: vai num post fixado à parte (curseforge-codigo.md), trocado a cada versão do
pack e, sem versão nova, a cada 7 dias.
-->

# :package: Jogar o Survival Plus sem o Mirai Launcher
Para quem tem **Minecraft original** (conta Microsoft) e prefere o **Prism Launcher**, o **Modrinth App**, o **CurseForge** ou o próprio **Minecraft Launcher**.
-# Não tem Minecraft original? Use o Mirai Launcher: ele é o único caminho sem conta paga.

**:one: Tailscale (a conexão com o servidor)**
1. Instale o Tailscale: <https://tailscale.com/download> e crie sua conta (pode ser com Google ou Microsoft).
2. Peça o **link de convite** ao mirai, abra e clique em **Accept**, com a mesma conta.
3. Deixe o Tailscale **ligado** sempre que for jogar (ícone perto do relógio do Windows).

**:two: Baixe o Survival Plus Updater**
<https://github.com/II-mirai-II/survival-plus/releases/download/updater/Survival-Plus-Updater.exe>
Um programinha (0,5 MB) que instala o pack no seu launcher e **deixa a atualização automática ligada**: toda vez que você clicar em Jogar, ele confere se saiu versão nova e atualiza antes de o jogo abrir, sem mexer nas suas teclas, no seu vídeo nem nos seus mods.
- Na primeira vez, o Windows mostra **"O Windows protegeu o computador"**: clique em **Mais informações > Executar assim mesmo**. É só essa vez, e ele não pede administrador.
- Ao abrir, ele mostra os launchers que achou no seu PC. Escolha um e clique em **Instalar aqui** (instruções na próxima mensagem).
- Depois de instalar, pode apagar o arquivo baixado: o Updater fica guardado dentro da instância do jogo.

---

**:arrow_down: Prism Launcher** (<https://prismlauncher.org/download>)
1. Feche o Prism e clique em **Instalar aqui** no cartão dele. O Updater cria a instância **Survival Plus**, com a memória certa para o seu PC.
2. Abra o Prism. Se for a primeira vez, deixe ele baixar o Java e adicione sua conta **Microsoft** em **Contas**.
3. Escolha a instância **Survival Plus** e clique em **Iniciar**.

**:arrow_down: Minecraft original (Minecraft Launcher)**
1. Abra o Minecraft Launcher uma vez, entre com a sua conta e feche.
2. No Updater, **Instalar aqui**. Ele instala o NeoForge e cria o perfil **Survival Plus**, numa pasta só dele (seus mundos de sempre ficam onde estão). Leva uns minutos.
3. No Minecraft Launcher, escolha o perfil **Survival Plus** ao lado do botão Jogar e clique em **Jogar**.

**:arrow_down: CurseForge**
1. Abra o **link do perfil** fixado no canal (vale 7 dias) ou use **Import > Use Profile Code**. Sem link válido: **Create**, perfil vazio com **Minecraft 1.21.1** e **NeoForge 21.1.268**.
2. No Updater, clique em **Atualizar** no perfil (no vazio: **Instalar aqui > Usar este perfil**). Ele completa os mods do grupo, que o CurseForge não leva: sem esse passo, o servidor recusa a entrada.
3. Depois, **criar o atalho**: o **Atualizar o Survival Plus** da Área de Trabalho, para abrir antes de jogar. Nunca use o **Update all** do CurseForge.

**:arrow_down: Modrinth App** (<https://modrinth.com/app>)
1. No Updater, **Instalar aqui**. O Modrinth App abre a instalação (ou o Updater pede para arrastar o arquivo para a janela dele). Confirme e espere baixar.
2. Para ligar a atualização ao clicar em Jogar, o Updater mostra uma linha com o botão **Copiar** e onde colar: **⚙ da instância > Java e memória > Argumentos Java personalizados**.
3. No Modrinth App e no CurseForge, confira a memória: **6144 MB** (ou **5120 MB** com 8 GB de RAM).

---

**:video_game: Primeira entrada**
O servidor **Survival Plus** já aparece em **Multijogador**. Na **primeira vez**, a conexão é recusada com uma mensagem de que não deu para verificar o seu nome: é normal. O mirai recebe o aviso no celular e te libera. Depois é só entrar de novo.
-# O nick é o da sua conta Microsoft, do jeitinho que ela é.

**:arrows_counterclockwise: Quando sair versão nova**
Não precisa fazer nada: ao clicar em Jogar, aparece uma janelinha "Atualizando o Survival Plus" e o jogo abre na versão nova. Sem internet, o jogo abre na versão que você já tem.
-# Já tinha o pack instalado à mão pelo `.mrpack`? Abra o Updater: ele acha a instância e a atualiza, guardando o que você mudou.

**:sparkles: Já vem pronto**
- Mesmos mods e configs de quem usa o Mirai Launcher.
- **Skins:** o pack traz o CustomSkinLoader, então você vê a skin de todo mundo, e todo mundo vê a sua (a da sua conta Microsoft).
- Gráficos no nível **médio**, com o shader Complementary. Travando? Tecla **K** liga e desliga o shader, e **Opções > Vídeo** tem a distância de renderização.

**:sos: Deu problema?**
- **"Não encontrei o servidor" / tempo esgotado:** o Tailscale está ligado? Você aceitou o convite? O servidor abre das **8h às 4h**.
- **"Mods incompatíveis" / versão diferente:** abra o Updater e clique em **Atualizar** na sua instância.
- **O Updater não achou meu launcher** (portátil, outra pasta): **Procurar pasta…** e escolha a pasta da instância.
- **Sem o Updater:** importe o `.mrpack` no Prism (**Adicionar instância > Importar**, marque **I trust this modpack**) ou no Modrinth App (**+ > Do arquivo**): <https://github.com/II-mirai-II/survival-plus/releases/latest/download/Survival-Plus.mrpack>
- **Última opção, tudo à mão:** o pack completo em zip (550 MB, com um LEIA-ME), para extrair na pasta do jogo: <https://github.com/II-mirai-II/survival-plus/releases/latest/download/Survival-Plus-Completo.zip>
Ainda travou? Mande print aqui marcando o mirai.
