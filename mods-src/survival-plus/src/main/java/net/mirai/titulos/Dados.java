package net.mirai.titulos;

import it.unimi.dsi.fastutil.longs.LongOpenHashSet;
import it.unimi.dsi.fastutil.longs.LongSet;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraft.nbt.Tag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.level.saveddata.SavedData;
import net.mirai.ranking.Campeao;
import net.mirai.ranking.Ranking;

/**
 * Títulos de cada jogador, guardados no mundo ({@code world/data/titulos.dat}). Um id que deixou de existir fica
 * guardado, só não aparece: se o título voltar, o jogador não o perde.
 */
public final class Dados extends SavedData {
    private static final SavedData.Factory<Dados> FABRICA = new SavedData.Factory<>(Dados::new, Dados::ler, null);

    /** Quem já passou pelo mod; a ordem é a da conquista. */
    final Map<UUID, Set<String>> titulos = new HashMap<>();
    private final Map<UUID, String> ativo = new HashMap<>();
    /** O placar cujo título de campeão a pessoa quer mostrar. Vazio: já foi avisada, mas não escolheu nenhum. */
    final Map<UUID, String> coroa = new HashMap<>();
    private final Map<UUID, Uso> usos = new HashMap<>();
    /** As tarefas do Livro de Missões que a própria pessoa cumpriu e as missões de leitura que abriu (veja {@link Individual}). */
    final Map<UUID, LongSet> feitas = new HashMap<>();
    /** Quando o progresso passou a ser individual (ms). O que o time fez antes disso tem uma regra de transição. */
    private long corte;

    /** O tempo de uso de cada título, que abre as inscrições, e as escolhas do jogador. */
    private static final class Uso {
        /** Desde quando o título de agora está em uso (relógio do servidor, em ms). Conta também fora do jogo. */
        long desde = System.currentTimeMillis();
        /** O que já foi somado em cada título antes da última troca. */
        final Map<String, Long> tempo = new HashMap<>();
        /** Só de quem preferiu uma inscrição anterior. Sem escolha, vale a mais nova. A chave é o título ou {@code topo.<placar>}. */
        final Map<String, Integer> escolhida = new HashMap<>();
        /** O último nível avisado de cada título. */
        final Map<String, Integer> avisado = new HashMap<>();
    }

    public static Dados de(MinecraftServer server) {
        return server.overworld().getDataStorage().computeIfAbsent(FABRICA, "titulos");
    }

    private static Dados ler(CompoundTag tag, HolderLookup.Provider registros) {
        Dados dados = new Dados();
        CompoundTag jogadores = tag.getCompound("jogadores");
        dados.corte = tag.getLong("individual");
        for (String chave : jogadores.getAllKeys()) {
            UUID uuid;
            try {
                uuid = UUID.fromString(chave);
            } catch (IllegalArgumentException e) {
                continue;
            }
            CompoundTag jogador = jogadores.getCompound(chave);
            Set<String> conquistados = new LinkedHashSet<>();
            for (Tag t : jogador.getList("titulos", Tag.TAG_STRING)) conquistados.add(t.getAsString());
            dados.titulos.put(uuid, conquistados);
            if (jogador.contains("ativo")) dados.ativo.put(uuid, jogador.getString("ativo"));
            if (jogador.contains("coroa")) dados.coroa.put(uuid, jogador.getString("coroa"));
            Uso uso = new Uso();
            // Até o pack 2.1.0 o tempo não era guardado: conta de agora.
            if (jogador.contains("desde")) uso.desde = jogador.getLong("desde");
            else dados.setDirty();
            CompoundTag tempo = jogador.getCompound("uso"), escolhida = jogador.getCompound("inscricao"), avisado = jogador.getCompound("avisado");
            for (String id : tempo.getAllKeys()) uso.tempo.put(id, tempo.getLong(id));
            for (String id : escolhida.getAllKeys()) uso.escolhida.put(id, escolhida.getInt(id));
            for (String id : avisado.getAllKeys()) uso.avisado.put(id, avisado.getInt(id));
            dados.usos.put(uuid, uso);
            if (jogador.contains("feitas")) dados.feitas.put(uuid, new LongOpenHashSet(jogador.getLongArray("feitas")));
        }
        return dados;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registros) {
        CompoundTag jogadores = new CompoundTag();
        titulos.forEach((uuid, conquistados) -> {
            CompoundTag jogador = new CompoundTag();
            ListTag lista = new ListTag();
            for (String id : conquistados) lista.add(StringTag.valueOf(id));
            jogador.put("titulos", lista);
            String emUso = ativo.get(uuid);
            if (emUso != null) jogador.putString("ativo", emUso);
            String mostrada = coroa.get(uuid);
            if (mostrada != null) jogador.putString("coroa", mostrada);
            Uso uso = uso(uuid);
            CompoundTag tempo = new CompoundTag(), escolhida = new CompoundTag(), avisado = new CompoundTag();
            uso.tempo.forEach(tempo::putLong);
            uso.escolhida.forEach(escolhida::putInt);
            uso.avisado.forEach(avisado::putInt);
            jogador.putLong("desde", uso.desde);
            jogador.put("uso", tempo);
            jogador.put("inscricao", escolhida);
            jogador.put("avisado", avisado);
            LongSet tarefas = feitas.get(uuid);
            if (tarefas != null) jogador.putLongArray("feitas", tarefas.toLongArray());
            jogadores.put(uuid.toString(), jogador);
        });
        tag.put("jogadores", jogadores);
        tag.putLong("individual", corte);
        return tag;
    }

