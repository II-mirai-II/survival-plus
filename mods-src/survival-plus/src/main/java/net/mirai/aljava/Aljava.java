package net.mirai.aljava;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.WeakHashMap;
import java.util.function.Predicate;
import java.util.function.Supplier;
import javax.annotation.Nullable;
import net.mirai.aljava.cliente.Cliente;
import net.mirai.survivalplus.SurvivalPlus;
import net.minecraft.core.NonNullList;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.Registries;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.stats.Stats;
import net.minecraft.tags.ItemTags;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.item.ArrowItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.ProjectileWeaponItem;
import net.minecraft.world.item.component.ItemContainerContents;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.extensions.IMenuTypeExtension;
import net.neoforged.neoforge.common.util.TriState;
import net.neoforged.neoforge.event.BuildCreativeModeTabContentsEvent;
import net.neoforged.neoforge.event.entity.living.LivingGetProjectileEvent;
import net.neoforged.neoforge.event.entity.player.ItemEntityPickupEvent;
import net.neoforged.neoforge.event.tick.PlayerTickEvent;
import net.neoforged.neoforge.registries.DeferredItem;
import net.neoforged.neoforge.registries.DeferredRegister;
import top.theillusivec4.curios.api.CuriosApi;
import top.theillusivec4.curios.api.type.inventory.ICurioStacksHandler;

/**
 * A aljava: guarda as flechas e abastece o arco e a besta direto. Basta estar com o jogador, em qualquer lugar do
 * inventário ou vestida no espaço de acessório dela (Curios). As flechas que ele pega do chão vão para ela.
 *
 * <p>As flechas moram no próprio item ({@link DataComponents#CONTAINER}), que é imutável. O jogo e os outros mods, porém,
 * gastam a munição mexendo na pilha que recebem: por isso a aljava entrega uma cópia e depois desconta dela o que sumiu.
 */
public final class Aljava {
    public static final String ESPACO = "aljava";
    public static final int TAMANHO = 9;

    private static final DeferredRegister.Items ITENS = DeferredRegister.createItems(SurvivalPlus.ID);
    private static final DeferredRegister<MenuType<?>> MENUS = DeferredRegister.create(Registries.MENU, SurvivalPlus.ID);
    public static final DeferredItem<ItemAljava> ITEM = ITENS.registerItem("aljava", ItemAljava::new);
    public static final Supplier<MenuType<MenuAljava>> MENU = MENUS.register("aljava", () -> IMenuTypeExtension.create(MenuAljava::noCliente));

    /** A última pilha entregue a cada jogador no servidor: se ela diminuir, as flechas saem da aljava. */
    private record Entrega(ItemStack aljava, int espaco, ItemStack pilha, int antes) {}

    private static final Map<Player, Entrega> ENTREGAS = new WeakHashMap<>();

    public Aljava(IEventBus modBus) {
        ITENS.register(modBus);
        MENUS.register(modBus);
        modBus.addListener(BuildCreativeModeTabContentsEvent.class, e -> {
            if (e.getTabKey() == CreativeModeTabs.COMBAT) {
                e.insertAfter(new ItemStack(Items.CROSSBOW), new ItemStack(ITEM.get()), CreativeModeTab.TabVisibility.PARENT_AND_SEARCH_TABS);
            }
        });
        NeoForge.EVENT_BUS.addListener(LivingGetProjectileEvent.class, Aljava::escolherFlecha);
        NeoForge.EVENT_BUS.addListener(ItemEntityPickupEvent.Pre.class, Aljava::pegarDoChao);
        NeoForge.EVENT_BUS.addListener(PlayerTickEvent.Post.class, e -> {
            if (!e.getEntity().level().isClientSide) descontar(e.getEntity());
        });
        if (FMLEnvironment.dist == Dist.CLIENT) Cliente.ligar(modBus);
    }

    public static boolean aceita(ItemStack item) {
        return item.is(ItemTags.ARROWS) || item.getItem() instanceof ArrowItem;
    }

