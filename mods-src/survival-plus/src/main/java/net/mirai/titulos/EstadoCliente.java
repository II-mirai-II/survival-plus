package net.mirai.titulos;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/** O que o jogador sabe dos títulos, vindo do servidor. Sem classes de cliente, para o servidor poder carregar. */
public final class EstadoCliente {
    public static volatile List<String> meus = List.of();
    public static volatile String ativo = "";
    public static volatile Map<UUID, String> ativos = Map.of();

    /** Os títulos de campeão do próprio jogador ({@code topo.<placar>.<nível>}) e o placar do que está à mostra. */
    public static volatile List<String> coroas = List.of();
    public static volatile String coroa = "";

    private EstadoCliente() {}

    /** Ao sair do servidor, para não levar os títulos de um mundo para outro. */
    public static void limpar() {
        meus = List.of();
        ativo = "";
        ativos = Map.of();
        coroas = List.of();
        coroa = "";
    }
}
