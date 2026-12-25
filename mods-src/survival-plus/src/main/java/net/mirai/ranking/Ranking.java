package net.mirai.ranking;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import net.minecraft.ChatFormatting;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.HoverEvent;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.mirai.survivalplus.SurvivalPlus;
import net.mirai.titulos.Titulos;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.UsernameCache;
import net.neoforged.neoforge.event.RegisterCommandsEvent;
import net.neoforged.neoforge.event.TagsUpdatedEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.entity.player.PlayerXpEvent;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import net.neoforged.neoforge.network.PacketDistributor;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;

/**
 * Ranking do servidor (Shift+Tab ou {@code /ranking}). O 1º lugar de cada placar ganha um efeito pequeno enquanto estiver
 * no topo. Tudo roda na thread do servidor.
 */
public final class Ranking {
    /** De quanto em quanto tempo os placares são refeitos (2 s). */
    private static final int INTERVALO = 40;
    /** A tela aberta pede os placares a cada 100 ticks: quem pediu há menos que isto ainda está olhando. */
    private static final int OLHANDO = 120;
    /** Dois jogadores disputando ponto a ponto não enchem o chat: um aviso por placar a cada 10 min. */
    private static final int SILENCIO = 12_000;
    private static final int LINHAS = 10;

    private static Ranking ativo;

    private final Placar placar = new Placar();
    private final Map<Categoria, List<Placar.Posicao>> tabelas = new EnumMap<>(Categoria.class);
    private final Map<Categoria, Integer> ultimoAviso = new EnumMap<>(Categoria.class);
    /** O último nível visto do título de campeão de cada placar. */
    private final Map<Categoria, Integer> niveis = new EnumMap<>(Categoria.class);
    /** Quem está com a tela aberta e o tick do último pedido. */
    private final Map<UUID, Integer> olhando = new HashMap<>();

