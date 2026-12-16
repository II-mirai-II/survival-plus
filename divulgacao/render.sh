#!/bin/sh
# Gera os três banners (1920x800) em português e em inglês a partir de banners.html, com o Edge sem janela.
#   banner-<n>-<nome>.png     português
#   banner-<n>-<nome>-en.png  inglês
# Uso (Git Bash): sh render.sh [pasta-de-saida]   (padrão: a pasta deste script)
# O msedge.exe volta antes de terminar: o script espera cada PNG aparecer antes de gerar o próximo.
DIR="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
OUT="${1:-$DIR}"
PERFIL="$(cd "${TEMP:-/tmp}" && pwd -W 2>/dev/null || pwd)/survival-banners-edge"
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
n_perfil=0
for lang in pt en; do
  v=0
  for nome in banner-1-entardecer banner-2-engrenagens banner-3-espaco; do
    v=$((v + 1))
    n_perfil=$((n_perfil + 1))
    arquivo="$nome.png"
    [ "$lang" = en ] && arquivo="$nome-en.png"
    rm -f "$OUT/$arquivo"
    "$EDGE" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
      --window-size=1920,800 --virtual-time-budget=15000 --user-data-dir="$PERFIL-$n_perfil" \
      --screenshot="$OUT/$arquivo" "file:///$DIR/banners.html?v=$v&lang=$lang" 2>/dev/null
    n=0
    while [ ! -s "$OUT/$arquivo" ] && [ $n -lt 60 ]; do sleep 1; n=$((n + 1)); done
    sleep 1
    [ -s "$OUT/$arquivo" ] && echo "$arquivo" || echo "$arquivo FALHOU"
  done
done
