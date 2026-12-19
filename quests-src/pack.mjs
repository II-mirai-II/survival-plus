/**
 * Livro de missões do Survival Plus: configurações gerais e grupos de capítulos, na ordem em que aparecem.
 * Os capítulos ficam em chapters/ (um arquivo cada, na ordem do nome). Como escrever: QUESTS.md.
 */
export default {
  title: 'Survival Plus',
  icon: 'ftbquests:book',
  // cena: fundo animado (Mirai Livro, shaders/core/livro_<cena>.fsh); o grupo dá a dos capítulos dele, e o capítulo pode trocar
  cena: 'inicio',
  data: {
    // flexible: o que o jogador fizer fora de ordem também conta (as dependências só desenham o caminho)
    progression: 'flexible',
    autoclaim: 'disabled'
  },
  groups: [
    { key: 'inicio', title: '&aInício', cena: 'inicio' },
    { key: 'jornada', title: '&6Jornada', cena: 'jornada' },
    // os grupos abaixo correm ao lado da Jornada: cada capítulo diz em que ponto dela ele começa
    { key: 'aventura', title: '&cAventura', cena: 'aventura' },
    { key: 'casa', title: '&dCasa', cena: 'casa' },
    { key: 'tecnologia', title: '&bTecnologia', cena: 'tecnologia' }
  ]
}
