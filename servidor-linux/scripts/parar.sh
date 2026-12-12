#!/bin/sh
# Desliga o servidor salvando o mundo: manda "stop" para o console do screen "survival" e espera fechar.
# (O survival-minecraft.service usa este script no "systemctl stop".)
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
if ! screen -list | grep -q '\.survival[[:space:]]'; then
  echo "O servidor nao esta rodando."
  exit 0
fi
touch "$RAIZ/servidor/.parar"
# Uma pre-geracao do Chunky em andamento prende chunks e o "stop" fica salvando para sempre:
# pausa antes (o progresso fica salvo e continua sozinho na proxima abertura).
screen -S survival -p 0 -X stuff 'chunky pause^M'
sleep 5
screen -S survival -p 0 -X stuff 'stop^M'
echo "Aguardando o servidor salvar e fechar..."
while screen -list | grep -q '\.survival[[:space:]]'; do sleep 1; done
echo "Servidor desligado."
