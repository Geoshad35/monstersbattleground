/* DATA: base de dados do Monsters Battleground (classes, tipos, atributos, criaturas, skills e itens).
   Edite aqui para criar/ajustar conteúdo sem mexer na lógica (game.js). */
/* CLASSES (só 3): dps, support, dynamic. Cada criatura tem cls + role (subtipo, só informativo, mostrado na seleção):
   support → role 'tank' | 'heal' (cura) | 'status' (buffs/debuffs) · dps → 'attacker' | 'agile' · dynamic → 'allround' | 'agile' */
const CLASSES={dps:{n:'DPS',c:'#e0463c'},support:{n:'Suporte',c:'#1fb8a6'},dynamic:{n:'Dinâmico',c:'#9b59d6'}};
const ROLES={tank:'Tank',heal:'Suporte de cura',status:'Suporte de status',attacker:'Atacante',agile:'Ágil',allround:'All-rounder'};
const ROLE_ORDER=['tank','heal','status','attacker','agile','allround'];

/* ===== TIPOS (estilo Pokémon) =====
   Cada criatura tem 1 ou 2 tipos (types:['fire'] ou types:['fire','flying']), que podem mudar na evolução (veja HERO_DATA).
   Cada golpe tem um tipo (type:'fire'). Dano = ... x efetividade do tipo do golpe contra o(s) tipo(s) do alvo x STAB.
   Efetividade: 2x super efetivo, 0.5x pouco efetivo, 0 não afeta; com 2 tipos no alvo os valores se multiplicam (4x, 0.25x...).
   STAB: se o tipo do golpe é igual a um dos tipos de quem ataca, o dano ganha +5% (STAB_BONUS).
   Golpe SEM type (e o ataque básico) é neutro: não tem efetividade nem STAB. Monstros e torres não têm tipo. */
const STAB_BONUS=1.05;
const TYPES={normal:{n:'Normal',c:'#a8a77a'},fire:{n:'Fire',c:'#ee8130'},water:{n:'Water',c:'#6390f0'},electric:{n:'Electric',c:'#e8b800'},grass:{n:'Grass',c:'#5fb83a'},ice:{n:'Ice',c:'#5cc5c1'},
  fighting:{n:'Fighting',c:'#c22e28'},poison:{n:'Poison',c:'#a33ea1'},ground:{n:'Ground',c:'#c9a24a'},flying:{n:'Flying',c:'#8f7be8'},psychic:{n:'Psychic',c:'#f95587'},bug:{n:'Bug',c:'#92a312'},
  rock:{n:'Rock',c:'#a08f2c'},ghost:{n:'Ghost',c:'#735797'},dragon:{n:'Dragon',c:'#6f35fc'},dark:{n:'Dark',c:'#705746'},steel:{n:'Steel',c:'#8f8fb0'},fairy:{n:'Fairy',c:'#d685ad'}};
/* TYPE_CHART[tipo do golpe] = { tipo do alvo : multiplicador }. O que não aparece vale 1 */
const TYPE_CHART=(()=>{const c={},S=(a,x2,x5,x0)=>{c[a]={};(x2||[]).forEach(t=>c[a][t]=2);(x5||[]).forEach(t=>c[a][t]=.5);(x0||[]).forEach(t=>c[a][t]=0)};
  S('normal',[],['rock','steel'],['ghost']);
  S('fire',['grass','ice','bug','steel'],['fire','water','rock','dragon']);
  S('water',['fire','ground','rock'],['water','grass','dragon']);
  S('electric',['water','flying'],['electric','grass','dragon'],['ground']);
  S('grass',['water','ground','rock'],['fire','grass','poison','flying','bug','dragon','steel']);
  S('ice',['grass','ground','flying','dragon'],['fire','water','ice','steel']);
  S('fighting',['normal','ice','rock','dark','steel'],['poison','flying','psychic','bug','fairy'],['ghost']);
  S('poison',['grass','fairy'],['poison','ground','rock','ghost'],['steel']);
  S('ground',['fire','electric','poison','rock','steel'],['grass','bug'],['flying']);
  S('flying',['grass','fighting','bug'],['electric','rock','steel']);
  S('psychic',['fighting','poison'],['psychic','steel'],['dark']);
  S('bug',['grass','psychic','dark'],['fire','fighting','poison','flying','ghost','steel','fairy']);
  S('rock',['fire','ice','flying','bug'],['fighting','ground','steel']);
  S('ghost',['psychic','ghost'],['dark'],['normal']);
  S('dragon',['dragon'],['steel'],['fairy']);
  S('dark',['psychic','ghost'],['fighting','dark','fairy']);
  S('steel',['ice','rock','fairy'],['fire','water','electric','steel']);
  S('fairy',['fighting','dragon','dark'],['fire','poison','steel']);
  return c})();

/* ===== NATURES (estilo Pokémon) =====
   Antes da 1ª ação da partida (tempo pausado) o jogador arrasta cada criatura para uma Nature, por NATURE_SECS segundos.
   Quem ficar sem Nature recebe uma sorteada. up = atributo que sobe NATURE_PCT%, down = atributo que cai NATURE_PCT% (null = neutra).
   Atributos: atk, def, spatk, spdef, spd (a Nature não mexe no HP). O efeito soma com os outros bônus em % (itens, buffs). */
const NATURE_PCT=10,NATURE_SECS=60;
const NATURES={
  adamant:{n:'Adamant',up:'atk',down:'spatk'},   bashful:{n:'Bashful',up:null,down:null},   bold:{n:'Bold',up:'def',down:'atk'},
  brave:{n:'Brave',up:'atk',down:'spd'},         calm:{n:'Calm',up:'spdef',down:'atk'},       careful:{n:'Careful',up:'spdef',down:'spatk'},
  docile:{n:'Docile',up:null,down:null},         gentle:{n:'Gentle',up:'spdef',down:'def'},   hardy:{n:'Hardy',up:null,down:null},
  hasty:{n:'Hasty',up:'spd',down:'def'},         impish:{n:'Impish',up:'def',down:'spatk'},   jolly:{n:'Jolly',up:'spd',down:'spatk'},
  lax:{n:'Lax',up:'def',down:'spdef'},           lonely:{n:'Lonely',up:'atk',down:'def'},     mild:{n:'Mild',up:'spatk',down:'def'},
  modest:{n:'Modest',up:'spatk',down:'atk'},     naive:{n:'Naive',up:'spd',down:'spdef'},      naughty:{n:'Naughty',up:'atk',down:'spdef'},
  quiet:{n:'Quiet',up:'spatk',down:'spd'},       quirky:{n:'Quirky',up:null,down:null},       rash:{n:'Rash',up:'spatk',down:'spdef'},
  relaxed:{n:'Relaxed',up:'def',down:'spd'},     sassy:{n:'Sassy',up:'spdef',down:'spd'},       serious:{n:'Serious',up:null,down:null},
  timid:{n:'Timid',up:'spd',down:'atk'}};
/* Disposição da tabela na tela (5 x 5) */
const NATURE_GRID=[['hardy','lonely','brave','adamant','naughty'],['bold','docile','relaxed','impish','lax'],['timid','hasty','serious','jolly','naive'],['modest','mild','quiet','bashful','rash'],['calm','gentle','sassy','careful','quirky']];
const STAT_N={hp:'HP',atk:'Atk',def:'Def',spatk:'Sp.Atk',spdef:'Sp.Def',spd:'Speed'};
/* Cor de fundo dos botões de skill (igual para todas as criaturas): skill = skills 1 e 2, ult = ultimate */
const BTN_COLOR={skill:'#e8905a',ult:'#e0b84a'};
/* Atributos (estilo Pokémon). Ordem da tela: coluna 1 = HP, Atk, Def | coluna 2 = Sp.Atk, Sp.Def, Speed */
const STATS=[['HP','hp'],['Atk','atk'],['Def','def'],['Sp.Atk','spatk'],['Sp.Def','spdef'],['Speed','spd']];
/* Flags de teste (mude para false quando suas criaturas e golpes estiverem prontos) */
const SKILL_DEMO=true;   // true = criaturas sem golpes recebem 2 opções de teste por slot ("Golpe Teste"), para testar a escolha de skills
const MANA=60;            // mana máxima no nível 1
const MANA_CFG={perLevel:10,regen:8,regenPerLevel:.9};   // +10 de mana máxima por nível; regeneração por turno
/* BASE STATS: em vez de `stats:[...]` a criatura (ou cada evolução) pode trazer `base:[HP,Atk,Def,SpAtk,SpDef,Speed]` = os Base Stats REAIS dos jogos Pokémon (ex.: Squirtle 44/48/65/50/64/43).
   O jogo converte para os atributos da partida multiplicando por BASE_MULT (HP x20, Atk/Def/SpAtk/SpDef x1,5, Speed x1,4) — calibrado para dar quase os mesmos valores que já usávamos. Depois o nível sobe +12%/nível como sempre. */
const BASE_MULT=[20,1.5,1.5,1.5,1.5,1.4];
const fromBase=b=>b.map((v,i)=>Math.round(v*BASE_MULT[i]));
const SKILL_L15=13;   // nível em que o herói ganha a escolha OPCIONAL de uma 3ª skill (hero.skills.l15 = [opção A, opção B]): ela substitui a Skill 1 ou a Skill 2, ou pode ser ignorada
const SKILL_UNLOCK={s1:3,s2:6,ult:9};    // nível mínimo de cada skill (Atk Basic: nível 1)
const RESPAWN={levelsPerTurn:5};        // turnos de respawn = ceil(nível / 5): 1-5 = 1 turno, 6-10 = 2...
const AI={buyChance:.7,retreatHp:.35};  // IA do adversário (compra de itens e recuo com pouca vida)
const TOKEN_SIZE=130;     // tamanho de referência (pequeno), em px do mapa (maior lado do sprite)
const TOKEN_SIZES={small:TOKEN_SIZE,medium:160,large:190};   // categorias: cada criatura/forma usa size:'small'|'medium'|'large' (veja HERO_DATA)
const DMG_SCALE=5;        // multiplicador global de dano (ajuste de balanceamento)

/* Turnos: Action Phase (planejamento) -> Resolution Phase (resolução com log) */
const ITEM_SLOTS=4;   // itens por Pokémon (teste temporário: 4 em vez de 6)
const TURN={actionSecs:120,stepMs:650,oppDelay:1200,bannerMs:1000,heroMs:1000};   // heroMs: pausa extra (ms) depois da ação de cada herói na resolução   // 2:00 de ação; pausa entre passos; espera simulada do adversário
const MAP_RASTER=1.5;                                   // otimização: o terreno do mapa vira uma imagem fixa nessa escala (1.5 = nítida e leve; 2 = mais nítida com zoom, mais pesada; 0 = desliga e usa o vetor)
/* RELEVO DO MAPA (só na selva; lanes, rio e bases são sempre planos). Platô = alto (+1), baixada = baixo (-1).
   on = liga/desliga · seed = muda o desenho do relevo · high = % da selva que vira platô (o platô só tem acesso por rampas de madeira, 2 ou 3 por platô) · minCluster = menor tamanho de uma área de relevo
   visBonus.high = quadrado extra de visão (só em linha reta) para quem está no alto · peek = quem está embaixo ainda vê o platô a até N quadrados de distância
   dmgPerLevel = (futuro) bônus de dano por nível de altura (0 = desligado; ex.: .1 = +10% de dano de quem está mais alto) */
const ELEV_CFG={on:true,seed:77,high:.30,minCluster:4,visBonus:{high:1},peek:1,dmgPerLevel:0};
const GRID_ROWS=14;                                     // quadrados na vertical do mapa; os quadrados são sempre QUADRADOS (a quantidade na horizontal se ajusta à largura da tela, ~36)
const GRID_SUB=3;                                       // fator de alcance: 1 "ponto" de alcance (skills, visão, itens) = 3 quadrados + 1. Não muda o tamanho do mapa
const REPEL_BONUS=4;                                    // item Repel: o próximo movimento anda +4 quadrados
/* MOVIMENTO PROGRESSIVO: quadrados = move do cadastro (3 a 5 no início) + lvBonus a partir do nível lvAt + 1 quadrado a cada 'per'% de Speed ACIMA do natural do nível (itens, buffs, nature; no máx. maxSpd; Speed abaixo do natural tira o mesmo). Nunca passa de cap nem fica abaixo de min. */
const MOVE_PROG={lvAt:10,lvBonus:1,per:25,maxSpd:2,cap:7,min:2};
const moveFromSpeed=s=>s>=90?7:s>=76?6:s>=61?5:s>=40?4:3;   // usado só quando a criatura NÃO tem 'move' no cadastro
const VISION_CFG={radius:5,high:2,low:0,base:6};         // VISÃO (fog) circular, em quadrados: radius = raio de cada criatura · high = raio EXTRA de quem está num high ground · low = raio a menos de quem está no baixo · base = raio da base
const VISION=1;                                         // campo de visão dos heróis, em "pontos" (1 ponto = GRID_SUB*1+1 = 4 quadrados) (fog)
/* Crítico: chance total = CRIT.base + 'crit' do golpe (em %). Dano crítico = x mult. Base 0 = só golpes com 'crit' podem critar */
const CRIT={base:0,mult:1.5};
const DODGE={perPoint:.15,max:15};   /* antes 1% por ponto de Speed e teto de 60% (errava demais): agora 0,15% por ponto, teto de 15% */
const DMG_K=9;              /* escala da fórmula de dano estilo Gen V (veja dmgCalc em game.js); calibrada para manter o dano médio parecido com o anterior */
const DMG_ROLL=.85;         /* variação aleatória do dano: de 85% a 100% (como nos jogos) */
const HP_REGEN={pct:1,perLevel:.1};   /* cura natural por turno: % do HP máximo = pct + perLevel*(nível-1) (Nv1 1%, Nv15 2,4%) */                        // destreza = % de chance do oponente errar (miss), com teto

/* Derrotar um herói adversário (kill): o assassino ganha XP e gold; quem ajudou (atacou com dano ou aplicou debuff/status no derrotado) ganha assistPct% disso.
   Valor base = xpBase + xpPerLevel x (nível do derrotado - 1) (idem gold). Se o derrotado tem nível MAIOR que o seu, ganha mais (+lvlDiffPct% por nível de diferença), se menor ganha menos (limites minMult e maxMult). */
const KILL={xpBase:120,xpPerLevel:40,goldBase:200,goldPerLevel:25,lvlDiffPct:10,minMult:.5,maxMult:2,assistPct:50};
const FEED_SECS=15;   // tempo (segundos) que cada mensagem global fica na tela

/* Experiência e nível dos heróis: precisa de mais XP a cada nível; cada nível aumenta os atributos */
/* EV (pontos de esforço): 6 pontos no nível 1 + 4 por nível = 62 no nível 15; limite de 30 por atributo; cada ponto = +pct% do atributo (HP e Speed valem w x). Distribuição PERMANENTE (não dá para redistribuir) */
const EV_CFG={init:6,perLevel:4,cap:30,pct:.6,w:{hp:.75,spd:.75}};
const XP={base:60,factor:1.27,maxLevel:15,statGrowth:.163};   // XP p/ nível N = base * factor^(N-1); +12% dos atributos por nível

/* Monstros das lanes (waves). Crescem com os turnos, sempre mais fracos que o ritmo dos heróis */
const MONSTER={hpGrowth:.18,atkGrowth:.14,xpGrowth:.20,   // crescimento por nível (vale para todos os monstros); atkGrowth vale para Atk e Sp.Atk
  defGrowth:.10,     // crescimento de Def e Sp.Def por nível do monstro
  turnsPerLevel:7,   // a cada 7 turnos os monstros sobem 1 nível
  xpMult:2,          // multiplicador da XP que os monstros dão aos heróis (progressão mais rápida)
  count:[2,4],       // (reserva) usado só se countByTurn não cobrir o turno
  countByTurn:[{to:10,c:[1,2]},{to:20,c:[2,3]},{to:9999,c:[3,4]}],   // total de monstros por ponto conforme o turno: T1-10 = 1 a 2, T11-20 = 2 a 3, T21+ = 3 a 4 (a chance de cada tipo/raro não muda)
  zoneCount:{},      // (opcional) total por zona, ex.: {jungle:[3,5]} (zonas: lane, river, jungle)
  zoneLevel:{highground:1},      // (opcional) níveis extras por zona, ex.: {jungle:2} = monstros da selva nascem 2 níveis acima
  skillChance:.5,    // chance de o monstro usar uma skill (se tiver alguma liberada e fora de recarga) em vez do ataque básico
  dmgScale:2};       // multiplicador do dano dos monstros contra heróis
