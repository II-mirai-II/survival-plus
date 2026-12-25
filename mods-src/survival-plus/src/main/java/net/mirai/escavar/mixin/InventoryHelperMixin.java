package net.mirai.escavar.mixin;

import neoforge.nl.requios.effortlessbuilding.utilities.InventoryHelper;
import net.mirai.escavar.Escavar;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/** A escolha e o gasto da ferramenta passam a ser os do {@link Escavar}, nos dois lados: a prévia usa o mesmo caminho. */
@Mixin(value = InventoryHelper.class, remap = false)
abstract class InventoryHelperMixin {
    @Inject(method = "hasCorrectToolForBlock", at = @At("HEAD"), cancellable = true)
    private static void escavar$tem(Player jogador, BlockState estado, CallbackInfoReturnable<Boolean> cir) {
        cir.setReturnValue(!estado.requiresCorrectToolForDrops() || !Escavar.ferramenta(jogador, estado).isEmpty());
    }

    @Inject(method = "findCorrectTool", at = @At("HEAD"), cancellable = true)
    private static void escavar$escolher(Player jogador, BlockState estado, CallbackInfoReturnable<ItemStack> cir) {
        ItemStack certa = Escavar.ferramenta(jogador, estado);
        cir.setReturnValue(certa.isEmpty() ? jogador.getMainHandItem() : certa);
    }

    @Inject(method = "damageCorrectTool", at = @At("HEAD"), cancellable = true)
    private static void escavar$gastar(Player jogador, BlockState estado, CallbackInfo ci) {
        if (jogador instanceof ServerPlayer noServidor) Escavar.gastar(noServidor, estado);
        ci.cancel();
    }
}
