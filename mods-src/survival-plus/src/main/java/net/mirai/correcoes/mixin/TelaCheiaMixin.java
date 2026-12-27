package net.mirai.correcoes.mixin;

import com.mojang.blaze3d.platform.Window;
import net.mirai.correcoes.JanelaNaFrente;
import org.lwjgl.glfw.GLFW;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Tela cheia com a barra de tarefas por cima até o primeiro clique. A janela de carregamento do NeoForge abre maximizada
 * (fml.toml do pack), e o Windows não esconde a barra para uma janela que ainda conta como maximizada, nem para uma
 * que não está na frente. Aqui ela deixa de ser maximizada antes de virar tela cheia e recebe o foco. Ao sair da tela
 * cheia (F11), volta a ser maximizada.
 */
@Mixin(Window.class)
abstract class TelaCheiaMixin {
    @Shadow @Final private long window;
    @Shadow private boolean fullscreen;
    @Shadow private int x;
    @Shadow private int y;
    @Shadow private int width;
    @Shadow private int height;
    @Unique private boolean correcoes$eraMaximizada;

    @Inject(method = "setMode", at = @At("HEAD"))
    private void correcoes$soltaMaximizada(CallbackInfo ci) {
        if (!fullscreen || GLFW.glfwGetWindowMonitor(window) != 0L || GLFW.glfwGetWindowAttrib(window, GLFW.GLFW_MAXIMIZED) == 0) return;
        GLFW.glfwRestoreWindow(window);
        correcoes$eraMaximizada = true;
        // O jogo guarda estes números para quando sair da tela cheia: sem isto, guardaria os da janela maximizada.
        int[] a = new int[1], b = new int[1];
        GLFW.glfwGetWindowPos(window, a, b);
        x = a[0];
        y = b[0];
        GLFW.glfwGetWindowSize(window, a, b);
        width = a[0];
        height = b[0];
    }

    @Inject(method = "setMode", at = @At("RETURN"))
    private void correcoes$naFrente(CallbackInfo ci) {
        if (fullscreen) {
            JanelaNaFrente.trazer(window);
        } else if (correcoes$eraMaximizada) {
            correcoes$eraMaximizada = false;
            GLFW.glfwMaximizeWindow(window);
        }
    }
}
