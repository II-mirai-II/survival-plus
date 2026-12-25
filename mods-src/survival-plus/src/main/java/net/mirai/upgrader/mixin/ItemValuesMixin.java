package net.mirai.upgrader.mixin;

import java.util.Map;
import net.execheinz.upgrader.value.ItemValues;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.mirai.upgrader.Precos;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/** A tabela do mod dá lugar à dos {@link Precos}, e o que não tem preço nela sai da lista. */
@Mixin(value = ItemValues.class, remap = false)
abstract class ItemValuesMixin {
    @Inject(method = "compute", at = @At("HEAD"), cancellable = true)
    private static void upgrader$nossaTabela(Level mundo, CallbackInfoReturnable<Map<Item, Double>> cir) {
        if (!Precos.pronta() && mundo instanceof ServerLevel noServidor) Precos.montar(noServidor.getServer());
        cir.setReturnValue(Precos.valores());
    }

    @Inject(method = "isBlacklisted", at = @At("RETURN"), cancellable = true)
    private static void upgrader$semPreco(Item item, CallbackInfoReturnable<Boolean> cir) {
        if (!cir.getReturnValue() && Precos.pronta() && !Precos.tem(item)) cir.setReturnValue(true);
    }

    @Inject(method = "stackValue", at = @At("RETURN"), cancellable = true)
    private static void upgrader$teto(Level mundo, ItemStack pilha, CallbackInfoReturnable<Double> cir) {
        cir.setReturnValue(Math.min(cir.getReturnValue(), Precos.teto()));
    }
}
