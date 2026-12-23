package net.mirai.ranking.cliente;

import net.minecraft.Util;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.TextColor;
import net.minecraft.util.FastColor;
import net.minecraft.util.Mth;
import net.mirai.ranking.Campeao;

/** O título de campeão com um brilho que corre da coroa até a última letra. Feito de novo a cada quadro. */
public final class Brilho {
    /** De quanto em quanto tempo o brilho passa (ms), e quantas letras ele ocupa. */
    private static final int VOLTA = 2600;
    private static final float LARGURA = 3.0F;

    private Brilho() {}

    public static MutableComponent texto(Campeao campeao) {
        String letras = "♛ " + campeao.nome().getString();
        // A volta é um pouco maior que o texto: há uma pausa entre um brilho e outro.
        float centro = (Util.getMillis() % VOLTA) / (float) VOLTA * (letras.length() * 1.6F + 2 * LARGURA) - LARGURA;
        MutableComponent texto = Component.empty();
        for (int i = 0; i < letras.length(); i++) {
            float forca = Mth.clamp(1 - Math.abs(i - centro) / LARGURA, 0, 1);
            int cor = FastColor.ARGB32.lerp(forca, 0xFF000000 | campeao.cor(), 0xFF000000 | campeao.corDoBrilho()) & 0xFFFFFF;
            texto.append(Component.literal(letras.substring(i, i + 1)).withStyle(s -> s.withColor(TextColor.fromRgb(cor))));
        }
        return texto;
    }
}
