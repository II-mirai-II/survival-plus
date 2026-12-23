package net.mirai.ranking;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.logging.LogUtils;
import it.unimi.dsi.fastutil.objects.Object2IntMap;
import java.io.IOException;
import java.io.Reader;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.stats.Stat;
import net.minecraft.stats.Stats;
import net.minecraft.tags.TagKey;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.storage.LevelResource;
import net.mirai.ranking.mixin.StatsCounterAccessor;
import net.mirai.titulos.Dados;
import net.neoforged.neoforge.common.UsernameCache;
import org.slf4j.Logger;

/**
 * Os números de cada jogador, tirados das estatísticas do próprio Minecraft ({@code world/stats/<uuid>.json}). Por isso o
 * ranking conta o que foi feito antes de ele existir, e quem está fora do servidor também aparece.
 */
final class Placar {
    private static final Logger LOG = LogUtils.getLogger();
    static final TagKey<EntityType<?>> CHEFES = TagKey.create(Registries.ENTITY_TYPE, Ranking.id("chefes"));

    /** A última leitura de cada jogador, online ou não. */
    private final Map<UUID, EnumMap<Categoria, Long>> valores = new HashMap<>();

    /** O placar de cada estatística já vista. São milhares por jogador, lidas a cada 2 s: descobrir de novo custaria caro. */
    private final Map<Stat<?>, Optional<Categoria>> tipos = new IdentityHashMap<>();

    record Posicao(UUID uuid, String nome, long valor) {}

    /** Lê o arquivo de todo mundo que já entrou. Uma vez, quando o mundo abre. */
    void carregar(MinecraftServer server) {
        valores.clear();
        Path pasta = server.getWorldPath(LevelResource.PLAYER_STATS_DIR);
        if (!Files.isDirectory(pasta)) return;
        try (DirectoryStream<Path> arquivos = Files.newDirectoryStream(pasta, "*.json")) {
            for (Path arquivo : arquivos) {
                String nome = arquivo.getFileName().toString();
                try (Reader leitor = Files.newBufferedReader(arquivo)) {
                    UUID uuid = UUID.fromString(nome.substring(0, nome.length() - ".json".length()));
                    valores.put(uuid, doArquivo(JsonParser.parseReader(leitor).getAsJsonObject()));
                } catch (IOException | RuntimeException e) {
                    LOG.warn("Ranking: estatísticas ilegíveis em {}", nome, e);
                }
            }
        } catch (IOException e) {
            LOG.warn("Ranking: não consegui ler {}", pasta, e);
        }
    }

    private static EnumMap<Categoria, Long> doArquivo(JsonObject raiz) {
        EnumMap<Categoria, Long> v = new EnumMap<>(Categoria.class);
        if (!raiz.has("stats")) return v;
        for (Map.Entry<String, JsonElement> tipo : raiz.getAsJsonObject("stats").entrySet()) {
            for (Map.Entry<String, JsonElement> e : tipo.getValue().getAsJsonObject().entrySet()) {
                Categoria c = categoria(tipo.getKey(), e.getKey());
                if (c != null) v.merge(c, e.getValue().getAsLong(), Long::sum);
            }
        }
        return v;
    }

    /** Lê de novo quem está online. */
    void atualizar(ServerPlayer player) {
        EnumMap<Categoria, Long> v = new EnumMap<>(Categoria.class);
        for (Object2IntMap.Entry<Stat<?>> e : ((StatsCounterAccessor) player.getStats()).survivalplus$stats().object2IntEntrySet()) {
            Optional<Categoria> c = tipos.computeIfAbsent(e.getKey(), Placar::doStat);
            if (c.isPresent() && e.getIntValue() > 0) v.merge(c.get(), (long) e.getIntValue(), Long::sum);
        }
        valores.put(player.getUUID(), v);
    }

    /** A lista de chefes é uma tag, que pode mudar com {@code /reload}. */
    void esquecerTipos() {
        tipos.clear();
    }

    private static <T> Optional<Categoria> doStat(Stat<T> stat) {
        ResourceLocation tipo = BuiltInRegistries.STAT_TYPE.getKey(stat.getType());
        ResourceLocation chave = stat.getType().getRegistry().getKey(stat.getValue());
        return tipo == null || chave == null ? Optional.empty() : Optional.ofNullable(categoria(tipo.toString(), chave.toString()));
    }

    private static Categoria categoria(String tipo, String chave) {
        return switch (tipo) {
            case "minecraft:mined" -> Categoria.MINERACAO;
            case "minecraft:crafted" -> Categoria.FABRICACAO;
            case "minecraft:killed" -> ehChefe(chave) ? Categoria.CHEFES : null;
            case "minecraft:custom" -> personalizada(chave);
            default -> null;
        };
    }

    private static Categoria personalizada(String chave) {
        if (chave.equals(Stats.PLAY_TIME.toString())) return Categoria.TEMPO;
        if (chave.equals(Stats.MOB_KILLS.toString())) return Categoria.CRIATURAS;
        if (chave.equals(Stats.FISH_CAUGHT.toString())) return Categoria.PESCA;
        if (chave.equals(Stats.DEATHS.toString())) return Categoria.MORTES;
        // Tudo o que é viagem (a pé, nadando, montado, de barco, de élitro). Cair e flutuar no criativo não contam.
        if (chave.startsWith("minecraft:") && chave.endsWith("_one_cm") && !chave.equals(Stats.FALL_ONE_CM.toString())
                && !chave.equals(Stats.FLY_ONE_CM.toString())) {
            return Categoria.DISTANCIA;
        }
        return null;
    }

    private static boolean ehChefe(String id) {
        ResourceLocation chave = ResourceLocation.tryParse(id);
        return chave != null && BuiltInRegistries.ENTITY_TYPE.getOptional(chave).map(t -> t.is(CHEFES)).orElse(false);
    }

    long valor(MinecraftServer server, UUID uuid, Categoria c) {
        if (c == Categoria.TITULOS) return Dados.de(server).quantos(uuid);
        EnumMap<Categoria, Long> v = valores.get(uuid);
        return v == null ? 0 : v.getOrDefault(c, 0L);
    }

    /** Do maior para o menor. No empate, quem já liderava continua na frente; depois, a ordem do nick. */
    List<Posicao> ordenar(MinecraftServer server, Categoria c, UUID lider) {
        List<Posicao> lista = new ArrayList<>();
        for (UUID uuid : valores.keySet()) {
            long valor = valor(server, uuid, c);
            if (valor <= 0) continue;
            ServerPlayer online = server.getPlayerList().getPlayer(uuid);
            String nome = online != null ? online.getGameProfile().getName() : UsernameCache.getLastKnownUsername(uuid);
            if (nome != null) lista.add(new Posicao(uuid, nome, valor));
        }
        lista.sort(Comparator.comparingLong((Posicao p) -> -p.valor())
                .thenComparing(p -> !p.uuid().equals(lider))
                .thenComparing(Posicao::nome, String.CASE_INSENSITIVE_ORDER));
        return lista;
    }
}
