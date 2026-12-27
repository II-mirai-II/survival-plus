package net.mirai.titulos;

import com.mojang.logging.LogUtils;
import com.mojang.serialization.JsonOps;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import dev.ftb.mods.ftbquests.quest.Chapter;
import dev.ftb.mods.ftbquests.quest.Quest;
import dev.ftb.mods.ftbquests.quest.ServerQuestFile;
import dev.ftb.mods.ftbquests.quest.TeamData;
import dev.ftb.mods.ftbquests.quest.task.AbstractBooleanTask;
import dev.ftb.mods.ftbquests.quest.task.AdvancementTask;
import dev.ftb.mods.ftbquests.quest.task.CheckmarkTask;
import dev.ftb.mods.ftbquests.quest.task.DimensionTask;
import dev.ftb.mods.ftbquests.quest.task.ItemTask;
import dev.ftb.mods.ftbquests.quest.task.KillTask;
import dev.ftb.mods.ftbquests.quest.task.StructureTask;
import dev.ftb.mods.ftbquests.quest.task.Task;
import dev.ftb.mods.ftbteams.api.FTBTeamsAPI;
import it.unimi.dsi.fastutil.longs.LongOpenHashSet;
import it.unimi.dsi.fastutil.longs.LongSet;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import net.minecraft.advancements.Advancement;
import net.minecraft.advancements.AdvancementHolder;
import net.minecraft.advancements.AdvancementProgress;
import net.minecraft.advancements.CriteriaTriggers;
import net.minecraft.advancements.Criterion;
import net.minecraft.advancements.critereon.ContextAwarePredicate;
import net.minecraft.advancements.critereon.KilledTrigger;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.stats.ServerStatsCounter;
import net.minecraft.stats.Stats;
import net.minecraft.tags.TagKey;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import org.jetbrains.annotations.Nullable;
import org.slf4j.Logger;

/**
 * O que cada jogador fez, ele mesmo, no Livro de Missões. O FTB Quests guarda o progresso do time inteiro; para os
 * títulos, vale só o que é da pessoa: as conquistas, as mortes e os itens dela (que o próprio jogo já conta por jogador),
 * as estruturas e dimensões em que entrou e as missões de leitura que abriu.
 *
 * <p>Uma tarefa provada fica marcada para sempre, em {@link Dados}. O livro em si continua sendo do time.
 */
final class Individual {
    private static final Logger LOG = LogUtils.getLogger();

    /** O livro de que saíram as listas abaixo. */
    private static @Nullable ServerQuestFile livro;
    private static int quantas;
    /** Os itens que servem a cada tarefa de item: evita testar o inventário inteiro contra o livro inteiro. */
    private static final Map<Task, Set<Item>> ITENS = new HashMap<>();
    private static final Map<Task, List<EntityType<?>>> MORTES = new HashMap<>();
    private static final Map<Task, @Nullable AdvancementHolder> CONQUISTAS = new HashMap<>();
    /** Os critérios de conquista que são só "derrote esta criatura". */
    private static final Map<Criterion<?>, List<EntityType<?>>> ALVOS = new HashMap<>();

    private Individual() {}

    /** Confere o que falta provar. Devolve se algo mudou. */
    static boolean conferir(ServerPlayer player) {
        ServerQuestFile agora = ServerQuestFile.INSTANCE;
        if (agora == null) return false;
        preparar(player.server, agora);
        Dados dados = Dados.de(player.server);
        UUID uuid = player.getUUID();
        TeamData time = agora.getTeamData(player).orElse(null);
        boolean primeiraVez = !dados.feitas.containsKey(uuid);
        LongSet feitas = dados.feitas.computeIfAbsent(uuid, k -> new LongOpenHashSet());
        if (primeiraVez && time != null) herdar(player, time, feitas, dados.corte());

        // O que a pessoa fez jogando sozinha: o time de um jogador só nunca recebe o progresso de outro.
        TeamData sozinho = agora.getNullableTeamData(uuid);
        Inventory inventario = player.getInventory();
        Set<Item> comigo = new HashSet<>();
        for (int i = 0; i < inventario.getContainerSize(); i++) if (!inventario.getItem(i).isEmpty()) comigo.add(inventario.getItem(i).getItem());
        boolean emEstrutura = !player.isSpectator() && !player.serverLevel().structureManager().getAllStructuresAt(player.blockPosition()).isEmpty();
        boolean mudou = primeiraVez;
        for (Task tarefa : agora.getAllTasks()) {
            if (feitas.contains(tarefa.id)) continue;
            if (sozinho != null && pronta(sozinho, tarefa) || fez(player, time, tarefa, feitas, comigo, emEstrutura)) {
                feitas.add(tarefa.id);
                mudou = true;
            }
        }
        if (mudou) dados.setDirty();
        return mudou;
    }

