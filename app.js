{
const $=s=>document.querySelector(s),view=$('#view'),sheet=$('#sheet'),inn=$('#sheetin');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('seance.'+k))??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem('seance.'+k,JSON.stringify(v))}catch{}};
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const nf=n=>Number(n).toLocaleString('fr-FR'),r1=n=>n?Number(n).toFixed(1).replace('.',','):'–';
const hm=m=>m?(m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+' min'):'';
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;

let D={films:[],providers:[],genres:{}},by=new Map(),provs=new Map(),titles=new Map();
let my=new Set(get('my',[])),list=new Set(get('list',[])),seen=new Map(get('seen',[])),lb=get('lb',{w:[],s:[]}),lbW=new Map(),lbS=new Map();
let tab='soir',ton={dur:0,mood:'',ids:[],shown:[]},duo={ph:'intro'},limit=60;
const F0={q:'',g:0,sort:'note',min:0,max:240,dec:0,hide:true};let F={...F0,...get('f',{}),q:''};

const MOODS=[['','Peu importe',[]],['rire','Rire',[35]],['susp','Suspense',[53,80,9648]],['emo','Émotion',[18,10749]],['evas','Évasion',[12,14,878,28]],['peur','Frissons',[27]],['fam','En famille',[16,10751]],['vrai','Histoire vraie',[99,36]]];
const DURS=[[0,'Toute durée',0,999],[1,'Moins de 1 h 40',1,100],[2,'Moins de 2 h 10',1,130],[3,'J’ai le temps',131,999]];
/* Le soir, propose aussi les films qui se terminent avant minuit */
const toMid=()=>{const n=new Date;return 1440-n.getHours()*60-n.getMinutes()},durs=()=>{const m=toMid();return m>=75&&m<=330?[...DURS,[4,'Fini avant minuit',1,m]]:DURS};
const fin=f=>{if(!f.d)return'';const e=new Date(Date.now()+f.d*6e4);return`Fin vers ${e.getHours()} h ${String(e.getMinutes()).padStart(2,'0')}`};
const SORTS={nouv:'Derniers arrivés',note:'Meilleures notes',pepite:'Pépites méconnues',pop:'Les plus populaires',recent:'Les plus récents',ancien:'Les plus anciens',court:'Les plus courts',az:'Titre A–Z'};
const TABS=[['soir','Ce soir','M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.500 10.500Z'],['expl','Explorer','M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16.200 16.200 21 21'],['duo','À deux','M9 4H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4M11 5.500l7.500-1.300a2 2 0 0 1 2.300 1.600l1 10.500a2 2 0 0 1-1.600 2.300L12 20a1 1 0 0 1-1-1Z'],['liste','Ma liste','M6 4h12v17l-6-4.500L6 21Z']];

/* Note pondérée : un 9/10 donné par 50 personnes ne passe pas devant un 8,5 donné par 500 000. */
const note=f=>f.im||f.tm||0,wr=f=>f.im?(f.im*f.iv+6.3*3000)/(f.iv+3000):((f.tm||0)*(f.tv||0)+6.3*400)/((f.tv||0)+400)-.2;
const gem=f=>f.im>=7.200&&f.iv>=800&&f.iv<=45000;
const isSeen=f=>seen.has(f.id)||lbS.has(f.id),isList=f=>list.has(f.id)||lbW.has(f.id);
const mine=f=>!my.size||f.pr.some(p=>my.has(p));
const newest=f=>Object.entries(f.n||{}).filter(([k])=>!my.size||my.has(k)).map(x=>x[1]).sort().pop()||'';
const pool=()=>D.films.filter(mine);

