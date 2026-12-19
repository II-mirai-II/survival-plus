#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Tecnologia: planta azul de engenheiro com engrenagens encaixadas
float engrenagem(vec2 q, float r, float dentes, float a) {
    float d = length(q);
    if (d > r + 5.0) return 0.0;
    float an = atan(q.y, q.x) + a;
    float borda = r + 3.5 * smoothstep(-0.25, 0.25, cos(an * dentes));
    float linha = step(abs(d - borda), 1.0);
    linha = max(linha, step(abs(d - r * 0.74), 0.7));
    linha = max(linha, step(abs(d - r * 0.22), 0.8));
    float braco = abs(sin(an * 2.0)) * d * 0.5;
    linha = max(linha, step(braco, 1.0) * step(r * 0.22, d) * step(d, r * 0.74));
    return max(linha, 0.22 * step(d, borda));
}
void main() {
    vec2 p = tela(), m = telaMax();
    vec2 q = camada(0.4);
    float v = p.y / m.y;
    vec3 c = mix(vec3(0.020, 0.058, 0.110), vec3(0.034, 0.095, 0.155), degrau(fbm(q / 80.0), 7.0));
    vec2 g = mod(q, 12.0), G = mod(q, 60.0);
    if (min(g.x, g.y) < 1.0) c += vec3(0.008, 0.028, 0.036);
    if (min(G.x, G.y) < 1.0) c += vec3(0.018, 0.058, 0.070);
    vec2 o = -floor(rolagem() * 32.0);
    float t = time * 0.16;
    float e = engrenagem(p - o - floor(vec2(m.x * 0.11, m.y * 0.78)), 48.0, 16.0, t);
    e = max(e, engrenagem(p - o - floor(vec2(m.x * 0.11 + 66.0, m.y * 0.78 - 34.0)), 24.0, 8.0, -t * 2.0 + 0.2));
    e = max(e, engrenagem(p - o - floor(vec2(m.x * 0.88, m.y * 0.20)), 40.0, 14.0, -t * 1.2));
    e = max(e, engrenagem(p - o - floor(vec2(m.x * 0.88 - 61.0, m.y * 0.20 + 18.0)), 20.0, 7.0, t * 2.4 + 0.3));
    c = mix(c, vec3(0.115, 0.285, 0.330), e * 0.62);
    // pulsos correndo pelas linhas grandes da planta
    float lin = floor(q.y / 60.0), colu = floor(q.x / 60.0);
    float px = mod(time * 34.0 + 400.0 * h11(lin + 5.0), 520.0), py = mod(time * 26.0 + 400.0 * h11(colu + 8.0), 520.0);
    float rx = mod(px - mod(q.x, 520.0), 520.0), ry = mod(py - mod(q.y, 520.0), 520.0);
    if (G.y < 1.0 && h11(lin + 1.0) > 0.4) c += vec3(0.30, 0.75, 0.82) * exp(-rx / 12.0) * 0.8;
    if (G.x < 1.0 && h11(colu + 2.0) > 0.5) c += vec3(0.90, 0.60, 0.25) * exp(-ry / 12.0) * 0.7;
    fragColor = vec4(vinheta(c), 1.0);
}
