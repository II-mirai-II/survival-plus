package net.mirai.correcoes.mixin;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import java.util.Optional;
import java.util.UUID;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import org.jetbrains.annotations.Nullable;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;

/**
 * Mowzie's Mobs 1.8.2: getLeader() procura o líder entre as criaturas a 32 blocos, e a Elokosa a chama duas vezes para
 * cada bloco em que poderia pousar. São milhares de buscas num tick só, e o servidor para por segundos.
 * Aqui a busca vale pelo tick inteiro. Trocar de líder no meio do tick refaz a busca.
 */
@Pseudo
@Mixin(targets = "com.bobmowzie.mowziesmobs.server.entity.elokosa.EntityElokosaFollower")
abstract class ElokosaFollowerMixin {
    @Unique private long correcoes$searchedAt = Long.MIN_VALUE;
    @Unique @Nullable private UUID correcoes$searchedFor;
    @Unique @Nullable private LivingEntity correcoes$found;

    @Shadow public abstract Optional<UUID> getLeaderUUID();

    @WrapMethod(method = "getLeader")
    private LivingEntity correcoes$searchOncePerTick(Operation<LivingEntity> original) {
        UUID wanted = getLeaderUUID().orElse(null);
        if (wanted == null) {
            correcoes$found = null;
            correcoes$searchedFor = null;
            return null;
        }
        long now = ((Entity) (Object) this).level().getGameTime();
        if (now != correcoes$searchedAt || !wanted.equals(correcoes$searchedFor)) {
            correcoes$found = original.call();
            correcoes$searchedFor = wanted;
            correcoes$searchedAt = now;
        }
        return correcoes$found;
    }
}
