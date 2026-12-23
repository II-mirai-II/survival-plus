package net.mirai.ranking.cliente;

import com.mojang.authlib.GameProfile;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import net.minecraft.ChatFormatting;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.AbstractButton;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.PlayerFaceRenderer;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.client.resources.DefaultPlayerSkin;
import net.minecraft.client.resources.PlayerSkin;
import net.minecraft.network.chat.CommonComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.SkullBlockEntity;
import net.mirai.ranking.Campeao;
import net.mirai.ranking.Categoria;
import net.mirai.ranking.Rede;
import net.neoforged.neoforge.network.PacketDistributor;

/** Os placares do servidor: as categorias à esquerda e os dez primeiros à direita. */
final class TelaRanking extends Screen {
    private static final int LARGURA = 340;
    private static final int ALTURA = 190;
    private static final int MENU = 122;
    private static final int LINHA = 12;
    /** A tela aberta pede os números de novo a cada 5 s. */
    private static final int REFRESCO = 100;

    /** Lembrada enquanto o jogo está aberto. */
    private static Categoria escolhida = Categoria.TEMPO;

    private final Map<UUID, PlayerSkin> skins = new HashMap<>();
    private int esquerda;
    private int topo;
    private int ticks;

    TelaRanking() {
        super(Component.translatable("ranking.tela.titulo"));
    }

    @Override
    protected void init() {
        esquerda = (width - LARGURA) / 2;
        topo = Math.max(20, (height - ALTURA - 24) / 2);
        int y = topo + 6;
        int passo = (ALTURA - 12) / Categoria.values().length;
        for (Categoria c : Categoria.values()) {
            addRenderableWidget(new Aba(esquerda + 6, y, MENU - 8, passo - 1, c));
            y += passo;
        }
        addRenderableWidget(Button.builder(CommonComponents.GUI_DONE, b -> onClose())
                .bounds(width / 2 - 60, Math.min(topo + ALTURA + 4, height - 20), 120, 18).build());
        if (ticks == 0) PacketDistributor.sendToServer(new Rede.Pedir());
    }

    @Override
    public void tick() {
        if (++ticks % REFRESCO == 0) PacketDistributor.sendToServer(new Rede.Pedir());
    }

    /** A mesma tecla que abre fecha. */
    @Override
    public boolean keyPressed(int tecla, int codigo, int modificadores) {
        if (Cliente.TECLA.matches(tecla, codigo)) {
            onClose();
            return true;
        }
        return super.keyPressed(tecla, codigo, modificadores);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float parcial) {
        super.renderBackground(g, mouseX, mouseY, parcial);
        g.fill(esquerda, topo, esquerda + LARGURA, topo + ALTURA, 0xD0101018);
        g.renderOutline(esquerda, topo, LARGURA, ALTURA, 0xFF5A4A20);
        g.fill(esquerda + MENU, topo + 1, esquerda + MENU + 1, topo + ALTURA - 1, 0xFF3A3226);
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float parcial) {
        super.render(g, mouseX, mouseY, parcial);
        g.drawCenteredString(font, title, width / 2, topo - 13, 0xFFD25A);

        int x = esquerda + MENU + 9;
        int direita = esquerda + LARGURA - 8;
        g.drawString(font, escolhida.nome().withStyle(ChatFormatting.BOLD), x, topo + 8, 0xFFFFFF);
        Component premio = escolhida.temPremio() ? Component.translatable("ranking.tela.premio", escolhida.premio()) : escolhida.premio();
        g.drawString(font, premio, x, topo + 20, escolhida.temPremio() ? 0x7CD67C : 0x999999);

        Rede.Tabela tabela = null;
        for (Rede.Tabela t : Cliente.tabelas) if (t.categoria().equals(escolhida.id)) tabela = t;
        if (tabela == null || tabela.topo().isEmpty()) {
            Component vazio = Component.translatable(tabela == null ? "ranking.tela.carregando" : "ranking.tela.vazio");
            g.drawCenteredString(font, vazio, (x + direita) / 2, topo + ALTURA / 2, 0x999999);
            return;
        }

        UUID eu = minecraft.player.getUUID();
        // O título de campeão, no nível de quem lidera agora.
        long reinado = Cliente.reinados.getOrDefault(escolhida.id, 0L);
        Component campeao = Brilho.texto(Campeao.de(escolhida, reinado));
        g.drawString(font, campeao, x, topo + 31, 0xFFFFFF);
        g.drawString(font, haQuanto(reinado), x + font.width(campeao) + 5, topo + 31, 0x777777);
        if (mouseX >= x && mouseX < x + font.width(campeao) && mouseY >= topo + 30 && mouseY < topo + 41) {
            setTooltipForNextRenderPass(font.split(Campeao.de(escolhida, reinado).niveis(), 260));
        }

        int y = topo + 46;
        for (int i = 0; i < tabela.topo().size(); i++) {
            Rede.Linha linha = tabela.topo().get(i);
            boolean minha = linha.uuid().equals(eu);
            if (minha) g.fill(x - 3, y - 2, direita + 3, y + LINHA - 3, 0x40FFFFFF);
            int cor = switch (i) {
                case 0 -> 0xFFD25A;
                case 1 -> 0xD5DCE4;
                case 2 -> 0xD9945A;
                default -> 0xAAAAAA;
            };
            String lugar = (i + 1) + "º";
            g.drawString(font, lugar, x + 16 - font.width(lugar), y, cor);
            PlayerFaceRenderer.draw(g, skin(linha), x + 20, y - 1, 9);
            g.drawString(font, linha.nome(), x + 33, y, i == 0 ? cor : 0xFFFFFF);
            String valor = valor(linha.valor());
            g.drawString(font, valor, direita - font.width(valor), y, cor);
            y += LINHA;
        }

        // Quem está fora dos dez primeiros também vê a própria posição.
        Component rodape = tabela.minhaPosicao() == 0
                ? Component.translatable("ranking.tela.sem_posicao")
                : tabela.minhaPosicao() == 1 && escolhida.temPremio()
                        ? Component.translatable("ranking.tela.lidera").withStyle(ChatFormatting.GOLD)
                        : Component.translatable("ranking.tela.posicao", tabela.minhaPosicao(), valor(tabela.meuValor()));
        g.drawString(font, rodape, x, topo + ALTURA - 14, 0xAAAAAA);
    }

