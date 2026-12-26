package net.mirai.upgrader;

import java.util.Locale;
import net.execheinz.upgrader.UpgraderConfig;
import net.execheinz.upgrader.client.ClientCatalog;
import net.execheinz.upgrader.value.ItemValues;
import net.minecraft.ChatFormatting;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.util.Mth;
import net.minecraft.world.Container;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.mirai.dynamicportals.config.PortalRules;
import net.mirai.dynamicportals.progress.ProgressTags;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.OnDatapackSyncEvent;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;

/**
 * As regras do grupo para o Upgrader: a lista é a dos {@link Precos}, os itens do Nether e do End esperam o portal do
 * jogador, e a aposta só aceita item comum e só gasta o que a chance usa. Os mixins chamam o que está aqui.
 */
public final class Regras {
    /** A sorte grande vai para o chat: prêmio de 2,5 diamantes ou mais, com no máximo uma chance em quatro. */
    /** Quanto fica do volume original: a roleta, os cliques e o resultado eram altos demais. */
    public static final float VOLUME = 0.4F;
    private static final double SORTE_GRANDE = 0.25;
    private static final double PREMIO_GRANDE = 1000;

    public Regras() {
        Precos.lerTeto();
        // A conta leva uma fração de segundo: feita ao abrir, ninguém a sente ao usar o item pela primeira vez.
        NeoForge.EVENT_BUS.addListener(ServerStartedEvent.class, e -> refazer(e.getServer()));
        NeoForge.EVENT_BUS.addListener(OnDatapackSyncEvent.class, e -> {
            if (e.getPlayer() == null) refazer(e.getPlayerList().getServer());
        });
        NeoForge.EVENT_BUS.addListener(ServerStoppedEvent.class, e -> Precos.fechar());
    }

    private static void refazer(MinecraftServer servidor) {
        Precos.montar(servidor);
        ItemValues.invalidate();
    }

    /** O item está na lista deste jogador: tem preço, e o portal de que ele depende já abriu. Só no servidor. */
    public static boolean naLista(ServerPlayer jogador, Item item) {
        if (ItemValues.isBlacklisted(item)) return false;
        String dimensao = Precos.porta(item).dimensao;
        return dimensao == null || PortalRules.byDimension(dimensao) == null || jogador.getTags().contains(ProgressTags.unlockedTag(dimensao));
    }

    /**
     * O que serve de aposta: um item da lista, sem nada próprio (encantamento, nome, conteúdo), que o mod ignoraria e
     * destruiria, e que caiba no teto. No jogo de quem está num servidor, vale a lista que o servidor mandou.
     */
    public static boolean aceita(Player jogador, ItemStack pilha) {
        boolean comum = pilha.getComponentsPatch().entrySet().stream()
                .allMatch(c -> c.getKey() == DataComponents.DAMAGE || c.getKey() == DataComponents.REPAIR_COST);
        if (!comum) return false;
        Item item = pilha.getItem();
        double valor;
        if (jogador instanceof ServerPlayer noServidor) {
            if (!naLista(noServidor, item)) return false;
            valor = ItemValues.unitValue(noServidor.level(), item);
        } else {
            valor = ClientCatalog.value(item);
        }
        return valor > 0 && valor <= Precos.teto();
    }

    /** O mod destruía a pilha inteira, mesmo com a chance já no máximo. Aqui, o que não aumenta a chance volta antes do giro. */
    public static void devolverSobra(ServerPlayer jogador, Container aposta, Item premio, int quantos) {
        ItemStack pilha = aposta.getItem(0);
        double porItem = ItemValues.stackValue(jogador.level(), pilha.copyWithCount(1));
        double paraOMaximo = ItemValues.unitValue(jogador.level(), premio) * quantos * UpgraderConfig.maxChance / UpgraderConfig.houseEdge;
        int usa = Mth.clamp(Mth.ceil(Math.min(Precos.teto(), paraOMaximo) / porItem - 1e-6), 1, pilha.getCount());
        if (usa == pilha.getCount()) return;
        ItemStack sobra = pilha.split(pilha.getCount() - usa);
        aposta.setChanged();
        jogador.getInventory().placeItemBackInInventory(sobra);
    }

    public static void anunciar(ServerPlayer jogador, ItemStack premio, double chance) {
        if (chance > SORTE_GRANDE || ItemValues.unitValue(jogador.level(), premio.getItem()) * premio.getCount() < PREMIO_GRANDE) return;
        Component oQue = premio.getCount() == 1 ? premio.getDisplayName() : Component.literal(premio.getCount() + "x ").append(premio.getDisplayName());
        String emPorcento = String.format(Locale.ROOT, chance < 0.01 ? "%.1f" : "%.0f", chance * 100).replace('.', ',');
        jogador.server.getPlayerList().broadcastSystemMessage(Component.translatable("survivalplus.upgrader.sorte_grande",
                jogador.getDisplayName(), oQue, emPorcento).withStyle(ChatFormatting.GOLD), false);
    }

    /**
     * O prêmio sai do espaço da aposta. Ali, um segundo clique em girar apostaria o que a pessoa acabou de ganhar. Com o
     * inventário cheio, ele espera no espaço.
     */
    public static void entregar(Player jogador, Container aposta) {
        ItemStack premio = aposta.getItem(0);
        if (premio.isEmpty()) return;
        jogador.getInventory().add(premio);
        if (premio.isEmpty()) aposta.setItem(0, ItemStack.EMPTY);
        aposta.setChanged();
    }
}
