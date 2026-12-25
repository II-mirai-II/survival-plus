package net.mirai.medidor;

import com.sun.jna.Memory;
import com.sun.jna.Pointer;
import java.util.Locale;

/**
 * Uso e temperatura da placa de vídeo pelo próprio Windows (a mesma fonte do Gerenciador de Tarefas). Vale para
 * NVIDIA, AMD e Intel, sem administrador e sem programa a mais. Numa NVIDIA, o uso vem do driver ({@link UsoNvidia}),
 * que é mais fiel.
 *
 * As estruturas são as do {@code d3dkmthk.h} do Windows em 64 bits, lidas por posição: D3DKMT_QUERYSTATISTICS tem 776
 * bytes de resultado a partir do 24, e o motor pedido fica logo depois, no 800.
 */
final class Placa implements AutoCloseable {
    interface Gdi32 extends com.sun.jna.Library {
        int D3DKMTEnumAdapters2(Pointer lista);
        int D3DKMTQueryAdapterInfo(Pointer consulta);
        int D3DKMTQueryStatistics(Pointer consulta);
        int D3DKMTCloseAdapter(Pointer handle);
    }

    private static final int TAM_ADAPTADOR = 20, ENDERECO = 6, NOME = 8, DESEMPENHO = 62;
    private static final int ESTAT_ADAPTADOR = 0, ESTAT_MOTOR = 5, MOTORES_MAX = 64;

    private final Gdi32 gdi = com.sun.jna.Native.load("gdi32", Gdi32.class);
    private final Memory estat = new Memory(1024), perf = new Memory(64), consulta = new Memory(24);
    private final int handle, luidBaixo, luidAlto, motores;
    final String nome;
    private final long[] antes;
    private long quando;
    private UsoNvidia nvidia;
    private Integer ultimoUso;

    private Placa(int handle, int luidBaixo, int luidAlto, String nome, int motores) {
        this.handle = handle; this.luidBaixo = luidBaixo; this.luidAlto = luidAlto; this.nome = nome; this.motores = motores;
        this.antes = new long[motores];
    }

    /** A placa que está desenhando o jogo ({@code renderizador} é o nome que o OpenGL dá); null se o Windows não disser. */
    static Placa doJogo(String renderizador) {
        Gdi32 gdi = com.sun.jna.Native.load("gdi32", Gdi32.class);
        Memory lista = new Memory(16);
        lista.clear();
        if (gdi.D3DKMTEnumAdapters2(lista) != 0) return null;
        int quantos = lista.getInt(0);
        if (quantos <= 0 || quantos > 64) return null;
        Memory adaptadores = new Memory((long) TAM_ADAPTADOR * quantos);
        adaptadores.clear();
        lista.setPointer(8, adaptadores);
        if (gdi.D3DKMTEnumAdapters2(lista) != 0) return null;
        quantos = Math.min(quantos, lista.getInt(0));

        Placa melhor = null;
        int nota = -1;
        for (int i = 0; i < quantos; i++) {
            long base = (long) i * TAM_ADAPTADOR;
            int handle = adaptadores.getInt(base), baixo = adaptadores.getInt(base + 4), alto = adaptadores.getInt(base + 8);
            Placa placa = null;
            int valor = -1;
            try {
                String nome = nome(gdi, handle);
                int motores = motores(gdi, baixo, alto);
                if (!nome.isEmpty() && motores > 0) {
                    placa = new Placa(handle, baixo, alto, nome, motores);
                    // Mesmo nome do OpenGL; senão, a primeira que informa a temperatura; senão, a primeira.
                    valor = simples(renderizador).contains(simples(nome)) ? 2 : placa.temperatura() != null ? 1 : 0;
                }
            } catch (RuntimeException e) {
                placa = null;
            }
            if (placa != null && valor > nota) {
                if (melhor != null) melhor.close();
                melhor = placa;
                nota = valor;
            } else fecha(gdi, handle);
        }
        if (melhor != null && simples(melhor.nome).contains("nvidia")) melhor.nvidia = nvidia(gdi, melhor.handle);
        return melhor;
    }

    private static UsoNvidia nvidia(Gdi32 gdi, int handle) {
        Memory dados = new Memory(12); // barramento, dispositivo e função
        dados.clear();
        return pergunta(gdi, new Memory(24), handle, ENDERECO, dados) ? UsoNvidia.abre(dados.getInt(0), dados.getInt(4)) : null;
    }

    boolean usaDriver() { return nvidia != null; }

    private static String simples(String nome) {
        return nome.toLowerCase(Locale.ROOT).replaceAll("\\((r|tm)\\)", "").replaceAll("[^a-z0-9]", "");
    }

    private static String nome(Gdi32 gdi, int handle) {
        Memory dados = new Memory(2080);
        dados.clear();
        return pergunta(gdi, new Memory(24), handle, NOME, dados) ? dados.getWideString(0) : "";
    }

    private static boolean pergunta(Gdi32 gdi, Memory consulta, int handle, int tipo, Memory dados) {
        consulta.clear();
        consulta.setInt(0, handle);
        consulta.setInt(4, tipo);
        consulta.setPointer(8, dados);
        consulta.setInt(16, (int) dados.size());
        return gdi.D3DKMTQueryAdapterInfo(consulta) == 0;
    }

    private static int motores(Gdi32 gdi, int baixo, int alto) {
        Memory m = new Memory(1024);
        m.clear();
        m.setInt(0, ESTAT_ADAPTADOR);
        m.setInt(4, baixo);
        m.setInt(8, alto);
        if (gdi.D3DKMTQueryStatistics(m) != 0) return 0;
        int n = m.getInt(28);
        return n > 0 && n <= MOTORES_MAX ? n : 0;
    }

    /** De 0 a 100, desde a última leitura; null enquanto não houver o que comparar. */
    Integer uso() {
        if (nvidia == null) return usoPeloWindows();
        Integer agora = nvidia.ler();
        if (agora != null) ultimoUso = agora; // sem amostra nova, vale a anterior
        return ultimoUso;
    }

    /** Porcentagem do motor mais ocupado. */
    private Integer usoPeloWindows() {
        long agora = System.nanoTime();
        double passou = (agora - quando) / 100.0; // o Windows conta em unidades de 100 ns
        boolean primeira = quando == 0;
        double maior = 0;
        for (int i = 0; i < motores; i++) {
            estat.clear();
            estat.setInt(0, ESTAT_MOTOR);
            estat.setInt(4, luidBaixo);
            estat.setInt(8, luidAlto);
            estat.setInt(800, i);
            if (gdi.D3DKMTQueryStatistics(estat) != 0) continue;
            long total = estat.getLong(24);
            if (!primeira) maior = Math.max(maior, (total - antes[i]) / passou);
            antes[i] = total;
        }
        quando = agora;
        return primeira ? null : (int) Math.round(Math.min(1, maior) * 100);
    }

    /** Em graus Celsius; null se o driver não informar. */
    Integer temperatura() {
        perf.clear();
        if (!pergunta(gdi, consulta, handle, DESEMPENHO, perf)) return null;
        int decimos = perf.getInt(56);
        return decimos > 0 && decimos < 1500 ? Math.round(decimos / 10f) : null;
    }

    @Override public void close() { fecha(gdi, handle); }

    private static void fecha(Gdi32 gdi, int handle) {
        Memory m = new Memory(4);
        m.setInt(0, handle);
        gdi.D3DKMTCloseAdapter(m);
    }
}
