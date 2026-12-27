package net.mirai.titulos;

import io.netty.buffer.ByteBuf;
import it.unimi.dsi.fastutil.longs.LongOpenHashSet;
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

/** Pacotes entre servidor e jogador. O que é do jogador chega por {@link EstadoCliente}. */
public final class Rede {
    /** Os ids do livro usam os 64 bits: em tamanho variável, ficariam maiores. */
    private static final StreamCodec<ByteBuf, Long> LONGO = StreamCodec.of(ByteBuf::writeLong, ByteBuf::readLong);

    private Rede() {}

    /** Um título do jogador: quantas inscrições o uso já abriu, qual está escolhida e o tempo de uso (ms). */
    public record Meu(String id, int nivel, int mostrada, long uso) {
        static final StreamCodec<RegistryFriendlyByteBuf, Meu> CODEC = StreamCodec.composite(
                ByteBufCodecs.STRING_UTF8, Meu::id, ByteBufCodecs.VAR_INT, Meu::nivel, ByteBufCodecs.VAR_INT, Meu::mostrada,
                ByteBufCodecs.VAR_LONG, Meu::uso, Meu::new);
    }

    /** Os títulos do próprio jogador e o que está em uso. */
    public record Meus(List<Meu> titulos, String ativo) implements CustomPacketPayload {
        public static final Type<Meus> TYPE = new Type<>(Titulos.id("meus"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Meus> CODEC = StreamCodec.composite(
                Meu.CODEC.apply(ByteBufCodecs.list()), Meus::titulos,
                ByteBufCodecs.STRING_UTF8, Meus::ativo,
                Meus::new);

        @Override
        public Type<Meus> type() {
            return TYPE;
        }
    }

    /** Um título de campeão do jogador ({@code topo.<placar>.<nível>}, com o nível mais alto) e a inscrição escolhida. */
    public record Coroa(String id, int mostrada) {
        static final StreamCodec<RegistryFriendlyByteBuf, Coroa> CODEC = StreamCodec.composite(
                ByteBufCodecs.STRING_UTF8, Coroa::id, ByteBufCodecs.VAR_INT, Coroa::mostrada, Coroa::new);
    }

    /** Os títulos de campeão do jogador e o placar do que está à mostra. */
    public record Coroas(List<Coroa> coroas, String mostrada) implements CustomPacketPayload {
        public static final Type<Coroas> TYPE = new Type<>(Titulos.id("coroas"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Coroas> CODEC = StreamCodec.composite(
                Coroa.CODEC.apply(ByteBufCodecs.list()), Coroas::coroas,
                ByteBufCodecs.STRING_UTF8, Coroas::mostrada,
                Coroas::new);

        @Override
        public Type<Coroas> type() {
            return TYPE;
        }
    }

    /** A inscrição à mostra de cada jogador online, para desenhar abaixo do nick. */
    public record Ativos(Map<UUID, String> ativos) implements CustomPacketPayload {
        public static final Type<Ativos> TYPE = new Type<>(Titulos.id("ativos"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Ativos> CODEC = StreamCodec.composite(
                ByteBufCodecs.map(HashMap::new, UUIDUtil.STREAM_CODEC, ByteBufCodecs.STRING_UTF8), Ativos::ativos,
                Ativos::new);

        @Override
        public Type<Ativos> type() {
            return TYPE;
        }
    }

    /** As missões do livro que o próprio jogador completou: o livro só mostra as do time. */
    public record Feitas(List<Long> missoes) implements CustomPacketPayload {
        public static final Type<Feitas> TYPE = new Type<>(Titulos.id("feitas"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Feitas> CODEC = StreamCodec.composite(
                LONGO.apply(ByteBufCodecs.list()), Feitas::missoes, Feitas::new);

        @Override
        public Type<Feitas> type() {
            return TYPE;
        }
    }

    /** O jogador abriu no livro uma missão de leitura. */
    public record Leu(long missao) implements CustomPacketPayload {
        public static final Type<Leu> TYPE = new Type<>(Titulos.id("leu"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Leu> CODEC = StreamCodec.composite(LONGO, Leu::missao, Leu::new);

        @Override
        public Type<Leu> type() {
            return TYPE;
        }
    }

    /** O servidor pede para abrir a tela (comando {@code /titulo}). */
    public record Abrir() implements CustomPacketPayload {
        public static final Type<Abrir> TYPE = new Type<>(Titulos.id("abrir"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Abrir> CODEC = StreamCodec.unit(new Abrir());

        @Override
        public Type<Abrir> type() {
            return TYPE;
        }
    }

    /** O jogador escolheu um título na tela. O servidor confere se ele tem o título. */
    public record Escolher(String id) implements CustomPacketPayload {
        public static final Type<Escolher> TYPE = new Type<>(Titulos.id("escolher"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Escolher> CODEC = StreamCodec.composite(
                ByteBufCodecs.STRING_UTF8, Escolher::id, Escolher::new);

        @Override
        public Type<Escolher> type() {
            return TYPE;
        }
    }

    static void registrar(RegisterPayloadHandlersEvent event) {
        PayloadRegistrar registrar = event.registrar("2"); // 2: as inscrições (pack 2.2.0)
        registrar.playToClient(Meus.TYPE, Meus.CODEC, (pacote, contexto) -> {
            EstadoCliente.meus = List.copyOf(pacote.titulos());
            EstadoCliente.recebido = System.currentTimeMillis();
            EstadoCliente.ativo = pacote.ativo();
            if (FMLEnvironment.dist.isClient()) net.mirai.titulos.cliente.Cliente.atualizarTela();
        });
        registrar.playToClient(Coroas.TYPE, Coroas.CODEC, (pacote, contexto) -> {
            EstadoCliente.coroas = List.copyOf(pacote.coroas());
            EstadoCliente.coroa = pacote.mostrada();
            if (FMLEnvironment.dist.isClient()) net.mirai.titulos.cliente.Cliente.atualizarTela();
        });
        registrar.playToClient(Ativos.TYPE, Ativos.CODEC, (pacote, contexto) -> EstadoCliente.ativos = Map.copyOf(pacote.ativos()));
        registrar.playToClient(Abrir.TYPE, Abrir.CODEC, (pacote, contexto) -> {
            if (FMLEnvironment.dist.isClient()) net.mirai.titulos.cliente.Cliente.abrir();
        });
        registrar.playToServer(Escolher.TYPE, Escolher.CODEC, (pacote, contexto) -> {
            if (contexto.player() instanceof ServerPlayer player) Servico.escolher(player, pacote.id(), false);
        });
        // Opcionais: quem está na versão anterior do mod continua entrando.
        PayloadRegistrar opcional = registrar.optional();
        opcional.playToClient(Feitas.TYPE, Feitas.CODEC, (pacote, contexto) -> {
            EstadoCliente.feitas = new LongOpenHashSet(pacote.missoes());
            if (FMLEnvironment.dist.isClient()) net.mirai.titulos.cliente.Cliente.atualizarTela();
        });
        opcional.playToServer(Leu.TYPE, Leu.CODEC, (pacote, contexto) -> {
            if (contexto.player() instanceof ServerPlayer player) Individual.leu(player, pacote.missao());
        });
    }
}
