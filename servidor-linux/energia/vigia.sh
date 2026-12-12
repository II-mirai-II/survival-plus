#!/bin/sh
# A cada 30 s (survival-vigia.timer):
#  - Minecraft rodando -> CPU normal; parado por 2 checagens -> CPU em economia.
#  - Pre-geracao do Chunky so com o servidor vazio: pausa quando alguem entra e continua quando todos saem
#    (gerar terreno com gente jogando causa lag). Sem tarefa pendente do Chunky, nao manda nada.
CONTA=/run/survival-vigia.falhas
PREGEN=/run/survival-pregen.pausada
DIR="$(cd "$(dirname "$0")" && pwd)"
SERVIDOR="$DIR/../servidor"
if pgrep -u nilvs -f 'neoforge/.*/unix_args.txt' >/dev/null; then
  rm -f "$CONTA"
  "$DIR/cpu.sh" schedutil
  if grep -qs '^cancelled=false' "$SERVIDOR"/config/chunky/tasks/*/*.properties; then
    ONLINE=$(python3 "$DIR/../scripts/status.py" --online 2>/dev/null) || exit 0
    if [ "$ONLINE" -gt 0 ] && [ ! -f "$PREGEN" ]; then
      runuser -u nilvs -- screen -S survival -p 0 -X stuff 'chunky pause^M' && touch "$PREGEN"
      logger -t survival-energia "pre-geracao pausada: $ONLINE jogador(es) online"
    elif [ "$ONLINE" -eq 0 ] && [ -f "$PREGEN" ]; then
      runuser -u nilvs -- screen -S survival -p 0 -X stuff 'chunky continue^M' && rm -f "$PREGEN"
      logger -t survival-energia "pre-geracao retomada: servidor vazio"
    fi
  fi
else
  rm -f "$PREGEN"  # o Chunky retoma sozinho na proxima abertura (continueOnRestart)
  N=$(( $(cat "$CONTA" 2>/dev/null || echo 0) + 1 ))
  echo "$N" > "$CONTA"
  [ "$N" -ge 2 ] && "$DIR/cpu.sh" powersave
fi
exit 0
