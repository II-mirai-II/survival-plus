package net.mirai.escavar;

import com.mojang.logging.LogUtils;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import neoforge.nl.requios.effortlessbuilding.config.ServerConfig;
import neoforge.nl.requios.effortlessbuilding.utilities.BlockEntry;
import neoforge.nl.requios.effortlessbuilding.utilities.BlockSet;
import neoforge.nl.requios.effortlessbuilding.utilities.BlockStatus;
import neoforge.nl.requios.effortlessbuilding.utilities.UndoManager;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.tags.TagKey;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.StandingAndWallBlockItem;
import net.minecraft.world.item.TieredItem;
import net.minecraft.world.item.component.Tool;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.LiquidBlock;
import net.minecraft.world.level.block.MultifaceBlock;
import net.minecraft.world.level.block.VineBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.IntegerProperty;
import net.minecraft.world.level.block.state.properties.Property;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import org.slf4j.Logger;
import xaero.pac.common.server.api.OpenPACServerAPI;
import xaero.pac.common.server.claims.protection.api.IChunkProtectionAPI;

/**
 * O modo escavar do Effortless Building vale para qualquer bloco, não só para os que o jogador colocou. O mod troca os
 * blocos direto, sem avisar ninguém; por isso a liberação só acontece junto com o que falta nele: respeitar os terrenos
 * do Open Parties and Claims e os blocos inquebráveis, parar antes de a ferramenta quebrar e não duplicar ao desfazer.
 *
 * <p>Para uma escavação grande não sair de graça, o tamanho dela depende da ferramenta na mão, e cada bloco gasta
 * durabilidade e um pouco de fome. O limite e a escolha da ferramenta valem nos dois lados: a prévia que o jogador vê é
 * o que vai sair.
 */
public final class Escavar {
    private static final Logger LOG = LogUtils.getLogger();

    /** Números que só dizem a posição ou o ajuste do bloco. Os outros (idade, camadas, carga) valem itens. */
    private static final Set<Property<?>> SO_AJUSTE = Set.of(BlockStateProperties.ROTATION_16, BlockStateProperties.POWER,
            BlockStateProperties.NOTE, BlockStateProperties.DELAY, BlockStateProperties.DISTANCE, BlockStateProperties.STABILITY_DISTANCE);

    /** Blocos por vez: mão vazia, madeira ou ouro; pedra; ferro; diamante; netherita. Perto da durabilidade de cada uma. */
    private static final int[] LIMITES = {64, 128, 256, 512, 1024};
    /** Terra, madeira e o que mais sai sem ferramenta: aqui a escavação não gasta durabilidade nenhuma, então rende pouco. */
    private static final int LIMITE_SEM_FERRAMENTA = 16;
    /** A obsidiana (50) ainda sai; a ardósia reforçada das cidades ancestrais (55), não. */
    private static final float DUREZA_MAXIMA = 50;
    /** Quebrar à mão custa 0,005. São 4 vezes isso, porque sai tudo de uma vez: 1.024 blocos valem uns 5 pontos de comida. */
    private static final float FOME_POR_BLOCO = 0.02F;

    /** Blocos que sobraram porque a ferramenta chegou ao fim. Só na thread do servidor, uma escavação de cada vez. */
    private static int semUso;
    /** Blocos que já saíram sem gastar ferramenta nesta escavação. */
    private static int deGraca;

    public Escavar() {
        // Depois de o mod ler o arquivo dele. As regras moram aqui, e não no mundo, para nunca valerem sem as travas.
        NeoForge.EVENT_BUS.addListener(ServerStartedEvent.class, e -> {
            ServerConfig regras = ServerConfig.INSTANCE;
            regras.survivalOnlyPlacedBlocks = false;
            regras.survivalRequireTools = true;
            regras.survivalUseDurability = true;
            regras.survivalMaxHardness = DUREZA_MAXIMA;
            LOG.info("Escavar: qualquer bloco liberado, com a ferramenta certa, gastando durabilidade e com limite por ferramenta");
        });
    }

