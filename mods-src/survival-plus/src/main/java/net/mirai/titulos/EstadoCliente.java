package net.mirai.titulos;

import it.unimi.dsi.fastutil.longs.LongSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** O que o jogador sabe dos títulos, vindo do servidor. Sem classes de cliente, para o servidor poder carregar. */
public final class EstadoCliente {
    public static volatile List<Rede.Meu> meus = List.of();
    /** Quando a lista chegou: o tempo do título em uso continua correndo. */
    public static volatile long recebido;
    public static volatile String ativo = "";
    public static volatile Map<UUID, String> ativos = Map.of();

    /** Os títulos de campeão do próprio jogador e o placar do que está à mostra. */
    public static volatile List<Rede.Coroa> coroas = List.of();
    public static volatile String coroa = "";

    /** As missões do livro que a própria pessoa completou, ou nulo se o servidor não disse. */
    public static volatile LongSet feitas;

    private EstadoCliente() {}

    /** O título, se o jogador o tem. */
    public static Rede.Meu meu(String id) {
        for (Rede.Meu m : meus) if (m.id().equals(id)) return m;
        return null;
    }

    /** O tempo de uso agora (ms). */
    public static long uso(Rede.Meu m) {
        return m.uso() + (m.id().equals(ativo) ? Math.max(0, System.currentTimeMillis() - recebido) : 0);
    }

    /** Ao sair do servidor, para não levar os títulos de um mundo para outro. */
    public static void limpar() {
        meus = List.of();
        ativo = "";
        ativos = Map.of();
        coroas = List.of();
        coroa = "";
        feitas = null;
    }
}
