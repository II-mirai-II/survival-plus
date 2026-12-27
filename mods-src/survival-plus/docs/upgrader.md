# Upgrader

Parte do mod único do grupo ([README](../README.md)).

O [Upgrader items](https://modrinth.com/mod/upgrade-items) 1.2.1 é um item que aposta: o jogador põe uma pilha, escolhe o prêmio e gira uma roleta. Ganhou, leva o prêmio; perdeu, a aposta some. Pedido do mirai em 25/12/2026. Esta parte troca os preços e as regras dele; a tela e a roleta são as do mod.

## Por que ele não serve como vem

O mod dá um preço a todo item registrado. O que não tem receita comum recebe um preço pela raridade: 3 para o comum, 150, 600 e 2.500 para o épico (1 diamante vale 400). Medido no pack, com 5.312 itens na lista:

- latão, mecanismo de precisão, ovo de dragão do Ice and Fire e coração de hidra custavam 3, o preço de 3 pedregulhos;
- as armas do Cataclysm e o motor criativo do Create custavam 2.500, cerca de 6 diamantes;
- netherita, elytra e estrela do Nether saíam antes de o portal abrir;
- um item encantado ou uma mochila cheia valiam o mesmo que vazios, e o conteúdo sumia;
- não havia limite, então uma fazenda de ferro comprava qualquer coisa.

## Como fica

- **Só entra o que se faz com material comum.** O preço sai das receitas de bancada, forno e cortador de pedra, a partir dos materiais de `config/upgrader-materiais.json`. O que depende de chefe, relíquia, baú, máquina do Create, planeta ou modo criativo não tem preço e fica de fora, inclusive o que um mod novo trouxer.
- **Colecionáveis são o prêmio que a bancada não dá.** Discos, fragmentos de cerâmica, moldes de enfeite de armadura, desenhos de estandarte e cabeças entram porque só enfeitam: não deixam ninguém mais forte. Sem eles, tudo na lista saía mais barato fabricando, e a graça era só trocar sobra. O preço faz deles uma caçada: com a aposta cheia, um disco comum sai em 53% dos giros, um raro em 32%, um molde em 40% e o do Silêncio em 16%. Ficam fora o molde de netherita, o crânio do Wither e a cabeça do dragão.
- **A sorte grande vai para o chat.** Prêmio de 1.000 ou mais (2,5 diamantes) com até 25% de chance é anunciado a todos.
- **Portais do Dynamic Portals.** O que leva material do Nether ou do End só aparece para quem abriu aquele portal (sozinho ou pela party).
- **Chance:** 80% do valor apostado dividido pelo valor do prêmio, no máximo 80%. Na média, a casa fica com um quinto: fabricar sai sempre mais barato que apostar.
- **Sem limite de giros** desde 25/12/2026, a pedido do mirai (eram 8 por hora). Para voltar a limitar, mude `attemptLimit` no `config/upgrader-common.toml`: vale na hora, sem reiniciar o servidor.
- **Teto de 2.000 por giro** (5 diamantes, ou 80 ferros). Cada giro cheio rende em média 4 diamantes, por 80 ferros. Sem o limite de giros, uma fazenda de ferro grande vira diamante no ritmo em que produz. Um lingote de netherita (10.200) sai em 16% dos giros cheios.
- **A sobra volta.** O mod gastava a pilha inteira, mesmo com a chance no máximo. Agora só vai o que aumenta a chance.
- **O prêmio vai para o inventário.** No mod, ele ficava no espaço da aposta, e outro clique em girar o apostaria. Com o inventário cheio, ele espera ali.
- **Som a 10% do original** (desde a 1.4.0 do mod; o mirai comparou 100, 40, 20 e 10% de ouvido e escolheu). O mod toca o resultado duas vezes: na tela de quem gira (0,35, igual à roleta e aos cliques) e no mundo, para quem está perto (0,7). As duas baixam juntas, pelo `VOLUME` em `Regras.java`. O volume fica no código: mudar pede uma versão nova do pack.
- **Os textos dos itens aparecem** (desde a 1.4.0). O mod não mostrava nada ao passar o mouse no inventário e na aposta, e a lista de prêmios só dizia nome, valor e chance. Agora vem o texto completo do item, com encantamentos, efeitos e descrição.
- **Só item comum.** Encantado, com nome ou com algo guardado dentro não entra na aposta. Ferramenta gasta entra, valendo menos.

## Ajustar

- **Chances e limite:** `config/upgrader-common.toml`.
- **Preços, teto e exceções:** `config/upgrader-materiais.json`. Basta mexer nos materiais: o resto se recalcula ao abrir o servidor ou com `/reload`. O log diz `Upgrader: N itens na lista`.
- **Material novo:** ponha-o em `livre`, `nether` ou `end`, e tudo o que se faz com ele na bancada entra junto. Confira a lista antes: um lingote liberado leva as armas que se fazem com ele.
- **Cuidado com o que existe pronto no mundo:** um bloco natural com receita cara recebe o preço da receita. O bloco de magma valia 168 (4 cremes de magma), e com 12 deles se fazia um giro cheio. Desde 25/12/2026 ele é material, a 2.
- **O preço é o do jeito mais fácil de conseguir o item.** A revisão de 26/12/2026 conferiu os preços contra as receitas de todas as máquinas, as estruturas do mundo, os monstros e as trocas dos aldeões. Baixaram: esmeralda (40 para 10), enxada de diamante (802 para 40), sela, relógio, bússola, armadura de ferro, prismarinho, lanterna do mar, quartzo, pérola do End, vara de blaze, concha de shulker e outros. Cobre encerado ou oxidado saiu da lista, porque as câmaras de desafio são feitas dele. Para repetir: `PROVAS=auditoria` em `.cache/ajudantes-teste/provas/` e depois `python audita.py <upgrader-materiais.json>` em `.cache/ajudantes-teste/upgrader-auditoria/`.
- **Cuidado com o que se compra:** o que o aldeão vende não pode valer muito mais do que as esmeraldas que custa (10 cada), já contando o desconto do aldeão curado. Por isso o desenho de globo vale 60, e não 1.500 como os outros.

Os dois arquivos são regravados a cada versão do pack.

## Código

- `Precos`: monta a tabela (preço e portal de cada item). Repete a conta até nada mudar, porque uma receita usa o resultado da outra.
- `Regras`: quem vê o quê, o que se aceita como aposta, a devolução da sobra, a entrega do prêmio e o aviso da sorte grande.
- `EspacoDaAposta`: o espaço da aposta, com as travas nos dois lados, para o item recusado nem sair do cursor.
- `mixin/`: `ItemValuesMixin` troca a tabela e aplica o teto; `UpgraderMenuMixin` confere a lista, o prêmio e o giro; `UpgraderItemMixin` põe as regras na descrição; `UpgraderScreenMixin` mostra a espera em minutos e põe a lista por cima dos números do inventário, que vazavam.
- `assets/upgrader/lang/pt_br.json`: a tradução, que o mod não tem.

O mod está fixado na 1.2.1 (`pins`), porque os mixins dependem do código dela. Antes de atualizar, confira esses quatro.
