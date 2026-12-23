package net.mirai.correcoes.mixin;

import java.util.List;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Relics 0.10.7.8: a descrição de qualquer item chama um método que só existe no jogo do jogador. Se algo no servidor ler
 * uma descrição (uma busca, um filtro), ele cai com NoSuchMethodError (issue 252 do mod). No Minecraft este método é
 * vazio, então no servidor dedicado basta sair antes. A prioridade menor é aplicada antes, e por isso esta saída fica na frente da do Relics.
 */
@Mixin(value = Item.class, priority = 500)
abstract class ItemTooltipMixin {
    @Inject(method = "appendHoverText", at = @At("HEAD"), cancellable = true)
    private void correcoes$nothingOnServer(ItemStack stack, Item.TooltipContext context, List<Component> tooltip, TooltipFlag flag, CallbackInfo ci) {
        ci.cancel();
    }
}
