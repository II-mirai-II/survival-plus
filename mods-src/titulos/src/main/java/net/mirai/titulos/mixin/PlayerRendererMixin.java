package net.mirai.titulos.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraft.network.chat.Component;
import net.mirai.titulos.cliente.Desenho;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * O título vai na altura do nick, e o nick sobe uma linha: o mesmo que o jogo faz com o placar abaixo do nome. Este
 * método só roda quando o nick aparece, então o título segue as mesmas regras (distância, agachado, invisível).
 */
@Mixin(PlayerRenderer.class)
abstract class PlayerRendererMixin {
    @Inject(
            method = "renderNameTag(Lnet/minecraft/client/player/AbstractClientPlayer;Lnet/minecraft/network/chat/Component;Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;IF)V",
            at = @At(value = "INVOKE", target = "Lcom/mojang/blaze3d/vertex/PoseStack;pushPose()V", shift = At.Shift.AFTER))
    private void titulos$titulo(AbstractClientPlayer player, Component nome, PoseStack pose, MultiBufferSource buffers, int luz, float parcial,
            CallbackInfo ci) {
        Desenho.titulo((PlayerRenderer) (Object) this, player, pose, buffers, luz, parcial);
    }
}
