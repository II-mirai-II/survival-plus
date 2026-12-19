#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Início: céu de fim de tarde, estrelas e vaga-lumes dourados
void main() {
    vec2 p = tela(), m = telaMax();
    float v = p.y / m.y;
    vec3 c = mix(vec3(0.035, 0.045, 0.095), vec3(0.135, 0.085, 0.10), degrau(v * v, 10.0));
    float n = fbm(camada(0.2) / 60.0 + vec2(time * 0.012, 0.0));
    c += vec3(0.07, 0.045, 0.05) * degrau(smoothstep(0.45, 0.85, n), 5.0);
    c += vec3(0.55, 0.60, 0.80) * pontos(camada(0.15), 17.0, 0.35, 1.2) * (1.0 - v) * 0.7;
    for (int i = 0; i < 2; i++) {
        float k = float(i);
        vec2 q = camada(0.5 + 0.4 * k) + floor(vec2(sin(time * 0.35 + k) * 9.0, time * (3.0 + 2.0 * k)));
        c += vec3(1.0, 0.72, 0.28) * pontos(q, 44.0 - 12.0 * k, 0.40, 2.2) * (0.35 + 0.4 * v);
    }
    fragColor = vec4(vinheta(c), 1.0);
}
