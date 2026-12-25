package net.mirai.titulos;

import java.util.Locale;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.mirai.ranking.Campeao;
import org.jetbrains.annotations.Nullable;

/**
 * O que aparece abaixo do nick. Cada título tem três inscrições, como os de campeão do ranking: a do nome e as que abrem
 * com três e com sete dias de uso. O efeito é o mesmo nas três.
 */
public record Inscricao(Titulo titulo, int nivel) {
    /** {@code <título>} ou {@code <título>.<nível>}: vai pela rede e no comando {@code /titulo usar}. */
    public String id() {
        return nivel == 1 ? titulo.id : titulo.id + "." + nivel;
    }

    /** {@code null} se não for um título comum. Sem o nível no id, é a primeira. */
    public static @Nullable Inscricao ler(@Nullable String id) {
        if (id == null) return null;
        int ponto = id.indexOf('.');
        Titulo t = Titulo.porId(ponto < 0 ? id : id.substring(0, ponto));
        return t == null ? null : new Inscricao(t, Math.max(1, nivelNoId(id, 1)));
    }

    /** O nível escrito depois do último ponto, ou 0. {@code partes} é quantos pontos vêm antes dele. */
    static int nivelNoId(String id, int partes) {
        String[] p = id.split("\\.");
        return p.length == partes + 1 && p[partes].matches("[1-" + Campeao.NIVEIS + "]") ? p[partes].charAt(0) - '0' : 0;
    }

    /** Dias de uso (ou de topo, no ranking) que abrem o nível. */
    public static int dias(int nivel) {
        return nivel == 2 ? 3 : 7;
    }

    /** "1,4", na escrita do idioma do computador. */
    public static String emDias(long ms) {
        return String.format(Locale.getDefault(), "%.1f", Math.floor(ms * 10.0 / Campeao.DIA) / 10);
    }

    /** O nome sem enfeite, na cor do título. */
    public MutableComponent nome() {
        return Component.translatable("titulos.titulo." + id()).withStyle(titulo.cor);
    }

    /** Com uma estrela no nível 2 e duas no 3. É o do nick, do Tab, do chat e da tela. */
    public MutableComponent texto() {
        if (nivel == 1) return nome();
        MutableComponent texto = Component.literal("✦ ").withStyle(titulo.cor).append(nome());
        return nivel == 2 ? texto : texto.append(" ✦");
    }

    /** As três, uma por linha: as abertas na cor do título, as outras em cinza com o tempo que falta cumprir. */
    public static MutableComponent lista(Titulo t, int aberto) {
        MutableComponent texto = Component.empty();
        for (int n = 1; n <= Campeao.NIVEIS; n++) {
            Inscricao i = new Inscricao(t, n);
            if (n > 1) texto.append("\n");
            texto.append(n <= aberto ? i.texto()
                    : Component.translatable("titulos.inscricao.falta", Component.translatable("titulos.titulo." + i.id()), dias(n)).withStyle(ChatFormatting.DARK_GRAY));
        }
        return texto;
    }
}
