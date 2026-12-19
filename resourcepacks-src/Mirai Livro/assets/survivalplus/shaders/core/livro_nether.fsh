#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Nether: teto de netherrack, mar de lava e brasas subindo
void main() {
    vec2 p = tela(), m = telaMax();
    float v = p.y / m.y;
    float fum = fbm(camada(0.3) / 52.0 + vec2(time * 0.01, time * 0.035));
    vec3 c = mix(vec3(0.060, 0.012, 0.018), vec3(0.21, 0.048, 0.022), degrau(v * 0.75 + (fum - 0.45) * 0.55, 12.0));
    float x = floor((p.x + rolagem().x * 30.0) / 3.0) * 3.0;
    float teto = serra(x, 30.0, 46.0, 2.0) + 12.0 * step(0.8, h11(x));
    if (p.y < teto) c = vec3(0.075, 0.018, 0.022) * (0.75 + 0.5 * h21(floor((p + rolagem() * 30.0) / 3.0)));
    float lava = m.y * 0.90 + floor(2.0 * sin(p.x * 0.05 + time * 0.6) + 1.5 * sin(p.x * 0.13 - time * 0.9));
    c += vec3(0.42, 0.13, 0.02) * degrau(smoothstep(m.y * 0.45, lava, p.y) * 0.75, 9.0) * 0.55;
    if (p.y > lava) {
        float l = ruido(floor(vec2(p.x + rolagem().x * 45.0 + time * 3.0, p.y) / 3.0) * vec2(0.22, 0.5) + time * 0.12);
        c = mix(vec3(0.46, 0.13, 0.02), vec3(0.80, 0.36, 0.06), degrau(l, 5.0)) * (p.y < lava + 2.0 ? 1.25 : 0.9);
    }
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        vec2 q = camada(0.4 + 0.3 * k) + floor(vec2(sin(time * 0.6 + k * 2.0 + p.y * 0.02) * 6.0, time * (9.0 + 6.0 * k)));
        c += mix(vec3(1.0, 0.36, 0.06), vec3(1.0, 0.72, 0.25), k / 2.0) * pontos(q, 34.0 - 6.0 * k, 0.38, 4.0) * (0.25 + 0.55 * v);
    }
    fragColor = vec4(vinheta(c), 1.0);
}
