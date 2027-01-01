/* ===========================================================================
   IMAGENS EXTERNAS  (leia o GUIA_ASSETS.md para o passo a passo completo)
   Tudo aqui é opcional: se o arquivo não existir, o jogo usa a imagem embutida em assets.js
   (ou, para formas 2 e 3, repete a arte da forma anterior).
   Depois de salvar uma imagem na pasta, atualize a página com Ctrl+F5.
   =========================================================================== */

/* 1) ARTE DAS CRIATURAS, FORMA POR FORMA
      A chave (gurdoc, zur...) é o "key" da criatura em data.js. A lista tem 1 item por forma: [forma 1, forma 2, forma 3].
      sprite = miniatura no mapa -> pasta sprites/  (PNG com fundo transparente, pés na borda de baixo)
      face   = para onde o desenho ORIGINAL olha: 'l' esquerda, 'r' direita, 'f' frente. O jogo espelha sozinho
               (time azul olha para a direita, time vermelho para a esquerda)
      card   = arte horizontal da carta da partida e do tooltip -> pasta heroes/  (JPG/PNG 440x240)
      icon   = retrato da seleção e dos círculos do painel de batalha -> pasta heroes/  (JPG/PNG 300x225)
               O parado continua sendo <nome>.png. Sem o arquivo, o jogo usa o parado.
      Todos os campos são opcionais. Se uma forma não tiver um campo, usa o da forma anterior.
      Nome dos arquivos: <key>_<número da forma>  ->  gurdoc_1.png, gurdoc_1_card.jpg, gurdoc_1_icon.jpg, gurdoc_2.png ... */
