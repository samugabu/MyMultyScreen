function ultimateAll(){return [...D.film.map(x=>({n:"film",x})),...D.serie_tv.map(x=>({n:"serie_tv",x})),...D.animazione.map(x=>({n:"animazione",x})),...D.libri.map(x=>({n:"libri",x}))]}
function ultimateDone(z){return aiState(z)==="done"}
function ultimateRated(){return ultimateAll().filter(z=>z.x.valutazione!=null&&isFinite(+z.x.valutazione))}
function ultimateDashboard(){const all=ultimateAll(),rated=ultimateRated(),avg=rated.length?(rated.reduce((a,z)=>a+(+z.x.valutazione),0)/rated.length).toFixed(1):"–",defs=ultimateDefs(all,rated),unlocked=defs.filter(d=>d[3]>=d[4]).length,inProgress=defs.filter(d=>d[3]>0&&d[3]<d[4]).length;return `<section class="ult-hero"><div class="ult-kicker">MyMultyScreen · Ultimate Edition</div><h2>La tua storia, in formato cinematografico.</h2><p>Un unico spazio per catalogare, scoprire e valorizzare film, serie, animazione e letture.</p><div class="ult-tools"><button data-go="ai">✦ Suggerimenti AI</button><button data-go="trofei">🏆 I miei trofei</button><button data-go="statistiche">▥ Statistiche</button><button data-go="architettura">⛨ Backup e sistema</button></div></section><div class="ult-stat"><div><b>${all.length}</b><small>Contenuti catalogati</small></div><div><b>${unlocked}/${defs.length}</b><small>Trofei sbloccati</small></div><div><b>${inProgress}</b><small>Trofei in progresso</small></div><div><b>${avg}</b><small>Valutazione media</small></div></div>`}
function ultimateDefs(all,rated){
const genres=new Set(all.flatMap(z=>(z.x.genere||"").split(",").map(g=>g.trim()).filter(Boolean)));
const episodi=D.serie_tv.reduce((a,x)=>a+epWatched(x),0);
return[
["🎬","Cinefilo","50 film completati",D.film.filter(x=>doneOf("film",x)).length,50],
["📺","Maratoneta","100 episodi visti",episodi,100],
["⭐","Critico","25 contenuti valutati",rated.length,25],
["🧭","Esploratore","10 generi catalogati",genres.size,10],
["📚","Lettore","10 libri completati",D.libri.filter(x=>doneOf("libri",x)).length,10],
["🧱","Collezionista","50 set LEGO catalogati",D.lego.length,50],
["🏁","Project master","5 progetti creati",D.progetti.length,5],
["✨","Completista","100 contenuti completati",all.filter(ultimateDone).length,100]]}
