#!/usr/bin/env python3
"""
Transforma as filmagens das criaturas (npz: N quadros RGBA recortados) nos retratos animados do livro (APNG quadrado,
paleta única), em resourcepacks-src/Mirai Livro/assets/survivalplus/textures/gui/livro/mobs/<mod>/<criatura>.png.
Quem não tem o Certain Questing Additions vê só o primeiro quadro: por isso ele é o da pose de 3/4.

  python tools/retratos/apng.py <pasta dos npz> [mod__criatura ...]

Como filmar: QUESTS.md, seção "Retratos 3D".
"""
import os, struct, sys, zlib
import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(RAIZ, 'resourcepacks-src', 'Mirai Livro', 'assets', 'survivalplus', 'textures', 'gui', 'livro', 'mobs')
HUB = os.path.join(RAIZ, 'resourcepacks-src', 'Mirai Livro', 'assets', 'dynamicportals', 'textures', 'gui', 'mob_heads')
GRANDES = {  # aparecem (ou já apareceram) no pedestal dos portais e na vitrine do Ice and Fire
    'mowziesmobs__frostmaw', 'block_factorys_bosses__sandworm', 'iceandfire__cyclops', 'legendary_monsters__overgrown_colossus',
    'cataclysm__kobolediator', 'cataclysm__netherite_monstrosity', 'minecraft__wither', 'minecraft__warden', 'cataclysm__ignis',
    'block_factorys_bosses__kraken', 'cataclysm__ancient_remnant', 'iceandfire__fire_dragon', 'legendary_monsters__cloud_golem',
    'iceandfire__ice_dragon', 'iceandfire__lightning_dragon',
    'minecraft__elder_guardian', 'cataclysm__the_harbinger', 'legendary_monsters__posessed_paladin'
}
INICIO = 4  # quadro da pose de 3/4; o 0 é de frente (o giro do mod começa igual para todas as criaturas)
BALANCO = 5  # criatura comprida vai e volta entre -5 e +5 quadros (38 graus) da frente: de lado, ela ficaria minúscula
# (meio, abertura) do balanço em quadros, quando o padrão não serve: o Guardião é quase só um olho, e a cauda o tira do centro
BALANCO_DE = {'minecraft__elder_guardian': (2, 4)}
CORTE = {'block_factorys_bosses__sandworm': 1.1}  # altura máxima em larguras: o verme sai do chão, o corpo não acaba
CLAREAR = {'iceandfire__fire_dragon': 1.4, 'iceandfire__lightning_dragon': 1.7, 'minecraft__ender_dragon': 1.5, 'minecraft__wither': 1.4}  # escuras demais para o fundo do livro
ATRASO = 110  # ms por quadro


def quadrado(f, nome):
    """Quadro inteiro -> canvas quadrado: centro na horizontal, pés embaixo."""
    n, h, w, _ = f.shape
    if nome in CORTE:
        h = min(h, int(w * CORTE[nome]))
        f = f[:, :h]
    lado = int(max(w, h) * 1.03)
    out = np.zeros((n, lado, lado, 4), np.uint8)
    y = lado - h if nome in GRANDES or h >= w * 0.6 else (lado - h) // 2 + (lado - h) // 4  # ícone de bicho baixo: perto do meio
    x = (lado - w) // 2
    out[:, y:y + h, x:x + w] = f
    return out


def recortar(f, minimo=6):
    """Tira sujeira de poucos quadros (um aviso do jogo que passou no canto) e aperta o recorte."""
    a = f[..., 3] > 0
    cheio = lambda eixo: np.flatnonzero((a.any(axis=eixo).sum(axis=0)) >= minimo)
    ys, xs = cheio(2), cheio(1)
    return f[:, ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]


