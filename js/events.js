let LASTC=null;
const KEYS=[["/","Cerca nella scheda corrente"],["N","Aggiungi un elemento"],["S","Cosa guardo stasera?"],["T","Cambia tema chiaro o scuro"],["B","Protezione dei dati"],["?","Mostra questo elenco"],["C","Apri Codice (appunti)"],["M","Apri o chiudi il menu laterale"],["Esc","Chiudi le finestre ed esci dalla ricerca"]];
function keysDlg(){const tabs=[...document.querySelectorAll("#nav button")].slice(0,10).map((b,i)=>`<span class="ch">${(i+1)%10} ${e(b.dataset.label)}</span>`).join(" ");
$("#dlg").innerHTML=`<h2>Scorciatoie da tastiera</h2><div class="pn">${KEYS.map(([k,t])=>`<div class="st"><span>${e(t)}</span><b style="font-size:1rem"><kbd>${e(k)}</kbd></b></div>`).join("")}<div class="st" style="display:block"><span>Numeri da 1 a 9 e 0: vai alla scheda in quella posizione</span><div class="row" style="margin-top:8px">${tabs}</div></div></div><p><small>Le scorciatoie non funzionano mentre scrivi in un campo o con una finestra aperta.</small></p><p><small>MyMultyScreen versione ${APP_VERSION}</small></p><div class="act" style="margin-top:14px"><button id="cx">Chiudi</button></div>`;
$("#cx").onclick=()=>$("#dlg").close();if(!$("#dlg").open)$("#dlg").showModal()}
document.addEventListener("keydown",ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey)return;const t=ev.target,tag=t&&t.tagName;
if(tag=="INPUT"||tag=="TEXTAREA"||tag=="SELECT"||(t&&t.isContentEditable))return;if($("#dlg").open)return;const k=ev.key;
if(k=="/"){ev.preventDefault();const q=$("#q");q.focus();q.select()}
else if(k=="n"||k=="N"){ev.preventDefault();$("#add").click()}
else if(k=="?"){ev.preventDefault();keysDlg()}
else if(/^[0-9]$/.test(k)){const b=document.querySelectorAll("#nav button")[(+k||10)-1];if(b)b.click()}
else if(k=="c"||k=="C")go("codice");
else if(k=="m"||k=="M")sideToggle();
else if(k=="s"||k=="S"){ev.preventDefault();pick()}
else if(k=="t"||k=="T")$("#th").click();
else if(k=="b"||k=="B")protDlg()});
$("#q").addEventListener("keydown",ev=>{if(ev.key=="Escape"){if(ev.target.value){ev.target.value="";st.q="";st.n=24;render()}else ev.target.blur()}});

