package net.mirai.aljava.cliente;

import java.util.List;
import net.mirai.aljava.Aljava;
import net.mirai.survivalplus.SurvivalPlus;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.item.ItemProperties;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.event.lifecycle.FMLClientSetupEvent;
import net.neoforged.neoforge.client.event.EntityRenderersEvent;
import net.neoforged.neoforge.client.event.RegisterGuiLayersEvent;
import net.neoforged.neoforge.client.event.RegisterMenuScreensEvent;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import top.theillusivec4.curios.api.client.CuriosRendererRegistry;

/** O que só existe no jogo do jogador: a tela, o desenho no corpo e o contador ao lado da barra. */
public final class Cliente {
    private Cliente() {}

    public static void ligar(IEventBus modBus) {
        modBus.addListener(RegisterMenuScreensEvent.class, e -> e.register(Aljava.MENU.get(), TelaAljava::new));
        modBus.addListener(EntityRenderersEvent.RegisterLayerDefinitions.class, e -> e.registerLayerDefinition(ModeloAljava.CAMADA, ModeloAljava::criar));
        modBus.addListener(RegisterGuiLayersEvent.class, e -> e.registerAbove(VanillaGuiLayers.HOTBAR, id("aljava"), Cliente::contador));
        modBus.addListener(FMLClientSetupEvent.class, e -> e.enqueueWork(() -> {
            ItemProperties.register(Aljava.ITEM.get(), id("cheia"), (item, mundo, quem, semente) -> vazia(item) ? 0 : 1);
            CuriosRendererRegistry.register(Aljava.ITEM.get(), ModeloAljava::new);
        }));
    }

    static ResourceLocation id(String caminho) {
        return ResourceLocation.fromNamespaceAndPath(SurvivalPlus.ID, caminho);
    }

    static boolean vazia(ItemStack aljava) {
        return Aljava.conteudo(aljava).nonEmptyStream().findAny().isEmpty();
    }

    /** Com o arco ou a besta na mão: a próxima flecha e quantas esta arma ainda pode tirar da aljava. */
    private static void contador(GuiGraphics tela, DeltaTracker tempo) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.options.hideGui || !(mc.getCameraEntity() instanceof Player jogador) || jogador.isSpectator()) return;
        List<ItemStack> flechas = Aljava.flechasPara(jogador, jogador.getMainHandItem());
        if (flechas.isEmpty()) flechas = Aljava.flechasPara(jogador, jogador.getOffhandItem());
        if (flechas.isEmpty()) return;
        // Depois do que o jogo e o Bosses'Rise põem à direita da barra: a outra mão do canhoto e o contador de esquivas.
        int x = tela.guiWidth() / 2 + 91 + 30;
        int y = tela.guiHeight() - 19;
        ItemStack proxima = flechas.getFirst();
        int quantas = flechas.stream().mapToInt(ItemStack::getCount).sum();
        tela.renderItem(proxima, x, y);
        tela.renderItemDecorations(mc.font, proxima, x, y, String.valueOf(quantas));
    }
}