/* Affiche dessinée : pour la démo et pour les films sans affiche */
const PAL=[['#e4572e','#fbe3c0','#2b1a2f'],['#16425b','#f4d58d','#d9455f'],['#f2b705','#7a1f2b','#fff3d6'],['#4a1942','#ff8c61','#ffe5d0'],['#0f5257','#f7ede2','#f28482'],['#d7263d','#1b1b2f','#f7d6bf'],['#efe3cf','#a4243b','#273043'],['#3d2c8d','#ffb4a2','#fff1e6']];
function art(f){const s=f.id*5+(f.id>>3),[a,b,c]=PAL[s%PAL.length],m=(f.a??f.id)%8;
 const M=[`<circle cx="150" cy="190" r="92" fill="${b}"/><path d="M0 235h300v215H0z" fill="${c}"/><path d="M95 262h110M112 282h76M128 302h44" stroke="${b}" stroke-width="7"/>`,
 `<path d="M95 330V130a55 55 0 0 1 110 0v200z" fill="${b}"/><path d="M95 330 20 450h260l-75-120z" fill="${b}" opacity=".45"/><circle cx="150" cy="215" r="13" fill="${c}"/><path d="M138 330v-70q12-28 24 0v70z" fill="${c}"/>`,
 `<path d="M0 330 95 130l60 105 45-70 100 165v120H0z" fill="${b}"/><path d="M95 130 72 178l25-9 24 7z" fill="${c}"/><circle cx="232" cy="82" r="28" fill="${c}"/>`,
 [0,1,2,3,4,5].map(i=>`<circle cx="150" cy="195" r="${140-i*24}" fill="${i%2?a:b}"/>`).join('')+`<circle cx="150" cy="195" r="12" fill="${c}"/>`,
 [0,1,2,3,4].map(y=>[0,1,2,3].map(x=>`<rect x="${42+x*56}" y="${50+y*58}" width="38" height="42" fill="${x==2&&y==3?c:b}" opacity="${x==2&&y==3?1:.32}"/>`).join('')).join(''),
 `<path d="M130 120h40l130 330H0z" fill="${c}"/><path d="M147 140h6l3 40h-12zM143 205h14l5 55h-24zM134 290h32l9 80h-50z" fill="${b}"/><circle cx="150" cy="82" r="38" fill="${b}"/>`,
 [0,1,2,3,4].map(i=>`<path d="M0 ${200+i*42}q38-46 75 0t75 0 75 0 75 0v250H0z" fill="${i%2?c:b}" opacity="${.35+i*.13}"/>`).join('')+`<circle cx="205" cy="105" r="40" fill="${b}"/>`,
 `<path d="M28 60h100L262 330H28z" fill="${b}" opacity=".9"/><path d="M272 60H172L38 330h234z" fill="${c}" opacity=".78"/>`][m];
 const w=f.t.split(' '),L=[''];for(const x of w){const l=L[L.length-1];if((l+' '+x).trim().length>13&&l)L.push(x);else L[L.length-1]=(l+' '+x).trim()}
 const n=L.slice(0,4),z=Math.min(34,250/Math.max(...n.map(x=>x.length))/.58);
 return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><rect width="300" height="450" fill="${a}"/>${M}<path d="M0 ${392-n.length*z*1.05}h300v450H0z" fill="${a}"/><g font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="800" font-size="${z}" letter-spacing="-1" fill="${b}">${n.map((x,i)=>`<text x="22" y="${428-(n.length-1-i)*z*1.05}">${esc(x)}</text>`).join('')}</g></svg>`)}
const img=(f,w=342)=>f.p?`https://image.tmdb.org/t/p/w${w}${f.p}`:art(f);
const pic=(f,w)=>`<img src="${esc(img(f,w))}" alt="Affiche de ${esc(f.t)}" loading="lazy" draggable="false">`;
document.addEventListener('error',e=>{const el=e.target;if(el.tagName==='IMG'&&!el.dataset.ko){el.dataset.ko=1;const f=by.get(+el.closest('[data-id]')?.dataset.id);if(f)el.src=art(f)}},true);
let ambOn='';function amb(f){if(!f||ambOn===f.id)return;ambOn=f.id;const i=new Image;i.alt='';i.onload=()=>{const o=[...$('#amb').children];$('#amb').append(i);requestAnimationFrame(()=>requestAnimationFrame(()=>{i.className='on';o.forEach(x=>x.className='')}));setTimeout(()=>o.forEach(x=>x.remove()),1200)};i.src=img(f,185)}

const col=k=>provs.get(k)?.c||'#999';
/* Lien vers le film : fiche directe si on a son identifiant, sinon recherche du titre, sinon page TMDB/JustWatch qui mène à la plateforme */
const FICHE={netflix:i=>'https://www.netflix.com/title/'+i,disney:i=>'https://www.disneyplus.com/browse/'+i,appletv:i=>'https://tv.apple.com/movie/'+i};
const CHERCHE={netflix:'https://www.netflix.com/search?q=',prime:'https://www.primevideo.com/search?phrase='};
const watch=(f,p)=>{const i=f.li?.[p];return i?FICHE[p](encodeURIComponent(i)):CHERCHE[p]?CHERCHE[p]+encodeURIComponent(f.t):`https://www.themoviedb.org/movie/${f.id}/watch?locale=${D.code||'FR'}`};
const tags=f=>[...f.pr].sort((a,b)=>my.has(b)-my.has(a)).map(p=>{const v=provs.get(p)||{n:p},h=(v.lo?`<img src="https://image.tmdb.org/t/p/w92${esc(v.lo)}" alt="" data-ko="1">`:'<i></i>')+esc(v.n),a=`class="tag" style="--c:${esc(col(p))}" aria-label="Ouvrir ${esc(f.t)} sur ${esc(v.n)}"`;return window.DEMO?`<button ${a} data-act="noapp" data-v="${esc(v.n)}">${h}</button>`:`<a ${a} href="${esc(watch(f,p))}" target="_blank" rel="noopener">${h}</a>`}).join('');
const noteH=f=>`<span class="note">${r1(note(f))}<small>${f.im?'IMDb':'TMDB'}</small></span>`;
const card=f=>`<button class="card" data-act="film" data-id="${f.id}"><span class="im">${pic(f)}<span class="dots">${f.pr.filter(p=>!my.size||my.has(p)).slice(0,4).map(p=>`<u style="--c:${esc(col(p))}"></u>`).join('')}</span></span><b>${esc(f.t)}</b><span class="s"><span>${f.y||''}</span><strong>${r1(note(f))}</strong></span></button>`;
const chip=(act,v,l,on)=>`<button class="chip" data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!on}">${esc(l)}</button>`;
const demoLine=()=>window.DEMO?'<p class="demo">Démo : films, notes et disponibilités inventés.</p>':'';

/* ---- Ce soir ---- */
function candidates(){const m=MOODS.find(x=>x[0]===ton.mood)[2],d=durs().find(x=>x[0]===ton.dur)||DURS[0];return pool().filter(f=>!isSeen(f)&&(!m.length||f.g.some(g=>m.includes(g)))&&(!d[0]||f.d>=d[2]&&f.d<=d[3]))}
function deal(fresh){const c=candidates().sort((a,b)=>wr(b)-wr(a)).slice(0,150);let left=c.filter(f=>!ton.shown.includes(f.id));if(fresh||left.length<3){ton.shown=[];left=c}
 const out=[];while(out.length<3&&left.length){const i=Math.floor(Math.random()**1.700*left.length);out.push(left.splice(i,1)[0].id)}ton.ids=out;ton.shown.push(...out)}
const rows=()=>{const p=pool().filter(f=>!isSeen(f)),y=new Date().getFullYear(),ago=new Date(Date.now()-21*864e5).toISOString().slice(0,10),fav=loved(),top=a=>a.sort((x,z)=>wr(z)-wr(x)).slice(0,20);return[
 ['Dans ta liste',top(D.films.filter(f=>isList(f)&&mine(f)&&!isSeen(f))),{},'liste'],
 ['Arrivés récemment',p.filter(f=>newest(f)>=ago).sort((a,b)=>newest(b).localeCompare(newest(a))||wr(b)-wr(a)).slice(0,20),{sort:'nouv'}],
 ...fav.map(f=>['Parce que tu as aimé '+f.t,near(f),null]),
 ['Pépites méconnues',top(p.filter(gem)),{sort:'pepite'}],['Moins de 1 h 40',top(p.filter(f=>f.d&&f.d<=100)),{max:100}],
 ['Sorties récentes',top(p.filter(f=>f.y>=y-1)),{sort:'recent'}],['Grands classiques',top(p.filter(f=>f.y&&f.y<1980)),{sort:'note',dec:1}]].filter(r=>r[1].length>2)};
/* Films notés 4/5 ou plus sur Letterboxd : deux par jour, en tournant */
function loved(){const a=[...lbS].filter(([i,x])=>x[2]>=4).map(([i])=>by.get(i)),k=Math.floor(Date.now()/864e5);return a.length?[...new Set([a[k%a.length],a[(k*7+3)%a.length]])]:[]}
const near=f=>D.films.filter(x=>x.id!==f.id&&mine(x)&&!isSeen(x)).map(x=>[x,(x.r&&x.r===f.r?3:0)+x.g.filter(g=>f.g.includes(g)).length+(x.c||[]).filter(c=>f.c?.includes(c)).length*1.5+wr(x)/4-Math.abs((x.y||0)-(f.y||0))/60]).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0]);
let RW=[];
function stage(){const fs=ton.ids.map(i=>by.get(i)).filter(Boolean),f=fs[0];if(!f)return`<div class="empty" style="grid-area:s"><h2>Rien ne correspond</h2><p class="dim">Essaie une autre envie, une autre durée, ou ajoute une plateforme.</p></div>`;
 return`<div class="stage">${fs.map((x,i)=>`<button class="p${i}" data-act="stage" data-id="${x.id}" aria-label="${esc(x.t)}">${pic(x,500)}</button>`).join('')}</div><div class="pick">${pickIn(f)}</div>`}