    private static boolean fez(ServerPlayer player, @Nullable TeamData time, Task tarefa, LongSet feitas, Set<Item> comigo, boolean emEstrutura) {
        return switch (tarefa) {
            case ItemTask item -> teve(player, item, comigo);
            case AdvancementTask conquista -> conquista.canSubmit(time, player) || ajudou(player, conquista);
            case KillTask morte -> mortes(player, MORTES.getOrDefault(morte, List.of())) >= morte.getMaxProgress();
            case StructureTask estrutura -> emEstrutura && estrutura.canSubmit(time, player);
            // Missão de leitura: o time a marca uma vez só, então vale quem marcou e quem a abriu no livro.
            case CheckmarkTask leitura -> feitas.contains(leitura.getQuest().id) && time != null && pronta(time, leitura);
            case AbstractBooleanTask outra -> time != null && outra.canSubmit(time, player);
            default -> time != null && pronta(time, tarefa);
        };
    }

    /** O item está com a pessoa, ou ela já o fabricou, pegou do chão ou usou alguma vez. */
    private static boolean teve(ServerPlayer player, ItemTask tarefa, Set<Item> comigo) {
        long preciso = tarefa.getMaxProgress(), contados = 0;
        ServerStatsCounter contas = player.getStats();
        for (Item item : ITENS.getOrDefault(tarefa, Set.of())) {
            contados += contas.getValue(Stats.ITEM_CRAFTED, item) + contas.getValue(Stats.ITEM_PICKED_UP, item);
            if (preciso == 1 && contas.getValue(Stats.ITEM_USED, item) + contas.getValue(Stats.ITEM_BROKEN, item) > 0) return true;
            if (contados >= preciso) return true;
            if (!comigo.contains(item)) continue;
            long tenho = 0;
            Inventory inventario = player.getInventory();
            for (int i = 0; i < inventario.getContainerSize(); i++) {
                ItemStack pilha = inventario.getItem(i);
                if (!pilha.isEmpty() && tarefa.test(pilha)) tenho += pilha.getCount();
            }
            if (tenho >= preciso) return true;
        }
        return false;
    }

    private static long mortes(ServerPlayer player, List<EntityType<?>> criaturas) {
        long total = 0;
        for (EntityType<?> tipo : criaturas) total += player.getStats().getValue(Stats.ENTITY_KILLED, tipo);
        return total;
    }

    /**
     * A conquista de derrotar um chefe é só de quem deu o golpe final. A estatística de mortes, porém, conta para todos
     * que o feriram (veja {@code Chefes}, no ranking): quem lutou também cumpriu a missão.
     */
    private static boolean ajudou(ServerPlayer player, AdvancementTask tarefa) {
        AdvancementHolder conquista = CONQUISTAS.get(tarefa);
        if (conquista == null) return false;
        Advancement dados = conquista.value();
        AdvancementProgress progresso = player.getAdvancements().getOrStartProgress(conquista);
        for (List<String> grupo : dados.requirements().requirements()) {
            boolean cumpriu = false;
            for (String nome : grupo) {
                var criterio = progresso.getCriterion(nome);
                if (criterio != null && criterio.isDone() || mortes(player, ALVOS.getOrDefault(dados.criteria().get(nome), List.of())) > 0) cumpriu = true;
            }
            if (!cumpriu) return false;
        }
        return true;
    }

    /**
     * Na primeira vez, quem já estava num time leva dele só o que não dá para provar depois: leituras, estruturas e
     * dimensões de antes desta regra. Itens, conquistas e mortes o próprio jogo guardou. Quem está num time de uma
     * pessoa só leva tudo.
     */
    private static void herdar(ServerPlayer player, TeamData time, LongSet feitas, long corte) {
        boolean sozinho = FTBTeamsAPI.api().getManager().getTeamForPlayer(player).map(t -> t.getMembers().size() <= 1).orElse(true);
        for (Task tarefa : time.getFile().getAllTasks()) {
            if (!sozinho && !(tarefa instanceof CheckmarkTask || tarefa instanceof StructureTask || tarefa instanceof DimensionTask)) continue;
            if (time.getCompletedTime(tarefa.id).filter(quando -> quando.getTime() <= corte).isPresent()) feitas.add(tarefa.id);
        }
    }

    /** A pessoa abriu esta missão no livro. */
    static void leu(ServerPlayer player, long id) {
        ServerQuestFile agora = ServerQuestFile.INSTANCE;
        Quest missao = agora == null ? null : agora.getQuest(id);
        if (missao == null || missao.getTasks().stream().noneMatch(t -> t instanceof CheckmarkTask)) return;
        Dados dados = Dados.de(player.server);
        LongSet feitas = dados.feitas.get(player.getUUID());
        if (feitas != null && feitas.add(id)) dados.setDirty();
    }

