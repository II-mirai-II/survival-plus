package net.mirai.fluidez.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import com.mojang.blaze3d.platform.Window;
import net.mirai.fluidez.Escala;
import net.mirai.fluidez.Resposta;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Window.class)
abstract class JanelaMixin {
    @Inject(method = "updateDisplay", at = @At("HEAD"))
    private void survivalplus$quadroEntregue(CallbackInfo ci) { Resposta.quadroEntregue(); }

    @ModifyReturnValue(method = {"getWidth", "getHeight"}, at = @At("RETURN"))
    private int survivalplus$tamanho(int v) { return Escala.tamanho(v); }
}
