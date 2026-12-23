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
    /** Quando cada um chegou ao topo (relógio do servidor, em ms): o reinado faz o título de campeão evoluir. */
    final Map<Categoria, Long> desde = new EnumMap<>(Categoria.class);

    static Lideres de(MinecraftServer server) {
        return server.overworld().getDataStorage().computeIfAbsent(FABRICA, "survivalplus_ranking");
    }

    void coroar(Categoria c, UUID uuid) {
        lideres.put(c, uuid);
        desde.put(c, System.currentTimeMillis());
        setDirty();
    }

    long reinado(Categoria c) {
        return Math.max(0, System.currentTimeMillis() - desde.getOrDefault(c, System.currentTimeMillis()));
    }

    private static Lideres ler(CompoundTag tag, HolderLookup.Provider registros) {
        Lideres dados = new Lideres();
        CompoundTag lista = tag.getCompound("lideres");
        for (String id : lista.getAllKeys()) {
            Categoria c = Categoria.porId(id);
            if (c == null || !lista.hasUUID(id)) continue;
            dados.lideres.put(c, lista.getUUID(id));
            // Até o pack 2.0.1 a data não era guardada: o reinado conta de agora.
            boolean temData = tag.getCompound("desde").contains(id);
            dados.desde.put(c, temData ? tag.getCompound("desde").getLong(id) : System.currentTimeMillis());
            if (!temData) dados.setDirty();
        }
        return dados;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registros) {
        CompoundTag lista = new CompoundTag();
        lideres.forEach((c, uuid) -> lista.putUUID(c.id, uuid));
        tag.put("lideres", lista);
        CompoundTag datas = new CompoundTag();
        desde.forEach((c, quando) -> datas.putLong(c.id, quando));
        tag.put("desde", datas);
        return tag;
    }
}
