package net.mirai.titulos;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.DoubleArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import com.mojang.brigadier.suggestion.SuggestionProvider;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import net.minecraft.ChatFormatting;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.commands.SharedSuggestionProvider;
import net.minecraft.commands.arguments.EntityArgument;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.scores.PlayerTeam;
import net.mirai.ranking.Campeao;
import net.mirai.ranking.Ranking;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.RegisterCommandsEvent;
import net.neoforged.neoforge.event.entity.living.LivingEntityUseItemEvent;
import net.neoforged.neoforge.event.entity.living.LivingExperienceDropEvent;
import net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.entity.player.PlayerXpEvent;
import net.neoforged.neoforge.event.tick.PlayerTickEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import net.neoforged.neoforge.network.PacketDistributor;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;

/**
 * Títulos abaixo do nick. Cada jogador começa como Novato e ganha outros completando capítulos do Livro de Missões e
 * alguns marcos; escolhe qual usar na tela (Shift+L ou {@code /titulo}). O título em uso dá um efeito pequeno.
 * <p>
 * Também deixa o ping do Tab quase em tempo real: veja os mixins em {@code net.mirai.titulos.mixin}.
 */
public final class Titulos {
    public static final String ID = "titulos";

    /** De quanto em quanto tempo o servidor mede o ping de cada jogador (ms). */
    public static final long INTERVALO_PING_MS = 2000L;
    /** De quanto em quanto tempo o Tab de todos recebe o ping (ticks). */
    public static final int INTERVALO_TAB_TICKS = 40;

    /** Espera depois da entrada para o FTB Teams montar o time do jogador. */
    private static final int ESPERA_ENTRADA = 40;
    private static final int INTERVALO_CONFERIR = 200;
    /** De quanto em quanto tempo se olha o que cada um tem na mão e onde está: um item de passagem também conta. */
    private static final int INTERVALO_INDIVIDUAL = 20;

    private final Map<UUID, Integer> entrando = new HashMap<>();
    private boolean reenviarAtivos;
    private boolean nomesConferidos;

