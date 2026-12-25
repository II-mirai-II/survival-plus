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
import net.mirai.titulos.Inscricao;
import net.mirai.titulos.Rede;
import net.mirai.titulos.Titulo;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * Todos os títulos numa grade. Os conquistados aparecem na cor deles e trocam com um clique; os que faltam ficam em
 * cinza, com o caminho para conquistar no balão do mouse. Quem lidera algum placar do ranking vê antes os títulos de
 * campeão, que são só exibição: o título escolhido embaixo continua dando o efeito.
 *
 * <p>No alto ficam as três inscrições do título que aparece abaixo do nick: um clique escolhe qual delas mostrar.
 */
final class TelaTitulos extends Screen {
    private static final int LARGURA = 136;
    private static final int ALTURA = 20;
    private static final int ESPACO = 4;
    private static final int Y_INSCRICOES = 48;
    private static final int TOPO = Y_INSCRICOES + ALTURA + 8;
    private static final int RODAPE = 32;

    private int pagina;
    private int horas = -1;
    private final Map<Button, Campeao> coroas = new LinkedHashMap<>();
    /** Os botões de títulos do jogador, para marcar embaixo quantas inscrições já abriram. */
    private final Map<Button, Rede.Meu> abertas = new LinkedHashMap<>();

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
        coroas.clear();
        abertas.clear();
        inscricoes();
        List<Campeao> minhas = EstadoCliente.coroas.stream().map(c -> Campeao.ler(c.id())).filter(Objects::nonNull).toList();
        int linhasDeCoroas = (minhas.size() + colunas - 1) / colunas;
        int topo = TOPO + (minhas.isEmpty() ? 0 : linhasDeCoroas * (ALTURA + ESPACO) + ESPACO);
        int linhas = Math.max(1, (height - topo - RODAPE + ESPACO) / (ALTURA + ESPACO));
        int porPagina = colunas * linhas;
        int paginas = (todos.length + porPagina - 1) / porPagina;
        pagina = Math.min(pagina, paginas - 1);

