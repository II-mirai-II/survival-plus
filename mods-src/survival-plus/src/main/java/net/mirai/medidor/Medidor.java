package net.mirai.medidor;

import java.util.ArrayList;
import java.util.List;
import net.mirai.medidor.Config.Item;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.effect.MobEffectInstance;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.loading.FMLPaths;
import net.neoforged.neoforge.client.event.RegisterGuiLayersEvent;
import org.lwjgl.opengl.GL11C;

/**
 * Medidor de FPS: uma linha pequena num canto da tela, configurada no Mirai Launcher. O desenho é barato de propósito:
 * o texto só é remontado quando um número muda, tudo vai para a placa em dois envios (um das formas, outro dos textos),
 * e os sensores são lidos em outra linha de execução.
 */
public final class Medidor {
    private static final int MARGEM = 4, ALTURA = 13, RECUO = 5, VAO = 3;
    private static final int FUNDO = 0xA00B0D14, BORDA = 0x40FFFFFF, DIVISA = 0x38FFFFFF;
    private static final int ROTULO = 0xFF9AA3BC, NORMAL = 0xFFF2F4FA, BOM = 0xFF7BE3A8, ATENCAO = 0xFFFFC861, RUIM = 0xFFFF7A8C;

    private record Pedaco(String texto, int cor, int x) {}

    private static Sensores sensores;
    // O que está montado: só muda quando um destes muda.
    private static int fps = -1;
    private static Sensores.Leitura leitura;
    private static Config config;
    private static final List<Pedaco> pedacos = new ArrayList<>();
    private static final List<Integer> divisas = new ArrayList<>();
    private static int largura;

    public Medidor(IEventBus modBus) {
        modBus.addListener(RegisterGuiLayersEvent.class, e ->
            e.registerAboveAll(ResourceLocation.fromNamespaceAndPath("survivalplus", "medidor"), Medidor::desenha));
    }

    private static void desenha(GuiGraphics g, DeltaTracker delta) {
        Minecraft mc = Minecraft.getInstance();
        if (sensores == null) {
            sensores = new Sensores(FMLPaths.CONFIGDIR.get().resolve(Config.ARQUIVO), String.valueOf(GL11C.glGetString(GL11C.GL_RENDERER)));
            sensores.start();
        }
        Config c = sensores.config;
        if (!c.ligado() || mc.options.hideGui || mc.getDebugOverlay().showDebugScreen()) return;
        monta(mc, c, sensores.leitura);
        if (pedacos.isEmpty()) return;

        int x = switch (c.posicao()) {
            case CIMA_ESQUERDA, BAIXO_ESQUERDA -> MARGEM;
            case CIMA_CENTRO -> (g.guiWidth() - largura) / 2;
            case CIMA_DIREITA, BAIXO_DIREITA -> g.guiWidth() - largura - MARGEM;
        };
        int y = switch (c.posicao()) {
            case CIMA_ESQUERDA, CIMA_CENTRO -> MARGEM;
            case CIMA_DIREITA -> MARGEM + efeitos(mc);
            case BAIXO_ESQUERDA, BAIXO_DIREITA -> g.guiHeight() - ALTURA - MARGEM;
        };
        g.drawManaged(() -> pinta(g, mc.font, x, y));
    }

    /** O jogo desenha os efeitos de poção nesse canto, em até duas filas de 26: o medidor fica embaixo delas. */
    private static int efeitos(Minecraft mc) {
        if (mc.player == null) return 0;
        int filas = 0;
        for (MobEffectInstance efeito : mc.player.getActiveEffects())
            if (efeito.showIcon()) filas = Math.max(filas, efeito.getEffect().value().isBeneficial() ? 1 : 2);
        return filas * 26;
    }

    private static void pinta(GuiGraphics g, Font fonte, int x, int y) {
        // Cantos arredondados com três retângulos, e uma linha clara no alto.
        g.fill(x + 1, y, x + largura - 1, y + ALTURA, FUNDO);
        g.fill(x, y + 1, x + 1, y + ALTURA - 1, FUNDO);
        g.fill(x + largura - 1, y + 1, x + largura, y + ALTURA - 1, FUNDO);
        g.fill(x + 1, y, x + largura - 1, y + 1, BORDA);
        for (int d : divisas) g.fill(x + d, y + 3, x + d + 1, y + ALTURA - 3, DIVISA);
        for (Pedaco p : pedacos) g.drawString(fonte, p.texto, x + p.x, y + 3, p.cor, false);
    }

    private static void monta(Minecraft mc, Config c, Sensores.Leitura l) {
        int agora = mc.getFps();
        if (agora == fps && l == leitura && c == config) return;
        fps = agora; leitura = l; config = c;
        pedacos.clear();
        divisas.clear();
        largura = RECUO;
        if (c.mostra(Item.FPS)) {
            poe(mc.font, String.valueOf(agora), agora >= 60 ? BOM : agora >= 30 ? ATENCAO : RUIM);
            poe(mc.font, "FPS", ROTULO);
        }
        parte(mc.font, "CPU", l.usoCpu(), l.tempCpu(), 80, 90);
        parte(mc.font, "GPU", l.usoGpu(), l.tempGpu(), 78, 86);
        largura += RECUO - VAO;
    }

    /** Um componente: rótulo, uso e temperatura. Sem nenhuma leitura, ele não aparece. */
    private static void parte(Font fonte, String rotulo, Integer uso, Integer temperatura, int morno, int quente) {
        if (uso == null && temperatura == null) return;
        if (!pedacos.isEmpty()) { divisas.add(largura + 1); largura += 5; }
        poe(fonte, rotulo, ROTULO);
        if (uso != null) poe(fonte, uso + "%", NORMAL);
        if (temperatura != null) poe(fonte, temperatura + "°C", temperatura >= quente ? RUIM : temperatura >= morno ? ATENCAO : NORMAL);
    }

    private static void poe(Font fonte, String texto, int cor) {
        pedacos.add(new Pedaco(texto, cor, largura));
        largura += fonte.width(texto) + VAO;
    }
}