const pickIn=f=>`<h2>${esc(f.t)}</h2><p class="meta">${noteH(f)}<span>${f.y||''}</span><span>${hm(f.d)}</span><span class="dim">${fin(f)}</span></p><div class="meta">${tags(f)}</div><p class="dim syn">${esc(f.o)}</p><div class="row"><button class="btn" data-act="film" data-id="${f.id}">Voir la fiche</button><button class="btn alt" data-act="again">Trois autres</button>${lbx(f)}</div>`;
function vSoir(){if(!ton.ids.length)deal(true);RW=rows();amb(by.get(ton.ids[0]));
 return`<div class="tn"><div class="hd">${demoLine()}<h1>Qu’est-ce qu’on regarde ce soir ?</h1></div><div class="ctl"><div class="chips" role="group" aria-label="Envie">${MOODS.map(m=>chip('mood',m[0],m[1],ton.mood===m[0])).join('')}</div><div class="chips" role="group" aria-label="Durée">${durs().map(d=>chip('dur',d[0],d[1],ton.dur===d[0])).join('')}</div></div>${stage()}</div>`
 +RW.map((r,i)=>`<section class="r"><div class="rh"><h2>${esc(r[0])}</h2>${r[2]?`<button data-act="more" data-v="${i}">Tout voir</button>`:''}</div><div class="rail">${r[1].map(card).join('')}</div></section>`).join('')+credits()}
const credits=()=>`<p class="dim sm" style="margin-top:48px">${D.date?`Catalogue ${esc(D.region||'France')} du ${new Date(D.date).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}. `:''}Disponibilités : JustWatch. Films et affiches : TMDB. Cette appli utilise l’API TMDB sans être approuvée ni certifiée par TMDB. Notes : information fournie par IMDb (imdb.com), utilisée avec autorisation.</p>`;

/* ---- Explorer ---- */
function found(){const q=norm(F.q).split(' ').filter(Boolean);let a=pool().filter(f=>(!F.g||f.g.includes(F.g))&&note(f)>=F.min&&(F.max>=240||f.d&&f.d<=F.max)&&(!F.dec||(F.dec===1?f.y&&f.y<1980:f.y>=F.dec&&f.y<F.dec+10))&&(!F.hide||!isSeen(f))&&(!q.length||q.every(w=>f.k.includes(w))));
 const s={nouv:(a,b)=>newest(b).localeCompare(newest(a))||wr(b)-wr(a),note:(a,b)=>wr(b)-wr(a),pepite:(a,b)=>wr(b)-wr(a),pop:(a,b)=>(b.pop||0)-(a.pop||0),recent:(a,b)=>(b.y||0)-(a.y||0)||wr(b)-wr(a),ancien:(a,b)=>(a.y||9999)-(b.y||9999),court:(a,b)=>(a.d||999)-(b.d||999),az:(a,b)=>a.t.localeCompare(b.t,'fr')}[F.sort];if(F.sort==='pepite')a=a.filter(gem);if(F.sort==='nouv')a=a.filter(newest);return a.sort(s)}
