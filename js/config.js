// Configuracao e balanceamento do Fazenda Orbital (dados puros, sem logica de jogo)
const CONFIG_IRR = ['sprinkler', 'drip', 'rotary', 'cloud'];
export const CONFIG = {
  version: 5,
  player: { height: 1.7, speed: 5.4, runMultiplier: 1.65 },
  start: { money: 120, water: 10, maxWater: 10, energy: 20, speedLevel: 1, yieldLevel: 1 },
  hotbarPageSize: 9,
  dayLength: 300,
  baseStockLimit: 100,
  baseMaxEnergy: 100,
  islandLevel: 8,
  island: { x: -40, z: -200, radius: 44 },
  crystalPrice: 70,
  farmArea: { x0: -100, x1: -10, z0: -100, z1: 14 },

  cropOrder: ['lettuce', 'strawberry', 'carrot', 'corn', 'tomato', 'mushroom', 'grape', 'flower', 'pumpkin', 'melon', 'pepper', 'lotus', 'radish', 'okra', 'pineapple', 'prism', 'sunflower', 'voidberry', 'miralume','heliobell','nixpearl','sundial','spiralpod','moonfan','bluebell','pitaya','cocoa','saffron'],
  crops: {
    bluebell:{name:'Campânula de orvalho',species:'Flores pendentes',short:'ORV',trait:'Cresce 40% mais depressa das 5h às 10h.',growthAt:t=>t>=5&&t<10?1.4:1,seedCost:14,sellPrice:32,growTime:39,waterUse:1,color:0x609bff,level:2,xp:14,rp:1},
    pitaya:{name:'Pitaya cometa',species:'Cacto frutífero',short:'PIT',trait:'Com pouca água, o crescimento tem bônus de 45%.',growthAt:(_,w)=>w<=3?1.45:1,seedCost:39,sellPrice:96,growTime:80,waterUse:2,color:0xff4586,level:4,xp:32,rp:2},
    cocoa:{name:'Cacau vulcânico',species:'Vagens de cacau',short:'CAC',trait:'Cresce 20% mais rápido com pelo menos 5 de umidade.',growthAt:(_,w)=>w>=5?1.2:1,seedCost:94,sellPrice:235,growTime:132,waterUse:4,color:0xde542d,level:6,xp:63,rp:4},
    saffron:{name:'Açafrão do ocaso',species:'Crocus violeta',short:'OCA',trait:'Crescimento em dobro das 16h às 19h.',growthAt:t=>t>=16&&t<19?2:1,seedCost:290,sellPrice:737,growTime:227,waterUse:6,color:0x9b68ed,level:9,xp:167,rp:8},
    sundial:{species:'Flor de relógio solar',trait:'Cresce 25% mais rápido entre 8h e 16h.',growthAt:hour=>hour>=8&&hour<16?1.25:1,name:'Calêndula-relógio',short:'SOL',seedCost:22,sellPrice:48,growTime:52,waterUse:2,color:0xffaa42,level:3,xp:19,rp:2},
    spiralpod:{species:'Trepadeira helicoidal',trait:'Cresce 30% mais rápido com 6 ou mais unidades de umidade.',growthAt:(_hour,water)=>water>=6?1.3:1,name:'Vagem helicoidal',short:'HELX',seedCost:72,sellPrice:169,growTime:109,waterUse:4,color:0x67ded2,level:5,xp:48,rp:3},
    moonfan:{species:'Folhas em leque',trait:'Cresce 35% mais rápido entre 18h e 6h.',growthAt:hour=>hour>=18||hour<6?1.35:1,name:'Leque de Selene',short:'SEL',seedCost:145,sellPrice:368,growTime:174,waterUse:5,color:0xc6a2ff,level:7,xp:90,rp:5},
    miralume: {name:'Lanterna de Mira',short:'MIR',planet:'Mira',seedCost:45,sellPrice:119,growTime:70,waterUse:2,color:0x67eed3,level:1,xp:30,rp:2},
    heliobell: {name:'Sino de Hélio',short:'HEL',planet:'Hélio',prestige:1,seedCost:180,sellPrice:477,growTime:150,waterUse:3,color:0xff9868,level:2,xp:90,rp:5},
    nixpearl: {name:'Pérola de Nix',short:'NIX',planet:'Nix',prestige:3,seedCost:620,sellPrice:1694,growTime:265,waterUse:5,color:0xd7a5ff,level:4,xp:210,rp:9},
    radish:     { name: 'Rabanete rubi', short: 'RUB', seedCost: 6, sellPrice: 13, growTime: 20, waterUse: 1, color: 0xE44E7F, level: 1, xp: 8, rp: 1 },
    okra:       { name: 'Quiabo de órbita', short: 'QUI', seedCost: 42, sellPrice: 105, growTime: 76, waterUse: 2, color: 0x8BDF89, level: 4, xp: 30, rp: 2 },
    pineapple:  { name: 'Abacaxi eclipse', short: 'ABA', seedCost: 180, sellPrice: 500, growTime: 184, waterUse: 5, color: 0xF8AA39, level: 7, xp: 112, rp: 6 },
    lettuce:    { name: 'Alface',            short: 'ALF', seedCost: 5,   sellPrice: 11,   growTime: 18,  waterUse: 1, color: 0x7ED957, level: 1,  xp: 8,   rp: 1 },
    strawberry: { name: 'Morango',           short: 'MOR', seedCost: 12,  sellPrice: 29,   growTime: 35,  waterUse: 2, color: 0xFF6FA5, level: 1,  xp: 12,  rp: 1 },
    carrot:     { name: 'Cenoura solar',     short: 'CEN', seedCost: 8,   sellPrice: 20,   growTime: 26,  waterUse: 1, color: 0xFF8A2A, level: 2,  xp: 10,  rp: 1 },
    corn:       { name: 'Milho cristal',     short: 'MIL', seedCost: 30,  sellPrice: 73,   growTime: 60,  waterUse: 3, color: 0x59E6FF, level: 3,  xp: 22,  rp: 2 },
    tomato:     { name: 'Tomate pulsar',     short: 'TOM', seedCost: 20,  sellPrice: 48,   growTime: 46,  waterUse: 2, color: 0xFF4D5E, level: 3,  xp: 16,  rp: 2 },
    mushroom:   { name: 'Cogumelo nebulosa', short: 'COG', seedCost: 55,  sellPrice: 146,  growTime: 90,  waterUse: 4, color: 0xB26BFF, level: 4,  xp: 40,  rp: 3 },
    grape:      { name: 'Uva cometa',        short: 'UVA', seedCost: 70,  sellPrice: 181,  growTime: 100, waterUse: 4, color: 0x8E6BFF, level: 5,  xp: 50,  rp: 3 },
    flower:     { name: 'Flor orbital',      short: 'FLO', seedCost: 90,  sellPrice: 246,  growTime: 125, waterUse: 5, color: 0xFF6BE0, level: 5,  xp: 65,  rp: 4 },
    pumpkin:    { name: 'Abóbora aurora',    short: 'ABO', seedCost: 115, sellPrice: 316,  growTime: 140, waterUse: 5, color: 0xFFB347, level: 6,  xp: 80,  rp: 5 },
    melon:      { name: 'Melancia lunar',    short: 'MEL', seedCost: 150, sellPrice: 416,  growTime: 170, waterUse: 6, color: 0x6BFFB0, level: 7,  xp: 100, rp: 6 },
    pepper:     { name: 'Pimenta nova',      short: 'PIM', seedCost: 210, sellPrice: 554,  growTime: 190, waterUse: 6, color: 0xFF3B3B, level: 8,  xp: 130, rp: 7 },
    prism:      { name: 'Feijão prisma',    short: 'PRI', seedCost: 900,  sellPrice: 1463, growTime: 250, waterUse: 6, color: 0x63F2D2, level: 6,  xp: 240, rp: 10, prestige: 1 },
    sunflower:  { name: 'Girassol solar',    short: 'GIR', seedCost: 1500, sellPrice: 2310, growTime: 300, waterUse: 7, color: 0xFFC53D, level: 8,  xp: 340, rp: 12, prestige: 2 },
    voidberry:  { name: 'Baga do vazio',     short: 'VAZ', seedCost: 2400, sellPrice: 3619, growTime: 360, waterUse: 8, color: 0x7A5CFF, level: 10, xp: 480, rp: 14, prestige: 3 },
    lotus:      { name: 'Lótus estelar',     short: 'LOT', seedCost: 340, sellPrice: 886, growTime: 240, waterUse: 8, color: 0x7FE9FF, level: 10, xp: 200, rp: 9 }
  },

  // Mutacoes: sorteadas ao plantar; a planta mutante brilha e rende itens especiais (mais valiosos).
  mutations: {
    dragonfire:{name:'Brasa de dragão',chance:0,mult:8,yield:1,color:0xff5928,delay:0},
    rime:{name:'Geada rendada',chance:.012,mult:2.7,yield:1,color:0xa3f0ff,level:4,delay:.07},
    firefly:{name:'Vaga-lume',chance:.014,mult:2.4,yield:1,color:0xd0ed68,level:3,delay:.055},
    geode:{name:'Geodo aberto',chance:.009,mult:3.6,yield:1,color:0xb484fd,level:6,delay:.10},
    corona:{name:'Coroa solar',chance:.006,mult:4.8,yield:1,color:0xffa24d,level:8,delay:.14},
    satellite:{name:'Satélite',chance:.004,mult:6,yield:1,color:0xf39dcf,level:9,delay:.17},
    pearly: { name: 'Perolada', chance: 0.047, mult: 2.8, yield: 1, color: 0xFFE7C4, level: 3, delay: .06 },
    tidal: { name: 'Abissal', chance: 0.021, mult: 5, yield: 1, color: 0x18D6BA, level: 7, delay: .12 },
    eclipse: { name: 'Eclipsada', chance: 0.008, mult: 10, yield: 1, color: 0xB689DE, level: 9, delay: .18 },
    golden:  { name: 'Dourada',   chance: 0.070, mult: 2.5, yield: 1, color: 0xFFD166, level: 2, delay: .03 },
    giant:   { name: 'Gigante',   chance: 0.060, mult: 1.5, yield: 2, color: 0x7ED957, level: 3, delay: .045 },
    crystal: { name: 'Cristalina', chance: 0.035, mult: 4,  yield: 1, color: 0x59E6FF, level: 5, delay: .08 },
    shadow:  { name: 'Sombria',   chance: 0.030, mult: 3.2, yield: 1, color: 0xB26BFF, level: 6, delay: .10 },
    rainbow: { name: 'Arco-iris', chance: 0.012, mult: 9,   yield: 1, color: 0xFF6BE0, level: 8, delay: .15 }
  },
  mutationOrder: ['satellite','corona','eclipse','geode','rime','firefly', 'rainbow', 'tidal', 'shadow', 'crystal', 'pearly', 'giant', 'golden'], // checadas da mais rara para a mais comum

  // Arvores frutiferas: plantadas em qualquer lugar livre; dao varios frutos repetidamente.
  treeOrder: ['apple', 'orange', 'peach', 'cherry', 'coconut', 'crystaltree', 'pear', 'starfruit','lanterntree','ringfig','lemon','pomegranate'],
  trees: {
    lemon:{name:'Limoeiro de limonada',fruit:'Limão de luz',short:'LIM',saplingCost:165,level:3,growTime:92,fruitEvery:28,maxFruits:5,price:22,crown:0x73b840,fruitColor:0xffdc34,xp:3},
    pomegranate:{name:'Romãzeira de Marte',fruit:'Romã marciana',short:'ROM',saplingCost:590,level:7,growTime:143,fruitEvery:43,maxFruits:7,price:87,crown:0x2e9079,fruitColor:0xe82458,xp:7},
    lanterntree:{name:'Salgueiro-lampião',fruit:'Lampião de mel',short:'LAM',saplingCost:370,level:5,growTime:119,fruitEvery:39,maxFruits:6,price:44,crown:0x538d80,fruitColor:0xffba52,xp:5},
    ringfig:{name:'Figueira de Saturno',fruit:'Figo anelado',short:'FIG',saplingCost:1050,level:9,growTime:178,fruitEvery:58,maxFruits:7,price:139,crown:0x787eb0,fruitColor:0xef889f,xp:9},
    pear:        { name: 'Pereira de névoa', fruit: 'Pera de névoa', short: 'PER', saplingCost: 240, level: 4, growTime: 102, fruitEvery: 24, maxFruits: 5, price: 25, crown: 0x6AB29E, fruitColor: 0xDEE984, xp: 4 },
    starfruit:   { name: 'Caramboleira astral', fruit: 'Carambola astral', short: 'AST', saplingCost: 880, level: 9, growTime: 168, fruitEvery: 48, maxFruits: 7, price: 144, crown: 0x538A64, fruitColor: 0xFFBC3D, xp: 9 },
    apple:       { name: 'Macieira cristal',  fruit: 'Maçã cristal',  short: 'MAC', saplingCost: 120,  level: 3,  growTime: 80,  fruitEvery: 28, maxFruits: 6, price: 17,  crown: 0x4FBF68, fruitColor: 0xFF4D5E, xp: 3 },
    orange:      { name: 'Laranjeira solar',  fruit: 'Laranja solar', short: 'LAR', saplingCost: 200,  level: 4,  growTime: 95,  fruitEvery: 30, maxFruits: 6, price: 30,  crown: 0x3FAF5A, fruitColor: 0xFFA020, xp: 4 },
    peach:       { name: 'Pessegueiro lunar', fruit: 'Pêssego lunar', short: 'PES', saplingCost: 320,  level: 5,  growTime: 110, fruitEvery: 34, maxFruits: 7, price: 44,  crown: 0xFFB6D0, fruitColor: 0xFFC49A, xp: 5 },
    cherry:      { name: 'Cerejeira estelar', fruit: 'Cereja estelar', short: 'CER', saplingCost: 480, level: 6,  growTime: 125, fruitEvery: 36, maxFruits: 8, price: 62,  crown: 0xFF8FD0, fruitColor: 0xD0173A, xp: 6 },
    coconut:     { name: 'Coqueiro nebuloso', fruit: 'Coco nebuloso', short: 'COC', saplingCost: 720,  level: 8,  growTime: 150, fruitEvery: 46, maxFruits: 5, price: 125, crown: 0x38A88A, fruitColor: 0xE8D8B0, xp: 8 },
    crystaltree: { name: 'Árvore de cristal', fruit: 'Cristal doce',  short: 'ACR', saplingCost: 1300, level: 10, growTime: 190, fruitEvery: 60, maxFruits: 5, price: 234, crown: 0x59E6FF, fruitColor: 0xFF6BE0, xp: 12 }
  },
  baseTreeLimit: 6,

  // Melhorias de terreno
  land: {
    expand:  { name: 'Expansao do terreno', max: 5, costs: [0, 350, 800, 1800, 4000],   levels: [1, 2, 4, 6, 8], plots: [12, 16, 20, 24, 32], desc: 'Libera novos canteiros na fazenda.' },
    soil:    { name: 'Solo fertil',         max: 5, costs: [200, 450, 900, 1800, 3600], levels: [2, 3, 5, 7, 9], desc: 'Plantas crescem 8% mais rapido e podem render em dobro (5% por nivel).' },
    orchard: { name: 'Pomar ampliado',      max: 3, costs: [300, 900, 2200],            levels: [3, 6, 9],       desc: 'Permite plantar 4 arvores a mais por nivel.' }
  },

  products: {
    salad:   { name: 'Salada orbital',    from: { lettuce: 4 },    sellPrice: 70 },
    jam:     { name: 'Geleia estelar',    from: { strawberry: 3 }, sellPrice: 129 },
    sauce:   { name: 'Molho pulsar',      from: { tomato: 4 },     sellPrice: 234 },
    popcorn: { name: 'Pipoca de cristal', from: { corn: 3 },       sellPrice: 281 },
    soup:    { name: 'Sopa nebulosa',     from: { mushroom: 2 },   sellPrice: 367 },
    juice:   { name: 'Suco cometa',       from: { grape: 3 },      sellPrice: 640 },
    essence: { name: 'Essencia orbital',  from: { flower: 2 },     sellPrice: 593 },
    pie:     { name: 'Torta aurora',      from: { pumpkin: 2 },    sellPrice: 764 },
    sorbet:  { name: 'Sorvete lunar',     from: { melon: 2 },      sellPrice: 897 }
  },

  tools: {
    satchel:{name:'Alforje de carga', rank:0, cost:160, max:4, desc:'+30 espaços de estoque por nível'},
    cell:{name:'Célula de plasma', rank:1, cost:300, max:4, desc:'+20 de energia máxima por nível'},
    lens:{name:'Lente de campo', rank:2, cost:450, max:3, desc:'+10% de XP base por nível'}
  },
  upgrades: {
    speed: { name: 'Botas de velocidade', baseCost: 150, growth: 1.6, max: 5, desc: 'Aumenta sua velocidade de movimento.' },
    water: { name: 'Tanque de agua',      baseCost: 120, growth: 1.5, max: 8, desc: 'Aumenta a capacidade do regador.' },
    yield: { name: 'Luvas de colheita',   baseCost: 200, growth: 1.6, max: 5, desc: 'Aumenta a quantidade colhida.' }
  },

  drone: { prices: [450, 700, 1000, 1400], level: 2, cap: 60, speed: 4.5, drain: 0.35, idleDrain: 0.06, chargeRate: 5, height: 3.4 },

  // Construcoes (kind building) e decoracoes (kind decor). island:true => so na Ilha Cristalina.
  structures: {
    rain:    { kind: 'building', name: 'Coletor de chuva',   cost: 250,  level: 2, max: 3, radius: 1.8, rep: 2,  desc: 'Gera agua lentamente para o regador.', effect: l => '+' + (0.12 * l).toFixed(2) + ' agua por segundo' },
    solarPanel: { kind:'building', name:'Painel solar orbital', cost:500, level:3, max:3, radius:2.2, rep:2,
      peak:level=>5*level, desc:'Recarrega a energia da fazenda com luz do dia. A pesquisa solar dobra a produção.',
      effect(level){return '+'+this.peak(level)+' energia/s ao meio-dia com céu aberto';} },
    battery: { kind: 'building', name: 'Bateria',            cost: 300,  level: 3, max: 3, radius: 1.6, rep: 2,  desc: 'Armazena mais energia para os drones.', effect: l => '+' + (60 * l) + ' energia maxima' },
    silo:    { kind: 'building', name: 'Silo',               cost: 400,  level: 3, max: 3, radius: 2.4, rep: 3,  desc: 'Aumenta o limite de estoque.', effect: l => '+' + (80 * l) + ' de estoque' },
    lab:     { kind: 'building', name: 'Laboratorio',        cost: 600,  level: 4, max: 1, radius: 3.0, rep: 5,  desc: 'Permite pesquisar tecnologias.', effect: l => 'Pesquisa liberada, +' + (0.04 * l).toFixed(2) + ' PP/s, PP ganhos +' + (20 * (l - 1)) + '%' },
    factory: { kind: 'building', name: 'Fabrica de alimentos', cost: 900, level: 6, max: 1, radius: 3.2, rep: 5,  desc: 'Transforma colheitas em produtos mais valiosos.', effect: l => 'Valor dos produtos +' + (15 * (l - 1)) + '%' },
    tower:   { kind: 'building', name: 'Torre decorativa',   cost: 700,  level: 5, max: 1, radius: 2.0, rep: 15, desc: 'Aumenta a reputacao e embeleza a fazenda.', effect: l => '+' + (15 * l) + ' reputacao' },
    reactor: { kind: 'building', name: 'Reator de cristal',  cost: 1400, crystals: 12, minRep: 60,  level: 8, max: 2, radius: 2.4, rep: 10, island: true, desc: 'Gera muita energia usando cristais.', effect: l => '+' + (1.2 * l).toFixed(1) + ' energia por segundo' },
    station: { kind: 'building', name: 'Estacao meteorologica', cost: 1100, crystals: 8, minRep: 100, level: 8, max: 1, radius: 2.0, rep: 10, island: true, desc: 'Reduz a duracao e o efeito de eventos ruins.', effect: l => 'Eventos ruins ' + (15 * l) + '% mais fracos' },

    sprinkler: { kind: 'building', name: 'Aspersor',             cost: 180,  level: 2, radius: 0.9, rep: 1, desc: 'Rega canteiros e arvores proximos automaticamente (gasta um pouco de agua).', irrigator: { range: 7,  interval: 7, water: 0.2,  energy: 0 },    effect: l => 'Alcance ' + (7 * (1 + 0.2 * (l - 1))).toFixed(1) + ' m, rega a cada ' + (7 * (1 - 0.12 * (l - 1))).toFixed(1) + ' s' },
    drip:      { kind: 'building', name: 'Gotejador inteligente', cost: 380,  level: 3, radius: 0.8, rep: 1, desc: 'Rega sem gastar agua, usando pouca energia. Alcance curto.',                irrigator: { range: 5.5, interval: 4, water: 0,   energy: 0.15 }, effect: l => 'Alcance ' + (5.5 * (1 + 0.2 * (l - 1))).toFixed(1) + ' m, rega a cada ' + (4 * (1 - 0.12 * (l - 1))).toFixed(1) + ' s, sem custo de agua' },
    rotary:    { kind: 'building', name: 'Aspersor rotativo',     cost: 420,  level: 4, radius: 1.0, rep: 2, desc: 'Gira e cobre uma grande area, gastando menos agua por canteiro.',           irrigator: { range: 11, interval: 6, water: 0.12, energy: 0 },    effect: l => 'Alcance ' + (11 * (1 + 0.2 * (l - 1))).toFixed(1) + ' m, rega a cada ' + (6 * (1 - 0.12 * (l - 1))).toFixed(1) + ' s' },
    cloud:     { kind: 'building', name: 'Nuvem irrigadora',      cost: 1500, level: 7, radius: 1.6, rep: 6, desc: 'Nuvem flutuante que chove sobre uma area enorme. Usa energia, nao agua.',  irrigator: { range: 17, interval: 5, water: 0,   energy: 1 },    effect: l => 'Alcance ' + (17 * (1 + 0.2 * (l - 1))).toFixed(1) + ' m, rega a cada ' + (5 * (1 - 0.12 * (l - 1))).toFixed(1) + ' s' },

    bench:        { kind: 'decor', name: 'Banco futurista',     cost: 80,  level: 1, max: 8,  radius: 1.3, rep: 2, desc: 'Um lugar para visitantes descansarem.' },
    lamp:         { kind: 'decor', name: 'Poste de luz',        cost: 60,  level: 1, max: 10, radius: 0.6, rep: 2, desc: 'Ilumina a fazenda.' },
    fountain:     { kind: 'decor', name: 'Fonte de energia',    cost: 220, level: 3, max: 4,  radius: 1.8, rep: 6, desc: 'Coluna de energia brilhante.' },
    sculpture:    { kind: 'decor', name: 'Escultura orbital',   cost: 300, level: 4, max: 4,  radius: 1.4, rep: 8, desc: 'Aneis que giram sem parar.' },
    planter:      { kind: 'decor', name: 'Canteiro decorativo', cost: 50,  level: 1, max: 10, radius: 1.2, rep: 2, desc: 'Flores coloridas, so para enfeitar.' },
    flag:         { kind: 'decor', name: 'Bandeira',            cost: 40,  level: 1, max: 10, radius: 0.5, rep: 1, desc: 'Bandeira da fazenda.' },
    droneStatue:  { kind: 'decor', name: 'Estatua de drone',    cost: 350, level: 5, max: 3,  radius: 1.2, rep: 8, desc: 'Homenagem aos ajudantes voadores.' },
    windmill:     { kind: 'decor', name: 'Moinho de vento',     cost: 320, level: 3, max: 3,  radius: 1.6, rep: 8, desc: 'Pas que giram com o vento.' },
    scarecrow:    { kind: 'decor', name: 'Espantalho',          cost: 90,  level: 2, max: 6,  radius: 0.9, rep: 3, desc: 'Vigia a plantacao e balanca com a brisa.' },
    pond:         { kind: 'decor', name: 'Lago com lotus',      cost: 260, level: 3, max: 4,  radius: 2.6, rep: 7, desc: 'Agua calma e flores de lotus.' },
    balloon:      { kind: 'decor', name: 'Balao flutuante',     cost: 480, level: 6, max: 2,  radius: 1.8, rep: 12, desc: 'Um balao que flutua devagar.' },
    crystalGarden:{ kind: 'decor', name: 'Jardim de cristais',  cost: 260, level: 4, max: 4,  radius: 1.8, rep: 7, desc: 'Cristais coloridos que brilham.' }
  },

  research: {
    irrigation: { name: 'Irrigacao automatica', icon: 'IRR', cost: 30, credits: 220,  level: 3, desc: 'Canteiros com plantas mantem umidade minima sozinhos.' },
    hybrid:     { name: 'Sementes hibridas',    icon: 'HIB', cost: 40, credits: 310,  level: 3, desc: 'Plantas crescem 20% mais rapido.' },
    fastDrones: { name: 'Drones mais rapidos',  icon: 'DRN', cost: 50, credits: 480,  level: 4, desc: 'Drones voam 50% mais rapido.' },
    solar:      { name: 'Paineis solares eficientes', icon: 'SOL', cost: 55, credits: 420, level: 4, desc: 'Geracao de energia dobrada.' },
    organic:    { name: 'Fertilizante organico', icon: 'ORG', cost: 60, credits: 670, level: 5, desc: '30% de chance de colheita em dobro.' },
    recycle:    { name: 'Reciclagem de sementes', icon: 'REC', cost: 70, credits: 790, level: 5, desc: '35% de chance de recuperar a semente ao colher.' },
    greenhouse: { name: 'Estufa climatica',     icon: 'EST', cost: 80, credits: 980,  level: 6, desc: 'Efeitos negativos do clima ficam 60% mais fracos.' },
    ai:         { name: 'IA agricola',          icon: 'IA',  cost: 120, credits: 1650, level: 8, desc: 'Drones gastam 30% menos energia e replantam sozinhos.' },
    towers:     { name: 'Torres verticais',     icon: 'VER', cost: 150, credits: 2100, level: 9, desc: 'Libera 4 canteiros verticais extras na fazenda.' },
    genetics:   { name: 'Genetica avancada',    icon: 'GEN', cost: 90, credits: 1250,  level: 6, desc: 'Aumenta em 70% a chance de mutacao das plantas.' },
    pomology:   { name: 'Pomologia',            icon: 'POM', cost: 75, credits: 850,  level: 5, desc: 'Arvores frutiferas produzem 30% mais rapido.' }
  },

  events: {
    frostfront:{name:'Frente de geada',kind:'climate',weight:2,level:4,duration:58,text:'Cirros de gelo riscam o céu. A umidade dura mais e a mutação Geada rendada fica mais comum.'},
    vortex:{name:'Vórtice violeta',kind:'climate',weight:1,level:6,duration:54,text:'Um olho se abre nas nuvens. A geração de energia cai 25% e sementes podem formar geodos.'},
    lenticular:{name:'Mar de lenticulares',kind:'climate',weight:2,level:3,duration:64,text:'Ondas de nuvens nacaradas passam sobre a fazenda. Os cultivos crescem 15% mais rápido.'},
    pollen: { name: 'Maré de pólen', kind:'climate', weight:2, level:3, duration:52, text:'Maré de pólen: novas sementes têm mais chance de mutação.' },
    dew: { name: 'Orvalho de prata', kind:'climate', weight:2, level:2, duration:64, text:'Orvalho de prata: a água dos canteiros evapora pela metade.' },
    solstice: { name: 'Solstício âmbar', kind:'climate', weight:1, level:5, duration:60, text:'Solstício âmbar: crescimento 20% mais rápido e geração de energia 15% maior.' },
    tempest: { name:'Temporal de monção',kind:'climate',weight:1,level:3,duration:48,text:'Frente de monção: nuvens baixas e chuva forte abastecem os reservatórios.' },
    aurora: { name:'Aurora de plasma',kind:'climate',weight:1,level:4,duration:60,text:'Aurora de plasma: a geração de energia aumenta em 45%.' },
    rain:    { name: 'Chuva',             kind: 'climate', weight: 3, level: 1, duration: 50, text: 'Chuva: agua extra e plantas crescem mais rapido.' },
    drought: { name: 'Seca',              kind: 'climate', weight: 2, level: 2, duration: 60, text: 'Seca: pouca agua e a umidade evapora mais rapido.' },
    solar:   { name: 'Tempestade solar',  kind: 'climate', weight: 2, level: 3, duration: 50, text: 'Tempestade solar: geracao de energia muito reduzida.' },
    pest:    { name: 'Praga de folhas',   kind: 'climate', weight: 2, level: 2, duration: 60, text: 'Praga de folhas: regue as plantas doentes para cura-las.' },
    boom:    { name: 'Mercado em alta',   kind: 'timed',   weight: 3, level: 2, duration: 70, text: 'Mercado em alta: uma cultura vale mais por um tempo.' },
    urgent:  { name: 'Pedido urgente',    kind: 'instant', weight: 2, level: 2, duration: 0,  text: 'Pedido urgente no Mercado: entrega com bonus.' },
    rainbow: { name: 'Arco-iris',         kind: 'climate', weight: 2, level: 2, duration: 55, text: 'Arco-iris: as plantas crescem 25% mais rapido.' },
    festival:{ name: 'Festival da colheita', kind: 'climate', weight: 2, level: 3, duration: 60, text: 'Festival da colheita: todos os produtos valem 25% mais.' },
    merchant:{ name: 'Mercador viajante', kind: 'instant', weight: 2, level: 2, duration: 0,  text: 'A carroça chegou à praça entre as lojas! Sementes de outros planetas por 3 minutos.' },
    meteor:  { name: 'Meteorito de sementes', kind: 'instant', weight: 2, level: 2, duration: 0, text: 'Meteorito de sementes caiu na fazenda! Procure o brilho.' }
  },

  objectives: [
    { type: 'plant',    target: 3, text: 'Plante 3 alfaces na fazenda',               reward: { money: 50, xp: 20 } },
    { type: 'harvest',  target: 3, text: 'Colha 3 plantas prontas',                   reward: { money: 30,  xp: 20 } },
    { type: 'sell',     target: 5, text: 'Venda 5 produtos no Mercado',               reward: { money: 40,  xp: 25 } },
    { type: 'level',    target: 3, text: 'Alcance o nivel 3',                         reward: { money: 50, xp: 0 } },
    { type: 'drone',    target: 1, text: 'Compre um drone agricola na Loja Geral',    reward: { money: 75, xp: 60 } },
    { type: 'build',    target: 2, text: 'Posicione 2 construcoes ou decoracoes',     reward: { money: 75, xp: 60 } },
    { type: 'contract', target: 1, text: 'Conclua um contrato no Mercado',            reward: { money: 100, xp: 80, rp: 5 } },
    { type: 'research', target: 2, text: 'Conclua 2 pesquisas no laboratorio',        reward: { money: 150, xp: 100 } },
    { type: 'level',    target: 8, text: 'Alcance o nivel 8 para liberar a segunda ilha', reward: { money: 200, xp: 0 } },
    { type: 'island',   target: 1, text: 'Visite a Ilha Cristalina',                  reward: { money: 300, xp: 200, crystals: 3 } },
    { type: 'none',     target: 0, text: 'Expanda a fazenda e aumente sua reputacao', reward: {} }
  ],

  contractTemplates: [
    { key: 'd_lettuce', type: 'deliver',  item: 'lettuce',    amount: 10, minLevel: 1, reward: { money: 150, xp: 30 }, life: 480 },
    { key: 'd_straw',   type: 'deliver',  item: 'strawberry', amount: 8,  minLevel: 1, reward: { money: 338, xp: 50 }, life: 480 },
    { key: 'p_corn',    type: 'produce',  item: 'corn',       amount: 5,  minLevel: 3, reward: { money: 675, xp: 90, rp: 8 }, life: 600 },
    { key: 'h_day',     type: 'harvests', amount: 3, minLevel: 1, reward: { money: 112, xp: 30, seeds: { lettuce: 5 } }, life: 270 },
    { key: 's_20',      type: 'sell',     amount: 20, minLevel: 2, reward: { money: 225, xp: 40, seeds: { strawberry: 3 } }, life: 600 },
    { key: 'd_mush',    type: 'deliver',  item: 'mushroom',   amount: 6,  minLevel: 4, reward: { money: 1125, xp: 120, rp: 12 }, life: 700 },
    { key: 'h_day2',    type: 'harvests', amount: 8, minLevel: 4, reward: { money: 600, xp: 100, seeds: { corn: 4 } }, life: 270 },
    { key: 'p_flower',  type: 'produce',  item: 'flower',     amount: 5,  minLevel: 5, minRep: 20, reward: { money: 1800, xp: 200, rp: 15 }, life: 800 },
    { key: 's_60',      type: 'sell',     amount: 60, minLevel: 5, reward: { money: 900, xp: 150, rp: 10 }, life: 900 },
    { key: 'd_salad',   type: 'deliver',  item: 'salad',      amount: 4,  minLevel: 6, reward: { money: 525, xp: 100 }, life: 700 },
    { key: 'd_flower10',type: 'deliver',  item: 'flower',     amount: 10, minLevel: 6, minRep: 100, reward: { money: 4650, xp: 450, rp: 30, crystals: 3 }, life: 1000 },
    { key: 'd_melon',   type: 'deliver',  item: 'melon',      amount: 4,  minLevel: 7, minRep: 40, reward: { money: 2250, xp: 300, rp: 20, seeds: { melon: 2 } }, life: 800 },
    { key: 'd_carrot', type: 'deliver',  item: 'carrot',     amount: 12, minLevel: 2, reward: { money: 285, xp: 45 }, life: 520 },
    { key: 'd_tomato', type: 'deliver',  item: 'tomato',     amount: 8,  minLevel: 3, reward: { money: 488, xp: 70 }, life: 600 },
    { key: 'd_apple',  type: 'deliver',  item: 'apple',      amount: 10, minLevel: 3, reward: { money: 338, xp: 60, seeds: { carrot: 5 } }, life: 600 },
    { key: 'd_peach',  type: 'deliver',  item: 'peach',      amount: 12, minLevel: 5, reward: { money: 975, xp: 140, rp: 10 }, life: 800 },
    { key: 'd_grape',  type: 'deliver',  item: 'grape',      amount: 6,  minLevel: 5, reward: { money: 1275, xp: 160, rp: 10 }, life: 800 },
    { key: 'd_pepper', type: 'deliver',  item: 'pepper',     amount: 5,  minLevel: 8, minRep: 60, reward: { money: 3600, xp: 380, rp: 25, crystals: 2 }, life: 900 },
    { key: 'p_gold',   type: 'mutant',   amount: 3, minLevel: 4, reward: { money: 1350, xp: 200, rp: 15 }, life: 900 },
    { key: 'd_crystal', type: 'deliver',  item: 'crystal',    amount: 8,  minLevel: 8, island: true, reward: { money: 2625, xp: 350, rp: 25 }, life: 900 },
    { key: 'd_sorbet',  type: 'deliver',  item: 'sorbet',     amount: 3,  minLevel: 8, island: true, minRep: 80, reward: { money: 3900, xp: 400, rp: 30 }, life: 900 },
    { key: 'p_melon8',  type: 'produce',  item: 'melon',      amount: 8,  minLevel: 8, island: true, minRep: 60, reward: { money: 5625, xp: 600, rp: 40, crystals: 5 }, life: 1100 }
  ],

  // get(state, reputacao) => valor atual; goal => meta
  // Prestigio: reiniciar a fazenda rende Estrelas, gastas em melhorias permanentes.
  prestige: {
    minLevel: 12,
    perks: [
      {id:'rotation',name:'Rotação de culturas',desc:'Troque a espécie do último plantio e a nova muda começa com 4 unidades de umidade.',icon:'assets/items/planter.png',once:true,base:3,step:0,max:1},
      {id:'nursery',name:'Viveiro de reserva',desc:'Colher à mão o último exemplar de uma espécie sem sementes na mochila recupera uma semente.',icon:'assets/items/lettuce.png',once:true,base:4,step:0,max:1},
      {id:'roots',name:'Rede de raízes',desc:'Ao regar à mão, parte da água chega ao cultivo vizinho mais seco num raio de 6 m.',icon:'assets/items/drip.png',once:true,base:5,step:0,max:1},
      {id:'dynamo',name:'Dínamo da bomba',desc:'Ao encher o regador na bomba, cada unidade de água reposta gera meia unidade de energia.',icon:'assets/items/cell.png',once:true,base:3,step:0,max:1},
      {id:'vein',name:'Leitura de veio',desc:'Extrair cristais na ilha registra uma amostra e rende 4 PP para o laboratório.',icon:'assets/items/crystal.png',once:true,base:4,step:0,max:1},
      {id:'rescue',name:'Baliza de resgate',desc:'Um drone descarregado longe da base pode ser recolhido após 8 segundos. O resgate continua exigindo energia.',icon:'assets/items/droneStatue.png',once:true,base:5,step:0,max:1},
      {id:'sereno',name:'Malha de sereno',desc:'À noite, o tanque recebe 0,05 unidade de água por segundo por nível.',icon:'assets/items/pond.png',base:4,step:2,max:4},
      {id:'pluvio',name:'Calha de tempestade',desc:'Cada nível recolhe 20% mais água da chuva para o tanque.',icon:'assets/items/rain.png',base:5,step:2,max:4},
      {id:'foton',name:'Célula de meio-dia',desc:'Cada nível aumenta em 15% a parcela de energia gerada pela luz do dia.',icon:'assets/items/cell.png',base:6,step:2,max:4},
      {id:'bancada',name:'Bancada de ensaio',desc:'O laboratório produz 20% mais PP por nível enquanto a fazenda está ativa.',icon:'assets/items/lab.png',base:4,step:2,max:4},
      {id:'amostras',name:'Lâmina de campo',desc:'Colher um canteiro à mão rende 1 PP extra por nível.',icon:'assets/items/lens.png',base:5,step:2,max:4},
      {id:'genoma',name:'Arquivo de mutações',desc:'Colher um canteiro mutante rende 3 PP extras por nível, inclusive com drones.',icon:'assets/items/prism.png',base:6,step:2,max:4},
      {id:'radio',name:'Rádio de carga',desc:'A contagem até a próxima oferta de contrato avança 12% mais rápido por nível.',icon:'assets/items/station.png',base:4,step:2,max:4},
      {id:'laudo',name:'Laudo de entrega',desc:'Novos pedidos urgentes oferecem mais 2 PP por nível.',icon:'assets/items/satchel.png',base:5,step:2,max:4},
      {id:'aduana',name:'Selo prismático',desc:'Cada novo pedido urgente inclui 1 cristal adicional por nível na recompensa.',icon:'assets/items/crystal.png',base:6,step:2,max:4},
      {id:'pomar',name:'Seiva lunar',desc:'Árvores maduras formam frutos 12% mais rápido por nível.',base:2,step:2,max:5},
      {id:'orvalho',name:'Folha de orvalho',desc:'A umidade dura 15% mais tempo por nível em árvores e canteiros.',base:3,step:2,max:4},
      {id:'esporos',name:'Microscópio de campo',desc:'Receba 12% mais pontos de pesquisa por nível nas atividades que geram PP.',base:4,step:2,max:4},
      {id:'rotor',name:'Hélice orbital',desc:'Drones voam 8% mais rápido por nível.',base:2,step:2,max:5},
      {id:'bobina',name:'Bobina de indução',desc:'Drones recarregam 15% mais rápido na base por nível.',base:3,step:2,max:5},
      {id:'reserva',name:'Reserva de voo',desc:'Concede 12 unidades extras de bateria a cada drone por nível.',base:4,step:2,max:5},
      {id:'carga',name:'Porão modular',desc:'Abre 20 espaços permanentes de estoque por nível.',base:2,step:1,max:5},
      {id:'frete',name:'Frete expresso',desc:'Novos contratos normais e urgentes pagam 10% mais créditos por nível.',base:3,step:2,max:5},
      {id:'prazo',name:'Carta de navegação',desc:'Novos contratos normais e urgentes ganham 30 segundos de prazo por nível.',base:4,step:2,max:4},
      { id: 'yield',  name: 'Colheita estelar',   desc: '+10% de colheita por nivel',            max: 10, base: 1, step: 1 },
      { id: 'growth', name: 'Raizes aceleradas',  desc: '+6% de crescimento por nivel',          max: 10, base: 1, step: 1 },
      { id: 'market', name: 'Barganha cosmica',   desc: '+5% no preco de venda por nivel',       max: 10, base: 1, step: 1 },
      { id: 'mut',    name: 'Gene instavel',      desc: '+12% de chance de mutacao por nivel',   max: 5,  base: 2, step: 2 },
      { id: 'xp',     name: 'Mente brilhante',    desc: '+10% de XP por nivel',                  max: 5,  base: 2, step: 1 },
      { id: 'water',  name: 'Reservatorio eterno', desc: '+10 de capacidade de agua por nivel',  max: 5,  base: 2, step: 1 },
      { id: 'energy', name: 'Folego infinito',    desc: '+15 de energia maxima por nivel',       max: 5,  base: 2, step: 1 },
      { id: 'cash',   name: 'Heranca',            desc: 'Ganhe +4% em vendas por nível',        max: 5,  base: 1, step: 1 },
      { id: 'start',  name: 'Atalho do veterano', desc: 'Recomeca 2 niveis acima por nivel',     max: 3,  base: 4, step: 3 }
    ]
  },

  achievements: [
    { id: 'h1',   name: 'Primeira colheita',   desc: 'Colha 1 planta',            goal: 1,    get: s => s.stats.harvested, reward: 20 },
    { id: 'h50',  name: 'Mao na terra',        desc: 'Colha 50 plantas',          goal: 50,   get: s => s.stats.harvested, reward: 100 },
    { id: 'h500', name: 'Mestre da colheita',  desc: 'Colha 500 plantas',         goal: 500,  get: s => s.stats.harvested, reward: 600 },
    { id: 'b1',   name: 'Primeira obra',       desc: 'Posicione 1 estrutura',     goal: 1,    get: s => s.stats.built, reward: 40 },
    { id: 'b10',  name: 'Urbanista orbital',   desc: 'Posicione 10 estruturas',   goal: 10,   get: s => s.stats.built, reward: 300 },
    { id: 'd1',   name: 'Ceu movimentado',     desc: 'Tenha 1 drone',             goal: 1,    get: s => s.drones.length, reward: 80 },
    { id: 'd4',   name: 'Esquadrao agricola',  desc: 'Tenha 4 drones',            goal: 4,    get: s => s.drones.length, reward: 500 },
    { id: 'l5',   name: 'Nivel 5',             desc: 'Alcance o nivel 5',         goal: 5,    get: s => s.level, reward: 120 },
    { id: 'l10',  name: 'Nivel 10',            desc: 'Alcance o nivel 10',        goal: 10,   get: s => s.level, reward: 600 },
    { id: 'r50',  name: 'Fazenda charmosa',    desc: 'Alcance 50 de reputacao',   goal: 50,   get: (s, r) => r, reward: 200 },
    { id: 'r150', name: 'Destino turistico',   desc: 'Alcance 150 de reputacao',  goal: 150,  get: (s, r) => r, reward: 800 },
    { id: 'c1',   name: 'Negocio fechado',     desc: 'Conclua 1 contrato',        goal: 1,    get: s => s.stats.contracts, reward: 80 },
    { id: 'c10',  name: 'Fornecedor de confianca', desc: 'Conclua 10 contratos',  goal: 10,   get: s => s.stats.contracts, reward: 700 },
    { id: 'rs3',  name: 'Mente curiosa',       desc: 'Conclua 3 pesquisas',       goal: 3,    get: s => s.stats.research, reward: 150 },
    { id: 'rs9',  name: 'Cientista orbital',   desc: 'Conclua 9 pesquisas',       goal: 9,    get: s => s.stats.research, reward: 900 },
    { id: 'e1k',  name: 'Primeiros mil',       desc: 'Ganhe 1000 creditos',       goal: 1000, get: s => s.stats.earned, reward: 100 },
    { id: 'e20k', name: 'Magnata rural',       desc: 'Ganhe 20000 creditos',      goal: 20000,get: s => s.stats.earned, reward: 1000 },
    { id: 'i1',   name: 'Alem da ponte',       desc: 'Visite a Ilha Cristalina',  goal: 1,    get: s => s.stats.island, reward: 300 },
    { id: 'm1',   name: 'Acidente genetico',   desc: 'Colha 1 planta mutante',    goal: 1,    get: s => s.stats.mutations, reward: 150 },
    { id: 'm25',  name: 'Laboratorio vivo',    desc: 'Colha 25 plantas mutantes', goal: 25,   get: s => s.stats.mutations, reward: 1200 },
    { id: 'f1',   name: 'Primeira fruta',      desc: 'Colha 1 fruto de arvore',   goal: 1,    get: s => s.stats.fruits, reward: 60 },
    { id: 'f200', name: 'Pomar farto',         desc: 'Colha 200 frutos',          goal: 200,  get: s => s.stats.fruits, reward: 900 },
    { id: 'tr6',  name: 'Bosque da fazenda',   desc: 'Tenha 6 arvores plantadas', goal: 6,    get: s => s.trees.length, reward: 400 },
    { id: 'ld5',  name: 'Latifundiario',       desc: 'Expansao do terreno no nivel 5', goal: 5, get: s => s.land.expand, reward: 1500 },
    { id: 'ir3',  name: 'Fazenda automatica',  desc: 'Tenha 3 irrigadores',       goal: 3,    get: s => s.structures.filter(x => CONFIG_IRR.includes(x.type)).length, reward: 500 }
  ]
};

export function seedRarity(crop){
  if(crop.prestige)return 'Lendária';
  if(crop.level>=8)return 'Épica';
  if(crop.level>=5)return 'Rara';
  if(crop.level>=3)return 'Incomum';
  return 'Comum';
}
// O progresso salvo continua medido de zero ao tempo base da espécie.
export function growthCredit(plot, amount){
  const delay=CONFIG.mutations[plot.mutation]?.delay || 0;
  return amount/(1+delay);
}
