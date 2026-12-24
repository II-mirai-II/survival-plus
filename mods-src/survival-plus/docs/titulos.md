# Títulos

Parte do mod único do grupo ([README](../README.md)).

Nos dois lados: um título escrito abaixo do nick de cada jogador, com um efeito passivo pequeno.

- Todo mundo começa como **Novato**.
- Cada capítulo completo do Livro de Missões dá um título. O progresso é do time do FTB Teams, então todos do time ganham, inclusive quem entra no time depois.
- Alguns títulos vêm de fora do livro: matar o Dragão do End, 100 horas de jogo e ter entrado até 31/12/2026.
- Na tela, o balão de cada título que falta mostra o que o livro pede agora: o nome do capítulo, "X de Y missões obrigatórias" e as três primeiras que faltam. O Mestre do Livro mostra os capítulos, e o Veterano, as horas. Isso sai do livro carregado no jogo, então acompanha as mudanças dele sozinho. As missões opcionais não contam.
- O jogador escolhe o título em uso na tela (Shift+L ou `/titulo`). **Só o efeito do título em uso vale**, e nenhum passa de um ajuste pequeno.
- No Tab, o título em uso vem depois do nick.
- Quem lidera um placar do ranking pode mostrar o **título de campeão** no lugar do comum. É só exibição: o efeito continua sendo o do título em uso. Detalhes em [ranking.md](ranking.md).
- Quem ganha um título recebe o aviso com um "[Usar agora]" clicável, e os outros jogadores veem uma linha no chat.

O mod também acelera o ping do Tab (veja *Ping no Tab* no `CONFIGS.md`): mede a cada 2 s e manda para o Tab a cada 2 s.

## Títulos

A lista fica em `Titulo.java`: id, cor, origem e efeito. Os textos ficam em `assets/titulos/lang/` (pt_br e en_us).

| Como ganhar | Título | Efeito |
|---|---|---|
| Todo mundo começa com ele | Novato | +5% de XP |
| Complete o capítulo Bem-vindo ao Survival Plus | Aprendiz | +0,5 bloco de alcance com criaturas |
| Complete o capítulo Qualidade de vida | Engenhoso | +5% de velocidade de ataque |
| Complete o capítulo Era do Overworld | Desbravador | +4% de velocidade andando |
| Complete o capítulo Portal do Nether | Quebra-Selos | −25% de tempo pegando fogo |
| Complete o capítulo Era do Nether | Filho das Chamas | −10% de dano de fogo e lava |
| Complete o capítulo Portal do End | Vencedor dos Sete | +1 de armadura |
| Complete o capítulo Era do End | Andarilho do Vazio | cai 2 blocos a mais sem se machucar |
| Complete o capítulo Além do End | Lenda do Survival Plus | +1 coração |
| Complete o capítulo Cozinha | Chef | a comida sustenta 20% a mais (saturação) |
| Complete o capítulo Armazenamento | Intendente | +15% de velocidade agachado |
| Complete o capítulo Decoração e música | Arquiteto | +1 bloco de alcance para colocar e quebrar |
| Complete o capítulo Create: andesito e cobre | Engenheiro | +10% de velocidade para quebrar blocos |
| Complete o capítulo Create: latão e trens | Maquinista | sobe degraus de 1 bloco sem pular |
| Complete o capítulo Create: energia e magia | Arcanista Industrial | −10% de dano mágico (poções e feitiços) |
| Complete o capítulo Aviação | Ás dos Céus | −20% de dano de queda |
| Complete o capítulo Ad Astra | Astronauta | −10% de gravidade: pulos e quedas mais leves |
| Complete o capítulo Oceanos | Lobo do Mar | fôlego maior debaixo d'água |
| Complete o capítulo Fauna | Naturalista | +10% de velocidade nadando |
| Complete o capítulo Estruturas do mundo | Caçador de Relíquias | +1 de Sorte (baús e pesca melhores) |
| Complete o capítulo L_Ender's Cataclysm | Algoz dos Covis | +5% de dano contra chefes |
| Complete o capítulo Mowzie's Mobs | Discípulo do Sol | +5% de dano de dia, a céu aberto |
| Complete o capítulo Legendary Monsters | Caçador de Lendas | +0,5 de dano por golpe |
| Complete o capítulo Bosses'Rise | Inabalável | +10% de resistência a empurrão |
| Complete o capítulo Ilagers e mutantes | Flagelo dos Ilagers | −10% de dano vindo de ilagers e saqueadores |
| Complete o capítulo Ice and Fire | Domador de Dragões | +1 de resistência da armadura |
| Complete o capítulo Relíquias | Portador de Relíquias | pulo 5% mais forte |
| Complete todos os capítulos do Livro de Missões | Mestre do Livro | recupera meio coração a cada 30 s |
| Dê o golpe final no Dragão do Ender (o avanço do jogo é só de quem o derrota) | Matador de Dragões | +10% de XP das criaturas que você derrota |
| Jogue 100 horas no servidor | Veterano | −10% de dano de explosão |
| Jogue no servidor até 31/12/2026 | Pioneiro | a fome demora um pouco mais (+1 de saturação a cada 5 min) |

O capítulo-mapa não dá título. Um capítulo vazio também não conta para o Mestre do Livro.

**A ligação com o livro é pela chave do capítulo** (o nome do `.snbt`, como `cozinha`). Renomear a chave de um capítulo quebra o título dele, e o servidor avisa no log quando não acha um capítulo. Capítulo novo no livro: acrescente o título dele aqui, ou ele fica sem título. Renomear um capítulo não quebra nada, mas atualize o texto fixo (`titulos.origem.<id>`), que aparece quando o livro ainda não carregou.

**Nunca mude o id de um título publicado:** os títulos ganhos ficam salvos por id em `world/data/titulos.dat`.

## Comandos

| Comando | Quem | O que faz |
|---|---|---|
| `/titulo` (ou `/titulos`) | todos | Abre a tela |
| `/titulo usar <id>` | todos | Troca o título em uso (só um que a pessoa tem) |
| `/titulo dar <jogador> <id>` | op | Dá um título |
| `/titulo tirar <jogador> <id>` | op | Tira um título. Se era o ativo, volta ao Novato |

O servidor confere os títulos de quem está online na entrada e a cada 10 s.

## Como funciona

- **Servidor:** `Servico` (conquista e escolha), `Dados` (o `SavedData`), `Livro` (lê o FTB Quests) e `Efeitos`. Os efeitos de atributo usam um modificador de id `titulos:efeito`, que não é salvo e é reaplicado na entrada, no respawn e a cada troca. Os outros (XP, saturação, dano por tipo, regeneração) são eventos da NeoForge.
- **Rede:** `Rede` registra os pacotes: os títulos do jogador, os de campeão (`coroas`, opcional, porque nasceu no pack 2.0.2), o título em uso de cada jogador online, o pedido para abrir a tela e o pedido de troca (conferido no servidor).
- **Jogador:** `cliente/Desenho` escreve o título no lugar do nick e sobe o nick uma linha, do mesmo jeito que o placar `belowName` do vanilla. Some junto com o nick (agachado, invisível ou longe). `cliente/TelaTitulos` é a tela, e `cliente/Progresso` lê no livro o que falta.
- **Mixins:** `KeepAliveMixin` e `PlayerListMixin` (ping, só servidor) e `PlayerRendererMixin` (desenho, só jogador).

O jogador **precisa** do mod: os pacotes de rede são obrigatórios. Quem joga por outro launcher tem que pôr o jar na pasta `mods`.
