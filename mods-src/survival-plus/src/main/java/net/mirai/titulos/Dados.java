package net.mirai.titulos;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraft.nbt.Tag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.level.saveddata.SavedData;

/**
 * Títulos de cada jogador, guardados no mundo ({@code world/data/titulos.dat}). Um id que deixou de existir fica
 * guardado, só não aparece: se o título voltar, o jogador não o perde.
 */
public final class Dados extends SavedData {
    private static final SavedData.Factory<Dados> FABRICA = new SavedData.Factory<>(Dados::new, Dados::ler, null);

    /** Quem já passou pelo mod; a ordem é a da conquista. */
    final Map<UUID, Set<String>> titulos = new HashMap<>();
    final Map<UUID, String> ativo = new HashMap<>();

    public static Dados de(MinecraftServer server) {
        return server.overworld().getDataStorage().computeIfAbsent(FABRICA, "titulos");
    }

    private static Dados ler(CompoundTag tag, HolderLookup.Provider registros) {
        Dados dados = new Dados();
        CompoundTag jogadores = tag.getCompound("jogadores");
        for (String chave : jogadores.getAllKeys()) {
            UUID uuid;
            try {
                uuid = UUID.fromString(chave);
            } catch (IllegalArgumentException e) {
                continue;
            }
            CompoundTag jogador = jogadores.getCompound(chave);
            Set<String> conquistados = new LinkedHashSet<>();
            for (Tag t : jogador.getList("titulos", Tag.TAG_STRING)) conquistados.add(t.getAsString());
            dados.titulos.put(uuid, conquistados);
            if (jogador.contains("ativo")) dados.ativo.put(uuid, jogador.getString("ativo"));
        }
        return dados;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registros) {
        CompoundTag jogadores = new CompoundTag();
        titulos.forEach((uuid, conquistados) -> {
            CompoundTag jogador = new CompoundTag();
            ListTag lista = new ListTag();
            for (String id : conquistados) lista.add(StringTag.valueOf(id));
            jogador.put("titulos", lista);
            String emUso = ativo.get(uuid);
            if (emUso != null) jogador.putString("ativo", emUso);
            jogadores.put(uuid.toString(), jogador);
        });
        tag.put("jogadores", jogadores);
        return tag;
    }

    /** Quantos títulos o jogador conquistou (o ranking usa). */
    public int quantos(UUID uuid) {
        return (int) titulos.getOrDefault(uuid, Set.of()).stream().filter(id -> Titulo.porId(id) != null).count();
    }

    /** O título em uso, ou {@code null} se o jogador ainda não passou pelo mod ou o título deixou de existir. */
    public Titulo emUso(UUID uuid) {
        return Titulo.porId(ativo.get(uuid));
    }
}