    private static Component haQuanto(long ms) {
        long minutos = ms / 60_000;
        if (minutos < 1) return Component.translatable("ranking.tela.ha.agora");
        if (minutos < 120) return Component.translatable("ranking.tela.ha.minutos", minutos);
        return minutos < 2_880 ? Component.translatable("ranking.tela.ha.horas", minutos / 60) : Component.translatable("ranking.tela.ha.dias", minutos / 1_440);
    }

    private static String valor(long v) {
        Locale br = Locale.forLanguageTag("pt-BR");
        return switch (escolhida.formato) {
            case NUMERO -> String.format(br, "%,d", v);
            case TEMPO -> v >= 72_000 ? String.format(br, "%,d h %02d min", v / 72_000, v / 1_200 % 60) : v / 1_200 + " min";
            case DISTANCIA -> v >= 100_000 ? String.format(br, "%,.1f km", v / 100_000.0) : v / 100 + " m";
        };
    }

    /** A skin de quem está online vem da lista do servidor; a dos outros é buscada uma vez, e até chegar vale a padrão. */
    private PlayerSkin skin(Rede.Linha linha) {
        PlayerInfo online = minecraft.getConnection() == null ? null : minecraft.getConnection().getPlayerInfo(linha.uuid());
        if (online != null) return online.getSkin();
        if (!skins.containsKey(linha.uuid())) {
            // A padrão entra antes da busca. Com o perfil e a skin já no cache do jogo, a resposta vem na hora, dentro de
            // buscarSkin: um computeIfAbsent aqui derrubava o jogo na segunda vez que a tela era aberta.
            skins.put(linha.uuid(), DefaultPlayerSkin.get(new GameProfile(linha.uuid(), linha.nome())));
            buscarSkin(linha.uuid());
        }
        return skins.get(linha.uuid());
    }

    private void buscarSkin(UUID uuid) {
        SkullBlockEntity.fetchGameProfile(uuid)
                .thenComposeAsync(perfil -> perfil.map(minecraft.getSkinManager()::getOrLoad)
                        .orElseGet(() -> CompletableFuture.completedFuture(null)), minecraft)
                .thenAcceptAsync(skin -> {
                    if (skin != null) skins.put(uuid, skin);
                }, minecraft);
    }

    /** Uma categoria no menu: ícone e nome. */
    private final class Aba extends AbstractButton {
        private final Categoria categoria;
        private final ItemStack icone;

        Aba(int x, int y, int largura, int altura, Categoria categoria) {
            super(x, y, largura, altura, categoria.nome());
            this.categoria = categoria;
            this.icone = new ItemStack(categoria.icone);
        }

        @Override
        public void onPress() {
            escolhida = categoria;
        }

        @Override
        protected void renderWidget(GuiGraphics g, int mouseX, int mouseY, float parcial) {
            boolean ativa = escolhida == categoria;
            int fundo = ativa ? 0x60FFD25A : isHoveredOrFocused() ? 0x30FFFFFF : 0;
            if (fundo != 0) g.fill(getX(), getY(), getX() + width, getY() + height, fundo);
            g.renderItem(icone, getX() + 2, getY() + (height - 16) / 2);
            g.drawString(font, getMessage(), getX() + 22, getY() + (height - 8) / 2, ativa ? 0xFFFFFF : 0xCCCCCC);
        }

        @Override
        protected void updateWidgetNarration(NarrationElementOutput saida) {
            defaultButtonNarrationText(saida);
        }
    }
}
