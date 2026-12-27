# Títulos

Parte do mod único do grupo ([README](../README.md)).

Nos dois lados: um título escrito abaixo do nick de cada jogador, com um efeito passivo pequeno.

- Todo mundo começa como **Novato**.
- Cada capítulo completo do Livro de Missões dá um título. **O progresso é individual** (desde o pack 2.3.0): num time, só ganha quem fez. As exceções são o Quebra-Selos e o Vencedor dos Sete, porque a party abre os portais junto (veja *Progresso individual*).
- Alguns títulos vêm de fora do livro: matar o Dragão do End, 100 horas de jogo e ter entrado até 31/12/2026.
- Na tela, o balão de cada título que falta mostra o que o livro pede agora: o nome do capítulo, "X de Y missões obrigatórias" e as três primeiras que faltam. O Mestre do Livro mostra os capítulos, e o Veterano, as horas. Isso sai do livro carregado no jogo, então acompanha as mudanças dele sozinho. As missões opcionais não contam.
- O jogador escolhe o título em uso na tela (Shift+L ou `/titulo`). **Só o efeito do título em uso vale**, e nenhum passa de um ajuste pequeno.
- Cada título tem **três inscrições**: a do nome e as que abrem com 3 e com 7 dias de uso. O jogador escolhe qual mostrar (veja *Inscrições*).
- No Tab, a inscrição à mostra vem depois do nick.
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

## Progresso individual

O FTB Quests guarda o progresso do time inteiro: o que um faz completa a missão de todos. O livro continua assim. Os títulos, não: `Individual.java` guarda, para cada pessoa, as tarefas que **ela** cumpriu. Pedido do mirai em 27/12/2026.

| Tipo de tarefa | Vale para a pessoa quando |
|---|---|
| Item | ela está com ele no inventário, ou já o fabricou, pegou do chão ou usou (as estatísticas do jogo) |
| Conquista (chefes, na maioria) | ela tem a conquista. Nas de derrotar uma criatura, basta ter ajudado: a estatística de mortes conta para todos que feriram o chefe (veja `Chefes`, no ranking) |
| Derrotar criaturas | a estatística de mortes dela chega ao número pedido |
| Estrutura ou dimensão | ela entra nela |
| Leitura (marcar como lida) | o time a marcou e ela abriu a missão no livro. O FTB Quests só deixa marcar uma vez por time |

- Uma tarefa cumprida fica marcada para sempre, em `titulos.dat` (`feitas`), mesmo se a pessoa guardar o item ou sair do time.
- O que a pessoa fez jogando sozinha vale todo.
- Os capítulos `portal_nether` e `portal_end` (`Livro.DO_TIME`) continuam do time.
- **Na mudança** (a primeira abertura com a 2.3.0): quem já tinha um título fica com ele. Do que o time fez antes, cada um leva só o que não dá para provar depois: leituras, estruturas e dimensões. O log diz, uma vez por pessoa, `títulos que vieram só pelo time`, e um op pode tirá-los com `/titulo tirar`.
- Na tela (Shift+L), o balão do título conta o progresso da pessoa e mostra `(seu time já fez, falta você)` nas missões que o livro já dá como completas.

A conferida leva perto de 0,26 ms por jogador, uma vez por segundo, cada um num tick diferente.

## Inscrições

Desde o pack 2.2.0, o título evolui com o tempo de uso, como o de campeão evolui com o tempo no topo. O efeito é o mesmo nas três.

- **Conta o tempo com o título escolhido,** no relógio de verdade, inclusive com a pessoa fora do servidor. É a mesma conta do ranking. Trocar de título para a contagem, e voltar a ele continua de onde parou.
- **Com um título de campeão à mostra, o comum continua contando,** porque segue em uso e dando o efeito.
- **A inscrição nova entra sozinha.** Quem escolheu uma anterior continua nela e recebe um aviso com "[Usar agora]". Escolher a mais nova volta ao modo automático.
- **Onde se escolhe:** nos três botões do alto da tela (Shift+L), que também mostram quanto falta, ou em `/titulo usar engenheiro.2`. Vale igual para os títulos de campeão (`/titulo usar topo.horas.1`).
- No nick, no Tab e no chat, a segunda leva uma estrela e a terceira, duas. Nos botões da tela, quem mostra o nível são os três pontos embaixo do nome.
- Para quem já jogava antes da 2.2.0, o tempo conta da primeira abertura com ela: o jogo nunca guardou quando cada um escolheu o título.

