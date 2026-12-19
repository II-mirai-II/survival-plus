#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Ad Astra: espaço aberto, com um planeta de anéis e uma lua
vec3 planeta(vec3 c, vec2 q, float r, vec3 a, vec3 b, float giro) {
    float d = length(q);
    if (d > r) return c + a * 0.5 * degrau(max(0.0, 1.0 - (d - r) / 9.0), 4.0);
    float z = sqrt(max(0.0, r * r - d * d));
    float n = fbm(vec2(atan(q.x, z) * 3.2 + giro, q.y / r * 5.0) + 0.5 * fbm(vec2(giro, q.y / r * 3.0)));
    float luz = clamp(dot(normalize(vec3(q, z)), normalize(vec3(-0.6, -0.5, 0.55))), 0.0, 1.0);
    return mix(b, a, degrau(smoothstep(0.3, 0.75, n), 5.0)) * (0.12 + degrau(luz, 7.0) * 0.95);
}
void main() {
    vec2 p = tela(), m = telaMax();
    float n = fbm(camada(0.2) / 64.0 + time * 0.005);
    vec3 c = mix(vec3(0.010, 0.012, 0.028), vec3(0.060, 0.050, 0.125), degrau(smoothstep(0.4, 0.85, n), 7.0));
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        c += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.85, 0.65), k / 2.0) * pontos(camada(0.1 + 0.25 * k) + 19.0 * k, 11.0 + 9.0 * k, 0.42, 1.0 + k) * 0.75;
    }
    vec2 o = floor(vec2(m.x * 0.86, m.y * 0.24) - rolagem() * 20.0);
    vec2 q = p - o;
    float an = length(vec2(q.x + q.y * 0.25, q.y * 3.4 - q.x * 0.6));
    float anel = step(50.0, an) * step(an, 72.0) * (0.55 + 0.45 * step(0.35, h11(floor(an / 3.0))));
    float tras = step(0.0, -(q.y * 3.4 - q.x * 0.6));
    c = mix(c, vec3(0.36, 0.28, 0.22), anel * tras * 0.8);
    c = planeta(c, q, 33.0, vec3(0.46, 0.27, 0.17), vec3(0.26, 0.11, 0.10), time * 0.06);
    c = mix(c, vec3(0.42, 0.33, 0.26), anel * (1.0 - tras) * 0.8);
    c = planeta(c, p - floor(vec2(m.x * 0.10, m.y * 0.80) - rolagem() * 34.0), 17.0, vec3(0.34, 0.36, 0.42), vec3(0.20, 0.21, 0.26), time * 0.03);
    // estrela cadente
    float ci = floor(time / 7.0), dt = fract(time / 7.0) * 7.0;
    vec2 s = vec2(m.x * h11(ci + 1.0), m.y * 0.4 * h11(ci + 2.0)) + dt * vec2(120.0, 60.0);
    vec2 r = p - s;
    float al = dot(r, normalize(vec2(-2.0, -1.0)));
    c += vec3(0.8, 0.9, 1.0) * step(abs(r.x * 1.0 - r.y * 2.0) / 2.236, 0.9) * step(0.0, al) * max(0.0, 1.0 - al / 34.0) * step(dt, 1.6) * 0.8;
    fragColor = vec4(vinheta(c), 1.0);
}
