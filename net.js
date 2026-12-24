/* NET: partida online entre 2 jogadores (criar sala / entrar em uma sala).
   Transporte: Firebase Realtime Database via REST (só fetch, sem biblioteca). A lógica do jogo roda IGUAL nos dois computadores
   (mesma semente + mesmas decisões) e o jogo compara um "hash" do estado a cada turno para avisar se algo divergiu.
   CONFIGURAÇÃO: troque a URL abaixo pela do seu Realtime Database (veja o GUIA_ASSETS.md, seção "Jogo online"). */
const NET_CFG={url:'https://monstersbattleground-default-rtdb.firebaseio.com',pollMs:700};

const NET_X=(()=>{
  let code=null,dead=false,gen=0;
  const qp=new URLSearchParams(location.search);
  const base=()=>(qp.get('db')||NET_CFG.url).replace(/\/+$/,'');
  const u=p=>`${base()}/rooms/${code}/${p}.json`;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  async function put(p,v){const r=await fetch(u(p),{method:'PUT',body:JSON.stringify(v)});if(!r.ok)throw new Error('rede '+r.status);return r.json()}
  async function get(p){const r=await fetch(u(p));if(!r.ok)throw new Error('rede '+r.status);return r.json()}
  const api={
    set code(c){code=c},get code(){return code},
    configured:()=>!!qp.get('db')||!/SEU-PROJETO/.test(NET_CFG.url),
    put,get,
    url:u,
    ping:(p,v)=>{try{fetch(u(p),{method:'PUT',body:JSON.stringify(v),keepalive:true})}catch(e){}},
    send:async(p,o)=>{for(let i=0;;i++){try{return await put(p,JSON.stringify(o))}catch(e){if(dead||i>20)throw e;await sleep(700)}}},
    /* espera o valor existir; timeoutMs>0 rejeita; reset() cancela todas as esperas */
    take:async(p,timeoutMs)=>{const g=gen,t0=Date.now();for(;;){if(dead||g!==gen)throw new Error('cancelado');
      try{const v=await get(p);if(v!==null&&v!==undefined)return JSON.parse(v)}catch(e){}
      if(timeoutMs&&Date.now()-t0>timeoutMs)throw new Error('timeout');await sleep(NET_CFG.pollMs)}},
    reset(){gen++;code=null;dead=false}
  };
  return api})();

