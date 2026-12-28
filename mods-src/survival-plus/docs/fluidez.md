# Fluidez: resposta rápida e upscaler

Parte do mod único do grupo ([README](../README.md)). Só no jogador, em qualquer placa: NVIDIA, AMD ou Intel.

Pedido do mirai em 27/12/2026: mais FPS e menos atraso entre o mouse e a tela. Quem decide é o **Mirai Launcher**, na mesma conta que escolhe o nível do shader, a distância de renderização e o horizonte (página Shaders, cartão Fluidez). No jogo não há tela nem tecla.

## Como configurar

O launcher grava `config/survivalplus-fluidez.json`, e o jogo o relê em até 2 segundos, mesmo aberto:

```json
{ "resposta": true, "escala": 77 }
```

- `resposta`: liga a resposta rápida.
- `escala`: tamanho em que o mundo é desenhado, de 50 a 100% da tela.

**Sem o arquivo** (quem joga por outro launcher), a resposta rápida fica ligada e o mundo sai no tamanho da tela. Arquivo quebrado nunca impede o jogo de abrir.

## Resposta rápida

Quando a placa de vídeo é quem limita o FPS, o jogo lê o mouse, monta o quadro e o deixa numa fila esperando a placa. O que chega à tela já nasce velho. Aqui a espera vem **antes** de ler o mouse, só o bastante para o quadro ficar pronto quando a placa terminar o anterior. É a ideia do NVIDIA Reflex, que não serve para o Minecraft Java, porque ele usa OpenGL.

- **Como sabe quando a placa termina:** pelas cercas do OpenGL (`glFenceSync`), que o Sodium já usa em todo PC. O relógio da placa seria mais direto, mas já foi relatado devolvendo zero em AMD.
- **A folga se ajusta sozinha:** se a placa ficou parada esperando um quadro, a próxima espera encurta 0,1 ms; se não, alonga 0,01 ms.
- **Quando a placa não é o limite** (cena leve, VSync, limite de FPS), não há fila para evitar, e só o mouse é relido na hora.
- **Só com um mundo aberto,** e nunca segura um quadro por mais de 40 ms.
- **Se o driver não responder às cercas,** ela desiste delas, avisa no log e fica só com a releitura do mouse.

Medido na GTX 1660 com o Complementary, na base do mirai (atraso = da leitura do mouse até a placa terminar o quadro):

| Nível | Desligada | **Ligada** | FPS |
|---|---|---|---|
| Médio | 16,1 ms | **13,6 ms** | 141 → 143 |
| Alto | 20,9 ms | **15,3 ms** | 116 → 117 |
| Ultra | 26,6 ms | **17,4 ms** | 94 → 95 |

## Upscaler

