package net.mirai.titulos;

import com.mojang.logging.LogUtils;
import dev.ftb.mods.ftbquests.quest.Chapter;
import dev.ftb.mods.ftbquests.quest.ServerQuestFile;
import dev.ftb.mods.ftbquests.quest.TeamData;
import java.lang.reflect.Field;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import net.minecraft.server.level.ServerPlayer;
import org.slf4j.Logger;

/**
 * O que o time do jogador já completou no Livro de Missões. O progresso do FTB Quests é do time (a party do FTB
 * Teams), então quem entra num time que já completou um capítulo também o tem.
 */
public final class Livro {
    private static final Logger LOG = LogUtils.getLogger();

    /** O FTB Quests não expõe o nome do arquivo do capítulo, que é a chave dele em {@code quests-src}. */
    private static final Field ARQUIVO = campoArquivo();

    private static final Set<String> AVISADOS = new HashSet<>();

    private Livro() {}

    private static Field campoArquivo() {
        try {
            Field campo = Chapter.class.getDeclaredField("filename");
            campo.setAccessible(true);
            return campo;
        } catch (ReflectiveOperationException | RuntimeException e) {
            LOG.error("Títulos: não achei o nome do arquivo dos capítulos no FTB Quests; os títulos de capítulo ficam parados", e);
            return null;
        }
    }

    /** A chave do capítulo no {@code quests-src}, ou vazio se não deu para ler. Serve aos dois lados. */
    public static String arquivo(Chapter capitulo) {
        try {
            return ARQUIVO != null && ARQUIVO.get(capitulo) instanceof String s ? s : "";
        } catch (IllegalAccessException e) {
            return "";
        }
    }

    /** Arquivos dos capítulos que o time do jogador completou. Vazio se o livro ainda não carregou. */
    static Set<String> capitulosCompletos(ServerPlayer player) {
        Set<String> completos = new HashSet<>();
        if (ARQUIVO == null) return completos;
        Optional<ServerQuestFile> arquivo = ServerQuestFile.getInstance();
        if (arquivo.isEmpty()) return completos;
        Optional<TeamData> time = arquivo.get().getTeamData(player);
        if (time.isEmpty()) return completos;
        for (Chapter capitulo : arquivo.get().getAllChapters()) {
            if (!capitulo.getQuests().isEmpty() && time.get().isCompleted(capitulo)) completos.add(arquivo(capitulo));
        }
        return completos;
    }

    /** Avisa no log, uma vez, um capítulo da lista de títulos que não existe no livro (foi renomeado?). */
    static void conferirNomes() {
        if (ARQUIVO == null) return;
        Optional<ServerQuestFile> arquivo = ServerQuestFile.getInstance();
        if (arquivo.isEmpty()) return;
        Set<String> existentes = new HashSet<>();
        for (Chapter capitulo : arquivo.get().getAllChapters()) existentes.add(arquivo(capitulo));
        for (Titulo t : Titulo.values()) {
            if (t.origem.tipo() == Titulo.Origem.Tipo.CAPITULO && !existentes.contains(t.origem.valor()) && AVISADOS.add(t.origem.valor())) {
                LOG.warn("Títulos: o capítulo \"{}\" (título {}) não existe no livro", t.origem.valor(), t.id);
            }
        }
    }
}
