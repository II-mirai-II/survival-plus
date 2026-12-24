package net.mirai.titulos.cliente;

import dev.ftb.mods.ftbquests.client.ClientQuestFile;
import dev.ftb.mods.ftbquests.quest.Chapter;
import dev.ftb.mods.ftbquests.quest.Quest;
import dev.ftb.mods.ftbquests.quest.TeamData;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.stats.Stats;
import net.mirai.titulos.Livro;
import net.mirai.titulos.Titulo;
import org.jetbrains.annotations.Nullable;

/**
 * O que ainda falta para um título, lido do Livro de Missões que o servidor mandou: o nome do capítulo, a conta e as
 * missões que faltam saem sempre do livro atual. Sem o livro carregado, a tela mostra só o texto fixo.
 */
final class Progresso {
    private static final int NA_LISTA = 3;
    private static final int TICKS_POR_HORA = 72_000;

    private Progresso() {}

    /** Como se conquista, com o nome que o livro mostra. */
    static Component comoConquistar(Titulo t) {
        Chapter capitulo = t.origem.tipo() == Titulo.Origem.Tipo.CAPITULO ? capitulo(t.origem.valor()) : null;
        if (capitulo == null) return t.descricaoOrigem();
        return Component.translatable("titulos.progresso.capitulo", limpo(capitulo.getTitle()), limpo(capitulo.getGroup().getTitle()),
                Titulo.teclaDoLivro());
    }

    /** "X de Y" e as primeiras que faltam, ou nulo quando não há o que contar. */
    static @Nullable Component falta(Titulo t) {
        return switch (t.origem.tipo()) {
            case CAPITULO -> missoes(capitulo(t.origem.valor()));
            case TODOS_OS_CAPITULOS -> capitulos();
            case HORAS -> Component.translatable("titulos.progresso.horas", horasJogadas(), t.origem.valor());
            default -> null;
        };
    }

    static int horasJogadas() {
        var player = Minecraft.getInstance().player;
        return player == null ? 0 : player.getStats().getValue(Stats.CUSTOM.get(Stats.PLAY_TIME)) / TICKS_POR_HORA;
    }

    private static @Nullable Component missoes(@Nullable Chapter capitulo) {
        TeamData time = time();
        if (capitulo == null || time == null) return null;
        List<Component> prontas = new ArrayList<>(), depois = new ArrayList<>();
        int total = 0;
        for (Quest q : capitulo.getQuests()) {
            if (q.isOptionalForProgression(time)) continue;
            total++;
            if (!time.isCompleted(q)) (time.canStartTasks(q) ? prontas : depois).add(limpo(q.getTitle()));
        }
        prontas.addAll(depois);
        return conta("titulos.progresso.missoes", total, prontas);
    }

    private static @Nullable Component capitulos() {
        TeamData time = time();
        if (time == null) return null;
        List<Component> faltam = new ArrayList<>();
        int total = 0;
        for (Titulo t : Titulo.values()) {
            if (t.origem.tipo() != Titulo.Origem.Tipo.CAPITULO) continue;
            Chapter capitulo = capitulo(t.origem.valor());
            if (capitulo == null) return null;
            total++;
            if (!time.isCompleted(capitulo)) faltam.add(limpo(capitulo.getTitle()));
        }
        return conta("titulos.progresso.capitulos", total, faltam);
    }

    private static Component conta(String chave, int total, List<Component> faltam) {
        MutableComponent texto = Component.translatable(chave, total - faltam.size(), total).withStyle(ChatFormatting.AQUA);
        for (Component nome : faltam.subList(0, Math.min(NA_LISTA, faltam.size()))) {
            texto.append(Component.literal("\n• ").append(nome).withStyle(ChatFormatting.GRAY));
        }
        if (faltam.size() > NA_LISTA) {
            texto.append(Component.literal("\n").append(Component.translatable("titulos.progresso.mais", faltam.size() - NA_LISTA))
                    .withStyle(ChatFormatting.DARK_GRAY));
        }
        return texto;
    }

    private static @Nullable TeamData time() {
        return ClientQuestFile.exists() ? ClientQuestFile.INSTANCE.selfTeamData : null;
    }

    private static @Nullable Chapter capitulo(String arquivo) {
        if (time() == null) return null;
        for (Chapter c : ClientQuestFile.INSTANCE.getAllChapters()) if (arquivo.equals(Livro.arquivo(c))) return c;
        return null;
    }

    /** Sem as cores do livro, que brigariam com as do balão. */
    private static Component limpo(Component nome) {
        return Component.literal(ChatFormatting.stripFormatting(nome.getString()));
    }
}
