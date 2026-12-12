#!/bin/sh
# Uso: cpu.sh schedutil | powersave   (economia de energia com o mundo fechado)
ALVO="$1"
ATUAL=$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor)
[ "$ATUAL" = "$ALVO" ] && exit 0
for g in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do echo "$ALVO" > "$g"; done
logger -t survival-energia "CPU: $ATUAL -> $ALVO"
