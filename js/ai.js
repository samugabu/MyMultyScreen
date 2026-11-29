function aiState(z){const{n,x}=z;if(n==="libri")return(x.stato_da_leggere||x.da_leggere)?"todo":(x.stato_lettura==="in_lettura"||x.stato_lettura==="pausa")?"progress":"done";if(x.da_guardare)return"todo";if(n==="serie_tv"&&(inProg(x)||(x.stato_progresso&&!x.stato_visione)))return"progress";return"done"}
const AI_SYN={dramma:["dramm"],drammatico:["dramm"],"drama psicologico":["psicolog"],comico:["commedi","comic","divert","ridere"],commedia:["comic","divert","ridere"],"sci-fi":["fantascienza","scifi","sci fi"],spazio:["spazial","spazio"],horror:["paura","spavent","terror"],mistero:["giallo","gialli","investig"],azione:["action"],supereroi:["supereroe","marvel"],storico:["epoca"],crime:["poliziesc","criminal","gangster","mafia"],magia:["stregon","incant"],fantasy:["fantastic"],distopico:["apocalis"],medica:["medic","ospedal","dottor"],animato:["cartoni","cartone","animazion"],adolescenziale:["teen","liceo"],avvocati:["avvocat","legal","tribunal"],documentario:["documentar"],"mitologia greca":["mitolog"],musical:["musica"],bambini:["bimbi","bambin"],"thriller politico":["politic"],"reality show":["reality"],guerra:["guerr"]};
const AI_BK={s1:"Serie brevi (1-2 stagioni)",s2:"Serie medie (3-5 stagioni)",s3:"Serie lunghe (6 o più stagioni)",f1:"Film brevi (sotto 100 minuti)",f2:"Film medi (100-130 minuti)",f3:"Film lunghi (oltre 130 minuti)",b1:"Libri brevi (fino a 350 pagine)",b2:"Libri medi (350-700 pagine)",b3:"Libri lunghi (oltre 700 pagine)"};
const AI_STOP=new Set(["il","lo","la","le","gli","un","uno","una","di","del","della","dei","delle","da","in","su","per","con","che","ed","al","the","of","and","mi","ho","vorrei","voglio","qualcosa","cosa","dammi","trova","cerca","consigliami","consiglia","film","serie","libro","libri"]);
const aiNorm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const aiEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const aiGenres=z=>normGenre(z.x.genere).split(", ").filter(Boolean);
const aiTitle=z=>String(z.x.titolo||z.x.nome||"Senza titolo");
const aiKey=z=>z.n+":"+z.x.id;
const aiCap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const aiF=v=>(+v).toFixed(1);
const aiSeasons=x=>{const t=String(x.lunghezza_stagioni||""),m=t.match(/(\d+)\s*stagion/i);return m?+m[1]:/episod/i.test(t)?1:null};
const aiToks=z=>new Set(aiNorm(aiTitle(z)).split(/[^a-z0-9]+/).filter(t=>t.length>=3&&!AI_STOP.has(t)));
const aiJac=(a,b)=>{if(!a.size||!b.size)return 0;let i=0;a.forEach(t=>{if(b.has(t))i++});return i/(a.size+b.size-i)};
const aiSkipped=()=>new Set(Array.isArray(getCfg().ai_skip)?getCfg().ai_skip:[]);
const aiReal=z=>!PLACEHOLDER_RE.test(aiTitle(z).trim());
const aiMatch=(p,mu)=>Math.max(5,Math.min(97,Math.round(100/(1+Math.exp(-(p-mu)/.9)))));
function aiBucket(z){const x=z.x;if(z.n==="serie_tv"){const s=aiSeasons(x);return s==null?null:s<=2?"s1":s<=5?"s2":"s3"}if(z.n==="libri"){const p=+x.pagine;return p>0?(p<=350?"b1":p<=700?"b2":"b3"):null}const d=+x.durata;return d>0?(d<100?"f1":d<=130?"f2":"f3"):null}
function aiModel(){
  const L=ultimateAll().filter(z=>aiState(z)!=="todo"&&z.x.valutazione!=null&&isFinite(+z.x.valutazione));
  const eff=z=>Math.min(10,+z.x.valutazione+Math.min(+z.x.rewatch||0,6)*.1+(z.x.preferito?.4:0));
  const mu=L.length?L.reduce((a,z)=>a+eff(z),0)/L.length:0,mur=L.length?L.reduce((a,z)=>a+(+z.x.valutazione),0)/L.length:0;
  const grp=fn=>{const m={};L.forEach(z=>{[].concat(fn(z)).filter(Boolean).forEach(k=>{const g=m[k]=m[k]||{n:0,s:0,rs:0};g.n++;g.s+=eff(z);g.rs+=+z.x.valutazione})});Object.values(m).forEach(g=>{g.mean=g.s/g.n;g.rm=g.rs/g.n;g.aff=g.n*(g.mean-mu)/(g.n+3)});return m};
  return{L,mu,mur,genres:grp(aiGenres),plats:grp(z=>z.x.piattaforma||""),cats:grp(z=>z.n),dur:grp(aiBucket)}
}
function aiPredict(z,M){
  const gs=aiGenres(z).filter(g=>M.genres[g]);
  const ag=gs.length?gs.reduce((a,g)=>a+M.genres[g].aff,0)/gs.length:0;
  const ap=z.x.piattaforma&&M.plats[z.x.piattaforma]?M.plats[z.x.piattaforma].aff:0;
  const ac=M.cats[z.n]?M.cats[z.n].aff:0;
  const bk=aiBucket(z),ad=bk&&M.dur[bk]?M.dur[bk].aff:0;
  const ext=z.x.valutazione!=null&&isFinite(+z.x.valutazione)?.3*(+z.x.valutazione-M.mur):0;
  const p=M.mu+ag*1.1+ap*.5+ac*.4+ad*.5+(z.x.preferito?.5:0)+ext;
  const ev=gs.reduce((a,g)=>a+M.genres[g].n,0);
  return{p,ag,ap,ac,ad,gs,ev,known:!!(gs.length||(z.x.piattaforma&&M.plats[z.x.piattaforma])||bk),conf:ev>=25?"alta":ev>=8?"media":"bassa"}
}
function aiWhy(z,P,M){
  const r=[],top=P.gs.map(g=>[g,M.genres[g]]).sort((a,b)=>b[1].aff-a[1].aff)[0];
  if(top&&top[1].aff>=.15)r.push(`Ami ${top[0]}: media ${aiF(top[1].rm)} su ${top[1].n} titoli`);
  else if(top&&top[1].aff<=-.15)r.push(`${aiCap(top[0])} è sotto la tua media (${aiF(top[1].rm)})`);
  if(P.ap>=.15)r.push(`su ${z.x.piattaforma} voti in media ${aiF(M.plats[z.x.piattaforma].rm)}`);
  if(P.ad>=.15)r.push("formato in linea con ciò che apprezzi");
  if(z.x.preferito)r.push("tra i tuoi preferiti");
  return r.length?r.slice(0,3).join(" · "):"profilo neutro rispetto ai tuoi gusti"
}
function aiDiversify(list,k){
  const out=[],used={},pool=list.slice();
  while(out.length<k&&pool.length){let bi=0,bs=-1e9;pool.forEach((c,i)=>{const g=c.P.gs[0]||"",s=c.P.p-(used[g]||0)*.2-(used[c.z.n]||0)*.1;if(s>bs){bs=s;bi=i}});const c=pool.splice(bi,1)[0],g=c.P.gs[0]||"";out.push(c);used[g]=(used[g]||0)+1;used[c.z.n]=(used[c.z.n]||0)+1}
  return out
}
function aiRewatch(M){
  const now=Date.now();
  return M.L.filter(z=>aiState(z)==="done"&&aiReal(z)).map(z=>{const x=z.x,r=+x.valutazione,rw=+x.rewatch||0,d=Date.parse(x.data_fine||x.data_visione||""),mesi=isFinite(d)?(now-d)/2629800000:null;return{z,r,rw,mesi,s:r+(x.preferito?.5:0)-Math.min(rw,8)*.3+(mesi!=null?Math.min(mesi,36)/36*.8:0)}}).filter(o=>o.r>=Math.max(8,M.mur)).sort((a,b)=>b.s-a.s).slice(0,8)
}
function aiSimilar(key){
  const all=ultimateAll(),base=all.find(z=>aiKey(z)===key);if(!base)return[];
  const df={};all.forEach(z=>aiGenres(z).forEach(g=>df[g]=(df[g]||0)+1));
  const idf=g=>Math.log((all.length+1)/(df[g]||1))+.2,bg=aiGenres(base),bt=aiToks(base);
  return all.filter(z=>aiKey(z)!==key&&aiReal(z)).map(z=>{const g=aiGenres(z),uni=new Set([...g,...bg]),num=g.filter(a=>bg.includes(a)).reduce((a,t)=>a+idf(t),0),den=[...uni].reduce((a,t)=>a+idf(t),0)||1;let s=num/den;if(z.n===base.n)s+=.08;if(base.x.piattaforma&&z.x.piattaforma===base.x.piattaforma)s+=.06;const tj=aiJac(bt,aiToks(z));s+=tj*.5;const bb=aiBucket(base);if(bb&&bb===aiBucket(z))s+=.05;return{z,s,tj,sg:g.filter(a=>bg.includes(a))}}).filter(o=>o.s>=.2).sort((a,b)=>b.s-a.s).slice(0,8)
}
function aiInsights(M,all){
  const o=[],gs=Object.entries(M.genres).filter(([,g])=>g.n>=3).sort((a,b)=>b[1].aff-a[1].aff);
  if(gs.length){const[g,v]=gs[0];o.push(`Il tuo genere forte è ${g}: media ${aiF(v.rm)} su ${v.n} titoli.`)}
  const low=gs.filter(([,v])=>v.aff<=-.15).slice(-1)[0];if(low)o.push(`Sei più severo con ${low[0]}: media ${aiF(low[1].rm)} su ${low[1].n} titoli.`);
  const ps=Object.entries(M.plats).filter(([k,v])=>k&&v.n>=5).sort((a,b)=>b[1].rm-a[1].rm);
  if(ps.length>1&&ps[0][1].rm-ps[ps.length-1][1].rm>=.3)o.push(`Su ${ps[0][0]} voti di più (${aiF(ps[0][1].rm)}) che su ${ps[ps.length-1][0]} (${aiF(ps[ps.length-1][1].rm)}).`);
  const cs=Object.entries(M.cats).filter(([,v])=>v.n>=5).sort((a,b)=>b[1].rm-a[1].rm);
  if(cs.length>1&&cs[0][1].rm-cs[cs.length-1][1].rm>=.3)o.push(`${T[cs[0][0]].n} ti convince più di ${T[cs[cs.length-1][0]].n}: media ${aiF(cs[0][1].rm)} contro ${aiF(cs[cs.length-1][1].rm)}.`);
  const bk=Object.entries(M.dur).filter(([,v])=>v.n>=5).sort((a,b)=>b[1].aff-a[1].aff)[0];
  if(bk&&bk[1].aff>=.1)o.push(`Formato preferito: ${AI_BK[bk[0]].toLowerCase()}, media ${aiF(bk[1].rm)}.`);
  const rw=M.L.slice().sort((a,b)=>(+b.x.rewatch||0)-(+a.x.rewatch||0))[0];
  if(rw&&(+rw.x.rewatch||0)>=2)o.push(`Il titolo che hai rivisto di più è ${aiTitle(rw)}: ${rw.x.rewatch} volte.`);
  const ex=Object.entries(M.genres).filter(([,v])=>v.n>=2&&v.n<=3&&v.mean>=M.mu+.5).sort((a,b)=>b[1].mean-a[1].mean)[0];
  if(ex)o.push(`Hai visto solo ${ex[1].n} ${ex[1].n==1?"titolo":"titoli"} di ${ex[0]} ma lo valuti ${aiF(ex[1].rm)}: vale la pena esplorarlo.`);
  const gap=all.filter(z=>aiState(z)==="todo"&&aiReal(z)&&!aiGenres(z).length&&!z.x.piattaforma).length;
  if(gap)o.push(`${gap} ${gap==1?"titolo da guardare non ha":"titoli da guardare non hanno"} genere né piattaforma: completando le schede i consigli diventano più precisi.`);
  return o
}
function aiParse(q){
  let s=" "+aiNorm(q).replace(/[,;:!?()"]/g," ").replace(/\s+/g," ")+" ";
  const p={labels:[],genres:[],plats:[],cats:[]},lib=ultimateAll(),mins=(v,u)=>{v=+String(v).replace(",",".");return /^(ore|ora|h)$/.test(u)?Math.round(v*60):Math.round(v)};
  let m;
  if(m=s.match(/\b(?:ho|abbiamo|ci sono)\s+(\d+(?:[.,]\d+)?)\s*(min|minuti|ore|ora|h)\b/)){p.maxD=mins(m[1],m[2]);p.labels.push("fino a "+p.maxD+" min");s=s.replace(m[0]," ")}
  else if(m=s.match(/\b(?:sotto|meno di|massimo|max|entro|non oltre|fino a)\s+(\d+(?:[.,]\d+)?)\s*(min|minuti|ore|ora|h)\b/)){p.maxD=mins(m[1],m[2]);p.labels.push("fino a "+p.maxD+" min");s=s.replace(m[0]," ")}
  if(m=s.match(/\b(?:sopra|piu di|oltre|minimo|almeno)\s+(\d+(?:[.,]\d+)?)\s*(min|minuti|ore|ora|h)\b/)){p.minD=mins(m[1],m[2]);p.labels.push("almeno "+p.minD+" min");s=s.replace(m[0]," ")}
  if(m=s.match(/\b(?:voto|sopra|almeno|oltre|piu di|maggiore di|superiore a)\s+(?:a\s+)?(\d{1,2}(?:[.,]\d)?)\b/)){p.minR=+m[1].replace(",",".");if(p.minR<=10){p.labels.push("voto da "+p.minR);s=s.replace(m[0]," ")}else p.minR=undefined}
  if(/\b(breve|brevi|corto|corti|veloce|veloci|rapido|rapidi|leggero|leggeri)\b/.test(s)){p.short=1;p.labels.push("breve")}
  if(/\b(lungo|lunga|lunghi|lunghe|epico|epici|maratona|impegnativo)\b/.test(s)){p.long=1;p.labels.push("lungo")}
  if(/\b(film|films|pellicola|pellicole|lungometraggi?)\b/.test(s))p.cats.push("film");
  if(/\b(serie|telefilm|show|stagioni?)\b/.test(s))p.cats.push("serie_tv");
  if(/\b(anime|animazion[ei]|cartoni|cartone|animati)\b/.test(s))p.cats.push("animazione");
  if(/\b(libro|libri|romanzo|romanzi|leggere)\b/.test(s))p.cats.push("libri");
  p.cats.forEach(c=>p.labels.push(T[c].n.toLowerCase()));
  if(/\b(rivedere|rivedibili|rivederli|rivederlo|rewatch)\b/.test(s)){p.scope="done";p.mode="rewatch";p.labels.push("da rivedere")}
  else if(/\b(da guardare|da vedere|da leggere|non visti|non ho visto|mai visti|nuovi|scoprire|novita)\b/.test(s)){p.scope="todo";p.labels.push("da guardare")}
  else if(/\b(in corso|riprendere|iniziat[ei]|lasciat[ei]|a meta|in pausa)\b/.test(s)){p.scope="progress";p.labels.push("in corso")}
  else if(/\b(gia visti|visti|gia letti|letti)\b/.test(s)){p.scope="done";p.labels.push("già visti")}
  if(/\b(peggiori|peggiore|brutti|brutto|flop|delusioni|delusione)\b/.test(s)){p.worst=1;p.labels.push("peggiori")}
  else if(/\b(migliori|migliore|top|capolavori|capolavoro|belli|bei|bello|ottimi|ben votati)\b/.test(s)){p.best=1;if(p.minR==null)p.minR=8.5;p.labels.push("migliori")}
  [...new Set(lib.flatMap(aiGenres))].forEach(g=>{
    const gn=aiNorm(g),stem=/[aeio]$/.test(gn)?gn.slice(0,-1):gn;
    const ex=new RegExp("(^|[^a-z0-9])"+aiEsc(stem)+"[aeio]{0,2}(?=$|[^a-z0-9])").test(s);
    const sy=(AI_SYN[gn]||[]).some(w=>new RegExp("(^|[^a-z0-9])"+aiEsc(w)).test(s));
    if(ex||sy){p.genres.push(g);p.labels.push(g)}
  });
  [...new Set(lib.map(z=>z.x.piattaforma).filter(Boolean))].forEach(pl=>{
    const w=aiNorm(pl).split(" ")[0];
    if(w.length>=3&&new RegExp("(^|[^a-z0-9])"+aiEsc(w)+(w.length>=5?"[a-z]*":"")+"(?=$|[^a-z0-9])").test(s)){p.plats.push(pl);p.labels.push(pl)}
  });
  return p
}
function aiRun(q,M,skip,drop){
  drop=drop||[];const d=k=>drop.includes(k),p=aiParse(q);
  let L=ultimateAll().filter(aiReal);
  if(!p.labels.length){
    const tk=aiNorm(q).split(/[^a-z0-9]+/).filter(t=>t.length>=3&&!AI_STOP.has(t));
    if(!tk.length)return{p,list:[],total:0,note:"Scrivi un genere, una piattaforma, una durata o parte di un titolo."};
    L=L.filter(z=>{const h=aiNorm(aiTitle(z)+" "+(z.x.genere||"")+" "+(z.x.piattaforma||""));return tk.every(t=>h.includes(t))});
    p.title=1;p.labels.push("ricerca nei titoli")
  }
  if(p.cats.length&&!d("cats"))L=L.filter(z=>p.cats.includes(z.n));
  if(p.genres.length&&!d("genres"))L=L.filter(z=>aiGenres(z).some(g=>p.genres.includes(g)));
  if(p.plats.length&&!d("plats"))L=L.filter(z=>p.plats.includes(z.x.piattaforma));
  if(!d("dur")){
    const dur=z=>z.n==="serie_tv"?(+z.x.durata_episodio||null):z.n==="libri"?null:(+z.x.durata||null);
    if(p.maxD!=null)L=L.filter(z=>{const m=dur(z);return m!=null&&m<=p.maxD});
    if(p.minD!=null)L=L.filter(z=>{const m=dur(z);return m!=null&&m>=p.minD});
    if(p.short)L=L.filter(z=>{if(z.n==="serie_tv"){const n=aiSeasons(z.x);return n!=null&&n<=2}if(z.n==="libri"){const g=+z.x.pagine;return g>0&&g<=350}const m=+z.x.durata;return m>0&&m<=100});
    if(p.long)L=L.filter(z=>{if(z.n==="serie_tv"){const n=aiSeasons(z.x);return n!=null&&n>=6}if(z.n==="libri")return(+z.x.pagine||0)>=700;return(+z.x.durata||0)>=140})
  }
  if(!d("rating")){
    if(p.minR!=null)L=L.filter(z=>z.x.valutazione!=null&&+z.x.valutazione>=p.minR);
    if(p.worst)L=L.filter(z=>z.x.valutazione!=null&&+z.x.valutazione<=7)
  }
  L=L.filter(z=>!(aiState(z)==="todo"&&skip.has(aiKey(z))));
  let pool=L,note="";
  if(p.title)pool=L;
  else if(p.scope&&!d("scope"))pool=L.filter(z=>aiState(z)===p.scope);
  else{const open=L.filter(z=>aiState(z)!=="done");if(open.length)pool=open;else if(L.length)note="Non ci sono titoli da guardare con questi criteri: ecco quelli già visti."}
  const list=pool.map(z=>{const s=aiState(z);let rv;if(p.worst)rv=-(+z.x.valutazione||99);else if(s==="done")rv=(+z.x.valutazione||0)-(p.mode==="rewatch"?Math.min(+z.x.rewatch||0,8)*.3:0);else rv=aiPredict(z,M).p+(p.title?100:0);return{z,s,rv}}).sort((a,b)=>b.rv-a.rv);
  if(!d("dur")&&(p.maxD!=null||p.minD!=null)&&list.length)note=(note?note+" ":"")+"Considero solo i titoli con durata registrata.";
  return{p,list:list.slice(0,8),total:list.length,note}
}
function aiRow(z,right,why,acts){
  const c=z.x.copertina?`<img class="ult-poster" loading="lazy" src="${e(String(z.x.copertina).replace("/w154/","/w185/"))}" alt="">`:`<div class="ult-poster"></div>`;
  return `<div class="ult-result">${c}<div><b>${e(aiTitle(z))}</b><div><small>${e(T[z.n].n)} · ${e(why)}</small></div>${acts?`<div class="row" style="margin-top:6px">${acts}</div>`:""}</div><span class="ult-score">${right}</span></div>`
}
function aiSel(k,opts,all,val){return `<select data-k="${k}"><option value="">${e(all)}</option>${opts.map(([v,l])=>`<option value="${e(v)}"${val===v?" selected":""}>${e(l)}</option>`).join("")}</select>`}
function aiAnswer(q,M,skip){
  const r=aiRun(q,M,skip),p=r.p,chips=p.labels.map(l=>`<span class="ult-badge">${e(aiCap(l))}</span>`).join("");
  const rows=r.list.map(o=>{
    const z=o.z,x=z.x,rt=x.valutazione!=null?"★ "+aiF(x.valutazione):"",btn=`<button type="button" data-detopen="${aiKey(z)}">Scheda</button>`;
    if(o.s==="done"){const rw=+x.rewatch||0;return aiRow(z,rt||"Visto",["già visto",rw?`rivisto ${rw} ${rw==1?"volta":"volte"}`:"mai rivisto",x.piattaforma||""].filter(Boolean).join(" · "),btn)}
    const P=aiPredict(z,M);return aiRow(z,P.known?aiMatch(P.p,M.mu)+"%":"Da scoprire",(o.s==="progress"?"in corso":"da guardare")+(P.known?" · "+aiWhy(z,P,M):" · mancano genere e piattaforma"),btn)
  }).join("");
  let hints="";
  if(!r.total&&!p.title&&p.labels.length>1){
    const act=[["plats",p.plats.length,p.plats.join(", ")],["genres",p.genres.length,p.genres.join(", ")],["cats",p.cats.length,p.cats.map(c=>T[c].n).join(", ")],["dur",p.maxD!=null||p.minD!=null||p.short||p.long,"il filtro sulla durata"],["rating",p.minR!=null||p.worst,"il filtro sul voto"],["scope",p.scope,"il filtro sullo stato"]];
    const h=[];act.filter(a=>a[1]).forEach(a=>{const t=aiRun(q,M,skip,[a[0]]).total;if(t)h.push(`Senza ${e(a[2])} troverei ${t} ${t==1?"risultato":"risultati"}.`)});
    if(h.length)hints=`<p><small>${h.slice(0,2).join(" ")}</small></p>`
  }
  return `<div style="margin-top:12px">${chips?`<div>${chips}</div>`:""}${r.note?`<p><small>${e(r.note)}</small></p>`:""}${rows||`<p>Nessun risultato${chips?" con questi criteri":""}. Prova con meno filtri o con parole diverse.</p>${hints}`}${r.total>8?`<p><small>Mostro 8 risultati su ${r.total}.</small></p>`:""}</div>`
}
function aiAct(b){
  const k=b.dataset.ai;
  if(k==="skip"){const l=aiSkipped(),key=b.dataset.key;l.add(key);setCfg({ai_skip:[...l]});render();toastUndo("Non lo suggerirò più",async()=>{const m=aiSkipped();m.delete(key);setCfg({ai_skip:[...m]});render()})}
  else if(k==="unskipall"){setCfg({ai_skip:[]});render()}
  else if(k==="ask"){const i=document.querySelector("[data-k=aiq]");st.aiq=i?i.value.trim():"";render()}
  else if(k==="ex"){st.aiq=b.dataset.q;render()}
  else if(k==="more"){st.aiN=st.aiN===30?12:30;render()}
}
function ultimateAI(){
  const M=aiModel(),skip=aiSkipped(),all=ultimateAll(),cat=st.aic||"",plat=st.aip||"",N=st.aiN===30?30:12;
  const rel=M.L.length>=40?"alta":M.L.length>=15?"media":"bassa";
  const gTop=Object.entries(M.genres).filter(([,g])=>g.n>=3).sort((a,b)=>b[1].aff-a[1].aff)[0],pTop=Object.entries(M.plats).filter(([k,v])=>k&&v.n>=5).sort((a,b)=>b[1].aff-a[1].aff)[0];
  const ex=[gTop?"film "+gTop[0]:"film fantasy",pTop?"serie su "+pTop[0]:"serie da guardare","ho 90 minuti","da rivedere voto sopra 9","film breve commedia"];
  const hero=`<section class="ult-hero"><div class="ult-kicker">Analisi locale</div><h2>AI locale</h2><p>Studia le tue valutazioni, i generi, le piattaforme e le durate per consigliarti cosa guardare, cosa rivedere e cosa esplorare. Tutto avviene nel browser: nessun dato lascia il tuo dispositivo.</p><div class="ult-tools"><button type="button" data-pk="1">Cosa guardo stasera?</button>${skip.size?`<button type="button" data-ai="unskipall">Ripristina ${skip.size} ${skip.size==1?"nascosto":"nascosti"}</button>`:""}</div></section><div class="ult-stat"><div><b>${M.L.length}</b><small>titoli valutati</small></div><div><b>${M.L.length?aiF(M.mur):"–"}</b><small>voto medio</small></div><div><b>${Object.keys(M.genres).length}</b><small>generi analizzati</small></div><div><b style="text-transform:capitalize">${rel}</b><small>affidabilità del profilo</small></div></div>`;
  const ask=`<div class="ult-panel"><h3>Chiedi all'AI</h3><p><small>Scrivi cosa cerchi con parole tue: genere, piattaforma, durata, voto, oppure se vuoi qualcosa da guardare o da rivedere.</small></p><div class="row"><input data-k="aiq" type="search" style="flex:1;min-width:200px" placeholder="Es. film breve fantasy su Netflix" value="${e(st.aiq||"")}"><button class="pri" type="button" data-ai="ask">Chiedi</button></div><div style="margin-top:8px">${ex.map(q=>`<button type="button" class="wl-cat" style="--wc:#64748b;font-size:.78rem;padding:2px 10px;margin:2px" data-ai="ex" data-q="${e(q)}">${e(q)}</button>`).join("")}</div>${st.aiq?aiAnswer(st.aiq,M,skip):""}</div>`;
  const cands=all.filter(z=>aiState(z)==="todo"&&aiReal(z)&&!skip.has(aiKey(z))&&(!cat||z.n===cat)&&(!plat||z.x.piattaforma===plat)).map(z=>({z,P:aiPredict(z,M)}));
  const known=cands.filter(c=>c.P.known).sort((a,b)=>b.P.p-a.P.p),unknown=cands.filter(c=>!c.P.known);
  const recs=aiDiversify(known,N);
  const filt=`<div class="row" style="margin-bottom:8px">${aiSel("aic",[["film","Film"],["serie_tv","Serie TV"],["animazione","Animazione"],["libri","Libri"]],"Tutte le categorie",cat)}${aiSel("aip",[...new Set(all.map(z=>z.x.piattaforma).filter(Boolean))].sort().map(v=>[v,v]),"Tutte le piattaforme",plat)}</div>`;
  const recRows=recs.map(c=>aiRow(c.z,aiMatch(c.P.p,M.mu)+"%",aiWhy(c.z,c.P,M)+" · affidabilità "+c.P.conf,`<button type="button" data-detopen="${aiKey(c.z)}">Scheda</button><button type="button" data-ai="skip" data-key="${aiKey(c.z)}">Non mi interessa</button>`)).join("");
  const unkRows=unknown.slice(0,6).map(c=>aiRow(c.z,"Senza dati","mancano genere e piattaforma",`<button type="button" data-ed="${c.z.x.id}" data-t="${c.z.n}">Completa scheda</button><button type="button" data-ai="skip" data-key="${aiKey(c.z)}">Non mi interessa</button>`)).join("");
  const recPanel=`<div class="ult-panel"><h3>Consigli per te</h3><p><small>Titoli da guardare o leggere, ordinati in base a quanto somigliano a ciò che hai amato. La percentuale indica la compatibilità stimata.</small></p>${filt}${recRows||(cands.length?`<p>Nessun titolo da guardare ha dati sufficienti per stimare la compatibilità.</p>`:`<p>Nessun titolo da guardare con questi filtri. Aggiungine alcuni o contrassegnali come da guardare.</p>`)}${known.length>N||st.aiN===30?`<p><button type="button" data-ai="more">${st.aiN===30?"Mostra meno":"Mostra altri"}</button></p>`:""}${unknown.length?`<h4 style="margin:14px 0 4px">Senza dati sufficienti (${unknown.length})</h4><p><small>Per questi titoli non conosco genere né piattaforma, quindi non posso stimare la compatibilità.</small></p>${unkRows}${unknown.length>6?`<p><small>…e altri ${unknown.length-6}.</small></p>`:""}`:""}</div>`;
  const prog=all.filter(z=>aiState(z)==="progress"&&aiReal(z)).map(z=>({z,P:aiPredict(z,M)})).sort((a,b)=>b.P.p-a.P.p).slice(0,5);
  const progPanel=prog.length?`<div class="ult-panel"><h3>Da riprendere</h3>${prog.map(o=>aiRow(o.z,o.z.x.valutazione!=null?"★ "+aiF(o.z.x.valutazione):"",(typeof progLine==="function"&&progLine(o.z.x))||(o.z.x.stato_progresso&&!o.z.x.stato_visione?"fermo a "+o.z.x.stato_progresso:(o.z.x.stato_visione==="pausata"||o.z.x.stato_lettura==="pausa"?"in pausa":"in corso")),`<button type="button" data-detopen="${aiKey(o.z)}">Scheda</button>`)).join("")}</div>`:"";
  const rw=aiRewatch(M);
  const rwPanel=`<div class="ult-panel"><h3>Da rivedere</h3><p><small>I tuoi titoli più amati che non vedi da più tempo o che hai rivisto meno.</small></p>${rw.length?rw.map(o=>aiRow(o.z,"★ "+aiF(o.r),[o.rw?`rivisto ${o.rw} ${o.rw==1?"volta":"volte"}`:"mai rivisto",o.mesi!=null&&o.mesi>=6?`ultima visione ${Math.round(o.mesi)} mesi fa`:"",o.z.x.piattaforma||""].filter(Boolean).join(" · "),`<button type="button" data-detopen="${aiKey(o.z)}">Scheda</button>`)).join(""):`<p>Servono più titoli valutati con voti alti per suggerire cosa rivedere.</p>`}</div>`;
  const simOpts=M.L.filter(z=>aiReal(z)).sort((a,b)=>(+b.x.valutazione)-(+a.x.valutazione)||aiTitle(a).localeCompare(aiTitle(b),"it")).slice(0,80).map(z=>[aiKey(z),aiTitle(z)+" (★ "+aiF(z.x.valutazione)+")"]);
  const simKey=st.aisim||"",simBase=simKey?all.find(z=>aiKey(z)===simKey):null,sim=simBase?aiSimilar(simKey):[];
  const simPanel=`<div class="ult-panel"><h3>Se ti è piaciuto…</h3><p><small>Scegli un titolo e trovo i più simili per generi, saga, piattaforma e durata.</small></p><div class="row" style="margin-bottom:8px">${aiSel("aisim",simOpts,"Scegli un titolo",simKey)}${simBase&&simBase.x.tmdb_id?`<button type="button" data-rec="${simBase.x.id}" data-t="${simBase.n}">Cerca altri su TMDB</button>`:""}</div>${simBase?(sim.length?sim.map(o=>aiRow(o.z,Math.round(Math.min(o.s/1.69,1)*100)+"%",[aiState(o.z)==="todo"?"da guardare":o.z.x.valutazione!=null?"già visto ★ "+aiF(o.z.x.valutazione):"già visto",o.sg.length?"in comune: "+o.sg.slice(0,3).join(", "):"",o.tj>0?"stessa saga o titolo simile":""].filter(Boolean).join(" · "),`<button type="button" data-detopen="${aiKey(o.z)}">Scheda</button>`)).join(""):`<p>Non ho trovato titoli abbastanza simili nella tua collezione.</p>`):""}</div>`;
  const bar=(l,v,n)=>`<div class="br"><span>${e(l)}${n?` <small>(${n})</small>`:""}</span><i style="--w:${Math.max(4,v*10)}%"></i><b>${aiF(v)}</b></div>`;
  const gl=Object.entries(M.genres).filter(([,g])=>g.n>=2),love=gl.filter(([,g])=>g.aff>0).sort((a,b)=>b[1].aff-a[1].aff).slice(0,6),hard=gl.filter(([,g])=>g.aff<0&&g.n>=3).sort((a,b)=>a[1].aff-b[1].aff).slice(0,3);
  const pl=Object.entries(M.plats).filter(([k,v])=>k&&v.n>=3).sort((a,b)=>b[1].rm-a[1].rm).slice(0,5),ct=Object.entries(M.cats).filter(([,v])=>v.n>=2).sort((a,b)=>b[1].rm-a[1].rm),du=Object.entries(M.dur).filter(([,v])=>v.n>=3).sort((a,b)=>b[1].rm-a[1].rm).slice(0,4);
  const ins=aiInsights(M,all);
  const prof=M.L.length?`<div class="ult-panel"><h3>Il tuo profilo di gusto</h3>${ins.length?`<ul style="margin:6px 0 12px 18px">${ins.map(t=>`<li>${e(t)}</li>`).join("")}</ul>`:""}<div class="two"><div class="pn"><h4>Generi che ami</h4>${love.map(([g,v])=>bar(aiCap(g),v.rm,v.n)).join("")||"<small>Servono più valutazioni.</small>"}${hard.length?`<h4 style="margin-top:12px">Generi che ti convincono meno</h4>${hard.map(([g,v])=>bar(aiCap(g),v.rm,v.n)).join("")}`:""}</div><div class="pn"><h4>Piattaforme</h4>${pl.map(([k,v])=>bar(k,v.rm,v.n)).join("")||"<small>Servono più dati.</small>"}<h4 style="margin-top:12px">Formati</h4>${ct.map(([k,v])=>bar(T[k].n,v.rm,v.n)).join("")}${du.length?`<h4 style="margin-top:12px">Durata</h4>${du.map(([k,v])=>bar(AI_BK[k],v.rm,v.n)).join("")}`:""}</div></div><p><small>Le barre mostrano il tuo voto medio. Tra parentesi il numero di titoli su cui si basa.</small></p></div>`:`<div class="ult-panel"><h3>Il tuo profilo di gusto</h3><p>Inserisci qualche valutazione e il genere dei titoli: il profilo si costruisce da solo.</p></div>`;
  const how=`<div class="ult-panel"><h3>Come ragiona</h3><p>Ogni genere, piattaforma, formato e durata riceve un punteggio in base a quanto i titoli che ci appartengono superano o restano sotto la tua media, con un correttivo che dà meno peso ai campioni piccoli. I rewatch e i preferiti contano come segnali di gradimento. Per i titoli da guardare combino questi punteggi in una stima del voto che daresti e la trasformo in compatibilità. L'elenco finale evita di proporre troppi titoli dello stesso genere.</p><p><small>Sono regole trasparenti, non un modello generativo. Quando mancano genere e piattaforma non posso stimare nulla, per questo ti segnalo quali schede completare. I titoli che nascondi con "Non mi interessa" non vengono più proposti nei consigli.</small></p></div>`;
  return hero+ask+recPanel+progPanel+rwPanel+simPanel+prof+how
}
