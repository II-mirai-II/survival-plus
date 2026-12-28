package net.mirai.fluidez;

import com.mojang.blaze3d.pipeline.RenderTarget;
import com.mojang.blaze3d.pipeline.TextureTarget;
import com.mojang.blaze3d.platform.GlStateManager;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferUploader;
import java.io.IOException;
import java.lang.invoke.MethodHandle;
import java.lang.invoke.MethodHandles;
import java.lang.reflect.Method;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import net.minecraft.client.Minecraft;
import net.minecraft.world.inventory.InventoryMenu;
import net.neoforged.neoforge.client.event.TextureAtlasStitchedEvent;
import org.lwjgl.opengl.GL;
import org.lwjgl.opengl.GL33C;
import org.lwjgl.opengl.GLCapabilities;

/**
 * Upscaling: o mundo é desenhado menor, num alvo próprio, e o FSR 1 da AMD (licença MIT, serve em qualquer placa) o leva
 * ao tamanho da tela antes do HUD, que continua nítido. A ideia de trocar o alvo durante o mundo é a do mod RenderScale
 * (MIT); o jeito é outro, porque ele pergunta o estado do driver a cada quadro, e cada pergunta faz o processador esperar
 * a placa. Aqui nada é perguntado durante o quadro, e em 100% nada acontece.
 */
public final class Escala {
    static final int MINIMO = 50, INTEIRA = 100;
    /** Nitidez do segundo passe, em stops: o padrão da AMD. Quanto maior, mais suave. */
    private static final double SUAVE = 0.2;
    private static final String PASTA = "/assets/survivalplus/fsr/";
    private static final String VERTICE = "#version 330\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }\n";

    private static int porcento = INTEIRA;
    private static double escala = 1;
    private static TextureTarget mundo;
    private static final MethodHandle VERSAO = versaoDoIris();
    private static RenderTarget ultimoAlvo;
    private static int ultimaVersao;
    private static boolean desenhandoMundo, falhou;
    private static double viesPedido; // o que as texturas dos blocos têm agora
    private static boolean texturasNovas;
    // O que é do OpenGL: criado no primeiro uso e refeito só quando um tamanho muda.
    private static int vao, meio, texturaDoMeio, amplia, realca;
    private static int telaL, telaA, mundoL, mundoA;

    private Escala() {}

    static void ajusta(int valor) {
        porcento = Math.clamp(valor, MINIMO, INTEIRA);
        escala = porcento / 100.0;
    }

    static int porcento() { return porcento; }

    /** O gráfico "Fabuloso!" do jogo, sem shader, guarda o alvo da tela: nele, o mundo fica no tamanho normal. */
    private static boolean ativa() { return porcento < INTEIRA && !falhou && !Minecraft.useShaderTransparency(); }

    private static int menor(int v) { return Math.max(1, (int) Math.round(v * escala)); }

    /** O tamanho da janela, para quem pergunta enquanto o mundo é desenhado (o Create e o Colorwheel perguntam). */
    public static int tamanho(int v) { return desenhandoMundo ? menor(v) : v; }

    /** O alvo principal do jogo, que durante o mundo é o nosso. */
    public static RenderTarget alvo(RenderTarget doJogo) { return desenhandoMundo ? mundo : doJogo; }

    /** Antes de o jogo desenhar o mundo. */
    public static void antesDoMundo() {
        Minecraft mc = Minecraft.getInstance();
        RenderTarget tela = mc.getMainRenderTarget();
        if (!ativa()) {
            texturas(mc, 0);
            if (mundo != null) {
                contorno(mc, tela.width, tela.height);
                avisaIris(tela);
                mundo.destroyBuffers();
                mundo = null;
                tela.bindWrite(true);
            }
            return;
        }
        int l = menor(tela.width), a = menor(tela.height);
        if (mundo == null) {
            avisaIris(tela); // até aqui era ela
            mundo = new TextureTarget(l, a, true, Minecraft.ON_OSX);
            mundo.setClearColor(0, 0, 0, 0);
        } else if (mundo.width != l || mundo.height != a) {
            mundo.resize(l, a, Minecraft.ON_OSX);
        }
        if (tela.isStencilEnabled() && !mundo.isStencilEnabled()) mundo.enableStencil();
        texturas(mc, Math.log(escala) / Math.log(2));
        contorno(mc, l, a);
        avisaIris(mundo);
        desenhandoMundo = true;
        mundo.bindWrite(true);
    }