    /** A aljava no espaço de acessório, ou vazio. */
    public static ItemStack vestida(Player jogador) {
        ICurioStacksHandler espaco = CuriosApi.getCuriosInventory(jogador).flatMap(c -> c.getStacksHandler(ESPACO)).orElse(null);
        if (espaco == null || espaco.getStacks().getSlots() == 0) return ItemStack.EMPTY;
        ItemStack item = espaco.getStacks().getStackInSlot(0);
        return item.is(ITEM.get()) ? item : ItemStack.EMPTY;
    }

    /** As aljavas que o jogador leva, na ordem de uso: a vestida, as da barra, as do inventário e a da outra mão. */
    public static List<ItemStack> comigo(Player jogador) {
        List<ItemStack> aljavas = new ArrayList<>(2);
        ItemStack vestida = vestida(jogador);
        if (!vestida.isEmpty()) aljavas.add(vestida);
        Inventory inventario = jogador.getInventory();
        for (int i = 0; i < inventario.getContainerSize(); i++) {
            ItemStack item = inventario.getItem(i);
            if (item.is(ITEM.get())) aljavas.add(item);
        }
        return aljavas;
    }

    public static ItemContainerContents conteudo(ItemStack aljava) {
        return aljava.getOrDefault(DataComponents.CONTAINER, ItemContainerContents.EMPTY);
    }

    static NonNullList<ItemStack> abrir(ItemStack aljava) {
        NonNullList<ItemStack> flechas = NonNullList.withSize(TAMANHO, ItemStack.EMPTY);
        conteudo(aljava).copyInto(flechas);
        return flechas;
    }

    static void fechar(ItemStack aljava, List<ItemStack> flechas) {
        aljava.set(DataComponents.CONTAINER, ItemContainerContents.fromItems(flechas));
    }

    /** Guarda o que couber: completa as pilhas iguais e depois ocupa os espaços livres. O que entrou sai de {@code novas}. */
    static int guardar(ItemStack aljava, ItemStack novas) {
        if (aljava.isEmpty() || !aceita(novas)) return 0;
        NonNullList<ItemStack> flechas = abrir(aljava);
        int antes = novas.getCount();
        for (ItemStack pilha : flechas) {
            if (!ItemStack.isSameItemSameComponents(pilha, novas)) continue;
            int cabem = Math.min(novas.getCount(), pilha.getMaxStackSize() - pilha.getCount());
            if (cabem <= 0) continue;
            pilha.grow(cabem);
            novas.shrink(cabem);
        }
        for (int i = 0; i < flechas.size() && !novas.isEmpty(); i++) {
            if (flechas.get(i).isEmpty()) flechas.set(i, novas.split(novas.getMaxStackSize()));
        }
        int entraram = antes - novas.getCount();
        if (entraram > 0) fechar(aljava, flechas);
        return entraram;
    }

    private static int guardarComigo(Player jogador, ItemStack novas) {
        int entraram = 0;
        for (ItemStack aljava : comigo(jogador)) entraram += guardar(aljava, novas);
        return entraram;
    }

    /** As flechas das aljavas do jogador que esta arma atira, na ordem de uso. */
    public static List<ItemStack> flechasPara(Player jogador, ItemStack arma) {
        if (!(arma.getItem() instanceof ProjectileWeaponItem tipo)) return List.of();
        Predicate<ItemStack> serve = tipo.getAllSupportedProjectiles(arma);
        List<ItemStack> flechas = new ArrayList<>();
        for (ItemStack aljava : comigo(jogador)) {
            for (ItemStack pilha : conteudo(aljava).nonEmptyItems()) {
                if (serve.test(pilha)) flechas.add(pilha);
            }
        }
        return flechas;
    }

