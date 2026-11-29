function card(n,x){const t=T[n];let ic=t.i,bd="",ch="",m=[];
if(n=="serie_tv"||isFilm(n)){ic=gi(x.genere);if(x.copertina)ic=imgIc(x.copertina,ic);ch=(x.genere||"").split(",").filter(Boolean).map(g=>`<span class="ch">${e(g.trim())}</span>`).join("");
bd=x.da_guardare?`<span class="bd bp">Da guardare</span>`:n=="serie_tv"&&STS[x.stato_visione]?`<span class="bd ${STS[x.stato_visione][2]}">${STS[x.stato_visione][0]} ${STS[x.stato_visione][1]}${x.stato_visione=="completata"&&x.rewatch>0?" · ×"+x.rewatch:""}</span>`:`<span class="bd bg">${x.rewatch>0?"Rewatch ×"+x.rewatch:"✓ Visto"}</span>`;if(n=="serie_tv"&&x.in_corso)bd+=`<span class="bd bk">In corso</span>`;if(x.da_guardare&&affin(x)!=null)bd+=`<span class="bd bb">Affinità ${affin(x).toFixed(1)}</span>`;
m=isFilm(n)?[["Anno",x.anno],["Dove",x.dove_guardarlo||null],["Durata",x.durata?Math.floor(x.durata/60)+"h "+x.durata%60+"m":null]]:[["Anno",x.anno],["Prossima",x.prossima_data?fd(x.prossima_data)+(x.prossima_info?" ("+x.prossima_info+")":""):null],["Dove",x.dove_guardarlo||null],["Stagioni",x.lunghezza_stagioni],["Episodi",epInfo(x)],["Progresso",progLine(x)],["Tempo",x.tempo_visione],["Periodo",x.data_inizio?fd(x.data_inizio)+" → "+(fd(x.data_fine)||"…"):null],["Stato",x.stato_progresso],["Preferiti",x.personaggi_preferiti?truncTxt(x.personaggi_preferiti):null],["Odiati",x.personaggi_odiati?truncTxt(x.personaggi_odiati):null]]}
else if(n=="lego"){bd=x.costruito?`<span class="bd bg">Costruito</span>`:x.da_comprare?`<span class="bd bk">Da comprare</span>${x.priorita?`<span class="bd bw">${{alta:"Alta",media:"Media",bassa:"Bassa"}[x.priorita]}</span>`:""}`:`<span class="bd bw">Da costruire</span>`;m=[["Pezzi",x.pezzi?x.pezzi+" pezzi":null],["Codice",x.codice_set],["Anno",x.anno],["Prezzo",x.prezzo_eur!=null?"€ "+x.prezzo_eur:null],["Al pezzo",x.prezzo_eur>0&&x.pezzi>0?"€ "+(x.prezzo_eur/x.pezzi).toFixed(3).replace(".",",")+" a pezzo":null],["Costruzione",x.tempo_costruzione>0?fhm(x.tempo_costruzione):null]];if(x.immagine)ic=imgIc(x.immagine,"")}
else{ch=(x.genere||"").split(",").filter(Boolean).map(g=>`<span class="ch">${e(g.trim())}</span>`).join("");bd=x.stato_da_leggere?`<span class="bd bp">Da leggere</span>`:x.stato_lettura=="in_lettura"?`<span class="bd bb">In lettura</span>`:x.stato_lettura=="pausa"?`<span class="bd bw">In pausa</span>`:`<span class="bd bg">✓ Letto</span>`;m=[["Autore",x.autore],["Anno",x.anno],["Pagine",x.pagine?x.pagine+" pagine":null],["Lettura",bkLine(x)],["Periodo",x.data_inizio?fd(x.data_inizio)+" → "+(fd(x.data_fine)||"…"):null],["Giorni",x.giorni_lettura!=null?x.giorni_lettura+" giorni":null]];if(x.copertina)ic=imgIc(x.copertina,"")}
return `<article class="card clickable" data-det="${x.id}" data-t="${n}" style="--a:${t.c}"><div class="top"><span class="ic">${ic}</span><h3>${e(x[t.t])}</h3>${rb(x.valutazione)}<button class="star" data-fav="${x.id}" data-t="${n}" title="Preferito">${x.preferito?"★":"☆"}</button></div><div class="row">${bd}${pb(x.piattaforma)}</div><div class="row">${x.saga?`<span class="ch" style="border-color:#ffb703">${e(x.saga)}</span>`:""}${ch}</div><ul>${m.filter(a=>a[1]!=null&&a[1]!=="").map(a=>`<li><span class="k">${a[0]}</span><span>${e(a[1])}</span></li>`).join("")}</ul>${x.note?`<p class="note">${e(truncTxt(x.note,110))}</p>`:""}<div class="act">${cardBtns(n,x)}<button data-ed="${x.id}" data-t="${n}">Modifica</button><button data-del="${x.id}" data-t="${n}" class="dg">Elimina</button></div></article>`}

