function tasteMap(){const all=[...D.film,...D.animazione,...D.serie_tv].filter(x=>!x.da_guardare&&x.valutazione!=null&&x.genere),g={};
all.forEach(x=>x.genere.split(",").map(s=>s.trim()).filter(Boolean).forEach(k=>{(g[k]=g[k]||{s:0,n:0});g[k].s+=+x.valutazione;g[k].n++}));
const mean=all.length?all.reduce((s,x)=>s+ +x.valutazione,0)/all.length:7,sc={};Object.entries(g).forEach(([k,v])=>{sc[k]=(v.s+mean*3)/(v.n+3)});return sc}
const affin=x=>{const gs=(x.genere||"").split(",").map(s=>s.trim()).filter(k=>TASTE[k]!=null);return gs.length?gs.reduce((s,k)=>s+TASTE[k],0)/gs.length:null};
const ratedAll=()=>[...D.film.map(x=>["film",x]),...D.animazione.map(x=>["animazione",x]),...D.serie_tv.map(x=>["serie_tv",x])].filter(([n,x])=>!x.da_guardare&&x.valutazione!=null);
const rbars=r=>r.length?r.map(([l,v,c])=>`<div class="br"><span>${l} <small>(${c})</small></span><i style="--w:${Math.min(100,v*10)}%"></i><b>${v.toFixed(1)}</b></div>`).join(""):"<p>Dati insufficienti</p>";
function avgBy(fn,min){const m={};ratedAll().forEach(([n,x])=>fn(x).forEach(k=>{(m[k]=m[k]||{s:0,n:0});m[k].s+=+x.valutazione;m[k].n++}));return Object.entries(m).filter(([k,v])=>v.n>=min).map(([k,v])=>[k,v.s/v.n,v.n]).sort((a,b)=>b[1]-a[1]||b[2]-a[2])}
const doneDate=(n,x)=>isFilm(n)?x.data_visione:n=="serie_tv"?(x.data_fine||x.data_inizio):n=="libri"?x.data_fine:null;
function nerdWrappedSection(ev,yrs){
  const curY=String(new Date().getFullYear());
  const availYrs=[...new Set([...yrs,"2025","2026",curY])].sort((a,b)=>b.localeCompare(a));
  const selY=(st.wy&&availYrs.includes(st.wy))?st.wy:(yrs.includes(curY)?curY:(yrs[yrs.length-1]||curY));
  const yEv=ev.filter(x=>x.y===selY);
  const rated=yEv.filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);
  const topItem=rated[0]||yEv[0]||null;
  const gCnt={};
  yEv.forEach(item=>{
    const rawG=item.x.genere||"";
    rawG.split(",").map(s=>s.trim()).filter(Boolean).forEach(g=>{gCnt[g]=(gCnt[g]||0)+1});
  });
  const topGenre=Object.entries(gCnt).sort((a,b)=>b[1]-a[1])[0]||null;
  const screenMins=yEv.reduce((s,item)=>{
    if(isFilm(item.n))return s+(+item.x.durata||0);
    if(item.n=="serie_tv")return s+wm(item.x);
    return s;
  },0);
  const pagesTotal=yEv.reduce((s,item)=>item.n=="libri"?s+pagesRead(item.x):s,0);
  const mCnt={};
  yEv.forEach(item=>{mCnt[item.m]=(mCnt[item.m]||0)+1});
  const topMonthEntry=Object.entries(mCnt).sort((a,b)=>b[1]-a[1])[0]||null;
  const topMonthLabel=topMonthEntry?new Date(topMonthEntry[0]+"-15T12:00:00").toLocaleDateString("it-IT",{month:"long"}):"–";
  const body=yEv.length?`<div class="wrap-grid">
      <div class="wrap-stat"><small>Titolo top del ${selY}</small><b>${topItem?`${T[topItem.n].i} ${e(topItem.x[T[topItem.n].t])}`:"–"}</b><span>${topItem&&topItem.v!=null?`Voto: ★ ${(+topItem.v).toFixed(1)}`:"Nessun voto assegnato"}</span></div>
      <div class="wrap-stat"><small>Genere dominante</small><b>${topGenre?`${gi(topGenre[0])} ${e(topGenre[0])}`:"–"}</b><span>${topGenre?`${topGenre[1]} ${topGenre[1]==1?"titolo":"titoli"} nel ${selY}`:"Nessun genere indicato"}</span></div>
      <div class="wrap-stat"><small>Tempo allo schermo</small><b>${screenMins>0?fhm(screenMins):"0h"}</b><span>${yEv.filter(i=>i.n!="libri").length} tra film e serie</span></div>
      <div class="wrap-stat"><small>Pagine lette</small><b>${pagesTotal.toLocaleString("it-IT")}</b><span>${yEv.filter(i=>i.n=="libri").length} libri completati</span></div>
      <div class="wrap-stat"><small>Mese più attivo</small><b style="text-transform:capitalize">${e(topMonthLabel)}</b><span>${topMonthEntry?`${topMonthEntry[1]} ${topMonthEntry[1]==1?"titolo completato":"titoli completati"}`:"–"}</span></div>
    </div>`:`<p style="margin:12px 0 0;color:var(--mut)">Nessun titolo con data registrata nel <b>${selY}</b>. Aggiungi la data di visione o fine lettura nelle schede per sbloccare il riepilogo!</p>`;
  return `<div class="wrap-card" style="margin-bottom:24px">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div><span class="eyebrow">Anno in rassegna</span><h3 style="margin:2px 0 0;font-size:1.35rem">Nerd Wrapped ${selY}</h3></div>
        <label style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:.88rem">Anno:
          <select data-wy="1">${availYrs.map(y=>`<option value="${y}"${y===selY?" selected":""}>${y}</option>`).join("")}</select>
        </label>
      </div>
      ${body}
    </div>`;
}
function activityHeatmapSection(ev,yrs){
  const curY=String(new Date().getFullYear());
  const availYrs=[...new Set([...yrs,"2025","2026",curY])].sort((a,b)=>b.localeCompare(a));
  const selY=(st.hmy&&availYrs.includes(st.hmy))?st.hmy:(yrs.includes(curY)?curY:(yrs[yrs.length-1]||curY));
  const yNum=+selY;
  const byDay={};
  ev.forEach(item=>{
    const d=doneDate(item.n,item.x);
    if(d&&d.startsWith(selY+"-")&&/^\d{4}-\d{2}-\d{2}/.test(d)){
      const k=d.slice(0,10);
      (byDay[k]=byDay[k]||[]).push(item);
    }
  });
  const jan1=new Date(yNum,0,1,12,0,0);
  const dec31=new Date(yNum,11,31,12,0,0);
  const startDow=(jan1.getDay()+6)%7; 
  const start=new Date(jan1);start.setDate(jan1.getDate()-startDow);
  const totalDays=Math.round((dec31-start)/864e5)+1;
  const cols=Math.ceil(totalDays/7);
  let monthLabels=`<span></span>`,lastM=-1;
  for(let c=0;c<cols;c++){
    const cd=new Date(start);cd.setDate(start.getDate()+c*7);
    const m=cd.getMonth();
    if(cd.getFullYear()===yNum&&m!==lastM){
      lastM=m;
      monthLabels+=`<span style="overflow:visible;white-space:nowrap">${e(cd.toLocaleDateString("it-IT",{month:"short"}))}</span>`;
    }else{
      monthLabels+=`<span></span>`;
    }
  }
  const dowLabels=["Lun","","Mer","","Ven","","Dom"];
  let bodyHtml="";
  for(let r=0;r<7;r++){
    bodyHtml+=`<span class="hm-dow">${dowLabels[r]}</span>`;
  }
  let activeDays=0,totalYearItems=0;
  for(let c=0;c<cols;c++){
    for(let r=0;r<7;r++){
      const dt=new Date(start);dt.setDate(start.getDate()+c*7+r);
      const inYear=dt.getFullYear()===yNum;
      if(!inYear){
        bodyHtml+=`<span style="width:13px;height:13px;visibility:hidden"></span>`;
        continue;
      }
      const ds=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");
      const items=byDay[ds]||[];
      const cnt=items.length;
      if(cnt>0){activeDays++;totalYearItems+=cnt}
      const lvl=cnt===0?"":cnt===1?"l1":cnt===2?"l2":cnt===3?"l3":"l4";
      const lbl=dt.toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"});
      const tip=cnt?`${lbl}: ${cnt} completat${cnt==1?"o":"i"} (${items.map(i=>i.x[T[i.n].t]).join(", ")})`:`${lbl}: nessuna attività`;
      const isSel=st.hmd===ds;
      bodyHtml+=`<button type="button" class="hm-cell ${lvl}${isSel?" sel":""}" data-hmd="${ds}" title="${e(tip)}" aria-label="${e(tip)}"></button>`;
    }
  }
  const selDay=(st.hmd&&st.hmd.startsWith(selY+"-"))?st.hmd:null;
  const selItems=selDay?(byDay[selDay]||[]):[];
  const selPanel=selDay?`<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px">
        <b style="font-size:.9rem">${e(new Date(selDay+"T12:00:00").toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long",year:"numeric"}))}</b>
        <small style="color:var(--mut)">${selItems.length?selItems.length+" titol"+(selItems.length==1?"o completato":"i completati"):"Nessun titolo completato"}</small>
      </div>
      ${selItems.length?`<div class="row">${selItems.map(i=>`<button type="button" class="wl-cat" style="--wc:${T[i.n].c}" data-detopen="${i.n}:${i.x.id}">${T[i.n].i} ${e(i.x[T[i.n].t])}</button>`).join("")}</div>`:""}
    </div>`:`<small style="display:block;margin-top:8px;color:var(--mut)">Clicca su un quadratino per vedere i film, le serie o i libri completati in quel giorno.</small>`;
  return acc(`Attività annuale ${selY} (${totalYearItems} completati in ${activeDays} giorni)`,`<div class="pn">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px">
        <small style="color:var(--mut)">Giorni in cui hai completato film, animazione, serie TV o libri</small>
        <label style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:.86rem">Anno:
          <select data-hmy="1">${availYrs.map(y=>`<option value="${y}"${y===selY?" selected":""}>${y}</option>`).join("")}</select>
        </label>
      </div>
      <div class="hm-wrap">
        <div class="hm-months" style="--cols:${cols}">${monthLabels}</div>
        <div class="hm-body" style="--cols:${cols}">${bodyHtml}</div>
      </div>
      <div class="hm-leg">
        <span>Meno</span>
        <i class="hm-cell" style="cursor:default"></i>
        <i class="hm-cell l1" style="cursor:default"></i>
        <i class="hm-cell l2" style="cursor:default"></i>
        <i class="hm-cell l3" style="cursor:default"></i>
        <i class="hm-cell l4" style="cursor:default"></i>
        <span>Più</span>
      </div>
      ${selPanel}
    </div>`);
}