/* TIPOS DE MONSTRO (valores no nível 1). O id (rattata, raticate...) é a chave; o mesmo id é usado em MONSTER_ART (sprites.js).
   name    = nome exibido
   types   = ['normal'] ou ['fire','flying']: define vantagens/desvantagens (tabela TYPE_CHART) quando os heróis atacam o monstro e quando ele ataca os heróis (STAB +5%)
   hp, atk = obrigatórios · spatk (padrão = atk) · def e spdef (padrão 0) = atributos no nível 1 (ver defGrowth)
   xp      = XP dado ao morrer (o XP do herói que mata é dividido entre os heróis do ponto) · gold = [mín, máx]
   chance  = (opcional) 0 a 1 = probabilidade de CADA VAGA do bando (count) ser este monstro (.2 = 20% por vaga). Não aumenta o total do ponto: ele ocupa o lugar de um comum.
             SEM chance = comum: preenche as vagas restantes, sorteado pelo weight (peso, padrão 1)
   size    = (opcional) tamanho do sprite no mapa: 'small' (padrão, 130) | 'medium' (160) | 'large' (190) — mesmos valores de TOKEN_SIZES dos heróis
   zones   = (opcional) onde pode nascer: ['lane'], ['jungle'], ['river'], ['highground'] ou combinações. Sem zones nasce em qualquer ponto.
             ZONAS: lane = lanes · river = rio · jungle = selva plana (NÃO inclui o platô) · highground = SOMENTE os platôs altos (high ground). Monstros com zones:['highground'] só aparecem lá; monstros sem zones nascem em qualquer lugar, inclusive nos platôs
   skills  = (opcional) lista de golpes: {at:NÍVEL DO MONSTRO em que aprende, id, name, type, dmg:'special' (omita = físico), power, cd, status:{...}} (mesmos campos das skills dos heróis;
             o monstro usa uma skill liberada com chance MONSTER.skillChance, senão ataca normal) */
const MONSTER_TYPES={
  /* BOSS: boss:true = não nasce nos bandos; é o chefe que patrulha o rio (BOSS_CFG logo abaixo). Imagem: sprites/mewtwo.png (MONSTER_ART em sprites.js) */
  mewtwo:{name:'Mewtwo',types:['psychic'],size:'large',boss:true,hp:2400,atk:30,spatk:40,def:10,spdef:10,xp:600,gold:[350,450],
    skills:[{at:1,id:'psystrike',name:'Psystrike',type:'psychic',dmg:'special',power:1.4,cd:2},{at:1,id:'shadow_ball',name:'Shadow Ball',type:'ghost',dmg:'special',power:1,cd:1}]},
  /* MINI BOSSES (mini:true = não nascem nos bandos; ver MINIBOSS_CFG). Imagens: mob/hitmonchan.png, mob/hitmonlee.png */
  hitmonchan:{name:'Hitmonchan',types:['fighting'],size:'large',mini:true,hp:600,atk:24,spatk:20,def:14,spdef:14,xp:400,gold:[160,220],
    drops:[{id:'fighting_gem',qty:[1,2],chance:1},{id:'punching_glove',qty:1,chance:.6}],
    skills:[{at:1,id:'mach_punch',name:'Mach Punch',type:'fighting',power:.6,cd:0},{at:1,id:'thunder_punch',name:'Thunder Punch',type:'electric',power:.8,cd:2,status:{para:{turns:[2,3],chance:25,miss:50}}}]},
  hitmonlee:{name:'Hitmonlee',types:['fighting'],size:'large',mini:true,hp:560,atk:28,spatk:18,def:12,spdef:12,xp:400,gold:[160,220],
    drops:[{id:'fighting_gem',qty:[1,2],chance:1},{id:'red_onion',qty:1,chance:.6}],
    skills:[{at:1,id:'rolling_kick',name:'Rolling Kick',type:'fighting',power:.65,cd:0},{at:1,id:'high_jump_kick',name:'High Jump Kick',type:'fighting',power:1.2,cd:2}]},
  rattata:{name:'Rattata',types:['normal'],hp:75,atk:7,xp:40,gold:[10,20],drops:[{id:'rat_fang',qty:[1],chance:.6}]},
  zigzagoon:{name:'Zigzagoon',types:['normal'],hp:90,atk:7,xp:40,gold:[10,20],drops:[{id:'rat_fang',qty:[1],chance:.6}]},
  raticate:{name:'Raticate',types:['normal'],size:'medium',hp:170,atk:15,xp:110,gold:[25,40],chance:.2,drops:[{id:'rat_fang',qty:[2],chance:.7},{id:'animal_fang',qty:1,chance:.35},{id:'smart_candy',qty:1,chance:.15}],skills:[{at:1,id:'hyper_fang',name:'Hyper Fang',type:'normal',power:0.6,cd:2}]},
  linoone:{name:'Linoone',types:['normal'],size:'medium',hp:190,atk:17,xp:120,gold:[25,40],chance:.2,drops:[{id:'rat_fang',qty:[2],chance:.7},{id:'animal_fang',qty:1,chance:.35},{id:'smart_candy',qty:1,chance:.15}],skills:[{at:1,id:'slash',name:'Slash',type:'normal',power:0.6,cd:2}]},
  oddish:{name:'Oddish',types:['grass','poison'],hp:95,atk:8,spatk:10,xp:45,gold:[12,22],zones:['jungle'],drops:[{id:'grass_gem',qty:[1],chance:.7}]},                           // comum, só nasce na selva
  pidove:{name:'Pidove',types:['normal','flying'],hp:85,atk:9,xp:50,gold:[14,24],zones:['highground'],drops:[{id:'sharp_beak',qty:[1],chance:.7}]},                                    // ave comum, SÓ nasce nos platôs altos
  tranquill:{name:'Tranquill',types:['normal','flying'],size:'medium',hp:175,atk:17,xp:130,gold:[30,48],chance:.25,zones:['highground'],drops:[{id:'sharp_beak',qty:[2],chance:.7}],skills:[{at:1,id:'aerial_ace',name:'Aerial Ace',type:'flying',power:0.55,cd:2}]},   // 25% por vaga, só nos platôs
  gloom:{name:'Gloom',types:['grass','poison'],size:'medium',hp:185,atk:15,spatk:19,xp:125,gold:[28,45],chance:.2,zones:['jungle'],drops:[{id:'grass_gem',qty:[1,2],chance:.7},{id:'miracle_seed',qty:1,chance:.4}],skills:[{at:1,id:'acid',name:'Acid',type:'poison',dmg:'special',power:0.5,cd:2}]},   // 20% por vaga, só na selva
  /* ===== MONSTROS DE CLIMA (wx:'id do clima' em WEATHERS): só nascem na selva plana do triângulo com aquele clima ativo; nunca nos bandos normais ===== */
  psyduck:{wx:'rain',name:'Psyduck',types:['water'],hp:105,atk:9,spatk:11,xp:55,gold:[16,26],drops:[{id:'water_gem',qty:[1],chance:.7}],skills:[{at:1,id:'water_gun',name:'Water Gun',type:'water',dmg:'special',power:0.4,cd:2}]},
  golduck:{wx:'rain',name:'Golduck',types:['water'],size:'medium',hp:210,atk:16,spatk:20,xp:140,gold:[35,55],chance:.25,drops:[{id:'water_stone',qty:[1,2],chance:.35},{id:'mystic_water',qty:1,chance:.15}],skills:[{at:1,id:'water_gun',name:'Water Gun',type:'water',dmg:'special',power:0.4,cd:2}]},
  snom:{wx:'snow',name:'Snom',types:['ice','bug'],hp:105,atk:9,spatk:11,xp:55,gold:[16,26],drops:[{id:'comet_shard',qty:[1],chance:.7}],skills:[{at:1,id:'powder_snow',name:'Powder Snow',type:'ice',dmg:'special',power:0.4,cd:2}]},
  frosmoth:{wx:'snow',name:'Frosmoth',types:['ice','bug'],size:'medium',hp:210,atk:16,spatk:20,xp:140,gold:[35,55],chance:.25,drops:[{id:'ice_stone',qty:[1,2],chance:.35},{id:'never_melt_ice',qty:1,chance:.15}],skills:[{at:1,id:'powder_snow',name:'Powder Snow',type:'ice',dmg:'special',power:0.4,cd:2}]},
  geodude:{wx:'sandstorm',name:'Geodude',types:['rock','ground'],hp:105,atk:11,spatk:9,xp:55,gold:[16,26],drops:[{id:'smooth_rock',qty:[1],chance:.7}],skills:[{at:1,id:'rock_throw',name:'Rock Throw',type:'rock',power:0.55,cd:2}]},
  graveler:{wx:'sandstorm',name:'Graveler',types:['rock','ground'],size:'medium',hp:210,atk:20,spatk:16,xp:140,gold:[35,55],chance:.25,drops:[{id:'hard_stone',qty:[1,2],chance:.35},{id:'soft_sand',qty:1,chance:.15}],skills:[{at:1,id:'rock_throw',name:'Rock Throw',type:'rock',power:0.55,cd:2}]},
  alolan_rattata:{wx:'night',name:'Alolan Rattata',types:['normal','dark'],hp:105,atk:11,spatk:9,xp:55,gold:[16,26],drops:[{id:'darkinium',qty:[1],chance:.7}],skills:[{at:1,id:'bite',name:'Bite',type:'dark',power:0.6,cd:2}]},
  alolan_raticate:{wx:'night',name:'Alolan Raticate',types:['normal','dark'],size:'medium',hp:210,atk:20,spatk:16,xp:140,gold:[35,55],chance:.25,drops:[{id:'dark_gem',qty:[1,2],chance:.35},{id:'moon_shard',qty:1,chance:.15}],skills:[{at:1,id:'bite',name:'Bite',type:'dark',power:0.6,cd:2}]},
  bellsprout:{wx:'sun',name:'Bellsprout',types:['grass','poison'],hp:105,atk:11,spatk:9,xp:55,gold:[16,26],drops:[{id:'green_petal',qty:[1],chance:.7}],skills:[{at:1,id:'razor_leaf',name:'Razor Leaf',type:'grass',power:0.55,cd:2}]},
  weepinbell:{wx:'sun',name:'Weepinbell',types:['grass','poison'],size:'medium',hp:210,atk:20,spatk:16,xp:140,gold:[35,55],chance:.25,drops:[{id:'aguav_berry',qty:[1,2],chance:.35},{id:'sun_shard',qty:1,chance:.15}],skills:[{at:1,id:'razor_leaf',name:'Razor Leaf',type:'grass',power:0.55,cd:2}]},
  magnemite:{wx:'magnetism',name:'Magnemite',types:['steel','electric'],hp:105,atk:9,spatk:11,xp:55,gold:[16,26],drops:[{id:'wacan_berry',qty:[1],chance:.7}],skills:[{at:1,id:'thunder_shock',name:'Thunder Shock',type:'electric',dmg:'special',power:0.4,cd:2}]},
  magneton:{wx:'magnetism',name:'Magneton',types:['steel','electric'],size:'medium',hp:210,atk:16,spatk:20,xp:140,gold:[35,55],chance:.25,drops:[{id:'electrium',qty:[1,2],chance:.35},{id:'magnet',qty:1,chance:.15}],skills:[{at:1,id:'thunder_shock',name:'Thunder Shock',type:'electric',dmg:'special',power:0.4,cd:2}]},
  taillow:{wx:'wind',name:'Taillow',types:['normal','flying'],hp:100,atk:10,xp:55,gold:[16,26],drops:[{id:'silver_wing',qty:[1],chance:.7}]},
  swellow:{wx:'wind',name:'Swellow',types:['normal','flying'],size:'medium',hp:200,atk:19,xp:140,gold:[35,55],chance:.25,drops:[{id:'flyinium',qty:[1,2],chance:.35},{id:'wind_feather',qty:1,chance:.15}],skills:[{at:3,id:'wing_attack',name:'Wing Attack',type:'flying',power:.6,cd:2}]},
  ekans:{wx:'toxic',name:'Ekans',types:['poison'],hp:105,atk:11,spatk:9,xp:55,gold:[16,26],drops:[{id:'toxic_orb',qty:[1],chance:.7}],skills:[{at:1,id:'poison_tail',name:'Poison Tail',type:'poison',power:0.55,cd:2}]},
  arbok:{wx:'toxic',name:'Arbok',types:['poison'],size:'medium',hp:210,atk:20,spatk:16,xp:140,gold:[35,55],chance:.25,drops:[{id:'black_sludge',qty:[1,2],chance:.35},{id:'poison_barb',qty:1,chance:.15}],skills:[{at:1,id:'poison_tail',name:'Poison Tail',type:'poison',power:0.55,cd:2}]},
  /* ----- monstros de clima do PLATÔ (highground) dentro do triângulo com clima: wz:'highground' (os sem wz são da selva plana) ----- */
  wiglett:{wx:'rain',wz:'highground',name:'Wiglett',types:['water'],hp:135,atk:12,spatk:14,xp:75,gold:[22,34],drops:[{id:'water_gem',qty:[1,2],chance:.7}],skills:[{at:1,id:'water_gun',name:'Water Gun',type:'water',dmg:'special',power:0.4,cd:2}]},
  wugtrio:{wx:'rain',wz:'highground',name:'Wugtrio',types:['water'],size:'medium',hp:270,atk:21,spatk:25,xp:180,gold:[48,72],chance:.25,drops:[{id:'water_stone',qty:[2,3],chance:.35},{id:'mystic_water',qty:1,chance:.15}],skills:[{at:1,id:'water_gun',name:'Water Gun',type:'water',dmg:'special',power:0.4,cd:2}]},
  smoochum:{wx:'snow',wz:'highground',name:'Smoochum',types:['ice','psychic'],hp:135,atk:12,spatk:14,xp:75,gold:[22,34],drops:[{id:'comet_shard',qty:[1,2],chance:.7}],skills:[{at:1,id:'powder_snow',name:'Powder Snow',type:'ice',dmg:'special',power:0.4,cd:2}]},
  jynx:{wx:'snow',wz:'highground',name:'Jynx',types:['ice','psychic'],size:'medium',hp:270,atk:21,spatk:25,xp:180,gold:[48,72],chance:.25,drops:[{id:'ice_stone',qty:[2,3],chance:.35},{id:'never_melt_ice',qty:1,chance:.15}],skills:[{at:1,id:'powder_snow',name:'Powder Snow',type:'ice',dmg:'special',power:0.4,cd:2}]},
  archen:{wx:'sandstorm',wz:'highground',name:'Archen',types:['rock','flying'],hp:135,atk:14,spatk:12,xp:75,gold:[22,34],drops:[{id:'smooth_rock',qty:[1,2],chance:.7}],skills:[{at:1,id:'rock_throw',name:'Rock Throw',type:'rock',power:0.55,cd:2}]},
  archeops:{wx:'sandstorm',wz:'highground',name:'Archeops',types:['rock','flying'],size:'medium',hp:270,atk:25,spatk:21,xp:180,gold:[48,72],chance:.25,drops:[{id:'hard_stone',qty:[2,3],chance:.35},{id:'soft_sand',qty:1,chance:.15}],skills:[{at:1,id:'rock_throw',name:'Rock Throw',type:'rock',power:0.55,cd:2}]},
  nickit:{wx:'night',wz:'highground',name:'Nickit',types:['dark'],hp:135,atk:14,spatk:12,xp:75,gold:[22,34],drops:[{id:'darkinium',qty:[1,2],chance:.7}],skills:[{at:1,id:'bite',name:'Bite',type:'dark',power:0.6,cd:2}]},
  thievul:{wx:'night',wz:'highground',name:'Thievul',types:['dark'],size:'medium',hp:270,atk:25,spatk:21,xp:180,gold:[48,72],chance:.25,drops:[{id:'dark_gem',qty:[2,3],chance:.35},{id:'moon_shard',qty:1,chance:.15}],skills:[{at:1,id:'bite',name:'Bite',type:'dark',power:0.6,cd:2}]},
  shroomish:{wx:'sun',wz:'highground',name:'Shroomish',types:['grass'],hp:135,atk:14,spatk:12,xp:75,gold:[22,34],drops:[{id:'green_petal',qty:[1,2],chance:.7}],skills:[{at:1,id:'razor_leaf',name:'Razor Leaf',type:'grass',power:0.55,cd:2}]},
  breloom:{wx:'sun',wz:'highground',name:'Breloom',types:['grass','fighting'],size:'medium',hp:270,atk:25,spatk:21,xp:180,gold:[48,72],chance:.25,drops:[{id:'aguav_berry',qty:[2,3],chance:.35},{id:'sun_shard',qty:1,chance:.15}],skills:[{at:1,id:'razor_leaf',name:'Razor Leaf',type:'grass',power:0.55,cd:2}]},
  blitzle:{wx:'magnetism',wz:'highground',name:'Blitzle',types:['electric'],hp:135,atk:12,spatk:14,xp:75,gold:[22,34],drops:[{id:'wacan_berry',qty:[1,2],chance:.7}],skills:[{at:1,id:'thunder_shock',name:'Thunder Shock',type:'electric',dmg:'special',power:0.4,cd:2}]},
  zebstrika:{wx:'magnetism',wz:'highground',name:'Zebstrika',types:['electric'],size:'medium',hp:270,atk:21,spatk:25,xp:180,gold:[48,72],chance:.25,drops:[{id:'electrium',qty:[2,3],chance:.35},{id:'magnet',qty:1,chance:.15}],skills:[{at:1,id:'thunder_shock',name:'Thunder Shock',type:'electric',dmg:'special',power:0.4,cd:2}]},
  wingull:{wx:'wind',wz:'highground',name:'Wingull',types:['water', 'flying'],hp:135,atk:12,spatk:13,xp:75,gold:[22,34],drops:[{id:'silver_wing',qty:[1,2],chance:.7}]},
  pelipper:{wx:'wind',wz:'highground',name:'Pelipper',types:['water', 'flying'],size:'medium',hp:270,atk:22,spatk:24,xp:180,gold:[48,72],chance:.25,drops:[{id:'flyinium',qty:[2,3],chance:.35},{id:'wind_feather',qty:1,chance:.15}],skills:[{at:3,id:'wing_attack',name:'Wing Attack',type:'flying',power:.6,cd:2}]},
  trubbish:{wx:'toxic',wz:'highground',name:'Trubbish',types:['poison'],hp:135,atk:14,spatk:12,xp:75,gold:[22,34],drops:[{id:'toxic_orb',qty:[1,2],chance:.7}],skills:[{at:1,id:'poison_tail',name:'Poison Tail',type:'poison',power:0.55,cd:2}]},
  garbodor:{wx:'toxic',wz:'highground',name:'Garbodor',types:['poison'],size:'medium',hp:270,atk:25,spatk:21,xp:180,gold:[48,72],chance:.25,drops:[{id:'black_sludge',qty:[2,3],chance:.35},{id:'poison_barb',qty:1,chance:.15}],skills:[{at:1,id:'poison_tail',name:'Poison Tail',type:'poison',power:0.55,cd:2}]},
  shelmet:{wx:'swarm',name:'Shelmet',types:['bug'],hp:105,atk:11,spatk:9,xp:55,gold:[16,26],drops:[{id:'silver_powder',qty:[1],chance:.7}],skills:[{at:1,id:'struggle_bug',name:'Struggle Bug',type:'bug',power:0.5,cd:2}]},
  accelgor:{wx:'swarm',name:'Accelgor',types:['bug'],size:'medium',hp:210,atk:20,spatk:16,xp:140,gold:[35,55],chance:.25,drops:[{id:'tanga_berry',qty:[1,2],chance:.35},{id:'energy_powder',qty:1,chance:.15}],skills:[{at:1,id:'struggle_bug',name:'Struggle Bug',type:'bug',power:0.5,cd:2}]},
  volbeat:{wx:'swarm',wz:'highground',name:'Volbeat',types:['bug'],hp:135,atk:14,spatk:12,xp:75,gold:[22,34],drops:[{id:'silver_powder',qty:[1,2],chance:.7}],skills:[{at:1,id:'struggle_bug',name:'Struggle Bug',type:'bug',power:0.5,cd:2}]},
  illumise:{wx:'swarm',wz:'highground',name:'Illumise',types:['bug'],size:'medium',hp:270,atk:25,spatk:21,xp:180,gold:[48,72],chance:.25,drops:[{id:'tanga_berry',qty:[2,3],chance:.35},{id:'energy_powder',qty:1,chance:.15}],skills:[{at:1,id:'struggle_bug',name:'Struggle Bug',type:'bug',power:0.5,cd:2}]}};

