package net.mirai.upgrader.mixin;

import com.llamalad7.mixinextras.sugar.Local;
import java.util.ArrayList;
import java.util.List;
import net.execheinz.upgrader.client.UpgraderScreen;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.world.item.ItemStack;
import net.mirai.upgrader.Regras;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Constant;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyArg;
import org.spongepowered.asm.mixin.injection.ModifyConstant;
import org.spongepowered.asm.mixin.injection.Redirect;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Ajustes na tela: a espera em minutos, a lista por cima do inventário, o volume e os textos dos itens. */
@Mixin(UpgraderScreen.class)
abstract class UpgraderScreenMixin {
    @Shadow
    protected abstract void renderTooltip(GuiGraphics tela, int x, int y);

    /** Na 1.21.1, é a tela que pede o texto do item sob o mouse. O mod não pedia, nem no inventário nem na aposta. */
    @Inject(method = "render", at = @At(value = "INVOKE",
            target = "Lnet/execheinz/upgrader/client/UpgraderScreen;renderTargetTooltip(Lnet/minecraft/client/gui/GuiGraphics;II)V"))
    private void upgrader$textoDosItens(GuiGraphics tela, int x, int y, float parcial, CallbackInfo ci) {
        renderTooltip(tela, x, y);
    }

    /** Na lista de prêmios só apareciam o nome, o valor e a chance. O resto do texto do item vem embaixo. */
    @Redirect(method = "renderPicker", at = @At(value = "INVOKE",
            target = "Lnet/minecraft/client/gui/GuiGraphics;renderComponentTooltip(Lnet/minecraft/client/gui/Font;Ljava/util/List;II)V"))
    private void upgrader$textoCompleto(GuiGraphics tela, Font fonte, List<Component> linhas, int x, int y, @Local(name = "hovered") ItemStack item) {
        List<Component> texto = new ArrayList<>(linhas);
        List<Component> doItem = Screen.getTooltipFromItem(Minecraft.getInstance(), item);
        texto.addAll(doItem.subList(Math.min(1, doItem.size()), doItem.size()));
        if (!doItem.isEmpty()) texto.set(0, doItem.getFirst());
        tela.renderTooltip(fonte, texto, item.getTooltipImage(), item, x, y);
    }

    /** A espera chega a uma hora, e o botão a mostrava só em segundos. */
    @Redirect(method = "render", at = @At(value = "INVOKE",
            target = "Lnet/minecraft/network/chat/Component;translatable(Ljava/lang/String;[Ljava/lang/Object;)Lnet/minecraft/network/chat/MutableComponent;"))
    private MutableComponent upgrader$espera(String chave, Object[] segundos) {
        int s = (Integer) segundos[0];
        return Component.translatable("survivalplus.upgrader.espera", String.format("%d:%02d", s / 60, s % 60));
    }

    /** A lista ficava na mesma altura dos números das pilhas, que apareciam por cima dela. */
    @ModifyConstant(method = "renderPicker", constant = @Constant(floatValue = 300.0F))
    private float upgrader$listaPorCima(float altura) {
        return altura + 100.0F;
    }

    /** Todos os sons da tela: a roleta, os cliques e o resultado. */
    @ModifyArg(method = "playUi", index = 2, at = @At(value = "INVOKE",
            target = "Lnet/minecraft/client/resources/sounds/SimpleSoundInstance;forUI(Lnet/minecraft/sounds/SoundEvent;FF)Lnet/minecraft/client/resources/sounds/SimpleSoundInstance;"))
    private float upgrader$volumeDaTela(float volume) {
        return volume * Regras.VOLUME;
    }
}
