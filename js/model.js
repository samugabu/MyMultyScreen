async function dbPut(n,x){if(idb)x.id=await req(store(n,"readwrite").put(x));else if(!x.id)x.id=Math.max(0,...D[n].map(y=>y.id))+1;touch();refreshTaste();return x}
async function dbDel(n,id){if(idb)await req(store(n,"readwrite").delete(id));touch();refreshTaste()}
async function replaceAll(data){for(const n of [...names,...EXTRA]){if(!Array.isArray(data[n]))continue;const rows=data[n].map((r,i)=>({...r,id:r.id||i+1}));if(idb){await req(store(n,"readwrite").clear());const tx=idb.transaction(n,"readwrite");rows.forEach(r=>tx.objectStore(n).put(r));await new Promise(ok=>{tx.oncomplete=ok;tx.onerror=ok})}D[n]=rows}touch();refreshTaste()}
async function savP(p){await dbPut("progetti",p);D.progetti=D.progetti.map(x=>x.id==p.id?p:x)}
const curP=()=>D.progetti.find(p=>p.id==st.pj);
const pct=p=>p.attivita.length?Math.round(p.attivita.filter(a=>a.stato=="done").length/p.attivita.length*100):0;
const allSagas=()=>[...new Set(names.flatMap(n=>D[n].map(x=>x.saga).filter(Boolean)))].sort((a,b)=>a.localeCompare(b,"it"));
const doneOf=(n,x)=>n=="lego"?x.costruito:n=="libri"?!x.stato_da_leggere&&!inLettura(x):!x.da_guardare&&!(n=="serie_tv"&&(x.stato_visione=="in_visione"||x.stato_visione=="pausata"));
const sagaItems=s=>names.map(n=>[n,D[n].filter(x=>x.saga==s)]).filter(a=>a[1].length);
const sagaStats=it=>{const t=it.reduce((s,[n,a])=>s+a.length,0),d=it.reduce((s,[n,a])=>s+a.filter(x=>doneOf(n,x)).length,0);return{t,d,p:t?Math.round(d/t*100):0}};
const epMin=x=>+x.durata_episodio>0?+x.durata_episodio:60;
const epMatch=x=>String(x.lunghezza_stagioni||"").match(/(\d+)\s*(stagion|episod)/i);
const seasonEps=x=>{const a=Array.isArray(x.episodi_stagioni)?x.episodi_stagioni:[],m=epMatch(x);if(m&&/^e/i.test(m[2])&&!a.some(v=>v>0))return[+m[1]];const n=Math.max(a.length,m&&/^s/i.test(m[2])?+m[1]:0);return Array.from({length:n},(_,i)=>a[i]>0?a[i]:10)};
const epTot=x=>seasonEps(x).reduce((s,v)=>s+v,0);
const epExact=x=>{const a=Array.isArray(x.episodi_stagioni)?x.episodi_stagioni:[],m=epMatch(x);if(m&&/^e/i.test(m[2]))return true;const n=m?+m[1]:a.length;return n>0&&a.length>=n&&a.slice(0,n).every(v=>v>0)};
const skm=x=>epTot(x)*epMin(x);
const inProg=x=>x.stato_visione=="in_visione"||x.stato_visione=="pausata";
const epWatched=x=>{if(x.da_guardare)return 0;const t=epTot(x);if(!inProg(x))return t;const S=+x.prog_stagione||0,E=+x.prog_episodio||0;if(!S&&!E)return 0;const a=seasonEps(x);let w=E;for(let i=0;i<S-1;i++)w+=a[i]||0;return Math.min(w,t)};
const wm=x=>epWatched(x)*epMin(x);
const remOf=(n,x)=>doneOf(n,x)?0:n=="serie_tv"?skm(x)-wm(x):durOf(n,x);
const progLine=x=>{if(!inProg(x))return null;const S=+x.prog_stagione||0,E=+x.prog_episodio||0;if(!S&&!E)return null;return"S"+(S||1)+" E"+E+" · "+epWatched(x)+"/"+epTot(x)+" episodi"};
const epInfo=x=>{if(!(Array.isArray(x.episodi_stagioni)&&x.episodi_stagioni.some(v=>v>0)))return null;const a=x.episodi_stagioni,m=epMatch(x),n=Math.max(a.length,m&&/^s/i.test(m[2])?+m[1]:0),u=n-a.filter(v=>v>0).length;return(u?"≈ ":"")+epTot(x)+" episodi"+(u?` (${u} stagion${u==1?"e":"i"} stimat${u==1?"a":"e"})`:"")+" · "+fhm(skm(x))};
const durOf=(n,x)=>isFilm(n)?(x.durata||0):n=="serie_tv"?skm(x):0;
const grpOf=(it,n)=>(it.find(a=>a[0]==n)||[0,[]])[1].slice().sort((x,y)=>x.id-y.id);
const watchList=it=>["film","animazione","serie_tv"].flatMap(n=>grpOf(it,n).map(x=>[n,x]));
const missingOf=it=>[...watchList(it).filter(([n,x])=>!doneOf(n,x)),...grpOf(it,"libri").filter(x=>!doneOf("libri",x)).map(x=>["libri",x])];
const inLettura=x=>x.stato_lettura=="in_lettura"||x.stato_lettura=="pausa";
const pagesRead=x=>x.stato_da_leggere?0:inLettura(x)?Math.min(+x.pagina_corrente||0,+x.pagine||Infinity):(+x.pagine||0);
const bkLine=x=>inLettura(x)&&+x.pagina_corrente>0?"pagina "+x.pagina_corrente+(x.pagine?"/"+x.pagine+" · "+Math.min(100,Math.round(x.pagina_corrente/x.pagine*100))+"%":""):null;
const PRI=x=>({alta:3,media:2,bassa:1})[x.priorita]||0;

