package net.mirai.titulos.cliente;

import com.mojang.blaze3d.platform.InputConstants;
import dev.ftb.mods.ftbquests.client.ClientQuestFile;
import dev.ftb.mods.ftbquests.client.gui.quests.QuestScreen;
import dev.ftb.mods.ftbquests.quest.Quest;
import dev.ftb.mods.ftbquests.quest.task.CheckmarkTask;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientPacketListener;
import net.mirai.titulos.EstadoCliente;
import net.mirai.titulos.Rede;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RegisterKeyMappingsEvent;
import net.neoforged.neoforge.client.settings.KeyConflictContext;
import net.neoforged.neoforge.client.settings.KeyModifier;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

/** Tecla e tela dos títulos. Só é carregada no jogo do jogador. */
public final class Cliente {
    /** Shift+L: o L sozinho abre o Livro de Missões, de onde vêm os títulos. */
    static final KeyMapping TECLA = new KeyMapping("key.titulos.abrir", KeyConflictContext.IN_GAME, KeyModifier.SHIFT,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_L, "key.categories.titulos");

    private static Quest ultima;

    private Cliente() {}

    public static void iniciar(IEventBus modBus) {
        modBus.addListener(RegisterKeyMappingsEvent.class, event -> event.register(TECLA));
        NeoForge.EVENT_BUS.addListener(ClientTickEvent.Post.class, event -> {
            while (TECLA.consumeClick()) abrir();
            leitura();
        });
        NeoForge.EVENT_BUS.addListener(ClientPlayerNetworkEvent.LoggingOut.class, event -> EstadoCliente.limpar());
    }

    public static void abrir() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) mc.setScreen(new TelaTitulos());
    }

    /** A missão de leitura aberta no livro: o time a marca uma vez só, e abrir é o que conta para cada um. */
    private static void leitura() {
        if (Minecraft.getInstance().screen == null || !ClientQuestFile.exists()) return;
        Quest aberta = ClientQuestFile.INSTANCE.getQuestScreen().map(QuestScreen::getViewedQuest).orElse(null);
        if (aberta == ultima) return;
        ultima = aberta;
        if (aberta == null || aberta.getTasks().stream().noneMatch(t -> t instanceof CheckmarkTask)) return;
        ClientPacketListener conexao = Minecraft.getInstance().getConnection();
        if (conexao != null && conexao.hasChannel(Rede.Leu.TYPE)) PacketDistributor.sendToServer(new Rede.Leu(aberta.id));
    }

    /** Chegou a lista nova: a tela aberta se refaz. */
    public static void atualizarTela() {
        if (Minecraft.getInstance().screen instanceof TelaTitulos tela) tela.refazer();
    }
}
