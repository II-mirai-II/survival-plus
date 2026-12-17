"""
Gera as texturas do tema do livro de quests (resourcepacks-src/Mirai Livro).

  python tools/art/livro-fundo.py

fundo.png: azul-ardósia escuro, com manchas suaves, grão fino e uma grade apagada de papel de mapa. Tudo é
periódico no tamanho da imagem, então o ladrilho não mostra emenda.
painel.png: a mesma ideia, mais clara e sem grade, para os painéis (lista de capítulos e janela da quest).
moldura.png, linha.png e rebite.png: miolo, traço da borda e enfeite dos cantos das molduras dos capítulos; placa.png:
miolo das plaquinhas de nome; vazio.png: imagem transparente que só carrega um texto. As brancas o livro tinge com
a cor de cada moldura. A borda é montada em pedaços pelo gerador (tools/lib/quests.mjs, caixa()): uma textura só,
esticada, deixaria a borda mais grossa no lado comprido.
"""
import math
import os
import random

from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'resourcepacks-src', 'Mirai Livro', 'assets', 'survivalplus', 'textures', 'gui', 'livro')
N = 256


def waves(seed, n, terms):
    """Ruído suave e periódico: soma de senos com frequências inteiras (fecha certinho na borda)."""
    rnd = random.Random(seed)
    parts = [(rnd.randint(-2, 2), rnd.randint(1, 2), rnd.uniform(0, 2 * math.pi), rnd.uniform(0.4, 1.0)) for _ in range(terms)]
    total = sum(p[3] for p in parts)

    def f(x, y):
        return sum(a * math.sin(2 * math.pi * (fx * x + fy * y) / n + ph) for fx, fy, ph, a in parts) / total

    return f


def make(base, spread, grain, grid, seed):
    rnd = random.Random(seed)
    soft = waves(seed, N, 7)
    img = Image.new('RGBA', (N, N))
    px = img.load()
    for y in range(N):
        for x in range(N):
            v = soft(x, y) * spread + rnd.uniform(-grain, grain)
            if grid and (x % 32 == 0 or y % 32 == 0):
                v += grid
            elif grid and (x % 32 == 16 and y % 4 < 2 or y % 32 == 16 and x % 4 < 2):
                v += grid * 0.45  # linha pontilhada no meio do quadrado
            r, g, b = (max(0, min(255, round(c + v))) for c in base)
            px[x, y] = (r, g, b, 255)
    return img


def rounded(w, h, r, fill, border=None, bw=1):
    """Retângulo de cantos redondos com antisserrilhado simples (supersample 4x)."""
    s = 4
    big = Image.new('RGBA', (w * s, h * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    if border:
        d.rounded_rectangle([0, 0, w * s - 1, h * s - 1], r * s, fill=border)
        d.rounded_rectangle([bw * s, bw * s, w * s - 1 - bw * s, h * s - 1 - bw * s], (r - bw) * s, fill=fill)
    else:
        d.rounded_rectangle([0, 0, w * s - 1, h * s - 1], r * s, fill=fill)
    return big.resize((w, h), Image.LANCZOS)


def moldura():
    """Miolo das molduras: branco (o livro tinge com a cor), um pouco mais forte em cima. Só muda na vertical,
    então esticar não deforma."""
    w, h = 4, 64
    img = Image.new('RGBA', (w, h))
    px = img.load()
    for y in range(h):
        a = round(255 - 70 * (y / (h - 1)))
        for x in range(w):
            px[x, y] = (255, 255, 255, a)
    return img


def rebite():
    """Enfeite dos cantos da moldura: tacha de borda clara, miolo em tom médio e um brilho (o livro tinge)."""
    img = rounded(16, 16, 4, (175, 175, 175, 255), border=(255, 255, 255, 255), bw=2)
    d = ImageDraw.Draw(img)
    d.rectangle([5, 5, 7, 7], fill=(255, 255, 255, 255))
    d.rectangle([8, 8, 10, 10], fill=(120, 120, 120, 255))
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    make((20, 24, 31), 4, 2.0, 5, 1).save(os.path.join(OUT, 'fundo.png'))
    make((28, 32, 41), 3, 1.6, 0, 2).save(os.path.join(OUT, 'painel.png'))
    moldura().save(os.path.join(OUT, 'moldura.png'))
    rebite().save(os.path.join(OUT, 'rebite.png'))
    Image.new('RGBA', (4, 4), (255, 255, 255, 255)).save(os.path.join(OUT, 'linha.png'))  # traço da borda
    Image.new('RGBA', (4, 4), (62, 66, 78, 255)).save(os.path.join(OUT, 'placa.png'))  # miolo das plaquinhas
    Image.new('RGBA', (4, 4), (0, 0, 0, 0)).save(os.path.join(OUT, 'vazio.png'))  # só carrega o texto
    for old in ('faixa.png', 'rotulo.png'):
        if os.path.exists(os.path.join(OUT, old)):
            os.remove(os.path.join(OUT, old))
    print('ok:', os.path.normpath(OUT))


if __name__ == '__main__':
    main()
