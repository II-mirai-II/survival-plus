package net.mirai.correcoes.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.seibel.distanthorizons.api.interfaces.override.rendering.IDhApiShaderProgram;
import com.seibel.distanthorizons.api.objects.math.DhApiVec3f;
import com.seibel.distanthorizons.common.render.openGl.glObject.buffer.GLVertexBuffer;
import com.seibel.distanthorizons.common.render.openGl.glObject.buffer.GlQuadIndexBuffer;
import com.seibel.distanthorizons.common.render.openGl.terrain.GlDhTerrainShaderProgram_neoforge;
import com.seibel.distanthorizons.coreapi.DependencyInjection.ApiEventInjector;
import net.mirai.correcoes.cliente.HorizonteLeve;
import org.lwjgl.opengl.GL15C;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * O laço que desenha o horizonte (ver {@link HorizonteLeve}). O primeiro pedaço da passada segue o caminho original, que
 * liga tudo; nos outros, só a posição muda, e só se o pedaço tiver algo para desenhar.
 */
@Pseudo
@Mixin(value = GlDhTerrainShaderProgram_neoforge.class, remap = false)
public abstract class HorizonteLeveMixin {
    @Unique private boolean correcoes$preparado;
    @Unique private boolean correcoes$falta;
    @Unique private int correcoes$indices;
    @Unique private IDhApiShaderProgram correcoes$programa;
    @Unique private DhApiVec3f correcoes$posicao;

    @Inject(method = "render", at = @At("HEAD"), require = 0)
    private void correcoes$comeca(CallbackInfo ci) {
        correcoes$preparado = false;
        correcoes$falta = false;
        correcoes$indices = 0;
        HorizonteLeve.novaPassada();
    }

    @WrapOperation(method = "render", require = 0, at = @At(value = "INVOKE",
        target = "Lcom/seibel/distanthorizons/api/interfaces/override/rendering/IDhApiShaderProgram;bind()V"))
    private void correcoes$liga(IDhApiShaderProgram programa, Operation<Void> original) {
        if (!correcoes$preparado) {
            original.call(programa);
        }
    }

    @WrapOperation(method = "render", require = 0, at = @At(value = "INVOKE",
        target = "Lcom/seibel/distanthorizons/api/interfaces/override/rendering/IDhApiShaderProgram;setModelOffsetPos(Lcom/seibel/distanthorizons/api/objects/math/DhApiVec3f;)V"))
    private void correcoes$guardaPosicao(IDhApiShaderProgram programa, DhApiVec3f posicao, Operation<Void> original) {
        if (correcoes$preparado) {
            correcoes$programa = programa;
            correcoes$posicao = posicao;
            correcoes$falta = true;
        } else {
            original.call(programa, posicao);
        }
    }

    // O primeiro fireAllEvents é o do começo da passada; o segundo, o de cada pedaço.
    @WrapOperation(method = "render", require = 0, at = @At(value = "INVOKE", ordinal = 1,
        target = "Lcom/seibel/distanthorizons/coreapi/DependencyInjection/ApiEventInjector;fireAllEvents(Ljava/lang/Class;Ljava/lang/Object;)Z"))
    private boolean correcoes$avisa(ApiEventInjector avisos, Class<?> evento, Object dados, Operation<Boolean> original) {
        if (correcoes$preparado) {
            return false;
        }
        boolean cancelado = original.call(avisos, evento, dados);
        correcoes$preparado = HorizonteLeve.ligado && HorizonteLeve.soOIrisEscuta();
        return cancelado;
    }

    @WrapOperation(method = "render", require = 0, at = @At(value = "INVOKE",
        target = "Lcom/seibel/distanthorizons/common/render/openGl/glObject/buffer/GLVertexBuffer;bind()V"))
    private void correcoes$vertices(GLVertexBuffer buffer, Operation<Void> original) {
        if (correcoes$falta) {
            correcoes$falta = false;
            if (!HorizonteLeve.posiciona(correcoes$posicao)) {
                correcoes$programa.setModelOffsetPos(correcoes$posicao);
            }
        }
        // Continua valendo para o caminho antigo do OpenGL, em que o bindVertexBuffer depende dele.
        original.call(buffer);
    }

    @WrapOperation(method = "render", require = 0, at = @At(value = "INVOKE",
        target = "Lcom/seibel/distanthorizons/common/render/openGl/glObject/buffer/GlQuadIndexBuffer;bind()V"))
    private void correcoes$indices(GlQuadIndexBuffer buffer, Operation<Void> original) {
        if (correcoes$preparado) {
            int id = buffer.getId();
            if (id == correcoes$indices) {
                return;
            }
            correcoes$indices = id;
        }
        original.call(buffer);
    }

    @WrapOperation(method = "render", require = 0, at = @At(value = "INVOKE",
        target = "Lcom/seibel/distanthorizons/common/render/openGl/glObject/buffer/GLVertexBuffer;unbind()V"))
    private void correcoes$soltaVertices(GLVertexBuffer buffer, Operation<Void> original) {
        if (!correcoes$preparado) {
            original.call(buffer);
        }
    }

    @WrapOperation(method = "render", require = 0, at = @At(value = "INVOKE",
        target = "Lcom/seibel/distanthorizons/common/render/openGl/glObject/buffer/GlQuadIndexBuffer;unbind()V"))
    private void correcoes$soltaIndices(GlQuadIndexBuffer buffer, Operation<Void> original) {
        if (!correcoes$preparado) {
            original.call(buffer);
        }
    }

    @Inject(method = "render", require = 0, at = @At(value = "INVOKE",
        target = "Lcom/seibel/distanthorizons/common/render/openGl/terrain/GlModelQuadTable;unbind()V"))
    private void correcoes$termina(CallbackInfo ci) {
        if (correcoes$preparado) {
            GL15C.glBindBuffer(GL15C.GL_ARRAY_BUFFER, 0);
            GL15C.glBindBuffer(GL15C.GL_ELEMENT_ARRAY_BUFFER, 0);
            correcoes$preparado = false;
        }
        correcoes$programa = null;
        correcoes$posicao = null;
    }
}
