#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Jornada (Overworld): noite de lua, nuvens quadradas e morros em camadas
void main() {
    vec2 p = tela(), m = telaMax();
    float v = p.y / m.y;
    vec3 c = mix(vec3(0.025, 0.045, 0.10), vec3(0.06, 0.12, 0.17), degrau(v, 12.0));
    c += vec3(0.75, 0.82, 0.95) * pontos(camada(0.1), 15.0, 0.30, 1.5) * (1.0 - smoothstep(0.2, 0.65, v)) * 0.7;
    vec2 lua = p - floor(vec2(m.x * 0.82, m.y * 0.17) - rolagem() * 8.0);
    float dl = max(abs(lua.x), abs(lua.y));
    c += vec3(0.16, 0.20, 0.26) * degrau(max(0.0, 1.0 - length(lua) / 62.0), 7.0);
    if (dl < 12.0) c = mix(vec3(0.62, 0.68, 0.76), vec3(0.48, 0.54, 0.64), step(0.62, h21(floor(lua / 4.0))));
    vec2 q = camada(0.3) + vec2(time * 2.2, 0.0);
    float nuv = step(0.60, ruido(floor(q / vec2(12.0, 6.0)) * vec2(0.31, 0.55))) * step(0.16, v) * step(v, 0.44);
    c = mix(c, vec3(0.16, 0.21, 0.29), nuv * 0.45);
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        float x = floor(p.x + rolagem().x * (18.0 + 26.0 * k)) + 400.0 * k;
        float topo = m.y * (0.66 + 0.11 * k) - floor(serra(floor(x / 2.0) * 2.0, 46.0 - 9.0 * k, 52.0 - 8.0 * k, 5.0 + k) / 2.0) * 2.0;
        float f = p.y - topo;
        vec3 t = mix(vec3(0.045, 0.095, 0.115), vec3(0.022, 0.055, 0.060), k / 2.0);
        if (f > 0.0) c = t + vec3(0.03, 0.065, 0.045) * step(f, 2.5) * (1.0 - 0.25 * k);
    }
    c += vec3(0.75, 1.0, 0.45) * pontos(camada(0.9) + floor(vec2(sin(time * 0.5) * 7.0, time * 1.5)), 38.0, 0.35, 2.5) * smoothstep(0.55, 0.85, v) * 0.55;
    fragColor = vec4(vinheta(c), 1.0);
}
