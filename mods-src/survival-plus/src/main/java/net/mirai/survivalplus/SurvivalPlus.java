package net.mirai.survivalplus;

import net.mirai.boasvindas.BoasVindas;
import net.mirai.claimguard.ClaimGuard;
import net.mirai.escavar.Escavar;
import net.mirai.obeliscos.Obeliscos;
import net.mirai.ranking.Ranking;
import net.mirai.titulos.Titulos;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.loading.FMLEnvironment;

/**
 * O mod do grupo: cada parte fica no seu pacote e é ligada aqui. O pacote {@code correcoes} só tem mixins, que se ligam
 * sozinhos. Os ids que já estão no mundo e na rede ({@code titulos:}, {@code claimguard:}) não mudam.
 */
@Mod(SurvivalPlus.ID)
public final class SurvivalPlus {
    public static final String ID = "survivalplus";

    public SurvivalPlus(IEventBus modBus) {
        new Titulos(modBus);
        new Ranking(modBus);
        // Só no servidor do grupo: no jogo de cada um, estas partes não têm o que fazer.
        if (FMLEnvironment.dist == Dist.DEDICATED_SERVER) {
            new ClaimGuard();
            new BoasVindas();
            new Escavar();
            new Obeliscos();
        }
    }
}
