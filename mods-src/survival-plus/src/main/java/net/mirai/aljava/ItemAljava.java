package net.mirai.aljava;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.TickTask;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.SlotAccess;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.ClickAction;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.ItemUtils;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import top.theillusivec4.curios.api.SlotContext;
import top.theillusivec4.curios.api.type.capability.ICurio;
import top.theillusivec4.curios.api.type.capability.ICurioItem;

public final class ItemAljava extends Item implements ICurioItem {
    private static final int COR_DA_BARRA = Mth.color(0.4F, 0.4F, 1.0F);

    public ItemAljava(Properties propriedades) {
        super(propriedades.stacksTo(1));
    }

    static int total(ItemStack aljava) {
        return Aljava.conteudo(aljava).nonEmptyStream().mapToInt(ItemStack::getCount).sum();
    }

    /** Na mão, com o espaço de acessório ocupado. Com ele livre, quem responde ao clique é o Curios, que veste a aljava. */
    @Override
    public InteractionResultHolder<ItemStack> use(Level mundo, Player jogador, InteractionHand mao) {
        if (jogador instanceof ServerPlayer noServidor) {
            Aljava.abrirTela(noServidor, mao == InteractionHand.MAIN_HAND ? jogador.getInventory().selected : net.minecraft.world.entity.player.Inventory.SLOT_OFFHAND);
        }
        return InteractionResultHolder.sidedSuccess(jogador.getItemInHand(mao), mundo.isClientSide);
    }

    /** Botão direito na aljava, dentro de uma tela: com flechas no cursor, guarda; com o cursor vazio, abre. */
    @Override
    public boolean overrideOtherStackedOnMe(ItemStack aljava, ItemStack noCursor, Slot onde, ClickAction clique, Player jogador, SlotAccess cursor) {
        if (clique != ClickAction.SECONDARY || !onde.allowModification(jogador)) return false;
        if (Aljava.aceita(noCursor)) {
            if (Aljava.guardar(aljava, noCursor) > 0) {
                jogador.playSound(SoundEvents.BUNDLE_INSERT, 0.8F, 0.8F + jogador.level().getRandom().nextFloat() * 0.4F);
            }
            return true;
        }
        Integer lugar = noCursor.isEmpty() ? Aljava.lugar(jogador, onde, aljava) : null;
        if (lugar == null) return false;
        // No próximo passo do servidor: trocar de tela no meio do clique confunde o jogo.
        if (jogador instanceof ServerPlayer noServidor) {
            noServidor.server.tell(new TickTask(noServidor.server.getTickCount(), () -> Aljava.abrirTela(noServidor, lugar)));
        }
        return true;
    }

    @Override
    public boolean canFitInsideContainerItems() {
        return false;
    }

    @Override
    public void onDestroyed(ItemEntity solta) {
        ItemStack aljava = solta.getItem();
        List<ItemStack> flechas = Aljava.conteudo(aljava).nonEmptyStream().map(ItemStack::copy).toList();
        Aljava.fechar(aljava, List.of());
        ItemUtils.onContainerDestroyed(solta, flechas);
    }

    @Override
    public boolean isBarVisible(ItemStack aljava) {
        return total(aljava) > 0;
    }

    @Override
    public int getBarWidth(ItemStack aljava) {
        return Math.min(1 + 12 * total(aljava) / (Aljava.TAMANHO * 64), 13);
    }

    @Override
    public int getBarColor(ItemStack aljava) {
        return COR_DA_BARRA;
    }

    @Override
    public void appendHoverText(ItemStack aljava, TooltipContext contexto, List<Component> linhas, TooltipFlag tipo) {
        Map<String, Integer> quantas = new LinkedHashMap<>();
        Map<String, Component> nomes = new LinkedHashMap<>();
        Aljava.conteudo(aljava).nonEmptyStream().forEach(flecha -> {
            Component nome = flecha.getHoverName();
            nomes.putIfAbsent(nome.getString(), nome);
            quantas.merge(nome.getString(), flecha.getCount(), Integer::sum);
        });
        nomes.forEach((chave, nome) -> linhas.add(Component.translatable("item.survivalplus.aljava.flechas", quantas.get(chave), nome).withStyle(ChatFormatting.GRAY)));
        linhas.add(Component.translatable("item.survivalplus.aljava.uso").withStyle(ChatFormatting.DARK_GRAY));
        linhas.add(Component.translatable("item.survivalplus.aljava.abrir").withStyle(ChatFormatting.DARK_GRAY));
    }

    @Override
    public boolean canEquipFromUse(SlotContext onde, ItemStack aljava) {
        return true;
    }

    @Override
    public ICurio.SoundInfo getEquipSound(SlotContext onde, ItemStack aljava) {
        return new ICurio.SoundInfo(SoundEvents.ARMOR_EQUIP_LEATHER.value(), 1.0F, 1.0F);
    }
}
