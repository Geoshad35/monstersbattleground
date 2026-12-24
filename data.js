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
const MANA_CFG={perLevel:10,regen:8};   // +10 de mana máxima por nível; regeneração por turno
const SKILL_UNLOCK={s1:3,s2:6,ult:12};    // nível mínimo de cada skill (Atk Basic: nível 1)
const RESPAWN={levelsPerTurn:5};        // turnos de respawn = ceil(nível / 5): 1-5 = 1 turno, 6-10 = 2...
const AI={buyChance:.7,retreatHp:.35};  // IA do adversário (compra de itens e recuo com pouca vida)
const TOKEN_SIZE=130;     // tamanho de referência (pequeno), em px do mapa (maior lado do sprite)
const TOKEN_SIZES={small:TOKEN_SIZE,medium:160,large:190};   // categorias: cada criatura/forma usa size:'small'|'medium'|'large' (veja HERO_DATA)
const DMG_SCALE=5;        // multiplicador global de dano (ajuste de balanceamento)

/* Turnos: Action Phase (planejamento) -> Resolution Phase (resolução com log) */
const TURN={actionSecs:90,stepMs:650,oppDelay:1200,bannerMs:1000};   // 1:30 de ação; pausa entre passos; espera simulada do adversário
const MAP_RASTER=1.5;                                   // otimização: o terreno do mapa vira uma imagem fixa nessa escala (1.5 = nítida e leve; 2 = mais nítida com zoom, mais pesada; 0 = desliga e usa o vetor)
/* RELEVO DO MAPA (só na selva; lanes, rio e bases são sempre planos). Platô = alto (+1), baixada = baixo (-1).
   on = liga/desliga · seed = muda o desenho do relevo · high = % da selva que vira platô (o platô só tem acesso por rampas de madeira, 2 ou 3 por platô) · minCluster = menor tamanho de uma área de relevo
   visBonus.high = quadrado extra de visão (só em linha reta) para quem está no alto · peek = quem está embaixo ainda vê o platô a até N quadrados de distância
   dmgPerLevel = (futuro) bônus de dano por nível de altura (0 = desligado; ex.: .1 = +10% de dano de quem está mais alto) */
const ELEV_CFG={on:true,seed:77,high:.30,minCluster:4,visBonus:{high:1},peek:1,dmgPerLevel:0};
const GRID_ROWS=17;                                     // quadrados na vertical do mapa; os quadrados são sempre QUADRADOS (a quantidade na horizontal se ajusta à largura da tela, ~36)
const GRID_SUB=3;                                       // fator de alcance: 1 "ponto" de alcance (skills, visão, itens) = 3 quadrados + 1. Não muda o tamanho do mapa
const REPEL_BONUS=4;                                    // item Repel: o próximo movimento anda +4 quadrados
const moveFromSpeed=s=>s>=90?7:s>=76?6:s>=61?5:s>=40?4:3;   // usado só quando a criatura NÃO tem 'move' no cadastro
const VISION_CFG={radius:5,high:2,low:0,base:6};         // VISÃO (fog) circular, em quadrados: radius = raio de cada criatura · high = raio EXTRA de quem está num high ground · low = raio a menos de quem está no baixo · base = raio da base
const VISION=1;                                         // campo de visão dos heróis, em "pontos" (1 ponto = GRID_SUB*1+1 = 4 quadrados) (fog)
/* Crítico: chance total = CRIT.base + 'crit' do golpe (em %). Dano crítico = x mult. Base 0 = só golpes com 'crit' podem critar */
const CRIT={base:0,mult:1.5};
const DODGE={perPoint:1,max:60};                        // destreza = % de chance do oponente errar (miss), com teto

/* Derrotar um herói adversário (kill): o assassino ganha XP e gold; quem ajudou (atacou com dano ou aplicou debuff/status no derrotado) ganha assistPct% disso.
   Valor base = xpBase + xpPerLevel x (nível do derrotado - 1) (idem gold). Se o derrotado tem nível MAIOR que o seu, ganha mais (+lvlDiffPct% por nível de diferença), se menor ganha menos (limites minMult e maxMult). */
