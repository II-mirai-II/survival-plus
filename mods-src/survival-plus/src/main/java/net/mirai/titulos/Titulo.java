package net.mirai.titulos;

import java.util.HashMap;
import java.util.Map;
import net.minecraft.ChatFormatting;
import net.minecraft.core.Holder;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.world.entity.ai.attributes.Attribute;
import net.minecraft.world.entity.ai.attributes.AttributeModifier.Operation;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.neoforged.neoforge.common.NeoForgeMod;
import org.jetbrains.annotations.Nullable;

/**
 * Todos os títulos, na ordem da tela. O id vai para o save e para as traduções ({@code titulos.titulo.<id>},
 * {@code titulos.efeito.<id>} e {@code titulos.origem.<id>}): nunca mude o id de um título publicado.
 */
public enum Titulo {
    NOVATO("novato", ChatFormatting.GRAY, Origem.inicial(), Efeito.especial(Especial.XP)),
    APRENDIZ("aprendiz", ChatFormatting.WHITE, Origem.capitulo("bem_vindo"),
            Efeito.atributo(Attributes.ENTITY_INTERACTION_RANGE, 0.5, Operation.ADD_VALUE)),
    ENGENHOSO("engenhoso", ChatFormatting.WHITE, Origem.capitulo("qualidade_de_vida"),
            Efeito.atributo(Attributes.ATTACK_SPEED, 0.05, Operation.ADD_MULTIPLIED_BASE)),

    DESBRAVADOR("desbravador", ChatFormatting.GREEN, Origem.capitulo("overworld"),
            Efeito.atributo(Attributes.MOVEMENT_SPEED, 0.04, Operation.ADD_MULTIPLIED_BASE)),
    QUEBRA_SELOS("quebra_selos", ChatFormatting.RED, Origem.capitulo("portal_nether"),
            Efeito.atributo(Attributes.BURNING_TIME, -0.25, Operation.ADD_MULTIPLIED_BASE)),
    FILHO_DAS_CHAMAS("filho_das_chamas", ChatFormatting.RED, Origem.capitulo("nether"), Efeito.especial(Especial.FOGO)),
    VENCEDOR_DOS_SETE("vencedor_dos_sete", ChatFormatting.LIGHT_PURPLE, Origem.capitulo("portal_end"),
            Efeito.atributo(Attributes.ARMOR, 1, Operation.ADD_VALUE)),
    ANDARILHO_DO_VAZIO("andarilho_do_vazio", ChatFormatting.LIGHT_PURPLE, Origem.capitulo("end"),
            Efeito.atributo(Attributes.SAFE_FALL_DISTANCE, 2, Operation.ADD_VALUE)),
    LENDA("lenda", ChatFormatting.GOLD, Origem.capitulo("alem_do_end"),
            Efeito.atributo(Attributes.MAX_HEALTH, 2, Operation.ADD_VALUE)),

    CHEF("chef", ChatFormatting.YELLOW, Origem.capitulo("cozinha"), Efeito.especial(Especial.SATURACAO_COMIDA)),
    INTENDENTE("intendente", ChatFormatting.YELLOW, Origem.capitulo("armazenamento"),
            Efeito.atributo(Attributes.SNEAKING_SPEED, 0.15, Operation.ADD_MULTIPLIED_BASE)),
    ARQUITETO("arquiteto", ChatFormatting.YELLOW, Origem.capitulo("decoracao"),
            Efeito.atributo(Attributes.BLOCK_INTERACTION_RANGE, 1, Operation.ADD_VALUE)),

    ENGENHEIRO("engenheiro", ChatFormatting.AQUA, Origem.capitulo("create"),
            Efeito.atributo(Attributes.BLOCK_BREAK_SPEED, 0.1, Operation.ADD_MULTIPLIED_BASE)),
    MAQUINISTA("maquinista", ChatFormatting.AQUA, Origem.capitulo("create_latao"),
            Efeito.atributo(Attributes.STEP_HEIGHT, 0.5, Operation.ADD_VALUE)),
    ARCANISTA("arcanista", ChatFormatting.AQUA, Origem.capitulo("create_addons"), Efeito.especial(Especial.MAGIA)),
    AS_DOS_CEUS("as_dos_ceus", ChatFormatting.AQUA, Origem.capitulo("aviacao"),
            Efeito.atributo(Attributes.FALL_DAMAGE_MULTIPLIER, -0.2, Operation.ADD_MULTIPLIED_BASE)),
    ASTRONAUTA("astronauta", ChatFormatting.AQUA, Origem.capitulo("ad_astra"),
            Efeito.atributo(Attributes.GRAVITY, -0.1, Operation.ADD_MULTIPLIED_BASE)),

