package net.mirai.correcoes.cliente;

import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexFormat;
import com.mojang.logging.LogUtils;
import java.lang.invoke.MethodHandle;
import java.lang.invoke.MethodHandles;
import java.lang.reflect.Field;
import org.lwjgl.system.MemoryStack;
import org.slf4j.Logger;

/**
 * Diz se o caminho rápido do Sodium para desenhar criaturas pode valer com shader ligado (ver
 * {@link net.mirai.correcoes.mixin.CriaturasRapidasMixin}).
 *
 * <p>Só liga se as três peças existirem: o formato de criaturas do Iris, a marca {@code skipEndVertexOnce} dele e o
 * {@code sodium$push}. Se uma atualização mudar qualquer uma, tudo volta ao caminho lento, e o jogo abre normalmente.
 * Para desligar à mão: {@code -Dsurvivalplus.criaturasRapidas=false} nos argumentos do Java.
 */
public final class CriaturasRapidas {
    private static final Logger LOG = LogUtils.getLogger();

    /** O formato com que o Iris troca o {@code NEW_ENTITY} quando há shader; {@code null} deixa tudo desligado. */
    private static final VertexFormat FORMATO_DO_IRIS;
    private static final MethodHandle PULAR_ULTIMO_VERTICE;

    static {
        VertexFormat formato = null;
        MethodHandle pular = null;
        if (Boolean.parseBoolean(System.getProperty("survivalplus.criaturasRapidas", "true"))) {
            try {
                BufferBuilder.class.getDeclaredMethod("sodium$push", MemoryStack.class, long.class, int.class, VertexFormat.class);
                Field marca = BufferBuilder.class.getDeclaredField("skipEndVertexOnce");
                marca.setAccessible(true);
                pular = MethodHandles.lookup().unreflectSetter(marca);
                formato = (VertexFormat) Class.forName("net.irisshaders.iris.vertices.IrisVertexFormats").getField("ENTITY").get(null);
                LOG.info("Criaturas com shader: caminho rápido do Sodium ligado");
            } catch (ReflectiveOperationException | LinkageError | RuntimeException e) {
                formato = null;
                LOG.warn("Criaturas com shader: caminho rápido desligado, o Sodium ou o Iris mudou ({})", e.toString());
            }
        }
        FORMATO_DO_IRIS = formato;
        PULAR_ULTIMO_VERTICE = pular;
    }

    private CriaturasRapidas() {}

    /** O buffer está no formato de criaturas do Iris, e o caminho rápido pode ser usado nele. */
    public static boolean vale(VertexFormat doBuffer) {
        return doBuffer == FORMATO_DO_IRIS && FORMATO_DO_IRIS != null;
    }

    /** O Sodium quer escrever em {@code pedido}: serve se o Iris sabe converter dali para o formato do buffer. */
    public static boolean aceita(VertexFormat pedido, VertexFormat doBuffer) {
        return pedido == DefaultVertexFormat.NEW_ENTITY && vale(doBuffer);
    }

    /** Os vértices do Sodium já saem completos: o Iris não deve calcular de novo os dados do último. */
    public static void pularUltimoVertice(BufferBuilder buffer) {
        try {
            PULAR_ULTIMO_VERTICE.invokeExact(buffer, true);
        } catch (Throwable e) {
            throw new IllegalStateException(e);
        }
    }
}