    /**
     * Numa imagem menor, a placa escolhe versões mais borradas das texturas (os mipmaps), e o que se perde ali nenhum filtro
     * traz de volta. O desconto faz a escolha ser a da tela inteira: é o que a AMD recomenda para o FSR. Um ampliador de
     * fora do jogo não tem como fazer isso.
     */
    private static void texturas(Minecraft mc, double vies) {
        if (vies == viesPedido && !texturasNovas) return;
        viesPedido = vies;
        texturasNovas = false;
        mc.getTextureManager().bindForSetup(InventoryMenu.BLOCK_ATLAS);
        GL33C.glTexParameterf(GL33C.GL_TEXTURE_2D, GL33C.GL_TEXTURE_LOD_BIAS, (float) vies);
    }

    /** Recarregar os recursos (F3+T, trocar de textura) devolve o desconto a zero. */
    public static void texturasRecarregadas(TextureAtlasStitchedEvent e) {
        if (e.getAtlas().location().equals(InventoryMenu.BLOCK_ATLAS)) texturasNovas = true;
    }

    /**
     * O Iris só percebe um alvo novo pela "versão", um contador que cada alvo tem e que sobe quando ele é refeito. Se o do
     * mundo e o da tela coincidem, ele segue usando a profundidade do outro, que pode até já ter sido apagada: refazer o
     * alvo muda a versão.
     */
    private static void avisaIris(RenderTarget alvo) {
        if (VERSAO == null) return;
        try {
            if (alvo != ultimoAlvo && (int) VERSAO.invoke(alvo) == ultimaVersao) alvo.resize(alvo.width, alvo.height, Minecraft.ON_OSX);
            ultimoAlvo = alvo;
            ultimaVersao = (int) VERSAO.invoke(alvo);
        } catch (Throwable e) {
            throw new IllegalStateException(e);
        }
    }

    private static MethodHandle versaoDoIris() {
        try {
            Method m = Class.forName("net.irisshaders.iris.targets.Blaze3dRenderTargetExt").getMethod("iris$getDepthBufferVersion");
            return MethodHandles.publicLookup().unreflect(m);
        } catch (ReflectiveOperationException | LinkageError e) {
            return null; // sem o Iris, ninguém guarda o alvo
        }
    }

    /**
     * O contorno de quem brilha é desenhado num alvo à parte, que precisa ter o tamanho do mundo. Os passes do jogo que o
     * borram tiram as contas do tamanho da tela, que por isso finge ser o do mundo só enquanto eles se ajustam: sem isso,
     * cada passe encolhia o contorno, e ele sumia.
     */
    private static void contorno(Minecraft mc, int l, int a) {
        RenderTarget alvo = mc.levelRenderer.entityTarget(), tela = mc.getMainRenderTarget();
        if (alvo == null || (alvo.width == l && alvo.height == a)) return;
        int telaL = tela.width, telaA = tela.height;
        tela.width = l;
        tela.height = a;
        try {
            mc.levelRenderer.resize(l, a);
        } finally {
            tela.width = telaL;
            tela.height = telaA;
        }
        alvo.setFilterMode(l == telaL ? GL33C.GL_NEAREST : GL33C.GL_LINEAR);
    }

    /** Depois do mundo e da mão, antes do HUD: leva o que foi desenhado para a tela. */
    public static void depoisDoMundo() {
        if (!desenhandoMundo) return;
        desenhandoMundo = false;
        RenderTarget tela = Minecraft.getInstance().getMainRenderTarget();
        try {
            amplia(tela);
        } catch (RuntimeException | IOException e) {
            // Sem o FSR, volta ao tamanho normal em vez de fechar o jogo: um quadro sai vazio, e só.
            falhou = true;
            Fluidez.LOG.error("Fluidez: o FSR 1 não funcionou nesta placa; o mundo volta ao tamanho da tela", e);
        }
        tela.bindWrite(true);
    }

