let idb=null,D={serie_tv:[],film:[],animazione:[],lego:[],libri:[],progetti:[],note:[]},st={},cur=[],fm={},TASTE={};
const refreshTaste=()=>{TASTE=tasteMap()};
const req=r=>new Promise((ok,ko)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const store=(n,m="readonly")=>idb.transaction(n,m).objectStore(n);
const AUTH={
  usersKey:"mn_users_v1",
  sessKey:"mn_session_v1",
  cur:null,
  getUsers(){try{return JSON.parse(localStorage.getItem(this.usersKey)||"{}")}catch(x){return{}}},
  saveUsers(u){try{localStorage.setItem(this.usersKey,JSON.stringify(u))}catch(x){}},
  getSession(){try{return sessionStorage.getItem(this.sessKey)||localStorage.getItem(this.sessKey)||""}catch(x){return""}},
  setSession(u,remember){try{if(remember)localStorage.setItem(this.sessKey,u);else localStorage.removeItem(this.sessKey);sessionStorage.setItem(this.sessKey,u)}catch(x){}},
  clearSession(){try{localStorage.removeItem(this.sessKey);sessionStorage.removeItem(this.sessKey)}catch(x){}},
  async hash(pw,salt){
    const enc=new TextEncoder().encode(salt+":"+pw);
    if(window.crypto&&crypto.subtle){
      const buf=await crypto.subtle.digest("SHA-256",enc);
      return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
    }
    let h=2166136261;for(const b of enc){h^=b;h=Math.imul(h,16777619)}return(h>>>0).toString(16);
  },
  slug(u){return u.trim().toLowerCase().replace(/[^a-z0-9_-]/g,"_")},
  dbName(){return this.cur?"meganavigatore_"+this.slug(this.cur):"meganavigatore"},
  cfgKey(){return this.cur?"mn_cfg_"+this.slug(this.cur):"mn_cfg"},
  async register(username,password,importSeed){
    const u=username.trim(),k=u.toLowerCase();
    if(u.length<3)throw"Il nome utente deve avere almeno 3 caratteri.";
    if(password.length<4)throw"La password deve avere almeno 4 caratteri.";
    const users=this.getUsers();
    if(users[k])throw"Questo nome utente è già registrato.";
    const salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
    const hash=await this.hash(password,salt);
    users[k]={username:u,salt,hash,created:Date.now(),seeded:!importSeed};
    this.saveUsers(users);
    this.cur=u;
    this.setSession(u,true);
    return users[k];
  },
  async login(username,password,remember){
    const u=username.trim(),k=u.toLowerCase();
    const users=this.getUsers(),rec=users[k];
    if(!rec)throw"Nome utente non trovato.";
    const hash=await this.hash(password,rec.salt);
    if(hash!==rec.hash)throw"Password errata.";
    this.cur=rec.username;
    this.setSession(rec.username,remember);
    return rec;
  },
  async changePassword(oldPw,newPw){
    if(newPw.length<4)throw"La nuova password deve avere almeno 4 caratteri.";
    const users=this.getUsers(),rec=users[this.cur.toLowerCase()];
    if(!rec)throw"Account non trovato.";
    if(await this.hash(oldPw,rec.salt)!==rec.hash)throw"La password attuale non è corretta.";
    rec.salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
    rec.hash=await this.hash(newPw,rec.salt);
    this.saveUsers(users);
  },
  async deleteAccount(username, password){
    const k=username.trim().toLowerCase();
    const users=this.getUsers(),rec=users[k];
    if(!rec)throw"Account non trovato.";
    if(await this.hash(password,rec.salt)!==rec.hash)throw"Password errata: impossibile eliminare l'account.";
    const dbN="meganavigatore_"+this.slug(rec.username);
    const cfgK="mn_cfg_"+this.slug(rec.username);
    const seedK="mn_seed_"+this.slug(rec.username);
    if(this.cur&&this.cur.toLowerCase()===k&&idb){try{idb.close()}catch(x){}idb=null}
    await new Promise(res=>{try{const reqDel=indexedDB.deleteDatabase(dbN);reqDel.onsuccess=res;reqDel.onerror=res;reqDel.onblocked=res}catch(x){res()}});
    try{localStorage.removeItem(cfgK);localStorage.removeItem(seedK)}catch(x){}
    delete users[k];
    this.saveUsers(users);
    if(this.cur&&this.cur.toLowerCase()===k){
      this.clearSession();
      this.cur=null;
      D={serie_tv:[],film:[],animazione:[],lego:[],libri:[],progetti:[],note:[]};
      showAuthGate("login");
    }
  },
  exportFullProfile(){
    const users=this.getUsers();
    const rec=users[this.cur.toLowerCase()]||null;
    const tmdb=localStorage.getItem("mn_tmdb")||"";
    const rb=localStorage.getItem("mn_rb")||"";
    return{
      app:"meganavigatore_profile",
      app_versione:APP_VERSION,
      versione:VER,
      esportato:new Date().toISOString(),
      account:rec,
      impostazioni:getCfg(),
      chiavi_api:{tmdb,rb},
      tabelle:{serie_tv:D.serie_tv,film:D.film,animazione:D.animazione,lego:D.lego,libri:D.libri,progetti:D.progetti,note:D.note}
    };
  },
  logout(){
    this.clearSession();
    this.cur=null;
    if(idb){try{idb.close()}catch(x){}idb=null}
    D={serie_tv:[],film:[],animazione:[],lego:[],libri:[],progetti:[],note:[]};
    showAuthGate("login");
  }
};
async function openDB(){
  if(idb){try{idb.close()}catch(x){}idb=null}
  try{
    const dbN=AUTH.dbName();
    const need=[...names,...EXTRA,"meta"],op=v=>new Promise((ok,ko)=>{
      const o=v?indexedDB.open(dbN,v):indexedDB.open(dbN);
      o.onupgradeneeded=()=>need.forEach(n=>{if(!o.result.objectStoreNames.contains(n))o.result.createObjectStore(n,{keyPath:"id",autoIncrement:true})});
      o.onsuccess=()=>{o.result.onversionchange=()=>o.result.close();ok(o.result)};
      o.onerror=()=>ko(o.error);o.onblocked=()=>ko("blocked")
    });
    let d=await op();
    if(!need.every(n=>d.objectStoreNames.contains(n))){const v=d.version+1;d.close();d=await op(v)}
    idb=d;
  }catch(x){idb=null}
}
function showAuthGate(mode="login"){
  const gate=$("#auth-gate");
  const users=Object.values(AUTH.getUsers());
  if(!users.length)mode="register";
  const isReg=mode==="register";
  gate.innerHTML=`<div class="auth-box">
      <div style="text-align:center">
        <div class="logo" style="font-size:1.6rem;cursor:default">MyMultyScreen</div>
        <p style="margin:6px 0 0;color:var(--mut);font-size:.9rem">${isReg?"Crea il tuo account personale":"Accedi al tuo catalogo"}</p>
      </div>
      <div class="auth-tabs">
        <button type="button" id="tab-login" class="${!isReg?"on":""}">Accedi</button>
        <button type="button" id="tab-reg" class="${isReg?"on":""}">Registrati</button>
      </div>
      <form id="auth-form" autocomplete="on">
        <label>Nome utente
          <input id="au-user" type="text" required minlength="3" autocomplete="username" placeholder="Es. NerdMaster" value="${!isReg&&users.length===1?e(users[0].username):""}">
        </label>
        <label>Password
          <input id="au-pass" type="password" required minlength="4" autocomplete="${isReg?"new-password":"current-password"}" placeholder="••••••••">
        </label>
        ${isReg?`<label>Conferma password
          <input id="au-pass2" type="password" required minlength="4" autocomplete="new-password" placeholder="••••••••">
        </label>
        <label class="cb" style="margin-top:10px;font-weight:400">
          <input id="au-seed" type="checkbox" checked> Carica il catalogo iniziale di esempio
        </label>`:`<label class="cb" style="margin-top:10px;font-weight:400">
          <input id="au-rem" type="checkbox" checked> Resta connesso su questo dispositivo
        </label>`}
        <div class="auth-err" id="au-err"></div>
        <button type="submit" class="pri" style="width:100%;margin-top:12px;padding:11px">${isReg?"Crea account ed entra":"Entra nella Base"}</button>
      </form>
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line);text-align:center">
        <button type="button" id="au-imp-prof" style="width:100%">Importa profilo completo (.json)</button>
        <input type="file" id="au-imp-file" accept=".json" hidden>
      </div>
      ${!isReg&&users.length>1?`<div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line)"><small style="color:var(--mut);display:block;margin-bottom:6px">Account salvati su questo browser:</small><div class="row">${users.map(u=>`<button type="button" class="ch" data-quicku="${e(u.username)}">${e(u.username)}</button>`).join("")}</div></div>`:""}
    </div>`;
  gate.classList.add("show");
  $("#au-imp-prof").onclick=()=>$("#au-imp-file").click();
  $("#au-imp-file").onchange=async ev=>{
    const f=ev.target.files[0];if(!f)return;
    try{
      const obj=JSON.parse(await f.text());
      if(obj.app!=="meganavigatore_profile"||!obj.account||!obj.account.username)throw"Il file selezionato non è un profilo completo valido.";
      const users=AUTH.getUsers();
      const k=obj.account.username.toLowerCase();
      users[k]=obj.account;
      AUTH.saveUsers(users);
      AUTH.cur=obj.account.username;
      AUTH.setSession(AUTH.cur,true);
      if(obj.impostazioni)setCfg(obj.impostazioni);
      if(obj.chiavi_api){
        if(obj.chiavi_api.tmdb)localStorage.setItem("mn_tmdb",obj.chiavi_api.tmdb);
        if(obj.chiavi_api.rb)localStorage.setItem("mn_rb",obj.chiavi_api.rb);
      }
      gate.classList.remove("show");
      await bootUserSession(false);
      const ok=okTables(obj.tabelle||{});
      if(Object.keys(ok).length)await replaceAll(ok);
      render();
      toast("Profilo di "+AUTH.cur+" importato con successo!");
    }catch(err){$("#au-err").textContent=String(err)}
  };
  $("#tab-login").onclick=()=>showAuthGate("login");
  $("#tab-reg").onclick=()=>showAuthGate("register");
  gate.querySelectorAll("[data-quicku]").forEach(b=>b.onclick=()=>{$("#au-user").value=b.dataset.quicku;$("#au-pass").focus()});
  $("#auth-form").onsubmit=async ev=>{
    ev.preventDefault();
    const errEl=$("#au-err");errEl.textContent="";
    const u=$("#au-user").value,p=$("#au-pass").value;
    try{
      if(isReg){
        const p2=$("#au-pass2").value;
        if(p!==p2)throw"Le due password non coincidono.";
        const loadSeed=$("#au-seed").checked;
        await AUTH.register(u,p,loadSeed);
        gate.classList.remove("show");
        await bootUserSession(loadSeed);
        toast("Benvenuto, "+AUTH.cur+"!");
      }else{
        const rem=$("#au-rem").checked;
        await AUTH.login(u,p,rem);
        gate.classList.remove("show");
        await bootUserSession(false);
        toast("Bentornato, "+AUTH.cur+"!");
      }
    }catch(msg){errEl.textContent=String(msg)}
  };
  setTimeout(()=>$("#au-user").focus(),50);
}

function accountSection(){
  const users=Object.values(AUTH.getUsers());
  const curRec=users.find(u=>u.username===AUTH.cur)||{username:AUTH.cur,created:Date.now()};
  const totItems=names.reduce((s,n)=>s+D[n].length,0);
  const t=bkAge(),au=AUTO.h&&AUTO.on,warn=!au&&(!t||Date.now()-t>14*864e5);
  return `<div class="bar"><h2 style="margin:0">Account & Dati</h2><small>Profilo attivo: <b>${e(AUTH.cur)}</b></small></div>
    <div class="two" style="margin-bottom:20px">
      <div class="pn">
        <h4>Profilo personale</h4>
        <div class="st"><span>Nome utente</span><b>${e(curRec.username)}</b></div>
        <div class="st"><span>Creato il</span><b style="font-size:1rem">${new Date(curRec.created||Date.now()).toLocaleDateString("it-IT")}</b></div>
        <div class="st"><span>Database locale</span><b style="font-size:.95rem">${e(AUTH.dbName())}</b></div>
        <div class="st"><span>Elementi nel catalogo</span><b>${totItems} + ${D.note.length} note</b></div>
        <div class="row" style="margin-top:14px">
          <button type="button" data-acc="switch">Cambia account / Esci</button>
        </div>
      </div>
      <div class="pn">
        <h4>Migrazione & Esportazione Profilo Completo</h4>
        <p style="margin:0 0 10px;font-size:.9rem;color:var(--mut)">Esporta in un unico file JSON con le tue credenziali il tuo <b>account</b> (username + hash password), tutto il <b>database IndexedDB</b>, le <b>note</b>, i <b>progetti</b> e le <b>impostazioni</b> per trasferirli su un altro PC o browser.</p>
        <div class="row">
          <button type="button" class="pri" data-acc="exp-prof">Esporta profilo completo</button>
          <button type="button" data-acc="imp-prof">Importa profilo completo</button>
          <input type="file" id="acc-prof-fi" accept=".json" hidden>
        </div>
        <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
        <h4>Backup & Sincronizzazione File</h4>
        <p style="margin:0 0 10px;font-size:.88rem;color:${warn?"#f59e0b":"var(--mut)"}">${au?"Salvataggio automatico attivo su "+e(AUTO.h.name):"Ultimo backup manuale: "+ageTxt(t)}</p>
        <div class="row">
          <button type="button" data-x="prot">Protezione dati</button>
          <button type="button" data-x="json">Solo JSON</button>
          <button type="button" data-x="xlsx">Excel</button>
          <button type="button" data-x="sql">SQL</button>
          <button type="button" data-x="ics">Uscite (.ics)</button>
          <button type="button" data-x="imp">Ripristina backup</button>
        </div>
      </div>
    </div>
    <div class="two">
      <div class="pn">
        <h4>Sicurezza & Chiavi API</h4>
        <label style="display:block;margin:8px 0;font-size:.85rem;font-weight:700">Password attuale<input id="acc-cp-old" type="password" autocomplete="current-password" style="width:100%;margin-top:4px"></label>
        <label style="display:block;margin:8px 0;font-size:.85rem;font-weight:700">Nuova password<input id="acc-cp-new" type="password" autocomplete="new-password" placeholder="Minimo 4 caratteri" style="width:100%;margin-top:4px"></label>
        <div class="row" style="margin-top:10px">
          <button type="button" class="pri" data-acc="chpw">Aggiorna password</button>
          <button type="button" data-x="tmdb">Chiave TMDB</button>
          <button type="button" data-x="rb">Chiave Rebrickable</button>
        </div>
      </div>
      <div class="pn" style="border-color:color-mix(in srgb,#ef4444 40%,var(--line))">
        <h4>Gestione Profili & Zona Pericolo</h4>
        <p style="margin:0 0 10px;font-size:.86rem;color:var(--mut)">Account registrati su questo browser (${users.length}):</p>
        <div class="row" style="margin-bottom:14px">${users.map(u=>`<span class="ch">${u.username===AUTH.cur?"●":"○"} ${e(u.username)}</span>`).join("")}</div>
        <div class="row">
          <button type="button" data-x="reset" class="dg">↺ Ripristina dati di esempio</button>
          <button type="button" data-acc="del-dlg" class="dg">Elimina account definitivamente</button>
        </div>
      </div>
    </div>`;
}
function deleteAccountDlg(){
  $("#dlg").innerHTML=`<h2>Elimina account definitivamente</h2>
    <p style="color:#ef4444;font-weight:700">Attenzione: questa azione eliminerà permanentemente il profilo <u>${e(AUTH.cur)}</u>, le impostazioni e l'intero database locale (${e(AUTH.dbName())}).</p>
    <p><small>Ti consigliamo di esportare prima il profilo completo come backup.</small></p>
    <label>Conferma inserendo la tua password<input id="del-acc-pw" type="password" autocomplete="current-password" placeholder="Password attuale"></label>
    <div class="act" style="margin-top:14px">
      <button type="button" id="del-acc-go" class="dg" style="border-color:#ef4444;color:#ef4444">Elimina account e dati</button>
      <button type="button" id="cx">Annulla</button>
    </div>`;
  $("#cx").onclick=()=>$("#dlg").close();
  $("#del-acc-go").onclick=async()=>{
    try{
      const pw=$("#del-acc-pw").value;
      await AUTH.deleteAccount(AUTH.cur,pw);
      $("#dlg").close();
      toast("Account e database eliminati definitivamente");
    }catch(err){toast(String(err))}
  };
  $("#dlg").showModal();
}
async function accAct(b){
  const a=b.dataset.acc;
  if(a==="switch")AUTH.logout();
  else if(a==="chpw"){
    try{
      await AUTH.changePassword($("#acc-cp-old").value,$("#acc-cp-new").value);
      $("#acc-cp-old").value="";$("#acc-cp-new").value="";
      toast("Password aggiornata con successo ✓");
    }catch(err){toast(String(err))}
  }
  else if(a==="exp-prof"){
    const fn=`profilo-${AUTH.slug(AUTH.cur)}-${new Date().toISOString().slice(0,10)}.json`;
    out(fn,()=>JSON.stringify(AUTH.exportFullProfile(),null,2));
  }
  else if(a==="imp-prof")$("#acc-prof-fi").click();
  else if(a==="del-dlg")deleteAccountDlg();
}
function accountDlg(){
  const users=Object.values(AUTH.getUsers());
  $("#dlg").innerHTML=`<h2>Account: ${e(AUTH.cur)}</h2>
      <div class="pn" style="margin-bottom:12px">
        <h4>Cambia password</h4>
        <label>Password attuale<input id="cp-old" type="password" autocomplete="current-password"></label>
        <label>Nuova password<input id="cp-new" type="password" autocomplete="new-password" placeholder="Minimo 4 caratteri"></label>
        <button type="button" id="cp-save" class="pri" style="margin-top:8px">Aggiorna password</button>
      </div>
      <div class="pn" style="margin-bottom:12px">
        <h4>Altri account su questo browser (${users.length})</h4>
        <div class="row" style="margin-bottom:8px">${users.map(u=>`<span class="ch">${u.username===AUTH.cur?"●":"○"} ${e(u.username)}</span>`).join("")}</div>
        <div class="row">
          <button type="button" id="acc-switch">Cambia account / Esci</button>
        </div>
      </div>
      <div class="act"><button id="cx">Chiudi</button></div>`;
  $("#cx").onclick=()=>$("#dlg").close();
  $("#acc-switch").onclick=()=>{$("#dlg").close();AUTH.logout()};
  $("#cp-save").onclick=async()=>{
    try{
      await AUTH.changePassword($("#cp-old").value,$("#cp-new").value);
      $("#dlg").close();
      toast("Password aggiornata con successo ✓");
    }catch(err){toast(String(err))}
  };
  $("#dlg").showModal();
}
async function bootUserSession(forceSeed){
  const ub=$("#usr-btn");
  if(ub)ub.innerHTML=""+e(AUTH.cur);
  D={serie_tv:[],film:[],animazione:[],lego:[],libri:[],progetti:[],note:[]};
  await openDB();
  if(idb)try{for(const n of [...names,...EXTRA])D[n]=await req(store(n).getAll())}catch(x){idb=null}
  const seedFlag="mn_seed_"+AUTH.slug(AUTH.cur);
  let s=0;try{s=localStorage.getItem(seedFlag)}catch(x){}
  if((forceSeed||(!s&&Object.keys(AUTH.getUsers()).length===1))&&names.every(n=>!D[n].length)){
    await replaceAll(typeof SEED=="undefined"?{}:SEED);
    try{localStorage.setItem(seedFlag,"1")}catch(x){}
  }
  refreshTaste();
  persistInit();
  autoInit();
  const h=readHash();
  if(h){HASH_LOCK=true;go(h.tab);if(h.tab=="saghe"&&h.sub){st.sg=h.sub;render()}else if(h.tab=="progetti"&&h.sub){st.pj=+h.sub;render()}else if(h.tab=="codice"&&h.sub){st.nt=+h.sub;render()}HASH_LOCK=false}
  else go("home");
  if(!idb)toast("Archiviazione locale non disponibile: chiudi le altre schede di MyMultyScreen e ricarica");
}
