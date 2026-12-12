#!/bin/sh
# Hora de abrir (ou ao acordar da suspensao, inclusive por Wake-on-LAN): CPU de volta ao normal e mundo aberto.
# Ao acordar, a placa de rede cai e demora para voltar; quem sobe antes disso fica sem Discord
# a sessao inteira (o bot so tenta conectar uma vez). Por isso o mundo espera a internet.
DIR="$(cd "$(dirname "$0")" && pwd)"
# Disparo do timer (--agendado) so abre dentro do horario: recriar os timers (aplicar-horarios.sh)
# pode disparar um evento que ja passou, e sem esta checagem o mundo abriria fora de hora.
if [ "${1:-}" = "--agendado" ] && ! python3 "$DIR/horario.py" aberto 2; then
  logger -t survival-energia "abertura agendada ignorada: fora do horario"
  exit 0
fi
"$DIR/cpu.sh" schedutil
# Algumas placas Realtek esquecem o Wake-on-LAN depois de suspender: arma de novo.
/usr/sbin/ethtool -s enp8s0 wol g 2>/dev/null || true
# Manutencao: a maquina segue o horario, mas o mundo fica fechado ate apagarem ~/survival/MANUTENCAO.
# (O survival-minecraft.service tambem se recusa a abrir com esse arquivo: no boot, ao acordar, a mao.)
if [ -f "$DIR/../MANUTENCAO" ]; then
  systemctl start survival-sessao.service
  logger -t survival-energia "manutencao: o mundo continua fechado (rm ~/survival/MANUTENCAO para reabrir)"
  exit 0
fi

espera_internet() {
  sleep 5
  i=0
  while [ "$i" -lt 24 ]; do
    /usr/bin/curl -s -m 5 -o /dev/null https://discord.com/api/v10/gateway && return 0
    sleep 5
    i=$((i + 1))
  done
  return 1
}

if ! systemctl is-active --quiet survival-minecraft.service; then
  if espera_internet; then
    logger -t survival-energia "internet ok"
  else
    # Sem internet o mundo abre mesmo assim: LAN e Tailscale ainda podem funcionar.
    logger -t survival-energia "AVISO: sem internet depois de 2 min; abrindo o mundo sem Discord"
  fi
fi
systemctl start survival-sessao.service survival-minecraft.service
logger -t survival-energia "CPU em schedutil, mundo aberto"