    private static void escolherFlecha(LivingGetProjectileEvent e) {
        ItemStack arma = e.getProjectileWeaponItemStack();
        if (!(e.getEntity() instanceof Player jogador) || !(arma.getItem() instanceof ProjectileWeaponItem tipo)) return;
        List<ItemStack> aljavas = comigo(jogador);
        if (aljavas.isEmpty()) return;
        // A munição que o jogador põe na outra mão foi escolhida por ele: continua na frente.
        if (!ProjectileWeaponItem.getHeldProjectile(jogador, tipo.getSupportedHeldProjectiles(arma)).isEmpty()) return;
        boolean noServidor = !jogador.level().isClientSide;
        if (noServidor) descontar(jogador);
        Predicate<ItemStack> serve = tipo.getAllSupportedProjectiles(arma);
        for (ItemStack aljava : aljavas) {
            NonNullList<ItemStack> flechas = abrir(aljava);
            for (int i = 0; i < flechas.size(); i++) {
                ItemStack pilha = flechas.get(i);
                if (pilha.isEmpty() || !serve.test(pilha)) continue;
                if (noServidor) {
                    // Quem pedir duas vezes antes de atirar recebe a mesma pilha, para o desconto não se perder.
                    Entrega ultima = ENTREGAS.get(jogador);
                    if (ultima != null && ultima.aljava == aljava && ultima.espaco == i && ItemStack.matches(ultima.pilha, pilha)) {
                        pilha = ultima.pilha;
                    } else {
                        ENTREGAS.put(jogador, new Entrega(aljava, i, pilha, pilha.getCount()));
                    }
                }
                e.setProjectileItemStack(pilha);
                return;
            }
        }
    }

    private static void descontar(Player jogador) {
        Entrega entrega = ENTREGAS.get(jogador);
        if (entrega == null) return;
        int gastas = entrega.antes - entrega.pilha.getCount();
        if (gastas <= 0) return;
        NonNullList<ItemStack> flechas = abrir(entrega.aljava);
        flechas.get(entrega.espaco).shrink(gastas);
        fechar(entrega.aljava, flechas);
        if (entrega.pilha.isEmpty()) ENTREGAS.remove(jogador);
        else ENTREGAS.put(jogador, new Entrega(entrega.aljava, entrega.espaco, entrega.pilha, entrega.pilha.getCount()));
    }

    /** A flecha solta no chão, largada por um esqueleto ou por alguém. */
    private static void pegarDoChao(ItemEntityPickupEvent.Pre e) {
        ItemEntity solto = e.getItemEntity();
        Player jogador = e.getPlayer();
        ItemStack flechas = solto.getItem();
        if (jogador.level().isClientSide || e.canPickup().isFalse() || solto.hasPickUpDelay() || !aceita(flechas)) return;
        ItemStack tipo = flechas.copy();
        int entraram = guardarComigo(jogador, flechas);
        if (entraram == 0) return;
        jogador.take(solto, entraram);
        jogador.awardStat(Stats.ITEM_PICKED_UP.get(tipo.getItem()), entraram);
        if (flechas.isEmpty()) {
            solto.discard();
            e.setCanPickup(TriState.FALSE);
        } else {
            solto.setItem(flechas.copy());
        }
    }

    /** A flecha cravada num bloco. */
    public static boolean recolher(Player jogador, ItemStack flecha) {
        return guardarComigo(jogador, flecha) > 0 && flecha.isEmpty();
    }

    /** {@code espaco}: onde a aljava está no inventário, ou -1 para a que está vestida. */
    static void abrirTela(ServerPlayer jogador, int espaco) {
        ItemStack aljava = MenuAljava.achar(jogador, espaco);
        if (aljava.isEmpty()) return;
        jogador.openMenu(new net.minecraft.world.SimpleMenuProvider(
                (id, inventario, quem) -> new MenuAljava(id, inventario, espaco), aljava.getHoverName()), dados -> dados.writeVarInt(espaco));
    }

    /** O lugar no inventário do jogador, ou -1 se for a vestida; {@code null} se a aljava estiver em outro lugar. */
    @Nullable
    static Integer lugar(Player jogador, net.minecraft.world.inventory.Slot onde, ItemStack aljava) {
        if (onde.container instanceof Inventory) return onde.getContainerSlot();
        return vestida(jogador) == aljava ? -1 : null;
    }
}
