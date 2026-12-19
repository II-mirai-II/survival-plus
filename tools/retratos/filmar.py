#!/usr/bin/env python3
"""
Filma criaturas girando no jogo de teste, para os retratos 3D do livro (depois, apng.py monta as imagens). Só Windows.
O passo a passo está no QUESTS.md, seção "Retratos 3D".

  python tools/retratos/filmar.py estudio mod:criatura ...   troca o livro da instância de teste por um estúdio de
                                                              fundo magenta, com um capítulo por criatura
                                                              (aceita NBT: 'mod:criatura{Variant:"azul"}')
  python tools/retratos/filmar.py medir                       ajusta o tamanho de cada uma (depois, "estudio" de novo)
  python tools/retratos/filmar.py filmar [mod:criatura ...]   filma uma volta inteira (8 s, 48 quadros) de cada uma

O jogo precisa estar aberto num mundo local (test-client.mjs --world="Novo mundo"), com a janela em 1920 x 1009 e a
interface no tamanho 2. Ele é controlado por mensagens de janela: não rouba o teclado nem o mouse.
"""
import ctypes as C
import ctypes.wintypes as W
import json
import os
import shutil
import sys
import time

import numpy as np

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TRAB = os.path.join(RAIZ, '.cache', 'retratos')
LIVRO = os.path.join(RAIZ, '.cache', 'client', 'instance', 'config', 'ftbquests', 'quests')
LISTA = os.path.join(TRAB, 'tamanhos.json')  # { id: [tamanho, dx, dy] }, na ordem dos capítulos do estúdio
CASA = 56.0  # pixels por casa do livro, nessa janela
X0, X1, Y0, Y1 = 42, 1878, 4, 1004  # área do livro na janela
CENTRO = (960.0, 504.5)
VOLTA, QUADROS = 8.0, 48  # o mod dá uma volta a cada 8 s


# ---------------------------------------------------------------- janela do jogo

u, g = C.windll.user32, C.windll.gdi32


class Bitmap(C.Structure):
    _fields_ = [('s', W.DWORD), ('w', C.c_long), ('h', C.c_long), ('p', W.WORD), ('b', W.WORD), ('c', W.DWORD), ('i', W.DWORD),
                ('x', C.c_long), ('y', C.c_long), ('u', W.DWORD), ('m', W.DWORD)]


def preparar_api():
    C.windll.shcore.SetProcessDpiAwareness(2)
    u.PostMessageW.argtypes = [W.HWND, W.UINT, W.WPARAM, W.LPARAM]
    for f in (u.GetDC, g.CreateCompatibleDC, g.CreateCompatibleBitmap, g.SelectObject):
        f.restype = C.c_void_p
    g.CreateCompatibleBitmap.argtypes = [C.c_void_p, C.c_int, C.c_int]
    g.SelectObject.argtypes = [C.c_void_p, C.c_void_p]
    g.CreateCompatibleDC.argtypes = g.DeleteObject.argtypes = g.DeleteDC.argtypes = [C.c_void_p]
    g.GetDIBits.argtypes = [C.c_void_p, C.c_void_p, C.c_uint, C.c_uint, C.c_void_p, C.c_void_p, C.c_uint]
    u.PrintWindow.argtypes = [W.HWND, C.c_void_p, C.c_uint]
    u.ReleaseDC.argtypes = [W.HWND, C.c_void_p]


def achar_janela():
    achadas = []

    @C.WINFUNCTYPE(W.BOOL, W.HWND, W.LPARAM)
    def ver(h, _):
        titulo, classe = C.create_unicode_buffer(200), C.create_unicode_buffer(50)
        u.GetWindowTextW(h, titulo, 200)
        u.GetClassNameW(h, classe, 50)
        if classe.value.startswith('GLFW') and ('inecraft' in titulo.value or 'Survival' in titulo.value):
            achadas.append(h)
        return True

    u.EnumWindows(ver, 0)
    if not achadas:
        sys.exit('Janela do Minecraft não encontrada.')
    return achadas[0]


def tecla(h, vk):
    l = 1 | (u.MapVirtualKeyW(vk, 0) << 16)
    u.PostMessageW(h, 0x100, vk, l)
    time.sleep(.06)
    u.PostMessageW(h, 0x101, vk, l | 0xC0000000)


