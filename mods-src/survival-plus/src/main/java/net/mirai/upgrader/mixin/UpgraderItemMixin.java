package net.mirai.upgrader.mixin;

import java.util.List;
import net.execheinz.upgrader.UpgraderConfig;
import net.execheinz.upgrader.item.UpgraderItem;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** A tela não explica as regras do grupo, então quem explica é a descrição do item. */
@Mixin(UpgraderItem.class)
abstract class UpgraderItemMixin {
    @Inject(method = "appendHoverText", at = @At("RETURN"))
    private void upgrader$regras(ItemStack pilha, Item.TooltipContext contexto, List<Component> linhas, TooltipFlag flag, CallbackInfo ci) {
        linhas.add(Component.translatable("survivalplus.upgrader.risco").withStyle(ChatFormatting.RED));
        boolean limitado = UpgraderConfig.attemptLimit > 0 && UpgraderConfig.attemptWindowSeconds > 0;
        linhas.add((limitado ? Component.translatable("survivalplus.upgrader.limite", UpgraderConfig.attemptLimit)
                : Component.translatable("survivalplus.upgrader.sobra")).withStyle(ChatFormatting.GRAY));
        linhas.add(Component.translatable("survivalplus.upgrader.portais").withStyle(ChatFormatting.GRAY));
        linhas.add(Component.translatable("survivalplus.upgrader.comum").withStyle(ChatFormatting.GRAY));
    }
}
