package net.mirai.titulos.cliente;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.EntityRenderDispatcher;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.EntityAttachment;
import net.minecraft.world.phys.Vec3;
import net.mirai.ranking.Campeao;
import net.mirai.ranking.cliente.Brilho;
import net.mirai.titulos.EstadoCliente;
import net.mirai.titulos.Inscricao;
import net.neoforged.neoforge.client.ClientHooks;
import org.joml.Matrix4f;

/** Desenha o título na altura do nick e sobe o nick uma linha (como o vanilla faz com o placar abaixo do nome). */
public final class Desenho {
    /** A altura de uma linha de nome, a mesma do vanilla. */
    private static final float LINHA = 9.0F * 1.15F * 0.025F;

    private Desenho() {}

    public static void titulo(PlayerRenderer renderer, AbstractClientPlayer player, PoseStack pose, MultiBufferSource buffers, int luz,
            float parcial) {
        String id = EstadoCliente.ativos.get(player.getUUID());
        Campeao campeao = Campeao.ler(id);
        Inscricao inscricao = campeao == null ? Inscricao.ler(id) : null;
        if (campeao == null && inscricao == null) return;
        EntityRenderDispatcher dispatcher = Minecraft.getInstance().getEntityRenderDispatcher();
        if (!ClientHooks.isNameplateInRenderDistance(player, dispatcher.distanceToSqr(player))) return;
        Vec3 ponto = player.getAttachments().getNullable(EntityAttachment.NAME_TAG, 0, player.getViewYRot(parcial));
        if (ponto == null) return;

        Component texto = campeao != null ? Brilho.texto(campeao) : inscricao.texto();
        boolean atravessa = !player.isDiscrete();
        pose.pushPose();
        pose.translate(ponto.x, ponto.y + 0.5, ponto.z);
        pose.mulPose(dispatcher.cameraOrientation());
        pose.scale(0.025F, -0.025F, 0.025F);
        Matrix4f matriz = pose.last().pose();
        int fundo = (int) (Minecraft.getInstance().options.getBackgroundOpacity(0.25F) * 255.0F) << 24;
        Font fonte = renderer.getFont();
        float x = -fonte.width(texto) / 2.0F;
        fonte.drawInBatch(texto, x, 0, 0x20FFFFFF, false, matriz, buffers,
                atravessa ? Font.DisplayMode.SEE_THROUGH : Font.DisplayMode.NORMAL, fundo, luz);
        if (atravessa) fonte.drawInBatch(texto, x, 0, -1, false, matriz, buffers, Font.DisplayMode.NORMAL, 0, luz);
        pose.popPose();

        // O nick (e o placar, se houver) vem depois, uma linha acima.
        pose.translate(0.0F, LINHA, 0.0F);
    }
}