        int esquerda = (width - (colunas * (LARGURA + ESPACO) - ESPACO)) / 2;
        for (int i = 0; i < minhas.size(); i++) {
            Campeao c = minhas.get(i).com(mostrada(minhas.get(i)));
            boolean aMostra = c.categoria().id.equals(EstadoCliente.coroa);
            int aberto = minhas.get(i).nivel();
            Button botao = Button.builder(rotulo(c, aMostra), b -> PacketDistributor.sendToServer(
                            new Rede.Escolher(aMostra ? "topo" : c.chave())))
                    .bounds(esquerda + (i % colunas) * (LARGURA + ESPACO), TOPO + (i / colunas) * (ALTURA + ESPACO), LARGURA, ALTURA)
                    .tooltip(Tooltip.create(balao(c, aberto, aMostra)))
                    .build();
            coroas.put(botao, c);
            addRenderableWidget(botao);
        }
        int inicio = pagina * porPagina;
        for (int i = inicio; i < Math.min(todos.length, inicio + porPagina); i++) {
            Titulo t = todos[i];
            int pos = i - inicio;
            int x = esquerda + (pos % colunas) * (LARGURA + ESPACO);
            int y = topo + (pos / colunas) * (ALTURA + ESPACO);
            Rede.Meu meu = EstadoCliente.meu(t.id);
            boolean emUso = t.id.equals(EstadoCliente.ativo);
            Button botao = Button.builder(rotulo(t, meu, emUso), b -> escolher(t.id))
                    .bounds(x, y, LARGURA, ALTURA)
                    .tooltip(Tooltip.create(balao(t, meu, emUso)))
                    .build();
            botao.active = meu != null && !emUso;
            if (meu != null) abertas.put(botao, meu);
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

    /** As três inscrições do que está à mostra: o título de campeão ou, sem ele, o título em uso. */
    private void inscricoes() {
        Rede.Coroa coroa = coroaAMostra();
        Rede.Meu meu = coroa == null ? EstadoCliente.meu(EstadoCliente.ativo) : null;
        Titulo t = meu == null ? null : Titulo.porId(meu.id());
        if (coroa == null && t == null) return;
        int largura = Math.min(LARGURA, (width - 20 - 2 * ESPACO) / 3);
        int esquerda = (width - (3 * largura + 2 * ESPACO)) / 2;
        Campeao campeao = coroa == null ? null : Campeao.ler(coroa.id());
        int aberto = coroa == null ? meu.nivel() : campeao.nivel(), mostrada = coroa == null ? meu.mostrada() : coroa.mostrada();
        for (int n = 1; n <= Campeao.NIVEIS; n++) {
            boolean abriu = n <= aberto, escolhida = n == mostrada;
            Campeao c = coroa == null ? null : campeao.com(n);
            Inscricao i = coroa == null ? new Inscricao(t, n) : null;
            Component rotulo = !abriu ? (c != null ? c.nome() : Component.translatable("titulos.titulo." + i.id())).withStyle(ChatFormatting.DARK_GRAY)
                    : marcado(c != null ? c.texto() : i.nome(), escolhida);
            MutableComponent balao = Component.empty().append((c != null ? c.texto() : i.texto()).withStyle(ChatFormatting.BOLD)).append("\n");
            if (!abriu) balao.append(Component.translatable(c != null ? "titulos.tela.inscricao.topo" : "titulos.tela.inscricao.falta", Inscricao.dias(n),
                    c != null ? "" : Inscricao.emDias(EstadoCliente.uso(meu))).withStyle(ChatFormatting.GRAY));
            else balao.append(Component.translatable(!escolhida ? "titulos.tela.coroa.mostrar" : n == Campeao.NIVEIS ? "titulos.tela.inscricao.ultima"
                    : n == aberto ? "titulos.tela.inscricao.nova" : "titulos.tela.inscricao.fixa").withStyle(ChatFormatting.YELLOW));
            String id = c != null ? c.id() : t.id + "." + n;
            Button botao = Button.builder(rotulo, b -> escolher(id))
                    .bounds(esquerda + (n - 1) * (largura + ESPACO), Y_INSCRICOES, largura, ALTURA).tooltip(Tooltip.create(balao)).build();
            botao.active = abriu && !escolhida;
            if (c != null && abriu) coroas.put(botao, c);
            addRenderableWidget(botao);
        }
    }

    private static Rede.Coroa coroaAMostra() {
        for (Rede.Coroa c : EstadoCliente.coroas) if (c.id().startsWith(Campeao.PREFIXO + EstadoCliente.coroa + ".")) return c;
        return null;
    }

    private static int mostrada(Campeao campeao) {
        for (Rede.Coroa c : EstadoCliente.coroas) if (c.id().equals(campeao.id())) return c.mostrada();
        return campeao.nivel();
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

    private static Component marcado(Component nome, boolean escolhido) {
        return escolhido ? Component.literal("» ").append(nome).append(" «") : nome;
    }

    /** Sem as estrelas do nick, que não caberiam: aqui, quem mostra o nível são os pontos embaixo. */
    private static Component rotulo(Titulo t, Rede.Meu meu, boolean emUso) {
        if (meu == null) return Component.translatable("titulos.titulo." + t.id).withStyle(ChatFormatting.DARK_GRAY);
        return marcado(new Inscricao(t, meu.mostrada()).nome(), emUso);
    }

    private static Component balao(Titulo t, Rede.Meu meu, boolean emUso) {
        boolean tem = meu != null;
        MutableComponent texto = Component.empty().append(t.nome().withStyle(ChatFormatting.BOLD)).append("\n")
                .append(t.descricaoEfeito().withStyle(ChatFormatting.GREEN)).append("\n")
                .append(Component.translatable(tem ? "titulos.tela.conquistado" : "titulos.tela.como", Progresso.comoConquistar(t))
                        .withStyle(ChatFormatting.GRAY));
        Component falta = tem ? null : Progresso.falta(t);
        if (falta != null) texto.append("\n").append(falta);
        if (tem) texto.append("\n").append(Component.translatable("titulos.tela.uso", Inscricao.emDias(EstadoCliente.uso(meu))).withStyle(ChatFormatting.AQUA))
                .append("\n").append(Inscricao.lista(t, meu.nivel()));
        if (emUso) texto.append("\n").append(Component.translatable("titulos.tela.em_uso").withStyle(ChatFormatting.YELLOW));
        else if (tem) texto.append("\n").append(Component.translatable("titulos.tela.clique").withStyle(ChatFormatting.YELLOW));
        return texto;
    }

    private static Component rotulo(Campeao c, boolean marcado) {
        return marcado(Brilho.texto(c), marcado);
    }

    private static Component balao(Campeao c, int aberto, boolean aMostra) {
        return Component.empty().append(c.texto().withStyle(ChatFormatting.BOLD)).append("\n")
                .append(Component.translatable("ranking.campeao.origem", c.categoria().nome()).withStyle(ChatFormatting.GRAY)).append("\n")
                .append(c.com(aberto).niveis()).append("\n")
                .append(Component.translatable("ranking.campeao.sem_efeito").withStyle(ChatFormatting.GRAY)).append("\n")
                .append(Component.translatable(aMostra ? "titulos.tela.coroa.tirar" : "titulos.tela.coroa.mostrar").withStyle(ChatFormatting.YELLOW));
    }

    private void escolher(String id) {
        PacketDistributor.sendToServer(new Rede.Escolher(id));
    }

    @Override
    public void render(GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
        // O brilho corre a cada quadro. Na faixa das inscrições, a marca é da escolhida; embaixo, do placar à mostra.
        coroas.forEach((botao, c) -> botao.setMessage(rotulo(c, botao.getY() == Y_INSCRICOES ? !botao.active : c.categoria().id.equals(EstadoCliente.coroa))));
        super.render(graphics, mouseX, mouseY, partialTick);
        abertas.forEach((botao, meu) -> pontos(graphics, botao, meu));
        Component dono = dono();
        if (dono != null) graphics.drawCenteredString(font, dono, width / 2, Y_INSCRICOES - 11, 0xAAAAAA);
        graphics.drawCenteredString(font, title, width / 2, 10, 0xFFFFFF);
        int total = Titulo.values().length;
        long tenho = EstadoCliente.meus.stream().filter(m -> Titulo.porId(m.id()) != null).count();
        Titulo ativo = Titulo.porId(EstadoCliente.ativo);
        Component linha = Component.translatable("titulos.tela.contagem", tenho, total);
        if (ativo != null) {
            linha = Component.empty().append(linha).append(" · ")
                    .append(Component.translatable("titulos.tela.ativo", ativo.nome(), ativo.descricaoEfeito()));
        }
        graphics.drawCenteredString(font, linha, width / 2, 24, 0xAAAAAA);
    }

    /** De quem são as três inscrições do alto. */
    private static Component dono() {
        if (coroaAMostra() != null) {
            Campeao c = Campeao.ler(coroaAMostra().id());
            return Component.translatable("titulos.tela.inscricoes.topo", c.categoria().nome());
        }
        Rede.Meu meu = EstadoCliente.meu(EstadoCliente.ativo);
        Titulo t = meu == null ? null : Titulo.porId(meu.id());
        return t == null ? null : Component.translatable("titulos.tela.inscricoes", t.nome(), Inscricao.emDias(EstadoCliente.uso(meu)));
    }

    /** Três pontos no pé do botão: um aceso para cada inscrição aberta. */
    private static void pontos(GuiGraphics graphics, Button botao, Rede.Meu meu) {
        int x = botao.getX() + botao.getWidth() / 2 - 5, y = botao.getY() + ALTURA - 4;
        for (int n = 0; n < Campeao.NIVEIS; n++) graphics.fill(x + n * 4, y, x + n * 4 + 2, y + 1, n < meu.nivel() ? 0xFFFFD75E : 0x60FFFFFF);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
