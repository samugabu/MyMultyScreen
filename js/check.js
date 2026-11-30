const miss=(n,x)=>{const f=[];if(isFilm(n)||n=="serie_tv"){if(!x.genere)f.push("genere");if(!x.piattaforma)f.push("piattaforma");if(isFilm(n)&&!x.durata)f.push("durata");if(n=="serie_tv"&&!x.lunghezza_stagioni)f.push("lunghezza_stagioni");if(!x.da_guardare&&x.valutazione==null)f.push("valutazione")}return f};
const allGenres=()=>[...new Set([...D.film,...D.animazione,...D.serie_tv].flatMap(x=>(x.genere||"").split(",").map(s=>s.trim()).filter(Boolean)))].sort();
let TYS=[],GNS=[];
const serieGaps=x=>{const g=[];if(!epMatch(x))g.push("s");if(!epExact(x))g.push("e");if(!(+x.durata_episodio>0))g.push("d");return g};
const PLACEHOLDER_RE=/^(da finire|tbd|da completare|senza titolo|test|prova|placeholder|\?+)$/i;
function scan(){const dup=[],sim=[],ph=[],ty=[],mi=[],gn=[];
names.forEach(n=>{
  const m={},items=[];
  D[n].forEach(x=>{
    const t=x[T[n].t];if(!t)return;
    const raw=String(t).trim();
    if(PLACEHOLDER_RE.test(raw))ph.push({n,x});
    (m[nk(t)]=m[nk(t)]||[]).push(x);
    const f=fixT(t);if(f!=raw)ty.push({n,x,f});
    items.push({x,key:nk(t),toks:tok(t)});
  });
  Object.values(m).filter(a=>a.length>1).forEach(a=>dup.push({n,a}));
  const seenPairs=new Set();
  for(let i=0;i<items.length;i++){
    for(let j=i+1;j<items.length;j++){
      const A=items[i],B=items[j];
      if(A.key===B.key)continue;
      if(PLACEHOLDER_RE.test(String(A.x[T[n].t]).trim())||PLACEHOLDER_RE.test(String(B.x[T[n].t]).trim()))continue;
      const score=jac(A.toks,B.toks);
      if(score>=0.65){
        const pk=[A.x.id,B.x.id].sort((a,b)=>a-b).join("-");
        if(!seenPairs.has(pk)){seenPairs.add(pk);sim.push({n,a:A.x,b:B.x,score})}
      }
    }
  }
});
sim.sort((a,b)=>b.score-a.score);
["film","animazione","serie_tv"].forEach(n=>D[n].forEach(x=>{if(miss(n,x).length)mi.push([n,x]);if(x.genere){const ng=normGenre(x.genere);if(ng&&ng!==x.genere.trim())gn.push({n,x,f:ng})}}));
mi.sort((a,b)=>(b[1].da_guardare?1:0)-(a[1].da_guardare?1:0));
return{dup,sim,ph,ty,mi,gn}}
function controlla(){const s=scan(),cnt={};s.mi.forEach(([n,x])=>miss(n,x).forEach(f=>cnt[f]=(cnt[f]||0)+1));TYS=s.ty;GNS=s.gn;
const lab={genere:"senza genere",piattaforma:"senza piattaforma",durata:"senza durata",valutazione:"senza voto",lunghezza_stagioni:"senza lunghezza"};
const row=(n,x,ex)=>`<div class="br" style="grid-template-columns:1fr auto auto"><span>${T[n].i} ${e(x[T[n].t])} <small>${e(ex)}</small></span><button data-ed="${x.id}" data-t="${n}">Modifica</button><button data-del="${x.id}" data-t="${n}" class="dg">Elimina</button></div>`;
const sg=D.serie_tv.map(x=>[x,serieGaps(x)]).filter(a=>a[1].length),gc={s:0,e:0,d:0};sg.forEach(a=>a[1].forEach(k=>gc[k]++));const fk=st.sfk||"all",rws=sg.filter(a=>fk=="all"||a[1].includes(fk)).sort((a,b)=>b[1].length-a[1].length||String(a[0].titolo).localeCompare(b[0].titolo,"it")),lim=st.sfm?rws.length:40;
const bad=s.dup.length+s.sim.length+s.ph.length+s.ty.length+s.mi.length+sg.length+s.gn.length;
return `<div class="bar"><h2 style="margin:0">Controlla i dati</h2><small>${bad?s.dup.length+" duplicati · "+s.sim.length+" titoli simili · "+s.ph.length+" segnaposto · "+s.ty.length+" refusi · "+s.gn.length+" generi · "+s.mi.length+" incompleti":"Tutto a posto"}</small></div>`+
acc("Duplicati esatti ("+s.dup.length+")",s.dup.length?s.dup.map(g=>`<div class="pn" style="margin-bottom:12px"><h4>${e(g.a[0][T[g.n].t])} <small>×${g.a.length}</small></h4>${g.a.map(x=>row(g.n,x,[x.valutazione!=null?"★ "+x.valutazione:"",x.piattaforma||"",x.da_guardare?"da guardare":""].filter(Boolean).join(" · "))).join("")}</div>`).join(""):"<p>Nessun duplicato esatto</p>")+
acc("Titoli molto simili ("+s.sim.length+")",s.sim.length?s.sim.map(g=>`<div class="pn" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;margin-bottom:6px"><small>Somiglianza: <b>${Math.round(g.score*100)}%</b></small></div>${[g.a,g.b].map(x=>row(g.n,x,[`ID #${x.id}`,x.valutazione!=null?"★ "+x.valutazione:"",x.piattaforma||"",x.da_guardare?"da guardare":""].filter(Boolean).join(" · "))).join("")}</div>`).join(""):"<p>Nessun titolo simile sospetto</p>")+
acc("Voci segnaposto ("+s.ph.length+")",s.ph.length?`<div class="pn"><p style="margin:0 0 8px"><small>Titoli provvisori come “Da Finire” trovati nel database.</small></p>${s.ph.map(({n,x})=>row(n,x,`ID #${x.id}`)).join("")}</div>`:"<p>Nessuna voce segnaposto</p>")+
acc("Refusi nei titoli ("+s.ty.length+")",s.ty.length?`<div class="pn">${s.ty.map((t,i)=>`<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-ty="${i}" checked> ${T[t.n].i} <s>${e(t.x[T[t.n].t])}</s> → <b>${e(t.f)}</b></label>`).join("")}<button class="pri" data-ck="typo" style="margin-top:10px">Correggi selezionati</button></div>`:"<p>Nessun refuso trovato</p>")+
acc("Generi da uniformare ("+s.gn.length+")",s.gn.length?`<div class="pn"><p style="margin:0 0 8px"><small>Uniforma varianti come “dramma” → “drammatico” o “comico” → “commedia” per statistiche più precise.</small></p>${s.gn.slice(0,30).map((t,i)=>`<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-gn="${i}" checked> ${T[t.n].i} ${e(t.x[T[t.n].t])}: <s>${e(t.x.genere)}</s> → <b>${e(t.f)}</b></label>`).join("")}${s.gn.length>30?`<small>… e altri ${s.gn.length-30}</small><br>`:""}<button class="pri" data-ck="genres" style="margin-top:10px">Uniforma tutti (${s.gn.length})</button></div>`:"<p>Generi già uniformi</p>")+
acc("Dati mancanti ("+s.mi.length+" titoli)",s.mi.length?`<div class="pn"><div class="row" style="margin-bottom:12px">${Object.entries(cnt).map(([f,c])=>`<span class="ch">${c} ${lab[f]}</span>`).join("")}</div><button class="pri" data-ck="queue">Completa i dati</button></div>`:"<p>Nessun dato mancante</p>")+
acc("Serie senza stagioni, episodi o durata ("+sg.length+")",sg.length?`<div class="pn"><div class="row" style="margin-bottom:12px">${[["all","Tutte",sg.length],["s","Senza stagioni",gc.s],["e","Episodi per stagione mancanti",gc.e],["d","Senza durata episodio",gc.d]].map(([k,l,n])=>`<button data-ck="sf" data-i="${k}"${fk==k?' class="pri"':""}>${l} · ${n}</button>`).join("")}</div>${rws.slice(0,lim).map(([x,g])=>`<div class="br" style="grid-template-columns:1fr auto"><span>${e(x.titolo)} <small>${g.map(k=>({s:"stagioni",e:"episodi",d:"durata"})[k]).join(" · ")}</small></span><button data-ed="${x.id}" data-t="serie_tv">Modifica</button></div>`).join("")}${rws.length>lim?`<button data-ck="sm" style="margin-top:10px">Mostra tutte (${rws.length})</button>`:""}</div>`:"<p>Tutte le serie hanno stagioni, episodi e durata</p>")+bulkSection()+datesSection()+animSection()}
async function kact(b){const d=b.dataset;
if(d.ck=="mvanim"){await moveItems("film","animazione",[...document.querySelectorAll("[data-mv]:checked")].map(i=>+i.dataset.mv))}else if(d.ck=="sf"){st.sfk=d.i;st.sfm=0;render()}else if(d.ck=="sm"){st.sfm=1;render()}else if(d.ck=="typo"){const ids=[...document.querySelectorAll("[data-ty]:checked")].map(i=>+i.dataset.ty);let c=0;for(const i of ids){const t=TYS[i];t.x[T[t.n].t]=t.f;await dbPut(t.n,t.x);c++}render();toast(c+" titoli corretti ✓")}
else if(d.ck=="genres"){let c=0;for(const t of GNS){t.x.genere=t.f;await dbPut(t.n,t.x);c++}render();toast(c+" generi uniformati ✓")}
else if(d.ck=="queue"){const q=scan().mi.map(([n,x])=>[n,x.id]);if(q.length)queue(q,0);else toast("Nessun dato mancante")}}
const QL={genere:["Genere","text","gnl"],piattaforma:["Piattaforma","text","pls"],durata:["Durata (minuti)","number"],valutazione:["Valutazione (0–10)","number"],lunghezza_stagioni:["Lunghezza (es. 3 stagioni)","text"]};
function queue(q,i){while(i<q.length){const x=D[q[i][0]].find(y=>y.id==q[i][1]);if(x&&miss(q[i][0],x).length)break;i++}
if(i>=q.length){$("#dlg").close();render();toast("Dati completati ✓");return}
const n=q[i][0],x=D[n].find(y=>y.id==q[i][1]),f=miss(n,x);
$("#gnl").innerHTML=allGenres().map(g=>`<option value="${e(g)}">`).join("");
$("#dlg").innerHTML=`<h2>Completa i dati</h2><small>${i+1} di ${q.length}${x.da_guardare?" · da guardare":""}</small><h3>${T[n].i} ${e(x[T[n].t])}</h3>${f.map(k=>`<label>${QL[k][0]}<input name="${k}" type="${QL[k][1]}"${QL[k][2]?` list="${QL[k][2]}"`:""}${k=="valutazione"?' step="0.1" min="0" max="10"':""}></label>`).join("")}<div class="act" style="margin-top:14px"><button id="qs" class="pri">Salva e avanti</button><button id="qk">Salta</button><button id="cx">Chiudi</button></div>`;
$("#cx").onclick=()=>{$("#dlg").close();render()};$("#qk").onclick=()=>queue(q,i+1);
$("#qs").onclick=async()=>{f.forEach(k=>{const v=$("#dlg [name="+k+"]").value.trim();if(v!=="")x[k]=QL[k][1]=="number"?+v:v});await dbPut(n,x);queue(q,i+1)};
if(!$("#dlg").open)$("#dlg").showModal()}
const animCand=()=>D.film.filter(x=>/animat|animazion|cartoon/i.test(x.genere||""));
function animSection(){const c=animCand();if(!c.length)return"";
return acc("Film d’animazione da spostare ("+c.length+")",`<div class="pn"><p style="margin:0 0 10px">Questi film hanno un genere di animazione: puoi spostarli nella sezione Animazione, così le due liste non si mescolano.</p>${c.map(x=>`<label style="display:flex;gap:10px;align-items:center;margin:6px 0"><input type="checkbox" data-mv="${x.id}" checked> ${e(x.titolo)}</label>`).join("")}<button class="pri" data-ck="mvanim" style="margin-top:10px">Sposta in Animazione</button></div>`)}
async function moveItems(a,b,ids){const moved=[];
for(const id of ids){const x=D[a].find(y=>y.id==id);if(!x)continue;const old={...x};await dbDel(a,id);D[a]=D[a].filter(y=>y.id!=id);const y={...x};delete y.id;await dbPut(b,y);D[b].push(y);moved.push([old,y])}
if(!moved.length)return;render();
toastUndo(moved.length+(moved.length==1?" elemento spostato":" elementi spostati"),async()=>{for(const[old,y]of moved){await dbDel(b,y.id);D[b]=D[b].filter(z=>z.id!=y.id);await dbPut(a,old);D[a].push(old)}render()})}
const animBar=()=>`<div class="bar"><button data-mvd="1">Sposta film qui…</button></div>`;
function moveDlg(){const sel=new Set();
$("#dlg").innerHTML=`<h2>Sposta film in Animazione</h2><input id="mq" type="search" placeholder="Cerca tra i film" style="width:100%"><div id="ml" style="max-height:42vh;overflow:auto;margin:10px 0"></div><div class="act"><button id="mgo" class="pri">Sposta selezionati</button><button id="cx">Chiudi</button></div>`;
const draw=()=>{const q=$("#mq").value.toLowerCase();$("#ml").innerHTML=D.film.filter(x=>String(x.titolo).toLowerCase().includes(q)).sort((a,b)=>String(a.titolo).localeCompare(b.titolo,"it")).slice(0,80).map(x=>`<label style="display:flex;gap:10px;align-items:center;margin:6px 0;font-weight:400"><input type="checkbox" value="${x.id}"${sel.has(x.id)?" checked":""}> ${e(x.titolo)}</label>`).join("")||"<small>Nessun film</small>"};
draw();$("#mq").oninput=draw;$("#ml").onchange=ev=>{const i=+ev.target.value;if(ev.target.checked)sel.add(i);else sel.delete(i)};
$("#cx").onclick=()=>$("#dlg").close();
$("#mgo").onclick=async()=>{$("#dlg").close();await moveItems("film","animazione",[...sel])};
if(!$("#dlg").open)$("#dlg").showModal()}
const noViewDate=()=>["film","animazione"].flatMap(n=>D[n].filter(x=>!x.da_guardare&&!x.data_visione).map(x=>[n,x]));
function datesSection(){const m=noViewDate();return acc("Date di visione mancanti ("+m.length+")",m.length?`<div class="pn"><p>${m.length} tra film e animazioni già visti non hanno la data di visione.</p><p><small>Puoi assegnare a ciascuno una data casuale tra il 1 gennaio 2020 e oggi. Le date già inserite e i titoli da guardare non vengono toccati, e puoi annullare.</small></p><button class="pri" data-rnd="1">Assegna date casuali</button></div>`:"<p>Tutti i film e le animazioni visti hanno una data di visione</p>")}
async function randomDates(){
const m=noViewDate();if(!m.length)return;
const a=dayNum("2020-01-01"),b=dayNum(todayStr()),snap=m.map(([n,x])=>[n,x.id,JSON.stringify(x)]);
for(const[n,x]of m){x.data_visione=new Date((a+Math.floor(Math.random()*(b-a+1)))*864e5).toISOString().slice(0,10);await dbPut(n,x)}
render();
toastUndo("Assegnate "+m.length+" date di visione",async()=>{for(const[n,id,sn]of snap){const x=D[n].find(y=>y.id==id);if(!x)continue;Object.keys(x).forEach(k=>delete x[k]);Object.assign(x,JSON.parse(sn));await dbPut(n,x)}render()})}