| Título | 3 dias (✦) | 7 dias (✦ ✦) |
|---|---|---|
| Novato | Novato de Estimação | Eterno Novato |
| Aprendiz | Nota Dez | Orgulho do Mestre |
| Engenhoso | Mestre dos Atalhos | Lei do Menor Esforço |
| Desbravador | Mapa Ambulante | Terras Sem Fim |
| Quebra-Selos | Chave das Chamas | Arrombador de Mundos |
| Filho das Chamas | Sangue de Lava | Senhor do Nether |
| Vencedor dos Sete | Sete Coroas | O Oitavo Chefe |
| Andarilho do Vazio | Passo Sem Chão | Voz do Vazio |
| Lenda do Survival Plus | Mito do Survival Plus | Créditos Finais |
| Chef | Chef Estrelado | Banquete dos Deuses |
| Intendente | Tudo no Lugar | Baú Sem Fundo |
| Arquiteto | Olhar de Artista | Obra-Prima |
| Engenheiro | Engrenagem Mestra | Coração da Usina |
| Maquinista | Expresso de Latão | Senhor dos Trilhos |
| Arcanista Industrial | Alta Tensão | Magia em Série |
| Ás dos Céus | Acima das Nuvens | Dono do Céu |
| Astronauta | Passo na Lua | Filho das Estrelas |
| Lobo do Mar | Sangue Salgado | Rei das Marés |
| Naturalista | Voz da Floresta | Arca Viva |
| Caçador de Relíquias | Faro de Tesouro | Saqueador de Eras |
| Algoz dos Covis | Sombra nos Covis | Cataclismo Vivo |
| Discípulo do Sol | Punho Solar | Sol em Pessoa |
| Caçador de Lendas | Troféu Lendário | Onde Lendas Morrem |
| Inabalável | Muralha de Pé | Rocha Eterna |
| Flagelo dos Ilagers | Fim das Invasões | Guerra de Um Só |
| Domador de Dragões | Laço de Fogo e Gelo | Senhor dos Dragões |
| Portador de Relíquias | Relicário Vivo | Herdeiro dos Antigos |
| Mestre do Livro | Sabe o Livro de Cor | Autor do Livro |
| Matador de Dragões | Ruína do Ender | O Fim do Fim |
| Veterano | Velha Guarda | Patrimônio da Casa |
| Pioneiro | Raiz do Servidor | Aqui Desde o Começo |

Os textos ficam em `titulos.titulo.<id>.2` e `.3`, nos dois idiomas. Título novo precisa das duas.

## Comandos

| Comando | Quem | O que faz |
|---|---|---|
| `/titulo` (ou `/titulos`) | todos | Abre a tela |
| `/titulo usar <id>` | todos | Troca o título em uso (só um que a pessoa tem). Com `.1`, `.2` ou `.3` no fim, escolhe também a inscrição |
| `/titulo dar <jogador> <id>` | op | Dá um título |
| `/titulo tirar <jogador> <id>` | op | Tira um título. Se era o ativo, volta ao Novato |
| `/titulo tempo <jogador> <id> <dias>` | op | Muda o tempo de uso de um título (para testes ou para corrigir) |

O servidor confere os títulos de quem está online na entrada e a cada 10 s; o progresso individual, a cada segundo.

## Como funciona

- **Servidor:** `Servico` (conquista e escolha), `Dados` (o `SavedData`, com o tempo e a inscrição escolhida de cada título), `Inscricao` (os três níveis), `Livro` (lê o FTB Quests), `Individual` (o que cada pessoa fez) e `Efeitos`. Os efeitos de atributo usam um modificador de id `titulos:efeito`, que não é salvo e é reaplicado na entrada, no respawn e a cada troca. Os outros (XP, saturação, dano por tipo, regeneração) são eventos da NeoForge.
- **Rede:** `Rede` registra os pacotes: os títulos do jogador, os de campeão (`coroas`), o título em uso de cada jogador online, o pedido para abrir a tela e o pedido de troca (conferido no servidor). Os dois do progresso individual (`Feitas`, as missões completas da pessoa, e `Leu`, a missão de leitura que ela abriu) são opcionais: quem está numa versão anterior do mod continua entrando.
- **Jogador:** `cliente/Desenho` escreve o título no lugar do nick e sobe o nick uma linha, do mesmo jeito que o placar `belowName` do vanilla. Some junto com o nick (agachado, invisível ou longe). `cliente/TelaTitulos` é a tela, e `cliente/Progresso` lê no livro o que falta.
- **Mixins:** `KeepAliveMixin` e `PlayerListMixin` (ping, só servidor) e `PlayerRendererMixin` (desenho, só jogador).

O jogador **precisa** do mod: os pacotes de rede são obrigatórios. Quem joga por outro launcher tem que pôr o jar na pasta `mods`.