const nFilt=()=>(F.min>0)+(F.max<240)+(F.dec>0);
function vExpl(){return`<h1>Explorer</h1><div class="search"><input id="q" type="search" placeholder="Film, réalisateur, acteur" aria-label="Rechercher" value="${esc(F.q)}" autocomplete="off"><button class="pill" data-act="filters" id="fb"></button></div><div class="chips" id="gs"></div><div class="bar"><span class="dim" id="cnt"></span><select id="sort" aria-label="Trier">${Object.entries(SORTS).filter(([k])=>k!=='nouv'||F.sort===k||D.films.some(f=>f.n)).map(([k,v])=>`<option value="${k}"${F.sort===k?' selected':''}>${v}</option>`).join('')}</select></div><div id="res"></div>`}
function results(){const a=found();$('#fb').textContent='Filtres'+(nFilt()?' · '+nFilt():'');const gl=$('#gs').scrollLeft;$('#gs').innerHTML=chip('genre',0,'Tous',!F.g)+Object.entries(D.genres).sort((x,y)=>x[1].localeCompare(y[1],'fr')).map(([k,v])=>chip('genre',k,v,F.g==k)).join('');$('#gs').scrollLeft=gl;
 $('#cnt').textContent=nf(a.length)+(a.length>1?' films':' film');amb(a[0]);
 $('#res').innerHTML=a.length?`<div class="grid">${a.slice(0,limit).map(card).join('')}</div>${a.length>limit?'<div id="end" style="height:1px"></div>':''}`:`<div class="empty"><h2>Aucun film trouvé</h2><p class="dim">Élargis les filtres ou ajoute une plateforme.</p><button class="btn alt" data-act="reset">Effacer les filtres</button></div>`;
 const e=$('#end');if(e){const io=new IntersectionObserver(x=>{if(x[0].isIntersecting){io.disconnect();limit+=60;results()}},{rootMargin:'900px'});io.observe(e)}put('f',{...F,q:''})}

/* ---- À deux ---- */
const NO='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',YES='<svg viewBox="0 0 24 24"><path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20Z"/></svg>';
function vDuo(){if(duo.ph==='intro')return`<div class="duo" style="padding-top:6vh"><h1>Trouvez un film à deux</h1><p class="dim" style="max-width:40ch">Chacun son tour swipe les mêmes 12 films sur ce téléphone. À la fin, on garde ceux qui vous plaisent à tous les deux.</p><div class="chips wrapc" style="justify-content:center">${MOODS.map(m=>chip('dmood',m[0],m[1],(duo.mood||'')===m[0])).join('')}</div><button class="btn" data-act="dstart">Commencer</button></div>`;
 if(duo.ph==='pass')return`<div class="duo" style="padding-top:14vh"><h1>Passe le téléphone</h1><p class="dim">Au tour de la deuxième personne. Tes choix restent cachés.</p><button class="btn" data-act="dgo">C’est moi</button></div>`;
 if(duo.ph==='end'){const m=duo.deck.filter(i=>duo.l[0].has(i)&&duo.l[1].has(i)).map(i=>by.get(i));amb(m[0]);return`<div class="duo" style="margin-bottom:26px"><h1>${m.length?(m.length>1?m.length+' films vous plaisent':'C’est celui-là'):'Pas de film en commun'}</h1><p class="dim">${m.length?'Touchez une affiche pour voir où le regarder.':'Refaites un tour avec 12 autres films.'}</p></div><div class="grid" style="${m.length<3?'grid-template-columns:repeat('+m.length+',minmax(0,200px));justify-content:center':''}">${m.map(card).join('')}</div><div class="duo" style="margin-top:28px"><button class="btn${m.length?' alt':''}" data-act="dre">Refaire un tour</button></div>`}
 const f=by.get(duo.deck[duo.i]),n=by.get(duo.deck[duo.i+1]);amb(f);
 return`<div class="duo"><p class="dim">${duo.who?'Deuxième':'Première'} personne</p><div class="prog"><i style="width:${duo.i/duo.deck.length*100}%"></i></div><div class="deck">${n?`<div style="transform:scale(.93) translateY(20px)" data-id="${n.id}">${pic(n,500)}</div>`:''}<div id="cur" data-id="${f.id}">${pic(f,500)}<em class="y">Oui</em><em class="n">Non</em></div></div><div><h2>${esc(f.t)}</h2><p class="meta" style="justify-content:center;margin-top:6px">${noteH(f)}<span>${f.y||''}</span><span>${hm(f.d)}</span></p></div><div class="row"><button class="round" data-act="dno" aria-label="Non">${NO}</button><button class="btn alt" style="align-self:center" data-act="film" data-id="${f.id}">Fiche</button><button class="round y" data-act="dyes" aria-label="Oui">${YES}</button></div></div>`}
