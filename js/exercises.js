// Animações em código — figura de lado olhando p/ direita, em coordenadas do mundo (quadro 100x100, chão em y=88).
// Cada frame descreve: hip [x,y], tronco (t = graus a partir de "pra cima") OU sh [x,y] (alvo do ombro),
// hd (inclinação da cabeça), e para cada membro um alvo de contato (IK) ou ângulos (FK):
//   braço da frente: hand [x,y] (+ep dobra do cotovelo) | a [ombro,antebraço]   braço de trás: fhand/fep | fa
//   perna da frente: foot [x,y] (+kp dobra do joelho)   | l [coxa,canela]        perna de trás: ffoot/fkp | fl
// Com IK, mãos e pés ficam exatamente onde o alvo manda (chão = y 85.5 no tornozelo; ponta do pé = 82), então nada voa.
// Ângulos FK: 0=baixo, 90=frente, 180=cima, -90=trás.  mirror = deitada de barriga pra cima.
// Membros de trás (far) copiam os da frente quando não especificados.

const EXERCISES = {
  // ---------- inferiores ----------
  squat: { name: "agachamento", muscles: "pernas e glúteos", img: "Bodyweight_Squat",
    tip: "pés na largura do ombro, joelhos na direção dos pés. desça como se fosse sentar, peito aberto, peso nos calcanhares.",
    cues: ["coloque o peso nos calcanhares e mantenha o peito aberto", "desça como se fosse sentar, joelhos alinhados com os pés", "suba contraindo o glúteo sem travar os joelhos"],
    anim: { speed: 0.9, frames: [
      { hip: [44, 50.5], t: 0, a: [80, 80], foot: [46, 85.5] },
      { hip: [32, 68], t: 35, a: [100, 100], foot: [46, 85.5] }] } },
  squatbook: { name: "agachamento com calcanhar elevado", muscles: "quadríceps e glúteos", equip: "livro",
    tip: "apoie os calcanhares em um livro grosso (ou 2 livros). ajuda quem tem pouca mobilidade no tornozelo e foca mais na frente da coxa.",
    cues: ["mantenha o tronco bem reto e sinta a frente da coxa trabalhar", "empurre o livro com os calcanhares para subir", "desça devagar controlando o movimento"],
    anim: { speed: 1.0, heelLift: true, prop: { type: "box", x: 43, w: 8, h: 4.5 }, frames: [
      { hip: [44, 48], t: 0, a: [75, 75], foot: [45, 81.2] },
      { hip: [34, 65.5], t: 22, a: [95, 95], foot: [45, 81.2] }] } },
  jumpsquat: { name: "agachamento com salto", muscles: "pernas e cardio", img: "Freehand_Jump_Squat",
    tip: "desça no agachamento e salte forte com os braços para cima. aterrisse suave, joelhos flexionados.",
    cues: ["aterrisse suave com os joelhos flexionados para amortecer", "use os braços para ganhar impulso no salto", "se cansar, faça sem salto mantendo o ritmo"],
    anim: { speed: 0.42, frames: [
      { hip: [33, 68], t: 32, a: [85, 85], foot: [46, 85.5] },
      { hip: [44, 48], t: 4, a: [130, 130], foot: [46, 83] },
      { hip: [44, 33], t: 0, a: [170, 170], foot: [46, 68.5] },
      { hip: [40, 56], t: 18, a: [90, 90], foot: [46, 85.5] }] } },
  bulgarian: { name: "agachamento búlgaro", muscles: "glúteos e coxas", equip: "cadeira ou sofá",
    tip: "apoie o peito do pé de trás numa cadeira/sofá. desça com a perna da frente até a coxa ficar quase paralela ao chão.",
    cues: ["desça com a perna da frente até a coxa ficar quase paralela ao chão", "empurre o chão pelo calcanhar da frente e mantenha o tronco firme", "controle a descida mantendo o joelho alinhado com o pé"],
    anim: { speed: 0.6, farFootDir: [-6.5, 0.5], prop: { type: "box", x: 18, w: 18, h: 20 }, frames: [
      { hip: [45, 52], t: 6, a: [30, 55], foot: [58, 85.5], kp: [1, -0.2], ffoot: [26, 65.5], fkp: [0.3, 1] },
      { hip: [45.5, 60], t: 10, a: [52, 72], foot: [58, 85.5], kp: [1, -0.2], ffoot: [26, 65.5], fkp: [0.2, 1] },
      { hip: [46, 68], t: 14, a: [75, 90], foot: [58, 85.5], kp: [1, -0.2], ffoot: [26, 65.5], fkp: [0.1, 1] },
      { hip: [45.5, 60], t: 10, a: [52, 72], foot: [58, 85.5], kp: [1, -0.2], ffoot: [26, 65.5], fkp: [0.2, 1] }] } },
  lunge: { name: "afundo", muscles: "pernas e glúteos", img: "Split_Squats",
    tip: "passo longo, tronco reto. desça o joelho de trás em direção ao chão sem encostar. empurre pelo calcanhar da frente para subir.",
    cues: ["desça o joelho de trás em direção ao chão mantendo o tronco reto", "empurre pelo calcanhar da perna da frente para subir", "mantenha o abdômen contraído para ter equilíbrio"],
    anim: { speed: 0.55, backToePlant: true, frames: [
      { hip: [46, 53.5], t: 0, a: [10, 35], foot: [60, 85.5], kp: [1, -0.2], ffoot: [30, 84.5], fkp: [0.4, 1] },
      { hip: [46, 61], t: 2, a: [35, 65], foot: [60.5, 85.5], kp: [1, -0.2], ffoot: [28.5, 83], fkp: [0.3, 1] },
      { hip: [46, 69], t: 3, a: [55, 85], foot: [61, 85.5], kp: [1, -0.2], ffoot: [27.5, 81.5], fkp: [0.2, 1] },
      { hip: [46, 61], t: 2, a: [35, 65], foot: [60.5, 85.5], kp: [1, -0.2], ffoot: [28.5, 83], fkp: [0.3, 1] }] } },
  wallsit: { name: "cadeirinha na parede", muscles: "coxas", equip: "parede",
    tip: "costas coladas na parede, joelhos em 90°, mãos nas coxas. segure! quanto mais baixo, mais difícil.",
    cues: ["mantenha as costas coladas na parede e respire devagar", "empurre os calcanhares contra o chão, você consegue segurar", "não apoie o peso das mãos nas coxas, deixe as pernas trabalharem"],
    anim: { speed: 1.6, prop: { type: "wall", x: 30, h: 70 }, frames: [
      { hip: [38, 67.5], t: 0, hand: [50, 64], ep: [-1, 0.3], foot: [56, 85.5], kp: [1, -1] },
      { hip: [38, 68.5], t: 0, hand: [50, 65], ep: [-1, 0.3], foot: [56, 85.5], kp: [1, -1] }] } },
  bridge: { name: "elevação de quadril", muscles: "glúteos", img: "Butt_Lift_Bridge",
    tip: "deitada, pés no chão e joelhos dobrados. suba o quadril apertando o glúteo no topo, desça devagar.",
    cues: ["aperte bem o glúteo no topo e segure um segundo antes de descer", "empurre o chão pelos calcanhares sem arquear demais a lombar", "desça devagar controlando o movimento"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [48, 81.5], sh: [74, 81.5], hd: 0, a: [-82, -82], foot: [26, 85.5], kp: [0, -1] },
      { hip: [48, 67], sh: [74, 81.5], hd: -28, a: [-82, -82], foot: [26, 85.5], kp: [0, -1] }] } },
  singlebridge: { name: "elevação de quadril unilateral", muscles: "glúteos", img: "Single_Leg_Glute_Bridge",
    tip: "mesma elevação, com uma perna esticada para cima. quadril alinhado, não deixe cair para o lado.",
    cues: ["empurre pelo calcanhar de apoio e aperte o glúteo no topo", "mantenha o quadril bem alinhado, sem deixar cair para o lado", "desça devagar controlando o movimento"],
    anim: { speed: 1.1, mirror: true, frames: [
      { hip: [48, 81.5], sh: [74, 81.5], hd: 0, a: [-82, -82], foot: [26, 85.5], kp: [0, -1], fl: [-168, -168] },
      { hip: [48, 67], sh: [74, 81.5], hd: -28, a: [-82, -82], foot: [26, 85.5], kp: [0, -1], fl: [-168, -168] }] } },
  donkey: { name: "coice de glúteo", muscles: "glúteos", img: "Glute_Kickback",
    tip: "em quatro apoios, mãos sob os ombros. chute o calcanhar para o teto mantendo o joelho dobrado e o abdômen firme.",
    cues: ["chute o calcanhar em direção ao teto mantendo o joelho dobrado", "mantenha o abdômen firme para não balançar a lombar", "subida controlada apertando bem o glúteo no topo"],
    anim: { speed: 0.46, frames: [
      { hip: [52, 66], sh: [78, 59], hd: 12, hand: [78, 85.5], ep: [-1, -0.5], foot: [32, 84.5], kp: [0.3, 1], ffoot: [32, 84.5], fkp: [0.3, 1] },
      { hip: [52, 66], sh: [78, 59], hd: 12, hand: [78, 85.5], ep: [-1, -0.5], foot: [24, 72], kp: [0, 1], ffoot: [32, 84.5], fkp: [0.3, 1] },
      { hip: [52, 66], sh: [78, 59], hd: 12, hand: [78, 85.5], ep: [-1, -0.5], foot: [28, 52], kp: [-0.4, 1], ffoot: [32, 84.5], fkp: [0.3, 1] },
      { hip: [52, 66], sh: [78, 59], hd: 12, hand: [78, 85.5], ep: [-1, -0.5], foot: [24, 72], kp: [0, 1], ffoot: [32, 84.5], fkp: [0.3, 1] }] } },
  goodmorning: { name: "bom dia (good morning)", muscles: "posterior de coxa e glúteos", primary: ["posterior"], secondary: ["glúteos", "lombar"],
    tip: "em pé, mãos atrás da cabeça e joelhos levemente destravados. empurre o quadril para trás inclinando o tronco com as costas retas até sentir alongar a posterior de coxa, e suba contraindo.",
    cues: ["mantenha as costas bem retas e empurre o quadril para trás", "sinta o alongamento na parte de trás da coxa antes de subir", "não dobre a lombar, pare onde a coluna continuar alinhada"],
    anim: { speed: 1.05, frames: [
      { hip: [46, 50], t: 0, hand: [41, 13], ep: [0.8, 0.3], foot: [46, 85.5], kp: [1, 0] },
      { hip: [34, 52], t: 74, hand: [65, 38], ep: [0.2, 1], foot: [46, 85.5], kp: [1, 0] }] } },
  singlerdl: { name: "stiff unilateral", muscles: "posterior de coxa e glúteos", primary: ["posterior"], secondary: ["glúteos", "core"],
    tip: "em pé numa perna só, joelho de apoio levemente dobrado. incline o tronco à frente enquanto estica a outra perna para trás mantendo o quadril alinhado.",
    cues: ["mantenha o quadril fechado, sem girar para o lado", "desça devagar sentindo a parte de trás da coxa de apoio trabalhar", "olhe para um ponto fixo no chão para ajudar no equilíbrio"],
    anim: { speed: 1.15, frames: [
      { hip: [48, 50], t: 4, a: [10, 10], foot: [48, 85.5], kp: [1, 0], fl: [-10, -10] },
      { hip: [44, 52], t: 78, a: [8, 8], foot: [48, 85.5], kp: [1, 0], fl: [-84, -84] }] } },
  bridgewalk: { name: "caminhada na ponte", muscles: "posterior de coxa e glúteos", primary: ["posterior"], secondary: ["glúteos", "core"],
    tip: "em elevação de quadril, mantenha o bumbum alto e dê passos curtos com os calcanhares para frente até quase esticar as pernas, depois volte.",
    cues: ["mantenha o quadril bem alto o tempo todo sem deixar cair", "caminhe pelos calcanhares sentindo a posterior de coxa queimar", "passos curtos e controlados, abdômen firme"],
    anim: { speed: 0.65, mirror: true, frames: [
      { hip: [48, 69], sh: [74, 81.5], hd: -25, a: [-82, -82], foot: [26, 85.5], kp: [0, -1], ffoot: [26, 85.5], fkp: [0, -1] },
      { hip: [48, 70], sh: [74, 81.5], hd: -23, a: [-82, -82], foot: [16, 85.5], kp: [0, -1], ffoot: [26, 85.5], fkp: [0, -1] },
      { hip: [48, 72], sh: [74, 81.5], hd: -20, a: [-82, -82], foot: [14, 85.5], kp: [0, -1], ffoot: [14, 85.5], fkp: [0, -1] },
      { hip: [48, 70], sh: [74, 81.5], hd: -23, a: [-82, -82], foot: [26, 85.5], kp: [0, -1], ffoot: [16, 85.5], fkp: [0, -1] }] } },
  clamshell: { name: "concha (abdutor)", muscles: "lateral da coxa e glúteo médio", primary: ["abdutores"], secondary: ["glúteos"],
    tip: "deitada de lado com joelhos dobrados e pés juntos. abra o joelho de cima em direção ao teto sem girar o quadril para trás e feche devagar.",
    cues: ["mantenha os pés colados e não deixe o quadril rolar para trás", "segure um segundo no topo sentindo a lateral do glúteo trabalhar", "desça devagar controlando o movimento"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [48, 81.5], sh: [74, 81.5], hd: 0, a: [-75, -75], l: [-100, 75], fl: [-100, 75] },
      { hip: [48, 81.5], sh: [74, 81.5], hd: 0, a: [-75, -75], l: [-145, 30], fl: [-100, 75] }] } },
  sidelyingraise: { name: "elevação lateral de perna", muscles: "lateral da coxa e abdutor", primary: ["abdutores"], secondary: ["glúteos", "core"],
    tip: "deitada de lado com o corpo em linha reta. eleve a perna de cima esticada para o teto com a ponta do pé apontando para frente, e desça devagar.",
    cues: ["mantenha a perna esticada e o quadril firme, sem jogar o tronco para trás", "subida e descida controladas, sem dar impulso", "sinta a lateral da coxa e do glúteo trabalharem"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [50, 81.5], sh: [76, 81.5], hd: 0, a: [-75, -75], l: [-92, -92], fl: [-90, -90] },
      { hip: [50, 81.5], sh: [76, 81.5], hd: 0, a: [-75, -75], l: [-140, -140], fl: [-90, -90] }] } },
  sumosquat: { name: "agachamento sumô", muscles: "interior da coxa (adutores) e glúteos", primary: ["adutores"], secondary: ["glúteos", "quadríceps"],
    tip: "pés bem afastados com as pontas apontando para fora. desça fundo mantendo o tronco ereto e os joelhos acompanhando a direção dos pés.",
    cues: ["empurre os joelhos para fora na direção das pontas dos pés", "mantenha o tronco bem reto e o peso nos calcanhares", "aperte bem a parte interna da coxa e o glúteo ao subir"],
    anim: { speed: 0.95, frames: [
      { hip: [48, 52], t: 0, a: [25, 75], foot: [58, 85.5], kp: [1, -0.2], ffoot: [38, 85.5], fkp: [-1, -0.2] },
      { hip: [48, 69], t: 10, a: [45, 95], foot: [58, 85.5], kp: [1, -0.3], ffoot: [38, 85.5], fkp: [-1, -0.3] }] } },
  innerthighraise: { name: "elevação de adutor deitada", muscles: "interior da coxa (adutores)", primary: ["adutores"], secondary: ["core"],
    tip: "deitada de lado, apoie a perna de cima dobrada à frente e mantenha a perna de baixo esticada. eleve a perna de baixo trabalhando o interior da coxa.",
    cues: ["suba a perna de baixo esticada contraindo a parte interna da coxa", "segure um instante no topo e desça sem relaxar totalmente no chão", "mantenha o quadril estável e o abdômen firme"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [50, 81.5], sh: [76, 81.5], hd: 0, a: [-75, -75], l: [-90, -90], ffoot: [34, 85.5], fkp: [0, -1] },
      { hip: [50, 81.5], sh: [76, 81.5], hd: 0, a: [-75, -75], l: [-122, -122], ffoot: [34, 85.5], fkp: [0, -1] }] } },

  // ---------- superiores ----------
  pushup: { name: "flexão", muscles: "peito, ombros e tríceps", img: "Pushups",
    tip: "mãos um pouco mais largas que os ombros, corpo em linha reta. desça o peito perto do chão, cotovelos a 45°.",
    cues: ["mantenha o corpo em linha reta e o abdômen contraído", "se ficar pesado, apoie os joelhos no chão e continue", "cotovelos a 45 graus, sem abrir demais para os lados"],
    anim: { speed: 1.0, frames: [
      { hip: [51.6, 69], sh: [75.8, 59.6], hand: [76, 85.5], ep: [-1, -0.6], foot: [18, 82] },
      { hip: [53.5, 76.2], sh: [79.2, 72], hand: [76, 85.5], ep: [-1, -0.5], foot: [18, 82] }] } },
  kneepush: { name: "flexão com joelhos", muscles: "peito e tríceps",
    tip: "joelhos no chão (use uma toalha), corpo reto dos joelhos à cabeça. mesma técnica da flexão normal, versão mais leve.",
    cues: ["mantenha o quadril alinhado dos joelhos até a cabeça", "desça o peito em direção ao chão e empurre com força", "solte o ar ao subir"],
    anim: { speed: 1.0, frames: [
      { hip: [54.9, 73.9], sh: [76.4, 59.3], hand: [76, 85.5], ep: [-1, -0.6], foot: [22, 84.5], kp: [0.3, 1] },
      { hip: [57.3, 79.1], sh: [82.3, 72], hand: [76, 85.5], ep: [-1, -0.5], foot: [22, 84.5], kp: [0.3, 1] }] } },
  closepush: { name: "flexão de tríceps", muscles: "tríceps e peito", img: "Push-Ups_-_Close_Triceps_Position",
    tip: "mãos juntas, logo abaixo do peito, cotovelos colados no corpo. desça devagar e empurre o chão.",
    cues: ["mantenha os cotovelos bem colados ao corpo", "se precisar, apoie os joelhos no chão para manter a técnica", "desça devagar sentindo o tríceps trabalhar"],
    anim: { speed: 1.0, frames: [
      { hip: [51.6, 69], sh: [75.8, 59.6], hand: [76, 85.5], ep: [-1, -0.2], foot: [18, 82] },
      { hip: [53.5, 76.2], sh: [79.2, 72], hand: [78, 85.5], ep: [-1, 0], foot: [18, 82] }] } },
  superman: { name: "superman", muscles: "costas e glúteos", img: "Superman",
    tip: "de barriga para baixo, braços à frente. levante braços e pernas juntos, olhar para o chão. segure 1 segundo no topo.",
    cues: ["mantenha o olhar voltado para o chão para proteger o pescoço", "segure um segundo no topo apertando glúteos e costas", "suba braços e pernas juntos sem dar tranco"],
    anim: { speed: 1.0, frames: [
      { hip: [42, 81.5], t: 90, a: [84, 84], l: [-92, -92] },
      { hip: [42, 81.5], t: 78, hd: -10, a: [110, 110], l: [-108, -108] }] } },
  birddog: { name: "cachorro e pássaro (alternando lados)", muscles: "costas, core e glúteos",
    tip: "em quatro apoios. estique o braço direito e a perna esquerda ao mesmo tempo, sem girar o quadril. alterne os lados.",
    cues: ["estique braço e perna opostos sem deixar o quadril girar", "mantenha o abdômen firme e o olhar para o chão", "faça o movimento devagar, priorizando o equilíbrio"],
    anim: { speed: 0.72, frames: [
      { hip: [40, 66], sh: [66, 61], a: [95, 95], fa: [-4, 4], l: [6, -86], fl: [-92, -92] },
      { hip: [40, 66], sh: [66, 61], a: [-4, 4], fa: [-4, 4], l: [6, -86], fl: [6, -86] },
      { hip: [40, 66], sh: [66, 61], a: [-4, 4], fa: [95, 95], l: [-92, -92], fl: [6, -86] },
      { hip: [40, 66], sh: [66, 61], a: [-4, 4], fa: [-4, 4], l: [6, -86], fl: [6, -86] }] } },
  wallpush: { name: "flexão na parede", muscles: "peito, ombros e tríceps", equip: "parede",
    tip: "mãos na parede na altura do peito, corpo inclinado e reto. dobre os cotovelos levando o peito perto da parede e empurre de volta. ótima 1ª etapa para evoluir na flexão!",
    cues: ["mantenha o corpo em linha reta dos pés à cabeça", "cotovelos apontando levemente para baixo, sem abrir demais", "quanto mais longe os pés da parede, mais desafiador fica"],
    anim: { speed: 1.0, prop: { type: "wall", x: 82, h: 74 }, frames: [
      { hip: [51, 51], t: 18, hand: [80, 31], ep: [-0.5, 1], foot: [38, 85.5], kp: [1, -0.1] },
      { hip: [58, 53], t: 28, hand: [80, 31], ep: [-0.8, 0.8], foot: [38, 85.5], kp: [1, -0.1] }] } },
  highplank: { name: "prancha alta", muscles: "core, ombros e braços",
    tip: "mãos apoiadas sob os ombros, braços esticados e corpo reto da cabeça aos calcanhares. fortalece ombros e core para evoluir na flexão!",
    cues: ["empurre o chão com as mãos mantendo os ombros firmes", "contraia o abdômen e o glúteo sem deixar o quadril cair", "respire devagar e segure a postura"],
    anim: { speed: 1.8, frames: [
      { hip: [48, 68.5], sh: [72, 59.5], hand: [73, 85.5], ep: [-1, -0.2], foot: [15, 82.5] },
      { hip: [48, 67.5], sh: [72, 58.5], hand: [73, 85.5], ep: [-1, -0.2], foot: [15, 82.5] }] } },
  wormpush: { name: "flexão minhoca", muscles: "peito, ombros e tríceps",
    tip: "da prancha alta, desça devagar até o chão; para subir, empurre primeiro o peito e depois eleve o quadril de volta à prancha. ótima ponte antes da flexão com joelhos!",
    cues: ["controle bem a descida até o peito tocar o chão", "suba primeiro o peito e depois traga o quadril junto", "mantenha os cotovelos perto do corpo, apontando para trás"],
    anim: { speed: 0.72, frames: [
      { hip: [48, 68.5], sh: [72, 59.5], hand: [73, 85.5], ep: [-1, -0.4], foot: [15, 82.5] },
      { hip: [48, 81.5], sh: [74, 80.5], hand: [73, 85.5], ep: [-1, -0.8], foot: [13, 84.5] },
      { hip: [46, 81.5], sh: [68, 64], hd: -12, hand: [73, 85.5], ep: [-1, -0.3], foot: [13, 84.5] },
      { hip: [48, 68.5], sh: [72, 59.5], hand: [73, 85.5], ep: [-1, -0.4], foot: [15, 82.5] }] } },
  dips: { name: "tríceps no banco", muscles: "tríceps e ombros", img: "Bench_Dips", equip: "cadeira ou sofá",
    tip: "mãos apoiadas na borda de uma cadeira firme ou sofá, costas próximas ao apoio. desça dobrando os cotovelos para trás e empurre para subir.",
    cues: ["mantenha as costas bem próximas da cadeira durante toda a descida", "aponte os cotovelos para trás, sem abrir para os lados", "para deixar mais leve, aproxime um pouco os pés"],
    anim: { speed: 0.95, prop: { type: "box", x: 19, w: 20, h: 24 }, frames: [
      { hip: [40, 66], t: -8, hand: [28, 64], ep: [-1, -0.2], foot: [68, 85.5], kp: [1, -0.4] },
      { hip: [40, 77], t: -6, hand: [28, 64], ep: [-1, -0.3], foot: [68, 85.5], kp: [1, -0.6] }] } },
  inclinepush: { name: "flexão inclinada", muscles: "peito, ombros e tríceps", img: "Incline_Push-Up", equip: "cadeira ou sofá",
    tip: "mãos apoiadas na borda da cadeira ou sofá, corpo em linha reta. desça o peito em direção ao apoio e empurre de volta.",
    cues: ["mantenha o corpo reto dos pés à cabeça, sem deixar o quadril cair", "cotovelos a 45 graus na descida", "solte o ar ao empurrar para subir"],
    anim: { speed: 1.0, prop: { type: "box", x: 82, w: 18, h: 24 }, frames: [
      { hip: [49, 57], sh: [71, 42.5], hand: [74, 64], ep: [-1, -0.5], foot: [22, 82.5] },
      { hip: [53, 64], sh: [75, 51], hand: [74, 64], ep: [-1, -0.5], foot: [22, 82.5] }] } },

  // ---------- cardio ----------
  highknees: { name: "joelho alto (alternando pernas)", muscles: "cardio", img: "Fast_Skipping",
    tip: "corra no lugar levando o joelho na altura do quadril. braços acompanham, abdômen firme.",
    cues: ["eleve bem os joelhos até a altura do quadril", "use os braços no ritmo e mantenha o abdômen firme", "se precisar diminuir o impacto, faça marchando rápido"],
    anim: { speed: 0.28, frames: [
      { hip: [48, 50], t: 4, hand: [34, 42], ep: [-1, 0.2], fhand: [64, 30], fep: [0.3, 1], foot: [58, 68], kp: [1, -0.3], ffoot: [46, 85.5], fkp: [1, 0] },
      { hip: [48, 51], t: 3, hand: [48, 42], ep: [-1, 0.3], fhand: [48, 42], fep: [-1, 0.3], foot: [48, 85.5], kp: [1, 0], ffoot: [46, 85.5], fkp: [1, 0] },
      { hip: [48, 50], t: 4, hand: [64, 30], ep: [0.3, 1], fhand: [34, 42], fep: [-1, 0.2], foot: [46, 85.5], kp: [1, 0], ffoot: [58, 68], fkp: [1, -0.3] },
      { hip: [48, 51], t: 3, hand: [48, 42], ep: [-1, 0.3], fhand: [48, 42], fep: [-1, 0.3], foot: [46, 85.5], kp: [1, 0], ffoot: [48, 85.5], fkp: [1, 0] }] } },
  buttkick: { name: "calcanhar no glúteo (alternando)", muscles: "cardio e posteriores", img: "Single_Leg_Butt_Kick",
    tip: "corrida no lugar chutando o calcanhar em direção ao bumbum. mantenha o ritmo e o tronco alto.",
    cues: ["tente encostar o calcanhar no glúteo mantendo o tronco alto", "aterrisse na ponta dos pés, leve e constante", "mantenha a respiração no ritmo"],
    anim: { speed: 0.28, frames: [
      { hip: [48, 50], t: 0, hand: [36, 40], ep: [-1, 0.3], fhand: [62, 32], fep: [0.2, 1], foot: [40, 56], kp: [0.3, 1], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 51], t: 0, hand: [48, 42], ep: [-1, 0.3], fhand: [48, 42], fep: [-1, 0.3], foot: [47, 85.5], kp: [1, 0], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 50], t: 0, hand: [62, 32], ep: [0.2, 1], fhand: [36, 40], fep: [-1, 0.3], foot: [48, 85.5], kp: [1, 0], ffoot: [40, 56], fkp: [0.3, 1] },
      { hip: [48, 51], t: 0, hand: [48, 42], ep: [-1, 0.3], fhand: [48, 42], fep: [-1, 0.3], foot: [48, 85.5], kp: [1, 0], ffoot: [47, 85.5], fkp: [1, 0] }] } },
  kneetuck: { name: "salto com joelhos ao peito", muscles: "cardio e core", img: "Knee_Tuck_Jump",
    tip: "salte e traga os dois joelhos em direção ao peito. aterrisse macio e já repita.",
    cues: ["aterrisse macio dobrando os joelhos para amortecer", "puxe os joelhos em direção ao peito com o abdômen firme", "se cansar, faça um agachamento rápido sem salto"],
    anim: { speed: 0.42, frames: [
      { hip: [42, 65], t: 26, a: [-35, -25], foot: [48, 85.5], kp: [1, -0.2] },
      { hip: [46, 46], t: 4, a: [80, 110], foot: [48, 81], kp: [1, -0.1] },
      { hip: [46, 36], t: 12, a: [30, 95], foot: [50, 56], kp: [1, -0.6] },
      { hip: [45, 56], t: 18, a: [25, 50], foot: [48, 85.5], kp: [1, -0.2] }] } },
  climbers: { name: "escalador (alternando pernas)", muscles: "core e cardio", img: "Mountain_Climbers",
    tip: "posição de prancha alta. alterne os joelhos em direção ao peito rápido, quadril baixo.",
    cues: ["mantenha o quadril baixo e os ombros alinhados sobre as mãos", "puxe os joelhos em direção ao peito com o abdômen travado", "mantenha o ritmo firme sem deixar o quadril subir"],
    anim: { speed: 0.55, frames: [
      { hip: [46, 65], sh: [72, 59.5], hand: [73, 85.5], ep: [-1, -0.3], l: [-62, -62], fl: [62, -85] },
      { hip: [46, 65], sh: [72, 59.5], hand: [73, 85.5], ep: [-1, -0.3], l: [-62, -62], fl: [-60, -60] },
      { hip: [46, 65], sh: [72, 59.5], hand: [73, 85.5], ep: [-1, -0.3], l: [62, -85], fl: [-62, -62] },
      { hip: [46, 65], sh: [72, 59.5], hand: [73, 85.5], ep: [-1, -0.3], l: [-60, -60], fl: [-62, -62] }] } },
  burpee: { name: "burpee", muscles: "corpo todo",
    tip: "agache, apoie as mãos, salte os pés para trás (prancha), volte e salte para cima. versão leve: sem o salto.",
    cues: ["se ficar muito intenso, faça caminhando os pés para trás sem saltar", "mantenha o abdômen firme quando cair na prancha", "mantenha um ritmo constante até o fim"],
    anim: { speed: 0.62, frames: [
      { hip: [46, 50.5], t: 0, a: [0, 0], foot: [46, 85.5] },
      { hip: [42, 72], sh: [66, 62], hand: [72, 85.5], ep: [-1, 0.2], foot: [50, 85.5], kp: [1, -0.3] },
      { hip: [47.8, 68.9], sh: [72, 59.5], hand: [72, 85.5], ep: [-1, -0.3], foot: [14.2, 82] },
      { hip: [42, 72], sh: [66, 62], hand: [72, 85.5], ep: [-1, 0.2], foot: [50, 85.5], kp: [1, -0.3] },
      { hip: [46, 40], t: 0, a: [165, 165], foot: [46, 70] }] } },
  starjump: { name: "salto estrela", muscles: "cardio e corpo todo", img: "Star_Jump",
    tip: "agache fechando o corpo e salte abrindo braços e pernas no ar como uma estrela. aterrisse suave e repita.",
    cues: ["aterrisse macio dobrando os joelhos para amortecer o impacto", "abra bem braços e pernas no ponto mais alto do salto", "se cansar, faça polichinelos mantendo o ritmo"],
    anim: { speed: 0.38, frames: [
      { hip: [42, 68], t: 30, a: [25, 25], foot: [48, 85.5], kp: [1, -0.2] },
      { hip: [48, 48], t: 0, a: [110, 110], foot: [54, 80], kp: [1, 0], ffoot: [42, 80], fkp: [1, 0] },
      { hip: [48, 34], t: -4, a: [162, 162], fa: [202, 202], foot: [62, 66], kp: [1, 0], ffoot: [34, 66], fkp: [1, 0] },
      { hip: [45, 58], t: 18, a: [45, 45], foot: [48, 85.5], kp: [1, -0.2] }] } },

  // ---------- abdômen ----------
  crunch: { name: "abdominal", muscles: "abdômen", img: "Crunches",
    tip: "deitada, joelhos dobrados. suba só os ombros tirando as escápulas do chão, sem puxar o pescoço.",
    cues: ["solte o ar ao subir e não puxe o pescoço", "tire apenas os ombros do chão contraindo bem a barriga", "queixo afastado do peito, olhar para o teto"],
    anim: { speed: 0.9, mirror: true, frames: [
      { hip: [40, 82], t: 90, a: [-82, -82], foot: [22, 85.5], kp: [0, -1] },
      { hip: [40, 82], t: 58, hd: -8, a: [-100, -100], foot: [22, 85.5], kp: [0, -1] }] } },
  toereach: { name: "alcançar os pés", muscles: "abdômen", img: "Toe_Touchers",
    tip: "deitada, pernas esticadas para cima. suba os ombros do chão e estique os braços em direção aos pés.",
    cues: ["solte o ar enquanto sobe tentando alcançar a ponta dos pés", "mantenha a lombar apoiada no chão", "controle a descida sem despencar os ombros"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [40, 82], t: 90, a: [180, 180], l: [172, 172] },
      { hip: [40, 82], t: 58, hd: -8, hand: [46, 48], ep: [0.5, 0], l: [172, 172] }] } },
  legraise: { name: "elevação de pernas", muscles: "abdômen inferior", img: "Flat_Bench_Lying_Leg_Raise",
    tip: "lombar colada no chão. suba as pernas esticadas até 90° e desça devagar sem encostar no chão.",
    cues: ["mantenha a lombar bem colada no chão o tempo todo", "desça as pernas devagar sem encostar os pés no chão", "se a lombar levantar, dobre levemente os joelhos"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [52, 82], t: 90, a: [-82, -82], l: [-88, -88] },
      { hip: [52, 82], t: 90, a: [-82, -82], l: [-175, -175] }] } },
  flutter: { name: "tesoura (alternando pernas)", muscles: "abdômen inferior", img: "Flutter_Kicks",
    tip: "pernas esticadas e baixas, alternando para cima e para baixo. lombar sempre no chão.",
    cues: ["mantenha a lombar colada no chão, se precisar suba um pouco mais as pernas", "movimentos curtos e constantes com o abdômen travado", "não prenda a respiração"],
    anim: { speed: 0.35, mirror: true, frames: [
      { hip: [52, 82], t: 90, a: [-82, -82], l: [-105, -105], fl: [-125, -125] },
      { hip: [52, 82], t: 90, a: [-82, -82], l: [-125, -125], fl: [-105, -105] }] } },
  plank: { name: "prancha", muscles: "core", img: "Plank",
    tip: "antebraços no chão, cotovelos sob os ombros. corpo reto da cabeça aos calcanhares, abdômen e glúteo contraídos.",
    cues: ["contraia o abdômen e o glúteo, corpo em linha reta", "se você não conseguir mais, use os joelhos de apoio", "respire devagar e não deixe o quadril cair"],
    anim: { speed: 1.6, frames: [
      { hip: [46.5, 75.3], sh: [72, 70.5], hand: [85, 84.5], ep: [-0.5, 1], foot: [11.1, 82] },
      { hip: [46.5, 74.3], sh: [72, 69.5], hand: [85, 84.5], ep: [-0.5, 1], foot: [11.1, 82] }] } },
  russiantwist: { name: "torção russa (alternando lados)", muscles: "oblíquos e abdômen", img: "Russian_Twist",
    tip: "sentada com o tronco levemente inclinado para trás e joelhos dobrados. gire o tronco levando as mãos de um lado para o outro.",
    cues: ["gire o tronco inteiro acompanhando as mãos com o olhar", "mantenha o abdômen contraído e as costas alinhadas", "para facilitar, apoie os calcanhares no chão"],
    anim: { speed: 0.45, frames: [
      { hip: [42, 81], t: -34, hand: [52, 78], ep: [-1, 0.4], fhand: [50, 76], fep: [-1, 0.4], foot: [72, 78], kp: [1, -1] },
      { hip: [42, 81], t: -32, hand: [42, 73], ep: [-0.5, 1], fhand: [42, 73], fep: [-0.5, 1], foot: [72, 78], kp: [1, -1] },
      { hip: [42, 81], t: -36, hand: [26, 79], ep: [-1, -0.2], fhand: [28, 77], fep: [-1, -0.2], foot: [72, 78], kp: [1, -1] },
      { hip: [42, 81], t: -32, hand: [42, 73], ep: [-0.5, 1], fhand: [42, 73], fep: [-0.5, 1], foot: [72, 78], kp: [1, -1] }] } },
  revcrunch: { name: "abdominal reverso", muscles: "abdômen inferior", img: "Reverse_Crunch",
    tip: "deitada de costas, joelhos dobrados. puxe os joelhos em direção ao peito tirando o quadril do chão e desça devagar.",
    cues: ["use a força da parte baixa do abdômen para tirar o quadril do chão", "desça devagar sem deixar a lombar descolar", "solte o ar enquanto traz os joelhos ao peito"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [-82, -82], l: [-155, -75] },
      { hip: [49, 74], sh: [72, 81.5], hd: -18, a: [-82, -82], l: [-220, -50] }] } },
  sideplank: { name: "prancha lateral", muscles: "oblíquos e core", img: "Side_Bridge",
    tip: "de lado, apoie o antebraço sob o ombro e eleve o quadril mantendo o corpo em linha reta. estique o outro braço para cima.",
    cues: ["empurre o quadril para cima mantendo o corpo em linha reta", "se precisar, apoie o joelho de baixo no chão", "respire devagar mantendo o abdômen travado"],
    anim: { speed: 1.8, frames: [
      { hip: [46, 70], sh: [72, 64], a: [175, 175], fhand: [84, 84.5], fep: [-0.4, 1], foot: [13, 83] },
      { hip: [46, 68.5], sh: [72, 62.5], a: [175, 175], fhand: [84, 84.5], fep: [-0.4, 1], foot: [13, 83] }] } },
  deadbug: { name: "inseto morto (alternando lados)", muscles: "core e abdômen", img: "Dead_Bug",
    tip: "deitada de costas com a lombar colada no chão, braços para o teto e joelhos a 90°. estenda um braço atrás da cabeça e a perna oposta à frente, alternando. excelente base para calistenia!",
    cues: ["mantenha a lombar bem colada no chão o tempo todo", "faça o movimento devagar, estendendo braço e perna opostos", "solte o ar enquanto estende a perna"],
    anim: { speed: 0.72, mirror: true, frames: [
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [105, 105], fa: [180, 180], l: [-175, -90], fl: [-105, -105] },
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [180, 180], fa: [180, 180], l: [-175, -90], fl: [-175, -90] },
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [180, 180], fa: [105, 105], l: [-105, -105], fl: [-175, -90] },
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [180, 180], fa: [180, 180], l: [-175, -90], fl: [-175, -90] }] } },
  heeltap: { name: "marcha deitada (alternando pernas)", muscles: "abdômen inferior",
    tip: "deitada com joelhos dobrados a 90° e lombar firme no chão. desça um pé de cada vez tocando de leve o calcanhar no chão e volte. ótima progressão para elevação de pernas!",
    cues: ["não deixe a lombar descolar do chão quando o pé descer", "toque o calcanhar bem de leve e suba controlando pelo abdômen", "mantenha a respiração calma e constante"],
    anim: { speed: 0.62, mirror: true, frames: [
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [-82, -82], l: [-120, -45], fl: [-175, -90] },
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [-82, -82], l: [-175, -90], fl: [-175, -90] },
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [-82, -82], l: [-175, -90], fl: [-120, -45] },
      { hip: [46, 81.5], sh: [72, 81.5], hd: 0, a: [-82, -82], l: [-175, -90], fl: [-175, -90] }] } },
  kneecrunch: { name: "mini abdominal (mãos nos joelhos)", muscles: "abdômen",
    tip: "deitada, pés no chão e mãos apoiadas nas coxas. deslize as mãos até os joelhos tirando só o topo dos ombros do chão, sem forçar o pescoço.",
    cues: ["solte o ar ao deslizar as mãos em direção aos joelhos", "mantenha o queixo afastado do peito, olhando para o teto", "movimento curto e controlado, sentindo a barriga contrair"],
    anim: { speed: 1.0, mirror: true, frames: [
      { hip: [40, 82], t: 90, a: [-92, -92], foot: [22, 85.5], kp: [0, -1] },
      { hip: [40, 82], t: 72, hd: -6, a: [-110, -110], foot: [22, 85.5], kp: [0, -1] }] } },

  // ---------- alongamentos ----------
  childs: { name: "postura da criança", muscles: "costas e quadril", img: "Childs_Pose", stretch: true,
    tip: "sente nos calcanhares e leve os braços à frente, testa para o chão. respire fundo e relaxe.",
    cues: ["respire fundo e solte o peso do corpo em direção ao chão"],
    anim: { speed: 2.0, frames: [
      { hip: [26, 76], sh: [51, 75], hd: -4, hand: [77, 85.5], ep: [0, -0.5], foot: [20, 85.5], kp: [1, 0.4] },
      { hip: [26, 76], sh: [52, 78], hd: 0, hand: [80, 85.5], ep: [0, -0.5], foot: [20, 85.5], kp: [1, 0.4] }] } },
  hipflexor: { name: "flexor do quadril", muscles: "quadril e coxa", img: "Kneeling_Hip_Flexor", stretch: true,
    tip: "um joelho no chão, outro à frente. empurre o quadril para frente com o tronco alto.",
    cues: ["empurre o quadril suavemente para frente mantendo o tronco alto"],
    anim: { speed: 2.0, frames: [
      { hip: [40, 67], t: 0, a: [25, 50], foot: [62, 85.5], kp: [1, -0.2], ffoot: [20, 84.5], fkp: [0.4, 1] },
      { hip: [47, 69], t: -6, a: [165, 165], foot: [62, 85.5], kp: [1, -0.2], ffoot: [20, 84.5], fkp: [0.4, 1] }] } },
  hamstring: { name: "posterior de coxa sentada", muscles: "posterior de coxa", img: "Seated_Floor_Hamstring_Stretch", stretch: true,
    tip: "sentada, pernas esticadas. incline o tronco à frente com as costas retas, buscando os pés.",
    cues: ["solte o ar e tente avançar mais um pouquinho mantendo as costas retas"],
    anim: { speed: 2.0, frames: [
      { hip: [26, 82], t: 4, a: [35, 60], l: [88, 88] },
      { hip: [26, 82], t: 56, hd: 6, a: [48, 54], l: [88, 88] }] } },
  quad: { name: "frente da coxa em pé", muscles: "quadríceps", stretch: true,
    tip: "em pé, segure o pé atrás e leve o calcanhar ao glúteo, joelhos juntos. apoie na parede se precisar.",
    cues: ["mantenha os joelhos bem próximos e o tronco ereto"],
    anim: { speed: 2.0, frames: [
      { hip: [48, 51], t: 0, hand: [36.6, 56.3], ep: [-1, 0.2], fa: [30, 45], l: [4, -135], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 51], t: -3, hand: [40.4, 53.6], ep: [-1, 0.2], fa: [35, 50], l: [6, -148], ffoot: [48, 85.5], fkp: [1, 0] }] } },
  chest: { name: "abertura de peito", muscles: "peito e ombros", img: "Dynamic_Chest_Stretch", stretch: true,
    tip: "entrelace as mãos atrás das costas, estique os braços e levante-os abrindo o peito. ombros longe das orelhas.",
    cues: ["afaste os ombros das orelhas, abra bem o peito e respire fundo"],
    anim: { speed: 2.0, frames: [
      { hip: [48, 49.6], t: 0, a: [-18, -18], foot: [48, 85.5] },
      { hip: [48, 49.6], t: -10, hd: -8, a: [-55, -55], foot: [48, 85.5] }] } },
  reach: { name: "alongamento para o alto", muscles: "tronco e ombros", img: "Upward_Stretch", stretch: true,
    tip: "entrelace as mãos, estique os braços para cima e alongue a coluna. respire fundo.",
    cues: ["cresça os braços em direção ao teto e respire bem fundo"],
    anim: { speed: 2.0, frames: [
      { hip: [48, 49.6], t: 0, a: [35, 35], foot: [48, 85.5] },
      { hip: [48, 49.6], t: -5, a: [174, 174], foot: [48, 85.5] }] } },
  kneechest: { name: "joelho ao peito", muscles: "lombar e glúteos", img: "One_Knee_To_Chest", stretch: true,
    tip: "deitada, abrace um joelho contra o peito e mantenha a outra perna esticada.",
    cues: ["abrace o joelho suavemente contra o peito e relaxe os ombros"],
    anim: { speed: 2.0, mirror: true, frames: [
      { hip: [40, 82], t: 90, hand: [47.6, 65.7], ep: [0, 1], l: [155, -55], fl: [-90, -90] },
      { hip: [40, 82], t: 90, hand: [51.1, 67.8], ep: [0, 1], l: [142, -62], fl: [-90, -90] }] } },
  calf: { name: "panturrilha na parede", muscles: "panturrilha", img: "Standing_Gastrocnemius_Calf_Stretch", stretch: true, equip: "parede",
    tip: "mãos na parede, uma perna para trás com o calcanhar no chão. incline o corpo para frente.",
    cues: ["mantenha o calcanhar de trás firme no chão e respire fundo"],
    anim: { speed: 2.0, prop: { type: "wall", x: 82, h: 72 }, frames: [
      { hip: [46, 54], t: 20, hand: [80, 34], ep: [-0.3, 1], foot: [28, 85.5], kp: [1, -0.2], ffoot: [56, 85.5], fkp: [1, -0.3] },
      { hip: [51, 56], t: 28, hand: [80, 34], ep: [-0.3, 1], foot: [28, 85.5], kp: [1, -0.2], ffoot: [56, 85.5], fkp: [1, -0.3] }] } },
  cobra: { name: "cobra", muscles: "abdômen e coluna", stretch: true,
    tip: "de barriga para baixo, mãos sob os ombros. empurre o chão e abra o peito, quadril colado. sem forçar a lombar.",
    cues: ["relaxe os ombros longe das orelhas e respire fundo sem forçar a lombar"],
    anim: { speed: 2.0, frames: [
      { hip: [42, 81.5], t: 88, hand: [62, 85.5], ep: [-1, -0.3], l: [-90, -90] },
      { hip: [42, 81.5], t: 40, hd: -15, hand: [60, 85.5], ep: [-1, -0.3], l: [-90, -90] }] } },
  tricepstretch: { name: "alongamento de tríceps", muscles: "tríceps e ombros", img: "Overhead_Triceps", stretch: true,
    tip: "em pé, dobre um braço levando a mão entre as escápulas e use a outra mão para puxar suavemente o cotovelo.",
    cues: ["puxe o cotovelo suavemente mantendo o peito aberto e o pescoço relaxado"],
    anim: { speed: 2.0, frames: [
      { hip: [48, 49.6], t: 0, a: [165, -8], fhand: [50, 10], fep: [1, -0.5], foot: [48, 85.5] },
      { hip: [48, 49.6], t: -4, a: [172, -16], fhand: [48, 9.5], fep: [1, -0.5], foot: [48, 85.5] }] } },

  // ---------- aquecimento ----------
  jumpingjacks: { name: "polichinelo", muscles: "corpo todo e cardio",
    tip: "salte abrindo as pernas e elevando os braços acima da cabeça, depois volte fechando. ritmo leve e constante.",
    cues: ["mantenha a respiração constante e aterrisse suave na ponta dos pés", "eleve bem os braços acima da cabeça para aquecer os ombros", "se preferir sem impacto, dê um passo para o lado de cada vez"],
    anim: { speed: 0.34, frames: [
      { hip: [48, 49.8], t: 0, a: [6, 6], foot: [48, 85.5], kp: [1, 0], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 44], t: 0, a: [95, 95], foot: [54, 78], kp: [1, 0], ffoot: [42, 78], fkp: [1, 0] },
      { hip: [48, 51], t: 0, a: [172, 172], foot: [56, 85.5], kp: [1, 0], ffoot: [40, 85.5], fkp: [1, 0] },
      { hip: [48, 44], t: 0, a: [85, 85], foot: [50, 78], kp: [1, 0], ffoot: [46, 78], fkp: [1, 0] }] } },
  armcircles: { name: "círculos com os braços", muscles: "ombros e braços", img: "Arm_Circles",
    tip: "em pé com postura firme, faça círculos amplos e controlados com os braços esticados para aquecer os ombros.",
    cues: ["faça círculos amplos mantendo os ombros longe das orelhas", "inverta o sentido dos círculos na metade do tempo", "mantenha o abdômen firme sem balançar o tronco"],
    anim: { speed: 1.4, linear: true, frames: [
      { hip: [48, 49.6], t: 0, a: [0, 0], fa: [22, 22], foot: [48, 85.5] },
      { hip: [48, 49.6], t: 0, a: [360, 360], fa: [382, 382], foot: [48, 85.5] }] } },
  squatreach: { name: "agachamento com elevação", muscles: "pernas, quadril e ombros",
    tip: "faça um agachamento leve e suba esticando os braços lá para o alto, alongando todo o corpo.",
    cues: ["desça leve no agachamento e cresça os braços até o teto ao subir", "peso nos calcanhares e movimento fluido", "respire fundo abrindo o peito no topo"],
    anim: { speed: 0.55, frames: [
      { hip: [46, 49.6], t: -4, a: [172, 172], foot: [48, 85.5] },
      { hip: [40, 58], t: 18, a: [80, 80], foot: [48, 85.5] },
      { hip: [35, 65], t: 30, a: [20, 20], foot: [48, 85.5] },
      { hip: [40, 58], t: 18, a: [95, 95], foot: [48, 85.5] }] } },
  inchworm: { name: "minhoca (inchworm)", muscles: "corpo todo e mobilidade", img: "Inchworm",
    tip: "incline o tronco levando as mãos ao chão, caminhe com as mãos até a prancha alta e volte devagar até ficar em pé.",
    cues: ["mantenha o abdômen firme quando chegar na prancha alta", "se precisar, dobre levemente os joelhos ao levar as mãos ao chão", "faça o movimento sem pressa para aquecer bem"],
    anim: { speed: 0.7, frames: [
      { hip: [34, 49.6], t: 0, a: [8, 8], foot: [34, 85.5] },
      { hip: [32, 54], t: 112, hd: 8, hand: [48, 85.5], ep: [-1, -0.2], foot: [34, 85.5] },
      { hip: [50, 68], sh: [75, 59.5], hand: [76, 85.5], ep: [-1, -0.3], foot: [18, 82.5] },
      { hip: [32, 54], t: 112, hd: 8, hand: [48, 85.5], ep: [-1, -0.2], foot: [34, 85.5] }] } },
  catcow: { name: "gato e vaca", muscles: "coluna e ombros", img: "Cat_Stretch",
    tip: "em quatro apoios, alterne entre arredondar bem as costas olhando para baixo e abrir o peito olhando para frente.",
    cues: ["solte o ar arredondando as costas e inspire abrindo o peito", "mova a coluna devagar, vértebra por vértebra", "mantenha as mãos alinhadas abaixo dos ombros"],
    anim: { speed: 1.4, frames: [
      { hip: [36, 66], sh: [62, 59.5], hd: 36, hand: [64, 85.5], ep: [-1, -0.2], foot: [19, 85], kp: [0.5, 1] },
      { hip: [36, 68.5], sh: [62, 65], hd: -28, hand: [64, 85.5], ep: [-1, -0.2], foot: [19, 85], kp: [0.5, 1] }] } },
  legswing: { name: "balanço de perna", muscles: "quadril e pernas",
    tip: "em pé com o tronco firme, balance uma perna esticada para frente e para trás de forma controlada. apoie na parede se precisar.",
    cues: ["balance a perna de forma controlada sem arquear a lombar", "aumente a amplitude aos poucos conforme o quadril aquece", "mantenha o abdômen contraído para ter equilíbrio"],
    anim: { speed: 0.55, frames: [
      { hip: [48, 49.6], t: 0, a: [20, 45], fa: [-15, 10], l: [58, 58], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 49.6], t: 0, a: [5, 25], fa: [5, 25], l: [5, 5], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 49.6], t: 5, a: [-15, 10], fa: [25, 45], l: [-42, -42], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 49.6], t: 0, a: [5, 25], fa: [5, 25], l: [5, 5], ffoot: [48, 85.5], fkp: [1, 0] }] } },
  march: { name: "marcha ativa (alternando)", muscles: "corpo todo e cardio",
    tip: "marche no lugar elevando os joelhos de forma confortável e movimentando os braços para elevar os batimentos.",
    cues: ["eleve os joelhos no ritmo e balance os braços naturalmente", "mantenha a postura alta e respire fundo", "ritmo leve e contínuo para preparar o corpo"],
    anim: { speed: 0.36, frames: [
      { hip: [48, 50], t: 2, hand: [36, 42], ep: [-1, 0.3], fhand: [60, 34], fep: [0.2, 1], foot: [55, 72], kp: [1, -0.3], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 50], t: 1, hand: [48, 44], ep: [-1, 0.3], fhand: [48, 44], fep: [-1, 0.3], foot: [48, 85.5], kp: [1, 0], ffoot: [48, 85.5], fkp: [1, 0] },
      { hip: [48, 50], t: 2, hand: [60, 34], ep: [0.2, 1], fhand: [36, 42], fep: [-1, 0.3], foot: [48, 85.5], kp: [1, 0], ffoot: [55, 72], fkp: [1, -0.3] },
      { hip: [48, 50], t: 1, hand: [48, 44], ep: [-1, 0.3], fhand: [48, 44], fep: [-1, 0.3], foot: [48, 85.5], kp: [1, 0], ffoot: [48, 85.5], fkp: [1, 0] }] } },
};

// Gera variantes direita e esquerda para exercícios unilaterais (sem duplicar animações)
[
  ["bulgarian", "perna direita", "perna esquerda"],
  ["lunge", "perna direita", "perna esquerda"],
  ["singlebridge", "perna direita", "perna esquerda"],
  ["donkey", "perna direita", "perna esquerda"],
  ["singlerdl", "perna direita", "perna esquerda"],
  ["clamshell", "lado direito", "lado esquerdo"],
  ["sidelyingraise", "perna direita", "perna esquerda"],
  ["innerthighraise", "perna direita", "perna esquerda"],
  ["legswing", "perna direita", "perna esquerda"],
  ["sideplank", "lado direito", "lado esquerdo"],
  ["tricepstretch", "braço direito", "braço esquerdo"],
  ["quad", "direita", "esquerda"],
  ["hipflexor", "direita", "esquerda"],
  ["kneechest", "direita", "esquerda"],
  ["calf", "direita", "esquerda"],
].forEach(([id, r, l]) => {
  const b = EXERCISES[id];
  EXERCISES[id + "_r"] = { ...b, name: `${b.name} (${r})`, side: r };
  EXERCISES[id + "_l"] = { ...b, name: `${b.name} (${l})`, side: l };
});