const KILL={xpBase:120,xpPerLevel:40,goldBase:200,goldPerLevel:25,lvlDiffPct:10,minMult:.5,maxMult:2,assistPct:50};
const FEED_SECS=15;   // tempo (segundos) que cada mensagem global fica na tela

/* Experiência e nível dos heróis: precisa de mais XP a cada nível; cada nível aumenta os atributos */
const XP={base:60,factor:1.3,maxLevel:20,statGrowth:.12};   // XP p/ nível N = base * factor^(N-1); +12% dos atributos por nível

/* Monstros das lanes (waves). Crescem com os turnos, sempre mais fracos que o ritmo dos heróis */
const MONSTER={hpGrowth:.18,atkGrowth:.14,xpGrowth:.20,   // crescimento por nível (vale para todos os monstros); atkGrowth vale para Atk e Sp.Atk
  defGrowth:.10,     // crescimento de Def e Sp.Def por nível do monstro
  turnsPerLevel:3,   // a cada 3 turnos os monstros sobem 1 nível
  count:[2,4],       // total de monstros por ponto (sempre entre 2 e 4, contando os raros)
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
  rattata:{name:'Rattata',types:['normal'],hp:75,atk:7,xp:40,gold:[10,20],drops:[{id:'rat_fang',qty:[1],chance:.6}]},
  zigzagoon:{name:'Zigzagoon',types:['normal'],hp:90,atk:7,xp:40,gold:[10,20],drops:[{id:'rat_fang',qty:[1],chance:.6}]},
  raticate:{name:'Raticate',types:['normal'],size:'medium',hp:170,atk:15,xp:110,gold:[25,40],chance:.2,drops:[{id:'rat_fang',qty:[2],chance:.7},{id:'animal_fang',qty:1,chance:.35}]},
  linoone:{name:'Linoone',types:['normal'],size:'medium',hp:190,atk:17,xp:120,gold:[25,40],chance:.2,drops:[{id:'rat_fang',qty:[2],chance:.7},{id:'animal_fang',qty:1,chance:.35}]},
  oddish:{name:'Oddish',types:['grass','poison'],hp:95,atk:8,spatk:10,xp:45,gold:[12,22],zones:['jungle'],drops:[{id:'grass_gem',qty:[1],chance:.7}]},                           // comum, só nasce na selva
  pidove:{name:'Pidove',types:['normal','flying'],hp:85,atk:9,xp:50,gold:[14,24],zones:['highground'],drops:[{id:'sharp_beak',qty:[1],chance:.7}]},                                    // ave comum, SÓ nasce nos platôs altos
  tranquill:{name:'Tranquill',types:['normal','flying'],size:'medium',hp:175,atk:17,xp:130,gold:[30,48],chance:.25,zones:['highground'],drops:[{id:'sharp_beak',qty:[2],chance:.8}]},   // 25% por vaga, só nos platôs
  gloom:{name:'Gloom',types:['grass','poison'],size:'medium',hp:185,atk:15,spatk:19,xp:125,gold:[28,45],chance:.2,zones:['jungle'],drops:[{id:'grass_gem',qty:[1,2],chance:.7},{id:'miracle_seed',qty:1,chance:.4}]}};   // 20% por vaga, só na selva

/* CHEFE DO RIO (Mewtwo): nasce com a partida em um ponto aleatório do rio e, a cada turno, anda 'step' quadrados subindo ou descendo o rio (inverte ao chegar numa ponta). Nunca sai do rio.
   Só é visto por quem enxerga o quadrado dele. Ataca o herói mais próximo (qualquer time) a até 'vision' quadrados. type = id em MONSTER_TYPES · respawnTurns = turnos para reaparecer depois de derrotado */