const ART={
  squirtle:[{sprite:'sprites/squirtle.png',face:'l',card:'heroes/squirtle_card.png',icon:'heroes/squirtle_icon.png'},
            {sprite:'sprites/wartotle.png',face:'l',card:'heroes/wartotle_card.png',icon:'heroes/wartotle_icon.png'},
            {sprite:'sprites/blastoise.png',face:'l',card:'heroes/blastoise_card.png',icon:'heroes/blastoise_icon.png'}
         ],
  charmander:[{sprite:'sprites/charmander.png',face:'l',card:'heroes/charmander_card.png',icon:'heroes/charmander_icon.png'},
              {sprite:'sprites/charmeleon.png',face:'l',card:'heroes/charmeleon_card.png',icon:'heroes/charmeleon_icon.png'},
              {sprite:'sprites/charizard.png',face:'l',card:'heroes/charizard_card.png',icon:'heroes/charizard_icon.png'}
          ],
  bulbasaur:[{sprite:'sprites/bulbasaur.png',face:'l',card:'heroes/bulbasaur_card.png',icon:'heroes/bulbasaur_icon.png'},
              {sprite:'sprites/ivysaur.png',face:'l',card:'heroes/ivysaur_card.png',icon:'heroes/ivysaur_icon.png'},
              {sprite:'sprites/venusaur.png',face:'l',card:'heroes/venusaur_card.png',icon:'heroes/venusaur_icon.png'}
          ],        
  riolu:[{sprite:'sprites/riolu.png',face:'l',card:'heroes/riolu_card.png',icon:'heroes/riolu_icon.png'},
         {sprite:'sprites/lucario.png',face:'l',card:'heroes/lucario_card.png',icon:'heroes/lucario_icon.png'},
          ],
  sunkern:[{sprite:'sprites/sunkern.png',face:'l',card:'heroes/sunkern_card.png',icon:'heroes/sunkern_icon.png'},
           {sprite:'sprites/sunflora.png',face:'l',card:'heroes/sunflora_card.png',icon:'heroes/sunflora_icon.png'},
          ],
  houndour:[{sprite:'sprites/houndour.png',face:'l',card:'heroes/houndour_card.png',icon:'heroes/houndour_icon.png'},
           {sprite:'sprites/houndoom.png',face:'l',card:'heroes/houndoom_card.png',icon:'heroes/houndoom_icon.png'},
          ],
  beldum:[{sprite:'sprites/beldum.png',face:'l',card:'heroes/beldum_card.png',icon:'heroes/beldum_icon.png'},
              {sprite:'sprites/metang.png',face:'l',card:'heroes/metang_card.png',icon:'heroes/metang_icon.png'},
              {sprite:'sprites/metagross.png',face:'l',card:'heroes/metagross_card.png',icon:'heroes/metagross_icon.png'}
          ],         
  luvdisc:[{sprite:'sprites/luvdisc.png',face:'l',card:'heroes/luvdisc_card.png',icon:'heroes/luvdisc_icon.png'}],
  turtwig:[{sprite:'sprites/turtwig.png',face:'l',card:'heroes/turtwig_card.png',icon:'heroes/turtwig_icon.png'},
              {sprite:'sprites/grotle.png',face:'l',card:'heroes/grotle_card.png',icon:'heroes/grotle_icon.png'},
              {sprite:'sprites/torterra.png',face:'l',card:'heroes/torterra_card.png',icon:'heroes/torterra_icon.png'}
          ],
  pancham:[{sprite:'sprites/pancham.png',face:'l',card:'heroes/pancham_card.png',icon:'heroes/pancham_icon.png'},
           {sprite:'sprites/pangoro.png',face:'l',card:'heroes/pangoro_card.png',icon:'heroes/pangoro_icon.png'},
          ],
  magikarp:[{sprite:'sprites/magikarp.png',face:'l',card:'heroes/magikarp_card.png',icon:'heroes/magikarp_icon.png'},
           {sprite:'sprites/gyarados.png',face:'l',card:'heroes/gyarados_card.png',icon:'heroes/gyarados_icon.png'},
          ],
  rookidee:[{sprite:'sprites/rookidee.png',face:'l',card:'heroes/rookidee_card.png',icon:'heroes/rookidee_icon.png'},
              {sprite:'sprites/corvisquire.png',face:'l',card:'heroes/corvisquire_card.png',icon:'heroes/corvisquire_icon.png'},
              {sprite:'sprites/corviknight.png',face:'l',card:'heroes/corviknight_card.png',icon:'heroes/corviknight_icon.png'}
          ],
  magby:[{sprite:'sprites/magby.png',face:'l',card:'heroes/magby_card.png',icon:'heroes/magby_icon.png'},
              {sprite:'sprites/magmar.png',face:'l',card:'heroes/magmar_card.png',icon:'heroes/magmar_icon.png'},
              {sprite:'sprites/magmortar.png',face:'l',card:'heroes/magmortar_card.png',icon:'heroes/magmortar_icon.png'}
          ],
  mimikyu:[{sprite:'sprites/mimikyu.png',face:'l',card:'heroes/mimikyu_card.png',icon:'heroes/mimikyu_icon.png'}],
  pikachu:[{sprite:'sprites/pikachu.png',face:'l',card:'heroes/pikachu_card.png',icon:'heroes/pikachu_icon.png'},
           {sprite:'sprites/raichu.png',face:'l',card:'heroes/raichu_card.png',icon:'heroes/raichu_icon.png'},
          ],        
  /* >>> NOVA CRIATURA: copie uma linha acima, troque a chave e os nomes dos arquivos */
};

