#!/usr/bin/env python3
"""Mensagens diretas do bot para o dono: jogadores para liberar e relatos de erro do jogo.

Liberar jogadores pelo celular: avisa o dono no Discord quando alguém quer entrar e não está na whitelist.

  discord-liberar.py          fica rodando (serviço survival-liberar)
  discord-liberar.py ver      avisos abertos e ignorados
  discord-liberar.py teste    manda um aviso de teste ao dono, que não mexe na whitelist

De onde vêm os nicks:
- do launcher (2.5.4 em diante): o Jogar pergunta ao servidor de sessão antes de abrir o jogo, e quem não está liberado
  vai para sessao/dados/pedidos-liberacao.txt;
- do latest.log: quem abriu o jogo e foi recusado pela whitelist ("You are not white-listed"), com launcher antigo;
- do latest.log: quem foi barrado antes da whitelist porque a conta não passou pelo servidor de sessão ("tried to join
  with an invalid session"). É o caso da conta original (Microsoft) em outro launcher, e aí o ✅ também põe o nick em
  sessao/dados/contas-mojang.txt: quem confirma a conta é a Mojang, então ninguém se passa por ele.

Como funciona: manda uma mensagem direta ao dono com ✅ e ❌ e olha as reações. ✅ roda o scripts/whitelist.sh add; ❌ para de avisar sobre aquele nick (um ✅
depois ainda libera). Só vale a reação da conta LIBERAR_DONO. Cada nick gera um aviso só, por mais que tente.

Nick já liberado com outras maiúsculas ("Destru" e "destru"): o aviso só explica. Para o jogo são dois
personagens, e liberar o segundo faria o jogador começar do zero.

Relatos de erro (launcher 2.7.0 em diante): quando o jogo de alguém fecha com erro, o launcher oferece mandar os registros.
O servidor de sessão guarda o .zip em sessao/dados/relatos/, e aqui ele vai anexado numa mensagem direta ao dono. Os
últimos 40 ficam no servidor.

Configuração em ~/survival/discord-status.env (a mesma do discord-status.py, com o mesmo bot):
  LIBERAR_DONO=<id da conta do Discord que libera>
  LIBERAR_CANAL=<id de um canal>     opcional: avisa nesse canal, marcando o dono, em vez da mensagem direta
Sem LIBERAR_DONO o script não faz nada. Histórico: journalctl -u survival-liberar
"""
import importlib.util
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from urllib.parse import quote

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGMC = os.path.join(RAIZ, 'servidor', 'logs', 'latest.log')
LISTA = os.path.join(RAIZ, 'servidor', 'whitelist.json')
WHITELIST = os.path.join(RAIZ, 'scripts', 'whitelist.sh')
REGISTRO = os.path.join(RAIZ, '.discord-liberar.json')
PEDIDOS = os.path.join(RAIZ, 'sessao', 'dados', 'pedidos-liberacao.txt')
CONTAS = os.path.join(RAIZ, 'sessao', 'dados', 'contas-mojang.txt')
RELATOS = os.path.join(RAIZ, 'sessao', 'dados', 'relatos')
PERFIS = 'http://127.0.0.1:25585/api/profiles/minecraft'
PEDIDO_TESTE = os.path.join(RAIZ, '.discord-liberar.teste')

_spec = importlib.util.spec_from_file_location('discord_status', os.path.join(RAIZ, 'scripts', 'discord-status.py'))
discord = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(discord)

SIM, NAO = '✅', '❌'
TESTE = '*teste*'     # no lugar do nick; o asterisco não existe em nick de verdade
PASSO = 5             # segundos entre as leituras do log
MAX_ABERTOS = 10      # avisos esperando resposta ao mesmo tempo: segura quem tentar com muitos nicks
MAX_FALHAS = 5        # tentativas de liberar antes de desistir
DIA = 86400
VALIDADE = {'aberto': 7 * DIA, 'ignorado': 30 * DIA, 'grafia': DIA, 'feito': 30 * DIA}  # depois disso, uma nova tentativa avisa de novo
ASSINATURA = 80       # bytes do começo do log que dizem se ele ainda é o mesmo (o servidor troca a cada abertura)

NICK = re.compile(r'[A-Za-z0-9_]{3,16}')
# Linhas inteiras e só da classe do login: um jogador não consegue imitar isto escrevendo no chat.
LOGIN = r'\[net\.minecraft\.server\.network\.ServerLoginPacketListenerImpl/\]: '
RECUSA = re.compile(
    r'^\[[^\]]+\] \[Server thread/INFO\] ' + LOGIN +
    r'Disconnecting ([A-Za-z0-9_]{3,16}) \(/[^)]*\): You are not white-listed on this server!\s*$'
)
SEM_SESSAO = re.compile(
    r'^\[[^\]]+\] \[User Authenticator #\d+/ERROR\] ' + LOGIN +
    r"Username '([A-Za-z0-9_]{3,16})' tried to join with an invalid session\s*$"
)