const WL_PREFIX_MAP={
  film:"film",movie:"film",
  animazione:"animazione",anime:"animazione",cartone:"animazione",
  serie:"serie_tv","serie tv":"serie_tv",serietv:"serie_tv",tv:"serie_tv",
  libro:"libri",libri:"libri",book:"libri",
  lego:"lego",set:"lego"
};
function resolveCatalogWikilink(raw){
  const s=String(raw||"").trim();
  if(!s)return null;
  if(s.startsWith("@")){
    const q=s.slice(1).trim();
    if(!q)return{type:"at",query:"",found:null};
    const ql=q.toLowerCase();
    for(const n of names){
      const exact=D[n].find(x=>String(x[T[n].t]||"").trim().toLowerCase()===ql||(n=="lego"&&String(x.codice_set||"").trim().toLowerCase()===ql));
      if(exact)return{type:"at",query:q,found:{n,x:exact}};
    }
    for(const n of names){
      const part=D[n].find(x=>String(x[T[n].t]||"").trim().toLowerCase().includes(ql));
      if(part)return{type:"at",query:q,found:{n,x:part}};
    }
    return{type:"at",query:q,found:null};
  }
  const m=s.match(/^([a-zA-ZÀ-ÿ\s]+?)\s*:\s*(.+)$/);
  if(m){
    const pk=m[1].trim().toLowerCase();
    const n=WL_PREFIX_MAP[pk];
    if(n){
      const q=m[2].trim(),ql=q.toLowerCase();
      const exact=D[n].find(x=>String(x[T[n].t]||"").trim().toLowerCase()===ql||(n=="lego"&&String(x.codice_set||"").trim().toLowerCase()===ql));
      const found=exact||D[n].find(x=>String(x[T[n].t]||"").trim().toLowerCase().includes(ql))||null;
      return{type:"cat",cat:n,prefix:m[1].trim(),query:q,found:found?{n,x:found}:null};
    }
  }
  return null;
}
function extractCatalogWikilinks(text){
  const res=[],rx=/\[\[([^\]]+)\]\]/g;let m;
  while((m=rx.exec(String(text||"")))!==null){
    const r=resolveCatalogWikilink(m[1]);
    if(r&&r.found)res.push(r.found);
  }
  return res;
}
function notesCitingItem(n,x){
  return D.note.filter(nt=>extractCatalogWikilinks(nt.testo).some(f=>f.n===n&&f.x.id===x.id));
}

