package net.mirai.fluidez.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import com.mojang.blaze3d.pipeline.RenderTarget;
import net.minecraft.client.Minecraft;
import net.mirai.fluidez.Escala;
import net.mirai.fluidez.Resposta;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** O começo de cada quadro e de cada tick, e o alvo em que o jogo desenha. */
@Mixin(Minecraft.class)
abstract class JogoMixin {
    @Inject(method = "run", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/Minecraft;runTick(Z)V"))
    private void survivalplus$antesDoQuadro(CallbackInfo ci) { Resposta.antesDoQuadro(); }

    @Inject(method = "tick", at = @At("HEAD"))
    private void survivalplus$tick(CallbackInfo ci) { Resposta.tick(); }

    @ModifyReturnValue(method = "getMainRenderTarget", at = @At("RETURN"))
    private RenderTarget survivalplus$alvo(RenderTarget doJogo) { return Escala.alvo(doJogo); }
}
