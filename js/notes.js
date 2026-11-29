const LIBS={};
const LIB_DOCX="https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js",LIB_MAM="https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js";
function loadLib(key,url,glob){if(window[glob])return Promise.resolve(window[glob]);if(LIBS[key])return LIBS[key];
return LIBS[key]=new Promise((ok,ko)=>{const s=document.createElement("script");s.src=url;s.onload=()=>window[glob]?ok(window[glob]):ko(new Error("lib"));s.onerror=()=>{LIBS[key]=null;ko(new Error("net"))};document.head.appendChild(s)})}
const fdt=t=>t?new Date(t).toLocaleDateString("it-IT",{day:"numeric",month:"short"}):"";
const notesSorted=()=>D.note.slice().sort((a,b)=>(b.modificato||0)-(a.modificato||0));

function mdLite(t){const inl=s=>{const raw=String(s??"");const tokens=[];const masked=raw.replace(/\[\[([^\]]+)\]\]/g,(_,link)=>{const idx=tokens.push(link)-1;return `%%WL_${idx}%%`});
let out=e(masked).replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/\*([^*]+)\*/g,"<i>$1</i>");
return out.replace(/%%WL_(\d+)%%/g,(_,i)=>{
  const lbl=tokens[+i];
  const cat=resolveCatalogWikilink(lbl);
  if(cat){
    if(cat.found){
      const {n,x}=cat.found,ic=T[n].i,title=x[T[n].t];
      return `<button type="button" class="wl-cat" style="--wc:${T[n].c}" data-detopen="${n}:${x.id}" title="Apri scheda ${e(T[n].n)}: ${e(title)}">${ic} ${e(title)}</button>`;
    }
    const ic=cat.cat?T[cat.cat].i:"";
    return `<button type="button" class="wl-cat wl-miss" style="--wc:${cat.cat?T[cat.cat].c:"var(--mut)"}" data-nt="catmiss" data-l="${e(lbl)}" title="Non trovato nel catalogo: clicca per cercare">${ic} ${e(lbl)}</button>`;
  }
  return `<button type="button" class="wl" data-nt="link" data-l="${e(lbl)}">${e(lbl)}</button>`;
})};
const out=[];let code=null,list=null;const flush=()=>{if(list){out.push(`<${list[0]}>${list[1].join("")}</${list[0]}>`);list=null}};
for(const l of String(t).split("\n")){let m;
if(/^```/.test(l)){if(code){out.push(`<pre>${e(code.join("\n"))}</pre>`);code=null}else{flush();code=[]}continue}
if(code){code.push(l);continue}
if(m=l.match(/^(#{1,6})\s+(.*)/)){flush();out.push(`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`)}
else if(m=l.match(/^\s*[-*]\s+(.*)/)){if(!list||list[0]!="ul"){flush();list=["ul",[]]}list[1].push(`<li>${inl(m[1])}</li>`)}
else if(m=l.match(/^\s*\d+\.\s+(.*)/)){if(!list||list[0]!="ol"){flush();list=["ol",[]]}list[1].push(`<li>${inl(m[1])}</li>`)}
else if(m=l.match(/^>\s?(.*)/)){flush();out.push(`<blockquote>${inl(m[1])}</blockquote>`)}
else if(/^---+$/.test(l.trim())){flush();out.push("<hr>")}
else if(!l.trim())flush();
else{flush();out.push(`<p>${inl(l)}</p>`)}}
flush();if(code)out.push(`<pre>${e(code.join("\n"))}</pre>`);return out.join("")}
const noteList=()=>{const q=(st.nq||"").toLowerCase(),a=notesSorted().filter(x=>!q||((x.titolo||"")+" "+(x.testo||"")).toLowerCase().includes(q));
return a.length?a.map(x=>`<button class="ni2${x.id==st.nt?" on":""}" data-nt="open" data-i="${x.id}"><b>${e(x.titolo||"Senza titolo")}</b><small>${e(fdt(x.modificato))} · ${e((x.testo||"").replace(/\s+/g," ").slice(0,48))}</small></button>`).join(""):"<small>Nessuna pagina</small>"};
function noteEditor(x){if(!x)return `<div class="empty">Nessuna pagina. Creane una nuova o importa un file Word.</div>`;
const t=String(x.titolo||"").trim(),back=t?D.note.filter(y=>y.id!=x.id&&String(y.testo||"").toLowerCase().includes("[["+t.toLowerCase()+"]]")):[];
const citedItems=[];const seenCite=new Set();extractCatalogWikilinks(x.testo).forEach(f=>{const k=f.n+":"+f.x.id;if(!seenCite.has(k)){seenCite.add(k);citedItems.push(f)}});
return `<div class="bar"><input id="nt-title" value="${e(x.titolo)}" placeholder="Titolo"><button data-nt="pv">${st.npv?"Modifica":"Anteprima"}</button><button data-nt="exp">Esporta Word</button><button data-nt="del" class="dg">Elimina</button><small id="nt-st">Salvato</small></div>${st.npv?`<div class="md" id="nt-md">${mdLite(x.testo||"")}</div>`:`<textarea id="nt-text" spellcheck="false" placeholder="Scrivi qui i tuoi appunti. Usa # per i titoli, ** per il grassetto, [[Titolo Nota]] per altre pagine oppure [[Film: Inception]], [[Serie: Dark]], [[Libro: Dune]], [[LEGO: ...]] o [[@Titolo]] per collegare il catalogo.">${e(x.testo||"")}</textarea>`}${citedItems.length?`<div class="pn" style="margin-top:12px"><b>Elementi del catalogo collegati (${citedItems.length})</b><div class="row" style="margin-top:6px">${citedItems.map(f=>`<button type="button" class="wl-cat" style="--wc:${T[f.n].c}" data-detopen="${f.n}:${f.x.id}">${T[f.n].i} ${e(f.x[T[f.n].t])}</button>`).join("")}</div></div>`:""}${back.length?`<div class="pn" style="margin-top:12px"><b>Collegamenti in entrata</b><div class="row" style="margin-top:6px">${back.map(y=>`<button data-nt="open" data-i="${y.id}">${e(y.titolo)}</button>`).join("")}</div></div>`:""}`}
function codice(){const ns=notesSorted();if(!D.note.some(x=>x.id==st.nt))st.nt=ns[0]?ns[0].id:null;const cur=D.note.find(x=>x.id==st.nt);
return `<div class="cd"><aside class="cdl"><div class="row"><button class="pri" data-nt="new">Nuova pagina</button><button data-nt="imp">Importa Word</button></div><input id="nq" type="search" placeholder="Cerca nelle note" value="${e(st.nq||"")}"><div id="ntl">${noteList()}</div></aside><section class="cde" id="nte">${noteEditor(cur)}</section></div><input type="file" id="fdoc" accept=".docx" hidden>`}
let WL_AC_ITEMS=[],WL_AC_IDX=0,WL_AC_RANGE=null;
function ensureWlAc(){
  let el=$("#wl-ac");
  if(!el){
    el=document.createElement("div");
    el.id="wl-ac";
    el.className="wl-ac";
    document.body.appendChild(el);
  }
  return el;
}
function closeWlAc(){
  const el=$("#wl-ac");
  if(el)el.classList.remove("show");
  WL_AC_ITEMS=[];WL_AC_RANGE=null;
}
function buildWlCandidates(query){
  const q=query.trim();
  const isAt=q.startsWith("@");
  const clean=(isAt?q.slice(1):q).toLowerCase();
  const res=[];
  const catLabel={film:"Film",animazione:"Animazione",serie_tv:"Serie",libri:"Libro",lego:"LEGO"};
  if(!isAt){
    D.note.forEach(nt=>{
      const tit=String(nt.titolo||"").trim();
      if(tit&&(!clean||tit.toLowerCase().includes(clean))){
        res.push({icon:"",label:tit,sub:"Nota",insert:`[[${tit}]]`});
      }
    });
  }
  names.forEach(n=>{
    D[n].forEach(x=>{
      const tit=String(x[T[n].t]||"").trim();
      if(!tit)return;
      const fullTag=`${catLabel[n]}: ${tit}`;
      if(!clean||tit.toLowerCase().includes(clean)||fullTag.toLowerCase().includes(clean)){
        res.push({
          icon:T[n].i,
          label:tit,
          sub:T[n].n+(x.anno?" · "+x.anno:""),
          insert:isAt?`[[@${tit}]]`:`[[${fullTag}]]`
        });
      }
    });
  });
  return res.slice(0,18);
}
function renderWlAc(ta){
  const el=ensureWlAc();
  if(!WL_AC_ITEMS.length){closeWlAc();return}
  const rect=ta.getBoundingClientRect();
  el.style.left=Math.min(window.innerWidth-320,Math.max(12,rect.left+20))+"px";
  el.style.top=Math.min(window.innerHeight-260,Math.max(60,rect.top+48))+"px";
  el.innerHTML=WL_AC_ITEMS.map((it,i)=>`<button type="button" class="${i===WL_AC_IDX?"on":""}" data-wlpick="${i}">
      <span>${it.icon} <b>${e(it.label)}</b></span>
      <small style="color:var(--mut)">${e(it.sub)}</small>
    </button>`).join("");
  el.classList.add("show");
  el.querySelectorAll("[data-wlpick]").forEach(btn=>btn.onmousedown=ev=>{
    ev.preventDefault();
    applyWlPick(+btn.dataset.wlpick);
  });
}
function applyWlPick(idx){
  const ta=$("#nt-text"),it=WL_AC_ITEMS[idx];
  if(!ta||!it||!WL_AC_RANGE)return;
  const before=ta.value.slice(0,WL_AC_RANGE.start);
  let after=ta.value.slice(WL_AC_RANGE.end);
  if(after.startsWith("]]"))after=after.slice(2);
  ta.value=before+it.insert+after;
  const pos=before.length+it.insert.length;
  ta.focus();
  ta.selectionStart=ta.selectionEnd=pos;
  closeWlAc();
  ta.dispatchEvent(new Event("input",{bubbles:true}));
}
function checkWlAutocomplete(ta){
  const pos=ta.selectionStart;
  const before=ta.value.slice(0,pos);
  const openIdx=before.lastIndexOf("[[");
  if(openIdx===-1){closeWlAc();return}
  const between=before.slice(openIdx+2);
  if(between.includes("]]")||between.includes("\n")){closeWlAc();return}
  WL_AC_RANGE={start:openIdx,end:pos};
  WL_AC_ITEMS=buildWlCandidates(between);
  WL_AC_IDX=0;
  renderWlAc(ta);
}
let NT_T=null;
function ntSave(x){const s=$("#nt-st");if(s)s.textContent="Salvataggio…";clearTimeout(NT_T);
NT_T=setTimeout(async()=>{await dbPut("note",x);const s2=$("#nt-st"),l=$("#ntl");if(s2)s2.textContent="Salvato";if(l)l.innerHTML=noteList()},500)}
async function ntNew(titolo,testo){const x={titolo:titolo||"Senza titolo",testo:testo||"",creato:Date.now(),modificato:Date.now()};await dbPut("note",x);D.note.push(x);st.nt=x.id;st.npv=false;syncHash();return x}
async function ntact(b){const d=b.dataset;
if(d.nt=="new"){await ntNew();render();const t=$("#nt-title");if(t){t.focus();t.select()}}
else if(d.nt=="open"){st.nt=+d.i;st.npv=false;syncHash();render()}
else if(d.nt=="pv"){st.npv=!st.npv;render()}
else if(d.nt=="del"){if(sure(b,"Elimina")){const x=D.note.find(y=>y.id==st.nt);if(!x)return;await dbDel("note",x.id);D.note=D.note.filter(y=>y.id!=x.id);st.nt=null;syncHash();render();toastUndo("Pagina eliminata",async()=>{await dbPut("note",x);D.note.push(x);st.nt=x.id;syncHash();render()})}}
else if(d.nt=="link"){const cat=resolveCatalogWikilink(d.l);if(cat&&cat.found){detailModal(cat.found.n,cat.found.x.id);return}const x=D.note.find(y=>String(y.titolo).toLowerCase()==d.l.toLowerCase());if(x){st.nt=x.id;st.npv=false;syncHash()}else await ntNew(d.l);render()}
else if(d.nt=="catmiss"){const cat=resolveCatalogWikilink(d.l);const q=cat?cat.query:d.l;$("#q").value=q;st.q=q;if(cat&&cat.cat)go(cat.cat,true);else go("home",true);toast("Nessuna scheda trovata per “"+q+"”: avviata ricerca")}
else if(d.nt=="imp")$("#fdoc").click();
else if(d.nt=="exp")docxExport()}
document.addEventListener("input",ev=>{const t=ev.target;
if(t.id=="nt-title"||t.id=="nt-text"){const x=D.note.find(y=>y.id==st.nt);if(!x)return;if(t.id=="nt-title")x.titolo=t.value;else{x.testo=t.value;checkWlAutocomplete(t)}x.modificato=Date.now();ntSave(x)}
else if(t.id=="nq"){st.nq=t.value;$("#ntl").innerHTML=noteList()}});
document.addEventListener("keydown",ev=>{
  const t=ev.target;
  if(t.id=="nt-text"){
    const ac=$("#wl-ac");
    if(ac&&ac.classList.contains("show")&&WL_AC_ITEMS.length){
      if(ev.key==="ArrowDown"){ev.preventDefault();WL_AC_IDX=(WL_AC_IDX+1)%WL_AC_ITEMS.length;renderWlAc(t);return}
      if(ev.key==="ArrowUp"){ev.preventDefault();WL_AC_IDX=(WL_AC_IDX-1+WL_AC_ITEMS.length)%WL_AC_ITEMS.length;renderWlAc(t);return}
      if(ev.key==="Enter"||ev.key==="Tab"){ev.preventDefault();applyWlPick(WL_AC_IDX);return}
      if(ev.key==="Escape"){ev.preventDefault();closeWlAc();return}
    }
    if(ev.key=="Tab"){ev.preventDefault();const s=t.selectionStart;t.value=t.value.slice(0,s)+"  "+t.value.slice(t.selectionEnd);t.selectionStart=t.selectionEnd=s+2;t.dispatchEvent(new Event("input",{bubbles:true}))}
  }
});
document.addEventListener("click",ev=>{if(!ev.target.closest("#wl-ac")&&ev.target.id!=="nt-text")closeWlAc()});
document.addEventListener("change",ev=>{if(ev.target.id=="fdoc"&&ev.target.files[0]){docxImport(ev.target.files[0]);ev.target.value=""}
  if(ev.target.id=="acc-prof-fi"&&ev.target.files[0]){
    const f=ev.target.files[0];ev.target.value="";
    (async()=>{
      try{
        const obj=JSON.parse(await f.text());
        if(obj.app!=="meganavigatore_profile"||!obj.account||!obj.account.username)throw"File profilo non valido.";
        const users=AUTH.getUsers();
        users[obj.account.username.toLowerCase()]=obj.account;
        AUTH.saveUsers(users);
        AUTH.cur=obj.account.username;
        AUTH.setSession(AUTH.cur,true);
        if(obj.impostazioni)setCfg(obj.impostazioni);
        if(obj.chiavi_api){
          if(obj.chiavi_api.tmdb)localStorage.setItem("mn_tmdb",obj.chiavi_api.tmdb);
          if(obj.chiavi_api.rb)localStorage.setItem("mn_rb",obj.chiavi_api.rb);
        }
        await bootUserSession(false);
        const ok=okTables(obj.tabelle||{});
        if(Object.keys(ok).length)await replaceAll(ok);
        go("account");
        toast("Profilo "+AUTH.cur+" importato con successo ✓");
      }catch(err){toast(String(err))}
    })();
  }});
function mdToDocx(L,x){const{Paragraph,TextRun,HeadingLevel}=L,HL=[null,HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3,HeadingLevel.HEADING_4,HeadingLevel.HEADING_5,HeadingLevel.HEADING_6];
const runs=s=>String(s).split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[\[[^\]]+\]\])/).filter(Boolean).map(p=>{if(/^\*\*/.test(p))return new TextRun({text:p.slice(2,-2),bold:true});if(/^`/.test(p))return new TextRun({text:p.slice(1,-1),style:"CodiceInline"});if(/^\*/.test(p))return new TextRun({text:p.slice(1,-1),italics:true});if(/^\[\[/.test(p)){const raw=p.slice(2,-2);const cat=resolveCatalogWikilink(raw);const lbl=(cat&&cat.found)?cat.found.x[T[cat.found.n].t]:(cat?cat.query:raw);return new TextRun({text:lbl,underline:{}})}return new TextRun(p)});
const out=[new Paragraph({text:x.titolo||"Senza titolo",heading:HeadingLevel.TITLE})];let code=false;
String(x.testo||"").split("\n").forEach(l=>{let m;if(/^```/.test(l)){code=!code;return}
if(code)out.push(new Paragraph({style:"Codice",children:[new TextRun(l)]}));
else if(m=l.match(/^(#{1,6})\s+(.*)/))out.push(new Paragraph({children:runs(m[2]),heading:HL[m[1].length]}));
else if(m=l.match(/^\s*[-*]\s+(.*)/))out.push(new Paragraph({children:runs(m[1]),bullet:{level:0}}));
else if(m=l.match(/^\s*(\d+)\.\s+(.*)/))out.push(new Paragraph({children:runs(m[1]+". "+m[2]),indent:{left:360}}));
else if(m=l.match(/^>\s?(.*)/))out.push(new Paragraph({children:runs(m[1]),indent:{left:480}}));
else out.push(new Paragraph({children:runs(l)}))});return out}
async function docxExport(){const x=D.note.find(y=>y.id==st.nt);if(!x)return;let L;
try{L=await loadLib("docx",LIB_DOCX,"docx")}catch(err){toast("Libreria Word non caricata: controlla la connessione a internet");return}
const name=(String(x.titolo||"pagina").replace(/[\\/:*?"<>|]+/g,"").trim()||"pagina")+".docx";
await out(name,async()=>await L.Packer.toBlob(new L.Document({styles:{paragraphStyles:[{id:"Codice",name:"Codice",basedOn:"Normal",run:{font:"Consolas",size:20},paragraph:{spacing:{after:0}}}],characterStyles:[{id:"CodiceInline",name:"Codice inline",run:{font:"Consolas"}}]},sections:[{children:mdToDocx(L,x)}]})).then(b=>b.arrayBuffer()))}
function htmlToMd(h){const d=new DOMParser().parseFromString(h,"text/html"),out=[];
const one=c=>{if(c.nodeType==3)return c.textContent;if(c.nodeType!=1)return"";const t=c.tagName.toLowerCase(),i=inl(c);
if((t=="strong"||t=="b")&&i.trim())return"**"+i.trim()+"**";if((t=="em"||t=="i")&&i.trim())return"*"+i.trim()+"*";if(t=="code"&&i.trim())return"`"+i.trim()+"`";if(t=="br")return"\n";return i},
inl=n=>[...n.childNodes].map(one).join("");
const lst=(n,ord,dep)=>{let k=0;[...n.children].forEach(li=>{if(li.tagName.toLowerCase()!="li")return;k++;const subs=[...li.children].filter(c=>/^(ul|ol)$/i.test(c.tagName));
const txt=[...li.childNodes].filter(c=>!(c.nodeType==1&&/^(ul|ol)$/i.test(c.tagName))).map(one).join("").trim().replace(/\n/g," ");
out.push("  ".repeat(dep)+(ord?k+". ":"- ")+txt);subs.forEach(s=>lst(s,/^ol$/i.test(s.tagName),dep+1))})};
[...d.body.children].forEach(n=>{const t=n.tagName.toLowerCase();let m;
if(m=t.match(/^h([1-6])$/)){out.push("","#".repeat(+m[1])+" "+inl(n).trim(),"")}
else if(t=="ul"||t=="ol"){out.push("");lst(n,t=="ol",0);out.push("")}
else if(t=="table"){out.push("");n.querySelectorAll("tr").forEach(tr=>out.push([...tr.children].map(c=>inl(c).trim().replace(/\n/g," ")).join(" | ")));out.push("")}
else if(t=="blockquote")out.push("> "+inl(n).trim(),"");
else if(t=="pre"){if(out[out.length-2]=="```"&&out[out.length-1]==""){out.pop();out.splice(out.length-1,0,n.textContent)}else out.push("```",n.textContent,"```","")}
else out.push(inl(n).trim(),"")});
return out.join("\n").replace(/\n{3,}/g,"\n\n").trim()}
async function docxImport(f){let M;try{M=await loadLib("mammoth",LIB_MAM,"mammoth")}catch(err){toast("Libreria Word non caricata: controlla la connessione a internet");return}
try{const r=await M.convertToHtml({arrayBuffer:await f.arrayBuffer()},{styleMap:["p[style-name='Title'] => h1:fresh","p[style-name='Codice'] => pre","r[style-name='Codice inline'] => code"]});let md=htmlToMd(r.value),ti=f.name.replace(/\.docx$/i,"");const hm=md.match(/^#\s+(.+)\n*/);if(hm){ti=hm[1].trim();md=md.slice(hm[0].length)}await ntNew(ti,md);render();toast("Pagina creata da "+f.name)}catch(err){toast("Impossibile leggere il file Word")}}

