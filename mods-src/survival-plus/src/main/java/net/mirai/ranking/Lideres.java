package net.mirai.ranking;

import java.util.EnumMap;
import java.util.Map;
import java.util.UUID;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.level.saveddata.SavedData;

/** Quem lidera cada placar, guardado no mundo ({@code world/data/survivalplus_ranking.dat}). */
final class Lideres extends SavedData {
    private static final SavedData.Factory<Lideres> FABRICA = new SavedData.Factory<>(Lideres::new, Lideres::ler, null);

    final Map<Categoria, UUID> lideres = new EnumMap<>(Categoria.class);

    static Lideres de(MinecraftServer server) {
        return server.overworld().getDataStorage().computeIfAbsent(FABRICA, "survivalplus_ranking");
    }

    private static Lideres ler(CompoundTag tag, HolderLookup.Provider registros) {
        Lideres dados = new Lideres();
        CompoundTag lista = tag.getCompound("lideres");
        for (String id : lista.getAllKeys()) {
            Categoria c = Categoria.porId(id);
            if (c != null && lista.hasUUID(id)) dados.lideres.put(c, lista.getUUID(id));
        }
        return dados;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registros) {
        CompoundTag lista = new CompoundTag();
        lideres.forEach((c, uuid) -> lista.putUUID(c.id, uuid));
        tag.put("lideres", lista);
        return tag;
    }
}
