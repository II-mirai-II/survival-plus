import { check, give, item, levels, link, quest, xp } from '../../tools/lib/quests/dsl.mjs'

// Immersive Aircraft: do dirigível ao navio de guerra. Voar antes dos élitros encurta a exploração.
export default {
  key: 'aviacao',
  group: 'tecnologia',
  title: 'Aviação',
  subtitle: 'Immersive Aircraft',
  icon: 'immersive_aircraft:biplane',
  fundo: { texture: 'minecraft:block/light_blue_concrete_powder', alpha: 30 },
  autofocus: 'intro',
  quests: [
    quest('intro', {
      title: 'Hora de voar',
      icon: 'immersive_aircraft:propeller',
      kind: 'intro',
      desc: [
        'O &6Immersive Aircraft&r traz dirigíveis, aviões e helicópteros que você monta com ferro, cobre e madeira. É o jeito de cruzar o mapa bem antes dos élitros.',
        '',
        '&6Pilotar:&r clique no veículo para sentar (com espaço para a party). Os comandos são os de andar, pular e agachar (no controle: analógico esquerdo, &b[A]&r e analógico direito).',
        '&7-&r sentado, &e[E]&r &b[Y]&r abre o inventário do veículo: combustível, melhorias, arma e estandarte;',
        '&7-&r &e[R]&r &b[Radial › Desmontar]&r desce (no ar, aperte de novo para pular);',
        '&7-&r &e[Ctrl]&r usa o impulso de foguete, &e[Alt]&r olha em volta, &e[`]&r troca para pilotar com o mouse.',
        '',
        '&6Combustível:&r o motor queima o mesmo que uma fornalha (carvão, carvão vegetal, madeira).'
      ],
      tasks: [check()],
      rewards: [xp(50)]
    }),

    /* peças */
    link('overworld/ferro'),
    quest('casco', {
      title: 'Casco e vela',
      icon: 'immersive_aircraft:hull',
      deps: ['overworld/ferro'],
      desc: ['Todo veículo começa pelo &6Casco&r (toras e ferro). A &6Vela&r (tapete branco e linha) vai nos dirigíveis, e a &6Hélice&r (ferro), nos aviões.'],
      tasks: [item('immersive_aircraft:hull')],
      rewards: [xp(100)]
    }),
    quest('motor', {
      title: 'Motor',
      icon: 'immersive_aircraft:engine',
      kind: 'marco',
      deps: ['casco'],
      desc: ['A &6Caldeira&r (cobre e fornalha) com um &6Alto-forno&r e pistões vira &6Motor&r. Quase todos os veículos levam um.'],
      tasks: [item('immersive_aircraft:engine')],
      rewards: [xp(200), give('minecraft:coal', 16)]
    }),

    /* veículos */
    quest('dirigivel', {
      title: 'Dirigível',
      icon: 'immersive_aircraft:airship',
      deps: ['motor'],
      desc: ['Lento, estável e fácil de pilotar: sobe e desce parado no ar. O melhor para aprender e para viagens tranquilas com a party.'],
      tasks: [item('immersive_aircraft:airship')],
      rewards: [levels(3)]
    }),
    quest('cargueiro', {
      title: 'Aeróstato de carga',
      icon: 'immersive_aircraft:cargo_airship',
      optional: true,
      deps: ['dirigivel'],
      desc: ['O dirigível com baús: leva bastante carga. Bom para mudar de base ou trazer o saque de uma expedição.'],
      tasks: [item('immersive_aircraft:cargo_airship')],
      rewards: [xp(200)]
    }),
    quest('navio_guerra', {
      title: 'Navio de guerra',
      icon: 'immersive_aircraft:warship',
      optional: true,
      deps: ['cargueiro'],
      desc: ['O maior de todos: um cargueiro blindado com dois motores e vagas para armas. Lugar para a party inteira.'],
      tasks: [item('immersive_aircraft:warship')],
      rewards: [levels(5)]
    }),
    quest('biplano', {
      title: 'Avião Biplano',
      icon: 'immersive_aircraft:biplane',
      kind: 'marco',
      deps: ['motor'],
      desc: ['Rápido e ágil, mas precisa de pista: acelere no chão até decolar e desça devagar para pousar. É o veículo de exploração por excelência.'],
      tasks: [item('immersive_aircraft:biplane')],
      rewards: [levels(5)]
    }),
    quest('quadricoptero', {
      title: 'Quadricóptero',
      icon: 'immersive_aircraft:quadrocopter',
      optional: true,
      deps: ['motor'],
      desc: ['Bambu, hélices e motor: um helicóptero pequeno que sobe e desce no lugar. Ótimo para construir no alto e explorar montanhas.'],
      tasks: [item('immersive_aircraft:quadrocopter')],
      rewards: [xp(200)]
    }),
    quest('girodino', {
      title: 'Girodino',
      icon: 'immersive_aircraft:gyrodyne',
      optional: true,
      deps: ['casco'],
      desc: ['Não tem motor: você pedala. Segure para a frente até o rotor chegar à força mínima e decole. Em troca do combustível, gasta a sua fome.'],
      tasks: [item('immersive_aircraft:gyrodyne')],
      rewards: [xp(200)]
    }),

    /* melhorias */
    quest('melhorias', {
      title: 'Oficina',
      icon: 'immersive_aircraft:enhanced_propeller',
      deps: ['biplano'],
      desc: [
        'As vagas de &6melhoria&r mudam o veículo: hélice melhorada (velocidade), caldeira de aço, trem de pouso melhorado, reforço do casco (durabilidade), motor ecológico (menos combustível).',
        '',
        'O &6Giroscópio&r e os painéis mostram altitude e direção no voo.'
      ],
      tasks: [item('immersive_aircraft:enhanced_propeller')],
      rewards: [xp(200)]
    }),
    quest('motor_nether', {
      title: 'Motor do Nether',
      icon: 'immersive_aircraft:nether_engine',
      optional: true,
      deps: ['melhorias', 'nether/chegada'],
      desc: ['O melhor motor: leva netherita, varas de blaze e creme de magma. Muito mais potência.'],
      tasks: [item('immersive_aircraft:nether_engine')],
      rewards: [levels(5)]
    }),
    quest('armas', {
      title: 'Armado até os dentes',
      icon: 'immersive_aircraft:rotary_cannon',
      optional: true,
      deps: ['melhorias'],
      desc: ['Na vaga de arma: &6Canhão giratório&r, &6Baía de bombas&r ou &6Besta pesada&r. Use com o botão de usar enquanto pilota. A munição vai no inventário do veículo.'],
      tasks: [item('immersive_aircraft:rotary_cannon')],
      rewards: [xp(200)]
    }),
    link('overworld/bussola_explorador')
  ]
}
