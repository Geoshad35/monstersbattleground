/* GAME: lógica do jogo (telas, mapa, movimentação, loja, itens, skills). Depende de assets.js e data.js. */
/* ===== ONLINE: ME = time do jogador deste computador ('b' = anfitrião/azul, 'r' = convidado/vermelho). A simulação é a MESMA nos dois computadores (mesma semente, mesmas entradas): só a interface muda ===== */
let CRYSTAL_LOST=null,GAMEOVER=false,INST=[],ME='b',OPP='r',ONLINE=false,OPPNICK='',NETSEED=1;
let _rs=1,_ds=1;
let _rg=null,_dg=null;
function SEEDR(n){_rg=(()=>{let a=n>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}})();_dg=(()=>{let a=(n^0x9E3779B9)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}})()}
const RND=()=>ONLINE&&_rg?_rg():Math.random(),DRND=()=>ONLINE&&_dg?_dg():Math.random();   // RND: sorteios da lógica (semente compartilhada online) · DRND: fluxo separado só dos drops
const PH_IMG=(n,w,h)=>'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#2a3340"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="${h*.42}" fill="#6f7d90">${n[0].toUpperCase()}</text></svg>`);   // imagem provisória p/ criaturas sem arte
const demoSk=(ty)=>({
  s1:[{id:'demo_s1a',name:'Golpe Teste 1A',cd:1,mana:12,target:'enemy',power:1.5,type:ty[0],desc:'EXEMPLO (SKILL_DEMO): golpe físico de teste, 150% do Atk.'},
      {id:'demo_s1b',name:'Golpe Teste 1B',cd:1,mana:12,target:'enemy',dmg:'special',power:1.5,type:'normal',desc:'EXEMPLO (SKILL_DEMO): golpe especial de teste, 150% do Sp.Atk.'}],
  s2:[{id:'demo_s2a',name:'Golpe Teste 2A',cd:1,mana:10,target:'self',buff:{def:{pct:20,turns:1},spdef:{pct:20,turns:1}},desc:'EXEMPLO (SKILL_DEMO): aumenta Def e Sp.Def em 20% por 1 turno.'},
      {id:'demo_s2b',name:'Golpe Teste 2B',cd:2,mana:18,target:'enemy',range:2,power:1.3,type:ty[1]||'fighting',desc:'EXEMPLO (SKILL_DEMO): ataque físico de alcance 2, 130% do Atk.'}],
  ult:[{id:'demo_ult_a',name:'Golpe Teste 3A',cd:3,mana:35,target:'area',range:1,power:2,dmg:'special',type:ty[0],desc:'EXEMPLO (SKILL_DEMO): dano especial em área (alcance 1), 200% do Sp.Atk.'},
       {id:'demo_ult_b',name:'Golpe Teste 3B',cd:3,mana:35,target:'enemy',power:3,type:'dragon',desc:'EXEMPLO (SKILL_DEMO): golpe físico único, 300% do Atk.'}]});
/* compatibilidade: cls antigo (attacker/agile/tanker/suporter) vira classe nova + role */
const CLS_OLD={attacker:['dps','attacker'],agile:['dps','agile'],tanker:['support','tank'],suporter:['support','heal']};
const HEROES=HERO_DATA.map((d,i)=>{const [cls,role]=CLS_OLD[d.cls]||[d.cls,d.role||''],st=a=>({hp:a[0],atk:a[1],def:a[2],spatk:a[3],spdef:a[4],spd:a[5]}),forms=[{name:d.name,at:1,move:d.move,size:d.size||'small',types:d.types||['normal'],st:st(d.stats||fromBase(d.base))}];
  (d.evo||[]).forEach(e=>{const pf=forms[forms.length-1],p=pf.st;forms.push({name:e.name,at:e.at,move:e.move||pf.move,size:e.size||pf.size,types:e.types||pf.types,st:(e.stats||e.base)?st(e.stats||fromBase(e.base)):Object.fromEntries(Object.entries(p).map(([k,v])=>[k,Math.round(v*1.15)]))})});
  const src=d.skills||(typeof SKILL_DEMO!=='undefined'&&SKILL_DEMO?demoSk(d.types||['normal']):null),sk={};['s1','s2','ult','l15'].forEach(s=>{const v=src&&src[s];if(v)sk[s]=Array.isArray(v)?v:[v]});
  return{id:i,cx:d.cx||0,key:d.key||d.name.toLowerCase(),name:d.name,cls,role:d.role||role,passive:d.passive,camo:d.camo,passiveFx:d.passiveFx||null,passiveSelfHeal:d.passiveSelfHeal||null,passiveLightning:d.passiveLightning||null,passiveSeq:d.passiveSeq||null,passiveHit:d.passiveHit||null,passiveSpd:d.passiveSpd||null,passiveMove:d.passiveMove||null,passiveHealAmp:d.passiveHealAmp||null,passiveAnger:d.passiveAnger||null,passiveDodge:d.passiveDodge||null,passiveKill:d.passiveKill||null,skills:sk,img:IMG[i]||PH_IMG(d.name,300,225),full:FULL[i]||PH_IMG(d.name,440,240),forms,level:1,xp:0,xpNext:100,move:d.move}});
/* formas: forms[0] = inicial; cada forma evolui no nível "at". Arte: forms[0] usa h.img/h.full/HSPR; as demais vêm de ART (sprites.js) */
const finArt=(h,k)=>formArt(h,h.forms.length-1,k),finName=h=>h.forms[h.forms.length-1].name;   // na SELEÇÃO mostra-se a forma final; na partida, a inicial
/* tamanho da miniatura no mapa: depende do 'size' da forma atual (small/medium/large -> TOKEN_SIZES em data.js) */
const tokSize=(h,lv)=>{const f=formAt(h,lv||1);return TOKEN_SIZES[f&&f.size]||TOKEN_SIZES.small};
const formIdx=(h,lv)=>{let r=0;if(!h||!h.forms)return 0;h.forms.forEach((f,j)=>{if(lv>=f.at)r=j});return r},formAt=(h,lv)=>h&&h.forms?h.forms[formIdx(h,lv)]:{name:'?',types:[],st:{hp:1,atk:1,def:1,spatk:1,spdef:1,spd:1},move:3};   // defensivo: nunca derruba a partida se faltar o herói
const formArt=(h,j,kind)=>{for(let x=j;x>=0;x--){const v=x===0?(kind==='spr'?HSPR[h.id]:h[kind]):h.forms[x][kind];if(v)return v}return null};
const spSrc=k=>{const s=fspr(k);return s?s.src:fimg(k)};
const fimg=k=>formArt(k.hero,formIdx(k.hero,k.level),'img'),ffull=k=>formArt(k.hero,formIdx(k.hero,k.level),'full'),fspr=k=>formArt(k.hero,formIdx(k.hero,k.level),'spr'),fname=k=>formAt(k.hero,k.level).name;
const $=s=>document.querySelector(s);
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));const v=document.getElementById('introvid');if(v){if(id==='lobby'){const p=v.play();if(p&&p.catch)p.catch(()=>{})}else v.pause()}}

function matchCard(h){const cc=CLASSES[h.cls],el=document.createElement('button');el.className='card mc';el.style.setProperty('--cc',cc.c);el.dataset.id=h.id;
  el.innerHTML=`<i class="hk" data-hk></i><div class="art mbg" style="background-image:url(${h.full})"></div><div class="mtx"><div class="mnm">${h.name}<b class="xlv">Lv ${h.level}</b></div>`+
   `<div class="mbars"><div class="bar hp"><b class="hpf"></b><span class="hpt"></span></div><div class="bar mp"><b class="mpf"></b><span class="mpt"></span></div><div class="bar xpb"><b class="xbar"></b><span class="xpt"></span></div></div></div>`+
   `<div class="items">${Array.from({length:ITEM_SLOTS},(_,i)=>i+1).map(n=>`<div data-slot="${n}">${n}</div>`).join('')}</div><div class="fx-def"></div><div class="fx-wind"></div><div class="fx-burn"></div><div class="cdn"></div><div class="sts"></div>`;
  return el}
function cardEl(h,xp){if(xp)return matchCard(h);
  const cc=CLASSES[h.cls],el=document.createElement('button');
  el.className='card';el.style.setProperty('--cc',cc.c);el.dataset.id=h.id;
  el.innerHTML=`<div class="art"><img src="${finArt(h,'img')}" alt="${finName(h)}"></div><div class="body"><div class="nm">${finName(h)}</div>${xp?`<div class="cl">${cc.n}</div>`:''}${xp?`<div class="xp"><b class="xlv">Lv ${h.level}</b><i><b class="xbar" style="width:0%"></b></i></div><div class="bar hp"><b class="hpf"></b><span class="hpt"></span></div><div class="bar mp"><b class="mpf"></b><span class="mpt"></span></div><div class="items">${[1,2,3,4,5,6].map(n=>`<div data-slot="${n}">${n}</div>`).join('')}</div>`:''}</div>${xp?'<div class="cdn"></div><div class="sts"></div>':''}`;
  return el;
}
// ---------- popup do herói ----------
const typePills=ts=>(ts||[]).map(t=>`<span class="tp" style="--tc:${TYPES[t]?TYPES[t].c:'#888'}">${TYPES[t]?TYPES[t].n:t}</span>`).join('');
const evoStrip=h=>`<div class="evo">`+h.forms.map((f,j)=>{const sp=formArt(h,j,'spr'),src=sp?sp.src:formArt(h,j,'img');
  return(j?`<div class="ea"><svg viewBox="0 0 50 14"><path d="M1 7h44M38 1.500l9 5.500-9 5.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg><span>(Nv ${f.at})</span></div>`:'')+`<div class="ef"><div class="ei"><img src="${src}" alt=""></div><b>${f.name}</b><small>${typePills(f.types)}</small></div>`}).join('')+`</div>`;
/* imagem do topo do tooltip: arte da carta; se não existir, usa o retrato (icon) da mesma forma; se não houver nenhuma, não mostra imagem */
function tipImg(h,K){const j=K?formIdx(K.hero,K.level):h.forms.length-1,s=formArt(h,j,'full')||formArt(h,j,'img');return s?`<img src="${s}" alt="" onerror="this.style.display='none'">`:''}
let tipEl=null,tipFull=false;
/* itens que o ADVERSÁRIO está segurando (slots vazios ficam em branco) */
function foeItems(K){const n=typeof ITEM_SLOTS!=='undefined'?ITEM_SLOTS:6;return `<div class="foeit" style="display:flex;gap:5px;justify-content:center;margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,.12)">`+Array.from({length:n},(_,i)=>{const id=K.items[i],it=id?ITEMS.find(x=>x.id===id):null;return `<span title="${it?it.name:'vazio'}" style="width:34px;height:34px;border-radius:7px;background:#0e131b;border:1px solid #39455a;display:flex;align-items:center;justify-content:center;overflow:hidden;font-weight:800;font-size:13px">${it?(it.img?`<img src="${it.img}" alt="" style="width:100%;height:100%;object-fit:contain">`:`<b style="color:${it.col||'#fff'}">${it.ab||'?'}</b>`):''}</span>`}).join('')+`</div>`}
function showTip(h,el,full,K){
  tipEl=el;tipFull=full;const t=$('#tip');t.dataset.k=K?tkey(K):'';t.style.setProperty('--cc',CLASSES[h.cls].c);
  t.innerHTML=(full?tipImg(h,K):'')+`<div class="tb"><div class="trow"><div class="tn">${K?fname(K):finName(h)}</div>${h.forms.length>1?'<button class="evbtn" type="button">Evolução ▸</button>':''}</div><div class="tc">${CLASSES[h.cls].n}${h.role?' ('+(ROLES[h.role]||h.role)+')':''}</div><div class="tcp">${typePills(K?formAt(K.hero,K.level).types:h.forms[h.forms.length-1].types)}</div>${K&&K.nature?natRow(K):''}`+statBlock(h,K)+`${skRow(h,K)}${K&&K.team!==ME&&!K.clone&&K.items?foeItems(K):''}</div>`;
  t.style.display='block';
  const eb=t.querySelector('.evbtn');if(eb)eb.onclick=e=>{e.stopPropagation();const s=$('#stip');if(s.dataset.evo==='1'&&s.style.display==='block'){hideSkTip();return}
    s.innerHTML=`<div class="evpop"><div class="evt">Linha evolutiva · ${finName(h)}</div>${evoStrip(h)}</div>`;s.dataset.evo='1';s.style.display='block';const r=t.getBoundingClientRect(),er=eb.getBoundingClientRect();let x=r.right+10;if(x+s.offsetWidth>innerWidth-8)x=r.left-s.offsetWidth-10;s.style.left=Math.max(8,x)+'px';s.style.top=Math.max(8,Math.min(er.top,innerHeight-s.offsetHeight-8))+'px'};
  fxHook(t);
  t.querySelectorAll('.skr').forEach(d=>{const s=d.dataset.s,sk=s==='pas'?{name:h.passive[0],desc:h.passive[1]}:(K?((s!=='basic'&&s!=='pas'&&K.level<(s==='l15'?SKILL_L15:SKILL_UNLOCK[s]||1))?null:skillOf(K,s)):s==='basic'?SKILL_BASIC:(h.skills[s]||[])[+d.dataset.o||0])||skStub;d.onmouseenter=()=>showSkTip(sk,d,h,K);d.onmouseleave=hideSkTip});
  const r=el.getBoundingClientRect(),w=t.offsetWidth,hh=t.offsetHeight;let x=r.right+14;if(x+w>innerWidth-8)x=r.left-w-14;
  t.style.left=x+'px';t.style.top=Math.max(8,Math.min(r.top,innerHeight-hh-8))+'px';
}
let tipT,hideT;const hideTip=()=>{clearTimeout(tipT);clearTimeout(hideT);$('#tip').style.display='none';hideSkTip()};
const hideTipSoon=()=>{clearTimeout(tipT);clearTimeout(hideT);hideT=setTimeout(hideTip,280)};
const tipLater=(h,el,full,K)=>{clearTimeout(tipT);clearTimeout(hideT);tipT=setTimeout(()=>showTip(h,el,full,K),1000)};
$('#tip').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.evb');if(!b)return;e.stopPropagation();const c=$('#tip').dataset.k,k=TOK.find(o=>tkey(o)===c);if(!k||k.team!==ME||PH!=='action')return;evSpend(k,b.dataset.ev,e.shiftKey?5:1);showTip(k.hero,tipEl,tipFull,k)});
$('#tip').onmouseenter=()=>clearTimeout(hideT);$('#tip').onmouseleave=hideTip;

let nick='';const coins={me:600,ai:600};
const coinHtml=v=>`<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#d9ad3a" stroke="#8a6a1a" stroke-width="1.5"/><circle cx="8" cy="8" r="4" fill="none" stroke="#f3d77a"/></svg><span>${v}</span>`;
if(/[?&]qa\b/.test(location.search))document.body.classList.add('qa');   /* modo de teste automático: deixa os menus suspensos abertos */
const nk=$('#nick');try{nk.value=localStorage.getItem('mb_nick')||localStorage.getItem('triade_nick')||''}catch(e){}
const chk=()=>{$('#play').disabled=nk.value.trim().length<2};nk.oninput=chk;nk.onkeydown=e=>{if(e.key==='Enter'&&!$('#play').disabled)$('#play').click()};chk();
$('#play').onclick=()=>{
  nick=nk.value.trim();try{localStorage.setItem('mb_nick',nick)}catch(e){}
  $('#play').disabled=true;$('#wait').textContent='Procurando adversário…';
  setTimeout(()=>{$('#wait').textContent='';chk();show('draft')},1400);
};

// ---------- seleção ----------
let picked=[];const landed=new Set();
const CX_N={1:'Fácil',2:'Médio',3:'Difícil'};
let SELH=null,INFOLV=1;   // herói aberto no quadro Informations e nível mostrado nos atributos
function buildPool(){
  const p=$('#pool');p.innerHTML='';
  [['dps','DPS'],['support','Suporte'],['dynamic','Dinâmico']].forEach(([k,n])=>{
    const g=document.createElement('div');g.className='pgrp';g.style.setProperty('--cc',CLASSES[k].c);g.innerHTML=`<div class="gl"><span>${n}</span></div><div class="gc"></div>`;
    HEROES.filter(h=>h.cls===k).sort((a,b)=>ROLE_ORDER.indexOf(a.role)-ROLE_ORDER.indexOf(b.role)).forEach(h=>{
      const c=document.createElement('div');c.className='card pc';c.dataset.id=h.id;c.style.setProperty('--cc',CLASSES[h.cls].c);c.tabIndex=0;
      c.innerHTML=`<img src="${finArt(h,'img')}" alt=""><span class="nmh">${finName(h)}</span>`;
      if(SELH===h.id&&!picked.includes(h.id)&&picked.length<5){const sb=document.createElement('button');sb.type='button';sb.className='selbtn';sb.textContent='Select';sb.onclick=e=>{e.stopPropagation();hideSkTip();SELH=null;toggle(h,c);sb.remove();c.classList.remove('sel');renderInfo()};c.append(sb)}
      if(picked.includes(h.id))c.classList.add('used');if(SELH===h.id)c.classList.add('sel');
      c.onclick=()=>pickInfo(h);c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickInfo(h)}};
      g.querySelector('.gc').append(c)});
    p.append(g)});
  renderInfo();
}
/* clicar num Pokémon abre o quadro Informations; clicar de novo no mesmo fecha */
function pickInfo(h){hideSkTip();SELH=SELH===h.id?null:h.id;INFOLV=1;buildPool()}
function renderInfo(){
  const b=$('#infob');if(!b)return;const h=SELH==null?null:HEROES[SELH];
  if(!h){b.innerHTML=`<div class="iempty">Clique em uma criatura para ver status, evolução e habilidades.</div>`;return}
  const j=formIdx(h,INFOLV),f=h.forms[j],SK=[['hp','HP'],['atk','Atk'],['def','Def'],['spatk','SpA'],['spdef','SpD'],['spd','Spd']],mxs=Object.fromEntries(SK.map(([k])=>[k,Math.max(...h.forms.map(x=>x.st[k]))])),
    evo=`<div class="ixx"><div class="ixh">Linha evolutiva</div><div class="ixl">`+h.forms.map((x,i)=>{const sp=formArt(h,i,'spr'),src=sp?sp.src:formArt(h,i,'img');
      return(i?`<div class="ixa"><svg viewBox="0 0 40 14"><path d="M1 7h34M29 1.500l8 5.500-8 5.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Nv ${x.at}</span></div>`:'')+`<div class="ixf${i===j?' cur':''}"><div class="ixi">${src?`<img src="${src}" alt="" onerror="this.style.display='none'">`:''}</div><b>${x.name}</b><div class="ixt2">${typePills(x.types)}</div></div>`}).join('')+`</div></div>`;
    b.innerHTML=evo+`<div class="tb"><div class="trow"><div class="tn">${f.name}</div></div><div class="tc">${CLASSES[h.cls].n}${h.role?' ('+(ROLES[h.role]||h.role)+')':''}</div>
    <div class="cxr"><span>Complexidade</span><span class="cxp cx${h.cx||0}">${h.cx?[1,2,3].map(n=>`<i${n<=h.cx?' class="on"':''}></i>`).join('')+`<b>${CX_N[h.cx]}</b>`:'<b>A definir</b>'}</span></div>`+statBlock(h,null,INFOLV)+skRow(h,null)+`</div>`;
  b.querySelectorAll('.lvb button').forEach(x=>x.onclick=()=>{INFOLV=Math.max(1,Math.min(XP.maxLevel,INFOLV+(+x.dataset.d)));const st=b.scrollTop;hideSkTip();renderInfo();b.scrollTop=st});
  const eb=b.querySelector('.evbtn');if(eb)eb.onclick=e=>{e.stopPropagation();const s=$('#stip');if(s.dataset.evo==='1'&&s.style.display==='block'){hideSkTip();return}
    s.innerHTML=`<div class="evpop"><div class="evt">Linha evolutiva · ${finName(h)}</div>${evoStrip(h)}</div>`;s.dataset.evo='1';s.style.display='block';const r=$('#info').getBoundingClientRect(),er=eb.getBoundingClientRect();let x=r.left-s.offsetWidth-10;if(x<8)x=r.right+10;s.style.left=x+'px';s.style.top=Math.max(8,Math.min(er.top,innerHeight-s.offsetHeight-8))+'px'};
  fxHook(b);
  b.querySelectorAll('.skr').forEach(d=>{const s=d.dataset.s,sk=s==='pas'?{name:h.passive[0],desc:h.passive[1]}:(s==='basic'?SKILL_BASIC:(h.skills[s]||[])[+d.dataset.o||0])||skStub;d.onmouseenter=()=>showSkTip(sk,d,h,null);d.onmouseleave=hideSkTip});
}
function toggle(h,c){
  if(picked.includes(h.id)||picked.length>=5)return;
  picked.push(h.id);c.classList.add('used');hideTip();
  const slot=$('#slots').children[picked.length-1],a=c.getBoundingClientRect(),b=slot.getBoundingClientRect();
  const cl=c.cloneNode(true);cl.classList.remove('used');
  Object.assign(cl.style,{position:'fixed',left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',margin:0,zIndex:60,pointerEvents:'none',transformOrigin:'0 0',transition:'none'});
  document.body.append(cl);
  const sc=b.width/a.width;
  cl.animate([{transform:'none',opacity:1},{transform:`translate(${b.left-a.left}px,${b.top-a.top}px) scale(${sc})`,opacity:.9}],{duration:420,easing:'cubic-bezier(.45,0,.75,.4)'}).onfinish=()=>{cl.remove();landed.add(h.id);renderDock()};
  renderDock();
}
function renderDock(){
  $('#slots').innerHTML='';
  for(let i=0;i<5;i++){
    const s=document.createElement('div'),h=HEROES[picked[i]];s.className='slot';
    if(h&&landed.has(h.id)){s.classList.add('f');s.style.setProperty('--cc',CLASSES[h.cls].c);s.innerHTML=`<img src="${finArt(h,'img')}" alt="${finName(h)}">`;s.style.cursor='pointer';s.title='Remover da seleção';s.onclick=()=>{picked=picked.filter(x=>x!==h.id);landed.delete(h.id);const pc=document.querySelector('#pool .card[data-id="'+h.id+'"]');if(pc)pc.classList.remove('used');renderDock()}}else s.textContent=i+1;
    $('#slots').append(s);
  }
  $('#count').textContent=picked.length+'/5';$('#go').disabled=!(picked.length===5&&picked.every(i=>landed.has(i)));
}
let FORCE_SIDE=(new URLSearchParams(location.search).get('lado')||'').toLowerCase();   // ?lado=red ou ?lado=blue força o resultado (para testar)
function spinWheel(force){return new Promise(res=>{const ov=$('#wheelov'),rot=$('#whrot'),sv=$('#wheel'),msg=$('#whmsg'),L=$('#whL'),Rr=$('#whR'),q=STEP_MS<50,qt=ms=>new Promise(r=>setTimeout(r,q?1:ms)),nm=(nick||'Você').slice(0,14),opp=(ONLINE&&OPPNICK)?OPPNICK.slice(0,14):'Adversário',FS=(force==='blue'||force==='red')?force:FORCE_SIDE,
    win=(FS==='blue'||FS==='red')?(FS==='blue'?'me':'opp'):(Math.random()<.5?'me':'opp'),esc=t=>t.replace(/</g,'&lt;');
  // metade da direita (ao iniciar) = jogador (âmbar) ; metade da esquerda = adversário (cinza-azulado). Os nicks ficam parados nas laterais, com a cor-guia de cada metade
  sv.innerHTML=`<defs><radialGradient id="pbR" cx="30%" cy="28%" r="90%"><stop offset="0" stop-color="#ff9a8f"/><stop offset=".45" stop-color="#e53935"/><stop offset="1" stop-color="#9c1414"/></radialGradient><radialGradient id="pbW" cx="70%" cy="28%" r="90%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eceff3"/><stop offset="1" stop-color="#aeb9c4"/></radialGradient></defs>
    <circle r="104" fill="#1c1c24"/><path id="wA" d="M0 0 L0 -96 A96 96 0 0 1 0 96 Z" fill="url(#pbR)"/><path id="wB" d="M0 0 L0 96 A96 96 0 0 1 0 -96 Z" fill="url(#pbW)"/>
    <rect x="-6" y="-97" width="12" height="194" fill="#1c1c24"/><circle r="30" fill="#1c1c24"/><circle r="21" fill="#fff" stroke="#b9c3cc" stroke-width="3"/><circle r="10" fill="#e9f1f6" stroke="#8d99a3" stroke-width="2.500"/>
    <path d="M26 -78 A82 82 0 0 1 70 -44" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/>`;
  L.className='wh-nick';Rr.className='wh-nick';L.innerHTML=`<i class="chip" style="background:#e53935"></i>${esc(nm)}<small></small>`;Rr.innerHTML=`<i class="chip" style="background:#fff;border:2px solid #9aa5b1"></i>${opp}<small></small>`;
  msg.innerHTML='';rot.style.transition='none';rot.style.transform='rotate(0deg)';void rot.offsetWidth;ov.className='on';
  (async()=>{await qt(600);const th=win==='me'?205+Math.random()*130:25+Math.random()*130,R=360*9+(360-th);   // a ponta no topo aponta para o ângulo (360-R) da roleta
    rot.style.transition=q?'none':'transform 6.4s cubic-bezier(.12,.62,.08,1)';rot.style.transform=`rotate(${R}deg)`;await qt(6700);
    const mine=win==='me'?'blue':'red',other=mine==='blue'?'red':'blue',col={blue:'#2f8cff',red:'#ff4d4d'};
    
    L.className='wh-nick res '+mine;Rr.className='wh-nick res '+other;L.querySelector('small').textContent=mine==='blue'?'Team Kyogre':'Team Groundon';Rr.querySelector('small').textContent=other==='blue'?'Team Kyogre':'Team Groundon';
    const line=(who,side)=>`<div>Jogador <b>${esc(who)}</b> controlará o <b class="${side==='blue'?'ha':'he'}">${side==='blue'?'Team Kyogre':'Team Groundon'}</b></div>`;
    msg.innerHTML=line(nm,mine)+line(opp,other);await qt(3200);ov.className='on fade';res(mine);await qt(450);ov.className=''})()})}
/* ---- música de fundo: toca na tela inicial e na seleção de heróis; para quando a batalha começa */
const BGM=(()=>{const a=$('#bgm'),b=$('#snd');let muted=localStorage.getItem('mbMudo')==='1',off=false;
  const ui=()=>b.classList.toggle('off',a.paused);
  const go=()=>{if(muted||off)return;a.volume=.6;try{const p=a.play();if(p&&p.then)p.then(ui).catch(()=>{})}catch(e){}};
  const unlock=()=>{go();['pointerdown','keydown','touchstart'].forEach(ev=>removeEventListener(ev,unlock))};['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,unlock));
  b.onclick=e=>{e.stopPropagation();if(a.paused){muted=false;localStorage.setItem('mbMudo','0');go()}else{muted=true;localStorage.setItem('mbMudo','1');a.pause()}ui()};
  a.addEventListener('pause',ui);a.addEventListener('play',ui);go();ui();
  return{stop(){off=true;b.style.display='none';const v0=a.volume;let n=0;const t=setInterval(()=>{n++;a.volume=Math.max(0,v0*(1-n/10));if(n>=10){clearInterval(t);try{a.pause()}catch(e){}a.volume=v0}},80)},
         menu(){off=false;b.style.display='';go();ui()}}})();
/* a roleta acontece DENTRO do cenário da partida: mostra o mapa por trás, sorteia e só então monta a partida de verdade */
function previewMatch(){const me=picked.map(i=>HEROES[i]),foe=HEROES.slice(0,5);SIDE='blue';show('match');setGeom(view.clientWidth,view.clientHeight);drawMap(me,foe);fit()}
$('#go').onclick=()=>{$('#go').disabled=true;if(ONLINE){netStart();return}previewMatch();spinWheel().then(s=>{SIDE=s;startMatch()})};

// ---------- mapa (mundo grande, visão arrastável) ----------
let FC=36,FR=17,CW=67,CH=67;   // grade de quadrados (FR fixo em GRID_ROWS; FC e o tamanho CW x CH são calculados em setGeom para os quadrados ficarem quadrados)
const GC=10,GR=10;   // grade de 10x10 pontos, como um tabuleiro; o mapa é esticado para preencher a tela
const SHOPIMG='items/loja.png';   // imagem do botão da loja (pasta items)
let W=2560,H=1325,GX0=240,GY0=140,DX=250,DY=125,BLUE,RED,TLC,BRC,LANES,PIT,SHOP;
let SIDE='blue';   // lado do jogador humano (sorteado na roleta). Lógica: o humano é sempre o time 'b'; o visual é espelhado se ele for o vermelho
const sideOf=t=>t==='b'?SIDE:(SIDE==='blue'?'red':'blue');
const SCOL={blue:{tok:'#3aa8ff',base:'#3aa0c8',txt:'ha'},red:{tok:'#ff4a3a',base:'#d2483c',txt:'he'}};
const LGW=TOKEN_SIZES.large,twk=o=>sideOf(o.team)==='blue'?'B':'R',twName=o=>sideOf(o.team)==='blue'?'Kyogre':'Groundon',TEAMN=t=>sideOf(t)==='blue'?'Team Kyogre':'Team Groundon',LEGN=o=>o.legend==='kyogre'?'Kyogre':'Groundon';
const gp=(c,r)=>{if(SIDE==='red'){c=GC-1-c;r=GR-1-r}return[GX0+c*DX,GY0+(GR-1-r)*DY]};   // r=0 é a linha de baixo
const mir=([x,y])=>[W-x,H-y];
/* ===== MAPA EM IMAGEM (arte pronta no lugar do terreno procedural) =====
   A imagem so substitui o DESENHO do terreno. Lanes, rio, selva, torres, grade e plateaus continuam sendo logica do jogo.
   Tudo em PIXELS DA IMAGEM (tamanho em size). Para trocar a arte: troque o arquivo e ajuste box/plateaus/ramps (veja GUIA_ASSETS.md).
   Pode ser sobrescrito em data.js com: const MAP_IMG={...}. on:false volta ao mapa procedural. Se o arquivo nao carregar, o jogo usa o procedural. */
const MAPIMG=Object.assign({on:true,src:'mapa/terreno.webp',size:[1774,887],
  box:[160,110,1652,701],   // eixos CENTRAIS das lanes: [esquerda, topo, direita, base] (px da imagem). A grade de quadrados e as lanes sao encaixadas aqui
  mid:[[160,659],[1652,110]],river:[[160,126],[1652,670]],lw:52,rw:70,   // eixo da estrada diagonal e do rio (px, ajustados na arte); lw/rw = meia largura das faixas (mundo)
  bases:{blue:[165,652],red:[1585,116]},   // CENTRO do circulo de cada base (px): e onde ficam os herois na base e onde fica Kyogre/Groundon
  plateaus:[   // high grounds: poligonos (px). Quadrados de selva com o centro dentro viram "alto"
    [[672,182],[740,172],[820,180],[900,186],[985,184],[1002,215],[1018,250],[992,270],[940,264],[925,292],[880,298],[800,266],[760,252],[690,242],[656,224]],
    [[335,412],[400,392],[470,388],[510,395],[525,420],[528,445],[500,468],[470,478],[450,498],[410,500],[395,480],[350,478],[312,468],[320,435]],
    [[1300,330],[1340,310],[1420,298],[1490,300],[1510,330],[1526,350],[1515,370],[1470,385],[1420,395],[1370,392],[1320,380],[1287,362]],
    [[805,528],[850,515],[910,512],[1000,515],[1090,542],[1150,548],[1185,565],[1200,598],[1180,615],[1100,625],[1030,630],[1020,652],[975,655],[968,630],[890,610],[830,598],[790,590],[785,560]]],
  ramps:[[668,212],[1002,256],[322,458],[428,482],[1510,346],[1298,352],[800,584],[990,636],[1188,592]]   // centro de cada escada (px)
},typeof MAP_IMG!=='undefined'?MAP_IMG:{});
MAPIMG.ok=false;
const useImg=()=>!!(MAPIMG.on&&MAPIMG.ok);
if(MAPIMG.on){const _mi=new Image();_mi.onload=()=>{MAPIMG.ok=true};_mi.onerror=()=>{MAPIMG.ok=false;console.warn('mapa em imagem nao carregou; usando o mapa procedural')};_mi.src=MAPIMG.src}
let RIV=null;
function setGeom(vw,vh){const ratio=Math.min(2.6,Math.max(1.6,(vw&&vh)?vw/vh:2.2));H=1325;FR=GRID_ROWS;
  if(useImg()){const[iw,ih]=MAPIMG.size,[bl,bt,br,bb]=MAPIMG.box;W=Math.round(H*iw/ih);const k=W/iw;GX0=bl*k;GY0=bt*k;const RX=br*k,BY=bb*k;DX=(RX-GX0)/(GC-1);DY=(BY-GY0)/(GR-1);CH=(BY-GY0)/(FR-1);FC=1+Math.round((RX-GX0)/CH);CW=(RX-GX0)/(FC-1)}   // mapa em imagem: a grade encaixa nos eixos das lanes da arte (MAPIMG.box)
  else{W=Math.round(H*ratio);GX0=270;GY0=140;DX=(W-2*GX0)/(GC-1);DY=(H-GY0-110)/(GR-1);CH=(H-GY0-110)/(FR-1);FC=1+Math.round((W-2*GX0)/CH);CW=(W-2*GX0)/(FC-1)}
  
  BLUE=gp(0,0);RED=gp(GC-1,GR-1);TLC=gp(0,GR-1);BRC=gp(GC-1,0);LANES=[[BLUE,TLC,RED],[BLUE,RED],[BLUE,BRC,RED]];RIV=[TLC,BRC];
  if(useImg()){const kk=W/MAPIMG.size[0],cv=a=>a.map(p=>[p[0]*kk,p[1]*kk]);if(MAPIMG.mid)LANES[1]=cv(MAPIMG.mid);if(MAPIMG.river)RIV=cv(MAPIMG.river);if(MAPIMG.bases){const key=((SIDE==='blue')===(ME==='b'))?'blue':'red',bp=MAPIMG.bases[key];SHOP=[bp[0]*kk+(key==='blue'?-112:112),bp[1]*kk+(key==='blue'?-108:108)]}}   /* loja: ao lado do círculo da base */   /* mapa em imagem: estrada diagonal e rio seguem a arte */
  PIT=[GX0+6.5*DX,GY0+(GR-1-2.5)*DY];SHOP=[(ME==='r'?RED:BLUE)[0]+((SIDE==='red')!==(ME==='r')?195:-195),(ME==='r'?RED:BLUE)[1]-10]}
setGeom(0,0);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function dseg(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
function nearLane(p,r){return LANES.some(l=>l.slice(1).some((b,i)=>dseg(p,l[i],b)<r))||dseg(p,TLC,BRC)<r+22}
const CAMPS=[];
/* ---------- GRADE DE QUADRADOS (estilo Capsule Monster Coliseum) ----------
   O mapa é uma grade de FC x FR quadrados (GRID_SUB quadrados por "ponto" do desenho antigo). Cada quadrado é um "nó" (NODES[id]) ligado aos 8 vizinhos (frente, trás, lados e diagonais).
   Tipos de quadrado (k): 'lane', 'river', 'jungle' (definem os monstros), 'base' (centro da base, onde ficam os heróis dentro dela) e 'basez' (demais quadrados da zona da base: andar até eles = voltar à base). */
const SUB=GRID_SUB,fp=(c,r)=>{if(SIDE==='red'){c=FC-1-c;r=FR-1-r}return[GX0+c*CW,GY0+(FR-1-r)*CH]},RG=r=>r*SUB+(SUB>>1);   // RG: converte alcance em "pontos" (data.js) para quadrados
const NODES=[],ADJ={};let EDGES=[],selId=null,CELL=[];
const cheb=(a,b)=>Math.max(Math.abs(NODES[a].c-NODES[b].c),Math.abs(NODES[a].r-NODES[b].r));
const BZ=t=>t==='b'?0:1,inBz=k=>NODES[k.node].bz===BZ(k.team);   // herói em qualquer quadrado da própria base (loja, cura, vender)
const isBlk=id=>{const n=NODES[id];return !!(n.pit||n.crys||(n.tw&&!n.tw.dead))};   // + 4 quadrados centrais da base ocupados pelo cristal   // quadrado bloqueado (laranja): torre de pé e fosso do mapa
const openK=n=>NODES[n].k!=='base'&&NODES[n].k!=='basez'&&!isBlk(n);
let TOWERS=[];let LANEIDS=[],LANEPATH=[];
const baseWorld=t=>{const key=((SIDE==='blue')===(t==='b'))?'blue':'red',k=W/MAPIMG.size[0],p=MAPIMG.bases[key];return[p[0]*k,p[1]*k]};   /* centro do círculo da base do time t (mundo) */
function buildGraph(){
  LANEIDS=[];NODES.length=0;CELL=new Array(FC*FR).fill(null);for(const k in ADJ)delete ADJ[k];
  const LW=useImg()&&MAPIMG.lw?MAPIMG.lw:70,RW=useImg()&&MAPIMG.rw?MAPIMG.rw:70,kindAt=q=>LANES.some(l=>l.slice(1).some((b,i)=>dseg(q,l[i],b)<LW))?'lane':dseg(q,RIV[0],RIV[1])<RW?'river':'jungle',
    bzOf=(c,r)=>(c<=3&&r<=2)?0:(c>=FC-4&&r>=FR-3)?1:undefined,
    mkn=(c,r,k,bz)=>{const q=fp(c,r),i=NODES.length;NODES.push({id:i,x:q[0],y:q[1],k,c,r,bz,pit:false});ADJ[i]=new Set();CELL[r*FC+c]=i;return i};
  mkn(0,0,'basez',0);mkn(FC-1,FR-1,'basez',1);   // ids 0 e 1 = centro das bases (azul e vermelha)
  for(let r=0;r<FR;r++)for(let c=0;c<FC;c++){if(CELL[r*FC+c]!==null)continue;const bz=bzOf(c,r);mkn(c,r,bz!==undefined?'basez':kindAt(fp(c,r)),bz)}
  if(useImg()&&MAPIMG.mid)[[32,8],[32,9],[32,10]].forEach(([wc,wr])=>{const l=SIDE==='red'?[FC-1-wc,FR-1-wr]:[wc,wr],n=NODES[CELL[l[1]*FC+l[0]]];if(n&&n.k==='jungle')n.k='lane'});   /* curva da estrada junto à base (anotação): 3 quadrados viram lane */
  BASE.b=CELL[1*FC+1];BASE.r=CELL[(FR-2)*FC+FC-2];NODES[BASE.b].k='base';NODES[BASE.r].k='base';
  if(useImg()&&MAPIMG.bases){[['b',BASE.b],['r',BASE.r]].forEach(([t,id])=>{const p=baseWorld(t);NODES[id].bx=p[0];NODES[id].by=p[1]})}   /* heróis na base: estrela centrada no círculo da arte */   // ponto de nascimento/retorno dos heróis (a base é andável); os quadrados 0,0 ficam sob o cristal
  NODES.forEach(n=>{n.pit=n.pit&&n.k!=='base'&&n.k!=='basez'});
  const D4=[[1,0],[-1,0],[0,1],[0,-1]],D8=[[1,1],[1,-1],[-1,1],[-1,-1]];
  NODES.forEach(n=>[...D4,...D8].forEach(([dc,dr])=>{const c=n.c+dc,r=n.r+dr;if(c>=0&&r>=0&&c<FC&&r<FR)ADJ[n.id].add(CELL[r*FC+c])}));
  const at=(c,r)=>CELL[r*FC+c],top=[],bot=[],mid=[];
  const midRow=c=>{if(!(useImg()&&MAPIMG.mid))return Math.round(c*(FR-1)/(FC-1));const[bl,bt,br,bb]=MAPIMG.box,[a,b]=MAPIMG.mid,x=bl+c*(br-bl)/(FC-1),y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);return Math.max(0,Math.min(FR-1,Math.round((bb-y)/((bb-bt)/(FR-1)))))};   /* linha (fileira) da estrada diagonal na coluna c */
  for(let r=4;r<FR;r++)top.push(at(0,r));for(let c=1;c<=FC-5;c++)top.push(at(c,FR-1));
  for(let c=4;c<FC;c++)bot.push(at(c,0));for(let r=1;r<=FR-5;r++)bot.push(at(FC-1,r));
  for(let c=4;c<=FC-5;c++)mid.push(at(c,midRow(c)));
  LANEIDS=[top,mid,bot];
  /* torres (posição = fração do caminho da lane; time azul, o vermelho é o espelho). Cada torre ocupa e bloqueia 1 quadrado, mas ataca e pode ser atacada */
  TOWERS=[];const mk=(li,c,r,t,team,tier)=>{const nid=at(c,r),n=NODES[nid],p=[n.x,n.y],o={tower:true,p,t,team,tier,lane:li,node:nid,hpMaxV:TOWER.hp[tier],hp:TOWER.hp[tier],dead:false,st:{},buf:{},pos:[p[0],p[1]-40]};TOWERS.push(o);n.tw=o;n.pit=false};
  const fx=f=>Math.round(f*(FC-1)),fy=f=>Math.round(f*(FR-1)),TB=[[0,[[0,fy(.222)+1],[0,Math.round((fy(.222)+1+fy(.889))/2)],[0,fy(.889)]]],[1,[[fx(.111),0],[fx(.27),0],[fx(.40),0]]],[2,[[fx(.111),0],[Math.round((fx(.111)+fx(.889))/2),0],[fx(.889),0]]]];/* T2 no meio exato entre T1 e T3 */
  const W2L=(wc,wr)=>SIDE==='red'?[FC-1-wc,FR-1-wr]:[wc,wr],TWA={bl:[[5,3],[9,4],[13,6]],tr:[[28,11],[24,10],[20,8]]};   /* torres do meio em CÉLULAS DA ARTE (colunas, linhas): bl = base inferior-esquerda, tr = superior-direita */
  TB.forEach(([li,a])=>a.forEach(([c,r],tier)=>{if(li===1){if(useImg()&&MAPIMG.mid){const ab=SIDE==='blue'?TWA.bl[tier]:TWA.tr[tier],ar=SIDE==='blue'?TWA.tr[tier]:TWA.bl[tier],lb=W2L(ab[0],ab[1]),lr=W2L(ar[0],ar[1]);mk(li,lb[0],lb[1],'B','b',tier);mk(1,lr[0],lr[1],'R','r',tier);return}c=Math.max(5,c);r=midRow(c);mk(li,c,r,'B','b',tier);const rc=FC-1-c;mk(1,rc,midRow(rc),'R','r',tier);return}if(li===2&&c<5)c=5;mk(li,c,r,'B','b',tier);mk(2-li,FC-1-c,FR-1-r,'R','r',tier)}));   /* torre T1 do meio nunca colada na base */
  /* LENDÁRIOS: Kyogre (Team Kyogre/azul, canto inferior esquerdo) e Groundon (Team Groundon/vermelho, canto superior direito) ficam no extremo de cada base e valem como o antigo cristal: quem derrotar o do adversário vence. Não atacam, não têm tipo (sem vantagem/desvantagem de tipo), nível 20 */
  const LG=(nid,team,key)=>{const n=NODES[nid],p=(useImg()&&MAPIMG.bases)?(q=>[q[0],q[1]+20])(baseWorld(team)):[n.x,n.y+(key==='groundon'?CH:0)],o={tower:true,crystal:true,legend:key,p,t:team==='b'?'B':'R',team,tier:0,lane:-1,node:nid,hpMaxV:CRYSTAL.hp,hp:CRYSTAL.hp,dead:false,st:{},buf:{},pos:[p[0],p[1]-40],level:20};TOWERS.push(o);n.tw=o;n.pit=false};
  const LGN=t=>{if(!(useImg()&&MAPIMG.bases))return t==='b'?0:1;const art=((SIDE==='blue')===(t==='b'))?[0,1]:[32,13],l=W2L(art[0],art[1]);return at(l[0],l[1])};
  LG(LGN('b'),'b',SIDE==='blue'?'kyogre':'groundon');LG(LGN('r'),'r',SIDE==='blue'?'groundon':'kyogre');   /* Kyogre = base azul (sempre embaixo na tela), Groundon = base vermelha (sempre em cima), qualquer que seja o lado sorteado */
  EDGES=[];
}
function bfs(s,max){const d={[s]:0},q=[s];while(q.length){const u=q.shift();if(d[u]>=max)continue;ADJ[u].forEach(v=>{if(d[v]===undefined){d[v]=d[u]+1;q.push(v)}})}return d}
function randIn(c,oth){for(let n=0;n<300;n++){const a=Math.random()*6.283,r=28+Math.random()*34,q=[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r];if(oth.every(o=>dist(q,o)>54))return q}return [c[0]+(Math.random()-.5)*70,c[1]+(Math.random()-.5)*70]}
function glide(el,k){
  const f=k.last||k.pos,to=k.pos,d=Math.hypot(to[0]-f[0],to[1]-f[1]);const vis=k.team===ME||VIS.has(k.node)||VIS.has(k.lastNode===undefined?k.node:k.lastNode);k.lastNode=k.node;k.last=to;el.style.transform=`translate(${to[0]}px,${to[1]}px)`;
  const path=k.path;k.path=null;const hi=k.hiJump;k.hiJump=false;if(d<2||!vis)return;
  const svg='http://www.w3.org/2000/svg',T=(p,s,lift)=>`translate(${p[0]}px,${p[1]-(lift||0)}px) scale(${s||1})`;
  if(path&&path.length>1&&STEP_MS>=50){   // anda quadrado por quadrado, com um pulinho a cada passo
    const pts=[f,...path.slice(1,-1).map(i=>[NODES[i].x,NODES[i].y]),to],seg=[],kf=[];let L=0;
    for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(l);L+=l}
    let acc=0;kf.push({transform:T(pts[0]),offset:0});
    for(let i=1;i<pts.length;i++){const m=[(pts[i][0]+pts[i-1][0])/2,(pts[i][1]+pts[i-1][1])/2];kf.push({transform:T(m,1.05,13),offset:(acc+seg[i-1]/2)/L});acc+=seg[i-1];kf.push({transform:T(pts[i]),offset:acc/L})}
    kf[kf.length-1].offset=1;
    el.animate(kf,{duration:Math.min(2000,(pts.length-1)*150+250),easing:'linear'});
    const tr=document.createElementNS(svg,'polyline');tr.setAttribute('points',pts.map(p=>p.join(',')).join(' '));tr.setAttribute('fill','none');tr.setAttribute('stroke',CLASSES[k.hero.cls].c);tr.setAttribute('stroke-width','8');tr.setAttribute('stroke-linecap','round');tr.setAttribute('stroke-linejoin','round');tr.style.pointerEvents='none';
    $('#leads').append(tr);tr.animate([{opacity:.55},{opacity:0}],{duration:1500}).onfinish=()=>tr.remove();return}
  el.animate([{transform:`translate(${f[0]}px,${f[1]}px) scale(1)`},{transform:`translate(${(f[0]+to[0])/2}px,${((f[1]+to[1])/2-(hi?130:24))}px) scale(${hi?1.7:1.22})`,offset:.5},{transform:`translate(${to[0]}px,${to[1]}px) scale(1)`}],{duration:hi?Math.min(1500,850+d*1.1):Math.min(950,450+d*.9),easing:'cubic-bezier(.45,0,.2,1)'});
  const tr=document.createElementNS(svg,'line');['x1','y1','x2','y2'].forEach((a,i)=>tr.setAttribute(a,i<2?f[i]:to[i-2]));tr.setAttribute('stroke',CLASSES[k.hero.cls].c);tr.setAttribute('stroke-width','7');tr.setAttribute('stroke-linecap','round');tr.style.pointerEvents='none';
  $('#leads').append(tr);tr.animate([{opacity:.5},{opacity:0}],{duration:1100}).onfinish=()=>tr.remove();
}
const STAR=[-90,-18,54,126,198].map(a=>a*Math.PI/180);   // 5 pontas = 5 heróis (a estrela não é desenhada)
/* centro EXATO da zona da base (entre os 4 quadrados centrais): é onde ficam o cristal e o centro do círculo de heróis */
function starPos(n,i,team){const a=STAR[i%5],ring=1+Math.floor(i/5)*.55,sy=sideOf(team)==='blue'?1:-1,cx=n.bx!==undefined?n.bx:n.x,cy=n.by!==undefined?n.by:n.y;return [cx+Math.cos(a)*112*ring,cy+26+Math.sin(a)*sy*54*ring]}
/* Os monstros ocupam uma vaga do ponto (no alto), como se fossem mais um personagem; os heróis se distribuem nas outras vagas */
function monOff(id){if(!MONS.some(m=>!m.dead&&m.node==id))return null;const n=1+TOK.filter(k=>!k.dead&&k.node==id).length;return n>1?[0,-[0,0,52,58,62,66][Math.min(n,5)]]:[0,0]}
function layout(){
  const g={};TOK.filter(k=>!k.dead).forEach(k=>{(g[k.node]=g[k.node]||[]).push(k)});
  for(const id in g){const arr=g[id],n=NODES[id],m=arr.length;
    if(n.k==='base')arr.forEach(k=>{const ix=TOK.filter(o=>o.team===k.team&&!o.clone).indexOf(k);k.pos=starPos(n,ix<0?arr.indexOf(k):ix,k.team);k.inBase=true});
    else{const hm=monOff(id)?1:0,tot=m+hm,r=tot>1?[0,0,52,58,62,66][Math.min(tot,5)]:0;arr.forEach((k,i)=>{const a=hm?-Math.PI/2+(i+1)/tot*6.283:i/m*6.283+.6;k.pos=[n.x+Math.cos(a)*r,n.y+Math.sin(a)*r];k.inBase=n.bz!==undefined})}}
  {const els=[...document.querySelectorAll('#wld .tok')],yOf=e=>{const k=TOK.find(o=>tkey(o)===e.dataset.key);return k?k.pos[1]:0},srt=els.slice().sort((a,b)=>yOf(a)-yOf(b));   // quem está mais abaixo aparece na frente
    if(els.length&&srt.some((e,i)=>e!==els[i])){const par=els[0].parentNode;srt.forEach(e=>par.appendChild(e));const sb=$('#shopbtn');if(sb)sb.parentNode.appendChild(sb)}}
  let L=$('#leads');if(!L){L=document.createElementNS('http://www.w3.org/2000/svg','g');L.id='leads';$('#wld').insertBefore(L,$('#wld .tok'))}
  TOK.forEach(k=>{const key=tkey(k),el=document.querySelector(`.tok[data-key="${key}"]`);if(el){el.classList.toggle('inb',NODES[k.node].k==='base');glide(el,k)}
    let ln=L.querySelector(`[data-k="${key}"]`);if(!ln){ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('data-k',key);ln.setAttribute('class','ld');ln.setAttribute('stroke',CLASSES[k.hero.cls].c);L.append(ln)}
    const n=NODES[k.node];ln.style.opacity=0;clearTimeout(ln._t);
    if(g[k.node]&&g[k.node].length>1&&n.k!=='base'&&(k.team===ME||visTok(k)))ln._t=setTimeout(()=>{ln.setAttribute('x1',n.x);ln.setAttribute('y1',n.y);ln.setAttribute('x2',k.pos[0]);ln.setAttribute('y2',k.pos[1]);ln.style.opacity=.85},800)});
}
/* ---- movimentação por quadrados ----
   moveSet(k): quadrados alcançáveis a partir do herói em até rng(k) passos (8 direções, cada passo = 1 quadrado); torres de pé e o fosso bloqueiam.
   dist = passos até cada quadrado, prev = de onde veio (para montar o caminho). */
function moveSet(k,max){const a0=k.plan&&k.plan.atk,dc=a0&&a0.jump&&decoyOf(k),o0=dc?dc.node:k.node;   /* com o salto do Confusion planejado, o movimento parte do quadrado da cópia */
  const M=max===undefined?rng(k):max,dist={[o0]:0},prev={},q=[o0];
  while(q.length){const u=q.shift();if(dist[u]>=M)continue;ADJ[u].forEach(v=>{if(dist[v]===undefined&&!isBlk(v)&&!arenaNo(v,k)){dist[v]=dist[u]+1;prev[v]=u;q.push(v)}})}return{dist,prev}}
const pathTo=(ms,to)=>{const p=[to];while(ms.prev[p[0]]!==undefined)p.unshift(ms.prev[p[0]]);return p};
const snapDest=id=>id;   // a base é andável: o herói fica no quadrado escolhido   // qualquer quadrado da zona da base vira o centro da base
const cellW=()=>CW,cellH=()=>CH;
const cellSvg=(id,cls,extra)=>{const n=NODES[id],w=cellW(),h=cellH();return `<rect class="cg ${cls}" x="${n.x-w/2+1}" y="${n.y-h/2+1}" width="${w-2}" height="${h-2}" rx="4"${extra||''}/>`};
function cellAt(wx,wy){let c=Math.round((wx-GX0)/CW),r=Math.round(FR-1-(wy-GY0)/CH);if(SIDE==='red'){c=FC-1-c;r=FR-1-r}
  if(c<0||r<0||c>=FC||r>=FR)return null;const id=CELL[r*FC+c];return id===null||id===undefined?null:id}
let NAVMV=null,HOVID=null;
function updateNav(){
  const nav=$('#nav');if(!nav)return;
  const k=selTok();NAVMV=null;let s='';
  if(tgt&&tgt.mode==='zone'){const Z=tgt.sk.zone,n0=NODES[tgt.k.node];if(Z.shape==='burst'){const d=bfs(tgt.k.node,Z.range||3);s=Object.keys(d).map(Number).filter(id=>d[id]>0).map(id=>cellSvg(id,'go',` style="animation-delay:${d[id]*25}ms"`)).join('')}
    else s=DIRS8.map(([dr,dc])=>{const f=Z.from===undefined?1:Z.from,r=n0.r+dr*f,c=n0.c+dc*f;return(r<0||c<0||r>=FR||c>=FC||CELL[r*FC+c]===null)?'':cellSvg(CELL[r*FC+c],'go')}).join('');s+=cellSvg(tgt.k.node,'me')}
  else if(tgt&&tgt.mode==='node'){s=tgt.opts.map(id=>cellSvg(id,'go',` style="animation-delay:${cheb(tgt.k.node,id)*25}ms"`)).join('')+cellSvg(tgt.k.node,'me')}
  else if(k&&!k.dead&&!moveBlock(k)&&!tgt){const ms=NAVMV=moveSet(k),M=rng(k),n0=NODES[(k.plan.atk&&k.plan.atk.jump&&decoyOf(k)||k).node];
    for(let r=Math.max(0,n0.r-M);r<=Math.min(FR-1,n0.r+M);r++)for(let c=Math.max(0,n0.c-M);c<=Math.min(FC-1,n0.c+M);c++){const id=CELL[r*FC+c],d=ms.dist[id];
      if(id===k.node)continue;
      if(d===undefined){if(isBlk(id)||NODES[id].k!=='basez')s+=cellSvg(id,'no',` style="animation-delay:${Math.max(Math.abs(c-n0.c),Math.abs(r-n0.r))*25}ms"`)}
      else s+=cellSvg(id,TOK.some(o=>o.team===ME&&o!==k&&!o.dead&&!o.clone&&o.node===id)?'go al':'go',` style="animation-delay:${d*28}ms"`)}
    s+=cellSvg(k.node,'me')}
  else if(k&&!k.dead){s=cellSvg(k.node,'me')}
  nav.innerHTML=s;HOVID=null;const hv=$('#hov');if(hv)hv.innerHTML=''}
const DIRS8=[[-1,0],[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1]];
function showZone(id){const hv=$('#hov');if(!hv||!tgt||tgt.mode!=='zone')return;const k=tgt.k,sk=tgt.sk,aim=id===null?null:(sk.zone.shape==='burst'?id:dirFromCells(k.node,id)),key=aim===null?'n':JSON.stringify(aim);if(HOVID===key)return;HOVID=key;
  if(aim===null||!zoneAimOk(k,sk,aim)){hv.innerHTML='';return}hv.innerHTML=[...zoneCells(k,sk,aim,true)].map(c=>cellSvg(c,'zn')).join('')}
function showHover(id){const hv=$('#hov');if(!hv)return;if(id===HOVID)return;HOVID=id;
  if(id===null||!NAVMV||!(NAVMV.dist[id]>0)){hv.innerHTML='';return}
  const k=selTok(),p=pathTo(NAVMV,id),pts=p.map(i=>`${NODES[i].x},${NODES[i].y}`).join(' '),n=NODES[snapDest(id)===id?id:id];
  hv.innerHTML=`<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="5" stroke-opacity=".85" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 11"/>`+cellSvg(id,'hv')+`<text x="${n.x}" y="${n.y-cellH()/2-6}" text-anchor="middle" font-size="22" font-weight="800" fill="#fff" stroke="#0a2a44" stroke-width="5" paint-order="stroke">${NAVMV.dist[id]}${NODES[id].k==='basez'?' · Base':''}</text>`}
function pickNode(wx,wy,fid){
  const k=selTok();if(!k)return false;
  const id=fid!==undefined?fid:cellAt(wx,wy);if(id===null)return false;
  if(tgt)return false;const ms=NAVMV||(moveBlock(k)?null:moveSet(k));if(!ms||!(ms.dist[id]>0))return false;
  const why=moveBlock(k);if(why){toast(why);return true}
  if(k.plan.mv===id){k.plan.mv=null;toast('Movimento cancelado')}else{k.plan.mv=id;toast(`${HN(k)}: movimento de ${ms.dist[id]} quadrado(s) planejado (vale na resolução)`)}
  renderPlan();renderPreview();updateNav();renderSkills();return true}
function clickNode(id){
  const k=selTok();if(!k)return;
  const ms=moveSet(k);if(ms.dist[id]>0){k.node=snapDest(id);layout();updateNav()}
}
let TOK=[],MATCH=0;

/* MOVIMENTO PROGRESSIVO (MOVE_PROG em data.js): base do cadastro + bônus de nível + bônus de Speed ACIMA do natural do nível (itens, buffs, nature); trava em MOVE_PROG.cap */
const moveOf=k=>{const f=formAt(k.hero,k.level);let b=(f&&f.move)||k.hero.move||moveFromSpeed(stV(k,'spd'));const P=typeof MOVE_PROG!=='undefined'?MOVE_PROG:null;
  if(P&&!k.mon&&k.hero){const nat=lvStat(k.hero,'spd',k.level),ex=(stV(k,'spd')/Math.max(1,nat)-1)*100;b+=(k.level>=P.lvAt?P.lvBonus:0)+(ex>=0?Math.min(P.maxSpd,Math.floor(ex/P.per)):-Math.min(P.maxSpd,Math.floor(-ex/P.per)));b=Math.max(P.min,Math.min(P.cap,b))}return b},rng=k=>{const b=moveOf(k)+(k.boost||(planFeather(k)?REPEL_BONUS:0));return k.urge&&k.urge.until===turnN?Math.max(Math.min(3,b),b-k.urge.n):b},selTok=()=>selId===null?null:TOK.find(o=>o.team===ME&&o.hero.id===selId),tokOf=id=>TOK.find(o=>o.team===ME&&o.hero.id===id);
const cnt=(k,id)=>k.items.filter((x,i)=>x===id&&!(k.pend&&k.pend[i])).length;
const natPct=(k,key)=>{const N=k&&k.nature&&NATURES[k.nature];return N?(N.up===key?NATURE_PCT:N.down===key?-NATURE_PCT:0):0};
const itStats=k=>{const f={},p={};(k.items||[]).forEach((id,i)=>{if(!id||(k.pend&&k.pend[i]))return;const it=ITEMS.find(x=>x.id===id);if(!it||!it.stats)return;for(const a in it.stats.flat||{})f[a]=(f[a]||0)+it.stats.flat[a];for(const a in it.stats.pct||{})p[a]=(p[a]||0)+it.stats.pct[a]});return{f,p}};
/* ===== EV: pontos por nível, distribuídos pelo jogador (permanente) ===== */
const EV_KEYS=['hp','atk','def','spatk','spdef','spd'],EV_N={hp:'HP',atk:'Atk',def:'Def',spatk:'Sp.Atk',spdef:'Sp.Def',spd:'Speed'};
const evBudget=k=>EV_CFG.init+(Math.max(1,k.level)-1)*EV_CFG.perLevel,evUsed=k=>EV_KEYS.reduce((a,x)=>a+((k.ev&&k.ev[x])||0),0),evFree=k=>evBudget(k)-evUsed(k);
const evPct=(k,key)=>{const n=(k.ev&&k.ev[key])||0;return n?Math.round(n*(EV_CFG.w[key]||1)*EV_CFG.pct*100)/100:0};
function evAdd(k,key){if(!k.hero||k.clone||!EV_KEYS.includes(key)||evFree(k)<=0||((k.ev&&k.ev[key])||0)>=EV_CFG.cap)return false;if(!k.ev)k.ev={};k.ev[key]=(k.ev[key]||0)+1;return true}
function evSpend(k,key,n){let ok=0;for(let i=0;i<(n||1);i++){if(!evAdd(k,key))break;ok++;if(ONLINE)INST.push({t:'ev',h:k.hero.id,s:key})}if(ok){refreshAll();updateCards()}return ok}
/* IA: gasta tudo sozinha, por classe (primeiro o atributo principal até o limite, depois o seguinte) */
function aiEv(k){if(ONLINE||k.team===ME||evFree(k)<=0)return;const off=lvStat(k.hero,'atk',XP.maxLevel)>=lvStat(k.hero,'spatk',XP.maxLevel)?'atk':'spatk',pr=k.hero.cls==='dps'?[off,'spd','hp','def','spdef']:k.hero.cls==='support'?['hp','spdef','def','spd',off]:['hp',off,'spd','def','spdef'];
  for(const s of pr){while(evFree(k)>0&&evAdd(k,s)){}if(evFree(k)<=0)break}}
function bon(k){const B=bon0(k),S=itStats(k);for(const a of EV_KEYS){const e=evPct(k,a);if(e)B.pct[a]=(B.pct[a]||0)+e}for(const a in S.f)B.flat[a]=(B.flat[a]||0)+S.f[a];for(const a in S.p)B.pct[a]=(B.pct[a]||0)+S.p[a];return B}
const shP=(k,st)=>k.shell&&k.shell.stat===st&&k.shell.until>=turnN?k.shell.pct:0;
const soakPct=k=>{if(!k||k.mon||k.tower||typeof PUDDLES==='undefined')return 0;const p=PUDDLES.find(p=>p.slow&&p.team!==k.team&&turnN>=p.from&&turnN<=p.to&&p.nodes.has(k.node));return p?-p.slow:0};   /* Waterfall: campo encharcado reduz a Speed dos adversários dentro dele */
const mistyPct=k=>{if(!k||k.mon||k.tower||typeof PUDDLES==='undefined')return 0;const p=PUDDLES.find(p=>p.spd&&p.by===k&&turnN>=p.from&&turnN<=p.to&&p.nodes.has(k.node));return p?p.spd:0};
function bon0(k){const npc=key=>natPct(k,key),n=cnt(k,'pearl'),bp=key=>k.buf&&k.buf[key]&&!k.buf[key].fresh?k.buf[key].pct:0,sv=k.hero.role==='attacker'?3*cnt(k,'wise'):0;
  return{flat:{hp:5*n+100*cnt(k,'heart'),atk:5*n,def:5*n,spatk:5*n,spdef:5*n,spd:5*n},pct:{atk:sv+bp('atk')+(k.immB&&k.immB.until>=turnN?k.immB.atk:0)+npc('atk')+(arenaOwner(k)?arenaOwner(k).atk:0)+(k.kst||0)+(k.mvb&&k.mvb.until===turnN?k.mvb.pct:0),spatk:sv+bp('spatk')+(k.immB&&k.immB.until>=turnN?k.immB.spatk:0)+npc('spatk'),def:bp('def')+npc('def')+shP(k,'def'),spdef:bp('spdef')+npc('spdef')+shP(k,'spdef'),spd:bp('spd')+npc('spd')+mistyPct(k)+soakPct(k)+(k.carb&&k.carb.until===turnN?5:0)},heal:(k.hero.cls==='suporter'?5*cnt(k,'spoon'):0)+(k.hamp===turnN&&k.hero.passiveHealAmp?k.hero.passiveHealAmp.pct:0)}}
const hpMax=k=>{if(k.mon||k.tower)return k.hpMaxV;const B=bon(k);return Math.round((lvStat(k.hero,'hp',k.level)+B.flat.hp)*(1+(B.pct.hp||0)/100)*(k.weak||1))},hpCur=k=>k.mon||k.tower?k.hp:hpMax(k)-k.dmg,manaMax=k=>MANA+(k.level-1)*MANA_CFG.perLevel;
const ICO={hp:'<path d="M12 21s-7.6-4.7-9.7-9.5C.8 8 3 4.4 6.5 4.4c2 0 3.6 1.1 4.5 2.7.9-1.600 2.500-2.700 4.500-2.700 3.500 0 5.700 3.600 4.200 7.100C19.600 16.300 12 21 12 21z"/>',
  atk:'<g transform="rotate(45 12 12)"><path d="M10.800 1.500h2.400l.9 12.500h-4.200z"/><rect x="6.500" y="14" width="11" height="2.200" rx="1"/><rect x="10.800" y="16.200" width="2.400" height="4.600"/><circle cx="12" cy="21.800" r="1.500"/></g>',
  def:'<path d="M12 2.300 4.200 5.200v6c0 4.900 3.300 9 7.800 10.600 4.500-1.600 7.800-5.700 7.800-10.600v-6z"/>',
  spatk:'<path d="M10 2.500l2.400 6.600 6.600 2.400-6.600 2.400L10 20.500l-2.400-6.600L1 11.500l6.600-2.400z"/><path d="M19 1.500l1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1z"/><path d="M19 15.500l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  spdef:'<path fill-rule="evenodd" d="M12 2.300 4.200 5.200v6c0 4.900 3.300 9 7.800 10.600 4.500-1.600 7.800-5.700 7.800-10.600v-6zM12 7.200l1.500 3.300 3.300 1.500-3.300 1.500-1.500 3.300-1.500-3.300-3.300-1.500 3.300-1.500z"/>',
  spd:'<path d="M13.600 1.800 5 13.300h5.800L9.400 22.200l9.600-12.100h-6z"/>'
};

/* v26: atributo = (base + fixos) x (1 + %), com origem de cada bônus */
const BN_N=k=>({pearl:'Pearl',wise:'Wise Glasses',heart:'Heart'});
function statCalc(h,K,key,lv){
  const base=lvStat(h,key,K?K.level:(lv||1));if(!K)return{base,tot:base,up:false,html:''};   // sem herói em campo (tela de seleção): atributos CRUS no nível máximo (20), forma final, sem itens, buffs ou nature
  const B=bon(K),f=B.flat[key]||0,pc=B.pct[key]||0,nm=id=>(ITEMS.find(i=>i.id===id)||{name:id}).name,L=[];
  const np=cnt(K,'pearl'),nh=key==='hp'?cnt(K,'heart'):0,nw=(K.hero.role==='attacker'&&(key==='atk'||key==='spatk'))?cnt(K,'wise'):0;
  const bf=K.buf&&K.buf[key]&&!K.buf[key].fresh?K.buf[key]:null;
  if(np)L.push([`${nm('pearl')}${np>1?' ×'+np:''}`,`+${5*np}`]);
  if(nh)L.push([`${nm('heart')}${nh>1?' ×'+nh:''}`,`+${100*nh}`]);
  if(nw)L.push([`${nm('wise')}${nw>1?' ×'+nw:''}`,`+${3*nw}%`]);
  (K.items||[]).forEach((id,i)=>{if(!id||K.pend[i])return;const it=ITEMS.find(x=>x.id===id);if(!it||!it.stats)return;const fv=(it.stats.flat||{})[key],pv=(it.stats.pct||{})[key];if(fv)L.push([it.name,`+${fv}`]);if(pv)L.push([it.name,`+${pv}%`])});
  if(K.immB&&K.immB.until>=turnN&&K.immB[key])L.push(['Capacete/Pedra ativo',`+${K.immB[key]}%`]);
  if(key==='spd'){const mp=mistyPct(K);if(mp)L.push(['Misty Terrain (dentro do campo)',`+${mp}%`]);const sp=soakPct(K);if(sp)L.push(['Campo encharcado (Waterfall)',`${sp}%`])}
  if(key==='atk'){const ao=arenaOwner(K);if(ao)L.push(['Arena de fogo (Flare Blitz)',`+${ao.atk}%`]);if(K.mvb&&K.mvb.until===turnN)L.push(['Move Boost',`+${K.mvb.pct}%`]);if(K.kst)L.push(['Seismic Toss (permanente)',`+${K.kst}%`])}
  if(bf)L.push([`${bf.pct<0?'Debuff':'Buff'} de golpe (${bf.turns} turno${bf.turns>1?'s':''})`,`${bf.pct>0?'+':'−'}${Math.abs(bf.pct)}%`]);
  {const sp=shP(K,key);if(sp)L.push([`Passiva ${K.hero.passive[0]}`,`+${sp}%`])}
  {const e=evPct(K,key);if(e)L.push([`EV (${K.ev[key]} pts)`,`+${e}%`])}
  const nP=natPct(K,key);if(nP)L.push([`Nature ${NATURES[K.nature].n}`,`${nP>0?'+':'−'}${Math.abs(nP)}%`]);
  const tot=Math.round((base+f)*(1+pc/100));
  let html='';
  if(L.length){html=`<div class="bnh">${STATS.find(s=>s[1]===key)[0]}</div><div class="bnr"><span>Base (nível ${K.level})</span><b>${base}</b></div>`+L.map(x=>`<div class="bnr ${x[1][0]==='−'?'dn':'up'}"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')+`<div class="bnr tt"><span>${f?`(${base} + ${f})`:base}${pc?` × ${(1+pc/100).toFixed(2).replace(/0$/,'')}`:''}</span><b>${tot}</b></div>`}
  return{base,tot,up:L.length>0,html}}
const statVal=(h,K,key,u,lv)=>{const c=statCalc(h,K,key,lv);return c.up?`<span class="${c.tot<c.base?'dn':c.tot>c.base?'up':'eq'}" data-bn="${c.html.replace(/"/g,'&quot;')}">${c.tot}${u||''}</span>`:`${c.tot}${u||''}`};
document.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('[data-bn],[data-tip]'),b=$('#bntip');if(!b)return;if(!t){b.style.display='none';return}
  b.innerHTML=t.dataset.bn||`<div class="bnr"><span>${escA(t.dataset.tip)}</span></div>`;b.style.display='block';const r=t.getBoundingClientRect(),w=b.offsetWidth,hh=b.offsetHeight;
  let x=r.right+10;if(x+w>innerWidth-6)x=r.left-w-10;if(x<6)x=6;let y=Math.min(Math.max(6,r.top-8),innerHeight-hh-6);b.style.left=x+'px';b.style.top=y+'px'});
function statBlock(h,K,lv){const B=K?bon(K):null,xr=(l,v)=>`<div class="xr"><span>${l}</span><b>${v}</b></div>`;
  const val=(key,u)=>statVal(h,K,key,u,lv);
   const evb=key=>K&&K.hero&&!K.clone?`<i class="evn${(K.ev&&K.ev[key])?' on':''}" title="Pontos de EV neste atributo">${(K.ev&&K.ev[key])||0}</i>${K.team===ME&&PH==='action'&&!K.dead&&evFree(K)>0&&((K.ev&&K.ev[key])||0)<EV_CFG.cap?`<button type="button" class="evb" data-ev="${key}" title="+1 ponto de EV (Shift: +5). Permanente">+</button>`:'<span class="evph"></span>'}`:'';
  const c=(key,name,u)=>`<div class="sc${K&&K.hero&&!K.clone?' sce':''}"><span class="si" data-tip="${name}: ${({HP:'pontos de vida',Atk:'ataque físico',Def:'defesa contra golpes físicos','Sp.Atk':'ataque especial','Sp.Def':'defesa contra golpes especiais',Speed:'velocidade: define a ordem das ações e ajuda a andar mais quadrados'})[name]||''}"><svg viewBox="0 0 24 24">${ICO[key]}</svg></span><b>${val(key,u)}</b>${evb(key)}</div>`;
  let s=(K?'':`<div class="lvc"><span>Atributos</span><div class="lvb"><button type="button" data-d="-1"${lv<=1?' disabled':''}>−</button><b>Nível ${lv}</b><button type="button" data-d="1"${lv>=XP.maxLevel?' disabled':''}>+</button></div></div>`)+`<div class="sg"><div>${c('hp','HP')}${c('atk','Atk')}${c('def','Def')}</div><div>${c('spatk','Sp.Atk')}${c('spdef','Sp.Def')}${c('spd','Speed')}</div></div>`;
  if(K){s+=`<div class="xs">${B.heal?xr('Poder de cura',`+${B.heal}%`):''}${arenaOwner(K)?xr('Arena: crítico',`+${arenaOwner(K).crit}%`):''}${K.hero&&!K.clone?xr('Pontos de EV livres',`${evFree(K)} de ${evBudget(K)}`):''}${xr('Nível',`${K.level} · XP ${K.xp}/${K.level>=XP.maxLevel?'máx':xpNeed(K.level)}`)}${xr('Vida atual',`${hpCur(K)}/${hpMax(K)}`)}${xr('Mana (SP)',`${K.mana}/${manaMax(K)}`)}</div>`}
  return s}
function statRows(h,K){
  const B=K?bon(K):null,row=(l,v)=>`<div class="st" style="grid-template-columns:1fr auto"><b style="color:var(--bone)">${l}</b><em>${v}</em></div>`;
  let s=STATS.map(([l,key,m,u])=>row(l,statVal(h,K,key,u))).join('');
  if(K){if(B.heal)s+=row('Poder de cura',`<span class="bn">+${B.heal}%</span>`);if(arenaOwner(K))s+=row('Arena: crítico',`<span class="bn">+${arenaOwner(K).crit}%</span>`);s+=row('Nível',`${K.level} · XP ${K.xp}/${K.level>=XP.maxLevel?'máx':xpNeed(K.level)}`)+row('Vida atual',`${hpCur(K)}/${hpMax(K)}`)+row('Mana',`${K.mana}/${manaMax(K)}`)}
  return s}
let toastT;function toast(m){if(PH==='resolve'){if(ACTOR&&ACTOR.team===OPP&&!visTok(ACTOR))return;log(m);return}const e=$('#toast');e.innerHTML=m;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',2600)}
const updCoin=()=>{const c=$('#myCoin');if(c)c.innerHTML=coinHtml(coins.me)};
function showItip(it,el){const e=$('#itip');e.innerHTML=`${it.img?`<img src="${it.img}" alt="" style="float:right;width:46px;height:46px;object-fit:contain;margin:0 0 4px 8px">`:''}<b>${it.name}</b><p>${it.desc}</p><small>${it.use?'Usável':'Passivo'} · ${it.craft?`vinculado · venda ${sellOf(it)} gold`:it.price+' gold'}</small>`;e.style.display='block';const r=el.getBoundingClientRect();let x=r.right+10;if(x+e.offsetWidth>innerWidth-8)x=r.left-e.offsetWidth-10;e.style.left=x+'px';e.style.top=Math.max(8,Math.min(r.top,innerHeight-e.offsetHeight-8))+'px'}
const hideItip=()=>{$('#itip').style.display='none'};
let shopOpen=false;
const shopOK=()=>{const k=selTok();return !!k&&!k.dead};   /* loja em qualquer lugar; só os itens INICIAIS exigem estar na base (ver buy) */
let shopCat='initial';
function renderShop(){const k=selTok(),p=$('#shop');if(!shopOpen||!k||k.dead){p.style.display='none';return}
  p.style.display='flex';const its=ITEMS.filter(i=>i.cat===shopCat&&!i.craft),rcs=shopCat==='power'?[...RECIPES].map((r,i)=>[r,i]).sort((a,b)=>shopTierRank(a[0].result)-shopTierRank(b[0].result)||a[1]-b[1]).map(x=>x[0]):[];
  p.innerHTML=`<div class="sh"><span>Loja · ${HN(k)}</span><button id="shx" aria-label="Fechar">×</button></div><div class="sg"><span class="coin">${coinHtml(coins.me)}</span><small>${k.items.filter(Boolean).length}/6 itens</small>${inBz(k)?'':'<small style="display:block;color:#e0b84a">Fora da base: só Power Itens</small>'}</div><div class="tabs">${ITEM_CATS.map(c=>`<button class="tab${c.id===shopCat?' on':''}" data-c="${c.id}">${c.name}</button>`).join('')}</div><div class="sl"><div class="ig">${its.length?its.map(it=>`<div class="sq${coins.me<it.price||(it.cat==='initial'&&!inBz(k))?' off':''}" data-id="${it.id}">${it.img?`<img src="${it.img}" alt="${it.name}">`:`<b>${it.ab}</b>`}</div>`).join(''):(rcs.length?'':'<div class="empty">Em breve: itens mais fortes e mais caros.</div>')}${rcs.map(r=>{const rs=ITEMS.find(x=>x.id===r.result),im=(rs&&rs.img)||r.img;return `<div class="sq rcp${coins.me<r.price||bagHas(r.id)?' off':''}" data-rid="${r.id}">${im?`<img src="${im}" alt="${r.name}">`:`<b>${(rs&&rs.ab)||r.ab}</b>`}<i class="rtag">R</i></div>`}).join('')}</div></div>`;
  $('#shx').onclick=closeShop;p.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{shopCat=b.dataset.c;renderShop()});
  p.querySelectorAll('.sq[data-rid]').forEach(r=>{const rc=RECIPES.find(x=>x.id===r.dataset.rid);r.onclick=()=>buyRecipe(rc);r.onmouseenter=()=>showRtip(rc,r);r.onmouseleave=hideItip});
  p.querySelectorAll('.sq[data-id]').forEach(r=>{const it=ITEMS.find(x=>x.id===r.dataset.id);r.onclick=()=>buy(it);r.onmouseenter=()=>showItip(it,r);r.onmouseleave=hideItip})}
const openShop=()=>{shopOpen=true;shopCat='initial';renderShop()},closeShop=()=>{shopOpen=false;renderShop();hideItip()};
function updateShop(){const b=$('#shopbtn');if(b)b.classList.toggle('on',shopOK());if(!shopOK())closeShop();else renderShop()}
function renderSlots(){TOK.filter(o=>o.team===ME&&!o.clone).forEach(k=>{const c=document.querySelector(`#tray .card[data-id="${k.hero.id}"]`);if(!c)return;
  c.querySelectorAll('.items div').forEach((d,i)=>{const it=k.items[i]&&ITEMS.find(x=>x.id===k.items[i]);d.className=it?'has'+(it.img?' im':'')+(k.pend[i]?' pend':'')+(k.plan.items.some(p=>p.i===i)?' plan':''):'';d.style.setProperty('--ic',it?it.col:'');const cdn=it&&it.use&&k.itemCd&&k.itemCd[it.id]>turnN?k.itemCd[it.id]-turnN:0;d.classList.toggle('cdw',cdn>0);d.title=cdn?`${it.name}: em recarga, volta em ${cdn} turno(s)`:'';d.innerHTML=it?(it.img?`<img src="${it.img}" alt="">`:it.ab)+(cdn?`<b class="cdn">${cdn}</b>`:''):i+1})})}
function buy(it){const k=selTok();if(PH!=='action')return toast('Aguarde a fase de ação');if(!k)return toast('Selecione um herói');if(it.cat==='initial'&&!inBz(k))return toast('Itens iniciais só podem ser comprados na base');
  if(coins.me<it.price)return toast('Gold insuficiente');const i=k.items.indexOf(null);if(i<0)return toast('Mochila cheia (${ITEM_SLOTS}/${ITEM_SLOTS}): use ou descarte um item');
  coins.me-=it.price;k.items[i]=it.id;k.pend[i]=true;updCoin();renderSlots();renderShop();renderPreview();toast(`${HN(k)}: compra de ${it.name} reservada (vale na resolução)`)}
const sellOf=it=>it.sell!==undefined?it.sell:Math.floor(it.price/2);
function execDrop(k,i){const it=ITEMS.find(x=>x.id===k.items[i]);k.items[i]=null;k.dmg=Math.min(k.dmg,hpMax(k)-1);let m=`${HN(k)} descartou ${it.name}`;if(inBz(k)){const r=sellOf(it);coins[k.team===ME?'me':'ai']+=r;if(k.team===ME)updCoin();m+=` e recebeu +${r} de gold`}renderSlots();renderShop();toast(m)}
function healTok(k,a){const m=Math.round(a*(1+bon(k).heal/100)),b=hpCur(k);k.dmg=Math.max(0,k.dmg-m);const gn=hpCur(k)-b;if(gn>0){fx(k,'+'+gn,'#5fe08a');if(EV)EV.heal.push({t:k,a:gn})}return gn}   // toda cura mostra o valor em verde
const LANE_N=['Top','Mid','Bot'],laneLbl=li=>LANE_N[SIDE==='red'?2-li:li];   // o lado vermelho vê o mapa girado: Top/Bot seguem o que aparece na TELA
/* Teleport: última torre VIVA da lane escolhida (T3, senão T2, senão T1) e um quadrado livre ao lado dela, o mais perto da base */
function tpDest(team,li){const tw=TOWERS.filter(o=>o.team===team&&o.lane===li&&!o.dead).sort((a,b)=>b.tier-a.tier)[0];if(!tw)return null;
  const bn=NODES[BASE[team]],cand=[...ADJ[tw.node]].filter(n=>openK(n)&&!MONS.some(m=>!m.dead&&m.node===n)).sort((a,b)=>Math.hypot(NODES[a].x-bn.x,NODES[a].y-bn.y)-Math.hypot(NODES[b].x-bn.x,NODES[b].y-bn.y));
  return cand.length?{tw,node:cand[0]}:null}
/* mensagem de efeito de item: aparece no aviso E no log da partida */
let OPPQ=false;const itemMsg=m=>{if(OPPQ)return;toast(m);log(m.replace(/<[^>]+>/g,''),'w')};
function execUse(k,i,q){const id=k.items[i],n=HN(k),it0=ITEMS.find(x=>x.id===id);let ok=true;
  if(id==='teleport'){const li=q&&q.lane!==undefined?q.lane:1,d=tpDest(k.team,li);
    if(!d){ok=false;itemMsg(`${n}: Teleport falhou (a lane ${laneLbl(li)} não tem torre sua em pé)`)}
    else{k.node=d.node;k.inBase=false;k.boost=0;k.arrived=turnN;k.path=null;layout();enterNode(k);updateNav();updateShop();renderFog();refreshAll();itemMsg(`${n} teleportou para a T${d.tw.tier+1} da lane ${laneLbl(li)}`)}}
  else
  if(id==='antidote'){if(!k.st.poison){ok=false;itemMsg(`${n} não está envenenado`)}else{delete k.st.poison;fx(k,'Curado! ✚','#9be08a');refreshTok(k);itemMsg(`${n} usou Antidote e curou o veneno`)}}
  else if(id==='awakening'){if(!k.st.sleep){ok=false;itemMsg(`${n} não está dormindo`)}else{delete k.st.sleep;fx(k,'Acordou! ⏰','#ffe566');refreshTok(k);itemMsg(`${n} usou Awakening e acordou`)}}
  else if(id==='amulet_coin'){const m=MONS.find(x=>x.id===(q&&q.mon)&&!x.dead&&x.node===k.node);
    if(!m){ok=false;itemMsg(`${n}: Amulet Coin sem alvo (nenhum monstro desse quadrado)`)}
    else{const G=(ITEMS.find(x=>x.id==='amulet_coin')||{}).gold||100;m.dead=true;m.gone=true;MONS=MONS.filter(x=>!x.dead);coins[k.team===ME?'me':'ai']+=G;sc(k).g+=G;fx(k,`+${G} 🪙`,'#ffd84a');{const gp=TOK.filter(o=>o.team===k.team&&!o.dead&&!o.clone&&o.node===k.node);if(!gp.includes(k))gp.push(k);const sx=Math.max(1,Math.floor(m.xp/gp.length));gp.forEach(o=>grantXp(o,sx))}   /* Amulet Coin: também dá a XP do monstro, como se tivesse sido derrotado */

      if(k.team===ME){updCoin();renderShop()}renderMons();refreshAll();itemMsg(`${n} sacrificou ${m.name} #${m.no} com o Amulet Coin: +${G} gold e a XP dele (sem drops)`)}}
  else if(id==='peaceful_mint'){   /* sem restrição de HP/cura cheia: gasta o custo, cura TODOS os aliados no raio (inclusive o usuário) e entra em recarga */
    const d=bfs(k.node,RG(it0.range)),al=TOK.filter(o=>o.team===k.team&&!o.dead&&!o.clone&&o.hero&&!o.mon&&!o.tower&&d[o.node]!==undefined);
    k.dmg=Math.min((k.dmg||0)+it0.cost,hpMax(k)-1);fx(k,`-${it0.cost}`,'#ff5a4a');
    const cur=al.map(o=>`${HN(o)} +${healTok(o,Math.max(1,Math.round(hpMax(o)*it0.healPct/100)))}`);refreshTok(k);itemMsg(`${n} usou Peaceful Mint (-${it0.cost} HP): ${cur.join(', ')}`)}
  else if(id==='rocky_helmet'||id==='kings_rock'){const im=it0.imm;k.imm={t:im.type,until:turnN+im.turns-1,by:id};k.immB={atk:im.atk||0,spatk:im.spatk||0,until:turnN+im.turns-1};fx(k,im.type==='special'?'Imune a especial 🛡️':'Imune a físico 🛡️','#ffd84a');refreshTok(k);refreshAll();itemMsg(`${n} usou ${it0.name}: imune a skills ${im.type==='special'?'especiais (Sp.Atk)':'físicas (Atk)'} por ${im.turns} turnos e +30% de ${im.type==='special'?'Atk':'Sp.Atk'}`)}
  else if(id==='exp_share'){const d=bfs(k.node,RG(2)),al=TOK.filter(o=>o.team===k.team&&!o.dead&&!o.clone&&o!==k&&d[o.node]!==undefined&&o.level<XP.maxLevel);let m=`${n} usou Exp. Share`;
    if(!al.length)m+=' (nenhum aliado ao alcance de 2 quadrados)';else{m+=': ';m+=al.map(o=>{const x=Math.max(1,Math.round((xpNeed(o.level)-o.xp)*.25));grantXp(o,x);return `${HN(o)} +${x} XP`}).join(', ')}itemMsg(m)}
  else
  if(id==='repel'){k.boost=REPEL_BONUS;updateNav();itemMsg(`${n}: o próximo movimento anda +${REPEL_BONUS} quadrados`)}
  else if(id==='potion'){const g=healTok(k,50);itemMsg(`${n} curou ${g} de vida (${hpCur(k)}/${hpMax(k)})`)}
  else if(id==='ether'){const b=k.mana;k.mana=Math.min(manaMax(k),k.mana+20);itemMsg(`${n} recuperou ${k.mana-b} de mana (${k.mana}/${manaMax(k)})`)}
  else if(id==='erope'){k.node=BASE[k.team];k.boost=0;layout();healBase(k,true);updateNav();updateShop();renderFog();itemMsg(`${n} voltou para a base (vida, mana e status restaurados)`)}
  else if(id==='honey'){const d=bfs(k.node,RG(2)),o=TOK.find(x=>x.hero&&!x.clone&&!x.mon&&!x.tower&&String(x.hero.id)===String(q&&q.tgt)&&x.team===k.team&&!x.dead&&x!==k&&d[x.node]!==undefined);if(!o){ok=false;itemMsg(`${n}: Honey sem aliado selecionado ao alcance (2 quadrados)`)}else itemMsg(`${n} curou ${HN(o)} em ${healTok(o,30)}`)}   /* Honey: só o aliado escolhido, não cura mais o usuário */
  else if(id==='carbos'){k.carb={until:turnN+1};fx(k,'Carbos: Speed +5%','#ffb36a');itemMsg(`${n} usou Carbos: +5% de Speed no próximo turno`)}
  else if(id==='ppads'){const d=bfs(k.node,RG(3)),en=MONS.filter(o=>!o.dead&&!o.boss&&!o.mini&&d[o.node]!==undefined).sort((a,b)=>d[a.node]-d[b.node])[0];   /* só monstros de spawn do mapa: nem heróis, nem boss, nem mini boss */
    if(!en){ok=false;itemMsg('Nenhum monstro de spawn do mapa por perto para marcar (não vale em adversários, boss ou mini boss)')}else{en.marked=turnN;itemMsg(`${en.name} #${en.no} marcado: recebe +10% de dano neste turno`)}}
  else if(id==='ring_target'){const o=TOK.find(x=>x.hero&&!x.clone&&!x.mon&&!x.tower&&String(x.hero.id)===String(q&&q.tgt)&&x.team!==k.team&&!x.dead),d=bfs(k.node,RG((it0&&it0.range)||3));
    if(!o||d[o.node]===undefined){ok=false;itemMsg(`${n}: Ring Target sem alvo (adversário fora do alcance de ${(it0&&it0.range)||3} quadrados)`)}else{k.ring={turn:turnN,t:o};fx(o,'🎯','#c9a0ff');if(k.team===ME||visTok(o))log(`${HN(k)} marcou ${HN(o)} com o Ring Target: as skills de Atk dele ignoram a resistência neste turno`,'w');itemMsg(`${n} marcou ${HN(o)} com o Ring Target`)}}
  else if(it0&&(it0.heal||it0.mana)){let m=n;if(it0.heal){const g=healTok(k,it0.heal);m+=` curou ${g} (${hpCur(k)}/${hpMax(k)})`}if(it0.mana){const b=k.mana;k.mana=Math.min(manaMax(k),k.mana+it0.mana);m+=` recuperou ${k.mana-b} de mana`}itemMsg(m)}
  if(ok&&it0&&it0.cd){k.itemCd=k.itemCd||{};k.itemCd[id]=turnN+it0.cd;renderSlots();updateCards();return}
  if(ok){k.items[i]=null;renderSlots();renderShop()}}
function markTok(en){en.marked=true;setTimeout(()=>{en.marked=false},15000);const el=document.querySelector(`.tok[data-key="${tkey(en)}"]`);if(!el||el.querySelector('.mkr'))return;
  const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('class','mkr');c.setAttribute('r','48');c.setAttribute('fill','none');c.setAttribute('stroke','#ff5a4a');c.setAttribute('stroke-width','4');c.setAttribute('stroke-dasharray','10 8');el.append(c);setTimeout(()=>c.remove(),15000)}
function slotClick(k,i,el){hideMenu();hideItip();const id=k.items[i];if(!id)return;if(PH!=='action')return toast('Aguarde a fase de ação');if(frozen(k))return toast('Congelado: não pode usar itens');
  const it=ITEMS.find(x=>x.id===id),m=$('#imenu'),r=el.getBoundingClientRect(),pl=k.plan.items.find(p=>p.i===i);let h;
  if(k.pend[i])h=(pl?'<button data-a="x">Cancelar plano</button>':(it.use?((k.itemCd&&k.itemCd[id]>turnN)?`<button disabled>Recarga: ${k.itemCd[id]-turnN} turno(s)</button>`:'<button data-a="u">Usar</button>'):''))+(pl?'':`<button data-a="c">Cancelar compra (+${it.price})</button>`);   /* item recém-comprado já pode ser usado nesta mesma Action Phase */
  else if(pl)h='<button data-a="x">Cancelar plano</button>';
  else h=(it.use?((k.itemCd&&k.itemCd[id]>turnN)?`<button disabled>Recarga: ${k.itemCd[id]-turnN} turno(s)</button>`:'<button data-a="u">Usar</button>'):'')+`<button data-a="d">Descartar${inBz(k)?` (+${sellOf(it)})`:''}</button>`;
  m.innerHTML=h;m.style.display='flex';m.style.left=Math.min(r.right+6,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-6)+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();const a=b.dataset.a;
    if(a==='c'){k.items[i]=null;k.pend[i]=false;k.plan.items=k.plan.items.filter(p=>p.i!==i);coins.me+=it.price;updCoin();renderSlots();renderShop();renderPreview();toast('Compra cancelada (valor devolvido)')}
    else if(a==='x'){k.plan.items=k.plan.items.filter(p=>p.i!==i);renderSlots();renderPreview();updateNav()}
    else if(a==='u'&&k.pend[i]&&['awakening','antidote','amulet_coin','big_pearl','eject_button','rule_book','rocky_helmet','kings_rock','peaceful_mint'].includes(id)){k.pend[i]=false;b.click()}
    else if(a==='u'&&id==='teleport')teleMenu(k,i,r);
    else if(a==='u'&&id==='eject_button')ejectStart(k,i);
    else if(a==='u'&&id==='big_pearl')pearlMenu(k,i,r);
    else if(a==='u'&&id==='rule_book')pearlMenu(k,i,r,'rule_book');
    else if(a==='u'&&(id==='awakening'||id==='antidote'||id==='rocky_helmet'||id==='kings_rock'||id==='peaceful_mint')){INST.push({t:'use',h:k.hero.id,i,it:id,q:{}});execUse(k,i,{});updCoin();renderPreview()}
    else if(a==='u'&&id==='amulet_coin')amuletMenu(k,i,r);
    else if(a==='u'&&id==='ring_target')ringMenu(k,i,r);
    else if(a==='u'&&id==='honey')honeyMenu(k,i,r);
    else planItem(k,i,a==='u'?'use':'drop')})}
/* HONEY: escolhe o aliado (a até 2 quadrados, nunca o próprio usuário); cura de 30 resolvida na Resolution Phase */
function honeyMenu(k,i,r){if(PH!=='action')return toast('Aguarde a fase de ação');if(k.dead)return;const d=bfs(k.node,RG(2)),al=TOK.filter(o=>o.team===k.team&&!o.dead&&!o.clone&&o.hero&&!o.mon&&!o.tower&&o!==k&&d[o.node]!==undefined),m=$('#imenu');
  if(!al.length)return toast('Honey: nenhum aliado a até 2 quadrados');
  m.innerHTML=`<small style="color:#f0cf7a;padding:3px 8px;background:#0c1017;border:1px solid var(--brass);border-radius:5px;text-align:center">Honey: curar aliado (+30)</small>`+al.map(o=>`<button data-h="${o.hero.id}">${fname(o)} (${hpCur(o)}/${hpMax(o)})</button>`).join('')+'<button data-h="x">Cancelar</button>';
  m.style.display='flex';m.style.left=Math.min(r.right+6,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-6)+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();if(b.dataset.h!=='x'){planItem(k,i,'use');const q=k.plan.items[k.plan.items.length-1];if(q)q.tgt=b.dataset.h}})}
/* RING TARGET: planejado na Action Phase (escolhe o adversário visível a até 'range' quadrados) e resolvido na Resolution Phase do mesmo turno */
function ringMenu(k,i,r){if(PH!=='action')return toast('Aguarde a fase de ação');if(k.dead)return;if(k.itemCd&&k.itemCd.ring_target>turnN)return toast('Ring Target em recarga');
  const IT=ITEMS.find(x=>x.id==='ring_target'),d=bfs(k.node,RG(IT.range||3)),es=TOK.filter(o=>o.team!==k.team&&!o.dead&&!o.clone&&o.hero&&!o.mon&&!o.tower&&visTok(o)&&d[o.node]!==undefined),m=$('#imenu');
  if(!es.length)return toast(`Nenhum adversário visível a até ${IT.range||3} quadrados`);
  m.innerHTML=`<small style="color:#f0cf7a;padding:3px 8px;background:#0c1017;border:1px solid var(--brass);border-radius:5px;text-align:center">Ring Target: marcar adversário</small>`+es.map(o=>`<button data-h="${o.hero.id}">${fname(o)} (Nv ${o.level})</button>`).join('')+'<button data-h="x">Cancelar</button>';
  m.style.display='flex';m.style.left=Math.min(r.right+6,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-6)+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();if(b.dataset.h!=='x'){planItem(k,i,'use');const q=k.plan.items[k.plan.items.length-1];if(q)q.tgt=b.dataset.h}})}
/* Amulet Coin: usado na Action Phase, na hora, em UM monstro do quadrado onde o herói está (vira gold, sem drops); recarga em turnos (cd em data.js) */
function amuletMenu(k,i,r){if(PH!=='action')return toast('Aguarde a fase de ação');if(k.dead)return;if(k.itemCd&&k.itemCd.amulet_coin>turnN)return toast('Amulet Coin em recarga');
  const ms=MONS.filter(m=>!m.dead&&m.node===k.node);if(!ms.length)return toast('Não há monstros neste quadrado para sacrificar');const G=(ITEMS.find(x=>x.id==='amulet_coin')||{}).gold||100,m=$('#imenu');
  m.innerHTML=`<small style="color:#f0cf7a;padding:3px 8px;background:#0c1017;border:1px solid var(--brass);border-radius:5px;text-align:center">Sacrificar por +${G} gold (sem drops):</small>`+ms.map(x=>`<button data-m="${x.id}">${x.name} #${x.no} (Nv ${x.lvl})</button>`).join('')+'<button data-m="x">Cancelar</button>';
  m.style.display='flex';m.style.left=Math.min(r.right+6,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-6)+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();if(b.dataset.m!=='x'){INST.push({t:'use',h:k.hero.id,i,it:'amulet_coin',q:{mon:+b.dataset.m}});execUse(k,i,{mon:+b.dataset.m});renderPreview()}})}
/* BIG PEARL: na Action Phase, na hora, teleporta o herói para o quadrado EXATO de um aliado (qualquer lugar do mapa). Recarga cd (data.js). Ataques adversários planejados contra ele: transferidos para um monstro do quadrado do atacante, ou cancelados */
function pearlMenu(k,i,r,iid){iid=iid||'big_pearl';const IT=ITEMS.find(x=>x.id===iid);if(PH!=='action')return toast('Aguarde a fase de ação');if(k.dead)return;const why=moveBlock(k);if(why)return toast(why);
  if(k.itemCd&&k.itemCd[iid]>turnN)return toast(IT.name+' em recarga');if(IT.sp&&k.mana<IT.sp)return toast(`Mana insuficiente (${IT.sp} de SP)`);
  const al=TOK.filter(o=>o.team===k.team&&!o.clone&&!o.dead&&o.hero&&o!==k&&o.node!==k.node);if(!al.length)return toast('Nenhum aliado em outro quadrado para teleportar');const m=$('#imenu');
  m.innerHTML=`<small style="color:#f0cf7a;padding:3px 8px;background:#0c1017;border:1px solid var(--brass);border-radius:5px;text-align:center">${IT.name}: teleportar para o aliado</small>`+al.map(o=>`<button data-h="${o.hero.id}">${fname(o)} (Nv ${o.level})</button>`).join('')+'<button data-h="x">Cancelar</button>';
  m.style.display='flex';m.style.left=Math.min(r.right+6,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-6)+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();if(b.dataset.h==='x')return;const t=al.find(o=>String(o.hero.id)===b.dataset.h);if(t)pearlDo(k,t.node,iid)})}
function pearlDo(k,node,iid){iid=iid||'big_pearl';const IT=ITEMS.find(x=>x.id===iid),cdn=turnN+(IT.cd||3),had=k.plan.mv!==null||!!k.plan.atk;pearlApply(k,node,cdn,iid);INST.push({t:'pearl',h:k.hero.id,node,cd:cdn,id:iid});
  layout();renderFog();refreshAll();updateNav();renderSlots();renderPreview();toast(`${HN(k)} usou ${IT.name}${had?' (o movimento/ataque planejado foi cancelado: planeje de novo a partir daqui)':': planeje a ação a partir daqui'}`)}
function pearlApply(k,node,cd,iid){iid=iid||'big_pearl';const IT=ITEMS.find(x=>x.id===iid);if(IT&&IT.sp)k.mana=Math.max(0,k.mana-IT.sp);k.node=node;k.inBase=NODES[node].bz===BZ(k.team);k.path=null;k.itemCd=k.itemCd||{};k.itemCd[iid]=cd;k.pearlT=turnN;k.plan.mv=null;k.plan.atk=null;k.plan.buffs=[]}
/* ataques planejados contra quem usou a Big Pearl neste turno: viram um monstro do quadrado do atacante (o mais antigo) ou são cancelados */
function pearlRedirect(){TOK.forEach(a=>{const p=a.plan,at=p&&p.atk;if(!at||!at.t||!at.t.hero||at.t.pearlT!==turnN||a.team===at.t.team)return;
  const where=p.mv!==null&&p.mv!==undefined?p.mv:a.node,ms=MONS.filter(m=>!m.dead&&m.node===where).sort((x,y)=>x.id-y.id);
  if(ms.length&&(at.sk.target==='enemy'||at.sk.id==='basic')){at.t=ms[0];log(`${HN(a)}: o alvo sumiu (Big Pearl) e o ataque foi transferido para ${ms[0].name} #${ms[0].no}`,'w')}else{p.atk=null;log(`${HN(a)}: o alvo sumiu (Big Pearl) e o ataque foi cancelado`,'w')}})}
function ejectStart(k,i){if(PH!=='action')return toast('Aguarde a fase de ação');if(k.dead)return;const why=moveBlock(k);if(why)return toast(why);
  if(k.itemCd&&k.itemCd.eject_button>turnN)return toast('Eject Button em recarga');
  if(selId!==k.hero.id)select(k.hero.id);
  const ms=moveSet(k,2),opts=Object.keys(ms.dist).map(Number).filter(id=>ms.dist[id]>0&&snapDest(id)!==k.node);if(!opts.length)return toast('Sem quadrados livres ao redor');
  tgt={k,mode:'node',opts,eject:i};updateNav();toast('Eject Button: escolha um quadrado a até 2 de distância (clique fora para cancelar)')}
function ejectDo(k,i,dest){const mv=k.plan.mv!==null;k.node=snapDest(dest);INST.push({t:'eject',h:k.hero.id,node:k.node,cd:turnN+2});k.itemCd=k.itemCd||{};k.itemCd.eject_button=turnN+2;if(mv)k.plan.mv=null;tgt=null;
  layout();renderFog();refreshAll();updateNav();renderSlots();toast(`${HN(k)} usou Eject Button${mv?' (o movimento planejado foi cancelado: planeje de novo a partir daqui)':': agora planeje o movimento normal a partir daqui'}`)}
function teleMenu(k,i,r){const m=$('#imenu');m.innerHTML='<small style="color:#f0cf7a;padding:3px 8px;background:#0c1017;border:1px solid var(--brass);border-radius:5px;text-align:center">Teleport para a última torre da lane:</small>'+[0,1,2].map(sc=>{const li=SIDE==='red'?2-sc:sc,nm=LANE_N[sc],d=tpDest(k.team,li);return `<button data-l="${li}"${d?'':' disabled'}>${nm}${d?` (T${d.tw.tier+1})`:' (sem torre)'}</button>`}).join('')+'<button data-l="x">Cancelar</button>';
  m.style.display='flex';m.style.left=Math.min(r.right+6,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-6)+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();if(b.dataset.l!=='x')planItem(k,i,'use',+b.dataset.l)})}
const hideMenu=()=>{$('#imenu').style.display='none'};
addEventListener('pointerdown',e=>{if(!e.target.closest('#imenu')&&!e.target.closest('.items'))hideMenu()});
const NSV='http://www.w3.org/2000/svg';let tgt=null,turnN=1;
/* skillOf(x,slot): x = token em partida (devolve o golpe ESCOLHIDO, ou null se ainda não escolheu) ou herói (draft: devolve a 1ª opção) */
const rbOf=x=>{const q=x.pick&&x.pick.rb;return Array.isArray(q)&&q.length===2&&x.hero&&x.hero.skills?q:null};   /* REBUILD (nível máx.): [ {s:'s1'|'s2'|'l15',j}, {…} ] = as duas skills finais, a 1ª na Skill 1 e a 2ª na Skill 2 */
const l15Of=x=>{const q=x.pick&&x.pick.l15;return q&&q!=='x'&&x.hero.skills.l15?q:null};   // escolha do nível 15 do token: {j:opção, s:'s1'|'s2'} ou null
const skillOf=(x,s)=>{const r=skillOf0(x,s);if(r&&s==='ult')r.isUlt=true;return r};   // ULTIMATES: só atingem heróis adversários (nunca monstros, torres ou boss) e NUNCA erram
const skillOf0=(x,s)=>{if(s==='basic')return SKILL_BASIC;if(x.mimic&&x.mimic.copy&&x.mimic.copy.turn===turnN&&s===x.mimic.slot)return x.mimic.copy.sk;const h=x.hero||x,o=h.skills&&h.skills[s];if(x.hero&&(s==='s1'||s==='s2')){const rb=rbOf(x);if(rb){const q=rb[s==='s1'?0:1],arr=h.skills[q.s];if(arr&&arr[q.j])return arr[q.j]}const q=l15Of(x);if(q&&q.s===s&&h.skills.l15[q.j])return h.skills.l15[q.j]}if(!o)return null;if(!x.hero||o.length===1)return o[0];const p=x.pick&&x.pick[s];return p==null?null:o[p]};
const decoyOf=k=>TOK.find(o=>o.decoy&&o.owner===k&&!o.dead);   // cópia ativa do Confusion (Metagross)
const cdSet=sk=>sk.cd?sk.cd+1:0;   // o turno em que a skill é usada não conta: 1 de recarga = bloqueada no próximo turno
const TARGET_ICON='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><circle cx="32" cy="32" r="21"/><circle cx="32" cy="32" r="7" fill="#fff"/><path d="M32 4v12M32 48v12M4 32h12M48 32h12"/></g></svg>');   // ataque básico = alvo
const SKICON={};   // id da skill -> imagem (arquivos skills/<id>.png, registrados em SKILL_IMAGES no sprites.js)
const SKSCALE={};   // id da skill -> escala da imagem no botão (SKILL_IMAGES em sprites.js)
const skScale=(sk,s)=>s==='basic'?(SKSCALE.basic||1):(sk&&SKSCALE[sk.id])||1;
const skImg=(sk,s)=>s==='basic'?TARGET_ICON:null;   // só o ataque básico tem ícone; golpes usam o nome sobre a cor do tipo
const typeCol=sk=>sk&&sk.type&&TYPES[sk.type]?TYPES[sk.type].c:null;
const btnCol=(h,s,sk)=>typeCol(sk)||(s==='ult'?BTN_COLOR.ult:BTN_COLOR.skill);   // botão = cor do TIPO do golpe (TYPES em data.js); sem tipo usa BTN_COLOR   // mesma cor para todas as criaturas (BTN_COLOR em data.js)
const skStub={name:'Em breve',cd:0,desc:'Esta habilidade ainda não foi criada para este herói.'};
/* imagem do FX da skill no botão: parada (1º quadro) e animada ao passar o mouse (só na seleção; na batalha fica parada) */
const BLANKPX='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',STILL={};
const fxSrc=sk=>{const f=sk&&sk.fx&&(FX.attack[sk.fx]||FX.self[sk.fx]);return f?f.src:null};
/* miniatura ANIMADA da skill ao lado do nome (provisório, para conferir quais animações já funcionam) */
const fxThumb=sk=>{const s=fxSrc(sk);return s?`<img class="fxth" src="${s}" alt="">`:''};
const fxImg=(sk,anim)=>{const s=fxSrc(sk);return s?`<img class="fxi" data-fx="${s}"${anim?' data-anim="1"':''} src="${BLANKPX}" alt="">`:''};
function fxStill(src){return STILL[src]||(STILL[src]=new Promise(r=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);r(c.toDataURL())}catch(e){r(src)}};im.onerror=()=>r(null);im.src=src}))}
function fxHook(root){root.querySelectorAll('img.fxi[data-fx]').forEach(img=>{const src=img.dataset.fx;fxStill(src).then(u=>{if(u&&img.isConnected)img.src=u});if(!img.dataset.anim)return;const par=img.closest('.skr');if(!par)return;par.addEventListener('mouseenter',()=>{img.src=BLANKPX;requestAnimationFrame(()=>{img.src=src})});par.addEventListener('mouseleave',()=>{fxStill(src).then(u=>{if(u)img.src=u})})})}
function skRow(h,K){const lv=K?K.level:1,cell=(sk,s,o,two)=>{const un=s==='l15'?SKILL_L15:SKILL_UNLOCK[s]||1,locked=!!K&&lv<un,cdv=K&&K.cd[s]>0,im=sk&&skImg(sk,s);return `<div class="skr ${!sk?'lock basic':s==='basic'?'basic':s==='ult'?'ult':'atk'}${locked?' lv':''}${two?' two':''}" data-s="${s}" data-o="${o}" style="--bc:${btnCol(h,s,sk)}"><span class="sn">${s==='basic'?'Ataque':sk&&!locked?sk.name:'Em breve'}</span><span class="sf">${im?`<img class="sico" src="${im}" style="--is:${skScale(sk,s)}" alt="">`:locked?'':fxImg(sk,true)}</span>${cdv?`<i>${K.cd[s]}</i>`:''}</div>`};
  return `<div class="skrow">`+SLOTS.map(([s])=>{if(K||s==='basic')return cell(skillOf(K||h,s),s,0);const o=h.skills[s]||[];const bd=n=>`<div class="l15b">Nv ${n}</div>`,wrap=(inner,n)=>`<div class="skg">${inner}${bd(n)}</div>`,un=SKILL_UNLOCK[s]||1;const lx=(s==='ult'&&!K&&h.skills&&h.skills.l15)?wrap(`<div class="skpair l15p">${cell(h.skills.l15[0],'l15',0,true)}${cell(h.skills.l15[1]||null,'l15',1,true)}</div>`,SKILL_L15):'';return wrap(o.length>1?`<div class="skpair">${o.map((sk,j)=>cell(sk,s,j,true)).join('')}</div>`:cell(o[0]||null,s,0),un)+lx}).join('')+`<div class="skr pas" data-s="pas"><b>${h.passive[0]}</b><small>Passive Skill</small></div>`+`</div>`}
const planCost=(k,skipAtk,skipBuff)=>(skipAtk||!k.plan.atk?0:(k.plan.atk.jump?0:(k.plan.atk.sk.mana||0)))+k.plan.buffs.filter(s=>s!==skipBuff).reduce((a,s)=>a+((skillOf(k,s)||{}).mana||0),0);
const skRange=(h,sk)=>sk.range!==undefined?sk.range:0;   // ataque básico = sempre adjacente (1 quadrado); cada golpe define o próprio alcance com sq
/* ALCANCE EM QUADRADOS (distância em 8 direções): sq:N no golpe = N quadrados; sq:'move' = o mesmo alcance da movimentação da criatura; sem sq = converte o 'range' antigo (em pontos) */
const skSq=(k,sk)=>(sk.sq==='move'?rng(k):sk.sq!==undefined?sk.sq:RG(skRange(k.hero,sk)))+(sk.elevRange&&elevOf(k)>0?sk.elevRange:0);   // elevRange: bônus de alcance (quadrados) para quem usa o golpe no alto
const TGT_N={enemy:'Inimigo',ally:'Aliado',self:'Si mesmo',area:'Área ao redor',clone:'Si mesmo (clone)',decoy:'Quadrado à escolha (cópia) / salto na cópia',jumpbomb:'Ponto atual + salto',dash:'Aliado (corre até ele)',grab:'Inimigo (agarra e arremessa)',zone:'Área (você escolhe onde)'},BUF_N={def:'Def',spdef:'Sp.Def',atk:'Atk',spatk:'Sp.Atk',spd:'Speed'};
function skTipHtml(sk,s,h,K){const row=(l,v,c)=>`<div class="r">${l}: <b${c?` class="${c}"`:''}>${v}</b></div>`;
  const rg=h&&sk.target&&!['self','clone','jumpbomb'].includes(sk.target)?skRange(h,sk):null,L=[],Rr=[],list=[];
  if(sk.target){L.push(row('Habilidade',s==='basic'?'Ataque básico':s==='ult'?'Ultimate':'Ativa'));Rr.push(row('Alvo',TGT_N[sk.target]||sk.target));
    if(sk.power||s==='basic')L.push(sk.dmg==='special'?row('Tipo de dano','Especial','blu'):row('Tipo de dano','Físico','red'));
    if(sk.type&&TYPES[sk.type])L.push(row('Tipo',typePills([sk.type])));
    if(sk.zone){const Z=sk.zone;Rr.push(row('Área',Z.wall?`1×${Z.wall} (parede perpendicular à direção) com centro a até ${Z.range||3} quadrados`:Z.auto?`${2*(Z.r||1)+1}×${2*(Z.r||1)+1} ao redor de quem usa`:Z.shape==='burst'?`${Z.size||2*(Z.r||1)+1}×${Z.size||2*(Z.r||1)+1} ${Z.size?'começando':'centrada'} num quadrado ${(Z.range||3)>=40?'qualquer do mapa':'a até '+(Z.range||3)}`:`${Z.len} quadrados à frente × ${Z.wid} de largura (começa a ${Z.from===undefined?1:Z.from} quadrado(s))`));Rr.push(row('Mira','Você escolhe a direção da área no mapa'))}else if(rg!==null){const sq=sk.sq==='move'?null:(sk.sq!==undefined?sk.sq:RG(rg));Rr.push(row(sk.target==='area'?'Área':'Alcance',sq===null?'mesmo alcance da movimentação':sq===1?'1 quadrado (adjacente)':sq+' quadrados'));if(sk.shape==='line')Rr.push(row('Formato','Linha reta ou diagonal: atinge todos na linha'))}}
  if(sk.crit)list.push(row('Crítico',`+${sk.crit}% de chance (dano x${CRIT.mult})`));
  if(sk.type&&sk.power&&(K?formAt(K.hero,K.level).types.includes(sk.type):h&&h.forms&&h.forms.some(f=>f.types.includes(sk.type))))list.push(row('STAB',`+${Math.round((STAB_BONUS-1)*100)}% de dano (mesmo tipo da criatura)`));
  if(sk.power)list.push(row('Dano',`${Math.round(sk.power*100)}% do ${sk.dmg==='special'?'Sp.Atk':'Atk'}`));
  if(sk.status)Object.entries(sk.status).forEach(([n,v])=>list.push(row('Status',`${(STATUS[n]||{name:n}).name}${v.chance!==undefined?` (${v.chance}% de chance)`:''}: `+(n==='confusion'?'o alvo não obedece à movimentação no turno seguinte: anda para um quadrado aleatório dentro do alcance':n==='para'?`o alvo tem ${v.miss!==undefined?v.miss:50}% de chance de errar os golpes e o ataque básico`:n==='fear'?`o alvo fica com medo e tem ${v.miss!==undefined?v.miss:20}% de chance de não atacar (mesmo com o ataque planejado)`:`${v.pct}% da vida máxima por turno`)+`, ${Array.isArray(v.turns)?v.turns[0]+'–'+v.turns[1]:v.turns} turno(s), a partir do próximo turno`+(n==='bind'?'. O alvo fica preso no ponto e não pode se mover':''))));
  const bf=(o,w)=>o&&Object.entries(o).forEach(([n,v])=>list.push(row(w,`${v.pct>0?'+':''}${v.pct}% de ${BUF_N[n]||n} por ${v.turns} turno(s), a partir do próximo turno${v.chance!==undefined?` (${v.chance}% de chance)`:''}${v.refl?` · reflete ${v.refl}% do dano físico recebido ao atacante`:''}`)));if(sk.zoneHeal)list.push(row('Cura em área','o próprio herói recupera '+sk.zoneHeal.self+'% da vida máxima e os aliados na área '+sk.zoneHeal.ally+'%'));if(sk.noMove)list.push(row('Efeito','o herói não pode se mover no turno seguinte'));if(sk.recharge)list.push(row('Recarga do golpe',`no turno seguinte NÃO move nem ataca, mas ganha +${sk.recharge.def||0}% de Def e Sp.Def`));if(sk.isUlt)list.push(row('Ultimate','só atinge heróis adversários (nunca monstros) e nunca erra'));if(sk.swap)list.push(row('Troca','se o alvo tiver aliado a até '+sk.swap.sq+' quadrados, os dois trocam de posição (sorteia um)'));if(sk.pull)list.push(row('Puxão',`todo herói adversário a até ${sk.pull.sq} quadrados do alvo é puxado para o quadrado dele`));if(sk.aura)list.push(row('Raízes',`atinge todo adversário a até ${sk.aura.sq} quadrados, no turno do uso e no seguinte (${sk.aura.turns} resoluções)`));if(sk.recoilAll)list.push(row('Pancada em área',`quem dividir o quadrado com o usuário (aliados também) recebe ${sk.recoilAll}% do dano causado`));if(sk.headbutt)list.push(row('Depois do golpe','vai para um quadrado adjacente ao alvo, ao acaso'));bf(sk.buff,'Bônus no alvo');bf(sk.selfBuff,'Bônus em si');if(sk.regen)list.push(row('Regeneração',`${sk.regen.pct}% da vida máxima por turno durante ${sk.regen.turns} turno(s), a partir do próximo turno`));
  if(sk.push)list.push(row('Empurrão',`joga o alvo ${sk.push} quadrados para longe de quem usou`));
  if(sk.ricochet)list.push(row('Ricochete',sk.ricochet.pct!==undefined?`${sk.ricochet.pct}% do dano causado nos adversários a até ${sk.ricochet.sq} quadrados do alvo`:`${Math.round(sk.ricochet.power*100)}% do ataque nos alvos ao redor do primeiro (raio ${sk.ricochet.radius})`));
  if(sk.puddle)list.push(row('Poça',`área de ${sk.puddle.sq} quadrados ao redor do alvo, ativa por ${sk.puddle.turns} turno(s)`));
  if(sk.target){if(sk.mana)list.push(row('Custo de SP',sk.mana));list.push(row('Recarga',sk.cd?`${sk.cd} turno(s)`:'nenhuma'));if(SKILL_UNLOCK[s]||s==='l15')list.push(row('Libera no nível',s==='l15'?SKILL_L15+' (escolha opcional: substitui a Skill 1 ou 2)':SKILL_UNLOCK[s]))}
  if(s==='pas'){const P=h&&h.passiveFx,Q=h&&h.passiveHit,KP=h&&h.passiveKill;L.push(row('Habilidade','Passiva (não ativável)'));const PA=h&&h.passiveHealAmp;if(PA){const on=K&&K.hamp===turnN;Rr.push(row('Condição','Receber um golpe de ataque especial'+(on?' · <span class="pson">ATIVA</span>':'')));list.push(row('Efeito',`+${PA.pct}% no poder de cura no turno seguinte (se não usar uma skill de cura nesse turno, perde o bônus)`))}const PG=h&&h.passiveAnger;if(PG){const on=K&&K.angry===turnN;Rr.push(row('Condição',`Cada ataque básico: ${PG.chance}% de chance`+(on?' · <span class="pson">ATIVA</span>':'')));list.push(row('Efeito','o primeiro golpe do turno seguinte (inclusive skills) é crítico garantido'))}const PM=h&&h.passiveMove;if(PM){const on=K&&K.mvb&&K.mvb.until===turnN;Rr.push(row('Condição',`Mover-se entre ${PM.min} e ${PM.max} quadrados no turno`+(on?' · <span class="pson">ATIVA</span>':'')));list.push(row('Efeito',`+${PM.pct}% de Atk físico no turno seguinte`))}if(KP){Rr.push(row('Condição','Derrotar um herói adversário (o abate precisa ser seu)'));list.push(row('Efeito',`uma semente cai do adversário e vai até você: +${KP.hpPct}% da vida máxima e +${KP.spPct}% da mana máxima`))}if(Q){const on=K&&hpCur(K)/hpMax(K)<=Q.below/100;Rr.push(row('Condição',`HP ${Q.below}% ou menos`+(on?' · <span class="pson">ATIVA</span>':'')));list.push(row('Efeito',`cada golpe recebido: +${Q.pct}% de ${BUF_N[Q.stat]||Q.stat} (máx. ${Q.max}%), por ${Q.turns||1} turno(s), renovado a cada golpe`))}if(P){const on=K&&hpCur(K)/hpMax(K)<=P.below/100;Rr.push(row('Condição',`HP ${P.below}% ou menos`+(on?' · <span class="pson">ATIVA</span>':'')));
      list.push(row('Bônus',`+${P.bonus}% de dano${P.types?' em golpes '+P.types.map(t=>TYPES[t]?TYPES[t].n:t).join('/'):''}`));list.push(row('Vale para',[P.basic?'ataque básico':'',...(P.slots||[]).map(x=>x==='ult'?'ultimate':'skill '+x.slice(1))].filter(Boolean).join(', ')))}}
  return `<div class="sh"><div class="sn"${typeCol(sk)?` style="color:${typeCol(sk)}"`:''}>${sk.name}</div><p>${sk.desc||''}</p></div>`+((L.length||list.length)?`<div class="sb">${L.length?`<div class="sg2"><div>${L.join('')}</div><div>${Rr.join('')}</div></div>`:''}${list.length?`<div class="sl">${list.join('')}</div>`:''}</div>`:'')+(sk.lore?`<div class="sq">${sk.lore}</div>`:'');
}
function showSkTip(sk,el,h,K){const e=$('#stip'),s=el.dataset.s;e.innerHTML=skTipHtml(sk,s,h,K);if(el.closest('#tip')&&s!=='pas'&&s!=='basic'){const th=fxThumb(sk),sn=e.querySelector('.sh .sn');if(th&&sn)sn.insertAdjacentHTML('beforeend',th)}   /* PROVISÓRIO: animação ao lado do nome da skill (tooltip da seleção de Pokémon), só para conferir quais já estão configuradas */
  e.style.display='block';const host=el.closest('#tip'),r=(host||el).getBoundingClientRect(),er=el.getBoundingClientRect();let x,y;
  if(host){x=r.right+10;if(x+e.offsetWidth>innerWidth-8)x=r.left-e.offsetWidth-10;y=Math.max(8,Math.min(er.top,innerHeight-e.offsetHeight-8))}
  else{x=Math.max(8,Math.min(er.left,innerWidth-e.offsetWidth-8));y=Math.max(8,er.top-e.offsetHeight-8)}
  e.style.left=x+'px';e.style.top=y+'px'}
let pkT=0;const hideSkTip=()=>{clearTimeout(pkT);const s=$('#stip');s.style.display='none';s.dataset.evo=''};
/* caixa central de escolha (Nv 3/6/9/13/15): o tooltip só aparece depois de ~1,5 s com o mouse parado no botão */
const PK_TIP_DELAY=1500,pkShow=(sk,b,k)=>{clearTimeout(pkT);pkT=setTimeout(()=>{if(b.isConnected&&b.matches(':hover')||matchMedia('(pointer:coarse)').matches)showSkTip(sk,b,k.hero,k)},PK_TIP_DELAY)};
const inRangeSq=(k,sq,area)=>{const d=bfs(k.node,sq);return[...TOK.filter(o=>o.team!==k.team&&!o.dead&&d[o.node]!==undefined&&visFor(k.team,o)),...MONS.filter(m=>!m.dead&&(area?d[m.node]!==undefined:m.node===k.node)),...(BOSS&&!BOSS.dead&&d[BOSS.node]!==undefined&&visFor(k.team,BOSS)?[BOSS]:[]),...TOWERS.filter(o=>!o.dead&&o.team!==k.team&&d[o.node]!==undefined)]};   // area: skills em área também acertam TODOS os monstros dentro do raio (inclusive os do próprio quadrado)
const inRange=(k,r)=>inRangeSq(k,RG(r));
/* linha reta/diagonal (shape:'line'): [dLinha,dColuna] do quadrado a até o b, ou null se não estiverem alinhados ([0,0] = mesmo quadrado) */
const lineDir=(a,b)=>{const A=NODES[a],B=NODES[b],dr=B.r-A.r,dc=B.c-A.c;if(dr&&dc&&Math.abs(dr)!==Math.abs(dc))return null;return[Math.sign(dr),Math.sign(dc)]};
/* alvos possíveis de um golpe: inimigos VISÍVEIS (e monstros do seu quadrado) dentro do alcance em quadrados; linha = só alinhados; grab = só heróis inimigos */
const skCands=(k,sk)=>{let c=inRangeSq(k,skSq(k,sk),sk.target==='area'||sk.roar);if(sk.roar)c=c.filter(o=>!o.tower&&!o.boss&&!o.dead);if(sk.shape==='line')c=c.filter(o=>lineDir(k.node,o.node));if(sk.target==='grab'||sk.arena||sk.heroOnly||sk.isUlt)c=c.filter(o=>!o.mon&&!o.tower&&!o.boss);return c};
function lineHits(k,sk,dir){const sq=skSq(k,sk),A=NODES[k.node],nodes=new Set([k.node]);
  if(dir[0]||dir[1])for(let i=1;i<=sq;i++){const r=A.r+dir[0]*i,c=A.c+dir[1]*i;if(r<0||c<0||r>=FR||c>=FC)break;nodes.add(CELL[r*FC+c])}
  return inRangeSq(k,sq).filter(o=>nodes.has(o.node))}
/* ===== GOLPES EM ÁREA (target:'zone'): o jogador escolhe ONDE a área cai =====
   zone:{shape:'beam',len:6,wid:3,from:1}  retângulo na direção escolhida (8 direções): começa a 'from' quadrados do herói, tem 'len' de comprimento e 'wid' de largura
   zone:{shape:'burst',r:1,range:3}        quadrado de raio r centrado num quadrado escolhido a até 'range' do herói
   O 'aim' guardado no plano é [dLinha,dColuna] (beam) ou o id do quadrado central (burst). */
const dirFromCells=(a,b)=>{const A=NODES[a],B=NODES[b],dr=B.r-A.r,dc=B.c-A.c;if(!dr&&!dc)return null;const q=Math.round(Math.atan2(dr,dc)/(Math.PI/4));return[Math.round(Math.sin(q*Math.PI/4)),Math.round(Math.cos(q*Math.PI/4))]};
function zoneCells(k,sk,aim,vis){const Z=sk.zone,A=NODES[k.node],out=new Set(),add=(r,c)=>{if(r<0||c<0||r>=FR||c>=FC)return;const id=CELL[r*FC+c];if(id===null||id===undefined||(id===k.node&&!Z.self))return;if(!vis&&(NODES[id].k==='base'||NODES[id].k==='basez'))return;out.add(id)};
  if(aim===null||aim===undefined)return out;
  if(Z.shape==='burst'&&Z.wall){const C=NODES[aim],dx=C.c-A.c,dy=C.r-A.r,h=Math.floor(Z.wall/2);for(let q=-h;q<=h;q++)Math.abs(dx)>=Math.abs(dy)?add(C.r+q,C.c):add(C.r,C.c+q);return out}   /* PAREDE 1×N: perpendicular à direção de quem lançou */
  if(Z.shape==='burst'){const C=NODES[aim],R=Z.r||1,lo=Z.size?-(Z.size/2-1):-R,hi=Z.size?Z.size/2:R;for(let r=C.r+lo;r<=C.r+hi;r++)for(let c=C.c+lo;c<=C.c+hi;c++)add(r,c);return out}
  const dr=aim[0],dc=aim[1],diag=dr&&dc,from=Z.from===undefined?1:Z.from;
  for(let f=from;f<from+Z.len;f++){const r=A.r+dr*f,c=A.c+dc*f,w=Z.widths?Z.widths[f-from]:(Z.wid||1);
    if(!diag){const pr=dc,pc=-dr;for(let q=-Math.floor((w-1)/2);q<=Math.ceil((w-1)/2);q++)add(r+pr*q,c+pc*q)}
    else{add(r,c);for(let j=1;j<w;j++){if(j%2)add(r-Math.ceil(j/2)*dr,c);else add(r,c-(j/2)*dc)}}}
  return out}
const zoneAimOk=(k,sk,aim)=>aim!==null&&aim!==undefined&&(sk.zone.auto||sk.zone.shape!=='burst'||(cheb(k.node,aim)>=1&&cheb(k.node,aim)<=(sk.zone.range||3)));
/* aviso: quem está dentro da BASE é imune a áreas; e área sem nenhum alvo agora diz isso no log */
function zoneBaseNote(k,sk,aim,targets){if(aim===null||aim===undefined)return;const raw=zoneCells(k,sk,aim,true),sh=k.team===ME||visTok(k);
  TOK.filter(o=>o.team!==k.team&&!o.dead&&!o.clone&&o.hero&&!o.mon&&!o.tower&&raw.has(o.node)&&(NODES[o.node].k==='base'||NODES[o.node].k==='basez')).forEach(o=>{fx(o,'Na base: imune','#cfd8e3');if(sh)log(`${HN(o)} estava na base: imune a ${sk.name}`,'w')});
  if(!targets.length){if(sh)log(`${HN(k)}: ${sk.name} não atingiu ninguém (área sem adversários)`,'w');const cs=[...zoneCells(k,sk,aim,true)];if(cs.length&&sh){const n=NODES[sk.zone.shape==='burst'?aim:cs[Math.floor(cs.length/2)]];if(n&&n.x!==undefined)fx({tower:true,pos:[n.x,n.y]},'MISS','#cfd8e3')}}}
function zoneHits(k,sk,aim){const cs=zoneCells(k,sk,aim),own=[...cs].some(id=>cheb(id,k.node)<=1);   /* FARM: se a área pega algum quadrado colado em quem usou, os monstros do PRÓPRIO ponto dele também são atingidos */
  return[...TOK.filter(o=>o.team!==k.team&&!o.dead&&cs.has(o.node)),...MONS.filter(m=>!m.dead&&(cs.has(m.node)||(own&&m.node===k.node))),...(BOSS&&!BOSS.dead&&cs.has(BOSS.node)?[BOSS]:[]),...TOWERS.filter(o=>!o.dead&&o.team!==k.team&&cs.has(o.node))]}
let ZFXN=0;
function playZoneFx(k,sk,aim){if(!sk.fx||sk.fxMode==='hit'||sk.fxMode==='self')return;const f=FX.attack[sk.fx],w=$('#wld');if(!f||!w||aim===null||aim===undefined)return;const Z=sk.zone,A=NODES[k.node],im=document.createElementNS(NSV,'image'),cw=cellW(),ch=cellH();
  const P=(r,c)=>{const id=CELL[Math.max(0,Math.min(FR-1,r))*FC+Math.max(0,Math.min(FC-1,c))];return id===null||id===undefined?[A.x,A.y]:[NODES[id].x,NODES[id].y]};
  if(Z.shape==='burst'){const C=NODES[aim],n=Z.size||(2*(Z.r||1)+1),sz=n*Math.max(cw,ch),ox=Z.size?cw/2:0,oy=Z.size?ch/2:0;[['href',f.src],['x',C.x-sz/2+ox],['y',C.y-sz/2+oy],['width',sz],['height',sz]].forEach(([a,v])=>im.setAttribute(a,v))}
  else{const dr=aim[0],dc=aim[1];let a1=P(A.r+dr,A.c+dc),v=[a1[0]-A.x,a1[1]-A.y];if(!v[0]&&!v[1]){a1=P(A.r-dr,A.c-dc);v=[A.x-a1[0],A.y-a1[1]]}
    const from=Z.from===undefined?1:Z.from,st=[A.x+v[0]*(from-.5),A.y+v[1]*(from-.5)],en=[A.x+v[0]*(from+Z.len-.5),A.y+v[1]*(from+Z.len-.5)],L=Math.hypot(en[0]-st[0],en[1]-st[1]),H=(Z.wid||Math.max(1,...(Z.widths||[1])))*((dr&&dc)?Math.hypot(cw,ch)*.72:(dr?cw:ch))*(f.zoneH||1),ang=Math.atan2(v[1],v[0])*180/Math.PI,left=v[0]<-1;
    /* o desenho aponta para a DIREITA (começa na esquerda). Indo para a esquerda ele é ESPELHADO (nunca de cabeça para baixo); nas outras direções só gira.
       O efeito "percorre" a área: uma máscara cresce do início ao fim nos primeiros ~45% da duração e a animação do arquivo toca por cima dela. */
    const g=document.createElementNS(NSV,'g'),cid='zc'+(++ZFXN),cp=document.createElementNS(NSV,'clipPath'),rc=document.createElementNS(NSV,'rect'),an=document.createElementNS(NSV,'animate'),ig=document.createElementNS(NSV,'g');
    g.setAttribute('transform',`translate(${st[0]} ${st[1]}) rotate(${left?ang-180:ang}) scale(${left?-1:1},1)`);cp.id=cid;[['x',0],['y',-H/2],['width',0],['height',H]].forEach(([a,b])=>rc.setAttribute(a,b));
    [['attributeName','width'],['from',0],['to',L],['dur',Math.max(.15,Math.min(.6,(f.ms||900)*.45/1000))+'s'],['fill','freeze'],['begin','indefinite']].forEach(([a,b])=>an.setAttribute(a,b));rc.append(an);cp.append(rc);
    const bb=f.bb&&(f.bb[2]-f.bb[0])>.05&&(f.bb[3]-f.bb[1])>.05?f.bb:[0,0,1,1],bw=bb[2]-bb[0],bh=bb[3]-bb[1];   /* a parte DESENHADA do efeito ocupa a área inteira (L x H), sem as bordas transparentes do arquivo */
    if(f.fit==='contain'&&f.nw&&f.nh){const sc=Math.min(L/(bw*f.nw),H/(bh*f.nh)),Wd=f.nw*sc,Hd=f.nh*sc;[['href',f.src],['x',L/2-(bb[0]+bb[2])/2*Wd],['y',-(bb[1]+bb[3])/2*Hd],['width',Wd],['height',Hd],['preserveAspectRatio','none']].forEach(([a,b])=>im.setAttribute(a,b))}   /* fit:'contain' = NÃO estica: mantém a proporção do desenho dentro da área */
    else [['href',f.src],['x',-bb[0]*L/bw],['y',-H/2-bb[1]*H/bh],['width',L/bw],['height',H/bh],['preserveAspectRatio','none']].forEach(([a,b])=>im.setAttribute(a,b));ig.setAttribute('clip-path',`url(#${cid})`);ig.append(im);g.append(cp,ig);g.style.pointerEvents='none';w.append(g);
    try{an.beginElement()}catch(e){rc.setAttribute('width',L)}setTimeout(()=>g.remove(),(f.ms||900)+200);return}
  im.style.pointerEvents='none';w.append(im);setTimeout(()=>im.remove(),(f.ms||900)+200)}
const stV=(k,key)=>{if(k.mon)return key==='atk'?k.atk:key==='spatk'?k.spatk:key==='def'?k.def:key==='spdef'?k.spdef:0;if(k.tower)return(k.crystal||!(key==='def'||key==='spdef'))?0:TOWER[key][k.tier]||0;const B=bon(k);return(lvStat(k.hero,key,k.level)+B.flat[key])*(1+(B.pct[key]||0)/100)};
const atkVal=k=>stV(k,'atk');
const defVal=k=>stV(k,'def');
const typesOf=k=>k.soak&&k.soak.to>=turnN?['water']:k.mon?(MONSTER_TYPES[k.type].types||[]):k.tower||!k.hero?[]:(formAt(k.hero,k.level).types||[]);
const typeMult=(sk,t,a)=>{if(!sk||!sk.type||!TYPE_CHART[sk.type])return 1;let m=1;typesOf(t).forEach(x=>{const v=TYPE_CHART[sk.type][x];if(v!==undefined)m*=v});if(m>0&&m<1&&a&&a.ring&&a.ring.turn===turnN&&a.ring.t===t&&sk.dmg!=='special')m=1;/* Ring Target: skills de Atk ignoram a resistência */return m};   // efetividade do golpe contra os tipos do alvo
const stabOf=(a,sk)=>sk&&sk.type&&typesOf(a).includes(sk.type)?STAB_BONUS:1;   // mesmo tipo do atacante
/* PASSIVA com efeito de dano (campo passiveFx do herói em data.js): com HP <= below%, o dano do ataque básico (basic:true) e dos golpes
   dos slots indicados (e só dos tipos em types, se informado) sobe bonus%. Vale para todas as formas da criatura. */
function passiveBoost(a,sk){const P=a.hero&&a.hero.passiveFx;if(!P||!sk||a.mon||a.tower)return 1;if(hpCur(a)/hpMax(a)>P.below/100)return 1;
  if(sk.id==='basic')return P.basic?1+P.bonus/100:1;
  const slot=['s1','s2','ult'].find(s=>skillOf(a,s)===sk);if(!slot||!(P.slots||[]).includes(slot))return 1;
  return !P.types||P.types.includes(sk.type)?1+P.bonus/100:1}
const scarfPow=(a,sk)=>{if(!sk||!sk.power||sk.id==='basic'||!a||!a.items)return 0;const w=sk.dmg==='special'?'special':'physical';return a.items.some((id,i)=>id&&!(a.pend&&a.pend[i])&&(ITEMS.find(x=>x.id===id)||{}).scarf===w)?.1:0};   /* Blue/Red Scarf: +10 de power */
/* DANO (estilo Gen V, veja a imagem da fórmula): dano = ((2*Nível/5 + 2) * Poder * Atk/Def / 50 + 2) * modificadores
   Poder = power da skill (0,65 = 65); Atk/Def = Atk ou Sp.Atk do atacante / Def ou Sp.Def do alvo (skill física usa Atk/Def, especial usa Sp.Atk/Sp.Def); a razão é limitada a 0,25x-4x (como os estágios de -6/+6);
   modificadores = STAB x efetividade de tipo x passivas/buffs x altura x aleatoriedade (85%-100%) ; o crítico (x1,5) é aplicado em hitOne. DMG_K ajusta a escala para o HP do jogo (HP bem maior que nos jogos). */
const dmgCalc=(a,t,m,sk)=>{const sp=!!(sk&&sk.dmg==='special'),em=typeMult(sk,t,a);if(em===0)return 0;
  const L=a.level||1,A=Math.max(1,stV(a,sp?'spatk':'atk')),D=Math.max(1,(sp?stV(t,'spdef'):defVal(t))*(a._pen&&sk&&sk.defPen?1-sk.defPen.pct/100:1)),P=(m+scarfPow(a,sk))*100,ratio=Math.min(4,Math.max(.25,A/D)),
    base=((2*L/5+2)*P*ratio/50+2)*DMG_K,roll=DMG_ROLL+(1-DMG_ROLL)*RND();
  return Math.max(1,Math.round(base*stabOf(a,sk)*passiveBoost(a,sk)*em*(t.marked===turnN?1.1:1)*elevMult(a,t)*roll))};
/* NÚMEROS FLUTUANTES (dano, cura, status): cada alvo tem uma fila; um texto novo só nasce FXGAP ms depois do anterior, então eles sobem e somem um de cada vez em vez de se sobrepor */
const FXGAP=340,FXQ=new Map();
const PAS_RE=/(Camouflage|ANGER|Anger:|MISS ·|Move Boost|Life Seed|Self Heal)/,FX_KEEP=/^(LEVEL UP|EVOLUIU!|MISS$|Na base: imune)/,FX_NUM=/^(#\d+ )?[-+]\d+$/,FX_NUMCOL=['#ff5a4a','#ff9a4a','#c06bff','#5fe08a'];   /* números discretos: vermelho=dano, verde=cura, laranja=burn, roxo=poison */   /* mapa limpo: dano, cura, efetividade, passivas e status ficam só no Log */
function fx(k,txt,col){const w=$('#wld');const num=FX_NUM.test(String(txt))&&FX_NUMCOL.includes(col),pas=!num&&!!(k.hero&&((k.hero.passive&&String(txt).includes(k.hero.passive[0]))||PAS_RE.test(String(txt))));   /* pas: texto de PASSIVA ativada (nome da passiva) */
  if(!w||(!num&&!pas&&!FX_KEEP.test(String(txt))))return;if(k.boss){if(!FOGOFF&&!VIS.has(k.node))return}else if(k.mon){if(!TOK.some(o=>o.team===ME&&!o.dead&&o.node===k.node))return}else if(k.tower){}else if(!visTok(k))return;
  const now=performance.now(),at=Math.max(now,FXQ.get(k)||0),wait=Math.min(2600,at-now);FXQ.set(k,at+FXGAP);
  const go=()=>{if(!$('#wld'))return;const t=document.createElementNS(NSV,'text');t.textContent=txt;
    [['x',k.pos[0]+(num?Math.round(Math.random()*18-9):0)],['y',k.pos[1]-(num?40:44)],['text-anchor','middle'],['font-size',num?16:pas?22:30],['font-weight',num?600:700],['fill',col],['stroke','#000'],['stroke-width',num?3:pas?4:5],['paint-order','stroke'],['opacity',num?.92:1]].forEach(([a,v])=>t.setAttribute(a,v));
    t.style.pointerEvents='none';w.append(t);t.animate([{transform:'translateY(0)',opacity:1,offset:0},{transform:`translateY(${num?-18:-30}px)`,opacity:1,offset:.55},{transform:`translateY(${num?-38:-64}px)`,opacity:0,offset:1}],{duration:num?1100:1500}).onfinish=()=>t.remove()};
  if(wait<20||STEP_MS<50)go();else setTimeout(go,wait)}
/* PASSIVA POR GOLPE RECEBIDO (passiveHit em data.js): com HP <= below% (depois do dano), cada golpe recebido soma pct% em stat (até max%), por turns turno(s).
   Cada novo golpe renova o prazo; se ninguém bater por um turno o bônus some. Curou acima de below% = não soma mais. Vale também para golpes de monstros, boss e torres (não para queimadura/status). */
const shellLive=k=>!!(k.shell&&k.shell.until>=turnN);
function passiveOnHit(k){const P=k.hero&&k.hero.passiveHit;if(!P||k.dead||k.clone)return;if(hpCur(k)/hpMax(k)>P.below/100)return;
  const cur=shellLive(k)?k.shell.pct:0,pct=Math.min(P.max,cur+P.pct);k.shell={pct,stat:P.stat,until:turnN+(P.turns||1)};
  fx(k,`${k.hero.passive[0]} +${pct}% ${BUF_N[P.stat]||P.stat}`,'#7ad0ff');refreshTok(k)}
const DOTS=['burn','bind','poison'];   // status que tiram % da vida máxima por turno
function hurt(k,n,why,by){if(by)tagHit(k,by);{const b2=ownerHero(by),real=Math.min(n,k.mon||k.tower?k.hp:hpMax(k)-k.dmg);if(real>0){if(b2&&b2.hero&&!b2.mon&&!b2.tower&&!b2.clone&&b2.team!==k.team)sc(b2).dd=(sc(b2).dd||0)+real;if(k.hero&&!k.mon&&!k.tower&&!k.clone&&(!b2||b2.team!==k.team))sc(k).dt=(sc(k).dt||0)+real}}   /* estatísticas do MVP: dano causado (dd) e sofrido (dt) */if(k.mon||k.tower)k.hp=Math.max(0,k.hp-n);else k.dmg=Math.min(hpMax(k),k.dmg+n);if(why==='hit'&&!k.mon&&!k.tower&&n>0)passiveOnHit(k);fx(k,(k.mon?`#${k.no} `:'')+'-'+n,why==='poison'?'#c06bff':why==='burn'?'#ff9a4a':'#ff5a4a');
  if(!k.mon&&k.team===ME&&PH==='resolve'&&ACTOR&&ACTOR.team===OPP&&!visTok(ACTOR))log(`Algo oculto atingiu ${HN(k)}: -${n}`,'w');
  if(hpCur(k)<=0&&!k.dead){if(k.mon){k.dead=true;killMon(k,by)}else if(k.crystal){k.dead=true;renderTowers();if(!CRYSTAL_LOST){CRYSTAL_LOST=k.team;log(`${LEGN(k)} (${TEAMN(k.team)}) foi derrotado${by&&by.hero?' por '+HN(by):''}!`,'g');announce(`⚔️ <b>${LEGN(k)}</b> do ${TEAMN(k.team)} foi derrotado`)}}else if(k.tower){k.dead=true;renderTowers();log(`Torre ${twName(k)} T${k.tier+1} foi destruída${by&&by.hero?' por '+HN(by):''}`,'g');if(by&&by.hero){annTower(by,k);coins[by.team===ME?'me':'ai']+=TOWER_GOLD;sc(by).g+=TOWER_GOLD;fx(by,`+${TOWER_GOLD}`,'#ffd84a');if(by.team===ME){updCoin();renderShop();toast(`Torre destruída: +${TOWER_GOLD} gold`)}}}else killHero(k,by)}}
/* MORTE: o token não some de uma vez; pisca em vermelho, fica cinza, afunda e desvanece devagar, com uma caveira subindo */
function tokVis(el,k,show){if(show){if(el.dataset.dy){clearTimeout(+el.dataset.dy);delete el.dataset.dy;el.classList.remove('dying')}el.style.display='';return}
  if(el.dataset.dy)return;if(k.dead&&el.style.display!=='none'&&!k.clone&&k.pos&&document.body.contains(el)&&(k.team===ME||visTok(k)||FOGOFF)){el.classList.add('dying');el.dataset.dy=setTimeout(()=>{el.classList.remove('dying');delete el.dataset.dy;el.style.display='none'},DEATH_MS);
    const w=$('#wld');if(w&&k.pos){const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('x',k.pos[0]);t.setAttribute('y',k.pos[1]-30);t.setAttribute('text-anchor','middle');t.setAttribute('class','skull');t.textContent='💀';w.appendChild(t);setTimeout(()=>t.remove(),DEATH_MS)}return}
  el.style.display='none'}
const DEATH_MS=2000;
function refreshTok(k){const el=document.querySelector(`.tok[data-key="${tkey(k)}"]`);if(!el)return;el.classList.toggle('dead',!!k.dead);el.classList.toggle('camo',camoOn(k)&&k.team===ME);tokVis(el,k,!k.dead&&(k.team===ME||visTok(k)));
  let g=el.querySelector('.ovl');if(!g){g=document.createElementNS(NSV,'g');g.setAttribute('class','ovl');el.append(g)}
  const r=hpCur(k)/hpMax(k);let s='';
  if(!k.dead&&k.hero&&!k.mon&&!k.tower)s+=`<text x="-30" y="17" font-size="11" font-weight="700" fill="#fff" stroke="#000" stroke-width="2.5" paint-order="stroke">Nv ${k.level}</text>`;
  if((r<1||(k.hero&&!k.mon&&!k.tower))&&!k.dead)s+=`<rect x="-30" y="20" width="60" height="7" rx="3" fill="#06080b" stroke="#000" stroke-opacity=".5"/><rect x="-30" y="20" width="${60*r}" height="7" rx="3" fill="${r>.5?'#4caf63':r>.25?'#e6bd36':'#e0463c'}"/>`;
  const sp=fspr(k),top=sp?-(sp.h*tokSize(k.hero,k.level)/Math.max(sp.w,sp.h))+8:-62;
  stList(k).forEach((x,i)=>{s+=`<g data-tip="${escA(x.t)}" style="pointer-events:all;cursor:help" transform="translate(36 ${Math.max(-74,top+10)+i*24})"><circle r="11" fill="#0b1018" stroke="${x.dn?'#ff8a7a':'#fff'}" stroke-width="2"/><text text-anchor="middle" y="5" font-size="14" style="pointer-events:none">${x.e}</text></g>`});
  g.innerHTML=s}
const refreshAll=()=>{TOK.slice().forEach(refreshTok);renderTowers();renderMons();updateCards();renderPlan();renderSkills()};
const clearTg=()=>document.querySelectorAll('.tok.tg,.mon.tg').forEach(e=>e.classList.remove('tg'));
const nm=t=>t.mon?`${t.name} #${t.no}`:t.tower?'Torre':HN(t);
const dodgeChance=t=>t.mon||t.tower?0:Math.min(DODGE.max,(lvStat(t.hero,'spd',t.level)+bon(t).flat.spd)*(1+bon(t).pct.spd/100)*DODGE.perPoint);
/* Fish Dodge (passiva do Luvdisc): chance de desviar de golpe de OUTRO HERÓI (nunca de monstro/torre/boss); o golpe erra e ele troca de quadrado (1 de distância) */
function fishDodge(t,msgs){const o=[...ADJ[t.node]].filter(n=>openK(n)&&!isBlk(n)&&!MONS.some(m=>!m.dead&&m.node===n)).sort((a,b)=>a-b);fx(t,'MISS · '+t.hero.passive[0]+'! 💨','#7ad0ff');msgs.push(`${nm(t)} desviou (${t.hero.passive[0]})`);if(o.length){t.node=o[Math.floor(RND()*o.length)];t.inBase=false;t.path=null;layout();renderFog()}}
function hitOne(k,t,mult,msgs,sk){if(!t||t.dead||t.air)return false;   /* Fly: em pleno voo ninguém o atinge */
  if(sk)playFx(sk,t,k);
  if(t.flyUntil>=turnN&&sk&&sk.type==='ground'&&(sk.power||sk.id==='basic')){fx(t,'VOANDO ✈️','#9ec3ff');msgs.push(`${nm(t)} está voando: imune a golpes ground`);return false}   /* Wing Attack: estado de voo */
  if(t.phantom){t.dead=true;fx(t,'Era uma cópia! 💨','#c9a0ff');msgs.push(`${nm(t)} era só uma cópia e desapareceu`);if(t.team===ME||visTok(t))log(`A cópia do Double Team de ${HN(t.owner)} foi desfeita`,'g');setTimeout(()=>removeClone(t),0);return true}   /* Double Team: acertar a cópia a desfaz na hora, sem dano */
  /* a animação (FX) toca SEMPRE, acertando, errando ou sendo bloqueada: o jogador vê o que aconteceu */const UL=!!(sk&&sk.isUlt);if(UL&&(t.mon||t.tower||t.boss))return false;if(t.imm&&t.imm.until>=turnN&&sk&&(sk.power||sk.id==='basic')&&((sk.dmg==='special')===(t.imm.t==='special'))){fx(t,'IMUNE','#ffd84a');msgs.push(`${nm(t)} está imune a golpes ${t.imm.t==='special'?'especiais':'físicos'} (${ITEMS.find(x=>x.id===t.imm.by).name})`);return false}
  if(!UL&&RND()*100<dodgeChance(t)){fx(t,'MISS','#cfd8e3');msgs.push(`${nm(t)} desviou`);return false}
  if(!UL&&t.hero&&t.hero.passiveDodge&&!t.mon&&!t.tower&&k&&k.hero&&!k.mon&&!k.tower&&RND()*100<t.hero.passiveDodge.chance){fishDodge(t,msgs);return false}
  if(sk&&sk.defPen&&k.hero)k._pen=RND()*100<sk.defPen.chance;let d=dmgCalc(k,t,mult,sk);k._pen=false;const em=typeMult(sk,t,k);
  let cc=k.hero&&sk?(CRIT.base+(sk.crit||0)+(arenaOwner(k)?arenaOwner(k).crit:0)):0;if(cc>0&&k.scary&&k.scary.t===t&&k.scary.turn===turnN){cc*=2;setTimeout(()=>fx(k,'Scary Face! x2 crítico','#c9a6ff'),150)}const ang=d>0&&k.hero&&sk&&k.angry===turnN,crit=ang||(d>0&&cc>0&&RND()*100<cc);if(ang){k.angry=0;fx(k,'ANGER! 💢','#ff6a3a')}if(crit)d=Math.round(d*CRIT.mult);
  if(d>0&&passiveBoost(k,sk)>1)setTimeout(()=>fx(k,k.hero.passive[0]+'!','#ff9a4a'),120);
  if(d===0){fx(t,'NÃO AFETA','#cfd8e3');msgs.push(`${nm(t)} não foi afetado (${TYPES[sk.type].n})`);return true}
  LASTHIT=d;hurt(t,d,'hit',k);if(d>0&&k&&k!==t&&k.hero&&!k.mon&&!k.tower&&!k.clone&&!k.dead&&k.items&&k.items.includes('gold_teeth')){const a=Math.max(1,Math.round(hpMax(k)*.03)),b0=hpCur(k);healTok(k,a);if(hpCur(k)>b0)fx(k,'Gold Teeth +'+(hpCur(k)-b0),'#f2c230')}   /* Gold Teeth: cura 3% do HP total a cada golpe causado */
  if(d>0&&(!sk||sk.dmg!=='special')&&t.buf&&t.buf.def&&!t.buf.def.fresh&&t.buf.def.refl&&k!==t&&!k.dead&&!k.tower){const rr=Math.max(1,Math.round(d*t.buf.def.refl/100));hurt(k,rr,'reflect');msgs.push(`${nm(k)} -${rr} (refletido pelo Iron Defense)`)}   /* Iron Defense: devolve % do dano FÍSICO recebido */
  if(d>0&&!t.dead&&t.hero&&t.hero.camo&&!t.mon&&!t.tower&&!t.clone&&sk&&sk.dmg!=='special'&&RND()*100<t.hero.camo.chance){t.camo={until:turnN+t.hero.camo.turns};fx(t,'Camouflage! 👻','#c9a0ff');if(t.team===ME||visTok(t))log(`${HN(t)}: ${t.hero.passive[0]} ativou, ficou invisível por ${t.hero.camo.turns} turno`,'g');setTimeout(()=>{refreshTok(t);renderFog&&renderFog()},0)}if(t.hero&&t.hero.passiveSpd&&!t.dead&&!t.clone&&!t.mon&&!(sk&&sk.dmg==='special')&&RND()*100<t.hero.passiveSpd.chance){const P=t.hero.passiveSpd;t.buf.spd={pct:P.pct,turns:P.turns,fresh:!t.buf.spd};fx(t,t.hero.passive[0]+'!','#7ad0ff');if(t.team===ME||visTok(t))log(`${HN(t)}: ${t.hero.passive[0]} ativou (+${P.pct}% Speed no próximo turno)`,'g')}   if(sk&&sk.dmg==='special'&&t.hero&&t.hero.passiveHealAmp&&!t.dead){t.hamp=turnN+1;setTimeout(()=>fx(t,t.hero.passive[0]+'!','#5fe08a'),150)}   /* passiva de cura: golpe especial recebido amplia a cura no turno seguinte */
  {const _m=`${nm(t)} -${d}`+(crit?' (CRÍTICO!)':'')+(em>1?' (super efetivo!)':em<1?' (pouco efetivo)':'');msgs.push(_m);if(EV){EV.dmg.push({t,d,crit,em});EV.skip.add(_m)}}if(crit)setTimeout(()=>fx(t,'CRÍTICO!','#ff7a2a'),200);
  if(em!==1)setTimeout(()=>fx(t,em>=4?'SUPER EFETIVO x4!':em>1?'Super efetivo!':em<=.25?'Muito pouco efetivo':'Pouco efetivo',em>1?'#ffd84a':'#9fb0c0'),420);
  return true}
const chooseKnock=(victim,opts)=>opts[Math.floor(RND()*opts.length)];   // no multiplayer, quem sofreu o dano escolhe
/* Sweet Kiss: o herói corre até o alvo e volta para o quadrado de origem (só visual; a posição final é a mesma) */
/* Play Rough: o Mimikyu salta sobre cada alvo (do mais próximo ao mais distante), dá 3 tremidas e volta ao ponto de origem (animação; o dano já foi calculado) */
function playRoughAnim(k,list){if(STEP_MS<50||!list.length)return;const el=document.querySelector(`.tok[data-key="${tkey(k)}"]`);if(!el||!k.pos)return;const a=k.pos,fr=[],T=(p,dy)=>`translate(${p[0]}px,${p[1]-(dy||0)}px)`,per=1100,tot=per*list.length+500;let t=0;const add=(tr,at)=>fr.push({transform:tr,offset:Math.min(1,at/tot)});
  add(T(a),0);list.forEach(o=>{const b=[o.pos[0],o.pos[1]-34];add(T(b,50),t+per*.25);add(T(b),t+per*.38);[-5,5,-5,5,-4,4].forEach((dx,i)=>add(`translate(${b[0]+dx}px,${b[1]+(i%2?-3:3)}px)`,t+per*(.38+.1*(i+1))));add(T(b),t+per*1);t+=per});
  add(T(a,40),t+250);add(T(a),t+500);fr[fr.length-1].offset=1;try{el.animate(fr,{duration:tot,easing:'linear'})}catch(e){}}
function touchAnim(k,t,sk){fx(k,(sk.touchIcon||'💋')+' '+sk.name,sk.touchIcon?'#7ad0ff':'#ff9ad0');if(STEP_MS<50)return;const el=document.querySelector(`.tok[data-key="${tkey(k)}"]`);if(!el)return;const a=k.pos,b=[t.pos[0]-30,t.pos[1]];el.animate([{transform:`translate(${a[0]}px,${a[1]}px)`},{transform:`translate(${b[0]}px,${b[1]}px)`,offset:.45},{transform:`translate(${b[0]}px,${b[1]}px)`,offset:.6},{transform:`translate(${a[0]}px,${a[1]}px)`}],{duration:700,easing:'ease-in-out'})}
/* Bounce: o herói salta POR CIMA e cai no quadrado escolhido (se houver adversário herói nele, cai no quadrado livre mais próximo); o dano em área já foi calculado ao redor do quadrado escolhido */
/* HURRICANE (pull:n): os adversários (heróis) dentro da área são sugados em LINHA RETA na direção de quem usou até ficarem a n quadrados; se o ponto exato estiver bloqueado/ocupado por um aliado de quem usou, usa o mais próximo dele na mesma linha */
function pullIn(k,targets,keep,msgs){const A=NODES[k.node],used=new Set();
  targets.filter(t=>t.hero&&!t.mon&&!t.tower&&!t.boss&&!t.dead).sort((a,b)=>cheb(b.node,k.node)-cheb(a.node,k.node)||a.node-b.node).forEach(t=>{const d=cheb(t.node,k.node);if(d<=keep)return;const T=NODES[t.node],vr=T.r-A.r,vc=T.c-A.c;let dest=null;
    for(let q=keep;q<d&&dest===null;q++){const r=A.r+Math.round(vr*q/d),c=A.c+Math.round(vc*q/d);if(r<0||c<0||r>=FR||c>=FC)continue;const id=CELL[r*FC+c];if(id===null||id===undefined||!openK(id)||id===k.node)continue;if(TOK.some(o=>!o.dead&&o.hero&&!o.mon&&o.team===k.team&&o.node===id))continue;dest=id}
    if(dest===null){msgs.push(`${HN(t)} resistiu à sucção`);return}
    t.node=dest;t.inBase=false;t.path=null;t.arrived=turnN;fx(t,'Sugado! 🌀','#9fe0ff');msgs.push(`${HN(t)} foi sugado para perto de ${HN(k)}`)});
  layout();renderFog()}
function bounceLand(k,adir){const foe=n=>TOK.some(o=>!o.dead&&!o.clone&&o.team!==k.team&&o.hero&&!o.mon&&!o.tower&&o.node===n);let n=adir;if(foe(n)||isBlk(n)){const c=[...ADJ[adir]].filter(x=>openK(x)&&!isBlk(x)&&!foe(x)).sort((a,b)=>cheb(a,k.node)-cheb(b,k.node)||a-b);if(c.length)n=c[0]}k.hiJump=true;k.node=n;k.inBase=false;k.arrived=turnN;k.path=null;layout();enterNode(k);renderFog()}
let EV=null;
function execSkill(k,slot,sk,targets,opt){const prev=EV;EV={dmg:[],st:[],buf:[],heal:[],skip:new Set(),k,sk};try{return execSkill0(k,slot,sk,targets,opt)}finally{EV=prev}}
function execSkill0(k,slot,sk,targets,opt){const msgs=[];opt=opt||{};if(sk.mimic){const cost0=sk.mana||0;if(k.mana<cost0){toast(`${HN(k)}: mana insuficiente para ${sk.name}`);return}k.mana-=cost0;if(cost0)fx(k,`-${cost0} SP`,'#6aaeff');const t0=targets[0];
    if(t0){playFx(sk,t0,k);k.mimic={slot,tgt:t0,from:turnN,copy:null,sq:sk.sq||4,sk};fx(k,'Mimic! 🎭','#f2a6e0');fx(t0,'Copiado… 👁','#f2a6e0');toast(`${HN(k)} usou ${sk.name} em ${nm(t0)}: vai copiar o próximo golpe dele`);if(k.team===ME||visTok(k))log(`${HN(k)} usou Mimic em ${nm(t0)}: copiará o próximo golpe dele (turno atual e o seguinte)`)}
    refreshAll();return}
if(slot==='ult'||sk.isUlt)targets=targets.filter(t=>t===k||!(t.mon||t.tower||t.boss));const cost=sk.mana||0;if(k.mana<cost){toast(`${HN(k)}: mana insuficiente para ${sk.name}`);return}k.mana-=cost;if(cost){fx(k,`-${cost} SP`,'#6aaeff');if(k.team===ME||visTok(k))log(`${HN(k)} gastou ${cost} SP em ${sk.name}`)}
  if(sk.fxMode==='self'&&!sk.aura)playFx(sk,k,k,true);   /* animação sobre quem usou (uma vez) */
  if(sk.doubleTeam){doubleTeam(k,slot,sk);return}
  if(sk.fly){flyStart(k,slot,sk,targets[0]);return}
  if(sk.scout){const Z=sk.zone,C=NODES[opt.adir],nodes=[];for(let dr=-Z.r;dr<=Z.r;dr++)for(let dc=-Z.r;dc<=Z.r;dc++){const r=C.r+dr,c=C.c+dc;if(r<0||c<0||r>=FR||c>=FC)continue;const id=CELL[r*FC+c];if(id!==null&&id!==undefined)nodes.push(id)}
    SCOUTS=SCOUTS.filter(x=>x.turn>=turnN-1);SCOUTS.push({team:k.team,nodes,turn:turnN});if(k.team===ME||visTok(k))log(`${HN(k)} usou ${sk.name}: uma área do mapa foi revelada por 1 turno`);if(k.team===ME)toast(`${sk.name}: área revelada por 1 turno`);renderFog();playZoneFx(k,sk,opt.adir);targets=[]}
  else if(sk.target==='zone'){targets=zoneHits(k,sk,opt.adir);zoneBaseNote(k,sk,opt.adir,targets);if(sk.noFly)targets=targets.filter(t=>t.mon||t.tower||t.boss||!typesOf(t).includes('flying'));if(sk.firstOnly&&opt.adir&&targets.length){const A0=NODES[k.node],fw0=t=>Math.round(((NODES[t.node].r-A0.r)*opt.adir[0]+(NODES[t.node].c-A0.c)*opt.adir[1])/((opt.adir[0]&&opt.adir[1])?2:1)),cand=targets.filter(t=>!t.tower).sort((a,b)=>fw0(a)-fw0(b)||((b.hero?1:0)-(a.hero?1:0)));targets=cand.length?[cand[0]]:[]}   /* firstOnly: a bola só atinge o PRIMEIRO alvo no caminho */
    if(sk.pull)pullIn(k,targets,sk.pull,msgs);if(sk.fieldOnly)targets=[];if(sk.quake)quakeAnim(k,opt.adir);if(sk.isPlay){const o0=NODES[k.node],dd=t=>Math.max(Math.abs(NODES[t.node].r-o0.r),Math.abs(NODES[t.node].c-o0.c));targets=targets.filter(t=>t.hero&&!t.mon&&!t.tower).sort((a,b)=>dd(a)-dd(b)||a.node-b.node);playRoughAnim(k,targets)}if(sk.bounce&&opt.adir!==undefined&&opt.adir!==null){bounceLand(k,opt.adir);const a0=opt.adir;if(STEP_MS>=50)setTimeout(()=>playZoneFx(k,sk,a0),850);else playZoneFx(k,sk,a0)}else playZoneFx(k,sk,opt.adir);if(k.team===ME||visTok(k))log(`${HN(k)} lançou ${sk.name} (${targets.length} alvo(s) na área)`)}
  if(sk.field&&opt.adir!==undefined&&opt.adir!==null){const F=sk.field,cs=zoneCells(k,sk,opt.adir);PUDDLES.push({team:k.team,by:k,nodes:new Set(cs),from:turnN,to:turnN+F.turns-1,heal:F.heal,spd:F.spd,safe:F.safe,st:F.st,bomb:F.bomb?{sk,power:sk.power}:null,stay:F.stay,origin:k.node,name:sk.name,fxId:sk.id});renderPuddles();if(k.team===ME||visTok(k))log(F.bomb?`${HN(k)} espalhou ${sk.name}: adversário que passar pelo campo leva dano por ${F.turns} turnos`:F.stay?`${HN(k)} criou ${sk.name}: campo superaquecido por ${F.turns} turnos (some se ele sair do lugar); quem pisar nele fica com Burn`:F.safe?`${HN(k)} criou ${sk.name}: aliados dentro do campo ficam imunes a status por ${F.turns} turnos`:F.spd?`${HN(k)} criou ${sk.name}: dentro do campo a Speed dele fica +${F.spd}% por ${F.turns} turnos`:`${HN(k)} criou ${sk.name}: campo de cura (${F.heal}% da vida máxima por turno) por ${F.turns} turnos`,'g')}   /* campo de cura (Grassy Terrain) */
  if(sk.zoneHeal&&opt.adir!==undefined&&opt.adir!==null){const Z=sk.zoneHeal,cs=new Set(zoneCells(k,sk,opt.adir)),al=TOK.filter(o=>!o.dead&&!o.clone&&o.hero&&o.team===k.team&&(o===k||cs.has(o.node)));
    al.forEach(o=>{healTok(o,hpMax(o)*(o===k?Z.self:Z.ally)/100)});if(k.team===ME||visTok(k))log(`${HN(k)} usou ${sk.name}: curou ${al.map(HN).join(', ')}`,'g');playFx(sk,k,k)}
  if(sk.scary&&targets[0]&&!targets[0].dead){k.scary={t:targets[0],turn:turnN+1};fx(targets[0],'Marcado! 😱','#c9a6ff');msgs.push(`${nm(targets[0])} foi marcado: no próximo turno os golpes de ${nm(k)} nele têm o dobro de chance de crítico`)}
  if(sk.noMove){k.nomove=turnN+1;msgs.push('não poderá se mover no próximo turno')}
  if(sk.target==='jumpbomb')return execJumpBomb(k,slot,sk,opt.dest);
  if(sk.target==='clone')return execDuplicate(k,slot,sk);
  if(sk.target==='ally')return execAlly(k,slot,sk,targets[0],opt.choice);
  if(sk.target==='dash')return execDash(k,slot,sk,targets[0]);
  if(sk.leap&&targets[0]&&!targets[0].dead&&cheb(k.node,targets[0].node)>1){const org=k.node,adj=[...ADJ[targets[0].node]].filter(n=>openK(n)&&!isBlk(n)).sort((a,b)=>(sk.arena?(NODES[a].r!==NODES[targets[0].node].r)-(NODES[b].r!==NODES[targets[0].node].r):0)||cheb(a,org)-cheb(b,org)||a-b);if(adj.length){k.node=adj[0];k.inBase=false;k.arrived=turnN;k.path=null;layout();enterNode(k);renderFog();fx(k,'💨 '+sk.name,'#ffb86a')}}   /* leap: salta até o quadrado adjacente ao alvo */
  const dmF=t=>{if(!sk.distMult||!sk.zone||sk.zone.shape!=='beam'||!opt.adir)return 1;const A=NODES[k.node],T=NODES[t.node],dr=opt.adir[0],dc=opt.adir[1],fw=Math.round(((T.r-A.r)*dr+(T.c-A.c)*dc)/((dr&&dc)?2:1)),i=fw-(sk.zone.from===undefined?1:sk.zone.from);return sk.distMult[Math.max(0,Math.min(sk.distMult.length-1,i))]};   // dano por distância (Dark Pulse)
  if(sk.touch&&targets[0]&&!targets[0].dead)touchAnim(k,targets[0],sk);
  const STL=(k.stolen&&sk.power&&k.hero&&!k.mon)?k.stolen:null;   /* Taunt: status roubado, 30% de chance no próximo ataque que causar dano */
  let HSTK=0;
  targets.forEach(t=>{if(sk.roar&&t.mon){roarMon(k,t,msgs);return}let hit=true;if(!sk.power&&(sk.fxMode==='target'||sk.fxMode==='hit'))playFx(sk,t,k);   /* golpe sem dano (só status/debuff): a animação toca uma vez sobre o alvo */
    if(sk.power){const nh=sk.multihit?rint(sk.multihit[0],sk.multihit[1]):1;let tot=0;hit=false;LASTHIT=0;for(let i=0;i<nh&&!t.dead;i++){LASTHIT=0;if(hitOne(k,t,sk.power*dmF(t)/(sk.split?nh:1),msgs,sk)){hit=true;tot+=LASTHIT}}if(sk.multihit)msgs.push(`${nh} golpes`);if(hit&&sk.drain&&tot>0){const hl=Math.round(tot*sk.drain/100*(1+bon(k).heal/100)),b0=hpCur(k);k.dmg=Math.max(0,k.dmg-hl);const gn=hpCur(k)-b0;if(gn>0)fx(k,'+'+gn,'#5fe08a');msgs.push(`${nm(k)} recuperou ${gn} HP`)}}
    if(hit&&sk.recoilAll&&LASTHIT>0){const rc=Math.max(1,Math.round(LASTHIT*sk.recoilAll/100));TOK.filter(o=>o!==k&&!o.dead&&!o.clone&&!o.mon&&!o.tower&&o.node===k.node&&o.team===k.team).forEach(o=>{hurt(o,rc,'hit',k);msgs.push(`${nm(o)} -${rc} (a pancada atingiu quem dividia o quadrado)`);if(k.team===ME||visTok(k)||o.team===ME)log(`${HN(o)} levou ${rc} de dano de ${sk.name} (dividia o quadrado com ${nm(k)})`,'w')})}
    if(hit&&sk.pull&&!t.mon&&!t.tower&&!t.boss){const dd=bfs(t.node,sk.pull.sq),pl=TOK.filter(o=>o.team===t.team&&o!==t&&!o.dead&&!o.clone&&o.node!==t.node&&dd[o.node]!==undefined&&NODES[o.node].k!=='base'&&NODES[o.node].k!=='basez');
      pl.forEach(o=>{o.node=t.node;o.inBase=false;o.path=null;fx(o,'Puxado!','#7ad0ff')});if(pl.length){layout();renderFog();msgs.push(`${pl.map(HN).join(', ')} ${pl.length>1?'foram puxados':'foi puxado'} para o quadrado de ${HN(t)}`)}}
    const SSX=STL?Object.assign({},sk.status||{},{[STL.n]:Object.assign({},STL.v,{chance:30})}):sk.status;
    if(hit&&SSX&&!t.dead&&t.st)for(const s in SSX){const v=SSX[s];if(immuneSt(t,s)){fx(t,'Imune!','#cfd8e3');continue}if(v.chance!==undefined&&RND()*100>=v.chance)continue;t.st[s]={turns:Array.isArray(v.turns)?rint(v.turns[0],v.turns[1]):v.turns,pct:v.pct,miss:v.miss,by:k,skip:!t.st[s]};fx(t,(STATUS[s]||{name:s}).name+'!',s==='bind'?'#ffb86a':s==='para'?'#ffe14a':s==='sleep'?'#b9a6ff':s==='poison'?'#c06bff':'#ff9a4a');{const _m=`${nm(t)}: ${(STATUS[s]||{name:s}).name}`;msgs.push(_m);if(EV){EV.st.push({t,s});EV.skip.add(_m)}}}
    if(STL&&hit&&k.stolen===STL){k.stolen=null;fx(k,'Taunt gasto','#c9a0ff')}
    if(hit&&sk.swap&&!t.mon&&!t.tower&&!t.boss&&!t.dead){const dd=bfs(t.node,sk.swap.sq),al=TOK.filter(o=>o.team===t.team&&o!==t&&!o.dead&&!o.clone&&!o.mon&&!o.tower&&!o.boss&&o.node!==t.node&&dd[o.node]!==undefined&&NODES[o.node].k!=='base'&&NODES[o.node].k!=='basez');
      if(al.length&&NODES[t.node].k!=='base'&&NODES[t.node].k!=='basez'){const o=al[Math.floor(RND()*al.length)],n1=t.node;t.node=o.node;o.node=n1;t.inBase=o.inBase=false;t.path=o.path=null;fx(t,'Trocou!','#c9a0ff');fx(o,'Trocou!','#c9a0ff');layout();renderFog();msgs.push(`${HN(t)} e ${HN(o)} trocaram de posição`)}}
    const TIE=(hit&&sk.buffTie&&sk.buff)?RND()*100:null;   /* buffTie: um único sorteio vale para todos os stats do debuff */
    if(hit&&sk.buff&&t.buf&&!t.dead)for(const b in sk.buff){const v=sk.buff[b];if(v.chance!==undefined&&(TIE!==null?TIE:RND()*100)>=v.chance)continue;t.buf[b]={pct:v.pct,turns:v.turns,fresh:!t.buf[b]};if(EV)EV.buf.push({t,b,pct:v.pct,turns:v.turns});if(v.pct<0){fx(t,`${BUF_N[b]||b} ${v.pct}%`,'#7ab8ff');if(!EV)msgs.push(`${nm(t)}: ${BUF_N[b]||b} ${v.pct}%`)}}
    if(hit&&t.hero&&!t.mon&&!t.tower&&!t.dead&&cnt(k,'ability_urge')>0){const u=t.urge;if(!(u&&u.last===turnN)){const n=(u&&u.by===k&&u.until===turnN)?u.n+1:1;t.urge={by:k,n,until:turnN+1,last:turnN};fx(t,`🐌 -${n} mov`,'#ffb86a');msgs.push(`${nm(t)}: -${n} quadrado(s) de movimento no próximo turno (Ability Urge)`)}}
    if(hit&&sk.soak&&t.hero&&!t.mon&&!t.tower&&!t.dead){t.soak={by:k,to:turnN+sk.soak.turns};fx(t,'🌊 Soak: agora é Water','#4aa3ff');msgs.push(`${nm(t)} virou tipo Water por ${sk.soak.turns} turnos`)}
    if(hit&&(sk.status||sk.buff))tagHit(t,k);
    if(hit&&sk.push&&!t.dead){if(sk.zone&&sk.zone.shape==='beam'&&opt.adir)pushBeam(k,t,sk,opt.adir,msgs);else pushAway(k,t,sk.push,msgs)}
    if(hit&&sk.ricochet&&(!sk.ricochet.monsOnly||t.mon))ricochet(k,t,sk,msgs);
    if(hit&&sk.soak){const S=sk.soak,ad=bfs(t.node,S.range||1),cs=new Set(Object.keys(ad).map(Number).filter(n=>NODES[n].k!=='base'));PUDDLES.push({team:k.team,by:k,nodes:cs,from:turnN,to:turnN+S.turns-1,slow:S.slow,name:sk.name,fxId:sk.id});renderPuddles();if(k.team===ME||visTok(k))log(`${HN(k)} deixou o campo encharcado (${sk.name}): adversários dentro dele ficam ${S.slow}% mais lentos por ${S.turns} turnos`)}
    if(hit&&slot==='basic'&&k.hero&&k.hero.passiveLightning&&!t.tower&&!t.dead&&RND()*100<k.hero.passiveLightning.chance){   /* PASSIVA Basic Lightning: raio extra (Atk físico) a cada ataque básico que acerta */
      const P=k.hero.passiveLightning,sk2={type:'electric'},em=typeMult(sk2,t,k),pc=(em>1?P.superPct:P.pct)/100,dm=dmgCalc(k,t,SKILL_BASIC.power*pc,sk2);
      fx(k,k.hero.passive[0]+'!','#ffe14a');if(dm>0){hurt(t,dm,'hit',k);msgs.push(`${nm(t)} -${dm} (${k.hero.passive[0]})`)}}
    if(hit&&sk.hitStack)HSTK++;
    if(hit&&sk.pushFwd&&!t.dead&&opt.adir)pushFwd(k,t,sk.pushFwd,opt.adir,msgs);
    if(hit&&sk.puddle)addPuddle(k,t,sk,msgs)});
  if(sk.hitStack&&HSTK>0&&!k.dead){const H=sk.hitStack,b=k.buf[H.stat];k.buf[H.stat]={pct:H.pct*HSTK,turns:H.turns,fresh:!b};fx(k,`${BUF_N[H.stat]||H.stat} +${H.pct*HSTK}%`,'#ffe14a');msgs.push(`${nm(k)}: ${BUF_N[H.stat]||H.stat} +${H.pct*HSTK}% (${HSTK} atingido(s))`)}
  if(sk.spite&&opt.adir&&!k.dead){const A=NODES[k.node],dr=opt.adir[0],dc=opt.adir[1],fwd=t=>Math.round(((NODES[t.node].r-A.r)*dr+(NODES[t.node].c-A.c)*dc)/((dr&&dc)?2:1)),
    hs=targets.filter(t=>t&&!t.mon0&&t.team!==k.team).sort((a,b)=>fwd(a)-fwd(b)),f=hs[0];
    [f].filter(t=>t&&t.hero&&!t.mon&&!t.tower&&!t.dead).forEach(t=>{const mm=Math.round(manaMax(t)*sk.spite.drain/100),l=Math.min(t.mana,mm);if(l>0){t.mana-=l;fx(t,`−${l} SP`,'#b9a6ff');msgs.push(`${nm(t)} perdeu ${l} de SP (Spite)`)}});
    if(f&&cheb(k.node,f.node)>1){const org=k.node,adj=[...ADJ[f.node]].filter(n=>openK(n)&&!isBlk(n)&&NODES[n].k!=='base'&&NODES[n].k!=='basez').sort((a,b)=>cheb(a,org)-cheb(b,org)||a-b);if(adj.length){k.node=adj[0];k.inBase=false;k.arrived=turnN;k.path=null;layout();enterNode(k);renderFog();fx(k,'👻 '+sk.name,'#c9a0ff');msgs.push(`${HN(k)} saltou até ${nm(f)}`)}}}
  if(sk.headbutt&&targets[0]&&!k.dead){const adj=[...ADJ[targets[0].node]].filter(n=>openK(n)&&!isBlk(n)&&NODES[n].k!=='base'&&NODES[n].k!=='basez').sort((a,b)=>a-b);if(adj.length){k.node=adj[rint(0,adj.length-1)];k.inBase=false;k.arrived=turnN;k.path=null;layout();enterNode(k);renderFog();if(k.team===ME||visTok(k))log(`${HN(k)} caiu num quadrado ao lado de ${nm(targets[0])}`)}}   /* Zen Headbutt: depois do golpe vai para um quadrado adjacente ao alvo, ao acaso */
  if(sk.ride&&opt.adir&&!k.dead){const Z=sk.zone,A=NODES[k.node],fr=Z.from===undefined?1:Z.from;let land=null;for(let f=fr+Z.len-1;f>=fr&&land===null;f--){const r=A.r+opt.adir[0]*f,c=A.c+opt.adir[1]*f;if(r<0||c<0||r>=FR||c>=FC)continue;const id=CELL[r*FC+c];if(id===null||id===undefined||!openK(id)||isBlk(id)||NODES[id].k==='base'||NODES[id].k==='basez')continue;land=id}
    if(land!==null){k.node=land;k.inBase=false;k.arrived=turnN;k.path=null;layout();enterNode(k);renderFog();fx(k,'🌊 '+sk.name,'#4aa3ff')}}   /* ride: o herói vai junto com a onda até o último quadrado central (Surf) */
  if(sk.arena&&targets[0]&&!targets[0].mon&&!targets[0].dead&&!k.dead){const A=sk.arena,t=targets[0];const inner=new Set([k.node,t.node]),ring=new Set();inner.forEach(n=>{const q=NODES[n];for(let r=q.r-1;r<=q.r+1;r++)for(let c=q.c-1;c<=q.c+1;c++){if(r<0||c<0||r>=FR||c>=FC)continue;const id=CELL[r*FC+c];if(id!==null&&id!==undefined&&!inner.has(id))ring.add(id)}});PUDDLES.push({arena:true,team:k.team,by:k,foe:t,nodes:inner,ring,from:turnN,to:turnN+A.turns-1,atk:A.atk,crit:A.crit,barrier:A.barrier,sk,name:sk.name,fxId:sk.id});if(A.hit){const dm0=dmgCalc(k,t,A.barrier*A.hit,sk);fx(t,'-'+dm0+' 🔥','#ff7a2a');hurt(t,dm0,'hit',k);msgs.push(`${nm(t)} -${dm0} (golpe inicial da arena)`);refreshTok(t)}   /* golpe inicial: % do dano da barreira assim que o alvo entra na arena */
  renderPuddles();fx(k,'🔥 ARENA!','#ff8a3a');if(k.team===ME||visTok(k)||t.team===ME)log(`${HN(k)} marcou ${HN(t)} e criou a arena de fogo (${A.turns} turnos): +${A.atk}% Atk e +${A.crit}% crítico para ${nm(k)}; ninguém de fora entra nem ajuda`,'g')}
  if(slot==='basic'&&k.hero&&k.hero.passiveAnger&&RND()*100<k.hero.passiveAnger.chance){k.angry=turnN+1;fx(k,'Anger: próximo golpe crítico!','#ff6a3a')}   // Anger: 30% de garantir crítico no primeiro golpe do turno seguinte
  if((sk.selfBuff||sk.target==='self')&&!sk.aura&&!sk.fxMode)playFx(sk,k,k);
  if(sk.selfBuff)for(const b in sk.selfBuff){const S=sk.selfBuff[b];if(S.chance!==undefined&&RND()*100>=S.chance)continue;k.buf[b]={pct:S.pct,turns:S.turns,fresh:!k.buf[b],refl:S.refl};if(EV)EV.buf.push({t:k,b,pct:S.pct,turns:S.turns});else if(S.chance!==undefined&&(k.team===ME||visTok(k)))log(`${HN(k)}: ${sk.name} aumentou ${BUF_N[b]||b} em ${S.pct}% por ${S.turns} turno(s)`,'g')}
  if(sk.adjDebuff){const A=sk.adjDebuff,foes=TOK.filter(o=>o.team!==k.team&&!o.clone&&!o.dead&&o.hero&&!o.tower&&!o.air&&cheb(o.node,k.node)<=(A.range||1));
    foes.forEach(o=>{for(const b in A.buff){const v=A.buff[b];o.buf[b]={pct:v.pct,turns:v.turns,fresh:!o.buf[b]};fx(o,`${BUF_N[b]||b} ${v.pct}%`,'#ff8a7a')}});
    if(foes.length)msgs.push(`${foes.map(nm).join(', ')} também ${foes.length>1?'receberam':'recebeu'} o debuff de Speed`)}
  if(sk.allyBuff){const A=sk.allyBuff,near=TOK.filter(o=>o!==k&&o.team===k.team&&!o.clone&&!o.dead&&o.hero&&cheb(o.node,k.node)<=(A.range||1)&&!helpBlocked(k,o));
    near.forEach(o=>{for(const b in A.buff){const v=A.buff[b];o.buf[b]={pct:v.pct,turns:v.turns,fresh:!o.buf[b]};fx(o,`${BUF_N[b]||b} +${v.pct}%`,'#7ad0ff')}});
    if(near.length)msgs.push(`${near.map(nm).join(', ')} também ${near.length>1?'receberam':'recebeu'} o bônus`)}
  if(sk.aura){k.aura={sk,from:turnN,until:turnN+sk.aura.turns-1};auraTick(k)}
  if(sk.regen){k.st.regen={turns:sk.regen.turns,pct:sk.regen.pct,skip:!k.st.regen};fx(k,'💧 '+sk.name,'#7ad0ff');msgs.push(`${nm(k)}: recupera ${sk.regen.pct}% da vida por turno`)}
  if(sk.recharge){k.rech=turnN+1;msgs.push('precisa recarregar no próximo turno (não move nem ataca, Def/Sp.Def +'+(sk.recharge.def||0)+'%)')}
  if(sk.flyState&&!k.dead){k.flyUntil=turnN+sk.flyState.turns;fx(k,'Em voo ✈️','#9ec3ff');if(k.team===ME||visTok(k))log(`${HN(k)} entrou em estado de voo: imune a golpes ground por ${sk.flyState.turns} turno`,'g')}
  k.cd[slot]=cdSet(sk);if(sk.mimicked&&k.mimic){delete k.mimic}
  mimicSee(k,sk,slot,targets);
  skillReport(k,sk,msgs,`${HN(k)} usou ${sk.name}`+(msgs.length?`: ${msgs.join(', ')}`:''));refreshAll()}
/* MIMIC (Mimikyu): a marca fica no alvo durante este turno e o seguinte. O 1º golpe (não ultimate, não ataque básico) que ele usar contra o Mimikyu ou contra um aliado dele a até 'sq' quadrados do Mimikyu é copiado,
   se o Mimikyu continuar vivo. No turno seguinte o botão do Mimic vira esse golpe (mesmo dano/efeitos, atributos do Mimikyu, STAB se for ghost/fairy). Não usou? A cópia some e o Mimic entra em recarga. */
function mimicSee(att,sk,slot,targets){if(sk.mimic||sk.mimicked||sk.isUlt||slot==='ult'||slot==='basic'||!targets||!targets.length)return;
  for(const m of TOK){const M=m.mimic;if(!M||M.copy||m.dead||m.team===att.team||M.tgt!==att)continue;
    if(!targets.some(t=>t&&(t===m||(t.team===m.team&&!t.clone&&!t.mon&&!t.tower&&cheb(t.node,m.node)<=M.sq))))continue;
    M.copy={turn:turnN+1,sk:Object.assign({},sk,{cd:M.sk.cd,mimicked:true,fromMimic:true})};fx(m,`Copiou ${sk.name}! 🎭`,'#f2a6e0');if(m.team===ME||visTok(m))log(`${HN(m)} copiou ${sk.name} de ${nm(att)}`,'g')}}

/* ---- ULTIMATE: cinemática (tela escurece + tarja diagonal com a criatura e o nome do golpe, da esquerda para a direita) ---- */
function ultCinema(k,sk){if(STEP_MS<50)return Promise.resolve();const old=$('#ultfx');if(old)old.remove();const o=document.createElement('div');o.id='ultfx';
  /* CUT-IN EM TELA CHEIA: o APNG (ULT_CUTIN.file) cobre a tela, as pontas se encontram no centro e ali surgem o PNG do Pokémon (sprites_animacoes/ani_<forma>.png) e o nome da ult. Cor do tipo no brilho */
  const C=typeof ULT_CUTIN!=='undefined'?ULT_CUTIN:{file:'fxcampo/ult_cutin.png',dir:'sprites_animacoes/',pre:'ani_',hold:2600,delay:650},
    tc=typeCol(sk)||SCOL[sideOf(k.team)].base,sp=fspr(k),fb=sp?sp.src:ffull(k),
    mon=`${C.dir}${C.pre}${fname(k).toLowerCase().replace(/[^a-z0-9]+/g,'_')}.png`;
  o.style.setProperty('--uc',tc);o.style.setProperty('--ud',(C.delay||650)+'ms');
  o.innerHTML=`<div class="u3dim"></div><img class="u3bg" src="${C.file}" alt=""><div class="u3c"><div class="u3w"><div class="u3st"></div><div class="u3st s2"></div><img class="u3mon" src="${mon}" alt=""></div><b class="u3nm">${sk.name}</b></div>`;
  const pts=(n,ri,ro,ph)=>Array.from({length:n*2},(_,i)=>{const r=i%2?ri:ro,t=Math.PI*i/n+ph;return `${(50+r*Math.cos(t)).toFixed(1)}% ${(50+r*Math.sin(t)).toFixed(1)}%`}).join(','),S=o.querySelectorAll('.u3st');S[0].style.clipPath=`polygon(${pts(14,16,50,0)})`;S[1].style.clipPath=`polygon(${pts(9,22,38,.2)})`;   /* brilho branco em FORMA ESPETADA (estrelas) */
  const bg=o.querySelector('.u3bg');bg.onerror=()=>{bg.style.display='none';o.classList.add('nobg')};
  const im=o.querySelector('.u3mon');im.onerror=()=>{im.onerror=null;im.src=fb;im.classList.add('fallback')};
  document.body.append(o);requestAnimationFrame(()=>o.classList.add('on'));
  return new Promise(r=>setTimeout(()=>{o.classList.add('out');setTimeout(()=>{o.remove();r()},350)},C.hold||2600))}
/* ---- Seismic Toss (target:'grab'): voa até o adversário, sobe com ele e o arremessa no chão; termina no quadrado adjacente mais próximo ---- */
async function execGrab(k,slot,sk,t,show){
  const org=k.node,Q=STEP_MS>=50&&show,anims=[],sleep=ms=>new Promise(r=>setTimeout(r,Q?ms:1)),
    elC=document.querySelector(`.tok[data-key="${tkey(k)}"]`),elT=document.querySelector(`.tok[data-key="${tkey(t)}"]`),
    T=(p,dy,s)=>`translate(${p[0]}px,${p[1]-(dy||0)}px) scale(${s||1})`,
    run=(el,from,to,ms,ease)=>{if(!el||!Q)return;const a=el.animate([{transform:from},{transform:to}],{duration:ms,easing:ease,fill:'forwards'});anims.push(a)};
  const cp=k.pos.slice(),tp=t.pos.slice(),cs=[tp[0]-36,tp[1]],ts=[tp[0]+22,tp[1]];
  if(Q){await camTo(tp[0],tp[1]-60);
    const tr=document.createElementNS('http://www.w3.org/2000/svg','line');[['x1',cp[0]],['y1',cp[1]-30],['x2',cs[0]],['y2',cs[1]-30],['stroke',CLASSES[k.hero.cls].c],['stroke-width',10],['stroke-linecap','round']].forEach(([a,v])=>tr.setAttribute(a,v));$('#leads').append(tr);tr.animate([{opacity:.7},{opacity:0}],{duration:900}).onfinish=()=>tr.remove();
    run(elC,T(cp),T(cs),420,'cubic-bezier(.5,0,.9,.5)');await sleep(440);
    run(elC,T(cs),T(cs,190,1.12),620,'cubic-bezier(.2,.7,.3,1)');run(elT,T(tp),T(ts,190,1.12),620,'cubic-bezier(.2,.7,.3,1)');await sleep(700);   // sobem juntos
    run(elC,T(cs,190,1.12),T(cs),210,'cubic-bezier(.6,0,1,.7)');run(elT,T(ts,190,1.12),T(ts),210,'cubic-bezier(.6,0,1,.7)');await sleep(210);   // caem
    const w=$('#leads'),ring=document.createElementNS('http://www.w3.org/2000/svg','ellipse');[['cx',tp[0]],['cy',tp[1]+6],['rx',20],['ry',8],['fill','none'],['stroke','#fff'],['stroke-width',8]].forEach(([a,v])=>ring.setAttribute(a,v));w.append(ring);
    ring.animate([{opacity:.9,transform:'scale(1)'},{opacity:0,transform:'scale(7)'}],{duration:700,easing:'ease-out'}).onfinish=()=>ring.remove();ring.style.transformBox='fill-box';ring.style.transformOrigin='center';
    view.animate([{transform:'translate(0,0)'},{transform:'translate(-9px,6px)'},{transform:'translate(8px,-6px)'},{transform:'translate(-5px,4px)'},{transform:'translate(0,0)'}],{duration:380})}
  execSkill(k,slot,sk,[t]);   // dano massivo no impacto
  if(sk.killBuff&&t.dead&&t.hero&&!t.mon&&!t.tower&&!t.boss&&!t.clone){k.kst=(k.kst||0)+sk.killBuff;fx(k,`+${sk.killBuff}% Atk permanente (${k.kst}%)`,'#ff9a4a');if(k.team===ME||visTok(k))log(`${HN(k)}: ${sk.name} derrubou o alvo, +${sk.killBuff}% de Atk permanente (total ${k.kst}%)`,'w')}
  await sleep(520);
  const adj=[...ADJ[t.node]].filter(n=>openK(n)&&!isBlk(n)).sort((a,b)=>cheb(a,org)-cheb(b,org)),land=adj.length?adj[0]:org;
  k.node=land;k.inBase=false;k.arrived=turnN;k.last=cs;k.path=null;anims.forEach(a=>a.cancel());layout();enterNode(k);refreshAll();renderFog()}
/* EMPURRÃO (campo push:N no golpe): o alvo (herói) é jogado N quadrados para longe de quem atacou, em linha reta; para antes de torre, fosso, base ou penhasco do relevo */
function pushAway(k,t,n,msgs){if(t.tower||t.boss||t.dead||t.node===k.node)return;const A=NODES[t.node],O=NODES[k.node];let dx=A.c-O.c,dy=A.r-O.r;const L=Math.hypot(dx,dy);dx/=L;dy/=L;
  let cur=t.node;for(let i=1;i<=n;i++){const c=Math.round(A.c+dx*i),r=Math.round(A.r+dy*i);if(c<0||r<0||c>=FC||r>=FR)break;const nx=CELL[r*FC+c];if(nx===null||nx===undefined||nx===cur)continue;if(!ADJ[cur].has(nx)||!openK(nx))break;cur=nx}
  const moved=cheb(cur,t.node);if(!moved){msgs.push(`${HN(t)} não pôde ser empurrado`);return}
  t.node=cur;t.inBase=false;t.path=null;layout();fx(t,`Empurrado ${moved}!`,'#7ad0ff');msgs.push(`${HN(t)} foi empurrado ${moved} quadrado(s)`);renderFog()}
/* EMPURRÃO EM JATO (zona beam com push): o alvo é levado ao ÚLTIMO quadrado do jato, na direção do jato, mantendo a sua coluna; para antes de obstáculo */
/* Thunder Bolt: empurra o alvo n quadrados na MESMA direção do lançamento (diagonal vira diagonal); para em obstáculo/borda */
function pushFwd(k,t,n,aim,msgs){if(t.tower||t.boss||t.dead||t.mon)return;const dr=aim[0],dc=aim[1];let cur=t.node;for(let i=0;i<n;i++){const C=NODES[cur],r=C.r+dr,c=C.c+dc;if(c<0||r<0||c>=FC||r>=FR)break;const nx=CELL[r*FC+c];if(nx===null||nx===undefined)break;if(NODES[nx].k==='base'||NODES[nx].k==='basez'||!ADJ[cur].has(nx)||!openK(nx))break;cur=nx}
  const moved=cheb(cur,t.node);if(!moved){msgs.push(`${HN(t)} não pôde ser empurrado`);return}t.node=cur;t.inBase=false;t.path=null;layout();fx(t,`Empurrado ${moved}!`,'#7ad0ff');msgs.push(`${HN(t)} foi empurrado ${moved} quadrado(s)`);renderFog()}
function pushBeam(k,t,sk,aim,msgs){if(t.tower||t.boss||t.dead)return;const Z=sk.zone,A=NODES[k.node],T=NODES[t.node],dr=aim[0],dc=aim[1],end=(Z.from===undefined?1:Z.from)+Z.len-1,diag=dr&&dc;
  const fw=Math.round(((T.r-A.r)*dr+(T.c-A.c)*dc)/(diag?2:1));let cur=t.node;
  for(let i=fw+1;i<=end;i++){const C=NODES[cur],r=C.r+dr,c=C.c+dc;if(c<0||r<0||c>=FC||r>=FR)break;const nx=CELL[r*FC+c];if(nx===null||nx===undefined)break;if(NODES[nx].k==='base'||NODES[nx].k==='basez'||!ADJ[cur].has(nx)||!openK(nx))break;cur=nx}
  const moved=cheb(cur,t.node);if(!moved){msgs.push(`${HN(t)} já estava no fim do jato ou não pôde ser empurrado`);return}
  t.node=cur;t.inBase=false;t.path=null;layout();fx(t,`Empurrado ${moved}!`,'#7ad0ff');msgs.push(`${HN(t)} foi empurrado ${moved} quadrado(s)`);renderFog()}
function ricLine(a,b){const g=$('#leads');if(!g)return;const l=document.createElementNS(NSV,'line');
  [['x1',a.pos[0]],['y1',a.pos[1]-30],['x2',b.pos[0]],['y2',b.pos[1]-30],['stroke','#ffd27a'],['stroke-width',4],['stroke-linecap','round'],['stroke-dasharray','10 8']].forEach(([n,v])=>l.setAttribute(n,v));
  g.append(l);if(l.animate)l.animate([{opacity:1},{opacity:0}],{duration:1000}).onfinish=()=>l.remove();else setTimeout(()=>l.remove(),1000)}
/* POÇAS (campo puddle:{sq,turns,status} no golpe): depois do golpe, o quadrado do alvo e os quadrados a até sq de distância viram uma poça. Ela fica ativa no(s) turno(s) seguinte(s) (from..to);
   adversário de quem lançou que terminar a ação dentro dela recebe o status. */
let PUDDLES=[];
/* ARENA (campo arena:{turns,atk,crit,barrier} no golpe, ex.: Flare Blitz): 2 quadrados (quem usou + o alvo marcado) cercados por fogo. Fora não entra nem ajuda quem está dentro (cura/buff).
   Dono: +atk% e +crit% enquanto estiver dentro. O alvo que sair leva dano de barreira + Burn 100%; se o dono sair, perde os buffs e a arena acaba. */
const arenas=()=>PUDDLES.filter(p=>p.arena&&!p.over&&p.to>=turnN&&!p.by.dead&&!p.foe.dead);
const arenaOf=k=>arenas().find(p=>p.nodes.has(k.node)&&(k===p.by||k===p.foe))||null;
const arenaOwner=k=>{const a=arenaOf(k);return a&&a.by===k&&!a.lost?a:null};
const arenaNo=(v,k)=>arenas().some(p=>p.nodes.has(v)&&k!==p.by&&k!==p.foe);
const helpBlocked=(k,t)=>arenas().some(p=>(p.by===t||p.foe===t)&&p.nodes.has(t.node)&&k!==p.by&&k!==p.foe);
function addPuddle(k,t,sk,msgs){const P=sk.puddle,d=bfs(t.node,P.sq),nodes=new Set(Object.keys(d).map(Number).filter(n=>NODES[n].k!=='base'&&NODES[n].k!=='basez'));
  PUDDLES.push({team:k.team,by:k,nodes,from:turnN+1,to:turnN+P.turns,st:P.status,name:sk.name,fxId:sk.id});renderPuddles();msgs.push(`${sk.name}: poça criada (${nodes.size} quadrados)`);if(k.team===ME||visTok(t))log(`${HN(k)} deixou uma poça de ${sk.name} no mapa (ativa no próximo turno)`,'w')}
const pAlive=p=>!p.stay||(!p.by.dead&&p.by.node===p.origin);
/* Campos que reagem a QUEM PASSA: Magnet Bomb (dano) e Will-o-Wisp (Burn 100%, sem dano). Vale pelo caminho inteiro do movimento; cada campo age uma vez por movimento */
function pathPass(k,path){if(k.dead||k.clone||k.mon||!path)return;PUDDLES.forEach(p=>{if(p.stay&&!pAlive(p)){p.over=true}});
  for(const p of PUDDLES){if(p.over||p.team===k.team||(!p.bomb&&!p.stay)||turnN<p.from||turnN>p.to||k.dead)continue;if(!path.some(n=>p.nodes.has(n)))continue;
    if(p.bomb){const sk=p.bomb.sk,msgs=[];fx(k,'💣','#9fb4c8');hitOne(p.by,k,sk.power,msgs,sk);if(k.team===ME||visTok(k)){log(`${HN(k)} passou pelo ${p.name} e levou dano`,'w');msgs.forEach(m=>log(m))}}
    else if(p.st){for(const s in p.st){const v=p.st[s];if(immuneSt(k,s)){fx(k,'Imune!','#cfd8e3');continue}k.st[s]={turns:Array.isArray(v.turns)?rint(v.turns[0],v.turns[1]):v.turns,pct:v.pct,miss:v.miss,by:p.by,skip:!k.st[s]};fx(k,(STATUS[s]||{name:s}).name+'!','#c06bff');if(k.team===ME||visTok(k))log(`${HN(k)} pisou no campo ${p.name} e ficou com ${(STATUS[s]||{name:s}).name}`,'w')}}}
  refreshTok(k);renderPuddles()}
function quakeAnim(k,aim){if(STEP_MS<50)return;const el=document.querySelector(`.tok[data-key="${tkey(k)}"]`),a=k.pos;if(el&&a){const T=(dy,s)=>`translate(${a[0]}px,${a[1]-dy}px) scale(${s})`;try{el.animate([{transform:T(0,1)},{transform:T(70,1.15),offset:.35},{transform:T(70,1.15),offset:.45},{transform:T(0,1),offset:.62},{transform:T(0,.92),offset:.7},{transform:T(0,1)}],{duration:900,easing:'ease-in-out'})}catch(e){}}
  const w=$('#wld');if(w)setTimeout(()=>{try{w.animate([{transform:'translate(0,0)'},{transform:'translate(-7px,5px)'},{transform:'translate(7px,-5px)'},{transform:'translate(-5px,-4px)'},{transform:'translate(5px,4px)'},{transform:'translate(-3px,2px)'},{transform:'translate(0,0)'}],{duration:650})}catch(e){}},520)}
function puddleCheck(k){if(k.dead||k.clone||k.mon)return;for(const p of PUDDLES){if(p.arena)continue;if(turnN<p.from||turnN>p.to||!p.nodes.has(k.node))continue;
  if(p.spd||p.safe||p.bomb||p.stay||p.slow)continue;
  if(p.heal){if(p.team!==k.team||helpBlocked(p.by,k))continue;const a=Math.max(1,Math.round(hpMax(k)*p.heal/100*(1+bon(p.by).heal/100)));const gn=healTok(k,a);if(gn>0&&(k.team===ME||visTok(k)))log(`${HN(k)} recuperou ${gn} HP em ${p.name}`,'g');refreshTok(k);continue}
  if(p.team===k.team)continue;
  for(const s in p.st){const v=p.st[s];if(immuneSt(k,s)){fx(k,'Imune!','#cfd8e3');continue}k.st[s]={turns:Array.isArray(v.turns)?rint(v.turns[0],v.turns[1]):v.turns,pct:v.pct,miss:v.miss,by:p.by,skip:!k.st[s]};fx(k,(STATUS[s]||{name:s}).name+'!','#c06bff');if(k.team===ME||visTok(k))log(`${HN(k)} pisou na poça de ${p.name} e ficou com ${(STATUS[s]||{name:s}).name}`,'w')}refreshTok(k)}}
const hasFA=id=>typeof FIELD_ART!=='undefined'&&!!FIELD_ART[id];
function fieldTile(id,q){const f=typeof FIELD_ART!=='undefined'&&FIELD_ART[id];if(!f)return '';const x=q.x-CW/2,y=q.y-CH/2;
  if(!f.sheet)return `<image href="${f.src}" x="${x}" y="${y}" width="${CW}" height="${CH}" preserveAspectRatio="none" opacity="${f.op}" style="pointer-events:none"/>`;
  const n=f.sheet[0]*f.sheet[1],W2=f.fw*f.sheet[0],H2=f.fh*f.sheet[1],vals=[];for(let i=0;i<n;i++)vals.push(`${-(i%f.sheet[0])*f.fw} ${-Math.floor(i/f.sheet[0])*f.fh}`);
  return `<svg x="${x}" y="${y}" width="${CW}" height="${CH}" viewBox="0 0 ${f.fw} ${f.fh}" preserveAspectRatio="none" opacity="${f.op}" style="pointer-events:none"><image href="${f.src}" width="${W2}" height="${H2}"><animateTransform attributeName="transform" type="translate" calcMode="discrete" values="${vals.join(';')}" dur="${f.ms}ms" repeatCount="indefinite"/></image></svg>`}
function renderPuddles(){const w=$('#pud');if(!w)return;let h='';PUDDLES.filter(p=>p.to>=turnN&&!p.over&&!(p.arena&&(p.by.dead||p.foe.dead))).forEach(p=>{const act=turnN>=p.from;
  if(p.arena){p.ring.forEach(n=>{const q=NODES[n];if(!FOGOFF&&p.team!==ME&&!VIS.has(n)&&p.foe.team!==ME)return;if(hasFA(p.fxId||'flare_blitz')){h+=fieldTile(p.fxId||'flare_blitz',q);return}
    h+=`<rect x="${q.x-CW/2+1}" y="${q.y-CH/2+1}" width="${CW-2}" height="${CH-2}" rx="${CW*.2}" fill="#ff3d00" fill-opacity=".4" stroke="#ffb347" stroke-width="2.5"><animate attributeName="fill-opacity" values=".28;.58;.28" dur="1.1s" repeatCount="indefinite"/></rect>${fieldTile(p.fxId||'flare_blitz',q)}`;
    for(let i=0;i<3;i++){const fx0=q.x+(i-1)*CW*.26,fy0=q.y+CH*.18+(i%2?-CH*.06:0),sc=CW*(.016+(i===1?.006:0));h+=`<g transform="translate(${fx0} ${fy0})"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 ${-CH*.07};0 0" dur="${.7+i*.2}s" repeatCount="indefinite"/><path transform="scale(${sc})" d="M0,-18 C9,-6 12,4 0,12 C-12,4 -9,-6 0,-18Z" fill="${i===1?'#ffe08a':'#ff9a2e'}" fill-opacity=".9"/></g></g>`}});
    p.nodes.forEach(n=>{const q=NODES[n];if(!FOGOFF&&p.team!==ME&&!VIS.has(n)&&p.foe.team!==ME)return;if(hasFA('flare_blitz_inner')){h+=fieldTile('flare_blitz_inner',q);return}h+=`<rect x="${q.x-CW/2+3}" y="${q.y-CH/2+3}" width="${CW-6}" height="${CH-6}" rx="${CW*.2}" fill="#ffd28a" fill-opacity=".14" stroke="#ffcf6a" stroke-width="3.5"/>${fieldTile((typeof FIELD_ART!=='undefined'&&FIELD_ART.flare_blitz_inner)?'flare_blitz_inner':'',q)}`});return}
  p.nodes.forEach(n=>{const q=NODES[n];if(!FOGOFF&&p.team!==ME&&!VIS.has(n))return;if(hasFA(p.fxId)){h+=fieldTile(p.fxId,q);return}
  const C=p.arena?['#ff6a1a','#ffc36b','#ffe2a6']:p.heal?['#2fbf55','#a6f5b8','#d6ffdd']:p.slow?['#2f8ce8','#9fd4ff','#d6ecff']:p.spd?['#e86ac0','#ffc2ec','#ffe0f6']:p.safe?['#4aa8e8','#bfe3ff','#e6f4ff']:['#7a2fc0','#d99bff','#e6b5ff'];h+=`<rect x="${q.x-CW/2+2}" y="${q.y-CH/2+2}" width="${CW-4}" height="${CH-4}" rx="${CW*.25}" fill="${C[0]}" fill-opacity="${act?.42:.22}" stroke="${C[1]}" stroke-opacity="${act?.8:.4}" stroke-width="2" stroke-dasharray="${act?'none':'6 5'}"><animate attributeName="fill-opacity" values="${act?'.30;.5;.30':'.14;.26;.14'}" dur="1.6s" repeatCount="indefinite"/></rect><circle cx="${q.x-CW*.15}" cy="${q.y+CH*.1}" r="${CW*.09}" fill="${C[2]}" fill-opacity=".55"/><circle cx="${q.x+CW*.18}" cy="${q.y-CH*.12}" r="${CW*.06}" fill="${C[2]}" fill-opacity=".5"/>${fieldTile(p.fxId,q)}`})});
  {const cnt={};PUDDLES.filter(p=>p.to>=turnN&&!p.over&&!(p.arena&&(p.by.dead||p.foe.dead))).forEach(p=>{const ns=p.arena?new Set([...p.nodes,...p.ring]):p.nodes;ns.forEach(n=>{if(!FOGOFF&&p.team!==ME&&!VIS.has(n)&&!(p.arena&&p.foe.team===ME))return;cnt[n]=(cnt[n]||0)+1})});
   Object.keys(cnt).forEach(n=>{if(cnt[n]<2)return;const q=NODES[n];h+=`<rect x="${q.x-CW/2+1}" y="${q.y-CH/2+1}" width="${CW-2}" height="${CH-2}" rx="${CW*.2}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2" stroke-dasharray="3 4"/><text x="${q.x+CW/2-4}" y="${q.y-CH/2+14}" text-anchor="end" font-size="13" font-weight="800" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke" style="pointer-events:none">×${cnt[n]}</text>`})}
  TOK.filter(k=>k.aura&&!k.dead&&turnN<=k.aura.until&&(k.team===ME||VIS.has(k.node)||FOGOFF)).forEach(k=>{h+=auraSvg(k)});w.innerHTML=h;auraFollow()}
/* Frenzy Plant: raízes que ACOMPANHAM o herói (não é campo). Usa fx/<id>.png (mesmo arquivo do golpe), centralizado no herói, cobrindo aura.sq quadrados ao redor. Sem arquivo: anel verde girando. */
function auraSvg(k){const sq=k.aura.sk.aura.sq,s=(2*sq+1),W2=CW*s,H2=CH*s,f=FX.self[k.aura.sk.fx]||FX.attack[k.aura.sk.fx],p=k.pos||[NODES[k.node].x,NODES[k.node].y];
  const SS=f&&k.aura.sk.fxMode==='self'?(f.size||165):0,inner=f?(SS?`<ellipse rx="${W2/2-6}" ry="${H2/2-6}" fill="#3fbf6a" fill-opacity=".08" stroke="#7af0a0" stroke-width="3" stroke-dasharray="20 16" stroke-opacity=".6"/><image href="${f.src}" x="${-SS/2}" y="${-SS/2-(k.hero?bodyH(k)/2-14:0)}" width="${SS}" height="${SS}" preserveAspectRatio="xMidYMid meet"/>`:`<image href="${f.src}" x="${-W2/2}" y="${-H2/2}" width="${W2}" height="${H2}" preserveAspectRatio="xMidYMid meet" opacity=".9"/>`):`<g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2.4s" repeatCount="indefinite"/><ellipse rx="${W2/2-6}" ry="${H2/2-6}" fill="#3fbf6a" fill-opacity=".12" stroke="#7af0a0" stroke-width="4" stroke-dasharray="26 18" stroke-opacity=".85"/><ellipse rx="${W2/4}" ry="${H2/4}" fill="none" stroke="#b6ffcb" stroke-width="3" stroke-dasharray="14 12" stroke-opacity=".8"/></g>`;
  return `<g class="auraG" data-i="${TOK.indexOf(k)}" transform="translate(${p[0]} ${p[1]})" style="pointer-events:none">${inner}</g>`}
let auraRaf=0;function auraFollow(){if(auraRaf)return;const step=()=>{const gs=document.querySelectorAll('#pud .auraG');if(!gs.length){auraRaf=0;return}gs.forEach(el=>{const k=TOK[+el.dataset.i];if(k&&!k.dead){const p=k.pos||[NODES[k.node].x,NODES[k.node].y];el.setAttribute('transform',`translate(${p[0]} ${p[1]})`)}});auraRaf=requestAnimationFrame(step)};auraRaf=requestAnimationFrame(step)}
let LASTHIT=0;   // dano do último golpe que acertou (usado pelo ricochete por % do dano)
function ricochet(k,t,sk,msgs){const R=sk.ricochet,adj=bfs(t.node,R.sq!==undefined?R.sq:RG(R.radius)),near=n=>adj[n]!==undefined&&NODES[n].k!=='base';   // mesmo ponto do alvo + pontos ao redor
  const list=[...(R.monsOnly?[]:TOK.filter(o=>o.team!==k.team&&!o.dead&&o!==t&&near(o.node)&&visFor(k.team,o))),...MONS.filter(m=>!m.dead&&m!==t&&near(m.node))];
  if(R.pct!==undefined){const n=Math.max(1,Math.round(LASTHIT*R.pct/100));list.forEach(o=>{ricLine(t,o);hurt(o,n,'hit',k);msgs.push(`${nm(o)} -${n} (ricochete)`)})}
  else list.forEach(o=>{ricLine(t,o);hitOne(k,o,R.power,msgs)});if(list.length&&(k.team===ME||visTok(k)))log(`Ricochete de ${sk.name}: ${list.length} alvo(s) atingido(s)`)}
function execJumpBomb(k,slot,sk,dest){const msgs=[],org=k.node,foes=inRange(k,0).filter(o=>o.node===org);
  foes.forEach(t=>hitOne(k,t,sk.power,msgs));k.cd[slot]=cdSet(sk);
  if(dest!==undefined&&dest!==null){k.node=dest;k.boost=0;layout()}
  foes.filter(t=>!t.mon&&!t.dead).forEach(t=>{const opts=[...ADJ[org]].filter(n=>n!==k.node&&!ADJ[k.node].has(n)&&openK(n));
    if(opts.length){t.node=chooseKnock(t,opts);t.inBase=false;msgs.push(`${HN(t)} foi empurrado`)}else msgs.push(`${HN(t)} não tinha para onde ser empurrado`)});
  layout();toast(`${HN(k)} usou ${sk.name}: ${msgs.length?msgs.join(', '):'a explosão não atingiu ninguém'}`);refreshAll();renderFog()}
function useSkill(k,slot,el){const sk=skillOf(k,slot);if(PH!=='action')return toast('Aguarde a fase de ação');
  if(tgt&&tgt.k===k&&tgt.slot===slot){tgt=null;clearTg();hideMenu();updateNav();renderSkills();return toast(`${sk?sk.name:'Skill'}: seleção cancelada · clique num quadrado azul para mover`)}   /* clicar de novo na skill que está sendo escolhida cancela e devolve o campo de movimentação */
  if(k.air)return toast('Em voo: o Corviknight cai sozinho sobre o alvo no próximo turno');
  if(!tgt&&sk&&k.plan.atk&&k.plan.atk.slot===slot&&sk.target!=='self'){k.plan.atk=null;renderPlan();renderPreview();updateNav();renderSkills();return toast(`${sk.name}: ação cancelada · o herói pode se mover de novo`)}   /* clicar numa skill já planejada tira o plano */
if(k.rech===turnN)return toast('Recarregando: neste turno não pode se mover nem atacar');if(!sk)return toast('Esta habilidade ainda não foi criada');if(k.dead)return toast('Herói derrotado');if(frozen(k))return toast(`${HN(k)} está congelado e não pode agir`);if(asleep(k))return toast(`${HN(k)} está dormindo e não pode agir (use Awakening para acordar)`);
  if(k.level<(SKILL_UNLOCK[slot]||1))return toast(`${sk.name} libera no nível ${SKILL_UNLOCK[slot]}`);
  const rj=sk.target==='decoy'&&decoyOf(k);   // reativar o Confusion (saltar na cópia) ignora recarga e não gasta mana
  if((k.cd[slot]||0)>0&&!rj)return toast(`${sk.name} em recarga: ${k.cd[slot]} turno(s)`);
  if(!rj){const atkT=sk.target!=='self';if(!(sk.target==='self'&&k.plan.buffs.includes(slot))&&k.mana<planCost(k,atkT,atkT?null:slot)+(sk.mana||0))return toast(`Mana insuficiente para ${sk.name} (${sk.mana} necessária)`)}
  if(sk.target==='self'){k.plan.buffs=k.plan.buffs.includes(slot)?k.plan.buffs.filter(x=>x!==slot):[...k.plan.buffs,slot];const mvC=k.plan.buffs.length&&k.plan.mv!==null;if(mvC)k.plan.mv=null;renderPlan();renderPreview();renderSkills();updateNav();return toast(`${sk.name}: ${k.plan.buffs.includes(slot)?'planejada':'cancelada'}${mvC?' · o movimento foi cancelado: mover OU agir no turno':''}`)}
  if(sk.target==='decoy'){if(rj)return planAtk(k,slot,sk,{jump:true});
    tgt={k,slot,sk,mode:'node',opts:NODES.map(n=>n.id).filter(n=>n!==k.node&&cheb(k.node,n)<=sk.sq&&openK(n))};clearTg();updateNav();renderSkills();return toast(`${sk.name}: clique num quadrado (até ${sk.sq} de distância) para lançar a cópia (Esc cancela)`)}
  if(sk.target==='jumpbomb'){const dj=bfs(k.node,SUB);tgt={k,slot,sk,mode:'node',opts:Object.keys(dj).map(Number).filter(n=>dj[n]>0&&openK(n))};clearTg();updateNav();renderSkills();return toast(`${sk.name}: clique em um quadrado próximo (até ${SUB} de distância) para saltar (Esc cancela)`)}
  if(sk.target==='clone')return planAtk(k,slot,sk,{area:true});
  if(sk.target==='ally'){showChoice(k,slot,sk,el);return}
  if(sk.target==='dash'){const cc=candOf({k,r:sk.range,sk,mode:'ally'});if(!cc.length)return toast('Nenhum aliado com 30% ou menos de vida a até 2 pontos');tgt={k,slot,sk,r:sk.range,mode:'ally'};clearTg();cc.forEach(o=>{const e=tgEl(o);if(e)e.classList.add('tg')});renderSkills();return toast(`${sk.name}: escolha o aliado (Esc cancela)`)}
  if(sk.target==='zone'&&sk.zone.auto)return planAtk(k,slot,sk,{adir:k.node});   /* skill centrada em quem usa: sem escolher quadrado */
  if(sk.target==='zone'){tgt={k,slot,sk,mode:'zone'};clearTg();updateNav();renderSkills();return toast(sk.zone.shape==='burst'?`${sk.name}: clique no quadrado central da área (até ${sk.zone.range||3} de distância). Esc cancela`:`${sk.name}: passe o mouse para ver a área e clique para fixar a direção (${sk.zone.len}×${sk.zone.wid}, começa a ${sk.zone.from===undefined?1:sk.zone.from} quadrado(s)). Esc cancela`)}
  const r=skRange(k.hero,sk),sq=skSq(k,sk),c=skCands(k,sk);if(!c.length)return toast(sk.shape==='line'?'Nenhum oponente na linha reta/diagonal ao alcance':sq<=1?'Nenhum oponente colado em você (corpo a corpo)':`Nenhum oponente visível a até ${sq} quadrados`);
  if(sk.target==='area')return planAtk(k,slot,sk,{area:true});
  tgt={k,slot,sk,r,sq};clearTg();c.forEach(o=>{const e=tgEl(o);if(e)e.classList.add('tg')});renderSkills();updateNav();toast(`${sk.name}: escolha o alvo (Esc cancela)`)}
function planAtk(k,slot,sk,o){if(k.rech===turnN)return toast('Recarregando: neste turno não pode se mover nem atacar');const had=!!k.plan.atk;k.plan.atk={adir:o.adir===undefined?null:o.adir,slot,sk,t:o.t||null,dir:(sk.shape==='line'&&o.t)?lineDir(k.node,o.t.node):null,area:!!o.area,dest:o.dest===undefined?null:o.dest,choice:o.choice,jump:!!o.jump};
  const keep=!!sk.keepMove,hadMv=!keep&&k.plan.mv!==null;if(!keep)k.plan.mv=null;tgt=null;clearTg();renderPlan();renderPreview();updateNav();renderSkills();toast(`${HN(k)}: ${sk.name} ${had?'(substituiu a ação anterior)':''} planejado (vale na resolução)${hadMv?' · o movimento foi cancelado: mover OU agir no turno':''}`)}
const RELOC=(k,p)=>p.op==='use'&&(k.items[p.i]==='erope'||k.items[p.i]==='teleport');   // itens que mudam o herói de lugar: só um por resolução
function planItem(k,i,op,lane){if(op==='use'&&(k.items[i]==='erope'||k.items[i]==='teleport')&&k.plan.items.some(p=>RELOC(k,p))){k.plan.items=k.plan.items.filter(p=>!RELOC(k,p));toast('Só um item de deslocamento por resolução: o anterior foi trocado pelo novo (continua na mochila)')}
  k.plan.items.push(lane===undefined?{op,i}:{op,i,lane});if(k.items[i]==='erope'||(k.items[i]==='teleport'&&op==='use'))k.plan.mv=null;renderSlots();renderPreview();renderPlan();updateNav();toast(`${HN(k)}: ${op==='use'?'usar':'descartar'} ${itN(k.items[i])} planejado`)}
const planFeather=k=>k.plan&&k.plan.items.some(p=>p.op==='use'&&k.items[p.i]==='repel');
const itN=id=>ITEMS.find(x=>x.id===id).name,nodeLabel=id=>NODES[id].k==='base'||NODES[id].k==='basez'?'a Base':`${({lane:'Lane',jungle:'Selva',river:'Rio'})[NODES[id].k]} (quadrado ${NODES[id].c+1},${NODES[id].r+1})`;
// ---- visibilidade (fog) e monstros gerados na entrada
let VIS=new Set(),VISR=new Set(),FOGOFF=false,SCOUTS=[];   // SCOUTS: áreas reveladas por golpes de scout (Detect)
const scoutOn=s=>s.turn===turnN||(s.turn===turnN-1&&PH!=='resolve');
const camoOn=o=>!!(((o.camo&&o.camo.until>=turnN)||o.air)&&!o.dead),visTok=o=>o.team===ME||(VIS.has(o.node)&&!camoOn(o)),visFor=(team,o)=>o.team===team||((team===ME?VIS:VISR).has(o.node)&&!camoOn(o));
/* VISÃO (fog): círculo ao redor da criatura (distância em quadrados, em linha reta). radius = raio base · high = raio extra de quem está num high ground · low = raio a menos de quem está num baixo (0 = nada) · base = raio da base.
   Configure em data.js com VISION_CFG={radius:5,high:2,low:0,base:6}. Quem está embaixo ainda enxerga o platô só a 'peek' quadrados (ELEV_CFG). */
const VC=()=>Object.assign({radius:5,high:2,low:0,base:6},typeof VISION_CFG!=='undefined'?VISION_CFG:{});
function computeVision(){const cf=EC(),vc=VC(),add=(s,n,R,ve)=>{ve=ve||0;const N0=NODES[n],d=bfs(n,Math.ceil(R)+1);for(const id in d){const q=NODES[id];if(Math.hypot(q.c-N0.c,q.r-N0.r)>R+.01)continue;if(elevAt(+id)>Math.max(ve,0)&&d[id]>cf.peek)continue;s.add(+id)}},
  f=team=>{const s=new Set([BASE[team]]);add(s,BASE[team],vc.base);TOK.filter(o=>o.team===team&&!o.dead&&!o.decoy).forEach(o=>{const ve=elevOf(o);add(s,o.node,vc.radius+(ve>0?vc.high*ve:ve<0?-vc.low*(-ve):0),ve)});SCOUTS.filter(x=>x.team===team&&scoutOn(x)).forEach(x=>x.nodes.forEach(n=>s.add(n)));return s};
  VIS=FOGOFF?new Set(NODES.map(n=>n.id)):f(ME);VISR=f(OPP)}
function renderFog(){const w=$('#wld');if(!w)return;computeVision();renderBoss();let g=$('#fog');
  if(!g){g=document.createElementNS(NSV,'g');g.id='fog';w.insertBefore(g,$('#mons')||$('#wld .tok'));
    g.innerHTML=`<defs><filter id="fgb" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="52"/></filter><mask id="fgm"><rect width="${W}" height="${H}" fill="#fff"/><g id="fgh" filter="url(#fgb)"></g></mask><filter id="fgn" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .012" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .02  0 0 0 0 .05  0 0 0 0 .1  0 0 0 1 -.45"/></filter></defs><g mask="url(#fgm)"><rect width="${W}" height="${H}" fill="#030c16" opacity=".42"/><rect width="${W}" height="${H}" filter="url(#fgn)" opacity=".25"/></g>`}
  $('#fgh').innerHTML=[...VIS].map(id=>`<circle cx="${NODES[id].x}" cy="${NODES[id].y}" r="${id===0?170:Math.round(Math.max(CW,CH)*1.05)}" fill="#000"/>`).join('');
  g.style.display=FOGOFF?'none':'';TOK.forEach(o=>{const el=document.querySelector(`.tok[data-key="${tkey(o)}"]`);if(el){tokVis(el,o,!o.dead&&visTok(o));if(o.decoy)el.classList.toggle('ghost',o.team===ME||(!o.phantom&&visTok(o)&&visTok(o.owner)&&!o.owner.dead))}});   /* a cópia do Confusion só fica translúcida para o adversário se o Metagross verdadeiro também estiver à vista */
  renderMons();renderWeather();renderSkills()}
function enterNode(k){if(NODES[k.node].bz!==undefined)return;const cur=MONS.filter(m=>!m.dead&&m.node===k.node).length;
  if(cur){toast(`${HN(k)} encontrou ${cur} monstro(s) que ainda estavam neste ponto`);return}
  const lv=monLevel(),pack=spawnPack(k.node,lv,k);toast(`${HN(k)} despertou ${pack} (Nv ${lv})`)}
// ---- fases, timers, prévia e log
let PH='action',phaseT=TURN.actionSecs,gameT=0,timerId=null,STEP_MS=TURN.stepMs;
const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`,fmtG=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`,wait=ms=>EVOCHAIN.then(()=>new Promise(r=>setTimeout(r,ms===undefined?STEP_MS:ms)));
let LOGS={},ACTOR=null;
// ---- mensagens globais: todos veem, mesmo na fog. Cada tipo de evento é uma função; para criar um novo, chame announce('<html>')
function announce(html){const f=$('#feed');if(!f)return;const m=document.createElement('div');m.className='fm';m.innerHTML=html;f.prepend(m);requestAnimationFrame(()=>m.classList.add('in'));
  const q=STEP_MS<50;setTimeout(()=>{m.classList.add('out');setTimeout(()=>m.remove(),q?10:1000)},q?30:(typeof FEED_SECS!=='undefined'?FEED_SECS:15)*1000);while(f.children.length>8)f.lastChild.remove()}
const annKill=(a,v)=>announce(`${HN(a)} derrotou ${HN(v)}`);
/* ---- KDA / frags: K = kills, D = mortes, A = assistências (atacou ou aplicou debuff no derrotado), g = gold ganho na partida */
const KILLC=(typeof KILL!=='undefined')?KILL:{xpBase:120,xpPerLevel:40,goldBase:200,goldPerLevel:25,lvlDiffPct:10,minMult:.5,maxMult:2,assistPct:50};
const sc=k=>k.sc||(k.sc={k:0,d:0,a:0,g:0}),ownerHero=o=>o&&o.clone?o.owner:o;
function tagHit(v,by){by=ownerHero(by);if(!by||by.mon||by.tower||!by.hero||v.mon||v.tower||v.clone||by.team===v.team)return;(v.hitBy=v.hitBy||new Set()).add(by);(v.hitT=v.hitT||new Map()).set(by,turnN)}
/* quem morre perde o MESMO gold que o adversário ganharia por abatê-lo (mínimo 0 no cofre do time) */
function deathGold(v,killer){const L=v.level,kl=killer&&killer.hero?killer.level:L,m=Math.max(KILLC.minMult,Math.min(KILLC.maxMult,1+(L-kl)*KILLC.lvlDiffPct/100)),g=Math.max(1,Math.round((KILLC.goldBase+KILLC.goldPerLevel*(L-1))*m)),ck=v.team===ME?'me':'ai',l=Math.min(g,coins[ck]);coins[ck]-=l;if(l>0){fx(v,`−${l} 🪙`,'#ff8a6a');if(v.team===ME){updCoin();renderShop()}}return l}
function killReward(v,killer,assists){const L=v.level,mult=l=>Math.max(KILLC.minMult,Math.min(KILLC.maxMult,1+(L-l)*KILLC.lvlDiffPct/100)),
  bx=KILLC.xpBase+KILLC.xpPerLevel*(L-1),bg=KILLC.goldBase+KILLC.goldPerLevel*(L-1),pay=(o,p)=>{const m=mult(o.level),x=Math.max(1,Math.round(bx*m*p)),g=Math.max(1,Math.round(bg*m*p));
    coins[o.team===ME?'me':'ai']+=g;sc(o).g+=g;grantXp(o,x);fx(o,`+${g}`,'#ffd84a');return [x,g]};
  const [x,g]=pay(killer,1);assists.filter(a=>!a.dead).forEach(a=>pay(a,KILLC.assistPct/100));   /* assistente que morreu antes do abate recebe só o crédito de assistência (A), sem XP/gold */
  if(killer.team===ME||assists.some(a=>a.team===ME)){updCoin();renderShop();toast(`${HN(killer)} derrotou ${HN(v)}: +${x} XP e +${g} gold`+(assists.length?` (assistência: ${assists.map(HN).join(', ')})`:''))}}
let FR_SIG='';
/* com zoom no mapa o quadro de KDA recolhe para a esquerda e fica só uma setinha; passar o mouse reabre, tirar o mouse recolhe */
function fragsZoom(){const el=document.getElementById('frags');if(!el||typeof view==='undefined')return;const fs=!!document.fullscreenElement||(innerWidth>=screen.width-2&&innerHeight>=screen.height-2),z=fs||S>minS()*1.12,v=document.getElementById('view');   /* F11/tela cheia: o KDA vira a setinha, como no zoom */v.classList.toggle('fz',z);if(!z)el.classList.remove('open');const t=document.getElementById('fragsTab');if(t&&!t._b){t._b=1;t.addEventListener('mouseenter',()=>{el.classList.add('open');t.classList.add('hid')});el.addEventListener('mouseleave',()=>{if(v.classList.contains('fz')){el.classList.remove('open');t.classList.remove('hid')}})}}
/* o painel fica na faixa lateral ao lado do mapa (fundo da página); se a faixa for estreita ele diminui para não cobrir o mapa */
addEventListener('resize',()=>{try{fragsZoom()}catch(e){}});
function placeFrags(){const el=$('#frags'),v=$('#view'),w=$('#wld')||$('#world');if(!el||!v||!w||el.offsetParent===null)return;el.style.transform='none';const nw=el.offsetWidth,m=w.getBoundingClientRect().left-v.getBoundingClientRect().left,s0=m>nw+16?1:Math.max(.8,(m-14)/nw),sh=Math.max(.5,Math.min(1,(v.clientHeight-(el.offsetTop||10)-12)/el.offsetHeight)),s=Math.min(s0,sh);el.style.transformOrigin='0 0';el.style.transform=s<1?`scale(${s})`:'none'}
setInterval(placeFrags,400);addEventListener('resize',placeFrags);
function renderFrags(force){const el=$('#frags');if(!el||typeof MATCH==='undefined'||!MATCH)return;const mine=TOK.filter(o=>o.team===ME&&!o.clone),foe=TOK.filter(o=>o.team===OPP&&!o.clone);
  const sig=[...mine,...foe].map(o=>{const s=sc(o);return [s.k,s.d,s.a,o.team===ME?s.g+','+o.level:'',o.dead?1:0,o.fi].join(',')}).join(';');if(!force&&sig===FR_SIG)return;FR_SIG=sig;
  const nick=($('#myNick')||{}).textContent||'Você',col=t=>SCOL[sideOf(t)].base;
  const sect=(name,t,list,own)=>`<div class="fteam" style="--tc:${col(t)}"><b>${name}</b></div>`+list.map(o=>{const s=sc(o);return `<div class="frow${o.dead?' dead':''}" title="${fname(o)}${own?' · Lv '+o.level:''}"><span class="fp ${own?'al':'en'}" style="border-color:${col(o.team)}"><img src="${fimg(o)}" alt=""></span><span class="fl">${own?o.level:''}</span><span class="fg">${own?s.g:''}</span><span>${s.k}</span><span>${s.d}</span><span>${s.a}</span></div>`}).join('');
  el.innerHTML=`<div class="frow fh"><span></span><span class="fl">LVL</span><span class="fg">GOLD</span><span>K</span><span>D</span><span>A</span></div>`+sect(TEAMN(ME)+' · '+nick,ME,mine,true)+sect(TEAMN(OPP)+(OPPNICK?' · '+OPPNICK:''),OPP,foe,false);placeFrags()}
{const fe=$('#frags');if(fe){['pointerdown','mousedown','touchstart','wheel','dblclick'].forEach(t=>fe.addEventListener(t,e=>e.stopPropagation(),{passive:true}));fe.addEventListener('click',e=>e.stopPropagation())}}
const annTower=(a,t)=>announce(`${HN(a)} destruiu a <b class="${SCOL[sideOf(t.team)].txt}">Torre T${t.tier+1} ${twName(t)}</b>`);
const annBoss=team=>announce(`<b class="${SCOL[sideOf(team)].txt}">${TEAMN(team)}</b> derrubou o boss principal do mapa`);   // gancho para o boss (ainda não implementado)
const TOWER_GOLD=200;
function log(txt,cls){(LOGS[turnN]=LOGS[turnN]||[]).push([txt,cls||'']);renderLogPanel()}
let BPH='action',SUPPRESS=false;
function setPhaseUI(){const ph=PH==='banner'?BPH:PH,p=$('#ph');p.textContent=ph==='action'?'Action Phase':ph==='resolve'?'Resolution Phase':'Aguardando adversário';p.className=ph==='action'?'act':'res';$('#pt').textContent=ph==='action'?fmt(Math.max(0,phaseT)):'—';$('#lht').textContent=ph==='action'?'Prévia das ações':`Registro · Turno ${turnN}`;$('#nextTurn').disabled=PH!=='action'}
function banner(txt){return new Promise(r=>{const b=$('#phb');b.textContent=txt;b.className='';void b.offsetWidth;b.className='show';setTimeout(()=>{b.className='';r()},TURN.bannerMs)})}
const mineOrd=()=>[...document.querySelectorAll('#tray .card')].map(c=>tokOf(+c.dataset.id)).filter(k=>k&&!k.dead);
const interleave=(a,b)=>{const r=[];for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i])r.push(a[i]);if(b[i])r.push(b[i])}return r};
function initTrayDrag(){const tray=$('#tray');let dr=null;
  tray.addEventListener('pointerdown',e=>{const c=e.target.closest('.card');if(!c||e.target.closest('.items'))return;dr={c,x:e.clientX,y:e.clientY,moved:false,ref:null}});
  addEventListener('pointermove',e=>{if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(!dr.moved){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;dr.moved=true;dr.c.classList.add('dragging');hideTip()}
    dr.c.style.transform=`translate(${dx}px,${dy}px)`;tray.querySelectorAll('.dropbefore,.dropend').forEach(x=>x.classList.remove('dropbefore','dropend'));
    const cs=[...tray.querySelectorAll('.card:not(.dragging)')];dr.ref=null;
    for(const c of cs){const r=c.getBoundingClientRect();if(e.clientY<r.top||(e.clientY<=r.bottom&&e.clientX<r.left+r.width/2)){dr.ref=c;break}}
    if(dr.ref)dr.ref.classList.add('dropbefore');else if(cs.length)cs[cs.length-1].classList.add('dropend')});
  addEventListener('pointerup',()=>{if(!dr)return;if(dr.moved){dr.c.style.transform='';dr.c.classList.remove('dragging');tray.querySelectorAll('.dropbefore,.dropend').forEach(x=>x.classList.remove('dropbefore','dropend'));tray.insertBefore(dr.c,dr.ref);SUPPRESS=true;setTimeout(()=>SUPPRESS=false,80);renderPreview()}dr=null})}
initTrayDrag();
function tickSec(){gameT++;$('#gt').textContent=fmtG(gameT);if(PH==='action'&&!PICKING&&!EVOING){phaseT--;$('#pt').textContent=fmt(Math.max(0,phaseT));if(phaseT<=0)resolveTurn()}}
/* ---- LOG VISUAL: sprite pequena + nome colorido; golpes viram "X atacou Y -dano" ---- */
const LI=o=>{try{return o.tower?(o.crystal?MONIMGS[o.legend]:TWIMG[twk(o)]):o.mon?MONIMGS[o.type]:spSrc(o)}catch(e){return null}};
const LNM=o=>o.mon?`<b class="lm">${o.name} #${o.no}</b>`:o.tower?`<b class="lm">${o.crystal?LEGN(o):'Torre '+twName(o)+' T'+(o.tier+1)}</b>`:HN(o);
const LSP=o=>{const u=LI(o);return u?`<img class="ls" src="${u}" alt="">`:''};
const LS=o=>LSP(o)+LNM(o),LT=o=>LNM(o)+LSP(o);
function skillReport(k,sk,msgs,fb){const e=EV;if(PH!=='resolve'||!e){toast(fb);return}
  if(ACTOR&&ACTOR.team===OPP&&!visTok(ACTOR))return;
  const L=[],nmSk=`<span class="lsk">(${sk.name})</span>`,A=LS(k);
  if(e.dmg.length)L.push(`${A} atacou ${e.dmg.map(x=>`${LT(x.t)} <span class="lv">-${x.d}</span>${x.crit?' <span class="lsk">crítico!</span>':''}${x.em>1?' <span class="lsk">super efetivo!</span>':x.em<1?' <span class="lsk">pouco efetivo</span>':''}`).join(', ')} ${nmSk}`);
  if(e.heal.length){const self=e.heal.every(x=>x.t===k);L.push(self?`${A} se curou <span class="lh2">+${e.heal.reduce((a,x)=>a+x.a,0)}</span> ${nmSk}`:`${A} curou ${e.heal.map(x=>`${LT(x.t)} <span class="lh2">+${x.a}</span>`).join(', ')} ${nmSk}`)}
  e.st.forEach(x=>{const S=STATUS[x.s]||{name:x.s};L.push(`${A} causou status <b>${S.icon||S.emoji||''} ${S.name}</b> em ${LT(x.t)} ${nmSk}`)});
  const bd=x=>`<span class="${x.pct<0?'lv':'lh2'}">${x.pct>0?'+':''}${x.pct}% ${BUF_N[x.b]||x.b}</span> por ${x.turns} turno(s)`;
  const grp=(arr,verb,self)=>{const a=arr.filter(x=>x.t===k),o=arr.filter(x=>x.t!==k);if(a.length)L.push(`${A} ${self} com ${a.map(bd).join(', ')} ${nmSk}`);if(o.length)L.push(`${A} ${verb} ${[...new Set(o.map(x=>x.t))].map(t=>`${LT(t)} com ${o.filter(x=>x.t===t).map(bd).join(', ')}`).join('; ')} ${nmSk}`)};
  grp(e.buf.filter(x=>x.pct>=0),'buffou','se buffou');grp(e.buf.filter(x=>x.pct<0),'debuffou','se debuffou');
  const ex=msgs.filter(m=>!e.skip.has(m));
  if(!L.length){log(fb);return}
  L.forEach(x=>log(x));if(ex.length)log(`<span class="lsk">↳ ${ex.join(' · ')}</span>`,'w')}
/* sprite nos nomes de herói que vêm em mensagens de texto antigas */
function decoLog(el){el.querySelectorAll('b.ha,b.he').forEach(b=>{const p=b.previousElementSibling,n=b.nextElementSibling;if((p&&p.classList&&p.classList.contains('ls'))||(n&&n.classList&&n.classList.contains('ls')))return;const nm0=b.textContent.replace(/\s*#\d+$/,''),sd=b.classList.contains('ha')?'blue':'red',o=TOK.find(x=>x.hero&&!x.mon&&!x.tower&&fname(x)===nm0&&sideOf(x.team)===sd);if(o){const u=LI(o);if(u)b.insertAdjacentHTML('beforebegin',`<img class="ls" src="${u}" alt="">`)}})}
function renderLogPanel(){const L=$('#logl');if(!L)return;L.innerHTML='';const add=(t,c)=>{const e=document.createElement('div');e.className='le '+c;e.innerHTML=t;if(c!=='p')decoLog(e);L.append(e)};
  Object.keys(LOGS).map(Number).sort((a,b)=>a-b).slice(PH==='action'?-2:-3).forEach(t=>{add(`Turno ${t}`,'t');LOGS[t].forEach(([x,c])=>add(x,c))});
  if(PH==='action'){add(`— Turno ${turnN}: prévia das ações —`,'g');let any=false;
    TOK.filter(o=>o.team===ME&&!o.dead).forEach(k=>{const p=k.plan,n=`${HN(k)}`;
      k.items.forEach((x,i)=>{if(x&&k.pend[i]){any=true;add(`${n}: comprar ${itN(x)} (reservado)`,'p')}});
      p.items.forEach(q=>{any=true;add(`${n}: ${q.op==='use'?'usar':'descartar'} ${itN(k.items[q.i])}`,'p')});
      p.buffs.forEach(s=>{any=true;add(`${n}: ${skillOf(k,s).name}`,'p')});
      if(p.atk){any=true;add(`${n}: ${p.atk.sk.name}${p.atk.t?' em '+nm(p.atk.t):p.atk.area?' (área)':p.atk.dest!==null?' e saltar para '+nodeLabel(p.atk.dest):''}`,'p')}
      if(p.mv!==null){any=true;add(`${n}: mover para ${nodeLabel(p.mv)}`,'p')}});
    if(!any)add('Nenhuma ação planejada. As ações são resolvidas quando o tempo acabar ou ao finalizar.','w')}
  L.scrollTop=L.scrollHeight}
function renderPreview(){renderLogPanel()}
function renderPlan(){updateCards();const w=$('#wld');if(!w)return;let g=$('#plan');if(!g){g=document.createElementNS(NSV,'g');g.id='plan';g.style.pointerEvents='none';w.insertBefore(g,$('#mons')||$('#wld .tok'))}
  if(PH!=='action'){g.innerHTML='';return}let s='';
  TOK.filter(o=>o.team===ME&&!o.dead).forEach(k=>{const p=k.plan,c=CLASSES[k.hero.cls].c;
    if(p.mv!==null){const n=NODES[p.mv],sp=fspr(k),sc=sp?tokSize(k.hero,k.level)/Math.max(sp.w,sp.h):0,gw=sp?sp.w*sc:56,gh=sp?sp.h*sc:56,fl=sp&&(sideOf(k.team)==='blue'?sp.face==='l':(sp.face==='r'||sp.face==='f'));
      const ms=moveSet(k),pp=ms.dist[p.mv]>0?pathTo(ms,p.mv).map(i=>[NODES[i].x,NODES[i].y]):[k.pos,[n.x,n.y]];pp[0]=[k.pos[0],k.pos[1]];
      s+=`<polyline points="${pp.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 12" opacity=".95"/>${cellSvg(p.mv,'pl',` style="stroke:${c};fill:${c};fill-opacity:.3"`)}<ellipse cx="${n.x}" cy="${n.y+4}" rx="34" ry="12" fill="${c}" fill-opacity=".25" stroke="${c}" stroke-width="3" stroke-dasharray="6 5"/>`+(sp?`<g transform="translate(${n.x} ${n.y})"><image href="${sp.src}" x="${-gw/2}" y="${-gh+8}" width="${gw}" height="${gh}" opacity=".5"${fl?' transform="scale(-1,1)"':''}/></g>`:`<circle cx="${n.x}" cy="${n.y-32}" r="26" fill="${c}" fill-opacity=".3" stroke="${c}" stroke-width="3" stroke-dasharray="6 5"/>`)}
    const a=p.atk;if(a&&a.adir!==null&&a.adir!==undefined&&a.sk.zone)s+=[...zoneCells(k,a.sk,a.adir,true)].map(id=>cellSvg(id,'zn')).join('');
    else if(a){const to=a.t?(a.t.pos||[NODES[a.t.node].x,NODES[a.t.node].y]):a.dest!==null?[NODES[a.dest].x,NODES[a.dest].y]:null;
      s+=to?`<line x1="${k.pos[0]}" y1="${k.pos[1]}" x2="${to[0]}" y2="${to[1]}" stroke="#ff5a4a" stroke-width="4" stroke-dasharray="4 8" opacity=".9"/>${a.t&&a.t.mon?`<text x="${to[0]}" y="${to[1]-27}" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke">#${a.t.no}</text>`:''}`:`<circle cx="${k.pos[0]}" cy="${k.pos[1]}" r="46" fill="none" stroke="#ff5a4a" stroke-width="3" stroke-dasharray="8 6"/>`}});
  g.innerHTML=s}
// ---- resolução do turno
function nextTurn(){resolveTurn()}
const frozen=k=>!!(k.st&&k.st.frozen&&!k.st.frozen.skip);   // congelado: não move, não ataca e NÃO usa itens
const asleep=k=>!!(k.st&&((k.st.sleep&&!k.st.sleep.skip)||(k.st.frozen&&!k.st.frozen.skip)));   // dormindo: não move nem ataca (só pode usar item, ex.: Awakening)
/* Frenzy Plant: aura que acompanha o herói; atinge todo adversário a até aura.sq quadrados nesta resolução e na(s) seguinte(s) */
function auraTick(k){setTimeout(()=>renderPuddles(),0);const A=k.aura;if(!A||k.dead){return}const sk=A.sk,d=bfs(k.node,sk.aura.sq),msgs=[],
  vs=[...TOK.filter(o=>o.team!==k.team&&!o.dead&&!o.clone&&d[o.node]!==undefined&&NODES[o.node].k!=='base'&&NODES[o.node].k!=='basez'),...MONS.filter(m=>!m.dead&&d[m.node]!==undefined),...(BOSS&&!BOSS.dead&&d[BOSS.node]!==undefined?[BOSS]:[])];
  fx(k,'🌿 '+sk.name,'#5fe08a');vs.forEach(t=>hitOne(k,t,sk.power,msgs,sk));if(k.team===ME||visTok(k))log(`${sk.name} de ${HN(k)}: ${vs.length?msgs.join(', '):'nenhum adversário ao alcance'}`,'w');refreshAll()}
async function actorTurn(k){if(k.aura&&!k.dead&&turnN>k.aura.until){k.aura=null;renderPuddles()}const p=k.plan,had=(p.items.length||p.buffs.length||p.atk||p.mv!==null)&&(k.team===ME||visTok(k)),seqT=p.atk||p.buffs.length?'atk':(p.mv!==null?'mv':null);await actorTurn0(k);if(k.hero&&k.hero.passiveSeq&&!k.clone)seqTick(k,seqT);if(k.aura&&!k.dead&&turnN>k.aura.from&&turnN<=k.aura.until)auraTick(k);puddleCheck(k);if(had&&STEP_MS>=50)await wait(TURN.heroMs)}   // +1s de pausa depois da ação de cada herói (TURN.heroMs em data.js)
/* PASSIVA Stronger Sequence (passiveSeq em data.js): 2 turnos seguidos com o mesmo tipo de ação (mover sem atacar / atacar) dão +pct% de Speed / Atk físico por 1 turno e a contagem zera */
function seqTick(k,type){if(k.dead)return;const ok=type&&!asleep(k)&&k.rech!==turnN;if(!ok){k.seq=null;return}
  if(k.seq&&k.seq.t===type)k.seq.n++;else k.seq={t:type,n:1};
  if(k.seq.n>=2){const st=type==='mv'?'spd':'atk',pct=k.hero.passiveSeq.pct,cur=k.buf[st];k.seq=null;if(!cur||cur.pct<pct)k.buf[st]={pct,turns:1,fresh:true};else if(cur.pct===pct){cur.turns=Math.max(cur.turns,1)}
    fx(k,`${k.hero.passive[0]}! +${pct}% ${type==='mv'?'Speed':'Atk'}`,'#7ad0ff');if(k.team===ME||visTok(k))log(`${HN(k)}: ${k.hero.passive[0]} — +${pct}% de ${type==='mv'?'Speed':'Atk físico'} no próximo turno`,'g')}}
async function actorTurn0(k){const p=k.plan;
  if(k.hero&&k.hero.passiveSelfHeal&&!k.dead&&!k.clone)selfHeal(k);
  if(k.air&&!k.dead&&turnN>k.air.at){p.buffs=[];p.atk=null;p.mv=null;p.items=[];await flyStrike(k);return}
  if(k.air&&!k.dead)return;
  if(!(p.items.length||p.buffs.length||p.atk||p.mv!==null||asleep(k)||k.rech===turnN))return;if(frozen(k))p.items=[];const sh=()=>k.team===ME||visTok(k);
  if(sh())await camTo(k.pos[0],k.pos[1]-20);
  for(const q of p.items){if(!k.items[q.i])continue;q.op==='use'?execUse(k,q.i,q):execDrop(k,q.i);if(sh())await wait()}p.items=[];
  if(k.rech===turnN&&!k.dead){p.buffs=[];p.atk=null;p.mv=null;fx(k,'Recarregando… ⏳','#ffd28a');if(sh()){log(`${HN(k)} está recarregando e não pôde agir`,'w');await wait()}return}
  if(asleep(k)){const fz=frozen(k);p.buffs=[];p.atk=null;p.mv=null;fx(k,fz?'Congelado! ❄️':'Zzz… 💤',fz?'#9fe0ff':'#b9a6ff');if(sh()){log(`${HN(k)} está ${fz?'congelado':'dormindo'} e não pôde agir`,'w');await wait()}return}
  const buffsDone=p.buffs.length>0;for(const s of p.buffs){const sk=skillOf(k,s);if(sk){execSkill(k,s,sk,[k]);if(sh())await wait()}}p.buffs=[];
  const a=p.atk;p.atk=null;if((a&&!a.sk.keepMove)||buffsDone||k.nomove===turnN)p.mv=null;
  if(a&&!k.dead&&k.st.para&&RND()*100<(k.st.para.miss!==undefined?k.st.para.miss:50)){   // paralisado: chance de errar qualquer golpe (skill ou ataque básico)
    const sk=a.sk;if(!a.jump){k.mana=Math.max(0,k.mana-(sk.mana||0));k.cd[a.slot]=cdSet(sk)}fx(k,'PARALISADO! ⚡','#ffe14a');if(sh()){log(`${HN(k)} está paralisado e errou ${sk.name}`,'w');await wait();refreshAll()}}
  else if(a&&!k.dead&&k.st.fear&&!k.st.fear.skip&&RND()*100<(k.st.fear.miss!==undefined?k.st.fear.miss:20)){   // com medo: chance de não atacar (a ação planejada é perdida, sem gastar mana nem recarga)
    fx(k,'COM MEDO! 😨','#c9a6ff');if(sh()){log(`${HN(k)} ficou com medo e não atacou`,'w');await wait();refreshAll()}}
  else if(a&&!k.dead){const sk=a.sk;let ok=true;
    if(a.slot==='ult'&&sh())await ultCinema(k,sk);
    if(sk.target==='zone'){if(!zoneAimOk(k,sk,a.adir)){if(sh())log(`${HN(k)}: ${sk.name} sem área válida`,'w');ok=false}else execSkill(k,a.slot,sk,[],{adir:a.adir})}
    else if(sk.target==='jumpbomb')execSkill(k,a.slot,sk,[],{dest:a.dest});
    else if(sk.target==='decoy')ok=await execDecoy(k,a,sh());
    else if(sk.target==='clone')execSkill(k,a.slot,sk,[]);
    else if(sk.target==='ally'||sk.target==='dash'){const tt=a.t;
      if(!tt||tt.dead||(sk.target==='dash'&&hpCur(tt)/hpMax(tt)>sk.condHp)){if(sh())log(`${HN(k)}: ${sk.name} sem alvo válido`,'w');ok=false}   /* vale o que foi definido na Action Phase: o alvo aliado se moveu (ex.: mais rápido)? a skill funciona do mesmo jeito */
      else{execSkill(k,a.slot,sk,[tt],{choice:a.choice});if(sk.target==='ally')TOK.filter(c=>c.clone&&c.owner===k&&!c.dead).forEach(c=>cloneCast(c,sk,a.choice))}}
    else if(sk.target==='grab'){const tt=a.t;
      if(!tt||tt.dead||k.mana<(sk.mana||0)){if(sh())log(`${HN(k)}: ${sk.name} sem alvo válido (já derrotado ou sem mana)`,'w');ok=false}
      else await execGrab(k,a.slot,sk,tt,sh())}
    else{const rg=inRangeSq(k,skSq(k,sk),sk.target==='area'||sk.roar);let ts=[];if(sk.shape==='line')ts=a.dir?lineHits(k,sk,a.dir):[];else if(a.area)ts=rg;else if(a.t&&!a.t.dead)ts=[a.t];   /* alvo definido na Action Phase: acerta mesmo que ele (ou você) tenha se movido antes na ordem de Speed */
      else if(a.t&&a.t.dead&&!a.area&&sk.shape!=='line'){   /* TRANSFERÊNCIA DE GOLPE: o alvo já caiu (ex.: outro Pokémon o derrubou antes na ordem de Speed). O golpe NÃO se perde: vai para o próximo alvo POSSÍVEL (alcance/visão/regras da skill): primeiro no mesmo quadrado do alvo original, depois o mais próximo */
        const o0=a.t.node,A0=NODES[k.node],cs=skCands(k,sk).filter(o=>!o.dead&&o!==a.t).sort((x,y)=>((x.node===o0?0:1)-(y.node===o0?0:1))||(Math.hypot(NODES[x.node].x-A0.x,NODES[x.node].y-A0.y)-Math.hypot(NODES[y.node].x-A0.x,NODES[y.node].y-A0.y))||((y.hero?1:0)-(x.hero?1:0))||((x.id||0)-(y.id||0)));
        if(cs.length){ts=[cs[0]];if(sh())log(`${HN(k)}: o alvo já caiu, ${sk.name} foi redirecionado para ${cs[0].hero&&!cs[0].mon?HN(cs[0]):(cs[0].name||'o próximo alvo')}`,'w')}}
      if(!ts.length){if(sh()){log(`${HN(k)}: ${sk.name} sem alvo (já derrotado)`,'w');if(a.t&&a.t.pos)fx({tower:true,pos:a.t.pos},'MISS','#cfd8e3')}ok=false}else execSkill(k,a.slot,sk,ts)}
    if(ok&&sh())await wait()}
  const to=p.mv;p.mv=null;
  if(to!==null&&!k.dead&&k.st.bind){if(sh())log(`${HN(k)} está preso e não pôde se mover`,'w')}
  else if(to!==null&&!k.dead){
    const ms=moveSet(k);let to2=to;
    if(k.st.confusion&&!k.st.confusion.skip){const opts=Object.keys(ms.dist).map(Number).filter(n=>ms.dist[n]>0).sort((a,b)=>a-b);if(opts.length){to2=opts[Math.floor(RND()*opts.length)];fx(k,'Confuso! 😵','#ff8ad0');if(sh())log(`${HN(k)} está confuso e não obedeceu: foi para outro lugar`,'w')}}
    if(!(ms.dist[to2]>0)){if(sh())log(`${HN(k)}: destino fora de alcance ou bloqueado`,'w')}
    else{const to=to2,path=pathTo(ms,to),dest=snapDest(to),left=MONS.some(m=>!m.dead&&m.node===k.node),AR=arenaOf(k);
      k.path=path;k.node=dest;k.boost=0;k.arrived=turnN;layout();
      {const mp=k.hero.passiveMove,steps=path.length-1;if(mp&&steps>=mp.min&&steps<=mp.max){k.mvb={pct:mp.pct,until:turnN+1};fx(k,mp.name+' +'+mp.pct+'% Atk','#ff9a4a');if(sh())log(`${HN(k)}: ${mp.name} ativado (+${mp.pct}% Atk no próximo turno)`)}}
      if(NODES[dest].bz===BZ(k.team)){healBase(k,true);if(sh())log(`${HN(k)} voltou à base: vida, mana e status restaurados`)}else if(sh())log(`${HN(k)} moveu-se ${path.length-1} quadrado(s) para ${nodeLabel(to)}${left?' e deixou os monstros para trás':''}`);
      if(AR&&!AR.nodes.has(dest)){if(k===AR.by){AR.lost=true;fx(k,'Saiu da arena: buffs perdidos','#ffb86a');if(sh())log(`${HN(k)} saiu da arena e perdeu os buffs (a arena continua)`,'w')}
        else if(k===AR.foe){const dm=dmgCalc(AR.by,k,AR.barrier,AR.sk);if(!immuneSt(k,'burn'))k.st.burn={turns:2,pct:5,by:AR.by,skip:!k.st.burn};fx(k,'Barreira de fogo! 🔥','#ff7a2a');AR.over=true;renderPuddles();if(sh())log(`${HN(k)} atravessou a barreira de fogo: -${dm} e Burn. O duelo terminou`,'w');hurt(k,dm,'hit',AR.by);refreshTok(k)}}
      enterNode(k);pathPass(k,path);renderFog();refreshAll();if(sh()){await camTo(k.pos[0],k.pos[1]-20);await wait(Math.min(1800,(path.length-1)*150+200)*EVS());await wait()}}}}
let NETBUSY=false,OPPORD=[];
async function resolveTurn(){if(PH!=='action')return;if(!ONLINE)return resolveTurn0();
  if(NETBUSY)return;NETBUSY=true;PH='sync';setPhaseUI();const p=$('#ph');p.textContent='Aguardando adversário…';p.className='res';$('#nextTurn').disabled=true;hideMenu();tgt=null;clearTg();
  try{const t=turnN;await NET_X.send('plan/'+t+'/'+ROLE(ME),packMine());const pk=await NET_X.take('plan/'+t+'/'+ROLE(OPP));applyOpp(pk)}catch(e){NETBUSY=false;if(GAMEOVER)return;PH='action';setPhaseUI();console.error(e);return}
  NETBUSY=false;PH='action';return resolveTurn0()}
async function resolveTurn0(){if(PH!=='action')return;if(ONLINE)SEEDR((NETSEED+turnN*1000003)>>>0);
  PH='banner';BPH='resolve';closeShop();hideMenu();tgt=null;clearTg();selId=null;document.querySelectorAll('.tok.sel,#tray .card.sel').forEach(e=>e.classList.remove('sel'));
  setPhaseUI();renderPlan();updateNav();updateShop();renderSkills();await banner('Resolution Phase');PH='resolve';setPhaseUI();
  LOGS[turnN]=[];renderLogPanel();const alive=()=>TOK.filter(o=>!o.dead);
  log(`Turno ${turnN}: resolvendo as ações, um herói por vez`,'g');await wait();
  for(const k of alive())k.items.forEach((x,i)=>{if(x&&k.pend[i]){k.pend[i]=false;if(k.team===ME)log(`${HN(k)} comprou ${itN(x)}`)}});renderSlots();pearlRedirect();
  /* ORDEM DE RESOLUÇÃO: todos os heróis do mapa (os 5 seus e os 5 do adversário) são ordenados juntos pela Speed efetiva
     (nível + itens + buffs + nature). Maior Speed resolve primeiro; empate = ordem da bandeja / sorteio. */
  const aiOrd=ONLINE?OPPORD.map(id=>TOK.find(o=>o.team===OPP&&!o.clone&&o.hero.id===id)).filter(k=>k&&!k.dead):alive().filter(o=>o.team==='r'&&!o.clone).sort(()=>Math.random()-.5);
  const ordAll=(ME==='b'?interleave(mineOrd(),aiOrd):interleave(aiOrd,mineOrd())).sort((a,b)=>stV(b,'spd')-stV(a,'spd'));
  if(ordAll.length>1)log('Ordem por Speed: '+ordAll.filter(o=>!o.dead&&(o.team===ME||visTok(o))).map(o=>`${HN(o)} (${Math.round(stV(o,'spd'))})`).join(' › '),'g');
  for(const k of ordAll){if(k.dead||CRYSTAL_LOST)continue;ACTOR=k;try{await actorTurn(k)}catch(err){console.error('Erro ao resolver a ação de',k&&k.hero&&k.hero.name,err);try{log('⚠ erro interno na ação de '+(k.hero?k.hero.name:'?')+' (ignorada para a partida continuar)','w')}catch(e2){}}ACTOR=null}
  if(CRYSTAL_LOST){renderFog();refreshAll();await wait(Math.round(STEP_MS));return showEnd(CRYSTAL_LOST===OPP)}
  MONS.forEach(m=>{if(!m.dead&&!m.mini&&!TOK.some(o=>!o.dead&&o.node===m.node)){m.dead=true;m.gone=true}})   /* mini boss NÃO some quando ninguém está no quadrado: fica até 'stay' turnos */;MONS=MONS.filter(m=>!m.dead);   // quem saiu do quadrado deixa os monstros para trás: eles somem (e nascem de novo quando alguém pisar lá)
  renderFog();
  const byNode={};MONS.filter(m=>!m.dead).forEach(m=>(byNode[m.node]=byNode[m.node]||[]).push(m));
  for(const nid in byNode){let cm=false;
    for(const m of byNode[nid]){if(m.fresh)continue;const hs=alive().filter(o=>o.node===+nid&&!o.air);if(!hs.length)break;const t=hs[Math.floor(RND()*hs.length)],show=hs.some(o=>o.team===ME);
      if(show&&!cm){cm=true;await camTo(NODES[nid].x,NODES[nid].y-20)}
      try{const msk=monPick(m);
      if((m.st.sleep&&!m.st.sleep.skip)||(m.st.frozen&&!m.st.frozen.skip)){fx(m,m.st.frozen?'Congelado! ❄️':'Zzz… 💤',m.st.frozen?'#9fe0ff':'#b9a6ff');if(show)log(`${m.name} #${m.no} está dormindo`);continue}
      if(m.st.para&&RND()*100<(m.st.para.miss!==undefined?m.st.para.miss:50)){fx(m,'PARALISADO! ⚡','#ffe14a');if(show)log(`${m.name} #${m.no} está paralisado e errou o golpe`)}
      else if(RND()*100<dodgeChance(t)){fx(t,'MISS','#cfd8e3');if(show)log(`${m.name} errou ${HN(t)}`)}
      else monStrike(m,t,msk,show);
      }catch(err){console.error('Erro no ataque de monstro',err)}
      refreshAll();if(show)await wait(Math.round(STEP_MS/2))}}
  for(const o of TOWERS){if(o.dead||o.crystal)continue;const hs=alive().filter(x=>x.team!==o.team&&cheb(x.node,o.node)<=TOWER.range&&x.arrived!==turnN);if(!hs.length)continue;
    const t=hs.slice().sort((a,b)=>hpCur(a)/hpMax(a)-hpCur(b)/hpMax(b))[0],dm=Math.max(1,Math.round(TOWER.dmg*(1-Math.min(.6,defVal(t)/100)))),seen=hs.some(x=>x.team===ME)||visTok(t);
    if(seen)await camTo(NODES[o.node].x,NODES[o.node].y-20);if(seen){playFx({fx:'tower_attack'},t,o);await wait(Math.round(STEP_MS/3))}   /* animação do ataque da torre: fx/tower_attack.png (projétil que sai da torre e acerta o alvo) */
    hurt(t,dm,'hit',o);
    if(seen)log(`${LS(o)} atacou ${LT(t)} <span class="lv">-${dm}</span>`);refreshAll();if(seen)await wait(Math.round(STEP_MS/2))}
  try{await bossPhase(alive)}catch(err){console.error('Erro na fase do boss',err)}
  TOK.filter(c=>c.clone).forEach(c=>{if(c.decoy&&c.owner.dead){removeClone(c);return}if(--c.ttl<=0){removeClone(c);if(!c.decoy||c.team===ME)log(`A cópia de ${HN(c)} desapareceu`,'g')}});
  TOK.forEach(k=>{if(k.dead){delete k.mimic;if(k.deadTurn<turnN&&--k.respawn<=0)reviveHero(k);return}
    if(k.mimic){const M=k.mimic;if((M.copy&&turnN>=M.copy.turn)||(!M.copy&&turnN>=M.from+1)){k.cd[M.slot]=cdSet(M.sk);if(!k.dead&&(k.team===ME||visTok(k))&&M.copy)log(`${HN(k)} perdeu a cópia de ${M.copy.sk.name}`,'w');delete k.mimic}}
    for(const s in k.cd)if(k.cd[s]>0)k.cd[s]--;for(const b in k.buf){if(k.buf[b].fresh)delete k.buf[b].fresh;else if(--k.buf[b].turns<=0)delete k.buf[b]}k.mana=Math.min(manaMax(k),k.mana+MANA_CFG.regen+(k.hero&&!k.clone?Math.round(MANA_CFG.regenPerLevel*((k.level||1)-1)):0));if(k.hero&&!k.clone&&!k.dead){const hr=Math.max(1,Math.round(hpMax(k)*(HP_REGEN.pct+HP_REGEN.perLevel*((k.level||1)-1))/100));k.dmg=Math.max(0,(k.dmg||0)-hr)}   /* regeneração natural por turno (HP e mana crescem com o nível) */
    for(const sn in k.st){if(DOTS.includes(sn)||sn==='regen')continue;const S=k.st[sn];if(S.skip)delete S.skip;else if(--S.turns<=0)delete k.st[sn]}
    {const S=k.st.regen;if(S&&!k.dead){if(S.skip)delete S.skip;else{healTok(k,Math.max(1,Math.round(hpMax(k)*S.pct/100)));if(--S.turns<=0)delete k.st.regen}}}
    for(const sn of DOTS){const S=k.st[sn];if(!S||k.dead)continue;if(S.skip)delete S.skip;else{if(S.pct>0)hurt(k,Math.max(1,Math.round(hpMax(k)*S.pct/100)),sn==='poison'?'poison':'burn',S.by);if(--S.turns<=0)delete k.st[sn]}}if(!k.dead&&!k.clone&&inBz(k))healBase(k,true)});
  MONS.forEach(m=>{m.fresh=false;for(const id in m.cd)if(m.cd[id]>0)m.cd[id]--;for(const sn in m.st){if(DOTS.includes(sn))continue;const S=m.st[sn];if(S.skip)delete S.skip;else if(--S.turns<=0)delete m.st[sn]}for(const sn of DOTS){const S=m.st[sn];if(m.dead||!S)continue;if(S.skip){delete S.skip;continue}hurt(m,Math.max(1,Math.round(m.hpMaxV*S.pct/100)),sn==='poison'?'poison':'burn',S.by);if(m.st[sn]&&--S.turns<=0)delete m.st[sn]}});
  if(BOSS&&!BOSS.dead){for(const id in BOSS.cd)if(BOSS.cd[id]>0)BOSS.cd[id]--;for(const sn in BOSS.st){if(DOTS.includes(sn))continue;const S=BOSS.st[sn];if(S.skip)delete S.skip;else if(--S.turns<=0)delete BOSS.st[sn]}}
  MONS=MONS.filter(m=>!m.dead);refreshAll();renderFog();
  if(typeof mvpSnap==='function')mvpSnap();PH='wait';setPhaseUI();if(ONLINE){log('Sincronizando com o adversário…','w');await netHashCheck()}else{log('Aguardando a resolução do adversário…','w');await wait(TURN.oppDelay);log('O adversário concluiu a resolução.','g');await wait(Math.round(STEP_MS/2))}
  turnN++;PUDDLES=PUDDLES.filter(p=>p.to>=turnN&&pAlive(p));renderPuddles();{const wa=weatherAt(turnN),wb=weatherAt(turnN-1);if(wa&&(!wb||wa.w.id!==wb.w.id||wa.tri!==wb.tri)){log(`${wa.w.icon} ${wa.w.name} chegou ao triângulo ${triName(wa.tri)} por ${wa.left} turno(s): monstros exclusivos nascem na selva e no platô dele`,'g');announce&&announce(`${wa.w.icon} ${wa.w.name}: triângulo ${triName(wa.tri)}`)}renderWeather()}const lv=monLevel();if(lv>monLv){monLv=lv;MONS.forEach(m=>scaleMon(m,lv))}
  if(BOSS&&!BOSS.dead&&BOSS.lvl!==bossLevel()){scaleMon(BOSS,bossLevel());log(`${BOSS.name} subiu para o nível ${BOSS.lvl}`,'w')}
  if(BOSS&&BOSS.dead&&turnN>=BOSS.respawnAt){spawnBoss();log(`${BOSS.name} reapareceu no rio!`,'g')}
  else if(!BOSS&&turnN>=BC().startTurn){spawnBoss();if(BOSS){log(`${BOSS.name} (Nv ${BOSS.lvl}) surgiu no rio!`,'g');announce&&announce(`👁️ ${BOSS.name} surgiu no rio!`)}}
  miniTick();
  if(ONLINE)SEEDR((NETSEED+turnN*7919+13)>>>0);TOK.forEach(k=>{k.plan={mv:null,atk:null,buffs:[],items:[]}});if(!ONLINE)aiPlan();updateCards();
  PH='banner';BPH='action';$('#tn').textContent=`Turno ${turnN}`;setPhaseUI();refreshAll();renderPlan();renderFog();updateNav();renderSlots();renderLogPanel();
  await banner('Action Phase');PH='action';phaseT=TURN.actionSecs;setPhaseUI();showPicks();renderPlan();renderPreview();toast(`Turno ${turnN} · Action Phase`)}
/* FIM DE PARTIDA por cristal: a vitória é de quem derruba o cristal da base adversária */
function showEnd(won){GAMEOVER=true;PH='over';try{clearInterval(timerId)}catch(e){}if(typeof NET_FINISH==='function')NET_FINISH();
  if(typeof mvpHasActivity==='function'&&mvpHasActivity()){mvpOpen(won?ME:OPP,won);return}   /* partida com ações: tela do MVP (mvp.js); sem ação nenhuma: só o aviso abaixo com 'Voltar ao menu' */
  const o=document.createElement('div');o.id='endov';o.style.cssText='position:fixed;inset:0;z-index:400;background:rgba(2,4,14,.86);display:flex;align-items:center;justify-content:center';
  o.innerHTML=`<div class="rbox" style="min-width:320px;padding:30px 38px;border:1px solid var(--brass);border-radius:6px;background:linear-gradient(180deg,#121a28,#0a0f19);color:#fff;text-align:center;box-shadow:0 10px 50px #000"><div style="font-size:40px;font-weight:800;color:${won?'#f0cf7a':'#ff8a8a'};text-shadow:0 0 22px rgba(240,200,90,.45)">${won?'Vitória!':'Derrota'}</div><p style="margin:10px 0 18px;opacity:.9;font-size:18px">${won?'Você derrotou o '+LEGN(TOWERS.find(t=>t.crystal&&t.team===OPP)||{})+' adversário.':'O seu '+LEGN(TOWERS.find(t=>t.crystal&&t.team===ME)||{})+' foi derrotado.'}</p><button class="btn" id="endok">Voltar ao menu</button></div>`;
  document.body.appendChild(o);o.querySelector('#endok').onclick=()=>{o.remove();GAMEOVER=false;const q=$('#quit');if(ONLINE&&typeof NET_LEAVE==='function'){q&&q.click();NET_LEAVE();show('lobby')}else if(q)q.click()}}
function testEnemy(same){if(ONLINE)return toast('Este botão de teste só funciona offline (ele dessincronizaria a partida online)');const k=selTok();if(!k)return toast('Selecione um herói para posicionar o inimigo de teste');
  const al=TOK.filter(o=>o.team==='r'&&!o.dead);if(!al.length)return toast('Sem inimigos vivos');
  const near=bfs(k.node,1),en=al.find(o=>near[o.node]===undefined)||al[0],nb=[...ADJ[k.node]].filter(openK);
  en.node=same||!nb.length?k.node:nb[Math.floor(Math.random()*nb.length)];en.inBase=false;layout();renderFog();toast(`${HN(en)} (inimigo) posicionado ${same?'no mesmo ponto de':'ao lado de'} ${HN(k)}`)}
let BL=[];
/* INFO DO ADVERSÁRIO: clicar num herói adversário visível mostra no quadro Batalha só o que se pode observar (nome, nível, HP, tipos, status e buffs/debuffs) */
let FOE=null;
function foeBlock(){const o=FOE&&TOK.find(x=>tkey(x)===FOE&&x.team!==ME&&!x.clone&&!x.dead&&visTok(x));document.querySelectorAll('.tok.foe-sel').forEach(e=>e.classList.remove('foe-sel'));if(!o){FOE=null;return''}
  const el=document.querySelector(`.tok[data-key="${tkey(o)}"]`);if(el)el.classList.add('foe-sel');
  const hp=hpCur(o),mx=hpMax(o),r=Math.max(0,hp/mx),col=r>.5?'#4caf63':r>.25?'#e6bd36':'#e0463c',ch=a=>a.length?`<div class="ch">${a.join('')}</div>`:'';
  const ty=(typesOf(o)||[]).map(x=>`<span style="background:${(TYPES[x]||{}).c||'#555'};color:#fff">${(TYPES[x]||{n:x}).n}</span>`),
   chips=stList(o).map(x=>`<span class="${x.dn?'dn':''}" data-tip="${escA(x.t)}">${x.e} ${x.n}</span>`);
  return `<div class="foe" style="--cc:${CLASSES[o.hero.cls].c}"><button class="fx" id="foex" title="Fechar">×</button><img src="${spSrc(o)}" alt=""><div class="fi"><b>${fname(o)} <small>Nv ${o.level}</small></b><div class="hpb"><i style="width:${r*100}%;background:${col}"></i></div><small>HP ${hp}/${mx}</small>${ch(ty)}${ch(chips)}</div></div>`}
/* ===== BARRA DE BATALHA (protótipo): faixa horizontal acima do rodapé. Esquerda→direita: alvos possíveis (TODOS ficam visíveis; em cinza quando a skill escolhida não os alcança, informando quem alcança) | divisória | as 4 skills.
   Some quando só há movimento planejado (botão ⚔ Skills a traz de volta). ===== */
let BBHIDE=false,BBFORCE=false,BBK=null;
const BB_TGT=['enemy','area','grab','zone'];
const selSkOf=k=>{const r=tgt&&tgt.k===k&&tgt.sk?{sk:tgt.sk,slot:tgt.slot}:(k.plan.atk?{sk:k.plan.atk.sk,slot:k.plan.atk.slot}:null);return r&&BB_TGT.includes(r.sk.target)?r:null};
/* este golpe PODE atingir o alvo o (se for escolhido/mirado)? */
function skReach(k,sk,o){if(!sk||!BB_TGT.includes(sk.target))return false;try{
  if(sk.isUlt&&(o.mon||o.tower||o.boss))return false;
  if(sk.target==='zone'){const Z=sk.zone;if(Z.auto)return zoneHits(k,sk,k.node).includes(o);if(Z.shape==='burst'){const d=bfs(k.node,Z.range||3);return Object.keys(d).map(Number).some(c=>d[c]>0&&zoneHits(k,sk,c).includes(o))}return DIRS8.some(dd=>zoneHits(k,sk,dd).includes(o))}
  return skCands(k,sk).includes(o)}catch(e){return false}}
const bbReachSq=(k,sk)=>{if(sk.target==='zone'){const Z=sk.zone;return Z.shape==='burst'?(Z.range||0)+(Z.r||Math.ceil((Z.size||2)/2)):(Z.from===undefined?1:Z.from)+(Z.len||1)}return skSq(k,sk)};
const effOf=(sk,o,k)=>{if(!sk||!(sk.power>0))return null;let m=1;if(sk.type)try{m=typeMult(sk,o,k)}catch(e){}return m===0?{c:'no',t:'Não afeta'}:m>=2?{c:'sup',t:m>=4?'Super efetivo x4':'Super efetivo'}:m<1?{c:'res',t:m<=.25?'Muito pouco efetivo':'Pouco efetivo'}:{c:'nrm',t:'Dano normal'}};
function renderSkills(){const p=$('#skills'),k=selTok();if(!p)return;const FB=foeBlock(),op=$('#bbOpen');
  const kk=k?tkey(k):null;if(kk!==BBK){BBK=kk;BBHIDE=false;BBFORCE=false}
  if(op){op.onclick=()=>{BBHIDE=false;BBFORCE=true;renderSkills()};op.style.display='none'}
  const wire=()=>{const fx0=p.querySelector('#foex');if(fx0)fx0.onclick=()=>{FOE=null;renderSkills()}};
  if(!k){p.classList.toggle('off',!FB);p.innerHTML=FB?`<div class="bt-fb">${FB}</div>`:'';wire();return}
  const show=!!FB||(!BBHIDE&&(k.plan.mv===null||BBFORCE||!!tgt));
  if(!show){p.classList.add('off');p.innerHTML='';if(op)op.style.display='';return}
  p.classList.remove('off');
  const am=tgt&&tgt.k===k&&tgt.mode==='ally',SEL=am?null:selSkOf(k);
  const usable=SLOTS.map(([s])=>[s,skillOf(k,s)]).filter(([s,sk])=>sk&&k.level>=(SKILL_UNLOCK[s]||1)&&BB_TGT.includes(sk.target)&&(sk.power||sk.status||sk.buff||sk.pull||sk.push));
  const sq=Math.max(skSq(k,SKILL_BASIC),tgt&&tgt.k===k?(tgt.sq||0):0,...usable.map(([s,sk])=>bbReachSq(k,sk)));
  const opp=am?candOf(tgt):inRangeSq(k,sq,true).filter(o=>!(o.mon&&!o.boss&&!o.mini)||(o.node===k.node)||(SEL&&skReach(k,SEL.sk,o)&&(Math.max(Math.abs(NODES[k.node].r-NODES[o.node].r),Math.abs(NODES[k.node].c-NODES[o.node].c))<=1))),grp=TOK.filter(o=>o.team===ME&&o.node===k.node&&!o.dead&&!o.clone);
  const dist=o=>{const A=NODES[k.node],B=NODES[o.node];return Math.max(Math.abs(A.r-B.r),Math.abs(A.c-B.c))};
  const nmSk=(s,sk)=>s==='basic'?'Ataque':sk.name,reachNames=o=>usable.filter(([s,sk])=>skReach(k,sk,o)).map(([s,sk])=>nmSk(s,sk));
  const info=new Map();opp.forEach(o=>info.set(o,{names:am?[]:reachNames(o),ok:am?true:(SEL?skReach(k,SEL.sk,o):null)}));
  BL=opp.slice().sort((a,b)=>{const rk=o=>(o.hero&&!o.tower)?0:(o.tower||o.boss)?1:2,ia=info.get(a),ib=info.get(b),oa=ia.ok===false?1:0,ob=ib.ok===false?1:0;return oa-ob||rk(a)-rk(b)||dist(a)-dist(b)});
  {const pt=[];if(k.plan.atk){const a=k.plan.atk;[a.t,...(a.ts||[])].forEach(t=>{if(t&&!t.dead&&!BL.includes(t)){pt.push(t);info.set(t,{names:reachNames(t),ok:true})}})}BL.push(...pt)}
  const cand=tgt&&tgt.k===k&&tgt.mode!=='node'?candOf(tgt):[];
  const where=(inBz(k)?'Base':({lane:'Lane',jungle:'Selva',river:'Rio'})[NODES[k.node].k])+(elevOf(k)?' · '+elevTxt(elevOf(k)):'');
  const mark=o=>{const a=TOK.filter(h=>h.team===ME&&!h.dead&&h.plan.atk&&h.plan.atk.t===o);
    return{cls:(k.plan.atk&&k.plan.atk.t===o)?' picked':a.length?' picked2':'',html:a.length?`<span class="pkr">${a.map(h=>`<img src="${fimg(h)}" title="${fname(h)}" alt="">`).join('')}</span>`:''}};
  const tyPill=x=>{const T=TYPES[x]||{n:x,c:'#555'};return `<span class="tyb" style="--tc:${T.c}"><img src="types/${x}.png" alt="" onerror="this.remove()">${T.n}</span>`};
  const card=(o,i)=>{const hp=hpCur(o),mx=hpMax(o),tg=cand.includes(o),f=Math.max(0,Math.min(1,hp/mx)),col=f>.5?'#4caf63':f>.25?'#e6bd36':'#e0463c',I=info.get(o)||{names:[],ok:null},isH=!!(o.hero&&!o.tower&&!o.mon),
      src=o.tower?(o.crystal?MONIMGS[o.legend]:TWIMG[twk(o)]):o.mon?MONIMGS[o.type]:spSrc(o),nm0=o.tower?(o.crystal?LEGN(o):'Torre T'+(o.tier+1)):o.mon?o.name+' #'+o.no:fname(o),lvl=o.tower?(o.crystal?'Nv 20':''):'Nv '+(o.mon?o.lvl:o.level),
      tys=o.tower?[]:(typesOf(o)||[]),tip=o.mon?tys.map(x=>TYPES[x]?TYPES[x].n:x).join('/')+' · ATK '+o.atk+' · Sp.Atk '+o.spatk+' · Def '+o.def+' · Sp.Def '+o.spdef:'',
      its=(isH&&o.team!==ME&&o.items)?`<div class="bbit">${Array.from({length:typeof ITEM_SLOTS!=='undefined'?ITEM_SLOTS:4},(_,q)=>{const it=o.items[q]&&ITEMS.find(x=>x.id===o.items[q]);return `<span title="${it?it.name:'vazio'}">${it?(it.img?`<img src="${it.img}" alt="">`:`<b style="color:${it.col||'#fff'}">${it.ab||'?'}</b>`):''}</span>`}).join('')}</div>`:'';
    let ib='';if(I.ok===false)ib=`<div class="bbi blk"><b>🚫 Fora de alcance</b><small>${I.names.length?'Alcança: '+I.names.join(', '):'Nenhuma skill alcança'}</small></div>`;
    else if(SEL){const e=effOf(SEL.sk,o,k);ib=e?`<div class="bbi e-${e.c}"><b>${e.t}</b><small>${SEL.slot==='basic'?'Ataque':SEL.sk.name}</small></div>`:`<div class="bbi nsel"><b>${SEL.sk.name}</b><small>sem dano direto</small></div>`}
    else if(!am)ib=`<div class="bbi nsel"><b>${I.names.length?'Alcançam':'Sem alcance'}</b><small>${I.names.length?I.names.join(' · '):'nenhuma skill agora'}</small></div>`;
    const mk=mark(o);
    return `<div class="bbc${tg?' tg':''}${I.ok===false?' out':''}${mk.cls}" data-i="${i}" title="${escA((tip?tip+' · ':'')+'HP '+hp+'/'+mx)}"${o.hero?` style="--cc:${CLASSES[o.hero.cls].c}"`:''}><span class="stt">${stIcons(o)}</span>${mk.html}<div class="bbh"><img class="oi" src="${src}" alt=""><div class="bbn"><b${isH&&o.team!==ME?` class="tk-${sideOf(o.team)}"`:''}>${nm0}</b><small>${lvl}${o.node!==k.node?' · a '+dist(o)+' sq':' · aqui'}</small><div class="bbty">${tys.map(tyPill).join('')}</div></div></div><div class="hpb"><i style="width:${f*100}%;background:${col}"></i><span class="hpt">${hp}/${mx}</span></div>${its}${ib}</div>`};
  const act=k.plan.mv!==null||k.plan.atk||k.plan.buffs.length;
  p.innerHTML=`<div class="bbl"><div class="bbw">⚔ ${where}</div><div class="acs"><em class="ac${k.plan.mv!==null?' plan':''}">Mover${k.plan.mv!==null?' ✓':''}</em><em class="ac${(k.plan.atk||k.plan.buffs.length)?' plan':''}">Ação${(k.plan.atk||k.plan.buffs.length)?' ✓':''}</em></div>${(act||k.plan.items.length||tgt)?'<button class="mini" id="clrp" title="Cancela o movimento e a ação planejados (e a skill em escolha) deste herói">limpar ação</button>':''}${grp.length>1?`<div class="grp">${grp.map(o=>`<div class="pf${o===k?' me':''}" data-id="${o.hero.id}" style="--cc:${CLASSES[o.hero.cls].c}" title="${fname(o)}"><img src="${fimg(o)}" alt=""><span class="stt">${stIcons(o)}</span></div>`).join('')}</div>`:''}</div>`+
   `${FB?`<div class="bt-fb">${FB}</div>`:''}<div class="bt-top bbt">${BL.length?BL.map(card).join(''):'<div class="sk0">Nenhum alvo por perto</div>'}</div><div class="bb-div"></div><div class="skbar">`+
   SLOTS.map(([s])=>{const sk=skillOf(k,s),dj=!!(sk&&sk.target==='decoy'&&decoyOf(k)),cd=dj?0:(k.cd[s]||0),un=SKILL_UNLOCK[s]||1,lv=k.level<un,nm2=sk&&!lv&&!cd&&!dj&&(sk.mana||0)>k.mana;return `<div class="skw"><button class="sk ${dj?'jump ':''}${!sk?'lock basic':s==='basic'?'basic':s==='ult'?'ult':'atk'}${lv?' lv':''}${cd>0?' cd':''}${nm2?' nm':''}${((k.plan.atk&&k.plan.atk.slot===s)||k.plan.buffs.includes(s))?' planned':''}${(tgt&&tgt.k===k&&tgt.slot===s)?' picking':''}" data-s="${s}" style="--bc:${btnCol(k.hero,s,sk)}">${(sk&&skImg(sk,s))?`<span class="sn">Ataque</span><span class="sf"><img class="sico" src="${skImg(sk,s)}" style="--is:${skScale(sk,s)}" alt=""></span>`:`<span class="sn">${sk&&!lv?sk.name:'Em breve'}</span><span class="sf">${lv?'':fxImg(sk,false)}</span>`}${cd>0?`<i>${cd}</i>`:''}${dj?`<em class="mn jp">⤴ saltar</em>`:sk&&sk.mana&&!lv?`<em class="mn">${sk.mana}</em>`:''}</button></div>`}).join('')+`</div><button class="bbx" id="bbx" title="Fechar a barra">×</button>`;
  fxHook(p);
  p.querySelectorAll('.sk').forEach(b=>{const s=b.dataset.s;b.onclick=()=>useSkill(k,s,b)});
  p.querySelectorAll('.bbc').forEach(e=>e.onclick=()=>{const o=BL[+e.dataset.i],I=info.get(o);if(I&&I.ok===false&&SEL)return toast(`${SEL.slot==='basic'?'Ataque':SEL.sk.name} não alcança ${o.mon?o.name:o.tower?'a torre':fname(o)}${I.names.length?' · alcança: '+I.names.join(', '):''}`);oppClick(o)});
  {const bt=p.querySelector('.bt-top');if(bt&&window._btS)bt.scrollLeft=window._btS;if(bt)bt.onscroll=()=>{window._btS=bt.scrollLeft}}
  wire();
  p.querySelectorAll('.pf').forEach(e=>e.onclick=()=>{if(+e.dataset.id!==k.hero.id)select(+e.dataset.id)});
  const bx=p.querySelector('#bbx');if(bx)bx.onclick=()=>{BBHIDE=true;BBFORCE=false;renderSkills()};
  const cp=p.querySelector('#clrp');if(cp)cp.onclick=()=>{k.plan={mv:null,atk:null,buffs:[],items:[]};tgt=null;clearTg();renderPlan();renderPreview();renderSlots();updateNav();renderSkills()}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&tgt){tgt=null;clearTg();updateNav();renderSkills();toast('Ação cancelada')}});
$('#nextTurn').onclick=nextTurn;$('#testEn').onclick=()=>testEnemy(false);
let MONS=[],monId=0,waveNo=0,monLv=1;
const lvStat=(h,key,lv)=>Math.max(1,Math.round(formAt(h,lv).st[key]*.2*(1+XP.statGrowth*(lv-1))));
const ohp=f=>{f=Math.max(0,Math.min(1,f));const c=f>.5?'#5fe08a':f>.25?'#f0c93a':'#ff5a4a';return `<svg class="ohp" viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="1" y="1" width="98" height="98" rx="7" pathLength="100" fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-dasharray="${(f*100).toFixed(1)} 100"/></svg>`};
const xpNeed=l=>Math.round(XP.base*Math.pow(XP.factor,l-1)),monLevel=()=>1+Math.floor((turnN-1)/MONSTER.turnsPerLevel),rint=(a,b)=>a+Math.floor(RND()*(b-a+1));
const canAct=(k,t)=>!k.acted[t]||k.extra[t]>0;
function spend(k,t){if(!k.acted[t])k.acted[t]=true;else if(k.extra[t]>0)k.extra[t]--}
function moveBlock(k){if(PH!=='action')return 'Aguarde a fase de ação';if(k.dead)return 'Herói derrotado';if(k.air)return 'Em voo: cai sozinho sobre o alvo no próximo turno';if(k.rech===turnN)return 'Recarregando: neste turno não pode se mover nem atacar';if(k.nomove===turnN)return 'Sem mover: o último golpe deixou o herói parado neste turno';if(asleep(k))return frozen(k)?'Congelado: não pode se mover':'Dormindo: não pode se mover (use Awakening para acordar)';if(k.st.bind)return `Preso (${(STATUS.bind||{name:'Preso'}).name}): não pode se mover por mais ${k.st.bind.turns} turno(s)`;if(k.plan.atk&&['jumpbomb','dash'].includes(k.plan.atk.sk.target))return 'A skill planejada já define a posição neste turno';if(k.plan.atk||k.plan.buffs.length)return 'Ação já planejada: no turno a criatura OU se move OU age (limpe o plano para mover)';return ''}
const tgEl=o=>o.tower?document.querySelector(`.twr[data-i="${TOWERS.indexOf(o)}"]`):o.boss?document.querySelector('.bossg'):o.mon?document.querySelector(`.mon[data-node="${o.node}"]`):document.querySelector(`.tok[data-key="${tkey(o)}"]`);
/* ---------- MONSTROS DO MAPA (MONSTER_TYPES em data.js) ----------
   Sem "chance" = monstro comum: forma o bando (MONSTER.count) e é sorteado entre os comuns (peso = weight, padrão 1).
   Com "chance" (0 a 1) = bônus: a cada ponto novo rola a chance de surgir mais um junto do bando. */
const MONSTER_ALL=Object.keys(MONSTER_TYPES).filter(k=>!MONSTER_TYPES[k].boss&&!MONSTER_TYPES[k].mini&&!MONSTER_TYPES[k].wx);   // boss:true = não nasce nos bandos
['kyogre','groundon'].forEach(k=>{if(!MONIMGS[k])MONIMGS[k]=MONIMGS.monster});
Object.keys(MONSTER_TYPES).forEach(k=>{if(!MONIMGS[k])MONIMGS[k]=MONIMGS[MONSTER_TYPES[k].chance===undefined?'monster':'lizard']||MONIMGS.monster});   // sem arquivo em MONSTER_ART usa a imagem embutida
/* Sorteio do bando: o ponto recebe SEMPRE entre MONSTER.count[0] e [1] monstros (ou MONSTER.zoneCount[zona]). Cada vaga sorteia um tipo entre os monstros da ZONA do ponto (lane/river/jungle, campo "zones"):
   1) cada tipo com "chance" tem essa probabilidade de ocupar a vaga (se a soma passar de 1, é normalizada);  2) o resto da vaga é sorteado entre os sem "chance" pelo "weight". */
const zoneOf=node=>ELEV[node]>0?'highground':NODES[node].k;   // zona do quadrado: lane, river, jungle ou highground (platô)
function packPool(kind){const ok=MONSTER_ALL.filter(t=>{const z=MONSTER_TYPES[t].zones;return !z||z.includes(kind)});return ok.length?ok:MONSTER_ALL}
function pickType(pool){const rare=pool.filter(t=>MONSTER_TYPES[t].chance!==undefined),com=pool.filter(t=>MONSTER_TYPES[t].chance===undefined);
  let sum=rare.reduce((s,t)=>s+MONSTER_TYPES[t].chance,0),sc=sum>1?1/sum:1,r=RND();
  for(const t of rare){r-=MONSTER_TYPES[t].chance*sc;if(r<0)return t}
  if(!com.length)return rare[0];const ws=com.reduce((s,t)=>s+(MONSTER_TYPES[t].weight||1),0);let x=RND()*ws;
  for(const t of com){x-=MONSTER_TYPES[t].weight||1;if(x<=0)return t}return com[0]}
const countFor=t=>{const L=MONSTER.countByTurn;if(L){const e=L.find(x=>t<=x.to);if(e)return e.c}return MONSTER.count};

/* ===== CLIMA (WEATHERS / WEATHER_CFG em data.js) =====
   Tudo é calculado a partir do turno e de uma semente (WSEED), sem estado extra: os dois jogadores online obtêm exatamente o mesmo clima.
   Triângulos em ordem horária (visto do lado azul): 0 esquerda · 1 cima · 2 direita · 3 baixo. A cada 'duration' turnos o clima passa ao triângulo seguinte. */
let WSEED=1,WSEQ=[],WTRI0=0,WXKEY='';
const wxHash=(a,b)=>{let h=(a^Math.imul(b+1,0x9E3779B1))>>>0;h=Math.imul(h^(h>>>15),0x85EBCA6B)>>>0;h=Math.imul(h^(h>>>13),0xC2B2AE35)>>>0;return (h^(h>>>16))>>>0};
function wxInit(seed){WSEED=seed>>>0;WSEQ=[];WTRI0=wxHash(WSEED,777)%4;WXKEY=''}
function wxBlock(t){const c=WEATHER_CFG,s=c.startTurn||1;return Math.max(0,Math.floor((t-s)/c.duration))}
function wxIdAt(b){while(WSEQ.length<=b){const i=WSEQ.length,prev=i?WSEQ[i-1]:null,ok=WEATHERS.filter(w=>w.id!==prev);WSEQ.push(ok[wxHash(WSEED,i+1)%ok.length].id)}return WSEQ[b]}
function weatherAt(t){const c=WEATHER_CFG;if(t<(c.startTurn||1)||!WEATHERS.length)return null;const b=wxBlock(t),w=WEATHERS.find(x=>x.id===wxIdAt(b));return w?{w,tri:(WTRI0+b)%4,b,left:c.duration-((t-(c.startTurn||1))%c.duration)}:null}
function triOf(node){const n=NODES[node],u=n.c/(FC-1),v=n.r/(FR-1);if(u<Math.min(v,1-v))return 0;if(v>Math.max(u,1-u))return 1;if(u>Math.max(v,1-v))return 2;return 3}
const weatherHere=node=>{const z=zoneOf(node);if(z!=='jungle'&&z!=='highground')return null;const a=weatherAt(turnN);return a&&triOf(node)===a.tri?{w:a.w,z}:null};   // selva plana e platô dentro do triângulo com clima (cada zona tem os seus monstros do clima)
const weatherPool=(w,z)=>{const p=Object.keys(MONSTER_TYPES).filter(k=>MONSTER_TYPES[k].wx===w.id&&(MONSTER_TYPES[k].wz||'jungle')===z);return p.length?p:packPool(z)};
const TRI_N=['Esquerda','Cima','Direita','Baixo'],triName=i=>TRI_N[(i+(SIDE==='red'?2:0))%4];   // nome na tela de quem joga (o lado vermelho vê o mapa girado)
function triPoly(i){const C=[(BLUE[0]+RED[0])/2,(BLUE[1]+RED[1])/2],P=[[BLUE,TLC],[TLC,RED],[RED,BRC],[BRC,BLUE]][i];return [P[0],P[1],C]}
function wxParticles(fx,bb){const [x0,y0,x1,y1]=bb,w=x1-x0,h=y1-y0,R=Math.random,P=[];const rx=()=>x0+R()*w,ry=()=>y0+R()*h;let s='';
  const add=(h2)=>{s+=h2};
  if(fx==='rain')for(let i=0;i<34;i++){const x=rx(),y=ry(),d=(.55+R()*.5).toFixed(2),dl=(-R()*1.2).toFixed(2);add(`<line class="wxp wx-fall" x1="${x}" y1="${y}" x2="${x-6}" y2="${y+26}" stroke="#cfe8ff" stroke-width="3" stroke-linecap="round" opacity=".8" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
  else if(fx==='snow')for(let i=0;i<30;i++){const d=(4+R()*3).toFixed(1),dl=(-R()*6).toFixed(1);add(`<circle class="wxp wx-snow" cx="${rx()}" cy="${ry()}" r="${(2.5+R()*3.5).toFixed(1)}" fill="#fff" opacity=".7" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
  else if(fx==='sand')for(let i=0;i<30;i++){const x=rx(),y=ry(),d=(.9+R()*.9).toFixed(2),dl=(-R()*2).toFixed(2);add(`<line class="wxp wx-sand" x1="${x}" y1="${y}" x2="${x+38}" y2="${y+3}" stroke="#f0d28a" stroke-width="2.6" stroke-linecap="round" opacity=".5" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
  else if(fx==='night')for(let i=0;i<22;i++){const d=(1.6+R()*2.4).toFixed(1),dl=(-R()*4).toFixed(1);add(`<circle class="wxp wx-star" cx="${rx()}" cy="${ry()}" r="${(1.8+R()*2.4).toFixed(1)}" fill="#e8ecff" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
  else if(fx==='sun'){const cx=x0+w*.5,cy=y0+h*.45;add(`<circle class="wxp wx-glow" cx="${cx}" cy="${cy}" r="${Math.min(w,h)*.55}" fill="url(#wxsun)"/>`);for(let i=0;i<16;i++){const d=(2+R()*2.4).toFixed(1),dl=(-R()*4).toFixed(1);add(`<circle class="wxp wx-star" cx="${rx()}" cy="${ry()}" r="${(2+R()*2.5).toFixed(1)}" fill="#fff3b0" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}}
  else if(fx==='magnet'){for(let i=0;i<5;i++){const d=(3+R()*1.5).toFixed(1),dl=(-R()*4).toFixed(1);add(`<circle class="wxp wx-ring" cx="${rx()}" cy="${ry()}" r="30" fill="none" stroke="#9fb0ff" stroke-width="3" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
    for(let i=0;i<3;i++){const x=rx(),y=ry(),dl=(-R()*5).toFixed(1);add(`<polyline class="wxp wx-zap" points="${x},${y} ${x+14},${y+18} ${x-4},${y+30} ${x+12},${y+54}" fill="none" stroke="#e4ebff" stroke-width="3" stroke-linejoin="round" style="animation-delay:${dl}s"/>`)}}
  else if(fx==='wind')for(let i=0;i<14;i++){const x=rx(),y=ry(),d=(1.8+R()*1.4).toFixed(2),dl=(-R()*3).toFixed(2);add(`<path class="wxp wx-wind" d="M${x} ${y} q 22 -14 44 0 t 44 0 t 44 0" fill="none" stroke="#e8fbff" stroke-width="2.6" stroke-linecap="round" opacity=".55" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
  else if(fx==='swarm')for(let i=0;i<46;i++){const d=(1.4+R()*2.2).toFixed(1),dl=(-R()*4).toFixed(1);add(`<circle class="wxp wx-bug" cx="${rx()}" cy="${ry()}" r="${(2+R()*2.6).toFixed(1)}" fill="#14210a" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
  else if(fx==='toxic')for(let i=0;i<22;i++){const d=(3+R()*3).toFixed(1),dl=(-R()*6).toFixed(1);add(`<circle class="wxp wx-rise" cx="${rx()}" cy="${ry()}" r="${(4+R()*7).toFixed(1)}" fill="#c36be6" opacity=".4" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}
  return s}
const nodeAtXY=(x,y)=>{const n=NODES.find(q=>Math.abs(q.x-x)<CW*.45&&Math.abs(q.y-y)<CH*.45);return n?n.id:null};
function renderWeather(){const w=$('#wld');if(!w)return;const a=weatherAt(turnN),key=a?`${a.w.id}|${a.tri}|${SIDE}|${W}|${FC}`:'none';
  let g=$('#wxl');if(g&&g.dataset.k===key){wxHud(a);return}
  if(g)g.remove();if(!a){wxHud(null);return}
  g=document.createElementNS(NSV,'g');g.id='wxl';g.dataset.k=key;g.style.pointerEvents='none';
  const poly=triPoly(a.tri),xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),bb=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  /* triângulo pontilhado (como antes), encolhido em direção ao centro até a borda inteira caber só em selva/platô (sem pegar lane, rio ou base) */
  const okPt=(x,y)=>{const id=nodeAtXY(x,y);return id!==null&&(NODES[id].k==='jungle')},cen0=[(xs[0]+xs[1]+xs[2])/3,(ys[0]+ys[1]+ys[2])/3];
  const sc0=f=>poly.map(p=>[cen0[0]+(p[0]-cen0[0])*f,cen0[1]+(p[1]-cen0[1])*f]),fits=f=>{const q=sc0(f);let ok=0,n=0;for(let e=0;e<3;e++){const A=q[e],B=q[(e+1)%3];for(let t=0;t<=30;t++){const u=t/30;n++;if(okPt(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u))ok++}}return ok/n>=.72};   /* 72% da borda em selva (as pontas do triângulo tocam a lane) */
  let lo=.3,hi=1,best=.3;for(let it=0;it<9;it++){const m=(lo+hi)/2;if(fits(m)){best=m;lo=m}else hi=m}
  const rin=f=>{const q=sc0(f),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),A=Math.abs((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]))/2,pp=(d(q[0],q[1])+d(q[1],q[2])+d(q[2],q[0]))/2;return A/pp};best=Math.min(1,best*(rin(best)+CH)/rin(best));   /* +1 quadrado de expansão */
  const P2=sc0(best),pts=P2.map(p=>p.join(',')).join(' '),cen=[(P2[0][0]+P2[1][0]+P2[2][0])/3,(P2[0][1]+P2[1][1]+P2[2][1])/3];
  const bb2=[Math.min(...P2.map(p=>p[0])),Math.min(...P2.map(p=>p[1])),Math.max(...P2.map(p=>p[0])),Math.max(...P2.map(p=>p[1]))];
  g.innerHTML=`<defs><clipPath id="wxc"><polygon points="${pts}"/></clipPath><radialGradient id="wxsun"><stop offset="0" stop-color="#fff0a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd04a" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#wxc)"><rect x="${bb2[0]}" y="${bb2[1]}" width="${bb2[2]-bb2[0]}" height="${bb2[3]-bb2[1]}" fill="${a.w.tint}" opacity="${Math.min(.5,a.w.tintA*1.5)}"/>${wxParticles(a.w.fx,bb2)}</g><polygon points="${pts}" fill="none" stroke="${a.w.col}" stroke-width="7" stroke-dasharray="30 16" opacity=".75"/><text x="${cen[0]}" y="${cen[1]}" text-anchor="middle" font-size="64" opacity=".7" style="paint-order:stroke;stroke:#0008;stroke-width:6px">${a.w.icon}</text>`;
  const rel=$('#relief');if(rel)rel.after(g);else w.prepend(g);wxHud(a)}
function wxPanel(a,nb){const p=$('#wxp .wxr');if(!p)return;
  const items=w=>{const L=z=>Object.keys(MONSTER_TYPES).filter(k=>MONSTER_TYPES[k].wx===w.id&&(MONSTER_TYPES[k].wz||'jungle')===z).map(k=>{const T=MONSTER_TYPES[k],dr=(T.drops||[]).map(d=>{return dropDef(d.id).name}).join(', ');return `<div class="bnr"><span>${T.name}</span><b>${dr||'—'}</b></div>`}).join('');return `<div class="bnr tt" style="margin:0;border:0;padding:0"><span>${w.icon} ${w.name}</span></div><div class="bnr"><span><i>Selva</i></span></div>${L('jungle')||'<div class="bnr"><span>—</span></div>'}<div class="bnr"><span><i>Platô</i></span></div>${L('highground')||'<div class="bnr"><span>—</span></div>'}`};
  const box=(ttl,x,now)=>x?`<div class="wxc" style="--wc:${x.w.col}" data-bn="${escA(items(x.w))}"><small>${ttl}</small><span class="wxn"><span class="wi">${x.w.icon}</span><b>${x.w.name}</b></span><em>triângulo ${triName(x.tri)}${now?` · ${x.left} turno(s) restante(s)`:` · em ${x.left!==undefined&&a?a.left:1} turno(s)`}</em></div>`:`<div class="wxc" style="--wc:#888"><small>${ttl}</small><span class="wxn"><span class="wi">🌤</span><b>Sem clima</b></span></div>`;
  p.innerHTML=box('Clima atual',a,true)+box('Próximo clima',nb,false)}
function wxHud(a){const h=$('#wxhud');if(!h)return;
  const nb=a?weatherAt(turnN+a.left):weatherAt(turnN+1);wxPanel(a,nb);h.style.display='none';return;
  const nbX=0,nxt=nb?`<small class="wnx">Próximo clima: <b style="color:${nb.w.col}">${nb.w.icon} ${nb.w.name}</b> · triângulo ${triName(nb.tri)}${a?` · em ${a.left} turno(s)`:''}</small>`:'';
  if(!a){if(!nb){h.style.display='none';return}h.style.display='flex';h.style.setProperty('--wc',nb.w.col);h.title='Próximo clima';h.innerHTML=`<span class="wi">🌤</span><span>Sem clima agora</span>${nxt}`;return}
  const L=z=>Object.keys(MONSTER_TYPES).filter(k=>MONSTER_TYPES[k].wx===a.w.id&&(MONSTER_TYPES[k].wz||'jungle')===z).map(k=>MONSTER_TYPES[k].name).join(', '),ms=`Selva: ${L('jungle')} · Platô: ${L('highground')}`;
  h.style.display='flex';h.style.setProperty('--wc',a.w.col);h.title=`Monstros exclusivos → ${ms}. Vale na selva e no platô do triângulo (lane, rio e base não mudam); monstros já nascidos continuam quando o clima acaba.`;
  h.innerHTML=`<span class="wi">${a.w.icon}</span><span><b>${a.w.name} · triângulo ${triName(a.tri)} · ${a.left} turno(s)</b></span>${nxt}`}
/* ROAR em monstro: todos os monstros daquele ponto somem (sem XP nem drops) e um bando novo é sorteado e nasce ali na hora */
function roarMon(k,t,msgs){const node=t.node;MONS.filter(m=>!m.dead&&m.node===node).forEach(m=>{m.dead=true;m.roared=true});const pack=spawnPack(node,monLevel(),k);fx(k,'📢 '+k.hero.name,'#ffd28a');msgs.push(`${pack} apareceu`);if(k.team===ME||visTok(k))log(`${HN(k)} rugiu: o bando do ponto foi trocado por ${pack}`,'w');renderMons();renderFog()}
function spawnPack(node,lv,owner){const cnt={},kind=zoneOf(node),wh=weatherHere(node),wx=wh&&wh.w,pool=wh?weatherPool(wh.w,wh.z):packPool(kind),cr=(MONSTER.zoneCount&&MONSTER.zoneCount[kind])||countFor(turnN),c=rint(cr[0],cr[1]);
  lv+=(MONSTER.zoneLevel&&MONSTER.zoneLevel[kind])||0;if(wx)lv+=WEATHER_CFG.lvBonus||0;
  for(let i=0;i<c;i++){const t=pickType(pool),m=mkMon(node,lv,t);m.fresh=true;m.owner=owner||null;MONS.push(m);cnt[t]=(cnt[t]||0)+1}
  return (wx?`${wx.icon} `:'')+Object.entries(cnt).map(([t,n])=>`${n} ${MONSTER_TYPES[t].name}`).join(' e ')}
const monSkills=m=>(MONSTER_TYPES[m.type].skills||[]).filter(s=>m.lvl>=(s.at||1));   // skills já aprendidas pelo nível do monstro
function monPick(m){const av=monSkills(m).filter(s=>!(m.cd[s.id]>0));if(av.length&&RND()<(MONSTER.skillChance!==undefined?MONSTER.skillChance:.5)){const s=av[Math.floor(RND()*av.length)];m.cd[s.id]=(s.cd||0)+1;return s}return null}
function monStrike(m,t,sk,show){const T=MONSTER_TYPES[m.type],sp=!!(sk&&sk.dmg==='special'),ty=(sk&&sk.type)||(T.types&&T.types[0])||'normal';
  let em=1;typesOf(t).forEach(x=>{const v=TYPE_CHART[ty]&&TYPE_CHART[ty][x];if(v!==undefined)em*=v});
  const stab=(T.types||[]).includes(ty)?STAB_BONUS:1,dm=em===0?0:Math.max(1,Math.round((sp?m.spatk:m.atk)*((sk&&sk.power)||1)*MONSTER.dmgScale*stab*em*(1-Math.min(.6,(sp?stV(t,'spdef'):defVal(t))/100))));
  if(dm>0){hurt(t,dm,'hit',m);if(!sp&&t.hero&&t.hero.passiveSpd&&!t.dead&&RND()*100<t.hero.passiveSpd.chance){const P=t.hero.passiveSpd;t.buf.spd={pct:P.pct,turns:P.turns,fresh:!t.buf.spd};fx(t,t.hero.passive[0]+'!','#7ad0ff')}if(sp&&t.hero&&t.hero.passiveHealAmp&&!t.dead)t.hamp=turnN+1;if(em!==1)setTimeout(()=>fx(t,em>=4?'SUPER EFETIVO x4!':em>1?'Super efetivo!':em<=.25?'Muito pouco efetivo':'Pouco efetivo',em>1?'#ffd84a':'#9fb0c0'),420)}else fx(t,'NÃO AFETA','#cfd8e3');
  if(sk&&sk.status&&dm>0&&!t.dead)for(const s in sk.status){const v=sk.status[s];if(immuneSt(t,s)){fx(t,'Imune!','#cfd8e3');continue}if(v.chance!==undefined&&RND()*100>=v.chance)continue;
    t.st[s]={turns:Array.isArray(v.turns)?rint(v.turns[0],v.turns[1]):v.turns,pct:v.pct,miss:v.miss,by:m,skip:!t.st[s]};fx(t,(STATUS[s]||{name:s}).name+'!',s==='para'?'#ffe14a':'#ff9a4a')}
  if(show)log(`${LS(m)} atacou ${LT(t)} ${dm>0?`<span class="lv">-${dm}</span>`:'<span class="lsk">não afetou</span>'}${sk?` <span class="lsk">(${sk.name})</span>`:''}${em>1?' <span class="lsk">super efetivo!</span>':em>0&&em<1?' <span class="lsk">pouco efetivo</span>':''}`)}
function scaleMon(m,lv){const f=g=>1+g*(lv-1),old=m.hpMaxV;m.lvl=lv;m.hpMaxV=Math.round(MONSTER_TYPES[m.type].hp*f(MONSTER.hpGrowth));const T=MONSTER_TYPES[m.type],fd=g=>1+(MONSTER.defGrowth||0)*(lv-1);m.atk=Math.round(T.atk*f(MONSTER.atkGrowth));m.spatk=Math.round((T.spatk!==undefined?T.spatk:T.atk)*f(MONSTER.atkGrowth));m.def=Math.round((T.def||0)*fd());m.spdef=Math.round((T.spdef||0)*fd());m.xp=Math.round(MONSTER_TYPES[m.type].xp*f(MONSTER.xpGrowth)*(MONSTER.xpMult||1));m.hp=old?Math.max(1,Math.round(m.hp/old*m.hpMaxV)):m.hpMaxV}
function mkMon(node,lv,type){type=type||MONSTER_ALL[0];const n=NODES[node],m={mon:true,id:++monId,node,type,name:MONSTER_TYPES[type].name,dead:false,st:{},buf:{},cd:{},hp:0,hpMaxV:0,atk:0,xp:0,lvl:0,pos:[n.x,n.y-30]};m.no=1+Math.max(0,...MONS.filter(x=>!x.dead&&x.node===node).map(x=>x.no||0));scaleMon(m,lv);return m}
function renderMons(){const w=$('#wld');if(!w)return;let g=$('#mons');if(!g){g=document.createElementNS(NSV,'g');g.id='mons';w.insertBefore(g,$('#wld .tok'))}
  const own=new Set(TOK.filter(o=>o.team===ME&&!o.dead).map(o=>o.node)),by={};MONS.filter(m=>!m.dead&&(own.has(m.node)||(m.mini&&(FOGOFF||VIS.has(m.node))))).forEach(m=>(by[m.node]=by[m.node]||[]).push(m));
  g.innerHTML=Object.entries(by).map(([id,a])=>{const n=NODES[id],o=monOff(id)||[0,0],hp=a.reduce((s,m)=>s+m.hp,0),mx=a.reduce((s,m)=>s+m.hpMaxV,0),ty=[a.slice().sort((x,y)=>y.hpMaxV-x.hpMaxV)[0].type],   /* só UM sprite por quadrado (o monstro mais forte vivo); o número vermelho mostra quantos estão lá */
      
      W=t=>TOKEN_SIZES[MONSTER_TYPES[t].size]||TOKEN_SIZES.small,tw=ty.reduce((s,t)=>s+W(t),0)*.6+ty.length*0,mh=Math.max(...ty.map(W))*.75;let cx=-tw/2;   // size: small/medium/large (TOKEN_SIZES) igual aos heróis; vários tipos ficam lado a lado
    const imgs=`<ellipse cx="0" cy="18" rx="${Math.max(34,tw*.5)}" ry="11" fill="#000" opacity=".6" filter="url(#lgsh)"/>`+ty.map(t=>{const w=W(t),x=cx+w*.3-w/2;cx+=w*.6;return `<image href="${MONIMGS[t]}" x="${x}" y="${20-w*.75}" width="${w}" height="${w*.75}" preserveAspectRatio="xMidYMax meet" style="pointer-events:none"/>`}).join(''),bn=(()=>{const seen={},L=[];a.forEach(m=>stList(m).forEach(x=>{if(!seen[x.e]){seen[x.e]=1;L.push(x)}}));return L.map((x,i)=>`<g data-tip="${escA(x.t)}" style="pointer-events:all;cursor:help" transform="translate(${-tw/2-12} ${20-mh+14+i*26})"><circle r="12" fill="#0b1018" stroke="${x.dn?'#ff8a7a':'#fff'}" stroke-width="2"/><text text-anchor="middle" y="6" font-size="16" style="pointer-events:none">${x.e}</text></g>`).join('')})(),rx=Math.max(46,tw*.5),bx=Math.max(36,tw/2-6);
    const ow=[a.find(m=>m.owner&&!m.owner.dead&&m.owner.node==id)?.owner,...TOK.filter(o=>o.team===ME&&!o.dead&&!o.clone&&o.node==id)].find(Boolean),
      ln=ow?`<line x1="${n.x+o[0]}" y1="${n.y+o[1]+4}" x2="${ow.pos[0]}" y2="${ow.pos[1]+2}" stroke="${CLASSES[ow.hero.cls].c}" stroke-width="2.5" stroke-dasharray="3 5" stroke-linecap="round" opacity=".85" style="pointer-events:none"/>`:'';   /* linha discreta ligando o bando ao herói que o despertou */
    return ln+`<g class="mon" data-node="${id}" transform="translate(${n.x+o[0]} ${n.y+o[1]})"><ellipse cy="4" rx="${rx}" ry="${Math.max(34,rx*.7)}" fill="#e0b84a" fill-opacity=".14" stroke="#f0c93a" stroke-width="3" stroke-dasharray="8 6"/>${imgs}${bn}<circle cx="${bx}" cy="${20-mh}" r="12" fill="#b3261e" stroke="#fff" stroke-width="2"/><text x="${bx}" y="${25-mh}" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" style="pointer-events:none">${a.length}</text><rect x="-30" y="26" width="60" height="6" rx="3" fill="#06080b"/><rect x="-30" y="26" width="${60*hp/mx}" height="6" rx="3" fill="#e0603a"/></g>`}).join('')}
function grantXp(k,x){if(k.level>=XP.maxLevel)return;if(k.items){const xb=k.items.reduce((s,id,i)=>s+(id&&!(k.pend&&k.pend[i])?((ITEMS.find(z=>z.id===id)||{}).xpPct||0):0),0);if(xb)x=Math.max(1,Math.round(x*(1+xb/100)))}k.xp+=x;fx(k,'+'+x+' XP','#9fd0ff');
  while(k.level<XP.maxLevel&&k.xp>=xpNeed(k.level)){k.xp-=xpNeed(k.level);k.level++;if(visTok(k))toast(`${HN(k)} subiu para o nível ${k.level}!${SKILL_UNLOCK.s1===k.level?' Skill 1 liberada':SKILL_UNLOCK.s2===k.level?' Skill 2 liberada':SKILL_UNLOCK.ult===k.level?' Ultimate liberada':''}`);fx(k,'LEVEL UP','#ffe566')}
  const nf=formIdx(k.hero,k.level);if(nf!==k.fi){const of=k.fi;k.fi=nf;evolveTok(k,of)}if(k.team===OPP&&!ONLINE)autoPick(k);
  if(k.level>=XP.maxLevel)k.xp=0}

/* ===== BOSS: MEWTWO PATRULHANDO O RIO (BOSS_CFG em data.js) =====
   Nasce em um ponto aleatório do rio e, a cada turno (no fim da resolução), anda BOSS_CFG.step quadrados pelo rio, para cima ou para baixo; ao chegar numa ponta do rio inverte o sentido.
   Nunca sai do rio. Só é visto por quem tem visão do quadrado onde ele está. Ataca o herói mais próximo (de qualquer time) a até BOSS_CFG.vision quadrados. Os heróis podem atacá-lo se o enxergarem. */
let BOSS=null,RPATH=[];
const BC=()=>Object.assign({type:'mewtwo',step:3,vision:3,respawnTurns:10,startLevel:10,turnsPerLevel:7,maxLevel:20},typeof BOSS_CFG!=='undefined'?BOSS_CFG:{});
/* nível do chefe: começa em startLevel e sobe 1 a cada turnsPerLevel turnos jogados, até maxLevel */
const bossLevel=()=>Math.min(BC().maxLevel,BC().startLevel+Math.floor((turnN-1)/BC().turnsPerLevel));
function buildRiverPath(){let raw=[],last=null;const L=Math.hypot(RIV[1][0]-RIV[0][0],RIV[1][1]-RIV[0][1]),steps=Math.ceil(L/(CW*.5));
  for(let i=0;i<=steps;i++){const t=i/steps,id=cellAt(RIV[0][0]+(RIV[1][0]-RIV[0][0])*t,RIV[0][1]+(RIV[1][1]-RIV[0][1])*t);if(id===null||id===undefined)continue;const n=NODES[id];if(n.k==='base'||n.k==='basez')continue;if(id!==last){raw.push(id);last=id}}
  const P=[];raw.forEach(id=>{if(P.length){let a=P[P.length-1];while(cheb(a,id)>1){const A=NODES[a],B=NODES[id];a=CELL[(A.r+Math.sign(B.r-A.r))*FC+A.c+Math.sign(B.c-A.c)];P.push(a)}}P.push(id)});
  while(P.length&&NODES[P[0]].k!=='river')P.shift();while(P.length&&NODES[P[P.length-1]].k!=='river')P.pop();   // o chefe só anda no rio: as pontas na lane são cortadas; a única travessia de lane que sobra é a da mid, no meio do caminho
  RPATH=P}
function spawnBoss(){const T=MONSTER_TYPES[BC().type];if(!T||!RPATH.length){BOSS=null;return}const idx=rint(0,RPATH.length-1);
  BOSS=mkMon(RPATH[idx],bossLevel(),BC().type);BOSS.boss=true;BOSS.idx=idx;BOSS.dir=RND()<.5?1:-1;BOSS.no=1;BOSS.fresh=false}
function bossStep(){const b=BOSS;for(let i=0;i<BC().step;i++){let nx=b.idx+b.dir;if(nx<0||nx>=RPATH.length){b.dir=-b.dir;nx=b.idx+b.dir}b.idx=nx}b.node=RPATH[b.idx];const n=NODES[b.node];b.pos=[n.x,n.y-30]}
async function bossPhase(alive){const b=BOSS;if(!b||b.dead)return;
  if((b.st.sleep&&!b.st.sleep.skip)||(b.st.frozen&&!b.st.frozen.skip)){fx(b,b.st.frozen?'Congelado! ❄️':'Zzz… 💤',b.st.frozen?'#9fe0ff':'#b9a6ff');if(VIS.has(b.node)||FOGOFF)log(`${b.name} está dormindo e não agiu`,'w');return}
  const inR=()=>alive().filter(o=>!o.clone&&NODES[o.node].k!=='base'&&cheb(o.node,b.node)<=BC().vision).sort((x,y)=>cheb(x.node,b.node)-cheb(y.node,b.node)||RND()-.5);
  let hs=inR();
  /* REGRA: com herói dentro do campo de ataque (vision quadrados) o chefe NÃO anda: fica parado atacando até o herói sair. Sem ninguém na área ele volta a patrulhar (nunca persegue) */
  if(!hs.length){const from=b.node;bossStep();renderFog();
    const seen=FOGOFF||VIS.has(b.node)||VIS.has(from);if(seen){await camTo(NODES[b.node].x,NODES[b.node].y-20);log(`${b.name} se moveu pelo rio`,'w');await wait(Math.round(STEP_MS/2))}
    hs=inR()}
  if(!hs.length)return;
  const t=hs[0],show=VIS.has(b.node)||t.team===ME||FOGOFF,msk=monPick(b);
  if(show){await camTo(NODES[b.node].x,NODES[b.node].y-20)}
  if(RND()*100<dodgeChance(t)){fx(t,'MISS','#cfd8e3');if(show)log(`${b.name} errou ${HN(t)}`)}else monStrike(b,t,msk,show);
  refreshAll();if(show)await wait(Math.round(STEP_MS/2))}
function renderBoss(){const w=$('#wld');if(!w)return;let g=$('#boss');if(!g){g=document.createElementNS(NSV,'g');g.id='boss';g.style.pointerEvents='none';w.insertBefore(g,$('#mons')||$('#wld .tok'))}
  const b=BOSS;if(!b||b.dead||!(FOGOFF||VIS.has(b.node))){g.innerHTML='';return}
  const n=NODES[b.node],S0=TOKEN_SIZES.large*1.2,hp=Math.max(0,b.hp/b.hpMaxV);let e=g.querySelector('.bossg');
  if(!e){g.innerHTML='<g class="bossg" style="transition:transform .55s ease"></g>';e=g.querySelector('.bossg');e.style.transform=`translate(${n.x}px,${n.y}px)`;void e.getBoundingClientRect()}
  e.dataset.node=b.node;e.style.transform=`translate(${n.x}px,${n.y}px)`;
  e.innerHTML=`<ellipse cy="6" rx="${CW*BC().vision+CW/2}" ry="${CH*BC().vision+CH/2}" fill="#b24cff" fill-opacity=".05" stroke="#c77dff" stroke-opacity=".35" stroke-width="3" stroke-dasharray="10 12"/><ellipse cy="6" rx="70" ry="42" fill="#7a2fd0" fill-opacity=".28"/><ellipse cx="4" cy="26" rx="${S0*.4}" ry="17" fill="#000" opacity=".6" filter="url(#lgsh)"/><image href="${MONIMGS[b.type]}" x="${-S0/2}" y="${24-S0*.85}" width="${S0}" height="${S0*.85}" preserveAspectRatio="xMidYMax meet"/>
    <text y="${-S0*.8}" text-anchor="middle" font-size="22" font-weight="800" fill="#f1ddff" stroke="#2a0a44" stroke-width="5" paint-order="stroke">${b.name} Nv ${b.lvl}</text><rect x="-44" y="30" width="88" height="8" rx="4" fill="#06080b" stroke="#c77dff" stroke-width="1.5"/><rect x="-44" y="30" width="${88*hp}" height="8" rx="4" fill="#c77dff"/>`+stList(b).map((x,i)=>`<g data-tip="${escA(x.t)}" style="pointer-events:all;cursor:help" transform="translate(${54} ${-10+i*26})"><circle r="12" fill="#0b1018" stroke="#fff" stroke-width="2"/><text text-anchor="middle" y="6" font-size="16" style="pointer-events:none">${x.e}</text></g>`).join('')}
/* ===== MINI BOSSES (MINIBOSS_CFG em data.js): nascem em turnos múltiplos de 'every', no canto da lane top (azul: topo-esquerda) ou da lane bot (baixo-direita) ===== */
let MINI=null;
const MBC=()=>Object.assign({every:10,warn:3,stay:5,lvBonus:2,types:['hitmonchan','hitmonlee']},typeof MINIBOSS_CFG!=='undefined'?MINIBOSS_CFG:{});
const miniN=t=>Math.floor(t/MBC().every),miniLane=n=>(wxHash(WSEED,555)%2+n)%2?2:0,miniType=n=>MBC().types[wxHash(WSEED,900+n)%MBC().types.length];   // 1º sorteado (pela semente da partida); depois alternam top/bot
const miniNode=li=>li===0?CELL[(FR-1)*FC]:CELL[FC-1];
function miniTick(){const C=MBC();
  if(MINI&&(MINI.dead||MINI.until<turnN)){if(!MINI.dead){MINI.dead=true;log(`${MINI.name} foi embora do mapa`,'w')}MINI=null}
  if(turnN>1&&turnN%C.every===0){const n=miniN(turnN),li=miniLane(n),node=miniNode(li);MONS.filter(m=>m.mini).forEach(m=>m.dead=true);
    const m=mkMon(node,monLevel()+C.lvBonus,miniType(n));m.mini=true;m.fresh=false;m.until=turnN+C.stay;m.hp=m.hpMaxV;MONS.push(m);MINI=m;
    log(`⚠️ ${m.name} (Nv ${m.lvl}) apareceu na lane ${laneLbl(li)}! Fica parado por ${C.stay} turnos`,'g');announce&&announce(`⚠️ ${m.name} apareceu na lane ${laneLbl(li)}`)}
  else if(turnN>1&&(turnN+C.warn)%C.every===0){const n=miniN(turnN+C.warn),li=miniLane(n);log(`⚠️ Um mini boss (${MONSTER_TYPES[miniType(n)].name}) aparecerá na lane ${laneLbl(li)} em ${C.warn} turnos`,'g');announce&&announce(`⚠️ Mini boss na lane ${laneLbl(li)} em ${C.warn} turnos`)}}
/* ===== BAG: receitas (linha 1) + drops (linhas 2+) =====
   Receita = cartão genérico (mesma imagem para todas). O jogador abre a receita, coloca nela a quantidade necessária de cada drop (botões +/- ou arrastando o drop da Bag);
   quando tudo está dentro, a receita vira o item pronto (muda a imagem) e o jogador escolhe qual Pokémon o recebe. */
let BAG={rec:[],drop:{}};
const bagHas=id=>BAG.rec.some(r=>r.id===id),recObj=id=>BAG.rec.find(r=>r.id===id),dropDef=id=>DROP_ITEMS.find(x=>x.id===id)||{id,name:id,ab:'?',col:'#777',desc:''};
const bagCap=()=>BAG_CFG.cols*BAG_CFG.dropRows,bagN=id=>BAG.drop[id]||0,recDef=id=>RECIPES.find(x=>x.id===id);
const recFull=ro=>{const rc=recDef(ro.id);return !!rc&&Object.keys(rc.needs).every(d=>(ro.put[d]||0)>=rc.needs[d])};
const recProg=ro=>{const rc=recDef(ro.id);let a=0,b=0;Object.keys(rc.needs).forEach(d=>{a+=Math.min(ro.put[d]||0,rc.needs[d]);b+=rc.needs[d]});return[a,b]};
function addDrop(id,q){if(!BAG.drop[id]&&Object.keys(BAG.drop).length>=bagCap())return false;BAG.drop[id]=bagN(id)+q;return true}
function rollDrops(m,by){const T=MONSTER_TYPES[m.type];if(!T||!T.drops||!by||by.mon||by.tower)return;const got=[],mine=by.team===ME;
  T.drops.forEach(d=>{if(DRND()<(d.chance===undefined?1:d.chance)){const q=Array.isArray(d.qty)?(d.qty.length>1?d.qty[0]+Math.floor(DRND()*(d.qty[1]-d.qty[0]+1)):d.qty[0]):(d.qty||1);if(q>0&&mine){if(addDrop(d.id,q))got.push(`+${q} ${dropDef(d.id).name}`);else got.push(`Bag cheia: ${dropDef(d.id).name} perdido`)}}});
  if(got.length){renderBag();fx(m,got[0],'#9fe3b0');toast(`Drops de ${m.name} #${m.no}: ${got.join(', ')}`)}}
function buyRecipe(rc){if(PH!=='action')return toast('Aguarde a fase de ação');if(bagHas(rc.id))return toast('Você já tem esta receita na Bag');if(coins.me<rc.price)return toast('Gold insuficiente');
  if(BAG.rec.length>=BAG_CFG.cols)return toast('A linha de receitas da Bag está cheia');coins.me-=rc.price;BAG.rec.push({id:rc.id,put:{}});updCoin();renderShop();renderBag();toast(`Receita ${rc.name} guardada na Bag`)}
const imgTag=(o,st)=>o&&o.img?`<img src="${o.img}" alt="" style="${st}">`:'';
function rcTipHtml(rc){const it=ITEMS.find(x=>x.id===rc.result),ro=recObj(rc.id),st=it&&it.stats?[...Object.entries(it.stats.flat||{}).map(([a,v])=>`+${v} ${a}`),...Object.entries(it.stats.pct||{}).map(([a,v])=>`+${v}% ${a}`)].join(' · '):'';
  return `${imgTag(it,'float:right;width:46px;height:46px;object-fit:contain;margin:0 0 4px 8px')}<b>Receita: ${rc.name}</b><p>${it?it.desc:''}</p>`+Object.keys(rc.needs).map(d=>{const put=ro?(ro.put[d]||0):0,bg=bagN(d),n=rc.needs[d],ok=ro?put>=n:bg>=n,part=!ok&&put+bg>=n;return `<div style="color:${ok?'#8fe3a8':part?'#f0d27a':'#e0a0a0'}">${dropDef(d).name}: ${ro?`${Math.min(put,n)}/${n} na receita`:`${Math.min(bg,n)}/${n}`} · na Bag: ${bg}${part?' (basta distribuir)':''}</div>`}).join('')+`<small>${it&&it.use?'Usável':'Passivo'} · vinculado ao Pokémon · entrega ${it&&it.fee?it.fee:0} gold · venda ${it?sellOf(it):0} gold${st?' · '+st:''}</small>`}
function placeTip(e,el){e.style.display='block';const r=el.getBoundingClientRect();let x=r.right+10;if(x+e.offsetWidth>innerWidth-8)x=r.left-e.offsetWidth-10;e.style.left=Math.max(8,x)+'px';e.style.top=Math.max(8,Math.min(r.top,innerHeight-e.offsetHeight-8))+'px'}
function showRtip(rc,el){const e=$('#itip');e.innerHTML=rcTipHtml(rc);placeTip(e,el)}
function showDtip(id,el){const e=$('#itip'),d=dropDef(id),us=RECIPES.filter(r=>r.needs[id]);e.innerHTML=`${imgTag(d,'float:right;width:46px;height:46px;object-fit:contain;margin:0 0 4px 8px')}<b>${d.name}</b> ×${bagN(id)}<p>${d.desc||''}</p><small>${us.length?'Usado em: '+us.map(r=>`${r.name} (${r.needs[id]})`).join(', '):'Sem uso em receitas'}</small>`;placeTip(e,el)}
function showFtip(rc,el){const it=ITEMS.find(x=>x.id===rc.result),e=$('#itip');e.innerHTML=`${imgTag(it,'float:right;width:46px;height:46px;object-fit:contain;margin:0 0 4px 8px')}<b>${it.name}</b> (pronto)<p>${it.desc}</p><small>Clique para escolher o Pokémon que vai recebê-lo · custo de entrega ${feeOf(rc)} gold · venda ${sellOf(it)} gold</small>`;placeTip(e,el)}
/* depositar / devolver drops na receita */
function recPut(ro,d,q){const rc=recDef(ro.id),need=rc.needs[d],cur=ro.put[d]||0;let n=q>0?Math.min(q,need-cur,bagN(d)):-Math.min(-q,cur);if(!n)return false;
  if(n<0&&!BAG.drop[d]&&Object.keys(BAG.drop).length>=bagCap()){toast('Bag cheia: libere espaço para devolver o item');return false}
  ro.put[d]=cur+n;if(!ro.put[d])delete ro.put[d];BAG.drop[d]=bagN(d)-n;if(BAG.drop[d]<=0)delete BAG.drop[d];
  renderBag();if(recFull(ro)){closeRec();toast(`${rc.name} pronto! Escolha quem vai recebê-lo`);giveMenu(rc)}else renderRec(ro.id);return true}
function closeRec(){const p=$('#rpanel');if(p)p.style.display='none';RECOPEN=null}
const RP_CSS=`#rpanel{position:fixed;display:none;z-index:120;box-sizing:border-box;width:min(470px,calc(100vw - 16px));padding:14px 16px;border-radius:14px;background:linear-gradient(180deg,rgba(26,35,50,.97),rgba(9,13,21,.98));border:1px solid rgba(201,166,74,.55);box-shadow:0 14px 40px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.06);color:#e8e4d8}
#rpanel *{box-sizing:border-box}
#rpanel .rhd{display:flex;gap:12px;align-items:center;margin-bottom:8px;padding-right:26px}
#rpanel .rbig{flex:none;width:58px;height:58px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(201,166,74,.4);display:grid;place-items:center;overflow:hidden}
#rpanel .rbig img{width:46px;height:46px;object-fit:contain}#rpanel .rbig b{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;font-size:14px;color:#fff}
#rpanel h4{margin:0;font-size:17px;line-height:1.2;color:#f0cf7a;font-weight:700}#rpanel .rhd p{margin:3px 0 0;font-size:12.5px;line-height:1.3;color:#aebccb}
#rpanel #rx{position:absolute;right:10px;top:8px;width:26px;height:26px;display:grid;place-items:center;padding:0;border-radius:50%;background:rgba(255,255,255,.07);border:0;color:#cfd8e3;font-size:17px;line-height:1;cursor:pointer}#rpanel #rx:hover{background:rgba(255,255,255,.16)}
#rpanel .rr{padding:9px 11px 10px;margin-top:6px;border-radius:10px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1)}#rpanel .rr.done{border-color:rgba(143,227,168,.55);background:rgba(80,170,110,.1)}
#rpanel .rr1{display:flex;align-items:center;gap:10px}#rpanel .ri{flex:none;width:34px;height:34px;display:grid;place-items:center}#rpanel .ri img{width:34px;height:34px;object-fit:contain}#rpanel .ri b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font-size:12px;color:#fff}
#rpanel .rn{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.2}#rpanel .rn b{font-size:14px;font-weight:700}#rpanel .rn small{font-size:11px;color:#8d9bb0}
#rpanel .rq{flex:none;font-size:20px;font-weight:700;color:#fff}#rpanel .rq i{font-style:normal;font-size:13px;color:#8d9bb0}
#rpanel .rb{height:6px;margin:8px 0;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}#rpanel .rb i{display:block;height:100%;background:linear-gradient(90deg,#4aa85d,#8fe3a8)}
#rpanel .rc{display:flex;gap:6px;justify-content:flex-end}
#rpanel button.rbt{min-width:40px;height:28px;padding:0 12px;border-radius:7px;background:#141b27;border:1px solid #8a7035;color:#f0e6c8;font-size:14px;font-weight:700;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
#rpanel button.rbt:hover:not(:disabled){background:#222d3f;border-color:#d4af54}#rpanel button.rbt:disabled{opacity:.35;cursor:default}
#rpanel .rf{font-size:11.5px;color:#8d9bb0;margin-top:9px;line-height:1.3}#rpanel .ract{display:flex;gap:8px;margin-top:10px}#rpanel .ract button.rbt{flex:1;font-size:13px}`;
const V30_CSS=`
/* animação de distribuição: sem linha clara no encontro da arte com o preto da carta (emenda de subpixel ao ampliar) nem efeitos extras nas cópias */
#deck .card.mc::before,#deck .card.mc::after,#deck .mc .beam{display:none!important}
/* seleção: as 3 colunas com o mesmo espaço interno (antes a do meio era mais estreita e cabiam menos cards por linha) */
#pool .col,#pool .col:first-child,#pool .col:last-child{padding:4px 18px 18px}
#pool .cards{grid-template-columns:repeat(4,minmax(0,1fr));justify-items:start}#pool .cards .card{width:100%;max-width:106px}   /* sempre 4 por linha em todas as classes; em telas menores os cards encolhem por igual */
/* entrega do item pronto */
#gvback{position:fixed;inset:0;z-index:130;display:none;background:rgba(2,5,10,.62);backdrop-filter:blur(2px)}
#gvm{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:131;display:none;width:min(640px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;padding:18px 20px 20px;border-radius:16px;background:linear-gradient(180deg,#1b2535,#0a0e16);border:2px solid #d4af54;box-shadow:0 20px 60px rgba(0,0,0,.75);color:#e8e4d8}
#gvm *{box-sizing:border-box}
#gvm .gh{display:flex;gap:14px;align-items:center;margin-bottom:14px;padding-right:30px}#gvm .gbig{flex:none;width:72px;height:72px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(212,175,84,.6);display:grid;place-items:center;box-shadow:0 0 18px rgba(212,175,84,.25)}
#gvm .gbig img{width:58px;height:58px;object-fit:contain}#gvm .gbig b{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;color:#fff;font-size:16px}
#gvm h3{margin:0;font-size:21px;color:#f0cf7a}#gvm .gh p{margin:4px 0 0;font-size:13px;color:#b5c3d4;line-height:1.3}#gvm .gq{margin:0 0 8px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8d9bb0}
#gvm #gvx{position:absolute;right:12px;top:10px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:#dfe7f1;font-size:20px;line-height:1;cursor:pointer}#gvm #gvx:hover{background:rgba(255,255,255,.18)}
#gvm .gg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
#gvm .gc{position:relative;display:flex;gap:10px;align-items:center;padding:8px;border-radius:12px;background:rgba(255,255,255,.05);border:2px solid rgba(255,255,255,.12);color:inherit;text-align:left;cursor:pointer;font:inherit;transition:transform .12s,border-color .12s,background .12s}
#gvm .gc:hover:not(:disabled){transform:translateY(-2px);border-color:#f0cf7a;background:rgba(240,207,122,.12)}#gvm .gc:disabled{opacity:.42;cursor:not-allowed}
#gvm .gc img{width:64px;height:48px;object-fit:cover;border-radius:8px;flex:none;background:#000}#gvm .gc .gn{display:flex;flex-direction:column;min-width:0;line-height:1.25}#gvm .gc .gn b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#gvm .gc .gn small{font-size:12px;color:#9fb0c4}
#gvm .gc .gs{display:flex;gap:3px;margin-top:3px}#gvm .gc .gs i{width:9px;height:9px;border-radius:2px;background:rgba(255,255,255,.14)}#gvm .gc .gs i.f{background:#f0cf7a}
`;
let RECOPEN=null;
function openRec(id){hideMenu();hideItip();const p=$('#rpanel');if(RECOPEN===id&&p&&p.style.display==='block')return closeRec();RECOPEN=id;renderRec(id)}
function rpanelEl(){let p=$('#rpanel');if(!p){p=document.createElement('div');p.id='rpanel'}if(p.parentElement!==document.body){document.body.append(p);['pointerdown','pointerup','mousedown','wheel','dblclick'].forEach(t=>p.addEventListener(t,e=>e.stopPropagation()))}   // fora do #view (senão o mapa captura o ponteiro e os botões não clicam)
  
  for(const[i,c]of[['rpcss',RP_CSS],['v30css',V30_CSS]])if(!document.getElementById(i)){const s=document.createElement('style');s.id=i;s.textContent=c;document.head.append(s)}return p}
rpanelEl();   // injeta os estilos (receitas, entrega, itens dos cards) já na abertura
function renderRec(id){const ro=recObj(id),rc=recDef(id),p=rpanelEl();if(!ro||!rc){closeRec();return}
  const it=ITEMS.find(x=>x.id===rc.result),ic=(o,big)=>o.img?`<img src="${o.img}" alt="">`:`<b style="background:${o.col}">${o.ab}</b>`,
  row=d=>{const o=dropDef(d),put=ro.put[d]||0,n=rc.needs[d],have=bagN(d),can=put<n&&have>0;
    return `<div class="rr${put>=n?' done':''}"><div class="rr1"><span class="ri">${ic(o)}</span><span class="rn"><b>${o.name}</b><small>na Bag: ${have}</small></span><span class="rq">${put}<i> / ${n}</i></span></div><div class="rb"><i style="width:${Math.min(100,put/n*100)}%"></i></div><div class="rc"><button type="button" class="rbt" data-a="-" data-d="${d}"${put?'':' disabled'}>−</button><button type="button" class="rbt" data-a="+" data-d="${d}"${can?'':' disabled'}>+</button><button type="button" class="rbt" data-a="max" data-d="${d}"${can?'':' disabled'}>Máx</button></div></div>`};
  p.innerHTML=`<button type="button" id="rx" aria-label="Fechar">×</button><div class="rhd"><span class="rbig">${it?ic(it):''}</span><div><h4>Receita · ${rc.name}</h4><p>${it?it.desc:''}</p></div></div>${Object.keys(rc.needs).map(row).join('')}<div class="rf">Arraste um drop da Bag para cá, ou use + / − / Máx. Ao completar, a receita vira o item.</div><div class="ract"><button type="button" class="rbt" data-x="sell"${atBase()?'':' disabled title="Só na base"'}>Vender (+${recSell(rc)})</button><button type="button" class="rbt" data-x="drop">Descartar receita</button></div>`;
  const r=$('#drops').getBoundingClientRect();p.style.display='block';p.style.left=Math.max(8,Math.min(r.left,innerWidth-p.offsetWidth-8))+'px';p.style.bottom=(innerHeight-r.top+8)+'px';p.style.top='auto';
  p.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.stopPropagation();
    if(b.id==='rx')return closeRec();if(b.dataset.x)return recRemove(ro,b.dataset.x==='sell');
    if(b.dataset.a)recPut(ro,b.dataset.d,b.dataset.a==='+'?1:b.dataset.a==='-'?-1:999)};
  p.ondragover=e=>e.preventDefault();p.ondrop=e=>{e.preventDefault();const d=e.dataTransfer.getData('text/plain');if(d&&rc.needs[d])recPut(ro,d,999)}}
const atBase=()=>TOK.some(o=>o.team===ME&&!o.dead&&!o.clone&&NODES[o.node].bz===BZ(ME)),recSell=rc=>rc.sell!==undefined?rc.sell:Math.floor(rc.price/2);
function recRemove(ro,sell){const rc=recDef(ro.id);if(PH!=='action')return toast('Aguarde a fase de ação');if(sell&&!atBase())return toast('Só dá para vender com um herói na base');
  const need=Object.keys(ro.put).filter(d=>ro.put[d]>0&&!BAG.drop[d]).length;if(need&&Object.keys(BAG.drop).length+need>bagCap())return toast('Sem espaço na Bag para devolver os drops: libere espaço antes');
  Object.keys(ro.put).forEach(d=>{BAG.drop[d]=bagN(d)+ro.put[d]});BAG.rec.splice(BAG.rec.indexOf(ro),1);if(sell){coins.me+=recSell(rc);updCoin();renderShop()}closeRec();renderBag();toast(sell?`Receita ${rc.name} vendida (+${recSell(rc)} gold)`:`Receita ${rc.name} descartada`)}
const ST_IMM={frozen:'ice',burn:'fire',poison:'poison',para:'electric'},safeOn=t=>!!t&&!t.mon&&!t.tower&&typeof PUDDLES!=='undefined'&&PUDDLES.some(p=>p.safe&&p.team===t.team&&turnN>=p.from&&turnN<=p.to&&p.nodes.has(t.node)),immuneSt=(t,s)=>safeOn(t)||(!!ST_IMM[s]&&(typesOf(t)||[]).includes(ST_IMM[s]));   // tipo fogo não sofre Burn, veneno não sofre Poison, elétrico não sofre Paralyze
const feeOf=rc=>{const it=ITEMS.find(x=>x.id===rc.result);return (it&&it.fee)||0};
function giveItem(rc,k){if(PH!=='action')return toast('Aguarde a fase de ação');const ro=recObj(rc.id);if(!ro||!recFull(ro))return;const i=k.items.indexOf(null);if(i<0)return toast(`${fname(k)} está com os ${ITEM_SLOTS} espaços cheios`);{const ex={rocky_helmet:'kings_rock',kings_rock:'rocky_helmet'}[rc.result];if(ex&&k.items.includes(ex))return toast(`${fname(k)} já carrega ${ITEMS.find(x=>x.id===ex).name}: Rocky Helmet e King's Rock não podem ficar no mesmo Pokémon`)}
  const fee=feeOf(rc);if(coins.me<fee)return toast(`Gold insuficiente para entregar ${ITEMS.find(x=>x.id===rc.result).name}: custa ${fee} (você tem ${coins.me})`);if(fee){coins.me-=fee;updCoin();fx(k,`-${fee} gold`,'#ffd84a')}
  BAG.rec.splice(BAG.rec.indexOf(ro),1);k.items[i]=rc.result;k.pend[i]=false;sc(k).c=(sc(k).c||0)+1;
  renderBag();renderSlots();updateCards();renderSkills();renderShop();const _m=`${HN(k)} recebeu ${ITEMS.find(x=>x.id===rc.result).name}!`;toast(_m);log(_m,'g')}
function renderBag(){const p=$('#drops');if(!p)return;const C=BAG_CFG.cols,R=BAG.rec,D=Object.keys(BAG.drop).filter(id=>BAG.drop[id]>0);
  const cell=(inner,cls,attr)=>`<div class="bc ${cls||''}" ${attr||''}>${inner}</div>`,ic=o=>o.img?`<img src="${o.img}" alt="${o.name}">`:`<b style="background:${o.col}">${o.ab}</b>`;
  let r1='',r2='';
  for(let i=0;i<C;i++){const ro=R[i],rc=ro&&recDef(ro.id);if(!rc){r1+=cell('','empty');continue}
    if(recFull(ro)){const it=ITEMS.find(x=>x.id===rc.result);r1+=cell(ic(it)+'<i class="rtag fin">★</i>','rc ok',`data-f="${rc.id}"`)}
    else{const[a,b]=recProg(ro);r1+=cell(ic(rc)+'<i class="rtag">R</i>'+(a?`<i class="n">${a}/${b}</i>`:''),'rc',`data-r="${rc.id}"`)}}
  for(let i=0;i<bagCap();i++){const id=D[i],d=id&&dropDef(id);r2+=id?cell(ic(d)+`<i class="n">${BAG.drop[id]}</i>`,'',`data-d="${id}" draggable="true"`):cell('','empty')}
  p.innerHTML=`<div class="skt"><span>Bag</span><span class="coin" id="myCoin">${typeof coins!=='undefined'?coinHtml(coins.me):''}</span><small>receitas ▸ drops</small></div><div class="bcap">Receitas</div><div class="bgrid" style="--bc:${C}">${r1}</div><div class="bcap">Drops</div><div class="bgrid bdr" style="--bc:${C}">${r2}</div>`;
  p.querySelectorAll('[data-r]').forEach(el=>{const rc=recDef(el.dataset.r);el.onmouseenter=()=>showRtip(rc,el);el.onmouseleave=hideItip;el.onclick=e=>{e.stopPropagation();openRec(rc.id)};
    el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();const d=e.dataTransfer.getData('text/plain'),ro=recObj(rc.id);if(d&&rc.needs[d])recPut(ro,d,999)}});
  p.querySelectorAll('[data-f]').forEach(el=>{const rc=recDef(el.dataset.f);el.draggable=true;el.ondragstart=e=>{hideItip();e.dataTransfer.setData('text/plain','give:'+rc.id);e.dataTransfer.effectAllowed='move'};el.onmouseenter=()=>showFtip(rc,el);el.onmouseleave=hideItip;el.onclick=e=>{e.stopPropagation();giveMenu(rc,el)}});
  p.querySelectorAll('[data-d]').forEach(el=>{const id=el.dataset.d;el.onmouseenter=()=>showDtip(id,el);el.onmouseleave=hideItip;el.onclick=e=>{e.stopPropagation();dropMenu(id,el)};el.ondragstart=e=>{hideItip();e.dataTransfer.setData('text/plain',id)}});
  if(RECOPEN&&$('#rpanel')&&$('#rpanel').style.display==='block')renderRec(RECOPEN)}
function placeMenu(m,el){m.style.display='flex';const r=el.getBoundingClientRect();m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-6)+'px'}
function dropMenu(id,el){hideMenu();hideItip();const m=$('#imenu'),n=bagN(id);m.innerHTML=`<button data-a="1">Descartar 1</button>${n>1?`<button data-a="all">Descartar todos (${n})</button>`:''}`;placeMenu(m,el);
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();BAG.drop[id]-=b.dataset.a==='1'?1:n;if(BAG.drop[id]<=0)delete BAG.drop[id];renderBag();toast(`${dropDef(id).name} descartado`)})}
let GVOPEN=null;
function giveMenu(rc,el){hideMenu();hideItip();{const m0=$('#gvm');if(m0&&m0.style.display==='block'&&GVOPEN===rc.id){const b0=$('#gvback');b0.style.display=m0.style.display='none';GVOPEN=null;return}}GVOPEN=rc.id;rpanelEl();const it=ITEMS.find(x=>x.id===rc.result),hs=TOK.filter(o=>o.team===ME&&!o.clone&&!o.dead&&o.hero);
  let bk=$('#gvback'),m=$('#gvm');if(!bk){bk=document.createElement('div');bk.id='gvback';document.body.append(bk)}if(!m){m=document.createElement('div');m.id='gvm';document.body.append(m)}
  const close=()=>{bk.style.display=m.style.display='none';GVOPEN=null};
  const ic=it.img?`<img src="${it.img}" alt="">`:`<b style="background:${it.col}">${it.ab}</b>`;
  m.innerHTML=`<button type="button" id="gvx" aria-label="Fechar">×</button><div class="gh"><span class="gbig">${ic}</span><div><h3>${it.name} pronto!</h3><p>${it.desc}</p></div></div><div class="gq">Escolha quem vai receber o item · custo de entrega: <b style="color:${coins.me>=feeOf(rc)?'#ffd84a':'#ff7a6a'}">${feeOf(rc)} gold</b> (você tem ${coins.me})</div><div class="gg">${hs.map(k=>{const n=k.items.filter(Boolean).length,free=n<6&&coins.me>=feeOf(rc),sl=k.items.map(x=>`<i${x?' class="f"':''}></i>`).join('');return `<button type="button" class="gc" data-k="${k.hero.id}"${free?'':' disabled'}><img src="${fimg(k)}" alt=""><span class="gn"><b>${fname(k)}</b><small>Nv ${k.level} · ${n>=6?'sem espaço':coins.me<feeOf(rc)?'gold insuficiente':`${n}/6 itens`}</small><span class="gs">${sl}</span></span></button>`}).join('')}</div>`;
  bk.style.display='block';m.style.display='block';bk.onclick=close;
  m.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.stopPropagation();if(b.id==='gvx')return close();if(b.dataset.k){const kk=TOK.find(o=>o.team===ME&&!o.clone&&!o.dead&&o.hero&&String(o.hero.id)===b.dataset.k);close();if(kk)giveItem(rc,kk)}}}
function killMon(m,by){if(m.boss){m.respawnAt=turnN+BC().respawnTurns;log(`${m.name} foi derrotado!`,'g');renderBoss()}rollDrops(m,by);const gold=rint(MONSTER_TYPES[m.type].gold[0],MONSTER_TYPES[m.type].gold[1]);if(!by||by.mon){return}
  const g=TOK.filter(o=>o.team===by.team&&!o.dead&&!o.clone&&o.node===by.node);if(!g.includes(by)&&!by.dead)g.push(by);if(!g.length)return;const s=Math.max(1,Math.floor(m.xp/g.length));g.forEach(o=>grantXp(o,Math.max(1,Math.min(s,Math.round(xpNeed(o.level)-o.xp+.5*xpNeed(o.level+1))))));
  coins[by.team===ME?'me':'ai']+=gold;sc(by).g+=gold;if(by.team===ME){updCoin();renderShop();fx(m,`+${gold}`,'#ffd84a');toast(`${m.name} #${m.no} derrotado: +${s} XP${g.length>1?' (para cada herói do ponto)':''} e +${gold} gold`)}}
const BUFF_ICON={atk:'⚔️',spatk:'✨',def:'🛡️',spdef:'🔰',spd:'💨'};
/* Lista de status/buffs/debuffs de qualquer criatura (herói, monstro, boss): {e:emoji, n:nome curto, t:explicação} — usada nos ícones do mapa, cartões e painel do adversário */
const STT_E={frozen:'❄️',fear:'😨',burn:'🔥',poison:'☠️',bind:'🌀',para:'⚡',sleep:'💤',confusion:'😵',regen:'💧'};
const escA=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function stList(k){const L=[],st=k.st||{};
  for(const n in STT_E){const S=st[n];if(!S)continue;const D=STATUS[n]||{name:n==='regen'?'Regen':n,desc:n==='regen'?'Recupera vida a cada turno':''};
    L.push({e:STT_E[n],n:D.name,t:`${D.name}: ${D.desc}${S.turns!==undefined?` · ${S.turns} turno(s)`:''}${S.skip?' (começa no próximo turno)':''}`})}
  if(k.urge&&k.urge.until>=turnN)L.push({e:'🐌',n:`-${k.urge.n} mov`,t:`Ability Urge: -${k.urge.n} quadrado(s) de movimento neste turno (mínimo 3)`});
  if(k.soak&&k.soak.to>=turnN)L.push({e:'🌊',n:'Soak',t:`Soak: o tipo virou Water até o turno ${k.soak.to}`});
  if(k.tower===undefined&&shellLive(k))L.push({e:'🛡️',n:'Escudo',t:'Escudo: absorve o próximo dano'});
  for(const b of Object.keys(k.buf||{})){const v=k.buf[b],nmB=(typeof BUF_N!=='undefined'&&BUF_N[b])||b;L.push({e:BUFF_ICON[b]||'✦',n:`${nmB} ${v.pct>0?'+':''}${v.pct}%`,t:`${v.pct<0?'Debuff':'Buff'}: ${nmB} ${v.pct>0?'+':''}${v.pct}% · ${v.turns} turno(s)${v.fresh?' (a partir do próximo turno)':''}`,dn:v.pct<0})}
  return L}

const stIcons=k=>stList(k).map(x=>`<i class="si2" data-tip="${escA(x.t)}">${x.e}</i>`).join('');
const stIconsOld=k=>(k.st&&k.st.burn?'🔥':'')+(k.st&&k.st.poison?'☠️':'')+(k.st&&k.st.bind?'🌀':'')+(k.st&&k.st.para?'⚡':'')+(k.st&&k.st.sleep?'💤':'')+(k.st&&k.st.confusion?'😵':'')+(k.urge&&k.urge.until>=turnN?'🐌':'')+(k.soak&&k.soak.to>=turnN?'🌊':'')+(shellLive(k)?'🛡️':'')+(k.st&&k.st.regen?'💧':'')+Object.keys(k.buf||{}).map(b=>BUFF_ICON[b]||'').join('');
function updateCards(){renderHud();renderFrags();TOK.filter(o=>o.team===ME&&!o.clone).forEach(k=>{const c=document.querySelector(`#tray .card[data-id="${k.hero.id}"]`);if(!c)return;
  {const dn=PH==='action'&&!k.dead&&k.plan&&(k.plan.mv!==null||!!k.plan.atk||k.plan.buffs.length>0);let b=c.querySelector('.okb');if(dn&&!b){b=document.createElement('span');b.className='okb';b.title='Ação programada';b.textContent='✓';c.append(b)}else if(!dn&&b)b.remove()}
  const nd=xpNeed(k.level),mx=k.level>=XP.maxLevel;c.querySelector('.xlv').textContent='Lv '+k.level;{const fv=k.fiV!==undefined?k.fiV:formIdx(k.hero,k.level),fi=String(fv);if(c.dataset.fi!==fi){c.dataset.fi=fi;c.querySelector('.mbg').style.backgroundImage=`url(${formArt(k.hero,fv,'full')})`;const mn=c.querySelector('.mnm');if(mn&&mn.firstChild)mn.firstChild.nodeValue=k.hero.forms[fv].name}}c.querySelector('.xbar').style.width=(mx?100:k.xp/nd*100)+'%';c.querySelector('.xpt').textContent=mx?'XP MAX':`XP ${k.xp}/${nd}`;
  const hm=hpMax(k),hc=Math.max(0,hpCur(k)),mm=manaMax(k);c.querySelector('.hpf').style.width=(k.dead?0:hc/hm*100)+'%';c.querySelector('.hpt').textContent=k.dead?'HP —':`HP ${hc}/${hm}`;
  c.querySelector('.mpf').style.width=(k.dead?0:k.mana/mm*100)+'%';c.querySelector('.mpt').textContent=k.dead?'SP —':`SP ${k.mana}/${mm}`;
  {const ev=!k.dead&&evFree(k)>0;const art=c.querySelector('.art')||c;let ar=c.querySelector('.evar');if(ev&&!ar){ar=document.createElement('span');ar.className='evar';ar.title='Pontos de EV para distribuir';ar.innerHTML='<i>▲</i>';c.append(ar)}if(!ev&&ar)ar.remove();else if(ar){ar.style.left=(art.offsetLeft+art.offsetWidth-26)+'px'}}
  c.classList.toggle('rip',!!k.dead);c.classList.toggle('b-def',!!((k.buf.def||k.buf.spdef)&&!k.dead));c.classList.toggle('s-burn',!!(k.st.burn&&!k.dead));c.classList.toggle('b-agi',!!(k.buf.spd&&!k.dead));
  c.querySelector('.sts').innerHTML=k.dead?'':stIcons(k);{const cd=c.querySelector('.cdn');if(!k.dead){if(cd.dataset.s){cd.dataset.s='';cd.textContent=''}}else if(k.team!==ME){cd.textContent=`Respawn em ${k.respawn} turno(s)`}else{const cost=rpCost(k),cdl=rpLeft(k.team),ok=PH==='action'&&!cdl&&coins.me>=cost,why=cdl?`recarga: ${cdl} turno(s)`:coins.me<cost?'gold insuficiente':PH!=='action'?'aguarde a Action Phase':'',sig=`${k.respawn}|${cost}|${ok}|${why}`;
      if(cd.dataset.s!==sig){cd.dataset.s=sig;cd.innerHTML=`<div class="rpt">Respawn em ${k.respawn} turno(s)</div><button class="rpb" ${ok?'':'disabled'} title="${ok?'':why}">Voltar pagando · ${cost} gold${why?`<small>${why}</small>`:''}</button>`;const bt=cd.querySelector('.rpb');['pointerdown','pointerup','mousedown'].forEach(ev=>bt.addEventListener(ev,e=>e.stopPropagation()));bt.onclick=e=>{e.stopPropagation();rpDo(k)}}}}})}
function oppClick(o){const k=selTok();if(!k||!o)return;if(PH!=='action')return toast('Aguarde a fase de ação');
  if(tgt&&tgt.mode==='zone'&&tgt.sk&&o.mon)return toast(`⚠ ${tgt.sk.name} é uma skill de área: clicar no Pokémon do spawn faz a skill falhar. Selecione a ÁREA no mapa (Esc cancela)`);
  if(tgt&&tgt.mode!=='node'){if(candOf(tgt).includes(o))return planAtk(tgt.k,tgt.slot,tgt.sk,{t:o,choice:tgt.choice});return toast('Alvo fora de alcance')}
  if(k.dead)return;if(!inRangeSq(k,skSq(k,SKILL_BASIC)).includes(o))return toast('Fora do alcance do Atk Basic');
  planAtk(k,'basic',SKILL_BASIC,{t:o})}
const BASE={b:0,r:1},respawnTurns=l=>Math.ceil(l/RESPAWN.levelsPerTurn);
function healBase(k,say){const had=k.dmg>0||k.mana<manaMax(k)||Object.keys(k.st||{}).length>0;k.dmg=0;k.mana=manaMax(k);k.st={};if(say&&had&&k.pos)fx(k,'+HP +SP','#7fe3a0')}
/* PASSIVA POR ABATE (passiveKill em data.js): ao derrotar um herói adversário, uma semente cai dele e vai até o autor do abate: recupera hpPct% da vida e spPct% da mana (máximos) */
function lifeSeed(kr,v){const P=kr.hero.passiveKill,h=healTok(kr,Math.round(hpMax(kr)*(P.hpPct||0)/100)),b=kr.mana,mx=manaMax(kr);kr.mana=Math.min(mx,kr.mana+Math.round(mx*(P.spPct||0)/100));
  fx(kr,`🌱 ${P.name||'Life Seed'}`,'#8be06a');if(kr.mana>b)fx(kr,`+${kr.mana-b} SP`,'#6aaeff');log(`${HN(kr)} absorveu a semente de ${HN(v)}: +${h} de vida e +${kr.mana-b} de mana (${P.name||'Life Seed'})`,'g');
  if(STEP_MS<50)return;const w=$('#wld');if(!w)return;const a=v.pos||[NODES[v.node].x,NODES[v.node].y],bpos=kr.pos||[NODES[kr.node].x,NODES[kr.node].y],g=document.createElementNS(NSV,'text');
  g.textContent='🌱';g.setAttribute('font-size','34');g.setAttribute('text-anchor','middle');g.style.pointerEvents='none';g.style.transition='transform .9s cubic-bezier(.3,.1,.6,1),opacity .3s .7s';g.style.transform=`translate(${a[0]}px,${a[1]-30}px)`;w.append(g);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{g.style.transform=`translate(${bpos[0]}px,${bpos[1]-40}px)`;g.style.opacity='0'}));setTimeout(()=>g.remove(),1500)}
function killHero(k,by){if(k.clone){removeClone(k);if(!k.decoy||k.team===ME)log(`A cópia de ${HN(k)} foi ${k.decoy?'abatida':'destruída'}`,'g');return}{const kr=ownerHero(by),ok=kr&&kr.hero&&!kr.mon&&!kr.tower&&kr.team!==k.team;sc(k).d++;if(ok){annKill(kr,k);sc(kr).k++;if(kr.hero.passiveKill)lifeSeed(kr,k);const as=[...(k.hitBy||[])].filter(a=>a!==kr&&a.team===kr.team&&!a.clone);as.forEach(a=>sc(a).a++);killReward(k,kr,as)}else if(k.hitBy&&k.hitT){[...k.hitBy].filter(a=>!a.clone&&a.team!==k.team&&k.hitT.get(a)===turnN).forEach(a=>sc(a).a++)}   /* morto por torre/boss/monstro/efeito: quem atacou ou aplicou buff/debuff/status NESTE turno ganha a assistência (A); em outro turno não conta */
  k.hitBy=null;k.hitT=null}{const kr2=ownerHero(by);const lost=deathGold(k,kr2&&kr2.hero&&!kr2.mon&&!kr2.tower&&kr2.team!==k.team?kr2:null);if(lost&&k.team===ME)log(`${HN(k)} perdeu ${lost} de gold ao ser derrotado`,'w')}TOK.filter(c=>c.clone&&c.owner===k).forEach(removeClone);k.dead=true;k.dmg=hpMax(k);k.respawn=respawnTurns(k.level);k.deadTurn=turnN;k.plan={mv:null,atk:null,buffs:[],items:[]};k.st={};k.buf={};k.shell=null;k.boost=0;
  const m=`${HN(k)} foi derrotado (respawn em ${k.respawn} turno(s))`;if(PH==='resolve')log(m,'g');else toast(`${HN(k)} foi derrotado`);updateCards()}
/* ===== RETURN PAID: paga gold para voltar na hora; custo cresce com o nível; 1 uso a cada 15 turnos por time ===== */
const RP_CFG={base:200,perLevel:120,cd:15};let RPT={b:-999,r:-999};
const rpCost=k=>RP_CFG.base+RP_CFG.perLevel*(k.level-1),rpLeft=t=>Math.max(0,RPT[t]+RP_CFG.cd-turnN);
function rpApply(k){RPT[k.team]=turnN;reviveHero(k);k.plan={mv:null,atk:null,buffs:[],items:[]}}
function rpDo(k){const cost=rpCost(k),cdl=rpLeft(k.team),ok=PH==='action'&&!cdl&&coins.me>=cost;if(!k.dead||k.team!==ME)return;if(!ok)return toast(cdl?`Return Paid em recarga (${cdl} turno(s))`:coins.me<cost?'Gold insuficiente':'Aguarde a Action Phase');coins.me-=cost;updCoin();INST.push({t:'rp',h:k.hero.id,c:cost});rpApply(k);renderShop();updateCards();refreshAll();toast(`${HN(k)} voltou à base pagando ${cost} gold (Return Paid)`)}
function rpMenu(k){hideMenu();if(k.team!==ME)return;const c=document.querySelector(`#tray .card[data-id="${k.hero.id}"]`),m=$('#imenu');if(!c||!m)return toast(`${HN(k)} está em respawn (${k.respawn} turno(s))`);
  const r=c.getBoundingClientRect(),cost=rpCost(k),cdl=rpLeft(k.team),ok=PH==='action'&&!cdl&&coins.me>=cost;
  m.innerHTML=`<small style="color:#f0cf7a;padding:3px 8px;background:#0c1017;border:1px solid var(--brass);border-radius:5px;text-align:center">${HN(k)} · respawn em ${k.respawn} turno(s)</small><button data-a="rp"${ok?'':' disabled'}>Return Paid: voltar por ${cost} gold${cdl?` (recarga: ${cdl} turno(s))`:coins.me<cost?' (gold insuficiente)':PH!=='action'?' (aguarde a Action Phase)':''}</button><button data-a="x">Fechar</button>`;
  m.style.display='flex';m.style.left=Math.min(r.right+6,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,Math.min(r.top,innerHeight-m.offsetHeight-8))+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();if(b.dataset.a!=='rp'||!ok||!k.dead)return;coins.me-=cost;updCoin();INST.push({t:'rp',h:k.hero.id,c:cost});rpApply(k);renderShop();updateCards();refreshAll();toast(`${HN(k)} voltou à base pagando ${cost} gold (Return Paid)`)})}
function reviveHero(k){k.dead=false;k.node=BASE[k.team];k.inBase=false;healBase(k);k.respawn=0;for(const s in k.cd)if(s!=='ult')k.cd[s]=0;   /* ao voltar, skills zeradas; só a ULTIMATE cumpre a recarga */
  if(k.itemCd){/* itens usáveis não são skills: mantêm a recarga */}
  layout();log(`${HN(k)} reapareceu na base com vida e mana cheias`,'g')}
// ---- IA do adversário: planeja as ações dos heróis inimigos a cada Action Phase
function aiPlan(T){T=T||'r';const CK=T==='r'?'ai':'me';TOK.filter(o=>o.team===T&&!o.dead).forEach(k=>{aiEv(k);k.plan={mv:null,atk:null,buffs:[],items:[]};
  const hpR=hpCur(k)/hpMax(k),here=MONS.some(m=>!m.dead&&m.node===k.node);
  if(k.node===BASE[T]&&k.items.includes(null)&&Math.random()<AI.buyChance){const ops=ITEMS.filter(it=>it.id!=='ppads'&&it.id!=='teleport'&&!it.craft&&it.price<=coins[CK]);if(ops.length){const it=ops[Math.floor(Math.random()*ops.length)],i=k.items.indexOf(null);coins[CK]-=it.price;k.items[i]=it.id;k.pend[i]=true}}
  if(hpR<.5){const i=k.items.findIndex((x,j)=>x==='potion'&&!k.pend[j]);if(i>=0)k.plan.items.push({op:'use',i})}
  let hitHero=false;
  for(const s of ['ult','s2','s1','basic']){const sk=skillOf(k,s);if(!sk||['jumpbomb','self','ally','dash','clone','decoy'].includes(sk.target))continue;
    if(k.level<(SKILL_UNLOCK[s]||1)||(k.cd[s]||0)>0||k.mana<planCost(k,false,null)+(sk.mana||0))continue;
    if(sk.target==='zone'){let bd=null,bn=0;(sk.zone.shape==='burst'?[]:DIRS8).forEach(d=>{const n=zoneHits(k,sk,d).filter(o=>visFor(k.team,o)&&!o.mon&&!o.tower).length;if(n>bn){bn=n;bd=d}});if(!bd)continue;k.plan.atk={slot:s,sk,t:null,dir:null,area:false,dest:null,adir:bd};hitHero=true;break}
    const c=skCands(k,sk);if(!c.length)continue;const hs=c.filter(o=>!o.mon),pool=hs.length?hs:c,t=pool.slice().sort((a,b)=>hpCur(a)/hpMax(a)-hpCur(b)/hpMax(b))[0];
    k.plan.atk={slot:s,sk,t:sk.target==='area'?null:t,dir:(sk.shape==='line'&&t)?lineDir(k.node,t.node):null,area:sk.target==='area',dest:null};hitHero=!!hs.length;break}
  const bs=['s2','s1'].find(s=>{const sk=skillOf(k,s);return sk&&sk.target==='self'&&k.level>=(SKILL_UNLOCK[s]||1)&&!(k.cd[s]>0)&&k.mana>=planCost(k,false,null)+(sk.mana||0)&&hitHero});
  if(bs)k.plan.buffs.push(bs);
  if(here||hitHero||k.plan.atk||k.plan.buffs.length)return;
  const retreat=hpR<AI.retreatHp;if(retreat&&k.node===BASE[T])return;
  const nx=aiStep(k,retreat,T);if(nx!==null&&nx!==undefined)k.plan.mv=nx})}

$('#fogBtn').onclick=()=>{FOGOFF=!FOGOFF;$('#fogBtn').textContent=FOGOFF?'Fog: desligada':'Fog: ligada';renderFog()};
const tkey=k=>k.team+k.hero.id+(k.clone?'c':'');
const HN=k=>`<b class="${SCOL[sideOf(k.team)].txt}">${fname(k)}${k.dtn?' #'+k.dtn:''}</b>`;   /* dtn: rótulo #1/#2 do Double Team (igual para o verdadeiro e a cópia) */
const tokBody=(hero,team,key,lv)=>{const cc=CLASSES[hero.cls].c,fi=formIdx(hero,lv||1),sp=formArt(hero,fi,'spr');
  if(sp){const sc=tokSize(hero,lv||1)/Math.max(sp.w,sp.h),w=sp.w*sc,h=sp.h*sc;const flip=sideOf(team)==='blue'?sp.face==='l':(sp.face==='r'||sp.face==='f');return `<image href="${sp.src}" x="${-w/2}" y="${-h+8}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"${flip?' transform="scale(-1,1)"':''}/>`}
  return `<clipPath id="cp${key}"><circle cx="0" cy="-32" r="28"/></clipPath><image href="${formArt(hero,fi,'img')}" x="-28" y="-60" width="56" height="56" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp${key})"/><circle class="ring" cx="0" cy="-32" r="28" fill="none" stroke="${cc}" stroke-width="4"/>`};
const makeTok=(hero,p,team,i,key,cls,lv)=>{const tc=SCOL[sideOf(team)].tok,body=tokBody(hero,team,key,lv);
  return `<g class="tok${cls?' '+cls:''}" data-team="${team}" data-id="${hero.id}" data-key="${key}" style="transform:translate(${p[0]}px,${p[1]}px)"><ellipse class="tsh" cx="4" cy="18" rx="42" ry="12" fill="#000" opacity=".66" filter="url(#lgsh)"/><ellipse class="base" cy="4" rx="34" ry="12" fill="${tc}" fill-opacity=".38" stroke="${tc}" stroke-width="3"${cls==='clone'?' stroke-dasharray="6 4"':''}/><rect x="-38" y="-88" width="76" height="96" fill="transparent"/><polygon class="beam" points="-24,-98 24,-98 42,6 -42,6" fill="url(#selbeam)"/><g class="bd">${body}</g></g>`};
function renderTowers(){const g=$('#tws');if(!g)return;
  g.innerHTML='<defs><filter id="lgsh" x="-30%" y="-90%" width="160%" height="280%"><feGaussianBlur stdDeviation="7"/></filter></defs>'+TOWERS.slice().sort((a,b)=>a.p[1]-b.p[1]).map(o=>{const i=TOWERS.indexOf(o),c=SCOL[sideOf(o.team)].base,[x,y]=o.p,r=o.hp/o.hpMaxV;
    if(o.crystal)return o.dead?`<g class="twr" data-i="${i}"></g>`:`<g class="twr" data-i="${i}"><ellipse cx="${x+6}" cy="${y+14}" rx="86" ry="26" fill="#000" opacity=".38" filter="url(#lgsh)"/><ellipse cx="${x}" cy="${y+6}" rx="70" ry="22" fill="${c}" opacity=".30" stroke="${c}" stroke-width="3"/><image href="${MONIMGS[o.legend]}" x="${-LGW/2}" y="${10-LGW*.75}" width="${LGW}" height="${LGW*.75}" preserveAspectRatio="xMidYMax meet" transform="translate(${x} ${y})${LEGEND_CFG[o.legend].face!==LEGEND_CFG[o.legend].artFace?' scale(-1 1)':''}"/><rect x="${x-44}" y="${y+22}" width="88" height="10" rx="5" fill="#06080b" stroke="#000"/><rect x="${x-44}" y="${y+22}" width="${88*r}" height="10" rx="5" fill="${r>.5?'#5fe08a':r>.25?'#f0c93a':'#ff5a4a'}"/><text x="${x}" y="${y+50}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${LEGN(o)} Nv 20 · ${o.hp}/${o.hpMaxV}</text></g>`;
    return `<g class="twr" data-i="${i}"><ellipse cx="${x+8}" cy="${y+3}" rx="${o.dead?32:30}" ry="8" fill="#021008" opacity=".5"/>`+(o.dead?`<use class="twimg" href="#tw${twk(o)}d" x="${x-32}" y="${y-34}"/>`:`<circle cx="${x}" cy="${y-36}" r="55" fill="${c}" opacity=".09"/><use class="twimg" href="#tw${twk(o)}" x="${x-11.5}" y="${y-88}"/><rect x="${x-24}" y="${y+10}" width="48" height="7" rx="3" fill="#06080b" stroke="#000"/><rect x="${x-24}" y="${y+10}" width="${48*r}" height="7" rx="3" fill="${c}"/><text x="${x}" y="${y+30}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${o.hp}/${o.hpMaxV}</text>`)+`</g>`}).join('')}
// ---- animações (FX) sobre o alvo
const bodyH=t=>{const sz=tokSize(t.hero,t.level||1),sp=formArt(t.hero,formIdx(t.hero,t.level||1),'spr');return sp?sz*sp.h/Math.max(sp.w,sp.h):sz};   /* altura do sprite no mapa */
/* fxMode (data.js, por skill) = ONDE a animação aparece, sempre POR CIMA do sprite (centro do corpo):
     'target' (padrão) sobre o adversário atingido | 'self' sobre quem usou a skill (uma vez, na hora do uso) | 'zone' esticada sobre a área de efeito | 'hit' skill de área, mas a animação toca sobre CADA alvo atingido */
function playFx(sk,t,from,force){if(!sk.fx)return;if(sk.zone&&sk.fxMode!=='hit')return;if(sk.fxMode==='self'&&!force)return;const f=FX.attack[sk.fx]||FX.self[sk.fx];const w=$('#wld');if(!f||!w)return;
  if(t.mon){if(!TOK.some(o=>o.team===ME&&!o.dead&&o.node===t.node))return}else if(!t.tower&&!visTok(t))return;
  const pos=t.pos||[NODES[t.node].x,NODES[t.node].y],s=f.size||165,im=document.createElementNS(NSV,'image'),bodyUp=(t.hero&&!t.mon&&!t.tower)?bodyH(t)/2-14:0;let x=pos[0]-s/2+(f.dx||0),y=pos[1]-s/2-6-bodyUp+(f.dy||0);   /* bodyUp: centraliza no CORPO do sprite (os pés ficam no ponto do quadrado) */
  /* DIREÇÃO: o desenho original aponta para a DIREITA (lado azul). Quando o efeito vai para a esquerda ele é espelhado (igual às miniaturas).
     aim  = projétil: gira na direção do alvo; se for para a esquerda, espelha e gira (sem ficar de cabeça para baixo);
            se atacante e alvo estão no mesmo ponto, usa o lado do time (azul = direita, vermelho = esquerda)
     dir  = efeito parado no alvo, mas com movimento esquerda->direita: só espelha para o time vermelho/ataque para a esquerda */
  const lookLeft=()=>{if(!from)return false;const fp=from.pos||[NODES[from.node].x,NODES[from.node].y],dx=pos[0]-fp[0],dy=pos[1]-fp[1];return(Math.hypot(dx,dy)>8?dx<0:sideOf(from.team)!=='blue')!==!!f.flip};
  /* SEM ROTAÇÃO: todo efeito que não é de área fica centrado SOBRE o sprite do alvo, de pé; só espelha para o lado do time/ataque (antes os projéteis 'aim' giravam na direção do alvo e ficavam de lado) */
  if((f.aim||f.dir)&&from&&lookLeft())im.setAttribute('transform',`translate(${pos[0]} ${pos[1]}) scale(-1,1) translate(${-pos[0]} ${-pos[1]})`);
  [['href',f.src],['x',x],['y',y],['width',s],['height',s]].forEach(([a,v])=>im.setAttribute(a,v));im.style.pointerEvents='none';w.append(im);setTimeout(()=>im.remove(),f.ms+200)}
// ---- aliados: escolha (HP/Mana), cura, corrida e cópia
const TAUNT_ST=['sleep','para','poison','burn'];
const candOf=t=>{if(t.mode!=='ally')return t.sk?skCands(t.k,t.sk):inRange(t.k,t.r);const k=t.k,d=bfs(k.node,RG(t.r));let l=TOK.filter(o=>o.team===k.team&&!o.dead&&!o.clone&&d[o.node]!==undefined&&!helpBlocked(k,o));if(t.sk.taunt)l=l.filter(o=>o!==k&&TAUNT_ST.some(n=>o.st&&o.st[n]));if(t.sk.target==='dash')l=l.filter(o=>o!==k&&hpCur(o)/hpMax(o)<=t.sk.condHp);return l};
function showChoice(k,slot,sk,el){hideMenu();if(sk.taunt&&!candOf({k,r:sk.range,sk,mode:'ally'}).length)return toast('Taunt: nenhum aliado a até 4 quadrados com status negativo (Sleep, Poison, Paralyze ou Burn)');if(sk.choices.length===1){tgt={k,slot,sk,r:sk.range,mode:'ally',choice:sk.choices[0].id};clearTg();candOf(tgt).forEach(o=>{const x=tgEl(o);if(x)x.classList.add('tg')});renderSkills();toast(`${sk.name}: escolha o aliado (pode ser você mesmo; Esc cancela)`);return}const m=$('#imenu');m.innerHTML=sk.choices.map(c=>`<button data-c="${c.id}">${c.label} (${c.pct}%)</button>`).join('');m.style.display='flex';
  const r=(el||$('#skills')).getBoundingClientRect();m.style.left=Math.min(r.left,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-8)+'px';
  m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();hideMenu();tgt={k,slot,sk,r:sk.range,mode:'ally',choice:b.dataset.c};clearTg();candOf(tgt).forEach(o=>{const x=tgEl(o);if(x)x.classList.add('tg')});renderSkills();toast(`${sk.name}: escolha o aliado (Esc cancela)`)})}
function execAlly(k,slot,sk,t,choice){if(helpBlocked(k,t)){fx(k,'Arena bloqueia!','#ff8a3a');k.cd[slot]=cdSet(sk);refreshAll();return}
  if(sk.bulkUp){k.cd[slot]=cdSet(sk);if(!t||t.dead||!t.hero){refreshAll();return}for(const b of ['atk','def']){t.buf[b]={pct:20,turns:1,fresh:!t.buf[b]};}fx(t,'Bulk Up! +20% Atk/Def','#ff9a4a');playFx(sk,t,k);if(k.team===ME||visTok(k))log(`${HN(k)} usou Bulk Up ${t===k?'em si mesmo':'em '+HN(t)}: +20% de Atk e Def por 1 turno`,'g');refreshAll();return}
  if(sk.taunt){const av=TAUNT_ST.filter(n=>t&&t.st&&t.st[n]);k.cd[slot]=cdSet(sk);if(!av.length){fx(k,'Taunt falhou ❌','#ff8a7a');if(k.team===ME||visTok(k))log(`${HN(k)}: Taunt falhou (${t?HN(t):'alvo'} não tem status negativo)`,'w');refreshAll();return}
    const n=av[Math.floor(RND()*av.length)],S=t.st[n];k.stolen={n,v:{turns:Math.max(2,S.turns||2),pct:S.pct,miss:S.miss}};fx(k,'😈 Taunt: '+(STATUS[n]||{name:n}).name,'#c9a0ff');fx(t,'Copiado…','#c9a0ff');if(k.team===ME||visTok(k))log(`${HN(k)} usou Taunt em ${HN(t)} e guardou o status ${(STATUS[n]||{name:n}).name}: o próximo ataque dele tem 30% de chance de causá-lo`,'g');refreshAll();return}
  const c=sk.choices.find(x=>x.id===choice)||sk.choices[0],hm=1+bon(k).heal/100,who=HN(k)+(k.clone?' (cópia)':'');
  if(c.id==='hp'){const a=Math.round(hpMax(t)*c.pct/100*hm),b=hpCur(t);t.dmg=Math.max(0,t.dmg-a);fx(t,'+'+(hpCur(t)-b),'#5fe08a');toast(`${who} curou ${HN(t)}: +${hpCur(t)-b} HP`)}
  else{const a=Math.round(manaMax(t)*c.pct/100*hm),b=t.mana;t.mana=Math.min(manaMax(t),t.mana+a);fx(t,'+'+(t.mana-b)+' mana','#6aaeff');toast(`${who} restaurou ${HN(t)}: +${t.mana-b} Mana`)}
  playFx(sk,t,k);k.cd[slot]=cdSet(sk);refreshAll()}   /* animação sobre o aliado curado */
function cloneCast(c,sk,choice){const d=bfs(c.node,RG(sk.range)),al=TOK.filter(o=>o.team===c.team&&!o.dead&&!o.clone&&d[o.node]!==undefined);if(!al.length)return;
  const key=o=>choice==='mana'?o.mana/manaMax(o):hpCur(o)/hpMax(o);al.sort((a,b)=>key(a)-key(b));execAlly(c,'ult',sk,al[0],choice)}
function execDash(k,slot,sk,t){const msgs=[];k.node=t.node;k.boost=0;k.arrived=turnN;layout();
  const hm=1+bon(k).heal/100,b=hpCur(t),bm=t.mana;t.dmg=Math.max(0,t.dmg-Math.round(hpMax(t)*sk.heal.hp*hm));t.mana=Math.min(manaMax(t),t.mana+Math.round(manaMax(t)*sk.heal.mana*hm));
  msgs.push(`${HN(t)} recuperou ${hpCur(t)-b} HP e ${t.mana-bm} Mana`);
  const foes=TOK.filter(o=>o.team!==k.team&&!o.dead&&o.node===k.node);if(foes.length){const f=foes[Math.floor(RND()*foes.length)],dr=Math.round(manaMax(f)*sk.drain);f.mana=Math.max(0,f.mana-dr);msgs.push(`${HN(f)} perdeu ${dr} Mana`)}
  if(inBz(k))healBase(k);k.cd[slot]=cdSet(sk);toast(`${HN(k)} correu até o aliado (${sk.name}): ${msgs.join(', ')}`);refreshAll();renderFog()}
function removeClone(c){if(c.phantom&&c.owner)c.owner.dtn=0;if(c.decoy&&c.owner&&!c.cdDone){c.cdDone=1;c.owner.cd[c.dslot]=cdSet(c.dsk)}const i=TOK.indexOf(c);if(i>=0)TOK.splice(i,1);const el=document.querySelector(`.tok[data-key="${tkey(c)}"]`);if(el)el.remove();const ln=document.querySelector(`#leads [data-k="${tkey(c)}"]`);if(ln)ln.remove();layout()}
async function execDecoy(k,a,show){const sk=a.sk,slot=a.slot,own=k.team===ME;
  const fail=m=>{fx(k,'Falhou! ❌','#ff8a7a');if(own)toast(m);else if(show)log(m,'w');return true};
  if(a.jump){const dc=decoyOf(k);
    if(!dc)return fail(`${HN(k)}: ${sk.name} falhou, a cópia foi abatida`);
    const dest=dc.node;removeClone(dc);const keepCd=k.cd[slot];
    k.node=dest;k.inBase=false;k.arrived=turnN;k.path=null;layout();enterNode(k);renderFog();fx(k,'🔮 '+sk.name,'#d77aff');
    if(own||show)log(`${HN(k)} trocou de lugar com a cópia (${sk.name})`);
    const ts=inRangeSq(k,1,true);   /* quem estiver colado no ponto de chegada leva o golpe */
    if(ts.length){const hit=Object.assign({},sk,{target:'enemy',mana:0,sq:1,cd:0});execSkill(k,slot,hit,ts);k.cd[slot]=keepCd}
    return true}
  const dest=a.dest;
  if(dest===null||dest===undefined||!openK(dest))return fail(`${HN(k)}: ${sk.name} sem destino válido`);
  if(k.mana<(sk.mana||0))return fail(`${HN(k)}: ${sk.name} sem mana`);
  k.mana-=sk.mana||0;if(sk.mana&&(own||show))fx(k,`-${sk.mana} SP`,'#6aaeff');k.cd[slot]=0;   /* a recarga só começa a contar quando a cópia some (salto, abatida ou fim do prazo) */
  TOK.filter(o=>o.decoy&&o.owner===k).forEach(removeClone);
  const N=NODES[dest],c=Object.assign({},k,{clone:true,decoy:true,owner:k,dsk:sk,dslot:slot,weak:sk.decoyStat||.25,ttl:sk.ttl||2,node:dest,items:[],pend:{},st:{},buf:{},cd:{},plan:{mv:null,atk:null,buffs:[],items:[]},inBase:false,dead:false,pos:[N.x,N.y],last:[N.x,N.y],xp:0,dmg:0,arrived:turnN});
  TOK.push(c);const g=document.createElementNS(NSV,'g');g.innerHTML=makeTok(k.hero,c.pos,k.team,0,tkey(c),'decoy',k.level);$('#wld').append(g.firstChild);
  layout();renderFog();fx(k,'🔮 '+sk.name,'#d77aff');if(own)log(`${HN(k)} lançou uma cópia (${sk.name}) para o quadrado escolhido`,'g');return true}
/* PASSIVA Self Heal (passiveSelfHeal no data.js): no início da vez do herói, com status negativo, chance de remover todos */
const NEG_ST=['frozen','burn','poison','para','sleep','bind','fear','confusion'];
function selfHeal(k){const P=k.hero.passiveSelfHeal,on=NEG_ST.filter(n=>k.st&&k.st[n]);if(!on.length)return;
  if(RND()*100>=P.chance){return}on.forEach(n=>delete k.st[n]);fx(k,'Self Heal ✨','#8be06a');if(k.team===ME||visTok(k))log(`${HN(k)} usou a passiva ${k.hero.passive[0]} e se curou de ${on.map(n=>(STATUS[n]||{name:n}).name).join(', ')}`,'g');refreshTok&&refreshTok(k)}
/* ULT Fly: começa (execSkill, sk.fly) -> sobe e some; no turno seguinte (actorTurn0) desce no alvo */
function flyStart(k,slot,sk,t){k.cd[slot]=cdSet(sk);if(!t||t.dead){fx(k,'Sem alvo ❌','#ff8a7a');return}
  k.air={t,at:turnN,sk,slot};fx(k,'✈️ Fly!','#9ec3ff');if(k.team===ME)log(`${HN(k)} levantou voo e sumiu do mapa: no próximo turno cai sobre ${HN(t)}`,'g');else if(visTok(k))log(`${HN(k)} levantou voo e sumiu`,'g');
  renderFog();layout();refreshAll()}
async function flyStrike(k){const A=k.air,t=A.t,sk=A.sk;k.air=null;renderFog();const sh=()=>k.team===ME||visTok(k)||(t&&visTok(t));
  if(!t||t.dead||t.clone){fx(k,'Fly sem alvo','#ff8a7a');if(sh())log(`${HN(k)} desceu, mas o alvo já não estava mais lá`,'w');refreshAll();return}
  if(sh())await camTo(t.pos[0],t.pos[1]-20);
  fx(k,'✈️ Fly!','#9ec3ff');const msgs=[];hitOne(k,t,sk.power,msgs,sk);
  for(const b of ['def','spdef'])k.buf[b]={pct:15,turns:2,fresh:false};
  fx(k,'Def e Sp.Def +15%','#7ad0ff');
  const adj=[...ADJ[t.node]].filter(n=>openK(n)&&NODES[n].k!=='base'&&NODES[n].k!=='basez'&&!isBlk(n));if(adj.length&&!k.dead){k.node=adj[Math.floor(RND()*adj.length)];k.inBase=false;k.path=null}
  layout();renderFog();if(sh()){log(`${HN(k)} desceu do ar sobre ${HN(t)}: ${msgs.join(' · ')||'golpe errou'} (Def e Sp.Def +15% por 1 turno)`,'g');await wait()}refreshAll()}
function doubleTeam(k,slot,sk){const own=k.team===ME,show=own||visTok(k);k.cd[slot]=cdSet(sk);TOK.filter(o=>o.phantom&&o.owner===k).forEach(removeClone);
  const cand=[...ADJ[k.node]].filter(n=>openK(n)&&NODES[n].k!=='base'&&NODES[n].k!=='basez');
  if(!cand.length){fx(k,'Sem espaço! ❌','#ff8a7a');if(own)toast(`${HN(k)}: Double Team sem quadrado livre ao redor`);refreshAll();return}
  const dest=cand[Math.floor(RND()*cand.length)],swap=RND()<.5,lab=RND()<.5?1:2,old=k.node,phNode=swap?old:dest;
  if(swap){k.node=dest;k.arrived=turnN}
  const N=NODES[phNode],c=Object.assign({},k,{clone:true,decoy:true,phantom:true,cdDone:1,owner:k,dsk:sk,dslot:slot,weak:1,ttl:2,node:phNode,items:[],pend:{},st:{},buf:{},cd:{},plan:{mv:null,atk:null,buffs:[],items:[]},inBase:false,dead:false,pos:[N.x,N.y],last:[N.x,N.y],xp:0,dmg:0,arrived:turnN});
  k.dtn=lab;c.dtn=3-lab;
  TOK.push(c);const g=document.createElementNS(NSV,'g');g.innerHTML=makeTok(k.hero,c.pos,k.team,0,tkey(c),'decoy',k.level);$('#wld').append(g.firstChild);
  layout();renderFog();fx(k,'👥 Double Team','#c9a0ff');if(own)log(`${HN(k)} usou Double Team: ${swap?'o verdadeiro foi para o quadrado novo e a cópia ficou no antigo':'a cópia surgiu no quadrado novo'} (a cópia é a translúcida)`,'g');else if(show)log(`${HN(k)} se dividiu em dois (Double Team)`,'g');refreshAll()}
function execDuplicate(k,slot,sk){const al=TOK.filter(o=>o.team===k.team&&!o.dead&&!o.clone&&o!==k);if(!al.length){toast(`${HN(k)}: Duplicate sem aliado para receber a cópia`);return}
  const hurtAl=al.filter(o=>hpCur(o)<hpMax(o)),dst=hurtAl.length?hurtAl.slice().sort((a,b)=>hpCur(a)/hpMax(a)-hpCur(b)/hpMax(b))[0]:al[Math.floor(RND()*al.length)];
  TOK.filter(o=>o.clone&&o.owner===k).forEach(removeClone);
  const c=Object.assign({},k,{clone:true,owner:k,ttl:sk.ttl,node:dst.node,items:[...k.items],pend:{},st:{},buf:{},cd:{},plan:{mv:null,atk:null,buffs:[],items:[]},inBase:false,dead:false,pos:[...dst.pos],last:[...dst.pos],xp:0,dmg:k.dmg,arrived:turnN});
  TOK.push(c);const g=document.createElementNS(NSV,'g');g.innerHTML=makeTok(k.hero,c.pos,k.team,0,tkey(c),'clone',k.level);$('#wld').append(g.firstChild);
  k.cd[slot]=cdSet(sk);layout();toast(`${HN(k)} bebeu a poção da multiplicação: uma cópia apareceu com ${HN(dst)}`);refreshAll();renderFog()}
// ---- IA: cada herói segue uma lane (2 top, 1 mid, 2 bot) e farma na selva antes de enfrentar torres
function assignLanes(T){LANEPATH=LANEIDS.map(ids=>[1,...ids.slice().reverse(),0]);const L=[0,0,1,2,2].sort(()=>Math.random()-.5);TOK.filter(o=>o.team===(T||'r')).forEach((k,i)=>k.lane=L[i%5])}
/* A IA escolhe um quadrado de destino: o que, dentro do alcance de movimento, deixa o herói mais perto do objetivo (caminho mínimo, contornando torres) */
function distField(goal){const d={[goal]:0},q=[goal];while(q.length){const u=q.shift();ADJ[u].forEach(v=>{if(d[v]===undefined&&!isBlk(v)){d[v]=d[u]+1;q.push(v)}})}return d}
function aiStep(k,retreat,T){T=T||'r';const ms=moveSet(k),cand=Object.keys(ms.dist).map(Number).filter(i=>ms.dist[i]>0&&NODES[i].k!=='basez');
  if(!cand.length)return null;const best=(goal,list)=>{const df=distField(goal);let b=null;(list||cand).forEach(i=>{if(df[i]===undefined)return;if(b===null||df[i]<df[b]||(df[i]===df[b]&&ms.dist[i]>ms.dist[b]))b=i});return b};
  if(retreat)return best(BASE[T]);
  const P=T==='r'?LANEPATH[(k.lane||0)%3]:LANEPATH[(k.lane||0)%3].slice().reverse();let pi=0,bd=1e9;P.forEach((n,j)=>{const d=cheb(k.node,n);if(d<bd||(d===bd&&j>pi)){bd=d;pi=j}});
  const M=rng(k);let goalI=Math.min(P.length-1,pi+M);
  const ti=P.findIndex((n,j)=>j>pi&&NODES[n].tw&&!NODES[n].tw.dead&&NODES[n].tw.team===(T==='r'?'b':'r'));   // próxima torre inimiga no caminho
  if(ti>=0){const tw=NODES[P[ti]].tw;
    if(k.level<3+(2-tw.tier)*2&&ti-pi<=M+TOWER.range+3){const jg=cand.filter(i=>NODES[i].k==='jungle'&&cheb(i,P[ti])>TOWER.range+1);return jg.length?jg[Math.floor(Math.random()*jg.length)]:null}   // fraco demais: farma na selva
    goalI=Math.min(goalI,ti-1)}
  let gl=P[goalI];if(isBlk(gl))gl=P[Math.max(0,goalI-1)];
  const b=best(gl);return b===k.node?null:b}

/* ---------- Natures ---------- */
const natEff=n=>{const N=NATURES[n];return N.up?`<span class="gu">+${NATURE_PCT}% ${STAT_N[N.up]}</span> · <span class="gd">−${NATURE_PCT}% ${STAT_N[N.down]}</span>`:'<span class="gn">Neutra: não altera atributos</span>'};
const natTip=n=>{const N=NATURES[n];return `<div class="bnh">Nature ${N.n}</div>`+(N.up?`<div class="bnr up"><span>${STAT_N[N.up]}</span><b>+${NATURE_PCT}%</b></div><div class="bnr dn"><span>${STAT_N[N.down]}</span><b>−${NATURE_PCT}%</b></div>`:'<div class="bnr"><span>Neutra: não aumenta nem diminui nenhum atributo</span></div>')};
const natRow=K=>{const N=NATURES[K.nature];return `<div class="natr">Nature: <b class="ntn" data-bn="${natTip(K.nature).replace(/"/g,'&quot;')}">${N.n}</b> <small>${N.up?`<span class="gu">+${STAT_N[N.up]}</span> <span class="gd">−${STAT_N[N.down]}</span>`:'neutra'}</small></div>`};
let NATQUIT=false;
function natureConfig(){return new Promise(res=>{
  const mine=mineOrd().filter(k=>!k.clone),rnd=()=>{const ks=Object.keys(NATURES);return ks[Math.floor(Math.random()*ks.length)]};
  const finish=ok=>{clearInterval(iv);const ov=$('#nat');if(ov)ov.remove();
    if(ok){mine.forEach(k=>{k.nature=asg[k.hero.id]||rnd()});if(!ONLINE)TOK.filter(o=>o.team==='r'&&!o.clone).forEach(o=>{o.nature=rnd()});TOK.filter(o=>o.clone).forEach(c=>{c.nature=c.owner.nature})}
    res(ok)};
  const asg={};let left=NATURE_SECS,selId2=null,iv=null;
  if(STEP_MS<50||!mine.length){finish(true);return}
  const ov=document.createElement('div');ov.id='nat';document.body.append(ov);
  const chip=(k,mini)=>`<div class="nc${mini?' mini':''}${selId2===k.hero.id?' sel':''}" draggable="true" data-id="${k.hero.id}" style="--cc:${CLASSES[k.hero.cls].c}" title="${fname(k)}"><img src="${fimg(k)||''}" alt="" draggable="false" onerror="this.style.visibility='hidden'">${mini?'':`<span>${fname(k)}</span>`}</div>`;
  const render=()=>{
    const free=mine.filter(k=>!asg[k.hero.id]);
    ov.innerHTML=`<div class="nt-top"><h2>Natures Configuration</h2><div class="nt-t" id="ntT">${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}</div></div>
      <div class="nt-sub">Arraste cada criatura para uma Nature (ou clique na criatura e depois na Nature). Quem ficar sem Nature recebe uma sorteada quando o tempo acabar.</div>
      <div class="nt-body"><div class="nt-side" id="ntSide">${free.map(k=>chip(k)).join('')||'<em>Todas distribuídas</em>'}</div>
      <div class="nt-grid">${NATURE_GRID.map(r=>r.map(n=>{const N=NATURES[n],here=mine.filter(k=>asg[k.hero.id]===n);
        return `<div class="ncell${N.up?'':' neu'}" data-n="${n}"><b>${N.n}</b><small>${N.up?`<i class="gu">▲ ${STAT_N[N.up]}</i><i class="gd">▼ ${STAT_N[N.down]}</i>`:'<i>neutra</i>'}</small><div class="ncs">${here.map(k=>chip(k,true)).join('')}</div></div>`}).join('')).join('')}</div></div>
      <div class="nt-info" id="ntInfo">Passe o mouse sobre uma Nature para ver o efeito (±${NATURE_PCT}%).</div>
      <div class="nt-foot"><button id="ntOk">Confirmar</button></div>`;
    ov.querySelectorAll('.nc').forEach(c=>{const id=+c.dataset.id;c.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(id));e.dataTransfer.effectAllowed='move';selId2=id};
      c.onclick=e=>{e.stopPropagation();selId2=selId2===id?null:id;render()}});
    const put=(id,n)=>{if(n)asg[id]=n;else delete asg[id];selId2=null;render()};
    ov.querySelectorAll('.ncell').forEach(c=>{const n=c.dataset.n;c.ondragover=e=>{e.preventDefault();c.classList.add('ov')};c.ondragleave=()=>c.classList.remove('ov');
      c.ondrop=e=>{e.preventDefault();const s=e.dataTransfer.getData('text/plain');if(s!=='')put(+s,n)};
      c.onclick=()=>{if(selId2!==null)put(selId2,n)};c.onmouseenter=()=>{$('#ntInfo').innerHTML=`<b>${NATURES[n].n}</b> — ${natEff(n)}`}});
    const sd=$('#ntSide');sd.ondragover=e=>e.preventDefault();sd.ondrop=e=>{e.preventDefault();const s=e.dataTransfer.getData('text/plain');if(s!=='')put(+s,null)};sd.onclick=()=>{if(selId2!==null)put(selId2,null)};
    $('#ntOk').onclick=()=>finish(true)};
  render();
  iv=setInterval(()=>{if(NATQUIT||!document.body.contains(ov)){clearInterval(iv);res(false);return}left--;const t=$('#ntT');if(t)t.textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;if(left<=10&&t)t.classList.add('lo');if(left<=0)finish(true)},1000)})}
async function intro(){const ids=mineOrd().map(k=>k.hero.id);if(!ids.length)return;const wt=ms=>new Promise(r=>setTimeout(r,STEP_MS<50?1:ms));
  const tc=ids.map(id=>document.querySelector(`#tray .card[data-id="${id}"]`)),tk=ids.map(id=>document.querySelector(`.tok[data-key="b${id}"]`)),dk=$('#deck');
  const put=(c,t,anim)=>{c.style.transition=anim?'':'none';c.style.transform=t;if(!anim){void c.offsetWidth;c.style.transition=''}};
  try{updateCards();tc.forEach(c=>c.style.visibility='hidden');tk.forEach(e=>{if(e)e.style.opacity=0});
    const rs=tc.map(c=>c.getBoundingClientRect()),L=Math.min(...rs.map(r=>r.left)),T=Math.min(...rs.map(r=>r.top)),Rt=Math.max(...rs.map(r=>r.right)),Bt=Math.max(...rs.map(r=>r.bottom)),
      tcx=(L+Rt)/2,tcy=(T+Bt)/2,f=Math.min(2.2,innerWidth*.64/(Rt-L),innerHeight*.5/(Bt-T)),cx=innerWidth/2,cy=innerHeight*.42,
      ctr=r=>[r.left+r.width/2,r.top+r.height/2];
    dk.innerHTML=ids.map((id,i)=>{const r=rs[i];return `<div class="dk" style="--cc:${CLASSES[HEROES[id].cls].c};left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"><div class="dkin"><div class="dkf"></div><div class="dkb"><i>MB</i></div></div></div>`}).join('');
    const cs=[...dk.children];cs.forEach((c,i)=>{const cl=tc[i].cloneNode(true);cl.classList.remove('sel');cl.style.visibility='visible';cl.querySelectorAll('.evar').forEach(e=>e.remove());c.querySelector('.dkf').append(cl)});
    dk.className='on';
    /* NOVA ANIMAÇÃO: 1) as 5 cartas aparecem viradas (verso) no centro: 3 em cima e 2 embaixo, centralizadas; 2) todas viram AO MESMO TEMPO e voam juntas para suas posições na bandeja */
    const cw0=rs[0].width,ch0=rs[0].height,s2=Math.min(1.7,innerWidth*.62/(3*cw0+2*14),innerHeight*.66/(2*ch0+14)),gp=14,
      slot=i=>i<3?[cx+(i-1)*(cw0*s2+gp),cy-(ch0*s2+gp)/2]:[cx+(i-3.5)*(cw0*s2+gp),cy+(ch0*s2+gp)/2];
    cs.forEach((c,i)=>{const [x,y]=ctr(rs[i]),[px,py]=slot(i);put(c,`translate(${px-x}px,${py-y}px) scale(${s2})`,false)});await wt(900);
    cs.forEach((c,i)=>{c.classList.add('flip');put(c,'translate(0px,0px) scale(1)',true)});await wt(900);
    cs.forEach((c,i)=>{c.style.opacity=0;tc[i].style.visibility='';if(tc[i].animate)tc[i].animate([{filter:'brightness(1.8)'},{filter:'none'}],{duration:320});if(tk[i])tk[i].style.opacity=''});await wt(300);
  }finally{dk.className='';dk.innerHTML='';tc.forEach(c=>c.style.visibility='');tk.forEach(e=>{if(e)e.style.opacity=''})}}
/* OTIMIZAÇÃO: o terreno (grama, árvores, rio, lanes, bases: ~6000 elementos com filtros) nunca muda. Depois de desenhado uma vez
   ele vira UMA imagem (canvas) e o SVG vivo fica só com torres, peões, monstros e quadrados. MAP_RASTER (data.js) = escala da imagem; 0 = desliga e mantém o vetor */
let TERR_GEN=0;
function rasterTerrain(staticH){const sc=typeof MAP_RASTER==='number'?MAP_RASTER:1.5;if(!sc||sc<=0)return;const gen=++TERR_GEN,
  cw=Math.min(Math.round(W*sc),4096),k=cw/W,ch=Math.round(H*k),
  svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${cw}" height="${ch}">${staticH}</svg>`,im=new Image();
  im.onload=()=>{if(gen!==TERR_GEN)return;try{const c=document.createElement('canvas');c.width=cw;c.height=ch;c.getContext('2d').drawImage(im,0,0,cw,ch);
    c.toBlob(bl=>{if(!bl||gen!==TERR_GEN)return;const t=document.getElementById('terrain');if(!t)return;const u=URL.createObjectURL(bl);
      const img=document.createElementNS('http://www.w3.org/2000/svg','image');img.setAttribute('href',u);img.setAttribute('width',W);img.setAttribute('height',H);img.setAttribute('preserveAspectRatio','none');img.setAttribute('style','pointer-events:none');
      img.addEventListener('load',()=>{if(gen===TERR_GEN&&t.parentNode){t.replaceChildren(img);t.dataset.raster='1'}},{once:true})},'image/webp',.92)}catch(e){console.warn('raster do terreno falhou, mantendo vetor',e)}};
  im.onerror=()=>console.warn('raster do terreno falhou, mantendo vetor');im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}

/* ===== RELEVO / ALTURA (inspirado em League of Legends e Dota 2: high ground só na selva) =====
   ELEV[id] = altura do quadrado: 0 plano · +1 platô (alto). Lanes, rio, bases e o entorno deles ficam SEMPRE planos.
   O platô só tem acesso por RAMPAS DE MADEIRA (RAMPS = pares {f:quadrado de baixo, h:quadrado de cima}); todas as outras bordas são intransponíveis (laranja).
   Visão: quem está no alto vê o alto e o baixo (com um pequeno alcance extra); quem está embaixo NÃO vê o platô (exceto a ELEV_CFG.peek quadrado de distância).
   Ganchos para skills futuras: elevOf(k), k.elevMod, terraform(ids,delta), skill.elevRange, ELEV_CFG.dmgPerLevel (veja GUIA_ASSETS.md) */
const ELEV_DEF={on:true,seed:77,high:.30,low:0,minCluster:4,visBonus:{high:1,low:-1},peek:1,dmgPerLevel:0};
const EC=()=>Object.assign({},ELEV_DEF,typeof ELEV_CFG!=='undefined'?ELEV_CFG:{});
let ELEV=[],RAMPS=[];
const elevAt=id=>ELEV[id]|0,elevOf=o=>elevAt(o.node)+(o.elevMod||0),elevTxt=e=>e>0?'Alto ▲':e<0?'Baixo ▼':'Plano';
const elevMult=(a,t)=>{const p=EC().dmgPerLevel;return p?Math.max(.5,1+p*(elevOf(a)-elevOf(t))):1};
const mirrorId=id=>{const n=NODES[id];return CELL[(FR-1-n.r)*FC+(FC-1-n.c)]};
const D4S=[[1,0],[-1,0],[0,1],[0,-1]];
const nb4=id=>{const n=NODES[id],o=[];D4S.forEach(([dc,dr])=>{const c=n.c+dc,r=n.r+dr;if(c>=0&&r>=0&&c<FC&&r<FR){const q=CELL[r*FC+c];if(q!==null&&q!==undefined)o.push(q)}});return o};
function genReliefImg(){const k=W/MAPIMG.size[0],inPoly=(x,y,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  NODES.forEach(n=>{if(n.k==='jungle'&&MAPIMG.plateaus.some(P=>{let ins=0;for(let i=0;i<5;i++)for(let j=0;j<5;j++)if(inPoly((n.x+(i-2)*CW*.2)/k,(n.y+(j-2)*CH*.2)/k,P))ins++;return ins>=19}))ELEV[n.id]=1   /* o quadrado só vira high ground se pelo menos 75% dele estiver dentro do polígono (evita quadrados de selva na borda) */});
  {const W2=(wc,wr)=>SIDE==='red'?[FC-1-wc,FR-1-wr]:[wc,wr],cells=(L,v)=>L.forEach(([wc,wr])=>{const l=W2(wc,wr),n=CELL[l[1]*FC+l[0]];if(n!==undefined&&NODES[n]&&NODES[n].k==='jungle')ELEV[n]=v});cells([[7,7],[15,4],[16,4],[17,4],[18,4],[19,4]],1);cells([[28,7]],0)}   /* ajustes manuais (células da arte): + high ground, - high ground */
  MAPIMG.ramps.forEach(([rx,ry])=>{const px=rx*k,py=ry*k;let best=null,bd=1e9;
    NODES.forEach(a=>{if(ELEV[a.id]!==0||a.k==='base'||a.k==='basez')return;nb4(a.id).forEach(b=>{if(ELEV[b]<=0)return;const m=[(a.x+NODES[b].x)/2,(a.y+NODES[b].y)/2],d=Math.hypot(m[0]-px,m[1]-py);if(d<bd){bd=d;best={f:a.id,h:b}}})});
    if(best&&bd<CW*2.5){if(!RAMPS.some(r=>r.f===best.f&&r.h===best.h))RAMPS.push(best)}else console.warn('rampa sem plateau por perto (px)',rx,ry)});
  NODES.forEach(n=>[...ADJ[n.id]].forEach(m=>{if((ELEV[n.id]>0)!==(ELEV[m]>0)&&!RAMPS.some(r=>(r.f===n.id&&r.h===m)||(r.f===m&&r.h===n.id)))ADJ[n.id].delete(m)}))}
function genRelief(){ELEV=new Array(NODES.length).fill(0);RAMPS=[];const cf=EC();if(!cf.on)return;if(useImg()&&MAPIMG.plateaus&&MAPIMG.plateaus.length)return genReliefImg();
  const h2=(x,y)=>{let s=(x*374761393+y*668265263+cf.seed*1274126177)|0;s=(s^(s>>>13))*1274126177|0;return((s^(s>>>16))>>>0)/4294967295},
    sm=t=>t*t*(3-2*t),vn=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=sm(x-x0),fy=sm(y-y0);return(h2(x0,y0)*(1-fx)+h2(x0+1,y0)*fx)*(1-fy)+(h2(x0,y0+1)*(1-fx)+h2(x0+1,y0+1)*fx)*fy},
    F=(c,r)=>vn(c/4.2,r/3.6)*.65+vn(c/2.1+40,r/1.9+9)*.35;
  const el=NODES.filter(n=>n.k==='jungle'&&[...ADJ[n.id]].every(a=>NODES[a].k==='jungle')).map(n=>({n,v:(F(n.c,n.r)+F(FC-1-n.c,FR-1-n.r))/2}));
  if(!el.length)return;const vs=el.map(e=>e.v).sort((a,b)=>a-b),th=vs[Math.min(vs.length-1,Math.max(0,Math.floor((1-cf.high)*vs.length)))];
  el.forEach(e=>{ELEV[e.n.id]=e.v>=th?1:0});
  NODES.forEach(n=>{const m=mirrorId(n.id);if(m!==null&&m!==undefined&&ELEV[n.id]!==ELEV[m])ELEV[n.id]=ELEV[m]=0});
  const comp=new Array(NODES.length).fill(-1),cl=[];
  NODES.forEach(n=>{if(ELEV[n.id]<=0||comp[n.id]>=0)return;const grp=[n.id],st=[n.id];comp[n.id]=cl.length;while(st.length){const a=st.pop();nb4(a).forEach(b=>{if(comp[b]<0&&ELEV[b]>0){comp[b]=cl.length;grp.push(b);st.push(b)}})}cl.push(grp)});
  cl.forEach((grp,ci)=>{if(grp.length<cf.minCluster){grp.forEach(x=>ELEV[x]=0);cl[ci]=null}});
  const live=cl.filter(Boolean).map(grp=>({grp,key:Math.min(...grp)})).sort((a,b)=>a.key-b.key),done=new Set(),hs=(a,b)=>h2(a*7+3,b*13+5);
  const edgesOf=grp=>{const o=[];grp.forEach(h=>nb4(h).forEach(f=>{if(ELEV[f]===0&&NODES[f].k==='jungle')o.push({f,h})}));return o};
  const mid=e=>[(NODES[e.f].x+NODES[e.h].x)/2,(NODES[e.f].y+NODES[e.h].y)/2];
  const addR=(f,h)=>{if(!RAMPS.some(r=>r.f===f&&r.h===h))RAMPS.push({f,h})};
  live.forEach(c=>{if(done.has(c))return;done.add(c);
    const mc=live.find(o=>o!==c&&o.grp.includes(mirrorId(c.grp[0])));
    const E=edgesOf(c.grp);if(!E.length)return;const want=c.grp.length>=10?3:2,pick=[];
    E.sort((a,b)=>hs(a.f,a.h)-hs(b.f,b.h));pick.push(E[0]);
    while(pick.length<want&&pick.length<E.length){let best=null,bd=-1;E.forEach(e=>{if(pick.includes(e))return;const m=mid(e),d=Math.min(...pick.map(p=>{const q=mid(p);return Math.hypot(m[0]-q[0],m[1]-q[1])}));if(d>bd){bd=d;best=e}});if(!best||bd<CW*2.2)break;pick.push(best)}
    pick.forEach(e=>{addR(e.f,e.h);addR(mirrorId(e.f),mirrorId(e.h))});
    if(mc)done.add(mc)});
  NODES.forEach(n=>[...ADJ[n.id]].forEach(m=>{if((ELEV[n.id]>0)!==(ELEV[m]>0)&&!RAMPS.some(r=>(r.f===n.id&&r.h===m)||(r.f===m&&r.h===n.id)))ADJ[n.id].delete(m)}))}
function terraform(ids,delta,set){ids.forEach(id=>{const n=NODES[id];if(!n||n.k!=='jungle')return;ELEV[id]=set?delta:Math.max(-1,Math.min(1,elevAt(id)+delta))});reliefRefresh()}
const onHigh=(x,y)=>{const id=cellAt(x,y);return id!==null&&id!==undefined&&ELEV[id]>0};
function treeSvg(x,y,r,t,k){
  let h=`<ellipse cx="${x+r*.9}" cy="${y+r*.72}" rx="${r*1.3}" ry="${r*.4}" fill="#03140a" opacity=".42"/><rect x="${x-2.5}" y="${y-2}" width="5" height="${r*.6}" fill="#4a3320"/>`;
  if(!t){const c=128+k*26,l=23+k*10,tier=(yt,yb,hw,li)=>`<path d="M${x} ${yt}L${x-hw} ${yb}H${x+hw}Z" fill="hsl(${c} 56% ${l+li}%)" stroke="hsl(${c} 60% ${Math.max(6,l+li-9)}%)" stroke-width="1.3" stroke-linejoin="round"/><path d="M${x} ${yt}L${x-hw} ${yb}H${x}Z" fill="hsl(${c} 62% ${l+li+8}%)" opacity=".8"/><path d="M${x} ${yt}L${x+hw} ${yb}H${x}Z" fill="#021508" opacity=".3"/>`;
    h+=tier(y-r*.8,y+r*.7,r,0)+tier(y-r*1.5,y-r*.1,r*.8,3)+tier(y-r*2.1,y-r*.9,r*.55,6)}
  else{const c=84+k*30,l=30+k*10;
    h+=`<circle cx="${x}" cy="${y-r*.7}" r="${r*.95}" fill="hsl(${c} 52% ${l-4}%)" stroke="hsl(${c} 55% ${l-12}%)" stroke-width="1.4"/><circle cx="${x-r*.25}" cy="${y-r*.95}" r="${r*.68}" fill="hsl(${c} 58% ${l+5}%)"/><circle cx="${x-r*.45}" cy="${y-r*1.15}" r="${r*.32}" fill="hsl(${c} 64% ${l+15}%)" opacity=".9"/><circle cx="${x+r*.42}" cy="${y-r*.4}" r="${r*.5}" fill="#021508" opacity=".24"/>`}
  return h}
function rampSvg(rp){const f=NODES[rp.f],hh=NODES[rp.h],dx=hh.x-f.x,dy=hh.y-f.y,L=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)*180/Math.PI,vert=Math.abs(dy)>Math.abs(dx),w=(vert?CW:CH)*.62,len=L*1.12,x0=-len*.5-L*.06;
  const mx=(f.x+hh.x)/2,my=(f.y+hh.y)/2;let s=`<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${ang.toFixed(1)})">`;
  s+=`<polygon points="${x0},${-w*.52+5} ${x0+len},${-w*.46+5} ${x0+len},${w*.46+5} ${x0},${w*.52+5}" fill="#000" opacity=".28"/>`;
  s+=`<polygon points="${x0},${-w*.5} ${x0+len},${-w*.42} ${x0+len},${w*.42} ${x0},${w*.5}" fill="url(#rampg)" stroke="#4a2d14" stroke-width="2.4" stroke-linejoin="round"/>`;
  const n=8;for(let i=1;i<n;i++){const x=x0+len*i/n,ww=w*(.5-.08*i/n);s+=`<line x1="${x}" y1="${-ww}" x2="${x}" y2="${ww}" stroke="#5b3818" stroke-width="2" opacity=".75"/><line x1="${x+2}" y1="${-ww+2}" x2="${x+2}" y2="${ww-2}" stroke="#e8bd7a" stroke-width="1" opacity=".45"/>`}
  s+=`<line x1="${x0}" y1="${-w*.5}" x2="${x0+len}" y2="${-w*.42}" stroke="#3a2210" stroke-width="5" stroke-linecap="round"/><line x1="${x0}" y1="${w*.5}" x2="${x0+len}" y2="${w*.42}" stroke="#3a2210" stroke-width="5" stroke-linecap="round"/><line x1="${x0}" y1="${-w*.5}" x2="${x0+len}" y2="${-w*.42}" stroke="#a9763f" stroke-width="2" stroke-linecap="round"/><line x1="${x0}" y1="${w*.5}" x2="${x0+len}" y2="${w*.42}" stroke="#a9763f" stroke-width="2" stroke-linecap="round"/>`;
  for(const t of [.05,.5,.95])for(const sg of [-1,1]){const x=x0+len*t,y=sg*w*(.5-.08*t);s+=`<rect x="${x-3}" y="${y-3}" width="6" height="6" rx="1.5" fill="#6b4220" stroke="#2f1b0c" stroke-width="1.2"/>`}
  return s+'</g>'}
function reliefMarkup(){const cf=EC();if(!cf.on)return'';if(useImg())return'';   // com o mapa em imagem o relevo ja esta desenhado na arte
  const ij=n=>[Math.round((n.x-GX0)/CW),Math.round((n.y-GY0)/CH)],hi=new Set(),hid=[];
  NODES.forEach(n=>{if(ELEV[n.id]>0){hi.add(ij(n).join(','));hid.push(n.id)}});
  if(!hi.size)return'';
  const hs=(a,b,s=0)=>{let x=(a*374761393+b*668265263+s*69069)|0;x=(x^(x>>>13))*1274126177|0;return((x^(x>>>16))>>>0)/4294967295},
    V=(a,b)=>[GX0+(a-.5)*CW,GY0+(b-.5)*CH],D=Math.round(CH*.36);
  const loops=set=>{const out=new Map();const add=(p,q)=>{const k=p.join(',');if(!out.has(k))out.set(k,[]);out.get(k).push({p,q,u:0})};
    set.forEach(k=>{const[i,j]=k.split(',').map(Number);if(!set.has(`${i},${j-1}`))add([i,j],[i+1,j]);if(!set.has(`${i+1},${j}`))add([i+1,j],[i+1,j+1]);if(!set.has(`${i},${j+1}`))add([i+1,j+1],[i,j+1]);if(!set.has(`${i-1},${j}`))add([i,j+1],[i,j])});
    const res=[];out.forEach(list=>list.forEach(e0=>{if(e0.u)return;const pts=[];let e=e0;while(e&&!e.u){e.u=1;const a=V(e.p[0],e.p[1]),b=V(e.q[0],e.q[1]);
        const jx=hs(e.p[0],e.p[1],1),jy=hs(e.p[0],e.p[1],2),ex=hs(e.p[0]+e.q[0],e.p[1]+e.q[1],3),ey=hs(e.p[0]+e.q[0],e.p[1]+e.q[1],4);
        pts.push([a[0]+(jx-.5)*CW*.3,a[1]+(jy-.5)*CH*.3]);pts.push([(a[0]+b[0])/2+(ex-.5)*CW*.24,(a[1]+b[1])/2+(ey-.5)*CH*.24]);
        e=(out.get(e.q.join(','))||[]).find(z=>!z.u)}
      if(pts.length>2)res.push(pts)}));return res},
    path=lp=>lp.map(pts=>{const n=pts.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],s=m(pts[n-1],pts[0]);let d=`M${s[0].toFixed(1)} ${s[1].toFixed(1)}`;for(let i=0;i<n;i++){const c=pts[i],e=m(c,pts[(i+1)%n]);d+=`Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`}return d+'Z'}).join('');
  const P=path(loops(hi));
  let o=`<defs><linearGradient id="rkw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8885c"/><stop offset=".5" stop-color="#6f5436"/><stop offset="1" stop-color="#3a2a18"/></linearGradient>
    <linearGradient id="plg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#78b848"/><stop offset=".55" stop-color="#5da23c"/><stop offset="1" stop-color="#4a8a33"/></linearGradient>
    <linearGradient id="rampg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6a37"/><stop offset="1" stop-color="#cf9d57"/></linearGradient></defs>`;
  o+=`<path d="${P}" transform="translate(0 ${D*1.9})" fill="#0a2a10" opacity=".32"/><path d="${P}" transform="translate(0 ${D})" fill="url(#rkw)" stroke="#2f291f" stroke-width="3" stroke-linejoin="round"/>`;
  o+=`<path d="${P}" transform="translate(0 ${D*.62})" fill="none" stroke="#2f291f" stroke-opacity=".38" stroke-width="2.5" stroke-dasharray="16 8 5 8"/><path d="${P}" transform="translate(0 ${D*.3})" fill="none" stroke="#2f291f" stroke-opacity=".25" stroke-width="2" stroke-dasharray="9 14"/>`;
  o+=`<path d="${P}" fill="url(#plg)" stroke="#3f7a2d" stroke-width="3" stroke-linejoin="round"/><path d="${P}" fill="none" stroke="#c6ee8c" stroke-width="3" opacity=".7" stroke-linejoin="round" transform="translate(0 -1.5)"/>`;
  const rpc=new Set();RAMPS.forEach(r=>{rpc.add(r.h);nb4(r.h).forEach(x=>rpc.add(x))});
  let det='',trees=[];
  hid.forEach(id=>{const n=NODES[id];
    for(let i=0;i<3;i++){const x=n.x+(hs(id,i,31)-.5)*CW*.9,y=n.y+(hs(id,i,32)-.5)*CH*.9;det+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}l-3 -9M${x.toFixed(1)} ${y.toFixed(1)}l1 -11M${x.toFixed(1)} ${y.toFixed(1)}l4 -8" stroke="hsl(${100+hs(id,i,33)*30} 50% ${28+hs(id,i,34)*10}%)" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/>`}
    if(hs(id,1,35)>.8)det+=`<circle cx="${n.x+(hs(id,2,36)-.5)*CW*.7}" cy="${n.y+(hs(id,3,37)-.5)*CH*.7}" r="2.6" fill="${['#ffe86a','#ffffff','#ff9ec8'][Math.floor(hs(id,4,38)*3)]}" opacity=".9"/>`;
    if(!rpc.has(id)&&hs(id,5,41)>.3){const k=hs(id,6,42);trees.push([n.x+(hs(id,7,43)-.5)*CW*.55,n.y+(hs(id,8,44)-.5)*CH*.45+CH*.1,15+hs(id,9,45)*13,hs(id,10,46)<.7?0:1,k])}});
  o+=det;
  RAMPS.forEach(r=>o+=rampSvg(r));
  trees.sort((a,b)=>a[1]-b[1]).forEach(t=>o+=treeSvg(...t));
  return o}
function reliefRefresh(){const r=document.getElementById('relief');if(r){r.innerHTML=reliefMarkup();if(typeof renderFog==='function')renderFog()}}
function drawMap(me,foe){
  let s=11;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  buildGraph();genRelief();
  const RIV=`M${TLC[0]} ${TLC[1]}L${BRC[0]} ${BRC[1]}`;
  let h=`<defs><filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="34"/></filter>
  <linearGradient id="grass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fae42"/><stop offset=".5" stop-color="#5c9b3a"/><stop offset="1" stop-color="#4b8836"/></linearGradient>
  <radialGradient id="gb"><stop offset="0" stop-color="#3b9bff" stop-opacity=".2"/><stop offset="1" stop-color="#3b9bff" stop-opacity="0"/></radialGradient>
  <radialGradient id="gr"><stop offset="0" stop-color="#ff5a4a" stop-opacity=".2"/><stop offset="1" stop-color="#ff5a4a" stop-opacity="0"/></radialGradient>
  <radialGradient id="pit"><stop offset="0" stop-color="#ff7a3a" stop-opacity=".65"/><stop offset="1" stop-color="#ff7a3a" stop-opacity="0"/></radialGradient>
  <pattern id="brick" width="64" height="32" patternUnits="userSpaceOnUse"><rect width="64" height="32" fill="#cdd3d9"/><path d="M0 0H64M0 16H64M32 0V16M0 16V32M64 16V32" stroke="#a4aeb9" stroke-width="2" fill="none"/><rect x="4" y="4" width="22" height="8" fill="#e3e8ec" opacity=".6"/></pattern>
  <pattern id="rockp" width="120" height="90" patternUnits="userSpaceOnUse"><rect width="120" height="90" fill="#7d8691"/><ellipse cx="22" cy="20" rx="26" ry="16" fill="#97a0aa"/><ellipse cx="82" cy="30" rx="30" ry="18" fill="#6b747f"/><ellipse cx="50" cy="68" rx="34" ry="18" fill="#8a939e"/><ellipse cx="104" cy="74" rx="20" ry="13" fill="#a3acb6"/><path d="M0 45Q30 40 60 46T120 44M10 88Q40 80 70 86" stroke="#59616b" stroke-width="2.500" fill="none"/></pattern>
  <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".12"/><stop offset=".45" stop-color="#ffe9a8" stop-opacity="0"/><stop offset="1" stop-color="#021a0c" stop-opacity=".3"/></linearGradient>
  <linearGradient id="stoneg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4bcc5"/><stop offset=".55" stop-color="#8a949f"/><stop offset="1" stop-color="#5e6873"/></linearGradient>
  <pattern id="tile" width="72" height="72" patternUnits="userSpaceOnUse"><rect width="72" height="72" fill="#7d8894"/><rect x="2" y="2" width="32" height="32" rx="3" fill="#8e99a5"/><rect x="38" y="2" width="32" height="32" rx="3" fill="#86919d"/><rect x="2" y="38" width="32" height="32" rx="3" fill="#86919d"/><rect x="38" y="38" width="32" height="32" rx="3" fill="#8e99a5"/><path d="M2 2H34M2 2V34M38 38H70M38 38V70" stroke="#b5bfca" stroke-width="2" opacity=".55" fill="none"/></pattern></defs>
  <rect width="${W}" height="${H}" fill="url(#grass)"/>`;
  for(let i=0;i<110;i++)h+=`<ellipse cx="${rnd()*W}" cy="${rnd()*H}" rx="${50+rnd()*150}" ry="${34+rnd()*80}" fill="hsl(${78+rnd()*46} 48% ${32+rnd()*17}%)" opacity=".34"/>`;
  for(let i=0;i<700;i++){const x=rnd()*W,y=rnd()*H;h+=`<path d="M${x} ${y}l-3 -9M${x} ${y}l1 -11M${x} ${y}l4 -8" stroke="hsl(${88+rnd()*40} 52% ${19+rnd()*10}%)" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/>`}
  for(let i=0;i<150;i++){const x=rnd()*W,y=rnd()*H,c=['#ffe86a','#ffffff','#ff9ec8','#ffb347'][Math.floor(rnd()*4)];h+=`<circle cx="${x}" cy="${y}" r="${2+rnd()*2.4}" fill="${c}" opacity=".85"/><circle cx="${x}" cy="${y}" r="1" fill="#e07a1f"/>`}
  h+=`<ellipse cx="${BLUE[0]}" cy="${BLUE[1]}" rx="760" ry="640" fill="url(#gb)"/><ellipse cx="${RED[0]}" cy="${RED[1]}" rx="760" ry="640" fill="url(#gr)"/>`;
  // rio e lanes: terra batida ocre + rio azul-profundo/turquesa
  {const rdx=BRC[0]-TLC[0],rdy=BRC[1]-TLC[1],rl=Math.hypot(rdx,rdy),nx=-rdy/rl,ny=rdx/rl,sw=(w,c,o=1,x='')=>`<path d="${RIV}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}" ${x}/>`;
  h+=`<g filter="url(#rough)">`+sw(184,'#3a2a16',.55,'transform="translate(5 8)"')+sw(166,'#6e5532')+sw(152,'#9a7e4c')+sw(136,'#2fc9dc')+sw(118,'#1d8fcb')+sw(88,'#0f62ab')+sw(48,'#0a3f84')+sw(20,'#08306a',.7);
  LANES.forEach(l=>{const d='M'+l.map(q=>q.join(' ')).join('L');
    h+=`<path d="${d}" fill="none" stroke="#2c4a14" stroke-opacity=".5" stroke-width="164" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#7a5a2a" stroke-width="146" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#b98d4a" stroke-width="134" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#cfa45e" stroke-width="112" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ddb877" stroke-opacity=".75" stroke-width="64" stroke-linejoin="round" stroke-linecap="round"/>`});
  h+=`</g>`;
  [-34,-14,8,28].forEach((o,i)=>{h+=`<path d="${RIV}" transform="translate(${(nx*o).toFixed(1)} ${(ny*o).toFixed(1)})" fill="none" stroke="#c9f7ff" stroke-opacity="${.32+i%2*.18}" stroke-width="${2+i%2}" stroke-dasharray="${26+i*8} ${40+i*11}" stroke-dashoffset="${i*37}" stroke-linecap="round"/>`});
  [-70,70].forEach(o=>{h+=`<path d="${RIV}" transform="translate(${(nx*o).toFixed(1)} ${(ny*o).toFixed(1)})" fill="none" stroke="#e8fcff" stroke-opacity=".38" stroke-width="3" stroke-dasharray="16 26" stroke-linecap="round"/>`});}
  for(let i=0;i<300;i++){const l=LANES[i%3],k=Math.floor(rnd()*(l.length-1)),t=rnd(),a=l[k],b=l[k+1],q=(rnd()-.5)*96,big=rnd()<.3;
    h+=`<circle cx="${a[0]+(b[0]-a[0])*t+q}" cy="${a[1]+(b[1]-a[1])*t+q}" r="${big?3.5+rnd()*3:1.4+rnd()*2.4}" fill="${big?'#9c9484':'#8d6a36'}" opacity="${big?.85:.55}"${big?' stroke="#5d5649" stroke-width="1.2"':''}/>`}
  // ponte de pedra na travessia da lane central
  {const bc=[(BLUE[0]+RED[0])/2,(BLUE[1]+RED[1])/2],ba=Math.atan2(RED[1]-BLUE[1],RED[0]-BLUE[0])*180/Math.PI;let b=`<g transform="translate(${bc[0].toFixed(1)} ${bc[1].toFixed(1)}) rotate(${ba.toFixed(1)})">`;
   b+=`<rect x="-168" y="-52" width="336" height="124" rx="14" fill="#021a30" opacity=".5" transform="translate(10 16)"/>`;
   b+=`<rect x="-164" y="-58" width="328" height="116" rx="8" fill="#4d4638"/><rect x="-158" y="-52" width="316" height="104" rx="5" fill="url(#stoneg)" stroke="#3a352b" stroke-width="3"/>`;
   for(let i=-5;i<=5;i++)b+=`<path d="M${i*28} -52V52" stroke="#5d6670" stroke-width="2" opacity=".6"/>`;
   for(let i=-5;i<=5;i++)for(const y of [-26,0,26])b+=`<path d="M${i*28-14} ${y+13}h28" stroke="#c9d0d8" stroke-width="1.5" opacity=".28"/>`;
   for(const sg of [-1,1]){const y0=sg<0?-74:52;b+=`<rect x="-170" y="${y0+5}" width="340" height="22" rx="5" fill="#04202e" opacity=".4"/><rect x="-170" y="${y0}" width="340" height="22" rx="5" fill="#7d8791" stroke="#2f353c" stroke-width="3"/><rect x="-170" y="${y0}" width="340" height="9" rx="4" fill="#c4cbd3"/>`;for(let i=-5;i<=5;i++)b+=`<path d="M${i*31} ${y0}v22" stroke="#4b535c" stroke-width="2"/>`;
     for(const x of [-170,170])b+=`<rect x="${x-13}" y="${y0-9}" width="26" height="40" rx="5" fill="#9aa3ad" stroke="#2f353c" stroke-width="3"/><rect x="${x-13}" y="${y0-9}" width="26" height="12" rx="4" fill="#d3d9df"/>`}
   h+=b+'</g>'}
  // acampamentos
  CAMPS.forEach(([x,y])=>{h+=`<circle cx="${x}" cy="${y}" r="62" fill="#8a7448" opacity=".55"/>`;for(let a=0;a<9;a++){const t=a/9*6.283;h+=`<circle cx="${x+Math.cos(t)*52}" cy="${y+Math.sin(t)*52}" r="${5+rnd()*5}" fill="#a3a79f" stroke="#6b6f68" stroke-width="1.5"/>`}h+=`<circle cx="${x}" cy="${y}" r="20" fill="#c0603a" opacity=".85"/><circle cx="${x}" cy="${y}" r="8" fill="#ffd36a"/>`});
  // arbustos: moitas densas na selva
  for(let i=0;i<150;i++){const p=[rnd()*W,rnd()*H];if(onHigh(p[0],p[1])||onHigh(p[0],p[1]-CH*.7)||nearLane(p,92)||dist(p,BLUE)<230||dist(p,RED)<230||dist(p,PIT)<120)continue;const r=14+rnd()*16,c=100+rnd()*34;
    h+=`<ellipse cx="${p[0]+4}" cy="${p[1]+r*.55}" rx="${r*1.5}" ry="${r*.5}" fill="#134a1a" opacity=".3"/>`;for(let j=0;j<3;j++){const dx=(j-1)*r*.8,dy=(j%2)*-r*.3;h+=`<circle cx="${p[0]+dx}" cy="${p[1]+dy}" r="${r*(.85-.12*j%2)}" fill="hsl(${c} 55% ${24+j*3}%)" stroke="hsl(${c} 55% 17%)" stroke-width="1.500"/><circle cx="${p[0]+dx-r*.25}" cy="${p[1]+dy-r*.3}" r="${r*.42}" fill="hsl(${c} 62% ${40+j*3}%)" opacity=".8"/>`}}
  // pedras
  for(let i=0;i<90;i++){const p=[rnd()*W,rnd()*H];if(onHigh(p[0],p[1])||onHigh(p[0],p[1]-CH*.7)||nearLane(p,80)||dist(p,BLUE)<200||dist(p,RED)<200)continue;const r=7+rnd()*16;let d='';for(let a=0;a<6;a++){const t=a/6*6.283,rr=r*(.7+rnd()*.5);d+=(a?'L':'M')+(p[0]+Math.cos(t)*rr)+' '+(p[1]+Math.sin(t)*rr*.7)}
    h+=`<path d="${d}Z" fill="hsl(${30+rnd()*20} 8% ${58+rnd()*14}%)" stroke="#6f695d" stroke-width="2"/>`}
  // árvores (ordenadas por profundidade)
  const tr=[];
  for(let i=0;i<8000&&tr.length<1100;i++){const p=[30+rnd()*(W-60),30+rnd()*(H-60)],edge=Math.min(p[0],p[1],W-p[0],H-p[1])<120;
    if(onHigh(p[0],p[1])||onHigh(p[0],p[1]-18)||onHigh(p[0],p[1]-CH*.6)||onHigh(p[0],p[1]-44)||nearLane(p,edge?72:96)||dist(p,BLUE)<190||dist(p,RED)<190||dist(p,PIT)<110||CAMPS.some(c=>dist(p,c)<80)||TOWERS.some(t=>Math.hypot(t.p[0]-p[0],t.p[1]-p[1])<70))continue;
    tr.push([p[0],p[1],16+rnd()*16,rnd()<.7?0:1,rnd()])}
  tr.sort((a,b)=>a[1]-b[1]).forEach(t=>{h+=treeSvg(...t)});
  // luz de cima e moldura de rocha (relevo 2.5D)
  h+=`<rect width="${W}" height="${H}" fill="url(#lg)"/>`;
  {const ins=46,ib=84,pts=[];for(let x=ins;x<=W-ins;x+=64)pts.push([x,ins+rnd()*16]);for(let y=ins;y<=H-ib;y+=64)pts.push([W-ins-rnd()*16,y]);for(let x=W-ins;x>=ins;x-=64)pts.push([x,H-ib-rnd()*18]);for(let y=H-ib;y>=ins;y-=64)pts.push([ins+rnd()*16,y]);
   const inner='M'+pts.map(p=>p.map(v=>v.toFixed(0)).join(' ')).join('L')+'Z',outer=`M0 0H${W}V${H}H0Z`;
   const stones=(w,fillc,dash,off,dy,op=1)=>`<path d="${inner}" fill="none" stroke="${fillc}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-dashoffset="${off}" stroke-linejoin="round" transform="translate(0 ${dy})" opacity="${op}"/>`;
   h+=`<path d="${inner}" fill="none" stroke="#021a0a" stroke-opacity=".5" stroke-width="40" stroke-linejoin="round" transform="translate(6 20)"/>`
     +`<path d="${outer} ${inner}" fill-rule="evenodd" fill="url(#rockp)" stroke="#2f353c" stroke-width="4"/>`
     +stones(46,'#2d333a','none',0,6)+stones(42,'#6a747f','none',0,0)+stones(38,'#8e98a3','34 5',0,0)+stones(38,'#7a848f','5 34',34,0)+stones(8,'#d0d6dc','34 5',0,-14,.8)+stones(4,'#2d333a','none',0,19,.55);
   for(let i=0;i<110;i++){const side=Math.floor(rnd()*4),x=side<2?rnd()*W:(side===2?rnd()*30:W-rnd()*30),y=side<2?(side===0?rnd()*30:H-rnd()*50):rnd()*H,r=9+rnd()*20;h+=`<ellipse cx="${x+3}" cy="${y+r*.4}" rx="${r}" ry="${r*.55}" fill="#021008" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.7}" fill="hsl(210 ${5+rnd()*8}% ${38+rnd()*24}%)" stroke="#2f353c" stroke-width="2"/><ellipse cx="${x-r*.25}" cy="${y-r*.25}" rx="${r*.45}" ry="${r*.28}" fill="#fff" opacity=".22"/>`}}
  // torres
  // bases
  const base=(p,c,k)=>{const ally=c===SCOL.blue.base,cc=ally?'#2fd2ff':'#ff5a35',cl=ally?'#bff3ff':'#ffe2a0',id=ally?'A':'E';
    let t=`<defs><radialGradient id="bg${id}"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${cl}"/><stop offset=".6" stop-color="${cc}"/><stop offset="1" stop-color="${cc}" stop-opacity="0"/></radialGradient><radialGradient id="bh${id}"><stop offset="0" stop-color="${cc}" stop-opacity=".55"/><stop offset="1" stop-color="${cc}" stop-opacity="0"/></radialGradient></defs><g transform="translate(${p[0]} ${p[1]}) scale(.7)">`
      +`<rect x="-330" y="-262" width="660" height="590" rx="80" fill="#02121e" opacity=".5" transform="translate(10 26)"/><rect x="-330" y="-250" width="660" height="590" rx="80" fill="#4a535e"/><rect x="-330" y="-290" width="660" height="590" rx="80" fill="url(#tile)" stroke="#303840" stroke-width="12"/>`
      +`<rect x="-312" y="-272" width="624" height="554" rx="66" fill="none" stroke="${ally?'#9bc7d8':'#d6a85a'}" stroke-width="7" opacity=".85"/><rect x="-330" y="-290" width="660" height="590" rx="80" fill="${cc}" opacity=".07"/>`
      +`<circle r="250" fill="url(#bh${id})"/><circle r="190" fill="#17222d" stroke="#8b95a1" stroke-width="14"/><circle r="190" fill="none" stroke="${cc}" stroke-opacity=".8" stroke-width="4" transform="scale(.93)"/><circle r="162" fill="none" stroke="${ally?'#9bc7d8':'#d6a85a'}" stroke-width="6" stroke-dasharray="4 20" opacity=".9"/><circle r="128" fill="#101a24" stroke="#5d6772" stroke-width="10"/>`;
    for(let a=0;a<8;a++){const q=a/8*6.283+.4,x=Math.cos(q)*226,y=Math.sin(q)*226;t+=`<path d="M${x} ${y-22}L${x+13} ${y}L${x} ${y+22}L${x-13} ${y}Z" fill="${ally?'#cdefff':'#ffd98a'}" stroke="${cc}" stroke-width="3" opacity=".95"/><circle cx="${x}" cy="${y}" r="34" fill="url(#bh${id})"/>`}
    t+=`<circle cx="${-62*k}" cy="${62*k}" r="26" fill="#17222d" stroke="#8b95a1" stroke-width="6"/><circle cx="${-62*k}" cy="${62*k}" r="12" fill="${cl}" opacity=".85"/>`;
    t+=`<circle r="118" fill="url(#bg${id})" opacity=".95"/><path d="M0-84L72-42V42L0 84-72 42V-42Z" fill="#0b141c" fill-opacity=".55" stroke="${cl}" stroke-width="6"/><path d="M0-50L34-25V25L0 50-34 25V-25Z" fill="${cc}" stroke="#fff" stroke-width="3"/><path d="M0-50L34-25V25L0 50Z" fill="#000" opacity=".2"/>`;
    return t+'</g>'};
  h+=SIDE==='blue'?base(BLUE,SCOL.blue.base,1)+base(RED,SCOL.red.base,-1):base(BLUE,SCOL.red.base,-1)+base(RED,SCOL.blue.base,1);
  let STATIC_H=h;h='';
  if(useImg()){STATIC_H=`<image href="${MAPIMG.src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" style="pointer-events:none"/>`}
  h+=`<defs><linearGradient id="selbeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ff" stop-opacity="0"/><stop offset="1" stop-color="#bfe6ff" stop-opacity=".5"/></linearGradient><linearGradient id="stonet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4bcc5"/><stop offset=".55" stop-color="#8a949f"/><stop offset="1" stop-color="#5e6873"/></linearGradient><g id="twR"><radialGradient id="tglR"><stop offset="0" stop-color="#ff5a35" stop-opacity=".75"/><stop offset="1" stop-color="#ff5a35" stop-opacity="0"/></radialGradient><circle class="cg" cx="11.5" cy="18" r="36" fill="url(#tglR)"/><ellipse cx="11.5" cy="88" rx="31" ry="11" fill="#2f353c"/><ellipse cx="11.5" cy="85" rx="28" ry="10" fill="#8b95a0" stroke="#2f353c" stroke-width="2"/><path d="M-6 84L2 52H21L29 84Z" fill="url(#stonet)" stroke="#2f353c" stroke-width="2"/><path d="M-1 70H26M3 58H20" stroke="#4b535c" stroke-width="1.6"/><ellipse cx="11.5" cy="52" rx="14" ry="5" fill="#a6afb9" stroke="#2f353c" stroke-width="2"/><path d="M3 52L6 32H17L20 52Z" fill="url(#stonet)" stroke="#2f353c" stroke-width="2"/><path d="M4 44H19" stroke="#4b535c" stroke-width="1.4"/><ellipse cx="11.5" cy="32" rx="12" ry="4.4" fill="#c1c9d1" stroke="#2f353c" stroke-width="2"/><path d="M11.5 3L19 19L11.5 31L4 19Z" fill="#ff5a35" stroke="#8a1f0c" stroke-width="2"/><path d="M11.5 3L4 19L11.5 31Z" fill="#ffc79a" opacity=".85"/><path d="M11.5 3L19 19L11.5 31Z" fill="#000" opacity=".15"/></g><g id="twB"><radialGradient id="tglB"><stop offset="0" stop-color="#2fd2ff" stop-opacity=".75"/><stop offset="1" stop-color="#2fd2ff" stop-opacity="0"/></radialGradient><circle class="cg" cx="11.5" cy="18" r="36" fill="url(#tglB)"/><ellipse cx="11.5" cy="88" rx="31" ry="11" fill="#2f353c"/><ellipse cx="11.5" cy="85" rx="28" ry="10" fill="#8b95a0" stroke="#2f353c" stroke-width="2"/><path d="M-6 84L2 52H21L29 84Z" fill="url(#stonet)" stroke="#2f353c" stroke-width="2"/><path d="M-1 70H26M3 58H20" stroke="#4b535c" stroke-width="1.6"/><ellipse cx="11.5" cy="52" rx="14" ry="5" fill="#a6afb9" stroke="#2f353c" stroke-width="2"/><path d="M3 52L6 32H17L20 52Z" fill="url(#stonet)" stroke="#2f353c" stroke-width="2"/><path d="M4 44H19" stroke="#4b535c" stroke-width="1.4"/><ellipse cx="11.5" cy="32" rx="12" ry="4.4" fill="#c1c9d1" stroke="#2f353c" stroke-width="2"/><path d="M11.5 3L19 19L11.5 31L4 19Z" fill="#2fd2ff" stroke="#0a5a78" stroke-width="2"/><path d="M11.5 3L4 19L11.5 31Z" fill="#d6f8ff" opacity=".85"/><path d="M11.5 3L19 19L11.5 31Z" fill="#000" opacity=".15"/></g><g id="twRd"><ellipse cx="32" cy="32" rx="28" ry="8" fill="#2f353c" opacity=".7"/><path d="M6 32L12 20L22 26L28 14L38 24L46 16L56 32Z" fill="#7a848f" stroke="#2f353c" stroke-width="2" stroke-linejoin="round"/><path d="M14 32L20 24L28 30L36 22L44 32Z" fill="#9aa3ad"/><path d="M30 18L34 8L38 18L34 24Z" fill="#ff5a35" opacity=".6"/></g><g id="twBd"><ellipse cx="32" cy="32" rx="28" ry="8" fill="#2f353c" opacity=".7"/><path d="M6 32L12 20L22 26L28 14L38 24L46 16L56 32Z" fill="#7a848f" stroke="#2f353c" stroke-width="2" stroke-linejoin="round"/><path d="M14 32L20 24L28 30L36 22L44 32Z" fill="#9aa3ad"/><path d="M30 18L34 8L38 18L34 24Z" fill="#2fd2ff" opacity=".6"/></g></defs><g id="tws"></g>`;
  h+=`<g id="nav"></g><g id="hov" style="pointer-events:none"></g>`;

  h+=`<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#1f6a2a" stroke-width="40" opacity=".35"/>`;
  h+=`<g id="shopbtn" class="shopb" transform="translate(${SHOP[0]} ${SHOP[1]})"><ellipse cx="0" cy="40" rx="46" ry="9" fill="#000" opacity=".4"/><image href="${SHOPIMG}" x="-48" y="-43" width="96" height="85"/></g>`;
  // peões
  const spots=[[400,840],[580,840],[760,840],[490,690],[670,690]];
  const tok=(hero,p,team,i)=>makeTok(hero,p,team,i,team+hero.id);
  const place=(c,t)=>Array.from({length:5},(_,i)=>starPos({x:c[0],y:c[1]},i,t));
  const bs=place(BLUE,'b'),rs=place(RED,'r'),HB=ME==='b'?me:foe,HR=ME==='b'?foe:me;
  HB.forEach((hr,i)=>{h+=tok(hr,bs[i],'b',i)});
  HR.forEach((hr,i)=>{h+=tok(hr,rs[i],'r',i)});
  TOK=[...HB.map((hr,i)=>({team:'b',hero:hr,pos:bs[i],last:bs[i],node:BASE.b,inBase:true,items:Array(ITEM_SLOTS).fill(null),ev:{},dmg:0,mana:MANA,boost:0,cd:{},st:{},buf:{},dead:false,marked:false,level:1,fi:0,pick:{},xp:0,acted:{move:false,atk:false},extra:{move:0,atk:0},pend:{},plan:{mv:null,atk:null,buffs:[],items:[]}})),...HR.map((hr,i)=>({team:'r',hero:hr,pos:rs[i],last:rs[i],node:BASE.r,inBase:true,items:Array(ITEM_SLOTS).fill(null),ev:{},dmg:0,mana:MANA,boost:0,cd:{},st:{},buf:{},dead:false,marked:false,level:1,fi:0,pick:{},xp:0,acted:{move:false,atk:false},extra:{move:0,atk:0},pend:{},plan:{mv:null,atk:null,buffs:[],items:[]}}))];
  const m=$('#map');m.setAttribute('viewBox',`0 0 ${W} ${H}`);m.innerHTML=`<g id="wld"><g id="terrain">${STATIC_H}</g><g id="relief" style="pointer-events:none">${reliefMarkup()}</g><g id="pud" style="pointer-events:none"></g>${h}</g>`;if(!useImg())rasterTerrain(STATIC_H);
}
const view=$('#view'),world=$('#world');let S=1,ox=0,oy=0,drag=null,touched=false;
const minS=()=>Math.min(view.clientWidth/W,view.clientHeight/H),maxS=()=>Math.max(minS(),view.clientWidth/420);
function apply(){const vw=view.clientWidth,vh=view.clientHeight,cx=(o,v,Z)=>Z*S<v?(v-Z*S)/2:Math.min(0,Math.max(v-Z*S,o));ox=cx(ox,vw,W);oy=cx(oy,vh,H);world.style.transform=`translate(${ox}px,${oy}px) scale(${S})`;fragsZoom()}
function zoomAt(f,mx,my){const n=Math.min(maxS(),Math.max(minS(),S*f));ox=mx-(mx-ox)*n/S;oy=my-(my-oy)*n/S;S=n;apply()}
function fit(){const vw=view.clientWidth,vh=view.clientHeight;world.style.width=W+'px';world.style.height=H+'px';S=minS();ox=(vw-W*S)/2;oy=(vh-H*S)/2;apply()}
view.onwheel=e=>{e.preventDefault();touched=true;const r=view.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)};
$('.zoom').onpointerdown=e=>e.stopPropagation();
['#skills','#bbOpen'].forEach(q=>{const e=$(q);if(e){e.onpointerdown=ev=>ev.stopPropagation();e.onwheel=ev=>{ev.stopPropagation();const bt=ev.target.closest&&ev.target.closest('.bt-top');if(bt&&bt.scrollWidth>bt.clientWidth){bt.scrollLeft+=ev.deltaY;ev.preventDefault()}}}});   /* a barra de batalha não deve arrastar/zoomar o mapa */
$('#zin').onclick=()=>{touched=true;zoomAt(1.3,view.clientWidth/2,view.clientHeight/2)};$('#zout').onclick=()=>{touched=true;zoomAt(1/1.3,view.clientWidth/2,view.clientHeight/2)};
view.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,ox,oy,moved:false,t:e.target};view.setPointerCapture(e.pointerId);view.classList.add('drag')};
view.onpointermove=e=>{if(!drag){if(tgt&&tgt.mode==='zone'){const r=view.getBoundingClientRect();showZone(cellAt((e.clientX-r.left-ox)/S,(e.clientY-r.top-oy)/S))}else if(NAVMV){const r=view.getBoundingClientRect();showHover(cellAt((e.clientX-r.left-ox)/S,(e.clientY-r.top-oy)/S))}return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=touched=true;ox=drag.ox+dx;oy=drag.oy+dy;apply()};
/* PINÇA (2 dedos): afastar os dedos aproxima (zoom in) e juntar afasta (zoom out), como em qualquer celular; também arrasta pelo centro dos dedos */
const PTS=new Map();let PZ=null;
view.addEventListener('pointerdown',e=>{PTS.set(e.pointerId,[e.clientX,e.clientY]);if(PTS.size===2){drag=null;view.classList.remove('drag');const[a,b]=[...PTS.values()];PZ={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2};touched=true}});
view.addEventListener('pointermove',e=>{if(!PTS.has(e.pointerId))return;PTS.set(e.pointerId,[e.clientX,e.clientY]);if(!PZ||PTS.size<2)return;const[a,b]=[...PTS.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])||1,cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,r=view.getBoundingClientRect();ox+=cx-PZ.cx;oy+=cy-PZ.cy;zoomAt(d/PZ.d,cx-r.left,cy-r.top);PZ={d,cx,cy}});
const pzEnd=e=>{if(!PTS.has(e.pointerId))return;PTS.delete(e.pointerId);if(PTS.size<2&&PZ){PZ=null;if(PTS.size===1){const[p]=[...PTS.values()];drag={x:p[0],y:p[1],ox,oy,moved:true,t:view}}}};
view.addEventListener('pointerup',pzEnd);view.addEventListener('pointercancel',pzEnd);
view.onpointerup=e=>{if(PZ)return;if(drag&&!drag.moved&&tgt){
  const r=view.getBoundingClientRect(),wx=(e.clientX-r.left-ox)/S,wy=(e.clientY-r.top-oy)/S;
  if(tgt.mode==='zone'){const cid=cellAt(wx,wy),aim=cid===null?null:(tgt.sk.zone.shape==='burst'?cid:dirFromCells(tgt.k.node,cid));if(aim!==null&&zoneAimOk(tgt.k,tgt.sk,aim))planAtk(tgt.k,tgt.slot,tgt.sk,{adir:aim});else{tgt=null;clearTg();updateNav();renderSkills();if(!pickNode(wx,wy))toast('Ação cancelada')}drag=null;view.classList.remove('drag');return}
  if(tgt.mode==='node'){const cid=cellAt(wx,wy),best=tgt.opts.includes(cid)?cid:null;
    if(best!==null&&tgt.eject!==undefined)ejectDo(tgt.k,tgt.eject,best);else if(best!==null)planAtk(tgt.k,tgt.slot,tgt.sk,{dest:best});else{tgt=null;clearTg();updateNav();renderSkills();if(!pickNode(wx,wy))toast('Ação cancelada')}drag=null;view.classList.remove('drag');return}
  const c=candOf(tgt),el=drag.t.closest&&drag.t.closest('.tok,.mon');let t=null;
  if(el)t=el.classList.contains('mon')?c.find(o=>o.mon&&o.node===+el.dataset.node):c.find(o=>!o.mon&&!o.tower&&tkey(o)===el.dataset.key);
  if(!t)t=c.find(o=>o.tower&&Math.hypot(o.p[0]-wx,o.p[1]-wy)<46);
  if(t)planAtk(tgt.k,tgt.slot,tgt.sk,{t,choice:tgt.choice});else if(el)toast('Alvo fora de alcance');else{tgt=null;clearTg();updateNav();renderSkills();if(!pickNode(wx,wy))toast('Ação cancelada')}
  drag=null;view.classList.remove('drag');return}
if(drag&&!drag.moved){const r=view.getBoundingClientRect();
  {const fe=drag.t.closest&&drag.t.closest('.tok:not([data-team="'+ME+'"])');if(fe&&fe.dataset.key){const fo=TOK.find(o=>tkey(o)===fe.dataset.key);if(fo&&!fo.clone&&!fo.dead&&visTok(fo)){
    /* sprite de adversário na frente do quadrado: se dá para mover até lá, pergunta (mover ou selecionar o adversário) */
    {const wx0=(e.clientX-r.left-ox)/S,wy0=(e.clientY-r.top-oy)/S,mk=selTok(),ms0=mk&&!tgt?(NAVMV||(moveBlock(mk)?null:moveSet(mk))):null,c1=cellAt(wx0,wy0),c2=fo.node;
      const dest=ms0?(c1!==null&&ms0.dist[c1]>0?c1:(ms0.dist[c2]>0?c2:null)):null;
      if(dest!==null){const m=$('#imenu');m.innerHTML=`<div class="mh">O que fazer?</div><button data-a="mv">Mover para o quadrado (${ms0.dist[dest]})</button><button data-a="sel">Selecionar adversário</button><button data-a="x">Cancelar</button>`;
        m.style.display='flex';m.style.left=Math.min(e.clientX+8,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.max(8,Math.min(e.clientY-10,innerHeight-m.offsetHeight-8))+'px';
        m.querySelectorAll('button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();hideMenu();if(b.dataset.a==='mv')pickNode(0,0,dest);else if(b.dataset.a==='sel'){FOE=fe.dataset.key;renderSkills()}});
        drag=null;view.classList.remove('drag');return}}
    FOE=FOE===fe.dataset.key?null:fe.dataset.key;renderSkills();drag=null;view.classList.remove('drag');return}}}
  const wx=(e.clientX-r.left-ox)/S,wy=(e.clientY-r.top-oy)/S;if(shopOK()&&Math.hypot(wx-SHOP[0],wy-SHOP[1])<50)openShop();else{/* clicar num aliado: se o quadrado (ou onde ele está) é alcançável, MOVE para lá (juntar no mesmo ponto); senão seleciona o aliado */const t=drag.t.closest&&drag.t.closest('.tok[data-team='+ME+']:not(.clone)'),ot=t?tokOf(+t.dataset.id):null,cid=cellAt(wx,wy);   // clicar no corpo de outro herói seu o seleciona; clicar no chão (ou no quadrado onde ele pisa) move
    if(ot&&ot!==selTok()){if(!pickNode(wx,wy,ot.node)&&!pickNode(wx,wy))select(ot.hero.id)}else if(!pickNode(wx,wy)&&t)select(+t.dataset.id)}}drag=null;view.classList.remove('drag')};
view.onpointerleave=()=>showHover(null);
view.onpointercancel=()=>{drag=null;view.classList.remove('drag')};
new ResizeObserver(()=>{if(!$('#match').classList.contains('on')||!view.clientWidth)return;if(touched){S=Math.min(maxS(),Math.max(minS(),S));apply()}else fit()}).observe(view);
function openMM(){
  const vw=view.clientWidth,vh=view.clientHeight;
  let s=`<svg viewBox="0 0 ${W} ${H}"><use href="#wld"/>`;
  TOK.forEach((k,i)=>{if(k.team===OPP&&!visTok(k))return;const cc=CLASSES[k.hero.cls].c,tc=k.team===ME?'#3aa0c8':'#d2483c';s+=`<g transform="translate(${k.pos[0]} ${k.pos[1]})"><clipPath id="mc${i}"><circle r="40"/></clipPath><circle r="54" fill="${tc}" opacity=".4"/><image href="${fimg(k)}" x="-40" y="-40" width="80" height="80" preserveAspectRatio="xMidYMid slice" clip-path="url(#mc${i})"/><circle r="40" fill="none" stroke="${cc}" stroke-width="8"/></g>`});
  s+=`<rect x="${-ox/S}" y="${-oy/S}" width="${vw/S}" height="${vh/S}" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="24 12" opacity=".8"/></svg>`;
  $('#mmbody').innerHTML=s;$('#mm').style.display='flex';
}
const closeMM=()=>{$('#mm').style.display='none';$('#mmbody').innerHTML=''};
$('#mmx').onclick=closeMM;$('#mm').onclick=e=>{if(e.target.id==='mm')closeMM()};addEventListener('keydown',e=>{if(e.key==='Escape')closeMM()});
let camId=0;
function camTo(x,y,ms){if(ms===undefined)ms=STEP_MS<50?0:520;touched=true;const vw=view.clientWidth,vh=view.clientHeight,tx=W*S<vw?(vw-W*S)/2:Math.min(0,Math.max(vw-W*S,vw/2-x*S)),ty=H*S<vh?(vh-H*S)/2:Math.min(0,Math.max(vh-H*S,vh/2-y*S)),gen=++camId;
  if(ms<=0||(Math.abs(tx-ox)<2&&Math.abs(ty-oy)<2)){ox=tx;oy=ty;apply();return Promise.resolve()}
  const sx=ox,sy=oy,t0=performance.now();return new Promise(res=>{const f=now=>{if(gen!==camId){res();return}const p=Math.min(1,(now-t0)/ms),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;ox=sx+(tx-sx)*e;oy=sy+(ty-sy)*e;apply();if(p<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)})}
function select(id){
  const tk=tokOf(id);if(tk&&tk.dead)return rpMenu(tk);
  selId=selId===id?null:id;hideItip();FOE=null;
  document.querySelectorAll('.tok').forEach(t=>t.classList.toggle('sel',t.dataset.team===ME&&+t.dataset.id===selId));
  document.querySelectorAll('#tray .card').forEach(c=>c.classList.toggle('sel',+c.dataset.id===selId));
  updateNav();updateShop();renderSkills();
  const sk0=selTok();if(sk0&&!sk0.dead)camTo(sk0.pos[0],sk0.pos[1]-20);
}
/* ---------- atalhos de teclado ----------
   letra = inicial do nome da FORMA FINAL (Squirtle→B, Beldum→M); se já estiver em uso, 2ª letra, 3ª... */
let HKEYS={};
function assignHotkeys(heroes){HKEYS={};const used=new Set();heroes.forEach(h=>{const n=finName(h).toUpperCase().replace(/[^A-Z]/g,'');let ch=null;for(const c of n){if(!used.has(c)){ch=c;break}}if(!ch)for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')if(!used.has(c)&&!'1234'.includes(c)){ch=c;break}used.add(ch);HKEYS[ch]=h.id;const el=document.querySelector(`#tray .card[data-id="${h.id}"] .hk`);if(el)el.textContent=ch})}
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(MATCH!==1||!$('#match')||!$('#match').classList.contains('on'))return;
  const tg=e.target;if(tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))return;
  if(PICKING||document.getElementById('nat'))return;
  if(e.key===' '){const k=selTok();if(k&&!k.dead){e.preventDefault();hideMenu();shopOpen?closeShop():openShop()}else if(e.target===document.body)e.preventDefault();return}   /* ESPAÇO: com o Pokémon selecionado NA BASE abre/fecha a loja; fora da base não acontece nada */
  const key=e.key.length===1?e.key.toUpperCase():'';if(!key)return;
  if(HKEYS[key]!==undefined){const k=TOK.find(o=>o.team===ME&&!o.clone&&o.hero.id===HKEYS[key]);if(k&&!SUPPRESS){e.preventDefault();hideMenu();select(k.hero.id)}return}
  if('1234'.includes(key)){const k=selTok();if(!k||k.dead||PH!=='action')return;const i=+key-1,id=k.items[i];if(!id)return;const it=ITEMS.find(x=>x.id===id);if(!it||!it.use)return;e.preventDefault();
    const el=document.querySelector(`#tray .card[data-id="${k.hero.id}"] .items div[data-slot="${key}"]`);if(!el)return;slotClick(k,i,el);const b=$('#imenu button[data-a="u"]');if(b)b.click();else hideMenu()}});
function startMatch(foeOv){INST.length=0;RPT={b:-999,r:-999};SCOUTS=[];CRYSTAL_LOST=null;wxInit(ONLINE?NETSEED:(Math.random()*4294967295)>>>0);
  const me=picked.map(i=>HEROES[i]),foe=foeOv||[...HEROES].sort(()=>Math.random()-.5).slice(0,5);if(ONLINE){SEEDR(NETSEED>>>0);OPPORD=foe.map(h=>h.id)}
  show('match');BGM.stop();try{chatInit()}catch(e){console.error(e)}setGeom(view.clientWidth,view.clientHeight);{const mb=(ME==='b')===(SIDE==='blue');$('#myDot').style.background=mb?'var(--blue)':'var(--red)';$('#oppDot').style.background=mb?'var(--red)':'var(--blue)'}{const f=$('#feed');if(f)f.innerHTML=''}PUDDLES=[];$('#myNick').textContent=nick;FR_SIG='';coins.me=600;coins.ai=600;BAG={rec:[],drop:{}};renderBag();closeRec();LOGS={};ACTOR=null;$('#myCoin').innerHTML=coinHtml(coins.me);touched=false;selId=null;shopOpen=false;MATCH=1;drawMap(me,foe);$('#wld').append($('#shopbtn'));updateShop();turnN=1;tgt=null;$('#tn').textContent='Turno 1';MONS=[];monId=0;monLv=1;buildRiverPath();BOSS=null;MINI=null;PH='banner';BPH='action';phaseT=TURN.actionSecs;gameT=0;clearInterval(timerId);timerId=setInterval(tickSec,1000);$('#gt').textContent='00:00';setPhaseUI();renderTowers();renderFog();renderPlan();renderPreview();updateCards();renderSkills();
  const t=$('#tray');t.innerHTML='';
  me.forEach(h=>{const c=cardEl(h,true);c.onclick=()=>{if(SUPPRESS)return;select(h.id)};const ar=c.querySelector('.art');ar.onmouseenter=()=>tipLater(h,ar,false,tokOf(h.id));ar.onmouseleave=hideTipSoon;c.querySelectorAll('.items div').forEach((d,i)=>{d.onclick=e=>{e.stopPropagation();slotClick(tokOf(h.id),i,d)};d.onmouseenter=e=>{e.stopPropagation();const id=tokOf(h.id).items[i];if(id)showItip(ITEMS.find(x=>x.id===id),d)};d.onmouseleave=hideItip});c.onmouseleave=hideTipSoon;t.append(c)});updateCards();assignHotkeys(me);if(!ONLINE){assignLanes();aiPlan()}fit();requestAnimationFrame(fit);NATQUIT=false;intro().then(()=>natureConfig()).then(async ok=>{if(ok===false)throw 0;if(ONLINE)await netNatSync();return banner('Action Phase')}).then(()=>{PH='action';phaseT=TURN.actionSecs;setPhaseUI();showPicks();renderPlan();renderPreview()}).catch(e=>{if(e!==0)console.error(e)});
}
$('#quit').onclick=()=>{NATQUIT=true;{const n=$('#nat');if(n)n.remove()}clearInterval(timerId);picked=[];landed.clear();buildPool();renderDock();hideTip();show('lobby');BGM.menu()};
buildPool();renderDock();


// ---------- evolução por nível ----------
let EVOCHAIN=Promise.resolve(),EVOING=0;
const EVS=()=>STEP_MS<50?.02:1;   // nos testes automáticos a animação passa quase instantânea
// aplica a evolução de verdade: troca o corpo da miniatura, a carta, o nome e mostra o aviso
function applyEvo(k){
  k.fiV=formIdx(k.hero,k.level);   /* a carta só troca de arte aqui, no clarão da animação */
  document.querySelectorAll(`#wld .tok[data-key="${tkey(k)}"] .bd`).forEach(e=>{e.innerHTML=tokBody(k.hero,k.team,tkey(k),k.level)});
  fx(k,'EVOLUIU!','#ff9be8');if(k.team===ME||visTok(k))announce(`${HN(k)} evoluiu!`);
  TOK.filter(o=>o.clone&&o.owner===k).forEach(c=>{document.querySelectorAll(`#wld .tok[data-key="${tkey(c)}"] .bd`).forEach(e=>{e.innerHTML=tokBody(k.hero,k.team,tkey(c),k.level)})});
  updateCards();if(typeof renderSkills==='function')renderSkills()}
// time do jogador: cinemática no centro da tela. Outros: troca direta
function evolveTok(k,of){
  if(k.team===ME&&!k.clone&&typeof of==='number'){if(k.fiV===undefined)k.fiV=of;EVOING++;EVOCHAIN=EVOCHAIN.then(()=>playEvo(k,of)).catch(e=>console.warn('evo',e)).then(()=>{EVOING--});return}
  applyEvo(k)}
async function playEvo(k,of){
  const sp=EVS(),sl=ms=>new Promise(r=>setTimeout(r,ms*sp)),cc=CLASSES[k.hero.cls].c,oldN=k.hero.forms[of].name,newN=fname(k),oldArt=formArt(k.hero,of,'full'),newArt=ffull(k);
  const tray=document.querySelector(`#tray .card[data-id="${k.hero.id}"]`),tr=tray?tray.getBoundingClientRect():{left:innerWidth/2-100,top:innerHeight-110,width:200,height:90};
  const ov=document.createElement('div');ov.id='evo';
  ov.innerHTML=`<div class="evw"><div class="evc" style="--cc:${cc}"><div class="evl" style="background-image:url(${oldArt})"></div><div class="evl evnew" style="background-image:url(${newArt})"></div><div class="evwh"></div></div><div class="evn">${oldN}</div><div class="evt"></div></div>`;
  document.body.append(ov);let applied=false;
  const wr=ov.querySelector('.evw'),card=ov.querySelector('.evc'),nb=ov.querySelector('.evn'),tx=ov.querySelector('.evt'),wh=ov.querySelector('.evwh'),nw=ov.querySelector('.evnew');
  const fly=(r,w)=>{const c=w.getBoundingClientRect();return{x:tr.left+tr.width/2-(c.left+c.width/2),y:tr.top+tr.height/2-(c.top+c.height/2),s:Math.max(.15,tr.width/c.width*.8)}};
  const f0=fly(tr,wr);
  try{
    if(tray)tray.style.visibility='hidden';
    ov.animate([{background:'rgba(0,0,0,0)'},{background:'rgba(2,4,14,.72)'}],{duration:500*sp,fill:'forwards'});
    wr.animate([{transform:`translate(${f0.x}px,${f0.y}px) scale(${f0.s})`,opacity:.3},{transform:'none',opacity:1}],{duration:750*sp,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
    await sl(950);
    // balança, vai ficando branca e brilhando
    const D=2300*sp;
    if(D>50)await new Promise(res=>{const t0=performance.now(),loop=now=>{const t=Math.min(1,(now-t0)/D),a=1.5+11*t,rn=()=>Math.random()*2-1;
      card.style.transform=`translate(${rn()*a}px,${rn()*a*.6}px) rotate(${rn()*a*.35}deg) scale(${1+.04*t})`;
      wh.style.opacity=Math.pow(t,1.6);card.style.boxShadow=`0 0 ${15+90*t}px ${3+28*t}px rgba(255,255,255,${.3+.65*t})`;card.style.filter=`brightness(${1+t*.5})`;
      if(t<1)requestAnimationFrame(loop);else res()};requestAnimationFrame(loop)});
    // clarão: troca para a nova carta
    wh.style.opacity=1;nw.style.opacity=1;nb.textContent=newN;card.style.transform='';card.style.filter='';
    applyEvo(k);applied=true;await sl(200);
    // revela a forma evoluída
    wh.animate([{opacity:1},{opacity:0}],{duration:800*sp,fill:'forwards',easing:'ease-out'});
    card.animate([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:700*sp,easing:'cubic-bezier(.2,1.4,.4,1)'});
    card.animate([{boxShadow:'0 0 120px 34px rgba(255,255,255,.95)'},{boxShadow:`0 0 36px 6px ${cc}`}],{duration:1200*sp,fill:'forwards'});
    tx.textContent=`${oldN} evoluiu para ${newN}!`;tx.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:500*sp,fill:'forwards'});
    await sl(2000);
    // volta para a bandeja
    const f1=fly(tr,wr);
    ov.animate([{background:'rgba(2,4,14,.72)'},{background:'rgba(0,0,0,0)'}],{duration:600*sp,fill:'forwards'});
    wr.animate([{transform:'none',opacity:1},{transform:`translate(${f1.x}px,${f1.y}px) scale(${f1.s})`,opacity:.2}],{duration:650*sp,easing:'cubic-bezier(.6,0,.8,.4)',fill:'forwards'});
    await sl(700)
  }finally{if(!applied)applyEvo(k);ov.remove();if(tray)tray.style.visibility=''}}
// ---------- escolha de golpes ao liberar o slot ----------
let PICKING=false;
const pendingPicks=k=>['s1','s2','ult','l15','rb'].filter(s=>{if(s==='rb')return !!k.hero.skills&&k.level>=XP.maxLevel&&k.pick.rb==null;const o=k.hero.skills[s];if(s==='l15')return o&&o.length>0&&k.level>=SKILL_L15&&k.level<XP.maxLevel&&k.pick.l15==null;return o&&o.length>1&&k.level>=(SKILL_UNLOCK[s]||1)&&k.pick[s]==null});
const autoPick=k=>pendingPicks(k).forEach(s=>{if(s==='rb')k.pick.rb='x';else if(s==='l15')k.pick.l15={j:Math.floor(Math.random()*k.hero.skills.l15.length),s:Math.random()<.5?'s1':'s2'};else k.pick[s]=Math.floor(Math.random()*k.hero.skills[s].length)});
function showPicks(){if(PICKING)return;if(EVOING){EVOCHAIN.then(showPicks);return}const q=[];TOK.filter(o=>o.team===ME&&!o.clone).forEach(k=>pendingPicks(k).forEach(s=>q.push([k,s])));if(!q.length)return;
  PICKING=true;let i=0;const box=$('#pick');
  const step=()=>{if(i>=q.length){box.style.display='none';box.innerHTML='';PICKING=false;refreshAll();return}
    const [k,s]=q[i],opts=k.hero.skills[s];
    if(s==='rb'){const cnt=q.length>1?` <b>(${i+1}/${q.length})</b>`:'',G=[['s1','Skill 1'],['s2','Skill 2'],['l15','Skill 3']].filter(([sl])=>(k.hero.skills[sl]||[]).length),sel=[];
      const btn=(sk,sl,j)=>`<button class="sk atk pkq-b rbb" data-j="${j}" data-s="${sl}" style="--bc:${btnCol(k.hero,sl,sk)}"><span class="sn">${sk.name}</span><span class="sf">${fxImg(sk,false)}</span>${sk.mana?`<em class="mn">${sk.mana}</em>`:''}<i class="rbn"></i></button>`;
      box.innerHTML=`<div class="pk-w pkq rbq"><img class="pkq-s" src="${spSrc(k)}" alt=""><div class="pk-t">${fname(k)} <small>Nv ${k.level}</small></div><div class="pk-s"><b>REBUILD</b> — escolha <b>2 skills</b> entre todas as opções (livre: pode ser 2 da mesma linha). A 1ª escolha fica na Skill 1 e a 2ª na Skill 2, até o fim da partida.${cnt}</div>`+
        G.map(([sl,nm])=>`<div class="rbrow"><span class="rbl">${nm}</span><div class="pk-o pkq-o">`+k.hero.skills[sl].map((sk,j)=>btn(sk,sl,j)).join('')+`</div></div>`).join('')+`<div class="pk-x"><button class="pk-go" disabled>Confirmar</button> <button class="pk-skip">Ignorar rebuild e manter minhas skills</button></div></div>`;
      box.style.display='flex';fxHook(box);const go=box.querySelector('.pk-go'),bs=[...box.querySelectorAll('.rbb')],paint=()=>{bs.forEach(b=>{const n=sel.findIndex(x=>x.s===b.dataset.s&&x.j===+b.dataset.j);b.classList.toggle('on',n>=0);b.querySelector('.rbn').textContent=n>=0?n+1:''});go.disabled=sel.length!==2};
      bs.forEach(b=>{const sl=b.dataset.s,j=+b.dataset.j,sk=k.hero.skills[sl][j],im=b.querySelector('img.fxi');b.onmouseenter=()=>{if(im&&im.dataset.fx){im.src=BLANKPX;requestAnimationFrame(()=>{im.src=im.dataset.fx})}pkShow(sk,b,k)};b.onmouseleave=hideSkTip;
        b.onclick=()=>{const n=sel.findIndex(x=>x.s===sl&&x.j===j);if(n>=0)sel.splice(n,1);else{if(sel.length>=2)sel.shift();sel.push({s:sl,j})}paint()}});
      go.onclick=()=>{hideSkTip();k.pick.rb=sel.map(x=>({s:x.s,j:x.j}));k.cd.s1=0;k.cd.s2=0;i++;step()};box.querySelector('.pk-skip').onclick=()=>{hideSkTip();k.pick.rb='x';i++;step()};return}
    if(s==='l15'){const cnt=q.length>1?` <b>(${i+1}/${q.length})</b>`:'',hd=`<img class="pkq-s" src="${spSrc(k)}" alt=""><div class="pk-t">${fname(k)} <small>Nv ${k.level}</small></div>`;
      const btn=(sk,sl,j,cls)=>sk?`<button class="sk atk pkq-b ${cls||''}" data-j="${j}" data-s="${sl}" style="--bc:${btnCol(k.hero,sl,sk)}"><span class="sn">${sk.name}</span><span class="sf">${fxImg(sk,false)}</span>${sk.mana?`<em class="mn">${sk.mana}</em>`:''}</button>`:`<button class="sk atk pkq-b ${cls||''}" data-j="${j}" data-s="${sl}" disabled><span class="sn">Slot vazio</span></button>`;
      const wire=(list,onPick)=>{fxHook(box);const bs=[...box.querySelectorAll('.pkq-b')];bs.forEach(b=>{const sk=list[+b.dataset.j];if(!sk)return;const im=b.querySelector('img.fxi');b.onmouseenter=()=>{if(im&&im.dataset.fx){im.src=BLANKPX;requestAnimationFrame(()=>{im.src=im.dataset.fx})}pkShow(sk,b,k)};b.onmouseleave=hideSkTip;b.onclick=()=>{hideSkTip();onPick(b)}})};
      const pickOpt=()=>{box.innerHTML=`<div class="pk-w pkq">${hd}<div class="pk-s">Skill extra do nível ${SKILL_L15}! Escolha uma opção para <b>substituir a Skill 1 ou a Skill 2</b> — ou ignore e mantenha as skills atuais.${cnt}</div><div class="pk-o pkq-o">`+opts.map((sk,j)=>btn(sk,'s1',j)).join('')+`</div><div class="pk-x"><button class="pk-skip">Ignorar e manter minhas skills</button></div></div>`;
        wire(opts,b=>pickSlot(+b.dataset.j));box.querySelector('.pk-skip').onclick=()=>{k.pick.l15='x';i++;step()}};
      const pickSlot=j=>{const nw=opts[j],cur=['s1','s2'].map(sl=>skillOf(k,sl));box.innerHTML=`<div class="pk-w pkq">${hd}<div class="pk-s">Qual skill vai ser <b>substituída</b> por ${nw.name}? (vale até o fim da partida)${cnt}</div><div class="pk-o pkq-o">`+['s1','s2'].map((sl,n)=>btn(cur[n],sl,n,'pk-rp')).join('')+`</div><div class="pk-x"><button class="pk-skip">‹ Voltar</button></div></div>`;
        wire(cur,b=>{const sl=+b.dataset.j===0?'s1':'s2';k.pick.l15={j,s:sl};k.cd[sl]=0;i++;step()});box.querySelector('.pk-skip').onclick=pickOpt};
      box.style.display='flex';pickOpt();return}
    /* QUADRO CENTRAL COMPACTO: sprite + nome do Pokémon e, abaixo, os botões das skills (mesmo botão do painel de batalha) com a animação dentro; o tooltip preto aparece ao passar o mouse */
    const cnt2=q.length>1?` (${i+1}/${q.length})`:'',slotN=s==='ult'?'Ultimate':'Skill '+s.slice(1);
    box.innerHTML=`<div class="pk-w pkq"><img class="pkq-s" src="${spSrc(k)}" alt=""><div class="pk-t">${fname(k)} <small>Nv ${k.level}</small></div><div class="pk-s">Escolha o golpe da <b>${slotN}</b>${cnt2}. Vale até o fim da partida.</div><div class="pk-o pkq-o">`+
      opts.map((sk,j)=>{const lbl=sk.name;return `<button class="sk ${s==='ult'?'ult':'atk'} pkq-b" data-j="${j}" data-s="${s}" style="--bc:${btnCol(k.hero,s,sk)}"><span class="sn">${lbl}</span><span class="sf">${fxImg(sk,false)}</span>${sk.mana?`<em class="mn">${sk.mana}</em>`:''}</button>`}).join('')+`</div></div>`;
    box.style.display='flex';fxHook(box);
    const bs=[...box.querySelectorAll('.pkq-b')],play=b=>{const im=b.querySelector('img.fxi');if(!im||!im.dataset.fx)return;im.src=BLANKPX;requestAnimationFrame(()=>{im.src=im.dataset.fx})},loop=setInterval(()=>{if(!box.contains(bs[0])){clearInterval(loop);return}bs.forEach(play)},2600);setTimeout(()=>bs.forEach(play),350);
    bs.forEach(b=>{const sk=opts[+b.dataset.j];b.onmouseenter=()=>{play(b);pkShow(sk,b,k)};b.onmouseleave=hideSkTip;b.onclick=()=>{clearInterval(loop);hideSkTip();k.pick[s]=+b.dataset.j;i++;step()}})};
  step()}
$('#endTest').onclick=()=>{if(ONLINE)return toast('O botão Fim só funciona offline (dessincronizaria a partida online)');if(GAMEOVER)return;showEnd(true)};   /* TESTE: encerra a partida na hora, sempre com a SUA vitória */
$('#testLv').onclick=()=>{const k=selTok();if(!k)return toast('Selecione um herói');if(PH!=='action')return toast('Aguarde a fase de ação');if(k.level>=XP.maxLevel)return toast('Nível máximo');if(ONLINE)INST.push({t:'lv',h:k.hero.id});grantXp(k,xpNeed(k.level)-k.xp);refreshAll();showPicks()};


// ---------- TOQUE (celular): segurar o dedo ~0,45 s sobre um botão/carta/skill/item = "passar o mouse" (mostra o tooltip); tocar em outro lugar esconde ----------
(function(){if(!matchMedia('(pointer:coarse)').matches)return;
  const SEL='.skr,.sk,.pkq-b,.card,.slot,[data-slot],[data-tip],.ixf,.tok',fire=(el,t)=>el.dispatchEvent(new MouseEvent(t,{bubbles:t==='mouseover'||t==='mouseout',cancelable:true,view:window}));
  let tm=null,cur=null,sup=0,sx=0,sy=0;
  const chain=(a,b)=>{const L=[];for(let n=a;n&&n!==b.parentNode;n=n.parentNode)L.push(n);return L};   // do alvo tocado até o elemento que tem o tooltip (mouseenter não sobe sozinho)
  const drop=()=>{if(cur){const L=cur;cur=null;L.forEach(n=>fire(n,'mouseleave'));fire(L[0],'mouseout')}};
  addEventListener('touchstart',e=>{if(e.touches.length!==1)return;const el=e.target.closest&&e.target.closest(SEL);clearTimeout(tm);const t0=e.touches[0];sx=t0.clientX;sy=t0.clientY;if(cur&&(!el||!cur.includes(el)))drop();if(!el)return;const tg=e.target;
    tm=setTimeout(()=>{cur=chain(tg,el);sup=Date.now()+700;fire(tg,'mouseover');cur.slice().reverse().forEach(n=>fire(n,'mouseenter'));if(navigator.vibrate)try{navigator.vibrate(12)}catch(x){}},450)},{passive:true});
  addEventListener('touchmove',e=>{const t0=e.touches[0];if(t0&&Math.hypot(t0.clientX-sx,t0.clientY-sy)>10)clearTimeout(tm)},{passive:true});
  ['touchend','touchcancel'].forEach(t=>addEventListener(t,()=>clearTimeout(tm),{passive:true}));
  addEventListener('click',e=>{if(Date.now()<sup){e.stopPropagation();e.preventDefault()}},true);   // o toque longo não conta como clique
})();
// ---------- bloqueio de zoom do navegador ----------
// Bloqueia Ctrl+roda do mouse, Ctrl +/-/0, gestos de pinça e toque duplo. O zoom do MENU do navegador não pode ser bloqueado por página:
// nesse caso aparece um aviso pedindo para voltar o zoom a 100% (Ctrl+0).
(function(){
  const stop=e=>e.preventDefault();
  addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['+','-','=','_','0'].includes(e.key))e.preventDefault()});
  ['gesturestart','gesturechange','gestureend'].forEach(t=>addEventListener(t,stop));
  addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
  let lt=0;addEventListener('touchend',e=>{const n=Date.now();if(n-lt<300)e.preventDefault();lt=n},{passive:false});
  const w=document.createElement('div');w.id='zoomw';w.textContent='O zoom do navegador foi alterado. Pressione Ctrl+0 para voltar a 100% e jogar com o layout correto.';document.body.append(w);
  const base=devicePixelRatio,chk=()=>{w.style.display=Math.abs(devicePixelRatio-base)>.02?'block':'none'};addEventListener('resize',chk);
})();

/* ===== ONLINE: protocolo (os pacotes só carregam as DECISÕES do jogador; a simulação roda igual nos dois computadores) ===== */
const ROLE=t=>t==='b'?'h':'g';
const refOf=o=>!o?null:o.tower?{t:'t',i:TOWERS.indexOf(o)}:o.mon?{t:'m',id:o.id}:{t:'k',key:tkey(o)};
const unref=r=>!r?null:r.t==='t'?TOWERS[r.i]:r.t==='m'?[...MONS,BOSS].find(m=>m&&m.id===r.id)||null:TOK.find(o=>tkey(o)===r.key)||null;
const jc=o=>o===undefined?null:JSON.parse(JSON.stringify(o));
function packMine(){const hs=TOK.filter(o=>o.team===ME&&!o.clone).map(k=>{const p=k.plan,a=p.atk;
  return {id:k.hero.id,items:jc(k.items),pend:jc(k.pend),pick:jc(k.pick),plan:{mv:p.mv,buffs:jc(p.buffs),items:jc(p.items),atk:a?{slot:a.slot,t:refOf(a.t),dir:jc(a.dir),area:!!a.area,dest:a.dest===undefined?null:a.dest,jump:!!a.jump,choice:a.choice===undefined?null:a.choice,adir:jc(a.adir===undefined?null:a.adir)}:null}}});
  return {ord:mineOrd().map(k=>k.hero.id),coins:coins.me,h:hs,inst:jc(INST.splice(0))}}
function applyOpp(pk){OPPORD=pk.ord||[];
  /* ações instantâneas do adversário (Awakening, Antidote, Amulet Coin, Eject Button): refeitas aqui, em silêncio, na mesma ordem em que ele as fez */
  OPPQ=true;try{for(const e of (pk.inst||[])){const k=TOK.find(o=>o.team===OPP&&!o.clone&&o.hero.id===e.h);if(!k)continue;
    if(e.t==='use'){k.items[e.i]=e.it;execUse(k,e.i,e.q);k.items[e.i]=null}
    else if(e.t==='rp'){if(k.dead){coins.ai-=e.c;rpApply(k);refreshAll()}}
    else if(e.t==='ev'){evAdd(k,e.s);refreshAll()}
    else if(e.t==='lv'){if(k.level<XP.maxLevel)grantXp(k,xpNeed(k.level)-k.xp);refreshAll()}
    else if(e.t==='pearl'){pearlApply(k,e.node,e.cd,e.id);layout();renderFog()}
    else if(e.t==='eject'){k.node=e.node;k.inBase=false;k.itemCd=k.itemCd||{};k.itemCd.eject_button=e.cd;layout();renderFog()}}}finally{OPPQ=false}
  coins.ai=pk.coins;
  for(const h of pk.h){const k=TOK.find(o=>o.team===OPP&&!o.clone&&o.hero.id===h.id);if(!k)continue;k.items=h.items;k.pend=h.pend||{};k.pick=h.pick||{};
    const a=h.plan.atk;let atk=null;if(a){const sk=a.slot==='basic'?SKILL_BASIC:skillOf(k,a.slot);if(sk)atk={slot:a.slot,sk,adir:a.adir,t:unref(a.t),dir:a.dir,area:a.area,dest:a.dest,jump:!!a.jump,choice:a.choice===null?undefined:a.choice}}
    k.plan={mv:h.plan.mv,buffs:h.plan.buffs||[],items:h.plan.items||[],atk}}}
async function netNatSync(){const nat={};TOK.filter(o=>o.team===ME&&!o.clone).forEach(k=>nat[k.hero.id]=k.nature);
  await NET_X.send('nat/'+ROLE(ME),nat);const r=await NET_X.take('nat/'+ROLE(OPP));
  TOK.filter(o=>o.team===OPP&&!o.clone).forEach(k=>{k.nature=r[k.hero.id]});TOK.filter(o=>o.clone).forEach(c=>{c.nature=c.owner.nature});renderFog();updateCards()}
function stateHash(){const q=[turnN,coins.me+coins.ai,monId,monLv,TOK.map(k=>[k.team,k.hero.id,k.clone?1:0,k.rech||0,k.node,k.dmg,k.mana,k.level,k.xp,k.dead?1:0,k.items.join(','),Object.keys(k.st).sort().map(x=>x+(k.st[x].turns||0)).join(','),Object.keys(k.cd).sort().map(x=>x+k.cd[x]).join(','),k.nature||'',JSON.stringify(k.pick),EV_KEYS.map(x=>(k.ev&&k.ev[x])||0).join(',')].join('|')).join(';'),
  MONS.map(m=>[m.id,m.node,m.hp,m.dead?1:0].join('|')).join(';'),BOSS?[BOSS.node,BOSS.hp,BOSS.lvl].join('|'):'',TOWERS.map(t=>t.hp+(t.dead?'x':'')).join(','),_rg?Math.floor(_rg()*1e9):0].join('#');
  let h=2166136261;for(let i=0;i<q.length;i++){h^=q.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}
let NETDESYNC=0,LASTHASH={};
async function netHashCheck(){const t=turnN,h=stateHash();LASTHASH[t]=h;await NET_X.send('hash/'+t+'/'+ROLE(ME),h);let o;try{o=await NET_X.take('hash/'+t+'/'+ROLE(OPP),30000)}catch(e){return}
  if(o!==h){NETDESYNC++;console.error('DESYNC turno',t,h,o);toast('⚠ Os dois jogos ficaram dessincronizados (turno '+t+'). Avise o desenvolvedor.');log('⚠ Dessincronização detectada no turno '+t,'w')}}

/* ENTREGA POR ARRASTE: arraste o item pronto (★ na aba de receitas da Bag) para o card do herói; o herói é identificado pelo id do card */
(()=>{const cardOf=e=>{const c=e.target.closest&&e.target.closest('#tray .card[data-id]');return c},isGive=e=>{try{return [...e.dataTransfer.types].includes('text/plain')}catch(_){return false}};
  document.addEventListener('dragover',e=>{const c=cardOf(e);if(c&&isGive(e)){e.preventDefault();document.querySelectorAll('#tray .card.gv').forEach(x=>{if(x!==c)x.classList.remove('gv')});c.classList.add('gv')}});
  document.addEventListener('dragleave',e=>{const c=cardOf(e);if(c&&!c.contains(e.relatedTarget))c.classList.remove('gv')});
  document.addEventListener('dragend',()=>document.querySelectorAll('#tray .card.gv').forEach(x=>x.classList.remove('gv')));
  document.addEventListener('drop',e=>{const c=cardOf(e);document.querySelectorAll('#tray .card.gv').forEach(x=>x.classList.remove('gv'));if(!c)return;const t=e.dataTransfer.getData('text/plain');if(!t.startsWith('give:'))return;e.preventDefault();
    const rc=recDef(t.slice(5)),k=TOK.find(o=>o.team===ME&&!o.clone&&!o.dead&&o.hero&&String(o.hero.id)===c.dataset.id);if(!rc||!k)return toast('Esse herói não pode receber o item');giveItem(rc,k)})})();

/* ================= WIKI (temporária): lê direto do data.js, então cada Pokémon/item novo aparece aqui sozinho ================= */
const WK_STAT={hp:'HP',atk:'Atk',def:'Def',spatk:'Sp.Atk',spdef:'Sp.Def',spd:'Speed',sp:'SP',mana:'SP',heal:'Cura',crit:'Crítico',gold:'Gold'};
function wkItemFx(it){const L=[],s=it.stats||{};
  for(const k in (s.flat||{}))L.push(`<i>+${s.flat[k]}</i> ${WK_STAT[k]||k}`);
  for(const k in (s.pct||{}))L.push(`<i>${s.pct[k]>0?'+':''}${s.pct[k]}%</i> ${WK_STAT[k]||k}`);
  if(it.xpPct)L.push(`<i>+${it.xpPct}%</i> XP recebida`);if(it.scarf)L.push(`<i>+10</i> de power nas skills de ${it.scarf==='special'?'Sp.Atk':'Atk'}`);
  const extra=(it.desc||'').replace(/^[^.]*?(\+\d+%? de [^.]*\.)\s*/,'').trim();
  if(it.use)L.push(`Usável${it.cd?` · recarga ${it.cd} turno(s)`:''}`);
  return L.join(' · ')+(it.desc&&(it.use||!(it.stats&&(it.stats.flat||it.stats.pct)))?`<br>${it.desc}`:it.desc&&Object.keys(s.flat||{}).length+Object.keys(s.pct||{}).length?`<br><span style="color:#aab4c2">${it.desc.replace(/^(\+\d+ de HP e |\+\d+%? de [A-Za-z.]+[^.]*?\.)\s*/,'')}</span>`:'')}
/* CLASSIFICAÇÃO DOS POWER ITENS (automática, pelos drops da receita): Early game = nenhum drop climático/boss/15%; Mid game = 1 a 3 drops de monstros exclusivos de clima; Late game = usa drop de boss, drop de 15% de chance ou mais de 3 drops climáticos */
const WK_TIERS=[['early','Early game','itens ideais para o começo da partida: não precisam de drops climáticos'],['mid','Mid game','usam de 1 a 3 drops climáticos (de Pokémon exclusivos do clima): exigem sorte'],['late','Late game','usam drops de boss ou de 15% de chance: exigem tempo']];
const shopTierRank=id=>({early:0,mid:1,late:2})[wkTier(id)]??1;   /* ordem na loja: early, mid, late */
function wkTier(id){const it0=ITEMS.find(x=>x.id===id);if(it0&&it0.tier)return it0.tier;   /* tier manual no ITEMS ('early'|'mid'|'late') tem prioridade */
  const rc=(typeof RECIPES!=='undefined'?RECIPES:[]).find(x=>x.result===id);if(!rc)return 'early';let wxN=0,late=false;
  for(const [d,q] of Object.entries(rc.needs||{})){const ms=Object.values(MONSTER_TYPES).filter(m=>(m.drops||[]).some(x=>x.id===d));if(!ms.length)continue;
    if(ms.some(m=>m.boss||m.mini))late=true;const ch=Math.max(...ms.map(m=>{const x=m.drops.find(z=>z.id===d);return x.chance===undefined?1:x.chance}));if(ch<=.15)late=true;
    if(ms.every(m=>m.wx))wxN+=q}
  return late||wxN>3?'late':wxN>=1?'mid':'early'}
function wkItems(){const cats={initial:'Itens iniciais',power:'Power itens'},one=it=>`<div class="wi"><div class="ic" style="background:${it.col||'#8896a8'}">${it.img?`<img src="${it.img}" alt="">`:(it.ab||'?')}</div><div class="tx"><b>${it.name}</b><small>${it.price?it.price+' gold':'drop'}${it.craft?' · craftável':''}</small><div class="ef">${wkItemFx(it)}</div></div></div>`;
  let o='';for(const c in cats){const l=ITEMS.filter(i=>(i.cat||'initial')===c);if(!l.length)continue;
    if(c==='power'){o+=`<h3>${cats[c]}</h3>`;WK_TIERS.forEach(([t,nm,ds])=>{const li=l.filter(i=>wkTier(i.id)===t);if(li.length)o+=`<h4 style="margin:10px 0 2px;color:${t==='early'?'#7be08a':t==='mid'?'#ffd27a':'#ff8a7a'}">${nm} <small style="color:#8d99a8;font-weight:400">· ${ds}</small></h4><div class="wg">${li.map(one).join('')}</div>`})}
    else o+=`<h3>${cats[c]}</h3><div class="wg">${l.map(one).join('')}</div>`}
  const rc=(typeof RECIPES!=='undefined'?RECIPES:[]),nm=id=>(ITEMS.find(x=>x.id===id)||DROP_ITEMS.find(x=>x.id===id)||{name:id}).name;
  if(rc.length)o+=`<h3>Receitas</h3><div class="wg">${rc.map(r=>{const it=ITEMS.find(x=>x.id===r.result)||r;return `<div class="wi"><div class="ic" style="background:${it.col||'#8896a8'}">${it.img?`<img src="${it.img}" alt="">`:(it.ab||'?')}</div><div class="tx"><b>${it.name}</b><small>taxa ${r.price||0} gold</small><div class="ef">${Object.entries(r.needs||{}).map(([k,v])=>`${v}× ${nm(k)}`).join(' · ')}</div></div></div>`}).join('')}</div>`;
  const wxN=id=>((typeof WEATHERS!=='undefined'?WEATHERS:[]).find(w=>w.id===id)||{name:id}).name,
    src=id=>Object.values(MONSTER_TYPES).filter(m=>(m.drops||[]).some(x=>x.id===id)).map(m=>{const x=m.drops.find(z=>z.id===id),q=Array.isArray(x.qty)?(x.qty[0]===x.qty[x.qty.length-1]?x.qty[0]:x.qty[0]+'–'+x.qty[x.qty.length-1]):x.qty;return `${m.name}${m.mini?' (mini boss)':m.boss?' (boss)':''}${m.wx?' · clima '+wxN(m.wx):''} · ${q}× · ${Math.round((x.chance===undefined?1:x.chance)*100)}%`}),
    dr=DROP_ITEMS;if(dr.length)o+=`<h3>Drops (materiais) e quem dropa</h3><div class="wg">${dr.map(it=>{const s=src(it.id);return `<div class="wi"><div class="ic" style="background:${it.col||'#8896a8'}">${it.img?`<img src="${it.img}" alt="">`:(it.ab||'?')}</div><div class="tx"><b>${it.name}</b><small>material de receita</small><div class="ef">${s.length?'Dropado por:<br>'+s.join('<br>'):'<span style="color:#8d99a8">nenhum monstro dropa ainda</span>'}</div></div></div>`}).join('')}</div>`;
  return o}
function wkMons(){const SN={basic:'Ataque básico',s1:'Skill 1',s2:'Skill 2',ult:'Ultimate',l15:'Skill 3 (nível '+SKILL_L15+', substitui a 1 ou a 2)'},ST=['HP','Atk','Def','Sp.Atk','Sp.Def','Speed'],strip=sk=>Object.assign({},sk,{desc:'',lore:''});
  return HEROES.filter(h=>h.skills&&Object.keys(h.skills).some(s=>(h.skills[s]||[]).length)).map(h=>{const f0=h.forms[0],last=h.forms[h.forms.length-1],art=formArt(h,0,'img'),b=h.stats&&[h.stats.hp,h.stats.atk,h.stats.def,h.stats.spatk,h.stats.spdef,h.stats.spd];
    const sec=(s)=>{const o=h.skills[s]||[];return o.length?`<div class="wsl"><h4>${SN[s]}${s!=='l15'&&SKILL_UNLOCK[s]?` · nível ${SKILL_UNLOCK[s]}`:''}</h4><div class="wopt">${o.map(sk=>`<div class="wsk">${skTipHtml(strip(sk),s,h,null)}</div>`).join('')}</div></div>`:''};
    return `<div class="wm"><div class="wmh" role="button" tabindex="0"><span class="wcar">▸</span>${art?`<img src="${art}" alt="">`:''}<div><div class="nm">${h.forms.map(f=>f.name).join(' → ')}</div><div class="sub">${typePills(last.types)} &nbsp; ${h.cls||''}${h.role?' · '+h.role:''} · Complexidade: ${h.cx?CX_N[h.cx]:'a definir'} · Evolui nos níveis ${h.forms.slice(1).map(f=>f.at).join(' e ')}</div>${b?`<div class="wsts">${b.map((v,i)=>`<span>${ST[i]} <b>${v}</b></span>`).join('')}</div>`:''}<div class="sub">Passiva: <b style="color:#fff">${h.passive?h.passive[0]:'—'}</b></div></div></div>`+`<div class="wmb"><div class="wsl"><h4>${SN.basic}</h4><div class="wopt"><div class="wsk">${skTipHtml(strip(SKILL_BASIC),'basic',h,null)}</div></div></div>`+['s1','s2','ult','l15'].map(sec).join('')+`</div></div>`}).join('')||'<p style="color:#9aa6b6">Nenhum Pokémon com skills ainda.</p>'}
function openWiki(tab){const w=$('#wiki'),b=$('#wbody');tab=tab||'items';w.querySelectorAll('.wtabs button').forEach(x=>x.classList.toggle('on',x.dataset.w===tab));b.innerHTML=tab==='items'?wkItems():wkMons();b.scrollTop=0;w.classList.add('on');b.querySelectorAll('.wmh').forEach(h=>h.onclick=()=>{const m=h.parentElement,on=m.classList.toggle('open');h.querySelector('.wcar').textContent=on?'▾':'▸'})}
$('#wikibtn').onclick=()=>openWiki('items');{const wm=$('#wikimons');if(wm)wm.onclick=()=>openWiki('mons')}$('#wikix').onclick=()=>$('#wiki').classList.remove('on');$('#wiki').onclick=e=>{if(e.target.id==='wiki')$('#wiki').classList.remove('on')};
$('#wiki').querySelectorAll('.wtabs button').forEach(x=>x.onclick=()=>openWiki(x.dataset.w));


/* CELULAR: pede TELA CHEIA (esconde a barra de endereço) no primeiro toque e trava em paisagem quando o navegador deixa; botão ⛶ para repetir */
(function(){if(!document.documentElement.classList.contains('mob'))return;
  const de=document.documentElement,inFs=()=>document.fullscreenElement||document.webkitFullscreenElement,
  go=()=>{if(inFs())return;const f=de.requestFullscreen||de.webkitRequestFullscreen;if(!f)return;try{const p=f.call(de,{navigationUI:'hide'});if(p&&p.then)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}catch(e){}};
  ['pointerup','touchend','click'].forEach(ev=>addEventListener(ev,go,{passive:true}));
  const b=document.createElement('button');b.id='fsb';b.textContent='⛶';b.title='Tela cheia';b.onclick=e=>{e.stopPropagation();if(inFs()){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else go()};
  document.body.appendChild(b);
  const upd=()=>{b.style.display=inFs()?'none':'block'};document.addEventListener('fullscreenchange',upd);document.addEventListener('webkitfullscreenchange',upd);upd();
})();

/* ===== HUD central do cabeçalho: cartas dos dois times (borda = role), kills, tempo ===== */
function renderHud(){const L=$('#hudL'),R=$('#hudR');if(!L||!R||typeof MATCH==='undefined'||!MATCH)return;
  const mk=(team,el,kel)=>{const ks=TOK.filter(o=>o.team===team&&!o.clone&&o.hero&&!o.mon);
    const ult=k=>{if(k.dead)return 0;const u=skillOf(k,'ult');return u&&k.level>=(SKILL_UNLOCK.ult||1)&&!(k.cd&&k.cd.ult>0)&&k.mana>=(u.mana||0)?1:0};   /* ultimate pronta: liberada, sem recarga e com mana */
    const key=ks.map(k=>`${k.hero.id}.${formIdx(k.hero,k.level)}.${k.dead?k.respawn||1:0}.${ult(k)}`).join('|');
    if(el.dataset.k!==key){el.dataset.k=key;el.innerHTML=ks.map(k=>{const C=CLASSES[k.hero.cls]||{n:'',c:'#888'},im=fimg(k);
      return `<div class="hc${k.dead?' dead':''}" data-rs="${k.dead?(k.respawn||''):''}" title="${fname(k)} · ${C.n}" style="--rc:${C.c};--tc:${SCOL[sideOf(team)].tok}"><u class="hr"></u><div class="hi" style="background-image:url('${im||''}')"></div><i class="${ult(k)?'on':''}" title="${ult(k)?'Ultimate pronta':'Ultimate indisponível'}"></i></div>`}).join('')}
    kel.textContent=ks.reduce((a,k)=>a+sc(k).k,0);kel.style.color=SCOL[sideOf(team)].tok};
  mk(ME,L,$('#hkL'));mk(OPP,R,$('#hkR'))}

/* ===== CHAT (aba Chat) ===== */
const CHAT={seen:0,sent:0,poll:null,nick:''};
function chatAdd(nick,col,txt,sys){const L=$('#chatl');if(!L)return;const e=document.createElement('div');e.className='cm'+(sys?' sys':'');
  if(sys){e.textContent=txt}else{const b=document.createElement('b');b.style.color=col;b.textContent=nick+': ';e.append(b,document.createTextNode(txt))}
  L.append(e);L.scrollTop=L.scrollHeight}
function chatInit(){const c=$('#chat');if(!c)return;CHAT.seen=0;CHAT.sent=0;clearInterval(CHAT.poll);$('#chatl').innerHTML='';
  chatAdd('','','Chat da partida'+(ONLINE?' · conectado ao adversário':' · modo offline: ninguém responde'),true);
  if(c.dataset.init!=='1'){c.dataset.init='1';
    c.querySelectorAll('.cht button').forEach(b=>b.onclick=()=>{c.querySelectorAll('.cht button').forEach(x=>x.classList.toggle('on',x===b));const lg=b.dataset.t==='log';$('#chatl').hidden=lg;$('#logl').hidden=!lg;$('#chForm').classList.toggle('off',lg);if(lg){const L=$('#logl');L.scrollTop=L.scrollHeight}else{const L=$('#chatl');L.scrollTop=L.scrollHeight}});
    const mx=$('#chMax'),tog=on=>{c.classList.toggle('max',on);mx.textContent=on?'⤡':'⤢';mx.title=on?'Minimizar':'Ampliar'};
    mx.onclick=()=>tog(!c.classList.contains('max'));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&c.classList.contains('max'))tog(false)});
    const inp=$('#chIn');['keydown','keyup','keypress'].forEach(t=>inp.addEventListener(t,e=>e.stopPropagation()));
    ['pointerdown','mousedown','wheel'].forEach(t=>c.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
    $('#chForm').onsubmit=e=>{e.preventDefault();const t=inp.value.trim();if(!t)return;inp.value='';chatSend(t)}}
  if(ONLINE)CHAT.poll=setInterval(chatPoll,1500)}
function chatMe(){return {nick:($('#myNick')||{}).textContent||'Você',col:SCOL[sideOf(ME)].tok}}
async function chatSend(t){const m=chatMe();chatAdd(m.nick,m.col,t);
  if(ONLINE&&NET_X.code){const i=CHAT.sent++;try{await NET_X.put('chat/'+ROLE(ME)+'/'+i,JSON.stringify({nick:m.nick,col:m.col,txt:t.slice(0,240)}))}catch(e){chatAdd('','','⚠ mensagem não enviada (rede)',true)}}}
let CHATBUSY=false;
async function chatPoll(){if(!ONLINE||!NET_X.code||CHATBUSY)return;CHATBUSY=true;try{for(let n=0;n<10;n++){const v=await NET_X.get('chat/'+ROLE(OPP)+'/'+CHAT.seen);if(v===null||v===undefined)break;CHAT.seen++;try{const o=JSON.parse(v);chatAdd(String(o.nick||OPPNICK||'Adversário').slice(0,24),/^#[0-9a-f]{3,8}$/i.test(o.col)?o.col:SCOL[sideOf(OPP)].tok,String(o.txt||''))}catch(e){}}}catch(e){}CHATBUSY=false}