    /** Todas as missões obrigatórias do capítulo. */
    static boolean completou(Chapter capitulo, LongSet feitas) {
        for (Quest missao : capitulo.getQuests()) {
            if (!missao.isOptional() && !missao.canBeRepeated() && !completou(missao, feitas)) return false;
        }
        return true;
    }

    private static boolean completou(Quest missao, LongSet feitas) {
        for (Task tarefa : missao.getTasks()) if (!feitas.contains(tarefa.id)) return false;
        return true;
    }

    /** As missões completas da pessoa, para a tela dela. */
    static List<Long> missoes(ServerPlayer player) {
        List<Long> completas = new ArrayList<>();
        ServerQuestFile agora = ServerQuestFile.INSTANCE;
        LongSet feitas = Dados.de(player.server).feitas.get(player.getUUID());
        if (agora != null && feitas != null) agora.forAllQuests(q -> { if (completou(q, feitas)) completas.add(q.id); });
        return completas;
    }

    /** No modo flexível do livro, a tarefa cumprida antes da hora fica com a conta cheia, sem contar como completa. */
    private static boolean pronta(TeamData time, Task tarefa) {
        return time.isCompleted(tarefa) || time.getProgress(tarefa) >= tarefa.getMaxProgress();
    }

    /** Lê do livro o que cada tarefa pede. Só na abertura do servidor ou quando o livro é recarregado. */
    private static void preparar(MinecraftServer server, ServerQuestFile agora) {
        if (livro == agora && quantas == agora.getAllTasks().size()) return;
        livro = agora;
        quantas = agora.getAllTasks().size();
        ITENS.clear();
        MORTES.clear();
        CONQUISTAS.clear();
        ALVOS.clear();
        for (Task tarefa : agora.getAllTasks()) {
            CompoundTag dados = new CompoundTag();
            if (tarefa instanceof ItemTask item) {
                Set<Item> servem = new HashSet<>();
                for (ItemStack pilha : item.getValidDisplayItems()) servem.add(pilha.getItem());
                ITENS.put(tarefa, servem);
            } else if (tarefa instanceof KillTask) {
                tarefa.writeData(dados, server.registryAccess());
                String grupo = dados.getString("entityTypeTag");
                MORTES.put(tarefa, criaturas(grupo.isEmpty() ? dados.getString("entity") : grupo.startsWith("#") ? grupo : "#" + grupo));
            } else if (tarefa instanceof AdvancementTask) {
                tarefa.writeData(dados, server.registryAccess());
                ResourceLocation id = ResourceLocation.tryParse(dados.getString("advancement"));
                AdvancementHolder conquista = id == null || !dados.getString("criterion").isEmpty() ? null : server.getAdvancements().get(id);
                if (conquista == null) continue;
                conquista.value().criteria().values().forEach(c -> ALVOS.put(c, alvo(server, c)));
                if (conquista.value().criteria().values().stream().anyMatch(c -> !ALVOS.get(c).isEmpty())) CONQUISTAS.put(tarefa, conquista);
            }
        }
        LOG.info("Títulos: progresso individual pronto, com {} tarefas do livro ({} de item, {} de criatura e {} conquistas de derrotar)",
                quantas, ITENS.size(), MORTES.size(), CONQUISTAS.size());
    }

    /** As criaturas de um critério que só pede para derrotá-las, ou vazio se ele pede mais alguma coisa. */
    private static List<EntityType<?>> alvo(MinecraftServer server, Criterion<?> criterio) {
        if (criterio.trigger() != CriteriaTriggers.PLAYER_KILLED_ENTITY || !(criterio.triggerInstance() instanceof KilledTrigger.TriggerInstance morte)
                || morte.entityPredicate().isEmpty() || morte.killingBlow().isPresent()) return List.of();
        JsonElement json = ContextAwarePredicate.CODEC.encodeStart(server.registryAccess().createSerializationContext(JsonOps.INSTANCE), morte.entityPredicate().get())
                .result().orElse(null);
        if (!(json instanceof JsonArray condicoes) || condicoes.size() != 1 || !(condicoes.get(0) instanceof JsonObject condicao)
                || !(condicao.get("predicate") instanceof JsonObject pede) || pede.size() != 1 || !pede.has("type") || !pede.get("type").isJsonPrimitive()) return List.of();
        return criaturas(pede.get("type").getAsString());
    }

    private static List<EntityType<?>> criaturas(String id) {
        List<EntityType<?>> tipos = new ArrayList<>();
        ResourceLocation nome = ResourceLocation.tryParse(id.startsWith("#") ? id.substring(1) : id);
        if (nome == null) return tipos;
        if (id.startsWith("#")) BuiltInRegistries.ENTITY_TYPE.getTagOrEmpty(TagKey.create(Registries.ENTITY_TYPE, nome)).forEach(t -> tipos.add(t.value()));
        else BuiltInRegistries.ENTITY_TYPE.getOptional(nome).ifPresent(tipos::add);
        return tipos;
    }
}
