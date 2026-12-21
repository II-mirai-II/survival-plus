package net.mirai.titulos.cliente;

import com.mojang.blaze3d.platform.InputConstants;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.mirai.titulos.EstadoCliente;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RegisterKeyMappingsEvent;
import net.neoforged.neoforge.client.settings.KeyConflictContext;
import net.neoforged.neoforge.client.settings.KeyModifier;
import net.neoforged.neoforge.common.NeoForge;
import org.lwjgl.glfw.GLFW;

/** Tecla e tela dos títulos. Só é carregada no jogo do jogador. */
public final class Cliente {
    /** Shift+L: o L sozinho abre o Livro de Missões, de onde vêm os títulos. */
    static final KeyMapping TECLA = new KeyMapping("key.titulos.abrir", KeyConflictContext.IN_GAME, KeyModifier.SHIFT,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_L, "key.categories.titulos");

    private Cliente() {}

    public static void iniciar(IEventBus modBus) {
        modBus.addListener(RegisterKeyMappingsEvent.class, event -> event.register(TECLA));
        NeoForge.EVENT_BUS.addListener(ClientTickEvent.Post.class, event -> {
            while (TECLA.consumeClick()) abrir();
        });
        NeoForge.EVENT_BUS.addListener(ClientPlayerNetworkEvent.LoggingOut.class, event -> EstadoCliente.limpar());
    }

    public static void abrir() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) mc.setScreen(new TelaTitulos());
    }

    /** Chegou a lista nova: a tela aberta se refaz. */
    public static void atualizarTela() {
        if (Minecraft.getInstance().screen instanceof TelaTitulos tela) tela.refazer();
    }
}
