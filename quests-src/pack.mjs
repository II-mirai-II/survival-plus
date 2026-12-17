/**
 * Livro de missões do Survival Plus: configurações gerais e grupos de capítulos, na ordem em que aparecem.
 * Os capítulos ficam em chapters/ (um arquivo cada, na ordem do nome). Como escrever: QUESTS.md.
 */
export default {
  title: 'Survival Plus',
  icon: 'ftbquests:book',
  data: {
    // flexible: o que o jogador fizer fora de ordem também conta (as dependências só desenham o caminho)
    progression: 'flexible',
    autoclaim: 'disabled'
  },
  groups: [
    { key: 'inicio', title: '&aInício' },
    { key: 'jornada', title: '&6Jornada' },
    // os grupos abaixo correm ao lado da Jornada: cada capítulo diz em que ponto dela ele começa
    { key: 'aventura', title: '&cAventura' },
    { key: 'casa', title: '&dCasa' },
    { key: 'tecnologia', title: '&bTecnologia' }
  ]
}
