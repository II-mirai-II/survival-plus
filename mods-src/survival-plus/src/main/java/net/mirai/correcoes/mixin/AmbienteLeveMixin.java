package net.mirai.correcoes.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.SectionPos;
import net.minecraft.util.Mth;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.chunk.ChunkAccess;
import net.minecraft.world.level.chunk.PalettedContainerRO;
import net.minecraft.world.level.chunk.status.ChunkStatus;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Minecraft 1.21.1: a cada tick, o jogo sorteia 1.334 blocos em volta do jogador e procura o bioma de quase todos, só
 * para saber se ele solta partículas no ar (como as cinzas do Nether). Era um quinto do tick do cliente, e os quadros
 * mais lentos do jogo são justamente os que têm tick (25/12/2026).
 *
 * <p>Quase nenhum bioma solta partículas. Aqui, antes do sorteio, o jogo olha a lista de biomas dos pedaços de mapa em
 * volta: se nenhum solta, as 1.334 buscas são puladas. Se algum solta, nada muda. O resultado na tela é idêntico.
 */
@Mixin(ClientLevel.class)
public abstract class AmbienteLeveMixin {
    /** O sorteio vai até 31 blocos; a busca do bioma olha até 6 blocos além (células de 4 blocos e o desvio da borda). */
    @Unique private static final int CORRECOES$ALCANCE = 31 + 6;

    /** Um bioma sem partículas, usado no lugar da busca; {@code null} quando algum bioma por perto solta partículas. */
    @Unique private Holder<Biome> correcoes$semParticulas;

    @Inject(method = "animateTick", at = @At("HEAD"))
    private void correcoes$olhaBiomas(int x, int y, int z, CallbackInfo ci) {
        this.correcoes$semParticulas = this.correcoes$procura(x, y, z);
    }

    @Inject(method = "animateTick", at = @At("RETURN"))
    private void correcoes$esquece(int x, int y, int z, CallbackInfo ci) {
        this.correcoes$semParticulas = null;
    }

    @WrapOperation(
            method = "doAnimateTick",
            at = @At(value = "INVOKE", target = "Lnet/minecraft/client/multiplayer/ClientLevel;getBiome(Lnet/minecraft/core/BlockPos;)Lnet/minecraft/core/Holder;"),
            require = 0)
    private Holder<Biome> correcoes$pulaBusca(ClientLevel mapa, BlockPos pos, Operation<Holder<Biome>> original) {
        Holder<Biome> nenhum = this.correcoes$semParticulas;
        return nenhum != null ? nenhum : original.call(mapa, pos);
    }

    @Unique
    private Holder<Biome> correcoes$procura(int x, int y, int z) {
        ClientLevel mapa = (ClientLevel) (Object) this;
        int baixo = Mth.clamp(SectionPos.blockToSectionCoord(y - CORRECOES$ALCANCE), mapa.getMinSection(), mapa.getMaxSection() - 1);
        int alto = Mth.clamp(SectionPos.blockToSectionCoord(y + CORRECOES$ALCANCE), mapa.getMinSection(), mapa.getMaxSection() - 1);
        // O bioma dos pedaços que ainda não chegaram do servidor.
        Holder<Biome> achado = mapa.getUncachedNoiseBiome(x >> 2, y >> 2, z >> 2);
        if (correcoes$solta(achado)) {
            return null;
        }
        for (int cx = SectionPos.blockToSectionCoord(x - CORRECOES$ALCANCE); cx <= SectionPos.blockToSectionCoord(x + CORRECOES$ALCANCE); cx++) {
            for (int cz = SectionPos.blockToSectionCoord(z - CORRECOES$ALCANCE); cz <= SectionPos.blockToSectionCoord(z + CORRECOES$ALCANCE); cz++) {
                ChunkAccess pedaco = mapa.getChunk(cx, cz, ChunkStatus.BIOMES, false);
                if (pedaco == null) {
                    continue;
                }
                for (int s = baixo; s <= alto; s++) {
                    PalettedContainerRO<Holder<Biome>> biomas = pedaco.getSection(pedaco.getSectionIndexFromSectionY(s)).getBiomes();
                    if (biomas.maybeHas(AmbienteLeveMixin::correcoes$solta)) {
                        return null;
                    }
                }
            }
        }
        return achado;
    }

    @Unique
    private static boolean correcoes$solta(Holder<Biome> bioma) {
        return bioma.value().getAmbientParticle().isPresent();
    }
}
