#!/usr/bin/env python3
"""Nome de um canal do Discord conforme o estado do servidor, pelo bot do Simple Discord Link.

  discord-status.py online | offline | manutencao [--esperar SEG]   aplica o nome do estado
  discord-status.py ver                                              nome atual do canal e o último aplicado
  discord-status.py canais                                           ids e nomes dos canais que o bot vê

Quem chama: energia/vigia.sh (a cada 30 s: mundo respondendo = online; fechado há 1 min = offline;
~/survival/MANUTENCAO = manutencao) e energia/noite.sh (offline antes de suspender a máquina).

Configuração em ~/survival/discord-status.env (só no servidor, chmod 600; sem ele o script não faz nada):
  TOKEN=<token do bot do Simple Discord Link>
  CANAL=<id do canal>
  ONLINE=💚・online
  OFFLINE=🔴・offline
  MANUTENCAO=🛠️・manutenção
O bot precisa da permissão "Gerenciar canal" nesse canal. O Discord deixa renomear um canal 2 vezes a cada
10 minutos: o script só chama a API quando o estado muda (o último aplicado fica em
~/survival/.discord-status.json) e, no limite, deixa para a próxima chamada do vigia.
"""
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = os.path.join(RAIZ, 'discord-status.env')
REGISTRO = os.path.join(RAIZ, '.discord-status.json')
API = 'https://discord.com/api/v10'
PADRAO = {'online': '💚・online', 'offline': '🔴・offline', 'manutencao': '🛠️・manutenção'}
JANELA, MAXIMO = 600, 2  # renomeações por canal: 2 a cada 10 min


def log(msg):
    print(msg)
    subprocess.run(['logger', '-t', 'survival-discord', '--', msg], check=False)


def ler_env():
    cfg = {}
    with open(ENV, encoding='utf-8') as f:
        for linha in f:
            linha = linha.strip()
            if linha and not linha.startswith('#') and '=' in linha:
                k, v = linha.split('=', 1)
                cfg[k.strip()] = v.strip().strip('"').strip("'")
    return cfg


