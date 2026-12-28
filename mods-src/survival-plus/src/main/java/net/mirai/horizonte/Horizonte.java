package net.mirai.horizonte;

import java.util.concurrent.atomic.AtomicInteger;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.components.toasts.SystemToast;
import net.minecraft.network.chat.Component;
import net.neoforged.fml.ModList;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.common.NeoForge;

/**
 * Horizonte: avisa, com o jogo aberto, que o terreno distante (Distant Horizons) está chegando do servidor. Na primeira
 * vez, montar tudo ocupa o processador por uns 3 minutos: sem o aviso, parece que o jogo ficou pesado de vez. Aparece uma vez por entrada no servidor, no começo e no fim, e só se houver bastante a receber.
 */
public final class Horizonte {
    /** De quanto em quanto tempo os pedidos são contados, em ticks. */
    private static final int JANELA = 20 * 5;
    /** Pedidos numa janela para contar como "baixando o mapa". Numa base cheia, chegam uns 60 (medido em 28/12/2026). */
    private static final int BASTANTE = 30;
    /** Só avisa se o mapa começar a chegar logo na entrada: quem viaja para longe também recebe pedaços novos. */
    private static final int JANELAS_DE_ENTRADA = 12;
    /** Menos que isto por duas janelas seguidas, e o mapa chegou. */
    private static final int QUASE_NADA = 15;
    private static final SystemToast.SystemToastId AVISO = new SystemToast.SystemToastId(12_000L);

    private enum Fase { OLHANDO, RECEBENDO, PRONTO }

    private static final AtomicInteger pedidos = new AtomicInteger();
    private static Fase fase = Fase.OLHANDO;
    private static int ticks;
    /** Janelas seguidas que confirmam a troca de fase. */
    private static int seguidas;
    private static int janelas;

    private Horizonte() {}

    public static void liga() {
        if (!ModList.get().isLoaded("distanthorizons")) {
            return;
        }
        NeoForge.EVENT_BUS.addListener(ClientPlayerNetworkEvent.LoggingIn.class, e -> zera());
        NeoForge.EVENT_BUS.addListener(ClientTickEvent.Post.class, e -> confere(Minecraft.getInstance()));
    }

    /** O Distant Horizons pediu mais um pedaço do mapa ao servidor. */
    public static void pediu() {
        pedidos.incrementAndGet();
    }

    private static void zera() {
        pedidos.set(0);
        fase = Fase.OLHANDO;
        ticks = seguidas = janelas = 0;
    }

    private static void confere(Minecraft jogo) {
        if (fase == Fase.PRONTO || jogo.player == null || ++ticks < JANELA) {
            return;
        }
        ticks = 0;
        int nesta = pedidos.getAndSet(0);
        boolean olhando = fase == Fase.OLHANDO;
        if (olhando && seguidas == 0 && ++janelas > JANELAS_DE_ENTRADA) {
            fase = Fase.PRONTO;
            return;
        }
        seguidas = (olhando ? nesta >= BASTANTE : nesta < QUASE_NADA) ? seguidas + 1 : 0;
        if (seguidas == 2) {
            seguidas = 0;
            fase = olhando ? Fase.RECEBENDO : Fase.PRONTO;
            avisa(jogo, olhando ? "chegando" : "pronto");
        }
    }

    private static void avisa(Minecraft jogo, String qual) {
        String chave = "survivalplus.horizonte." + qual;
        jogo.getToasts().addToast(SystemToast.multiline(jogo, AVISO, Component.translatable(chave), Component.translatable(chave + ".texto")));
    }
}
