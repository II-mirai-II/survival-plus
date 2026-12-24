package net.mirai.escavar.mixin;

import neoforge.nl.requios.effortlessbuilding.buildpipeline.BuildPipeline;
import neoforge.nl.requios.effortlessbuilding.buildpipeline.ConstraintSystem;
import neoforge.nl.requios.effortlessbuilding.utilities.BlockSet;
import net.mirai.escavar.Escavar;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = ConstraintSystem.class, remap = false)
abstract class ConstraintSystemMixin {
    /** Todas as saídas do método, inclusive a do criativo. */
    @Inject(method = "processBlocks", at = @At("RETURN"))
    private void escavar$filtrar(BlockSet blocos, Player jogador, BuildPipeline.BuildState acao, CallbackInfo ci) {
        if (jogador instanceof ServerPlayer noServidor) Escavar.filtrar(blocos, noServidor, acao == BuildPipeline.BuildState.BREAKING);
    }
}