    public Ranking(IEventBus modBus) {
        ativo = this;
        modBus.addListener(RegisterPayloadHandlersEvent.class, Rede::registrar);
        if (FMLEnvironment.dist.isClient()) net.mirai.ranking.cliente.Cliente.iniciar(modBus);

        NeoForge.EVENT_BUS.addListener(ServerStartedEvent.class, event -> {
            placar.carregar(event.getServer());
            refazer(event.getServer());
        });
        NeoForge.EVENT_BUS.addListener(ServerStoppedEvent.class, event -> {
            tabelas.clear();
            ultimoAviso.clear();
            olhando.clear();
            niveis.clear();
        });
        NeoForge.EVENT_BUS.addListener(ServerTickEvent.Post.class, event -> {
            if (event.getServer().getTickCount() % INTERVALO != 0) return;
            refazer(event.getServer());
            mostrar(event.getServer());
        });
        NeoForge.EVENT_BUS.addListener(TagsUpdatedEvent.class, event -> placar.esquecerTipos());
        Chefes.iniciar();
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerLoggedInEvent.class, event -> {
            if (event.getEntity() instanceof ServerPlayer player) premiar(player);
        });
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerLoggedOutEvent.class, event -> {
            if (event.getEntity() instanceof ServerPlayer player) placar.atualizar(player);
        });
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerRespawnEvent.class, event -> {
            if (event.getEntity() instanceof ServerPlayer player) premiar(player);
        });
        NeoForge.EVENT_BUS.addListener(PlayerXpEvent.XpChange.class, Ranking::xp);
        NeoForge.EVENT_BUS.addListener(RegisterCommandsEvent.class, event -> event.getDispatcher().register(
                Commands.literal("ranking").executes(ctx -> {
                    PacketDistributor.sendToPlayer(ctx.getSource().getPlayerOrException(), new Rede.Abrir());
                    return 1;
                })));
    }

    public static ResourceLocation id(String caminho) {
        return ResourceLocation.fromNamespaceAndPath(SurvivalPlus.ID, caminho);
    }

    private void refazer(MinecraftServer server) {
        for (ServerPlayer player : server.getPlayerList().getPlayers()) placar.atualizar(player);
        Lideres dados = Lideres.de(server);
        boolean mudou = false;
        for (Categoria c : Categoria.values()) {
            UUID antes = dados.lideres.get(c);
            List<Placar.Posicao> tabela = placar.ordenar(server, c, antes);
            tabelas.put(c, tabela);
            if (tabela.isEmpty() || tabela.getFirst().uuid().equals(antes)) continue;
            Placar.Posicao novo = tabela.getFirst();
            long reinado = dados.reinado(c);
            dados.coroar(c, novo.uuid());
            niveis.put(c, 1);
            mudou = true;
            if (antes != null) avisar(server, c, novo, UsernameCache.getLastKnownUsername(antes), reinado);
        }
        if (mudou) for (ServerPlayer player : server.getPlayerList().getPlayers()) premiar(player);
        if (evoluir(server, dados) || mudou) Titulos.coroasMudaram(server);
    }

    /** Com três e com sete dias no topo, o título de campeão sobe de nível. */
    private boolean evoluir(MinecraftServer server, Lideres dados) {
        boolean mudou = false;
        for (Map.Entry<Categoria, UUID> e : dados.lideres.entrySet()) {
            Categoria c = e.getKey();
            Campeao campeao = Campeao.de(c, dados.reinado(c));
            Integer antes = niveis.put(c, campeao.nivel());
            // Na primeira vez depois de abrir o servidor ainda não há com o que comparar.
            if (antes == null || antes >= campeao.nivel()) continue;
            mudou = true;
            ServerPlayer lider = server.getPlayerList().getPlayer(e.getValue());
            if (lider != null) Titulos.evoluiu(lider, campeao);
            String nome = UsernameCache.getLastKnownUsername(e.getValue());
            if (nome != null) anunciar(server, Component.translatable("ranking.evoluiu", Component.literal(nome).withStyle(ChatFormatting.WHITE),
                    dados.reinado(c) / Campeao.DIA, c.nome().withStyle(ChatFormatting.YELLOW), campeao.texto()));
        }
        return mudou;
    }

    private void avisar(MinecraftServer server, Categoria c, Placar.Posicao novo, String antes, long reinado) {
        int agora = server.getTickCount();
        Integer ultimo = ultimoAviso.get(c);
        boolean silencio = ultimo != null && agora - ultimo < SILENCIO;
        ServerPlayer campeao = server.getPlayerList().getPlayer(novo.uuid());
        if (campeao != null) Titulos.coroou(campeao, new Campeao(c, 1), silencio);
        if (silencio) return;
        ultimoAviso.put(c, agora);
        MutableComponent placarNome = c.nome().withStyle(style -> style.withColor(ChatFormatting.YELLOW)
                .withHoverEvent(new HoverEvent(HoverEvent.Action.SHOW_TEXT, c.premio())));
        Component nome = Component.literal(novo.nome()).withStyle(ChatFormatting.WHITE);
        Component rival = antes == null ? null : Component.literal(antes).withStyle(ChatFormatting.WHITE);
        long dias = reinado / Campeao.DIA;
        anunciar(server, rival == null ? Component.translatable("ranking.lider", nome, placarNome)
                : dias < 2 ? Component.translatable("ranking.lider.de", nome, placarNome, rival)
                : Component.translatable("ranking.lider.reinado", nome, placarNome, dias, rival));
    }

    private static void anunciar(MinecraftServer server, MutableComponent texto) {
        server.getPlayerList().broadcastSystemMessage(
                Component.literal("★ ").withStyle(ChatFormatting.GOLD).append(texto.withStyle(ChatFormatting.GRAY)), false);
    }

    /** Os títulos de campeão que o jogador tem agora. */
    public static List<Campeao> coroas(MinecraftServer server, UUID uuid) {
        Lideres dados = Lideres.de(server);
        List<Campeao> lista = new ArrayList<>();
        dados.lideres.forEach((c, lider) -> {
            if (lider.equals(uuid)) lista.add(Campeao.de(c, dados.reinado(c)));
        });
        return lista;
    }

    /** Põe os prêmios de quem lidera e tira os de quem perdeu o lugar. */
    private static void premiar(ServerPlayer player) {
        Map<Categoria, UUID> lideres = Lideres.de(player.server).lideres;
        for (Categoria c : Categoria.values()) {
            if (c.atributo == null) continue;
            AttributeInstance instancia = player.getAttribute(c.atributo);
            if (instancia == null) continue;
            boolean merece = player.getUUID().equals(lideres.get(c));
            if (merece == instancia.hasModifier(c.modificador)) continue;
            if (merece) instancia.addTransientModifier(new AttributeModifier(c.modificador, c.valor, c.operacao));
            else instancia.removeModifier(c.modificador);
        }
        if (player.getHealth() > player.getMaxHealth()) player.setHealth(player.getMaxHealth());
    }

    /** Prêmio de quem tem mais horas de jogo: +5% de XP. A fração vira 1 ponto a mais com a mesma chance. */
    private static void xp(PlayerXpEvent.XpChange event) {
        if (event.getAmount() <= 0 || !(event.getEntity() instanceof ServerPlayer player)) return;
        if (!player.getUUID().equals(Lideres.de(player.server).lideres.get(Categoria.TEMPO))) return;
        double bonus = event.getAmount() * 0.05;
        int inteiro = (int) bonus;
        if (player.getRandom().nextDouble() < bonus - inteiro) inteiro++;
        event.setAmount(event.getAmount() + inteiro);
    }

    /** Quem está com a tela aberta vê os números mudarem sozinhos. */
    private void mostrar(MinecraftServer server) {
        int agora = server.getTickCount();
        olhando.values().removeIf(pedido -> agora - pedido > OLHANDO);
        for (UUID uuid : olhando.keySet()) {
            ServerPlayer player = server.getPlayerList().getPlayer(uuid);
            if (player != null) enviar(player);
        }
    }

    /** A tela abriu, ou continua aberta. */
    static void pediu(ServerPlayer player) {
        ativo.olhando.put(player.getUUID(), player.server.getTickCount());
        enviar(player);
    }

    private static void enviar(ServerPlayer player) {
        List<Rede.Tabela> lista = new ArrayList<>();
        for (Categoria c : Categoria.values()) {
            List<Placar.Posicao> tabela = ativo.tabelas.getOrDefault(c, List.of());
            List<Rede.Linha> topo = new ArrayList<>();
            int minha = 0;
            for (int i = 0; i < tabela.size(); i++) {
                Placar.Posicao p = tabela.get(i);
                if (i < LINHAS) topo.add(new Rede.Linha(p.uuid(), p.nome(), p.valor()));
                if (p.uuid().equals(player.getUUID())) minha = i + 1;
            }
            lista.add(new Rede.Tabela(c.id, topo, minha, minha == 0 ? 0 : tabela.get(minha - 1).valor()));
        }
        PacketDistributor.sendToPlayer(player, new Rede.Placares(lista));
        if (!player.connection.hasChannel(Rede.Reinados.TYPE)) return;
        Lideres dados = Lideres.de(player.server);
        Map<String, Long> reinados = new HashMap<>();
        for (Categoria c : dados.lideres.keySet()) reinados.put(c.id, dados.reinado(c));
        PacketDistributor.sendToPlayer(player, new Rede.Reinados(reinados));
    }
}
