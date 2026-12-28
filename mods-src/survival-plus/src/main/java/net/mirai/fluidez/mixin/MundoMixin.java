package net.mirai.fluidez.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.renderer.GameRenderer;
import net.mirai.fluidez.Escala;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;

/** Em volta do mundo inteiro, com a mão e o que os outros mods penduram nele. */
@Mixin(GameRenderer.class)
abstract class MundoMixin {
    @WrapOperation(method = "render", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/GameRenderer;renderLevel(Lnet/minecraft/client/DeltaTracker;)V"))
    private void survivalplus$mundo(GameRenderer jogo, DeltaTracker delta, Operation<Void> original) {
        Escala.antesDoMundo();
        try {
            original.call(jogo, delta);
        } finally {
            Escala.depoisDoMundo();
        }
    }
}