const BOSS_CFG={type:'mewtwo',step:3,vision:3,respawnTurns:10,startLevel:10,turnsPerLevel:7,maxLevel:20};
/* startLevel = nível do boss no início da partida · turnsPerLevel = sobe 1 nível a cada N turnos jogados · maxLevel = nível máximo.
   Regra de comportamento (fixa): com algum herói a 'vision' quadrados ele PARA de andar e ataca até o herói sair; sem ninguém na área volta a patrulhar. Ele nunca persegue. */

/* Torres: são pontos do mapa (geram monstros ao entrar), têm vida e atacam heróis inimigos no mesmo ponto */
const TOWER={hp:[800,650,500],dmg:90,range:2};   // vida por tier: T1 (perto da base) 800, T2 650, T3 (ponta da lane) 500; dano por ataque
const SLOTS=[['basic','Ataque básico'],['s1','Habilidade'],['s2','Habilidade'],['ult','Ultimate']];

/* Status aplicados por skills (ex.: burn = dano contínuo por turno, em % da vida máxima) */
/* pct = % da VIDA MÁXIMA perdida por turno · turns = quantos turnos dura · chance = % de chance de aplicar a cada acerto (omita = 100%)
   bind = prende o alvo no ponto (não pode se mover, nem se os monstros já foram limpos) e também tira pct% por turno */
const STATUS={burn:{name:'Burn',desc:'Perde vida a cada turno'},bind:{name:'Fire Spin',desc:'Preso no ponto e perde vida a cada turno'},
  para:{name:'Paralyze',desc:'Chance de errar golpes e ataque básico'},
  sleep:{name:'Sleep',desc:'Dormindo: não pode mover nem atacar'},
  poison:{name:'Poison',desc:'Envenenado: perde 1/8 da vida máxima por turno'}};   // sleep: turns:[1,2] = dorme 1 ou 2 turnos (sorteia); começa no próximo turno; o item Awakening cancela   // para: miss = % de chance de errar (padrão 50); turns pode ser faixa [2,4] (sorteia a cada aplicação)

/* Skill universal: todo herói possui */
const SKILL_BASIC={id:'basic',name:'Atk Basic',cd:0,target:'enemy',power:1,   // o ataque básico é sempre corpo a corpo: atinge só quem está em um quadrado adjacente (ou no mesmo quadrado)
  desc:'Ataque simples: causa dano igual ao Ataque do herói num alvo em um quadrado adjacente (ou no mesmo quadrado).'};