let busy=false;function vote(y){const c=$('#cur');if(!c||busy)return;busy=true;c.classList.remove('drag');c.style.transform=`translateX(${y?130:-130}vw) rotate(${y?24:-24}deg)`;if(y)duo.l[duo.who].add(duo.deck[duo.i]);setTimeout(()=>{busy=false;duo.i++;if(duo.i>=duo.deck.length){duo.ph=duo.who?'end':'pass';duo.i=0}if(tab==='duo')draw()},reduced?0:270)}
let dx=0,sx=null;view.addEventListener('pointerdown',e=>{const c=e.target.closest('#cur');if(c&&!busy){sx=e.clientX;dx=0;c.setPointerCapture(e.pointerId);c.classList.add('drag')}});
view.addEventListener('pointermove',e=>{const c=$('#cur');if(sx===null||!c)return;dx=e.clientX-sx;c.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;c.querySelector('.y').style.opacity=Math.max(0,dx/90);c.querySelector('.n').style.opacity=Math.max(0,-dx/90)});
const drop=()=>{if(sx===null)return;sx=null;const c=$('#cur');if(!c)return;if(Math.abs(dx)>90)vote(dx>0);else{c.classList.remove('drag');c.style.transform='';c.querySelectorAll('em').forEach(x=>x.style.opacity=0)}};view.addEventListener('pointerup',drop);view.addEventListener('pointercancel',()=>{dx=0;drop()});

/* ---- Ma liste ---- */
let sub='l';
function vListe(){const a=D.films.filter(sub==='l'?f=>isList(f)&&!isSeen(f):isSeen).sort((x,y)=>mine(y)-mine(x)||wr(y)-wr(x)),ok=a.filter(mine),no=a.filter(f=>!mine(f)),imp=lb.w.length+lb.s.length;amb(a[0]);
 const by1=D.providers.map(p=>[p,a.filter(f=>f.pr.includes(p.k)).length]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]).slice(0,6);
 return`<h1>Ma liste</h1><div class="chips" style="margin-top:14px;margin-bottom:18px">${chip('sub','l','À voir',sub==='l')}${chip('sub','s','Déjà vus',sub==='s')}</div>${sub==='l'&&ok.length>1?'<button class="btn" data-act="spin" style="margin-bottom:22px">Tirer un film au sort</button>':''}${a.length?`${ok.length?`<div class="grid">${ok.map(card).join('')}</div>`:''}${no.length?`<section class="r"><h2 style="margin-bottom:14px">Sur d’autres plateformes</h2><div class="grid">${no.map(card).join('')}</div></section>`:''}`:`<div class="empty"><h2>${sub==='l'?'Ta liste est vide':'Aucun film vu'}</h2><p class="dim">${sub==='l'?'Ajoute un film depuis sa fiche, ou importe ta watchlist Letterboxd.':'Marque un film comme vu pour qu’il ne soit plus proposé.'}</p></div>`}
 ${sub==='l'&&a.length>2?`<section class="r"><h2 style="margin-bottom:14px">Où sont les films de ta liste</h2><div class="bars">${by1.map(([p,n])=>`<div><span>${esc(p.n)}</span><i><u style="width:${n/by1[0][1]*100}%;--c:${esc(p.c)}"></u></i><b>${n}</b></div>`).join('')}</div></section>`:''}
 <section class="r"><h2>Letterboxd</h2><p class="dim" style="margin:8px 0 14px;max-width:62ch">${imp?`À voir : ${nf(lb.w.length)} importés, dont ${nf(lbW.size)} dans ce catalogue. Vus : ${nf(lb.s.length)} importés, dont ${nf(lbS.size)} dans ce catalogue.`:'Sur letterboxd.com : Settings, Data, Export your data. Choisis ensuite le fichier zip ici : ta watchlist, tes films vus et tes notes sont lus sur cet appareil.'}</p><div class="row"><label class="btn alt file">${imp?'Réimporter':'Importer mon export'}<input type="file" id="lbx" accept=".zip,.csv" multiple></label>${imp?'<button class="btn alt" data-act="lbdel">Retirer l’import</button>':''}</div></section>`}
function csv(t){const R=[[]];let c='',q=false;for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===','){R[R.length-1].push(c);c=''}else if(x==='\n'){R[R.length-1].push(c.replace(/\r$/,''));c='';R.push([])}else c+=x}R[R.length-1].push(c);const h=R.shift().map(s=>s.replace(/^\uFEFF/,''));return R.filter(r=>r.length>=h.length).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))}
async function unzip(file){const b=await file.arrayBuffer(),v=new DataView(b),out={};let e=b.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');let p=v.getUint32(e+16,true);
 for(let n=v.getUint16(e+10,true);n--;){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),lo=v.getUint32(p+42,true),name=new TextDecoder().decode(new Uint8Array(b,p+46,nl));
  if(/^(watchlist|watched|ratings)\.csv$/.test(name)){const st=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),raw=new Blob([new Uint8Array(b,st,cs)]);out[name]=m?await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():await raw.text()}
  p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}return out}
async function importLb(files){try{let o={};for(const f of files)o=/\.zip$/i.test(f.name)?{...o,...await unzip(f)}:{...o,[(f.name.match(/watchlist|watched|ratings/i)||[f.name])[0].toLowerCase()+'.csv']:await f.text()};
 const w=o['watchlist.csv'],s=o['watched.csv'],r=o['ratings.csv'];if(!w&&!s&&!r)throw Error('vide');const S=new Map;for(const t of[s,r])if(t)for(const x of csv(t))S.set(x.Name+'|'+x.Year,[x.Name,+x.Year,+x.Rating||0]);
 lb={w:w?csv(w).map(x=>[x.Name,+x.Year]):lb.w,s:S.size?[...S.values()]:lb.s};put('lb',lb);matchLb();draw();toast('Import terminé')}catch(e){toast('Fichier non reconnu : choisis l’export Letterboxd')}}