    private static void amplia(RenderTarget tela) throws IOException {
        if (vao == 0) monta();
        if (telaL != tela.width || telaA != tela.height || mundoL != mundo.width || mundoA != mundo.height) dimensiona(tela);
        RenderSystem.disableBlend();
        RenderSystem.disableDepthTest();
        RenderSystem.disableCull();
        RenderSystem.disableScissor();
        RenderSystem.depthMask(false);
        RenderSystem.colorMask(true, true, true, true);
        RenderSystem.activeTexture(GL33C.GL_TEXTURE0);
        GlStateManager._glBindVertexArray(vao);
        GlStateManager._viewport(0, 0, tela.width, tela.height);
        passe(amplia, mundo.getColorTextureId(), meio);
        passe(realca, texturaDoMeio, tela.frameBufferId);
        // Deixa tudo como o jogo espera encontrar, pelos mesmos caminhos dele.
        GlStateManager._glUseProgram(0);
        GlStateManager._glBindVertexArray(0);
        BufferUploader.invalidate();
        RenderSystem.bindTexture(0);
        RenderSystem.depthMask(true);
        RenderSystem.enableDepthTest();
        RenderSystem.enableCull();
    }

    private static void passe(int programa, int entrada, int saida) {
        GlStateManager._glBindFramebuffer(GL33C.GL_FRAMEBUFFER, saida);
        GlStateManager._glUseProgram(programa);
        RenderSystem.bindTexture(entrada);
        GL33C.glDrawArrays(GL33C.GL_TRIANGLES, 0, 3);
    }

    private static void dimensiona(RenderTarget tela) {
        telaL = tela.width; telaA = tela.height; mundoL = mundo.width; mundoA = mundo.height;
        if (meio == 0) { meio = GL33C.glGenFramebuffers(); texturaDoMeio = GL33C.glGenTextures(); }
        RenderSystem.activeTexture(GL33C.GL_TEXTURE0);
        RenderSystem.bindTexture(texturaDoMeio);
        GL33C.glTexImage2D(GL33C.GL_TEXTURE_2D, 0, GL33C.GL_RGBA8, telaL, telaA, 0, GL33C.GL_RGBA, GL33C.GL_UNSIGNED_BYTE, (ByteBuffer) null);
        GL33C.glTexParameteri(GL33C.GL_TEXTURE_2D, GL33C.GL_TEXTURE_MIN_FILTER, GL33C.GL_NEAREST);
        GL33C.glTexParameteri(GL33C.GL_TEXTURE_2D, GL33C.GL_TEXTURE_MAG_FILTER, GL33C.GL_NEAREST);
        GlStateManager._glBindFramebuffer(GL33C.GL_FRAMEBUFFER, meio);
        GL33C.glFramebufferTexture2D(GL33C.GL_FRAMEBUFFER, GL33C.GL_COLOR_ATTACHMENT0, GL33C.GL_TEXTURE_2D, texturaDoMeio, 0);
        if (GL33C.glCheckFramebufferStatus(GL33C.GL_FRAMEBUFFER) != GL33C.GL_FRAMEBUFFER_COMPLETE) throw new IllegalStateException("alvo do meio incompleto");
        GlStateManager._glUseProgram(amplia);
        GL33C.glUniform2f(GL33C.glGetUniformLocation(amplia, "ScreenSize"), telaL, telaA);
        GlStateManager._glUseProgram(0);
    }

    private static void monta() throws IOException {
        GLCapabilities c = GL.getCapabilities();
        // Contas em 16 bits quando a placa tem: o resultado é o mesmo, em menos tempo.
        int meiaPrecisao = c.GL_AMD_gpu_shader_half_float ? 2 : c.GL_NV_gpu_shader5 ? 3 : 0;
        try {
            amplia = passe("easu", meiaPrecisao);
            realca = passe("rcas", meiaPrecisao);
        } catch (IllegalStateException e) {
            if (meiaPrecisao == 0) throw e;
            Fluidez.LOG.warn("Fluidez: FSR 1 sem as contas em 16 bits: {}", e.toString());
            meiaPrecisao = 0;
            amplia = passe("easu", 0);
            realca = passe("rcas", 0);
        }
        vao = GL33C.glGenVertexArrays();
        Fluidez.LOG.info("Fluidez: FSR 1 pronto, com contas em {} bits", meiaPrecisao == 0 ? 32 : 16);
    }

