package net.mirai.titulos;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/** O que o jogador sabe dos títulos, vindo do servidor. Sem classes de cliente, para o servidor poder carregar. */
public final class EstadoCliente {
    public static volatile List<String> meus = List.of();
    public static volatile String ativo = "";
    public static volatile Map<UUID, String> ativos = Map.of();

    private EstadoCliente() {}

    /** Ao sair do servidor, para não levar os títulos de um mundo para outro. */
    public static void limpar() {
        meus = List.of();
        ativo = "";
        ativos = Map.of();
    }
}