async function posterPickerDlg(n,id){
  const x=D[n]&&D[n].find(y=>y.id==id);
  if(!x||!x.tmdb_id){toast("Collega prima la scheda a TMDB per sfogliare le locandine");return}
  $("#dlg").innerHTML=`<h2>Scegli locandina alternativa</h2><p><small>Cerco locandine disponibili su TMDB per <b>${e(x[T[n].t])}</b>…</small></p><div id="pp-box"></div><div class="act" style="margin-top:14px"><button id="pp-back">← Torna alla scheda</button><button id="cx">Chiudi</button></div>`;
  $("#cx").onclick=()=>$("#dlg").close();
  $("#pp-back").onclick=()=>detailModal(n,id);
  if(!$("#dlg").open)$("#dlg").showModal();
  try{
    const d=await tmGet("/"+tmKind(n)+"/"+x.tmdb_id+"/images",{include_image_language:"it,en,null"});
    const posters=(d.posters||[]).slice(0,24);
    const box=$("#pp-box");
    if(!box)return;
    if(!posters.length){box.innerHTML="<small>Nessuna locandina alternativa trovata su TMDB.</small>";return}
    box.innerHTML=`<div class="poster-grid">${posters.map(p=>`<button type="button" class="poster-opt" data-ppath="${e(p.file_path)}" title="Usa questa locandina (${p.iso_639_1||"orig"})"><img src="https://image.tmdb.org/t/p/w342${e(p.file_path)}" loading="lazy" alt=""></button>`).join("")}</div>`;
    box.querySelectorAll("[data-ppath]").forEach(btn=>btn.onclick=async()=>{
      x.copertina="https://image.tmdb.org/t/p/w342"+btn.dataset.ppath;
      await dbPut(n,x);
      render();
      detailModal(n,id);
      toast("Locandina aggiornata ✓");
    });
  }catch(err){
    const box=$("#pp-box");
    if(box)box.innerHTML=`<small>${e(tmErr(err))}</small>`;
  }
}
function detailModal(n,id){
  const x=D[n]&&D[n].find(y=>y.id==id);if(!x)return;
  const t=T[n],covUrl=n=="lego"?x.immagine:x.copertina;
  const bigCovUrl=covUrl?String(covUrl).replace("/w154/","/w342/").replace("-M.jpg","-L.jpg"):null;
  const fbIcon=n=="lego"?"":n=="libri"?"":gi(x.genere);
  const covHtml=bigCovUrl?`<img class="det-cov" src="${e(bigCovUrl)}" alt="" data-fb="${e(`<div class='det-ic' style='--a:${t.c}'>${fbIcon}</div>`)}">`:`<div class="det-ic" style="--a:${t.c}">${fbIcon}</div>`;
  let bd="",ch="",rows=[];
  if(n=="serie_tv"||isFilm(n)){
    ch=(x.genere||"").split(",").filter(Boolean).map(g=>`<span class="ch">${gi(g)} ${e(g.trim())}</span>`).join("");
    bd=x.da_guardare?`<span class="bd bp">Da guardare</span>`:n=="serie_tv"&&STS[x.stato_visione]?`<span class="bd ${STS[x.stato_visione][2]}">${STS[x.stato_visione][0]} ${STS[x.stato_visione][1]}${x.stato_visione=="completata"&&x.rewatch>0?" · ×"+x.rewatch:""}</span>`:`<span class="bd bg">${x.rewatch>0?"Rewatch ×"+x.rewatch:"✓ Visto"}</span>`;
    if(n=="serie_tv"&&x.in_corso)bd+=`<span class="bd bk">In corso</span>`;
    rows=isFilm(n)?[
      ["Anno di uscita",x.anno],["Durata",x.durata?fhm(x.durata)+" ("+x.durata+" min)":null],
      ["Data di visione",fd(x.data_visione)],["Dove guardarlo",x.dove_guardarlo],["Rewatch",x.rewatch>0?x.rewatch+" volte":null]
    ]:[
      ["Anno di uscita",x.anno],["Lunghezza",x.lunghezza_stagioni],["Episodi",epInfo(x)],
      ["Durata episodio",x.durata_episodio?x.durata_episodio+" min":null],["Avanzamento",progLine(x)||x.stato_progresso],
      ["Tempo impiegato",x.tempo_visione],["Periodo",x.data_inizio?fd(x.data_inizio)+" → "+(fd(x.data_fine)||"in corso"):null],
      ["Prossima puntata",x.prossima_data?fd(x.prossima_data)+(x.prossima_info?" ("+x.prossima_info+")":""):null],
      ["Dove guardarlo",x.dove_guardarlo],["Rewatch",x.rewatch>0?x.rewatch+" volte":null]
    ];
  }else if(n=="lego"){
    bd=x.costruito?`<span class="bd bg">Costruito</span>`:x.da_comprare?`<span class="bd bk">Da comprare</span>`:"<span class='bd bw'>Da costruire</span>";
    rows=[["Codice set",x.codice_set],["Anno",x.anno],["Pezzi",x.pezzi?x.pezzi.toLocaleString("it-IT")+" pezzi":null],["Prezzo",x.prezzo_eur!=null?"€ "+fmtE(x.prezzo_eur):null],["Tempo costruzione",x.tempo_costruzione?fhm(x.tempo_costruzione):null]];
  }else{
    bd=x.stato_da_leggere?`<span class="bd bp">Da leggere</span>`:x.stato_lettura=="in_lettura"?`<span class="bd bb">In lettura</span>`:x.stato_lettura=="pausa"?`<span class="bd bw">In pausa</span>`:`<span class="bd bg">✓ Letto</span>`;
    rows=[["Autore",x.autore],["Anno",x.anno],["Pagine",x.pagine?x.pagine+" pagine":null],["Avanzamento",bkLine(x)],["Periodo",x.data_inizio?fd(x.data_inizio)+" → "+(fd(x.data_fine)||"in corso"):null],["Giorni di lettura",x.giorni_lettura!=null?x.giorni_lettura+" giorni":null]];
  }
  const favChars=splitChars(x.personaggi_preferiti),hateChars=splitChars(x.personaggi_odiati);
  const charsHtml=(favChars.length||hateChars.length)?`<div class="pn" style="margin:12px 0;padding:14px">${favChars.length?`<div style="margin-bottom:${hateChars.length?10:0}px"><small style="font-weight:800;color:var(--mut)">PERSONAGGI PREFERITI (${favChars.length})</small><div class="det-chars">${favChars.map(c=>`<span class="bd bg">${e(c)}</span>`).join("")}</div></div>`:""}${hateChars.length?`<div><small style="font-weight:800;color:var(--mut)">PERSONAGGI ODIATI (${hateChars.length})</small><div class="det-chars">${hateChars.map(c=>`<span class="bd bk">${e(c)}</span>`).join("")}</div></div>`:""}</div>`:"";
  const sagaBtn=x.saga?`<button data-sgopen="${e(x.saga)}" style="border-color:#ffb703">Apri saga: ${e(x.saga)}</button>`:"";
  $("#dlg").innerHTML=`<div class="det-head" style="--a:${t.c}">${covHtml}<div style="flex:1;min-width:0"><div class="row" style="align-items:center;margin-bottom:6px"><span class="ch">${t.i} ${t.n}</span>${rb(x.valutazione)}${x.preferito?'<span class="bd bw">Preferito</span>':""}</div><h2 style="margin:0 0 8px">${e(x[t.t])}</h2><div class="row" style="margin-bottom:6px">${bd}${pb(x.piattaforma)}</div><div class="row">${ch}</div></div></div>
    ${(sagaBtn||((isFilm(n)||n=="serie_tv")&&x.tmdb_id))?`<div class="row" style="margin-bottom:10px">${sagaBtn}${(isFilm(n)||n=="serie_tv")&&x.tmdb_id?`<button type="button" data-palt="${n}:${x.id}">Scegli locandina alternativa</button>`:""}</div>`:""}
    ${rows.filter(r=>r[1]!=null&&r[1]!=="").length?`<div class="pn" style="padding:12px 16px;margin:10px 0">${rows.filter(r=>r[1]!=null&&r[1]!=="").map(([k,v])=>`<div class="st" style="padding:7px 0"><span>${e(k)}</span><b style="font-size:.96rem">${e(v)}</b></div>`).join("")}</div>`:""}
    ${charsHtml}
    ${x.note?`<div class="det-note" style="--a:${t.c}"><small style="font-weight:800;color:var(--mut);display:block;margin-bottom:4px">NOTE PERSONALI</small>${mdLite(x.note)}</div>`:""}
    ${(()=>{const citing=notesCitingItem(n,x);return citing.length?`<div class="pn" style="padding:12px 16px;margin:10px 0"><small style="font-weight:800;color:var(--mut);display:block;margin-bottom:6px">CITATO NELLE NOTE (${citing.length})</small><div class="row">${citing.map(nt=>`<button class="wl" data-ntopen="${nt.id}">${e(nt.titolo||"Senza titolo")}</button>`).join("")}</div></div>`:""})()}
    <div class="act" style="margin-top:16px"><button class="pri" data-ed="${x.id}" data-t="${n}">Modifica scheda</button><button id="cx">Chiudi</button></div>`;
  $("#cx").onclick=()=>$("#dlg").close();
  if(!$("#dlg").open)$("#dlg").showModal();
}

