package net.mirai.aljava;

import java.util.function.Supplier;
import net.minecraft.core.NonNullList;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.world.Container;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.ClickType;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.ItemContainerContents;

/** A aljava aberta: uma fileira só de flechas. A da esquerda é usada primeiro. */
public final class MenuAljava extends AbstractContainerMenu {
    private final int espaco;

    MenuAljava(int id, Inventory inventario, int espaco) {
        this(id, inventario, espaco, new Vista(() -> achar(inventario.player, espaco)));
    }

    static MenuAljava noCliente(int id, Inventory inventario, RegistryFriendlyByteBuf dados) {
        return new MenuAljava(id, inventario, dados.readVarInt(), new SimpleContainer(Aljava.TAMANHO));
    }

    private MenuAljava(int id, Inventory inventario, int espaco, Container flechas) {
        super(Aljava.MENU.get(), id);
        this.espaco = espaco;
        for (int i = 0; i < Aljava.TAMANHO; i++) {
            addSlot(new Slot(flechas, i, 8 + i * 18, 18) {
                @Override
                public boolean mayPlace(ItemStack item) {
                    return Aljava.aceita(item);
                }
            });
        }
        for (int linha = 0; linha < 3; linha++) {
            for (int i = 0; i < 9; i++) addSlot(doJogador(inventario, 9 + linha * 9 + i, 8 + i * 18, 49 + linha * 18));
        }
        for (int i = 0; i < 9; i++) addSlot(doJogador(inventario, i, 8 + i * 18, 107));
    }

    /** A aljava aberta não sai do lugar. */
    private Slot doJogador(Inventory inventario, int indice, int x, int y) {
        return new Slot(inventario, indice, x, y) {
            @Override
            public boolean mayPickup(Player jogador) {
                return indice != espaco;
            }
        };
    }

    static ItemStack achar(Player jogador, int espaco) {
        ItemStack item = espaco < 0 ? Aljava.vestida(jogador) : jogador.getInventory().getItem(espaco);
        return item.is(Aljava.ITEM.get()) ? item : ItemStack.EMPTY;
    }

    @Override
    public void clicked(int onde, int botao, ClickType tipo, Player jogador) {
        // Trocar pelo número da barra ou pela outra mão não passa pelo mayPickup do outro lado da troca.
        if (tipo == ClickType.SWAP && botao == espaco) return;
        super.clicked(onde, botao, tipo, jogador);
    }

    @Override
    public ItemStack quickMoveStack(Player jogador, int onde) {
        Slot slot = slots.get(onde);
        if (!slot.hasItem() || !slot.mayPickup(jogador)) return ItemStack.EMPTY;
        ItemStack item = slot.getItem();
        ItemStack antes = item.copy();
        boolean moveu = onde < Aljava.TAMANHO
                ? moveItemStackTo(item, Aljava.TAMANHO, slots.size(), true)
                : moveItemStackTo(item, 0, Aljava.TAMANHO, false);
        if (!moveu) return ItemStack.EMPTY;
        if (item.isEmpty()) slot.setByPlayer(ItemStack.EMPTY);
        else slot.setChanged();
        return antes;
    }

    @Override
    public boolean stillValid(Player jogador) {
        return jogador.level().isClientSide || jogador.isAlive() && !achar(jogador, espaco).isEmpty();
    }

    /** Lê e grava direto no item: uma flecha pega do chão com a tela aberta aparece nela, e nada existe em dobro. */
    private static final class Vista extends SimpleContainer {
        private final Supplier<ItemStack> aljava;
        private ItemContainerContents lido;

        Vista(Supplier<ItemStack> aljava) {
            super(Aljava.TAMANHO);
            this.aljava = aljava;
        }

        private void ler() {
            ItemStack item = aljava.get();
            ItemContainerContents agora = Aljava.conteudo(item);
            if (agora == lido) return;
            NonNullList<ItemStack> flechas = Aljava.abrir(item);
            for (int i = 0; i < flechas.size(); i++) getItems().set(i, flechas.get(i));
            lido = agora;
        }

        @Override
        public ItemStack getItem(int i) {
            ler();
            return super.getItem(i);
        }

        @Override
        public ItemStack removeItem(int i, int quantas) {
            ler();
            return super.removeItem(i, quantas);
        }

        @Override
        public ItemStack removeItemNoUpdate(int i) {
            ler();
            return super.removeItemNoUpdate(i);
        }

        @Override
        public void setItem(int i, ItemStack item) {
            ler();
            super.setItem(i, item);
        }

        @Override
        public void setChanged() {
            super.setChanged();
            ItemStack item = aljava.get();
            if (item.isEmpty()) return;
            Aljava.fechar(item, getItems());
            lido = Aljava.conteudo(item);
        }
    }
}