/* 2) ANIMAÇÃO DE GOLPE  ->  pasta fx/   (APNG/PNG animado ou GIF, fundo transparente)
      ms   = duração total da animação em milissegundos
      aim  = true para projéteis: desenhe apontando para a DIREITA, com o ponto de impacto a 80% da largura
      dir  = (opcional) true para efeito parado no alvo cujo movimento vai da ESQUERDA para a DIREITA: o jogo espelha sozinho
             quando quem ataca é o time vermelho (igual às miniaturas). Com aim:true o espelhamento já é automático
      flip = (opcional) true se o SEU desenho foi feito apontando para a ESQUERDA (ao contrário do padrão). Inverte o lado: é o ajuste para quando o golpe sai
             "ao contrário" (ex.: personagem azul olhando para a direita e o golpe vindo da direita). Ex.: dragon_breath:{file:'fx/dragon_breath.png',ms:800,dir:true,flip:true}
             Com dir:true o efeito segue SEMPRE o lado do time de quem ataca (azul = direita, vermelho = esquerda), igual ao sprite do personagem.
      fit  = (opcional) 'contain' só para skills de ÁREA em linha (beam): em vez de ESTICAR o desenho até cobrir a área, mantém a proporção dele dentro da área (use se o estique ficar feio)
      size = (opcional) tamanho em pixels do mapa; padrão 165 (250 se aim)
      self = (opcional) true para efeitos em si mesmo (buffs). A skill precisa ter  fx:'id'  em data.js (o jogo toca o efeito em cima de quem usou)
      dx,dy = (opcional) deslocamento em pixels do mapa (dy negativo sobe o efeito). Ex.: tail_whip:{file:'fx/tail_whip.png',ms:600,self:true,dy:-40}
      O id (ex.: bola_fogo) é o mesmo usado no campo  fx:'bola_fogo'  do golpe em data.js */
const FX_FILES={
  flamethrower:{file:'fx/flamethrower.png',ms:600},
  slash:{file:'fx/slash.png',ms:600},
  fire_spin:{file:'fx/fire_spin.png',ms:600},
  dragon_breath:{file:'fx/dragon_breath.png',ms:600,dir:true},
  tail_whip:{file:'fx/tail_whip.png',ms:600,self:true},
  bite:{file:'fx/bite.png',ms:600},
  aqua_ring:{file:'fx/aqua_ring.png',ms:800,self:true},
  tower_attack:{file:'fx/tower_attack.png',ms:600,aim:true},   // ataque das torres (alcance 3): projétil que sai da torre e atinge o alvo; desenhe apontando para a DIREITA, impacto a 80% da largura
  thunder:{file:'fx/thunder.png',ms:900},
  iron_tail:{file:'fx/iron_tail.png',ms:600,dir:true},
  agility:{file:'fx/agility.png',ms:600,self:true},
  twister:{file:'fx/twister.png',ms:700,dir:true},
  waterfall:{file:'fx/waterfall.png',ms:700,dir:true},
  spark:{file:'fx/spark.png',ms:700,self:true},
  thunder_bolt:{file:'fx/thunder_bolt.png',ms:700,dir:true},
  thunder_wave:{file:'fx/thunder_wave.png',ms:600,aim:true},
  thunder_shock:{file:'fx/thunder_shock.png',ms:700,dir:true},
  chilling_water:{file:'fx/chilling_water.png',ms:600,dir:true},
  surf:{file:'fx/surf.png',ms:900,dir:true},       // Surf do Luvdisc (onda apontando para a DIREITA; o jogo gira)
  hydro_pump:{file:'fx/hydro_pump.png',ms:900,dir:true},       // ult do Blastoise (se o desenho for um projétil apontando para a direita, troque dir:true por aim:true)
  magical_leaf:{file:'fx/magical_leaf.png',ms:700,dir:true},
  sleep_powder:{file:'fx/sleep_powder.png',ms:800},
  sludge_wave:{file:'fx/sludge_wave.png',ms:800,dir:true},
  seed_bomb:{file:'fx/seed_bomb.png',ms:700,aim:true},
  whirlpool:{file:'fx/whirlpool.png',ms:600},
  heavy_slam:{file:'fx/heavy_slam.png',ms:600},
  frenzy_plant:{file:'fx/frenzy_plant.png',ms:900},
  sludge_bomb:{file:'fx/sludge_bomb.png',ms:700,aim:true},
  skull_bash:{file:'fx/skull_bash.png',ms:600},
  zen_headbutt:{file:'fx/zen_headbutt.png',ms:600},
  flash_cannon:{file:'fx/flash_cannon.png',ms:700,aim:true},
  thunder_punch:{file:'fx/thunder_punch.png',ms:600},
  overheat:{file:'fx/overheat.png',ms:900},
  parting_shot:{file:'fx/parting_shot.png',ms:700},
  morning_sun:{file:'fx/morning_sun.png',ms:900},
  dazzling_gleam:{file:'fx/dazzling_gleam.png',ms:700},
  drain_punch:{file:'fx/drain_punch.png',ms:600},
  charm:{file:'fx/charm.png',ms:600},
  sweet_kiss:{file:'fx/sweet_kiss.png',ms:600},
  water_pulse:{file:'fx/water_pulse.png',ms:600},
  soak:{file:'fx/soak.png',ms:600},
  shadow_sneak:{file:'fx/shadow_sneak.png',ms:600,aim:true},
  spite:{file:'fx/spite.png',ms:700,aim:true},
  tackle:{file:'fx/tackle.png',ms:450},
  misty_terrain:{file:'fx/misty_terrain.png',ms:700},
  safeguard:{file:'fx/safeguard.png',ms:700},
  supersonic:{file:'fx/supersonic.png',ms:700,aim:true},
  play_rough:{file:'fx/play_rough.png',ms:800},
  mimic:{file:'fx/mimic.png',ms:700},
  solar_beam:{file:'fx/solar_beam.png',ms:1000},   // golpe em ÁREA (zone): a imagem é esticada para cobrir a área inteira; desenhe apontando para a DIREITA, começando na esquerda (veja o guia)
};

