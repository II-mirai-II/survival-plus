#!/bin/sh
# A cada 30 s (survival-vigia.timer):
#  - Minecraft rodando -> CPU normal; parado por 2 checagens -> CPU em economia.
#  - Mundo novo (a pasta servidor/world foi apagada e o servidor criou outra): aplica as regras do grupo e
#    comeca a pre-geracao em volta do spawn, uma vez so (marca world/.survival-preparado).
#  - Pre-geracao do Chunky so com o servidor vazio: pausa quando alguem entra e continua quando todos saem
#    (gerar terreno com gente jogando causa lag). Sem tarefa pendente do Chunky, nao manda nada.
#  - Canal de status do Discord (scripts/discord-status.py): mundo respondendo = online; fechado ha 2 checagens
#    = offline; ~/survival/MANUTENCAO = manutencao. So chama o Discord quando o estado muda.
CONTA=/run/survival-vigia.falhas
PREGEN=/run/survival-pregen.pausada
DIR="$(cd "$(dirname "$0")" && pwd)"
SERVIDOR="$DIR/../servidor"
MUNDO="$SERVIDOR/world"
console() { runuser -u nilvs -- screen -S survival -p 0 -X stuff "$1^M"; }
discord() { timeout 25 python3 "$DIR/../scripts/discord-status.py" "$1" >/dev/null 2>&1 || true; }
if pgrep -u nilvs -f 'neoforge/.*/unix_args.txt' >/dev/null; then
  rm -f "$CONTA"
  "$DIR/cpu.sh" schedutil
  # Sem resposta ao ping, o servidor ainda esta abrindo: nada a fazer agora.
  ONLINE=$(python3 "$DIR/../scripts/status.py" --online 2>/dev/null) || exit 0
  discord online
  if [ -f "$MUNDO/level.dat" ] && [ ! -f "$MUNDO/.survival-preparado" ]; then
    for c in 'gamerule playersSleepingPercentage 25' 'chunky world minecraft:overworld' 'chunky shape square' \
      'chunky spawn' 'chunky radius 2000' 'chunky start'; do
      console "$c"
      sleep 1
    done
    runuser -u nilvs -- touch "$MUNDO/.survival-preparado"
    logger -t survival-energia "mundo novo: metade dormindo pula a noite; pre-geracao de raio 2000 em volta do spawn"
    exit 0
  fi
  if grep -qs '^cancelled=false' "$SERVIDOR"/config/chunky/tasks/*/*.properties; then
    if [ "$ONLINE" -gt 0 ] && [ ! -f "$PREGEN" ]; then
      console 'chunky pause' && touch "$PREGEN"
      logger -t survival-energia "pre-geracao pausada: $ONLINE jogador(es) online"
    elif [ "$ONLINE" -eq 0 ] && [ -f "$PREGEN" ]; then
      console 'chunky continue' && rm -f "$PREGEN"
      logger -t survival-energia "pre-geracao retomada: servidor vazio"
    fi
  fi
else
  rm -f "$PREGEN"  # o Chunky retoma sozinho na proxima abertura (continueOnRestart)
  N=$(( $(cat "$CONTA" 2>/dev/null || echo 0) + 1 ))
  echo "$N" > "$CONTA"
  if [ -f "$DIR/../MANUTENCAO" ]; then
    discord manutencao
  elif [ "$N" -ge 2 ]; then
    discord offline
  fi
  [ "$N" -ge 2 ] && "$DIR/cpu.sh" powersave
fi
exit 0
