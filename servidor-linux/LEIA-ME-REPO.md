# Servidor do grupo: cópia da configuração

Cópia do que está em `~/survival` no Ubuntu do grupo, para consulta e para remontar o servidor se for preciso. O build do pack **não** distribui esta pasta.

| Aqui | No servidor |
|---|---|
| `scripts/`, `energia/` | `~/survival/scripts/`, `~/survival/energia/` |
| `systemd/*` | `/etc/systemd/system/` |
| `server.properties`, `server-icon.png` | `~/survival/servidor/` |
| `LEIA-ME.txt` | `~/survival/LEIA-ME.txt` (guia de operação) |

Ficam **só no servidor** (segredos e dados; o `scripts/backup.sh` guarda cópias em `~/survival/backups`, veja o `LEIA-ME.txt`): `sessao/sessao.env`, `sessao/dados/` (chave que identifica o servidor de sessão para os launchers, perfis e skins), `servidor/config/simple-discord-link/` e `servidor/sdlinkstorage/` (token e webhooks do Discord, criptografados com a chave dessa pasta), `discord-status.env` (token do mesmo bot em texto puro, chmod 600, para o `scripts/discord-status.py` renomear o canal de status e o `scripts/discord-liberar.py` avisar quem foi recusado pela whitelist), `servidor/world/`.

Para remontar do zero: usuário `nilvs`, Java 21 (`openjdk-21-jre-headless`), `screen`, `git`, `curl`, `python3`, `libatomic1`, Node LTS em `~/survival/node/`; `git clone` deste repositório em `~/survival/servidor/.pack`; `authlib-injector.jar` e `user_jvm_args.txt` (10 GB, flags do G1 e `-javaagent:authlib-injector.jar=http://127.0.0.1:25585`) em `~/survival/servidor/`; `eula.txt`; instalar as unidades e rodar `sudo ~/survival/energia/aplicar-horarios.sh`. O primeiro `systemctl start survival-minecraft` instala o NeoForge e os mods sozinho.
