#!/bin/sh
# Abre o console do Minecraft.  Ctrl+A e depois D sai SEM desligar o servidor.
# (Nao use Ctrl+C dentro do console: isso derruba o servidor.)
if ! screen -list | grep -q '\.survival[[:space:]]'; then
  echo "O servidor nao esta rodando. Ligar: sudo systemctl start survival-minecraft"
  exit 1
fi
exec screen -r survival
