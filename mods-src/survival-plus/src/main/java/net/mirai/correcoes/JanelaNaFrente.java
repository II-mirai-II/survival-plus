package net.mirai.correcoes;

import com.sun.jna.Native;
import com.sun.jna.Platform;
import com.sun.jna.Pointer;
import com.sun.jna.win32.StdCallLibrary;
import org.lwjgl.glfw.GLFW;
import org.lwjgl.glfw.GLFWNativeWin32;

/** Dá o foco do Windows à janela do jogo, mesmo quando outro programa ficou na frente enquanto ele carregava. */
public final class JanelaNaFrente {
    private interface User32 extends StdCallLibrary {
        Pointer GetForegroundWindow();
        int GetWindowThreadProcessId(Pointer janela, Pointer processo);
        boolean AttachThreadInput(int de, int para, boolean liga);
        boolean SetForegroundWindow(Pointer janela);
        boolean BringWindowToTop(Pointer janela);
        boolean IsHungAppWindow(Pointer janela);
    }

    private interface Kernel32 extends StdCallLibrary {
        int GetCurrentThreadId();
    }

    private JanelaNaFrente() {}

    public static void trazer(long janela) {
        GLFW.glfwFocusWindow(janela);
        if (!Platform.isWindows()) return;
        try {
            User32 user = Native.load("user32", User32.class);
            Pointer nossa = new Pointer(GLFWNativeWin32.glfwGetWin32Window(janela));
            Pointer naFrente = user.GetForegroundWindow();
            if (naFrente == null || naFrente.equals(nossa) || user.IsHungAppWindow(naFrente)) return;
            // O Windows recusa o foco a quem não recebeu o último clique. Ligado à fila de quem está na frente, ele aceita.
            int dela = user.GetWindowThreadProcessId(naFrente, null), daqui = Native.load("kernel32", Kernel32.class).GetCurrentThreadId();
            if (dela == daqui || !user.AttachThreadInput(daqui, dela, true)) return;
            try {
                user.BringWindowToTop(nossa);
                user.SetForegroundWindow(nossa);
            } finally {
                user.AttachThreadInput(daqui, dela, false);
            }
        } catch (Throwable semApi) {
            // Fica como o jogo faria sozinho: um clique na janela resolve.
        }
    }
}