/* CRIATURAS. Cada uma tem:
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
    {key:"squirtle",name:"Squirtle",size:"small",types:['water'],cls:"support",role:"tank",move:4,stats:[900,70,95,75,90,60],
   evo:[{name:"Wartortle",at:6,size:"medium",stats:[1200,95,120,100,115,75]},
        {name:"Blastoise",at:12,size:"medium",stats:[1600,125,150,135,150,90]}],
   passive:["Protective Shell","Com 50% ou menos de HP, cada golpe recebido aumenta a própria Defesa em 5% (acumula até 15%). O bônus dura 1 turno e é renovado a cada novo golpe; se ninguém bater por um turno ele some. Se o HP passar de 50% ela não soma mais."],
   passiveHit:{below:50,stat:'def',pct:5,max:15,turns:1},
   skills:{
     s1:[
       {id:'tail_whip',name:'Tail Whip',type:'normal',cd:2,mana:10,target:'self',fx:'tail_whip',
        selfBuff:{def:{pct:20,turns:1}},
        desc:'Não causa dano. Balança a cauda e aumenta a própria Defesa em 20% por 1 turno.'},
       {id:'bubblebeam',name:'Bubble Beam',type:'water',dmg:'special',power:0.65,cd:2,mana:12,target:'enemy',sq:3,fx:'bubblebeam',
        buff:{spd:{pct:-20,turns:2,chance:10}},
        desc:'Rajada de bolhas num adversário visível a até 3 quadrados. 10% de chance de reduzir a Speed do alvo em 20% por 2 turnos.'}
     ],
     s2:[
       {id:'aqua_ring',name:'Aqua Ring',type:'water',cd:2,mana:15,target:'self',fx:'aqua_ring',
        regen:{pct:6.25,turns:2},
        desc:'Envolve o próprio usuário em um anel de água que recupera 1/16 da vida máxima por turno durante 2 turnos (a partir do próximo turno). Só pode ser usado em si mesmo. Recarga de 2 turnos.'},
       {id:'liquidation',name:'Liquidation',type:'water',power:0.85,cd:1,mana:15,target:'enemy',sq:3,fx:'liquidation',
        buff:{def:{pct:-10,turns:2,chance:20}},
        desc:'Golpe físico de água num adversário em um quadrado adjacente. 20% de chance de reduzir a Defesa do alvo em 10% por 2 turnos. Recarga de 1 turno.'}
       /* skill 2 do Blastoise completa (Aqua Ring + Liquidation) */
     ],
     ult:[
       {id:'hydro_pump',name:'Hydro Pump',type:'water',dmg:'special',power:1.1,cd:5,mana:40,target:'zone',zone:{shape:'beam',len:5,wid:2,from:1},push:4,fx:'hydro_pump',
        desc:'Dispara um jato de água numa área de 5 quadrados de comprimento por 2 de largura, colada no Blastoise, na direção que você escolher no mapa (igual ao Solar Beam). Todos os adversários na área levam dano e são empurrados 4 quadrados para longe do Blastoise. Recarga de 5 turnos.'}
     ]
   }},
  {key:"charmander",name:"Charmander",size:"small",types:['fire'],cls:"dps",role:"attacker",move:5,stats:[920,108,30,92,27,62],
    evo:[{name:"Charmeleon",at:6,size:"medium",stats:[1000,95,120,100,115,75]},
         {name:"Charizard",at:12,size:"medium",types:["fire","flying"],stats:[1600,125,150,135,150,90]}],
   passive:["Fire Booster","Com 50% ou menos de HP, o ataque básico e as skills do tipo Fire (exceto a ultimate) causam 50% a mais de dano."],
   passiveFx:{below:50,bonus:50,basic:true,slots:['s1','s2'],types:['fire']},
   skills:{
     s1:[
       {id:'flamethrower',name:'Flamethrower',type:'fire',dmg:'special',power:0.9,cd:1,mana:12,target:'enemy',sq:3,
        status:{burn:{turns:2,pct:5,chance:20}},fx:'flamethrower',
        desc:'Sopra um jato de chamas num adversário visível a até 3 quadrados e o deixa queimando.'},
       {id:'slash',name:'Slash',type:'normal',power:0.7,cd:1,mana:10,target:'enemy',sq:1,crit:25,fx:'slash',
        desc:'Corte rápido com as garras num adversário em um quadrado adjacente. Alta chance de acerto crítico.'}
     ],
     s2:[
       {id:'fire_spin',name:'Fire Spin',type:'fire',dmg:'special',power:0.35,cd:2,mana:15,target:'enemy',sq:3,
        status:{bind:{turns:3,pct:12.5}},fx:'fire_spin',
        desc:'À distância (até 3 quadrados), prende o alvo num redemoinho de fogo por 3 turnos: ele não pode se mover e perde 1/8 da vida máxima por turno.'},
       {id:'dragon_breath',name:'Dragon Breath',type:'dragon',dmg:'special',power:0.6,cd:2,mana:15,target:'enemy',shape:'line',sq:4,
        status:{para:{turns:[2,4],chance:30,miss:50}},fx:'dragon_breath',
        desc:'Baforada em linha reta ou diagonal de até 4 quadrados: atinge todos os adversários na linha. 30% de chance de paralisar o alvo por 2 a 4 turnos (50% de chance de errar os golpes).'}
     ],
     ult:[
       {id:'seismic_toss',name:'Seismic Toss',type:'fighting',power:3,cd:5,mana:40,target:'grab',sq:'move',
        desc:'Voa até um adversário visível dentro da área de movimentação, sobe com ele e o arremessa no chão, causando dano massivo. Termina no quadrado adjacente mais próximo. Recarga de 5 turnos.'}
     ]
   }},
   {key:"bulbasaur",name:"Bulbasaur",size:"small",types:['grass', 'poison'],cls:"dps",role:"attacker",move:4,stats:[900,70,95,75,90,60],
   evo:[{name:"Ivysaur",at:6,size:"medium",types:["grass","poison"], stats:[1200,95,120,100,115,75]},
        {name:"Venusaur",at:12,size:"medium",types:["grass","poison"], stats:[1600,125,150,135,150,90]}],
   passive:["Life Seed","Quando o Venusaur derrota um herói adversário, uma semente cai dele e vai direto ao Venusaur, restaurando 25% da vida máxima e 25% da mana máxima."],
   passiveKill:{name:'Life Seed',hpPct:25,spPct:25},
   skills:{
     s1:[
       {id:'magical_leaf',name:'Magical Leaf',type:'grass',dmg:'special',power:0.6,cd:1,mana:12,target:'enemy',sq:4,fx:'magical_leaf',
        desc:'Lança folhas mágicas num adversário visível a até 4 quadrados. Só causa dano. Recarga de 1 turno.'},
       {id:'sleep_powder',name:'Sleep Powder',type:'grass',cd:2,mana:15,target:'enemy',sq:2,fx:'sleep_powder',
        status:{sleep:{turns:[1,2]}},
        desc:'Espalha um pó que faz um adversário a até 2 quadrados dormir por 1 a 2 turnos (sorteado): ele não pode se mover nem atacar. O item Awakening cancela o sono. Recarga de 2 turnos.'}
     ],
     s2:[
       {id:'sludge_wave',name:'Sludge Wave',type:'poison',dmg:'special',power:0.95,cd:2,mana:20,target:'enemy',sq:3,fx:'sludge_wave',
        puddle:{sq:2,turns:1,status:{poison:{turns:[2,4],pct:12.5}}},
        desc:'Onda de lama venenosa num adversário visível a até 3 quadrados. Depois do golpe, uma poça de lama cobre a área de 2 quadrados ao redor do alvo por 1 turno (a partir do próximo): quem pisar nela fica envenenado por 2 a 4 turnos e perde 1/8 da vida máxima por turno. Recarga de 2 turnos.'},
       {id:'seed_bomb',name:'Seed Bomb',type:'grass',power:0.8,cd:2,mana:25,target:'enemy',sq:4,fx:'seed_bomb',
        ricochet:{pct:30,sq:2},
        desc:'Bomba de sementes (físico) atirada num adversário a até 4 quadrados. O alvo recebe o dano total e os adversários a até 2 quadrados dele recebem 30% do dano causado, por ricochete. Recarga de 2 turnos.'}
     ],
     ult:[
       {id:'solar_beam',name:'Solar Beam',type:'grass',dmg:'special',power:1.2,cd:5,mana:40,target:'zone',sq:3,zone:{shape:'beam',len:6,wid:3,from:1},recharge:{def:30,spdef:30},selfBuff:{def:{pct:30,turns:1},spdef:{pct:30,turns:1}},fx:'solar_beam',
        desc:'Libera um poderoso raio solar numa área de 6 quadrados à frente por 3 de largura (a linha do tiro e 1 quadrado de cada lado), na direção que você escolher no mapa. Todos os adversários na área levam dano massivo. Depois do disparo o Venusaur precisa recarregar: no turno seguinte não pode se mover nem atacar, mas ganha +30% de Def e Sp.Def. Recarga de 5 turnos.'}
     ]
   }},
  {key:"riolu",name:"Riolu",size:"small",types:['fighting'],cls:"dynamic",role:"allround",move:5,stats:[1080,50,52,43,47,64],
    evo:[{name:"Lucario",at:6,size:"medium",stats:[1200,95,120,100,115,75]}],
   passive:["Entrega Expressa","Ao curar ou fortalecer um aliado, aplica metade do efeito em outro aliado próximo."],
   skills:null},
  {key:"sunkern",name:"Sunkern",size:"small",types:['grass'],cls:"support",role:"heal",move:5,stats:[880,104,26,88,23,70],
   evo:[{name:"Sunflora",at:6,size:"medium",types:["grass"]}],
   passive:["Névoa Voraz","Ao abater um inimigo, fica intocável por 1 turno e recupera parte da vida."],
   skills:null},
  {key:"houndour",name:"Houndour",size:"small",types:['fire','dark'],cls:"dps",role:"agile",move:7,stats:[840,92,30,78,27,98],
   evo:[{name:"Houndoom",at:6,size:"medium",types:["fire","dark"]}],
   passive:["Penas Cortantes","Deixa penas por onde passa. Inimigos que cruzarem o rastro sofrem dano e ficam lentos."],
   skills:null},
  {key:"beldum",name:"Beldum",size:"small",types:['steel','psychic'],cls:"dynamic",role:"tank",move:4,stats:[1500,66,90,56,81,30],
    evo:[{name:"Metang",at:6,size:"medium",types:["steel","psychic"], stats:[1200,95,120,100,115,75]},
        {name:"Metagross",at:12,size:"medium",types:["steel","psychic"], stats:[1600,125,150,135,150,90]}],
   passive:["Abraço das Marés","Inimigos adjacentes ao Kraken perdem velocidade, e ao receber dano ele ganha defesa temporária."],
   skills:null},
  {key:"luvdisc",name:"Luvdisc",size:"small",types:['water'],cls:"support",role:"heal",move:6,stats:[600,74,20,70,20,90],
   passive:["Veneno das Dunas","Seus ataques acumulam veneno no alvo. Com 3 acúmulos, o inimigo sofre dano contínuo."],
   skills:null},
   {key:"turtwig",name:"Turtwig",size:"small",types:['grass'],cls:"suporter",role:"tank",move:3,stats:[1500,66,90,56,81,30],
    evo:[{name:"Grotle",at:6,size:"medium",types:["grass"], stats:[1200,95,120,100,115,75]},
        {name:"Torterra",at:12,size:"medium",types:["grass","ground"], stats:[1600,125,150,135,150,90]}],
   passive:["Abraço das Marés","Inimigos adjacentes ao Kraken perdem velocidade, e ao receber dano ele ganha defesa temporária."],
   skills:null},
   {key:"pancham",name:"Pancham",size:"small",types:['fighting'],cls:"dynamic",role:"allround",move:3,stats:[840,92,30,78,27,98],
    evo:[{name:"Pangoro",at:6,size:"medium",types:["fighting","dark"]}],
   passive:["Penas Cortantes","Deixa penas por onde passa. Inimigos que cruzarem o rastro sofrem dano e ficam lentos."],
   skills:null},
   {key:"magikarp",name:"Magikarp",size:"small",types:['water'],cls:"dps",role:"attacker",move:4,stats:[840,92,30,78,27,98],
    evo:[{name:"Gyarados",at:6,size:"large",types:["water","flying"]}],
   passive:["Penas Cortantes","Deixa penas por onde passa. Inimigos que cruzarem o rastro sofrem dano e ficam lentos."],
   skills:null},
   {key:"rookidee",name:"Rookidee",size:"small",types:['flying'],cls:"suporter",role:"tank",move:4,stats:[1500,66,90,56,81,30],
    evo:[{name:"Corvisquire",at:6,size:"medium",types:["flying"], stats:[1200,95,120,100,115,75]},
        {name:"Corviknight",at:12,size:"medium",types:["flying","steel"], stats:[1600,125,150,135,150,90]}],
   passive:["Abraço das Marés","Inimigos adjacentes ao Kraken perdem velocidade, e ao receber dano ele ganha defesa temporária."],
   skills:null},
   {key:"magby",name:"Magby",size:"small",types:['fire'],cls:"dps",role:"attacker",move:5,stats:[1500,66,90,56,81,30],
    evo:[{name:"Magmar",at:6,size:"medium",types:["fire"], stats:[1200,95,120,100,115,75]},
        {name:"Magmortar",at:12,size:"medium",types:["fire"], stats:[1600,125,150,135,150,90]}],
   passive:["Abraço das Marés","Inimigos adjacentes ao Kraken perdem velocidade, e ao receber dano ele ganha defesa temporária."],
   skills:null},
   {key:"mimikyu",name:"Mimikyu",size:"small",types:['ghost','fairy'],cls:"dynamic",role:"allround",move:6,stats:[600,74,20,70,20,90],
   passive:["Veneno das Dunas","Seus ataques acumulam veneno no alvo. Com 3 acúmulos, o inimigo sofre dano contínuo."],
   skills:null},
   {key:"pikachu",name:"Pikachu",size:"small",types:['electric'],cls:"dps",role:"attacker",move:7,stats:[840,92,30,78,27,98],
    evo:[{name:"Raichu",at:6,size:"medium",types:["electric"]}],
   passive:["Penas Cortantes","Deixa penas por onde passa. Inimigos que cruzarem o rastro sofrem dano e ficam lentos."],
   skills:null},
   {key:"foongus",name:"Foongus",size:"small",types:['grass','poison'],cls:"suporter",role:"status",move:7,stats:[840,92,30,78,27,98],
    evo:[{name:"Amoonguss",at:6,size:"medium",types:["grass","poison"]}],
   passive:["Penas Cortantes","Deixa penas por onde passa. Inimigos que cruzarem o rastro sofrem dano e ficam lentos."],
   skills:null},
  /* >>> NOVAS CRIATURAS: coloque uma vírgula depois da chave acima (skills:null}) e cole a nova criatura logo aqui, ANTES do ]; (veja o GUIA_ASSETS.md) */
];

