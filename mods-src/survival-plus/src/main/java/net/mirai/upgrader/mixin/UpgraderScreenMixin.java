package net.mirai.upgrader.mixin;

import net.execheinz.upgrader.client.UpgraderScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.mirai.upgrader.Regras;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Constant;
import org.spongepowered.asm.mixin.injection.ModifyArg;
import org.spongepowered.asm.mixin.injection.ModifyConstant;
import org.spongepowered.asm.mixin.injection.Redirect;

/** Três ajustes na tela: a espera em minutos, a lista por cima do inventário e o volume. */
@Mixin(UpgraderScreen.class)
abstract class UpgraderScreenMixin {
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
