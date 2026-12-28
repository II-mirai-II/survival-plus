package net.mirai.fluidez.mixin;

import net.minecraft.client.MouseHandler;
import net.mirai.fluidez.Resposta;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(MouseHandler.class)
abstract class MouseMixin {
    @Inject(method = "handleAccumulatedMovement", at = @At("HEAD"))
    private void survivalplus$antesDoMouse(CallbackInfo ci) { Resposta.antesDoMouse(); }
}
