package net.mirai.correcoes.cliente;

/**
 * Minimapa do Xaero: o mapa inteiro, com as criaturas e as marcações, era redesenhado a cada quadro. Aqui ele é
 * redesenhado até 60 vezes por segundo, e nos quadros do meio vale o desenho anterior; a moldura, as coordenadas e a hora
 * seguem a cada quadro. Para desligar: {@code -Dsurvivalplus.minimapaLeve=false}.
 */
public final class MinimapaLeve {
    /** Público e mutável só para o medidor comparar com e sem, no mesmo jogo aberto. */
    public static volatile boolean ligado = Versao.confere("Minimapa leve", "minimapaLeve", "xaerominimap", "26.6.0");

    /** Um pouco menos que 1/60 s, para um jogo a 60 quadros redesenhar em todos. */
    private static final long INTERVALO = 15_000_000L;

    private static long ultimo;
    private static Object sessaoAntes;
    private static Object dimensaoAntes;
    private static int jeitoAntes;

    private MinimapaLeve() {}

    /** O desenho anterior ainda vale: é recente, e nada do que muda a cara do mapa mudou. */
    public static boolean aindaServe(Object sessao, Object dimensao, int largura, boolean norteFixo, int forma, boolean caverna) {
        long agora = System.nanoTime();
        int jeito = largura * 64 + forma * 4 + (norteFixo ? 2 : 0) + (caverna ? 1 : 0);
        if (ligado && agora - ultimo < INTERVALO && sessao == sessaoAntes && dimensao == dimensaoAntes && jeito == jeitoAntes) {
            return true;
        }
        ultimo = agora;
        sessaoAntes = sessao;
        dimensaoAntes = dimensao;
        jeitoAntes = jeito;
        return false;
    }
}
