package net.mirai.titulos.mixin;

import net.minecraft.server.players.PlayerList;
import net.mirai.titulos.Titulos;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.Constant;
import org.spongepowered.asm.mixin.injection.ModifyConstant;

/** O vanilla manda o ping de todos para o Tab a cada 600 ticks (30 s); aqui vai a cada 2 s. */
@Mixin(PlayerList.class)
abstract class PlayerListMixin {
    @ModifyConstant(method = "tick", constant = @Constant(intValue = 600))
    private int titulos$tabFrequente(int original) {
        return Titulos.INTERVALO_TAB_TICKS;
    }
}