function globalSearchView(q){
const ql=q.toLowerCase();
const groups=names.map(n=>{const hits=D[n].filter(x=>Object.values(x).join(" ").toLowerCase().includes(ql));return[n,hits]}).filter(g=>g[1].length);
const noteHits=D.note.filter(x=>((x.titolo||"")+" "+(x.testo||"")).toLowerCase().includes(ql));
const tot=groups.reduce((s,g)=>s+g[1].length,0)+noteHits.length;
return `<div class="bar"><h2>Risultati per “${e(q)}”</h2><button data-qclr="1">✕ Cancella ricerca</button><small>${tot} risultati trovati</small></div>`+
(tot?groups.map(([n,hits])=>`<h3 style="margin:22px 0 10px">${T[n].i} ${T[n].n} <small>(${hits.length})</small></h3><div class="grid">${hits.slice(0,12).map(x=>card(n,x)).join("")}</div>${hits.length>12?`<div class="bar" style="margin-top:10px"><button data-goq="${n}">Vedi tutti i ${hits.length} in ${T[n].n} →</button></div>`:""}`).join("")+
(noteHits.length?`<h3 style="margin:22px 0 10px">Note <small>(${noteHits.length})</small></h3><div class="grid">${noteHits.slice(0,8).map(x=>`<article class="card" style="--a:#4f6bff"><div class="top"><span class="ic"></span><h3>${e(x.titolo||"Senza titolo")}</h3></div><p class="note">${e((x.testo||"").slice(0,140))}</p><div class="act"><button data-ntopen="${x.id}">Apri nota</button></div></article>`).join("")}</div>`:"")
:`<div class="empty">Nessun risultato trovato in nessuna sezione per “${e(q)}”</div>`)}