function matchLb(){const one=([n,y])=>{const c=(titles.get(norm(n))||[]).filter(f=>Math.abs(f.y-y)<=1);return c.find(f=>f.y===y)||c[0]};lbW=new Map;lbS=new Map;for(const x of lb.w){const f=one(x);if(f)lbW.set(f.id,x)}for(const x of lb.s){const f=one(x);if(f)lbS.set(f.id,x)}}

/* ---- Feuilles ---- */
function open(h){inn.innerHTML=`<div class="grab"><button class="x" data-act="close" aria-label="Fermer">×</button></div>`+h;inn.scrollTop=0;if(!sheet.open)sheet.showModal();requestAnimationFrame(()=>requestAnimationFrame(()=>sheet.classList.add('in')))}
let after=null;function close(){sheet.classList.remove('in');sheet.style.transform='';setTimeout(()=>{if(!sheet.classList.contains('in'))sheet.close();const a=after;after=null;a?.()},reduced?0:300)}
sheet.addEventListener('cancel',e=>{e.preventDefault();close()});sheet.addEventListener('click',e=>{if(e.target===sheet)close()});
{let y0=null,d=0;inn.addEventListener('pointerdown',e=>{if(e.target.classList.contains('grab')&&innerWidth<900){y0=e.clientY;d=0;e.target.setPointerCapture(e.pointerId);sheet.style.transition='none'}});inn.addEventListener('pointermove',e=>{if(y0===null)return;d=Math.max(0,e.clientY-y0);sheet.style.transform=`translateY(${d}px)`});const up=()=>{if(y0===null)return;y0=null;sheet.style.transition='';if(d>110)close();else sheet.style.transform=''};inn.addEventListener('pointerup',up);inn.addEventListener('pointercancel',up)}
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
/* Page Letterboxd du film : connecté à ton compte, tu y vois les notes de tes amis */
const lbx=f=>window.DEMO?'<button class="btn alt" data-act="nolb">Letterboxd</button>':`<a class="btn alt" href="https://letterboxd.com/tmdb/${f.id}/" target="_blank" rel="noopener">Letterboxd</a>`;
const lbApp=(f,a)=>`letterboxd://x-callback-url/${a}?${a==='log'?'name':'type=film&query'}=${encodeURIComponent(f.te||f.to||f.t)}`;
function spin(){const a=D.films.filter(f=>isList(f)&&!isSeen(f)&&mine(f)),w=a[Math.floor(Math.random()*a.length)];if(!w)return;if(reduced)return film(w);open('<div class="spin"><h2>Et ce soir, ce sera…</h2><div data-id="0"></div></div>');let i=0;const N=16;(function t(){const b=$('.spin div');if(!b||!sheet.open)return;const f=i===N?w:a[(i*5+1)%a.length];b.dataset.id=f.id;b.innerHTML=pic(f);if(i++<N)setTimeout(t,55+i*i*1.500);else{b.className='win';setTimeout(()=>$('.spin')&&sheet.classList.contains('in')&&film(w),1100)}})()}
function film(f){const mr=lbS.get(f.id)?.[2],nr=near(f);
 open(`<div class="hero" data-id="${f.id}">${f.b?`<img class="bk sharp" src="https://image.tmdb.org/t/p/w780${esc(f.b)}" alt="" data-ko="1">`:`<img class="bk" src="${esc(img(f,185))}" alt="">`}<img class="po" src="${esc(img(f))}" alt="Affiche de ${esc(f.t)}"><div><h2>${esc(f.t)}</h2><p class="dim">${[f.y,hm(f.d),f.r].filter(Boolean).map(esc).join(' · ')}</p></div></div><div class="body"><div class="big">${f.im?`<div><strong>${r1(f.im)}</strong><span class="dim sm">IMDb, ${nf(f.iv)} votes</span></div>`:''}${f.tm?`<div><strong>${r1(f.tm)}</strong><span class="dim sm">TMDB</span></div>`:''}${mr?`<div><strong>${r1(mr)}</strong><span class="dim sm">Ta note sur 5</span></div>`:''}</div><div><p style="font-weight:600;margin-bottom:8px">Regarder sur</p><div class="row" style="gap:8px">${tags(f)}</div></div>
 <div class="row"><button class="btn" data-act="tlist" data-id="${f.id}">${isList(f)?'Dans ta liste ✓':'Ajouter à ma liste'}</button><button class="btn alt" data-act="tseen" data-id="${f.id}">${isSeen(f)?'Déjà vu ✓':'Déjà vu'}</button>${lbx(f)}${f.v?`<a class="btn alt" href="https://www.youtube.com/watch?v=${esc(f.v)}" target="_blank" rel="noopener">Bande-annonce</a>`:''}</div>
 ${f.tg?`<p class="tgl">${esc(f.tg)}</p>`:''}<p>${esc(f.o||'Pas de résumé en français.')}</p><p class="dim sm">${f.g.map(g=>esc(D.genres[g])).filter(Boolean).join(', ')}${f.c?.length?`<br>Avec ${f.c.map(esc).join(', ')}`:''}${f.to&&f.to!==f.t?`<br>Titre original : ${esc(f.to)}`:''}</p>
 ${window.DEMO?'':`<div class="links"><a href="https://www.themoviedb.org/movie/${f.id}/watch?locale=${esc(D.code||'FR')}" target="_blank" rel="noopener">Où le regarder</a>${ios?`<a href="${esc(lbApp(f,'search'))}">Chercher dans l’appli Letterboxd</a><a href="${esc(lbApp(f,'log'))}">Noter sur Letterboxd</a>`:''}${f.ii?`<a href="https://www.imdb.com/title/${esc(f.ii)}/" target="_blank" rel="noopener">IMDb</a>`:''}</div>`}
 ${nr.length?`<div><h2 style="font-size:20px;margin-bottom:12px">Dans le même esprit</h2><div class="rail" style="margin:0 -22px;padding-inline:22px">${nr.map(card).join('')}</div></div>`:''}</div>`)}
