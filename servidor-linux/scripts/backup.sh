#!/bin/sh
# Backup do mundo e dos dados do servidor em ~/survival/backups.
#
# Cada backup e uma pasta com a copia COMPLETA (pronta para restaurar), mas o arquivo que nao mudou desde o
# backup anterior e um hardlink para ele e nao ocupa espaco de novo: so as regioes do mapa que mudaram custam disco.
#
#   backup.sh                 backup agora ("manual")
#   backup.sh --se-jogando    so se houver alguem online ("hora"; o survival-backup.timer roda assim de hora em hora)
#   backup.sh --fechamento    backup do fim do dia, com o mundo ja fechado (o energia/noite.sh chama)
#   backup.sh --listar        lista os backups, quanto cada um acrescentou e o total
#
# Com o servidor aberto: save-off + save-all flush (o mundo inteiro gravado no disco e parado), copia, save-on.
# Quem guarda o que (o resto e apagado sozinho depois de cada backup):
#   hora         as das ultimas 48 h
#   fechamento   todas dos ultimos 14 dias; depois, a ultima de cada semana por 8 semanas e a de cada mes por 6 meses
#   manual       30 dias
# Com menos de 15 GB livres no disco, as mais antigas saem primeiro (a mais recente nunca).
# O mapa do horizonte (DistantHorizons.sqlite, uns 2 GB que mudam a cada hora) fica de fora: ele se refaz do mundo, com o
# scripts/horizonte.sh.
# Restaurar: scripts/restaurar-backup.sh.  Historico: journalctl -t survival-backup
set -u
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SERVIDOR="$RAIZ/servidor"
DESTINO="$RAIZ/backups"
MODO="${1:-}"

log() { echo "[backup] $*"; logger -t survival-backup -- "$*" 2>/dev/null || true; }
rodando() { screen -list 2>/dev/null | grep -q '\.survival[[:space:]]'; }
console() { screen -S survival -p 0 -X stuff "$1^M" 2>/dev/null || true; }

mkdir -p "$DESTINO" && chmod 700 "$DESTINO"

if [ "$MODO" = "--listar" ]; then
  # du conta cada arquivo uma vez so: ao lado de cada backup aparece o que ele acrescentou aos anteriores.
  cd "$DESTINO" && ls -1d 2*/ 2>/dev/null | sed 's:/$::' | xargs -r du -sh
  echo "Total: $(du -sh "$DESTINO" | cut -f1)   Livre no disco: $(df -h "$DESTINO" | awk 'NR==2 {print $4}')"
  exit 0
fi

exec 9>"$DESTINO/.lock"
flock -w 600 9 || { log "outro backup em andamento ha 10 min; desisti"; exit 1; }

case "$MODO" in
  --se-jogando)
    rodando || exit 0
    ONLINE=$(python3 "$RAIZ/scripts/status.py" --online 2>/dev/null) || exit 0
    [ "$ONLINE" -gt 0 ] || exit 0
    TIPO=hora ;;
  --fechamento) TIPO=fechamento ;;
  "") TIPO=manual ;;
  *) echo "uso: backup.sh [--se-jogando | --fechamento | --listar]"; exit 2 ;;
esac

# Mundo aberto: grava tudo e congela o salvamento enquanto copia (sem isso a copia pega regioes pela metade).
if rodando; then
  LOGMC="$SERVIDOR/logs/latest.log"
  ANTES=$(wc -l < "$LOGMC" 2>/dev/null || echo 0)
  trap 'console "save-on"' EXIT INT TERM
  console "save-off"
  console "save-all flush"
  ESPERA=0
  until tail -n +"$((ANTES + 1))" "$LOGMC" 2>/dev/null | grep -q 'Saved the game'; do
    ESPERA=$((ESPERA + 1))
    if [ "$ESPERA" -ge 180 ]; then
      log "ERRO: o mundo nao confirmou o salvamento em 3 min; backup cancelado"
      exit 1
    fi
    sleep 1
  done
