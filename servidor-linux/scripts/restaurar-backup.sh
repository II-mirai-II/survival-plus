#!/bin/sh
# Volta o MUNDO para um backup de ~/survival/backups (feito pelo scripts/backup.sh).
#
#   restaurar-backup.sh                       lista os backups
#   restaurar-backup.sh <backup>              mostra o que vai acontecer
#   restaurar-backup.sh <backup> --sim        restaura: fecha o servidor, troca o mundo e abre de novo
#
# O mundo atual NAO e apagado: vira servidor/world.antes-<data-hora> (apague a mao quando nao precisar mais).
# So o world/ volta; listas (ops, whitelist, bans), configs e dados da sessao ficam como estao. Para trazer um deles,
# copie a mao de ~/survival/backups/<backup>/servidor/ ou /sessao/ com o servidor fechado.
# Voltar so um pedaco do mapa (estrago de griefing num lugar so) tambem e possivel: com o servidor fechado, copie
# de ~/survival/backups/<backup>/servidor/world/region/ apenas os arquivos r.X.Z.mca da area (cada um = 512x512 blocos;
# X = floor(x/512), Z = floor(z/512)). Mundo do Nether: world/DIM-1/region; End: world/DIM1/region.
set -eu
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SERVIDOR="$RAIZ/servidor"
DESTINO="$RAIZ/backups"
rodando() { screen -list 2>/dev/null | grep -q '\.survival[[:space:]]'; }

if [ $# -eq 0 ]; then
  "$RAIZ/scripts/backup.sh" --listar
  echo
  echo "Para restaurar: $0 <backup> --sim"
  exit 0
fi

NOME="${1%/}"
NOME="${NOME##*/}"
FOTO="$DESTINO/$NOME"
[ -d "$FOTO/servidor/world" ] || { echo "Backup nao encontrado: $NOME (veja a lista com: $0)"; exit 1; }
ANTIGO="world.antes-$(date +%Y-%m-%d_%H%M)"

echo "Backup:      $NOME"
echo "Mundo atual: vira servidor/$ANTIGO"
rodando && echo "Servidor:    aberto agora; vai fechar (avisa no chat) e abrir de novo com o mundo do backup"
if [ "${2:-}" != "--sim" ]; then
  echo
  echo "Nada foi feito. Para restaurar de verdade: $0 $NOME --sim"
  exit 0
fi

ESTAVA_ABERTO=0
if rodando; then
  ESTAVA_ABERTO=1
  screen -S survival -p 0 -X stuff "say O mundo vai voltar para um backup. O servidor fecha em 30 segundos.^M"
  sleep 30
  sudo -n systemctl stop survival-minecraft
fi

cd "$SERVIDOR"
mv world "$ANTIGO"
cp -a "$FOTO/servidor/world" world
# O mapa do horizonte nao vai no backup: o mundo restaurado segue com o de agora (um arquivo por dimensao), e o mod acerta
# cada pedaco quando alguem passa por la.
(cd "$ANTIGO" && find . -name 'DistantHorizons.sqlite*' -type f) | while read -r mapa; do
  mkdir -p "world/$(dirname "$mapa")"
  cp -a "$ANTIGO/$mapa" "world/$mapa"
done
logger -t survival-backup "mundo restaurado do backup $NOME (o anterior ficou em servidor/$ANTIGO)"
echo "Mundo restaurado. O anterior ficou em servidor/$ANTIGO."

if [ "$ESTAVA_ABERTO" -eq 1 ]; then
  sudo -n systemctl start survival-minecraft
  echo "Servidor aberto de novo."
fi
