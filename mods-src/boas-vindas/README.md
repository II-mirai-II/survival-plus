# Boas-vindas

Mod de servidor do Survival Plus: uma mensagem curta no chat de quem entra no mundo, só para ele. São até três linhas:

1. os atalhos principais, com a tecla que cada jogador realmente usa;
2. o convite para a party aberta do grupo, com o código clicável;
3. uma dica, sorteada a cada entrada.

O convite some para quem já está numa party do Dynamic Portals, e para todos quando a party lota (8 pessoas) ou deixa de existir.

## Mudar os textos

Tudo fica em `config/boasvindas.json` do pack, no formato de texto do `/tellraw`:

- `linhas`: aparecem sempre;
- `party.codigo`: o código da party. Se ela for desfeita e criada de novo, troque aqui;
- `party.convite`: `{codigo}` vira o código da linha de cima;
- `dicas`: uma é sorteada por entrada.

O arquivo é lido a cada entrada, então dá para testar no servidor sem reiniciar. Para valer de vez, mude no pack: ele é um config gerenciado, e o servidor o regrava a cada versão. Um erro no arquivo só tira a mensagem e vai para o log.

## Levar uma versão nova para o pack

1. Suba `mod_version` em `gradle.properties`.
2. Rode `gradlew build` nesta pasta. O Dynamic Portals vem de `mirai-pack/mods/`.
3. Copie `build/libs/boasvindas-X.jar` para `mirai-pack/mods/` e apague o antigo.
4. Rode `node tools/build.mjs` e suba a versão do pack.
