const mqMobile=()=>!!(window.matchMedia&&matchMedia("(max-width:780px)").matches);
function sideApply(){let m="";try{m=localStorage.getItem("mn_side")||""}catch(x){}document.body.classList.toggle("sc",m=="mini")}
function sideToggle(){if(mqMobile())document.body.classList.toggle("so");else{const c=document.body.classList.toggle("sc");try{localStorage.setItem("mn_side",c?"mini":"open")}catch(x){}}}
function sideHeight(){const h=document.querySelector("header");if(!h)return;const f=()=>document.body.style.setProperty("--hh",h.offsetHeight+"px");f();if(window.ResizeObserver)new ResizeObserver(f).observe(h);else window.addEventListener("resize",f)}
function enterAnim(k){const m=$("#main");if(!m)return;m.classList.remove("enter");void m.offsetWidth;m.classList.add("enter");clearTimeout(enterAnim.t);enterAnim.t=setTimeout(()=>m.classList.remove("enter"),1300);if(k=="home")countUp()}
function countUp(){if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
document.querySelectorAll(".big3 b").forEach(el=>{const raw=el.textContent.trim(),v=parseFloat(raw.replace(/\./g,"").replace(",","."));if(!isFinite(v)||v<=0||!/^[\d.,]+$/.test(raw))return;
const t0=performance.now(),dur=750;const step=t=>{const p=Math.min(1,(t-t0)/dur),n=Math.round(v*(1-Math.pow(1-p,3)));el.textContent=p<1?n.toLocaleString("it-IT"):raw;if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
window.addEventListener("scroll",()=>{const h=document.querySelector("header");if(h)h.classList.toggle("scrolled",window.scrollY>4)},{passive:true});