    long corte() {
        if (corte == 0) {
            corte = System.currentTimeMillis();
            setDirty();
        }
        return corte;
    }

    private Uso uso(UUID uuid) {
        return usos.computeIfAbsent(uuid, k -> new Uso());
    }

    /** Quantos títulos o jogador conquistou (o ranking usa). */
    public int quantos(UUID uuid) {
        return (int) titulos.getOrDefault(uuid, Set.of()).stream().filter(id -> Titulo.porId(id) != null).count();
    }

    /** O título em uso, ou {@code null} se o jogador ainda não passou pelo mod ou o título deixou de existir. */
    public Titulo emUso(UUID uuid) {
        return Titulo.porId(ativo.get(uuid));
    }

    /** Troca o título em uso. O tempo do anterior fica guardado: voltar a ele continua de onde parou. */
    void usar(UUID uuid, Titulo t) {
        String antes = ativo.put(uuid, t.id);
        if (t.id.equals(antes)) return;
        Uso uso = uso(uuid);
        long agora = System.currentTimeMillis();
        if (antes != null) uso.tempo.merge(antes, Math.max(0, agora - uso.desde), Long::sum);
        uso.desde = agora;
        setDirty();
    }

    /** Há quanto tempo o jogador usa o título, somando todas as vezes (ms). */
    long tempo(UUID uuid, Titulo t) {
        Uso uso = uso(uuid);
        long agora = t.id.equals(ativo.get(uuid)) ? Math.max(0, System.currentTimeMillis() - uso.desde) : 0;
        return uso.tempo.getOrDefault(t.id, 0L) + agora;
    }

    /** Põe o tempo de uso de um título (comando de op). */
    void porTempo(UUID uuid, Titulo t, long ms) {
        Uso uso = uso(uuid);
        uso.tempo.put(t.id, Math.max(0, ms));
        if (t.id.equals(ativo.get(uuid))) uso.desde = System.currentTimeMillis();
        uso.avisado.put(t.id, Math.min(uso.avisado.getOrDefault(t.id, 1), Campeao.nivel(ms)));
        setDirty();
    }

    /** Até que inscrição o tempo de uso já abriu: 1, 2 ou 3. */
    int nivel(UUID uuid, Titulo t) {
        return Campeao.nivel(tempo(uuid, t));
    }

    /** O nível que acabou de abrir no título em uso, ou 0. Cada um só aparece uma vez. */
    int evoluiu(UUID uuid, Titulo t) {
        int nivel = nivel(uuid, t);
        Integer antes = uso(uuid).avisado.get(t.id);
        if (nivel <= (antes == null ? 1 : antes)) return 0;
        uso(uuid).avisado.put(t.id, nivel);
        setDirty();
        return nivel;
    }

    /** A inscrição à mostra entre as {@code abertas}: a que o jogador escolheu ou, sem escolha, a mais nova. */
    int mostrada(UUID uuid, String chave, int abertas) {
        return Math.min(uso(uuid).escolhida.getOrDefault(chave, abertas), abertas);
    }

    /** Escolher a mais nova é voltar ao automático: a próxima também entra sozinha. */
    void escolher(UUID uuid, String chave, int nivel, int abertas) {
        if (nivel >= abertas) uso(uuid).escolhida.remove(chave);
        else uso(uuid).escolhida.put(chave, nivel);
        setDirty();
    }

    /** A inscrição do título em uso, ou {@code null}. */
    public Inscricao inscricao(UUID uuid) {
        Titulo t = emUso(uuid);
        return t == null ? null : new Inscricao(t, mostrada(uuid, t.id, nivel(uuid, t)));
    }

    /**
     * O título de campeão à mostra, ou {@code null}. A escolha fica guardada quando a pessoa perde o topo: se voltar a
     * ele, o título volta sozinho.
     */
    public Campeao campeao(MinecraftServer server, UUID uuid) {
        String placar = coroa.get(uuid);
        if (placar == null || placar.isEmpty()) return null;
        for (Campeao c : Ranking.coroas(server, uuid)) if (c.categoria().id.equals(placar)) return c.com(mostrada(uuid, c.chave(), c.nivel()));
        return null;
    }
}
