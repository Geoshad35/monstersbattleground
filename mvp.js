/* =====================================================================================
   MVP — tela de resultado da partida (anel 3D de cartas, MVP no centro, painel de dados e gráfico)
   Módulo independente: usa só os globais do jogo (TOK, ME, OPP, ITEMS, CLASSES, fname, fimg, ffull,
   TEAMN, gameT, turnN, sc, hpMax, ...). Ganchos em game.js: mvpSnap() (fim de cada turno),
   mvpHasActivity() e mvpOpen(timeVencedor, ganhei) (chamados por showEnd), botão "fim" (teste).
   ===================================================================================== */

/* ---------- PESOS (ajuste aqui) ----------
   Pesquisa: Heroes of the Storm (abates + assistências - mortes, bônus de dano), Dota 2 (só o time vencedor
   concorre; KDA, impacto em lutas, GPM, dano), League of Legends / Honor of Kings (KDA + dano + gold + objetivos).
   Aqui: ABATE é o evento de maior peso; morte tira pontos; dano, gold, nível e itens entram em escala menor.
   Desempate, nesta ordem: abates > assistências > menos mortes > dano causado > gold > nível > dano sofrido. */
const MVP_W={kill:3.0,assist:1.5,death:-1.2,dmg:1/800,gold:1/150,level:0.4,item:0.6,taken:1/3000};
const mvpStat=k=>{const s=k.sc||{},held=(k.items||[]).filter(id=>id&&((ITEMS.find(x=>x.id===id)||{}).craft)).length;
  return{k:s.k||0,d:s.d||0,a:s.a||0,g:s.g||0,dd:Math.round(s.dd||0),dt:Math.round(s.dt||0),c:Math.max(s.c||0,held),lv:k.level||1}};
const mvpScore=st=>st.k*MVP_W.kill+st.a*MVP_W.assist+st.d*MVP_W.death+st.dd*MVP_W.dmg+st.g*MVP_W.gold+(st.lv-1)*MVP_W.level+st.c*MVP_W.item+st.dt*MVP_W.taken;
const mvpHeroes=team=>TOK.filter(o=>o.team===team&&o.hero&&!o.mon&&!o.tower&&!o.clone);

/* histórico por turno (gráfico de crescimento): chamado no fim de cada turno da Resolution Phase */
function mvpSnap(){TOK.filter(o=>o.hero&&!o.mon&&!o.tower&&!o.clone).forEach(k=>{if(!k.inBase)k.out=true;(k.tl=k.tl||[]).push({n:turnN,t:gameT,s:mvpScore(mvpStat(k)),lv:k.level})})}

/* partida sem nenhuma ação (ninguém saiu da base e nada foi feito): não gera tela de MVP */
function mvpHasActivity(){return TOK.some(o=>{if(!o.hero||o.mon||o.tower||o.clone)return false;const st=mvpStat(o);return o.out||!o.inBase||st.k||st.d||st.a||st.g||st.dd||st.dt||st.c||(o.xp||0)>0||st.lv>1})}

function mvpRank(team){const L=mvpHeroes(team).map((k,i)=>{const st=mvpStat(k);return{k,i,st,sc:mvpScore(st)}});
  L.sort((a,b)=>(b.sc-a.sc)||(b.st.k-a.st.k)||(b.st.a-a.st.a)||(a.st.d-b.st.d)||(b.st.dd-a.st.dd)||(b.st.g-a.st.g)||(b.st.lv-a.st.lv)||(b.st.dt-a.st.dt)||(a.i-b.i));return L}