function platforms(){const n={};D.films.forEach(f=>f.pr.forEach(p=>n[p]=(n[p]||0)+1));open(`<div class="body"><div><h2>Tes plateformes</h2><p class="dim" style="margin-top:6px">L’appli ne propose que ce que tu peux regarder. Sans choix, tout est affiché.</p></div><div class="pf">${D.providers.filter(p=>n[p.k]).map(p=>`<button data-act="tp" data-v="${esc(p.k)}" aria-pressed="${my.has(p.k)}" style="--c:${esc(p.c)}"><span>${esc(p.n)}<small>${nf(n[p.k])} films</small></span></button>`).join('')}</div><div class="stick"><button class="btn" data-act="close">Terminé</button></div></div>`);after=()=>{ton.ids=[];ton.shown=[];limit=60;draw()}}
function filters(){open(`<div class="body"><h2>Filtres</h2><label class="l"><span>Note minimale <b id="mo"></b></span><input type="range" id="fmin" min="0" max="9" step="0.5" value="${F.min}"></label><label class="l"><span>Durée maximale <b id="xo"></b></span><input type="range" id="fmax" min="70" max="240" step="10" value="${F.max}"></label><div><p style="font-weight:600;margin-bottom:8px">Époque</p><div class="chips wrapc">${[[0,'Toutes'],[2020,'Années 2020'],[2010,'Années 2010'],[2000,'Années 2000'],[1990,'Années 1990'],[1980,'Années 1980'],[1,'Avant 1980']].map(d=>chip('dec',d[0],d[1],F.dec===d[0])).join('')}</div></div><div class="chips">${chip('hide','','Masquer les films déjà vus',F.hide)}</div><div class="stick"><button class="btn" data-act="close" id="fok"></button></div></div>`);fl()}
function fl(){$('#mo').textContent=F.min?r1(F.min)+' et plus':'Toutes';$('#xo').textContent=F.max>=240?'Toutes':hm(F.max);const n=found().length;$('#fok').textContent=n?`Voir ${nf(n)} film${n>1?'s':''}`:'Aucun film';limit=60;results()}
let tt;function toast(s){const t=$('#toast');(sheet.open?sheet:document.body).append(t);t.textContent=s;void t.offsetWidth;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2200)}

