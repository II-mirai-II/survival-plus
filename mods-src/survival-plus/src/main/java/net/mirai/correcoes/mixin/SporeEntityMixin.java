package net.mirai.correcoes.mixin;

import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.Tag;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

/**
 * Relics 0.10.7.8: um esporo sem o Saco de Esporos de origem não consegue ser salvo, e o erro interrompe o salvamento do
 * chunk (issue 263 do mod). Aqui ele é salvo sem o item, que é como a leitura já o entende.
 */
@Pseudo
@Mixin(targets = "it.hurts.sskirillss.relics.entities.SporeEntity")
abstract class SporeEntityMixin {
    @Redirect(method = "addAdditionalSaveData", at = @At(value = "INVOKE",
            target = "Lnet/minecraft/world/item/ItemStack;save(Lnet/minecraft/core/HolderLookup$Provider;)Lnet/minecraft/nbt/Tag;"))
    private Tag correcoes$saveEvenIfEmpty(ItemStack stack, HolderLookup.Provider registries) {
        return stack.saveOptional(registries);
    }
}
