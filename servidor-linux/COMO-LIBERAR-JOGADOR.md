# Liberar, tirar e banir jogadores (Survival Plus)

## Pelo celular (Discord)

1. O jogador novo clica em **Jogar**. O launcher confere tudo e mostra **Falta só o mirai te liberar**.
2. Em segundos, o bot te manda uma **mensagem direta** no Discord: "🔑 `Fulano` quer entrar no servidor e não está na whitelist."
3. Toque em ✅ para liberar ou em ❌ para ignorar.
4. A mensagem muda para "✅ `Fulano` liberado", e a janela do launcher dele muda para **Você foi liberado!**, com o botão **Jogar**.

- Só vale a reação da sua conta. O celular não precisa do Tailscale.
- Cada nick gera um aviso só. Quem você ignorou não avisa mais por 30 dias, mas um ✅ na mesma mensagem ainda libera.
- **"O nick liberado é `fulano`, com outras maiúsculas":** não libere de novo. Para o jogo são dois personagens, e ele começaria do zero. Peça para ele escrever o nick igual.
- **"Tentou entrar por outro launcher":** se ele tem Minecraft original, toque em ✅, e o bot faz tudo o que está em "Jogador com conta original em outro launcher". Se ele usa o Mirai Launcher, não reaja: o launcher dele está fora da sessão do grupo. Peça para ele abrir **Sessão**, escolher **Entrar numa sessão** (`100.96.77.4:25585`) e clicar em **Jogar**.
- O convite do Tailscale continua à parte e também dá para mandar pelo navegador do celular (passo 1 do "Jogador novo").
- Para conferir se está funcionando: `ssh nilvs@192.168.18.189 "python3 ~/survival/scripts/discord-liberar.py teste"`

Tirar, banir e passar um nick para outro PC continuam pelos comandos abaixo.

## Pelo PC

Todos os comandos são para o **PowerShell do seu PC**. Funcionam em casa. Fora de casa, ligue o Tailscale e troque `192.168.18.189` por `100.96.77.4` (na primeira vez por esse IP, responda `yes`).

O servidor precisa estar ligado (no horário, ou acordado pelo Wake-on-LAN).

## Jogador novo (do zero)

1. **Convite do Tailscale:** <https://login.tailscale.com/admin/machines>, **survival-plus** › **⋯** › **Share** e mande o link para ele.
2. Mande o **Mirai Launcher** e o `TUTORIAL-AMIGOS.md`.
3. Ele escolhe o nick e clica em **Jogar** uma vez. O launcher mostra **Falta só o mirai te liberar**, e é isso mesmo: assim o nick fica registrado.
4. Você libera com ✅ no Discord ou pelo PC:
   ```powershell
   ssh nilvs@192.168.18.189 "~/survival/scripts/whitelist.sh add NickDele"
   ```
5. Ele clica em **Jogar** de novo e entra.

Dá para liberar vários de uma vez: `whitelist.sh add Nick1 Nick2 Nick3`. Maiúsculas não importam, porque o script acha a grafia certa sozinho.

## Comandos

| Para | Comando |
|---|---|
| Ver quem está liberado | `ssh nilvs@192.168.18.189 "~/survival/scripts/whitelist.sh"` |
| Liberar | `ssh nilvs@192.168.18.189 "~/survival/scripts/whitelist.sh add Nick"` |
| Tirar (sai do jogo na hora) | `ssh nilvs@192.168.18.189 "~/survival/scripts/whitelist.sh remove Nick"` |
| Amigo trocou de PC ou reinstalou o launcher e o nick "já pertence a outro jogador" | `ssh nilvs@192.168.18.189 "echo Nick >> ~/survival/sessao/dados/liberar-nicks.txt"` e ele clica em **Jogar** de novo |

## Jogador com conta original em outro launcher (Prism e parecidos)

Exceção para quem tem Minecraft original (conta Microsoft) e não quer usar o Mirai Launcher.

**Liberar:** com ✅ no aviso do Discord, ou pelo PC (o nick precisa estar igual ao da conta, com as mesmas maiúsculas):
```powershell
ssh nilvs@192.168.18.189 "echo NickDele >> ~/survival/sessao/dados/contas-mojang.txt; ~/survival/scripts/whitelist.sh add NickDele"
```
**Como funciona:**
- Quando ele entra, o servidor de sessão pergunta à Mojang se a conta original com esse nome entrou. Ninguém consegue se passar por ele.
- O Mirai Launcher fica proibido de registrar esse nick.
- Ele entra com o UUID offline de sempre, o mesmo de quem usa o launcher.

**Para tirar:** apague a linha do arquivo e rode `whitelist.sh remove NickDele`.

**O que ele precisa fazer:**
- Montar à mão os mesmos mods e as mesmas versões do pack, a cada atualização. Senão o servidor recusa a conexão.
- Para ver as skins de quem usa o launcher: instalar o mod CustomSkinLoader e criar o arquivo `minecraft/CustomSkinLoader/ExtraList/SurvivalPlus.json` na instância, com:
  ```json
  { "name": "SurvivalPlus", "type": "CustomSkinAPI", "root": "http://100.96.77.4:25585/csl/" }
  ```

Hoje a lista tem o Erico205 (desde 16/12/2026) e o MateusAshbel (desde 20/12/2026).

## Respostas do script

| Resposta | O que fazer |
|---|---|
| `Nick: liberado` | Pronto. |
| `ainda nao entrou pelo launcher` | Ele ainda não clicou em **Jogar** (passo 3), ou o nick está escrito diferente. Confira com ele. |
| `ja estava na whitelist` | Nada: ele já podia entrar. |
| `nick invalido` | O nick só pode ter de 3 a 16 letras, números ou `_`. |
| `ssh: connect ... timed out` | O servidor está dormindo, ou você está fora de casa com o Tailscale desligado. |

## Banir alguém de verdade

Os dois juntos, nesta ordem:

1. `whitelist.sh remove Nick`: tira ele do mundo na hora.
2. Painel do Tailscale › **survival-plus** › **Share**: remova o compartilhamento da conta dele. Sem isso, ele continua alcançando o servidor e pode tentar com outro nick. Com a whitelist ele não entra no mundo, mas o certo é cortar o acesso.

Se ele destruiu algo, dá para voltar o mundo (ou só a área) para um backup: veja "Backup do mundo" no [LEIA-ME.txt](LEIA-ME.txt) desta pasta.
