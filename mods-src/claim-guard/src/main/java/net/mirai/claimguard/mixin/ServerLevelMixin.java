package net.mirai.claimguard.mixin;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import net.mirai.claimguard.ClaimGuard;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import org.spongepowered.asm.mixin.Mixin;

@Mixin(ServerLevel.class)
abstract class ServerLevelMixin {
    @WrapMethod(method = "tickNonPassenger")
    private void claimguard$tick(Entity entity, Operation<Void> original) {
        Entity previous = ClaimGuard.begin(entity);
        try {
            original.call(entity);
        } finally {
            ClaimGuard.end(previous);
        }
    }

    @WrapMethod(method = "tickPassenger")
    private void claimguard$tickPassenger(Entity vehicle, Entity passenger, Operation<Void> original) {
        Entity previous = ClaimGuard.begin(passenger);
        try {
            original.call(vehicle, passenger);
        } finally {
            ClaimGuard.end(previous);
        }
    }
}
