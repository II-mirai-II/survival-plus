#!/usr/bin/env python3
"""Horarios do Survival Plus a partir de horarios.conf.

  horario.py proxima-abertura        -> "<epoch> <texto>"  (ex.: "1793556600 sexta as 15:30")
  horario.py oncalendar abre|fecha N -> linhas OnCalendar= para o systemd, N minutos antes do evento
  horario.py agenda                  -> tabela legivel dos proximos eventos
  horario.py aberto [N]              -> sai com 0 se agora estiver dentro do horario (aceita N min antes de abrir)
  horario.py fecha-em-breve [N]      -> sai com 0 se o proximo fechamento for daqui a no maximo N min (padrao 15)
"""
import datetime as dt
import os
import sys

DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']
SYSTEMD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
NOMES = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo']
CONF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'horarios.conf')


def minutos(hhmm):
    h, m = hhmm.split(':')
    return int(h) * 60 + int(m)


def linhas():
    """(dia da semana 0=seg, minuto de abrir, minuto de fechar) de cada linha do horarios.conf."""
    out = []
    for raw in open(CONF, encoding='utf-8'):
        line = raw.split('#', 1)[0].strip()
        if not line:
            continue
        dia, abre, fecha = line.split()
        out.append((DIAS.index(dia.lower()), minutos(abre), minutos(fecha)))
    return out


def eventos():
    """(dia da semana 0=seg, minuto do dia, 'abre'|'fecha'). Fechamento que passa da meia-noite cai no dia seguinte."""
    out = []
    for wd, a, f in linhas():
        out.append((wd, a, 'abre'))
        out.append(((wd + 1) % 7, f, 'fecha') if f <= a else (wd, f, 'fecha'))
    return out


def proximo(tipo, agora=None):
    agora = agora or dt.datetime.now()
    candidatos = []
    for wd, m, t in eventos():
        if t != tipo:
            continue
        for k in range(8):
            dia = (agora + dt.timedelta(days=k)).date()
            if dia.weekday() == wd:
                quando = dt.datetime.combine(dia, dt.time(m // 60, m % 60))
                if quando > agora:
                    candidatos.append(quando)
    return min(candidatos) if candidatos else None


def aberto(agora=None, folga_min=0):
    """True se agora estiver em alguma janela de horario (comecando folga_min antes da abertura)."""
    agora = agora or dt.datetime.now()
    for wd, a, f in linhas():
        for k in (0, 1):  # janela que comecou hoje ou ontem (atravessando a meia-noite)
            dia = (agora - dt.timedelta(days=k)).date()
            if dia.weekday() != wd:
                continue
            ini = dt.datetime.combine(dia, dt.time(a // 60, a % 60)) - dt.timedelta(minutes=folga_min)
            fim = dt.datetime.combine(dia, dt.time(f // 60, f % 60))
            if f <= a:
                fim += dt.timedelta(days=1)
            if ini <= agora < fim:
                return True
    return False


def texto(q):
    hoje = dt.date.today()
    if q.date() == hoje:
        dia = 'hoje'
    elif q.date() == hoje + dt.timedelta(days=1):
        dia = 'amanha'
    else:
        dia = NOMES[q.weekday()]
    return f'{dia} as {q:%H:%M}'


cmd = sys.argv[1] if len(sys.argv) > 1 else ''
if cmd == 'proxima-abertura':
    q = proximo('abre')
    if q:
        print(int(q.timestamp()), texto(q))
elif cmd == 'oncalendar':
    tipo, antes = sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 0
    for wd, m, t in sorted(set(eventos())):
        if t != tipo:
            continue
        mm, d = m - antes, wd
        if mm < 0:
            mm, d = mm + 1440, (wd - 1) % 7
        print(f'OnCalendar={SYSTEMD[d]} *-*-* {mm // 60:02d}:{mm % 60:02d}:00')
elif cmd == 'agenda':
    agora = dt.datetime.now()
    ev = []
    for tipo in ('abre', 'fecha'):
        q, base = None, agora
        for _ in range(7):
            q = proximo(tipo, base)
            if not q:
                break
            ev.append((q, tipo))
            base = q
    for q, tipo in sorted(ev)[:8]:
        print(f'{NOMES[q.weekday()]:8} {q:%d/%m %H:%M}  {"ABRE " if tipo == "abre" else "FECHA"}')
elif cmd == 'aberto':
    folga = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    sys.exit(0 if aberto(folga_min=folga) else 1)
elif cmd == 'fecha-em-breve':
    limite = int(sys.argv[2]) if len(sys.argv) > 2 else 15
    q = proximo('fecha')
    sys.exit(0 if q and (q - dt.datetime.now()) <= dt.timedelta(minutes=limite) else 1)
else:
    print(__doc__)
    sys.exit(1)