def comando(h, texto):
    tecla(h, ord('T'))
    time.sleep(.35)
    for c in texto:
        u.PostMessageW(h, 0x102, ord(c), 1)
        time.sleep(.004)
    time.sleep(.1)
    tecla(h, 13)
    time.sleep(.2)


def fotografar(h):
    """(instante, quadro RGB da área do livro). PrintWindow funciona com a janela atrás das outras."""
    r = W.RECT()
    u.GetClientRect(h, C.byref(r))
    w, a = r.right, r.bottom
    dc = u.GetDC(h)
    m = g.CreateCompatibleDC(dc)
    b = g.CreateCompatibleBitmap(dc, w, a)
    g.SelectObject(m, b)
    t = time.time()
    u.PrintWindow(h, m, 3)
    info = Bitmap(40, w, -a, 1, 32, 0, 0, 0, 0, 0, 0)
    buf = C.create_string_buffer(w * a * 4)
    g.GetDIBits(m, b, 0, a, buf, C.byref(info), 0)
    g.DeleteObject(b)
    g.DeleteDC(m)
    u.ReleaseDC(h, dc)
    return t, np.frombuffer(buf, np.uint8).reshape(a, w, 4)[Y0:Y1, X0:X1, 2::-1]


# ---------------------------------------------------------------- estúdio

def ler():
    if not os.path.exists(LISTA):
        sys.exit('Rode "estudio" primeiro.')
    with open(LISTA, encoding='utf8') as fh:
        return json.load(fh)


def salvar(t):
    os.makedirs(TRAB, exist_ok=True)
    with open(LISTA, 'w', encoding='utf8') as fh:
        json.dump(t, fh, indent=1)


def estudio(ids):
    antes = ler() if os.path.exists(LISTA) else {}
    t = {i: antes.get(i, [3, 0, 0]) for i in (ids or antes)}
    salvar(t)
    dados = open(os.path.join(RAIZ, 'config', 'ftbquests', 'quests', 'data.snbt'), encoding='utf8').read()
    shutil.rmtree(LIVRO, ignore_errors=True)
    os.makedirs(os.path.join(LIVRO, 'chapters'))
    os.makedirs(os.path.join(LIVRO, 'lang'))

    def gravar(nome, texto):
        with open(os.path.join(LIVRO, nome), 'w', encoding='utf8') as fh:
            fh.write(texto)

    def imagem(n, textura, x, y, w, h, ordem):
        return f'{{ height: {h}d, id: "0B000000000{n:05X}", image: {json.dumps(textura)}, order: {ordem}, rotation: 0.0d, width: {w}d, x: {x}d, y: {y}d }}'

    gravar('data.snbt', dados)
    gravar('chapter_groups.snbt', '{ chapter_groups: [{ id: "0A00000000000001" }] }')
    nomes = ['chapter_group.0A00000000000001.title: "Estudio"']
    for i, (e, (z, dx, dy)) in enumerate(t.items()):
        imgs = '\n'.join([imagem(i * 2, 'color:#FF00FF', 0, 0, 60, 40, -5), imagem(i * 2 + 1, f'entity:{e}[rotate=true]', dx, dy, z, z, 1)])
        gravar(f'chapters/c{i:03}.snbt', f'''{{
	default_hide_dependency_lines: false
	default_quest_shape: ""
	filename: "c{i:03}"
	group: "0A00000000000001"
	icon: {{ id: "minecraft:stone" }}
	id: "0C000000000000{i + 1:02X}"
	images: [
{imgs}
	]
	order_index: {i}
	quest_links: []
	quests: [{{ id: "0D000000000000{i + 1:02X}", tasks: [{{ id: "0E000000000000{i + 1:02X}", type: "checkmark" }}], x: 10.0d, y: 5.5d, size: 0.1d }}]
}}
''')
        nomes.append(f'chapter.0C000000000000{i + 1:02X}.title: "{e}"')
    gravar('lang/pt_br.snbt', '{\n' + '\n'.join(nomes) + '\n}\n')
    print(f'{len(t)} criaturas no estúdio. No jogo: /ftbquests reload')


# ---------------------------------------------------------------- medir e filmar

