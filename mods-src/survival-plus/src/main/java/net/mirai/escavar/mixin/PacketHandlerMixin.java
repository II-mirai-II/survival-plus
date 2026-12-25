package net.mirai.escavar.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.llamalad7.mixinextras.sugar.Local;
import java.util.List;
import neoforge.nl.requios.effortlessbuilding.buildmode.BuildSettings;
import neoforge.nl.requios.effortlessbuilding.network.BreakBuildModePacket;
import neoforge.nl.requios.effortlessbuilding.network.PacketHandler;
import net.mirai.escavar.Escavar;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = PacketHandler.class, remap = false)
abstract class PacketHandlerMixin {
    @Inject(method = "handleBreakBuildMode", at = @At("HEAD"))
    private static void escavar$comecar(BreakBuildModePacket pedido, ServerPlayer jogador, CallbackInfo ci) {
        Escavar.comecar();
    }

    @Inject(method = "handleBreakBuildMode", at = @At("RETURN"))
    private static void escavar$terminar(BreakBuildModePacket pedido, ServerPlayer jogador, CallbackInfo ci) {
        Escavar.terminar(jogador);
    }

    /** O mod pula o que é ar: o bloco sem ferramenta passa pelo mesmo caminho. */
    @WrapOperation(method = "handleBreakBuildMode", at = @At(value = "INVOKE",
            target = "Lnet/minecraft/world/level/block/state/BlockState;isAir()Z"))
    private static boolean escavar$quebrar(BlockState estado, Operation<Boolean> original, @Local(argsOnly = true) ServerPlayer jogador) {
        return original.call(estado) || Escavar.parou(jogador, estado);
    }

    @WrapOperation(method = "handlePlaceBuildMode", at = @At(value = "INVOKE",
            target = "Lneoforge/nl/requios/effortlessbuilding/buildmode/BuildSettings;canPlaceAt(Lnet/minecraft/world/level/Level;Lnet/minecraft/core/BlockPos;Lneoforge/nl/requios/effortlessbuilding/buildmode/BuildSettings$ReplaceMode;Lnet/minecraft/world/item/ItemStack;)Z"))
    private static boolean escavar$trocar(Level mundo, BlockPos pos, BuildSettings.ReplaceMode modo, ItemStack outraMao,
                                          Operation<Boolean> original, @Local(argsOnly = true) ServerPlayer jogador) {
        return original.call(mundo, pos, modo, outraMao) && !Escavar.semFerramenta(jogador, mundo.getBlockState(pos));
    }

    @WrapOperation(method = {"handleBreakBuildMode", "handlePlaceBuildMode"}, at = @At(value = "INVOKE",
            target = "Lnet/minecraft/world/level/block/Block;getDrops(Lnet/minecraft/world/level/block/state/BlockState;Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/core/BlockPos;Lnet/minecraft/world/level/block/entity/BlockEntity;Lnet/minecraft/world/entity/Entity;Lnet/minecraft/world/item/ItemStack;)Ljava/util/List;"))
    private static List<ItemStack> escavar$itens(BlockState estado, ServerLevel mundo, BlockPos pos, BlockEntity dados, Entity quem,
                                                 ItemStack ferramenta, Operation<List<ItemStack>> original) {
        return original.call(estado, mundo, pos, dados, quem, ferramenta).stream()
                .filter(solto -> !Escavar.entregarInteiro((ServerPlayer) quem, solto)).toList();
    }
}
