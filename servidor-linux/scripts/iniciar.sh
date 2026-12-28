#!/bin/sh
# Survival Plus: roda o servidor em loop dentro do screen "survival" (quem chama e o survival-minecraft.service).
# Antes de cada abertura sincroniza o pack com o GitHub (atualizar-pack.sh --sem-reiniciar): servidor e
# launchers ficam sempre na mesma versao.
# Se o servidor cair (ou alguem digitar "stop" no console), volta em 10 s.
# Para desligar de verdade: ~/survival/scripts/parar.sh  (ou: sudo systemctl stop survival-minecraft)
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SERVIDOR="$RAIZ/servidor"
JAVA=/usr/lib/jvm/java-21-openjdk-amd64/bin/java
cd "$SERVIDOR" || exit 1
# Mapa do horizonte sendo feito (scripts/horizonte.sh): ele guarda o que ja fez e sai antes de o mundo abrir.
"$RAIZ/scripts/horizonte.sh" --dar-lugar
while true; do
  "$RAIZ/scripts/atualizar-pack.sh" --sem-reiniciar || echo ">>> Pack nao sincronizado; abrindo com os arquivos atuais."
  NEO="$(cat .neoforge-instalado 2>/dev/null)"
  if [ -z "$NEO" ] || [ ! -f "libraries/net/neoforged/neoforge/$NEO/unix_args.txt" ]; then
    echo ">>> NeoForge nao instalado (veja ~/survival/LEIA-ME.txt). Nova tentativa em 60 s."
    sleep 60
    continue
  fi
  "$JAVA" @user_jvm_args.txt @"libraries/net/neoforged/neoforge/$NEO/unix_args.txt" nogui
  if [ -f .parar ]; then
    rm -f .parar
    break
  fi
  echo ">>> Servidor encerrado. Reiniciando em 10 s (Ctrl+C cancela)..."
  sleep 10
done