/* ===== CLIMAS (mecânica do clima) =====
   O mapa tem 4 triângulos de selva (esquerda, cima, direita, baixo vistos do lado azul). Do turno 1 em diante UM triângulo por vez tem clima, por 'duration' turnos;
   depois ele volta ao normal e o clima passa para o PRÓXIMO triângulo em sentido horário, com um clima sorteado que NÃO repete o anterior.
   Quem entra num ponto vazio da selva plana (não vale platô/lane/rio) do triângulo com clima desperta SÓ os monstros do clima (mons). Monstros já nascidos continuam depois que o clima acaba.
   id = chave · name/icon = HUD e mapa · col = cor do ícone/HUD · tint/tintA = cor e opacidade do véu no triângulo · fx = efeito visual (rain, snow, sand, night, sun, magnet, wind, toxic) · lvBonus = níveis extras dos monstros do clima
   mons = ids de MONSTER_TYPES com wx:'este id'. Para criar um clima novo: adicione monstros com wx:'novo_id', drops em DROP_ITEMS e uma linha aqui (veja o GUIA_ASSETS.pdf) */
const WEATHER_CFG={duration:5,lvBonus:1,startTurn:1};
const WEATHERS=[
{id:'rain',name:'Chuva',icon:'🌧️',col:'#4aa3ff',tint:'#1d4a8a',tintA:.16,fx:'rain'},
{id:'snow',name:'Neve',icon:'❄️',col:'#bfe8ff',tint:'#cfe8ff',tintA:.10,fx:'snow'},
{id:'sandstorm',name:'Tempestade de Areia',icon:'🏜️',col:'#e0b45a',tint:'#b98a3a',tintA:.20,fx:'sand'},
{id:'night',name:'Noite',icon:'🌙',col:'#8c9cff',tint:'#040a2a',tintA:.34,fx:'night'},
{id:'sun',name:'Sol',icon:'☀️',col:'#ffd04a',tint:'#ffcf55',tintA:.12,fx:'sun'},
{id:'magnetism',name:'Magnetismo',icon:'🧲',col:'#8fa0ff',tint:'#6a7cff',tintA:.10,fx:'magnet'},
{id:'wind',name:'Ventania',icon:'🌬️',col:'#bff2e6',tint:'#a8e0d4',tintA:.08,fx:'wind'},
{id:'toxic',name:'Gás Tóxico',icon:'☣️',col:'#c06bff',tint:'#7a2a8a',tintA:.16,fx:'toxic'},
{id:'swarm',name:'Enxame',icon:'🐛',col:'#9be05a',tint:'#b8f08a',tintA:.16,fx:'swarm'}
/* >>> NOVOS CLIMAS: vírgula na linha acima e cole aqui */
];

/* CHEFE DO RIO (Mewtwo): nasce com a partida em um ponto aleatório do rio e, a cada turno, anda 'step' quadrados subindo ou descendo o rio (inverte ao chegar numa ponta). Nunca sai do rio.
   Só é visto por quem enxerga o quadrado dele. Ataca o herói mais próximo (qualquer time) a até 'vision' quadrados. type = id em MONSTER_TYPES · respawnTurns = turnos para reaparecer depois de derrotado */
const BOSS_CFG={type:'mewtwo',step:3,vision:3,respawnTurns:10,startTurn:50,startLevel:20,turnsPerLevel:7,maxLevel:20};   // Mewtwo só aparece a partir do turno startTurn, já no nível startLevel
/* MINI BOSSES: a cada 'every' turnos um mini boss nasce numa ponta do mapa (canto da lane top ou da lane bot, alternando; o 1º é sorteado), avisado 'warn' turnos antes; fica parado 'stay' turnos e some. Nível = nível dos monstros + lvBonus */
const MINIBOSS_CFG={every:10,warn:3,stay:5,lvBonus:2,types:['hitmonchan','hitmonlee']};
/* startLevel = nível do boss no início da partida · turnsPerLevel = sobe 1 nível a cada N turnos jogados · maxLevel = nível máximo.
   Regra de comportamento (fixa): com algum herói a 'vision' quadrados ele PARA de andar e ataca até o herói sair; sem ninguém na área volta a patrulhar. Ele nunca persegue. */

/* Torres: são pontos do mapa (geram monstros ao entrar), têm vida e atacam heróis inimigos no mesmo ponto */
/* CRISTAL DA BASE: cada base tem um cristal com vida que NÃO ataca. Derrubar o cristal do adversário vence a partida. Para atacá-lo é preciso estar na base inimiga (o mesmo quadrado do cristal, ou o alcance do golpe chegar até lá). */
const CRYSTAL={hp:2500};
/* LENDÁRIOS das bases (Team Kyogre = azul, embaixo; Team Groundon = vermelho, em cima). face = para onde o sprite deve olhar na tela; artFace = para onde a SUA arte PNG olha (se for diferente, o jogo espelha). Tamanho: large */
const LEGEND_CFG={kyogre:{face:'left',artFace:'right'},groundon:{face:'right',artFace:'right'}};
const TOWER={hp:[800,650,500],def:[40,35,30],spdef:[40,35,30],dmg:90,range:3};   /* def/spdef por tier (T1,T2,T3): redução de dano em % (40 = o golpe causa 40% a menos, como num herói com 40 de Def); o cristal das lendas não tem */   // vida por tier: T1 (perto da base) 800, T2 650, T3 (ponta da lane) 500; dano por ataque
const SLOTS=[['basic','Ataque básico'],['s1','Habilidade'],['s2','Habilidade'],['ult','Ultimate']];

/* Status aplicados por skills (ex.: burn = dano contínuo por turno, em % da vida máxima) */
/* pct = % da VIDA MÁXIMA perdida por turno · turns = quantos turnos dura · chance = % de chance de aplicar a cada acerto (omita = 100%)
   bind = prende o alvo no ponto (não pode se mover, nem se os monstros já foram limpos) e também tira pct% por turno */
const STATUS={burn:{name:'Burn',desc:'Perde vida a cada turno'},bind:{name:'Preso',desc:'Preso no ponto (não pode se mover) e perde vida a cada turno'},
  para:{name:'Paralyze',desc:'Chance de errar golpes e ataque básico'},
  frozen:{name:'Frozen',desc:'Congelado: não pode agir — não move, não ataca e não usa itens (Pokémon do tipo ice são imunes)'},
  sleep:{name:'Sleep',desc:'Dormindo: não pode mover nem atacar'},
  poison:{name:'Poison',desc:'Envenenado: perde 1/8 da vida máxima por turno'},
  fear:{name:'Medo',desc:'Com medo: tem chance de não atacar no próximo turno, mesmo com o ataque planejado'},
  confusion:{name:'Confusion',desc:'Confuso: não obedece à movimentação e anda para um quadrado aleatório dentro do alcance'}};   // sleep: turns:[1,2] = dorme 1 ou 2 turnos (sorteia); começa no próximo turno; o item Awakening cancela   // para: miss = % de chance de errar (padrão 50); turns pode ser faixa [2,4] (sorteia a cada aplicação)

/* Skill universal: todo herói possui */
const SKILL_BASIC={id:'basic',name:'Atk Basic',cd:0,target:'enemy',power:1,fx:'tackle',   // o ataque básico é sempre corpo a corpo: atinge só quem está em um quadrado adjacente (ou no mesmo quadrado)
  desc:'Ataque simples: causa dano igual ao Ataque do herói num alvo em um quadrado adjacente (ou no mesmo quadrado).'};

/* CRIATURAS. Cada uma tem:
   cx      = (opcional) complexidade de jogo mostrada no quadro Informations da seleção: 1 = Fácil · 2 = Médio · 3 = Difícil (sem cx = "A definir")
   key     = id curto em minúsculas, SEM espaços (usado nos nomes de arquivo). Padrão = nome em minúsculas
   name    = nome da forma 1
   types   = tipos da forma 1: ['fire'] ou ['fire','flying'] (veja TYPES). Sem isso = ['normal']
   size    = (opcional) tamanho da miniatura no mapa: 'small' (padrão) | 'medium' | 'large' (valores em TOKEN_SIZES). Cada item de evo também aceita size; se omitir, mantém o da forma anterior
   cls     = 'dps' | 'support' | 'dynamic'   (as 3 classes)
   role    = subtipo mostrado na seleção: support → 'tank' | 'heal' | 'status' · dps → 'attacker' | 'agile' · dynamic → 'allround' | 'agile'
   move    = quadrados que anda por turno (cadastro manual, baseado na Speed). Cada forma de evo aceita move: próprio. Sem move, usa moveFromSpeed(speed): ≤39→3 · 40-60→4 · 61-75→5 · 76-89→6 · 90+→7
   stats   = [HP, Atk, Def, Sp.Atk, Sp.Def, Speed] da forma 1 (valores base; o nível 1 usa 20% e cada nível soma +12%)
   evo     = (opcional) formas seguintes, em ordem: {name:'Nome', at:NÍVEL em que evolui, stats:[6 valores] (opcional: se omitir, 15% acima da forma anterior), types:[...] (opcional: se omitir, mantém os tipos da forma anterior)}
             sem evo = só 1 forma; 1 item = 2 formas; 2 itens = 3 formas
   passive = ['Nome','Descrição']
   passiveFx = (opcional) efeito de dano da passiva: {below:50 (HP% ou menos), bonus:50 (% de dano a mais), basic:true (vale p/ ataque básico), slots:['s1','s2'] (skills que valem), types:['fire'] (só golpes desses tipos; omita = qualquer tipo)}
   sq      = (no golpe) alcance em QUADRADOS (8 direções): sq:1 = adjacente · sq:3 = até 3 quadrados · sq:'move' = mesmo alcance da movimentação da criatura. Sem sq usa o 'range' antigo (em pontos)
   shape   = (no golpe) 'line' = baforada em linha reta/diagonal: o alvo escolhido define a direção e TODOS os adversários nessa linha (até sq quadrados) são atingidos
   target  = 'enemy' (um alvo) · 'area' · 'self' · 'ally' · 'dash' · 'clone' · 'jumpbomb' · 'grab' (voa até um herói inimigo visível, sobe com ele e arremessa: use sq:'move')
   skills  = null ou { s1:[opçãoA,opçãoB], s2:[opçãoA,opçãoB], ult:[opçãoA,opçãoB] }. Ao chegar no nível de liberação o jogador ESCOLHE 1 das 2 opções
             (se o slot tiver 1 opção só, ela é automática). Campos de cada golpe: veja o GUIA_ASSETS.md.
             dmg:'special' no golpe = usa Sp.Atk/Sp.Def (sem isso o dano é físico: Atk/Def). type:'water' no golpe = tipo do golpe (efetividade e STAB). */
