<!--
Tutorial fixo do Discord para quem joga SEM o Mirai Launcher (Prism ou Modrinth App), com o .mrpack.
São 3 mensagens (limite de 2000 caracteres cada): poste na ordem e fixe a primeira.
O link do .mrpack é sempre o da última versão: não precisa editar o post a cada atualização.
-->

# :package: Jogar o Survival Plus sem o Mirai Launcher
Para quem tem **Minecraft original** (conta Microsoft) e prefere o **Prism Launcher** ou o **Modrinth App**.
-# Não tem Minecraft original? Use o Mirai Launcher: ele é o único caminho sem conta paga.

**:one: Tailscale (a conexão com o servidor)**
1. Instale o Tailscale: <https://tailscale.com/download> e crie sua conta (pode ser com Google ou Microsoft).
2. Peça o **link de convite** ao mirai, abra e clique em **Accept**, com a mesma conta.
3. Deixe o Tailscale **ligado** sempre que for jogar (ícone perto do relógio do Windows).

**:two: Baixe o modpack**
<https://github.com/II-mirai-II/survival-plus/releases/latest/download/Survival-Plus.mrpack>
É um arquivo pequeno: os mods baixam sozinhos na importação, direto do Modrinth e do GitHub do pack.
Esse link sempre traz a versão mais nova.

**:three: Importe no seu launcher** (escolha um, instruções na próxima mensagem)
- **Modrinth App:** <https://modrinth.com/app>
- **Prism Launcher:** <https://prismlauncher.org/download>

---

**:arrow_down: Modrinth App**
1. Abra e entre com a sua conta Microsoft (canto superior direito).
2. Clique no **+** (Criar instância), aba **Do arquivo** (*From file*) e escolha o `Survival-Plus.mrpack`.
3. Espere baixar tudo. Depois, na instância: **⋮ > Configurações > Java e memória** e ponha **6144 MB** (ou **5120 MB** se o seu PC tem 8 GB de RAM).
4. Clique em **Jogar**.

**:arrow_down: Prism Launcher**
1. Na primeira abertura, deixe ele baixar o Java quando perguntar. Depois, em **Contas > Gerenciar contas**, adicione a sua conta **Microsoft**.
2. **Adicionar instância > Importar**. Cole o link do passo 2 (ou escolha o arquivo baixado) e clique em **OK**.
3. Espere baixar tudo. Depois: botão direito na instância **> Editar > Configurações > Java**, marque **Memória** e ponha a máxima em **6144 MB** (ou **5120 MB** com 8 GB de RAM).
4. Clique em **Iniciar**.

**:video_game: Primeira entrada**
O servidor **Survival Plus** já aparece em **Multijogador**. Na **primeira vez**, a conexão é recusada com uma mensagem de que não deu para verificar o seu nome: é normal. O mirai recebe o aviso no celular e te libera. Depois é só entrar de novo.
-# O nick é o da sua conta Microsoft, do jeitinho que ela é.

---

**:arrows_counterclockwise: Quando sair versão nova**
O aviso sai aqui no Discord, e a lista de servidores mostra a versão do servidor diferente da sua. O Prism e o Modrinth App não atualizam um pack importado sozinhos, então:
1. Importe o `.mrpack` de novo (mesmo link), criando uma instância nova.
2. **Antes de abrir a nova**, copie da pasta da instância antiga para a nova: o arquivo `options.txt` (suas teclas e o vídeo) e a pasta `xaero` (seus mapas e pontos marcados).
   -# Pasta da instância: Modrinth App **⋮ > Abrir pasta**; Prism **Pasta** (na lateral).
3. Pode apagar a instância antiga.

**:sparkles: Já vem pronto**
- Mesmos mods e configs de quem usa o Mirai Launcher.
- **Skins:** o pack já traz o CustomSkinLoader e o arquivo `SurvivalPlus.json`, então você vê a skin de todo mundo, e todo mundo vê a sua (a da sua conta Microsoft). Não apague os dois.
- Gráficos no nível **médio**, com o shader Complementary. Travando? Tecla **K** liga e desliga o shader, e **Opções > Vídeo** tem a distância de renderização.

**:sos: Deu problema?**
- **"Não encontrei o servidor" / tempo esgotado:** o Tailscale está ligado? Você aceitou o convite? O servidor abre das **9h às 3h30**.
- **"Mods incompatíveis" / versão diferente:** saiu versão nova; veja acima.
- **Falta memória ou fecha sozinho:** confira a memória do passo 3.
Ainda travou? Mande print aqui marcando o mirai.
