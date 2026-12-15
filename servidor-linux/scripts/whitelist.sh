#!/bin/sh
# Whitelist do Survival Plus: so entra no mundo quem estiver na lista.
#
#   whitelist.sh                        mostra quem esta na lista
#   whitelist.sh add Nick [Nick ...]    libera (o jogador precisa ter clicado em Jogar no launcher uma vez antes)
#   whitelist.sh remove Nick [Nick ...] tira (com o mundo aberto, quem estiver online e expulso na hora)
#
# Do PC, pelo PowerShell (rede de casa ou Tailscale ligado):
#   ssh nilvs@100.96.77.4 "~/survival/scripts/whitelist.sh add Nick"
#
# Mundo aberto: manda o comando para o console e mostra a resposta. Mundo fechado: edita o whitelist.json, que o
# servidor le ao abrir. O nick e conferido no servidor de sessao: so passa quem ja entrou pelo launcher, e com a
# grafia exata (o UUID do jogador depende das maiusculas).
set -u
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
LISTA="$RAIZ/servidor/whitelist.json"
LOGMC="$RAIZ/servidor/logs/latest.log"
SESSAO=http://127.0.0.1:25585

rodando() { screen -list 2>/dev/null | grep -q '\.survival[[:space:]]'; }
console() { screen -S survival -p 0 -X stuff "$1^M"; }
uso() { sed -n '4,6p' "$0" | sed 's/^# //'; exit 2; }

mostrar() {
  python3 - "$LISTA" <<'EOF'
import json, sys
try:
    lista = json.load(open(sys.argv[1]))
except FileNotFoundError:
    lista = []
print(f"{len(lista)} na whitelist:")
for e in sorted(lista, key=lambda e: e['name'].lower()):
    print('  ' + e['name'])
EOF
}

# "Nome UUID-com-tracos" do perfil registrado no servidor de sessao (vazio se o nick nunca entrou pelo launcher).
perfil() {
  curl -s -m 5 -H 'Content-Type: application/json' -d "[\"$1\"]" "$SESSAO/api/profiles/minecraft" | python3 -c '
import json, sys
l = json.load(sys.stdin)
if l:
    i = l[0]["id"]
    print(l[0]["name"], f"{i[:8]}-{i[8:12]}-{i[12:16]}-{i[16:20]}-{i[20:]}")'
}

# Edita o whitelist.json com o mundo fechado.  arquivo <add|remove> <nome> [uuid]
editar() {
  python3 - "$LISTA" "$@" <<'EOF'
import json, os, sys
arquivo, acao, nome = sys.argv[1:4]
try:
    lista = json.load(open(arquivo))
except FileNotFoundError:
    lista = []
ja = any(e['name'].lower() == nome.lower() for e in lista)
if acao == 'add':
    if ja:
        print(f"{nome}: ja estava na whitelist")
        sys.exit(0)
    lista.append({'uuid': sys.argv[4], 'name': nome})
    print(f"{nome}: liberado")
else:
    if not ja:
        print(f"{nome}: nao estava na whitelist")
        sys.exit(0)
    lista = [e for e in lista if e['name'].lower() != nome.lower()]
    print(f"{nome}: removido")
tmp = arquivo + '.tmp'
with open(tmp, 'w') as f:
    json.dump(lista, f, indent=2)
os.replace(tmp, arquivo)
EOF
}

# Manda "whitelist <acao> <nome>" ao console e traduz a resposta do servidor (espera ate 10 s).
pelo_console() {
  ANTES=$(wc -l < "$LOGMC" 2>/dev/null || echo 0)
  console "whitelist $1 $2"
  i=0
  while [ "$i" -lt 20 ]; do
    R=$(tail -n +"$((ANTES + 1))" "$LOGMC" 2>/dev/null | grep -oE "Added .* to the whitelist|Removed .* from the whitelist|Player is already whitelisted|Player is not whitelisted|That player does not exist" | head -1)
    case "$R" in
      Added*) echo "$2: liberado"; return 0 ;;
      Removed*) echo "$2: removido"; return 0 ;;
      "Player is already whitelisted") echo "$2: ja estava na whitelist"; return 0 ;;
      "Player is not whitelisted") echo "$2: nao estava na whitelist"; return 0 ;;
      "That player does not exist") echo "$2: o servidor nao achou esse jogador"; return 1 ;;
    esac
    i=$((i + 1))
    sleep 0.5
  done
  echo "$2: comando enviado, mas o servidor nao respondeu em 10 s (confira com: whitelist.sh)"
  return 1
}

[ $# -eq 0 ] && { mostrar; exit 0; }
ACAO="$1"
shift
case "$ACAO" in add | remove) ;; *) uso ;; esac
[ $# -gt 0 ] || uso

FALHAS=0
for NICK in "$@"; do
  # So letras, numeros e _ (3 a 16): o nick vai parar no console do servidor.
  if ! echo "$NICK" | grep -qE '^[A-Za-z0-9_]{3,16}$'; then
    echo "$NICK: nick invalido (3 a 16 letras, numeros ou _)"
    FALHAS=$((FALHAS + 1))
    continue
  fi
  NOME="$NICK"
  UUID=""
  if [ "$ACAO" = add ]; then
    P=$(perfil "$NICK")
    if [ -z "$P" ]; then
      echo "$NICK: ainda nao entrou pelo launcher. Peca para ele clicar em Jogar uma vez e tente de novo."
      FALHAS=$((FALHAS + 1))
      continue
    fi
    NOME="${P% *}"
    UUID="${P#* }"
  fi
  if rodando; then
    pelo_console "$ACAO" "$NOME" || FALHAS=$((FALHAS + 1))
  else
    editar "$ACAO" "$NOME" $UUID || FALHAS=$((FALHAS + 1))
  fi
done
[ "$FALHAS" -eq 0 ]
