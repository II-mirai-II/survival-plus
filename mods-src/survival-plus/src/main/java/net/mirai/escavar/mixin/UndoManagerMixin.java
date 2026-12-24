package net.mirai.escavar.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.llamalad7.mixinextras.sugar.Local;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import neoforge.nl.requios.effortlessbuilding.utilities.UndoManager;
import net.mirai.escavar.Escavar;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;

@Mixin(value = UndoManager.class, remap = false)
abstract class UndoManagerMixin {
    @WrapOperation(method = {"undo", "redo"}, at = @At(value = "INVOKE", target = "Ljava/util/Map;entrySet()Ljava/util/Set;"))
    private static Set<Map.Entry<BlockPos, UndoManager.BlockChange>> escavar$filtrar(Map<BlockPos, UndoManager.BlockChange> mudancas,
            Operation<Set<Map.Entry<BlockPos, UndoManager.BlockChange>>> original,
            @Local(argsOnly = true) ServerPlayer jogador, @Local ServerLevel mundo) {
        Map<BlockPos, UndoManager.BlockChange> permitidas = new LinkedHashMap<>(mudancas);
        permitidas.entrySet().removeIf(e -> !Escavar.podeDesfazer(jogador, mundo, e.getKey(), e.getValue()));
        return original.call(permitidas);
    }
}
