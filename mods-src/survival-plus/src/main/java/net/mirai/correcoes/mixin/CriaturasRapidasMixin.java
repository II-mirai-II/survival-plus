package net.mirai.correcoes.mixin;

import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.mirai.correcoes.cliente.CriaturasRapidas;
import org.lwjgl.system.MemoryStack;
import org.spongepowered.asm.mixin.Dynamic;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Sodium 0.8 + Iris 1.8.14: com shader ligado, toda criatura era desenhada pelo caminho lento.
 *
 * <p>O Sodium só usa a escrita rápida quando o formato do buffer é exatamente o {@code NEW_ENTITY} do jogo. Com shader, o
 * Iris troca esse formato por um maior, e o Sodium desiste, embora o Iris registre um conversor para esse caso (o
 * {@code ModelToEntityVertexSerializer}). Aqui o Sodium aceita também o formato do Iris, e o conversor volta a trabalhar.
 *
 * <p>O Iris precisa saber que o último vértice veio pronto. Ele marcava isso no {@code push}, que o Sodium 0.8.14 renomeou
 * para {@code sodium$push}; a marca é posta aqui. A prioridade maior garante que este mixin entra depois dos dois.
 */
@Mixin(value = BufferBuilder.class, priority = 2000)
public abstract class CriaturasRapidasMixin {
    @Shadow private VertexFormat format;

    @Shadow private void endLastVertex() {
        throw new AssertionError();
    }

    /** Substitui o método padrão da interface {@code VertexBufferWriter}, do Sodium. */
    public boolean sodium$canUseIntrinsics(VertexFormat pedido) {
        return this.format == pedido || CriaturasRapidas.aceita(pedido, this.format);
    }

    @Dynamic("Método do Sodium")
    @Inject(method = "sodium$push", at = @At("HEAD"), remap = false, require = 0)
    private void correcoes$fechaVerticePendente(MemoryStack pilha, long ponteiro, int quantos, VertexFormat formato, CallbackInfo ci) {
        if (CriaturasRapidas.vale(this.format)) {
            this.endLastVertex();
        }
    }

    @Dynamic("Método do Sodium")
    @Inject(method = "sodium$push", at = @At("TAIL"), remap = false, require = 0)
    private void correcoes$avisaIris(MemoryStack pilha, long ponteiro, int quantos, VertexFormat formato, CallbackInfo ci) {
        if (CriaturasRapidas.vale(this.format)) {
            CriaturasRapidas.pularUltimoVertice((BufferBuilder) (Object) this);
        }
    }
}
