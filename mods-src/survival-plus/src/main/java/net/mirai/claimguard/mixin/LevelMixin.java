package net.mirai.claimguard.mixin;

import net.mirai.claimguard.ClaimGuard;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import org.jetbrains.annotations.Nullable;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(Level.class)
abstract class LevelMixin {
    @Inject(method = "setBlock(Lnet/minecraft/core/BlockPos;Lnet/minecraft/world/level/block/state/BlockState;II)Z", at = @At("HEAD"), cancellable = true)
    private void claimguard$setBlock(BlockPos pos, BlockState state, int flags, int recursion, CallbackInfoReturnable<Boolean> cir) {
        if (ClaimGuard.blocks((Level) (Object) this, pos)) {
            cir.setReturnValue(false);
        }
    }

    /** Antes do setBlock, o destroyBlock já solta os itens: barrar só lá multiplicaria o bloco. */
    @Inject(method = "destroyBlock(Lnet/minecraft/core/BlockPos;ZLnet/minecraft/world/entity/Entity;I)Z", at = @At("HEAD"), cancellable = true)
    private void claimguard$destroyBlock(BlockPos pos, boolean drop, @Nullable Entity entity, int recursion, CallbackInfoReturnable<Boolean> cir) {
        if (ClaimGuard.blocks((Level) (Object) this, pos)) {
            cir.setReturnValue(false);
        }
    }
}
