package net.mirai.correcoes.cliente;

import com.seibel.distanthorizons.api.methods.events.abstractEvents.DhApiBeforeBufferRenderEvent;
import com.seibel.distanthorizons.api.objects.math.DhApiVec3f;
import com.seibel.distanthorizons.coreapi.DependencyInjection.ApiEventInjector;
import net.irisshaders.iris.compat.dh.IrisLodRenderProgram;

/**
 * Distant Horizons 3.5.0: para cada pedaço de terreno distante, o mod liga o programa dele, avisa o Iris, que troca pelo
 * programa do shader, e desliga os buffers no fim. São centenas de pedaços por quadro, e trocar de programa é das coisas
 * mais caras para o driver. Aqui a preparação acontece uma vez por passada, e de um pedaço para outro muda só a posição.
 *
 * <p>A imagem é a mesma: os programas, as posições e os desenhos são iguais, na mesma ordem. Ver
 * {@link net.mirai.correcoes.mixin.HorizonteLeveMixin}. Para desligar: {@code -Dsurvivalplus.horizonteLeve=false}.
 */
public final class HorizonteLeve {
    /** Público e mutável só para o medidor comparar com e sem, no mesmo jogo aberto. */
    public static volatile boolean ligado = Versao.confere("Horizonte leve", "horizonteLeve", "distanthorizons", "3.5.0");

    /** O programa do shader que recebeu a última posição; {@code null} sem shader. */
    private static IrisLodRenderProgram doShader;

    private HorizonteLeve() {}

    public static void novaPassada() {
        doShader = null;
    }

    public static void usou(IrisLodRenderProgram programa) {
        doShader = programa;
    }

    /** Manda a posição do pedaço para o programa do shader; {@code false} se quem desenha é o programa do próprio mod. */
    public static boolean posiciona(DhApiVec3f posicao) {
        if (doShader == null) {
            return false;
        }
        doShader.setModelPos(posicao);
        return true;
    }

    /** Só o Iris escuta o aviso de cada pedaço. Se outro mod escutar, tudo segue pelo caminho original. */
    public static boolean soOIrisEscuta() {
        for (var ouvinte : ApiEventInjector.INSTANCE.getAll(DhApiBeforeBufferRenderEvent.class)) {
            if (ouvinte != null && !ouvinte.getClass().getName().startsWith("net.irisshaders.iris.compat.dh.")) {
                return false;
            }
        }
        return true;
    }
}
