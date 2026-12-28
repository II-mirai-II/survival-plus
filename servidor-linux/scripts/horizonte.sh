#!/bin/sh
# Mapa do horizonte (mod Distant Horizons): o terreno pronto que o servidor manda para quem liga os Horizontes no
# launcher. Com gente jogando, o servidor nunca gera terreno para isso: quem faz o mapa e este script, com o servidor
# fechado e numa COPIA do mundo. O mundo de verdade so recebe o arquivo pronto (world/data/DistantHorizons.sqlite).
#
#   horizonte.sh               faz o mapa agora (com o servidor fechado) e poe no mundo
#   horizonte.sh --pedir       deixa pedido: o energia/noite.sh faz de madrugada, depois do backup
#   horizonte.sh --situacao    tamanho do mapa, pedido pendente e a ultima vez
#   horizonte.sh --dar-lugar   mapa em andamento guarda o que fez e sai (o iniciar.sh chama antes de abrir o mundo)
#
# As areas ficam em ~/survival/horizonte/areas.conf, uma por linha: "x z raio" (blocos, blocos, chunks; 64 chunks = 1 km).
# O que ja esta no mapa e pulado em segundos, entao repetir so completa o que falta. Se o tempo acabar (3 h 30, ou 20 min
# antes da proxima abertura), o que ficou pronto entra no mundo e o pedido continua para a noite seguinte.
# Medido em 27 e 28/12/2026: raio de 256 chunks em 25 min e 0,9 GB, e de 384 em 80 min e 2 GB. Terreno que ninguem visitou
# sai a uns 95 chunks por segundo, e cada chunk ocupa uns 3,6 KB.
# Historico: journalctl -t survival-horizonte.  Log do servidor temporario: ~/survival/horizonte/ultimo.log
set -u
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SERVIDOR="$RAIZ/servidor"
PASTA="$RAIZ/horizonte"
COPIA="$PASTA/copia"
MAPA=world/data/DistantHorizons.sqlite
JAVA=/usr/lib/jvm/java-21-openjdk-amd64/bin/java
MEMORIA=8G
LIMITE="${HORIZONTE_LIMITE:-12600}"

log() { echo "[horizonte] $*"; logger -t survival-horizonte -- "$*" 2>/dev/null || true; }
aberto() { screen -list 2>/dev/null | grep -q '\.survival[[:space:]]'; }
temporario() { screen -list 2>/dev/null | grep -q '\.horizonte[[:space:]]'; }
console() { screen -S horizonte -p 0 -X stuff "$1^M" 2>/dev/null || true; }
agora() { date +%s; }

# Confere o arquivo, junta o que estiver no -wal e diz quantos chunks ele tem.
confere() {
  python3 - "$1" 2>/dev/null <<'EOF'
import sqlite3, sys
con = sqlite3.connect(sys.argv[1])
con.execute('PRAGMA wal_checkpoint(TRUNCATE)')
if con.execute('PRAGMA quick_check').fetchone()[0] != 'ok':
    sys.exit(1)
print(con.execute('SELECT COUNT(*) FROM FullData WHERE DetailLevel = 0').fetchone()[0] * 16)
EOF
}

mkdir -p "$PASTA"
case "${1:-}" in
  --pedir)
    [ -s "$PASTA/areas.conf" ] || { echo "Falta $PASTA/areas.conf (uma area por linha: x z raio)."; exit 1; }
    touch "$PASTA/PENDENTE"
    echo "Pedido feito: o mapa sai na proxima madrugada, depois do backup e antes de a maquina dormir."
    exit 0 ;;
  --situacao)
    if [ -f "$SERVIDOR/$MAPA" ]; then
      echo "Mapa no mundo: $(du -h "$SERVIDOR/$MAPA" | cut -f1), de $(date -r "$SERVIDOR/$MAPA" '+%d/%m/%Y %H:%M')"
    else
      echo "Mapa no mundo: ainda nao existe"
    fi
    [ -f "$PASTA/PENDENTE" ] && echo "Pedido pendente para a proxima madrugada" || echo "Nenhum pedido pendente"
    temporario && echo "Mapa sendo feito agora"
    [ -f "$PASTA/ultima-vez" ] && echo "Ultima vez: $(cat "$PASTA/ultima-vez")"
    exit 0 ;;
  --dar-lugar)
    exec 9>"$PASTA/.lock"
    flock -n 9 && exit 0
    log "o servidor vai abrir: o mapa guarda o que fez e sai"
    touch "$PASTA/.parar"
    flock -w 600 9 || log "ERRO: o mapa nao saiu em 10 min"
    exit 0 ;;
  "") ;;
  *) echo "uso: horizonte.sh [--pedir | --situacao | --dar-lugar]"; exit 2 ;;
