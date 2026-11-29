async function init(){
  const NAVIC={home:"DB",serie_tv:"TV",film:"FM",animazione:"AN",lego:"LG",libri:"LB",saghe:"SG",statistiche:"ST",incorso:"CA",controlla:"CK",progetti:"PJ",codice:"CD",account:"AC"};const navBtn=([k,l])=>{const tx=String(l).trim(),ic=NAVIC[k]||tx.slice(0,2).toUpperCase();return `<button data-go="${k}" data-label="${tx}" title="${tx}"><span class="ni">${ic}</span><span class="nl">${tx}</span></button>`};
  $("#nav").innerHTML=[
    navBtn(["home","Dashboard"]),
    '<div class="nav-sep"></div>',
    ...names.map(n=>navBtn([n,T[n].i+" "+T[n].n])),
    '<div class="nav-sep"></div>',
    navBtn(["incorso","Calendario & In corso"]),
    '<div class="nav-sep"></div>',
    ...[["saghe","Saghe"],["statistiche","Statistiche"],["ai","AI locale"],["trofei","Trofei"],["controlla","Controlla"],["progetti","Progetti"],["codice","Codice"],["architettura","Sistema & backup"]].map(x=>navBtn(x)),
    '<div class="nav-sep"></div>',
    navBtn(["account","Account"])
  ].join("");
  sideApply();sideHeight();
  $("#scrim").onclick=()=>document.body.classList.remove("so");
  $("#pls").innerHTML=Object.keys(PLT).map(p=>`<option value="${p}">`).join("");
  $("#usr-btn").onclick=()=>go("account");
  initPWA();
  const savedUser=AUTH.getSession();
  const users=AUTH.getUsers();
  if(savedUser&&users[savedUser.toLowerCase()]){
    AUTH.cur=users[savedUser.toLowerCase()].username;
    await bootUserSession(false);
  }else{
    showAuthGate(Object.keys(users).length?"login":"register");
  }
}
init();

