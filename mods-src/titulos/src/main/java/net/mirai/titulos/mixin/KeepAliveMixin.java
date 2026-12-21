package net.mirai.titulos.mixin;

import net.minecraft.Util;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.common.ClientboundKeepAlivePacket;
import net.minecraft.server.network.ServerCommonPacketListenerImpl;
import net.mirai.titulos.Titulos;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * O ping que o jogo mostra é medido pelo keepalive. O vanilla manda um a cada 15 s, e o Packet Fixer do pack estica
 * esse intervalo para o tempo de queda dele (120 s): o número do Tab ficava parado por minutos. Aqui o servidor manda
 * um keepalive a cada 2 s quando não há outro esperando resposta. O prazo para derrubar quem não responde continua o
 * do jogo (ou do Packet Fixer), porque a conta dele usa o mesmo {@code keepAliveTime} e só vale com um pendente.
 */
@Mixin(ServerCommonPacketListenerImpl.class)
abstract class KeepAliveMixin {
    @Shadow private long keepAliveTime;
    @Shadow private boolean keepAlivePending;
    @Shadow private long keepAliveChallenge;

    @Shadow protected abstract boolean isSingleplayerOwner();

    @Shadow public abstract void send(Packet<?> packet);

    @Shadow
    private boolean checkIfClosed(long time) {
        throw new AssertionError();
    }

    @Inject(method = "keepConnectionAlive", at = @At("HEAD"))
    private void titulos$pingFrequente(CallbackInfo ci) {
        long agora = Util.getMillis();
        if (keepAlivePending || isSingleplayerOwner() || agora - keepAliveTime < Titulos.INTERVALO_PING_MS) return;
        if (!checkIfClosed(agora)) return;
        keepAlivePending = true;
        keepAliveTime = agora;
        keepAliveChallenge = agora;
        send(new ClientboundKeepAlivePacket(agora));
    }
}