/* Itens da loja */
const ITEMS=[
{id:'pearl',name:'Pearl',price:50,ab:'Br',col:'#848484',use:false,desc:'Aumenta todos os atributos em +2.'},
{id:'repel',name:'Repel',price:100,ab:'Fe',col:'#6f8fb0',use:true,desc:'Permite andar duas casas uma vez.'},
{id:'potion',name:'Potion',price:50,ab:'GP',col:'#3f9a5a',use:true,desc:'Cura o HP em +50.'},
{id:'ether',name:'Ether',price:50,ab:'BP',col:'#3d6fc4',use:true,desc:'Restaura +20 de mana.'},
{id:'erope',name:'Escape Rope',price:20,ab:'Er',col:'#8a56c4',use:true,desc:'Retorna para a base.'},
{id:'wise',name:'Wise Glasses',price:100,ab:'SV',col:'#c4553d',use:false,desc:'Aumenta o dano de Atacantes em 5%.'},
{id:'heart',name:'Heart of Rock',price:80,ab:'Hr',col:'#a8483f',use:false,desc:'Aumenta o HP em 100 pontos.'},
{id:'spoon',name:'Twisted Spoon',price:110,ab:'TS',col:'#b08a2e',use:false,desc:'Aumenta o poder de cura de Suportes em 10%.'},
{id:'honey',name:'Honey',price:100,ab:'TL',col:'#4a8f4f',use:true,desc:'Cura o usuário mais um aliado aleatório no mesmo ponto em 30 pontos.'},
{id:'ppads',name:'Protective Pads',price:100,ab:'Tg',col:'#b23a3a',use:true,desc:'Marca um alvo inimigo por um turno. Inimigos marcados recebem 10% a mais de dano. Uso único.'},
{id:'antidote',name:'Antidote',price:60,ab:'An',col:'#b57be0',use:true,desc:'Cura o veneno (status Poison) do Pokémon que o usa. Uso único, na Action Phase.'},
{id:'awakening',name:'Awakening',price:60,ab:'Aw',col:'#e8b84a',use:true,desc:'Acorda o Pokémon que está dormindo (cancela o status Sleep). Uso único, na Action Phase.'},
{id:'teleport',name:'Teleport',price:150,ab:'Tp',col:'#7a5cd6',use:true,desc:'Escolha uma lane: teleporta ao lado da última torre sua que ainda esteja em pé nela (T3, senão T2, senão T1). Substitui o movimento do turno. Uso único.'},
/* ITENS DE PODER (feitos na Bag): craft:true = não aparece na loja; só nasce de uma receita (RECIPES) + drops. Ficam vinculados ao Pokémon que os recebeu.
   sell = ouro ao descartar na base · stats = bônus passivos {flat:{hp,atk,def,spatk,spdef,spd},pct:{atk,spatk,def,spdef,spd}}
   use:true + heal/mana = item usável (cd = turnos de recarga; sem cd o item some após o uso) */
{id:'everstone',name:'Everstone',cat:'power',craft:true,price:420,sell:210,ab:'Vc',col:'#3f9a5a',use:false,stats:{flat:{hp:60},pct:{spdef:8}},desc:'+60 de HP e +8% de Sp.Def.'},
{id:'eject_button',name:'Eject Button',cat:'power',craft:true,price:380,sell:190,ab:'Eb',col:'#d9534f',use:true,cd:2,stats:{},desc:'Usável a cada 2 turnos: antes de se mover, o Pokémon anda até 2 quadrados para qualquer lado permitido (ainda na Action Phase, na hora). Depois você planeja o movimento normal a partir do novo quadrado.'},
{id:'amulet_coin',name:'Amulet Coin',cat:'power',craft:true,price:380,sell:190,ab:'Ac',col:'#e0b84a',use:true,cd:4,gold:100,stats:{},desc:'Na Action Phase, sacrifica na hora UM monstro do quadrado onde o Pokémon está e o converte em 100 de gold (o monstro não dropa itens). Recarga de 4 turnos.'},
{id:'assault_vest',name:'Assault Vest',cat:'power',craft:true,price:450,sell:225,ab:'Av',col:'#7a8fa8',use:false,stats:{flat:{hp:150},pct:{def:30,spdef:30}},desc:'Colete de armadura: +150 de HP e +30% de Def e Sp.Def.'},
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
{id:'sharp_beak',name:'Sharp Beak',ab:'Sf',col:'#9ec3ff',desc:'Bico de uma ave dos platôs altos.'}
/* >>> NOVOS DROPS: vírgula na linha acima e cole aqui (veja o GUIA_ASSETS.md) */
];
const RECIPES=[
{id:'everstone',name:'Everstone',price:50,ab:'Rc',col:'#3f9a5a',result:'everstone',needs:{grass_gem:4,miracle_seed:1}},
{id:'eject_button',name:'Eject Button',price:50,ab:'Eb',col:'#d9534f',result:'eject_button',needs:{sharp_beak:3,animal_fang:1}},
{id:'amulet_coin',name:'Amulet Coin',price:50,ab:'Ac',col:'#e0b84a',result:'amulet_coin',needs:{rat_fang:3,grass_gem:2,animal_fang:1}},   // receita de teste (drops aleatórios): troque as necessidades quando quiser
{id:'assault_vest',name:'Assault Vest',price:50,ab:'Av',col:'#7a8fa8',result:'assault_vest',needs:{sharp_beak:2,animal_fang:2,rat_fang:2}},   // receita de teste (drops aleatórios): troque quando quiser
/* >>> NOVAS RECEITAS: vírgula na linha acima e cole aqui */
];

/* Categorias da loja: cada item tem cat:'initial' (padrão) ou cat:'power' */
const ITEM_CATS=[{id:'initial',name:'Initial Itens'},{id:'power',name:'Power Itens'}];
/* imagens embutidas antigas: usadas enquanto não houver arquivo em items/ (veja ITEM_IMAGES em sprites.js) */
const ITEM_OLDID={pearl:'branch',repel:'feather',potion:'gpot',ether:'bpot',erope:'tele',wise:'svis',heart:'heart',spoon:'spoon',honey:'tree',ppads:'target'};
ITEMS.forEach(i=>{i.cat=i.cat||'initial';i.img=ITIMG[i.id]||ITIMG[ITEM_OLDID[i.id]]||null});
