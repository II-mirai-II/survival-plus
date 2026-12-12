#!/bin/sh
# A cada 30 s (survival-vigia.timer): Minecraft rodando -> CPU normal; parado por 2 checagens -> CPU em economia.
CONTA=/run/survival-vigia.falhas
DIR="$(cd "$(dirname "$0")" && pwd)"
if pgrep -u nilvs -f 'neoforge/.*/unix_args.txt' >/dev/null; then
  rm -f "$CONTA"
  "$DIR/cpu.sh" schedutil
else
  N=$(( $(cat "$CONTA" 2>/dev/null || echo 0) + 1 ))
  echo "$N" > "$CONTA"
  [ "$N" -ge 2 ] && "$DIR/cpu.sh" powersave
fi
exit 0