    /** Tira da operação o que o jogador não pode mexer. Vale para quebrar e para colocar, e no cliente para a prévia. */
    public static void filtrar(BlockSet blocos, Player jogador, boolean quebrando) {
        Level mundo = jogador.level();
        boolean sobrevivencia = !jogador.isCreative();
        int limite = limite(jogador.getMainHandItem());
        Map<BlockState, Boolean> semNada = new HashMap<>();
        int quebrados = 0;
        int cortados = 0;
        int naMao = 0;
        int cortadosNaMao = 0;
        int protegidos = 0;
        for (var entrada : blocos.entrySet()) {
            BlockEntry bloco = entrada.getValue();
            if (!bloco.isValid()) continue;
            BlockPos pos = entrada.getKey();
            BlockState estado = mundo.getBlockState(pos);
            if (quebrando && estado.isAir()) continue;
            if (jogador instanceof ServerPlayer noServidor && protegido(noServidor, noServidor.serverLevel(), pos, quebrando)) {
                bloco.markRejected(BlockStatus.PROTECTED_TILE_ENTITY);
                protegidos++;
            } else if (!sobrevivencia) {
                continue;
            } else if (inquebravel(mundo, pos, estado, quebrando)) {
                bloco.markRejected(BlockStatus.TOO_HARD);
            } else if (!quebrando && estado.canBeReplaced()) {
                continue;
            } else if (semNada.computeIfAbsent(estado, e -> saiDeGraca(jogador, e)) && ++naMao > LIMITE_SEM_FERRAMENTA) {
                bloco.markRejected(BlockStatus.MAX_BLOCKS_EXCEEDED);
                cortadosNaMao++;
            } else if (++quebrados > limite) {
                bloco.markRejected(BlockStatus.MAX_BLOCKS_EXCEEDED);
                cortados++;
            }
        }
        if (!(jogador instanceof ServerPlayer)) return;
        if (protegidos > 0) {
            avisar(jogador, Component.translatableWithFallback("survivalplus.escavar.protegido",
                    "Terreno protegido: %s blocos ficaram como estavam", protegidos), ChatFormatting.RED);
        } else if (cortadosNaMao > 0 && quebrando) {
            avisar(jogador, Component.translatableWithFallback("survivalplus.escavar.sem_ferramenta",
                    "Sem a ferramenta certa: %s blocos por vez (%s ficaram)", LIMITE_SEM_FERRAMENTA, cortadosNaMao + cortados), ChatFormatting.YELLOW);
        } else if (cortados > 0 && quebrando) {
            avisar(jogador, Component.translatableWithFallback("survivalplus.escavar.limite",
                    "Limite desta ferramenta: %s blocos por vez (%s ficaram)", limite, cortados), ChatFormatting.YELLOW);
        }
    }

    private static void avisar(Player jogador, Component texto, ChatFormatting cor) {
        jogador.displayClientMessage(texto.copy().withStyle(cor), true);
    }

    private static int limite(ItemStack naMao) {
        return LIMITES[porUmFio(naMao) ? 0 : nivel(naMao)];
    }

    /** O nível pelo que a ferramenta minera, e não pelo nome: assim valem também as ferramentas dos outros mods. */
    private static int nivel(ItemStack ferramenta) {
        if (ferramenta.getItem() instanceof TieredItem comNivel) {
            TagKey<Block> naoMinera = comNivel.getTier().getIncorrectBlocksForDrops();
            if (Blocks.IRON_ORE.defaultBlockState().is(naoMinera)) return 0;
            if (Blocks.DIAMOND_ORE.defaultBlockState().is(naoMinera)) return 1;
            if (Blocks.OBSIDIAN.defaultBlockState().is(naoMinera)) return 2;
            return ferramenta.getMaxDamage() < 2000 && ferramenta.isDamageableItem() ? 3 : 4;
        }
        if (ferramenta.isCorrectToolForDrops(Blocks.OBSIDIAN.defaultBlockState())) return 3;
        if (ferramenta.isCorrectToolForDrops(Blocks.DIAMOND_ORE.defaultBlockState())) return 2;
        return ferramenta.isCorrectToolForDrops(Blocks.IRON_ORE.defaultBlockState()) ? 1 : 0;
    }

    /** No último ponto de durabilidade: a escavação para antes de destruir a ferramenta. */
    private static boolean porUmFio(ItemStack ferramenta) {
        return ferramenta.isDamageableItem() && ferramenta.getMaxDamage() - ferramenta.getDamageValue() <= 1;
    }

    /**
     * A ferramenta certa para o bloco: a da mão primeiro, depois a primeira do inventário. O mod olhava só a ordem do
     * inventário e podia gastar, até quebrar, uma picareta guardada que o jogador nem estava usando.
     */
    public static ItemStack ferramenta(Player jogador, BlockState estado) {
        if (serve(jogador.getMainHandItem(), estado)) return jogador.getMainHandItem();
        Inventory inventario = jogador.getInventory();
        for (int i = 0; i < inventario.getContainerSize(); i++) {
            if (serve(inventario.getItem(i), estado)) return inventario.getItem(i);
        }
        return ItemStack.EMPTY;
    }

    private static boolean serve(ItemStack item, BlockState estado) {
        return !item.isEmpty() && item.isCorrectToolForDrops(estado) && !porUmFio(item);
    }

    /** Nenhuma ferramenta gasta com este bloco: não há a certa, e a mão está vazia ou com outra coisa. Flor e mato não contam. */
    private static boolean saiDeGraca(Player jogador, BlockState estado) {
        ItemStack naMao = jogador.getMainHandItem();
        return estado.getBlock().defaultDestroyTime() != 0 && ferramenta(jogador, estado).isEmpty()
                && (!naMao.has(DataComponents.TOOL) || porUmFio(naMao));
    }

