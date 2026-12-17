import { moldura } from '../../tools/lib/quests/dsl.mjs'

// Faixas de região dos capítulos desenhados em grade (casa de 1,5: at(col, row) = { x: col * 1.5, y: row * 1.5 }).
const G = 1.5
const FOLGA = 0.6 // até onde, além do centro da primeira e da última casa, uma quest ainda conta como da faixa

/**
 * Faixa de uma região: moldura em volta das quests das linhas `rows` [primeira, última] e colunas `cols`
 * [primeira, última] da grade, com o nome numa coluna à esquerda. O tamanho sai das quests (calculado pelo
 * gerador depois do layout); todas as faixas do capítulo dividem as bordas laterais e ficam com o mesmo vão
 * entre si. O miolo é quase transparente: as linhas de dependência (que o FTB desenha por baixo das
 * imagens) continuam à vista.
 * opts: color ('#RRGGBB'), rows, cols, hover (texto ao passar o mouse: onde fica, o que tem)
 */
export function faixa(nome, { color, rows, cols, hover }) {
  const [r0, r1 = r0] = rows
  const [c0, c1 = c0] = cols
  return [
    moldura(nome, {
      color,
      hover,
      alinhar: 'faixas',
      area: { x: [c0 * G - FOLGA, c1 * G + FOLGA], y: [r0 * G - FOLGA, r1 * G + FOLGA] }
    })
  ]
}
