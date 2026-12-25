package net.mirai.aljava.cliente;

import net.mirai.aljava.MenuAljava;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Inventory;

/** O fundo é o do baú do jogo, com uma fileira só: acompanha o pacote de texturas de quem trocar. */
final class TelaAljava extends AbstractContainerScreen<MenuAljava> {
    private static final ResourceLocation FUNDO = ResourceLocation.withDefaultNamespace("textures/gui/container/generic_54.png");

    TelaAljava(MenuAljava menu, Inventory inventario, Component titulo) {
        super(menu, inventario, titulo);
        imageHeight = 132;
        inventoryLabelY = imageHeight - 94;
    }

    @Override
    public void render(GuiGraphics tela, int mouseX, int mouseY, float parcial) {
        super.render(tela, mouseX, mouseY, parcial);
        renderTooltip(tela, mouseX, mouseY);
    }

    @Override
    protected void renderBg(GuiGraphics tela, float parcial, int mouseX, int mouseY) {
        tela.blit(FUNDO, leftPos, topPos, 0, 0, imageWidth, 35);
        tela.blit(FUNDO, leftPos, topPos + 35, 0, 126, imageWidth, 96);
    }
}
