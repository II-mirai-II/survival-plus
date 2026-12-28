#!/bin/sh
# 5 min antes de cada fechamento (horarios.conf): avisa os jogadores, fecha o mundo e entra em economia de energia.
# Se existir o arquivo SUSPENDER nesta pasta, suspende a maquina em RAM e agenda o despertar
# para 3 minutos antes da proxima abertura (o Wake-on-LAN tambem acorda a maquina antes disso).
DIR="$(cd "$(dirname "$0")" && pwd)"
# Disparo do timer (--agendado) so fecha se houver fechamento nos proximos 15 min: recriar os timers
# pode disparar um evento que ja passou, e sem esta checagem o mundo fecharia com gente jogando.
if [ "${1:-}" = "--agendado" ] && ! python3 "$DIR/horario.py" fecha-em-breve 15; then
  logger -t survival-energia "fechamento agendado ignorado: nenhum fechamento nos proximos 15 min"
  exit 0
fi
say() { runuser -u nilvs -- screen -S survival -p 0 -X stuff "say $1^M" 2>/dev/null || true; }

VOLTA="$(python3 "$DIR/horario.py" proxima-abertura)"
VOLTA_TS="${VOLTA%% *}"
VOLTA_TXT="${VOLTA#* }"

if runuser -u nilvs -- screen -list | grep -q '\.survival[[:space:]]'; then
  say "O servidor fecha em 5 minutos e volta ${VOLTA_TXT}."
  sleep 240
  say "O servidor fecha em 1 minuto. Salvando o mundo..."
  sleep 60
  systemctl stop survival-minecraft.service
  # Backup do dia com o mundo ja fechado (nada mudando): o mais confiavel de todos.
  runuser -u nilvs -- "$DIR/../scripts/backup.sh" --fechamento || true
fi

"$DIR/cpu.sh" powersave
logger -t survival-energia "mundo fechado, CPU em powersave; volta ${VOLTA_TXT}"
# Canal de status do Discord antes de dormir (o vigia nao roda com a maquina suspensa). No limite de
# renomeacoes do Discord, espera ate 2 min.
if [ -f "$DIR/../MANUTENCAO" ]; then ESTADO=manutencao; else ESTADO=offline; fi
timeout 150 python3 "$DIR/../scripts/discord-status.py" "$ESTADO" --esperar 120 >/dev/null 2>&1 || true

# Mapa do horizonte pedido (scripts/horizonte.sh --pedir): e a hora, com o mundo fechado e o backup feito. Ele mesmo para
# antes da proxima abertura, e o vigia devolve a velocidade normal ao processador enquanto ele roda.
if [ -f "$DIR/../horizonte/PENDENTE" ]; then
  runuser -u nilvs -- "$DIR/../scripts/horizonte.sh" || true
  "$DIR/cpu.sh" powersave
fi

if [ -f "$DIR/SUSPENDER" ] && [ -n "$VOLTA_TS" ]; then
  WAKE=$((VOLTA_TS - 180))
  # So suspende se a proxima abertura estiver a mais de 10 minutos.
  if [ "$WAKE" -gt "$(($(date +%s) + 600))" ]; then
    /usr/sbin/ethtool -s enp8s0 wol g 2>/dev/null || true
    rtcwake -m no -t "$WAKE"
    logger -t survival-energia "suspendendo; despertar agendado para $(date -d @"$WAKE")"
    systemctl suspend
  fi
fi
