# Medidor de FPS

Parte do mod único do grupo ([README](../README.md)). Só no jogador.

Uma linha pequena num canto da tela com o FPS, o uso e a temperatura do processador e da placa de vídeo. Pedido do mirai em 25/12/2026. Quem liga, escolhe o lugar e o que aparece é o **Mirai Launcher** (Configurações > Medidor de FPS); no jogo não há tela nem tecla.

## Como funciona

- **Vem desligado.** Sem o arquivo do launcher, ele não aparece e não lê nenhum sensor.
- **`config/survivalplus-medidor.json`** é o arquivo que o launcher grava. O jogo o relê quando ele muda, em até 3 segundos, então dá para ajustar com o jogo aberto:

  ```json
  { "ligado": true, "posicao": "cima-direita", "mostrar": { "fps": true, "uso_cpu": true, "temp_cpu": false, "uso_gpu": true, "temp_gpu": true } }
  ```

  Posições: `cima-esquerda`, `cima-centro`, `cima-direita`, `baixo-esquerda` e `baixo-direita`. O padrão é `cima-direita`, porque o minimapa fica em cima à esquerda; com efeitos de poção ativos, o medidor desce para baixo dos ícones deles.
- **Some com a interface** (F1) e com a tela de depuração (F3).
- **Leitura que não existe não aparece:** se a placa não informa a temperatura, o medidor mostra só o uso dela.

Quem joga por outro launcher também pode usar: basta criar o arquivo.

## De onde vêm os números

| Item | Fonte |
|---|---|
| FPS | O contador do próprio jogo |
| Uso do processador | O Java, para o PC inteiro |
| Uso da placa de vídeo | NVIDIA: o driver dela (`nvml.dll`), o mesmo número do `nvidia-smi`. AMD e Intel: o Windows (`D3DKMT`, a mesma fonte do Gerenciador de Tarefas) |
| Temperatura da placa de vídeo | O Windows, em qualquer marca, sem administrador |
| Temperatura do processador | Um programa de monitoramento aberto: MSI Afterburner, HWiNFO (com *Shared Memory Support* ligado) ou Core Temp |

**Por que a temperatura do processador precisa de outro programa:** o Windows não a entrega a um programa comum. Ler o sensor exige um driver próprio e administrador, e os antivírus barram os drivers que fazem isso. O medidor só lê o que um desses programas já publica.

**Por que a NVIDIA é lida pelo driver:** o Windows só conta o tempo em que cada motor da placa trabalha. Medido numa GTX 1660 já no limite, ele marcava de 65 a 76%, e o driver, de 80 a 100%. O número baixo faria o jogador pensar que sobra placa. Numa AMD ou Intel o medidor concorda com o Gerenciador de Tarefas, e pode marcar menos que o programa da marca.

## Quanto custa

Medido em 25/12/2026 (GTX 1660, Ryzen 5 3600), em seis pares ligado e desligado: cerca de 0,05 ms de processador e 0,014 ms de placa de vídeo por quadro, dentro da variação normal. Com cada forma e texto num envio próprio, como na primeira versão, eram 0,3 ms.

## Código

- `Medidor`: o desenho, na camada `survivalplus:medidor`, por cima da interface. O texto só é remontado quando um número muda, e tudo vai para a placa em dois envios (`drawManaged`): um das formas, outro dos textos.
- `Sensores`: uma linha de execução à parte, de prioridade mínima, que lê os sensores uma vez por segundo, e só os que estão ligados. O jogo nunca espera por ela.
- `Placa`, `UsoNvidia` e `TemperaturaCpu`: as leituras do Windows e do driver, pelo JNA que já vem no Minecraft. Se uma falhar, ela se desliga e avisa no log uma vez.
- `Config`: o arquivo. Valor desconhecido ou arquivo quebrado nunca impede o jogo de abrir.

Os nomes do arquivo, das posições e dos itens são os mesmos do launcher (`src/shared/hud.ts`): mude nos dois.
