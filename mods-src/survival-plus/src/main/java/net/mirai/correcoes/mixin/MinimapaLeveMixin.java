package net.mirai.correcoes.mixin;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;
import net.mirai.correcoes.cliente.MinimapaLeve;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import xaero.common.graphics.CustomVertexConsumers;
import xaero.common.minimap.MinimapProcessor;
import xaero.common.minimap.render.MinimapFBORenderer;
import xaero.hud.minimap.module.MinimapSession;

/** O desenho do mapa dentro do minimapa (ver {@link MinimapaLeve}). */
@Pseudo
@Mixin(value = MinimapFBORenderer.class, remap = false)
public abstract class MinimapaLeveMixin {
    @Inject(method = "renderChunksToFBO", at = @At("HEAD"), cancellable = true, require = 0)
    private void correcoes$reaproveita(MinimapSession sessao, GuiGraphics tela, MinimapProcessor minimapa, Vec3 posicao,
        ResourceKey<Level> dimensao, double escala, int largura, float parcial, int nivel, boolean mapaMundi, boolean norteFixo,
        int forma, double seno, double cosseno, boolean caverna, CustomVertexConsumers buffers, CallbackInfo ci) {
        if (MinimapaLeve.aindaServe(sessao, dimensao, largura, norteFixo, forma, caverna)) {
            tela.flush();
            RenderSystem.enableBlend();
            RenderSystem.setShaderColor(1.0F, 1.0F, 1.0F, 1.0F);
            ci.cancel();
        }
    }
}
