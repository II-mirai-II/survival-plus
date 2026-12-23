#!/usr/bin/env python3
"""
Cópia dos retratos 3D para usar como ícone de missão: <criatura>_icone.png. O retrato normal tem a criatura nos pés do
quadro, para ela pisar no pedestal dos portais; num losango, a comprida (dragão, serpente) ficaria pendurada embaixo.
Aqui os mesmos quadros sobem até o meio, sem perder nada (só as linhas do APNG mudam de lugar).

  python tools/retratos/icones.py     refaz as cópias das criaturas que são ícone em algum capítulo

Só entra quem está fora do centro. Depois rode node tools/quests.mjs: o gerador usa a cópia quando ela existe.
"""
import glob, os, re, struct, sys, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from apng import OUT, RAIZ, gravar

FOLGA = 0.05  # fração do quadro fora do centro que ainda passa


def ler(path):
    """APNG gravado pelo apng.py: índices por quadro, paleta e alfa."""
    d = open(path, 'rb').read()
    i, w, h, pal, alfa, ms, quadros = 8, 0, 0, None, b'', 110, []
    while i < len(d):
        n, tipo = struct.unpack('>I4s', d[i:i + 8])
        c = d[i + 8:i + 8 + n]
        i += 12 + n
        if tipo == b'IHDR':
            w, h, bits, cor = struct.unpack('>IIBB', c[:10])
            assert (bits, cor) == (8, 3), path
        elif tipo == b'PLTE':
            pal = np.frombuffer(c, np.uint8).reshape(-1, 3)
        elif tipo == b'tRNS':
            alfa = c
        elif tipo == b'fcTL':
            ms = struct.unpack('>H', c[20:22])[0]
        elif tipo in (b'IDAT', b'fdAT'):
            linhas = np.frombuffer(zlib.decompress(c if tipo == b'IDAT' else c[4:]), np.uint8).reshape(h, w + 1)
            assert not linhas[:, 0].any(), path
            quadros.append(linhas[:, 1:])
    return np.stack(quadros), pal, alfa, ms


usados = set()
for f in glob.glob(os.path.join(RAIZ, 'config', 'ftbquests', 'quests', 'chapters', '*.snbt')):
    usados |= set(re.findall(r'"ftbquests:icon": "survivalplus:textures/gui/livro/mobs/([a-z0-9_/]+?)(?:_icone)?\.png"', open(f, encoding='utf8').read()))
if not usados:
    sys.exit('Nenhum retrato em uso: rode node tools/quests.mjs antes.')
for nome in sorted(usados):
    idx, pal, alfa, ms = ler(os.path.join(OUT, nome + '.png'))
    ys = np.flatnonzero((idx > 0).any((0, 2)))
    h = idx.shape[1]
    sobe = (ys[0] + ys[-1] + 1 - h) // 2
    destino = os.path.join(OUT, nome + '_icone.png')
    if abs(sobe) <= h * FOLGA:
        continue
    gravar(destino, np.roll(idx, -sobe, axis=1), pal, alfa, ms)
    print(f'{nome}: {sobe} px, {os.path.getsize(destino) // 1024} KB')
