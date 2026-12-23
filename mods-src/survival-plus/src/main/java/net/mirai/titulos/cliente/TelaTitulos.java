package net.mirai.titulos.cliente;

import java.util.List;
import net.minecraft.ChatFormatting;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.Tooltip;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.CommonComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.mirai.titulos.EstadoCliente;
import net.mirai.titulos.Rede;
import net.mirai.titulos.Titulo;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * Todos os títulos numa grade. Os conquistados aparecem na cor deles e trocam com um clique; os que faltam ficam em
 * cinza, com o caminho para conquistar no balão do mouse.
 */
final class TelaTitulos extends Screen {
    private static final int LARGURA = 124;
    private static final int ALTURA = 20;
    private static final int ESPACO = 4;
    private static final int TOPO = 46;
    private static final int RODAPE = 32;

    private int pagina;

    TelaTitulos() {
        super(Component.translatable("titulos.tela.titulo"));
    }

    void refazer() {
        rebuildWidgets();
    }

    @Override
    protected void init() {
        Titulo[] todos = Titulo.values();
        int colunas = Math.max(1, Math.min(3, (width - 20 + ESPACO) / (LARGURA + ESPACO)));
        int linhas = Math.max(1, (height - TOPO - RODAPE + ESPACO) / (ALTURA + ESPACO));
        int porPagina = colunas * linhas;
        int paginas = (todos.length + porPagina - 1) / porPagina;
        pagina = Math.min(pagina, paginas - 1);

        int esquerda = (width - (colunas * (LARGURA + ESPACO) - ESPACO)) / 2;
        List<String> meus = EstadoCliente.meus;
        int inicio = pagina * porPagina;
        for (int i = inicio; i < Math.min(todos.length, inicio + porPagina); i++) {
            Titulo t = todos[i];
            int pos = i - inicio;
            int x = esquerda + (pos % colunas) * (LARGURA + ESPACO);
            int y = TOPO + (pos / colunas) * (ALTURA + ESPACO);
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
                .append(Component.translatable(tem ? "titulos.tela.conquistado" : "titulos.tela.como", t.descricaoOrigem())
                        .withStyle(ChatFormatting.GRAY));
        if (emUso) texto.append("\n").append(Component.translatable("titulos.tela.em_uso").withStyle(ChatFormatting.YELLOW));
        else if (tem) texto.append("\n").append(Component.translatable("titulos.tela.clique").withStyle(ChatFormatting.YELLOW));
        return texto;
    }

    private void escolher(Titulo t) {
        PacketDistributor.sendToServer(new Rede.Escolher(t.id));
    }

    @Override
    public void render(GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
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