def girar(f, nome):
    """Volta inteira; ou, para criatura comprida (bem mais larga que alta), um balanço em torno da frente."""
    n, h, w, _ = f.shape
    if nome in BALANCO_DE:
        meio, b = BALANCO_DE[nome]
        ida = list(range(meio + b, meio - b, -1)) + list(range(meio - b, meio + b))
        f = np.stack([f[i % n] for i in ida])
        xs = np.flatnonzero(f[..., 3].any((0, 1)))
        meia = max(w // 2 - xs[0], xs[-1] + 1 - w // 2)  # corte igual dos dois lados: o corpo fica no meio do pedestal
        return f[:, :, w // 2 - meia:w // 2 + meia]
    if w < h * 1.7:
        return np.roll(f, -INICIO, axis=0)
    ida = list(range(INICIO, BALANCO + 1)) + list(range(BALANCO - 1, -BALANCO, -1)) + list(range(-BALANCO, INICIO))
    return recortar(np.stack([f[i % n] for i in ida]), 1)


def reduzir(f, px):
    """Redução por área com a cor pesada pelo alfa (a borda não puxa o preto do fundo)."""
    out = []
    for q in f:
        a = q[..., 3:4].astype(np.float32) / 255
        cor = [np.asarray(Image.fromarray(q[..., c].astype(np.float32) * a[..., 0]).resize((px, px), Image.BOX)) for c in range(3)]
        al = np.asarray(Image.fromarray(a[..., 0]).resize((px, px), Image.BOX))
        rgb = np.stack(cor, -1) / np.maximum(al, 1e-3)[..., None]
        out.append(np.dstack([np.clip(rgb, 0, 255), al * 255]).round().astype(np.uint8))
    return np.stack(out)


def paleta(f, cores=196, bordas=19):
    """Paleta única: cores opacas + 3 níveis de transparência na borda. Devolve índices, PLTE e tRNS."""
    a = f[..., 3]
    nivel = np.digitize(a, [40, 104, 168, 224])  # 0 = transparente, 1 a 3 = borda, 4 = opaco
    idx = np.zeros(a.shape, np.uint8)
    pal, alfa = [(0, 0, 0)], [0]
    for n, (qtd, al) in {4: (cores, 255), 1: (bordas, 72), 2: (bordas, 136), 3: (bordas, 200)}.items():
        m = nivel == n
        if not m.any():
            continue
        px = f[m][:, :3]
        im = Image.fromarray(px[None])
        q = im.quantize(colors=qtd, method=Image.MEDIANCUT, kmeans=2, dither=Image.NONE)
        p = np.array(q.getpalette()[: qtd * 3], np.uint8).reshape(-1, 3)
        usados, inv = np.unique(np.asarray(q)[0], return_inverse=True)
        idx[m] = inv + len(pal)
        pal += [tuple(int(v) for v in p[u]) for u in usados]
        alfa += [al] * len(usados)
    return idx, np.array(pal, np.uint8), bytes(alfa)


def chunk(tipo, dados):
    return struct.pack('>I', len(dados)) + tipo + dados + struct.pack('>I', zlib.crc32(tipo + dados))


def gravar(path, idx, pal, alfa, ms):
    n, h, w = idx.shape
    dados = [zlib.compress(b''.join(b'\0' + l.tobytes() for l in q), 9) for q in idx]
    out = [b'\x89PNG\r\n\x1a\n', chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 3, 0, 0, 0)), chunk(b'acTL', struct.pack('>II', n, 0)),
           chunk(b'PLTE', pal.tobytes()), chunk(b'tRNS', alfa)]
    seq = 0
    for i, d in enumerate(dados):
        out.append(chunk(b'fcTL', struct.pack('>IIIIIHHBB', seq, w, h, 0, 0, ms, 1000, 0, 0)))
        seq += 1
        if i == 0:
            out.append(chunk(b'IDAT', d))
        else:
            out.append(chunk(b'fdAT', struct.pack('>I', seq) + d))
            seq += 1
    out.append(chunk(b'IEND', b''))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as fh:
        fh.write(b''.join(out))


# bicho comprido vira um risco no ícone: aqui vale só a cabeça (x0, y0, x1, y1 em fração do desenho)
HUB_CABECA = {'iceandfire__fire_dragon': (.56, 0, .87, .79)}


def icone_hub(q, nome):
    """Ícone do chefe no painel do Dynamic Portals (tecla P): o primeiro quadro, da cintura para cima."""
    ys, xs = np.flatnonzero(q[..., 3].any(1)), np.flatnonzero(q[..., 3].any(0))
    q = q[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    h, w = q.shape[:2]
    if nome in HUB_CABECA:
        x0, y0, x1, y1 = HUB_CABECA[nome]
        q = q[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
        h, w = q.shape[:2]
    if h > w:
        q = q[:max(w, int(h * 0.6))]
        h = q.shape[0]
    lado = max(w, h)
    fundo = np.zeros((lado, lado, 4), np.uint8)
    fundo[lado - h:, (lado - w) // 2:(lado - w) // 2 + w] = q
    destino = os.path.join(HUB, *nome.split('__')) + '.png'
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    Image.fromarray(reduzir(fundo[None], 64)[0]).save(destino, optimize=True)


def pede_no_portal():
    """Chefes de mods na lista do Dynamic Portals (os do vanilla já têm ícone no próprio DP)."""
    import re
    with open(os.path.join(RAIZ, 'config', 'dynamicportals-common.toml'), encoding='utf8') as fh:
        ids = re.findall(r'^\s*"[a-z0-9_.-]+:[a-z0-9_/.-]+\|([a-z0-9_.-]+:[a-z0-9_/.-]+)\|\d+"', fh.read(), re.M)
    return {i.replace(':', '__') for i in ids if not i.startswith(('minecraft:', 'example:'))}


def main(pasta, nomes):
    total = 0
    portal = pede_no_portal()
    for arq in sorted(os.listdir(pasta)):
        nome = arq[:-4]
        if not arq.endswith('.npz') or (nomes and nome not in nomes):
            continue
        f = np.load(os.path.join(pasta, arq))['f']
        f = recortar(f)
        f = girar(f, nome)
        if nome in CLAREAR:
            f[..., :3] = np.minimum(f[..., :3] * CLAREAR[nome], 255).astype(np.uint8)
        if nome in portal:
            icone_hub(f[0], nome)
        f = reduzir(quadrado(f, nome), 176 if nome in GRANDES else 112)
        destino = os.path.join(OUT, *nome.split('__')) + '.png'
        gravar(destino, *paleta(f), ATRASO)
        total += os.path.getsize(destino)
        print(f'{nome}: {os.path.getsize(destino) // 1024} KB')
    print(f'total {total / 1e6:.1f} MB')


if __name__ == '__main__':
    main(sys.argv[1], set(sys.argv[2:]))
