package net.mirai.correcoes.mixin;

import com.seibel.distanthorizons.api.objects.math.DhApiVec3f;
import net.irisshaders.iris.compat.dh.IrisLodRenderProgram;
import net.mirai.correcoes.cliente.HorizonteLeve;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Anota qual programa do Iris está desenhando o horizonte (ver {@link HorizonteLeve}). */
@Pseudo
@Mixin(value = IrisLodRenderProgram.class, remap = false)
public abstract class HorizonteDoShaderMixin {
    @Inject(method = "setModelPos", at = @At("HEAD"), require = 0)
    private void correcoes$anota(DhApiVec3f posicao, CallbackInfo ci) {
        HorizonteLeve.usou((IrisLodRenderProgram) (Object) this);
    }
}
