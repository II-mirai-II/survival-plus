package net.mirai.fluidez;

import java.util.concurrent.locks.LockSupport;
import net.minecraft.client.Minecraft;
import org.lwjgl.glfw.GLFW;
import org.lwjgl.opengl.GL33C;

/**
 * Resposta rápida: quando a placa de vídeo é quem limita o FPS, o jogo lê o mouse, monta o quadro e o deixa numa fila
 * esperando a placa; o que chega à tela já nasce velho. Aqui a espera vem <b>antes</b> de ler o mouse, só o bastante para
 * o quadro ficar pronto quando a placa terminar o anterior. É a ideia do NVIDIA Reflex, mas com cercas do OpenGL
 * ({@code glFenceSync}), que o Sodium já usa em qualquer placa: serve em NVIDIA, AMD e Intel.
 *
 * <p>Quando a placa não é o limite (cena leve, VSync, limite de FPS), não há o que esperar, e só o mouse é relido na hora.
 */
public final class Resposta {
    private static final int QUADROS = 16;
    /** Nunca segura um quadro mais que isto, aconteça o que acontecer. */
    private static final long ESPERA_MAXIMA = 40_000_000L;
    private static final double FOLGA_MINIMA = 0.3e6, FOLGA_MAXIMA = 3e6;
    /** Depois de tantos quadros seguidos sem resposta das cercas, o driver não serve: fica só a releitura do mouse. */
    private static final int DESISTE_DEPOIS = 120;

    private static final long[] entrada = new long[QUADROS], entrega = new long[QUADROS], cerca = new long[QUADROS];
    private static final boolean[] aberto = new boolean[QUADROS], comTick = new boolean[QUADROS], faltou = new boolean[QUADROS];
    private static long proximo, semResposta; // próximo quadro; o primeiro que a placa ainda não terminou
    private static long fim, pendenteEm, ultimoTick;
    // Médias móveis, em nanossegundos: quanto a placa leva, quanto o processador leva (com e sem tick) e a folga.
    private static double placa = 8e6, processador = 7e6, comTickLeva = 11e6, folga = 0.8e6;
    private static boolean ligada = true, cercasServem = true, teveTick;
    private static int mudas;

    private Resposta() {}

    static void liga(boolean v) {
        if (v != ligada) esquece();
        ligada = v;
    }

    private static void esquece() {
        for (int i = 0; i < QUADROS; i++) { solta(i); aberto[i] = false; }
        semResposta = proximo;
        fim = 0;
        mudas = 0;
    }

    private static void solta(int i) {
        if (cerca[i] != 0) { GL33C.glDeleteSync(cerca[i]); cerca[i] = 0; }
    }

    /** O jogo começa um tick: esses quadros demoram mais no processador, e a espera precisa descontar isso. */
    public static void tick() { ultimoTick = System.nanoTime(); teveTick = true; }

    /** Antes de o quadro começar: espera o que der e lê o mouse. */
    public static void antesDoQuadro() {
        long agora = System.nanoTime();
        Fluidez.confere(agora);
        if (!ligada) return;
        // Só com um mundo aberto: nos menus e nas telas de carregamento não há o que ganhar.
        boolean jogando = Minecraft.getInstance().level != null;
        if (jogando && cercasServem) {
            colhe();
            if (fim > 0) espera(agora);
        }
        if (jogando) GLFW.glfwPollEvents();
        int i = (int) (proximo % QUADROS);
        entrada[i] = System.nanoTime();
        aberto[i] = jogando;
        teveTick = false;
    }

    private static void espera(long agora) {
        // O próximo tick vem 50 ms depois do último; perto disso, este quadro deve ter um.
        double leva = (agora - ultimoTick > 44_000_000L ? comTickLeva : processador) + folga;
        long alvo = alvo(agora, leva), falta;
        while ((falta = alvo - System.nanoTime()) > 0) {
            if (falta > 1_500_000L) LockSupport.parkNanos(500_000L);
            else Thread.onSpinWait();
            long antes = semResposta;
            colhe();
            if (semResposta != antes) alvo = alvo(agora, leva);
        }
    }

    /** A hora de começar: o quadro precisa ficar pronto quando a placa terminar tudo o que já tem na fila. */
    private static long alvo(long agora, double leva) {
        double livre = fim;
        for (long j = semResposta; j < proximo; j++) livre = Math.max(livre, entrada[(int) (j % QUADROS)]) + placa;
        return Math.min((long) (livre - leva), agora + ESPERA_MAXIMA);
    }

    /** Logo antes de o jogo usar o movimento do mouse: os ticks já passaram, e dá para usar um movimento mais novo. */
    public static void antesDoMouse() {
        if (ligada && aberto[(int) (proximo % QUADROS)]) GLFW.glfwPollEvents();
    }

    /** Quadro entregue à placa, antes da troca de telas. */
    public static void quadroEntregue() {
        int i = (int) (proximo % QUADROS);
        if (!ligada || !aberto[i]) return;
        if (cercasServem) {
            colhe();
            // A placa já tinha terminado tudo: ficou parada esperando este quadro. Mais folga na próxima vez.
            faltou[i] = semResposta == proximo && fim > 0;
            folga = Math.clamp(folga + (faltou[i] ? 0.10e6 : -0.01e6), FOLGA_MINIMA, FOLGA_MAXIMA);
            solta(i);
            cerca[i] = GL33C.glFenceSync(GL33C.GL_SYNC_GPU_COMMANDS_COMPLETE, 0);
        }
        entrega[i] = System.nanoTime();
        comTick[i] = teveTick;
        proximo++;
        if (semResposta + QUADROS - 2 < proximo) {
            // A cerca mais velha ia ser reaproveitada sem resposta: conta como muda e segue.
            int velha = (int) (semResposta % QUADROS);
            solta(velha);
            aberto[velha] = false;
            semResposta++;
            if (++mudas > DESISTE_DEPOIS) {
                cercasServem = false;
                esquece();
                Fluidez.LOG.warn("Fluidez: o driver de vídeo não responde às cercas; a resposta rápida só relê o mouse");
            }
        }
    }

    /** Vê o que a placa já terminou, sem esperar por ela. */
    private static void colhe() {
        while (semResposta < proximo) {
            int i = (int) (semResposta % QUADROS);
            if (!aberto[i] || cerca[i] == 0) { semResposta++; continue; }
            long agora = System.nanoTime();
            if (GL33C.glClientWaitSync(cerca[i], 0, 0) == GL33C.GL_TIMEOUT_EXPIRED) { pendenteEm = agora; return; }
            solta(i);
            // Terminou entre a última olhada e esta: fica com o meio.
            long terminou = pendenteEm > entrega[i] ? (pendenteEm + agora) / 2 : agora;
            double levou = terminou - Math.max(fim, entrada[i]);
            // Com a placa parada à espera do quadro, a conta inclui essa espera: só serve se der menos que a média.
            if (levou > 0 && levou < 100e6 && (!faltou[i] || levou < placa)) placa += (levou - placa) * 0.10;
            double montou = entrega[i] - entrada[i];
            if (montou > 0 && montou < 100e6) {
                if (comTick[i]) comTickLeva += (montou - comTickLeva) * 0.15;
                else processador += (montou - processador) * 0.08;
            }
            fim = terminou;
            aberto[i] = false;
            semResposta++;
            mudas = 0;
        }
    }
}
