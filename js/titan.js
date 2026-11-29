let TITAN_PAIR=null;
function getEloMap(){return getCfg().elo_ratings||{}}
function saveEloMap(m){setCfg({elo_ratings:m})}
function titanPool(){
  const f=st.tf||"all";
  const cats=f==="all"?["film","animazione","serie_tv"]:[f];
  return cats.flatMap(n=>D[n].filter(x=>!x.da_guardare&&x.valutazione!=null).map(x=>({n,x,key:n+":"+x.id})));
}
function pickTitanPair(){
  const pool=titanPool();
  if(pool.length<2){TITAN_PAIR=null;return null}
  const i=Math.floor(Math.random()*pool.length);
  let j=Math.floor(Math.random()*(pool.length-1));
  if(j>=i)j++;
  TITAN_PAIR=[pool[i],pool[j]];
  return TITAN_PAIR;
}
async function titanVote(winIdx){
  if(!TITAN_PAIR)return;
  const W=TITAN_PAIR[winIdx],L=TITAN_PAIR[1-winIdx];
  const elo=getEloMap();
  const rW=elo[W.key]??Math.round((+W.x.valutazione||7.5)*150);
  const rL=elo[L.key]??Math.round((+L.x.valutazione||7.5)*150);
  const eW=1/(1+Math.pow(10,(rL-rW)/400));
  const eL=1-eW;
  const K=32;
  elo[W.key]=Math.round(rW+K*(1-eW));
  elo[L.key]=Math.round(rL+K*(0-eL));
  saveEloMap(elo);
  pickTitanPair();
  render();
  toast(`Vittoria per "${W.x[T[W.n].t]}" (Elo ${elo[W.key]})!`);
}
function titanArenaSection(){
  const pool=titanPool();
  if(!TITAN_PAIR||!pool.some(p=>p.key===TITAN_PAIR[0].key)||!pool.some(p=>p.key===TITAN_PAIR[1].key))pickTitanPair();
  const elo=getEloMap();
  const ranked=pool.map(p=>({...p,score:elo[p.key]??Math.round((+p.x.valutazione||7.5)*150),played:elo[p.key]!=null}))
    .sort((a,b)=>b.score-a.score||(+b.x.valutazione||0)-(+a.x.valutazione||0))
    .slice(0,10);
  const f=st.tf||"all";
  const arenaHtml=TITAN_PAIR?`<div class="titan-vs">
      ${TITAN_PAIR.map((item,idx)=>{
      const {n,x}=item,t=T[n];
      const cov=x.copertina?`<img src="${e(String(x.copertina).replace("/w154/","/w342/"))}" alt="">`:`<div class="tic">${gi(x.genere)}</div>`;
      return `<button type="button" class="titan-card" data-titan="${idx}">
          ${cov}
          <span class="ch">${t.i} ${t.n}${x.anno?" · "+x.anno:""}</span>
          <b style="font-size:1.08rem;line-height:1.25">${e(x[t.t])}</b>
          <div class="row" style="justify-content:center">${rb(x.valutazione)}<span class="ch">Elo ${elo[item.key]??Math.round((+x.valutazione||7.5)*150)}</span></div>
        </button>`;
    }).join('<div class="titan-badge">VS</div>')}
    </div>
    <div class="row" style="justify-content:center;margin-bottom:14px">
      <button type="button" data-titan="skip">Salta sfida</button>
      <button type="button" data-titan="reset" class="dg">↺ Azzera punteggi Elo</button>
    </div>`:`<p class="note">Servono almeno 2 titoli votati in questa categoria per avviare lo Scontro tra Titani.</p>`;
  return acc("Scontro tra Titani (Top 10 Elo senza parimerito)",`<div class="pn">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
        <small style="color:var(--mut)">Scegli chi vince il confronto diretto per affinare la tua classifica assoluta</small>
        <div class="row">
          ${[["all","Tutti"],["film","Film"],["animazione","Animazione"],["serie_tv","Serie TV"]].map(([k,l])=>`<button type="button" data-titanf="${k}" class="${f===k?"pri":""}" style="padding:4px 10px;font-size:.8rem">${l}</button>`).join("")}
        </div>
      </div>
      ${arenaHtml}
      <h4 style="margin:14px 0 8px">Top 10 Assoluta (Classifica Elo)</h4>
      ${ranked.length?ranked.map((r,i)=>`<div class="br" style="grid-template-columns:28px 1fr auto;cursor:pointer" data-detopen="${r.n}:${r.x.id}">
        <b>#${i+1}</b>
        <span>${T[r.n].i} ${e(r.x[T[r.n].t])} ${r.played?'<span class="bd bg" style="font-size:.68rem">Sfida</span>':""}</span>
        <small><b>${r.score} pt</b> · ★ ${(+r.x.valutazione).toFixed(1)}</small>
      </div>`).join(""):"<small>Nessun titolo votato</small>"}
    </div>`);
}
