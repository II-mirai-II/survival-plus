package net.mirai.fluidez;

import java.util.function.IntConsumer;
import java.util.function.LongSupplier;
import net.neoforged.fml.loading.FMLConfig;
import org.lwjgl.glfw.GLFW;
import org.lwjgl.glfw.GLFWErrorCallback;

/**
 * A abertura do jogo sem a janela de carregamento do NeoForge ({@code earlyWindowControl = false} no fml.toml).
 *
 * Com aquela janela, numa placa NVIDIA (medido na GTX 1660), só a primeira imagem grande criada pelo jogo ganha o atalho
 * que descarta de uma vez o que está escondido. Mudou o tamanho (upscaler, F11, janela), e o mundo passa a sair uns 20%
 * mais devagar. Sem ela, todas ganham. Quem a desliga é o launcher, só em NVIDIA.
 *
 * Mas é ela quem pede ao driver o OpenGL mais novo e abre o jogo maximizado. Sem ela, o Minecraft pede o 3.2, e o Iris e
 * outros mods perdem recursos. Aqui o jogo faz os dois pedidos sozinho.
 */
public final class Abertura {
    private static final int[][] VERSOES = {{4, 6}, {4, 5}, {4, 4}, {4, 3}, {4, 2}, {4, 1}, {4, 0}, {3, 3}};

    private Abertura() {}

    private static boolean nossa() { return !FMLConfig.getBoolConfigValue(FMLConfig.ConfigValue.EARLY_WINDOW_CONTROL); }

    /** Cria a janela com a versão mais nova que a placa aceitar, como o NeoForge faz. `cria` devolve 0 quando não deu. */
    public static long abre(LongSupplier cria) {
        if (!nossa()) return cria.getAsLong();
        GLFW.glfwWindowHint(GLFW.GLFW_MAXIMIZED, GLFW.GLFW_TRUE);
        GLFWErrorCallback doJogo = GLFW.glfwSetErrorCallback(null); // o do jogo o fecharia na primeira recusa
        try {
            for (int[] v : VERSOES) {
                versao(v[0], v[1]);
                long janela = cria.getAsLong();
                if (janela == 0) continue;
                Fluidez.LOG.info("Fluidez: janela aberta com o OpenGL {}.{}", v[0], v[1]);
                return janela;
            }
        } finally {
            GLFW.glfwSetErrorCallback(doJogo);
        }
        versao(3, 2); // o que o Minecraft pediria
        return cria.getAsLong();
    }

    private static void versao(int maior, int menor) {
        GLFW.glfwWindowHint(GLFW.GLFW_CONTEXT_VERSION_MAJOR, maior);
        GLFW.glfwWindowHint(GLFW.GLFW_CONTEXT_VERSION_MINOR, menor);
    }

    /** Diz ao jogo o tamanho da janela maximizada. Em tela cheia, o que ela terá ao sair dela. */
    public static boolean posiciona(long janela, IntConsumer largura, IntConsumer altura, IntConsumer x, IntConsumer y) {
        if (!nossa()) return false;
        int[] px = new int[1], py = new int[1], l = new int[1], a = new int[1];
        if (GLFW.glfwGetWindowMonitor(janela) != 0) {
            GLFW.glfwGetMonitorWorkarea(GLFW.glfwGetPrimaryMonitor(), px, py, l, a);
            int barra = 31; // a do título fica dentro da área de trabalho
            py[0] += barra;
            a[0] -= barra;
        } else {
            GLFW.glfwGetWindowPos(janela, px, py);
            GLFW.glfwGetWindowSize(janela, l, a);
        }
        if (l[0] <= 0 || a[0] <= 0) return false;
        largura.accept(l[0]);
        altura.accept(a[0]);
        x.accept(px[0]);
        y.accept(py[0]);
        return true;
    }
}
