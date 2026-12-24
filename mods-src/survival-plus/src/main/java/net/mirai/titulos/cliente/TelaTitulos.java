package net.mirai.titulos.cliente;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import net.minecraft.ChatFormatting;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.Tooltip;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.CommonComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.protocol.game.ServerboundClientCommandPacket;
import net.mirai.ranking.Campeao;
import net.mirai.ranking.cliente.Brilho;
import net.mirai.titulos.EstadoCliente;
import net.mirai.titulos.Rede;
import net.mirai.titulos.Titulo;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * Todos os títulos numa grade. Os conquistados aparecem na cor deles e trocam com um clique; os que faltam ficam em
 * cinza, com o caminho para conquistar no balão do mouse. Quem lidera algum placar do ranking vê antes os títulos de
 * campeão, que são só exibição: o título escolhido embaixo continua dando o efeito.
 */
final class TelaTitulos extends Screen {
    private static final int LARGURA = 124;
    private static final int ALTURA = 20;
    private static final int ESPACO = 4;
    private static final int TOPO = 46;
    private static final int RODAPE = 32;

    private int pagina;
    private int horas = -1;
    private final Map<Button, Campeao> coroas = new LinkedHashMap<>();

    TelaTitulos() {
        super(Component.translatable("titulos.tela.titulo"));
    }

    void refazer() {
        rebuildWidgets();
    }

    @Override
    protected void init() {
        if (horas < 0) minecraft.getConnection().send(new ServerboundClientCommandPacket(ServerboundClientCommandPacket.Action.REQUEST_STATS));
        horas = Progresso.horasJogadas();
        Titulo[] todos = Titulo.values();
        int colunas = Math.max(1, Math.min(3, (width - 20 + ESPACO) / (LARGURA + ESPACO)));
        List<Campeao> minhas = EstadoCliente.coroas.stream().map(Campeao::ler).filter(Objects::nonNull).toList();
        int linhasDeCoroas = (minhas.size() + colunas - 1) / colunas;
        int topo = TOPO + (minhas.isEmpty() ? 0 : linhasDeCoroas * (ALTURA + ESPACO) + ESPACO);
        int linhas = Math.max(1, (height - topo - RODAPE + ESPACO) / (ALTURA + ESPACO));
        int porPagina = colunas * linhas;
        int paginas = (todos.length + porPagina - 1) / porPagina;
        pagina = Math.min(pagina, paginas - 1);

        int esquerda = (width - (colunas * (LARGURA + ESPACO) - ESPACO)) / 2;
        coroas.clear();
        for (int i = 0; i < minhas.size(); i++) {
            Campeao c = minhas.get(i);
            boolean aMostra = c.categoria().id.equals(EstadoCliente.coroa);
            Button botao = Button.builder(rotulo(c), b -> PacketDistributor.sendToServer(
                            new Rede.Escolher(aMostra ? "topo" : Campeao.PREFIXO + c.categoria().id)))
                    .bounds(esquerda + (i % colunas) * (LARGURA + ESPACO), TOPO + (i / colunas) * (ALTURA + ESPACO), LARGURA, ALTURA)
                    .tooltip(Tooltip.create(balao(c, aMostra)))
                    .build();
            coroas.put(botao, c);
            addRenderableWidget(botao);
        }
        List<String> meus = EstadoCliente.meus;
        int inicio = pagina * porPagina;
        for (int i = inicio; i < Math.min(todos.length, inicio + porPagina); i++) {
            Titulo t = todos[i];
            int pos = i - inicio;
            int x = esquerda + (pos % colunas) * (LARGURA + ESPACO);
            int y = topo + (pos / colunas) * (ALTURA + ESPACO);
            boolean tem = meus.contains(t.id);
            boolean emUso = t.id.equals(EstadoCliente.ativo);
            Button botao = Button.builder(rotulo(t, tem, emUso), b -> escolher(t))
                    .bounds(x, y, LARGURA, ALTURA)
                    .tooltip(Tooltip.create(balao(t, tem, emUso)))
                    .build();
            botao.active = tem && !emUso;
            addRenderableWidget(botao);
        }

        int yRodape = height - RODAPE + 6;
        if (paginas > 1) {
            Button anterior = Button.builder(Component.literal("<"), b -> mudarPagina(-1)).bounds(width / 2 - 104, yRodape, 20, 20).build();
            anterior.active = pagina > 0;
            addRenderableWidget(anterior);
            Button proxima = Button.builder(Component.literal(">"), b -> mudarPagina(1)).bounds(width / 2 + 84, yRodape, 20, 20).build();
            proxima.active = pagina < paginas - 1;
            addRenderableWidget(proxima);
        }
        addRenderableWidget(Button.builder(CommonComponents.GUI_DONE, b -> onClose()).bounds(width / 2 - 75, yRodape, 150, 20).build());
    }

