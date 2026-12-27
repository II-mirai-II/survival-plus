package net.mirai.titulos;

import com.mojang.logging.LogUtils;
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
import net.mirai.ranking.Campeao;
import net.mirai.ranking.Ranking;
import net.neoforged.neoforge.network.PacketDistributor;
import org.slf4j.Logger;

/** Conquista, troca e avisos. Tudo roda na thread do servidor. */
final class Servico {
    /** O Pioneiro é de quem jogou até o fim de 2026 (horário de Brasília). */
    private static final LocalDate FIM_PIONEIRO = LocalDate.of(2027, 1, 1);
    private static final ZoneId BRASILIA = ZoneId.of("America/Sao_Paulo");
    private static final long TICKS_POR_HORA = 72_000L;

    /** Pedido para voltar a mostrar o título comum. */
    static final String SEM_COROA = "topo";

    private static final Logger LOG = LogUtils.getLogger();

    private Servico() {}

    /**
     * Confere o que o jogador conquistou desde a última vez. Na primeira passagem pelo mod, o que ele já tinha feito
     * entra de uma vez, sem anúncio para todos.
     */
    static void conferir(ServerPlayer player) {
        MinecraftServer server = player.server;
        Dados dados = Dados.de(server);
        UUID uuid = player.getUUID();
        boolean primeiraVez = !dados.titulos.containsKey(uuid), individualNovo = !dados.feitas.containsKey(uuid);
        if (Individual.conferir(player)) enviarFeitas(player);
        Set<String> meus = dados.titulos.computeIfAbsent(uuid, k -> new LinkedHashSet<>());

        Set<String> capitulos = Livro.capitulosCompletos(player);
        if (individualNovo) registrarHerdados(player, meus, capitulos);
        List<Titulo> novos = new ArrayList<>();
        for (Titulo t : Titulo.values()) {
            if (!meus.contains(t.id) && cumpriu(player, t, capitulos)) {
                meus.add(t.id);
                novos.add(t);
            }
        }
        if (primeiraVez) dados.usar(uuid, Titulo.NOVATO);
        conferirInscricao(player, dados);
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

    /** Até o pack 2.2.1, o capítulo do time inteiro dava o título. Quem já tinha fica com ele; o log diz quais são. */
    private static void registrarHerdados(ServerPlayer player, Set<String> meus, Set<String> capitulos) {
        List<String> doTime = new ArrayList<>();
        for (Titulo t : Titulo.values()) {
            if (t.origem.tipo() == Titulo.Origem.Tipo.CAPITULO && meus.contains(t.id) && !capitulos.contains(t.origem.valor())) doTime.add(t.id);
        }
        LOG.info("Títulos: progresso individual de {}: capítulos {}; títulos que vieram só pelo time: {}", player.getGameProfile().getName(), capitulos, doTime);
    }

    /** O que falta na tela sai destas missões. */
    static void enviarFeitas(ServerPlayer player) {
        if (player.connection.hasChannel(Rede.Feitas.TYPE)) PacketDistributor.sendToPlayer(player, new Rede.Feitas(Individual.missoes(player)));
    }

    /** Três ou sete dias com o mesmo título abrem mais uma inscrição dele. */
    private static void conferirInscricao(ServerPlayer player, Dados dados) {
        Titulo t = dados.emUso(player.getUUID());
        int nivel = t == null ? 0 : dados.evoluiu(player.getUUID(), t);
        if (nivel == 0) return;
        Inscricao nova = new Inscricao(t, nivel);
        avisarInscricao(player, Component.translatable("titulos.inscricao.nova", t.nome(), Inscricao.dias(nivel), nova.texto()),
                nova.id(), dados.mostrada(player.getUUID(), t.id, nivel) == nivel);
        enviarMeus(player);
        enviarAtivos(player.server);
    }

    /** Quem deixou no automático já a vê; quem escolheu uma anterior decide no botão. */
    private static void avisarInscricao(ServerPlayer player, MutableComponent texto, String id, boolean jaAparece) {
        player.sendSystemMessage(texto.withStyle(ChatFormatting.GRAY).append(" ").append(jaAparece
                ? Component.translatable("titulos.inscricao.a_mostra", atalho())
                : botaoUsar(id, Component.translatable("titulos.inscricao.escolher"))));
    }

    /** O título de campeão subiu de nível. O anúncio para todos é do ranking; aqui só fala com quem prefere uma anterior. */
    static void evoluiu(ServerPlayer player, Campeao campeao) {
        Dados dados = Dados.de(player.server);
        if (!campeao.categoria().id.equals(dados.coroa.get(player.getUUID()))
                || dados.mostrada(player.getUUID(), campeao.chave(), campeao.nivel()) == campeao.nivel()) return;
        avisarInscricao(player, Component.translatable("titulos.inscricao.coroa", campeao.texto()), campeao.id(), false);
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
        MutableComponent usar = botaoUsar(t.id, t.descricaoEfeito());
        player.sendSystemMessage(Component.translatable("titulos.ganhou", nomeComEfeito(t), t.descricaoEfeito())
                .withStyle(ChatFormatting.GRAY).append(" ").append(usar));
        Component todos = Component.translatable("titulos.ganhou.todos", player.getDisplayName(), nomeComEfeito(t)).withStyle(ChatFormatting.GRAY);
        for (ServerPlayer outro : player.server.getPlayerList().getPlayers()) {
            if (outro != player) outro.sendSystemMessage(todos);
        }
    }

    private static MutableComponent botaoUsar(String id, Component balao) {
        return Component.translatable("titulos.usar").withStyle(style -> style
                .withColor(ChatFormatting.GREEN)
                .withClickEvent(new ClickEvent(ClickEvent.Action.RUN_COMMAND, "/titulo usar " + id))
                .withHoverEvent(new HoverEvent(HoverEvent.Action.SHOW_TEXT, balao)));
    }

    /** O nome do título com o efeito no balão do mouse. */
    private static MutableComponent nomeComEfeito(Titulo t) {
        return comEfeito(t.nome(), t);
    }

    private static MutableComponent comEfeito(MutableComponent nome, Titulo t) {
        return nome.withStyle(style -> style.withHoverEvent(new HoverEvent(HoverEvent.Action.SHOW_TEXT, t.descricaoEfeito())));
    }

    /** A tecla que o próprio jogador usa, mais o comando. */
    static Component atalho() {
        return Component.translatable("titulos.atalho", Component.keybind("key.titulos.abrir"));
    }

    /** Troca o título em uso. {@code forcar} vale para op, que pode usar qualquer título. */
    static boolean escolher(ServerPlayer player, String id, boolean forcar) {
        if (id.equals(SEM_COROA) || id.startsWith(Campeao.PREFIXO)) return mostrarCoroa(player, id);
        Inscricao pedida = Inscricao.ler(id);
        Titulo t = pedida == null ? null : pedida.titulo();
        Dados dados = Dados.de(player.server);
        Set<String> meus = dados.titulos.get(player.getUUID());
        if (t == null || (!forcar && (meus == null || !meus.contains(t.id)))) {
            player.sendSystemMessage(Component.translatable("titulos.nao_tem").withStyle(ChatFormatting.RED));
            return false;
        }
        // Sem o nível no pedido, fica a inscrição que já estava escolhida.
        if (Inscricao.nivelNoId(id, 1) > 0 && !escolherInscricao(player, dados, t.id, pedida.nivel(), dados.nivel(player.getUUID(), t))) return false;
        dados.usar(player.getUUID(), t);
        Efeitos.aplicar(player, t);
        player.sendSystemMessage(Component.translatable("titulos.trocou", comEfeito(dados.inscricao(player.getUUID()).texto(), t), t.descricaoEfeito())
                .withStyle(ChatFormatting.GRAY));
        enviarMeus(player);
        enviarAtivos(player.server);
        return true;
    }

    private static boolean escolherInscricao(ServerPlayer player, Dados dados, String chave, int nivel, int abertas) {
        if (nivel > abertas) {
            player.sendSystemMessage(Component.translatable("titulos.inscricao.fechada", Inscricao.dias(nivel)).withStyle(ChatFormatting.RED));
            return false;
        }
        dados.escolher(player.getUUID(), chave, nivel, abertas);
        return true;
    }

    /** Põe ou tira o título de campeão. O título comum continua escolhido, e o efeito dele também. */
    private static boolean mostrarCoroa(ServerPlayer player, String id) {
        Dados dados = Dados.de(player.server);
        Campeao pedido = Campeao.ler(id);
        Campeao meu = null;
        for (Campeao c : Ranking.coroas(player.server, player.getUUID())) if (pedido != null && c.categoria() == pedido.categoria()) meu = c;
        if (!id.equals(SEM_COROA) && meu == null) {
            player.sendSystemMessage(Component.translatable("titulos.coroa.nao_tem").withStyle(ChatFormatting.RED));
            return false;
        }
        if (meu != null && Inscricao.nivelNoId(id, 2) > 0) {
            if (!escolherInscricao(player, dados, meu.chave(), pedido.nivel(), meu.nivel())) return false;
        }
        dados.coroa.put(player.getUUID(), meu == null ? "" : meu.categoria().id);
        dados.setDirty();
        player.sendSystemMessage((meu == null ? Component.translatable("titulos.coroa.tirou")
                : Component.translatable("titulos.coroa.usando", dados.campeao(player.server, player.getUUID()).texto())).withStyle(ChatFormatting.GRAY));
        enviarMeus(player);
        enviarAtivos(player.server);
        return true;
    }

    /** Acabou de chegar ao topo de um placar. Em silêncio (liderança trocando toda hora), só avisa quem nunca soube. */
    static void coroou(ServerPlayer player, Campeao campeao, boolean silencio) {
        Dados dados = Dados.de(player.server);
        if (silencio && dados.coroa.containsKey(player.getUUID())) return;
        // Já mostrava o deste placar antes de perder o topo: ele volta sozinho.
        if (campeao.categoria().id.equals(dados.coroa.get(player.getUUID()))) return;
        dados.coroa.putIfAbsent(player.getUUID(), "");
        dados.setDirty();
        player.sendSystemMessage(Component.translatable("titulos.coroa.ganhou", campeao.texto()).withStyle(ChatFormatting.GRAY)
                .append(" ").append(botaoUsar(Campeao.PREFIXO + campeao.categoria().id, Component.translatable("titulos.coroa.evolui"))));
    }

    /** Quem já liderava quando os títulos de campeão chegaram fica sabendo na entrada, uma vez só. */
    static void apresentarCoroas(ServerPlayer player) {
        Dados dados = Dados.de(player.server);
        if (dados.coroa.containsKey(player.getUUID()) || Ranking.coroas(player.server, player.getUUID()).isEmpty()) return;
        dados.coroa.put(player.getUUID(), "");
        dados.setDirty();
        player.sendSystemMessage(Component.literal("♛ ").withStyle(ChatFormatting.GOLD)
                .append(Component.translatable("titulos.coroa.apresentar", atalho()).withStyle(ChatFormatting.GRAY)));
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
        if (t == dados.emUso(player.getUUID())) {
            dados.usar(player.getUUID(), Titulo.NOVATO);
            Efeitos.aplicar(player, Titulo.NOVATO);
            enviarAtivos(player.server);
        }
        dados.setDirty();
        enviarMeus(player);
    }

    /** Põe o tempo de uso de um título (comando de op). */
    static void porTempo(ServerPlayer player, Titulo t, long ms) {
        Dados.de(player.server).porTempo(player.getUUID(), t, ms);
        conferirInscricao(player, Dados.de(player.server));
        enviarMeus(player);
        enviarAtivos(player.server);
    }

    static void enviarMeus(ServerPlayer player) {
        Dados dados = Dados.de(player.server);
        UUID uuid = player.getUUID();
        List<Rede.Meu> meus = new ArrayList<>();
        for (String id : dados.titulos.getOrDefault(uuid, Set.of())) {
            Titulo t = Titulo.porId(id);
            if (t == null) continue;
            int nivel = dados.nivel(uuid, t);
            meus.add(new Rede.Meu(id, nivel, dados.mostrada(uuid, id, nivel), dados.tempo(uuid, t)));
        }
        Titulo ativo = dados.emUso(uuid);
        PacketDistributor.sendToPlayer(player, new Rede.Meus(meus, ativo == null ? "" : ativo.id));
        Campeao mostrado = dados.campeao(player.server, uuid);
        PacketDistributor.sendToPlayer(player, new Rede.Coroas(Ranking.coroas(player.server, uuid).stream()
                .map(c -> new Rede.Coroa(c.id(), dados.mostrada(uuid, c.chave(), c.nivel()))).toList(), mostrado == null ? "" : mostrado.categoria().id));
    }

    static void enviarAtivos(MinecraftServer server) {
        Dados dados = Dados.de(server);
        Map<UUID, String> ativos = new HashMap<>();
        for (ServerPlayer p : server.getPlayerList().getPlayers()) {
            Campeao campeao = dados.campeao(server, p.getUUID());
            Inscricao inscricao = dados.inscricao(p.getUUID());
            if (campeao != null) ativos.put(p.getUUID(), campeao.id());
            else if (inscricao != null) ativos.put(p.getUUID(), inscricao.id());
        }
        PacketDistributor.sendToAllPlayers(new Rede.Ativos(ativos));
        // Só vai para os outros o nome que mudou.
        for (ServerPlayer p : server.getPlayerList().getPlayers()) p.refreshTabListName();
    }
}
