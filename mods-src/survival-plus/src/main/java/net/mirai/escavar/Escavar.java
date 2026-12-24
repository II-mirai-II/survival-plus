package net.mirai.escavar;

import com.mojang.logging.LogUtils;
import java.util.Set;
import neoforge.nl.requios.effortlessbuilding.config.ServerConfig;
import neoforge.nl.requios.effortlessbuilding.utilities.BlockEntry;
import neoforge.nl.requios.effortlessbuilding.utilities.BlockSet;
import neoforge.nl.requios.effortlessbuilding.utilities.BlockStatus;
import neoforge.nl.requios.effortlessbuilding.utilities.InventoryHelper;
import neoforge.nl.requios.effortlessbuilding.utilities.UndoManager;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.StandingAndWallBlockItem;
import net.minecraft.world.level.block.Block;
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
 * do Open Parties and Claims e os blocos inquebráveis, parar quando a ferramenta quebra e não duplicar ao desfazer.
 */
public final class Escavar {
    private static final Logger LOG = LogUtils.getLogger();

    /** Números que só dizem a posição ou o ajuste do bloco. Os outros (idade, camadas, carga) valem itens. */
    private static final Set<Property<?>> SO_AJUSTE = Set.of(BlockStateProperties.ROTATION_16, BlockStateProperties.POWER,
            BlockStateProperties.NOTE, BlockStateProperties.DELAY, BlockStateProperties.DISTANCE, BlockStateProperties.STABILITY_DISTANCE);

    public Escavar() {
        // Depois de o mod ler o arquivo dele. As regras moram aqui, e não no mundo, para nunca valerem sem as travas.
        NeoForge.EVENT_BUS.addListener(ServerStartedEvent.class, e -> {
            ServerConfig regras = ServerConfig.INSTANCE;
            regras.survivalOnlyPlacedBlocks = false;
            regras.survivalRequireTools = true;
            regras.survivalUseDurability = true;
            LOG.info("Escavar: qualquer bloco liberado, com a ferramenta certa e gastando durabilidade");
        });
    }

    /** Tira da operação o que o jogador não pode mexer. Vale para quebrar e para colocar. */
    public static void filtrar(BlockSet blocos, ServerPlayer jogador, boolean quebrando) {
        ServerLevel mundo = jogador.serverLevel();
        boolean sobrevivencia = !jogador.isCreative();
        int protegidos = 0;
        for (var entrada : blocos.entrySet()) {
            BlockEntry bloco = entrada.getValue();
            if (!bloco.isValid()) continue;
            BlockPos pos = entrada.getKey();
            BlockState estado = mundo.getBlockState(pos);
            if (quebrando && estado.isAir()) continue;
            if (protegido(jogador, mundo, pos, quebrando)) {
                bloco.markRejected(BlockStatus.PROTECTED_TILE_ENTITY);
                protegidos++;
            } else if (sobrevivencia && inquebravel(mundo, pos, estado, quebrando)) {
                bloco.markRejected(BlockStatus.TOO_HARD);
            }
        }
        if (protegidos > 0) {
            jogador.displayClientMessage(Component.translatableWithFallback("survivalplus.escavar.protegido",
                    "Terreno protegido: %s blocos ficaram como estavam", protegidos).withStyle(ChatFormatting.RED), true);
        }
    }

    private static boolean protegido(ServerPlayer jogador, ServerLevel mundo, BlockPos pos, boolean quebrando) {
        IChunkProtectionAPI terrenos = OpenPACServerAPI.get(mundo.getServer()).getChunkProtection();
        return quebrando
                ? terrenos.onBlockInteraction(jogador, InteractionHand.MAIN_HAND, null, mundo, pos, Direction.UP, true, false)
                : terrenos.onEntityPlaceBlock(jogador, mundo, pos);
    }

    /** Bedrock, portais e afins. Água e lava também: ninguém quebra um líquido à mão. */
    private static boolean inquebravel(ServerLevel mundo, BlockPos pos, BlockState estado, boolean quebrando) {
        if (quebrando) return estado.getBlock() instanceof LiquidBlock || estado.getDestroySpeed(mundo, pos) < 0;
        return !estado.canBeReplaced() && estado.getDestroySpeed(mundo, pos) < 0;
    }

    /** A ferramenta certa acabou: o mod só confere antes de começar, e seguiria quebrando com a mão. */
    public static boolean semFerramenta(ServerPlayer jogador, BlockState estado) {
        return !jogador.isCreative() && !estado.canBeReplaced() && ServerConfig.INSTANCE.survivalRequireTools
                && !InventoryHelper.hasCorrectToolForBlock(jogador, estado);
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
