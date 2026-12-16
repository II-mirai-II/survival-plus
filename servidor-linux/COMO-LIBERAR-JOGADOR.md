# Liberar, tirar e banir jogadores (Survival Plus)

Todos os comandos são para o **PowerShell do seu PC**. Funcionam em casa. Fora de casa, ligue o Tailscale e troque `192.168.18.189` por `100.96.77.4` (na primeira vez por esse IP, responda `yes`).

O servidor precisa estar ligado (no horário, ou acordado pelo Wake-on-LAN).

## Jogador novo (do zero)

1. **Convite do Tailscale:** <https://login.tailscale.com/admin/machines>, **survival-plus** › **⋯** › **Share** e mande o link para ele.
2. Mande o **Mirai Launcher** e o `TUTORIAL-AMIGOS.md`.
3. Ele escolhe o nick e clica em **Jogar** uma vez. O jogo diz *"You are not white-listed"*, e é isso mesmo: assim o nick fica registrado.
4. Você libera:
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
