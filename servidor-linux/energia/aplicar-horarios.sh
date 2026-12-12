#!/bin/sh
# Recria os agendamentos a partir de horarios.conf.  Uso: sudo ~/survival/energia/aplicar-horarios.sh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
FECHA="$(python3 "$DIR/horario.py" oncalendar fecha 5)"
ABRE="$(python3 "$DIR/horario.py" oncalendar abre 0)"

cat > /etc/systemd/system/survival-noite.timer <<EOF
[Unit]
Description=Survival Plus - aviso 5 min antes e fechamento do mundo (horarios.conf)

[Timer]
$FECHA

[Install]
WantedBy=timers.target
EOF

cat > /etc/systemd/system/survival-dia.timer <<EOF
[Unit]
Description=Survival Plus - abre o mundo (horarios.conf)

[Timer]
$ABRE

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now survival-noite.timer survival-dia.timer >/dev/null
systemctl restart survival-noite.timer survival-dia.timer
echo "Agendamentos atualizados. Proximos eventos:"
python3 "$DIR/horario.py" agenda