let HASH_LOCK=false;
function syncHash(){if(HASH_LOCK)return;let h="#"+st.tab;if(st.tab=="saghe"&&st.sg)h+="/"+encodeURIComponent(st.sg);else if(st.tab=="progetti"&&st.pj)h+="/"+st.pj;else if(st.tab=="codice"&&st.nt)h+="/"+st.nt;if(location.hash!==h)history.replaceState(null,"",h)}
function readHash(){const raw=location.hash.replace(/^#/,"");if(!raw)return null;const[tab,...rest]=raw.split("/"),sub=rest.join("/");const valid=["home",...names,"incorso","saghe","statistiche","controlla","progetti","codice","account"];if(!valid.includes(tab))return null;return{tab,sub:sub?decodeURIComponent(sub):null}}
window.addEventListener("hashchange",()=>{const h=readHash();if(!h)return;HASH_LOCK=true;go(h.tab,true);if(h.tab=="saghe"&&h.sub){st.sg=h.sub;render()}else if(h.tab=="progetti"&&h.sub){st.pj=+h.sub;render()}else if(h.tab=="codice"&&h.sub){st.nt=+h.sub;render()}HASH_LOCK=false});
function go(k,keepQ){clearBulkSel();if(names.includes(k))LASTC=k;const prevQ=keepQ?st.q:"";const vm=getCfg().view_mode||"grid";st={tab:k,q:prevQ,g:"",p:"",s:0,o:"t",n:24,vm};if(!keepQ)$("#q").value="";syncHash();render();enterAnim(k)}
function list(){const n=st.tab,t=T[n],q=st.q.toLowerCase();let a=D[n].slice();
if(q)a=a.filter(x=>Object.values(x).join(" ").toLowerCase().includes(q));
if(st.g)a=a.filter(x=>(x.genere||"").split(",").map(s=>s.trim()).includes(st.g));
if(st.p)a=a.filter(x=>x.piattaforma==st.p);if(st.sa)a=a.filter(x=>x.saga==st.sa);
const p=SX(t)[st.s][1];if(p)a=a.filter(p);
const U={g:1,s:7,m:30,a:365,o:1/24},dur=x=>{if(x.durata!=null)return x.durata;if(x.giorni_lettura!=null)return x.giorni_lettura;const m=String(x.tempo_visione||"").match(/(\d+)\s*(giorn|settiman|mes|ann|or)/i);return m?+m[1]*U[m[2][0].toLowerCase()]:null},ti=(x,y)=>String(x[t.t]).localeCompare(y[t.t],"it"),K={t:ti,v:(x,y)=>(y.valutazione??-1)-(x.valutazione??-1)||ti(x,y),g:(x,y)=>(x.genere||"~").localeCompare(y.genere||"~","it")||ti(x,y),d:(x,y)=>(dur(x)??1e9)-(dur(y)??1e9)||ti(x,y),p:(x,y)=>(y.pezzi??-1)-(x.pezzi??-1)||ti(x,y),pr:(x,y)=>PRI(y)-PRI(x)||ti(x,y),gu:(x,y)=>(affin(y)??-1)-(affin(x)??-1)||ti(x,y),pz:(x,y)=>(+y.prezzo_eur||0)-(+x.prezzo_eur||0)||ti(x,y),id:(x,y)=>y.id-x.id};return a.sort(K[st.o])}
const truncTxt=(s,max=54)=>{const t=String(s||"").trim();return t.length>max?t.slice(0,max-1).trimEnd()+"…":t};
const splitChars=s=>String(s||"").split(/[,\n]+/).map(v=>v.trim()).filter(Boolean);