O mundo é desenhado num alvo menor, e o [FSR 1](https://gpuopen.com/fidelityfx-superresolution/) da AMD o leva ao tamanho da tela em dois passes: um refaz as bordas (EASU), o outro devolve a nitidez (RCAS), com duas mudanças nossas (abaixo). A mão entra junto; o inventário, o chat, o mapa e o resto da interface são desenhados depois, no tamanho da tela.

- **Freio na nitidez (nosso, em `fsr_rcas.glsl`):** a cor final nunca passa da mais clara nem da mais escura entre o ponto e os quatro vizinhos. Sem ele, cada folha ganhava um contorno que não existe na imagem inteira.
- **Textura no tamanho certo (nosso, em `Escala.texturas`):** com a imagem menor, a placa escolhia uma versão mais borrada das texturas, como se o bloco estivesse mais longe. O atlas dos blocos ganha um desconto de `log2(escala)` enquanto a imagem é menor, e volta a zero em 100%. Recarregar as texturas (F3+T) refaz o ajuste.
- **Em 100% nada acontece:** nem alvo a mais, nem passe.
- **Nada é perguntado ao driver durante o quadro.** O mod RenderScale, que deu a ideia de trocar o alvo, pergunta uma dúzia de coisas por quadro, e cada pergunta faz o processador esperar a placa: parado em 100%, ele já tirava 19% do FPS.
- **Contas em 16 bits** quando a placa tem (AMD e NVIDIA); senão, em 32. O resultado é o mesmo.
- **Se o FSR falhar numa placa,** o mundo volta ao tamanho da tela e o log diz por quê. O jogo não fecha.
- **Gráficos "Fabuloso!" sem shader:** o upscaler fica de fora, porque o jogo guarda o alvo da tela.
- **O contorno de quem brilha** é desenhado num alvo à parte, que muda de tamanho junto com o mundo.

Medido no mesmo lugar, com a resposta rápida ligada:

| Nível | 100% | 77% | 67% | Atraso (100% → 77% → 67%) |
|---|---|---|---|---|
| Médio | 143 FPS | 181 | 176 | 13,6 → 10,5 → 7,2 ms |
| Alto | 117 | **147** | 163 | 15,3 → 13,2 → 11,2 ms |
| Ultra | 95 | 123 | **141** | 17,4 → 15,7 → 13,6 ms |

No Médio a 67% não rende mais que a 77%: ali o processador passa a ser o limite.

## Abertura sem a janela de carregamento

O NeoForge abre uma janela própria enquanto carrega (`earlyWindowControl`, no `config/fml.toml`). Em placa NVIDIA, ela deixava o jogo mais lento depois: só a **primeira** imagem grande criada pelo jogo ganhava o atalho da placa que descarta de uma vez o que está escondido. Ligou o upscaler, apertou F11 ou mudou a janela, e o mundo passava a sair uns 20% mais devagar até fechar o jogo. Era o que segurava o upscaler (medido na GTX 1660, Complementary no Ultra):

| Imagem | Com a janela de carregamento | **Sem ela** |
|---|---|---|
| 100%, depois de mudar o tamanho | 78 a 80 FPS | **93 a 95** |
| 77% | 104 a 106 | **123 a 124** |
| 67% | 123 | **143** |

- **Desligada para todo mundo** (decisão do usuário, 28/12/2026, pack 2.4.1): o `config/fml.toml` do pack, que é gerenciado, vai com `earlyWindowControl = false`, e vale em qualquer launcher. A lentidão só foi medida em NVIDIA, mas AMD e Intel podem ter o mesmo problema, e sem a janela ninguém corre esse risco.
- **O que ela fazia de bom, o mod refaz** (`Abertura`): pede ao driver o OpenGL mais novo, do 4.6 para baixo, e abre o jogo maximizado. Sem isso, o Minecraft pediria o 3.2, e o Iris perderia recursos.
- **Enquanto o jogo carrega, não aparece nada** por uns 20 segundos (mais em PC lento). Por isso o Mirai Launcher continua na tela, com o aviso "Abrindo o jogo", até a janela aparecer. Nos outros launchers, é só esperar.
- **Com a janela de carregamento ligada, esta parte não faz nada.** Se uma versão do NeoForge mudar os métodos, ela também não entra, e o jogo abre do jeito dele (`require = 0`).
- **Não adiantou:** recriar a imagem várias vezes, mudar o formato dela, trocar a ordem, outro contexto de OpenGL dentro do jogo. Fora do jogo, a mesma placa não tem o problema.

## Código

- `Fluidez`: o arquivo de configuração.
- `Resposta`: a espera, as cercas e as médias.
- `Escala`: o alvo menor, os dois passes do FSR e o ajuste das texturas.
- `Abertura`: a janela do jogo quando a de carregamento está desligada.
- Mixins (`fluidez.mixins.json`): a criação da janela, o começo do quadro e do tick, a entrega do quadro, a leitura do mouse, o tamanho da janela e o alvo principal enquanto o mundo é desenhado.
- `assets/survivalplus/fsr/`: `ffx_a` e `ffx_fsr1` são da AMD, e `fsr_*` são do [RenderScale](https://github.com/Zolo101/RenderScale), todos com licença MIT (`LICENCAS.txt`, na mesma pasta). Só o freio em `fsr_rcas.glsl` é nosso.

Os nomes do arquivo e das chaves são os mesmos do launcher (`src/shared/fluidity.ts`): mude nos dois.

**Falta testar numa placa AMD e numa Intel de verdade.**
