function saghe(){
if(st.sg){const it=sagaItems(st.sg);if(!it.length&&st.sg!=st.ns){st.sg=null;syncHash();return saghe()}const s=sagaStats(it);
const flat=it.flatMap(([n,a])=>a.slice().sort((x,y)=>String(x[T[n].t]).localeCompare(y[T[n].t],"it",{numeric:true})).map(x=>[n,x]));
const lim=st.sgLim||24;
return `<div class="bar"><button data-sg="back">← Tutte le saghe</button><h2 style="margin:0">${e(st.sg)}</h2><button class="pri" data-sg="add">Aggiungi alla saga</button><button data-sg="ren">Rinomina</button><button data-sg="del" class="dg">Sciogli saga</button></div><div class="pg"><i style="--w:${s.p}%"></i></div><small>${s.p}% completata · ${s.d}/${s.t} elementi</small>${sagaInfo(it)}${it.length?"":`<div class="empty">Saga vuota: usa “Aggiungi alla saga” per inserire film, serie, LEGO e libri</div>`}${it.map(([n,a])=>`<h3 style="margin:22px 0 10px">${T[n].i} ${T[n].n} <small>${a.filter(x=>doneOf(n,x)).length}/${a.length}</small></h3><div class="grid">${a.sort((x,y)=>String(x[T[n].t]).localeCompare(y[T[n].t],"it",{numeric:true})).slice(0,lim).map(x=>card(n,x)).join("")}</div>${a.length>lim?`<div class="bar" style="margin-top:10px"><button data-sg="more">Mostra tutti i ${a.length} elementi</button></div>`:""}`).join("")}`}
const ss=allSagas();
return `<div class="bar"><button class="pri" data-sg="new">Nuova saga</button><button data-sg="detect">Rileva saghe</button><small>${ss.length} saghe</small></div>${ss.length?`<div class="grid">${ss.map(s=>{const it=sagaItems(s),t=sagaStats(it),rs=it.flatMap(([n,a])=>a.map(x=>x.valutazione)).filter(v=>v!=null),av=rs.length?rs.reduce((p,v)=>p+v,0)/rs.length:null;return `<article class="card" style="--a:#ffb703"><div class="top"><span class="ic"></span><h3>${e(s)}</h3>${rb(av)}</div><div class="row">${it.map(([n,a])=>`<span class="ch">${T[n].i} ${a.filter(x=>doneOf(n,x)).length}/${a.length}</span>`).join("")}</div><div class="pg"><i style="--w:${t.p}%"></i></div><small>${t.p}% completata</small>${nextLine(it)}<div class="act"><button data-sg="open" data-i="${e(s)}">Apri</button></div></article>`}).join("")}</div>`:`<div class="empty">Nessuna saga ancora<br>Usa “Rileva saghe” oppure scrivi il nome nel campo Saga delle schede.</div>`}`}
function detect(){const g={};
names.forEach(n=>D[n].forEach(x=>{if(x.saga)return;const t=String(x[T[n].t]),l=t.toLowerCase(),al=SA.find(([,k])=>k.some(w=>l.includes(w))),p=t.split(/\s*[:\-–]\s+|\s+pt\.?\s*\d|\s+vol\.?\s*\d+$|\s+\d+$/i)[0].trim(),key=al?al[0]:p,lk=key.toLowerCase();
if(!al&&(p.length<4||lk=="da finire"||lk=="the"))return;(g[lk]=g[lk]||{name:key,m:[]}).m.push([n,x])}));
const gs=Object.values(g).filter(a=>a.m.length>1).sort((a,b)=>b.m.length-a.m.length);
if(!gs.length){toast("Nessuna nuova saga trovata");return}
$("#dlg").innerHTML=`<h2>Saghe trovate</h2><p><small>Togli la spunta a quelle che non ti convincono.</small></p><div style="max-height:50vh;overflow:auto">${gs.map((a,i)=>`<label class="cb"><input type="checkbox" data-gi="${i}" checked> <b>${e(a.name)}</b> <small>${names.map(n=>{const c=a.m.filter(r=>r[0]==n).length;return c?T[n].i+" "+c:""}).filter(Boolean).join(" · ")}</small></label>`).join("")}</div><div class="act" style="margin-top:14px"><button id="sv" class="pri">Applica</button><button id="cx">Annulla</button></div>`;
$("#cx").onclick=()=>$("#dlg").close();
$("#sv").onclick=async()=>{let c=0;for(const i of [...document.querySelectorAll("#dlg [data-gi]:checked")].map(x=>+x.dataset.gi)){for(const[n,x]of gs[i].m){x.saga=gs[i].name;await dbPut(n,x);c++}}$("#dlg").close();render();toast(c+" elementi assegnati alle saghe")};
$("#dlg").showModal()}
async function sact(b){const d=b.dataset;
if(d.sg=="open"){st.sg=d.i;st.sgLim=24;syncHash();render()}
else if(d.sg=="back"){st.sg=null;st.sgLim=24;syncHash();render()}
else if(d.sg=="more"){st.sgLim=9999;render()}
else if(d.sg=="detect")detect();else if(d.sg=="order")order();else if(d.sg=="add")addToSaga("film");else if(d.sg=="new")pform("Nuova saga","",v=>{st.sg=v;st.ns=v;syncHash();render();addToSaga("film")});
else if(d.sg=="ren")pform("Rinomina saga",st.sg,async v=>{for(const n of names)for(const x of D[n])if(x.saga==st.sg){x.saga=v;await dbPut(n,x)}st.sg=v;syncHash();render();toast("Saga rinominata")});
else if(d.sg=="del"){if(sure(b,"Sciogli saga")){for(const n of names)for(const x of D[n])if(x.saga==st.sg){x.saga=null;await dbPut(n,x)}st.sg=null;syncHash();render();toast("Saga sciolta: gli elementi restano nelle collezioni")}}}
const nextLine=it=>{const m=missingOf(it);return m.length?`<small>Ti manca: ${e(m[0][1][T[m[0][0]].t])}</small>`:`<small>Saga completa</small>`};
function sagaTimelineItems(sg,mode){
  const it=sagaItems(sg);
  const all=it.flatMap(([n,a])=>a.map(x=>[n,x]));
  const cfg=getCfg(),custom=(cfg.saga_orders&&cfg.saga_orders[sg])||[];
  if(mode=="year"){
    return all.slice().sort((a,b)=>{
      const ya=+a[1].anno||9999,yb=+b[1].anno||9999;
      return ya-yb||a[1].id-b[1].id;
    });
  }
  if(custom.length){
    const idxMap=new Map(custom.map((k,i)=>[k,i]));
    return all.slice().sort((a,b)=>{
      const ka=a[0]+":"+a[1].id,kb=b[0]+":"+b[1].id;
      const ia=idxMap.has(ka)?idxMap.get(ka):1e6+a[1].id;
      const ib=idxMap.has(kb)?idxMap.get(kb):1e6+b[1].id;
      return ia-ib;
    });
  }
  return all.slice().sort((a,b)=>a[1].id-b[1].id);
}
function renderSagaOrderList(sg,mode){
  const list=sagaTimelineItems(sg,mode);
  const nx=list.findIndex(([n,x])=>!doneOf(n,x));
  return list.map(([n,x],i)=>{
    const key=n+":"+x.id;
    const dur=durOf(n,x)?(n=="serie_tv"&&!epExact(x)?"≈ ":"")+fhm(durOf(n,x)):n=="libri"&&x.pagine?x.pagine+" pag.":n=="lego"&&x.pezzi?x.pezzi+" pz":"";
    return `<div class="br sg-item" draggable="true" data-sgk="${key}" style="grid-template-columns:22px 26px 1fr auto;padding:7px 10px;border:1px solid var(--line);border-radius:12px;margin:6px 0;background:var(--card)${i==nx?";font-weight:800;border-color:var(--acc)":""}">
        <span style="color:var(--mut);cursor:grab" title="Trascina per riordinare">⋮⋮</span>
        <b>${i+1}</b>
        <span>${doneOf(n,x)?"✓":i==nx?"→":"○"} ${T[n].i} ${e(x[T[n].t])}${x.anno?` <small>(${x.anno})</small>`:""}</span>
        <small>${dur}</small>
      </div>`;
  }).join("");
}
function saveSagaCustomOrder(sg){
  const keys=[...document.querySelectorAll("#sg-ord-list [data-sgk]")].map(el=>el.dataset.sgk);
  const cfg=getCfg(),orders={...(cfg.saga_orders||{}),[sg]:keys};
  setCfg({saga_orders:orders});
}
function sagaInfo(it){const w=watchList(it),m=missingOf(it),tot=w.reduce((s,[n,x])=>s+durOf(n,x),0),rem=w.reduce((s,[n,x])=>s+remOf(n,x),0),unk=w.filter(([n,x])=>!durOf(n,x)).length,est=w.some(([n,x])=>n=="serie_tv"&&!epExact(x))?"≈ ":"";
const allCount=it.reduce((s,[,a])=>s+a.length,0);
return `<div class="pn" style="margin:14px 0;display:flex;flex-direction:column;gap:8px"><div>${w.length?`Per vedere tutto: <b>${est}${fhm(tot)}</b> · ancora da vedere: <b>${est}${fhm(rem)}</b>${unk?` <small>(${unk} senza durata)</small>`:""}`:"Nessun film o serie in questa saga"}</div><div>${m.length?`Ti manca: <b>${e(m[0][1][T[m[0][0]].t])}</b> ${T[m[0][0]].i}${m.length>1?` <small>+ altri ${m.length-1}</small>`:""}`:"Hai completato tutta la saga!"}</div>${allCount?`<div><button data-sg="order">Timeline & Ordine di visione</button></div>`:""}</div>`}
function order(){
  const sg=st.sg;
  $("#dlg").innerHTML=`<h2>Timeline & Ordine di visione</h2>
    <div class="row" style="margin-bottom:10px;align-items:center">
      <button type="button" id="sg-sort-yr" class="pri">Ordina per anno di uscita</button>
      <button type="button" id="sg-sort-def">↺ Ripristina ordine inserimento</button>
    </div>
    <p style="margin:0 0 8px"><small>Puoi trascinare gli elementi (⋮⋮) per impostare un ordine cronologico personalizzato della storia.</small></p>
    <div id="sg-ord-list" style="max-height:48vh;overflow:auto;padding-right:4px">${renderSagaOrderList(sg,"custom")}</div>
    <div class="act" style="margin-top:14px"><button id="cx">Chiudi</button></div>`;
  const box=$("#sg-ord-list");
  let dragEl=null;
  box.addEventListener("dragstart",ev=>{
    const item=ev.target.closest(".sg-item");
    if(!item)return;
    dragEl=item;
    item.classList.add("dragging");
    ev.dataTransfer.effectAllowed="move";
  });
  box.addEventListener("dragover",ev=>{
    ev.preventDefault();
    const target=ev.target.closest(".sg-item");
    if(!target||target===dragEl)return;
    box.querySelectorAll(".drag-target").forEach(el=>el.classList.remove("drag-target"));
    target.classList.add("drag-target");
    const rect=target.getBoundingClientRect();
    const after=(ev.clientY-rect.top)>(rect.height/2);
    box.insertBefore(dragEl,after?target.nextSibling:target);
  });
  box.addEventListener("dragend",()=>{
    if(dragEl)dragEl.classList.remove("dragging");
    box.querySelectorAll(".drag-target").forEach(el=>el.classList.remove("drag-target"));
    dragEl=null;
    box.querySelectorAll(".sg-item b").forEach((b,idx)=>b.textContent=idx+1);
    saveSagaCustomOrder(sg);
    toast("Ordine personalizzato salvato ✓");
  });
  $("#sg-sort-yr").onclick=()=>{
    box.innerHTML=renderSagaOrderList(sg,"year");
    saveSagaCustomOrder(sg);
    toast("Ordinato per anno di uscita ✓");
  };
  $("#sg-sort-def").onclick=()=>{
    const cfg=getCfg(),orders={...(cfg.saga_orders||{})};
    delete orders[sg];
    setCfg({saga_orders:orders});
    box.innerHTML=renderSagaOrderList(sg,"default");
    toast("Ordine di inserimento ripristinato");
  };
  $("#cx").onclick=()=>$("#dlg").close();
  $("#dlg").showModal();
}
function addToSaga(n){
$("#dlg").innerHTML=`<h2>Aggiungi a “${e(st.sg)}”</h2><div class="row" style="margin:10px 0">${names.map(k=>`<button data-as="${k}"${k==n?' class="pri"':""}>${T[k].i} ${T[k].n}</button>`).join("")}</div><input id="aq" placeholder="Cerca tra i tuoi ${T[n].n}…" style="width:100%"><div id="al" style="max-height:38vh;overflow:auto;margin:10px 0"></div><div class="act"><button id="av" class="pri">Aggiungi selezionati</button><button id="an">Crea nuovo</button><button id="cx">Chiudi</button></div>`;
const draw=()=>{const q=$("#aq").value.toLowerCase();$("#al").innerHTML=D[n].filter(x=>x.saga!=st.sg&&String(x[T[n].t]).toLowerCase().includes(q)).sort((x,y)=>String(x[T[n].t]).localeCompare(y[T[n].t],"it",{numeric:true})).slice(0,60).map(x=>`<label style="display:flex;gap:10px;align-items:center;margin:6px 0;font-weight:400;font-size:.95rem"><input type="checkbox" value="${x.id}"> ${e(x[T[n].t])}${x.saga?` <small>(ora in: ${e(x.saga)})</small>`:""}</label>`).join("")||"<small>Nessun elemento disponibile</small>"};
draw();$("#aq").oninput=draw;
$("#dlg").querySelectorAll("[data-as]").forEach(b=>b.onclick=()=>addToSaga(b.dataset.as));
$("#av").onclick=async()=>{const ids=[...document.querySelectorAll("#al input:checked")].map(i=>+i.value);for(const id of ids){const x=D[n].find(y=>y.id==id);x.saga=st.sg;await dbPut(n,x)}$("#dlg").close();render();toast(ids.length+" elementi aggiunti alla saga")};
$("#an").onclick=()=>{$("#dlg").close();openForm(n,null,{saga:st.sg})};
$("#cx").onclick=()=>$("#dlg").close();
if(!$("#dlg").open)$("#dlg").showModal()}