    /** Os passes do FSR 1: o cabeçalho escolhe a precisão, e o miolo são os arquivos da AMD. */
    private static String fonte(String passe, int meiaPrecisao) throws IOException {
        boolean meia = meiaPrecisao != 0;
        String s = "#version " + (meia ? 450 : 420) + "\n#define A_GPU 1\n#define A_GLSL 1\n";
        if (meia) s += "#define RENDERSCALE_FP16 " + meiaPrecisao + "\n" + le("fsr_precision.glsl");
        s += String.format(Locale.ROOT, "#define RENDERSCALE_RCAS_GAIN %.4f\n", Math.pow(2, -SUAVE));
        String t = meia ? "H" : "F", v = meia ? "AH" : "AF";
        if (passe.equals("easu")) {
            s += "#define FSR_EASU_" + t + " 1\n#define FSR_COLOUR " + v + "3\n#define FSR_GATHER " + v + "4\n#define FSR_EASU FsrEasu" + t + "\n";
            for (String cor : new String[]{"R", "G", "B"}) s += "#define FSR_EASU_" + cor + " FsrEasu" + cor + t + "\n";
        } else {
            s += "#define FSR_RCAS_" + t + " 1\n#define FSR_COLOUR " + v + "3\n#define FSR_SCALAR " + v + "1\n#define FSR_LOAD " + v + "4\n#define FSR_POSITION " + (meia ? "ASW2" : "ASU2")
                + "\n#define FSR_RCAS FsrRcas" + t + "\n#define FSR_RCAS_LOAD FsrRcasLoad" + t + "\n#define FSR_RCAS_INPUT FsrRcasInput" + t + "\n";
        }
        return s + le("ffx_a.glsl") + le("ffx_fsr1.glsl") + "uniform vec2 ScreenSize;\nuniform sampler2D InSampler;\nout vec4 fragColor;\n" + le("fsr_" + passe + ".glsl");
    }

    private static String le(String nome) throws IOException {
        try (var s = Escala.class.getResourceAsStream(PASTA + nome)) {
            if (s == null) throw new IOException("falta " + nome);
            return new String(s.readAllBytes(), StandardCharsets.UTF_8) + "\n"; // nem todos terminam com quebra de linha
        }
    }

    private static int passe(String nome, int meiaPrecisao) throws IOException {
        int p = programa(VERTICE, fonte(nome, meiaPrecisao));
        GlStateManager._glUseProgram(p);
        GL33C.glUniform1i(GL33C.glGetUniformLocation(p, "InSampler"), 0);
        GlStateManager._glUseProgram(0);
        return p;
    }

    static int programa(String vertice, String fragmento) {
        int v = compila(GL33C.GL_VERTEX_SHADER, vertice), f = compila(GL33C.GL_FRAGMENT_SHADER, fragmento), p = GL33C.glCreateProgram();
        GL33C.glAttachShader(p, v);
        GL33C.glAttachShader(p, f);
        GL33C.glLinkProgram(p);
        GL33C.glDeleteShader(v);
        GL33C.glDeleteShader(f);
        if (GL33C.glGetProgrami(p, GL33C.GL_LINK_STATUS) == 0) throw new IllegalStateException(GL33C.glGetProgramInfoLog(p));
        return p;
    }

    private static int compila(int tipo, String fonte) {
        int s = GL33C.glCreateShader(tipo);
        GL33C.glShaderSource(s, fonte);
        GL33C.glCompileShader(s);
        if (GL33C.glGetShaderi(s, GL33C.GL_COMPILE_STATUS) != 0) return s;
        String erro = GL33C.glGetShaderInfoLog(s);
        GL33C.glDeleteShader(s);
        throw new IllegalStateException(erro);
    }
}
