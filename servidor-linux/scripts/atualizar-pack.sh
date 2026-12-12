#!/bin/sh
# Mantem ~/survival/servidor igual ao pack publicado no GitHub (II-mirai-II/survival-plus, branch main).
#
#   atualizar-pack.sh                  confere o GitHub. Se houver versao nova: com o servidor aberto, baixa os
#                                      mods novos, avisa no chat e reinicia (com gente online espera 5 min);
#                                      com o servidor fechado, so sincroniza. O survival-pack.timer roda assim.
#   atualizar-pack.sh --agora          igual, mas reinicia sem esperar os 5 minutos
#   atualizar-pack.sh --sem-reiniciar  so sincroniza os arquivos (o iniciar.sh chama antes de abrir o mundo)
#
# Sincronizar = colocar o clone .pack/ no commit novo, instalar o NeoForge se a versao mudou e rodar
# tools/server-pack.mjs: troca mods/ inteira e copia os configs novos sem pisar nos que ja existem (menos os
# managedConfigs do pack). Nao mexe no mundo nem nas chaves ja definidas do server.properties.
# Historico: journalctl -t survival-pack
set -u
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SERVIDOR="$RAIZ/servidor"
PACK="$SERVIDOR/.pack"
NODE="$RAIZ/node/bin/node"
JAVA=/usr/lib/jvm/java-21-openjdk-amd64/bin/java
BRANCH=main
MODO="${1:-}"
# Sem terminal interativo: um repositorio inacessivel falha na hora em vez de pedir usuario e senha.
export GIT_TERMINAL_PROMPT=0

log() { echo "[pack] $*"; logger -t survival-pack -- "$*" 2>/dev/null || true; }
rodando() { screen -list 2>/dev/null | grep -q '\.survival[[:space:]]'; }
say() { screen -S survival -p 0 -X stuff "say $1^M" 2>/dev/null || true; }
campo() { python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }  # le um campo do JSON na entrada
curto() { echo "$1" | cut -c1-7; }

exec 9>"$SERVIDOR/.pack.lock"
flock -w 900 9 || { log "outra atualizacao em andamento ha 15 min; desisti"; exit 1; }

cd "$PACK" || { log "pasta do pack nao existe: $PACK"; exit 1; }
if timeout 60 git fetch -q origin "$BRANCH" 2>/dev/null; then
  ALVO=$(git rev-parse "origin/$BRANCH")
else
  log "GitHub fora do alcance; usando o pack que ja esta aqui"
  ALVO=$(git rev-parse HEAD)
fi
FEITO=$(cat "$SERVIDOR/.pack-sincronizado" 2>/dev/null || echo nenhum)
[ "$ALVO" = "$FEITO" ] && exit 0
# Commit que nao muda nada do servidor (so o lado dos jogadores, docs etc.): o mirai-server.json traz o hash de
# cada arquivo do servidor, entao se ele e igual, so registra o commit e segue sem reiniciar ninguem.
if [ "$FEITO" != nenhum ] && git cat-file -e "$FEITO^{commit}" 2>/dev/null && git diff --quiet "$FEITO" "$ALVO" -- mirai-server.json; then
  git reset -q --hard "$ALVO" && echo "$ALVO" > "$SERVIDOR/.pack-sincronizado"
  log "commit $(curto "$ALVO") nao muda o servidor; nada a reiniciar"
  exit 0
fi
NOVA=$(git show "$ALVO:mirai-server.json" | campo version)