function quickDoneDlg(n,id){
  const x=D[n].find(y=>y.id==id);if(!x)return;
  const isBk=n=="libri";
  $("#dlg").innerHTML=`<h2>${isBk?"✓ Segna come letto":"✓ Segna come visto"}</h2>
    <p style="margin:0 0 12px"><b>${T[n].i} ${e(x[T[n].t])}</b></p>
    <label>Valutazione (0 – 10, facoltativa)<input id="qdv" type="number" step="0.1" min="0" max="10" placeholder="es. 8.5" value="${x.valutazione??""}"></label>
    <div class="act" style="margin-top:14px"><button id="qdok" class="pri">Conferma</button><button id="cx">Annulla</button></div>`;
  $("#cx").onclick=()=>$("#dlg").close();
  $("#qdok").onclick=async()=>{
    const raw=$("#qdv").value.trim();
    if(raw!=="")x.valutazione=Math.max(0,Math.min(10,+raw));
    const today=new Date().toISOString().slice(0,10);
    if(isBk){
      x.stato_da_leggere=false;
      x.stato_lettura="finito";
      if(x.pagine)x.pagina_corrente=x.pagine;
      if(!x.data_fine)x.data_fine=today;
      if(x.data_inizio&&x.data_fine&&x.giorni_lettura==null)x.giorni_lettura=Math.round((new Date(x.data_fine)-new Date(x.data_inizio))/864e5)+1;
    }else if(n=="serie_tv"){
      x.da_guardare=false;
      x.stato_visione="completata";
      if(!x.data_fine)x.data_fine=today;
    }else{
      x.da_guardare=false;
      if(!x.data_visione)x.data_visione=today;
    }
    await dbPut(n,x);
    $("#dlg").close();
    render();
    toast((isBk?"Segnato come letto":"Segnato come visto")+(raw!==""?" (★ "+x.valutazione+")":"")+" ✓");
  };
  $("#dlg").showModal();
  setTimeout(()=>{const inp=$("#qdv");if(inp){inp.focus();inp.select()}},50);
}
async function quickRewatch(n,id){
  const x=D[n].find(y=>y.id==id);if(!x)return;
  x.rewatch=(+x.rewatch||0)+1;
  if(x.da_guardare)x.da_guardare=false;
  if(n=="serie_tv"&&!x.stato_visione)x.stato_visione="completata";
  await dbPut(n,x);
  render();
  toast(`Rewatch aggiornato: ×${x.rewatch}`);
}
function itemStatusKey(n,x){
  if(n=="lego")return x.costruito?"costruito":x.da_comprare?"da_comprare":"da_costruire";
  if(n=="libri")return x.stato_da_leggere?"da_leggere":x.stato_lettura||"finito";
  if(n=="serie_tv")return x.da_guardare?"da_guardare":x.stato_visione||"completata";
  return x.da_guardare?"da_guardare":"visto";
}
function statusSelectHtml(n,x){
  const cur=itemStatusKey(n,x);
  let opts=[];
  if(n=="lego")opts=[["da_comprare","Da comprare"],["da_costruire","Da costruire"],["costruito","Costruito"]];
  else if(n=="libri")opts=[["da_leggere","Da leggere"],["in_lettura","In lettura"],["pausa","In pausa"],["finito","✓ Letto"]];
  else if(n=="serie_tv")opts=[["da_guardare","Da guardare"],["in_visione","In visione"],["pausata","Pausata"],["completata","✓ Completata"]];
  else opts=[["da_guardare","Da guardare"],["visto","✓ Visto"]];
  return `<select class="q-sel" data-qst="${x.id}" data-t="${n}" aria-label="Stato">${opts.map(([v,l])=>`<option value="${v}"${cur==v?" selected":""}>${l}</option>`).join("")}</select>`;
}