/* ---------- tela ---------- */
const MVP_CSS=`
#mvp{position:fixed;inset:0;z-index:450;background:radial-gradient(ellipse at 50% 38%,#1b2438 0%,#0a0f19 62%,#05070c 100%);color:#fff;display:flex;flex-direction:column;align-items:center;overflow:hidden;font-family:inherit}
#mvp .mh{width:100%;padding:14px 20px 6px;text-align:center;flex:none}
#mvp .mh b{display:block;font-size:clamp(26px,4.2vmin,44px);font-weight:800;letter-spacing:.04em}
#mvp .mh.win b{color:#f0cf7a;text-shadow:0 0 22px rgba(240,200,90,.45)}#mvp .mh.lose b{color:#ff8a8a}
#mvp .mh span{font-size:clamp(14px,2vmin,19px);color:#b9c2cf}
#mvp .st{position:relative;flex:none;width:100%;height:clamp(190px,37vh,380px);perspective:1500px;perspective-origin:50% 35%}
#mvp .rg{position:absolute;inset:0;transform-style:preserve-3d}
#mvp .mc{position:absolute;left:50%;top:50%;width:var(--cw);height:calc(var(--cw)*1.38);margin:calc(var(--cw)*-.69) 0 0 calc(var(--cw)*-.5);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;will-change:transform,filter;user-select:none;-webkit-user-select:none}
#mvp .mc.go{transition:transform .95s cubic-bezier(.22,.9,.3,1),filter .6s,opacity .6s}
#mvp .mc .bg{position:absolute;inset:-12%;pointer-events:none}
#mvp .mc .bg::before{content:'';position:absolute;left:50%;top:44%;width:150%;height:150%;transform:translate(-50%,-50%);background:radial-gradient(circle,var(--gl,rgba(255,220,120,.0)) 0%,rgba(255,200,80,0) 62%);opacity:0;transition:opacity .8s}
#mvp .mc.mv .bg::before{--gl:rgba(255,214,110,.85);opacity:1;animation:mvpGlow 2.2s ease-in-out infinite}
@keyframes mvpGlow{0%,100%{transform:translate(-50%,-50%) scale(.92);filter:brightness(1)}50%{transform:translate(-50%,-50%) scale(1.08);filter:brightness(1.25)}}
#mvp .mc .spr{position:relative;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 8px 12px rgba(0,0,0,.65));pointer-events:none}
#mvp .mc .nm{display:none}
#mvp .mc .nm small{display:block;font-weight:500;color:#c8d0dc;font-size:.82em}
#mvp .mc .tag{position:absolute;top:4%;left:4%;z-index:3;padding:2px 9px 2px 8px;background:linear-gradient(90deg,#c8a14a,#f0cf7a);color:#1a1405;font-weight:800;font-size:calc(var(--cw)*.09);letter-spacing:.12em;border-radius:6px;opacity:0;transform:translateX(-12px);transition:all .6s .3s;box-shadow:0 2px 8px rgba(0,0,0,.5)}
#mvp .mc.mv .tag{opacity:1;transform:none}
#mvp .dt{flex:1;min-height:0;width:min(860px,96vw);display:flex;flex-direction:column;overflow:hidden;padding:0 6px;opacity:0;transition:opacity .7s}
#mvp .dt.on{opacity:1}
#mvp .dh{display:flex;flex-wrap:wrap;gap:4px 20px;justify-content:center;align-items:center;margin:2px 0 6px;flex:none}#mvp .dh .nmh{font-size:clamp(17px,2.4vmin,24px);font-weight:800}#mvp .dh .nmh i{font-style:normal;color:#f0cf7a;font-size:.7em;margin-left:6px;letter-spacing:.1em}
#mvp .kda{font-size:clamp(18px,2.6vmin,26px);font-weight:800;letter-spacing:.04em}#mvp .kda .k{color:#7be08a}#mvp .kda .d{color:#ff7a7a}#mvp .kda .a{color:#ffd27a}
#mvp .gr{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;width:min(520px,100%);margin:0 auto;flex:none}
#mvp .gr div{display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:5px 12px}
#mvp .gr small{color:#98a3b3;font-size:clamp(11px,1.5vmin,13px);text-transform:uppercase;letter-spacing:.06em}#mvp .gr b{font-size:clamp(15px,2.1vmin,20px)}
#mvp .its{display:flex;gap:6px;justify-content:center;margin:6px 0 2px;flex:none}
#mvp .its span{width:28px;height:28px;border-radius:6px;background:#121823;border:1px solid #39455a;display:flex;align-items:center;justify-content:center;overflow:hidden;font-weight:800;font-size:12px}
#mvp .its span img{width:100%;height:100%;object-fit:contain}
#mvp .ch{flex:1;min-height:70px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:4px 8px 2px;margin:6px auto 0;width:min(620px,100%);display:flex;flex-direction:column}
#mvp .ch h4{margin:0;font-size:12px;color:#b9c2cf;font-weight:600;flex:none}
#mvp .ch svg{width:100%;flex:1;min-height:0;display:block}
#mvp .ft{flex:none;padding:6px 0 10px}
#mvp .ft button{background:#2b3a52;color:#fff;border:1px solid #c8a14a;border-radius:7px;padding:9px 26px;font-size:16px;cursor:pointer}
#mvp .hint{font-size:12px;color:#8d97a3;text-align:center;margin-top:2px}
`;