esac

exec 9>"$PASTA/.lock"
flock -n 9 || { echo "O mapa ja esta sendo feito."; exit 1; }
rm -f "$PASTA/.parar"
[ -s "$PASTA/areas.conf" ] || { log "falta $PASTA/areas.conf"; exit 1; }
aberto && { echo "O servidor esta aberto. Use --pedir (faz de madrugada) ou feche antes com scripts/parar.sh."; exit 1; }

# Quanto tempo ha: ate 3 h 30, sem passar de 20 min antes da proxima abertura.
INICIO=$(agora)
ABRE=$(python3 "$RAIZ/energia/horario.py" proxima-abertura 2>/dev/null | cut -d' ' -f1)
FIM=$((INICIO + LIMITE))
[ -n "$ABRE" ] && [ "$((ABRE - 1200))" -lt "$FIM" ] && FIM=$((ABRE - 1200))
if [ "$((FIM - INICIO))" -lt 600 ]; then
  log "o servidor abre em menos de 30 min: o mapa fica para a proxima noite"
  exit 1
fi

TAMANHO=$(du -sm "$SERVIDOR/world" | cut -f1)
LIVRE=$(df -Pm "$PASTA" | awk 'NR==2 {print $4}')
if [ "$LIVRE" -lt "$((TAMANHO + 15000))" ]; then
  log "ERRO: so ha $LIVRE MB livres no disco; o mapa precisa de $((TAMANHO + 15000))"
  exit 1
fi

# A copia: o mundo inteiro de verdade (um hardlink deixaria o servidor temporario escrever no mundo original), so com a
# superficie, que e a dimensao do mapa. Os mods nunca sao escritos e podem ser hardlink.
fecha() {
  temporario || return 0
  console stop
  N=0
  while temporario && [ "$N" -lt 180 ]; do sleep 1; N=$((N + 1)); done
  temporario && screen -S horizonte -X quit
  return 0
}
trap 'fecha; rm -rf "$COPIA"; exit 1' INT TERM
rm -rf "$COPIA"
mkdir -p "$COPIA"
if ! rsync -a --exclude=session.lock --exclude=/world/DIM-1 --exclude=/world/DIM1 --exclude=/world/dimensions "$SERVIDOR/world" "$COPIA/" \
  || ! rsync -a --exclude='/world*' --exclude=/mods --exclude=/libraries --exclude=/logs --exclude=/crash-reports --exclude='/.*' "$SERVIDOR/" "$COPIA/" \
  || ! cp -al "$SERVIDOR/mods" "$SERVIDOR/libraries" "$COPIA/"; then
  log "ERRO: nao consegui copiar o mundo"
  rm -rf "$COPIA"
  exit 1
fi
rm -f "$COPIA"/mods/SimpleDiscordLink*.jar # sem ele, o temporario nao fala no Discord
if ! ls "$COPIA"/mods/DistantHorizons*.jar >/dev/null 2>&1; then
  # Antes de o pack trazer o mod, vale o jar posto em ~/survival/horizonte/.
  cp "$PASTA"/DistantHorizons*.jar "$COPIA/mods/" || { log "ERRO: falta o jar do Distant Horizons"; rm -rf "$COPIA"; exit 1; }
fi
# Porta propria e so nesta maquina: ninguem entra nele.
for par in server-ip=127.0.0.1 server-port=25597 max-tick-time=-1 view-distance=3 simulation-distance=3 enable-status=false \
  enable-query=false enable-rcon=false white-list=true enforce-whitelist=true; do
  sed -i "/^${par%%=*}=/d" "$COPIA/server.properties"
  echo "$par" >> "$COPIA/server.properties"
