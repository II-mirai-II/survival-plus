// Base dos fundos animados do livro de missões (mod Certain Questing Additions). Todos desenham em "pixels" grandes
// (a tela tem LINHAS fileiras), para combinar com o Minecraft, e ficam escuros: quests, linhas e textos vêm por cima.
// Uniforms do mod: size (px), scrollOffset/scrollSize (rolagem), time (segundos), zoom (16 = padrão).
#define LINHAS 252.0

float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }

float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * ruido(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return s;
}

// posição na tela em pixels grandes: x cresce para a direita, y para baixo, (0, 0) no canto de cima
vec2 tela() { return floor(texCoord0 * size / size.y * LINHAS); }
vec2 telaMax() { return vec2(size.x / size.y * LINHAS, LINHAS); }
// rolagem do capítulo (0 a 1 em cada eixo); camadas de perto andam mais
vec2 rolagem() { return vec2(scrollSize.x > 0.0 ? scrollOffset.x / scrollSize.x : 0.0, scrollSize.y > 0.0 ? scrollOffset.y / scrollSize.y : 0.0); }
vec2 camada(float perto) { return floor(tela() + rolagem() * perto * 60.0); }

// degraus de cor com pontilhado (bayer 4x4): degradê com cara de pixel art
float bayer(vec2 p) {
    ivec2 i = ivec2(mod(p, 4.0));
    int a = i.x + i.y * 4;
    float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
    return (m[a] + 0.5) / 16.0;
}
float degrau(float v, float n) { return (floor(v * n + bayer(tela()))) / n; }

// pontos espalhados numa grade, cada um com fase própria: devolve o brilho (0 a 1) do pixel
float pontos(vec2 p, float cel, float chance, float vel) {
    vec2 c = floor(p / cel);
    float r = h21(c + 3.7);
    if (r > chance) return 0.0;
    vec2 o = floor(h22(c) * (cel - 2.0)) + 1.0;
    vec2 d = abs(p - c * cel - o);
    float pisca = 0.55 + 0.45 * sin(time * vel * (0.5 + h11(r * 91.0)) + r * 400.0);
    return max(step(max(d.x, d.y), 0.5), 0.35 * step(d.x + d.y, 1.5)) * pisca;
}

// perfil de morros/montanhas: altura (em pixels) na coluna x
float serra(float x, float esc, float amp, float seed) {
    return amp * (0.65 * ruido(vec2(x / esc, seed)) + 0.25 * ruido(vec2(x / esc * 2.7, seed + 9.0)) + 0.10 * ruido(vec2(x / esc * 7.0, seed + 31.0)));
}
// escurece as bordas, para o meio do capítulo saltar
vec3 vinheta(vec3 c) { vec2 u = texCoord0 - 0.5; return c * (1.0 - 0.9 * dot(u, u)); }