let BULK_SEL=new Set();
function clearBulkSel(){BULK_SEL.clear()}
function updateBulkBar(){
  let bar=$("#bulk-bar");
  const n=st.tab;
  if(!names.includes(n)||st.vm!=="table"||!BULK_SEL.size){
    if(bar)bar.remove();
    return;
  }
  const cnt=BULK_SEL.size;
  const html=`<div id="bulk-bar" class="bulk-bar">
      <b>${cnt} selezionat${cnt==1?"o":"i"}</b>
      <button type="button" data-blk="saga">Assegna Saga</button>
      ${(isFilm(n)||n=="serie_tv")?'<button type="button" data-blk="plat">Assegna Piattaforma</button>':""}
      ${isFilm(n)?`<button type="button" data-blk="move">${n=="film"?"Sposta in Animazione":"Sposta in Film"}</button>`:""}
      <button type="button" data-blk="del" class="dg">Elimina selezionati</button>
      <button type="button" data-blk="none" style="margin-left:auto">✕ Deseleziona</button>
    </div>`;
  if(bar)bar.outerHTML=html;
  else $("#main").insertAdjacentHTML("beforeend",html);
}
async function blkAct(b){
  const act=b.dataset.blk,n=st.tab,ids=[...BULK_SEL];
  if(!ids.length)return;
  if(act==="none"){
    clearBulkSel();
    document.querySelectorAll("[data-bsel],[data-bselall]").forEach(c=>c.checked=false);
    updateBulkBar();
    return;
  }
  if(act==="saga"){
    $("#sgl").innerHTML=allSagas().map(s=>`<option value="${e(s)}">`).join("");
    $("#dlg").innerHTML=`<h2>Assegna Saga a ${ids.length} elementi</h2>
        <label>Nome Saga (lascia vuoto per rimuovere)<input id="blk-sg-inp" list="sgl" placeholder="Es. Marvel Cinematic Universe"></label>
        <div class="act" style="margin-top:14px"><button id="blk-sg-ok" class="pri">Applica</button><button id="cx">Annulla</button></div>`;
    $("#cx").onclick=()=>$("#dlg").close();
    $("#blk-sg-ok").onclick=async()=>{
      const val=$("#blk-sg-inp").value.trim()||null;
      for(const id of ids){const x=D[n].find(y=>y.id==id);if(x){x.saga=val;await dbPut(n,x)}}
      $("#dlg").close();clearBulkSel();render();
      toast(val?`Saga "${val}" assegnata a ${ids.length} elementi ✓`:`Saga rimossa da ${ids.length} elementi`);
    };
    $("#dlg").showModal();
    return;
  }
  if(act==="plat"){
    $("#dlg").innerHTML=`<h2>Assegna Piattaforma a ${ids.length} elementi</h2>
        <label>Piattaforma<input id="blk-pl-inp" list="pls" placeholder="Es. Netflix, Disney Plus..."></label>
        <div class="act" style="margin-top:14px"><button id="blk-pl-ok" class="pri">Applica</button><button id="cx">Annulla</button></div>`;
    $("#cx").onclick=()=>$("#dlg").close();
    $("#blk-pl-ok").onclick=async()=>{
      const val=$("#blk-pl-inp").value.trim()||null;
      for(const id of ids){const x=D[n].find(y=>y.id==id);if(x){x.piattaforma=val;await dbPut(n,x)}}
      $("#dlg").close();clearBulkSel();render();
      toast(`Piattaforma aggiornata per ${ids.length} elementi ✓`);
    };
    $("#dlg").showModal();
    return;
  }
  if(act==="move"&&isFilm(n)){
    const dest=n==="film"?"animazione":"film";
    clearBulkSel();
    await moveItems(n,dest,ids);
    return;
  }
  if(act==="del"){
    if(!sure(b,"Elimina selezionati"))return;
    const deleted=[];
    for(const id of ids){
      const x=D[n].find(y=>y.id==id);
      if(x){deleted.push({...x});await dbDel(n,id);D[n]=D[n].filter(y=>y.id!=id)}
    }
    clearBulkSel();render();
    toastUndo(`${deleted.length} elementi eliminati`,async()=>{
      for(const old of deleted){await dbPut(n,old);D[n].push(old)}
      render();
    });
  }
}
function tableRow(n,x){
  const t=T[n];
  let ic=t.i;
  if(n=="serie_tv"||isFilm(n)){ic=gi(x.genere);if(x.copertina)ic=imgIc(x.copertina,ic)}
  else if(n=="lego"&&x.immagine)ic=imgIc(x.immagine,"");
  else if(n=="libri"&&x.copertina)ic=imgIc(x.copertina,"");
  const info=n=="lego"?[x.codice_set?"#"+x.codice_set:"",x.pezzi?x.pezzi+" pz":"",x.prezzo_eur!=null?"€ "+x.prezzo_eur:""].filter(Boolean).join(" · ")
    :n=="libri"?[x.autore,x.genere,x.anno,x.pagine?x.pagine+" pag.":""].filter(Boolean).join(" · ")
    :[x.anno,x.genere,n=="serie_tv"?(progLine(x)||x.lunghezza_stagioni):(x.durata?x.durata+"m":"")].filter(Boolean).join(" · ");
  const voteCell=n=="lego"?`<td>${x.priorita?({alta:"Alta",media:"Media",bassa:"Bassa"}[x.priorita]):"–"}</td>`
    :`<td><input class="q-inp" type="number" step="0.1" min="0" max="10" placeholder="–" value="${x.valutazione??""}" data-qvt="${x.id}" data-t="${n}" aria-label="Voto"></td>`;
  const extraCell=n=="lego"?`<td>${x.saga?e(x.saga):"–"}</td>`
    :n=="libri"?`<td>${x.saga?e(x.saga):"–"}</td>`
    :`<td>${pb(x.piattaforma)||"<small style='color:var(--mut)'>–</small>"}</td>`;
  const rewBtn=(isFilm(n)||n=="serie_tv")&&!x.da_guardare?`<button data-qrew="${x.id}" data-t="${n}" title="Rewatch +1">${x.rewatch||0}</button>`:"";
  return `<tr>
      <td style="width:34px"><input type="checkbox" data-bsel="${x.id}"${BULK_SEL.has(x.id)?" checked":""} aria-label="Seleziona riga"></td>
      <td><div class="t-tit"><button class="star" data-fav="${x.id}" data-t="${n}" title="Preferito">${x.preferito?"★":"☆"}</button>${ic}<span>${e(x[t.t])}</span></div></td>
      <td>${statusSelectHtml(n,x)}</td>
      ${voteCell}
      ${extraCell}
      <td><small style="color:var(--mut)">${e(info)}</small></td>
      <td><div class="t-act">${rewBtn}<button data-ed="${x.id}" data-t="${n}" title="Modifica">Modifica</button><button data-del="${x.id}" data-t="${n}" class="dg" title="Elimina">Elimina</button></div></td>
    </tr>`;
}
function tableView(n,rows){
  const col3=n=="lego"?"Priorità":"Voto";
  const col4=(n=="lego"||n=="libri")?"Saga":"Piattaforma";
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:34px"><input type="checkbox" data-bselall="1" aria-label="Seleziona tutti"></th><th>Titolo</th><th>Stato</th><th>${col3}</th><th>${col4}</th><th>Dettagli</th><th>Azioni</th></tr></thead><tbody id="tbl-body">${rows.map(x=>tableRow(n,x)).join("")}</tbody></table></div>`;
}
function backlogEstimateBar(n,items){
  const label=SX(T[n])[st.s]?.[0]||"";
  if(n=="serie_tv"&&label==="Da guardare"){
    const mins=items.reduce((s,x)=>s+remOf("serie_tv",x),0);
    const eps=items.reduce((s,x)=>s+Math.max(0,epTot(x)-epWatched(x)),0);
    const hasData=items.filter(x=>epTot(x)>0).length;
    const est=items.every(epExact)?"":"≈ ";
    return `<div class="backlog-pill"><b>Quanto tempo ti serve:</b> <span>${mins>0?`<b>${est}${fhm(mins)}</b> (${est}${eps.toLocaleString("it-IT")} episodi)`:`<b>${items.length} serie</b> in coda`}${hasData<items.length?` · <small>${items.length-hasData} senza stagioni/episodi indicati</small>`:""}</span></div>`;
  }
  if(n=="libri"&&label==="Da leggere"){
    const pages=items.reduce((s,x)=>s+(+x.pagine>0?+x.pagine:0),0);
    const withP=items.filter(x=>+x.pagine>0).length;
    const hrs=Math.round(pages/35);
    return `<div class="backlog-pill"><b>Quanto tempo ti serve:</b> <span><b>${pages.toLocaleString("it-IT")} pagine rimaste</b>${hrs>0?` (circa <b>${hrs} ore</b> di lettura)`:""}${withP<items.length?` · <small>${items.length-withP} senza numero pagine</small>`:""}</span></div>`;
  }
  return "";
}
