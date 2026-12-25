package net.mirai.medidor;

import com.mojang.logging.LogUtils;
import com.sun.management.OperatingSystemMXBean;
import java.lang.management.ManagementFactory;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import net.mirai.medidor.Config.Item;
import org.slf4j.Logger;

/**
 * Lê os sensores fora da linha de desenho, uma vez por segundo, e só o que está ligado. Desligado, confere apenas se o
 * arquivo mudou.
 */
final class Sensores extends Thread {
    /** Um retrato pronto para desenhar; null = sem leitura. */
    record Leitura(Integer usoCpu, Integer tempCpu, Integer usoGpu, Integer tempGpu) {
        static final Leitura VAZIA = new Leitura(null, null, null, null);
    }

    private static final Logger LOG = LogUtils.getLogger();
    private static final boolean WINDOWS = System.getProperty("os.name", "").startsWith("Windows");

    private final Path arquivo;
    private final String renderizador;
    volatile Config config = Config.DESLIGADO;
    volatile Leitura leitura = Leitura.VAZIA;

    private FileTime visto;
    private OperatingSystemMXBean sistema;
    private Placa placa;
    private TemperaturaCpu termometro;
    private boolean semPlaca, semTermometro;

    Sensores(Path arquivo, String renderizador) {
        super("Medidor de FPS");
        this.arquivo = arquivo;
        this.renderizador = renderizador;
        setDaemon(true);
        setPriority(Thread.MIN_PRIORITY);
    }

    @Override public void run() {
        try {
            while (true) {
                relerConfig();
                Config c = config;
                leitura = c.ligado() ? medir(c) : Leitura.VAZIA;
                Thread.sleep(c.ligado() ? 1000 : 3000);
            }
        } catch (InterruptedException e) {
            // o jogo está fechando
        } catch (Throwable e) {
            LOG.warn("Medidor de FPS: leitura interrompida", e);
            leitura = Leitura.VAZIA;
        }
    }

    private void relerConfig() {
        FileTime agora;
        try { agora = Files.getLastModifiedTime(arquivo); } catch (java.io.IOException e) { agora = null; }
        if (java.util.Objects.equals(agora, visto)) return;
        visto = agora;
        config = agora == null ? Config.DESLIGADO : Config.ler(arquivo);
    }

    private Leitura medir(Config c) {
        Integer usoCpu = null, tempCpu = null, usoGpu = null, tempGpu = null;
        if (c.mostra(Item.USO_CPU)) usoCpu = usoCpu();
        if (WINDOWS && c.mostra(Item.TEMP_CPU)) tempCpu = tempCpu();
        if (WINDOWS && (c.mostra(Item.USO_GPU) || c.mostra(Item.TEMP_GPU))) {
            Placa p = placa();
            if (p != null) try {
                if (c.mostra(Item.USO_GPU)) usoGpu = p.uso();
                if (c.mostra(Item.TEMP_GPU)) tempGpu = p.temperatura();
            } catch (RuntimeException | LinkageError e) { desistePlaca(e); }
        }
        return new Leitura(usoCpu, tempCpu, usoGpu, tempGpu);
    }

    private Integer usoCpu() {
        if (sistema == null) sistema = (OperatingSystemMXBean) ManagementFactory.getOperatingSystemMXBean();
        double carga = sistema.getCpuLoad();
        return carga < 0 ? null : (int) Math.round(carga * 100);
    }

    private Integer tempCpu() {
        if (semTermometro) return null;
        try {
            if (termometro == null) termometro = new TemperaturaCpu();
            return termometro.ler();
        } catch (RuntimeException | LinkageError e) {
            semTermometro = true;
            LOG.warn("Medidor de FPS: sem a temperatura do processador ({})", e.toString());
            return null;
        }
    }

    private Placa placa() {
        if (placa != null || semPlaca) return placa;
        try {
            placa = Placa.doJogo(renderizador);
            if (placa == null) semPlaca = true;
            LOG.info("Medidor de FPS: placa de vídeo {}", placa == null ? "sem leitura pelo Windows"
                : placa.nome + (placa.usaDriver() ? " (uso pelo driver)" : " (uso pelo Windows)"));
        } catch (RuntimeException | LinkageError e) { desistePlaca(e); }
        return placa;
    }

    private void desistePlaca(Throwable e) {
        semPlaca = true;
        placa = null;
        LOG.warn("Medidor de FPS: sem leitura da placa de vídeo ({})", e.toString());
    }
}
