package net.mirai.ranking.cliente;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.List;
import java.util.Map;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.mirai.ranking.Rede;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RegisterKeyMappingsEvent;
import net.neoforged.neoforge.client.settings.KeyConflictContext;
import net.neoforged.neoforge.client.settings.KeyModifier;
import net.neoforged.neoforge.common.NeoForge;
import org.lwjgl.glfw.GLFW;

/** Tecla e tela do ranking. Só é carregada no jogo do jogador. */
public final class Cliente {
    /** Shift+Tab: o Tab sozinho continua mostrando quem está online. */
    static final KeyMapping TECLA = new KeyMapping("key.survivalplus.ranking", KeyConflictContext.IN_GAME, KeyModifier.SHIFT,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_TAB, "key.categories.survivalplus");

    /** A última resposta do servidor: a tela reabre com ela enquanto a nova não chega. */
    static List<Rede.Tabela> tabelas = List.of();
    /** Há quanto tempo (ms) cada líder está no topo. */
    public static Map<String, Long> reinados = Map.of();

    private Cliente() {}

    public static void iniciar(IEventBus modBus) {
        modBus.addListener(RegisterKeyMappingsEvent.class, event -> event.register(TECLA));
        NeoForge.EVENT_BUS.addListener(ClientTickEvent.Post.class, event -> {
            while (TECLA.consumeClick()) abrir();
        });
        NeoForge.EVENT_BUS.addListener(ClientPlayerNetworkEvent.LoggingOut.class, event -> {
            tabelas = List.of();
            reinados = Map.of();
        });
    }

    public static void abrir() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) mc.setScreen(new TelaRanking());
    }

    public static void chegou(List<Rede.Tabela> novas) {
        tabelas = List.copyOf(novas);
    }
}
