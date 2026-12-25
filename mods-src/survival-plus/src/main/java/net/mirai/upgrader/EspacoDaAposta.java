package net.mirai.upgrader;

import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

/** O espaço da aposta do Upgrader, no mesmo lugar e com as travas dele, e mais as do grupo. */
public final class EspacoDaAposta extends Slot {
    private final Slot original;
    private final Player jogador;

    public EspacoDaAposta(Slot original, Player jogador) {
        super(original.container, original.getContainerSlot(), original.x, original.y);
        this.original = original;
        this.jogador = jogador;
    }

    @Override
    public boolean mayPlace(ItemStack pilha) {
        return original.mayPlace(pilha) && Regras.aceita(jogador, pilha);
    }

    @Override
    public boolean mayPickup(Player quem) {
        return original.mayPickup(quem);
    }
}
