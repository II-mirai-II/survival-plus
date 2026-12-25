package net.mirai.medidor;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.EnumSet;
import java.util.Locale;
import java.util.Set;

/**
 * O que aparece e onde. Quem escreve é o Mirai Launcher ({@code config/survivalplus-medidor.json}); o jogo relê o
 * arquivo quando ele muda, então dá para ajustar com o jogo aberto. Sem o arquivo, o medidor fica desligado.
 */
record Config(boolean ligado, Posicao posicao, Set<Item> itens) {
    enum Posicao { CIMA_ESQUERDA, CIMA_CENTRO, CIMA_DIREITA, BAIXO_ESQUERDA, BAIXO_DIREITA }

    /** Na ordem em que aparecem. */
    enum Item { FPS, USO_CPU, TEMP_CPU, USO_GPU, TEMP_GPU }

    static final String ARQUIVO = "survivalplus-medidor.json";
    static final Config DESLIGADO = new Config(false, Posicao.CIMA_DIREITA, EnumSet.noneOf(Item.class));

    boolean mostra(Item item) { return itens.contains(item); }

    /** Arquivo ausente, quebrado ou com valor desconhecido nunca atrapalha o jogo: vale o que der para ler. */
    static Config ler(Path arquivo) {
        try {
            JsonObject json = JsonParser.parseString(Files.readString(arquivo)).getAsJsonObject();
            EnumSet<Item> itens = EnumSet.noneOf(Item.class);
            JsonObject mostrar = json.getAsJsonObject("mostrar");
            for (Item item : Item.values()) {
                var valor = mostrar == null ? null : mostrar.get(item.name().toLowerCase(Locale.ROOT));
                if (valor != null && valor.getAsBoolean()) itens.add(item);
            }
            Posicao posicao = Posicao.CIMA_DIREITA;
            if (json.has("posicao")) {
                String nome = json.get("posicao").getAsString().toUpperCase(Locale.ROOT).replace('-', '_');
                for (Posicao p : Posicao.values()) if (p.name().equals(nome)) posicao = p;
            }
            boolean ligado = json.has("ligado") && json.get("ligado").getAsBoolean();
            return new Config(ligado && !itens.isEmpty(), posicao, itens);
        } catch (Exception e) {
            return DESLIGADO;
        }
    }
}
