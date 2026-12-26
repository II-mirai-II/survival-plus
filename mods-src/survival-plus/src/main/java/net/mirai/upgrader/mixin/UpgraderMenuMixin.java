package net.mirai.upgrader.mixin;

import java.util.List;
import net.execheinz.upgrader.menu.UpgraderMenu;
import net.execheinz.upgrader.value.ItemValues;
import net.execheinz.upgrader.value.UpgradeOdds;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;
import net.mirai.upgrader.EspacoDaAposta;
import net.mirai.upgrader.Regras;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyArg;
import org.spongepowered.asm.mixin.injection.Redirect;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** A tela obedece às {@link Regras}: o que entra no espaço da aposta, o que cada jogador pode pedir e o que o giro gasta. */
@Mixin(value = UpgraderMenu.class, remap = false)
abstract class UpgraderMenuMixin {
    @Shadow @Final private Container input;
    @Shadow @Final private Player player;
    @Shadow private Item target;
    @Shadow private int targetCount;
    @Shadow private boolean pendingWin;
    @Unique private double upgrader$chance;

    @Shadow
    private int clampCount(int count) {
        throw new AssertionError();
    }

    @ModifyArg(method = "<init>", at = @At(value = "INVOKE", ordinal = 0,
            target = "Lnet/execheinz/upgrader/menu/UpgraderMenu;addSlot(Lnet/minecraft/world/inventory/Slot;)Lnet/minecraft/world/inventory/Slot;"))
    private Slot upgrader$espacoDaAposta(Slot original) {
        return new EspacoDaAposta(original, player);
    }

    /** A lista vai uma vez a cada abertura da tela: um portal recém-aberto aparece na próxima. */
    @Redirect(method = "sendCatalog", at = @At(value = "INVOKE",
            target = "Lnet/execheinz/upgrader/value/ItemValues;catalog(Lnet/minecraft/world/level/Level;)Ljava/util/List;"))
    private List<Item> upgrader$listaDoJogador(Level mundo, ServerPlayer jogador) {
        return ItemValues.catalog(mundo).stream().filter(item -> Regras.naLista(jogador, item)).toList();
    }

    @Inject(method = "setTarget", at = @At("HEAD"), cancellable = true)
    private void upgrader$soDaLista(ServerPlayer jogador, Item item, CallbackInfo ci) {
        if (item != null && !Regras.naLista(jogador, item)) ci.cancel();
    }

    /** Logo antes de o giro contar no limite. Um prêmio que ficou no espaço pode passar do teto: ele não vira aposta. */
    @Inject(method = "startUpgrade", cancellable = true, at = @At(value = "INVOKE",
            target = "Lnet/execheinz/upgrader/AttemptLimiter;record(Lnet/minecraft/server/level/ServerPlayer;)V"))
    private void upgrader$antesDoGiro(ServerPlayer jogador, CallbackInfo ci) {
        if (Regras.aceita(jogador, input.getItem(0)) && Regras.naLista(jogador, target)) {
            Regras.devolverSobra(jogador, input, target, clampCount(targetCount));
            upgrader$chance = UpgradeOdds.chance(jogador.level(), input.getItem(0), target, clampCount(targetCount));
        } else {
            ci.cancel();
        }
    }

    /** Também quando a pessoa fecha a tela no meio do giro: o prêmio dela saiu do mesmo jeito. */
    @Inject(method = "applyResult", at = @At("RETURN"))
    private void upgrader$sorteGrande(CallbackInfo ci) {
        if (pendingWin && player instanceof ServerPlayer jogador && input.getItem(0).is(target)) Regras.anunciar(jogador, input.getItem(0), upgrader$chance);
    }

    /** O som do resultado, que toca no mundo e chega a quem está perto. */
    @ModifyArg(method = "applyResult", index = 4, at = @At(value = "INVOKE",
            target = "Lnet/minecraft/world/level/Level;playSound(Lnet/minecraft/world/entity/player/Player;Lnet/minecraft/core/BlockPos;Lnet/minecraft/sounds/SoundEvent;Lnet/minecraft/sounds/SoundSource;FF)V"))
    private float upgrader$volumeNoMundo(float volume) {
        return volume * Regras.VOLUME;
    }

    /** Só no fim normal do giro: ao fechar a tela no meio, quem devolve o que está no espaço é o próprio jogo. */
    @Inject(method = "broadcastChanges", at = @At(value = "INVOKE", shift = At.Shift.AFTER,
            target = "Lnet/execheinz/upgrader/menu/UpgraderMenu;applyResult()V"))
    private void upgrader$premioNoInventario(CallbackInfo ci) {
        Regras.entregar(player, input);
    }
}
