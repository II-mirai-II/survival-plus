package net.mirai.boasvindas;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.logging.LogUtils;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.stats.Stats;
import net.minecraft.util.Mth;
import net.minecraft.world.phys.Vec2;
import net.mirai.dynamicportals.config.PortalDefinition;
import net.mirai.dynamicportals.config.PortalRules;
import net.mirai.dynamicportals.party.PartyStore;
import net.mirai.dynamicportals.requirements.RequirementEngine;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.loading.FMLPaths;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.tick.PlayerTickEvent;
import org.slf4j.Logger;

/**
 * Mensagem no chat de quem entra, conforme a situação do jogador: primeira vez ou não, portal em que ele está e se já
 * tem party. Os textos ficam em {@code config/boasvindas.json}, lido a cada entrada.
 */
@Mod(BoasVindas.ID)
public final class BoasVindas {
    public static final String ID = "boasvindas";
    private static final Logger LOG = LogUtils.getLogger();
    private static final Path TEXTOS = FMLPaths.CONFIGDIR.get().resolve("boasvindas.json");

    /** Sem mexer a câmera, a mensagem sai depois deste tempo (20 s). */
    private static final int ESPERA_MAXIMA = 400;

    /** Quem entrou e ainda não viu a mensagem, com a direção em que estava olhando. */
    private final Map<UUID, Vec2> esperando = new HashMap<>();

    public BoasVindas() {
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerLoggedInEvent.class,
                event -> esperando.put(event.getEntity().getUUID(), event.getEntity().getRotationVector()));
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerLoggedOutEvent.class,
                event -> esperando.remove(event.getEntity().getUUID()));
        NeoForge.EVENT_BUS.addListener(PlayerTickEvent.Post.class, event -> {
            if (!esperando.isEmpty() && event.getEntity() instanceof ServerPlayer player && pronto(player)) {
                esperando.remove(player.getUUID());
                try {
                    receber(player, JsonParser.parseString(Files.readString(TEXTOS)).getAsJsonObject());
                } catch (IOException | RuntimeException e) {
                    // Um erro de digitação nos textos não pode derrubar o servidor.
                    LOG.error("Não consegui mostrar as boas-vindas: confira {}", TEXTOS, e);
                }
            }
        });
    }

    /**
     * O chat some em 10 segundos, e parte deles passaria na tela de carregamento. A câmera só se mexe com o jogador já
     * no controle.
     */
    private boolean pronto(ServerPlayer player) {
        Vec2 entrada = esperando.get(player.getUUID());
        return entrada != null && (player.tickCount >= ESPERA_MAXIMA
                || Mth.degreesDifferenceAbs(entrada.y, player.getYRot()) > 1
                || Mth.degreesDifferenceAbs(entrada.x, player.getXRot()) > 1);
    }

    private static void receber(ServerPlayer player, JsonObject textos) {
        // O jogo conta cada saída do mundo: quem nunca saiu está entrando pela primeira vez.
        boolean primeiraVez = player.getStats().getValue(Stats.CUSTOM.get(Stats.LEAVE_GAME)) == 0;
        enviar(player, textos.get(primeiraVez ? "primeira_vez" : "volta"), Map.of());
        portal(player, textos.getAsJsonObject("portais"));
        convite(player, textos.getAsJsonObject("party"));
        JsonArray dicas = textos.getAsJsonArray("dicas");
        if (!dicas.isEmpty()) {
            enviar(player, dicas.get(player.getRandom().nextInt(dicas.size())), Map.of());
        }
    }

    /** O primeiro portal da lista que ainda está trancado para o jogador, com o progresso que vale para ele. */
    private static void portal(ServerPlayer player, JsonObject portais) {
        for (Map.Entry<String, JsonElement> portal : portais.entrySet()) {
            PortalDefinition regra = PortalRules.byDimension(portal.getKey());
            if (regra == null) {
                continue;
            }
            var situacao = RequirementEngine.evaluateParty(player, regra);
            if (!situacao.unlocked()) {
                int total = total(regra);
                enviar(player, portal.getValue(), Map.of(
                        "quem", PartyStore.isInParty(player) ? "sua party" : "você",
                        "feitos", String.valueOf(total - situacao.missingEntries().size()),
                        "total", String.valueOf(total)));
                return;
            }
        }
    }

    /** Só para quem está sem party, e enquanto a party aberta existir e tiver vaga. */
    private static void convite(ServerPlayer player, JsonObject party) {
        String codigo = party.get("codigo").getAsString();
        UUID id = PartyStore.resolvePartyId(player, codigo);
        if (id == null || PartyStore.isInParty(player) || PartyStore.isFull(player.level(), id)) {
            return;
        }
        enviar(player, party.get("convite"), Map.of(
                "codigo", codigo,
                "nether", progresso(player, id, "minecraft:the_nether"),
                "end", progresso(player, id, "minecraft:the_end")));
    }

    /** Chefes que a party já venceu para abrir a dimensão: "2 de 5". */
    private static String progresso(ServerPlayer player, UUID party, String dimensao) {
        PortalDefinition regra = PortalRules.byDimension(dimensao);
        if (regra == null) {
            return "aberto";
        }
        long feitos = regra.killRequirements().entrySet().stream()
                .filter(chefe -> PartyStore.getPartyKillCount(player, party, dimensao, chefe.getKey()) >= chefe.getValue())
                .count();
        return feitos + " de " + regra.killRequirements().size();
    }

    private static int total(PortalDefinition regra) {
        return regra.killRequirements().size() + regra.itemRequirements().size() + regra.advancementRequirements().size();
    }

    /** Troca cada {campo} do texto pelo valor e manda só para o jogador. */
    private static void enviar(ServerPlayer player, JsonElement texto, Map<String, String> campos) {
        String json = texto.toString();
        for (Map.Entry<String, String> campo : campos.entrySet()) {
            json = json.replace('{' + campo.getKey() + '}', campo.getValue());
        }
        player.sendSystemMessage(Component.Serializer.fromJson(json, player.registryAccess()));
    }
}
