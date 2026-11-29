const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dayNum=s=>Math.round(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5);
function bookLogEntry(x,page,date){
const prev=+x.pagina_corrente||0,tot=+x.pagine>0?+x.pagine:Infinity;
const p=Math.max(0,Math.min(Math.round(+page)||0,tot)),delta=p-prev;
x.pagina_corrente=p;
if(delta>0){
if(!Array.isArray(x.letture))x.letture=[];
const h=x.letture.find(l=>l.d===date);
if(h)h.p+=delta;else x.letture.push({d:date,p:delta});
x.letture.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
if(x.stato_da_leggere||!x.stato_lettura||(x.stato_lettura==="pausa"&&delta>0)){x.stato_da_leggere=false;x.stato_lettura="in_lettura"}
if(!x.data_inizio&&p>0)x.data_inizio=date;
return{delta,finished:isFinite(tot)&&p>=tot}}
function bookFinish(x,date){
x.stato_da_leggere=false;x.stato_lettura="finito";
if(+x.pagine>0)x.pagina_corrente=+x.pagine;
if(!x.data_inizio)x.data_inizio=(Array.isArray(x.letture)&&x.letture[0]&&x.letture[0].d)||date;
if(!x.data_fine)x.data_fine=date;
if(x.data_inizio&&x.data_fine&&x.giorni_lettura==null)x.giorni_lettura=Math.max(1,dayNum(x.data_fine)-dayNum(x.data_inizio)+1)}
function bookLogDlg(id){
const x=D.libri.find(y=>y.id==id);if(!x)return;
const cur=+x.pagina_corrente||0,tot=+x.pagine>0?+x.pagine:0;
$("#dlg").innerHTML=`<h2>Registra lettura</h2><p style="margin:0 0 12px"><b>${e(x.titolo)}</b><br><small>${x.autore?e(x.autore)+" · ":""}${tot?"pagina "+cur+" di "+tot:"pagina "+cur}</small></p><label>Pagina raggiunta<input id="bl-p" type="number" min="0"${tot?` max="${tot}"`:""} step="1" value="${cur}"></label><label>Data<input id="bl-d" type="date" value="${todayStr()}"></label><label class="cb"><input id="bl-f" type="checkbox"> Ho finito il libro</label><div class="act" style="margin-top:14px"><button id="bl-ok" class="pri">Salva</button><button id="cx">Annulla</button></div>`;
$("#cx").onclick=()=>$("#dlg").close();
$("#bl-p").oninput=()=>{if(tot&&+$("#bl-p").value>=tot)$("#bl-f").checked=true};
$("#bl-ok").onclick=async()=>{
const raw=$("#bl-p").value.trim(),date=$("#bl-d").value||todayStr();
if(raw===""||!isFinite(+raw)||+raw<0){toast("Inserisci una pagina valida");return}
const before=JSON.stringify(x),r=bookLogEntry(x,+raw,date),fin=$("#bl-f").checked||r.finished;
if(fin&&tot)bookLogEntry(x,tot,date);
if(fin)bookFinish(x,date);
await dbPut("libri",x);$("#dlg").close();render();
toastUndo(fin?"Libro finito: segnato come letto":r.delta>0?"Registrate "+r.delta+" pagine":"Pagina aggiornata",async()=>{Object.keys(x).forEach(k=>delete x[k]);Object.assign(x,JSON.parse(before));await dbPut("libri",x);render()})};
$("#dlg").showModal();
setTimeout(()=>{const i=$("#bl-p");if(i){i.focus();i.select()}},50)}
function readingStats(books,today){
const fin=books.filter(x=>doneOf("libri",x));
const yy=s=>String(s||"").slice(0,4),ym=s=>String(s||"").slice(0,7),dateOf=x=>x.data_fine||x.data_inizio||null;
const years={};fin.forEach(x=>{const y=yy(dateOf(x))||"senza data",o=years[y]=years[y]||{n:0,p:0};o.n++;o.p+=+x.pagine||0});
const logs=books.flatMap(x=>(Array.isArray(x.letture)?x.letture:[]).map(l=>({d:String(l.d),p:+l.p||0})));
const byDay={},months={};logs.forEach(l=>{byDay[l.d]=(byDay[l.d]||0)+l.p;months[ym(l.d)]=(months[ym(l.d)]||0)+l.p});
const days=Object.keys(byDay).sort(),set=new Set(days.map(dayNum));
let best=0,run=0,prev=null;days.map(dayNum).forEach(n=>{run=prev!=null&&n===prev+1?run+1:1;if(run>best)best=run;prev=n});
const t=dayNum(today);let cur=0,n=set.has(t)?t:set.has(t-1)?t-1:null;while(n!=null&&set.has(n)){cur++;n--}
const span=x=>{const g=+x.giorni_lettura;if(g>0)return g;return x.data_inizio&&x.data_fine?Math.max(1,dayNum(x.data_fine)-dayNum(x.data_inizio)+1):null};
const timed=fin.map(x=>({p:+x.pagine||0,g:span(x)})).filter(o=>o.g&&o.p>0);
const timedDays=timed.reduce((s,o)=>s+o.g,0),timedPages=timed.reduce((s,o)=>s+o.p,0);
const logPages=logs.reduce((s,l)=>s+l.p,0);
const pace=timedDays?timedPages/timedDays:days.length?logPages/days.length:null;
const authors={};fin.forEach(x=>{const a=String(x.autore||"").trim();if(a)authors[a]=(authors[a]||0)+1});
const rated=fin.filter(x=>x.valutazione!=null&&isFinite(+x.valutazione));
const longest=fin.slice().sort((a,b)=>(+b.pagine||0)-(+a.pagine||0))[0]||null;
const thisYear=fin.filter(x=>yy(dateOf(x))===yy(today));
return{finished:fin.length,thisYear:thisYear.length,pagesTotal:books.reduce((s,x)=>s+pagesRead(x),0),years,months,streak:{cur,best},pace,paceFromBooks:!!timedDays,loggedDays:days.length,
authors:Object.entries(authors).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"it")).slice(0,5),
avgDays:timed.length?Math.round(timedDays/timed.length):null,avgRating:rated.length?rated.reduce((s,x)=>s+(+x.valutazione),0)/rated.length:null,
longest:longest&&+longest.pagine>0?{t:longest.titolo,p:+longest.pagine}:null}}
function readingSection(){
if(!D.libri.length)return"";
const today=todayStr(),s=readingStats(D.libri,today);
const kpi=(v,l)=>`<div><b>${v}</b><small>${l}</small></div>`;
const row=(l,pct,txt)=>`<div class="br" style="grid-template-columns:90px 1fr 150px"><b style="text-align:left">${e(l)}</b><i style="--w:${Math.max(4,pct)}%"></i><small>${e(txt)}</small></div>`;
const ys=Object.entries(s.years).sort((a,b)=>b[0].localeCompare(a[0])),ym=Math.max(1,...ys.map(a=>a[1].n));
const yearRows=ys.map(([y,o])=>row(y,o.n/ym*100,o.n+(o.n==1?" libro":" libri")+" · "+o.p.toLocaleString("it-IT")+" pag.")).join("");
const ms=[];const d0=new Date();for(let i=11;i>=0;i--){const d=new Date(d0.getFullYear(),d0.getMonth()-i,1),k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");ms.push([k,d.toLocaleDateString("it-IT",{month:"short",year:"2-digit"})])}
const mm=Math.max(1,...ms.map(([k])=>s.months[k]||0));
const monthRows=s.loggedDays?ms.map(([k,l])=>row(l,(s.months[k]||0)/mm*100,(s.months[k]||0)?(s.months[k]).toLocaleString("it-IT")+" pag.":"nessuna")).join(""):"";
const notes=[];
if(s.longest)notes.push("Il libro più lungo è "+s.longest.t+": "+s.longest.p.toLocaleString("it-IT")+" pagine.");
if(s.avgDays)notes.push("In media impieghi "+s.avgDays+(s.avgDays==1?" giorno":" giorni")+" per finire un libro.");
if(s.avgRating!=null)notes.push("Voto medio dei libri finiti: "+s.avgRating.toFixed(1)+".");
if(s.authors.length)notes.push("Autore più letto: "+s.authors[0][0]+" ("+s.authors[0][1]+(s.authors[0][1]==1?" libro":" libri")+").");
const body=`<div class="pn"><div class="ult-stat">${kpi(s.finished,"libri finiti")}${kpi(s.thisYear,"finiti quest'anno")}${kpi(s.pagesTotal.toLocaleString("it-IT"),"pagine lette")}${kpi(s.pace?Math.round(s.pace)+" al giorno":"–","ritmo medio")}</div>${s.loggedDays?`<div class="ult-stat" style="margin-top:8px">${kpi(s.streak.cur,"giorni di fila ora")}${kpi(s.streak.best,"record di giorni di fila")}${kpi(s.loggedDays,"giorni con letture registrate")}</div>`:""}${notes.length?`<ul style="margin:10px 0 0 18px">${notes.map(t=>`<li>${e(t)}</li>`).join("")}</ul>`:""}</div>${yearRows?`<div class="pn" style="margin-top:12px"><h4>Libri per anno</h4>${yearRows}${s.years["senza data"]?"<small>I libri senza data finiscono in “senza data”: aggiungi la data di fine per collocarli.</small>":""}</div>`:""}${monthRows?`<div class="pn" style="margin-top:12px"><h4>Pagine per mese</h4>${monthRows}</div>`:""}${s.authors.length?`<div class="pn" style="margin-top:12px"><h4>Autori più letti</h4>${s.authors.map(([a,c])=>row(a.length>14?a.slice(0,13)+"…":a,c/s.authors[0][1]*100,c+(c==1?" libro":" libri"))).join("")}</div>`:""}<p><small>${s.loggedDays?"":"Registra le tue letture con il pulsante “Registra lettura” per vedere ritmo, pagine per mese e giorni di fila. "}${s.paceFromBooks?"Il ritmo medio si basa sui libri con data di inizio e fine.":""}</small></p>`;
return acc("Statistiche di lettura",body)}
