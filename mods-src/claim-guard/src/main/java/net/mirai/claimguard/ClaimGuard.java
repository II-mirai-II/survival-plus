package net.mirai.claimguard;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.TagKey;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.Level;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.level.ExplosionEvent;
import org.jetbrains.annotations.Nullable;
import xaero.pac.common.server.api.OpenPACServerAPI;

/**
 * Enquanto uma criatura da tag {@code claimguard:guarded} faz o seu tick, toda troca de bloco que ela causa passa pela
 * proteção do Open Parties and Claims. Assim o alcance do sopro, as explosões e as investidas são filtrados bloco a
 * bloco: o dano continua valendo, e fora do terreno nada muda.
 */
@Mod(ClaimGuard.ID)
public final class ClaimGuard {
    public static final String ID = "claimguard";
    public static final TagKey<EntityType<?>> GUARDED =
            TagKey.create(Registries.ENTITY_TYPE, ResourceLocation.fromNamespaceAndPath(ID, "guarded"));

    /** A criatura em tick agora, ou null. Só a thread do servidor mexe nela. */
    @Nullable
    private static Entity acting;

    public ClaimGuard() {
        // A explosão do dragão arremessa os blocos: o que é do terreno sai da lista antes, senão viraria uma cópia voando.
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, ExplosionEvent.Detonate.class,
                event -> event.getAffectedBlocks().removeIf(pos -> blocks(event.getLevel(), pos)));
    }

    /** Marca quem está em tick e devolve quem estava antes, para {@link #end}. */
    @Nullable
    public static Entity begin(Entity entity) {
        Entity previous = acting;
        acting = entity.getType().is(GUARDED) ? entity : null;
        return previous;
    }

    public static void end(@Nullable Entity previous) {
        acting = previous;
    }

    public static boolean blocks(Level level, BlockPos pos) {
        Entity entity = acting;
        if (entity == null || !(level instanceof ServerLevel server) || !server.getServer().isSameThread()) {
            return false;
        }
        // A API já leva em conta o dono da criatura domada, quem tem acesso ao terreno e as exceções do jogador.
        return OpenPACServerAPI.get(server.getServer()).getChunkProtection().onEntityPlaceBlock(entity, server, pos);
    }
}