function mvpTimeStr(){const s=gameT||0;return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`}
function mvpAniSrc(k){return `sprites_animacoes/ani_${fname(k).toLowerCase().replace(/[^a-z0-9]+/g,'_')}.png`}
function mvpItemsHtml(k){return (k.items||[]).filter(Boolean).map(id=>{const it=ITEMS.find(x=>x.id===id)||{};return `<span title="${it.name||id}">${it.img?`<img src="${it.img}" alt="">`:`<b style="color:${it.col||'#fff'}">${it.ab||'?'}</b>`}</span>`}).join('')||'<small style="color:#6f7a89;align-self:center">nenhum item</small>'}

/* gráfico de linha: índice de desempenho por tempo de jogo; destaca a maior queda e o maior crescimento */
function mvpChart(k,cur){const tl=(k.tl||[]).map(p=>({t:p.t,s:p.s})),fin={t:Math.max(gameT||0,(tl.length?tl[tl.length-1].t:0)),s:cur};
  const pts=[{t:0,s:0},...tl.filter(p=>p.t>0),fin];if(pts[pts.length-1].t===pts[pts.length-2].t&&pts.length>2)pts.splice(pts.length-2,1);
  const W=620,H=130,pl=34,pr=12,pt=14,pb=22,T=Math.max(1,pts[pts.length-1].t),mn=Math.min(0,...pts.map(p=>p.s)),mx=Math.max(1,...pts.map(p=>p.s)),X=t=>pl+(W-pl-pr)*t/T,Y=s=>pt+(H-pt-pb)*(1-(s-mn)/((mx-mn)||1));
  let up=null,dn=null;for(let i=1;i<pts.length;i++){const d=pts[i].s-pts[i-1].s;if(d>0&&(!up||d>up.d))up={d,i};if(d<0&&(!dn||d<dn.d))dn={d,i}}
  const path=pts.map((p,i)=>`${i?'L':'M'}${X(p.t).toFixed(1)},${Y(p.s).toFixed(1)}`).join(' '),area=`${path} L${X(T)},${Y(mn)} L${X(0)},${Y(mn)} Z`,
    tk=[0,.25,.5,.75,1].map(f=>{const t=Math.round(T*f);return `<text x="${X(t)}" y="${H-6}" fill="#8d97a3" font-size="11" text-anchor="middle">${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}</text><line x1="${X(t)}" x2="${X(t)}" y1="${pt}" y2="${H-pb}" stroke="#ffffff10"/>`}).join(''),
    mk=(o,c,txt)=>{if(!o)return '';const p=pts[o.i],x=X(p.t),y=Y(p.s);return `<circle cx="${x}" cy="${y}" r="6" fill="${c}" stroke="#0a0f19" stroke-width="2"/><text x="${Math.min(W-70,Math.max(pl+30,x))}" y="${o.d>0?Math.max(14,y-12):(y+22>H-pb-6?y-12:y+22)}" fill="${c}" font-size="13" font-weight="700" text-anchor="middle">${txt}</text>`};
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="mvpg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0cf7a" stop-opacity=".5"/><stop offset="1" stop-color="#f0cf7a" stop-opacity="0"/></linearGradient></defs>${tk}<line x1="${pl}" x2="${W-pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="#ffffff30" stroke-dasharray="4 4"/><path d="${area}" fill="url(#mvpg)"/><path d="${path}" fill="none" stroke="#f0cf7a" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${mk(up,'#7be08a','Maior crescimento')}${mk(dn,'#ff7a7a','Maior queda')}<text x="6" y="${Y(mx)+4}" fill="#8d97a3" font-size="12">${mx.toFixed(0)}</text><text x="6" y="${Y(mn)+4}" fill="#8d97a3" font-size="12">${mn.toFixed(0)}</text></svg>`}

