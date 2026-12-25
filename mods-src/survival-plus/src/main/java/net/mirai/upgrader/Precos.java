package net.mirai.upgrader;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.logging.LogUtils;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.crafting.Ingredient;
import net.minecraft.world.item.crafting.Recipe;
import net.minecraft.world.item.crafting.RecipeHolder;
import net.minecraft.world.item.crafting.RecipeType;
import net.neoforged.fml.loading.FMLPaths;
import org.slf4j.Logger;

/**
 * A tabela de preços do Upgrader, no lugar da dele. A do mod dá um preço a tudo, e onde não acha receita chuta pela
 * raridade: um ovo de dragão valia 3 pedregulhos, e uma arma do Cataclysm, 7 diamantes. Esta só tem o que se faz na
 * bancada, no forno ou no cortador de pedra a partir dos materiais de {@code config/upgrader-materiais.json}. O resto não
 * tem preço e não entra na lista, inclusive o que um mod novo trouxer.
 */
public final class Precos {
    private static final Logger LOG = LogUtils.getLogger();
    private static final Path ARQUIVO = FMLPaths.CONFIGDIR.get().resolve("upgrader-materiais.json");
    private static final Set<RecipeType<?>> CONFIAVEIS = Set.of(RecipeType.CRAFTING, RecipeType.SMELTING, RecipeType.BLASTING,
            RecipeType.SMOKING, RecipeType.CAMPFIRE_COOKING, RecipeType.STONECUTTING);
    private static final double TETO_PADRAO = 2000;

    /** O que é preciso ter aberto para um item aparecer na lista. O que se faz com um material segue a porta dele. */
    enum Porta {
        LIVRE("livre", null), NETHER("nether", "minecraft:the_nether"), END("end", "minecraft:the_end");

        final String chave;
        final String dimensao;

        Porta(String chave, String dimensao) {
            this.chave = chave;
            this.dimensao = dimensao;
        }
    }

    private record Receita(Item sai, int quantos, List<List<Item>> entra) {}

    private record Tabela(Map<Item, Double> valores, Map<Item, Porta> portas) {}

    /** Nula enquanto não há servidor aberto: o jogo de quem está num servidor não tem tabela, só a lista que recebe. */
    private static volatile Tabela tabela;
    private static volatile double teto = TETO_PADRAO;

    private Precos() {}

    public static boolean pronta() {
        return tabela != null;
    }

    public static boolean tem(Item item) {
        Tabela t = tabela;
        return t != null && t.valores.containsKey(item);
    }

    public static Map<Item, Double> valores() {
        Tabela t = tabela;
        return t == null ? Map.of() : t.valores;
    }

    static Porta porta(Item item) {
        return tabela.portas.get(item);
    }

    /** O máximo de valor que um giro aproveita. Sem ele, uma fazenda de ferro compraria qualquer coisa. */
    public static double teto() {
        return teto;
    }

    static void fechar() {
        tabela = null;
    }

    /** O jogador também confere o teto, para a tela recusar o item na hora. */
    static void lerTeto() {
        JsonObject lido = ler();
        if (lido != null && lido.has("teto")) teto = lido.get("teto").getAsDouble();
    }

    public static void montar(MinecraftServer servidor) {
        long inicio = System.nanoTime();
        lerTeto();
        Map<Item, Double> valores = new HashMap<>();
        Map<Item, Porta> portas = new HashMap<>();
        Pattern fora = Pattern.compile("");
        JsonObject lido = ler();
        if (lido != null) {
            fora = padrao(lido);
            for (Porta porta : Porta.values()) materiais(lido, porta, valores, portas);
        }
        for (Item material : Set.copyOf(valores.keySet())) if (fora.matcher(id(material)).matches()) valores.remove(material);
        calcular(receitas(servidor, Set.copyOf(valores.keySet()), fora), valores, portas);
        tabela = new Tabela(Map.copyOf(valores), Map.copyOf(portas));
        LOG.info("Upgrader: {} itens na lista ({} depois do Nether, {} depois do End), em {} ms", valores.size(),
                valores.keySet().stream().filter(i -> portas.get(i) == Porta.NETHER).count(),
                valores.keySet().stream().filter(i -> portas.get(i) == Porta.END).count(), (System.nanoTime() - inicio) / 1_000_000);
    }

