package net.mirai.correcoes.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;

/**
 * WaterFrames 3: o som das telas era alto demais em 100%. Aqui ele sai com 60% da força: o 100% da tela vale o antigo
 * 60%, o 50% vale o antigo 30%. O número que aparece na tela não muda. O {@code maxVolume} do mod não serve para isso:
 * ele só corta o topo. São os dois caminhos do som: pelo motor do jogo ({@code soundVol}) e direto ({@code rangedVol}).
 */
@Mixin(targets = "me.srrapero720.waterframes.client.display.Display", remap = false)
abstract class VolumeTelaMixin {
    @Unique private static final float CORRECOES$FATOR = 0.6F;

    @ModifyReturnValue(method = "soundVol", at = @At("RETURN"))
    private float correcoes$maisBaixo(float volume) {
        return volume * CORRECOES$FATOR;
    }

    @ModifyReturnValue(method = "rangedVol", at = @At("RETURN"))
    private int correcoes$maisBaixoDireto(int volume) {
        return Math.round(volume * CORRECOES$FATOR);
    }
}
