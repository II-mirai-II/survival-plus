# Claim Guard

Parte do mod único do grupo ([README](../README.md)).

Só no servidor: dragões e outros monstros do Ice and Fire não quebram blocos dentro de um terreno do Open Parties and Claims. O dano ao jogador continua, e fora dos terrenos nada muda.

## Como funciona

- A tag `claimguard:guarded` (`data/claimguard/tags/entity_type/guarded.json`) lista as criaturas vigiadas.
- Enquanto uma delas faz o tick, cada troca de bloco pergunta ao OPAC (`onEntityPlaceBlock`) se é permitida. A API do OPAC decide pelo dono da criatura domada, por quem tem acesso e pelas exceções do terreno.
- Os blocos do terreno saem da lista das explosões antes de elas acontecerem. Sem isso, a explosão do dragão arremessaria uma cópia do bloco.

Para vigiar a criatura de outro mod, acrescente o id dela à tag.