(()=>{
  const $$=s=>document.querySelector(s),ov=$$('#roomov'),box=$$('#rbox'),rw=$$('#roomwait'),nk0=$$('#nick');
  const mk=$$('#mkroom'),jn=$$('#joinroom');
  const CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',gen=()=>Array.from({length:5},()=>CH[Math.floor(Math.random()*CH.length)]).join('');
  const nickOk=()=>nk0.value.trim().length>=2;
  const chk2=()=>{mk.disabled=jn.disabled=!nickOk()};nk0.addEventListener('input',chk2);chk2();
  const close=()=>{ov.classList.remove('on');box.innerHTML=''};
  const open=h=>{box.innerHTML=h;ov.classList.add('on')};
  const wait=m=>{rw.textContent=m||'';rw.classList.toggle('on',!!m)};
  const err=m=>{const e=$$('#rerr');if(e)e.textContent=m};
  let cancelled=false;
  /* ---- presença: batimento a cada 3 s; aviso imediato ao sair; se o adversário sumir por 45 s, a partida acaba ---- */
  let beatT=null,beatN=0,lastSeen=null,lastChange=0,over=false,mon=false;
  const role=()=>ROLE(ME),orole=()=>ROLE(OPP);
  function stopPresence(){clearInterval(beatT);beatT=null;mon=false}
  function startPresence(){stopPresence();over=false;beatN=0;lastSeen=null;lastChange=Date.now();mon=false;
    const tick=async()=>{if(!ONLINE||!NET_X.code){return}
      try{await NET_X.put('alive/'+role(),++beatN)}catch(e){}
      if(mon||over)return;mon=true;
      try{const l=await NET_X.get('left/'+orole());if(l!==null&&l!==undefined)return oppLeft();
        const a=await NET_X.get('alive/'+orole());if(a!==lastSeen){lastSeen=a;lastChange=Date.now()}
        else if(Date.now()-lastChange>45000)return oppLeft()}catch(e){}
      finally{mon=false}};
    tick();beatT=setInterval(tick,3000)}
  function oppLeft(){if(over||!ONLINE)return;over=true;GAMEOVER=true;stopPresence();NET_X.reset();NET_X.code=null;
    const playing=typeof TOK!=='undefined'&&TOK.length>0&&document.querySelector('#match.on');
    PH='over';try{clearInterval(timerId)}catch(e){}
    const o=document.createElement('div');o.id='endov';o.style.cssText='position:fixed;inset:0;z-index:400;background:rgba(2,4,14,.86);display:flex;align-items:center;justify-content:center';
    o.innerHTML=`<div class="rbox" style="min-width:320px;padding:30px 38px;border:1px solid var(--brass);border-radius:6px;background:linear-gradient(180deg,#121a28,#0a0f19);color:#fff;text-align:center;box-shadow:0 10px 50px #000"><div style="font-size:40px;font-weight:800;color:${playing?'#f0cf7a':'#fff'};text-shadow:0 0 22px rgba(240,200,90,.55)">${playing?'Você venceu!':'Sala encerrada'}</div><p style="margin:10px 0 18px;opacity:.9;font-size:18px">${playing?'O adversário saiu da partida.':'O adversário saiu antes da partida começar.'}</p><button class="btn" id="endok">Voltar ao menu</button></div>`;
    document.body.appendChild(o);$$('#endok').onclick=()=>{o.remove();GAMEOVER=false;if(typeof NATQUIT!=='undefined'){const q=$$('#quit');q&&q.click()}leave();show('lobby')}}
  const bye=()=>{if(ONLINE&&NET_X.code&&!over)NET_X.ping('left/'+role(),1)};
  addEventListener('pagehide',bye);addEventListener('beforeunload',bye);
  function leave(){bye();stopPresence();cancelled=true;NET_X.reset();ONLINE=false;ME='b';OPP='r';OPPNICK='';GAMEOVER=false;wait('');close()}
  window.NET_LEAVE=leave;window.NET_FINISH=()=>{over=true;stopPresence()};
  function noCfg(){open(`<h3>Online não configurado</h3><p>Abra o arquivo <b>net.js</b> e troque <code>NET_CFG.url</code> pela URL do seu Firebase Realtime Database (veja o guia, seção "Jogo online").</p><div class="rbtns"><button class="btn" id="rx">Ok</button></div>`);$$('#rx').onclick=close}
  function enter(role,seed,oppNick){ONLINE=true;ME=role;OPP=role==='b'?'r':'b';NETSEED=seed>>>0;OPPNICK=oppNick||'Adversário';SIDE='blue';close();wait('');
    nick=nk0.value.trim();try{localStorage.setItem('mb_nick',nick)}catch(e){}GAMEOVER=false;startPresence();show('draft')}
  /* ---- criar sala ---- */
  mk.onclick=async()=>{if(!NET_X.configured())return noCfg();cancelled=false;NET_X.reset();
    const nick1=nk0.value.trim();let c=null;
    try{for(let i=0;i<8;i++){const t=gen();NET_X.code=t;const ex=await NET_X.get('host');if(ex===null){c=t;break}}
      if(!c)throw new Error('sem código livre');
      const seed=Math.floor(Math.random()*4294967295);
      await NET_X.put('seed',seed);await NET_X.put('host',JSON.stringify({nick:nick1,ts:Date.now()}));
      open(`<h3>Sala criada</h3><p>Passe este código para o outro jogador:</p><div class="rcode">${c}</div><p id="rst">Aguardando o adversário entrar…</p><div class="rbtns"><button class="btn ghost2" id="rcp">Copiar código</button><button class="btn ghost2" id="rcancel">Cancelar</button></div>`);
      $$('#rcp').onclick=()=>{try{navigator.clipboard.writeText(c)}catch(e){};$$('#rcp').textContent='Copiado!'};$$('#rcancel').onclick=leave;
      const g=await NET_X.take('guest');if(cancelled)return;enter('b',seed,g.nick)
    }catch(e){if(cancelled)return;open(`<h3>Erro</h3><p>Não foi possível criar a sala (${e.message}). Confira a URL do Firebase em net.js e as regras de leitura/escrita.</p><div class="rbtns"><button class="btn" id="rx">Ok</button></div>`);$$('#rx').onclick=leave}};
  /* ---- entrar em uma sala ---- */
  jn.onclick=()=>{if(!NET_X.configured())return noCfg();cancelled=false;NET_X.reset();
    open(`<h3>Entrar em uma sala</h3><p>Digite o código que o outro jogador te passou:</p><input id="rin" maxlength="5" autocomplete="off" spellcheck="false"><div class="rerr" id="rerr"></div><div class="rbtns"><button class="btn" id="rok">Entrar</button><button class="btn ghost2" id="rcancel">Cancelar</button></div>`);
    const inp=$$('#rin');inp.focus();$$('#rcancel').onclick=leave;
    const go=async()=>{const c=inp.value.trim().toUpperCase();if(c.length<4)return err('Digite o código da sala');err('');$$('#rok').disabled=true;
      try{NET_X.code=c;const h=await NET_X.get('host');if(h===null){NET_X.code=null;$$('#rok').disabled=false;return err('Sala não encontrada')}
        const gs=await NET_X.get('guest');if(gs!==null){NET_X.code=null;$$('#rok').disabled=false;return err('Essa sala já está cheia')}
        const seed=await NET_X.get('seed');await NET_X.put('guest',JSON.stringify({nick:nk0.value.trim(),ts:Date.now()}));
        enter('r',seed,JSON.parse(h).nick)}
      catch(e){$$('#rok').disabled=false;err('Erro de conexão: '+e.message)}};
    $$('#rok').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go()}};
  /* ---- seleção concluída -> espera o adversário -> começa ---- */
  window.netStart=async()=>{wait('Aguardando o adversário escolher o time…');cancelled=false;
    try{await NET_X.send('draft/'+ROLE(ME),picked.slice());const ids=await NET_X.take('draft/'+ROLE(OPP));if(cancelled)return;wait('');
      const o=$$('#oppDot');if(o&&o.parentNode&&o.parentNode.firstChild&&o.parentNode.firstChild.nodeType===3)o.parentNode.firstChild.textContent=OPPNICK;
      /* A ROLETA decide os lados (a sala só serve para conectar): o resultado vem da semente da sala, então os dois veem o mesmo sorteio. SIDE = cor do host. */
      const hostBlue=((Math.imul(NETSEED>>>0,2654435761)>>>16)&1)===0,myC=(ME==='b')===hostBlue?'blue':'red';
      previewMatch();await spinWheel(myC);if(cancelled)return;SIDE=hostBlue?'blue':'red';
      startMatch(ids.map(i=>HEROES[i]))}
    catch(e){wait('');if(!cancelled)toast('Conexão perdida: '+e.message)}};
  $$('#quit').addEventListener('click',()=>{if(ONLINE)leave()});
  window.NET_PRESENCE={start:startPresence,stop:stopPresence};
})();
