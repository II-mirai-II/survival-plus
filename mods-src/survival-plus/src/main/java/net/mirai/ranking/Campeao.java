package net.mirai.ranking;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.TextColor;
import org.jetbrains.annotations.Nullable;

/**
 * O título de quem está em 1º lugar num placar. É emprestado: vale enquanto a pessoa estiver no topo, e evolui com o
 * tempo de reinado. Não dá efeito nenhum, porque a vantagem de liderar já é o prêmio do placar.
 *
 * @param nivel 1 ao chegar ao topo, 2 com três dias seguidos nele, 3 com sete
 */
public record Campeao(Categoria categoria, int nivel) {
    /** Ponto, e não barra: o id também vai no comando {@code /titulo usar}. */
    public static final String PREFIXO = "topo.";
    public static final int NIVEIS = 3;
    public static final long DIA = 86_400_000L;

    /** Vale também para o tempo de uso dos títulos comuns. */
    public static int nivel(long reinadoMs) {
        return reinadoMs >= 7 * DIA ? 3 : reinadoMs >= 3 * DIA ? 2 : 1;
    }

    public static Campeao de(Categoria categoria, long reinadoMs) {
        return new Campeao(categoria, nivel(reinadoMs));
    }

    /** {@code topo.<placar>.<nível>}, como vai pela rede. */
    public String id() {
        return chave() + "." + nivel;
    }

    /** {@code topo.<placar>}, sem o nível. */
    public String chave() {
        return PREFIXO + categoria.id;
    }

    /** O mesmo placar com outra das três inscrições. */
    public Campeao com(int outroNivel) {
        return outroNivel == nivel ? this : new Campeao(categoria, outroNivel);
    }

    /** Lê {@code topo.<placar>} ou {@code topo.<placar>.<nível>}; {@code null} se não for um título de campeão. */
    public static @Nullable Campeao ler(@Nullable String id) {
        if (id == null || !id.startsWith(PREFIXO)) return null;
        String[] partes = id.split("\\.");
        Categoria c = partes.length < 2 ? null : Categoria.porId(partes[1]);
        if (c == null) return null;
        int nivel = partes.length > 2 && partes[2].matches("[1-" + NIVEIS + "]") ? partes[2].charAt(0) - '0' : 1;
        return new Campeao(c, nivel);
    }

    /** O nome sem cor nem coroa. */
    public MutableComponent nome() {
        return Component.translatable("ranking.campeao." + categoria.id + "." + nivel);
    }

    /** Com a coroa e a cor do nível. É o do chat e do Tab; no jogo, {@code cliente.Brilho} o faz cintilar. */
    public MutableComponent texto() {
        return Component.literal("♛ ").append(nome()).withStyle(s -> s.withColor(TextColor.fromRgb(cor())));
    }

    /** Os três nomes, um por linha: os já alcançados na cor deles, os outros em cinza com o tempo que falta cumprir. */
    public MutableComponent niveis() {
        MutableComponent texto = Component.empty();
        for (int n = 1; n <= NIVEIS; n++) {
            Campeao c = new Campeao(categoria, n);
            if (n > 1) texto.append("\n");
            texto.append(n <= nivel ? c.texto() : Component.translatable("ranking.campeao.falta", c.nome(), n == 2 ? 3 : 7).withStyle(ChatFormatting.DARK_GRAY));
        }
        return texto;
    }

    /** Ouro, brasa e astral. */
    public int cor() {
        return switch (nivel) {
            case 1 -> 0xFFC83D;
            case 2 -> 0xFF7A3C;
            default -> 0xB58CFF;
        };
    }

    /** A cor do brilho que corre pelas letras. */
    public int corDoBrilho() {
        return switch (nivel) {
            case 1 -> 0xFFF6C8;
            case 2 -> 0xFFE066;
            default -> 0x8CF5FF;
        };
    }
}
