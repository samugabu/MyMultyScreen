const HOF_CRIT=[["carisma","Carisma"],["scrittura","Scrittura"],["evoluzione","Evoluzione"],["impatto","Impatto emotivo"],["affetto","Affetto personale"]];
const HOF_CATS=["serie_tv","film","animazione","libri"];
const hofId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hofGet=()=>{const a=getCfg().hof_chars;return Array.isArray(a)?a.filter(c=>c&&c.id&&c.nome).map(c=>({...c,v:{...(c.v||{})}})):[]};
const hofVal=(c,k)=>+c.v[k]||0;
const hofAvg=c=>HOF_CRIT.reduce((t,[k])=>t+hofVal(c,k),0)/HOF_CRIT.length;
const hofWork=s=>{if(!s)return null;const q=String(s).split(":"),n=q[0],x=HOF_CATS.includes(n)?D[n].find(y=>String(y.id)===q[1]):null;return x?{n,x}:null};
function hofDlg(id){
  const c=hofGet().find(x=>x.id===id)||{nome:"",opera:"",v:{}};
  const groups=HOF_CATS.map(n=>`<optgroup label="${e(T[n].n)}">${D[n].slice().sort((a,b)=>String(a[T[n].t]||"").localeCompare(String(b[T[n].t]||""),"it")).map(x=>`<option value="${n}:${x.id}"${c.opera===n+":"+x.id?" selected":""}>${e(x[T[n].t])}</option>`).join("")}</optgroup>`).join("");
  $("#dlg").innerHTML=`<h2>${id?"Modifica personaggio":"Nuovo personaggio"}</h2>
    <label>Nome<input id="hfn" type="text" value="${e(c.nome)}" autocomplete="off"></label>
    <label>Opera (facoltativa)<select id="hfo"><option value="">Nessuna</option>${groups}</select></label>
    ${HOF_CRIT.map(([k,l])=>{const v=hofVal(c,k)||5;return `<label>${l}: <b id="hfv-${k}">${v}</b> / 10<input type="range" class="hfr" name="${k}" id="hfr-${k}" min="1" max="10" step="1" value="${v}"></label>`}).join("")}
    <div class="act" style="margin-top:14px"><button id="hfs" class="pri">Salva</button><button id="cx">Annulla</button></div>`;
  document.querySelectorAll("#dlg .hfr").forEach(r=>{r.oninput=()=>{$("#hfv-"+r.name).textContent=r.value}});
  $("#hfn").onkeydown=ev=>{if(ev.key=="Enter"){ev.preventDefault();$("#hfs").click()}};
  $("#cx").onclick=()=>$("#dlg").close();
  $("#hfs").onclick=()=>{
    const nome=$("#hfn").value.trim();
    if(!nome){toast("Inserisci il nome del personaggio");$("#hfn").focus();return}
    const v={};HOF_CRIT.forEach(([k])=>{v[k]=+$("#hfr-"+k).value});
    const rec={id:c.id||hofId(),nome,opera:$("#hfo").value,v};
    const L=hofGet(),ix=L.findIndex(x=>x.id===rec.id);
    if(ix>=0)L[ix]=rec;else L.push(rec);
    setCfg({hof_chars:L});$("#dlg").close();render();toast(id?"Personaggio aggiornato":"Personaggio aggiunto")
  };
  $("#dlg").showModal();
  setTimeout(()=>$("#hfn").focus(),0)
}
function hofAct(b){
  const k=b.dataset.hof,id=b.dataset.hid;
  if(k=="new")return hofDlg();
  if(k=="edit")return hofDlg(id);
  if(k=="del"){
    if(!sure(b,"Elimina"))return;
    const old=hofGet();
    setCfg({hof_chars:old.filter(x=>x.id!==id)});render();
    toastUndo("Personaggio eliminato",async()=>{setCfg({hof_chars:old});render()})
  }
}
function charactersHallOfFameSection(){
  const L=hofGet().map(c=>({...c,m:hofAvg(c)}));
  const byName=(a,b)=>a.nome.localeCompare(b.nome,"it");
  const gen=L.slice().sort((a,b)=>b.m-a.m||byName(a,b));
  const workChip=c=>{const w=hofWork(c.opera);return w?`<div class="row" style="margin-top:4px"><button type="button" class="wl-cat" style="--wc:${T[w.n].c};font-size:.75rem;padding:1px 8px" data-detopen="${w.n}:${w.x.id}">${T[w.n].i} ${e(w.x[T[w.n].t])}</button></div>`:""};
  const genRows=gen.map((c,i)=>`<div class="br" style="grid-template-columns:24px 1fr auto;align-items:start;margin:12px 0">
      <b>${i+1}</b>
      <div>
        <span class="bd bg" style="font-size:.82rem">${e(c.nome)}</span>
        ${workChip(c)}
        <small style="display:block;margin-top:5px">${HOF_CRIT.map(([k,l])=>e(l)+" "+hofVal(c,k)).join(" · ")}</small>
        <div class="row" style="margin-top:6px"><button type="button" data-hof="edit" data-hid="${c.id}">Modifica</button><button type="button" class="dg" data-hof="del" data-hid="${c.id}">Elimina</button></div>
      </div>
      <b>${c.m.toFixed(1)}</b>
    </div>`).join("");
  const critRows=k=>L.slice().sort((a,b)=>hofVal(b,k)-hofVal(a,k)||b.m-a.m||byName(a,b)).slice(0,10).map((c,i)=>`<div class="br" style="grid-template-columns:22px minmax(80px,130px) 1fr 30px"><b style="text-align:left">${i+1}</b><span>${e(c.nome)}</span><i style="--w:${hofVal(c,k)*10}%"></i><b>${hofVal(c,k)}</b></div>`).join("");
  const body=L.length?`<div class="pn"><h4>Classifica generale</h4>${genRows}<small>Media dei ${HOF_CRIT.length} valori, da 1 a 10.</small></div>
    <div class="two" style="margin-top:18px">${HOF_CRIT.map(([k,l])=>`<div class="pn"><h4>${e(l)}</h4>${critRows(k)}</div>`).join("")}</div>`:`<div class="pn"><small>Nessun personaggio inserito. Aggiungine uno e assegna un voto da 1 a 10 a ogni valore.</small></div>`;
  return acc("Hall of Fame dei Personaggi",`<div class="bar"><button class="pri" data-hof="new">Aggiungi personaggio</button><small>${L.length} ${L.length==1?"personaggio":"personaggi"}</small></div>${body}`);
}
