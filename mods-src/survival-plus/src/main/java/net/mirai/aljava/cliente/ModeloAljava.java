package net.mirai.aljava.cliente;

import com.mojang.blaze3d.vertex.PoseStack;
import net.mirai.aljava.Aljava;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.EntityModel;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.geom.ModelLayerLocation;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.model.geom.PartPose;
import net.minecraft.client.model.geom.builders.CubeDeformation;
import net.minecraft.client.model.geom.builders.CubeListBuilder;
import net.minecraft.client.model.geom.builders.LayerDefinition;
import net.minecraft.client.model.geom.builders.MeshDefinition;
import net.minecraft.client.model.geom.builders.PartDefinition;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemStack;
import top.theillusivec4.curios.api.SlotContext;
import top.theillusivec4.curios.api.client.ICurioRenderer;

/** A aljava no quadril direito, inclinada para trás: nas costas ela brigaria com a mochila, a capa e o élitro. */
final class ModeloAljava implements ICurioRenderer {
    static final ModelLayerLocation CAMADA = new ModelLayerLocation(Cliente.id("aljava"), "main");
    private static final ResourceLocation TEXTURA = Cliente.id("textures/entity/aljava.png");
    private static final int FLECHAS = 4;

    private final ModelPart raiz;
    private final ModelPart[] flechas = new ModelPart[FLECHAS];

    ModeloAljava() {
        raiz = Minecraft.getInstance().getEntityModels().bakeLayer(CAMADA).getChild("aljava");
        for (int i = 0; i < FLECHAS; i++) flechas[i] = raiz.getChild("flecha" + i);
    }

    static LayerDefinition criar() {
        MeshDefinition malha = new MeshDefinition();
        PartDefinition aljava = malha.getRoot().addOrReplaceChild("aljava", CubeListBuilder.create()
                .texOffs(0, 0).addBox(-1.5F, 0, -2, 3, 9, 4)
                .texOffs(0, 14).addBox(-1.5F, 0, -2, 3, 2, 4, new CubeDeformation(0.3F)), PartPose.ZERO);
        float[][] onde = {{-0.6F, -0.9F, 0.1F}, {0.6F, 0.7F, -0.12F}, {-0.5F, 0.9F, 0.2F}, {0.5F, -0.7F, -0.2F}};
        for (int i = 0; i < FLECHAS; i++) {
            PartDefinition flecha = aljava.addOrReplaceChild("flecha" + i, CubeListBuilder.create()
                    .texOffs(16, 0).addBox(-1.5F, -4, 0, 3, 5, 0), PartPose.offsetAndRotation(onde[i][0], 0.5F, onde[i][1], onde[i][2], 0.78F, 0));
            flecha.addOrReplaceChild("cruz", CubeListBuilder.create().texOffs(16, 0).addBox(-1.5F, -4, 0, 3, 5, 0), PartPose.rotation(0, 1.57F, 0));
        }
        return LayerDefinition.create(malha, 32, 32);
    }

    @Override
    public <T extends LivingEntity, M extends EntityModel<T>> void render(ItemStack item, SlotContext onde, PoseStack pose, RenderLayerParent<T, M> dono,
            MultiBufferSource buffers, int luz, float limbSwing, float limbSwingAmount, float parcial, float idade, float yaw, float pitch) {
        if (!(dono.getModel() instanceof HumanoidModel<?> corpo)) return;
        int total = Aljava.conteudo(item).nonEmptyStream().mapToInt(ItemStack::getCount).sum();
        for (int i = 0; i < FLECHAS; i++) flechas[i].visible = total > i * 64;
        pose.pushPose();
        corpo.body.translateAndRotate(pose);
        raiz.setPos(-5.6F, 10.5F, 1.5F);
        // Balança um pouco com a perna, sem atravessá-la.
        raiz.setRotation(-0.6F + corpo.rightLeg.xRot * 0.15F, 0, 0.08F);
        raiz.render(pose, buffers.getBuffer(RenderType.entityCutoutNoCull(TEXTURA)), luz, OverlayTexture.NO_OVERLAY);
        pose.popPose();
    }
}
