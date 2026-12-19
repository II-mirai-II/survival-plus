package net.mirai.boasvindas;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.logging.LogUtils;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.mirai.dynamicportals.party.PartyStore;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.loading.FMLPaths;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import org.slf4j.Logger;

/** Mensagem no chat de quem entra. Os textos ficam em {@code config/boasvindas.json}, lido a cada entrada. */
@Mod(BoasVindas.ID)
public final class BoasVindas {
    public static final String ID = "boasvindas";
    private static final Logger LOG = LogUtils.getLogger();
    private static final Path TEXTOS = FMLPaths.CONFIGDIR.get().resolve("boasvindas.json");
    /** O mesmo limite do Dynamic Portals (MAX_PARTY_SIZE, que é privado lá). */
    private static final int VAGAS = 8;

    public BoasVindas() {
        NeoForge.EVENT_BUS.addListener(PlayerEvent.PlayerLoggedInEvent.class, event -> {
            if (event.getEntity() instanceof ServerPlayer player) {
                try {
                    receber(player);
                } catch (IOException | RuntimeException e) {
                    // Um erro de digitação nos textos não pode impedir ninguém de entrar.
                    LOG.error("Não consegui mostrar as boas-vindas: confira {}", TEXTOS, e);
                }
            }
        });
    }

    private static void receber(ServerPlayer player) throws IOException {
        JsonObject textos = JsonParser.parseString(Files.readString(TEXTOS)).getAsJsonObject();
        for (JsonElement linha : textos.getAsJsonArray("linhas")) {
            enviar(player, linha);
        }
        JsonObject party = textos.getAsJsonObject("party");
        String codigo = party.get("codigo").getAsString();
        if (podeEntrar(player, codigo)) {
            enviar(player, JsonParser.parseString(party.get("convite").toString().replace("{codigo}", codigo)));
        }
        JsonArray dicas = textos.getAsJsonArray("dicas");
        if (!dicas.isEmpty()) {
            enviar(player, dicas.get(player.getRandom().nextInt(dicas.size())));
        }
    }

    /** O convite só aparece para quem está sem party, e enquanto a party existir e tiver vaga. */
    private static boolean podeEntrar(ServerPlayer player, String codigo) {
        if (PartyStore.isInParty(player)) {
            return false;
        }
        UUID party = PartyStore.resolvePartyId(player, codigo);
        return party != null && PartyStore.getPartyMembers(player.level(), party).size() < VAGAS;
    }

    private static void enviar(ServerPlayer player, JsonElement texto) {
        player.sendSystemMessage(Component.Serializer.fromJson(texto, player.registryAccess()));
    }
}