/* 3) IMAGEM DO BOTÃO DO GOLPE  ->  pasta skills/   (PNG transparente 128x128, desenho centralizado)
      Para ajustar o TAMANHO da imagem dentro do botão, troque o texto por {file:'...',scale:1.2}  (1 = padrão, 1.2 = 20% maior, 0.8 = 20% menor).
      Ex.:  flamethrower:{file:'skills/flamethrower.png',scale:1.2},
      SKILL_BASIC_SCALE (logo abaixo) ajusta o ícone do ataque básico (alvo), igual para todos.
      Escreva o id do golpe e o arquivo: o id é o campo  id:'...'  do golpe em data.js */
const SKILL_BASIC_SCALE=1;
/* (imagens de skills removidas: o botão do golpe usa a cor do TIPO e o nome; só a pasta fx/ permanece) */


/* 4) IMAGEM DO ITEM  ->  pasta items/   (PNG transparente 64x64). Os 10 itens iniciais já têm imagem embutida */
const ITEM_IMAGES={
   assault_vest:'items/assault_vest.png',
   pearl:'items/pearl.png',
   potion:'items/potion.png',
   ether:'items/ether.png',
   erope:'items/escape_rope.png',
   wise:'items/wise_glasses.png',
   heart:'items/heart_of_rock.png',
   spoon:'items/twisted_spoon.png',
   honey:'items/honey.png',
   ppads:'items/protective_pads.png',
   teleport:'items/teleport.png',
   everstone:'items/everstone.png',
   ability_urge:'items/ability_urge.png',
   eject_button:'items/eject_button.png',
   big_pearl:'items/big_pearl.png',
   rocky_helmet:'items/rocky_helmet.png',
   kings_rock:'items/kings_rock.png',
   rule_book:'items/rule_book.png',
   exp_share:'items/exp_share.png',
   amulet_coin:'items/amulet_coin.png',
   awakening:'items/awakening.png',
   antidote:'items/antidote.png',
   carbos:'items/carbos.png',
   peaceful_mint:'items/peaceful_mint.png',
   gold_teeth:'items/gold_teeth.png',
   blue_scarf:'items/blue_scarf.png',
   red_scarf:'items/red_scarf.png',
   ring_target:'items/ring_target.png',
};

/* 4b) IMAGEM DOS DROPS E DAS RECEITAS  ->  pasta drops/   (PNG transparente 64x64)
      A chave é o id do drop (DROP_ITEMS) em data.js. A chave 'recipe' é a imagem de TODAS as receitas (cartão em branco). Uma receita pode ter imagem própria se você registrar o id dela aqui. Sem arquivo, aparece a sigla colorida. */
