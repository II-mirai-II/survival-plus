# Horizonte: o aviso de que o mapa está chegando

Parte do mod único do grupo ([README](../README.md)). Só no jogador, e só com o Distant Horizons instalado (página Horizontes do launcher).

**Por quê:** na primeira vez que alguém entra com o horizonte ligado, o servidor manda o terreno distante (uns 350 pedaços para 4 km, em 30 a 60 segundos), e o processador do jogador leva uns 3 minutos para montar e guardar tudo. O jogo fica mais pesado nesse tempo. Sem aviso, parece defeito: foi o que aconteceu com o mirai em 28/12/2026, que via 60 FPS onde o launcher prometia 100.

**O que faz:** mostra um aviso no canto da tela quando o mapa começa a chegar e outro quando ele fica pronto. Uma vez por entrada no servidor. Quem já tem o mapa guardado não vê nada.

**Como sabe:** o `PedidosMixin` conta os pedaços que o Distant Horizons pede ao servidor. São 30 ou mais em duas contagens de 5 segundos seguidas para dizer que começou, e menos de 15 em duas seguidas para dizer que acabou. Só vale no primeiro minuto depois de entrar: quem viaja para longe também recebe pedaços novos, e isso não pede aviso. Os números estão no alto de `Horizonte.java`. Se o Distant Horizons mudar o método, a contagem fica em zero e os avisos param de aparecer; nada mais quebra.

**Os limites de velocidade** ficam no Distant Horizons, não aqui: veja *Horizontes* no `CONFIGS.md` do pack.
