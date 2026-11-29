function initPWA(){try{
const svgIcon=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='%234f6bff'/><stop offset='100%' stop-color='%237c5cff'/></linearGradient></defs><rect width='128' height='128' rx='28' fill='url(%23g)'/><text x='64' y='84' font-size='72' text-anchor='middle' fill='white' font-family='Arial,sans-serif' font-weight='700'>N</text></svg>`;
const iconUrl="data:image/svg+xml;utf8,"+svgIcon;
const manifest={name:"MyMultyScreen",short_name:"MyMultyScreen",start_url:".",display:"standalone",background_color:"#0c1024",theme_color:"#2563eb",icons:[{src:iconUrl,sizes:"192x192",type:"image/svg+xml"},{src:iconUrl,sizes:"512x512",type:"image/svg+xml"}]};
const link=document.createElement("link");link.rel="manifest";link.href="data:application/manifest+json;charset=utf-8,"+encodeURIComponent(JSON.stringify(manifest));document.head.appendChild(link);
const appleIcon=document.createElement("link");appleIcon.rel="apple-touch-icon";appleIcon.href=iconUrl;document.head.appendChild(appleIcon);
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
const swCode=`const C="mn-v2";self.addEventListener("install",e=>{self.skipWaiting()});self.addEventListener("activate",e=>{e.waitUntil(clients.claim())});self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(caches.open(C).then(c=>c.match(e.request).then(r=>{const f=fetch(e.request).then(res=>{if(res&&res.status===200)c.put(e.request,res.clone());return res}).catch(()=>r);return r||f})))});`;
navigator.serviceWorker.register("data:application/javascript;charset=utf-8,"+encodeURIComponent(swCode)).catch(()=>{});
}}catch(x){}}