const HERO_DATA=[
    {key:"squirtle",cx:1,name:"Squirtle",size:"small",types:['water'],cls:"support",role:"tank",move:4,base:[44,48,65,50,64,43],
   evo:[{name:"Wartortle",at:5,size:"medium",base:[59,63,80,65,80,58]},
        {name:"Blastoise",at:8,size:"medium",base:[79,83,100,85,105,78]}],
   passive:["Protective Shell","Enquanto estiver com 50% ou menos de HP, cada golpe recebido aumenta sua Defesa em 5%, acumulando até 15%. O bônus dura 1 turno e é renovado a cada novo golpe recebido. Caso não receba nenhum golpe durante 1 turno, o bônus é perdido. Se o HP ultrapassar 50%, não poderá acumular novos bônus."],
   passiveHit:{below:50,stat:'def',pct:5,max:15,turns:1},
   skills:{
     s1:[
       {id:'tail_whip',name:'Tail Whip',type:'normal',cd:2,mana:10,target:'self',fx:'tail_whip',fxMode:'self',
        selfBuff:{def:{pct:20,turns:1}},
        allyBuff:{range:1,buff:{def:{pct:5,turns:1}}},   // aliados no mesmo quadrado ou a até 1 quadrado de distância também ganham Def (mude o pct para alterar)
        desc:'Balança a cauda para aumentar sua própria Defesa em 20% por 1 turno. Aliados no mesmo quadrado ou em quadrados adjacentes também recebem um bônus de 5% de Defesa por 1 turno. Não causa dano.'},
        {id:'chilling_water',name:'Chilling Water',type:'water',dmg:'special',power:0.5,cd:2,mana:25,target:'enemy',sq:3,fx:'chilling_water',fxMode:'target',
         buff:{atk:{pct:-10,turns:2,chance:20}},ricochet:{pct:50,sq:1},
         desc:'Jato de água gelada num adversário a até 3 quadrados: dano especial (50 de power) com 20% de chance de reduzir o Atk do alvo em 10% por 2 turnos. Ricochete: 50% do dano causado no alvo atinge todos os adversários num raio de 1 quadrado ao redor dele. Tipo water. Recarga de 2 turnos.'}
     ],
     s2:[
       {id:'aqua_ring',name:'Aqua Ring',type:'water',cd:2,mana:15,target:'self',fx:'aqua_ring',fxMode:'self',
        regen:{pct:6.25,turns:2},
        desc:'Envolve o usuário em um anel de água que restaura 1/16 de sua vida máxima por turno durante 2 turnos, com a recuperação iniciando no próximo turno. Só pode ser utilizado em si mesmo. Recarga: 2 turnos.'},
       {id:'bite',name:'Bite',type:'dark',power:0.6,cd:1,mana:20,target:'enemy',sq:1,fx:'bite',fxMode:'target',
        desc:'Morde um inimigo adjacente, causando dano físico baseado em ATK, com 60 de Power. Tipo: Dark. Recarga: 1 turno.'}
     ],
     ult:[
       {id:'hydro_pump',name:'Hydro Pump',type:'water',dmg:'special',power:1.1,cd:5,mana:40,target:'zone',zone:{shape:'beam',len:5,wid:2,from:1},push:4,fx:'hydro_pump',fxMode:'zone',
        desc:'Dispara um jato de água numa área de 5 quadrados de comprimento por 2 de largura, colada no Blastoise, na direção que você escolher no mapa (igual ao Solar Beam). Todos os adversários na área levam dano e são empurrados 4 quadrados para longe do Blastoise. Recarga de 5 turnos.'}
     ],
     l15:[
       {id:'whirlpool',name:'Whirlpool',type:'water',dmg:'special',power:0.35,cd:2,mana:15,target:'enemy',sq:3,
        status:{bind:{turns:3,pct:12.5}},fx:'whirlpool',fxMode:'target',
        desc:'À distância (até 3 quadrados), prende o alvo num redemoinho de água por 3 turnos: ele não pode se mover e perde 1/8 da vida máxima por turno. Tipo water (igual ao Fire Spin, mas aquático).'},
       {id:'skull_bash',name:'Skull Bash',type:'normal',power:1,cd:2,mana:25,target:'enemy',sq:1,recoilAll:50,
        selfBuff:{def:{pct:10,turns:1,chance:20}},fx:'skull_bash',fxMode:'target',
        desc:'Uma poderosa cabeçada num adversário adjacente (1 quadrado): dano físico (100 de power), com 20% de chance de aumentar a própria Defesa em 10% por 1 turno. A pancada atinge TODOS que dividem o quadrado com o Blastoise, inclusive aliados: cada um recebe 50% do dano causado no alvo. Tipo normal. Recarga de 2 turnos.'}
     ]
   }},
  {key:"charmander",cx:2,name:"Charmander",size:"small",types:['fire'],cls:"dps",role:"attacker",move:5,base:[39,52,43,60,50,65],
    evo:[{name:"Charmeleon",at:5,size:"medium",base:[58,64,58,80,65,80]},
         {name:"Charizard",at:8,size:"medium",types:["fire","flying"],base:[78,84,78,109,85,100]}],
   passive:["Fire Booster","Quando está com 50% ou menos de HP, aumenta em 50% o dano do ataque básico e de todas as habilidades do tipo Fire, exceto a Ultimate."],
   passiveFx:{below:50,bonus:50,basic:true,slots:['s1','s2'],types:['fire']},
   skills:{
     s1:[
       {id:'flamethrower',name:'Flamethrower',type:'fire',dmg:'special',power:0.9,cd:1,mana:12,target:'enemy',sq:3,
        status:{burn:{turns:2,pct:5,chance:20}},ricochet:{pct:50,sq:1},fx:'flamethrower',fxMode:'target',
        desc:'Sopra uma rajada de chamas contra um inimigo visível a até 3 quadrados de distância, causando o estado Burn. Ricochete: 50% do dano causado no alvo atinge todos os adversários num raio de 1 quadrado ao redor dele.'},
       {id:'slash',name:'Slash',type:'normal',power:0.7,cd:1,mana:10,target:'enemy',sq:1,crit:25,fx:'slash',fxMode:'target',
        desc:'Executa um corte rápido com as garras contra um inimigo em um quadrado adjacente. Possui alta chance de acerto crítico.'}
     ],
     s2:[
       {id:'fire_spin',name:'Fire Spin',type:'fire',dmg:'special',power:0.35,cd:2,mana:15,target:'enemy',sq:3,
        status:{bind:{turns:3,pct:12.5}},fx:'fire_spin',fxMode:'target',
        desc:'Prende um inimigo a até 3 quadrados de distância em um redemoinho de fogo por 3 turnos, impedindo sua movimentação e causando dano equivalente a 1/8 de sua vida máxima por turno.'},
       {id:'dragon_breath',name:'Dragon Breath',type:'dragon',dmg:'special',power:0.6,cd:2,mana:15,target:'enemy',shape:'line',sq:4,
        status:{para:{turns:[2,4],chance:30,miss:50}},fx:'dragon_breath',fxMode:'target',
        desc:'Lança uma baforada em linha reta ou diagonal, atingindo todos os inimigos em seu trajeto até 4 quadrados de distância. Cada alvo atingido tem 30% de chance de receber o estado Paralyzed por 2 a 4 turnos, ficando com 50% de chance de errar seus ataques.'}
     ],
     ult:[
       {id:'seismic_toss',name:'Seismic Toss',fx:'seismic_toss',fxMode:'self',type:'fighting',power:3,cd:5,mana:40,target:'grab',sq:'move',killBuff:5,
        desc:'Avança até um inimigo visível dentro de sua área de movimentação, ergue-o no ar e o arremessa contra o chão, causando dano massivo. Após o ataque, posiciona-se no quadrado adjacente mais próximo ao alvo. Se derrotar o inimigo, recebe permanentemente +5% de ATK, com acúmulo ilimitado. Não recebe o bônus caso o alvo sobreviva. Recarga: 5 turnos.'}
     ],
     l15:[
       {id:'thunder_punch',name:'Thunder Punch',type:'electric',power:0.75,cd:1,mana:20,target:'enemy',sq:1,
        status:{para:{turns:[2,4],chance:20,miss:50}},fx:'thunder_punch',fxMode:'target',
        desc:'Desfere um soco eletrizado contra um inimigo adjacente (1 quadrado), causando dano físico com 75 de Power e 20% de chance de aplicar o estado Paralyzed. Por ser uma habilidade do tipo Elétrico, não recebe bônus de STAB quando utilizada por Charizard. Recarga: 1 turno.'},
       {id:'overheat',name:'Overheat',type:'fire',dmg:'special',power:1.3,cd:3,mana:30,target:'zone',zone:{shape:'burst',r:1,range:3},
        selfBuff:{spatk:{pct:-15,turns:2}},fx:'overheat',fxMode:'zone',
        desc:'Provoca uma explosão flamejante em uma área de 3×3, centrada em um quadrado a até 3 quadrados de distância. Todos os inimigos na área recebem dano especial com 130 de Power. Após o uso, Charizard sofre uma redução de 15% em seu Sp. Atk por 2 turnos. Tipo: Fire. Recarga: 3 turnos.'}
     ]
   }},
   {key:"bulbasaur",cx:2,name:"Bulbasaur",size:"small",types:['grass', 'poison'],cls:"dps",role:"attacker",move:4,base:[45,49,49,65,65,45],
   evo:[{name:"Ivysaur",at:5,size:"medium",types:["grass","poison"], base:[60,62,63,80,80,60]},
        {name:"Venusaur",at:8,size:"medium",types:["grass","poison"], base:[80,82,83,100,100,80]}],
   passive:["Life Seed","Quando o Venusaur derrota um herói adversário, uma semente cai dele e vai direto ao Venusaur, restaurando 25% da vida máxima e 25% da mana máxima."],
   passiveKill:{name:'Life Seed',hpPct:25,spPct:25},
   skills:{
     s1:[
       {id:'magical_leaf',name:'Magical Leaf',type:'grass',dmg:'special',power:0.6,cd:1,mana:12,target:'enemy',sq:4,fx:'magical_leaf',fxMode:'target',ricochet:{pct:50,sq:1},
        desc:'Lança folhas mágicas num adversário visível a até 4 quadrados. Ricochete: 50% do dano causado no alvo atinge todos os adversários num raio de 1 quadrado ao redor dele. Recarga de 1 turno.'},
       {id:'sleep_powder',name:'Sleep Powder',type:'grass',cd:2,mana:15,target:'enemy',sq:2,fx:'sleep_powder',fxMode:'target',
        status:{sleep:{turns:[1,2]}},
        desc:'Espalha um pó que faz um adversário a até 2 quadrados dormir por 1 a 2 turnos (sorteado): ele não pode se mover nem atacar. O item Awakening cancela o sono. Recarga de 2 turnos.'}
     ],
     s2:[
       {id:'sludge_wave',name:'Sludge Wave',type:'poison',dmg:'special',power:0.95,cd:2,mana:20,target:'enemy',sq:3,fx:'sludge_wave',fxMode:'target',
        puddle:{sq:2,turns:1,status:{poison:{turns:[2,4],pct:12.5}}},
        desc:'Onda de lama venenosa num adversário visível a até 3 quadrados. Depois do golpe, uma poça de lama cobre a área de 2 quadrados ao redor do alvo por 1 turno (a partir do próximo): quem pisar nela fica envenenado por 2 a 4 turnos e perde 1/8 da vida máxima por turno. Recarga de 2 turnos.'},
       {id:'seed_bomb',name:'Seed Bomb',type:'grass',power:0.8,cd:2,mana:25,target:'enemy',sq:4,fx:'seed_bomb',fxMode:'target',
        ricochet:{pct:30,sq:2},
        desc:'Bomba de sementes (físico) atirada num adversário a até 4 quadrados. O alvo recebe o dano total e os adversários a até 2 quadrados dele recebem 30% do dano causado, por ricochete. Recarga de 2 turnos.'}
     ],
     ult:[
       {id:'solar_beam',name:'Solar Beam',type:'grass',dmg:'special',power:1.2,cd:5,mana:40,target:'zone',sq:3,zone:{shape:'beam',len:6,wid:3,from:1},recharge:{def:30,spdef:30},selfBuff:{def:{pct:30,turns:1},spdef:{pct:30,turns:1}},fx:'solar_beam',fxMode:'zone',
        desc:'Libera um poderoso raio solar numa área de 6 quadrados à frente por 3 de largura (a linha do tiro e 1 quadrado de cada lado), na direção que você escolher no mapa. Todos os adversários na área levam dano massivo. Depois do disparo o Venusaur precisa recarregar: no turno seguinte não pode se mover nem atacar, mas ganha +30% de Def e Sp.Def. Recarga de 5 turnos.'}
     ],
     l15:[
       {id:'sludge_bomb',name:'Sludge Bomb',type:'poison',dmg:'special',power:0.9,cd:2,mana:25,target:'enemy',sq:4,fx:'sludge_bomb',fxMode:'target',
        status:{poison:{turns:[2,4],pct:12.5,chance:30}},
        desc:'Uma bomba de lodo atirada num adversário visível a até 4 quadrados: dano especial (90 de power) e 30% de chance de envenenar (perde 1/8 da vida máxima por turno, por 2 a 4 turnos). Tipo poison. Recarga de 2 turnos.'},
       {id:'frenzy_plant',name:'Frenzy Plant',type:'grass',dmg:'special',power:0.9,cd:4,mana:40,target:'self',aura:{sq:2,turns:2},fx:'frenzy_plant',fxMode:'self',
        desc:'Raízes brotam do corpo do Venusaur e dão chicotadas em todos ao redor. Elas acompanham o Venusaur por 2 resoluções (o turno do uso e o seguinte): a cada uma, todo adversário a até 2 quadrados de distância dele leva dano especial (90 de power). O Venusaur pode usar outra skill e se mover enquanto as raízes continuam ativas. Tipo grass. Recarga de 4 turnos.'}
     ]
   }},
  {key:"riolu",name:"Riolu",size:"small",types:['fighting'],cls:"dynamic",role:"allround",move:5,stats:[1080,50,52,43,47,64],
    evo:[{name:"Lucario",at:5,size:"medium",stats:[1200,95,120,100,115,75]}],
   passive:["Entrega Expressa","Ao curar ou fortalecer um aliado, aplica metade do efeito em outro aliado próximo."],
   skills:null},
  {key:"sunkern",cx:2,name:"Sunkern",size:"small",types:['grass'],cls:"support",role:"heal",move:5,base:[30,30,30,30,30,30],
   evo:[{name:"Sunflora",at:5,size:"medium",types:["grass"],base:[75,75,55,105,85,30]}],
   passive:["Amplificar Cura","Ao receber um golpe de ataque especial, a cura da Sunflora fica 30% mais forte no turno seguinte. O bônus não acumula e é perdido se ela não usar uma skill de cura nesse turno."],
   skills:{
     s1:[
       {id:'mega_drain',name:'Mega Drain',fx:'mega_drain',fxMode:'target',type:'grass',dmg:'special',power:0.4,cd:1,mana:15,target:'enemy',sq:3,drain:50,
        desc:'Suga a energia de um adversário visível a até 3 quadrados: dano especial (40 de power) e a Sunflora recupera 50% do dano causado como HP (se causar 100, recupera 50). Tipo grass. Recarga de 1 turno.'},
       {id:'ingrain',name:'Ingrain',fx:'ingrain',fxMode:'target',type:'grass',cd:2,mana:20,target:'ally',range:0,choices:[{id:'hp',label:'Curar',pct:50}],
        desc:'Lança uma semente num aliado a até 1 quadrado de distância (ou em si mesma) que o cura em 50% da vida máxima. Tipo grass. Recarga de 2 turnos.'}
     ],
     s2:[
       {id:'grassy_terrain',name:'Grassy Terrain',fx:'grassy_terrain',fxMode:'zone',type:'grass',cd:3,mana:30,target:'zone',zone:{shape:'burst',r:1,range:2,self:true},field:{heal:12.5,turns:2},
        desc:'Escolha o centro de uma área 3×3 a até 2 quadrados da Sunflora: o campo fica verde por 2 turnos (a partir de agora). A Sunflora e seus aliados dentro dele recuperam 1/8 da vida máxima por turno. Não causa dano. Tipo grass. Recarga de 3 turnos.'},
       {id:'energy_ball',name:'Energy Ball',fx:'energy_ball',fxMode:'target',type:'grass',dmg:'special',power:0.9,cd:2,mana:20,target:'enemy',sq:3,
        buff:{spdef:{pct:-10,turns:2,chance:20}},
        desc:'Arremessa uma bola de energia verde num adversário visível a até 3 quadrados: dano especial (90 de power) e 20% de chance de reduzir a Sp. Def dele em 10% por 2 turnos. Tipo grass. Recarga de 2 turnos.'}
     ],
     ult:[
       {id:'leaf_storm',name:'Leaf Storm',fx:'leaf_storm',fxMode:'zone',type:'grass',dmg:'special',power:0.6,cd:5,mana:40,target:'zone',zone:{shape:'beam',len:6,wid:1,from:1},status:{bind:{turns:1,pct:6.25}},
        desc:'Raízes avançam numa linha de 1×6 quadrados (8 direções). Quem for atingido recebe dano especial (60 de power) e fica preso por 1 turno: não pode se mover e perde 1/16 da vida máxima (as raízes sugam a vida). Tipo grass. Custo 40 de mana, recarga 5 turnos.'}
     ],
     l15:[
       {id:'morning_sun',name:'Morning Sun',type:'normal',cd:3,mana:30,target:'zone',zone:{shape:'burst',r:1,range:3,self:true},zoneHeal:{self:70,ally:50},noMove:true,fx:'morning_sun',fxMode:'zone',
        desc:'Escolha o centro de uma área 3×3 a até 3 quadrados da Sunflora: ela recupera 70% da própria vida máxima e todos os aliados dentro da área recuperam 50% da vida máxima deles. Em troca, a Sunflora fica um turno sem poder se mover depois de usar. Não causa dano. Tipo normal. Recarga de 3 turnos.'},
       {id:'dazzling_gleam',name:'Dazzling Gleam',type:'fairy',dmg:'special',power:0.8,cd:2,mana:25,target:'enemy',sq:3,fx:'dazzling_gleam',fxMode:'target',
        desc:'Lança uma bola de poder luminosa num adversário visível a até 3 quadrados: dano especial (80 de power), sem efeito adicional. Tipo fairy. Recarga de 2 turnos.'}
     ]},
   passiveHealAmp:{pct:30}},
  {key:"houndour",cx:2,name:"Houndour",size:"small",types:['fire','dark'],cls:"dps",role:"agile",move:7,base:[45,60,30,80,50,65],
   evo:[{name:"Houndoom",at:5,size:"medium",types:["fire","dark"],base:[75,90,50,110,80,95]}],
   passive:["Anger","Cada ataque básico do Houndoom tem 30% de chance de garantir que o primeiro golpe do turno seguinte (inclusive skills) seja crítico."],
   skills:{
     s1:[
       {id:'ember',name:'Ember',fx:'ember',fxMode:'target',type:'fire',dmg:'special',power:0.4,cd:1,mana:20,target:'enemy',sq:3,
        status:{burn:{turns:2,pct:5,chance:20}},
        desc:'Cospe uma bola de fogo num adversário visível a até 3 quadrados: dano especial (40 de power) e 20% de chance de causar Burn. Tipo fire. Recarga de 1 turno.'},
       {id:'roar',name:'Roar',fx:'roar',fxMode:'self',type:'normal',cd:2,mana:20,target:'enemy',sq:2,roar:true,push:2,
        desc:'Um grito que força a troca. Em um MONSTRO a até 2 quadrados: todos os monstros daquele ponto somem e um novo bando é sorteado e nasce na hora (sem XP nem drops pelos antigos), mesmo sem ninguém ter se movido. Em um ADVERSÁRIO a até 2 quadrados: ele é empurrado 2 quadrados para trás. Não causa dano. Tipo normal. Recarga de 2 turnos.'}
     ],
     s2:[
       {id:'fire_fang',name:'Fire Fang',fx:'fire_fang',fxMode:'target',type:'fire',power:0.65,cd:2,mana:20,target:'enemy',sq:2,
        status:{burn:{turns:2,pct:5,chance:30}},
        desc:'Mordida de fogo em um adversário visível a até 2 quadrados: dano físico (Atk), 65 de power, 30% de chance de causar Burn. Tipo fire. Recarga de 2 turnos.'},
       {id:'dark_pulse',name:'Dark Pulse',fx:'dark_pulse',fxMode:'zone',type:'dark',dmg:'special',power:0.8,cd:2,mana:25,target:'zone',zone:{shape:'beam',len:3,widths:[1,3,5],from:1},distMult:[0.5,0.75,1],
        desc:'Pulso sombrio numa área em cone que se alarga, 3 linhas de profundidade com 1, 3 e 5 quadrados de largura (8 direções). Quanto mais perto do Houndoom, menor o dano: 1º quadrado 50%, 2º quadrado 75%, 3º quadrado 100% (80 de power, especial). Acerta todos na área (inclusive monstros). Tipo dark. Recarga de 2 turnos.'}
     ],
     ult:[
       {id:'flare_blitz',name:'Flare Blitz',fx:'flare_blitz',fxMode:'target',type:'fire',cd:5,mana:40,target:'enemy',sq:5,leap:true,arena:{turns:3,atk:15,crit:20,barrier:1.2,hit:.2},
        desc:'O Houndoom marca um adversário (herói) a até 5 quadrados, corre até ele e cria uma ARENA de fogo de 2 quadrados (um dele, um do alvo) por 3 turnos. Assim que o alvo entra na arena ele já sofre um golpe inicial de fogo com 20% do dano da barreira (24 de power). Dentro dela o Houndoom tem +15% de Atk e +20% de crítico. Ninguém de fora entra na arena nem usa cura/buff nos dois. O alvo que sair pela barreira sofre dano de fogo (120 de power) e Burn (100%). O Houndoom pode sair quando quiser, mas perde os buffs e a arena acaba. Tipo fire. Custo 40 de mana, recarga 5 turnos.'}
     ],
     l15:[
       {id:'snarl',name:'Snarl',type:'dark',dmg:'special',power:0.55,cd:2,mana:20,target:'enemy',sq:5,touch:true,fx:'snarl',fxMode:'self',
        buff:{spatk:{pct:-10,turns:1}},
        desc:'O Houndoom corre até um adversário visível a até 5 quadrados, o ataca e VOLTA ao quadrado de onde saiu: dano especial (55 de power) e reduz o Sp.Atk do alvo em 10% por 1 turno. Tipo dark. Recarga de 2 turnos.'},
       {id:'will_o_wisp',name:'Will-o-Wisp',type:'fire',dmg:'special',power:0.6,cd:2,mana:30,target:'zone',zone:{shape:'burst',r:2,range:0,self:true,auto:true},status:{burn:{turns:2,pct:5,chance:20}},field:{turns:2,stay:true,st:{burn:{turns:2,pct:5}}},fx:'will_o_wisp',fxMode:'hit',
        desc:'Cospe fogo ao redor do Houndoom e deixa o campo superaquecido (5×5, 2 quadrados em volta dele). Quem está na área leva dano especial (60 de power) e tem 20% de chance de ficar com Burn. Por 2 turnos, adversário que PISAR no campo fica com Burn (100%), sem dano. Se o Houndoom sair do quadrado onde usou a skill, o campo some. Tipo fire. Recarga de 2 turnos.'}
     ]},
   passiveAnger:{chance:30}},
  {key:"beldum",cx:3,name:"Beldum",size:"small",types:['steel','psychic'],cls:"dynamic",role:"tank",move:4,base:[40,55,80,35,60,30],
    evo:[{name:"Metang",at:5,size:"medium",types:["steel","psychic"], base:[60,75,100,55,80,50]},
        {name:"Metagross",at:8,size:"medium",types:["steel","psychic"], base:[80,135,130,95,90,70]}],
   passive:["Now Flying","Cada golpe FÍSICO recebido (ataque básico ou skill de Attack) tem 25% de chance de aumentar a Speed do Metagross em 10% durante 1 turno (a partir do próximo)."],
   passiveSpd:{chance:25,pct:10,turns:1},
   skills:{
     s1:[
       {id:'metal_claw',name:'Metal Claw',fx:'metal_claw',fxMode:'target',type:'steel',power:0.5,cd:1,mana:20,target:'enemy',sq:1,
        selfBuff:{atk:{pct:10,turns:1,chance:20}},
        desc:'Golpe metálico num adversário adjacente (1 quadrado): dano físico (50 de power) e 20% de chance de aumentar o próprio Atk em 10% por 1 turno. Tipo steel. Recarga de 1 turno.'},
       {id:'confusion',name:'Confusion',fx:'confusion',fxMode:'self',type:'psychic',dmg:'special',power:0.5,cd:3,mana:30,target:'decoy',sq:4,ttl:2,decoyStat:0.25,keepMove:true,
        desc:'Lança uma CÓPIA do Metagross num quadrado a até 4 de distância (você ainda pode mover e usar itens no mesmo turno). A cópia fica 1 turno no mapa, com só 25% da vida, e não revela o mapa. Para o adversário ela é idêntica ao Metagross verdadeiro (só fica translúcida se os dois estiverem à vista). No turno seguinte, usar Confusion de novo (sem custo e sem esperar a recarga) faz o Metagross trocar de lugar com a cópia, sem gastar movimento (ele ainda pode andar depois), e quem estiver colado no ponto de chegada leva dano especial (50 de power). Se a cópia for abatida, o salto falha. Tipo psychic. Recarga de 3 turnos, que só começa a contar depois que a cópia some (salto, abatida ou fim do prazo).'}
     ],
     s2:[
       {id:'zen_headbutt',name:'Zen Headbutt',type:'psychic',power:0.8,cd:2,mana:25,target:'enemy',sq:5,touch:true,headbutt:true,fx:'zen_headbutt',fxMode:'target',
        desc:'O Metagross voa até um adversário visível a até 5 quadrados e lhe dá uma cabeçada: dano físico (80 de power). Depois do golpe ele NÃO fica no quadrado do alvo: vai para um quadrado ADJACENTE ao adversário, escolhido ao acaso. Tipo psychic. Recarga de 2 turnos.'},
       {id:'flash_cannon',name:'Flash Cannon',type:'steel',dmg:'special',power:0.8,cd:2,mana:20,target:'enemy',sq:3,fx:'flash_cannon',fxMode:'target',
        buff:{spdef:{pct:-20,turns:2,chance:20}},
        desc:'Dispara um raio prateado num adversário visível a até 3 quadrados: dano especial (80 de power) e 20% de chance de reduzir a Sp.Def do alvo em 20% por 2 turnos. Tipo steel. Recarga de 2 turnos.'}
     ],
     ult:[
       {id:'heavy_slam',name:'Heavy Slam',type:'steel',power:0.8,cd:5,mana:40,target:'enemy',sq:4,fx:'heavy_slam',fxMode:'target',
        buff:{spd:{pct:-10,turns:2,chance:10}},pull:{sq:2},
        desc:'O Metagross bate num herói adversário visível a até 4 quadrados: dano físico (80 de power) e 10% de chance de reduzir a Speed do alvo em 10% por 2 turnos. Só o alvo leva o dano, mas todo herói adversário a até 2 quadrados do alvo é PUXADO para o quadrado dele. Tipo steel. Recarga de 5 turnos.'}
     ],
     l15:[
       {id:'earthquake',name:'Earthquake',type:'ground',power:1,cd:3,mana:35,target:'zone',zone:{shape:'burst',r:1,range:3},noFly:true,quake:true,fx:'earthquake',fxMode:'zone',
        desc:'O Metagross salta e cai com força no chão, causando um grande terremoto numa área 3×3 cujo centro pode ficar a até 3 quadrados dele: dano físico MASSIVO (100 de power) em todos na área. Pokémon do tipo Flying são imunes. Tipo ground. Recarga de 3 turnos.'},
       {id:'magnet_bomb',name:'Magnet Bomb',type:'steel',power:0.6,cd:3,mana:30,target:'zone',zone:{shape:'burst',r:1,range:3,wall:5},field:{turns:2,bomb:true},fieldOnly:true,fx:'magnet_bomb',fxMode:'zone',
        desc:'Lança uma barreira de bombas magnéticas: um campo 1×5 (parede perpendicular à sua direção) com centro a até 3 quadrados do Metagross. Fica no mapa por 2 turnos; todo adversário que PASSAR pelo campo leva dano físico (60 de power). Não causa dano na hora de lançar. Tipo steel. Recarga de 3 turnos.'}
     ]
   }},
  {key:"luvdisc",cx:2,name:"Luvdisc",size:"small",types:['water'],cls:"support",role:"status",move:6,base:[43,30,55,40,65,97],
   passive:["Fish Dodge","20% de chance de desviar de um golpe de outro herói (não vale para monstros): o golpe erra e o Luvdisc troca rapidamente de quadrado, para qualquer quadrado ao redor (1 de distância)."],
   passiveDodge:{chance:20},
   skills:{
     s1:[
       {id:'charm',name:'Charm',type:'fairy',cd:1,mana:20,target:'enemy',sq:4,fx:'charm',fxMode:'target',
        buff:{atk:{pct:-30,turns:1}},
        desc:'Marca um adversário visível a até 4 quadrados e reduz o Ataque dele em 30% por 1 turno. Não causa dano. Tipo fairy. Recarga de 1 turno.'},
       {id:'water_pulse',name:'Water Pulse',type:'water',dmg:'special',power:0.6,cd:2,mana:20,target:'enemy',sq:3,fx:'water_pulse',fxMode:'target',
        status:{confusion:{chance:20,turns:1}},
        desc:'Um golpe pulsante de água num adversário visível a até 3 quadrados: dano especial (60 de power) e 20% de chance de deixá-lo confuso. Confuso: no turno seguinte ele NÃO obedece à movimentação planejada e anda para um quadrado aleatório dentro do seu alcance de movimento. Tipo water. Recarga de 2 turnos.'}
     ],
     s2:[
       {id:'sweet_kiss',name:'Sweet Kiss',type:'fairy',cd:2,mana:25,target:'enemy',sq:5,fx:'sweet_kiss',fxMode:'target',heroOnly:true,touch:true,
        status:{confusion:{chance:100,turns:1}},
        desc:'O Luvdisc corre até um adversário visível a até 5 quadrados, o beija e volta para o quadrado de origem. Não causa dano: deixa o alvo confuso (100% de chance), a partir do próximo turno. Tipo fairy. Recarga de 2 turnos.'},
       {id:'surf',name:'Surf',type:'water',dmg:'special',power:0.9,cd:2,mana:25,target:'zone',zone:{shape:'beam',len:5,wid:3,from:1},ride:true,fx:'surf',fxMode:'zone',
        desc:'Cria uma grande onda numa área de 3 de largura × 5 de comprimento, começando no quadrado ao lado do Luvdisc e indo para qualquer um dos 8 lados: dano especial (90 de power) em todos os adversários da área. O Luvdisc vai junto com a onda e termina no quadrado central do fim dela. Tipo water. Recarga de 2 turnos.'}
     ],
     ult:[
       {id:'soak',name:'Soak',type:'water',cd:5,mana:40,target:'enemy',sq:5,fx:'soak',fxMode:'target',heroOnly:true,soak:{turns:3},
        desc:'Marca um herói adversário visível a até 5 quadrados e troca a tipagem dele para Water por 3 turnos (os dois tipos saem, se tiver dois). Enquanto durar, os golpes dele perdem o STAB do tipo original e ele passa a receber dano como Water. Não causa dano. Recarga de 5 turnos.'}
     ],
     l15:[
       {id:'safeguard',name:'Safeguard',type:'normal',cd:3,mana:25,target:'zone',zone:{shape:'burst',r:1,range:3,self:true},field:{safe:true,turns:3},fx:'safeguard',fxMode:'zone',
        desc:'Cria um campo 3×3 cujo centro pode ficar a 1, 2 ou 3 quadrados do Luvdisc. Por 3 turnos, todo aliado que estiver dentro do campo fica IMUNE a condições de status (sleep, poison, paralyze, burn, confusion, etc.). O campo não anula nem é anulado por outros campos. Tipo normal. Recarga de 3 turnos.'},
       {id:'supersonic',name:'Supersonic',type:'normal',cd:3,mana:30,target:'zone',zone:{shape:'beam',len:3,widths:[1,3,5],from:1},status:{confusion:{chance:100,turns:1}},fx:'supersonic',fxMode:'hit',
        desc:'Solta um raio sônico em cone que se alarga, 3 linhas de profundidade com 1, 3 e 5 quadrados de largura (8 direções, igual ao Dark Pulse). Todo adversário atingido fica confuso. Não causa dano. Tipo normal. Recarga de 3 turnos.'}
     ]
   }},
   {key:"turtwig",name:"Turtwig",size:"small",types:['grass'],cls:"suporter",role:"tank",move:3,stats:[1500,66,90,56,81,30],
    evo:[{name:"Grotle",at:5,size:"medium",types:["grass"], stats:[1200,95,120,100,115,75]},
        {name:"Torterra",at:8,size:"medium",types:["grass","ground"], stats:[1600,125,150,135,150,90]}],
   passive:["Abraço das Marés","Inimigos adjacentes ao Kraken perdem velocidade, e ao receber dano ele ganha defesa temporária."],
   skills:null},
   {key:"pancham",cx:2,name:"Pancham",size:"small",types:['fighting'],cls:"dynamic",role:"allround",move:7,base:[56,72,56,44,46,43],
    evo:[{name:"Pangoro",at:5,size:"medium",types:["fighting","dark"],base:[82,112,72,64,66,56]}],
   passive:["Move Boost","Se o Pangoro se mover entre 6 e 7 quadrados no turno, ganha +10% de Atk físico por 1 turno (o turno seguinte)."],
   passiveMove:{name:'Move Boost',min:6,max:7,pct:10,turns:1},
   skills:{
     s1:[
       {id:'work_up',name:'Work Up',fx:'work_up',fxMode:'self',type:'normal',cd:3,mana:10,target:'self',
        selfBuff:{atk:{pct:15,turns:2},spatk:{pct:15,turns:2}},
        desc:'Não causa dano. O Pangoro se empolga e aumenta o próprio Atk e Sp.Atk em 15% por 2 turnos. Recarga de 3 turnos.'},
       {id:'close_combat',name:'Close Combat',fx:'close_combat',fxMode:'target',type:'fighting',dmg:'physical',power:1.2,cd:1,mana:20,target:'enemy',sq:1,
        selfBuff:{def:{pct:-10,turns:1},spdef:{pct:-10,turns:1}},
        desc:'Golpe físico muito forte (120 de power) num adversário em um quadrado adjacente. Em troca, o Pangoro perde 10% de Defesa e de Sp.Def por 1 turno. Recarga de 1 turno.'}
     ],
     s2:[
       {id:'detect',name:'Detect',fx:'detect',fxMode:'zone',type:'fighting',cd:3,mana:10,target:'zone',zone:{shape:'burst',r:1,range:99},scout:true,
        desc:'Escolha QUALQUER quadrado do mapa: a área de 3×3 ao redor dele fica revelada (sem fog) por 1 turno, desde o momento em que o golpe é executado até o começo da resolução do turno seguinte. Depois a fog volta ao normal. Não causa dano. Recarga de 3 turnos.'},
       {id:'brutal_swing',name:'Brutal Swing',fx:'brutal_swing',fxMode:'self',type:'dark',power:0.6,cd:2,mana:20,target:'area',sq:2,
        desc:'O Pangoro gira em torno de si mesmo: todos os adversários a até 2 quadrados dele, em qualquer direção, recebem dano físico (60 de power). Tipo dark. Recarga de 2 turnos.'}
     ],
     ult:[
       {id:'storm_throw',name:'Storm Throw',fx:'storm_throw',fxMode:'target',type:'fighting',power:0.6,cd:5,mana:40,target:'enemy',sq:5,leap:true,multihit:[3,5],crit:50,
        desc:'O Pangoro salta até um adversário visível a até 5 quadrados e termina colado nele. Em uma única resolução desfere de 3 a 5 socos, cada um com dano físico (60 de power) e 50% de chance de crítico. Tipo fighting. Custo 40 de mana, recarga de 5 turnos.'}
     ],
     l15:[
       {id:'parting_shot',name:'Parting Shot',type:'dark',cd:2,mana:30,target:'enemy',sq:4,heroOnly:true,
        buff:{atk:{pct:-10,turns:2},spatk:{pct:-10,turns:2}},swap:{sq:3},fx:'parting_shot',fxMode:'target',
        desc:'Não causa dano. Reduz o Atk e o Sp.Atk de um herói adversário visível a até 4 quadrados em 10% por 2 turnos. Se ele tiver algum aliado a até 3 quadrados de distância, os dois TROCAM de posição (se houver mais de um aliado nessa distância, um deles é sorteado). Tipo dark. Recarga de 2 turnos.'},
       {id:'drain_punch',name:'Drain Punch',type:'fighting',power:0.75,cd:2,mana:25,target:'enemy',sq:2,drain:50,fx:'drain_punch',fxMode:'target',
        desc:'Um soco num adversário visível a até 2 quadrados: dano físico (75 de power) e o Pangoro recupera 50% do dano causado como HP. Tipo fighting. Recarga de 2 turnos.'}
     ]},
   },
   {key:"magikarp",name:"Magikarp",size:"small",types:['water'],cls:"dps",role:"attacker",move:4,stats:[840,92,30,78,27,98],
    evo:[{name:"Gyarados",at:5,size:"large",types:["water","flying"]}],
   passive:["Stronger Sequence","A cada 2 turnos SEGUIDOS fazendo a mesma coisa, o Gyarados ganha um buff de 1 turno e a sequência recomeça do zero. Mover-se por 2 turnos seguidos (sem atacar): +10% de Speed no turno seguinte. Atacar (básico ou skill) por 2 turnos seguidos: +10% de Atk físico no turno seguinte. Ficar parado, perder a ação (sono, congelado, recarga) ou trocar de tipo de ação zera a contagem."],
    passiveSeq:{pct:10},
   skills:{
     s1:[
       {id:'twister',name:'Twister',type:'dragon',dmg:'special',power:0.4,cd:1,mana:20,target:'enemy',sq:3,fx:'twister',
        status:{fear:{chance:100,turns:1,miss:20}},ricochet:{pct:50,sq:1,monsOnly:true},
        desc:'Gyarados lança um tornado num adversário a até 3 quadrados: dano especial (40 de power) e deixa o alvo com Fear. Se usado em Pokémon do spawn, o alvo selecionado leva 100% do dano e os outros monstros do quadrado e dos quadrados adjacentes levam 50% (ricochete). Tipo dragon. Recarga de 1 turno.'},
       {id:'waterfall',name:'Waterfall',type:'water',dmg:'special',power:0.4,cd:2,mana:20,target:'enemy',sq:3,fx:'waterfall',touch:true,touchIcon:'🌊',
        soak:{range:1,turns:2,slow:20},
        desc:'Gyarados vai até o adversário (a até 3 quadrados), o atinge e volta ao quadrado de origem. Dano especial (40 de power). Depois do golpe, o quadrado do alvo e todos os quadrados adjacentes a ele ficam ENCHARCADOS por 2 turnos: adversários dentro do campo encharcado têm a Speed reduzida em 20% enquanto estiverem nele. Tipo water. Recarga de 2 turnos.'}
     ],
     s2:[
       {id:'ice_fang',name:'Ice Fang',type:'ice',power:0.65,cd:2,mana:25,target:'enemy',sq:2,fx:'ice_fang',fxMode:'target',
        status:{frozen:{chance:20,turns:[1,2]}},
        desc:'Gyarados lança mordidas congeladas num adversário a até 2 quadrados: dano físico (65 de power) e 20% de chance de deixá-lo Frozen por 1 a 2 turnos. Frozen: o alvo não pode agir — não move, não ataca e não usa itens (Pokémon do tipo ice são imunes). Tipo ice. Recarga de 2 turnos.'},
       {id:'bounce',name:'Bounce',type:'flying',power:0.85,cd:3,mana:25,target:'zone',zone:{shape:'burst',r:1,range:5},bounce:true,fx:'bounce',fxMode:'zone',
        selfBuff:{spd:{pct:-50,turns:1}},
        desc:'Gyarados salta por cima e cai no quadrado escolhido, a até 5 quadrados. Ao cair, causa dano físico (85 de power) a todos os adversários no quadrado de pouso e nos adjacentes. Depois do pouso, perde 50% da Speed no próximo turno (anda menos). Tipo flying. Recarga de 3 turnos.'}
      ],
      ult:[
        {id:'hurricane',name:'Hurricane',type:'flying',dmg:'special',power:1.1,cd:5,mana:40,target:'zone',zone:{shape:'burst',r:5,range:0,self:true,auto:true},pull:2,fx:'hurricane',fxMode:'self',
         desc:'O Gyarados cria um tornado em si mesmo com alcance de 5 quadrados para todos os lados. Todos os ADVERSÁRIOS (heróis) dentro dessa área são SUGADOS em linha reta na direção dele até ficarem a 2 quadrados de distância (quem está a 5 vai para 2; a 4 vai para 2; quem já está a 2 ou menos não se move). Depois causa dano especial (110 de power) a todos na área. Tipo flying. Recarga de 5 turnos.'}
      ],
      l15:[
        {id:'dragon_rush',name:'Dragon Rush',type:'dragon',power:1.0,cd:2,mana:25,target:'enemy',sq:3,leap:true,fx:'dragon_rush',fxMode:'target',
         status:{fear:{chance:20,turns:1,miss:20}},
         desc:'O Gyarados avança em alta velocidade num adversário a até 3 quadrados e o acerta com a cabeça: dano físico (100 de power). Depois do golpe ele fica no quadrado ADJACENTE ao alvo. 20% de chance de causar Fear. Tipo dragon. Recarga de 2 turnos.'},
        {id:'scary_face',name:'Scary Face',type:'normal',cd:3,mana:30,target:'enemy',sq:5,scary:true,fx:'scary_face',fxMode:'target',
         desc:'Não causa dano. O Gyarados MARCA um adversário a até 5 quadrados. No turno seguinte, os golpes dele (físicos ou especiais, inclusive o ataque básico) contra o adversário marcado têm o DOBRO da chance de crítico. O buff dura só 1 turno e só vale para o marcado. Tipo normal. Recarga de 3 turnos.'}
      ]}},
   {key:"rookidee",name:"Rookidee",size:"small",types:['flying'],cls:"suporter",role:"tank",move:4,base:[38,47,35,33,35,57],
    evo:[{name:"Corvisquire",at:5,size:"medium",types:["flying"], base:[68,67,55,43,55,77]},
        {name:"Corviknight",at:8,size:"medium",types:["flying","steel"], base:[98,87,105,53,85,67]}],
   passive:["Self Heal","A cada turno em que o Corviknight estiver com algum status negativo, no início da vez dele na Resolution Phase há 30% de chance de ele se curar sozinho e remover os status. Se falhar, tenta de novo no turno seguinte, com a mesma chance, enquanto o status durar."],
   passiveSelfHeal:{chance:30},
   skills:{
     s1:[
       {id:'iron_defense',name:'Iron Defense',type:'steel',cd:2,mana:20,target:'self',fx:'iron_defense',
        selfBuff:{def:{pct:20,turns:1,refl:20}},
        desc:'Não causa dano. O Corviknight se blinda em aço: +20% de Defesa por 1 turno. Enquanto o buff estiver ativo, cada golpe de ataque FÍSICO que o atingir devolve 20% do dano causado ao atacante (dano 100 = 20 de volta). Tipo steel. Recarga de 2 turnos.'},
       {id:'peck',name:'Peck',type:'flying',power:0.55,cd:2,mana:20,target:'enemy',sq:3,fx:'peck',
        buff:{def:{pct:-10,turns:1,chance:30}},
        desc:'Bicada de bico de aço num adversário a até 3 quadrados: dano físico (55 de power) com 30% de chance de reduzir a Defesa do alvo em 10% por 1 turno. Tipo flying. Recarga de 2 turnos.'},
     ],
     s2:[
       {id:'wing_attack',name:'Wing Attack',type:'flying',power:0.6,cd:3,mana:30,target:'zone',zone:{shape:'beam',len:3,wid:2,from:1},flyState:{turns:1},fx:'wing_attack',
        desc:'Golpe de asa numa área de 3 quadrados de comprimento por 2 de largura, colada no Corviknight, na direção que você escolher. Causa dano físico (60 de power) a todos os adversários na área, sem efeito adicional. Depois do golpe o Corviknight entra em estado de voo por 1 turno (o seguinte) e fica imune a golpes do tipo ground. Tipo flying. Recarga de 3 turnos.'},
       {id:'taunt',name:'Taunt',type:'dark',cd:3,mana:35,target:'ally',range:4,choices:[{id:'taunt',label:'Taunt',pct:0}],taunt:true,fx:'taunt',
        desc:'Escolha um aliado a até 4 quadrados que esteja com um status negativo (Sleep, Poison, Paralyze ou Burn; Confusion não vale). O Corviknight copia esse status e o guarda: no próximo ataque que causar dano, ele tem 30% de chance de aplicar o mesmo status no alvo. Não tem duração: o Corviknight pode se mover à vontade e o bônus só some quando ele atacar (causando o status ou não). Não causa dano. Tipo dark. Recarga de 3 turnos.'}
     ],
     ult:[
       {id:'fly',name:'Fly',type:'flying',power:0.9,cd:5,mana:40,target:'enemy',sq:3,fly:true,fx:'fly',
        desc:'Ultimate. O Corviknight escolhe um adversário a até 3 quadrados e levanta voo no mesmo turno, sumindo do mapa (fica invisível e intocável). No turno seguinte, mesmo que o alvo se mova, ele reaparece e o atinge com dano físico (90 de power), ganha +15% de Def e +15% de Sp.Def por 1 turno depois do golpe e cai num quadrado adjacente ao alvo. Tipo flying. Recarga de 5 turnos.'}
     ],
     l15:[
       {id:'bulk_up',name:'Bulk Up',type:'fighting',cd:3,mana:25,target:'ally',range:2,choices:[{id:'bulk',label:'Bulk Up',pct:0}],bulkUp:true,fx:'bulk_up',
        desc:'O Corviknight escolhe a si mesmo ou um aliado a até 2 quadrados e o fortalece: +20% de Atk e +20% de Def por 1 turno (a partir do próximo turno, como os outros buffs). Não causa dano. Tipo fighting. Recarga de 3 turnos.'},
       {id:'aerial_ace',name:'Aerial Ace',type:'flying',power:0.6,cd:2,mana:20,target:'enemy',sq:3,defPen:{chance:50,pct:5},status:{bind:{turns:2,pct:0}},fx:'aerial_ace',
        desc:'Golpe físico (60 de power) num adversário a até 3 quadrados, com 50% de chance de ignorar 5% da Def do alvo. O alvo fica preso (Bind) por 2 turnos: não pode se mover (sem dano por turno). Tipo flying. Recarga de 2 turnos.'}
     ]}},
   {key:"magby",name:"Magby",size:"small",types:['fire'],cls:"dps",role:"attacker",move:5,stats:[1500,66,90,56,81,30],
    evo:[{name:"Magmar",at:5,size:"medium",types:["fire"], stats:[1200,95,120,100,115,75]},
        {name:"Magmortar",at:8,size:"medium",types:["fire"], stats:[1600,125,150,135,150,90]}],
   passive:["Abraço das Marés","Inimigos adjacentes ao Kraken perdem velocidade, e ao receber dano ele ganha defesa temporária."],
   skills:null},
   {key:"mimikyu",cx:3,name:"Mimikyu",size:"small",types:['ghost','fairy'],cls:"dynamic",role:"allround",move:6,base:[55,90,80,50,105,96],
   passive:["Camouflage","Ao receber dano de um golpe FÍSICO (Atk), o Mimikyu tem 15% de chance de ficar invisível para o adversário por 1 turno: o oponente deixa de vê-lo (ele continua sendo atingido por golpes em área). Para o dono ele aparece translúcido, e a movimentação é normal; ele reaparece no turno seguinte."],
   camo:{chance:15,turns:1},
   skills:{
     s1:[
       {id:'shadow_sneak',name:'Shadow Sneak',type:'ghost',dmg:'physical',power:0.4,cd:2,mana:20,target:'enemy',sq:2,fx:'shadow_sneak',fxMode:'target',
        status:{fear:{turns:1,miss:20}},
        desc:'O Mimikyu lança a própria sombra num adversário visível a até 2 quadrados: dano físico (40 de power). O alvo fica com medo e, no turno seguinte, tem 20% de chance de NÃO atacar, mesmo que o ataque já esteja programado. Tipo ghost. Recarga de 2 turnos.'},
       {id:'mimic',name:'Mimic',type:'normal',mimic:true,cd:3,mana:20,target:'enemy',sq:4,fx:'mimic',fxMode:'target',
        desc:'Marca um adversário visível a até 4 quadrados. O primeiro golpe (não vale ataque básico nem ultimate) que ele usar contra o Mimikyu, ou contra um aliado a até 4 quadrados do Mimikyu, é COPIADO se o Mimikyu continuar vivo (vale neste turno e no seguinte). No turno seguinte o botão do Mimic vira o golpe copiado: mesmo power e efeitos, usando os atributos do Mimikyu, e com STAB se o golpe for ghost ou fairy. Se não usar a cópia no turno seguinte, ela se perde e o Mimic entra em recarga de 3 turnos. Não causa dano.'}],
     s2:[
       {id:'spite',name:'Spite',type:'ghost',dmg:'physical',power:0.6,cd:3,mana:20,target:'zone',zone:{shape:'beam',len:18,wid:1,from:1},spite:{drain:20},fx:'spite',fxMode:'hit',
        desc:'Linha de 18 quadrados × 1, em qualquer das 8 direções à escolha. Atinge tudo que estiver no caminho (dano físico, 60 de power). O Mimikyu salta até o primeiro adversário atingido, parando no quadrado colado a ele, e o adversário atingido primeiro perde 20% do seu SP máximo. Tipo ghost. Recarga de 3 turnos.'},
       {id:'misty_terrain',name:'Misty Terrain',type:'fairy',cd:3,mana:25,target:'zone',zone:{shape:'burst',r:1,range:1,self:true},field:{spd:100,turns:2},fx:'misty_terrain',fxMode:'zone',
        desc:'Cria um campo 3×3 de neblina fada, com o centro a até 1 quadrado do Mimikyu, que dura 2 turnos (a partir de agora). Enquanto o Mimikyu estiver dentro do campo, a Speed dele fica DOBRADA (+100%). Não causa dano. Tipo fairy. Recarga de 3 turnos.'}],
     ult:[
       {id:'play_rough',name:'Play Rough',type:'fairy',dmg:'physical',power:0.9,cd:5,mana:40,target:'zone',zone:{shape:'burst',size:4,range:2},multihit:[3,3],split:true,fx:'play_rough',fxMode:'zone',isPlay:true,
        desc:'Cria uma área de 4×4 que pode começar a 1 ou 2 quadrados de distância do Mimikyu. Todos os HERÓIS adversários na área sofrem 90 de power de dano físico dividido em 3 golpes (cada golpe pode ser crítico). Na animação o Mimikyu salta sobre cada alvo, do mais próximo ao mais distante, dá 3 tremidas em cada um e, no fim, volta ao ponto de onde usou. Tipo fairy. Recarga de 5 turnos.'}],
     l15:[
       {id:'shadow_claw',name:'Shadow Claw',type:'ghost',dmg:'physical',power:0.7,cd:2,mana:30,target:'enemy',sq:2,multihit:[3,3],crit:10,fx:'shadow_claw',fxMode:'target',
        desc:'O Mimikyu golpeia um adversário visível a até 2 quadrados com 3 garras fantasmas. Cada garra é um golpe único, com o dano calculado separadamente (físico, 70 de power cada) e +10% de chance de crítico em cada golpe (parecido com o Storm Throw do Pangoro). Tipo ghost. Recarga de 2 turnos.'},
       {id:'double_team',name:'Double Team',type:'normal',cd:4,mana:30,target:'self',doubleTeam:true,fx:'double_team',fxMode:'self',
        desc:'O Mimikyu se divide em dois: uma cópia surge num quadrado adjacente aleatório e o Mimikyu original tem 50% de chance de ocupar a posição nova ou ficar onde está. A cópia dura até o fim do turno seguinte. O adversário não sabe qual dos dois é o verdadeiro (aparecem como #1 e #2): acertar a cópia a desfaz na hora, sem dano; acertar o verdadeiro causa o dano normal. Em golpes de área os dois são atingidos: a cópia some e o original recebe o dano. Só o dono vê a cópia translúcida. Não causa dano. Tipo normal. Recarga de 4 turnos.'}
     ]
   }},
   {key:"pikachu",cx:2,name:"Pikachu",size:"small",types:['electric'],cls:"dps",role:"attacker",move:7,base:[35,55,40,50,50,90],
    evo:[{name:"Raichu",at:5,size:"medium",types:["electric"], base:[60,90,55,90,80,110]}],
   passive:["Basic Lightning","30% de chance de, a cada ataque básico que acerta um adversário (inclusive monstros do spawn), soltar um raio extra do tipo electric. O raio usa o Atk físico e causa 50% do dano de um ataque básico convencional, ou 100% se o adversário for super efetivo contra electric (ex.: Water)."],
   passiveLightning:{chance:30,pct:50,superPct:100},
   skills:{
     s1:[
       {id:'thunder_wave',name:'Thunder Wave',type:'electric',cd:2,mana:20,target:'enemy',sq:3,fx:'thunder_wave',
        status:{para:{turns:[2,4],chance:100,miss:50}},
        desc:'Não causa dano. Lança uma onda elétrica num adversário a até 3 quadrados: 100% de chance de causar Paralyze (2 a 4 turnos, como os outros golpes). Pokémon do tipo Electric são imunes. Tipo electric. Recarga de 2 turnos.'},
       {id:'thunder_shock',name:'Thunder Shock',type:'electric',dmg:'special',power:0.4,cd:2,mana:25,target:'zone',zone:{shape:'beam',len:3,widths:[2,4,6],from:1},fx:'thunder_shock',
        status:{para:{turns:[2,4],chance:15,miss:50}},
        desc:'Descarga elétrica numa área em cone que se alarga: 3 linhas de profundidade com 2, 4 e 6 quadrados de largura, começando colada no Raichu, na direção que você escolher (8 direções). Dano especial (40 de power), com 15% de chance de causar Paralyze em cada alvo atingido. Tipo electric. Recarga de 2 turnos.'} 
     ],
     s2:[
       {id:'spark',name:'Spark',type:'electric',power:0.65,cd:2,mana:25,target:'zone',zone:{shape:'burst',r:2,range:0,self:true,auto:true},fx:'spark',
        hitStack:{stat:'spatk',pct:2,turns:1},
        desc:'Raichu solta raios para todos os lados ao redor do corpo, numa área de 2 quadrados de adjacência, atingindo todos ao redor (inclusive os monstros do spawn dele). Dano físico, 65 de power. Cada Pokémon atingido aumenta em 2% o Sp.Atk do Raichu no próximo turno (1 turno de duração; acumula por alvo atingido). Tipo electric. Recarga de 2 turnos.'},
       {id:'thunder_bolt',name:'Thunder Bolt',type:'electric',dmg:'special',power:0.9,cd:3,mana:30,target:'zone',zone:{shape:'beam',len:7,wid:2,from:1},fx:'thunder_bolt',
        firstOnly:true,pushFwd:2,status:{para:{turns:[2,4],chance:30,miss:50}},
        desc:'Lança uma bola de energia elétrica numa direção (8 direções), num corredor de 2 de largura por 7 de comprimento. A bola segue até atingir o PRIMEIRO alvo: só ele leva o dano (especial, 90 de power), é empurrado 2 quadrados na mesma direção do lançamento (na diagonal, vai na diagonal) e tem 30% de chance de ficar com Paralyze. Tipo electric. Recarga de 3 turnos.'}
     ],
     ult:[
       {id:'thunder',name:'Thunder',type:'electric',dmg:'special',power:1.1,cd:5,mana:40,target:'zone',zone:{shape:'burst',r:1,range:5},fx:'thunder',
        buffTie:true,buff:{atk:{pct:-10,turns:2,chance:15},spatk:{pct:-10,turns:2,chance:15}},
        desc:'Ultimate. Raichu escolhe uma área circular de 3x3 quadrados a até 5 quadrados de alcance. Cada adversário dentro dela recebe um raio: dano especial (110 de power) e 15% de chance de reduzir o Atk e o Sp.Atk do alvo em 10% por 2 turnos. Tipo electric. Recarga de 5 turnos.'}
     ],
     l15:[
       {id:'iron_tail',name:'Iron Tail',type:'steel',power:1.0,cd:3,mana:30,target:'zone',zone:{shape:'beam',len:4,wid:1,from:3},fx:'iron_tail',
        desc:'Raichu endurece a cauda de aço e golpeia uma linha de 1x4 quadrados que começa a 3 quadrados de distância, na direção escolhida (a seleção mostra a linha, como no Magnet Bomb). Só acerta quem estiver sobre os quadrados da linha; contra monstros do mapa, todos os do quadrado são atingidos. Dano físico, 100 de power. Tipo steel. Recarga de 3 turnos.'},
       {id:'agility',name:'Agility',type:'psychic',cd:1,mana:20,target:'self',fx:'agility',
        selfBuff:{spd:{pct:30,turns:1}},adjDebuff:{range:1,buff:{spd:{pct:-30,turns:1}}},
        desc:'Raichu aumenta a própria Speed em 30% por 1 turno. Se houver adversários adjacentes (a 1 quadrado ou no mesmo quadrado) quando usar, eles recebem -30% de Speed por 1 turno. Tipo psychic. Recarga de 1 turno.'}
     ]}},
  /* >>> NOVAS CRIATURAS: coloque uma vírgula depois da chave acima (skills:null}) e cole a nova criatura logo aqui, ANTES do ]; (veja o GUIA_ASSETS.md) */
];

