#version 330

in vec2 texCoord0;
out vec4 fragColor;

#moj_import <certain_questing_additions:background_compat.glsl>
#moj_import <survivalplus:livro.glsl>

// Ice and Fire: fogo de um lado, gelo do outro e a tempestade dos dragões de raio na divisa
// o raio em ziguezague: pontos sorteados a cada 14 fileiras, ligados por retas
float raioX(float y, float s) {
    float i = floor(y / 14.0);
    float a = h11(i * 1.7 + s * 5.3) - 0.5, b = h11((i + 1.0) * 1.7 + s * 5.3) - 0.5;
    return floor(telaMax().x * (0.46 + 0.08 * h11(s + 3.0)) + mix(a, b, fract(y / 14.0)) * 40.0);
}
void main() {
    vec2 p = tela(), m = telaMax();
    float v = p.y / m.y;
    vec2 q = camada(0.3);
    float div = p.x / m.x + (fbm(vec2(p.y / 34.0, time * 0.05)) - 0.47) * 0.42 - rolagem().x * 0.05;
    float g = smoothstep(0.36, 0.64, div);
    float nf = fbm(q / 44.0 + vec2(0.0, time * 0.05));
    float ng = fbm(q / 50.0 + vec2(time * 0.02, -time * 0.01));
    vec3 fogo = mix(vec3(0.055, 0.014, 0.012), vec3(0.30, 0.085, 0.020), degrau(nf * 0.75 + v * 0.45 - 0.22, 11.0));
    vec3 gelo = mix(vec3(0.012, 0.030, 0.065), vec3(0.085, 0.185, 0.270), degrau(ng * 0.75 + v * 0.35 - 0.18, 11.0));
    vec3 c = mix(fogo, gelo, degrau(g, 8.0));
    float x = floor(p.x / 2.0) * 2.0 + floor(rolagem().x * 40.0);
    float topo = m.y * 0.90 - floor(serra(x, 24.0, 44.0, 8.0));
    // cristais: cunhas de alturas e inclinações diferentes, uma por trás da outra
    float cristal = m.y * 0.955;
    for (int i = 0; i < 2; i++) {
        float lg = 17.0 + 8.0 * float(i), cx = floor(x / lg);
        float r = h11(cx + 40.0 * float(i)), meio = (0.35 + 0.3 * r) * lg;
        float dc = x - cx * lg - meio;
        cristal = min(cristal, m.y * 0.955 - floor(max(0.0, (14.0 + 40.0 * r) * (1.0 - abs(dc) / (dc < 0.0 ? meio : lg - meio)))));
    }
    float ch = mix(topo, cristal, step(0.5, g));
    if (p.y > ch) c = mix(vec3(0.075, 0.026, 0.020), vec3(0.085, 0.190, 0.275), step(0.5, g)) * (p.y < ch + 2.0 ? 1.9 : 1.0);
    // relâmpagos: um clarão de vez em quando, com o raio descendo na divisa
    float ciclo = floor(time / 5.0), dt = fract(time / 5.0) * 5.0;
    float luz = (h11(ciclo) > 0.35) ? exp(-dt * 5.0) + 0.6 * exp(-abs(dt - 0.28) * 16.0) : 0.0;
    c += vec3(0.16, 0.10, 0.28) * luz * exp(-pow((div - 0.5) * 4.0, 2.0));
    float ax = raioX(floor(p.y), ciclo), bx = raioX(floor(p.y) + 1.0, ciclo);
    if (p.x >= min(ax, bx) - 0.5 && p.x <= max(ax, bx) + 1.5 && p.y < m.y * 0.78) c += vec3(0.75, 0.62, 1.0) * luz;
    for (int i = 0; i < 2; i++) {
        float k = float(i);
        c += vec3(1.0, 0.48, 0.12) * pontos(camada(0.5 + 0.4 * k) + floor(vec2(sin(time * 0.7 + p.y * 0.03) * 5.0, time * (10.0 + 7.0 * k))), 28.0 - 5.0 * k, 0.42, 4.0) * (1.0 - g) * 0.75;
        c += vec3(0.75, 0.92, 1.0) * pontos(camada(0.5 + 0.4 * k) + floor(vec2(sin(time * 0.5 + p.y * 0.04) * 6.0, -time * (7.0 + 5.0 * k))), 24.0 - 5.0 * k, 0.45, 1.0) * g * 0.7;
    }
    fragColor = vec4(vinheta(c), 1.0);
}