const DROP_IMAGES={
   rat_fang:'drops/rat_fang.png',
   animal_fang:'drops/animal_fang.png',
   grass_gem:'drops/grass_gem.png',
   miracle_seed:'drops/miracle_seed.png',
   sky_feather:'drops/sky_feather.png',
   sharp_beak:'drops/sharp_beak.png',
   recipe:'drops/recipe.png',
   mystic_water:'drops/mystic_water.png',
   never_melt_ice:'drops/never_melt_ice.png',
   water_gem:'drops/water_gem.png',
   water_stone:'drops/water_stone.png',
   wacan_berry:'drops/wacan_berry.png',
   electrium:'drops/electrium.png',
   toxic_orb:'drops/toxic_orb.png',
   black_sludge:'drops/black_sludge.png',
   silver_powder:'drops/silver_powder.png',
   tanga_berry:'drops/tanga_berry.png',
   green_petal:'drops/green_petal.png',
   aguav_berry:'drops/aguav_berry.png',
   comet_shard:'drops/comet_shard.png',
   ice_stone:'drops/ice_stone.png',
   darkinium:'drops/darkinium.png',
   dark_gem:'drops/dark_gem.png',
   smooth_rock:'drops/smooth_rock.png',
   hard_stone:'drops/hard_stone.png',
   soft_sand:'drops/soft_sand.png',
   moon_shard:'drops/moon_shard.png',
   sun_shard:'drops/sun_shard.png',
   magnet:'drops/magnet.png',
   wind_feather:'drops/wind_feather.png',
   silver_wing:'drops/silver_wing.png',
   energy_powder:'drops/energy_powder.png',
   fighting_gem:'drops/fighting_gem.png',
   punching_glove:'drops/punching_glove.png',
   red_onion:'drops/red_onion.png',
   smart_candy:'drops/smart_candy.png',
   flyinium:'drops/flyinium.png',
   poison_barb:'drops/poison_barb.png',
};

/* 5) SPRITE DOS MONSTROS DO MAPA (MOBS)  ->  pasta mob/   (PNG transparente, desenho centralizado, ~ 144x108)
      A chave é o tipo do monstro em MONSTER_TYPES (data.js): rattata, oddish... Se o arquivo não existir, usa a imagem embutida.
      Novos monstros (selva, rio, platôs): crie o tipo em MONSTER_TYPES e registre o arquivo aqui. As criaturas dos HERÓIS continuam na pasta sprites/. */
/* 4b) EFEITOS DE CAMPO (skills que deixam uma ÁREA no chão por vários turnos)  ->  pasta fxcampo/
      Arquivo: fxcampo/<id da skill>.png — um TILE de 1 quadrado, que o jogo repete em CADA quadrado do campo, por cima da pintura colorida (a cor continua mostrando de quem é o campo).
      O arquivo pode ser um APNG (PNG animado: já anima sozinho) ou uma folha de quadros (sheet:[colunas,linhas], ex.: [4,2] = 8 quadros em loop, ms = duração do ciclo).
      Se o arquivo não existir, o campo continua só com a pintura colorida. Skills de campo: grassy_terrain (Sunflora), misty_terrain (Mimikyu), safeguard (Luvdisc), sludge_wave (Bulbasaur), flare_blitz (Houndoom: anel da arena; flare_blitz_inner = os 2 quadrados do duelo, opcional). (O Frenzy Plant do Venusaur NÃO é campo: são raízes que acompanham o herói, usa fx/frenzy_plant.png.) */