/* Itens da loja */
const ITEMS=[
{id:'pearl',name:'Pearl',price:50,ab:'Br',col:'#848484',use:false,desc:'Aumenta todos os atributos em +5.'},
{id:'potion',name:'Potion',price:30,ab:'GP',col:'#3f9a5a',use:true,desc:'Cura o HP em +50.'},
{id:'ether',name:'Ether',price:30,ab:'BP',col:'#3d6fc4',use:true,desc:'Restaura +20 de mana.'},
{id:'erope',name:'Escape Rope',price:20,ab:'Er',col:'#8a56c4',use:true,desc:'Retorna para a base.'},
{id:'wise',name:'Wise Glasses',price:75,ab:'SV',col:'#c4553d',use:false,desc:'Aumenta o dano de Atacantes em 3%.'},
{id:'heart',name:'Heat Rock',price:75,ab:'Hr',col:'#a8483f',use:false,desc:'Aumenta o HP em 100 pontos.'},
{id:'spoon',name:'Twisted Spoon',price:75,ab:'TS',col:'#b08a2e',use:false,desc:'Aumenta o poder de cura de Suportes em 5%.'},
{id:'honey',name:'Honey',price:100,ab:'TL',col:'#4a8f4f',use:true,desc:'Cura em 30 pontos o aliado selecionado a até 2 quadrados de alcance (não cura mais o próprio usuário). Uso na Action Phase.'},
{id:'ppads',name:'Protective Pads',price:100,ab:'Tg',col:'#b23a3a',use:true,desc:'Marca um monstro de spawn do mapa (não vale em adversários, boss ou mini boss) a até 3 quadrados por um turno. Monstros marcados recebem 10% a mais de dano. Uso único.'},
{id:'carbos',name:'Carbos',price:60,ab:'Cb',col:'#e07a3a',use:true,desc:'Usável: durante o próximo turno a Speed do Pokémon recebe um bônus de 5%. Uso único.'},
{id:'antidote',name:'Antidote',price:60,ab:'An',col:'#b57be0',use:true,desc:'Cura o veneno (status Poison) do Pokémon que o usa. Uso único, na Action Phase.'},
{id:'awakening',name:'Awakening',price:60,ab:'Aw',col:'#e8b84a',use:true,desc:'Acorda o Pokémon que está dormindo (cancela o status Sleep). Uso único, na Action Phase.'},
{id:'teleport',name:'Teleport',price:60,ab:'Tp',col:'#7a5cd6',use:true,desc:'Escolha uma lane: teleporta ao lado da última torre sua que ainda esteja em pé nela (T3, senão T2, senão T1). Substitui o movimento do turno. Uso único.'},
/* ITENS DE PODER (feitos na Bag): craft:true = não aparece na loja; só nasce de uma receita (RECIPES) + drops. Ficam vinculados ao Pokémon que os recebeu.
   fee = GOLD cobrado para ENTREGAR o item pronto a um Pokémon (sem o gold ele não sai da aba de receitas) · sell = ouro ao descartar na base · stats = bônus passivos {flat:{hp,atk,def,spatk,spdef,spd},pct:{atk,spatk,def,spdef,spd}}
   use:true + heal/mana = item usável (cd = turnos de recarga; sem cd o item some após o uso) */
{id:'everstone',name:'Everstone',cat:'power',craft:true,fee:250,price:420,sell:210,ab:'Vc',col:'#3f9a5a',use:false,stats:{flat:{hp:100},pct:{def:10,spdef:10}},xpPct:5,desc:'+100 de HP, +10% de Def e Sp.Def e +5% de XP recebida.'},
{id:'eject_button',name:'Eject Button',cat:'power',craft:true,fee:230,price:380,sell:190,ab:'Eb',col:'#d9534f',use:true,cd:2,stats:{pct:{spd:15}},desc:'+15% de Speed. Usável a cada 2 turnos: antes de se mover, o Pokémon anda até 2 quadrados para qualquer lado permitido (ainda na Action Phase, na hora). Depois você planeja o movimento normal a partir do novo quadrado.'},
{id:'gold_teeth',name:'Gold Teeth',cat:'power',craft:true,fee:250,tier:'mid',price:400,sell:200,ab:'Gt',col:'#f2c230',desc:'Passivo: a cada golpe que causar em um oponente (ataque físico ou especial, básico ou skill), recupera 3% do HP total.'},
{id:'peaceful_mint',name:'Peaceful Mint',cat:'power',craft:true,fee:200,price:400,sell:200,ab:'Pm',col:'#6fd3a0',use:true,cd:4,stats:{flat:{hp:50}},healPct:20,cost:30,range:3,desc:'+50 de HP. Usável (Action Phase, na hora): cura 20% do HP TOTAL de cada aliado a até 3 quadrados de distância (inclusive quem usa), mas custa 30 de HP de quem o carrega. Recarga de 4 turnos.'},
{id:'amulet_coin',name:'Amulet Coin',cat:'power',craft:true,fee:280,price:380,sell:190,ab:'Ac',col:'#e0b84a',use:true,cd:4,gold:100,stats:{flat:{hp:150},pct:{spatk:15}},desc:'+150 de HP e +15% de Sp.Atk. Na Action Phase, sacrifica na hora UM monstro do quadrado onde o Pokémon está e o converte em 100 de gold e na XP dele, como se tivesse sido derrotado (o monstro não dropa itens). Recarga de 4 turnos.'},
{id:'assault_vest',name:'Assault Vest',cat:'power',craft:true,fee:300,price:450,sell:225,ab:'Av',col:'#7a8fa8',use:false,stats:{flat:{hp:250},pct:{def:30,spdef:30}},desc:'Colete de armadura: +250 de HP e +30% de Def e Sp.Def.'},
{id:'ability_urge',name:'Ability Urge',cat:'power',craft:true,fee:260,price:400,sell:200,ab:'Au',col:'#e07a3a',use:false,stats:{pct:{atk:15,spatk:15}},desc:'+15% de Atk e +15% de Sp.Atk. Passivo: quando o portador acerta um golpe (ataque básico ou skill) num herói adversário, o alvo perde 1 quadrado de movimento no próximo turno. Acumula +1 a cada turno seguinte em que o portador continuar acertando o mesmo Pokémon (mínimo de 3 quadrados de movimento). Dura só o próximo turno e é renovado a cada acerto.'},
{id:'exp_share',name:'Exp. Share',cat:'power',craft:true,fee:240,price:400,sell:200,ab:'Xs',col:'#e6c84a',use:true,cd:3,stats:{flat:{hp:50},pct:{def:15,spdef:15}},desc:'+50 de HP e +15% de Def e Sp.Def. Usável a cada 3 turnos, na hora (Action Phase): cada aliado a até 2 quadrados de distância recebe 25% da XP que falta para o próximo nível.'},
{id:'big_pearl',name:'Big Pearl',cat:'power',craft:true,fee:260,price:400,sell:200,ab:'Bp',col:'#d9c7ff',use:true,cd:3,stats:{flat:{hp:100},pct:{spd:20}},desc:'+100 de HP e +20% de Speed. Usável a cada 3 turnos, na hora (Action Phase): teleporta o Pokémon para o quadrado exato de um aliado, em qualquer parte do mapa. Ataques que o adversário planejou contra ele são transferidos para um monstro do quadrado do atacante ou cancelados.'},
{id:'rocky_helmet',name:'Rocky Helmet',cat:'power',craft:true,fee:300,price:450,sell:225,ab:'Rh',col:'#b08a5a',use:true,cd:5,stats:{flat:{hp:300}},imm:{type:'special',turns:2,atk:30},desc:'+300 de HP. Usável (Action Phase, na hora): por 2 turnos (o atual e o seguinte) NENHUMA skill baseada em Sp.Atk acerta o portador e ele ganha +30% de Atk. Recarga de 5 turnos. Não pode ser carregado junto com o King\'s Rock.'},
{id:'kings_rock',name:'King\'s Rock',cat:'power',craft:true,fee:300,price:450,sell:225,ab:'Kr',col:'#e6c84a',use:true,cd:5,stats:{flat:{hp:300}},imm:{type:'physical',turns:2,spatk:30},desc:'+300 de HP. Usável (Action Phase, na hora): por 2 turnos (o atual e o seguinte) NENHUMA skill baseada em Atk (físico) acerta o portador e ele ganha +30% de Sp.Atk. Recarga de 5 turnos. Não pode ser carregado junto com o Rocky Helmet.'},
{id:'rule_book',name:'Rule Book',cat:'power',craft:true,fee:300,price:450,sell:225,ab:'Rb',col:'#7a9ad8',use:true,cd:2,sp:20,stats:{pct:{spd:15,spdef:10}},desc:'+15% de Speed e +10% de Sp.Def. Usável a cada 2 turnos (gasta 20 de mana), na hora (Action Phase): teleporta o Pokémon para o quadrado EXATO de um aliado à sua escolha, em qualquer parte do mapa.'},
{id:'blue_scarf',name:'Blue Scarf',cat:'power',craft:true,fee:300,price:450,sell:225,ab:'Bs',col:'#3d7fe0',use:false,stats:{pct:{spatk:20}},scarf:'special',desc:'+20% de Sp.Atk. Passivo: skills baseadas em Sp.Atk ganham +10 de power (power 100 vira 110).'},
{id:'red_scarf',name:'Red Scarf',cat:'power',craft:true,fee:300,price:450,sell:225,ab:'Rs',col:'#d9453f',use:false,stats:{pct:{atk:20}},scarf:'physical',desc:'+20% de Atk. Passivo: skills baseadas em Atk ganham +10 de power (power 100 vira 110).'},
{id:'ring_target',name:'Ring Target',cat:'power',craft:true,fee:300,price:450,sell:225,ab:'Rt',col:'#8a7ad6',use:true,cd:5,range:3,stats:{flat:{hp:100},pct:{atk:5}},desc:'+100 de HP e +5% de Atk. Usável (Action Phase, resolvido na Resolution Phase do mesmo turno) num inimigo a até 3 quadrados: neste turno as skills de Atk do portador contra ele ignoram a resistência de tipo (o dano passa a ser normal, não super efetivo). Recarga de 5 turnos.'},
/* >>> NOVOS ITENS: coloque uma vírgula depois da chave acima e cole o novo item aqui, ANTES do ]; (veja o GUIA_ASSETS.md) */
];
/* ===== DROPS, RECEITAS E BAG =====
   DROP_ITEMS: materiais que os monstros largam (vão para a Bag do time, linhas 2+). Imagem: pasta drops/ (veja DROP_IMAGES em sprites.js)
   RECIPES: vendidas na loja (aba Power Itens), ficam na PRIMEIRA linha da Bag. Todas usam a MESMA imagem (DROP_IMAGES.recipe); ao colocar todos os drops dentro da receita ela vira o item pronto. needs = {drop:quantidade}. result = id de um item de ITEMS (craft:true) */
