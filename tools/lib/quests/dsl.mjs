/**
 * Ajudantes para escrever as quests em quests-src/. Cada capítulo exporta um objeto (ou uma função que recebe o
 * contexto e devolve o objeto) com esta forma:
 *
 *   {
 *     key: 'bem_vindo',            // chave estável: vira o nome do arquivo e a semente dos IDs
 *     group: 'inicio',             // chave do grupo (pack.mjs)
 *     title: 'Bem-vindo', subtitle: 'texto curto',
 *     icon: 'ftbquests:book',
 *     quests: [ quest('livro', { ... }), ... ]
 *   }
 *
 * A chave de uma quest (e a do capítulo) nunca muda depois de publicada: o progresso dos jogadores fica preso ao ID,
 * e o ID sai da chave. Para tarefas e recompensas vale o mesmo com a posição na lista; quem precisar reordenar
 * passa { key: '...' } na tarefa.
 */

/**
 * Uma quest.
 * opts: title, subtitle, desc (lista de linhas ou texto com \n), icon, tasks, rewards,
 *       deps (chaves de quests do mesmo capítulo, ou 'capitulo/quest' de outro), x, y (posição manual),
 *       size, shape, optional, hideDeps (esconde as linhas), minDeps (quantas dependências bastam),
 *       invisible (só aparece depois de completa),
 *       kind (papel visual: intro, chefe, chefao, marco, final, estacao, leitura, segredo; dá forma, tamanho e as
 *         tags que o tema colore; veja KINDS em quests.mjs), tags (tags extras para o tema),
 *       secret (segredo: coração, escondido até as dependências ficarem completas)
 * Sem kind, a opcional vira círculo pequeno e apagado, e a quest só de checkmark vira quadrado (leitura).
 */
export function quest(key, opts = {}) {
  return { key, ...opts, tasks: opts.tasks ?? [], rewards: opts.rewards ?? [] }
}

/**
 * Link: mostra neste capítulo uma quest de outro ('capitulo/quest'), sem copiar. O progresso é o da quest original,
 * e um clique leva até ela. Vai na mesma lista das quests. Uma quest local que depende do alvo desenha a linha a
 * partir do link. opts: x, y, size, shape.
 */
export function link(target, opts = {}) {
  return { link: target, ...opts }
}

/**
 * Imagem no fundo do capítulo (vai em `images` do capítulo, não na lista de quests).
 * texture: 'ns:textures/caminho.png' (arquivo) ou 'ns:block/nome' (sprite do atlas de blocos: anima, como o portal).
 * opts: x, y (centro), w, h (tamanho, na mesma medida de x e y: duas imagens 1 × 1 a 1 casa uma da outra
 *       encostam; o gerador compensa a escala do FTB; padrão 1), rotation (graus), color ('#RRGGBB', tinge),
 *       alpha (0 a 255), order (entre imagens, a maior fica por cima), hover (texto ao passar o mouse; lista =
 *       várias linhas), text (escrito em cima da imagem, encolhido para caber; também aparece no hover), align
 *       (start, middle ou end: alinhamento do text), shadow (sombra no text), quest ('capitulo/quest' ou chave local: clicar abre a quest), after (quest: a imagem só
 *       aparece depois que ela estiver completa), key (semente do ID; padrão:
 *       a posição na lista).
 * O FTB desenha as linhas de dependência antes de todas as imagens: imagem opaca cobre a linha que passa por baixo.
 * Fundo atrás de quests ligadas por linhas vai com alpha baixo.
 */
export function image(texture, opts = {}) {
  return { texture, ...opts }
}

/**
 * Retrato 3D de uma criatura (vai em `images`): textura quadrada e animada (APNG), filmada no jogo e guardada em
 * resourcepacks-src/Mirai Livro, pasta livro/mobs. Quem não tem o Certain Questing Additions vê o primeiro quadro.
 * id: 'mod:criatura'. opts: as de image(), com `size` no lugar de w e h. Criatura sem retrato: erro no build.
 */
export const MOBS = 'survivalplus:textures/gui/livro/mobs'
export const mobTexture = (id) => `${MOBS}/${id.replace(':', '/')}.png`
export function mob(id, { size = 2, ...opts } = {}) {
  return { texture: mobTexture(id), w: size, h: size, ...opts }
}

/**
 * Plaquinha com texto (vai em `images`). A largura sai do texto, para a letra ficar do mesmo tamanho em todas.
 * opts: x, y (centro; com near, deslocamento a partir da quest ou link `near`), color ('#RRGGBB': borda e tom),
 *       quest (clicar abre), hover, key, th (altura do texto em casas; padrão 0,28), after (quest: só aparece
 *       depois que ela estiver completa).
 */
export function placa(text, opts = {}) {
  return { placa: { text, ...opts } }
}

/**
 * Moldura (vai em `images`): painel com borda em volta de tudo cujo centro cai em `area` ({ x: [a, b], y: [c, d] }),
 * calculado depois do layout pelo tamanho real de cada quest, link e plaquinha, com o nome dentro.
 * opts: color, hover, area, rotulo ('esquerda': coluna do nome à esquerda; 'topo': plaquinha sobre a borda de
 *       cima), alinhar (molduras com o mesmo valor dividem as bordas laterais e a coluna do nome e ficam com o
 *       mesmo vão entre si: a de baixo sobe ou desce), pad (folga interna; padrão 0,3), alpha (do miolo; padrão 45),
 *       key.
 */
export function moldura(nome, opts = {}) {
  return { moldura: { nome, ...opts } }
}

/* ------------------------------------------------------------------ tarefas */
// opts comuns: title (texto da tarefa no livro), optional (tarefa opcional), key (semente do ID)

/** Ter o item no inventário (não consome). */
export const item = (id, opts = {}) => ({ type: 'item', id, count: opts.count ?? 1, ...opts })

/** Matar a criatura `value` vezes. */
export const kill = (entity, value = 1, opts = {}) => ({ type: 'kill', entity, value, ...opts })

/** Ter a conquista (retroativo: conta o que o jogador já fez). */
export const adv = (advancement, opts = {}) => ({ type: 'advancement', advancement, criterion: opts.criterion ?? '', ...opts })

/** Estar dentro da estrutura. */
export const structure = (id, opts = {}) => ({ type: 'structure', structure: id, ...opts })

/** Estar na dimensão. */
export const dim = (id, opts = {}) => ({ type: 'dimension', dimension: id, ...opts })

/** Estar no bioma. */
export const biome = (id, opts = {}) => ({ type: 'biome', biome: id, ...opts })

/** Ter a tag de jogador (o Dynamic Portals grava as dp.*). */
export const stage = (tag, opts = {}) => ({ type: 'gamestage', stage: tag, ...opts })

/** Marcar como lido. */
export const check = (opts = {}) => ({ type: 'checkmark', ...opts })

/* ------------------------------------------------------------------ recompensas */

/** Pontos de experiência. */
export const xp = (n, opts = {}) => ({ type: 'xp', xp: n, ...opts })

/** Níveis de experiência. */
export const levels = (n, opts = {}) => ({ type: 'xp_levels', xp_levels: n, ...opts })

/** Item. */
export const give = (id, count = 1, opts = {}) => ({ type: 'item', id, count, ...opts })