function mvpOpen(team,won){const old=document.getElementById('mvp');if(old)old.remove();
  if(!document.getElementById('mvpCss')){const st=document.createElement('style');st.id='mvpCss';st.textContent=MVP_CSS;document.head.appendChild(st)}
  const rank=mvpRank(team);if(!rank.length)return;const mvp=rank[0],list=mvpHeroes(team).map(k=>rank.find(r=>r.k===k)),N=list.length,mi=list.indexOf(mvp);
  const o=document.createElement('div');o.id='mvp';
  o.innerHTML=`<div class="mh ${won?'win':'lose'}"><b>${won?'Vitória!':'Derrota'}</b><span>${TEAMN(team)} · Tempo de partida <b style="display:inline;font-size:1em;color:#fff">${mvpTimeStr()}</b></span></div><div class="st"><div class="rg"></div></div><div class="dt"></div><div class="ft"><button id="mvpOk" disabled style="opacity:.4;cursor:not-allowed">Voltar ao menu</button></div>`;
  document.body.appendChild(o);
  const rg=o.querySelector('.rg'),stg=o.querySelector('.st'),dt=o.querySelector('.dt');
  const cw=()=>Math.max(92,Math.min(170,innerWidth/(N+2.4),stg.clientHeight/1.62));
  o.style.setProperty('--cw',cw()+'px');
  const cards=list.map((r,i)=>{const k=r.k,c=document.createElement('div');c.className='mc';c.style.setProperty('--cc',CLASSES[k.hero.cls]?CLASSES[k.hero.cls].c:'#888');
    const art=ffull(k)||fimg(k);   /* arte inteira do card (heroes/<pokemon>_card), não o ícone */
    c.innerHTML=`<div class="bg"></div><span class="tag">MVP</span><img class="spr" src="${art}" alt="${fname(k)}">`;rg.appendChild(c);return c});
  /* --- fase 1: anel 3D girando e desacelerando até o MVP ficar na frente --- */
  const step=2*Math.PI/N,R=()=>Math.min(innerWidth*.34,cw()*1.9),turns=4,total=turns*2*Math.PI+(-mi*step),T=5200,ease=t=>1-Math.pow(1-t,4);   /* easeOutQuart: rápido no início, para suave */
  const mid=Math.floor(N/2),pos=i=>((i-mi+mid)%N+N)%N,idxAt=p=>((p-mid+mi)%N+N)%N;let ang0=0,t0=null,mode='ring',center=mid,raf=0;   /* center = posição na fila lado a lado (o MVP começa no meio) */
  const place=ang=>cards.forEach((c,i)=>{const th=i*step+ang,f=(Math.cos(th)+1)/2,x=Math.sin(th)*R(),z=Math.cos(th)*R()-R()*0.2,y=(Math.cos(th)-1)*cw()*.07;
    c.style.transform=`translate3d(${x}px,${y}px,${z}px) scale(${.72+.28*f})`;c.style.filter=`brightness(${.38+.62*f}) blur(${((1-f)*1.6).toFixed(2)}px)`;c.style.zIndex=Math.round(f*100)});
  const tick=ts=>{if(mode!=='ring')return;if(t0===null)t0=ts;const p=Math.min(1,(ts-t0)/T);place(ang0+total*ease(p));if(p<1)raf=requestAnimationFrame(tick);else setTimeout(toLine,650)};
  /* --- fase 2: as outras cartas saem do anel e alinham lado a lado, MVP no centro (maior e com brilho/selo) --- */
  const line=()=>{const w=cw(),m=Math.max(1,center,N-1-center),gap=Math.min(w*1.08,Math.max(w*.4,(innerWidth/2-w*1.65)/Math.max(1,m-1))),px=rel=>rel===0?0:Math.sign(rel)*(w*1.15+(Math.abs(rel)-1)*gap);cards.forEach((c,i)=>{const rel=pos(i)-center,sel=rel===0;c.style.transform=`translate3d(${px(rel)}px,${sel?-w*.06:w*.02}px,${sel?60:0}px) scale(${sel?1.18:.9})`;c.style.filter=sel?'none':'brightness(.72)';c.style.zIndex=sel?50:20-Math.abs(rel);c.classList.toggle('mv',i===mi);c.dataset.sel=sel?1:0})};
  const showData=()=>{const r=list[idxAt(center)],k=r.k;dt.classList.remove('on');setTimeout(()=>{const st=r.st,kd=(st.k+st.a)/Math.max(1,st.d);
    dt.innerHTML=`<div class="dh"><span class="nmh">${fname(k)}${idxAt(center)===mi?'<i>★ MVP</i>':''}</span><span class="kda"><span class="k">${st.k}</span> / <span class="d">${st.d}</span> / <span class="a">${st.a}</span> <small style="font-size:.5em;color:#98a3b3">K / D / A · KDA ${kd.toFixed(2)}</small></span></div>
      <div class="gr" style="grid-auto-flow:column;grid-template-rows:repeat(3,auto)"><div><small>Nível</small><b>${st.lv}</b></div><div><small>Gold adquirido</small><b>${st.g}</b></div><div><small>Dano causado</small><b>${st.dd}</b></div><div><small>Dano sofrido</small><b>${st.dt}</b></div><div><small>Itens feitos</small><b>${st.c}</b></div><div><small>Pontuação MVP</small><b>${r.sc.toFixed(1)}</b></div></div>
      <div class="its">${mvpItemsHtml(k)}</div>
      <div class="ch"><h4>Desempenho ao longo da partida <span style="color:#7be08a">● maior crescimento</span> <span style="color:#ff7a7a">● maior queda</span></h4>${mvpChart(k,r.sc)}</div>`;dt.classList.add('on');{const ok=o.querySelector('#mvpOk');if(ok&&ok.disabled){ok.disabled=false;ok.style.opacity='';ok.style.cursor=''}}},center===null?0:180)};
  const toLine=()=>{mode='line';cards.forEach(c=>c.classList.add('go'));line();setTimeout(showData,700)};
  cards.forEach((c,i)=>c.onclick=()=>{if(mode!=='line'||pos(i)===center)return;center=pos(i);line();showData()});
  o.querySelector('#mvpOk').onclick=()=>{cancelAnimationFrame(raf);o.remove();GAMEOVER=false;const q=document.getElementById('quit');if(ONLINE&&typeof NET_LEAVE==='function'){q&&q.click();NET_LEAVE();show('lobby')}else if(q)q.click()};
  addEventListener('resize',()=>{if(!document.body.contains(o))return;o.style.setProperty('--cw',cw()+'px');if(mode==='line')line();else place(ang0+total)});
  place(0);requestAnimationFrame(ts=>{tick(ts)});
  const skip=()=>{if(mode==='ring'){cancelAnimationFrame(raf);place(ang0+total);toLine()}};stg.addEventListener('dblclick',skip);
}