def ler_registro():
    try:
        with open(REGISTRO, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def gravar_registro(reg):
    tmp = REGISTRO + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(reg, f, ensure_ascii=False)
    if getattr(os, 'geteuid', lambda: -1)() == 0:  # o vigia roda como root: o arquivo continua do dono da pasta
        st = os.stat(RAIZ)
        os.chown(tmp, st.st_uid, st.st_gid)
    os.replace(tmp, REGISTRO)


def formulario(corpo, arquivo):
    """Mensagem com anexo: o JSON e o arquivo (nome, bytes) no formato de formulário que o Discord espera."""
    nome, dados = arquivo
    marca = 'mirai-' + os.urandom(16).hex()
    partes = (
        f'--{marca}\r\nContent-Disposition: form-data; name="payload_json"\r\nContent-Type: application/json\r\n\r\n'
        f'{json.dumps(corpo)}\r\n--{marca}\r\nContent-Disposition: form-data; name="files[0]"; filename="{nome}"\r\n'
        'Content-Type: application/octet-stream\r\n\r\n'
    ).encode('utf-8')
    return partes + dados + f'\r\n--{marca}--\r\n'.encode('ascii'), f'multipart/form-data; boundary={marca}'


def api(metodo, caminho, token, corpo=None, arquivo=None):
    dados = json.dumps(corpo).encode('utf-8') if corpo is not None else None
    tipo = 'application/json'
    if arquivo:
        dados, tipo = formulario(corpo, arquivo)
    req = urllib.request.Request(
        API + caminho,
        method=metodo,
        data=dados,
        headers={
            'Authorization': f'Bot {token}',
            'User-Agent': 'DiscordBot (https://localhost, 1.0)',
            'Content-Type': tipo,
            'X-Audit-Log-Reason': 'Estado do servidor Minecraft',
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=120 if arquivo else 15) as r:
            return r.status, json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        bruto = e.read()
        try:
            return e.code, json.loads(bruto)
        except ValueError:
            return e.code, {'message': bruto[:200].decode('utf-8', 'replace')}
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        return 0, {'message': str(e)}


def aplicar(cfg, estado, esperar):
    token, canal = cfg.get('TOKEN', ''), cfg.get('CANAL', '')
    if not token or not canal:
        log('discord-status.env sem TOKEN ou CANAL: nada feito')
        return 1
    nome = cfg.get(estado.upper(), PADRAO[estado])
    reg = ler_registro()
    if reg.get('aplicado') == nome and reg.get('canal') == canal:
        return 0
    fim = time.time() + esperar
    while True:
        agora = time.time()
        feitas = [t for t in reg.get('renomeacoes', []) if agora - t < JANELA]
        espera = max(reg.get('tentar_apos', 0) - agora, feitas[0] + JANELA - agora if len(feitas) >= MAXIMO else 0)
        if espera > 0:
            if agora + espera > fim:
                reg['pendente'] = estado
                gravar_registro(reg)
                return 0  # a próxima chamada do vigia tenta de novo
            time.sleep(espera)
            continue
        codigo, dados = api('GET', f'/channels/{canal}', token)
        if codigo == 200 and dados.get('name') == nome:
            reg.update(aplicado=nome, canal=canal, pendente=None)
            gravar_registro(reg)
            return 0
        if codigo == 200:
            codigo, dados = api('PATCH', f'/channels/{canal}', token, {'name': nome})
        if codigo == 200:
            feitas.append(time.time())
            reg.update(aplicado=nome, canal=canal, pendente=None, renomeacoes=feitas, tentar_apos=0)
            gravar_registro(reg)
            log(f'canal renomeado: {dados.get("name", nome)} ({estado})')
            return 0
        if codigo == 429:
            reg['tentar_apos'] = time.time() + float(dados.get('retry_after', 60)) + 1
            continue
        # 401 token errado, 403 sem "Gerenciar canal", 404 canal errado, 0 sem internet: tenta de novo em 10 min
        # (o vigia chama a cada 30 s e o log ficaria cheio)
        reg.update(tentar_apos=time.time() + (600 if codigo else 60), pendente=estado)
        gravar_registro(reg)
        motivo = {401: 'token recusado', 403: 'o bot não tem "Gerenciar canal" nesse canal', 404: 'canal não encontrado'}
        log(f'não renomeei para {nome}: HTTP {codigo} {motivo.get(codigo, dados.get("message", ""))}')
        return 1


def main():
    args = sys.argv[1:]
    if not args or args[0] not in ('online', 'offline', 'manutencao', 'ver', 'canais'):
        sys.exit(__doc__)
    if not os.path.exists(ENV):
        return 0  # ainda não configurado
    cfg = ler_env()
    if args[0] == 'ver':
        codigo, dados = api('GET', f'/channels/{cfg.get("CANAL", "0")}', cfg.get('TOKEN', ''))
        print('canal:', dados.get('name') if codigo == 200 else f'HTTP {codigo} {dados.get("message", "")}')
        reg = ler_registro()
        print('último aplicado:', reg.get('aplicado'), '| pendente:', reg.get('pendente'))
        return 0
    if args[0] == 'canais':
        codigo, guildas = api('GET', '/users/@me/guilds', cfg.get('TOKEN', ''))
        if codigo != 200:
            sys.exit(f'HTTP {codigo} {guildas.get("message", "")}')
        for g in guildas:
            _, canais = api('GET', f'/guilds/{g["id"]}/channels', cfg['TOKEN'])
            for c in sorted(canais if isinstance(canais, list) else [], key=lambda c: c.get('position', 0)):
                if c.get('type') in (0, 2, 5):  # texto, voz, anúncios
                    print(f'{g["name"]} | {c["id"]} | {c["name"]}')
        return 0
    esperar = int(args[args.index('--esperar') + 1]) if '--esperar' in args else 0
    return aplicar(cfg, args[0], esperar)


if __name__ == '__main__':
    sys.exit(main())
