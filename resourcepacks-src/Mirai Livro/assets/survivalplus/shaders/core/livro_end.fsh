#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// End: vazio roxo, estrelas em camadas e ilhas flutuando
float ilha(vec2 q, float larg) {
    float x = floor(q.x / 2.0) * 2.0;
    if (abs(x) > larg) return 0.0;
    float b = 1.0 - (x * x) / (larg * larg);
    float cima = -floor(b * 3.0 + 2.0 * h11(x + 7.0));
    float baixo = floor(b * larg * 0.42 * (0.55 + 0.45 * ruido(vec2(x / 5.0, larg))));
    return q.y > cima && q.y < baixo ? (q.y < cima + 2.5 ? 2.0 : 1.0) : 0.0;
}
void main() {
    vec2 p = tela(), m = telaMax();
    vec2 u = camada(0.25) / 70.0;
    float n = fbm(u + vec2(time * 0.010, -time * 0.006) + 0.8 * fbm(u * 1.4 - time * 0.008));
    vec3 c = mix(vec3(0.022, 0.012, 0.045), vec3(0.135, 0.055, 0.19), degrau(smoothstep(0.30, 0.82, n), 9.0));
    c += vec3(0.02, 0.09, 0.09) * degrau(smoothstep(0.52, 0.85, fbm(u * 1.3 + 40.0)), 5.0);
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        c += mix(vec3(0.62, 0.48, 0.90), vec3(0.55, 0.95, 0.90), h11(k + 2.0)) * pontos(camada(0.15 + 0.25 * k) + vec2(31.0 * k), 13.0 + 8.0 * k, 0.40, 1.0 + k) * 0.6;
    }
    for (int i = 0; i < 4; i++) {
        float k = float(i);
        vec2 o = vec2(m.x * (0.10 + 0.27 * k), m.y * (0.24 + 0.55 * h11(k + 1.3))) - rolagem() * (14.0 + 10.0 * k);
        o.y += floor(2.5 * sin(time * 0.35 + k * 1.9));
        float il = ilha(p - floor(o), 18.0 + 15.0 * h11(k + 4.0));
        if (il > 0.5) c = il > 1.5 ? vec3(0.33, 0.33, 0.24) : vec3(0.17, 0.165, 0.13) * (0.8 + 0.35 * h21(floor((p - floor(o)) / 2.0)));
    }
    c += vec3(0.80, 0.35, 1.0) * pontos(camada(0.8) + floor(vec2(sin(time * 0.4) * 8.0, time * 4.0)), 40.0, 0.35, 3.0) * 0.5;
    fragColor = vec4(vinheta(c), 1.0);
}
