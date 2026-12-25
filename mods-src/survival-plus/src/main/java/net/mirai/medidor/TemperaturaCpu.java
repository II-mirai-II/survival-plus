package net.mirai.medidor;

import com.sun.jna.Native;
import com.sun.jna.Pointer;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Temperatura do processador. O Windows não a informa a um programa comum: ler o sensor exige um driver próprio e
 * administrador, e os antivírus barram esses drivers. Por isso o medidor só a mostra quando um programa que já tem
 * esse driver está aberto e a publica: MSI Afterburner, HWiNFO (com "Shared Memory Support") ou Core Temp.
 */
final class TemperaturaCpu {
    interface Kernel32 extends com.sun.jna.Library {
        Pointer OpenFileMappingA(int acesso, boolean herda, String nome);
        Pointer MapViewOfFile(Pointer mapa, int acesso, int alto, int baixo, long bytes);
        boolean UnmapViewOfFile(Pointer vista);
        boolean CloseHandle(Pointer handle);
    }

    private interface Leitor { Integer ler(Pointer memoria); }

    private static final int LEITURA = 4;
    private final Kernel32 kernel = Native.load("kernel32", Kernel32.class);

    /** Em graus Celsius; null quando nenhum dos programas está aberto. */
    Integer ler() {
        Integer t = de("MAHMSharedMemory", TemperaturaCpu::afterburner);
        if (t == null) t = de("Global\\HWiNFO_SENS_SM2", TemperaturaCpu::hwinfo);
        if (t == null) t = de("CoreTempMappingObjectEx", TemperaturaCpu::coreTemp);
        if (t == null) t = de("CoreTempMappingObject", TemperaturaCpu::coreTemp);
        return t;
    }

    private Integer de(String nome, Leitor leitor) {
        Pointer mapa = kernel.OpenFileMappingA(LEITURA, false, nome);
        if (mapa == null) return null;
        try {
            Pointer vista = kernel.MapViewOfFile(mapa, LEITURA, 0, 0, 0);
            if (vista == null) return null;
            try { return leitor.ler(vista); } finally { kernel.UnmapViewOfFile(vista); }
        } finally {
            kernel.CloseHandle(mapa);
        }
    }

    private static Integer valida(double graus) {
        return graus > 0 && graus < 130 ? (int) Math.round(graus) : null;
    }

    private static String texto(Pointer p, long onde, int tamanho) {
        byte[] b = p.getByteArray(onde, tamanho);
        int fim = 0;
        while (fim < b.length && b[fim] != 0) fim++;
        return new String(b, 0, fim, StandardCharsets.ISO_8859_1);
    }

    /** MAHM_SHARED_MEMORY: cabeçalho e uma lista de medidas; cada uma tem cinco textos de 260 bytes e o valor. */
    static Integer afterburner(Pointer p) {
        if (p.getInt(0) != 0x4D41484D) return null; // 'MAHM' (vira 0xDEAD quando o programa fecha)
        int cabecalho = p.getInt(8), quantas = p.getInt(12), tamanho = p.getInt(16);
        if (quantas < 0 || quantas > 1024 || tamanho < 1304 || cabecalho < 20) return null;
        for (int i = 0; i < quantas; i++) {
            long base = cabecalho + (long) i * tamanho;
            if (texto(p, base, 260).equals("CPU temperature")) return valida(p.getFloat(base + 1300));
        }
        return null;
    }

    /** HWiNFO_SENSORS_SHARED_MEM2: a lista de leituras; tipo 1 é temperatura. */
    static Integer hwinfo(Pointer p) {
        if (p.getInt(0) != 0x53695748) return null; // 'HWiS'
        int onde = p.getInt(32), tamanho = p.getInt(36), quantas = p.getInt(40);
        if (quantas < 0 || quantas > 8192 || tamanho < 292 || onde <= 0) return null;
        Integer reserva = null;
        for (int i = 0; i < quantas; i++) {
            long base = onde + (long) i * tamanho;
            if (p.getInt(base) != 1) continue;
            String nome = texto(p, base + 12, 128).toLowerCase(Locale.ROOT);
            if (nome.startsWith("cpu (tctl/tdie)") || nome.equals("cpu package")) return valida(p.getDouble(base + 284));
            if (reserva == null && nome.startsWith("cpu") && !nome.contains("gpu")) reserva = valida(p.getDouble(base + 284));
        }
        return reserva;
    }

    /** CORE_TEMP_SHARED_DATA(_EX): a temperatura de cada núcleo; vale a maior. */
    static Integer coreTemp(Pointer p) {
        int nucleos = p.getInt(1536) * Math.max(1, p.getInt(1540));
        if (nucleos <= 0 || nucleos > 256) return null;
        boolean fahrenheit = p.getByte(2684) != 0, ateOLimite = p.getByte(2685) != 0;
        double maior = 0;
        for (int i = 0; i < nucleos; i++) {
            double t = p.getFloat(1544 + 4L * i);
            if (ateOLimite) t = p.getInt(1024) - t;
            maior = Math.max(maior, t);
        }
        return valida(fahrenheit ? (maior - 32) / 1.8 : maior);
    }
}