def mascara(a):
    m = ~((a[..., 0] > 235) & (a[..., 1] < 30) & (a[..., 2] > 235))
    m[805:822, 1474:1486] = False  # a missão mínima do capítulo
    return m


def caixa(mascaras):
    m = np.logical_or.reduce(mascaras)
    ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0))
    return (xs[0], ys[0], xs[-1] + 1, ys[-1] + 1) if len(ys) else None


def abrir(h, t, e):
    if abrir.antes:  # com o livro aberto, o Esc o fecha; sem nada aberto, ele abriria o menu de pausa
        tecla(h, 27)
    abrir.antes = e
    time.sleep(.5)
    comando(h, f'/ftbquests open_book 0C000000000000{list(t).index(e) + 1:02X}')
    time.sleep(1.2)
    u.PostMessageW(h, 0x200, 0, (600 << 16) | 1800)  # mouse longe da criatura
    time.sleep(.25)
    if not u.IsWindow(h):
        sys.exit(f'O jogo caiu ao desenhar {e}: tire essa criatura da lista.')


abrir.antes = None


def medir(h, t, ids):
    for e in ids:
        abrir(h, t, e)
        z, dx, dy = t[e]
        ms = []
        for _ in range(8):
            ms.append(mascara(fotografar(h)[1]))
            time.sleep(.5)
        b = caixa(ms)
        if not b:
            print(e, 'não apareceu')
            continue
        cortada = b[0] <= 1 or b[1] <= 1 or b[2] >= X1 - X0 - 1 or b[3] >= Y1 - Y0 - 1
        k = min(800 / (b[2] - b[0]), 800 / (b[3] - b[1]), 8) * (0.5 if cortada else 1)
        ox, oy = (b[0] + b[2]) / 2 + X0 - CENTRO[0] - dx * CASA, (b[1] + b[3]) / 2 + Y0 - CENTRO[1] - dy * CASA
        t[e] = [round(float(v), 3) for v in (z * k, -ox * k / CASA, -oy * k / CASA)]
        salvar(t)
        print(e, t[e], 'cortada: meça de novo' if cortada else '', flush=True)


def filmar(h, t, ids):
    pasta = os.path.join(TRAB, 'filmes')
    os.makedirs(pasta, exist_ok=True)
    for e in ids:
        abrir(h, t, e)
        melhor, fim = {}, time.time() + VOLTA * 2 + .5  # duas voltas, para pegar todas as posições
        while time.time() < fim:
            quando, a = fotografar(h)
            p = (quando % VOLTA) / VOLTA * QUADROS
            i = int(round(p)) % QUADROS
            d = abs((p - i + QUADROS / 2) % QUADROS - QUADROS / 2)
            if i not in melhor or d < melhor[i][0]:
                melhor[i] = (d, a)
        ms = {i: mascara(a) for i, (_, a) in melhor.items()}
        b = caixa(list(ms.values()))
        if not b:
            print(e, 'não apareceu')
            continue
        out = np.zeros((QUADROS, b[3] - b[1], b[2] - b[0], 4), np.uint8)
        for i in range(QUADROS):
            j = min(melhor, key=lambda q: abs((q - i + QUADROS / 2) % QUADROS - QUADROS / 2))
            m = ms[j][b[1]:b[3], b[0]:b[2]]
            out[i, ..., :3] = melhor[j][1][b[1]:b[3], b[0]:b[2]] * m[..., None]
            out[i, ..., 3] = m * 255
        np.savez_compressed(os.path.join(pasta, e.split('{')[0].replace(':', '__', 1) + '.npz'), f=out)
        print(e, f'{QUADROS - len(melhor)} posições faltando', flush=True)


def main():
    if len(sys.argv) < 2 or sys.argv[1] not in ('estudio', 'medir', 'filmar'):
        sys.exit(__doc__)
    if sys.argv[1] == 'estudio':
        return estudio(sys.argv[2:])
    preparar_api()
    t = ler()
    ids = sys.argv[2:] or list(t)
    fora = [i for i in ids if i not in t]
    if fora:
        sys.exit(f'Fora do estúdio: {", ".join(fora)}')
    (medir if sys.argv[1] == 'medir' else filmar)(achar_janela(), t, ids)


if __name__ == '__main__':
    main()
