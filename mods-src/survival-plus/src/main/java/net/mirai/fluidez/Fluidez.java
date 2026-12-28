package net.mirai.fluidez;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.logging.LogUtils;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.loading.FMLPaths;
import org.slf4j.Logger;

/**
 * Fluidez: a {@link Resposta resposta rápida} (menos atraso entre o mouse e a tela) e a {@link Escala nitidez reconstruída}
 * (o mundo desenhado menor e ampliado com o FSR 1). Só no jogo de cada um. Quem configura é o Mirai Launcher, pelo
 * {@code config/survivalplus-fluidez.json}, e o jogo relê o arquivo quando ele muda. Sem o arquivo, a resposta rápida
 * fica ligada e o mundo é desenhado no tamanho da tela.
 */
public final class Fluidez {
    static final Logger LOG = LogUtils.getLogger();
    static final String ARQUIVO = "survivalplus-fluidez.json";
    private static final long CONFERE_A_CADA = 2_000_000_000L;

    private static Path arquivo;
    private static FileTime vista;
    private static long proxima;

    private Fluidez() {}

    public static void liga(IEventBus modBus) { modBus.addListener(Escala::texturasRecarregadas); }

    /** Uma vez por quadro, na linha do jogo; o disco só é olhado a cada 2 segundos. */
    public static void confere(long agora) {
        if (agora < proxima) return;
        proxima = agora + CONFERE_A_CADA;
        try {
            if (arquivo == null) arquivo = FMLPaths.CONFIGDIR.get().resolve(ARQUIVO);
            FileTime data = Files.exists(arquivo) ? Files.getLastModifiedTime(arquivo) : FileTime.fromMillis(0);
            if (data.equals(vista)) return;
            vista = data;
            aplica(data.toMillis() == 0 ? new JsonObject() : JsonParser.parseString(Files.readString(arquivo)).getAsJsonObject());
        } catch (Exception e) {
            // Arquivo quebrado nunca atrapalha o jogo: segue valendo o que já valia.
            LOG.warn("Fluidez: não deu para ler o {}: {}", ARQUIVO, e.toString());
        }
    }

    private static void aplica(JsonObject json) {
        boolean resposta = !json.has("resposta") || json.get("resposta").getAsBoolean();
        int escala = json.has("escala") ? json.get("escala").getAsInt() : 100;
        Resposta.liga(resposta);
        Escala.ajusta(escala);
        LOG.info("Fluidez: resposta rápida {}, mundo em {}% da tela", resposta ? "ligada" : "desligada", Escala.porcento());
    }
}
