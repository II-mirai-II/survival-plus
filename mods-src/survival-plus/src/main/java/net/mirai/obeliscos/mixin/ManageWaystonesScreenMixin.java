package net.mirai.obeliscos.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import net.blay09.mods.waystones.client.gui.screen.ManageWaystonesScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;

/**
 * Com os obeliscos de todos, a tela oferecia "remover para todos" em cada um. O servidor só obedece a quem está no
 * criativo: o obelisco voltava à lista, e o dono perdia o dele. Sem esse botão, a tela mostra o de esconder da própria lista.
 */
@Mixin(value = ManageWaystonesScreen.class, remap = false)
abstract class ManageWaystonesScreenMixin {
    @WrapOperation(method = "canDeleteWaystone", at = @At(value = "INVOKE",
            target = "Lnet/blay09/mods/waystones/core/WaystonePermissionManager;canEveryoneManageGlobalWaystones()Z"))
    private boolean obeliscos$esconderEmVezDeRemover(Operation<Boolean> original) {
        return false;
    }
}
