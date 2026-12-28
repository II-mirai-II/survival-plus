package net.mirai.fluidez.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.mojang.blaze3d.platform.Window;
import java.util.Optional;
import java.util.function.IntConsumer;
import java.util.function.IntSupplier;
import java.util.function.LongSupplier;
import java.util.function.Supplier;
import net.mirai.fluidez.Abertura;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;

/** Sem a janela de carregamento do NeoForge, o jogo abre a dele já no OpenGL mais novo e maximizada (ver Abertura). */
@Mixin(Window.class)
public abstract class AberturaMixin {
    @Shadow @Final private long window;

    @WrapOperation(method = "<init>", require = 0, at = @At(value = "INVOKE", target = "Lnet/neoforged/fml/loading/ImmediateWindowHandler;setupMinecraftWindow(Ljava/util/function/IntSupplier;Ljava/util/function/IntSupplier;Ljava/util/function/Supplier;Ljava/util/function/LongSupplier;)J"))
    private long fluidez$abre(IntSupplier largura, IntSupplier altura, Supplier<String> titulo, LongSupplier monitor, Operation<Long> cria) {
        return Abertura.abre(() -> cria.call(largura, altura, titulo, monitor));
    }

    @WrapOperation(method = "<init>", require = 0, at = @At(value = "INVOKE", target = "Lnet/neoforged/fml/loading/ImmediateWindowHandler;positionWindow(Ljava/util/Optional;Ljava/util/function/IntConsumer;Ljava/util/function/IntConsumer;Ljava/util/function/IntConsumer;Ljava/util/function/IntConsumer;)Z"))
    private boolean fluidez$posiciona(Optional<Object> monitor, IntConsumer largura, IntConsumer altura, IntConsumer x, IntConsumer y, Operation<Boolean> doNeoForge) {
        return doNeoForge.call(monitor, largura, altura, x, y) || Abertura.posiciona(window, largura, altura, x, y);
    }
}