done
echo 'eula=true' > "$COPIA/eula.txt"
# No temporario o mod pode gerar terreno (FEATURES desenha sem gravar chunks), com quase todos os nucleos.
cat > "$COPIA/config/DistantHorizons.toml" <<EOF
_version = 6

[common.worldGenerator]
	generatorPlan = "CHUNKS_ONLY"
	chunkGeneratorMode = "FEATURES"

[common.multiThreading]
	numberOfThreads = $(($(nproc) - 1))

[client.advanced.autoUpdater]
	enableAutoUpdater = false
EOF

NEO=$(cat "$SERVIDOR/.neoforge-instalado" 2>/dev/null)
LOGMC="$COPIA/logs/latest.log"
log "abrindo o servidor temporario ($TAMANHO MB de mundo; $(((FIM - INICIO) / 60)) min de prazo)"
# O vigia.sh reconhece este processo como um servidor e mantem o processador em velocidade normal.
(cd "$COPIA" && screen -dmS horizonte "$JAVA" "-Xmx$MEMORIA" "@libraries/net/neoforged/neoforge/$NEO/unix_args.txt" nogui)
N=0
until grep -qs 'Done (' "$LOGMC"; do
  sleep 2
  N=$((N + 2))
  if [ "$N" -ge 600 ] || { [ "$N" -gt 20 ] && ! temporario; }; then
    log "ERRO: o servidor temporario nao abriu (log em $PASTA/ultimo.log)"
    fecha
    cp "$LOGMC" "$PASTA/ultimo.log" 2>/dev/null
    rm -rf "$COPIA"
    exit 1
  fi
done

prontos() { grep -c 'Pregen is complete' "$LOGMC" 2>/dev/null || true; }
FALTA=0
while read -r x z raio resto; do
  case "$x" in '' | \#*) continue ;; esac
  [ "$FALTA" -eq 0 ] || break
  ANTES=$(prontos)
  T=$(agora)
  console "dh pregen start minecraft:overworld $x $z $raio"
  while [ "$(prontos)" -le "$ANTES" ]; do
    sleep 5
    if [ -f "$PASTA/.parar" ] || [ "$(agora)" -ge "$FIM" ] || ! temporario; then
      FALTA=1
      console 'dh pregen stop'
      sleep 3
      break
    fi
  done
  # A coordenada nao vai para o log: a de uma das areas e a casa de alguem.
  [ "$FALTA" -eq 0 ] && log "area de $raio chunks pronta em $((($(agora) - T) / 60)) min"
done < "$PASTA/areas.conf"
fecha
trap - INT TERM
cp "$LOGMC" "$PASTA/ultimo.log" 2>/dev/null

CHUNKS=$(confere "$COPIA/$MAPA") || { log "ERRO: o mapa saiu com defeito; o mundo fica com o de antes"; rm -rf "$COPIA"; exit 1; }
# Ninguem abre o mundo aqui: o iniciar.sh espera este script sair (--dar-lugar). O mapa anterior fica de reserva.
mkdir -p "$SERVIDOR/world/data"
for f in "" -wal -shm; do
  rm -f "$PASTA/anterior.sqlite$f"
  [ -f "$SERVIDOR/$MAPA$f" ] && mv "$SERVIDOR/$MAPA$f" "$PASTA/anterior.sqlite$f"
done
mv "$COPIA/$MAPA" "$SERVIDOR/$MAPA"
rm -rf "$COPIA" "$PASTA/.parar"
TOTAL="$CHUNKS chunks, $(du -h "$SERVIDOR/$MAPA" | cut -f1), em $((($(agora) - INICIO) / 60)) min"
if [ "$FALTA" -eq 1 ]; then
  touch "$PASTA/PENDENTE"
  log "mapa incompleto no mundo ($TOTAL); o resto fica para a proxima noite"
else
  rm -f "$PASTA/PENDENTE"
  log "mapa pronto no mundo: $TOTAL"
fi
echo "$(date '+%d/%m/%Y %H:%M'): $TOTAL$([ "$FALTA" -eq 1 ] && echo ' (incompleto)')" > "$PASTA/ultima-vez"
exit 0
