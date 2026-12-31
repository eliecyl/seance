/* Appli : servie depuis le téléphone, remplacée d'un bloc à chaque version. Catalogue : affiché tout de suite, vérifié en arrière-plan. */
const C='clap-41',K='clap-catalogue',I='clap-images',APP=['./','index.html','app.css','app.js','icons.js','collections.js','monde.js','manifest.webmanifest','icon-cinema-180.png','icon-cinema-512.png','icon-cinema-mini.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(APP.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==C&&k!==K&&k!==I)await caches.delete(k);await self.clients.claim()})()));
const sceau=r=>r&&(r.headers.get('etag')||r.headers.get('last-modified'));
async function catalogue(e){const c=await caches.open(K),old=await c.match('films.bin'),copie=old&&old.clone(),maj=fetch('films.bin',{cache:'no-cache'}).then(async r=>{if(!r.ok)throw Error(r.status);if(old&&sceau(r)&&sceau(r)===sceau(old))return r;const [x,y]=await Promise.all([copie&&copie.arrayBuffer(),r.clone().arrayBuffer()]),pareil=x&&x.byteLength===y.byteLength&&new Uint8Array(x,0,28).every((v,i)=>v===new Uint8Array(y,0,28)[i]);await c.put('films.bin',r.clone());if(old&&!pareil)for(const k of await self.clients.matchAll())k.postMessage('catalogue');return r});
 if(!old)return maj;e.waitUntil(maj.catch(()=>{}));return old}
/* Affiches : gardées sur le téléphone (500 au plus), donc visibles même quand le site des images ne répond pas */
let nI=0;async function affiche(r){const c=await caches.open(I),u=r.url,x=await c.match(u);if(x)return x;let y;try{y=await fetch(u,{mode:'cors',credentials:'omit'})}catch{return fetch(r)}
 if(y.ok)c.put(u,y.clone()).then(async()=>{if(++nI%25===1){const k=await c.keys();for(const z of k.slice(0,Math.max(0,k.length-500)))await c.delete(z)}}).catch(()=>{});return y}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.hostname==='image.tmdb.org')return e.respondWith(affiche(e.request));if(e.request.method!=='GET'||u.origin!==location.origin)return;if(u.pathname.endsWith('/films.bin'))return e.respondWith(catalogue(e));
 e.respondWith((async()=>{const c=await caches.open(C),r=await c.match(e.request,{ignoreSearch:true});return r||fetch(e.request)})())});
