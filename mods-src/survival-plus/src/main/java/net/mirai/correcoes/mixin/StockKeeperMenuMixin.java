package net.mirai.correcoes.mixin;

import com.simibubi.create.content.logistics.stockTicker.StockKeeperRequestMenu;
import com.simibubi.create.content.logistics.stockTicker.StockTickerBlockEntity;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.MenuType;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Create 6.0.10: ao abrir os pedidos do Painel de Estoque, o servidor cria a tela de categorias, que tem um espaço a mais
 * que a do jogador. Todo item que muda nessa hora aparece um espaço ao lado, e o do 9º espaço derruba a conexão. Com o
 * Relics isso fica fácil de acontecer (issues 345 e 368 do mod). Aqui o servidor cria a tela certa, como o Create já faz
 * na branch mc1.21.1/dev: quando sair uma versão com isso, apague este mixin.
 */
@Mixin(StockKeeperRequestMenu.class)
abstract class StockKeeperMenuMixin {
    @Inject(method = "create", at = @At("HEAD"), cancellable = true)
    private static void correcoes$rightMenu(int id, Inventory inventory, StockTickerBlockEntity ticker, CallbackInfoReturnable<AbstractContainerMenu> cir) {
        MenuType<?> type = BuiltInRegistries.MENU.get(ResourceLocation.parse("create:stock_keeper_request"));
        cir.setReturnValue(new StockKeeperRequestMenu(type, id, inventory, ticker));
    }
}