    LOBO_DO_MAR("lobo_do_mar", ChatFormatting.BLUE, Origem.capitulo("oceanos"),
            Efeito.atributo(Attributes.OXYGEN_BONUS, 1, Operation.ADD_VALUE)),
    NATURALISTA("naturalista", ChatFormatting.DARK_GREEN, Origem.capitulo("fauna"),
            Efeito.atributo(NeoForgeMod.SWIM_SPEED, 0.1, Operation.ADD_MULTIPLIED_BASE)),
    CACADOR_DE_RELIQUIAS("cacador_de_reliquias", ChatFormatting.DARK_GREEN, Origem.capitulo("estruturas"),
            Efeito.atributo(Attributes.LUCK, 1, Operation.ADD_VALUE)),
    ALGOZ_DOS_COVIS("algoz_dos_covis", ChatFormatting.DARK_RED, Origem.capitulo("cataclysm"), Efeito.especial(Especial.CHEFES)),
    DISCIPULO_DO_SOL("discipulo_do_sol", ChatFormatting.GOLD, Origem.capitulo("mowzies"), Efeito.especial(Especial.SOL)),
    CACADOR_DE_LENDAS("cacador_de_lendas", ChatFormatting.DARK_RED, Origem.capitulo("legendary"),
            Efeito.atributo(Attributes.ATTACK_DAMAGE, 0.5, Operation.ADD_VALUE)),
    INABALAVEL("inabalavel", ChatFormatting.DARK_RED, Origem.capitulo("bosses_rise"),
            Efeito.atributo(Attributes.KNOCKBACK_RESISTANCE, 0.1, Operation.ADD_VALUE)),
    FLAGELO_DOS_ILAGERS("flagelo_dos_ilagers", ChatFormatting.DARK_GRAY, Origem.capitulo("ilagers"), Efeito.especial(Especial.ILAGERS)),
    DOMADOR_DE_DRAGOES("domador_de_dragoes", ChatFormatting.DARK_PURPLE, Origem.capitulo("ice_and_fire"),
            Efeito.atributo(Attributes.ARMOR_TOUGHNESS, 1, Operation.ADD_VALUE)),
    PORTADOR_DE_RELIQUIAS("portador_de_reliquias", ChatFormatting.BLUE, Origem.capitulo("relics"),
            Efeito.atributo(Attributes.JUMP_STRENGTH, 0.05, Operation.ADD_MULTIPLIED_BASE)),

    MESTRE_DO_LIVRO("mestre_do_livro", ChatFormatting.GOLD, Origem.todosOsCapitulos(), Efeito.especial(Especial.REGENERACAO)),
    MATADOR_DE_DRAGOES("matador_de_dragoes", ChatFormatting.DARK_PURPLE, Origem.avanco("minecraft:end/kill_dragon"),
            Efeito.especial(Especial.XP_CRIATURAS)),
    VETERANO("veterano", ChatFormatting.GOLD, Origem.horas(100), Efeito.especial(Especial.EXPLOSAO)),
    PIONEIRO("pioneiro", ChatFormatting.GREEN, Origem.pioneiro(), Efeito.especial(Especial.SATURACAO_TEMPO));

    private static final Map<String, Titulo> POR_ID = new HashMap<>();

    static {
        for (Titulo t : values()) POR_ID.put(t.id, t);
    }

    public final String id;
    public final ChatFormatting cor;
    public final Origem origem;
    public final Efeito efeito;

    Titulo(String id, ChatFormatting cor, Origem origem, Efeito efeito) {
        this.id = id;
        this.cor = cor;
        this.origem = origem;
        this.efeito = efeito;
    }

    public static @Nullable Titulo porId(@Nullable String id) {
        return id == null ? null : POR_ID.get(id);
    }

    public MutableComponent nome() {
        return Component.translatable("titulos.titulo." + id).withStyle(cor);
    }

    public MutableComponent descricaoEfeito() {
        return Component.translatable("titulos.efeito." + id);
    }

    public MutableComponent descricaoOrigem() {
        return Component.translatable("titulos.origem." + id, teclaDoLivro());
    }

    /** A tecla do Livro de Missões do próprio jogador. */
    public static Component teclaDoLivro() {
        return Component.keybind("key.ftbquests.quests");
    }

    /** Como o título se conquista. {@code valor} é o arquivo do capítulo, o avanço ou as horas. */
    public record Origem(Tipo tipo, String valor) {
        public enum Tipo { INICIAL, CAPITULO, TODOS_OS_CAPITULOS, AVANCO, HORAS, PIONEIRO }

        static Origem inicial() { return new Origem(Tipo.INICIAL, ""); }
        static Origem capitulo(String arquivo) { return new Origem(Tipo.CAPITULO, arquivo); }
        static Origem todosOsCapitulos() { return new Origem(Tipo.TODOS_OS_CAPITULOS, ""); }
        static Origem avanco(String id) { return new Origem(Tipo.AVANCO, id); }
        static Origem horas(int horas) { return new Origem(Tipo.HORAS, Integer.toString(horas)); }
        static Origem pioneiro() { return new Origem(Tipo.PIONEIRO, ""); }
    }

    /** Efeitos que não são um atributo: cada um tem o seu ponto em {@link Efeitos}. */
    public enum Especial { XP, XP_CRIATURAS, FOGO, SATURACAO_COMIDA, MAGIA, CHEFES, SOL, ILAGERS, REGENERACAO, EXPLOSAO, SATURACAO_TEMPO }

    /** Um atributo (modificador aplicado enquanto o título está em uso) ou um efeito especial. */
    public record Efeito(@Nullable Holder<Attribute> atributo, double valor, @Nullable Operation operacao, @Nullable Especial especial) {
        static Efeito atributo(Holder<Attribute> atributo, double valor, Operation operacao) {
            return new Efeito(atributo, valor, operacao, null);
        }

        static Efeito especial(Especial especial) {
            return new Efeito(null, 0, null, especial);
        }
    }
}
