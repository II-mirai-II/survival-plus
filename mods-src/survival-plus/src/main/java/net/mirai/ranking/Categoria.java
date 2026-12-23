package net.mirai.ranking;

import java.util.HashMap;
import java.util.Map;
import net.minecraft.core.Holder;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.ai.attributes.Attribute;
import net.minecraft.world.entity.ai.attributes.AttributeModifier.Operation;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;
import org.jetbrains.annotations.Nullable;

/**
 * Os placares, na ordem da tela, com o prêmio do 1º lugar. O id vai para o save e para as traduções
 * ({@code ranking.categoria.<id>} e {@code ranking.premio.<id>}): não mude o de um placar publicado.
 * <p>
 * Quem lidera vários placares soma os prêmios, então cada um é pequeno de propósito.
 */
public enum Categoria {
    /** O prêmio é XP, dado por evento (veja {@link Ranking}). */
    TEMPO("tempo", Items.CLOCK, Formato.TEMPO, null, 0, null),
    CRIATURAS("criaturas", Items.IRON_SWORD, Formato.NUMERO, Attributes.ATTACK_DAMAGE, 0.5, Operation.ADD_VALUE),
    CHEFES("chefes", Items.WITHER_SKELETON_SKULL, Formato.NUMERO, Attributes.ARMOR, 1, Operation.ADD_VALUE),
    MINERACAO("mineracao", Items.DIAMOND_PICKAXE, Formato.NUMERO, Attributes.BLOCK_BREAK_SPEED, 0.1, Operation.ADD_MULTIPLIED_BASE),
    FABRICACAO("fabricacao", Items.CRAFTING_TABLE, Formato.NUMERO, Attributes.BLOCK_INTERACTION_RANGE, 0.5, Operation.ADD_VALUE),
    DISTANCIA("distancia", Items.LEATHER_BOOTS, Formato.DISTANCIA, Attributes.MOVEMENT_SPEED, 0.03, Operation.ADD_MULTIPLIED_BASE),
    PESCA("pesca", Items.FISHING_ROD, Formato.NUMERO, Attributes.LUCK, 1, Operation.ADD_VALUE),
    TITULOS("titulos", Items.NAME_TAG, Formato.NUMERO, Attributes.MAX_HEALTH, 2, Operation.ADD_VALUE),
    /** Sem prêmio: ninguém deve ganhar por morrer. */
    MORTES("mortes", Items.SKELETON_SKULL, Formato.NUMERO, null, 0, null);

    public enum Formato { NUMERO, TEMPO, DISTANCIA }

    private static final Map<String, Categoria> POR_ID = new HashMap<>();

    static {
        for (Categoria c : values()) POR_ID.put(c.id, c);
    }

    public final String id;
    public final Item icone;
    public final Formato formato;
    final @Nullable Holder<Attribute> atributo;
    final double valor;
    final @Nullable Operation operacao;
    final ResourceLocation modificador;

    Categoria(String id, Item icone, Formato formato, @Nullable Holder<Attribute> atributo, double valor, @Nullable Operation operacao) {
        this.id = id;
        this.icone = icone;
        this.formato = formato;
        this.atributo = atributo;
        this.valor = valor;
        this.operacao = operacao;
        this.modificador = Ranking.id("ranking/" + id);
    }

    public static @Nullable Categoria porId(String id) {
        return POR_ID.get(id);
    }

    public boolean temPremio() {
        return this != MORTES;
    }

    public MutableComponent nome() {
        return Component.translatable("ranking.categoria." + id);
    }

    public MutableComponent premio() {
        return Component.translatable("ranking.premio." + id);
    }
}
