# Boas-vindas

Mod de servidor do Survival Plus: uma mensagem no chat de quem entra no mundo, só para ele e conforme a situação dele.

1. O Livro de Missões. Quem entra pela primeira vez recebe um texto próprio.
2. O portal em que ele está: quantos chefes o Nether (ou o End, com o Nether aberto) pede e quantos ele, ou a party dele, já venceu. Com os dois abertos, a linha some.
3. O convite para a party aberta do grupo, com o código clicável e o progresso dela no balão. Só aparece para quem está sem party, e enquanto a party existir e tiver vaga.
4. Uma dica, sorteada a cada entrada.

As teclas mostradas são as que cada jogador realmente usa. A mensagem espera o jogador mexer a câmera (ou 20 segundos), para não sumir durante a tela de carregamento.

## Mudar os textos

Tudo fica em `config/boasvindas.json` do pack, no formato de texto do `/tellraw`:

| Campo | O que é | Valores que o mod preenche |
|---|---|---|
| `primeira_vez`, `volta` | Primeira linha | |
| `portais` | Um texto por dimensão, na ordem em que os portais abrem | `{quem}` ("você" ou "sua party"), `{feitos}`, `{total}` |
| `party.codigo` | Código da party. Se ela for desfeita e criada de novo, troque aqui | |
| `party.convite` | O convite | `{codigo}`, `{nether}` e `{end}` (progresso da party, "2 de 5") |
| `dicas` | Uma é sorteada por entrada | |

O chat fechado mostra 10 linhas, e cada mensagem some em 10 segundos: mantenha cada texto em até duas linhas.

O arquivo é lido a cada entrada, então dá para testar no servidor sem reiniciar. Para valer de vez, mude no pack: ele é um config gerenciado, e o servidor o regrava a cada versão. Um erro no arquivo só tira a mensagem e vai para o log.

## Levar uma versão nova para o pack

1. Suba `mod_version` em `gradle.properties`.
2. Rode `gradlew build` nesta pasta. O Dynamic Portals vem de `mirai-pack/mods/`.
3. Copie `build/libs/boasvindas-X.jar` para `mirai-pack/mods/` e apague o antigo.
4. Rode `node tools/build.mjs` e suba a versão do pack.
