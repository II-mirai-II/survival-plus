package net.mirai.escavar.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import neoforge.nl.requios.effortlessbuilding.buildpipeline.BuildPipelineClient;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;

/**
 * Com uma forma escolhida, o mod trava a quebra normal do jogo mesmo no bloco que ele próprio recusa (um baú, ou a pedra
 * sem picareta), e o clique não fazia nada. Aqui o bloco recusado volta a ser quebrado do jeito do jogo.
 */
@Mixin(targets = "neoforge.nl.requios.effortlessbuilding.NeoForgeClientSetup$GameEvents", remap = false)
abstract class CliqueRecusadoMixin {
    @WrapOperation(method = "onLeftClickBlock", at = @At(value = "INVOKE",
            target = "Lnet/neoforged/neoforge/event/entity/player/PlayerInteractEvent$LeftClickBlock;setCanceled(Z)V"))
    private static void escavar$liberar(PlayerInteractEvent.LeftClickBlock clique, boolean travar, Operation<Void> original) {
        boolean comecouUmaForma = BuildPipelineClient.getBuildState() != null;
        if (comecouUmaForma || BuildPipelineClient.shouldInterceptBreaking()) original.call(clique, travar);
    }
}