/* ---- Rendu et actions ---- */
function draw(){view.innerHTML={soir:vSoir,expl:vExpl,duo:vDuo,liste:vListe}[tab]();if(tab==='expl')results();
 $('#tabs').innerHTML||='<i></i>'+TABS.map(t=>`<button data-act="tab" data-v="${t[0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t[2]}"/></svg>${t[1]}</button>`).join('');
 $('#tabs i').style.transform=`translateX(${TABS.findIndex(t=>t[0]===tab)*100}%)`;document.querySelectorAll('#tabs button').forEach(b=>b.dataset.v===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 $('#platbtn').textContent=my.size?my.size+(my.size>1?' plateformes':' plateforme'):'Mes plateformes'}
function go(t){tab=t;const f=()=>{draw();scrollTo(0,0)};document.startViewTransition&&!reduced?document.startViewTransition(f):f()}
function startDuo(){const m=MOODS.find(x=>x[0]===(duo.mood||''))[2],c=pool().filter(f=>!isSeen(f)&&(!m.length||f.g.some(g=>m.includes(g)))).sort((a,b)=>wr(b)-wr(a)).slice(0,200),d=[];while(d.length<12&&c.length)d.push(c.splice(Math.floor(Math.random()*c.length),1)[0].id);if(!d.length)return toast('Aucun film pour cette envie');duo={...duo,ph:'go',who:0,i:0,deck:d,l:[new Set,new Set]};draw()}
const A={spin,noapp:v=>toast('Film inventé : le vrai bouton ouvre '+v),nolb:()=>toast('Film inventé : le vrai bouton ouvre sa page Letterboxd'),tab:v=>go(v),platforms,filters,close,film:(v,id)=>film(by.get(id)),
 mood:v=>{ton.mood=v;deal(true);soir()},dur:v=>{ton.dur=+v;deal(true);soir()},again:()=>{deal();soir()},
 stage:(v,id)=>{const i=ton.ids.indexOf(id);if(!i)return film(by.get(id));[ton.ids[0],ton.ids[i]]=[ton.ids[i],ton.ids[0]];document.querySelectorAll('.stage button').forEach(b=>b.className='p'+ton.ids.indexOf(+b.dataset.id));$('.pick').innerHTML=pickIn(by.get(id));amb(by.get(id))},
 more:v=>{const r=RW[v];if(r[3])return go(r[3]);F={...F0,...r[2]};limit=60;go('expl')},
 genre:v=>{F.g=+v;limit=60;results()},reset:()=>{F={...F0};draw()},dec:(v,i,b)=>{F.dec=+v;press(b);fl()},hide:(v,i,b)=>{F.hide=!F.hide;b.setAttribute('aria-pressed',F.hide);fl()},
 tp:(v,i,b)=>{my.has(v)?my.delete(v):my.add(v);b.setAttribute('aria-pressed',my.has(v));put('my',[...my])},
 tlist:(v,id,b)=>{const f=by.get(id),on=isList(f);if(on){list.delete(id);const e=lbW.get(id);if(e){lb.w=lb.w.filter(x=>x!==e);lbW.delete(id);put('lb',lb)}}else list.add(id);put('list',[...list]);b.textContent=on?'Ajouter à ma liste':'Dans ta liste ✓';toast(on?'Retiré de ta liste':'Ajouté à ta liste');after=soft},
 tseen:(v,id,b)=>{const f=by.get(id),on=isSeen(f);if(on){seen.delete(id);const e=lbS.get(id);if(e){lb.s=lb.s.filter(x=>x!==e);lbS.delete(id);put('lb',lb)}}else seen.set(id,1);put('seen',[...seen]);b.textContent=on?'Déjà vu':'Déjà vu ✓';toast(on?'Remis dans les propositions':'Ne sera plus proposé');after=soft},
 dmood:(v,i,b)=>{duo.mood=v;press(b)},dstart:startDuo,dgo:()=>{duo.ph='go';duo.who=1;duo.i=0;draw()},dre:()=>{duo={ph:'intro',mood:duo.mood};draw()},dyes:()=>vote(true),dno:()=>vote(false),
 sub:v=>{sub=v;draw()},lbdel:()=>{lb={w:[],s:[]};put('lb',lb);matchLb();draw()}};
const press=b=>b.parentNode.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));
/* Met à jour l'écran sans perdre la position ni les réglages */
const soft=()=>{if(tab==='duo')return;if(tab==='soir')ton.ids=ton.ids.filter(i=>!isSeen(by.get(i)));if(tab==='soir'&&!ton.ids.length)deal(true);const y=scrollY;draw();scrollTo(0,y)};
function soir(){const l=[...view.querySelectorAll('.ctl .chips')].map(c=>c.scrollLeft),y=scrollY;draw();view.querySelectorAll('.ctl .chips').forEach((c,i)=>c.scrollLeft=l[i]);scrollTo(0,y)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)A[b.dataset.act]?.(b.dataset.v,+b.dataset.id,b)});
let qt;document.addEventListener('input',e=>{const t=e.target;if(t.id==='q'){clearTimeout(qt);qt=setTimeout(()=>{F.q=t.value;limit=60;if(tab==='expl')results()},130)}if(t.id==='fmin'){F.min=+t.value;fl()}if(t.id==='fmax'){F.max=+t.value;fl()}});
document.addEventListener('change',e=>{if(e.target.id==='sort'){F.sort=e.target.value;limit=60;results()}if(e.target.id==='lbx')importLb([...e.target.files])});
document.addEventListener('keydown',e=>{if(tab==='duo'&&duo.ph==='go'&&!sheet.open){if(e.key==='ArrowRight')vote(true);if(e.key==='ArrowLeft')vote(false)}});

/* ---- Données ---- */
function boot(d){D=d;by=new Map(D.films.map(f=>[f.id,f]));provs=new Map(D.providers.map(p=>[p.k,p]));titles=new Map;
 for(const f of D.films){f.k=norm([f.t,f.to,f.te,f.r,...(f.c||[])].join(' '));for(const t of new Set([f.t,f.to,f.te].map(norm)))if(t)(titles.get(t)||titles.set(t,[]).get(t)).push(f)}
 my=new Set([...my].filter(p=>provs.has(p)));if(F.g&&!D.genres[F.g])F.g=0;matchLb();$('#top').hidden=$('#tabs').hidden=false;draw();if(!get('hello',0)){put('hello',1);platforms()}}
async function decode(buf,pw){const u=new Uint8Array(buf),k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']),key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:u.slice(0,16),iterations:250000},k,{name:'AES-GCM',length:256},false,['decrypt']),z=await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(16,28)},key,u.slice(28));
 return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}
function lock(buf,bad){$('#top').hidden=$('#tabs').hidden=true;view.innerHTML=`<form class="lock"><h1>Séance</h1><p class="dim">Entre le mot de passe choisi à l’installation. Il est demandé une seule fois sur cet appareil.</p><input id="pw" type="password" aria-label="Mot de passe" autocomplete="current-password" required><p role="alert">${bad?'Mot de passe incorrect.':''}</p><button class="btn">Ouvrir</button></form>`;$('form').onsubmit=async e=>{e.preventDefault();const p=$('#pw').value;try{const d=await decode(buf,p);put('pw',p);boot(d)}catch{lock(buf,true)}}}
(async()=>{if(window.DEMO)return boot(window.DEMO);if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 view.innerHTML='<p class="empty dim">Chargement du catalogue…</p>';let buf;try{const r=await fetch('films.bin');if(!r.ok)throw 0;buf=await r.arrayBuffer()}catch{view.innerHTML='<div class="empty"><h2>Catalogue introuvable</h2><p class="dim">Vérifie ta connexion, puis que la mise à jour « Catalogue » a réussi dans l’onglet Actions de GitHub.</p></div>';return}
 const p=get('pw','');if(p)try{return boot(await decode(buf,p))}catch{}lock(buf,!!p)})();
}
