package net.mirai.correcoes.cliente;

import com.mojang.logging.LogUtils;
import net.neoforged.fml.loading.LoadingModList;
import org.slf4j.Logger;

/** As correções de desempenho em mods dos outros só valem na versão em que foram conferidas. */
final class Versao {
    private static final Logger LOG = LogUtils.getLogger();

    private Versao() {}

    /**
     * O mod está instalado na versão conferida, e ninguém desligou a correção com {@code -Dsurvivalplus.<chave>=false}.
     * Com outra versão, a correção fica desligada e o mod segue como o autor o fez.
     */
    static boolean confere(String oque, String chave, String mod, String versao) {
        if (!Boolean.parseBoolean(System.getProperty("survivalplus." + chave, "true"))) {
            return false;
        }
        var arquivo = LoadingModList.get().getModFileById(mod);
        if (arquivo == null) {
            return false;
        }
        String instalada = arquivo.versionString();
        boolean ok = instalada.equals(versao);
        if (ok) {
            LOG.info("{}: ligado", oque);
        } else {
            LOG.warn("{}: desligado, o {} está na versão {} e a conferida é a {}", oque, mod, instalada, versao);
        }
        return ok;
    }
}