const FIELD_FX={
  grassy_terrain:{file:'fxcampo/grassy_terrain.png',op:.5},
  sludge_wave:{file:'fxcampo/sludge_wave.png',op:.5},
  flare_blitz:{file:'fxcampo/flare_blitz.png',op:.55},
  flare_blitz_inner:{file:'fxcampo/flare_blitz_inner.png',op:.5},
  misty_terrain:{file:'fxcampo/misty_terrain.png',op:.5},
  waterfall:{file:'fxcampo/waterfall.png',op:.5},
  safeguard:{file:'fxcampo/safeguard.png',op:.5},
  magnet_bomb:{file:'fxcampo/magnet_bomb.png',op:.6},
  will_o_wisp:{file:'fxcampo/will_o_wisp.png',op:.55},
  /* >>> NOVO CAMPO: cole uma linha aqui com o id da skill (e coloque o arquivo em fxcampo/) */
};
const FIELD_ART={};   // preenchido na carga: {id:{src,sheet,fw,fh,ms,op}} só para os arquivos que existem
const MONSTER_ART={
  hitmonchan:'mob/hitmonchan.png',
  hitmonlee:'mob/hitmonlee.png',
  psyduck:'mob/psyduck.png',
  golduck:'mob/golduck.png',
  wiglett:'mob/wiglett.png',
  wugtrio:'mob/wugtrio.png',
  magnemite:'mob/magnemite.png',
  magneton:'mob/magneton.png',
  blitzle:'mob/blitzle.png',
  zebstrika:'mob/zebstrika.png',
  ekans:'mob/ekans.png',
  arbok:'mob/arbok.png',
  trubbish:'mob/trubbish.png',
  garbodor:'mob/garbodor.png',
  shelmet:'mob/shelmet.png',
  accelgor:'mob/accelgor.png',
  volbeat:'mob/volbeat.png',
  illumise:'mob/illumise.png',
  bellsprout:'mob/bellsprout.png',
  weepinbell:'mob/weepinbell.png',
  shroomish:'mob/shroomish.png',
  breloom:'mob/breloom.png',
  snom:'mob/snom.png',
  frosmoth:'mob/frosmoth.png',
  smoochum:'mob/smoochum.png',
  jynx:'mob/jynx.png',
  alolan_rattata:'mob/alolan_rattata.png',
  alolan_raticate:'mob/alolan_raticate.png',
  nickit:'mob/nickit.png',
  thievul:'mob/thievul.png',
  geodude:'mob/geodude.png',
  graveler:'mob/graveler.png',
  archen:'mob/archen.png',
  archeops:'mob/archeops.png',
  wingull:'mob/wingull.png',
  pelipper:'mob/pelipper.png',
  taillow:'mob/taillow.png',
  swellow:'mob/swellow.png',
  rattata:'mob/rattata.png',
  raticate:'mob/raticate.png',
  zigzagoon:'mob/zigzagoon.png',
  linoone:'mob/linoone.png',
  oddish:'mob/oddish.png',
  gloom:'mob/gloom.png',
  pidove:'mob/pidove.png',       // ave comum do platô (highground)
  tranquill:'mob/tranquill.png', // ave rara do platô
  spearow:'mob/spearow.png',
  fearow:'mob/fearow.png',
  mewtwo:'mob/mewtwo.png',       // chefe do rio
  kyogre:'mob/kyogre.png',       // lendário do Team Kyogre (base azul): medium, nível 20 (condição de vitória)
  groundon:'mob/groundon.png',   // lendário do Team Groundon (base vermelha)
};