const BAG_CFG={cols:7,dropRows:2};   // colunas da Bag e quantas linhas de drops (a linha 1 é sempre de receitas)
const DROP_ITEMS=[
{id:'rat_fang',name:'Rat Fang',ab:'Rf',col:'#c9b27a',desc:'Presa de roedor da selva.'},
{id:'animal_fang',name:'Animal Fang',ab:'Af',col:'#d8d8e0',desc:'Presa afiada de um animal grande.'},
{id:'grass_gem',name:'Grass Gem',ab:'Gg',col:'#4a8f4f',desc:'Gema verde das criaturas da selva.'},
{id:'miracle_seed',name:'Miracle Seed',ab:'Ms',col:'#8a56c4',desc:'Semente rara de Gloom.'},
{id:'sharp_beak',name:'Sharp Beak',ab:'Sf',col:'#9ec3ff',desc:'Bico de uma ave dos platôs altos.'},
{id:'mystic_water',name:'Mystic Water',ab:'Mw',col:'#4a8fd8',desc:'Gota rara dos Pokémon da Chuva.'},
{id:'never_melt_ice',name:'Never-Melt Ice',ab:'Ni',col:'#9fe3ff',desc:'Gelo que nunca derrete, da Neve.'},
{id:'soft_sand',name:'Soft Sand',ab:'Ss',col:'#d8c07a',desc:'Areia fina da Tempestade de Areia.'},
{id:'moon_shard',name:'Moon Shard',ab:'Mo',col:'#6f7fd8',desc:'Fragmento lunar dos Pokémon da Noite.'},
{id:'sun_shard',name:'Sun Shard',ab:'Su',col:'#ffb13b',desc:'Fragmento solar dos Pokémon do Sol.'},
{id:'green_petal',name:'Green Petal',ab:'Gp',col:'#6fcf5a',desc:'Pétala verde dos Pokémon planta do Sol.'},
{id:'aguav_berry',name:'Aguav Berry',ab:'Ag',col:'#9bd04a',desc:'Fruta rara dos Pokémon planta do Sol.'},
{id:'comet_shard',name:'Comet Shard',ab:'Cs',col:'#a8d8ff',desc:'Fragmento de cometa dos Pokémon gelados da Neve.'},
{id:'ice_stone',name:'Ice Stone',ab:'Is',col:'#7fd0f0',desc:'Pedra de gelo rara dos Pokémon da Neve.'},
{id:'darkinium',name:'Darkinium',ab:'Dk',col:'#6a5a8a',desc:'Minério sombrio dos Pokémon da Noite.'},
{id:'dark_gem',name:'Dark Gem',ab:'Dg',col:'#4a3a6a',desc:'Gema sombria rara dos Pokémon da Noite.'},
{id:'smooth_rock',name:'Smooth Rock',ab:'Sr',col:'#c9a86a',desc:'Rocha lisa dos Pokémon da Tempestade de Areia.'},
{id:'hard_stone',name:'Hard Stone',ab:'Hs',col:'#a08a6a',desc:'Pedra dura rara dos Pokémon da Tempestade de Areia.'},
{id:'water_gem',name:'Water Gem',ab:'Wg',col:'#4aa3ff',desc:'Gema aquática dos Pokémon da Chuva.'},
{id:'water_stone',name:'Water Stone',ab:'Ws',col:'#2f7fe0',desc:'Pedra d\'água rara dos Pokémon da Chuva.'},
{id:'wacan_berry',name:'Wacan Berry',ab:'Wb',col:'#ffe14a',desc:'Fruta elétrica dos Pokémon do Magnetismo.'},
{id:'electrium',name:'Electrium',ab:'El',col:'#f0d020',desc:'Minério elétrico raro dos Pokémon do Magnetismo.'},
{id:'toxic_orb',name:'Toxic Orb',ab:'To',col:'#a050d0',desc:'Esfera tóxica dos Pokémon do Gás Tóxico.'},
{id:'black_sludge',name:'Black Sludge',ab:'Bs',col:'#5a3a6a',desc:'Lodo negro raro dos Pokémon do Gás Tóxico.'},
{id:'silver_powder',name:'Silver Powder',ab:'Sp',col:'#c8d0d8',desc:'Pó prateado dos Pokémon do Enxame.'},
{id:'tanga_berry',name:'Tanga Berry',ab:'Tb',col:'#8fd04a',desc:'Fruta rara dos Pokémon do Enxame.'},
{id:'magnet',name:'Magnet',ab:'Mg',col:'#c0c8d8',desc:'Ímã dos Pokémon do Magnetismo.'},
{id:'wind_feather',name:'Wind Feather',ab:'Wf',col:'#b7e3d8',desc:'Pena leve dos Pokémon da Ventania.'},
{id:'silver_wing',name:'Silver Wing',ab:'Sw',col:'#c8d4e8',desc:'Pena prateada dos Pokémon da Ventania.'},
{id:'flyinium',name:'Flyinium',ab:'Fl',col:'#8fb0ff',desc:'Minério aéreo raro dos Pokémon da Ventania.'},
{id:'poison_barb',name:'Poison Barb',ab:'Pb',col:'#a33ea1',desc:'Espinho venenoso do Gás Tóxico.'},
{id:'fighting_gem',name:'Fighting Gem',ab:'Fg',col:'#d9503f',desc:'Gema de luta dos mini bosses (drop exclusivo; ainda sem receita).'},
{id:'punching_glove',name:'Punching Glove',ab:'Pg',col:'#e08a3a',desc:'Luva do Hitmonchan (drop exclusivo; ainda sem receita).'},
{id:'red_onion',name:'Red Onion',ab:'Ro',col:'#c0453f',desc:'Cebola vermelha do Hitmonlee (drop exclusivo de mini boss).'},
{id:'energy_powder',name:'Energy Powder',ab:'Ep',col:'#f4e6a0',desc:'Pó de energia dos Pokémon do Enxame (Accelgor e Illumise).'},
{id:'smart_candy',name:'Smart Candy',ab:'Sc',col:'#7ad0ff',desc:'Doce de experiência dos Pokémon evoluídos da selva (drop TEMPORÁRIO para a receita do Exp. Share).'},
/* >>> NOVOS DROPS: vírgula na linha acima e cole aqui (veja o GUIA_ASSETS.md) */
];
const RECIPES=[
{id:'everstone',name:'Everstone',price:50,ab:'Rc',col:'#3f9a5a',result:'everstone',needs:{rat_fang:2,sharp_beak:1,grass_gem:1}},
{id:'eject_button',name:'Eject Button',price:50,ab:'Eb',col:'#d9534f',result:'eject_button',needs:{animal_fang:1,sharp_beak:1,darkinium:1}},
{id:'gold_teeth',name:'Gold Teeth',price:50,ab:'Gt',col:'#f2c230',result:'gold_teeth',needs:{miracle_seed:1,silver_powder:2,energy_powder:1}},
{id:'peaceful_mint',name:'Peaceful Mint',price:50,ab:'Pm',col:'#6fd3a0',result:'peaceful_mint',needs:{animal_fang:2,grass_gem:1,sharp_beak:2}},
{id:'amulet_coin',name:'Amulet Coin',price:50,ab:'Ac',col:'#e0b84a',result:'amulet_coin',needs:{rat_fang:2,sharp_beak:2,grass_gem:2,water_stone:1}},
{id:'assault_vest',name:'Assault Vest',price:50,ab:'Av',col:'#7a8fa8',result:'assault_vest',needs:{smooth_rock:2,hard_stone:1,animal_fang:3,fighting_gem:1}},
{id:'ability_urge',name:'Ability Urge',price:50,ab:'Au',col:'#e07a3a',result:'ability_urge',needs:{toxic_orb:2,black_sludge:1,darkinium:2}},
{id:'big_pearl',name:'Big Pearl',price:50,ab:'Bp',col:'#d9c7ff',result:'big_pearl',needs:{water_gem:2,sharp_beak:3,mystic_water:1}},
{id:'exp_share',name:'Exp. Share',price:50,ab:'Xs',col:'#e6c84a',result:'exp_share',needs:{flyinium:3,silver_wing:1,rat_fang:3}},
{id:'rocky_helmet',name:'Rocky Helmet',price:50,ab:'Rh',col:'#b08a5a',result:'rocky_helmet',needs:{smooth_rock:3,hard_stone:2,wacan_berry:1,fighting_gem:1}},
{id:'kings_rock',name:'King\'s Rock',price:50,ab:'Kr',col:'#e6c84a',result:'kings_rock',needs:{silver_powder:3,tanga_berry:2,water_stone:1,fighting_gem:1}},
{id:'rule_book',name:'Rule Book',price:50,ab:'Rb',col:'#7a9ad8',result:'rule_book',needs:{green_petal:3,aguav_berry:2,animal_fang:2}},
{id:'blue_scarf',name:'Blue Scarf',price:50,ab:'Bs',col:'#3d7fe0',result:'blue_scarf',needs:{water_gem:4,flyinium:3,poison_barb:1}},
{id:'red_scarf',name:'Red Scarf',price:50,ab:'Rs',col:'#d9453f',result:'red_scarf',needs:{toxic_orb:4,electrium:3,punching_glove:1}},
{id:'ring_target',name:'Ring Target',price:50,ab:'Rt',col:'#8a7ad6',result:'ring_target',needs:{animal_fang:5,magnet:3,punching_glove:1,red_onion:1}},
/* >>> NOVAS RECEITAS: vírgula na linha acima e cole aqui */
];

/* Categorias da loja: cada item tem cat:'initial' (padrão) ou cat:'power' */
const ITEM_CATS=[{id:'initial',name:'Initial Itens'},{id:'power',name:'Power Itens'}];
/* imagens embutidas antigas: usadas enquanto não houver arquivo em items/ (veja ITEM_IMAGES em sprites.js) */
const ITEM_OLDID={pearl:'branch',repel:'feather',potion:'gpot',ether:'bpot',erope:'tele',wise:'svis',heart:'heart',spoon:'spoon',honey:'tree',ppads:'target'};
ITEMS.forEach(i=>{i.cat=i.cat||'initial';i.img=ITIMG[i.id]||ITIMG[ITEM_OLDID[i.id]]||null});
/* Cut-in das ULTIMATES (tela cheia, pontas se encontram no centro): file = APNG de fundo; imagem do Pokémon = dir + pre + nome da forma em minúsculas (ex.: sprites_animacoes/ani_charizard.png); hold = ms na tela */
const ULT_CUTIN={file:'fxcampo/ult_cutin.png',dir:'sprites_animacoes/',pre:'ani_',hold:2600,delay:650};   /* delay = ms até Pokémon e nome surgirem no centro */
