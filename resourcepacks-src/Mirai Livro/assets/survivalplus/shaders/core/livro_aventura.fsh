#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Aventura: serras na neblina sob um céu vermelho, com as ruínas de uma torre
float torre(vec2 q) {
    float l = abs(q.x);
    if (q.y < -46.0 || q.y > 60.0) return 0.0;
    float corpo = step(l, 7.0) * step(-38.0, q.y);
    float topo = step(l, 9.0) * step(-44.0, q.y) * step(q.y, -36.0);
    float ameia = step(l, 9.0) * step(q.y, -44.0) * step(mod(q.x + 9.0, 6.0), 2.5);
    float janela = step(l, 1.5) * step(-32.0, q.y) * step(q.y, -26.0);
    return max(max(corpo, topo), ameia) + janela;
}
void main() {
    vec2 p = tela(), m = telaMax();
    float v = p.y / m.y;
    vec3 c = mix(vec3(0.050, 0.028, 0.055), vec3(0.205, 0.075, 0.070), degrau(smoothstep(0.0, 0.75, v), 12.0));
    c += vec3(0.70, 0.55, 0.60) * pontos(camada(0.1), 17.0, 0.28, 1.4) * (1.0 - smoothstep(0.1, 0.5, v)) * 0.6;
    for (int i = 0; i < 4; i++) {
        float k = float(i);
        float x = p.x + rolagem().x * (12.0 + 18.0 * k) + 300.0 * k;
        float topo = m.y * (0.56 + 0.12 * k) - floor(serra(floor(x), 34.0 - 3.0 * k, 74.0 - 13.0 * k, 11.0 + 3.0 * k));
        vec3 t = mix(vec3(0.135, 0.058, 0.072), vec3(0.030, 0.020, 0.034), k / 3.0);
        if (i == 2) {
            vec2 b = vec2(floor(m.x * 0.20 - rolagem().x * 48.0), m.y * 0.66);
            float tr = torre(floor(p - b));
            if (tr > 0.5) c = tr > 1.5 ? vec3(0.95, 0.55, 0.18) * (0.65 + 0.12 * sin(time * 7.0) + 0.08 * sin(time * 11.3)) : t * 1.05;
        }
        if (p.y > topo) c = t;
        float nev = fbm(vec2(x / 48.0 + time * (0.012 + 0.008 * k), p.y / 16.0 + k * 7.0));
        float faixa = exp(-pow((p.y - m.y * (0.62 + 0.11 * k)) / 17.0, 2.0));
        c += vec3(0.11, 0.065, 0.075) * degrau(smoothstep(0.35, 0.8, nev) * faixa, 5.0) * (1.0 - 0.18 * k);
    }
    c += vec3(1.0, 0.42, 0.20) * pontos(camada(0.9) + floor(vec2(-time * 3.0, time * 5.0)), 46.0, 0.35, 3.0) * 0.5;
    fragColor = vec4(vinheta(c), 1.0);
}
