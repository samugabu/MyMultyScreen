function buildCalEventsMap(){
  const map={};
  const add=(dateStr,ev)=>{
    if(!dateStr||!/^\d{4}-\d{2}-\d{2}/.test(dateStr))return;
    const k=dateStr.slice(0,10);
    (map[k]=map[k]||[]).push(ev);
  };
  D.serie_tv.forEach(x=>{
    if(x.prossima_data&&/^\d{4}-\d{2}-\d{2}/.test(x.prossima_data)){
      add(x.prossima_data,{kind:"up",n:"serie_tv",id:x.id,title:x.titolo,sub:x.prossima_info||"Nuova puntata",icon:"",color:"#ec4899"});
    }
  });
  names.forEach(n=>{
    if(n=="lego")return;
    D[n].forEach(x=>{
      const d=doneDate(n,x);
      if(d&&/^\d{4}-\d{2}-\d{2}/.test(d)&&!x.da_guardare&&!(n=="libri"&&x.stato_da_leggere)){
        const label=n=="libri"?"Libro letto":n=="serie_tv"?"Serie completata":"Visto";
        add(d,{kind:"done",n,id:x.id,title:x[T[n].t],sub:label+(x.valutazione!=null?" · ★ "+x.valutazione:""),icon:T[n].i,color:T[n].c});
      }
    });
  });
  return map;
}
function calGridHtml(){
  const now=new Date(),todayStr=now.toISOString().slice(0,10);
  const ym=(st.calM&&/^\d{4}-\d{2}$/.test(st.calM))?st.calM:todayStr.slice(0,7);
  const [yy,mm]=ym.split("-").map(Number);
  const first=new Date(yy,mm-1,1,12,0,0);
  const monthLabel=first.toLocaleDateString("it-IT",{month:"long",year:"numeric"});
  const startDow=(first.getDay()+6)%7; 
  const gridStart=new Date(yy,mm-1,1-startDow,12,0,0);
  const evMap=buildCalEventsMap();
  const selDay=(st.calD&&st.calD.startsWith(ym))?st.calD:(todayStr.startsWith(ym)?todayStr:ym+"-01");
  const dows=["Lun","Mar","Mer","Gio","Ven","Sab","Dom"].map(d=>`<div class="cal-dow">${d}</div>`).join("");
  let cells="";
  for(let i=0;i<42;i++){
    const dt=new Date(gridStart);dt.setDate(gridStart.getDate()+i);
    const ds=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");
    const inM=dt.getMonth()===(mm-1);
    const evs=evMap[ds]||[];
    const shown=evs.slice(0,2).map(ev=>`<span class="cal-ev ${ev.kind}" style="--ec:${ev.color}" title="${e(ev.title)} (${e(ev.sub)})">${ev.icon} ${e(ev.title)}</span>`).join("");
    const extra=evs.length>2?`<span class="cal-more">+${evs.length-2} altr${evs.length-2==1?"o":"i"}</span>`:"";
    cells+=`<button type="button" class="cal-day${inM?"":" out"}${ds===todayStr?" tod":""}${ds===selDay?" sel":""}" data-cal="day" data-d="${ds}">
        <div class="cal-num"><span>${dt.getDate()}</span>${evs.length?`<small style="color:var(--mut);font-size:.68rem">${evs.length}</small>`:""}</div>
        ${shown}${extra}
      </button>`;
  }
  const dayEvs=evMap[selDay]||[];
  const selLabel=new Date(selDay+"T12:00:00").toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const dayDetail=`<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
        <b style="text-transform:capitalize;font-size:.92rem">${e(selLabel)}</b>
        <small style="color:var(--mut)">${dayEvs.length?dayEvs.length+" event"+(dayEvs.length==1?"o":"i"):"Nessun evento in questa data"}</small>
      </div>
      ${dayEvs.length?`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px">${dayEvs.map(ev=>`<div class="pn" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;border-left:4px solid ${ev.color}" data-detopen="${ev.n}:${ev.id}">
        <div style="min-width:0"><b style="display:block;font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ev.icon} ${e(ev.title)}</b><small style="color:var(--mut)">${ev.kind=="up"?"Prossima puntata":"Completato"} · ${e(ev.sub)}</small></div>
        <span class="ch">Apri</span>
      </div>`).join("")}</div>`:""}
    </div>`;
  return `<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
      <div class="cal-head">
        <div class="cal-nav">
          <button type="button" data-cal="prev" title="Mese precedente">‹</button>
          <b style="min-width:150px;text-align:center;text-transform:capitalize;font-size:1rem">${e(monthLabel)}</b>
          <button type="button" data-cal="next" title="Mese successivo">›</button>
          <button type="button" data-cal="today">Oggi</button>
        </div>
        <div class="row" style="font-size:.76rem;color:var(--mut)">
          <span class="bd bk">Uscite serie in corso</span>
          <span class="bd bg">Film / Serie / Libri completati</span>
        </div>
      </div>
      <div class="cal-grid">${dows}${cells}</div>
      ${dayDetail}
    </div>`;
}
function calSection(up,stale){
  const evMap=buildCalEventsMap();
  const hasAny=up.length||Object.keys(evMap).length||D.serie_tv.some(x=>x.in_corso&&x.tmdb_id);
  if(!hasAny)return"";
  let mo="";
  const rows=up.slice(0,15).map(x=>{const dt=new Date(x.prossima_data+"T12:00:00"),m=dt.toLocaleDateString("it-IT",{month:"long",year:"numeric"}),h=m!=mo?(mo=m,`<h6 style="margin:12px 0 4px;text-transform:uppercase;letter-spacing:.1em;color:var(--mut);font-size:.74rem">${e(m)}</h6>`):"";
  return `${h}<div class="br" style="grid-template-columns:100px 1fr auto;cursor:pointer" data-detopen="serie_tv:${x.id}"><b style="text-align:left">${e(dt.toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"}))}</b><span>${e(x.titolo)} <small>${e(x.prossima_info||"")}</small></span>${x.stato_visione=="in_visione"?'<span class="bd bb">In visione</span>':""}</div>`}).join("");
  return acc("Calendario & Prossime uscite ("+up.length+" in programma)",`<div class="pn">${rows||"<small>Nessuna uscita futura in programma nei dati salvati.</small>"}<div class="row" style="margin-top:12px;align-items:center"><button data-live="run">Aggiorna serie in corso</button><button data-x="ics">Esporta nel calendario (.ics)</button>${stale?`<small>${stale} date da aggiornare</small>`:""}</div>${calGridHtml()}</div>`);
}
