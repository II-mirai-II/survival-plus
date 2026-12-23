package net.mirai.ranking;

import java.util.UUID;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.NbtUtils;
import net.minecraft.nbt.Tag;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.stats.Stats;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.OwnableEntity;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.util.FakePlayer;
import net.neoforged.neoforge.event.entity.living.LivingDamageEvent;
import net.neoforged.neoforge.event.entity.living.LivingDeathEvent;
import org.jetbrains.annotations.Nullable;

/**
 * O Minecraft só conta uma criatura para quem deu o golpe final. Nos chefes, conta também para todos os que feriram,
 * com as próprias mãos, com um projétil ou com um bicho domado. A conta vai para a estatística do próprio jogo, então
 * vale no ranking e em Esc &gt; Estatísticas.
 */
final class Chefes {
    /** Quem já feriu o chefe. Fica gravado nele: a luta pode atravessar um reinício ou um chunk descarregado. */
    private static final String AJUDARAM = "survivalplus:ajudaram";

    private Chefes() {}

    static void iniciar() {
        NeoForge.EVENT_BUS.addListener(LivingDamageEvent.Post.class, Chefes::feriu);
        // Por último: outro mod ainda pode cancelar a morte.
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, LivingDeathEvent.class, Chefes::morreu);
    }

    private static void feriu(LivingDamageEvent.Post event) {
        LivingEntity chefe = event.getEntity();
        if (event.getNewDamage() <= 0 || chefe.level().isClientSide || !chefe.getType().is(Placar.CHEFES)) return;
        UUID quem = jogador(event.getSource().getEntity());
        if (quem == null) return;
        CompoundTag dados = chefe.getPersistentData();
        ListTag lista = dados.getList(AJUDARAM, Tag.TAG_INT_ARRAY);
        Tag marca = NbtUtils.createUUID(quem);
        if (lista.contains(marca)) return;
        lista.add(marca);
        dados.put(AJUDARAM, lista);
    }

    private static void morreu(LivingDeathEvent event) {
        LivingEntity chefe = event.getEntity();
        if (chefe.level().isClientSide || !chefe.getPersistentData().contains(AJUDARAM)) return;
        ListTag lista = chefe.getPersistentData().getList(AJUDARAM, Tag.TAG_INT_ARRAY);
        chefe.getPersistentData().remove(AJUDARAM);
        // Este o próprio jogo já conta.
        Entity golpeFinal = event.getSource().getEntity();
        for (Tag marca : lista) {
            ServerPlayer player = chefe.getServer().getPlayerList().getPlayer(NbtUtils.loadUUID(marca));
            if (player != null && player != golpeFinal) player.awardStat(Stats.ENTITY_KILLED.get(chefe.getType()));
        }
    }

    private static @Nullable UUID jogador(@Nullable Entity autor) {
        if (autor instanceof FakePlayer) return null;
        if (autor instanceof ServerPlayer) return autor.getUUID();
        return autor instanceof OwnableEntity domado ? domado.getOwnerUUID() : null;
    }
}
