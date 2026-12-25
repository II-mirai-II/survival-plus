package net.mirai.correcoes.cliente;

import com.mojang.logging.LogUtils;
import net.minecraft.core.registries.BuiltInRegistries;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModList;
import net.neoforged.fml.event.lifecycle.FMLLoadCompleteEvent;
import org.slf4j.Logger;
import toni.sodiumdynamiclights.DynamicLightsConfig;
import toni.sodiumdynamiclights.api.DynamicLightHandlers;

/**
 * O Sodium Dynamic Lights passa por todas as máquinas e baús a cada tick procurando blocos com luz dinâmica, e nenhum mod
 * do pack registra um: eram 3 a 4% do tick do jogador à toa. A busca só fica ligada se alguém a usar.
 *
 * <p>Fica aqui, e não na config do pack, porque aquele arquivo é do jogador (ele escolhe a qualidade das luzes na tela de
 * vídeo): o pack não o troca em quem já joga.
 */
public final class LuzesDeBlocos {
    private static final Logger LOG = LogUtils.getLogger();

    private LuzesDeBlocos() {}

    public static void liga(IEventBus modBus) {
        if (ModList.get().isLoaded("sodium_dynamic_lights"))
            modBus.addListener(FMLLoadCompleteEvent.class, e -> e.enqueueWork(LuzesDeBlocos::confere));
    }

    private static void confere() {
        try {
            if (BuiltInRegistries.BLOCK_ENTITY_TYPE.stream().anyMatch(tipo -> DynamicLightHandlers.getDynamicLightHandler(tipo) != null)) return;
            DynamicLightsConfig.BLOCK_ENTITIES_LIGHT_SOURCE.set(false);
            LOG.info("Luzes dinâmicas: nenhum bloco usa, busca nas máquinas desligada");
        } catch (LinkageError | RuntimeException e) {
            LOG.warn("Luzes dinâmicas: o mod mudou, a busca nas máquinas fica como está ({})", e.toString());
        }
    }
}
