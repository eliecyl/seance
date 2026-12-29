// Construit films.bin : catalogue TMDB/JustWatch + notes IMDb, compressé puis chiffré.
import {createInterface} from 'node:readline';import {Readable} from 'node:stream';import {createGunzip,gunzipSync,gzipSync} from 'node:zlib';import {writeFileSync,mkdirSync} from 'node:fs';
const KEY=(process.env.TMDB_KEY||'').trim(),PW=(process.env.APP_PASSWORD||'').trim(),REGION=process.env.REGION||'FR',MIN=+(process.env.MIN_VOTES||20),OUT=process.env.OUT||'dist';
const API=process.env.TMDB_BASE||'https://api.themoviedb.org/3',IMDB=process.env.IMDB_URL||'https://datasets.imdbws.com/title.ratings.tsv.gz';
if(!KEY||!PW){console.error('Il manque TMDB_KEY ou APP_PASSWORD dans les secrets du dépôt.');process.exit(1)}
const v4=KEY.length>60,sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function tm(path,q={}){const u=new URL(API+path);for(const[k,v]of Object.entries({language:'fr-FR',...q}))u.searchParams.set(k,v);if(!v4)u.searchParams.set('api_key',KEY);
 for(let i=0;i<6;i++){let r;try{r=await fetch(u,{headers:v4?{authorization:'Bearer '+KEY}:{},signal:AbortSignal.timeout(30000)})}catch{await sleep(1000*2**i);continue}
  if(r.ok)return r.json();if(r.status===401)throw Error('Clé TMDB refusée : vérifie le secret TMDB_KEY.');if(r.status===404)return null;await sleep(r.status===429?(+r.headers.get('retry-after')||2)*1000:1000*2**i)}throw Error('TMDB ne répond pas : '+path)}
async function each(a,n,f){let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<a.length){const x=a[i++];await f(x)}}))}
const MAIN=[['netflix','Netflix','#e50914',/^netflix/],['prime','Prime Video','#1a98ff',/^amazon prime video/],['disney','Disney+','#4bd3e0',/^disney/],['canal','Canal+','#f4f4f4',/^canal ?(\+|plus)/],['cineocs','Ciné+ OCS','#ff8a1f',/^(cin[eé] ?(\+|plus)|ocs)/],['max','HBO Max','#8b5cf6',/^(hbo )?max\b/],['appletv','Apple TV','#a9b0b8',/^apple tv/],['paramount','Paramount+','#2f6bff',/^paramount/],['arte','Arte','#ff4f9a',/^arte\b/],['francetv','France TV','#e8dfff',/^france ?tv/],['mubi','MUBI','#5b7cff',/^mubi/],['m6','M6+','#ffd23f',/^m6/],['crunchyroll','Crunchyroll','#ff7a1a',/^crunchyroll/]];
const HUES=['#7bd389','#e88eed','#64c7ff','#f5b971','#c0d461','#ff9aa2','#9ad1d4','#d0b3ff'];
const provs=new Map;
function group(name,lo){const s=name.replace(/\s+(amazon|apple tv) channels?$/i,'').replace(/\s+(standard |basic )?with ads$/i,'').trim(),l=s.toLowerCase(),m=MAIN.find(x=>x[3].test(l));const p=m?{k:m[0],n:m[1],c:m[2]}:{k:'x-'+l.replace(/[^a-z0-9]+/g,'-'),n:s,c:HUES[[...l].reduce((a,c)=>a+c.charCodeAt(0),0)%HUES.length]};if(!provs.has(p.k))provs.set(p.k,{...p,count:0,main:m?MAIN.indexOf(m):99});const g=provs.get(p.k);if(lo&&(!g.lo||s===name&&!g.own)){g.lo=lo;g.own=s===name}return p.k}

// 1. Liste des films inclus dans un abonnement ou gratuits, par tranches d'années (TMDB limite à 500 pages)
const ids=new Set,yr=new Date().getFullYear(),win=[[1900,1949],[1950,1969],[1970,1979],[1980,1989],[1990,1994],[1995,1999]];for(let y=2000;y<=yr;y++)win.push([y,y]);
await each(win,4,async([a,b])=>{const q={watch_region:REGION,with_watch_monetization_types:'flatrate|free|ads','primary_release_date.gte':a+'-01-01','primary_release_date.lte':b+'-12-31','vote_count.gte':MIN,sort_by:'popularity.desc',include_adult:'false'};
 for(let p=1,t=1;p<=Math.min(t,500);p++){const r=await tm('/discover/movie',{...q,page:p});if(!r)break;t=r.total_pages;r.results.forEach(f=>ids.add(f.id))}});
