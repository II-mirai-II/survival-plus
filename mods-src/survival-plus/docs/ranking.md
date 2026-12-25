# Ranking

Parte do mod único do grupo ([README](../README.md)).

**Shift+Tab** (ou `/ranking`) abre os placares do servidor: os dez primeiros de cada categoria, a posição de quem abriu e o prêmio do 1º lugar. A mesma tecla fecha. O Tab sozinho continua mostrando quem está online, agora com o título de cada um.

## Categorias e prêmios

| Categoria | Conta | Prêmio do 1º lugar |
|---|---|---|
| Horas de jogo | tempo no servidor | +5% de XP |
| Criaturas mortas | todas as criaturas | +0,5 de dano por golpe |
| Chefes vencidos | a tag `survivalplus:chefes`, para todos que ajudaram | +1 de armadura |
| Blocos quebrados | todos os blocos | quebra blocos 10% mais rápido |
| Itens fabricados | tudo o que sai da bancada | +0,5 bloco de alcance |
| Distância viajada | a pé, nadando, montado, de barco, de élitro... | +3% de velocidade |
| Peixes pescados | vara de pesca | +1 de Sorte |
| Títulos | títulos conquistados | +1 coração |
| Mortes | mortes | nenhum: ninguém deve ganhar por morrer |

- O prêmio vale enquanto a pessoa estiver no topo e soma com o título em uso. Quem lidera vários placares soma os prêmios; por isso cada um é pequeno.
- O placar é refeito a cada 2 s. No empate, quem já liderava continua.
- Quando a liderança muda, o chat avisa: no máximo uma vez a cada 10 min por categoria, e nunca na primeira vez que o ranking roda.

## Chefes: conta para todos que ajudaram

O jogo dá a morte só a quem acerta o último golpe. Aqui, todo jogador que **feriu o chefe ao menos uma vez** recebe a mesma estatística (`Chefes.java`): com golpe, flecha, magia ou bicho domado.

- Quem ajudou fica gravado no próprio chefe, então a luta pode atravessar um reinício.
- Quem estiver **fora do servidor** quando o chefe morrer não recebe.
- As lutas de antes do pack 2.0.2 não contam: o jogo nunca guardou quem ajudou.

## Títulos de campeão

Quem está em 1º lugar num placar ganha um título emprestado, com uma coroa e um brilho que corre pelas letras. Ele evolui com o tempo seguido no topo e some quando outra pessoa assume.

| Placar | Ao chegar (ouro) | 3 dias (brasa) | 7 dias (astral) |
|---|---|---|---|
| Horas de jogo | Lenda Insone | Alma do Servidor | Fora do Tempo |
| Criaturas mortas | Pesadelo dos Monstros | Fim da Linha | Extinção em Pessoa |
| Chefes vencidos | Algoz de Titãs | Queda dos Reis | Ruína dos Deuses |
| Blocos quebrados | Fome de Montanha | Coração da Terra | Fim do Relevo |
| Itens fabricados | Mãos de Ouro | Fábrica Ambulante | Forja do Mundo |
| Distância viajada | Pé na Estrada | Rosa dos Ventos | Além do Horizonte |
| Peixes pescados | Terror dos Peixes | Lenda do Anzol | Alma do Oceano |
| Títulos | Cofre de Glórias | Museu Vivo | Lenda das Lendas |
| Mortes | VIP do Cemitério | Amizade com a Morte | Morada no Além |

- **Não dá efeito:** a vantagem de liderar já é o prêmio do placar. O título comum escolhido no Shift+L continua dando o efeito dele.
- Escolhe-se no Shift+L (a primeira linha, só para quem lidera), no "[Usar agora]" do aviso ou em `/titulo usar topo.<placar>`; `/titulo usar topo` volta ao título comum.
- **A inscrição também se escolhe** (desde o pack 2.2.0): quem chegou à terceira pode mostrar a primeira ou a segunda, nos três botões do alto da tela ou com `/titulo usar topo.<placar>.<n>`. Sem escolha, aparece sempre a mais nova. Os títulos comuns funcionam igual, com 3 e 7 dias de uso ([titulos.md](titulos.md)).
- Quem perde o topo volta a mostrar o título comum. A escolha fica guardada: se a pessoa retomar o placar, o título reaparece sozinho, de volta ao primeiro nível.
- A data em que cada um assumiu fica no `survivalplus_ranking.dat` (`desde`), pelo relógio do servidor. Para quem já liderava antes do pack 2.0.2, conta da primeira abertura com ele.
- `Campeao.java` tem os níveis e as cores, e `cliente/Brilho.java` faz a animação.

## Como funciona

- Os números são as estatísticas do próprio Minecraft (`world/stats/<uuid>.json`). O que foi feito antes de o ranking existir conta, e quem está fora do servidor também aparece. Nada novo é gravado sobre os jogadores: só quem lidera, em `world/data/survivalplus_ranking.dat`.
- `Categoria.java` tem a lista, com o ícone e o prêmio. Os textos ficam em `assets/survivalplus/lang/`. **O id de uma categoria publicada não muda.**
- A tag dos chefes está em `data/survivalplus/tags/entity_type/chefes.json`: `c:bosses` mais os que os mods não marcam.
- O jogador só recebe os placares quando abre a tela (e a cada 2 s com ela aberta).
- **Custo medido:** com 20 jogadores online, estatísticas de quem mais jogou e todos com a tela aberta, cada rodada leva 1,6 ms em média (a pior, 10 ms), uma vez a cada 2 s. O que torna isso barato é o cache de `Placar.tipos`.
- A skin de quem está offline é buscada uma vez por abertura da tela. **Teste sempre com perfis de verdade e abrindo a tela mais de uma vez:** na 2.0.0, a segunda abertura derrubava o jogo, porque a skin já no cache chegava no meio de um `computeIfAbsent`.
- A tecla fica em Controles > Survival Plus. Quem joga pela Steam pode ter o Shift+Tab ocupado pelo painel dela: troque uma das duas.