(function(){
  const by={};HEROES.forEach(h=>by[h.key]=h);let changed=false;
  /* caixa visível (alpha>8) do desenho, em frações 0..1 [x0,y0,x1,y1]; o jogo usa isso para esticar só a parte desenhada sobre a área da skill (ignora bordas transparentes) */
  const alphaBox=im=>{try{const W=Math.min(256,im.naturalWidth),H=Math.min(256,im.naturalHeight),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0,W,H);const d=x.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(d[(j*W+i)*4+3]>8){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}
    return x1<0?null:[x0/W,y0/H,(x1+1)/W,(y1+1)/H]}catch(e){return null}};
  const ld=src=>new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.onerror=()=>r(null);im.src=src});
  const jobs=[];
  Object.keys(ART).forEach(key=>{const h=by[key];if(!h){console.warn('ART: criatura "'+key+'" não existe em data.js');return}
    ART[key].forEach((a,j)=>{const f=h.forms[j];if(!f){console.warn('ART: "'+key+'" não tem forma '+(j+1)+' (veja evo em data.js)');return}
      if(a.sprite)jobs.push(ld(a.sprite).then(im=>{if(im){const o={src:a.sprite,w:im.naturalWidth,h:im.naturalHeight,face:a.face||'r'};
        if(j===0)HSPR[h.id]=o;else f.spr=o;changed=true}}));
      if(a.card)jobs.push(ld(a.card).then(im=>{if(im){if(j===0)h.full=a.card;else f.full=a.card;changed=true}}));
      if(a.icon)jobs.push(ld(a.icon).then(im=>{if(im){if(j===0)h.img=a.icon;else f.img=a.icon;changed=true}}))})});
  /* TODA skill tem fx:'nome_da_skill' no data.js. Se não houver entrada manual em FX_FILES, vale o padrão fx/<nome>.png (600 ms). Sem a imagem na pasta, nenhuma animação aparece. */
  [...(typeof HERO_DATA!=='undefined'?HERO_DATA:[]).flatMap(h=>Object.values(h.skills||{}).flat()),typeof SKILL_BASIC!=='undefined'?SKILL_BASIC:null].forEach(sk=>{if(sk&&sk.fx&&!FX_FILES[sk.fx])FX_FILES[sk.fx]={file:'fx/'+sk.fx+'.png',ms:600}});
  Object.keys(FX_FILES).forEach(id=>{const c=FX_FILES[id];jobs.push(ld(c.file).then(im=>{if(im){const o={src:c.file,ms:c.ms||1000,aim:!!c.aim,dir:!!c.dir,flip:!!c.flip,fit:c.fit||'',nw:im.naturalWidth,nh:im.naturalHeight};if(c.size)o.size=c.size;if(c.zoneH)o.zoneH=c.zoneH;if(c.dx)o.dx=c.dx;if(c.dy)o.dy=c.dy;o.bb=alphaBox(im);(c.self?FX.self:FX.attack)[id]=o;changed=true}}))});
  Object.keys(FIELD_FX).forEach(id=>{const c=FIELD_FX[id];jobs.push(ld(c.file).then(im=>{if(im){const sh=c.sheet||null;FIELD_ART[id]={src:c.file,sheet:sh,fw:sh?Math.round(im.naturalWidth/sh[0]):0,fh:sh?Math.round(im.naturalHeight/sh[1]):0,ms:c.ms||1000,op:c.op===undefined?.85:c.op};changed=true}}))});
  Object.keys(MONSTER_ART).forEach(id=>jobs.push(ld(MONSTER_ART[id]).then(im=>{if(im){MONIMGS[id]=MONSTER_ART[id];changed=true}})));
  if(typeof SKILL_BASIC_SCALE==='number')SKSCALE.basic=SKILL_BASIC_SCALE;
  Object.keys(ITEM_IMAGES).forEach(id=>{const it=ITEMS.find(x=>x.id===id);if(it)jobs.push(ld(ITEM_IMAGES[id]).then(im=>{if(im){it.img=ITEM_IMAGES[id];changed=true}}))});
  DROP_ITEMS.forEach(it=>{const f=DROP_IMAGES[it.id];if(f)jobs.push(ld(f).then(im=>{if(im){it.img=f;changed=true}}))});
  RECIPES.forEach(it=>{const f=DROP_IMAGES.recipe;if(f)jobs.push(ld(f).then(im=>{if(im){it.img=f;changed=true}}))});   // TODAS as receitas usam drops/recipe.png (a imagem de uma receita específica é ignorada)
  Promise.all(jobs).then(()=>{if(!changed)return;if(typeof renderBag==='function')renderBag();if(typeof renderShop==='function'&&typeof MATCH!=='undefined'&&MATCH){renderShop();renderSlots()}
    if(typeof renderSkills==='function'&&typeof MATCH!=='undefined'&&MATCH)renderSkills();
    if(typeof picked!=='undefined'&&!picked.length&&typeof buildPool==='function'){buildPool();renderDock()}
    if(typeof TOK!=='undefined'&&TOK.length&&typeof refreshAll==='function'){if(typeof renderMons==='function')renderMons();refreshAll()}});
})();