    /** O preço de um bloco: durabilidade, como no jogo (nada em flor e mato), e fome. */
    public static void gastar(ServerPlayer jogador, BlockState estado) {
        jogador.causeFoodExhaustion(FOME_POR_BLOCO);
        if (estado.getBlock().defaultDestroyTime() == 0) return;
        ItemStack usada = ferramenta(jogador, estado);
        if (usada.isEmpty()) usada = jogador.getMainHandItem();
        Tool regras = usada.get(DataComponents.TOOL);
        if (regras != null && usada.isDamageableItem() && !porUmFio(usada)) {
            usada.hurtAndBreak(Math.min(regras.damagePerBlock(), usada.getMaxDamage() - usada.getDamageValue() - 1),
                    jogador.serverLevel(), jogador, item -> {});
        }
    }

    private static boolean protegido(ServerPlayer jogador, ServerLevel mundo, BlockPos pos, boolean quebrando) {
        IChunkProtectionAPI terrenos = OpenPACServerAPI.get(mundo.getServer()).getChunkProtection();
        return quebrando
                ? terrenos.onBlockInteraction(jogador, InteractionHand.MAIN_HAND, null, mundo, pos, Direction.UP, true, false)
                : terrenos.onEntityPlaceBlock(jogador, mundo, pos);
    }

    /** Bedrock, portais e afins. Água e lava também: ninguém quebra um líquido à mão. */
    private static boolean inquebravel(Level mundo, BlockPos pos, BlockState estado, boolean quebrando) {
        if (quebrando) return estado.getBlock() instanceof LiquidBlock || estado.getDestroySpeed(mundo, pos) < 0;
        return !estado.canBeReplaced() && estado.getDestroySpeed(mundo, pos) < 0;
    }

    /** A ferramenta certa acabou no meio: o mod só confere antes de começar, e seguiria quebrando com a mão. */
    public static boolean semFerramenta(ServerPlayer jogador, BlockState estado) {
        return !jogador.isCreative() && !estado.canBeReplaced() && ServerConfig.INSTANCE.survivalRequireTools
                && estado.requiresCorrectToolForDrops() && ferramenta(jogador, estado).isEmpty();
    }

    public static void comecar() {
        semUso = 0;
        deGraca = 0;
    }

    /** A ferramenta que acaba na terra ou na madeira não vira escavação de graça: dali em diante, vale o limite da mão. */
    public static boolean parou(ServerPlayer jogador, BlockState estado) {
        if (estado.isAir() || jogador.isCreative()) return false;
        if (!semFerramenta(jogador, estado) && !(saiDeGraca(jogador, estado) && ++deGraca > LIMITE_SEM_FERRAMENTA)) return false;
        semUso++;
        return true;
    }

    public static void terminar(ServerPlayer jogador) {
        if (semUso > 0) {
            avisar(jogador, Component.translatableWithFallback("survivalplus.escavar.fim",
                    "Parei antes de quebrar a sua ferramenta: %s blocos ficaram", semUso), ChatFormatting.YELLOW);
        }
    }

    /**
     * Desfazer e refazer trocam blocos por itens de um em um. Só passa o que vale mesmo um item: trigo maduro, laje dupla
     * ou um bloco trocado por outro voltariam de graça, e daria para repetir sem fim.
     */
    public static boolean podeDesfazer(ServerPlayer jogador, ServerLevel mundo, BlockPos pos, UndoManager.BlockChange mudanca) {
        if (protegido(jogador, mundo, pos, true) || protegido(jogador, mundo, pos, false)) return false;
        if (jogador.isCreative()) return true;
        BlockState antes = mudanca.oldState();
        BlockState depois = mudanca.newState();
        if (!depois.isAir()) return antes.canBeReplaced();
        return antes.isAir() || valeUmItem(jogador, mundo, pos, antes);
    }

    private static boolean valeUmItem(ServerPlayer jogador, ServerLevel mundo, BlockPos pos, BlockState estado) {
        Block bloco = estado.getBlock();
        Item item = bloco.asItem();
        if (item == Items.AIR || bloco instanceof MultifaceBlock || bloco instanceof VineBlock) return false;
        // O caldeirão com lava dá um caldeirão vazio.
        if (Block.byItem(item) != bloco && !(item instanceof StandingAndWallBlockItem)) return false;
        for (Property<?> p : estado.getProperties()) {
            if (p instanceof IntegerProperty && !SO_AJUSTE.contains(p) && !estado.getValue(p).equals(bloco.defaultBlockState().getValue(p))) {
                return false;
            }
        }
        int iguais = 0;
        for (ItemStack solto : Block.getDrops(estado, mundo, pos, null, jogador, jogador.getMainHandItem())) {
            if (solto.is(item)) iguais += solto.getCount();
        }
        return iguais <= 1;
    }

    /** O mod entrega só o tipo do item: uma mochila ou uma shulker chegaria vazia. Esses são entregues inteiros aqui. */
    public static boolean entregarInteiro(ServerPlayer jogador, ItemStack solto) {
        if (solto.isComponentsPatchEmpty()) return false;
        if (!jogador.getInventory().add(solto)) jogador.drop(solto, false);
        return true;
    }
}
