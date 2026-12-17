import { check, item, levels, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// A base com cara de casa: móveis, quadros com imagens de verdade, telas, música e um boneco para testar o golpe.
export default {
  key: 'decoracao',
  group: 'casa',
  title: 'Decoração e música',
  subtitle: 'Uma base com cara de casa',
  icon: 'handcrafted:oak_chair',
  fundo: { texture: 'minecraft:block/bricks', alpha: 28 },
  autofocus: 'intro',
  quests: [
    quest('intro', {
      title: 'Lar, doce lar',
      icon: 'minecraft:painting',
      kind: 'intro',
      desc: [
        'Nada aqui é obrigatório: são os mods para deixar a base bonita e o servidor mais divertido.',
        '',
        'Para achar tudo de um mod no JEI, digite &e@&r e o nome dele na busca: &e@handcrafted&r, &e@immersive_melodies&r, &e@waterframes&r.'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),
    quest('moveis', {
      title: 'Móveis',
      subtitle: 'Handcrafted',
      icon: 'handcrafted:oak_chair',
      desc: [
        'O &6Handcrafted&r tem cadeiras, mesas, sofás, bancos, camas, prateleiras, balcões e louça, em todas as madeiras. Dá para sentar nas cadeiras e nos sofás com o botão direito (&b[LT]&r).',
        '',
        'Almofadas e toalhas de mesa mudam a cor das peças.'
      ],
      tasks: [item('handcrafted:oak_chair', { title: 'Uma cadeira (de carvalho)' })],
      rewards: [xp(100)]
    }),
    quest('pintura', {
      title: 'Quadro com a sua imagem',
      subtitle: 'Immersive Paintings',
      icon: 'immersive_paintings:painting',
      desc: [
        'Coloque a &6Pintura&r do Immersive Paintings na parede e clique nela: escolha uma das imagens do servidor ou envie uma do seu computador, no tamanho e no estilo que quiser.',
        '',
        'O &6Grafite&r faz o mesmo direto no bloco, sem moldura. As versões brilhantes aparecem no escuro.'
      ],
      tasks: [item('immersive_paintings:painting')],
      rewards: [xp(100)]
    }),
    quest('tela', {
      title: 'Telas e projetor',
      subtitle: 'WATERFrAMES',
      icon: 'waterframes:tv',
      desc: [
        'Quadros, TVs e projetores que mostram uma imagem ou vídeo da internet: clique, cole o link e ajuste o tamanho. O &6Controle Remoto&r liga, pausa e muda o volume de longe.',
        '',
        '&7Sites aceitos no servidor:&r YouTube, Twitch, Kick, TikTok, X, Bluesky, Instagram, Facebook, Streamable, Medal, BiliBili, Odysee, SoundCloud, Imgur, Gyazo, Lightshot, Tenor, Giphy, Discord, Google Drive, Dropbox e MediaFire. De Pinterest, Flickr, Wikimedia e Reddit, só o link direto da imagem.',
        '',
        '&7Com shader ligado e a tela sem imagem, ative &6Shader mode&7 nas opções da tela.&r'
      ],
      tasks: [item('waterframes:frame', { title: 'Quadro de imagens (ou TV, ou projetor)' })],
      rewards: [xp(100)]
    }),
    quest('instrumento', {
      title: 'Banda do servidor',
      subtitle: 'Immersive Melodies',
      icon: 'immersive_melodies:lute',
      desc: [
        'Alaúde, piano, flauta, trompete, gaita de foles e outros: segure o instrumento e use (&b[LT]&r) para escolher uma melodia e tocar. Junte a party e monte uma banda.',
        '',
        'Também dá para tocar suas próprias músicas a partir de arquivos MIDI.'
      ],
      tasks: [item('immersive_melodies:lute', { title: 'Um alaúde (ou outro instrumento)' })],
      rewards: [xp(100)]
    }),
    quest('boneco', {
      title: 'Boneco de treino',
      subtitle: 'MmmMmmMmmMmm',
      icon: 'dummmmmmy:target_dummy',
      desc: [
        'O &6Boneco de treino&r mostra o dano de cada golpe e o dano por segundo. Use para comparar armas e encantamentos antes de enfrentar um chefe.',
        '',
        'Vista uma armadura nele para ver quanto ela segura.'
      ],
      tasks: [item('dummmmmmy:target_dummy')],
      rewards: [levels(2)]
    })
  ]
}