def log(msg):
    print(msg, flush=True)


def ler_json(caminho, padrao):
    try:
        with open(caminho, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return padrao


def liberados():
    return {e['name'] for e in ler_json(LISTA, [])}


def registrado(nick):
    """O nick já passou pelo servidor de sessão? Na dúvida, sim: o nick de quem usa o Mirai Launcher nunca vira conta original."""
    pedido = urllib.request.Request(PERFIS, json.dumps([nick]).encode(), {'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(pedido, timeout=5) as r:
            return bool(json.load(r))
    except (OSError, ValueError):
        return True


def aceitar_conta_original(nick):
    try:
        with open(CONTAS, encoding='utf-8') as f:
            texto = f.read()
    except FileNotFoundError:
        texto = ''
    if nick.lower() not in (linha.strip().lower() for linha in texto.splitlines()):
        with open(CONTAS, 'a', encoding='utf-8') as f:
            f.write(('' if not texto or texto.endswith('\n') else '\n') + nick + '\n')


def texto_do_aviso(nick, original):
    if original:
        return (f'🔑 `{nick}` tentou entrar por outro launcher, e o servidor não reconheceu a conta.\n'
                f'{SIM} é conta original (Microsoft): libera · {NAO} ignora\n'
                'Se ele usa o Mirai Launcher, não reaja: peça para ele abrir **Sessão**, escolher '
                '**Entrar numa sessão** e clicar em Jogar.')
    return f'🔑 `{nick}` quer entrar no servidor e não está na whitelist.\n{SIM} libera · {NAO} ignora'


MOTIVOS = {'game': 'faltou memória para o jogo', 'system': 'faltou memória no PC', 'driver': 'driver da placa de vídeo',
           'report': 'o próprio jogo anotou qual foi', 'unknown': 'o jogo não disse o motivo'}


def limpo(texto):
    """Texto de fora, sem o que o Discord formataria."""
    return re.sub(r'([\\*_~|>#\[\]])', r'\\\1', ' '.join(str(texto).replace('`', "'").split()))


def texto_do_relato(r):
    erro = ' '.join(str(r.get('detail', '')).replace('`', "'").split())
    linhas = [f'💥 O jogo de `{r["nick"]}` fechou com erro: {MOTIVOS.get(r.get("reason"), "motivo desconhecido")}.',
              f'> {limpo(r["message"])}' if r.get('message') else '-# Não disse o que estava fazendo.']
    if erro:
        linhas.append(f'`{erro}`')
    if r.get('suspect'):
        linhas.append(f'Mod que aparece no erro: {limpo(r["suspect"])} (é um palpite)')
    dados = [f'{rotulo}{r[campo]}' for campo, rotulo in (('pack', 'pack '), ('launcher', 'launcher '), ('played', 'jogou '), ('pc', '')) if r.get(campo)]
    if dados:
        linhas.append('-# ' + limpo(' · '.join(dados)))
    return '\n'.join(linhas)[:1900]


class Liberador:
    def __init__(self, cfg):
        self.token, self.dono, self.canal_fixo = cfg['TOKEN'], cfg['LIBERAR_DONO'], cfg.get('LIBERAR_CANAL', '')
        self.reg = ler_json(REGISTRO, {})
        self.reg.setdefault('avisos', {})
        self.gravado = json.dumps(self.reg)
        self.pausa = 0       # sem falar com o Discord até esta hora
        self.ultimo_erro = ''
        self.conferido = 0   # última vez que as reações foram olhadas

    def gravar(self):
        atual = json.dumps(self.reg, ensure_ascii=False)
        if atual == self.gravado:
            return
        tmp = REGISTRO + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            f.write(atual)
        os.replace(tmp, REGISTRO)
        self.gravado = atual

    def api(self, metodo, caminho, corpo=None, arquivo=None):
        """Dados da resposta; None se a mensagem não existe mais; False se é para tentar depois."""
        if time.time() < self.pausa:
            return False
        codigo, dados = discord.api(metodo, caminho, self.token, corpo, arquivo)
        if 200 <= codigo < 300:
            self.ultimo_erro = ''
            return dados if dados is not None else {}
        if codigo == 404 or (arquivo and codigo in (400, 413)):  # o anexo foi recusado: insistir travaria os outros avisos
            return None
        dados = dados if isinstance(dados, dict) else {}
        if codigo == 429:
            self.pausa = time.time() + float(dados.get('retry_after', 5)) + 0.5
            return False
        # 0 sem internet e 5xx passam logo; 401 e 403 (token trocado, mensagem direta bloqueada) pedem alguém olhar
        self.pausa = time.time() + (600 if 400 <= codigo < 500 else 30)
        erro = f'Discord: HTTP {codigo} {dados.get("message", "")} em {metodo} {caminho.split("?")[0]}'
        if erro != self.ultimo_erro:
            log(erro)
            self.ultimo_erro = erro
        return False

    def canal(self):
        if self.canal_fixo:
            return self.canal_fixo
        if self.reg.get('dm_de') != self.dono:
            dados = self.api('POST', '/users/@me/channels', {'recipient_id': self.dono})
            if not dados:
                return None
            self.reg.update(dm=dados['id'], dm_de=self.dono)
        return self.reg['dm']

    # --- log do Minecraft ---

    def recusados(self):
        """(nick, barrado sem sessão?) de cada recusa desde a última leitura, sem repetir."""
        try:
            with open(LOGMC, 'rb') as f:
                comeco = f.read(ASSINATURA)
                if len(comeco) < ASSINATURA:
                    return []
                assinatura = comeco.hex()
                tamanho = f.seek(0, os.SEEK_END)
                marca = self.reg.get('log')
                if marca is None:  # primeira vez: só o que acontecer daqui para a frente
                    self.reg['log'] = {'assinatura': assinatura, 'pos': tamanho}
                    return []
                pos = marca['pos'] if marca['assinatura'] == assinatura and marca['pos'] <= tamanho else 0
                f.seek(pos)
                bruto = f.read()
        except OSError:
            return []
        fim = bruto.rfind(b'\n') + 1  # a última linha pode estar pela metade
        self.reg['log'] = {'assinatura': assinatura, 'pos': pos + fim}
        achados = []
        for linha in bruto[:fim].decode('utf-8', 'replace').split('\n'):
            for regra in (RECUSA, SEM_SESSAO):
                m = regra.match(linha)
                if m:
                    achados.append((m.group(1), regra is SEM_SESSAO))
        return list(dict.fromkeys(achados))

    def pedidos(self):
        """Nicks que clicaram em Jogar no launcher sem estar liberados. Lê e apaga o arquivo do servidor de sessão."""
        lendo = PEDIDOS + '.lendo'
        try:
            os.replace(PEDIDOS, lendo)  # o próximo pedido já vai para um arquivo novo
            with open(lendo, encoding='utf-8') as f:
                linhas = [linha.strip() for linha in f]
            os.remove(lendo)
        except OSError:
            return []
        return list(dict.fromkeys(nick for nick in linhas if NICK.fullmatch(nick)))

    # --- avisos ---

    def abrir(self, nick, sem_sessao=False):
        avisos, lista = self.reg['avisos'], liberados()
        if nick in lista:
            if sem_sessao:
                log(f'{nick}: já liberado, mas o servidor não reconheceu a conta')
            return
        if nick in avisos:
            a = avisos[nick]
            if a.get('original') and not sem_sessao and a['situacao'] == 'aberto':  # agora veio pelo Mirai Launcher
                a.update(original=False, texto=texto_do_aviso(nick, False))
            return
        if sum(a['situacao'] != 'ignorado' for a in avisos.values()) >= MAX_ABERTOS:
            log(f'{nick}: fora da whitelist, mas já há {MAX_ABERTOS} avisos abertos; não avisei')
            return
        outra = next((n for n in lista if n.lower() == nick.lower()), None)
        if outra:
            texto = (f'ℹ️ `{nick}` tentou entrar, mas o nick liberado é `{outra}`, com outras maiúsculas.\n'
                     f'Peça para ele escrever `{outra}` no launcher. Não precisa liberar nada.')
            self.novo(nick, 'grafia', texto, [])
        else:
            original = sem_sessao and not registrado(nick)
            self.novo(nick, 'aberto', texto_do_aviso(nick, original), [SIM, NAO])
            avisos[nick]['original'] = original
        log(f'{nick}: {"conta não reconhecida" if sem_sessao else "fora da whitelist"}; avisando o dono')

    def novo(self, nick, situacao, texto, botoes):
        self.reg['avisos'][nick] = {'situacao': situacao, 'desde': time.time(), 'msg': None, 'texto': texto,
                                    'publicado': None, 'botoes': botoes, 'falhas': 0, 'tentar_apos': 0}

    def publicar(self, nick, a):
        """Deixa a mensagem no Discord igual ao aviso. False = tentar depois."""
        canal = self.canal()
        if not canal:
            return False
        if a['msg'] is None:
            marca = f'<@{self.dono}> ' if self.canal_fixo else ''
            dados = self.api('POST', f'/channels/{canal}/messages', {
                'content': marca + a['texto'], 'allowed_mentions': {'users': [self.dono]},
                'nonce': f'{nick}-{int(a["desde"]) & 0xFFFFFFF:x}', 'enforce_nonce': True})  # sem aviso repetido
            if not dados:
                return False
            a.update(msg=dados['id'], canal=canal, publicado=a['texto'])
        elif a['publicado'] != a['texto']:
            dados = self.api('PATCH', f'/channels/{a["canal"]}/messages/{a["msg"]}',
                             {'content': a['texto'], 'allowed_mentions': {'parse': []}})
            if dados is False:
                return False
            if dados is None:  # apagaram a mensagem
                a['situacao'] = 'feito'
            a['publicado'] = a['texto']
        while a['botoes'] and a['situacao'] == 'aberto':
            dados = self.api('PUT', f'/channels/{a["canal"]}/messages/{a["msg"]}/reactions/{quote(a["botoes"][0])}/@me', {})
            if dados is False:
                return False
            a['botoes'].pop(0)
        return True

    def reagiu(self, a, mensagem, emoji):
        """O dono reagiu com este emoji? A contagem da mensagem evita perguntar à toa; a lista diz quem foi."""
        for r in mensagem.get('reactions', []):
            if r['emoji'].get('name') == emoji and r['count'] > (1 if r.get('me') else 0):
                quem = self.api('GET', f'/channels/{a["canal"]}/messages/{a["msg"]}/reactions/{quote(emoji)}?limit=100')
                return any(u['id'] == self.dono for u in quem or [])
        return False

    def liberar(self, nick, a):
        # Registrou o nick pelo Mirai Launcher depois do aviso? Então é só a whitelist.
        original = a.get('original') and not registrado(nick)
        try:
            if original:
                aceitar_conta_original(nick)
            r = subprocess.run([WHITELIST, 'add', nick], capture_output=True, text=True, timeout=60)
            saida, ok = (r.stdout + r.stderr).strip(), r.returncode == 0
        except (OSError, subprocess.TimeoutExpired) as e:
            saida, ok = str(e), False
        if ok and nick in liberados():
            depois = 'Ele já pode entrar, com os mesmos mods do pack.' if original else 'Ele já pode clicar em Jogar de novo.'
            a.update(situacao='feito', texto=f'{SIM} `{nick}` liberado. {depois}')
            log(f'{nick}: liberado pelo Discord')
            return
        a['falhas'] += 1
        a['tentar_apos'] = time.time() + 30
        motivo = saida.splitlines()[-1][:200] if saida else 'sem resposta'
        log(f'{nick}: não consegui liberar ({a["falhas"]}): {motivo}')
        if a['falhas'] >= MAX_FALHAS:
            a.update(situacao='feito', texto=f'⚠️ Não consegui liberar `{nick}`: {motivo}\nLibere pelo PC.')
        else:
            a['texto'] = f'⏳ Ainda não consegui liberar `{nick}`: {motivo}\nTento de novo em 30 segundos.'

    def conferir_reacoes(self):
        vivos = {n: a for n, a in self.reg['avisos'].items() if a['msg'] and a['situacao'] in ('aberto', 'ignorado')}
        agora = time.time()
        abertos = [a for a in vivos.values() if a['situacao'] == 'aberto']
        intervalo = 60 if not abertos else 20 if all(agora - a['desde'] > 3600 for a in abertos) else PASSO
        if not vivos or agora - self.conferido < intervalo - 1:
            return
        self.conferido = agora
        for canal in {a['canal'] for a in vivos.values()}:
            recentes = self.api('GET', f'/channels/{canal}/messages?limit=100')
            if not recentes:
                continue
            por_id = {m['id']: m for m in recentes}
            for nick, a in vivos.items():
                if a['canal'] != canal or agora < a['tentar_apos']:
                    continue
                mensagem = por_id.get(a['msg']) or self.api('GET', f'/channels/{canal}/messages/{a["msg"]}')
                if mensagem is None:
                    a['situacao'], a['publicado'] = 'feito', a['texto']  # apagaram a mensagem: nada a editar
                elif mensagem and self.reagiu(a, mensagem, SIM):
                    if nick == TESTE:
                        a.update(situacao='feito', texto=f'{SIM} Funcionou! É assim que você vai liberar os jogadores.')
                        log('teste: reação recebida')
                    else:
                        self.liberar(nick, a)
                elif mensagem and a['situacao'] == 'aberto' and self.reagiu(a, mensagem, NAO):
                    a.update(situacao='ignorado',
                             texto=f'🚫 `{nick}` ignorado. Não aviso mais sobre ele.\nMudou de ideia? Toque em {SIM}.')
                    log(f'{nick}: ignorado pelo dono')

    # --- relatos de erro do jogo ---

    def entregar_relatos(self):
        """Manda ao dono cada relato novo, com o .zip anexado. O "enviado" fica no próprio .json."""
        try:
            nomes = sorted(n for n in os.listdir(RELATOS) if n.endswith('.json'))
        except OSError:
            return
        for nome in nomes:
            caminho = os.path.join(RELATOS, nome)
            r = ler_json(caminho, None)
            if not isinstance(r, dict) or 'enviado' in r or not NICK.fullmatch(str(r.get('nick', ''))):
                continue
            canal = self.canal()
            if not canal:
                return
            try:
                with open(caminho[:-5] + '.zip', 'rb') as f:
                    dados = f.read()
            except OSError:
                continue
            corpo = {'content': texto_do_relato(r), 'allowed_mentions': {'parse': []}, 'nonce': f'r{r.get("at", 0)}'[:25], 'enforce_nonce': True}
            resposta = self.api('POST', f'/channels/{canal}/messages', corpo, (nome[:-5] + '.zip', dados))
            if resposta is None:
                corpo['content'] += f'\n⚠️ O Discord recusou o anexo. O arquivo está no servidor: `sessao/dados/relatos/{nome[:-5]}.zip`'
                resposta = self.api('POST', f'/channels/{canal}/messages', corpo)
            if resposta is False:
                return  # sem internet ou no limite do Discord: tenta na próxima volta
            r['enviado'] = resposta['id'] if resposta else 'falhou'
            with open(caminho + '.tmp', 'w', encoding='utf-8') as f:
                json.dump(r, f, ensure_ascii=False)
            os.replace(caminho + '.tmp', caminho)
            log(f'{r["nick"]}: relato de erro entregue ({len(dados) // 1024} KB)')

    def ciclo(self):
        avisos = self.reg['avisos']
        self.entregar_relatos()
        for nick in self.pedidos():
            self.abrir(nick)
        for nick, sem_sessao in self.recusados():
            self.abrir(nick, sem_sessao)
        if os.path.exists(PEDIDO_TESTE):
            os.remove(PEDIDO_TESTE)
            self.novo(TESTE, 'aberto', f'🔧 Teste do aviso de jogadores novos. Toque em {SIM} para conferir.', [SIM])
        lista = liberados()
        for nick, a in avisos.items():
            if a['situacao'] in ('aberto', 'ignorado') and nick in lista:  # liberado pelo PC
                a.update(situacao='feito', texto=f'{SIM} `{nick}` já está liberado.')
        self.conferir_reacoes()
        for nick, a in list(avisos.items()):
            velho = time.time() - a['desde'] > VALIDADE[a['situacao']]
            if (self.publicar(nick, a) and a['situacao'] == 'feito') or velho:
                del avisos[nick]
        self.gravar()


def main():
    acao = sys.argv[1] if len(sys.argv) > 1 else 'rodar'
    if acao not in ('rodar', 'ver', 'teste') or len(sys.argv) > 2:
        sys.exit(__doc__)
    if acao == 'ver':
        avisos = ler_json(REGISTRO, {}).get('avisos', {})
        for nick, a in avisos.items():
            print(f'{nick}: {a["situacao"]} desde {time.strftime("%d/%m %H:%M", time.localtime(a["desde"]))}')
        if not avisos:
            print('nenhum aviso aberto')
        return 0
    cfg = discord.ler_env() if os.path.exists(discord.ENV) else {}
    if not cfg.get('TOKEN') or not cfg.get('LIBERAR_DONO'):
        log('discord-status.env sem TOKEN ou LIBERAR_DONO: nada a fazer')
        return 0
    if acao == 'teste':
        open(PEDIDO_TESTE, 'w').close()
        print('pedido feito: o serviço survival-liberar manda o aviso em alguns segundos')
        return 0
    liberador = Liberador(cfg)
    log('vigiando quem quer entrar e não está na whitelist')
    while True:
        liberador.ciclo()
        time.sleep(PASSO)


if __name__ == '__main__':
    sys.exit(main())
