const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const R=Object.fromEntries(DATA.recipes.map(r=>[r.slug,r]));
const O=Object.fromEntries(DATA.options.map(o=>[o.id,o]));
const KEY='naella-redesign';
let S={people:2,days:DATA.config.days,shop:{},mise:{}};
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const PHOTOS=['aderezo-de-cilantro-cremoso','aguita-fresca-de-jamaica','arroz-cilantro-y-limon','calabacitas-horneadas','carnitas-de-cerdo-express','ensalada-de-repollo','pan-de-churro','pollo-a-la-mexicana','salsa-de-pina','salsa-verde','tinga-de-pollo','tofu-fajita','tortillas-de-platano','tortitas-de-lentejas'];
const img=(slug,cls='photo')=>PHOTOS.includes(slug)?`<img class="${cls}" src="assets/${slug}.jpg" alt="${R[slug]?.title||''}" loading="lazy">`:'';
const times=slug=>S.days.flatMap(d=>d.meals).filter(m=>O[m.optionId]?.linkedRecipeSlug===slug).length;
const portions=slug=>S.people*Math.max(1,times(slug));
const planned=()=>DATA.recipes.filter(r=>times(r.slug)).sort((a,b)=>times(b.slug)-times(a.slug));
const num=n=>{const f={0.25:'¼',0.5:'½',0.75:'¾'},i=Math.floor(n),d=Math.round((n-i)*100)/100;return f[d]?(i||'')+f[d]:String(Math.round(n*10)/10).replace('.',',')};
const PLURAL={cucharada:'cucharadas',cucharadita:'cucharaditas',taza:'tazas',unidad:'unidades'};
const qty=(q,u,k=1)=>q==null?'al gusto':`${num(q*k)} ${q*k>1?PLURAL[u]||u||'':u||''}`.trim();
const ICON={home:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',week:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',book:'<path d="M4 5a2 2 0 012-2h14v18H6a2 2 0 01-2-2zM4 17h16"/>',cart:'<path d="M3 4h2l3 11h10l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>',pot:'<path d="M5 10h14v7a3 3 0 01-3 3H8a3 3 0 01-3-3zM2 10h20M9 6V3M15 6V3"/>'};
(()=>{const page=document.body.dataset.page;if(!page)return;
const items=[['biblioteca','Inicio','home'],['semana','Semana','week'],['recetas','Recetas','book'],['compra','Mercado','cart'],['preparar','Preparar','pot']];
document.body.insertAdjacentHTML('beforeend',`<nav class="tabs" aria-label="Principal" data-od-id="main-nav"><img class="brand" src="assets/naella-iso.png" alt="Naella">${items.map(([p,l,i])=>`<a href="${p}.html" ${p===page?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[i]}</svg>${l}</a>`).join('')}</nav>`)})();