console.log(ids.size+' films à détailler');
// 2. Détails
const trailer=a=>(a||[]).filter(v=>v.site==='YouTube'&&/Trailer|Teaser/.test(v.type)).sort((x,y)=>(y.iso_639_1==='fr')-(x.iso_639_1==='fr')||(y.type==='Trailer')-(x.type==='Trailer')||(y.official===true)-(x.official===true))[0]?.key;
const films=[];await each([...ids],24,async id=>{const f=await tm('/movie/'+id,{append_to_response:'credits,external_ids,translations,videos,watch/providers',include_video_language:'fr,en'});if(!f||f.adult)return;const w=f['watch/providers']?.results?.[REGION]||{},pr=[...new Set(['flatrate','free','ads'].flatMap(t=>w[t]||[]).map(x=>group(x.provider_name,x.logo_path)))];if(!pr.length)return;pr.forEach(k=>provs.get(k).count++);
 const en=f.translations?.translations?.find(t=>t.iso_639_1==='en'&&t.data?.title)?.data.title,o=f.overview||'';
 films.push({id,t:f.title,to:f.original_title,te:en&&en!==f.title?en:undefined,y:+(f.release_date||'').slice(0,4)||0,d:f.runtime||0,g:f.genres.map(g=>g.id),gn:f.genres,o:o.length>420?o.slice(0,417).replace(/\s+\S*$/,'')+'…':o,p:f.poster_path||undefined,b:f.backdrop_path||undefined,tg:f.tagline||undefined,v:trailer(f.videos?.results),pr,tm:Math.round(f.vote_average*10)/10,tv:f.vote_count,ii:f.external_ids?.imdb_id||f.imdb_id||undefined,r:f.credits?.crew?.filter(c=>c.job==='Director').map(c=>c.name).slice(0,2).join(', ')||'',c:f.credits?.cast?.slice(0,4).map(c=>c.name)||[],pop:Math.round(f.popularity*10)/10})});
if(films.length<+(process.env.MIN_FILMS||200))throw Error('Seulement '+films.length+' films : mise à jour annulée, l’ancienne version reste en ligne.');
// 3. Notes IMDb
const want=new Map(films.filter(f=>f.ii).map(f=>[f.ii,f]));let n=0;const r=await fetch(IMDB);if(!r.ok)throw Error('Notes IMDb indisponibles : '+r.status);
for await(const l of createInterface({input:Readable.fromWeb(r.body).pipe(createGunzip())})){const[a,b,c]=l.split('\t'),f=want.get(a);if(f){f.im=+b;f.iv=+c;n++}}
// Liens directs vers les plateformes (identifiants Wikidata, licence libre). Facultatif : sans eux, l'appli ouvre une recherche.
const WD=process.env.WIKIDATA||'https://query.wikidata.org/sparql';
for(const[k,prop]of[['netflix','P1874'],['disney','P13902'],['appletv','P9586']])try{const q=`SELECT ?i ?v WHERE{?f wdt:${prop} ?v; wdt:P345 ?i}`,r=await fetch(WD+'?format=json&query='+encodeURIComponent(q),{headers:{'user-agent':'Seance/1.0 (appli personnelle)',accept:'application/sparql-results+json'},signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error(r.status);let c=0;
 for(const b of(await r.json()).results.bindings){const f=want.get(b.i.value);if(f?.pr.includes(k)&&!f.li?.[k]){(f.li??={})[k]=b.v.value;c++}}console.log(`Liens directs ${k} : ${c}`)}catch(e){console.log(`Liens directs ${k} indisponibles (${e.message})`)}
// 4. Sortie chiffrée
const genres={};films.forEach(f=>{f.gn.forEach(g=>genres[g.id]=g.name);delete f.gn});
const keep=[...provs.values()].filter(p=>p.main<99||p.count>=15).sort((a,b)=>a.main-b.main||b.count-a.count),ok=new Set(keep.map(p=>p.k));films.forEach(f=>f.pr=f.pr.filter(k=>ok.has(k)));
// 5. Nouveautés : compare avec la version en ligne pour dater l'arrivée d'un film sur une plateforme
const [own,repo]=(process.env.GITHUB_REPOSITORY||'').split('/'),PREV=process.env.PREV_URL||(own?`https://${own.toLowerCase()}.github.io/${repo.toLowerCase()===own.toLowerCase()+'.github.io'?'':repo+'/'}films.bin`:'');
try{const r=await fetch(PREV);if(!r.ok)throw Error(r.status);const u=new Uint8Array(await r.arrayBuffer()),b=await crypto.subtle.importKey('raw',new TextEncoder().encode(PW),'PBKDF2',false,['deriveKey']),k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:u.slice(0,16),iterations:250000},b,{name:'AES-GCM',length:256},false,['decrypt']);
 const old=JSON.parse(gunzipSync(Buffer.from(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(16,28)},k,u.slice(28))))),known=new Set(old.providers.map(p=>p.k)),was=new Map(old.films.map(f=>[f.id,f])),day=new Date().toISOString().slice(0,10),lim=new Date(Date.now()-60*864e5).toISOString().slice(0,10);let c=0;
 if(old.code===REGION)for(const f of films){const o=was.get(f.id),m={};for(const p of f.pr){if(o?.pr.includes(p)){if(o.n?.[p]>=lim)m[p]=o.n[p]}else if(known.has(p)){m[p]=day;c++}}if(Object.keys(m).length)f.n=m}console.log(c+' arrivées depuis la dernière mise à jour')}
catch(e){console.log('Pas de version précédente lisible, les nouveautés commenceront demain ('+e.message+')')}
const data={date:new Date().toISOString(),region:new Intl.DisplayNames('fr',{type:'region'}).of(REGION),code:REGION,genres,providers:keep.map(({k,n,c,lo})=>({k,n,c,lo})),films:films.filter(f=>f.pr.length)};
const enc=new TextEncoder,salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),base=await crypto.subtle.importKey('raw',enc.encode(PW),'PBKDF2',false,['deriveKey']),key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:250000},base,{name:'AES-GCM',length:256},false,['encrypt']);
const bin=Buffer.concat([salt,iv,Buffer.from(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,gzipSync(JSON.stringify(data),{level:9})))]);mkdirSync(OUT,{recursive:true});writeFileSync(OUT+'/films.bin',bin);
console.log(`${data.films.length} films, ${n} notes IMDb, ${(bin.length/1e6).toFixed(1)} Mo`);for(const p of keep)console.log(`  ${p.n} : ${p.count}`);