    public Titulos(IEventBus modBus) {
        modBus.addListener(RegisterPayloadHandlersEvent.class, Rede::registrar);
        if (FMLEnvironment.dist.isClient()) net.mirai.titulos.cliente.Cliente.iniciar(modBus);

        NeoForge.EVENT_BUS.addListener(RegisterCommandsEvent.class, event -> comandos(event.getDispatcher()));
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerLoggedInEvent.class, event -> {
            if (event.getEntity() instanceof ServerPlayer player) entrou(player);
        });
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerLoggedOutEvent.class, event -> {
            entrando.remove(event.getEntity().getUUID());
            reenviarAtivos = true;
        });
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerRespawnEvent.class, event -> {
            if (event.getEntity() instanceof ServerPlayer player) Efeitos.aplicar(player, Dados.de(player.server).emUso(player.getUUID()));
        });
        NeoForge.EVENT_BUS.addListener(PlayerEvent.TabListNameFormat.class, Titulos::nomeNoTab);
        NeoForge.EVENT_BUS.addListener(ServerTickEvent.Post.class, event -> tick(event.getServer()));

        NeoForge.EVENT_BUS.addListener(PlayerXpEvent.XpChange.class, Efeitos::xp);
        NeoForge.EVENT_BUS.addListener(LivingExperienceDropEvent.class, Efeitos::xpCriaturas);
        NeoForge.EVENT_BUS.addListener(LivingIncomingDamageEvent.class, Efeitos::dano);
        NeoForge.EVENT_BUS.addListener(LivingEntityUseItemEvent.Finish.class, Efeitos::comer);
        NeoForge.EVENT_BUS.addListener(PlayerTickEvent.Post.class, Efeitos::tick);
    }

    public static ResourceLocation id(String caminho) {
        return ResourceLocation.fromNamespaceAndPath(ID, caminho);
    }

    /** No Tab, o título em uso vem depois do nick. O servidor manda o texto, e cada um lê no idioma do próprio jogo. */
    private static void nomeNoTab(PlayerEvent.TabListNameFormat event) {
        if (!(event.getEntity() instanceof ServerPlayer player)) return;
        Dados dados = Dados.de(player.server);
        Campeao campeao = dados.campeao(player.server, player.getUUID());
        Inscricao inscricao = dados.inscricao(player.getUUID());
        if (campeao == null && inscricao == null) return;
        Component nome = event.getDisplayName() != null ? event.getDisplayName() : PlayerTeam.formatNameForTeam(player.getTeam(), player.getName());
        event.setDisplayName(Component.empty().append(nome).append(Component.literal(" · ").withStyle(ChatFormatting.DARK_GRAY)).append(campeao != null ? campeao.texto() : inscricao.texto()));
    }

    /** O 1º lugar de algum placar mudou de dono, ou um título de campeão subiu de nível. */
    public static void coroasMudaram(MinecraftServer server) {
        for (ServerPlayer player : server.getPlayerList().getPlayers()) Servico.enviarMeus(player);
        Servico.enviarAtivos(server);
    }

    public static void coroou(ServerPlayer player, Campeao campeao, boolean silencio) {
        Servico.coroou(player, campeao, silencio);
    }

    /** Abriu mais uma inscrição do título de campeão. */
    public static void evoluiu(ServerPlayer player, Campeao campeao) {
        Servico.evoluiu(player, campeao);
    }

    private void entrou(ServerPlayer player) {
        entrando.put(player.getUUID(), player.server.getTickCount() + ESPERA_ENTRADA);
        Efeitos.aplicar(player, Dados.de(player.server).emUso(player.getUUID()));
        Servico.enviarMeus(player);
        reenviarAtivos = true;
    }

    private void tick(MinecraftServer server) {
        int agora = server.getTickCount();
        if (!nomesConferidos) {
            nomesConferidos = true;
            Livro.conferirNomes();
        }
        for (Iterator<Map.Entry<UUID, Integer>> it = entrando.entrySet().iterator(); it.hasNext(); ) {
            Map.Entry<UUID, Integer> entrada = it.next();
            if (agora < entrada.getValue()) continue;
            it.remove();
            ServerPlayer player = server.getPlayerList().getPlayer(entrada.getKey());
            if (player == null) continue;
            Servico.conferir(player);
            Servico.enviarFeitas(player);
            Servico.apresentarCoroas(player);
            // Na primeira entrada o Novato só passa a valer agora.
            Efeitos.aplicar(player, Dados.de(server).emUso(player.getUUID()));
            reenviarAtivos = true;
        }
        if (agora % INTERVALO_CONFERIR == 0) {
            for (ServerPlayer player : server.getPlayerList().getPlayers()) {
                if (!entrando.containsKey(player.getUUID())) Servico.conferir(player);
            }
        }
        for (ServerPlayer player : server.getPlayerList().getPlayers()) {
            // Cada um no seu tick, para não juntar a conta de todos.
            if ((agora + player.getId()) % INTERVALO_INDIVIDUAL == 0 && !entrando.containsKey(player.getUUID()) && Individual.conferir(player)) {
                Servico.enviarFeitas(player);
            }
        }
        if (reenviarAtivos) {
            reenviarAtivos = false;
            Servico.enviarAtivos(server);
        }
    }

    private static void comandos(CommandDispatcher<CommandSourceStack> dispatcher) {
        SuggestionProvider<CommandSourceStack> meus = (ctx, builder) -> {
            ServerPlayer player = ctx.getSource().getPlayer();
            if (player == null) return builder.buildFuture();
            Dados dados = Dados.de(player.server);
            List<String> ids = new ArrayList<>();
            for (String id : dados.titulos.getOrDefault(player.getUUID(), Set.of())) {
                Titulo t = Titulo.porId(id);
                if (t != null) sugerir(ids, id, dados.nivel(player.getUUID(), t));
            }
            for (Campeao c : Ranking.coroas(player.server, player.getUUID())) sugerir(ids, c.chave(), c.nivel());
            return SharedSuggestionProvider.suggest(ids, builder);
        };
        SuggestionProvider<CommandSourceStack> todos = (ctx, builder) ->
                SharedSuggestionProvider.suggest(Arrays.stream(Titulo.values()).map(t -> t.id), builder);

        dispatcher.register(Commands.literal("titulo")
                .executes(ctx -> {
                    PacketDistributor.sendToPlayer(ctx.getSource().getPlayerOrException(), new Rede.Abrir());
                    return 1;
                })
                .then(Commands.literal("usar")
                        .then(Commands.argument("titulo", StringArgumentType.word()).suggests(meus)
                                .executes(ctx -> Servico.escolher(ctx.getSource().getPlayerOrException(),
                                        StringArgumentType.getString(ctx, "titulo"), false) ? 1 : 0)))
                .then(Commands.literal("dar").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("jogador", EntityArgument.player())
                                .then(Commands.argument("titulo", StringArgumentType.word()).suggests(todos)
                                        .executes(ctx -> op(ctx, true)))))
                .then(Commands.literal("tempo").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("jogador", EntityArgument.player())
                                .then(Commands.argument("titulo", StringArgumentType.word()).suggests(todos)
                                        .then(Commands.argument("dias", DoubleArgumentType.doubleArg(0, 3650))
                                                .executes(Titulos::porTempo)))))
                .then(Commands.literal("tirar").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("jogador", EntityArgument.player())
                                .then(Commands.argument("titulo", StringArgumentType.word()).suggests(todos)
                                        .executes(ctx -> op(ctx, false))))));
        dispatcher.register(Commands.literal("titulos").redirect(dispatcher.getRoot().getChild("titulo"))
                .executes(ctx -> {
                    PacketDistributor.sendToPlayer(ctx.getSource().getPlayerOrException(), new Rede.Abrir());
                    return 1;
                }));
    }

    /** O título e, se já houver mais de uma aberta, cada inscrição dele. */
    private static void sugerir(List<String> ids, String id, int abertas) {
        ids.add(id);
        for (int n = 1; abertas > 1 && n <= abertas; n++) ids.add(id + "." + n);
    }

    private static int porTempo(CommandContext<CommandSourceStack> ctx) throws CommandSyntaxException {
        ServerPlayer alvo = EntityArgument.getPlayer(ctx, "jogador");
        Titulo t = Titulo.porId(StringArgumentType.getString(ctx, "titulo"));
        if (t == null) {
            ctx.getSource().sendFailure(Component.translatable("titulos.nao_existe"));
            return 0;
        }
        double dias = DoubleArgumentType.getDouble(ctx, "dias");
        Servico.porTempo(alvo, t, (long) (dias * Campeao.DIA));
        ctx.getSource().sendSuccess(() -> Component.literal(t.id + " = " + dias + " d → " + alvo.getGameProfile().getName()), true);
        return 1;
    }

    private static int op(CommandContext<CommandSourceStack> ctx, boolean dar) throws CommandSyntaxException {
        ServerPlayer alvo = EntityArgument.getPlayer(ctx, "jogador");
        Titulo t = Titulo.porId(StringArgumentType.getString(ctx, "titulo"));
        if (t == null) {
            ctx.getSource().sendFailure(Component.translatable("titulos.nao_existe"));
            return 0;
        }
        if (dar) Servico.dar(alvo, t);
        else Servico.tirar(alvo, t);
        ctx.getSource().sendSuccess(() -> Component.literal((dar ? "+ " : "- ") + t.id + " → " + alvo.getGameProfile().getName()), true);
        return 1;
    }
}