sincronizar() {
  git -C "$PACK" reset -q --hard "$ALVO" || return 1
  NEO=$(campo neoforge < "$PACK/mirai-server.json")
  if [ ! -f "$SERVIDOR/libraries/net/neoforged/neoforge/$NEO/unix_args.txt" ]; then
    log "instalando o servidor NeoForge $NEO"
    TMP=$(mktemp -d)
    curl -fsSL --retry 3 -o "$TMP/installer.jar" \
      "https://maven.neoforged.net/releases/net/neoforged/neoforge/$NEO/neoforge-$NEO-installer.jar" || { log "falha ao baixar o NeoForge $NEO"; return 1; }
    [ -f "$SERVIDOR/user_jvm_args.txt" ] && cp "$SERVIDOR/user_jvm_args.txt" "$TMP/user_jvm_args.txt"
    (cd "$SERVIDOR" && "$JAVA" -jar "$TMP/installer.jar" --installServer "$SERVIDOR" > "$TMP/instalacao.log" 2>&1) || { log "falha ao instalar o NeoForge $NEO (log em $TMP/instalacao.log)"; return 1; }
    # O instalador pode regravar o user_jvm_args.txt: a memoria e o authlib-injector ficam la.
    [ -f "$TMP/user_jvm_args.txt" ] && cp "$TMP/user_jvm_args.txt" "$SERVIDOR/user_jvm_args.txt"
    # run.sh/run.bat do NeoForge nao sao usados: quem abre o mundo e o scripts/iniciar.sh.
    rm -rf "$TMP" "$SERVIDOR/installer.jar.log" "$SERVIDOR/run.sh" "$SERVIDOR/run.bat"
  fi
  "$NODE" "$PACK/tools/server-pack.mjs" "$SERVIDOR" || return 1
  # config/ so e instalado na primeira vez; a versao que o BCC compara com a dos jogadores acompanha o pack.
  [ -n "$NOVA" ] && [ -f "$SERVIDOR/config/bcc-common.toml" ] && \
    sed -i "s/^\([[:space:]]*modpackVersion[[:space:]]*=[[:space:]]*\)\".*\"/\1\"$NOVA\"/" "$SERVIDOR/config/bcc-common.toml"
  echo "$NEO" > "$SERVIDOR/.neoforge-instalado"
  echo "$ALVO" > "$SERVIDOR/.pack-sincronizado"
  rm -f "$SERVIDOR/.pack-falhou"
  log "sincronizado: Survival Plus $NOVA (commit $(curto "$ALVO"), NeoForge $NEO)"
}

falhou() {
  echo "$ALVO" > "$SERVIDOR/.pack-falhou"
  log "ERRO: nao consegui sincronizar a versao $NOVA (commit $(curto "$ALVO")); o servidor segue com a anterior"
  exit 1
}

if [ "$MODO" = "--sem-reiniciar" ] || ! rodando; then
  sincronizar || falhou
  exit 0
fi

# Servidor aberto e versao nova no GitHub. Uma versao que ja falhou nao reinicia o servidor de novo
# (senao ele reiniciaria a cada 10 min); para tentar outra vez: rm ~/survival/servidor/.pack-falhou
if [ "$ALVO" = "$(cat "$SERVIDOR/.pack-falhou" 2>/dev/null)" ]; then
  exit 0
fi
# Baixa os mods novos antes de avisar: se o download falhar, ninguem e expulso a toa.
git -C "$PACK" reset -q --hard "$ALVO" && "$NODE" "$PACK/tools/server-pack.mjs" --baixar >/dev/null || falhou
ONLINE=$(python3 "$RAIZ/scripts/status.py" --online 2>/dev/null || echo 0)
if [ "$MODO" != "--agora" ] && [ "$ONLINE" -gt 0 ]; then
  log "versao $NOVA disponivel; $ONLINE jogador(es) online, reiniciando em 5 min"
  say "Nova versao do Survival Plus ($NOVA)! O servidor reinicia em 5 minutos para atualizar."
  say "Depois disso: feche o jogo e clique em Jogar no launcher; ele atualiza sozinho."
  sleep 240
  say "O servidor reinicia em 1 minuto. Salvando o mundo..."
  sleep 60
fi
log "reiniciando o servidor para a versao $NOVA"
# Sem o arquivo .parar, o iniciar.sh reabre o mundo sozinho e sincroniza antes. O Chunky e pausado antes
# do stop (pre-geracao em andamento trava o salvamento); ele continua sozinho depois.
screen -S survival -p 0 -X stuff 'chunky pause^M'
sleep 5
screen -S survival -p 0 -X stuff 'stop^M'
