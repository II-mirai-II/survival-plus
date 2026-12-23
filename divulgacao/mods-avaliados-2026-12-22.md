<!--
Resultado da avaliação dos 5 mods sugeridos para a próxima versão do pack (22/12/2026). Para os jogadores: o que entra,
o que fica de fora e por quê. Ainda não postado. Rascunho no 🍀・dev:
  node tools/discord.mjs rascunho divulgacao/mods-avaliados-2026-12-22.md --publicar
A análise completa, com as fontes, está em ESTUDO-MODS-CANDIDATOS.md (pasta Minecraft/, fora do git).
-->

# 🔍 Mods avaliados para a próxima versão
Vocês sugeriram 5 mods, e cada um passou pela mesma peneira:
- **É confiável?** A regra do pack pede pelo menos 1 milhão de downloads no CurseForge. Mod muito novo ainda muda toda semana, e quem paga é o mundo de todo mundo.
- **Funciona no nosso Minecraft**, com os mais de 180 mods que já estão no pack?
- **Pesa no servidor** ou atrapalha algo que já usamos, como o chat de voz e os shaders?
- **Respeita os terrenos protegidos e a progressão dos chefes?**

Resultado: **1 entra** e **4 ficam de fora, por enquanto**.

## ✅ Entra: cobre e zinco renováveis 🪨
Em vez do mod Create: Copper & Zinc, que só trazia duas receitas, as receitas foram feitas direto no servidor. Não há nada novo para baixar. No misturador do Create:
- 3 bolas de argila + 1 sílex + água = **asurine** (moída, dá zinco);
- 3 bolas de argila + 1 sílex + lava = **veridium** (moído, dá cobre).

Estão no JEI.

## ❌ Ficam de fora, por enquanto
**🔫 Timeless and Classics Zero (TaCZ)**
Passou na parte técnica: tem mais de 40 milhões de downloads e uma versão em dia para o nosso Minecraft. Mas, do jeito que vem, as armas saem só com ferro. Uma metralhadora tira uns 90 de vida por segundo, contra uns 13 da espada de netherite, e os chefes que abrem o Nether e o End cairiam fácil. Vamos pensar com calma em como encaixar as armas sem estragar a graça dos portais.

**📦 Create: Repackaged**
A ideia é ótima: empacotar fluidos e energia. Só que tem uns 30 mil downloads, longe do 1 milhão da regra, e ainda está em fase de testes (versão 0.3): foi refeito no fim de novembro e desde então saiu versão nova toda semana. Volta à mesa quando amadurecer.

---

**🛩️ Create Aeronautics**
- **Desempenho:** o motor de física dele (o Sable) não abre junto com um mod de desempenho do pack e tem problemas com outros dois. Teríamos de tirar otimizações do servidor.
- **Terrenos:** com a Honey Glue, dá para levantar blocos de dentro do terreno protegido de outra pessoa e levar embora. A falha está aberta desde julho, sem conserto previsto.
- **Voz:** há vários relatos dele derrubando o Simple Voice Chat, o nosso chat de voz.

Aviões e dirigíveis continuam com o Immersive Aircraft. Reavaliamos quando o Sable resolver essas falhas.

**🚗 Immersive Vehicles**
- **Visual:** tem dois defeitos abertos que pegam justo o jeito que o pack vem configurado. Com shader ligado, os instrumentos do painel quebram, e com o VSync desligado a câmera pisca dentro do carro. O próprio autor marcou os dois como sem prioridade.
- **Download:** seriam uns 75 MB a mais para cada um (o mod e o pacote de veículos).
- **Estilo:** é realista, diferente do resto do pack, e os aviões dele repetem o que o Immersive Aircraft já faz.

Reavaliamos quando esses defeitos forem corrigidos.
