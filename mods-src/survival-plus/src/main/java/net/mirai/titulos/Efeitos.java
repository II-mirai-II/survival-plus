package net.mirai.titulos;

import java.util.HashSet;
import java.util.Set;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.tags.DamageTypeTags;
import net.minecraft.tags.EntityTypeTags;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.damagesource.DamageTypes;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.ai.attributes.Attribute;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.food.FoodData;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.item.ItemStack;
import net.minecraft.resources.ResourceLocation;
import net.neoforged.neoforge.common.Tags;
import net.neoforged.neoforge.event.entity.living.LivingEntityUseItemEvent;
import net.neoforged.neoforge.event.entity.living.LivingExperienceDropEvent;
import net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent;
import net.neoforged.neoforge.event.entity.player.PlayerXpEvent;
import net.neoforged.neoforge.event.tick.PlayerTickEvent;

/**
 * Efeito do título em uso. Só um título vale por vez, então os efeitos não se somam: todos são pequenos de propósito,
 * para um jogador não ficar forte demais.
 */
final class Efeitos {
    /** Id fixo do modificador: trocar de título tira o anterior antes de pôr o novo. */
    static final ResourceLocation MODIFICADOR = Titulos.id("efeito");

    private static final Set<Holder<Attribute>> ATRIBUTOS = new HashSet<>();

    static {
        for (Titulo t : Titulo.values()) if (t.efeito.atributo() != null) ATRIBUTOS.add(t.efeito.atributo());
    }

    private Efeitos() {}

    /** Tira o efeito anterior e põe o do título (se ele for de atributo). Vale na entrada, no respawn e na troca. */
    static void aplicar(ServerPlayer player, Titulo titulo) {
        for (Holder<Attribute> atributo : ATRIBUTOS) {
            AttributeInstance instancia = player.getAttribute(atributo);
            if (instancia != null) instancia.removeModifier(MODIFICADOR);
        }
        if (titulo == null || titulo.efeito.atributo() == null) return;
        AttributeInstance instancia = player.getAttribute(titulo.efeito.atributo());
        if (instancia != null) {
            instancia.addTransientModifier(new AttributeModifier(MODIFICADOR, titulo.efeito.valor(), titulo.efeito.operacao()));
        }
    }

    private static boolean usa(Entity entity, Titulo.Especial especial) {
        if (!(entity instanceof ServerPlayer player)) return false;
        Titulo t = Dados.de(player.server).emUso(player.getUUID());
        return t != null && t.efeito.especial() == especial;
    }

    /** Novato: +5% de XP. A fração vira 1 ponto a mais com a mesma chance, para valer também em orbes pequenas. */
    static void xp(PlayerXpEvent.XpChange event) {
        if (event.getAmount() <= 0 || !usa(event.getEntity(), Titulo.Especial.XP)) return;
        event.setAmount(event.getAmount() + bonus(event.getEntity(), event.getAmount(), 0.05));
    }

    /** Matador de Dragões: +10% de XP das criaturas que o jogador mata. */
    static void xpCriaturas(LivingExperienceDropEvent event) {
        if (event.getAttackingPlayer() == null || !usa(event.getAttackingPlayer(), Titulo.Especial.XP_CRIATURAS)) return;
        int xp = event.getDroppedExperience();
        if (xp > 0) event.setDroppedExperience(xp + bonus(event.getAttackingPlayer(), xp, 0.1));
    }

    /** A parte inteira do bônus, mais 1 com a chance da fração: na média dá a porcentagem certa. */
    private static int bonus(Entity entity, int quantia, double porcentagem) {
        double bonus = quantia * porcentagem;
        int inteiro = (int) bonus;
        if (entity.getRandom().nextDouble() < bonus - inteiro) inteiro++;
        return inteiro;
    }

    static void dano(LivingIncomingDamageEvent event) {
        DamageSource fonte = event.getSource();
        Entity alvo = event.getEntity();
        float fator = 1f;

        // Quem leva o dano
        if (alvo instanceof ServerPlayer) {
            if (fonte.is(DamageTypeTags.IS_FIRE) && usa(alvo, Titulo.Especial.FOGO)) fator *= 0.9f;
            if ((fonte.is(DamageTypes.MAGIC) || fonte.is(DamageTypes.INDIRECT_MAGIC)) && usa(alvo, Titulo.Especial.MAGIA)) fator *= 0.9f;
            if (fonte.is(DamageTypeTags.IS_EXPLOSION) && usa(alvo, Titulo.Especial.EXPLOSAO)) fator *= 0.9f;
            Entity agressor = fonte.getEntity();
            if (agressor != null && agressor.getType().is(EntityTypeTags.RAIDERS) && usa(alvo, Titulo.Especial.ILAGERS)) fator *= 0.9f;
        }

        // Quem bate
        Entity atacante = fonte.getEntity();
        if (atacante instanceof ServerPlayer && atacante != alvo) {
            if (alvo.getType().is(Tags.EntityTypes.BOSSES) && usa(atacante, Titulo.Especial.CHEFES)) fator *= 1.05f;
            if (usa(atacante, Titulo.Especial.SOL) && atacante.level().isDay()
                    && atacante.level().canSeeSky(BlockPos.containing(atacante.getEyePosition()))) {
                fator *= 1.05f;
            }
        }

        if (fator != 1f) event.setAmount(event.getAmount() * fator);
    }

    /** Chef: a comida dá 20% a mais de saturação (sem passar da fome, como no jogo). */
    static void comer(LivingEntityUseItemEvent.Finish event) {
        if (!usa(event.getEntity(), Titulo.Especial.SATURACAO_COMIDA)) return;
        ServerPlayer player = (ServerPlayer) event.getEntity();
        ItemStack item = event.getItem();
        FoodProperties comida = item.getFoodProperties(player);
        if (comida == null || comida.saturation() <= 0) return;
        FoodData fome = player.getFoodData();
        fome.setSaturation(Math.min(fome.getSaturationLevel() + comida.saturation() * 0.2f, fome.getFoodLevel()));
    }

    /** Mestre do Livro (½ coração a cada 30 s) e Pioneiro (1 de saturação a cada 5 min). */
    static void tick(PlayerTickEvent.Post event) {
        if (!(event.getEntity() instanceof ServerPlayer player) || player.tickCount % 600 != 0 || !player.isAlive()) return;
        Titulo t = Dados.de(player.server).emUso(player.getUUID());
        if (t == null || t.efeito.especial() == null) return;
        if (t.efeito.especial() == Titulo.Especial.REGENERACAO && player.getHealth() < player.getMaxHealth()) {
            player.heal(1f);
        } else if (t.efeito.especial() == Titulo.Especial.SATURACAO_TEMPO && player.tickCount % 6000 == 0) {
            FoodData fome = player.getFoodData();
            fome.setSaturation(Math.min(fome.getSaturationLevel() + 1f, fome.getFoodLevel()));
        }
    }
}
