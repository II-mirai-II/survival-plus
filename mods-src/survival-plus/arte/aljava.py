"""Desenha as texturas da aljava (ícone vazio e cheio, o espaço de acessório e o modelo no corpo). Uso: python aljava.py"""
import random
from pathlib import Path
from PIL import Image
T = Path(__file__).parent.parent / "src/main/resources/assets/survivalplus/textures"
C = {".": (0, 0, 0, 0), "o": "#3a2213", "d": "#5f3a1f", "b": "#83532d", "l": "#a56c3d", "h": "#c48a55",
     "s": "#d9d2c3", "t": "#9b9384", "w": "#fafafa", "x": "#c6c6c6", "y": "#8e8e8e", "r": "#8a6a3e", "e": "#24140b"}
def cor(c):
    v = C[c]
    return v if isinstance(v, tuple) else tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def desenho(linhas):
    im = Image.new("RGBA", (len(linhas[0]), len(linhas)))
    for y, l in enumerate(linhas):
        assert len(l) == len(linhas[0]), (y, l)
        for x, c in enumerate(l): im.putpixel((x, y), cor(c))
    return im
CORPO = [
    "......ohhhhhho..",
    "......olllbbdo..",
    ".....obllbbbdo..",
    ".....osssssto...",
    ".....obllbbdo...",
    "....obllbbbdo...",
    "....obllbbdo....",
    "....obllbbdo....",
    "...osssssto.....",
    "...oblbbbdo.....",
    "...odbbbddo.....",
    "....ooooooo.....",
]
VAZIA = ["................", "................", "................", ".......oooooo...", *CORPO]
CHEIA = [
    ".........w.x....",
    ".....w.x.wrxw.x.",
    ".....wrx.wrxwrx.",
    "......oreerorro.", *CORPO]
VAZIA[3] = "......oeeeeeeo.."
desenho(VAZIA).save(T / "item/aljava.png")
desenho(CHEIA).save(T / "item/aljava_cheia.png")
# O espaço vazio: só o contorno, no cinza dos espaços do Curios.
cinza = Image.new("RGBA", (16, 16))
for y, l in enumerate(VAZIA):
    for x, c in enumerate(l):
        if c in "ost" or c == "e": cinza.putpixel((x, y), (85, 85, 85, 255))
cinza.save(T / "slot/empty_aljava_slot.png")
# O modelo: corpo de 3x9x4 em (0,0), boca de 3x2x4 em (0,14) e a flecha de 3x5 em (16,0).
random.seed(7)
m = Image.new("RGBA", (32, 32))
def couro(x0, y0, x1, y1, tons="dbbbl"):
    for y in range(y0, y1):
        for x in range(x0, x1): m.putpixel((x, y), cor(random.choice(tons)))
couro(4, 0, 7, 4, "e"); couro(7, 0, 10, 4, "dd"); couro(0, 4, 14, 13)
for x in range(14):
    m.putpixel((x, 12), cor("d")); m.putpixel((x, 7), cor("t" if x % 4 == 3 else "s"))
for y in range(4, 13):
    for x in (0, 4, 7, 11): m.putpixel((x, y), cor("d"))
couro(4, 14, 7, 18, "e"); couro(7, 14, 10, 18, "d"); couro(0, 18, 14, 20, "lhl")
for x in range(14): m.putpixel((x, 19), cor("b"))
for lado in (16, 19):
    for y, l in enumerate(["w.w", "wrx", "wrx", ".r.", ".r."]):
        for x, c in enumerate(l): m.putpixel((lado + x, y), cor(c))
m.save(T / "entity/aljava.png")
