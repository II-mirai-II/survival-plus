package net.mirai.titulos;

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
    private Rede() {}

    /** Os títulos do próprio jogador e o que está em uso. */
    public record Meus(List<String> titulos, String ativo) implements CustomPacketPayload {
        public static final Type<Meus> TYPE = new Type<>(Titulos.id("meus"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Meus> CODEC = StreamCodec.composite(
                ByteBufCodecs.STRING_UTF8.apply(ByteBufCodecs.list()), Meus::titulos,
                ByteBufCodecs.STRING_UTF8, Meus::ativo,
                Meus::new);

        @Override
        public Type<Meus> type() {
            return TYPE;
        }
    }

    /** Os títulos de campeão do jogador. Opcional: quem ainda está no pack 2.0.1 não conhece este pacote. */
    public record Coroas(List<String> coroas, String mostrada) implements CustomPacketPayload {
        public static final Type<Coroas> TYPE = new Type<>(Titulos.id("coroas"));
        public static final StreamCodec<RegistryFriendlyByteBuf, Coroas> CODEC = StreamCodec.composite(
                ByteBufCodecs.STRING_UTF8.apply(ByteBufCodecs.list()), Coroas::coroas,
                ByteBufCodecs.STRING_UTF8, Coroas::mostrada,
                Coroas::new);

        @Override
        public Type<Coroas> type() {
            return TYPE;
        }
    }

    /** O título em uso de cada jogador online, para desenhar abaixo do nick. */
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
        PayloadRegistrar registrar = event.registrar("1");
        registrar.playToClient(Meus.TYPE, Meus.CODEC, (pacote, contexto) -> {
            EstadoCliente.meus = List.copyOf(pacote.titulos());
            EstadoCliente.ativo = pacote.ativo();
            if (FMLEnvironment.dist.isClient()) net.mirai.titulos.cliente.Cliente.atualizarTela();
        });
        registrar.optional().playToClient(Coroas.TYPE, Coroas.CODEC, (pacote, contexto) -> {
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
    }
}
