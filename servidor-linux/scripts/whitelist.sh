#!/bin/sh
# Whitelist do Survival Plus: so entra no mundo quem estiver na lista.
#
#   whitelist.sh                        mostra quem esta na lista
#   whitelist.sh add Nick [Nick ...]    libera (o jogador precisa ter clicado em Jogar no launcher uma vez antes;
#                                       conta original que esta em contas-mojang.txt nao precisa)
#   whitelist.sh remove Nick [Nick ...] tira (com o mundo aberto, quem estiver online e expulso na hora)
#
# Do PC, pelo PowerShell (rede de casa ou Tailscale ligado):
#   ssh nilvs@100.96.77.4 "~/survival/scripts/whitelist.sh add Nick"
#
# add grava o UUID exato no whitelist.json e, com o mundo aberto, manda o servidor reler a lista. O comando
# "whitelist add" do jogo nao serve: com "Fulano" e "fulano" registrados, ele pode liberar o personagem errado.
# remove usa o console com o mundo aberto (expulsa na hora) ou edita o arquivo com ele fechado.
# O nick e conferido no servidor de sessao: so passa quem ja entrou pelo launcher, e com a grafia exata (o UUID
# do jogador depende das maiusculas).
set -u
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
LISTA="$RAIZ/servidor/whitelist.json"
LOGMC="$RAIZ/servidor/logs/latest.log"
SESSAO=http://127.0.0.1:25585

rodando() { screen -list 2>/dev/null | grep -q '\.survival[[:space:]]'; }
console() { screen -S survival -p 0 -X stuff "$1^M"; }
uso() { sed -n '4,7p' "$0" | sed 's/^# //'; exit 2; }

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
# A mesma pessoa pode ter registrado "Fulano" e "fulano": vale a grafia pedida; sem ela, a primeira.
perfil() {
  curl -s -m 5 -H 'Content-Type: application/json' -d "[\"$1\"]" "$SESSAO/api/profiles/minecraft" | python3 -c '
import json, sys
l = json.load(sys.stdin)
if l:
    p = next((p for p in l if p["name"] == sys.argv[1]), l[0])
    i = p["id"]
    print(p["name"], f"{i[:8]}-{i[8:12]}-{i[12:16]}-{i[16:20]}-{i[20:]}")' "$1"
}

# O mesmo para a conta original que ainda nao entrou: o UUID sai do nick, com a grafia de contas-mojang.txt (e o que
# o servidor de sessao da a ela). Vazio se o nick nao esta la.
perfil_original() {
  python3 - "$RAIZ/sessao/dados/contas-mojang.txt" "$1" <<'EOF'
import hashlib, sys, uuid
try:
    linhas = [l.strip() for l in open(sys.argv[1], encoding='utf-8')]
except OSError:
    linhas = []
nome = next((l for l in linhas if l.lower() == sys.argv[2].lower()), None)
if nome:
    print(nome, uuid.UUID(bytes=hashlib.md5(f'OfflinePlayer:{nome}'.encode()).digest(), version=3))
EOF
}

# Edita o whitelist.json.  editar <add|remove> <nome> [uuid]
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
    if any(e['uuid'] == sys.argv[4] for e in lista):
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

# Faz o servidor aberto reler o whitelist.json (espera a confirmacao ate 10 s).  recarregar <nome>
recarregar() {
  ANTES=$(wc -l < "$LOGMC" 2>/dev/null || echo 0)
  console "whitelist reload"
  i=0
  while [ "$i" -lt 20 ]; do
    tail -n +"$((ANTES + 1))" "$LOGMC" 2>/dev/null | grep -q "Reloaded the whitelist" && return 0
    i=$((i + 1))
    sleep 0.5
  done
  echo "$1: gravado na lista, mas o servidor nao confirmou em 10 s (se ele nao entrar, rode de novo)"
  return 1
}

# Manda "whitelist remove <nome>" ao console e traduz a resposta do servidor (espera ate 10 s).
tirar_pelo_console() {
  ANTES=$(wc -l < "$LOGMC" 2>/dev/null || echo 0)
  console "whitelist remove $1"
  i=0
  while [ "$i" -lt 20 ]; do
    R=$(tail -n +"$((ANTES + 1))" "$LOGMC" 2>/dev/null | grep -oE "Removed .* from the whitelist|Player is not whitelisted|That player does not exist" | head -1)
    case "$R" in
      Removed*) echo "$1: removido"; return 0 ;;
      "Player is not whitelisted") echo "$1: nao estava na whitelist"; return 0 ;;
      "That player does not exist") echo "$1: o servidor nao achou esse jogador"; return 1 ;;
    esac
    i=$((i + 1))
    sleep 0.5
  done
  echo "$1: comando enviado, mas o servidor nao respondeu em 10 s (confira com: whitelist.sh)"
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
    [ -n "$P" ] || P=$(perfil_original "$NICK")
    if [ -z "$P" ]; then
      echo "$NICK: ainda nao entrou pelo launcher. Peca para ele clicar em Jogar uma vez e tente de novo."
      FALHAS=$((FALHAS + 1))
      continue
    fi
    NOME="${P% *}"
    UUID="${P#* }"
  fi
  if [ "$ACAO" = add ]; then
    editar add "$NOME" "$UUID" && { ! rodando || recarregar "$NOME"; } || FALHAS=$((FALHAS + 1))
  elif rodando; then
    tirar_pelo_console "$NOME" || FALHAS=$((FALHAS + 1))
  else
    editar remove "$NOME" || FALHAS=$((FALHAS + 1))
  fi
done
[ "$FALHAS" -eq 0 ]
