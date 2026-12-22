package br.mirai.survivalplus;

import java.io.File;
import java.io.FileDescriptor;
import java.io.FileOutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintStream;
import java.io.Writer;
import java.lang.instrument.Instrumentation;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import java.util.concurrent.TimeUnit;

/**
 * Agente do Survival Plus Updater: entra nos argumentos da JVM como -javaagent:.survival-plus/agente.jar (caminho
 * relativo à pasta do jogo, que é a pasta de trabalho do Java em todo launcher) e roda antes do jogo, ou seja,
 * antes de o NeoForge ler a pasta mods/. Chama .survival-plus/SurvivalPlusUpdater.exe e espera ele conferir e,
 * se houver versão nova, atualizar o pack.
 *
 * De propósito, este agente não decide nada: grava as propriedades do Java em .survival-plus/jvm.txt e deixa o .exe
 * (que se atualiza sozinho pelo GitHub) tirar delas o que precisar. Enquanto o jogo roda, o Java prende este jar, e o
 * Windows não deixa trocá-lo; por isso ele precisa mudar o mínimo possível.
 *
 * Nada aqui impede o jogo de abrir: sem o atualizador, sem Windows ou com qualquer erro, o jogo segue normalmente.
 * Código de saída 3 do atualizador = o jogo precisa fechar (por exemplo, o NeoForge mudou de versão).
 */
public final class Agente {
    private static final int CLOSE_GAME = 3;

    private Agente() {
    }

    public static void premain(String args, Instrumentation inst) {
        run();
    }

    public static void premain(String args) {
        run();
    }

    private static void run() {
        try {
            if (!System.getProperty("os.name", "").toLowerCase().startsWith("windows")) return;
            File gameDir = new File(System.getProperty("user.dir")).getAbsoluteFile();
            File dir = new File(gameDir, ".survival-plus");
            File exe = new File(dir, "SurvivalPlusUpdater.exe");
            if (!exe.isFile()) {
                log("atualizador não encontrado em " + exe.getPath() + "; o jogo abre sem conferir.");
                return;
            }
            List<String> cmd = new ArrayList<String>();
            cmd.add(exe.getPath());
            cmd.add("--sincronizar");
            cmd.add(gameDir.getPath());
            cmd.add("--agente");
            File jvm = new File(dir, "jvm.txt");
            if (writeProperties(jvm)) cmd.add("--jvm=" + jvm.getPath());
            Process p = new ProcessBuilder(cmd)
                    .directory(gameDir)
                    .redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.INHERIT)
                    .start();
            p.getOutputStream().close();
            if (!p.waitFor(30, TimeUnit.MINUTES)) {
                p.destroy();
                log("o atualizador demorou demais; o jogo abre assim mesmo.");
                return;
            }
            if (p.exitValue() == CLOSE_GAME) {
                log("o Survival Plus precisa que o jogo seja aberto de novo.");
                System.exit(0);
            }
        } catch (Throwable t) {
            log("não deu para conferir o pack (" + t + "); o jogo abre assim mesmo.");
        }
    }

    /** Todas as propriedades do Java, "chave=valor" uma por linha, em UTF-8 (\\, \n e \r escapados). */
    private static boolean writeProperties(File file) {
        try {
            Properties props = System.getProperties();
            StringBuilder sb = new StringBuilder();
            for (String key : props.stringPropertyNames()) {
                sb.append(escape(key)).append('=').append(escape(props.getProperty(key))).append('\n');
            }
            Writer w = new OutputStreamWriter(new FileOutputStream(file), "UTF-8");
            try {
                w.write(sb.toString());
            } finally {
                w.close();
            }
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    private static String escape(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\n", "\\n").replace("\r", "\\r");
    }

    /** Em UTF-8, como a saída do SurvivalPlusUpdater.exe (os launchers leem a saída do jogo assim). */
    private static void log(String message) {
        try {
            PrintStream out = new PrintStream(new FileOutputStream(FileDescriptor.out), true, "UTF-8");
            out.println("[Survival Plus Updater] " + message);
            out.flush();
        } catch (Throwable t) {
            System.out.println("[Survival Plus Updater] " + message);
        }
    }
}
