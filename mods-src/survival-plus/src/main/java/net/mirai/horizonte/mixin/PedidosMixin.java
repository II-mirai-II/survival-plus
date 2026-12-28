package net.mirai.horizonte.mixin;

import com.seibel.distanthorizons.core.generation.queues.RemoteWorldRetrievalQueue;
import java.util.concurrent.CompletableFuture;
import net.mirai.horizonte.Horizonte;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/** Conta os pedaços do mapa que o Distant Horizons pede ao servidor (ver {@link Horizonte}). */
@Pseudo
@Mixin(value = RemoteWorldRetrievalQueue.class, remap = false)
public abstract class PedidosMixin {
    @Inject(method = "submitRetrievalTask", at = @At("HEAD"), require = 0)
    private void horizonte$conta(long pedaco, byte detalhe, CallbackInfoReturnable<CompletableFuture<?>> ci) {
        Horizonte.pediu();
    }
}
