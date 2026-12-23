package net.mirai.ranking;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import net.minecraft.core.UUIDUtil;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerPlayer;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.neoforge.network.registration.PayloadRegistrar;

/** Pacotes do ranking. O jogador só recebe os placares quando abre a tela. */
public final class Rede {
    private Rede() {}

    public record Linha(UUID uuid, String nome, long valor) {
        static final StreamCodec<RegistryFriendlyByteBuf, Linha> CODEC = StreamCodec.composite(
                UUIDUtil.STREAM_CODEC, Linha::uuid, ByteBufCodecs.STRING_UTF8, Linha::nome, ByteBufCodecs.VAR_LONG, Linha::valor, Linha::new);
    }

    /** Os primeiros de um placar e a posição de quem pediu (0 = ainda não pontuou). */
    public record Tabela(String categoria, List<Linha> topo, int minhaPosicao, long meuValor) {
        static final StreamCodec<RegistryFriendlyByteBuf, Tabela> CODEC = StreamCodec.composite(
                ByteBufCodecs.STRING_UTF8, Tabela::categoria, Linha.CODEC.apply(ByteBufCodecs.list()), Tabela::topo,
                ByteBufCodecs.VAR_INT, Tabela::minhaPosicao, ByteBufCodecs.VAR_LONG, Tabela::meuValor, Tabela::new);
    }

    public record Placares(List<Tabela> tabelas) implements CustomPacketPayload {
        public static final Type<Placares> TYPE = new Type<>(Ranking.id("placares"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Placares> CODEC = StreamCodec.composite(
                Tabela.CODEC.apply(ByteBufCodecs.list()), Placares::tabelas, Placares::new);

        @Override
        public Type<Placares> type() {
            return TYPE;
        }
    }

    /** Há quanto tempo (ms) cada líder está no topo. Opcional: quem ainda está no pack 2.0.1 não conhece este pacote. */
    public record Reinados(Map<String, Long> reinados) implements CustomPacketPayload {
        public static final Type<Reinados> TYPE = new Type<>(Ranking.id("reinados"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Reinados> CODEC = StreamCodec.composite(
                ByteBufCodecs.map(HashMap::new, ByteBufCodecs.STRING_UTF8, ByteBufCodecs.VAR_LONG), Reinados::reinados, Reinados::new);

        @Override
        public Type<Reinados> type() {
            return TYPE;
        }
    }

    /** A tela abriu (ou continua aberta) e quer os números de agora. */
    public record Pedir() implements CustomPacketPayload {
        public static final Type<Pedir> TYPE = new Type<>(Ranking.id("pedir_placares"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Pedir> CODEC = StreamCodec.unit(new Pedir());

        @Override
        public Type<Pedir> type() {
            return TYPE;
        }
    }

    /** O servidor pede para abrir a tela (comando {@code /ranking}). */
    public record Abrir() implements CustomPacketPayload {
        public static final Type<Abrir> TYPE = new Type<>(Ranking.id("abrir_ranking"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Abrir> CODEC = StreamCodec.unit(new Abrir());

        @Override
        public Type<Abrir> type() {
            return TYPE;
        }
    }

    static void registrar(RegisterPayloadHandlersEvent event) {
        PayloadRegistrar registrar = event.registrar("1");
        registrar.playToClient(Placares.TYPE, Placares.CODEC, (pacote, contexto) -> {
            if (FMLEnvironment.dist.isClient()) net.mirai.ranking.cliente.Cliente.chegou(pacote.tabelas());
        });
        registrar.optional().playToClient(Reinados.TYPE, Reinados.CODEC, (pacote, contexto) -> {
            if (FMLEnvironment.dist.isClient()) net.mirai.ranking.cliente.Cliente.reinados = Map.copyOf(pacote.reinados());
        });
        registrar.playToClient(Abrir.TYPE, Abrir.CODEC, (pacote, contexto) -> {
            if (FMLEnvironment.dist.isClient()) net.mirai.ranking.cliente.Cliente.abrir();
        });
        registrar.playToServer(Pedir.TYPE, Pedir.CODEC, (pacote, contexto) -> {
            if (contexto.player() instanceof ServerPlayer player) Ranking.pediu(player);
        });
    }
}