const DATA_ACTIONS={
pa:(b)=>pact(b),
titan:(b)=>{const v=b.dataset.titan;if(v==="skip"){pickTitanPair();render()}else if(v==="reset"){if(sure(b,"↺ Azzera punteggi Elo")){setCfg({elo_ratings:{}});pickTitanPair();render();toast("Classifica Elo azzerata")}}else titanVote(+v)},
titanf:(b)=>{st.tf=b.dataset.titanf;pickTitanPair();render()},
blk:(b)=>blkAct(b),
acc:(b)=>accAct(b),
sg:(b)=>sact(b),
ck:(b)=>kact(b),
sv:(b)=>svact(b),
tm:(b)=>tmdbFill(+b.dataset.tm),
bulk:(b)=>bulkAct(b),
bkc:(b)=>bulkPick(b.dataset.bkc),
bk:(b)=>bkact(b),
au:(b)=>autoAct(b),
nt:(b)=>ntact(b),
mvt:(b)=>moveItems(b.dataset.t,b.dataset.mvt,[+b.dataset.i]),
mvd:()=>moveDlg(),
cfg:()=>budgetDlg(),
live:()=>liveRun(),
rec:(b)=>recDlg(b.dataset.t,+b.dataset.rec),
recadd:(b)=>recAdd(+b.dataset.recadd,b),
lg:(b)=>lgact(b),
ol:(b)=>olFill(+b.dataset.ol),
fav:(b)=>fav(+b.dataset.fav,b.dataset.t),
qdone:(b)=>quickDoneDlg(b.dataset.t,+b.dataset.qdone),
qrew:(b)=>quickRewatch(b.dataset.t,+b.dataset.qrew),
vm:(b)=>{st.vm=b.dataset.vm;setCfg({view_mode:st.vm});render()},
pk:()=>pick(),
hof:(b)=>hofAct(b),
ai:(b)=>aiAct(b),
rnd:()=>randomDates(),
go:(b)=>{go(b.dataset.go);document.body.classList.remove("so")},
goq:(b)=>{const q=st.q;go(b.dataset.goq,true);$("#q").value=q;render()},
qclr:()=>{$("#q").value="";st.q="";render()},
ntopen:(b)=>{if($("#dlg").open)$("#dlg").close();const id=+b.dataset.ntopen;$("#q").value="";st.q="";go("codice");st.nt=id;st.npv=false;syncHash();render()},
sgopen:(b)=>{$("#dlg").close();go("saghe");st.sg=b.dataset.sgopen;st.sgLim=24;syncHash();render()},
detopen:(b)=>{const[n,id]=String(b.dataset.detopen||"").split(":");if(n&&id)detailModal(n,+id)},
palt:(b)=>{const[n,id]=String(b.dataset.palt||"").split(":");if(n&&id)posterPickerDlg(n,+id)},
cal:(b)=>{const act=b.dataset.cal,today=new Date().toISOString().slice(0,10);const cur=st.calM||today.slice(0,7);const[y,m]=cur.split("-").map(Number);if(act=="prev"){const d=new Date(y,m-2,1,12,0,0);st.calM=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}else if(act=="next"){const d=new Date(y,m,1,12,0,0);st.calM=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}else if(act=="today"){st.calM=today.slice(0,7);st.calD=today}else if(act=="day"){st.calD=b.dataset.d}render()},
hmd:(b)=>{st.hmd=(st.hmd===b.dataset.hmd?null:b.dataset.hmd);render()},
ed:(b)=>openForm(b.dataset.t||st.tab,+b.dataset.ed),
del:(b)=>del(b),
x:(b)=>menuExportAct(b)
};
const ID_ACTIONS={
kbd:()=>keysDlg(),
"side-t":()=>sideToggle(),
olq:()=>olSearch(),
rbq:()=>rbSearch(),
tmq:()=>tmdbSearch(),
tmu:()=>tmdbFill(+$("#ff [name=tmdb_id]").value),
epadd:()=>$("#eps").insertAdjacentHTML("beforeend",epRow($("#eps").children.length,null)),
epdel:()=>{const c=$("#eps");if(c.children.length>1)c.lastElementChild.remove()},
add:()=>{if(st.tab=="progetti")curP()?tform(null,"todo"):pact({dataset:{pa:"newp"}});else if(st.tab=="codice")ntact({dataset:{nt:"new"}});else openForm(["home","incorso","saghe","controlla","statistiche","account"].includes(st.tab)?"film":st.tab)},
th:()=>{const r=document.documentElement;r.dataset.theme=(r.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"))=="dark"?"light":"dark"}
};
function menuExportAct(b){const x=b.dataset.x;
if(x=="reset"){if(!b.dataset.s){b.dataset.s=1;b.textContent="Clicca ancora per confermare";return}delete b.dataset.s;b.textContent="↺ Ripristina dati originali";replaceAll(typeof SEED=="undefined"?{}:SEED).then(()=>{go(st.tab);toast("Dati originali ripristinati")})}
else if(x=="imp")$("#fi").click();else if(x=="tmdb")tmdbKey();else if(x=="rb")rbKeyDlg();else if(x=="prot")protDlg();else if(x=="ics")icsExport();else if(x=="json")out("mymultyscreen.json",()=>JSON.stringify(packBackup(),null,1));else if(x=="sql")out("mymultyscreen.sql",sql);else out("mymultyscreen.xlsx",xl);
$("#mn").open=false}
document.addEventListener("click",ev=>{
if(!ev.target.closest("#mn")){const mn=$("#mn");if(mn)mn.open=false}
if(ev.target.closest(".logo")){go("home");return}
const b=ev.target.closest("button,[data-go]");
if(b){
  if(b.id&&ID_ACTIONS[b.id]){ID_ACTIONS[b.id](b);return}
  for(const key of Object.keys(DATA_ACTIONS)){if(b.dataset[key]!==undefined){DATA_ACTIONS[key](b);return}}
  return;
}
const detEl=ev.target.closest("[data-detopen]");
if(detEl){const[n,id]=String(detEl.dataset.detopen||"").split(":");if(n&&id)detailModal(n,+id);return}
const c=ev.target.closest(".card[data-det]");
if(c)detailModal(c.dataset.t,+c.dataset.det);
});
$("#main").addEventListener("change",async ev=>{
const t=ev.target;
if(t.dataset.bsel){
  const id=+t.dataset.bsel;
  if(t.checked)BULK_SEL.add(id);else BULK_SEL.delete(id);
  updateBulkBar();
  return;
}
if(t.dataset.bselall){
  document.querySelectorAll("#tbl-body [data-bsel]").forEach(cb=>{
    cb.checked=t.checked;
    const id=+cb.dataset.bsel;
    if(t.checked)BULK_SEL.add(id);else BULK_SEL.delete(id);
  });
  updateBulkBar();
  return;
}
if(t.dataset.qst){
  const n=t.dataset.t,id=+t.dataset.qst,v=t.value,x=D[n].find(y=>y.id==id);
  if(!x)return;
  if(n=="lego"){x.costruito=(v=="costruito");x.da_comprare=(v=="da_comprare")}
  else if(n=="libri"){x.stato_da_leggere=(v=="da_leggere");x.stato_lettura=(v=="da_leggere"?null:v)}
  else if(n=="serie_tv"){x.da_guardare=(v=="da_guardare");x.stato_visione=(v=="da_guardare"?null:v)}
  else{x.da_guardare=(v=="da_guardare")}
  await dbPut(n,x);
  toast("Stato aggiornato ✓");
  return;
}
if(t.dataset.qvt){
  const n=t.dataset.t,id=+t.dataset.qvt,raw=t.value.trim(),x=D[n].find(y=>y.id==id);
  if(!x)return;
  x.valutazione=raw===""?null:Math.max(0,Math.min(10,+raw));
  await dbPut(n,x);
  toast(x.valutazione!=null?`Voto aggiornato: ★ ${x.valutazione}`:"Voto rimosso");
  return;
}
if(t.dataset.wy){st.wy=t.value;render();return}
if(t.dataset.hmy){st.hmy=t.value;st.hmd=null;render();return}
const k=t.dataset.k;if(!k)return;st[k]=k=="s"?+t.value:t.value;st.n=24;render()
});
$("#q").addEventListener("input",ev=>{st.q=ev.target.value;st.n=24;render()});
$("#fi").addEventListener("change",ev=>{if(ev.target.files[0])imp(ev.target.files[0]);ev.target.value=""});

$("#main").addEventListener("dragstart",ev=>{const c=ev.target.closest("[data-tid]");if(c)ev.dataTransfer.setData("text/plain",c.dataset.tid)});
$("#main").addEventListener("dragover",ev=>{const col=ev.target.closest("[data-col]");if(col){ev.preventDefault();col.classList.add("drop-over")}});
$("#main").addEventListener("dragleave",ev=>{const col=ev.target.closest("[data-col]");if(col)col.classList.remove("drop-over")});
$("#main").addEventListener("drop",async ev=>{const c=ev.target.closest("[data-col]");if(!c)return;ev.preventDefault();c.classList.remove("drop-over");const p=curP(),a=p&&p.attivita.find(x=>x.id==ev.dataTransfer.getData("text/plain"));if(a&&a.stato!=c.dataset.col){a.stato=c.dataset.col;await savP(p);render()}});
let touchDrag=null;
$("#main").addEventListener("touchstart",ev=>{const tk=ev.target.closest(".tk");if(!tk||ev.target.closest("button"))return;const t=ev.touches[0];touchDrag={el:tk,tid:tk.dataset.tid,sx:t.clientX,sy:t.clientY,active:false}},{passive:true});
$("#main").addEventListener("touchmove",ev=>{if(!touchDrag)return;const t=ev.touches[0],dx=t.clientX-touchDrag.sx,dy=t.clientY-touchDrag.sy;
if(!touchDrag.active&&Math.hypot(dx,dy)>10){touchDrag.active=true;touchDrag.el.classList.add("dragging")}
if(touchDrag.active){ev.preventDefault();document.querySelectorAll(".col.drop-over").forEach(c=>c.classList.remove("drop-over"));const under=document.elementFromPoint(t.clientX,t.clientY);const col=under&&under.closest("[data-col]");if(col)col.classList.add("drop-over")}},{passive:false});
$("#main").addEventListener("touchend",async ev=>{if(!touchDrag)return;const td=touchDrag;touchDrag=null;td.el.classList.remove("dragging");document.querySelectorAll(".col.drop-over").forEach(c=>c.classList.remove("drop-over"));
if(!td.active)return;const t=ev.changedTouches[0],under=document.elementFromPoint(t.clientX,t.clientY),col=under&&under.closest("[data-col]");
if(col){const p=curP(),a=p&&p.attivita.find(x=>x.id==td.tid);if(a&&a.stato!=col.dataset.col){a.stato=col.dataset.col;await savP(p);render()}}});
