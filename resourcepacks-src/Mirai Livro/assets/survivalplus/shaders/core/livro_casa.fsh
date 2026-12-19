#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Casa: parede de tábuas à luz do fogo, com poeira no ar
void main() {
    vec2 p = tela(), m = telaMax();
    vec2 q = camada(0.35);
    float fil = floor(q.y / 16.0);
    float xx = q.x + h11(fil + 2.0) * 64.0;
    float tab = floor(xx / 64.0);
    float tom = h21(vec2(tab, fil));
    float veio = ruido(vec2(xx / 9.0, q.y * 0.9 + tom * 40.0));
    vec3 c = mix(vec3(0.098, 0.060, 0.040), vec3(0.135, 0.085, 0.055), degrau(0.55 * tom + 0.45 * veio, 5.0));
    if (mod(q.y, 16.0) < 1.0 || mod(xx, 64.0) < 1.0) c *= 0.55;
    vec2 pr = vec2(mod(xx, 64.0), mod(q.y, 16.0));
    if ((abs(pr.x - 4.0) < 1.0 || abs(pr.x - 60.0) < 1.0) && abs(pr.y - 8.0) < 1.0) c *= 0.6;
    float fogo = 0.88 + 0.07 * sin(time * 5.3) + 0.05 * sin(time * 8.9 + 1.0);
    float d1 = length((p - vec2(m.x * 0.12, m.y * 0.95)) / vec2(1.25, 1.0)) / m.y;
    float d2 = length((p - vec2(m.x * 0.88, m.y * 0.10)) / vec2(1.25, 1.0)) / m.y;
    float l = max(1.0 - d1 / 1.05, 0.0) * fogo + 0.75 * max(1.0 - d2 / 0.9, 0.0) * (1.76 - fogo);
    c *= 0.50 + 1.25 * degrau(l, 10.0);
    c += vec3(0.10, 0.042, 0.012) * degrau(l * l, 8.0);
    c += vec3(1.0, 0.78, 0.45) * pontos(camada(0.8) + floor(vec2(time * 2.0, time * 1.2 + sin(time * 0.3) * 8.0)), 40.0, 0.45, 1.5) * 0.28;
    fragColor = vec4(vinheta(c), 1.0);
}
