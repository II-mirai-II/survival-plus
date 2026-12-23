package net.mirai.titulos;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import net.minecraft.advancements.AdvancementHolder;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.HoverEvent;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.stats.Stats;
import net.neoforged.neoforge.network.PacketDistributor;

/** Conquista, troca e avisos. Tudo roda na thread do servidor. */
final class Servico {
    /** O Pioneiro é de quem jogou até o fim de 2026 (horário de Brasília). */
    private static final LocalDate FIM_PIONEIRO = LocalDate.of(2027, 1, 1);
    private static final ZoneId BRASILIA = ZoneId.of("America/Sao_Paulo");
    private static final long TICKS_POR_HORA = 72_000L;

    private Servico() {}

    /**
     * Confere o que o jogador conquistou desde a última vez. Na primeira passagem pelo mod, o que ele já tinha feito
     * entra de uma vez, sem anúncio para todos.
     */
    static void conferir(ServerPlayer player) {
        MinecraftServer server = player.server;
        Dados dados = Dados.de(server);
        UUID uuid = player.getUUID();
        boolean primeiraVez = !dados.titulos.containsKey(uuid);
        Set<String> meus = dados.titulos.computeIfAbsent(uuid, k -> new LinkedHashSet<>());

        Set<String> capitulos = Livro.capitulosCompletos(player);
        List<Titulo> novos = new ArrayList<>();
        for (Titulo t : Titulo.values()) {
            if (!meus.contains(t.id) && cumpriu(player, t, capitulos)) {
                meus.add(t.id);
                novos.add(t);
            }
        }
        if (primeiraVez) dados.ativo.put(uuid, Titulo.NOVATO.id);
        if (novos.isEmpty() && !primeiraVez) return;
        dados.setDirty();

        if (primeiraVez) {
            // Novato sempre vem; só vale avisar se já havia mais coisa feita.
            if (novos.size() > 1) {
                player.sendSystemMessage(Component.translatable("titulos.ja_tem", novos.size(), atalho()).withStyle(ChatFormatting.GRAY));
            }
        } else {
            for (Titulo t : novos) anunciar(player, t);
        }
        enviarMeus(player);
    }

    private static boolean cumpriu(ServerPlayer player, Titulo t, Set<String> capitulos) {
        return switch (t.origem.tipo()) {
            case INICIAL -> true;
            case CAPITULO -> capitulos.contains(t.origem.valor());
            case TODOS_OS_CAPITULOS -> {
                for (Titulo c : Titulo.values()) {
                    if (c.origem.tipo() == Titulo.Origem.Tipo.CAPITULO && !capitulos.contains(c.origem.valor())) yield false;
                }
                yield true;
            }
            case AVANCO -> {
                AdvancementHolder avanco = player.server.getAdvancements().get(ResourceLocation.parse(t.origem.valor()));
                yield avanco != null && player.getAdvancements().getOrStartProgress(avanco).isDone();
            }
            case HORAS -> player.getStats().getValue(Stats.CUSTOM.get(Stats.PLAY_TIME))
                    >= Integer.parseInt(t.origem.valor()) * TICKS_POR_HORA;
            case PIONEIRO -> LocalDate.now(BRASILIA).isBefore(FIM_PIONEIRO);
        };
    }

    private static void anunciar(ServerPlayer player, Titulo t) {
        MutableComponent usar = Component.translatable("titulos.usar").withStyle(style -> style
                .withColor(ChatFormatting.GREEN)
                .withClickEvent(new ClickEvent(ClickEvent.Action.RUN_COMMAND, "/titulo usar " + t.id))
                .withHoverEvent(new HoverEvent(HoverEvent.Action.SHOW_TEXT, t.descricaoEfeito())));
        player.sendSystemMessage(Component.translatable("titulos.ganhou", nomeComEfeito(t), t.descricaoEfeito())
                .withStyle(ChatFormatting.GRAY).append(" ").append(usar));
        Component todos = Component.translatable("titulos.ganhou.todos", player.getDisplayName(), nomeComEfeito(t)).withStyle(ChatFormatting.GRAY);
        for (ServerPlayer outro : player.server.getPlayerList().getPlayers()) {
            if (outro != player) outro.sendSystemMessage(todos);
        }
    }

    /** O nome do título com o efeito no balão do mouse. */
    private static MutableComponent nomeComEfeito(Titulo t) {
        return t.nome().withStyle(style -> style.withHoverEvent(new HoverEvent(HoverEvent.Action.SHOW_TEXT, t.descricaoEfeito())));
    }

    /** A tecla que o próprio jogador usa, mais o comando. */
    static Component atalho() {
        return Component.translatable("titulos.atalho", Component.keybind("key.titulos.abrir"));
    }

    /** Troca o título em uso. {@code forcar} vale para op, que pode usar qualquer título. */
    static boolean escolher(ServerPlayer player, String id, boolean forcar) {
        Titulo t = Titulo.porId(id);
        Dados dados = Dados.de(player.server);
        Set<String> meus = dados.titulos.get(player.getUUID());
        if (t == null || (!forcar && (meus == null || !meus.contains(t.id)))) {
            player.sendSystemMessage(Component.translatable("titulos.nao_tem").withStyle(ChatFormatting.RED));
            return false;
        }
        dados.ativo.put(player.getUUID(), t.id);
        dados.setDirty();
        Efeitos.aplicar(player, t);
        player.sendSystemMessage(Component.translatable("titulos.trocou", nomeComEfeito(t), t.descricaoEfeito()).withStyle(ChatFormatting.GRAY));
        enviarMeus(player);
        enviarAtivos(player.server);
        return true;
    }

    /** Dá um título (comando de op). */
    static void dar(ServerPlayer player, Titulo t) {
        Dados dados = Dados.de(player.server);
        Set<String> meus = dados.titulos.computeIfAbsent(player.getUUID(), k -> new LinkedHashSet<>());
        if (!meus.add(t.id)) return;
        dados.setDirty();
        anunciar(player, t);
        enviarMeus(player);
    }

    /** Tira um título (comando de op). Se estava em uso, volta ao Novato. */
    static void tirar(ServerPlayer player, Titulo t) {
        Dados dados = Dados.de(player.server);
        Set<String> meus = dados.titulos.get(player.getUUID());
        if (meus == null || !meus.remove(t.id)) return;
        if (t.id.equals(dados.ativo.get(player.getUUID()))) {
            dados.ativo.put(player.getUUID(), Titulo.NOVATO.id);
            Efeitos.aplicar(player, Titulo.NOVATO);
            enviarAtivos(player.server);
        }
        dados.setDirty();
        enviarMeus(player);
    }

    static void enviarMeus(ServerPlayer player) {
        Dados dados = Dados.de(player.server);
        List<String> meus = List.copyOf(dados.titulos.getOrDefault(player.getUUID(), Set.of()));
        String ativo = dados.ativo.getOrDefault(player.getUUID(), "");
        PacketDistributor.sendToPlayer(player, new Rede.Meus(meus, ativo));
    }

    static void enviarAtivos(MinecraftServer server) {
        Dados dados = Dados.de(server);
        Map<UUID, String> ativos = new HashMap<>();
        for (ServerPlayer p : server.getPlayerList().getPlayers()) {
            String id = dados.ativo.get(p.getUUID());
            if (id != null && Titulo.porId(id) != null) ativos.put(p.getUUID(), id);
        }
        PacketDistributor.sendToAllPlayers(new Rede.Ativos(ativos));
        // Só vai para os outros o nome que mudou.
        for (ServerPlayer p : server.getPlayerList().getPlayers()) p.refreshTabListName();
    }
}
