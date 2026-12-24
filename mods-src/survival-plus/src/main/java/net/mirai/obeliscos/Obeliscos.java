package net.mirai.obeliscos;

import com.mojang.logging.LogUtils;
import java.util.List;
import net.blay09.mods.balm.api.Balm;
import net.blay09.mods.waystones.api.MutableWaystone;
import net.blay09.mods.waystones.api.Waystone;
import net.blay09.mods.waystones.api.WaystoneTypes;
import net.blay09.mods.waystones.api.WaystoneVisibility;
import net.blay09.mods.waystones.api.event.BuildWaystoneSelectionMenuEvent;
import net.blay09.mods.waystones.core.WaystoneIndexManager;
import net.blay09.mods.waystones.core.WaystoneManagerImpl;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.saveddata.SavedData;
import net.mirai.dynamicportals.config.PortalRules;
import net.mirai.dynamicportals.progress.ProgressTags;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import org.slf4j.Logger;

/**
 * Os obeliscos do Waystones são de todos: quem coloca ou ativa um o põe na lista do servidor inteiro. Isso é a opção
 * {@code defaultVisibility = "GLOBAL"} do próprio mod, no waystones-common.toml do pack. Aqui fica o que ela não faz:
 * abrir os que já existiam e não oferecer viagem para uma dimensão que o jogador ainda não abriu.
 */
public final class Obeliscos {
    private static final Logger LOG = LogUtils.getLogger();

    public Obeliscos() {
        NeoForge.EVENT_BUS.addListener(ServerStartedEvent.class, e -> abrirOsAntigos(e.getServer()));
        Balm.getEvents().onEvent(BuildWaystoneSelectionMenuEvent.class, e -> {
            if (e.getPlayer() instanceof ServerPlayer jogador) e.getWaystones().removeIf(o -> trancada(jogador, o.getDimension()));
        });
    }

    /**
     * Uma vez por mundo: os que alguém já ativou ou colocou passam a ser de todos. Depois disso, o dono que fechar o dele
     * continua com ele fechado. Os que ninguém achou ainda não têm dono e ficam de fora, até a primeira ativação.
     */
    private static void abrirOsAntigos(MinecraftServer servidor) {
        if (WaystoneVisibility.fromWaystoneType(WaystoneTypes.WAYSTONE) != WaystoneVisibility.GLOBAL) return;
        Feito feito = servidor.overworld().getDataStorage().computeIfAbsent(new SavedData.Factory<>(Feito::new, Feito::ler, null), Feito.NOME);
        if (feito.pronto) return;
        WaystoneManagerImpl todos = WaystoneManagerImpl.get(servidor);
        List<Waystone> antigos = todos.getWaystones().filter(o -> o.hasOwner() && o.getWaystoneType().equals(WaystoneTypes.WAYSTONE)
                && o.getVisibility() == WaystoneVisibility.ACTIVATION).toList();
        for (Waystone obelisco : antigos) {
            if (!(obelisco instanceof MutableWaystone mutavel)) continue;
            mutavel.setVisibility(WaystoneVisibility.GLOBAL);
            WaystoneIndexManager.visibilityChanged(servidor, obelisco, WaystoneVisibility.ACTIVATION);
        }
        todos.setDirty();
        feito.pronto = true;
        feito.setDirty();
        LOG.info("Obeliscos: {} já ativados agora são de todos", antigos.size());
    }

    /**
     * Portal ainda trancado no Dynamic Portals. Ele já barra a viagem, mas o Waystones cobraria a experiência mesmo assim.
     * Quem já está na dimensão pode andar por ela, como no resto do jogo.
     */
    private static boolean trancada(ServerPlayer jogador, ResourceKey<Level> dimensao) {
        String id = dimensao.location().toString();
        return dimensao != jogador.level().dimension() && PortalRules.byDimension(id) != null
                && !jogador.getTags().contains(ProgressTags.unlockedTag(id));
    }

    /** Lembra que os antigos já foram abertos neste mundo. */
    private static final class Feito extends SavedData {
        static final String NOME = "survivalplus_obeliscos";
        boolean pronto;

        static Feito ler(CompoundTag tag, HolderLookup.Provider registros) {
            Feito f = new Feito();
            f.pronto = tag.getBoolean("pronto");
            return f;
        }

        @Override
        public CompoundTag save(CompoundTag tag, HolderLookup.Provider registros) {
            tag.putBoolean("pronto", pronto);
            return tag;
        }
    }
}