    /** As horas do Veterano vêm do servidor logo depois de a tela abrir. */
    @Override
    public void tick() {
        if (horas != Progresso.horasJogadas()) rebuildWidgets();
    }

    private void mudarPagina(int passo) {
        pagina += passo;
        rebuildWidgets();
    }

    private static Component rotulo(Titulo t, boolean tem, boolean emUso) {
        if (emUso) return Component.literal("» ").append(t.nome()).append(" «");
        return tem ? t.nome() : Component.translatable("titulos.titulo." + t.id).withStyle(ChatFormatting.DARK_GRAY);
    }

    private static Component balao(Titulo t, boolean tem, boolean emUso) {
        MutableComponent texto = Component.empty().append(t.nome().withStyle(ChatFormatting.BOLD)).append("\n")
                .append(t.descricaoEfeito().withStyle(ChatFormatting.GREEN)).append("\n")
                .append(Component.translatable(tem ? "titulos.tela.conquistado" : "titulos.tela.como", Progresso.comoConquistar(t))
                        .withStyle(ChatFormatting.GRAY));
        Component falta = tem ? null : Progresso.falta(t);
        if (falta != null) texto.append("\n").append(falta);
        if (emUso) texto.append("\n").append(Component.translatable("titulos.tela.em_uso").withStyle(ChatFormatting.YELLOW));
        else if (tem) texto.append("\n").append(Component.translatable("titulos.tela.clique").withStyle(ChatFormatting.YELLOW));
        return texto;
    }

    private static Component rotulo(Campeao c) {
        Component nome = Brilho.texto(c);
        return c.categoria().id.equals(EstadoCliente.coroa) ? Component.literal("» ").append(nome).append(" «") : nome;
    }

    private static Component balao(Campeao c, boolean aMostra) {
        return Component.empty().append(c.texto().withStyle(ChatFormatting.BOLD)).append("\n")
                .append(Component.translatable("ranking.campeao.origem", c.categoria().nome()).withStyle(ChatFormatting.GRAY)).append("\n")
                .append(c.niveis()).append("\n")
                .append(Component.translatable("ranking.campeao.sem_efeito").withStyle(ChatFormatting.GRAY)).append("\n")
                .append(Component.translatable(aMostra ? "titulos.tela.coroa.tirar" : "titulos.tela.coroa.mostrar").withStyle(ChatFormatting.YELLOW));
    }

    private void escolher(Titulo t) {
        PacketDistributor.sendToServer(new Rede.Escolher(t.id));
    }

    @Override
    public void render(GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
        coroas.forEach((botao, c) -> botao.setMessage(rotulo(c)));
        super.render(graphics, mouseX, mouseY, partialTick);
        graphics.drawCenteredString(font, title, width / 2, 10, 0xFFFFFF);
        int total = Titulo.values().length;
        long tenho = EstadoCliente.meus.stream().filter(id -> Titulo.porId(id) != null).count();
        Titulo ativo = Titulo.porId(EstadoCliente.ativo);
        Component linha = Component.translatable("titulos.tela.contagem", tenho, total);
        if (ativo != null) {
            linha = Component.empty().append(linha).append(" · ")
                    .append(Component.translatable("titulos.tela.ativo", ativo.nome(), ativo.descricaoEfeito()));
        }
        graphics.drawCenteredString(font, linha, width / 2, 24, 0xAAAAAA);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
