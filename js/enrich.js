let REC=[];
async function recDlg(n,id){const x=D[n].find(y=>y.id==id);if(!x||!x.tmdb_id)return;
$("#dlg").innerHTML=`<h2>Simili a ${e(x[T[n].t])}</h2><div id="recb"><small>Cerco su TMDB…</small></div><div class="act" style="margin-top:14px"><button id="cx">Chiudi</button></div>`;
$("#cx").onclick=()=>$("#dlg").close();if(!$("#dlg").open)$("#dlg").showModal();
try{const d=await tmGet("/"+tmKind(n)+"/"+x.tmdb_id+"/recommendations");REC=(d.results||[]).slice(0,8).map(y=>({id:y.id,t:y.name||y.title,y:(y.first_air_date||y.release_date||"").slice(0,4),p:y.poster_path,v:y.vote_average}));REC.n=n;
$("#recb").innerHTML=REC.length?REC.map((y,i)=>{const own=D[n].some(z=>z.tmdb_id==y.id||nk(z[T[n].t])==nk(y.t));return `<div class="br" style="grid-template-columns:1fr auto"><span>${e(y.t)} <small>${y.y}${y.v?" · ★ "+y.v.toFixed(1):""}</small></span>${own?"<small>già in collezione</small>":`<button data-recadd="${i}">Da guardare</button>`}</div>`}).join(""):"<small>Nessun suggerimento.</small>"}
catch(err){const b=$("#recb");if(b)b.innerHTML=`<small>${e(tmErr(err))}</small>`}}
async function recAdd(i,b){const y=REC[i],n=REC.n,o={titolo:y.t,anno:+y.y||null,tmdb_id:y.id,copertina:y.p?"https://image.tmdb.org/t/p/w154"+y.p:null,da_guardare:true};await dbPut(n,o);D[n].push(o);b.outerHTML="<small>aggiunto</small>";render()}
const BK={stop:false,run:false,review:[],snap:[],todo:false};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const STOPW=new Set("il lo la i gli le un uno una di del dello della dei degli delle e ed a da in con su per tra fra the of and an to on at".split(" "));
const tok=t=>new Set(String(fixT(t)).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(w=>w&&!STOPW.has(w)));
const jac=(a,b)=>{if(!a.size||!b.size)return 0;let i=0;a.forEach(w=>{if(b.has(w))i++});return i/(a.size+b.size-i)};
const bestOf=(q,res)=>{const A=tok(q),sc=res.map(r=>Math.max(0,...[r.name,r.title,r.original_name,r.original_title].filter(Boolean).map(t=>jac(A,tok(t)))));const ex=sc.findIndex(s=>s>=0.999);if(ex>=0)return res[ex];return res.length&&sc[0]>=0.75?res[0]:null};
const BKCAT=[["serie_tv","","Serie TV"],["film","","Film"],["animazione","","Animazione"],["libri","","Libri"],["lego","","LEGO"]];
const BKDELAY={serie_tv:250,film:250,animazione:250,libri:1100,lego:1100};
const bkKeyOk=n=>n=="libri"?true:n=="lego"?!!rbKey():!!tmKey();
const bkErrFn=n=>n=="lego"?rbErr:n=="libri"?olErr:tmErr;
const isTodo=(n,x)=>n=="libri"?!!x.stato_da_leggere:n=="lego"?!!x.da_comprare:!!x.da_guardare;
const needsBulk=(n,x)=>n=="serie_tv"?(!epExact(x)||!(+x.durata_episodio>0)||!x.genere||!x.anno||!x.copertina||(!!x.da_guardare&&!x.piattaforma)):isFilm(n)?(!x.durata||!x.genere||!x.anno||!x.copertina||(!!x.da_guardare&&!x.piattaforma)):n=="libri"?(!x.pagine||!x.autore||!x.anno||!x.copertina||!x.genere):n=="lego"?(!!String(x.codice_set||"").trim()&&(!x.pezzi||!x.immagine||!x.anno)):false;
const bulkItems=(ns,todoOnly=BK.todo)=>ns.flatMap(n=>D[n].filter(x=>needsBulk(n,x)&&!PLACEHOLDER_RE.test(String(x[T[n].t]||"").trim())&&(!todoOnly||isTodo(n,x))).map(x=>[n,x]));
function bulkSection(){const c=BKCAT.map(([n,i,l])=>[l,bulkItems([n],false).length]),tot=c.reduce((s,a)=>s+a[1],0);
return acc("Compila automaticamente ("+tot+" titoli)",tot?`<div class="pn"><p style="margin:0 0 10px">Completa in automatico i dati mancanti: TMDB per serie e film, Open Library per i libri, Rebrickable per i LEGO. Compila solo i campi vuoti e non cambia i titoli. Da completare: ${c.filter(a=>a[1]).map(a=>"<b>"+a[1]+"</b> "+a[0].toLowerCase()).join(", ")}.</p><button class="pri" data-bulk="open">Compila automaticamente…</button></div>`:"<p>Tutto completo</p>")+liveSection()}
const bkSel=()=>[...document.querySelectorAll("#dlg [data-bkn]:checked")].map(c=>c.dataset.bkn);
function bulkEst(){const it=bulkItems(bkSel()),sec=it.reduce((s,[n])=>s+(n=="libri"||n=="lego"?1.4:1.5),0);$("#bke").textContent=it.length?it.length+" titoli · circa "+Math.max(1,Math.ceil(sec/60))+" minuti":"Niente da compilare";$("#bkgo").disabled=!it.length}
function bulkOpen(){
$("#dlg").innerHTML=`<h2>Compila automaticamente</h2><p><small>Prima di iniziare conviene esportare un backup (menu Dati). Le richieste partono una alla volta, con una pausa, per rispettare i limiti dei servizi.</small></p>${BKCAT.map(([n,i,l])=>{const c=bulkItems([n]).length,ok=bkKeyOk(n),on=ok&&c;return `<label class="cb"><input type="checkbox" data-bkn="${n}"${on?" checked":" disabled"}> ${i} ${l} (${c})${ok?"":" · manca la chiave (menu Dati)"}</label>`}).join("")}<label class="cb"><input type="checkbox" id="bktodo"${BK.todo?" checked":""}> Solo titoli da guardare o leggere</label><p><small id="bke"></small></p><div class="act"><button id="bkgo" class="pri" data-bulk="start">Avvia</button><button id="cx">Annulla</button></div>`;
$("#cx").onclick=()=>$("#dlg").close();$("#dlg").querySelectorAll("[data-bkn]").forEach(c=>{c.onchange=bulkEst});$("#bktodo").onchange=ev=>{BK.todo=ev.target.checked;bulkOpen()};bulkEst();if(!$("#dlg").open)$("#dlg").showModal()}
function bulkStart(){const items=bulkItems(bkSel());if(!items.length)return;
$("#dlg").innerHTML=`<h2>Compila automaticamente</h2><div class="pg"><i id="bkbar" style="--w:0%"></i></div><p id="bkt" style="margin:8px 0"></p><p><small id="bkc"></small></p><div class="act"><button data-bulk="stop">Ferma</button></div>`;
bulkRun(items)}
const bulkUi=(i,t,title,S)=>{const b=$("#bkbar");if(!b)return;b.style.setProperty("--w",Math.round(i/t*100)+"%");$("#bkt").textContent=(i+1)+" di "+t+" · "+title;$("#bkc").textContent=""+S.ok+" compilati · "+S.rev+" da verificare · "+S.nf+" non trovati · "+S.err+" errori"};
const platFromProv=dove=>{
if(!dove)return null;
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(Boolean);
const prov=String(dove).split(",").map(norm).filter(a=>a.length);
const cnt={};[...D.film,...D.animazione,...D.serie_tv].forEach(x=>{if(x.piattaforma)cnt[x.piattaforma]=(cnt[x.piattaforma]||0)+1});
const known=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]);
for(const k of known){const kt=norm(k);if(kt.length&&prov.some(p=>kt.every(w=>p.includes(w))))return k}
return null};
async function tmMerge(n,x,f){
if(!x.piattaforma){const pl=platFromProv(f.dove)||(!isFilm(n)&&f.piattaforma)||null;if(pl)x.piattaforma=pl}
if(isFilm(n)){if(!x.durata&&f.durata)x.durata=f.durata}
else{if(f.episodi_stagioni&&f.episodi_stagioni.length&&!epExact(x))x.episodi_stagioni=f.episodi_stagioni;if(!(+x.durata_episodio>0)&&f.durata_episodio)x.durata_episodio=f.durata_episodio;if(!x.piattaforma&&f.piattaforma)x.piattaforma=f.piattaforma;if(x.in_corso==null&&f.in_corso!=null)x.in_corso=f.in_corso;
const m=epMatch(x),cur=m&&/^s/i.test(m[2])?+m[1]:0,ns=f.episodi_stagioni?f.episodi_stagioni.length:0;if(!x.lunghezza_stagioni||(ns>cur&&(!m||/^s/i.test(m[2]))))x.lunghezza_stagioni=f.lunghezza_stagioni||x.lunghezza_stagioni}
if(!x.genere&&f.genere)x.genere=f.genere;if(!x.anno&&f.anno)x.anno=f.anno;if(!x.copertina&&f.copertina)x.copertina=f.copertina;if(f.dove)x.dove_guardarlo=f.dove;if(!isFilm(n)){x.prossima_data=f.prossima_data||null;x.prossima_info=f.prossima_info||null}x.tmdb_id=f.tmdb_id;await dbPut(n,x)}
async function bulkLego(x){const c=String(x.codice_set).trim(),num=/-/.test(c)?c:c+"-1";let d;
try{d=await rbGet("/lego/sets/"+encodeURIComponent(num)+"/")}catch(err){if(err.code=="notfound")return"nf";throw err}
if(!x.pezzi&&d.num_parts)x.pezzi=d.num_parts;if(!x.immagine&&d.set_img_url)x.immagine=d.set_img_url;if(!x.anno&&d.year)x.anno=d.year;await dbPut("lego",x);return"ok"}
async function bulkBook(x){const title=x.titolo,p={title:fixT(title),limit:"5",fields:OLF};if(x.autore)p.author=x.autore;
const res=((await olGet(p)).docs||[]).slice(0,5);if(!res.length)return"nf";
const b=bestOf(title,res);
if(!b){BK.review.push({n:"libri",id:x.id,title,c:res.slice(0,3).map(r=>({t:r.title,y:r.first_publish_year||"",a:(r.author_name||[])[0]||"",doc:r}))});return"rev"}
await bookMerge(x,b);return"ok"}
async function bulkOne(n,x){if(n=="lego")return bulkLego(x);if(n=="libri")return bulkBook(x);
const kind=tmKind(n),title=x[T[n].t];let id=x.tmdb_id;
if(!id){const d=await tmGet("/search/"+kind,{query:fixT(title)}),res=(d.results||[]).slice(0,5);if(!res.length)return"nf";
const b=bestOf(title,res);if(!b){BK.review.push({n,id:x.id,title,c:res.slice(0,3).map(r=>({id:r.id,t:r.name||r.title,y:(r.first_air_date||r.release_date||"").slice(0,4)}))});return"rev"}
id=b.id;await sleep(250)}
await tmMerge(n,x,tmFields(n,await tmDet(kind,id)));return"ok"}
async function bulkRun(items){BK.run=true;BK.stop=false;BK.review=[];BK.snap=[];const S={ok:0,rev:0,nf:0,err:0,done:0,fatal:null,fatalN:null};
$("#dlg").addEventListener("close",()=>{BK.stop=true},{once:true});
for(let i=0;i<items.length&&!BK.stop;i++){const[n,x]=items[i],before=JSON.stringify(x);bulkUi(i,items.length,x[T[n].t],S);let rr=0,res=null;
while(res===null){try{res=await bulkOne(n,x)}catch(err){if(["nokey","auth","net"].includes(err.code)){S.fatal=err;S.fatalN=n;break}if(err.code=="rate"&&rr++<2){await sleep(10000);continue}res="err"}}
if(S.fatal)break;if(res=="ok"&&JSON.stringify(x)!==before)BK.snap.push([n,x.id,before]);S[res]++;S.done++;await sleep(BKDELAY[n])}
BK.run=false;bulkEnd(items.length,S)}
const reviewRows=()=>BK.review.map((r,i)=>r?`<div class="pn" style="margin:6px 0;padding:10px"><b>${T[r.n].i} ${e(r.title)}</b><div class="row" style="margin-top:6px">${r.c.map((c,j)=>`<button type="button" data-bkc="${i}:${j}">${e(c.t)}${c.y?" ("+c.y+")":""}${c.a?" – "+e(c.a):""}</button>`).join("")}<button type="button" data-bkc="${i}:x">Salta</button></div></div>`:"").join("");
function bulkEnd(total,S){render();const d=$("#dlg");if(!d.open)return;
d.innerHTML=`<h2>Compila automaticamente</h2><p>${S.fatal?""+e(bkErrFn(S.fatalN)(S.fatal))+"<br>":""}${BK.stop&&!S.fatal?"Interrotto. ":""}Elaborati ${S.done} di ${total}.</p><p>${S.ok} compilati · ${S.rev} da verificare · ${S.nf} non trovati · ${S.err} errori</p>${BK.review.length?`<h3>Da verificare</h3><div id="bkr" style="max-height:40vh;overflow:auto">${reviewRows()}</div>`:""}<div class="act" style="margin-top:14px">${BK.snap.length?`<button data-bulk="undo">Annulla le modifiche (${BK.snap.length})</button>`:""}<button id="cx">Chiudi</button></div>`;
$("#cx").onclick=()=>d.close()}
async function bulkPick(v){const[i,j]=v.split(":"),r=BK.review[i];if(!r)return;
if(j!="x"){const x=D[r.n].find(y=>y.id==r.id),before=JSON.stringify(x);try{if(r.n=="libri")await bookMerge(x,r.c[j].doc);else await tmMerge(r.n,x,tmFields(r.n,await tmDet(tmKind(r.n),r.c[j].id)))}catch(err){toast(bkErrFn(r.n)(err));return}BK.snap.push([r.n,x.id,before])}
BK.review[i]=null;const box=$("#bkr");if(box)box.innerHTML=reviewRows();render()}
function bulkAct(b){const a=b.dataset.bulk;if(a=="open")bulkOpen();else if(a=="start")bulkStart();else if(a=="stop")BK.stop=true;else if(a=="undo")bulkUndo()}
async function bulkUndo(){const L=BK.snap.slice().reverse(),k=L.length;for(const[n,id,sn]of L){const x=D[n].find(y=>y.id==id);if(!x)continue;Object.keys(x).forEach(p=>delete x[p]);Object.assign(x,JSON.parse(sn));await dbPut(n,x)}BK.snap=[];render();const d=$("#dlg");if(d.open)d.close();toast(k+" "+(k==1?"scheda ripristinata":"schede ripristinate"))}
const OL="https://openlibrary.org";
const olErr=x=>({net:"Impossibile contattare Open Library: controlla la connessione a internet. Se usi la pagina dentro claude.ai le chiamate esterne sono bloccate: apri il file dal computer.",rate:"Troppe richieste a Open Library: riprova tra qualche secondo.",http:"Open Library ha risposto con un errore ("+(x&&x.status)+")."}[x&&x.code]||"Errore imprevisto durante la chiamata a Open Library.");
async function olGet(q){let r;try{r=await fetch(OL+"/search.json?"+new URLSearchParams(q).toString())}catch(x){throw{code:"net"}}if(r.status==429)throw{code:"rate"};if(!r.ok)throw{code:"http",status:r.status};return r.json()}
const OLF="key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject";
const OL_GEN=[["fantasy","fantasy"],["science fiction","sci-fi"],["dystop","distopico"],["thriller","thriller"],["suspense","thriller"],["mystery","mistero"],["detective","mistero"],["crime","crime"],["horror","horror"],["historical fiction","storico"],["romance","romance"],["love stories","romance"],["adventure","avventura"],["biograph","biografia"],["philosoph","filosofia"],["psycholog","psicologia"],["graphic novel","fumetto"],["comics","fumetto"],["children","bambini"],["humor","commedia"],["humour","commedia"],["war stories","guerra"],["world war","guerra"]];
function olGenre(subjects){const t=(Array.isArray(subjects)?subjects:[]).map(s=>String(s).toLowerCase()),out=[];for(const[k,v]of OL_GEN){if(t.some(s=>s.includes(k))&&!out.includes(v))out.push(v);if(out.length>=2)break}return out.length?normGenre(out.join(", ")):null}
let OLR=[];
const olPanel=(n,x)=>{if(n=="libri")$("#ff label").insertAdjacentHTML("afterend",`<div class="pn" style="margin:8px 0 14px;padding:12px"><div class="row"><button type="button" id="olq">Cerca su Open Library</button></div><div id="olr" style="margin-top:8px"><small>Compila autore, anno, pagine e copertina.</small></div></div>`)};
async function olSearch(){const q=$("#ff [name=titolo]").value.trim(),au=$("#ff [name=autore]"),box=$("#olr");if(!q){box.innerHTML="<small>Scrivi prima il titolo del libro.</small>";return}
box.innerHTML="<small>Cerco su Open Library…</small>";
try{const p={title:q,limit:"6",fields:OLF};if(au&&au.value.trim())p.author=au.value.trim();
const d=await olGet(p);OLR=d.docs||[];
box.innerHTML=OLR.length?OLR.map((r,i)=>`<div class="br" style="grid-template-columns:1fr auto"><span>${e(r.title)} <small>${e((r.author_name||[]).slice(0,2).join(", "))}${r.first_publish_year?" · "+r.first_publish_year:""}${r.number_of_pages_median?" · "+r.number_of_pages_median+" pag.":""}</small></span><button type="button" data-ol="${i}">Usa</button></div>`).join(""):`<small>Nessun risultato per “${e(q)}”.</small>`}catch(x){box.innerHTML=`<small>${e(olErr(x))}</small>`}}
function olFill(i){const r=OLR[i];if(!r)return;const set=(k,v)=>{const el=$("#ff [name="+k+"]");if(el&&v!=null&&!el.value.trim())el.value=v};
set("autore",(r.author_name||[])[0]);set("anno",r.first_publish_year);set("pagine",r.number_of_pages_median);set("copertina",r.cover_i?"https://covers.openlibrary.org/b/id/"+r.cover_i+"-M.jpg":null);set("genere",olGenre(r.subject));
$("#olr").innerHTML=`<small>${e(r.title)}: dati compilati nei campi vuoti. Controlla e premi Salva.</small>`}
async function bkact(b){const d=b.dataset,x=D.libri.find(y=>y.id==d.i);if(!x)return;
if(d.bk=="inc"){const t=+x.pagine||Infinity,r=bookLogEntry(x,Math.min((+x.pagina_corrente||0)+10,t),todayStr());await dbPut("libri",x);render();toast(r.finished?"Ultima pagina: usa Registra lettura per segnare il libro come finito":"Pagina "+x.pagina_corrente)}
else if(d.bk=="log")bookLogDlg(x.id)}
async function bookMerge(x,r){if(!x.autore&&r.author_name&&r.author_name[0])x.autore=r.author_name[0];if(!x.anno&&r.first_publish_year)x.anno=r.first_publish_year;if(!x.pagine&&r.number_of_pages_median)x.pagine=r.number_of_pages_median;if(!x.copertina&&r.cover_i)x.copertina="https://covers.openlibrary.org/b/id/"+r.cover_i+"-M.jpg";if(!x.genere){const g=olGenre(r.subject);if(g)x.genere=g}await dbPut("libri",x)}
const RB="https://rebrickable.com/api/v3";
const rbKey=()=>{try{return localStorage.getItem("mn_rb")||""}catch(x){return ""}};
const rbErr=x=>({nokey:"Imposta la chiave Rebrickable dal menu Dati → Chiave Rebrickable.",net:"Impossibile contattare Rebrickable: controlla la connessione a internet. Se usi la pagina dentro claude.ai le chiamate esterne sono bloccate: apri il file dal computer.",auth:"Chiave Rebrickable non valida.",notfound:"Set non trovato su Rebrickable.",rate:"Troppe richieste a Rebrickable: riprova tra qualche secondo.",http:"Rebrickable ha risposto con un errore ("+(x&&x.status)+")."}[x&&x.code]||"Errore imprevisto durante la chiamata a Rebrickable.");
async function rbGet(path){const k=rbKey();if(!k)throw{code:"nokey"};
let r;try{r=await fetch(RB+path+"?key="+encodeURIComponent(k),{headers:{Accept:"application/json"}})}catch(x){throw{code:"net"}}
if(r.status==429)throw{code:"rate"};if(r.status==401||r.status==403)throw{code:"auth"};if(r.status==404)throw{code:"notfound"};if(!r.ok)throw{code:"http",status:r.status};
return r.json()}
const rbPanel=(n,x)=>{if(n=="lego")$("#ff label").insertAdjacentHTML("afterend",`<div class="pn" style="margin:8px 0 14px;padding:12px"><div class="row"><button type="button" id="rbq">Cerca su Rebrickable</button></div><div id="rbr" style="margin-top:8px"><small>Scrivi il codice del set (per esempio 75192) e recupera nome, pezzi e immagine.</small></div></div>`)};
async function rbSearch(){const c=$("#ff [name=codice_set]").value.trim(),box=$("#rbr");if(!c){box.innerHTML="<small>Scrivi prima il codice del set, per esempio 75192.</small>";return}
const num=/-/.test(c)?c:c+"-1";box.innerHTML="<small>Cerco su Rebrickable…</small>";
try{const d=await rbGet("/lego/sets/"+encodeURIComponent(num)+"/"),set=(k,v)=>{const el=$("#ff [name="+k+"]");if(el&&v!=null&&!el.value.trim())el.value=v};
set("modello_nome",d.name);set("pezzi",d.num_parts);set("immagine",d.set_img_url);
box.innerHTML=`<small>${e(d.name)} (${d.year}): ${d.num_parts} pezzi. Controlla i dati e premi Salva.</small>`}catch(x){box.innerHTML=`<small>${e(rbErr(x))}</small>`}}
