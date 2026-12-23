# Ranking

Parte do mod único do grupo ([README](../README.md)).

**Shift+Tab** (ou `/ranking`) abre os placares do servidor: os dez primeiros de cada categoria, a posição de quem abriu e o prêmio do 1º lugar. A mesma tecla fecha. O Tab sozinho continua mostrando quem está online, agora com o título de cada um.

## Categorias e prêmios

| Categoria | Conta | Prêmio do 1º lugar |
|---|---|---|
| Horas de jogo | tempo no servidor | +5% de XP |
| Criaturas mortas | todas as criaturas | +0,5 de dano por golpe |
| Chefes vencidos | a tag `survivalplus:chefes` | +1 de armadura |
| Blocos quebrados | todos os blocos | quebra blocos 10% mais rápido |
| Itens fabricados | tudo o que sai da bancada | +0,5 bloco de alcance |
| Distância viajada | a pé, nadando, montado, de barco, de élitro... | +3% de velocidade |
| Peixes pescados | vara de pesca | +1 de Sorte |
| Títulos | títulos conquistados | +1 coração |
| Mortes | mortes | nenhum: ninguém deve ganhar por morrer |

- O prêmio vale enquanto a pessoa estiver no topo e soma com o título em uso. Quem lidera vários placares soma os prêmios; por isso cada um é pequeno.
- O placar é refeito a cada 30 s. No empate, quem já liderava continua.
- Quando a liderança muda, o chat avisa: no máximo uma vez a cada 10 min por categoria, e nunca na primeira vez que o ranking roda.

## Como funciona

- Os números são as estatísticas do próprio Minecraft (`world/stats/<uuid>.json`). O que foi feito antes de o ranking existir conta, e quem está fora do servidor também aparece. Nada novo é gravado sobre os jogadores: só quem lidera, em `world/data/survivalplus_ranking.dat`.
- `Categoria.java` tem a lista, com o ícone e o prêmio. Os textos ficam em `assets/survivalplus/lang/`. **O id de uma categoria publicada não muda.**
- A tag dos chefes está em `data/survivalplus/tags/entity_type/chefes.json`: `c:bosses` mais os que os mods não marcam.
- O jogador só recebe os placares quando abre a tela (de novo a cada 5 s com ela aberta).
- A skin de quem está offline é buscada uma vez por abertura da tela. **Teste sempre com perfis de verdade e abrindo a tela mais de uma vez:** na 2.0.0, a segunda abertura derrubava o jogo, porque a skin já no cache chegava no meio de um `computeIfAbsent`.
- A tecla fica em Controles > Survival Plus. Quem joga pela Steam pode ter o Shift+Tab ocupado pelo painel dela: troque uma das duas.
