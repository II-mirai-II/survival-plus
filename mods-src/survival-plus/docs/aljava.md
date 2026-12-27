# Aljava

Parte do mod único do grupo ([README](../README.md)).

Um item novo, a **Aljava**, que guarda as flechas fora do inventário. Pedido do mirai em 25/12/2026, feita aqui porque os mods prontos não serviam: o Nyf's Quivers tem falhas abertas de flecha perdida e duplicada, e o Expanded Combat traz dezenas de armas junto.

## Como funciona

- **Receita:** 5 couros, 1 pena e 1 linha.
- **9 espaços,** só para flechas (a tag `#minecraft:arrows` e as flechas dos outros mods).
- **Basta estar com o jogador** (desde o pack 2.3.0, pedido do mirai): em qualquer lugar do inventário, na outra mão ou vestida, ela abastece o arco e a besta sozinha.
- **Também veste no espaço de aljava,** um acessório novo do Curios: libera um espaço do inventário e aparece no corpo. Na mão, o botão direito veste; se o espaço já estiver ocupado, abre.
- **Com mais de uma,** a vestida vem primeiro, depois as do inventário, na ordem dos espaços.
- **O arco e a besta usam primeiro as flechas dela,** da esquerda para a direita. A flecha na outra mão continua na frente, porque foi escolhida na hora. Vale também para os arcos dos outros mods.
- **As flechas pegas do chão vão para ela,** as soltas e as cravadas. O que não couber vai para o inventário.
- **No inventário,** botão direito na aljava com flechas no cursor guarda; com o cursor vazio, abre a tela.
- **Contador:** com o arco na mão, a próxima flecha e quantas restam aparecem ao lado da barra de atalhos.
- **No corpo:** aparece no quadril direito, com mais flechas conforme enche. Nas costas ela brigaria com a mochila e a capa. O olho do espaço do Curios esconde.
- Nunca entra na Dívida de Alma (`config/souldebt-common.toml`).

Dentro de uma mochila ou de um baú ela não abastece nada: é só uma bolsa.

## Código

- `Aljava`: o registro e as regras. O conteúdo mora no próprio item (`minecraft:container`).
- `ItemAljava`: os cliques, a barra e a descrição.
- `MenuAljava`: a tela aberta. Lê e grava direto no item, então uma flecha pega do chão com a tela aberta aparece nela.
- `cliente/`: a tela, o contador e o modelo.
- `AbstractArrowMixin`: a flecha cravada num bloco.
- `arte/aljava.py`: desenha as texturas.

**O gasto da flecha:** o jogo e os outros mods gastam a munição diminuindo a pilha que recebem. A aljava entrega uma cópia, lembra quantas eram e desconta dela as que sumiram: antes de entregar de novo e no fim de cada tick. Assim nenhuma arma precisa conhecer a aljava.

O id `survivalplus:aljava` e o espaço `aljava` não mudam: mudá-los apaga as aljavas dos jogadores.
