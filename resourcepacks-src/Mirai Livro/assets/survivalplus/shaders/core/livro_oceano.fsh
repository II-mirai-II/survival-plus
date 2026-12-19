#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Oceanos: luz da superfície, raios, bolhas e algas no fundo
void main() {
    vec2 p = tela(), m = telaMax();
    float v = p.y / m.y;
    vec3 c = mix(vec3(0.030, 0.135, 0.185), vec3(0.008, 0.028, 0.060), degrau(pow(v, 0.8), 14.0));
    vec2 q = camada(0.3);
    float raio = ruido(vec2((q.x + q.y * 0.55) / 15.0, time * 0.16)) * ruido(vec2((q.x + q.y * 0.55) / 6.0 + 50.0, time * 0.10));
    c += vec3(0.06, 0.18, 0.20) * degrau(smoothstep(0.22, 0.75, raio) * (1.0 - smoothstep(0.0, 0.75, v)), 6.0);
    vec2 w = q / 22.0 + vec2(time * 0.05, 0.0);
    float ca = 1.0 - abs(2.0 * ruido(w + ruido(w * 1.7 + time * 0.15)) - 1.0);
    c += vec3(0.03, 0.10, 0.11) * degrau(smoothstep(0.90, 1.0, ca), 3.0) * max(0.0, 0.8 - 1.2 * v);
    float x = p.x + rolagem().x * 45.0;
    float chao = m.y * 0.93 - floor(serra(floor(x / 2.0) * 2.0, 40.0, 16.0, 3.0));
    float col = floor(x / 5.0);
    float alt = h11(col + 11.0) > 0.52 ? 14.0 + 44.0 * h11(col) : 0.0;
    float dx = abs(x - col * 5.0 - 2.0 - floor(1.8 * sin(time * 0.9 + p.y * 0.11 + col)));
    if (p.y > chao - alt && dx < 1.2) c = mix(vec3(0.020, 0.105, 0.080), vec3(0.035, 0.165, 0.105), step(0.5, fract(p.y / 5.0)));
    if (p.y > chao) c = vec3(0.030, 0.058, 0.078) * (0.85 + 0.3 * h21(floor(vec2(x, p.y) / 2.0)));
    for (int i = 0; i < 2; i++) {
        float k = float(i);
        c += vec3(0.35, 0.75, 0.85) * pontos(camada(0.6 + 0.4 * k) + floor(vec2(sin(time * 0.8 + p.y * 0.05) * 3.0, time * (11.0 + 7.0 * k))), 36.0 - 8.0 * k, 0.32, 2.0) * 0.5;
    }
    fragColor = vec4(vinheta(c), 1.0);
}