    /** Sem o arquivo, a lista fica vazia: melhor o Upgrader parado do que os preços do mod. */
    private static JsonObject ler() {
        try {
            return JsonParser.parseString(Files.readString(ARQUIVO)).getAsJsonObject();
        } catch (IOException | RuntimeException e) {
            LOG.error("Upgrader: não li {}, e a lista fica vazia", ARQUIVO, e);
            return null;
        }
    }

    private static Pattern padrao(JsonObject lido) {
        if (!lido.has("fora")) return Pattern.compile("");
        return Pattern.compile(lido.getAsJsonArray("fora").asList().stream()
                .map(e -> Stream.of(e.getAsString().split("\\*", -1)).map(Pattern::quote).collect(Collectors.joining(".*")))
                .collect(Collectors.joining("|")));
    }

    private static void materiais(JsonObject lido, Porta porta, Map<Item, Double> valores, Map<Item, Porta> portas) {
        for (Map.Entry<String, JsonElement> faixa : lido.getAsJsonObject(porta.chave).entrySet()) {
            double valor = Double.parseDouble(faixa.getKey());
            for (JsonElement e : faixa.getValue().getAsJsonArray()) {
                Item item = BuiltInRegistries.ITEM.getOptional(ResourceLocation.parse(e.getAsString())).orElse(null);
                if (item == null) {
                    LOG.warn("Upgrader: o material {} não existe", e.getAsString());
                    continue;
                }
                valores.put(item, valor);
                portas.put(item, porta);
            }
        }
    }

    private static List<Receita> receitas(MinecraftServer servidor, Set<Item> materiais, Pattern fora) {
        List<Receita> achadas = new ArrayList<>();
        for (RecipeHolder<?> guardada : servidor.getRecipeManager().getRecipes()) {
            Recipe<?> receita = guardada.value();
            if (receita.isSpecial() || !CONFIAVEIS.contains(receita.getType())) continue;
            ItemStack sai = receita.getResultItem(servidor.registryAccess());
            // Um resultado com conteúdo ou nome próprio não é o item comum que o Upgrader entrega.
            if (sai.isEmpty() || !sai.getComponentsPatch().isEmpty() || materiais.contains(sai.getItem())
                    || fora.matcher(id(sai.getItem())).matches()) continue;
            List<List<Item>> entra = new ArrayList<>();
            for (Ingredient ingrediente : receita.getIngredients()) {
                if (ingrediente.isEmpty()) continue;
                entra.add(Stream.of(ingrediente.getItems()).filter(p -> p.getComponentsPatch().isEmpty()).map(ItemStack::getItem).distinct().toList());
            }
            if (!entra.isEmpty()) achadas.add(new Receita(sai.getItem(), sai.getCount(), entra));
        }
        return achadas;
    }

    /** O preço é o da receita mais barata, e a porta, a mais aberta. Repete até nada mudar, porque uma receita usa a outra. */
    private static void calcular(List<Receita> receitas, Map<Item, Double> valores, Map<Item, Porta> portas) {
        boolean mudou = true;
        for (int volta = 0; mudou && volta < 64; volta++) {
            mudou = false;
            for (Receita receita : receitas) {
                double custo = 0;
                Porta porta = Porta.LIVRE;
                for (List<Item> opcoes : receita.entra) {
                    double menor = Double.POSITIVE_INFINITY;
                    Porta aberta = Porta.END;
                    for (Item opcao : opcoes) {
                        Double valor = valores.get(opcao);
                        if (valor == null) continue;
                        menor = Math.min(menor, valor);
                        if (portas.get(opcao).compareTo(aberta) < 0) aberta = portas.get(opcao);
                    }
                    custo += menor;
                    if (aberta.compareTo(porta) > 0) porta = aberta;
                }
                if (Double.isInfinite(custo)) continue;
                double valor = Math.max(1, custo / receita.quantos);
                Double antes = valores.get(receita.sai);
                if (antes == null || valor < antes - 1e-6) {
                    valores.put(receita.sai, valor);
                    mudou = true;
                }
                if (antes == null || porta.compareTo(portas.get(receita.sai)) < 0) {
                    portas.put(receita.sai, porta);
                    mudou = true;
                }
            }
        }
    }

    private static String id(Item item) {
        return BuiltInRegistries.ITEM.getKey(item).toString();
    }
}