fi

NOME="$(date +%Y-%m-%d_%H%M)_$TIPO"
[ -e "$DESTINO/$NOME" ] && NOME="${NOME}_$(date +%S)"
ULTIMO=$(ls -1d "$DESTINO"/2*/ 2>/dev/null | tail -1)
TMP="$DESTINO/.em-andamento"
rm -rf "$TMP" && mkdir -p "$TMP"

# Mundo, regras e listas do servidor, configs dos mods, chave e token do Discord e dados da sessao (chave que identifica o
# servidor para os launchers, perfis e skins).
ITENS=""
for item in servidor/world servidor/config servidor/sdlinkstorage servidor/server.properties servidor/ops.json \
  servidor/whitelist.json servidor/banned-players.json servidor/banned-ips.json servidor/usercache.json \
  servidor/usernamecache.json sessao/dados sessao/sessao.env discord-status.env; do
  [ -e "$RAIZ/$item" ] && ITENS="$ITENS $item"
done

INICIO=$(date +%s)
cd "$RAIZ" || exit 1
# shellcheck disable=SC2086
rsync -a --relative --exclude=session.lock --exclude='DistantHorizons.sqlite*' ${ULTIMO:+--link-dest="$ULTIMO"} $ITENS "$TMP/"
CODIGO=$?
if rodando; then console "save-on"; fi
trap - EXIT INT TERM
# 24 = arquivo sumiu durante a copia (normal com o servidor aberto); o resto e erro de verdade.
if [ "$CODIGO" -ne 0 ] && [ "$CODIGO" -ne 24 ]; then
  rm -rf "$TMP"
  log "ERRO: rsync terminou com codigo $CODIGO; backup $NOME descartado"
  exit 1
fi
mv "$TMP" "$DESTINO/$NOME"
# du conta cada arquivo uma vez: o que sobra para o novo e so o que nao e hardlink do anterior.
NOVO=$(du -sh ${ULTIMO:+"$ULTIMO"} "$DESTINO/$NOME" 2>/dev/null | tail -1 | cut -f1)
log "backup $NOME em $(($(date +%s) - INICIO)) s (acrescentou $NOVO)"

python3 - "$DESTINO" <<'EOF' | while read -r linha; do log "$linha"; done
import datetime, os, shutil, sys

pasta = sys.argv[1]
agora = datetime.datetime.now()
dia = datetime.timedelta(days=1)
backups = []
for nome in os.listdir(pasta):
    try:
        quando = datetime.datetime.strptime(nome[:15], '%Y-%m-%d_%H%M')
    except ValueError:
        continue
    backups.append((quando, nome, nome.split('_')[2] if nome.count('_') >= 2 else 'manual'))
backups.sort()

fica = set()
semanas, meses = set(), set()
for quando, nome, tipo in reversed(backups):
    idade = agora - quando
    if tipo == 'hora' and idade <= 2 * dia:
        fica.add(nome)
    elif tipo == 'manual' and idade <= 30 * dia:
        fica.add(nome)
    elif tipo == 'fechamento':
        semana, mes = quando.isocalendar()[:2], (quando.year, quando.month)
        if idade <= 14 * dia:
            fica.add(nome)
        if idade <= 56 * dia and semana not in semanas:
            fica.add(nome)
        if idade <= 183 * dia and mes not in meses:
            fica.add(nome)
        semanas.add(semana)
        meses.add(mes)
if backups:
    fica.add(backups[-1][1])

for _, nome, _ in backups:
    if nome not in fica:
        shutil.rmtree(os.path.join(pasta, nome))
        print('apagado (fora do prazo): ' + nome)

restantes = [nome for _, nome, _ in backups if nome in fica]
while len(restantes) > 1 and shutil.disk_usage(pasta).free < 15 * 1024 ** 3:
    nome = restantes.pop(0)
    shutil.rmtree(os.path.join(pasta, nome))
    print('apagado (menos de 15 GB livres): ' + nome)
EOF
exit 0
