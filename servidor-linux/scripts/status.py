#!/usr/bin/env python3
"""Consulta o servidor Minecraft pela "Server List Ping" (o mesmo que a lista de servidores do jogo faz).

  status.py                 resumo legivel (versao, pack, jogadores online)
  status.py --online        so o numero de jogadores online (sai com 1 se o servidor nao responder)
  status.py --json          resposta completa em JSON
  status.py HOST [PORTA]    outro servidor (padrao 127.0.0.1 25565)
"""
import json
import socket
import struct
import sys


def varint(n):
    out = b''
    while True:
        b = n & 0x7F
        n >>= 7
        out += bytes([b | (0x80 if n else 0)])
        if not n:
            return out


def read_varint(sock):
    n = shift = 0
    while True:
        b = sock.recv(1)
        if not b:
            raise ConnectionError('conexao fechada')
        n |= (b[0] & 0x7F) << shift
        if not b[0] & 0x80:
            return n
        shift += 7


def ping(host='127.0.0.1', port=25565, timeout=5):
    with socket.create_connection((host, port), timeout=timeout) as s:
        h = host.encode()
        hs = varint(0) + varint(767) + varint(len(h)) + h + struct.pack('>H', port) + varint(1)
        s.sendall(varint(len(hs)) + hs + varint(1) + varint(0))
        read_varint(s)  # tamanho do pacote
        read_varint(s)  # id do pacote
        size = read_varint(s)
        data = b''
        while len(data) < size:
            chunk = s.recv(size - len(data))
            if not chunk:
                break
            data += chunk
        return json.loads(data.decode('utf-8'))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    host = args[0] if args else '127.0.0.1'
    port = int(args[1]) if len(args) > 1 else 25565
    try:
        st = ping(host, port)
    except (OSError, ValueError) as e:
        if '--online' not in sys.argv:
            print(f'Servidor {host}:{port} nao respondeu ({e}).')
        sys.exit(1)
    if '--json' in sys.argv:
        print(json.dumps(st, ensure_ascii=False, indent=2))
    elif '--online' in sys.argv:
        print(st.get('players', {}).get('online', 0))
    else:
        p = st.get('players', {})
        nomes = ', '.join(x.get('name', '?') for x in p.get('sample', []) or [])
        bcc = st.get('bcc') or st.get('betterCompatibilityChecker') or {}
        mods = len((st.get('modinfo') or {}).get('modList', []) or (st.get('forgeData') or {}).get('mods', []) or [])
        print(f"Versao: {st.get('version', {}).get('name')}  (protocolo {st.get('version', {}).get('protocol')})")
        if bcc:
            print(f"Pack (BCC): {bcc.get('name') or bcc.get('projectName')} {bcc.get('version')}")
        if mods:
            print(f'Mods anunciados: {mods}')
        print(f"Jogadores: {p.get('online', 0)}/{p.get('max', 0)}" + (f'  ({nomes})' if nomes else ''))


if __name__ == '__main__':
    main()
