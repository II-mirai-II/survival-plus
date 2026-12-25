package net.mirai.medidor;

import com.sun.jna.Memory;
import com.sun.jna.Pointer;
import com.sun.jna.ptr.IntByReference;
import com.sun.jna.ptr.PointerByReference;

/**
 * Uso de uma placa NVIDIA pelo próprio driver ({@code nvml.dll}, que vem com ele), o mesmo número do nvidia-smi. O
 * Windows só conta o tempo em que cada motor trabalha e marca uns 70% com a placa já no limite.
 */
final class UsoNvidia {
    interface Nvml extends com.sun.jna.Library {
        int nvmlInit_v2();
        int nvmlDeviceGetHandleByPciBusId_v2(String endereco, PointerByReference placa);
        int nvmlDeviceGetSamples(Pointer placa, int tipo, long desde, IntByReference tipoDoValor, IntByReference quantas, Pointer amostras);
    }

    /** NVML_GPU_UTILIZATION_SAMPLES; cada amostra são 16 bytes: o momento e o valor. */
    private static final int USO = 1, TAM_AMOSTRA = 16, AMOSTRAS_MAX = 512;

    private final Nvml nvml;
    private final Pointer placa;
    private final Memory amostras = new Memory((long) TAM_AMOSTRA * AMOSTRAS_MAX);
    private final IntByReference tipo = new IntByReference(), quantas = new IntByReference();
    private long visto;

    private UsoNvidia(Nvml nvml, Pointer placa) { this.nvml = nvml; this.placa = placa; }

    /** null se a placa não for NVIDIA ou se o driver não responder. */
    static UsoNvidia abre(int barramento, int dispositivo) {
        try {
            Nvml nvml = com.sun.jna.Native.load("nvml", Nvml.class);
            PointerByReference placa = new PointerByReference();
            if (nvml.nvmlInit_v2() != 0
                || nvml.nvmlDeviceGetHandleByPciBusId_v2(String.format("0000:%02x:%02x.0", barramento, dispositivo), placa) != 0) return null;
            UsoNvidia uso = new UsoNvidia(nvml, placa.getValue());
            return uso.ler() == null ? null : uso;
        } catch (RuntimeException | LinkageError e) {
            return null;
        }
    }

    /** Média desde a última leitura, de 0 a 100; null se não houver amostra nova. */
    Integer ler() {
        quantas.setValue(AMOSTRAS_MAX);
        if (nvml.nvmlDeviceGetSamples(placa, USO, visto, tipo, quantas, amostras) != 0) return null;
        int n = Math.min(quantas.getValue(), AMOSTRAS_MAX), lidas = 0;
        long soma = 0, ultimo = visto;
        for (int i = 0; i < n; i++) {
            long quando = amostras.getLong((long) i * TAM_AMOSTRA);
            int valor = amostras.getInt((long) i * TAM_AMOSTRA + 8);
            if (quando <= visto || valor < 0 || valor > 100) continue;
            soma += valor; lidas++;
            ultimo = Math.max(ultimo, quando);
        }
        visto = ultimo;
        return lidas == 0 ? null : Math.round((float) soma / lidas);
    }
}
