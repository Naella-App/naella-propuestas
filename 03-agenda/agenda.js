/* Naella, propuesta 4: La agenda.
   Un solo archivo para las 7 páginas. Lee window.DATA (../shared/data.js) y window.NaellaCalc
   (../shared/calc.js); NINGUNA cantidad se calcula aquí: todo lo que se muestra sale de NaellaCalc.
   Guarda el estado en localStorage["naella-flujos-04-v4"]; v4 (S18) arranca con la semana vacía. Cada página tiene <body data-page="..."> y <div id="app">. */
(function () {
  'use strict';
  const D = window.DATA;
  const C = window.NaellaCalc;
  const KEY = 'naella-flujos-04-v4';
  const IMG = '../shared/img/';
  const R = Object.fromEntries(D.recipes.map(r => [r.slug, r]));
  const O = Object.fromEntries(D.options.map(o => [o.id, o]));
  const WD = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const WDC = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const BASE = new Date(2027, 0, 4); // lunes 4 de enero de 2027: semana simulada del prototipo
  const MEALS = ['Comida 1', 'Comida 2', 'Comida 3'];
  const CATS = ['proteina', 'carbs', 'vegetales', 'grasas', 'frutas'];
  const CAT = { proteina: 'Proteína', vegetales: 'Vegetales', carbs: 'Carbohidrato', grasas: 'Grasa', frutas: 'Fruta' };
  const NONE = { carbs: 'c-ninguno', grasas: 'g-ninguno', frutas: 'f-ninguno' };
  const RCAT = { protein: 'Proteína', grain: 'Carbohidrato', vegetable: 'Vegetal', sauce: 'Salsa', dressing: 'Aderezo', dessert: 'Postre', hydration: 'Bebida' };
  const SHORT = {
    'carnitas-de-cerdo-express': 'Carnitas', 'tinga-de-pollo': 'Tinga', 'pollo-a-la-mexicana': 'Pollo a la mexicana',
    'calabacitas-horneadas': 'Calabacitas', 'ensalada-de-repollo': 'Ensalada de repollo', 'tortillas-de-platano': 'Tortillas de plátano',
    'arroz-cilantro-y-limon': 'Arroz', 'salsa-verde': 'Salsa verde', 'salsa-de-pina': 'Salsa de piña',
    'aderezo-de-cilantro-cremoso': 'Aderezo de cilantro', 'pan-de-churro': 'Pan de churro', 'aguita-fresca-de-jamaica': 'Agüita de jamaica',
    'tortitas-de-lentejas': 'Tortitas de lentejas', 'tofu-fajita': 'Tofu fajita'
  };
  // Recetas que no son comida del día: van "para acompañar" (plan.extras de NaellaCalc).
  const EXTRA_SLUGS = D.recipes.filter(r => !D.options.some(o => o.linkedRecipeSlug === r.slug)).map(r => r.slug);
  const optOf = slug => D.options.find(o => o.linkedRecipeSlug === slug);
  // El planeador es un punto de partida opcional, no el marco de la app (S10).
  const PLANEADOR = { name: 'Sabores de México', cover: 'book-mexico-cover.jpg', n: D.recipes.length };

  /* ---------- estado ---------- */
  const clone = x => JSON.parse(JSON.stringify(x));
  function picksFrom(days) {
    const p = { proteina: [], carbs: [], vegetales: [], grasas: [], frutas: [] };
    days.forEach(d => d.meals.forEach(m => { if (p[m.category] && !/-ninguno$/.test(m.optionId) && !p[m.category].includes(m.optionId)) p[m.category].push(m.optionId); }));
    return p;
  }
  // S18: una semana de ejemplo, solo como punto de partida opcional. La semana por defecto está vacía.
  const LAST = {
    name: 'Una semana de ejemplo',
    picks: { proteina: ['p-tinga-pollo', 'p-carnitas-cerdo', 'p-tortitas-lentejas', 'p-huevos'], carbs: ['c-arroz-cilantro-limon', 'c-tortillas-platano', 'c-arepa-maiz'],
      vegetales: ['v-calabacitas-horneadas', 'v-ensalada-repollo', 'v-rugula'], grasas: ['g-aguacate', 'g-queso-feta'], frutas: ['f-mango', 'f-fresas', 'f-banano'] },
    extras: ['salsa-verde', 'aderezo-de-cilantro-cremoso', 'aguita-fresca-de-jamaica']
  };
  const DEF = () => {
    const s = {
      people: D.config.peopleCount || 2,
      days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
      meals: MEALS.slice(),
      start: 'blanco', picks: { proteina: [], carbs: [], vegetales: [], grasas: [], frutas: [] }, extras: [], plan: [], rot: 0,
      over: {}, // S15: lo que ella cambió, comida por comida, encima de la propuesta de Naella
      planName: '',
      sched: { planear: { day: 4, time: '19:00' }, mercado: { day: 5, time: '09:00' }, cocinar: { day: 6, time: '09:00' }, armar: { time: '07:00' } },
      remind: true,
      done: { planear: false, mercado: false, cocinar: false, armar: {} },
      step: { planear: 0, mercado: 0, cocinar: 0 },
      armarStep: {}, armarOk: {},
      pantry: {}, cart: {}, ready: {}, tools: {}, timers: {}
    };
    return s;
  };
  let S;
  try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = DEF(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* modo privado */ } };

  /* ---------- utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const co = s => esc(C.es(s)); // español de Colombia: jugo, nevera, coma decimal
  const qs = k => new URLSearchParams(location.search).get(k);
  const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
  const NB = ' ';
  const hm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}`; };
  const mer = m => (((Math.round(m) % 1440) + 1440) % 1440) >= 720 ? `p.${NB}m.` : `a.${NB}m.`;
  const clock = m => `${hm(m)}${NB}${mer(m)}`; // espacios duros: la hora nunca se parte
  const range = (a, b) => mer(a) === mer(b) ? `${hm(a)} a ${hm(b)}${NB}${mer(b)}` : `${clock(a)} a ${clock(b)}`;
  const dur = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`; };
  const est = m => m < 60 ? C.approx(Math.round(m)) : `≈ ${dur(m)}`; // toda estimación lleva ≈ (S13)
  const ylist = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : (a[0] || '');
  const uniq = a => [...new Set(a)];
  const dayIdx = name => WDC.indexOf(name);
  const dateOf = off => { const d = new Date(BASE); d.setDate(d.getDate() + S.sched.planear.day + off); return d; };
  const fecha = d => `${d.getDate()} de ${MES[d.getMonth()]}`;
  const short = slug => SHORT[slug] || (R[slug] ? C.es(R[slug].title) : '');
  const low1 = s => s.charAt(0).toLowerCase() + s.slice(1);
  const photo = (slug, cls = '', alt) => R[slug] ? `<img class="${cls}" src="${IMG}${slug}.jpg" alt="${esc(alt == null ? R[slug].title : alt)}" loading="lazy">` : '';
  const fridgeDays = slug => { const m = R[slug] && R[slug].conservation && /(\d+)\s*d[ií]as/.exec(R[slug].conservation.fridge || ''); return m ? +m[1] : 4; };
  const optName = id => O[id] ? C.es(O[id].name) : '';

  const ICON = {
    planear: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 3v18M12 8h4M12 12h4M12 16h2"/>',
    mercado: '<path d="M3.5 9.5h17l-1.8 10a1 1 0 0 1-1 .8H6.3a1 1 0 0 1-1-.8z"/><path d="M8 9.5 11 3.5M16 9.5 13 3.5M9.5 13.5v3.5M14.5 13.5v3.5"/>',
    cocinar: '<path d="M4.5 10h15v7a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z"/><path d="M2.5 10h19M9 6.5c0-1.2 1.2-1.2 1.2-2.5M14 6.5c0-1.2 1.2-1.2 1.2-2.5"/>',
    armar: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M2 9h20M7.5 5.5h9M12 9v11"/>',
    noche: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 3h5"/>',
    minus: '<path d="M5 12h14"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    stove: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="10" r="2.5"/><circle cx="15.5" cy="10" r="2.5"/><path d="M7 16.5h10"/>',
    home: '<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/>',
    plate: '<circle cx="13" cy="12" r="7.5"/><circle cx="13" cy="12" r="4"/><path d="M2.5 4v5.5M4.5 4v16M2.5 9.5h2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    undo: '<path d="M9 7 4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/>',
    chev: '<path d="M6 9.5l6 6 6-6"/>'
  };
  const ico = (k, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[k]}</svg>`;

  /* ---------- plan: recetas elegidas repartidas en la semana ---------- */
  const orderedDays = () => S.days.slice().sort((a, b) => dayIdx(a) - dayIdx(b));
  // La propuesta de Naella: reparte las recetas elegidas por componente (rotación simple).
  // Se calcula para los 7 días con un índice fijo por día y comida, así quitar o sumar un día no cambia los demás.
  // Lo que ella cambia vive aparte, en S.over, y siempre gana sobre la propuesta (S15).
  function distribute() {
    if (S.start === 'planeador') { S.plan = clone(D.config.days); return; }
    const first = MEALS.find(m => S.meals.includes(m)) || MEALS[0];
    const rr = (arr, i) => arr.length ? arr[(i + S.rot) % arr.length] : null;
    S.plan = WDC.map((day, di) => {
      const d = { day, meals: [] };
      MEALS.forEach((ml, mi) => {
        const i = di * MEALS.length + mi;
        const push = (cat, id) => { id = id || NONE[cat]; if (id) d.meals.push({ mealLabel: ml, category: cat, optionId: id }); };
        push('proteina', rr(S.picks.proteina, i));
        push('carbs', rr(S.picks.carbs, i + 1));
        push('vegetales', rr(S.picks.vegetales, i + 2));
        push('grasas', rr(S.picks.grasas, i));
        if (ml === first) push('frutas', rr(S.picks.frutas, di)); // la fruta va con la primera comida del día
      });
      return d;
    });
  }
  const planDay = name => {
    let d = S.plan.find(x => x.day === name);
    if (!d) { // día que el planeador no trae: copia el día anterior
      const prev = S.plan.slice().sort((a, b) => dayIdx(a.day) - dayIdx(b.day)).filter(x => dayIdx(x.day) < dayIdx(name)).pop() || S.plan[0];
      d = { day: name, meals: prev ? clone(prev.meals) : [] };
      S.plan.push(d);
    }
    return d;
  };
  if (!S.plan.length) distribute();

  /* ---------- S15: cada comida de cada día, como ella la quiere ---------- */
  const COMP = ['proteina', 'carbs', 'vegetales', 'grasas', 'frutas'];
  const COMP1 = { proteina: 'Proteína', carbs: 'Carbohidrato', vegetales: 'Vegetal', grasas: 'Grasa', frutas: 'Fruta' };
  const NONE_TXT = { proteina: 'Sin proteína', carbs: 'Sin carbohidrato', vegetales: 'Sin vegetal', grasas: 'Sin grasa', frutas: 'Sin fruta' };
  const isNone = id => !id || /-ninguno$/.test(id) || !O[id];
  function baseCell(day, ml) {
    const parts = {}; COMP.forEach(c => { parts[c] = null; });
    planDay(day).meals.filter(m => m.mealLabel === ml).forEach(m => { if (!isNone(m.optionId)) parts[m.category] = m.optionId; });
    return parts;
  }
  // Una comida resuelta: la propuesta de Naella con los cambios de ella encima.
  function cell(day, ml) {
    const o = (S.over[day] || {})[ml] || {};
    const parts = Object.assign(baseCell(day, ml), o.parts || {});
    const off = 'off' in o ? !!o.off : !S.meals.includes(ml);
    return { off, parts, edited: !!(S.over[day] && S.over[day][ml]) };
  }
  const dayEdited = day => !!(S.over[day] && Object.keys(S.over[day]).length);
  const plannedMeals = day => MEALS.filter(ml => !cell(day, ml).off);
  const mealCount = () => S.days.reduce((a, d) => a + plannedMeals(d).length, 0);
  function dayMeals(day) {
    const out = [];
    plannedMeals(day).forEach(ml => { const c = cell(day, ml); COMP.forEach(k => { if (c.parts[k]) out.push({ mealLabel: ml, category: k, optionId: c.parts[k] }); }); });
    return out;
  }
  const overOf = (day, ml) => { const d = S.over[day] = S.over[day] || {}; return (d[ml] = d[ml] || {}); };
  function setPart(day, ml, cat, id) { const o = overOf(day, ml); o.parts = Object.assign(o.parts || {}, { [cat]: id || null }); save(); }
  function setMealOn(day, ml, on) { overOf(day, ml).off = !on; save(); }
  function setDayOn(day, on) {
    if (on) { if (!S.days.includes(day)) S.days.push(day); } else if (S.days.length > 1) S.days = S.days.filter(x => x !== day);
    save();
  }
  function copyDay(src, targets) {
    const snap = {};
    MEALS.forEach(ml => { const c = cell(src, ml); snap[ml] = { off: c.off, parts: clone(c.parts) }; });
    targets.forEach(t => { S.over[t] = clone(snap); if (!S.days.includes(t)) S.days.push(t); });
    save();
  }
  const resetDay = day => { delete S.over[day]; save(); };
  // Quitar una receta de la semana también la quita de las comidas que ella cambió a mano.
  function stripOver(id) {
    Object.values(S.over).forEach(d => Object.values(d).forEach(o => { if (o.parts) COMP.forEach(k => { if (o.parts[k] === id) o.parts[k] = null; }); }));
  }
  // Días en el orden en que los comes: desde el día después de cocinar.
  const eatOrder = () => WDC.slice().sort((a, b) => ((dayIdx(a) - S.sched.cocinar.day + 6) % 7) - ((dayIdx(b) - S.sched.cocinar.day + 6) % 7));

  // El plan en la forma que pide NaellaCalc: una sola fuente de cantidades para mercado, preparar y receta.
  const calcPlan = () => ({
    comensales: S.people,
    days: orderedDays().map(day => ({ day, meals: dayMeals(day) })),
    extras: S.extras.slice()
  });
  const cookList = () => C.portions(calcPlan());
  // S18: la semana vacía (ninguna receta ni nada elegido en ninguna comida) es el estado por defecto.
  const isEmpty = () => !S.extras.length && !calcPlan().days.some(d => d.meals.length);
  const inWeek = slug => cookList().find(p => p.slug === slug);
  function freezeInfo(entry) {
    if (!entry || !entry.uses) return { n: 0, late: [], max: 0 };
    const cook = S.sched.cocinar.day, max = fridgeDays(entry.slug);
    const late = entry.uses.filter(u => u.day && ((dayIdx(u.day) - cook + 7) % 7) > max);
    return { max, late: uniq(late.map(u => u.day.toLowerCase())), n: late.length * S.people };
  }
  function togglePick(cat, id) {
    if (S.start !== 'propia') { if (S.start === 'planeador') S.picks = picksFrom(D.config.days); S.start = 'propia'; }
    const a = S.picks[cat];
    if (a.includes(id)) { S.picks[cat] = a.filter(x => x !== id); stripOver(id); } else S.picks[cat] = a.concat(id);
    distribute(); save();
  }
  function toggleExtra(slug) {
    S.extras = S.extras.includes(slug) ? S.extras.filter(x => x !== slug) : S.extras.concat(slug);
    if (S.start === 'planeador') { S.picks = picksFrom(D.config.days); S.start = 'propia'; distribute(); }
    save();
  }
  function toggleRecipe(slug) {
    if (EXTRA_SLUGS.includes(slug)) return toggleExtra(slug);
    const o = optOf(slug); if (!o) return;
    // Receta que ella puso a mano en una comida (no está entre las elegidas): quitarla la saca de esas comidas.
    if (!S.picks[o.category].includes(o.id) && inWeek(slug)) { stripOver(o.id); save(); return; }
    togglePick(o.category, o.id);
  }
  function setStart(k) {
    S.start = k;
    if (k === 'planeador') { S.picks = picksFrom(D.config.days); S.extras = C.defaultPlan().extras; }
    if (k === 'ejemplo') { S.picks = clone(LAST.picks); S.extras = LAST.extras.slice(); }
    if (k === 'blanco') { S.picks = { proteina: [], carbs: [], vegetales: [], grasas: [], frutas: [] }; S.extras = []; }
    S.rot = 0; S.over = {}; distribute(); save();
  }

  /* ---------- cocina en lote: perfil de cada receta sacado del texto de sus pasos ---------- */
  const TRX = /(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|a|y)\s*(\d+(?:[.,]\d+)?))?\s*(minutos?|min\b|horas?)/i;
  function laneOf(low) {
    if (/presi[oó]n|pitadora/.test(low)) return 'presion';
    if (/\bhorn/.test(low)) return 'horno';
    if (/repos|infund|infusi|nevera|refrigerador/.test(low)) return 'reposo';
    if (/\bolla\b|fuego|sart[eé]n|hierv/.test(low)) return 'fogon';
    return null;
  }
  // Minutos al fuego, tomados del texto de la receta (el menor del rango). No son estimados.
  function profile(slug) {
    const r = R[slug], out = { passive: [], night: null };
    if (!r) return out;
    let last = null;
    r.steps.forEach((s, k) => {
      const t = s.instruction, low = t.toLowerCase(), lane = laneOf(low);
      if (lane && lane !== 'reposo') last = lane;
      const m = TRX.exec(t);
      if (!m) return;
      let lo = parseFloat(m[1].replace(',', '.')), hi = m[2] ? parseFloat(m[2].replace(',', '.')) : null;
      if (/^h/i.test(m[3])) { lo *= 60; if (hi) hi *= 60; }
      if (/marin/.test(low) && lo >= 60) { out.night = { k, text: t }; return; }
      if (lo < 5) return;
      out.passive.push({ lane: lane || last || 'fogon', min: lo, hi, k });
    });
    return out;
  }
  const TOOLS = [
    ['Olla a presión', /olla a presi|pitadora/], ['Olla', /\bolla\b(?! a presi)/], ['Sartén', /sart[eé]n/],
    ['Horno', /\bhorn/], ['Bandeja y papel antiadherente', /bandeja/], ['Procesador o licuadora', /procesador|licu/],
    ['Bowl', /\bbowl/], ['Colador', /colador|\bcuela/], ['Tabla de picar y cuchillo', /tabla|\bcorta|pica|cuchillo/],
    ['Mazo de cocina', /\bmazo/], ['Molde para hornear', /molde/], ['Tenedores', /tenedor/], ['Espátula', /espátula/],
    ['Taza medidora de ¼', /taza medidora/], ['Frascos o botellas de vidrio', /frasco|tarro|botella/],
    ['Bolsas ziploc', /ziploc/], ['Recipientes herméticos', /recipiente/]
  ];
  function toolsOf(slug) {
    const r = R[slug]; if (!r) return [];
    const txt = (r.steps.map(s => s.instruction).join(' ') + ' ' + Object.values(r.conservation || {}).join(' ')).toLowerCase();
    return TOOLS.filter(([, rx]) => rx.test(txt)).map(([n]) => n);
  }
  const LANES = { manos: 'Tus manos', presion: 'Olla a presión', fogon: 'Fogón', horno: 'Horno', reposo: 'Reposo' };
  const CAP = { presion: 1, fogon: 3, horno: 1, reposo: 9 };
  const HANDS = 10; // ≈ minutos con las manos por preparación (estimado: los datos aún no traen este tiempo)

  function cookPlan() {
    const plan = calcPlan();
    const mise = C.mise(plan);
    const steps = [{ id: 'utensilios', kind: 'tools', title: 'Alista tus utensilios', hands: 5 }];
    mise.forEach(m => steps.push({ id: m.recipeSlug || 'base', kind: 'prep', slug: m.recipeSlug, mise: m, title: m.recipeSlug ? m.title : 'La base de la semana', hands: m.recipeSlug ? HANDS : 5, prof: profile(m.recipeSlug) }));
    steps.push({ id: 'guardar', kind: 'store', title: 'Guarda y etiqueta', hands: 15 });
    const busy = { presion: [], fogon: [], horno: [], reposo: [] };
    const place = (lane, start, len) => {
      let s = start;
      for (let g = 0; g < 50; g++) {
        const ov = busy[lane].filter(b => b[0] < s + len && b[1] > s);
        if (ov.length < CAP[lane]) { busy[lane].push([s, s + len]); return s; }
        s = Math.min(...ov.map(b => b[1]));
      }
      return s;
    };
    const blocks = [];
    let t = 0, maxEnd = 0;
    steps.forEach((st, i) => {
      if (st.kind === 'store') t = Math.max(t, maxEnd);
      st.start = t; st.end = t + st.hands;
      blocks.push({ lane: 'manos', s: st.start, e: st.end, i });
      let p = st.end;
      (st.prof ? st.prof.passive : []).forEach(x => {
        const s0 = place(x.lane, p, x.min);
        blocks.push({ lane: x.lane, s: s0, e: s0 + x.min, i, min: x.min, hi: x.hi, k: x.k, slug: st.slug });
        p = s0 + x.min;
      });
      st.passEnd = p;
      maxEnd = Math.max(maxEnd, p);
      t = st.end;
    });
    return { plan, steps, blocks, total: Math.max(t, maxEnd), recipes: mise.filter(m => m.recipeSlug).length };
  }

  /* ---------- otras sesiones ---------- */
  const withStart = arr => { let t = 0; arr.forEach(s => { s.start = t; t += s.min; }); return arr; };
  const sum = arr => arr.reduce((a, s) => a + (s.min || 0), 0);
  const PSTEPS = [
    { id: 'quien', title: 'Para quién y qué días', min: 2 },
    { id: 'inicio', title: 'Por dónde empiezas', min: 1 },
    { id: 'proteina', title: 'Proteínas', min: 3 },
    { id: 'carbs', title: 'Carbohidratos', min: 2 },
    { id: 'vegetales', title: 'Vegetales', min: 2 },
    { id: 'acompanar', title: 'Para acompañar', min: 2 },
    { id: 'comidas', title: 'Tus comidas, día por día', min: 4 },
    { id: 'revisa', title: 'Revisa y guarda', min: 2 }
  ];
  const planSteps = () => withStart(clone(PSTEPS));

  const SEC_SHORT = ['Proteínas', 'Grasas', 'Vegetales', 'Cereales, legumbres y almidones', 'Frutas', 'Condimentos y hierbas'];
  const PANTRY = 5;
  function marketList() {
    return C.market(calcPlan()).map(s => {
      const si = D.shopping.findIndex(x => x.section === s.section);
      return { si, name: SEC_SHORT[si] || s.section, items: s.items.map(it => Object.assign({}, it, { key: it.name, pantry: si === PANTRY || /^aceite/i.test(it.name) })) };
    });
  }
  function shopSteps() {
    const list = marketList();
    const st = [{ id: 'despensa', title: 'Revisa tu despensa', min: 5 }];
    list.forEach(sec => st.push({ id: 'sec', si: sec.si, title: sec.name, min: 8 }));
    st.push({ id: 'casa', title: 'De vuelta en casa', min: 10 });
    return withStart(st);
  }

  /* armar: qué sale de la nevera, qué del congelador y qué es fresco; minutos estimados (≈) */
  function partInfo(m, day) {
    const o = O[m.optionId], s = o && o.linkedRecipeSlug, name = optName(m.optionId);
    const cookOff = (dayIdx(day) - S.sched.cocinar.day + 7) % 7;
    if (s) {
      const frozen = cookOff > fridgeDays(s);
      const cold = R[s].category === 'vegetable' && /ensalada/.test(s);
      return { name, slug: s, min: cold ? 2 : frozen ? 5 : 3, act: cold ? `Sirve ${low1(name)}` : `Calienta ${low1(name)}`,
        src: frozen ? 'De tu lote, en el congelador. Pásalo a la nevera la noche anterior.' : `De tu lote, en la nevera. Lo cocinaste el ${WD[S.sched.cocinar.day]}.` };
    }
    if (o && o.type === 'salad') return { name, min: 5, act: `Arma la ${low1(name)}`, src: 'Hojas verdes con lo que tengas picado.' };
    const ACT = { proteina: [8, 'Prepara los huevos a tu gusto'], carbs: [5, `Calienta ${low1(name)}`], vegetales: [2, `Lava y sirve ${low1(name)}`], grasas: [1, `Agrega ${low1(name)}`], frutas: [2, `Lava y parte ${low1(name)}`] };
    const a = ACT[m.category] || [2, name];
    return { name, min: a[0], act: a[1], src: 'Fresco, del mercado.' };
  }
  function armarSteps(day) {
    const all = dayMeals(day);
    return withStart(plannedMeals(day).map(ml => {
      const parts = all.filter(m => m.mealLabel === ml).map(m => Object.assign({ cat: m.category, id: m.optionId }, partInfo(m, day)));
      return { id: ml, title: ml, meal: ml, parts, min: parts.length ? Math.max(...parts.map(p => p.min)) + 1 : 1 };
    }));
  }

  /* ---------- la agenda: qué ritual cae en qué día ---------- */
  const RIT = {
    planear: { name: 'Planear', long: 'Planear tu semana', href: 'planear.html', verb: 'eliges las recetas de tu semana' },
    mercado: { name: 'Mercado', long: 'Hacer el mercado', href: 'mercado.html', verb: 'vas al mercado' },
    cocinar: { name: 'Cocinar en lote', long: 'Cocinar en lote', href: 'preparar.html', verb: 'cocinas en lote' },
    armar: { name: 'Armar', long: 'Armar tus comidas', href: 'armar.html', verb: 'armas tus comidas' }
  };
  function agenda() {
    const p = S.sched.planear.day;
    const off = k => (S.sched[k].day - p + 7) % 7;
    const mOff = off('mercado'), cOff = off('cocinar');
    const cook = cookPlan();
    const ev = [];
    ev.push({ k: 'planear', off: 0, t: toMin(S.sched.planear.time), min: sum(planSteps()), done: S.done.planear });
    ev.push({ k: 'mercado', off: mOff, t: toMin(S.sched.mercado.time), min: sum(shopSteps()), done: S.done.mercado });
    const night = profile('carnitas-de-cerdo-express').night;
    if (night && cook.steps.some(s => s.slug === 'carnitas-de-cerdo-express') && cOff >= 1) {
      ev.push({ k: 'noche', off: cOff - 1, t: 20 * 60, min: 15, note: 'Deja marinando la bondiola', sub: 'ideal toda la noche' });
    }
    ev.push({ k: 'cocinar', off: cOff, t: toMin(S.sched.cocinar.time), min: cook.total, done: S.done.cocinar, cook });
    // Cada día que comes de tu lote cae después de cocinar (un fin de semana puede pasar a la semana siguiente).
    S.days.forEach(name => {
      if (!plannedMeals(name).length) return;
      const o = cOff + (((dayIdx(name) - S.sched.cocinar.day + 7) % 7) || 7);
      ev.push({ k: 'armar', off: o, day: name, t: toMin(S.sched.armar.time), min: sum(armarSteps(name)), done: !!S.done.armar[name] });
    });
    ev.push({ k: 'planear', off: 7, t: toMin(S.sched.planear.time), min: sum(planSteps()), next: true });
    const warn = [];
    if (mOff === 0 && toMin(S.sched.mercado.time) < toMin(S.sched.planear.time)) warn.push('El mercado quedó antes de planear. Muévelo a una hora más tarde o a otro día.');
    if (cOff < mOff || (cOff === mOff && toMin(S.sched.cocinar.time) < toMin(S.sched.mercado.time) + 60)) warn.push('Cocinar quedó antes del mercado. Ponlo después de que vuelvas con todo.');
    if (cOff === 0) warn.push('Cocinar quedó el mismo día de planear; necesitas el mercado en el medio.');
    return { ev: ev.sort((a, b) => a.off - b.off || a.t - b.t), warn, cOff, mOff, cook };
  }
  const nextEvent = ag => ag.ev.find(e => !e.next && e.k !== 'noche' && !e.done);
  const evHref = e => e.k === 'armar' ? `armar.html?day=${encodeURIComponent(e.day)}` : e.k === 'noche' ? 'receta.html?slug=carnitas-de-cerdo-express&from=index' : RIT[e.k].href;
  const whenWord = off => off === 0 ? 'Hoy' : off === 1 ? 'Mañana' : `El ${WD[(S.sched.planear.day + off) % 7]} ${dateOf(off).getDate()}`;

  /* ---------- cascarón ---------- */
  const app = () => $('#app');
  function topbar(cur) {
    return `<a class="skip" href="#main">Saltar al contenido</a>
    <header class="top"><a class="brand" href="index.html"><img src="${IMG}naella-iso.png" alt="" width="36" height="36"><span>naella</span></a>
    <nav class="top-nav" aria-label="Principal"><a href="index.html" ${cur === 'home' ? 'aria-current="page"' : ''}>Tu agenda</a><a href="comidas.html" ${cur === 'comidas' ? 'aria-current="page"' : ''}>Tus comidas</a><a href="explorar.html" ${cur === 'explorar' ? 'aria-current="page"' : ''}>Explorar recetas</a></nav>
    <p class="top-meta"><span class="pill">${S.people} ${S.people === 1 ? 'comensal' : 'comensales'}</span></p></header>`;
  }
  function sessionTop(k, off, rangeTxt, extra = '', wait = false) {
    const d = dateOf(off);
    return `<a class="skip" href="#main">${wait ? 'Saltar al contenido' : 'Saltar al paso actual'}</a>
    <header class="top top--sess"><a class="back" href="index.html">${ico('back')}<span>Tu agenda</span></a>
    <div class="sess-id">${ico(k)}<p><span>${WDC[d.getDay() === 0 ? 6 : d.getDay() - 1]} ${fecha(d)}</span><strong>${esc(RIT[k].long)}</strong></p></div>
    <p class="sess-range">${rangeTxt}</p>${extra}${wait ? '' : '<a class="btn btn--on-dark" href="index.html">Pausar y salir</a>'}</header>`;
  }

  /* ======================= INICIO: la agenda ======================= */
  let panelOpen = false;
  function renderHome() {
    const ag = agenda();
    const nx = nextEvent(ag);
    const empty = isEmpty();
    let hero;
    if (empty) {
      // S18: la primera cita es la única acción. Lo demás de la semana queda agendado, esperando tus recetas.
      const pe = ag.ev.find(e => e.k === 'planear' && !e.next);
      const ms = WD[S.sched.mercado.day], cs = WD[S.sched.cocinar.day];
      hero = `<section class="next next--empty" aria-labelledby="next-h">
        <div class="next-main">
          <p class="next-when"><span class="dot" aria-hidden="true"></span>${whenWord(pe.off)}, ${clock(pe.t)}, tu primera cita</p>
          <h1 id="next-h">Elige las recetas de tu semana.</h1>
          <p class="next-what">Tu semana está vacía. Con las recetas que elijas, Naella arma lo demás: la lista para el mercado del ${ms}, el orden para cocinar el ${cs} y lo que armas cada día.</p>
          <div class="next-act"><a class="btn btn--primary btn--lg" href="planear.html">${ico('planear')}Elegir mis recetas</a><span class="next-dur">${est(pe.min)}</span></div>
          <p class="next-alt">¿Prefieres no empezar de cero? <a href="planear.html?paso=2">Parte del planeador ${PLANEADOR.name} o de una semana de ejemplo</a>.</p>
        </div>
        <div class="next-steps"><h2>Lo que harás</h2><ol>${planSteps().slice(0, 4).map(s => `<li><span>${clock(pe.t + s.start)}</span>${esc(s.title)}</li>`).join('')}<li class="more"><span></span>y ${planSteps().length - 4} pasos más, uno a la vez</li></ol></div>
      </section>`;
    } else if (nx) {
      const steps = nx.k === 'planear' ? planSteps() : nx.k === 'mercado' ? shopSteps() : nx.k === 'cocinar' ? nx.cook.steps.map(s => ({ title: s.title, start: s.start })) : armarSteps(nx.day).map(s => { const pr = s.parts.find(p => p.cat === 'proteina'); return { title: pr ? `${s.meal}, ${low1(pr.name)}` : s.meal, start: s.start }; });
      const what = {
        planear: () => 'Naella calcula las porciones, tu lista de mercado y el orden para cocinar.',
        mercado: () => 'Primero sacas de la lista lo que ya tienes en casa; después recorres el mercado por secciones, con las cantidades calculadas.',
        cocinar: () => `${nx.cook.recipes} recetas en orden: lo que más se demora va primero, y siempre sabes qué está al fuego.`,
        armar: () => { const n = plannedMeals(nx.day).length; return `Sacas de la nevera lo que cocinaste y armas ${n === 1 ? 'tu comida' : `tus ${n} comidas`} del ${nx.day.toLowerCase()}.`; }
      }[nx.k]();
      hero = `<section class="next" aria-labelledby="next-h">
        <div class="next-main">
          <p class="next-when"><span class="dot" aria-hidden="true"></span>${whenWord(nx.off)}, ${clock(nx.t)}</p>
          <h1 id="next-h">${nx.k === 'armar' ? `Armas tus comidas del ${nx.day.toLowerCase()}.` : cap(RIT[nx.k].verb) + '.'}</h1>
          <p class="next-what">${what}</p>
          <div class="next-act"><a class="btn btn--primary btn--lg" href="${evHref(nx)}">${ico(nx.k)}${nx.off === 0 ? 'Empezar la sesión' : 'Empezar ahora'}</a><span class="next-dur">${est(nx.min)}${nx.k === 'cocinar' ? ', contando lo que se cocina solo' : ''}</span></div>
        </div>
        <div class="next-steps"><h2>Lo que harás</h2><ol>${steps.slice(0, 4).map(s => `<li><span>${clock(nx.t + s.start)}</span>${esc(s.title)}</li>`).join('')}${steps.length > 4 ? `<li class="more"><span></span>y ${steps.length - 4} pasos más, uno a la vez</li>` : ''}</ol></div>
      </section>`;
    } else {
      hero = `<section class="next" aria-labelledby="next-h"><div class="next-main"><p class="next-when"><span class="dot" aria-hidden="true"></span>El ${WD[S.sched.planear.day]} ${dateOf(7).getDate()}, ${clock(toMin(S.sched.planear.time))}</p><h1 id="next-h">Cumpliste tu semana. Ya puedes elegir las recetas de la próxima.</h1>
      <div class="next-act"><a class="btn btn--primary btn--lg" href="planear.html">${ico('planear')}Planear la próxima semana</a></div></div></section>`;
    }
    const rows = [];
    const lastOff = Math.max(7, ...ag.ev.map(e => e.off));
    for (let o = 0; o <= lastOff; o++) {
      const d = dateOf(o), wi = (S.sched.planear.day + o) % 7;
      const evs = ag.ev.filter(e => e.off === o);
      rows.push(`<li class="row${o === 0 ? ' is-today' : ''}">
        <div class="day"><span class="num">${d.getDate()}</span><span class="wd">${WD[wi]}</span>${o === 0 ? '<span class="tag">Hoy</span>' : ''}</div>
        ${evs.length ? `<ul class="evs">${evs.map(e => appt(e, empty)).join('')}</ul>` : '<p class="free">Nada agendado</p>'}</li>`);
    }
    app().innerHTML = topbar('home') + `<main id="main" class="home">${hero}
        <section class="week" aria-labelledby="week-h">
          <div class="week-head"><div><h2 id="week-h">Tu semana empieza el ${WD[S.sched.planear.day]}, el día que planeas</h2><p>${empty ? `Hoy planeas, ${est(ag.ev[0].min)}. El mercado, la cocina y lo que armas cada día ya tienen hora; se llenan cuando elijas tus recetas.` : weekSentence(ag)}</p></div>
            <div class="week-acts">${empty ? '' : `<a class="btn" href="comidas.html">${ico('plate')}Editar mis comidas</a>`}
            <button type="button" class="btn" id="days-btn" aria-expanded="${panelOpen}" aria-controls="days-panel">${ico('gear')}Cambiar mis días</button></div></div>
          ${ag.warn.length && !panelOpen ? `<div class="warn" role="status">${ag.warn.map(w => `<p>${esc(w)}</p>`).join('')}</div>` : ''}
          <div id="days-panel" class="days-panel" ${panelOpen ? '' : 'hidden'}>${daysPanel(ag)}</div>
          <ol class="rows">${rows.join('')}</ol>
        </section>
      </main>`;
    $('#days-btn').addEventListener('click', () => { panelOpen = !panelOpen; renderHome(); $('#days-btn').focus(); });
    bindDaysPanel();
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function daysPanel(ag) {
    const HOURS = [];
    for (let m = 5 * 60; m <= 22 * 60; m += 30) HOURS.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    ['planear', 'mercado', 'cocinar', 'armar'].forEach(k => { if (!HOURS.includes(S.sched[k].time)) HOURS.push(S.sched[k].time); });
    HOURS.sort();
    const sel = k => `<select id="d-${k}" data-sched="${k}">${WDC.map((n, i) => `<option value="${i}" ${S.sched[k].day === i ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const rit = k => `<fieldset class="rit"><legend>${ico(k)}${RIT[k].name}</legend>
      ${k !== 'armar' ? `<label><span>Día</span>${sel(k)}</label>` : `<p class="rit-days"><span>Días</span>${orderedDays().map(d => d.slice(0, 3).toLowerCase()).join(', ')} <a href="comidas.html">cambiar</a></p>`}
      <label><span>Hora</span><select data-time="${k}">${HOURS.map(h => `<option value="${h}" ${S.sched[k].time === h ? 'selected' : ''}>${clock(toMin(h))}</option>`).join('')}</select></label></fieldset>`;
    return `<p class="panel-intro">Tú eliges cuándo pasa cada ritual. La agenda se reorganiza sola.</p>
      <form class="rits" onsubmit="return false">${['planear', 'mercado', 'cocinar', 'armar'].map(rit).join('')}</form>
      <div class="warn" role="status" aria-live="polite">${ag.warn.map(w => `<p>${esc(w)}</p>`).join('')}</div>
      <div class="panel-foot"><label class="check"><input type="checkbox" id="remind" ${S.remind ? 'checked' : ''}><span>Avísame una hora antes de cada ritual</span></label>
      <button class="linkish" type="button" id="reset">Vaciar mi semana</button><button type="button" class="btn btn--primary" id="panel-done">Listo</button></div>`;
  }
  function bindDaysPanel() {
    $$('[data-sched]').forEach(s => s.addEventListener('change', () => { S.sched[s.dataset.sched].day = +s.value; save(); renderHome(); const n = $(`#d-${s.dataset.sched}`); if (n) n.focus(); }));
    $$('[data-time]').forEach(s => s.addEventListener('change', () => { S.sched[s.dataset.time].time = s.value; save(); renderHome(); const n = $(`[data-time="${s.dataset.time}"]`); if (n) n.focus(); }));
    const rm = $('#remind'); if (rm) rm.addEventListener('change', e => { S.remind = e.target.checked; save(); });
    // «Vaciar mi semana»: vuelve a la semana vacía y conserva tus días, horas y comensales.
    const rs = $('#reset'); if (rs) rs.addEventListener('click', () => { const keep = { sched: S.sched, people: S.people, remind: S.remind }; S = Object.assign(DEF(), keep); distribute(); save(); panelOpen = false; renderHome(); $('#days-btn').focus(); });
    const dn = $('#panel-done'); if (dn) dn.addEventListener('click', () => { panelOpen = false; renderHome(); $('#days-btn').focus(); });
  }
  function weekSentence(ag) {
    const c = ag.ev.find(e => e.k === 'cocinar'), p = ag.ev.find(e => e.k === 'planear'), m = ag.ev.find(e => e.k === 'mercado');
    const a = ag.ev.find(e => e.k === 'armar');
    return `${cap(est(p.min))} para planear, ${est(m.min)} de mercado, ${est(c.min)} cocinando el ${WD[S.sched.cocinar.day]}${a ? ` y ${est(a.min)} cada día para armar` : ''}.`;
  }
  // S17: sin eje de horas vacío. Cada cita lleva su icono y su nombre de ritual en texto; la hora va escrita.
  const mealNames = day => ylist(plannedMeals(day).map(ml => { const c = cell(day, ml); const id = c.parts.proteina || COMP.map(k => c.parts[k]).find(Boolean); return id ? optName(id) : 'sin elegir'; }).map((n, k) => k ? low1(n) : n));
  // S18: con la semana vacía, mercado, cocina y armar quedan agendados pero sin contenido inventado.
  const PENDING = {
    mercado: ['Hacer el mercado', 'tu lista sale de tus recetas'],
    cocinar: ['Cocinar en lote', 'cuánto toma depende de tus recetas'],
    armar: ['Armar tus comidas', 'lo que elijas para este día']
  };
  function appt(e, empty) {
    if (empty && PENDING[e.k]) {
      return `<li class="ev ev--${e.k} is-pending"><span class="ev-a"><span class="ev-ico" aria-hidden="true">${ico(e.k)}</span>
        <span class="ev-t"><strong>${PENDING[e.k][0]}</strong><span>${clock(e.t)}, ${PENDING[e.k][1]}</span></span></span></li>`;
    }
    const when = e.k === 'noche' ? `${clock(e.t)}, ${esc(e.sub)}` : e.next ? clock(e.t) : `${range(e.t, e.t + e.min)}${e.done ? ', hecho' : ''}`;
    const title = e.k === 'noche' ? `La noche antes: ${low1(esc(e.note))}`
      : e.next ? 'Planear la próxima semana'
        : e.k === 'armar' ? `Armar ${plannedMeals(e.day).length === 1 ? '1 comida' : `${plannedMeals(e.day).length} comidas`}`
          : e.k === 'cocinar' ? `Cocinar en lote: ${e.cook.recipes} recetas` : RIT[e.k].long;
    const sub = e.k === 'armar' ? `<span class="ev-what">${esc(mealNames(e.day))}</span>` : '';
    const icon = `<span class="ev-ico" aria-hidden="true">${ico(e.k === 'noche' ? 'noche' : e.done ? 'check' : e.k)}</span>`;
    const body = `${icon}<span class="ev-t"><strong>${title}</strong><span>${when}</span>${sub}</span>`;
    const cls = `ev ev--${e.k}${e.done ? ' is-done' : ''}${e.next ? ' is-later' : ''}`;
    const edit = e.k === 'armar' ? `<a class="ev-edit" href="comidas.html?day=${encodeURIComponent(e.day)}">Editar comidas<span class="sr"> del ${e.day.toLowerCase()}</span></a>` : '';
    return `<li class="${cls}">${e.next ? `<span class="ev-a">${body}</span>` : `<a class="ev-a" href="${evHref(e)}">${body}</a>`}${edit}</li>`;
  }

  /* ======================= SESIÓN GENÉRICA ======================= */
  function session(cfg) {
    const steps = cfg.steps;
    app().className = 'app-sess';
    let i = Math.min(Math.max(cfg.get(), 0), steps.length - 1);
    const st = steps[i], t0 = cfg.t0, last = i === steps.length - 1;
    app().innerHTML = sessionTop(cfg.ritual, cfg.off, `${range(t0, t0 + cfg.total)}, ${est(cfg.total)}`, cfg.topExtra ? cfg.topExtra(i) : '') +
      (cfg.strip ? `<section class="strip" aria-label="Con tus manos">${cfg.strip(i)}</section>` : '') +
      (cfg.view && cfg.view() ? cfg.viewBody(i) : `<div class="sess">
        <nav class="run" aria-label="Pasos de la sesión"><ol>${steps.map((s, k) => `<li><button type="button" data-go="${k}" ${k === i ? 'aria-current="step"' : ''} class="${k < i ? 'is-done' : ''}"><span class="run-t">${clock(t0 + s.start)}</span><span class="run-n">${esc(s.title)}</span>${k < i ? ico('check', 'ico run-ok') : ''}</button></li>`).join('')}</ol></nav>
        <main id="main" class="stage" tabindex="-1"><div class="stage-in">
          <p class="step-meta">${cfg.metaLead ? `${esc(cfg.metaLead(st))}, paso` : 'Paso'} ${i + 1} de ${steps.length}, ${clock(t0 + st.start)}${cfg.stepDur ? `, ${cfg.stepDur(st)}` : ''}</p>
          ${cfg.body(st, i)}
        </div>
        <div class="stage-foot">${i > 0 ? `<button type="button" class="btn" data-go="${i - 1}">${ico('back')}Anterior</button>` : '<span></span>'}
          ${last ? `<button type="button" class="btn btn--primary btn--lg" id="finish">${ico('check')}${esc(cfg.finishLabel)}</button>` : `<button type="button" class="btn btn--primary btn--lg" data-go="${i + 1}">Listo, sigue: ${esc(steps[i + 1].title)}</button>`}</div>
        </main>
        <aside class="side" aria-label="Apoyo para este paso">${cfg.aside(st, i)}</aside>
      </div>`);
    const rer = () => session(cfg);
    $$('[data-go]').forEach(b => b.addEventListener('click', () => {
      cfg.set(+b.dataset.go); if (cfg.onGo) cfg.onGo(); save(); session(cfg);
      const m = $('#main'); if (m) { m.scrollTop = 0; const h = $('#main h1'); (h || m).focus({ preventScroll: true }); }
    }));
    const f = $('#finish'); if (f) f.addEventListener('click', () => { cfg.finish(); save(); location.href = 'index.html'; });
    if (cfg.bind) cfg.bind(st, i, rer);
    bindTimers();
    const cur = $('.run [aria-current]'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- temporizadores ---------- */
  function timerBtn(id, min, label) {
    const t = S.timers[id];
    if (t) {
      const left = t.start + t.min * 60000 - Date.now();
      return `<button type="button" class="timer is-on" data-timer="${id}" data-min="${min}" aria-label="Cancelar el temporizador de ${esc(label)}">${ico('timer')}<span data-left="${id}">${left > 0 ? `Faltan ${Math.ceil(left / 60000)} min` : 'Ya está'}</span></button>`;
    }
    return `<button type="button" class="timer" data-timer="${id}" data-min="${min}">${ico('timer')}<span>Temporizador de ${min} min</span></button>`;
  }
  function bindTimers() {
    $$('[data-timer]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.timer;
      if (S.timers[id]) delete S.timers[id]; else S.timers[id] = { start: Date.now(), min: +b.dataset.min };
      save();
      b.outerHTML = timerBtn(id, +b.dataset.min, id);
      bindTimers();
      const nb = $(`[data-timer="${id}"]`); if (nb) nb.focus();
    }, { once: true }));
  }
  setInterval(() => {
    $$('[data-left]').forEach(el => {
      const t = S.timers[el.dataset.left]; if (!t) return;
      const left = t.start + t.min * 60000 - Date.now();
      el.textContent = left > 0 ? `Faltan ${Math.ceil(left / 60000)} min` : 'Ya está';
    });
  }, 20000);

  /* ======================= PLANEAR: elegir las recetas de la semana ======================= */
  function renderPlanear() {
    const p = +qs('paso');
    if (p && !renderPlanear.jumped) { S.step.planear = p - 1; renderPlanear.jumped = true; }
    session({
      ritual: 'planear', off: 0, t0: toMin(S.sched.planear.time),
      get steps() { return planSteps(); }, get total() { return sum(planSteps()); },
      get: () => S.step.planear, set: k => { S.step.planear = k; },
      stepDur: s => est(s.min),
      get finishLabel() { return isEmpty() ? 'Volver a la agenda' : 'Guardar y volver a la agenda'; },
      // Con la semana vacía no hay nada que guardar: la cita de planear sigue pendiente.
      finish: () => { S.step.planear = 0; if (isEmpty()) return; S.done.planear = true; if (!S.planName) S.planName = defaultPlanName(); },
      body: planBody, aside: planAside, bind: planBind
    });
  }
  const defaultPlanName = () => `Semana del ${fecha(dateOf(((S.sched.cocinar.day - S.sched.planear.day + 7) % 7) + 1))}`;
  const GROUP = {
    proteina: { h: '¿Qué proteínas cocinas esta semana?', lead: 'Elige dos o tres recetas. Cada una se cocina una sola vez y alcanza para varias comidas.', fresh: 'Sin receta, se compran listas' },
    carbs: { h: '¿Con qué carbohidratos las acompañas?', lead: 'Una o dos recetas en lote bastan. También puedes sumar algo que se compra listo.', fresh: 'Se compran listos' },
    vegetales: { h: '¿Qué vegetales quieres tener listos?', lead: 'Las recetas en lote van a la nevera; lo fresco lo lavas el día que lo comes.', fresh: 'Frescos y ensaladas' }
  };
  function pickCard(slug, on, data) {
    const e = on ? inWeek(slug) : null;
    return `<li><label class="pick${on ? ' is-on' : ''}"><input type="checkbox" ${data} ${on ? 'checked' : ''}>
      ${photo(slug, 'pick-img', '')}<span class="pick-t">${esc(C.es(R[slug].title))}</span>
      <span class="pick-s">${e ? (e.kind === 'comida' ? `${e.meals} ${e.meals === 1 ? 'comida' : 'comidas'}, ${e.portions} porciones` : `${e.portions} porciones para la semana`) : esc(RCAT[R[slug].category])}</span></label>
      <a class="pick-link" href="receta.html?slug=${slug}&from=planear">Ver receta<span class="sr"> de ${esc(R[slug].title)}</span></a></li>`;
  }
  const chip = (id, cat) => `<label class="tile"><input type="checkbox" data-pick="${cat}" value="${id}" ${S.picks[cat].includes(id) ? 'checked' : ''}><span>${esc(optName(id))}</span></label>`;
  function planBody(st) {
    if (st.id === 'quien') return `<h1 tabindex="-1">¿Para cuántas personas cocinas?</h1>
      <p class="lead">Lo eliges una vez para toda la semana. Con este número Naella calcula porciones y tu lista de mercado.</p>
      <div class="stepper" role="group" aria-label="Comensales"><button type="button" class="round" data-people="-1" aria-label="Uno menos" ${S.people <= 1 ? 'disabled' : ''}>${ico('minus')}</button>
      <output id="people" aria-live="polite"><span>${S.people}</span>${S.people === 1 ? 'comensal' : 'comensales'}</output>
      <button type="button" class="round" data-people="1" aria-label="Uno más" ${S.people >= 8 ? 'disabled' : ''}>${ico('plus')}</button></div>
      <fieldset class="tiles"><legend>Días que comes de tu lote</legend>${WDC.map(d => `<label class="tile"><input type="checkbox" data-day="${d}" ${S.days.includes(d) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</fieldset>
      <fieldset class="tiles"><legend>Comidas de cada día</legend>${MEALS.map(m => `<label class="tile"><input type="checkbox" data-meal="${m}" ${S.meals.includes(m) ? 'checked' : ''}><span>${m}</span></label>`).join('')}</fieldset>
      <p class="hint" role="status">${S.days.length} ${S.days.length === 1 ? 'día' : 'días'}: ${mealCount()} platos armados con lo que cocinas el ${WD[S.sched.cocinar.day]}. Más adelante eliges qué va en cada uno.</p>`;
    if (st.id === 'inicio') {
      // S18: empezar en blanco es lo normal; el planeador y la semana de ejemplo quedan como atajos opcionales, más chicos.
      const n = cookList().length, mine = S.start === 'propia' && n > 0;
      const mainK = mine ? 'propia' : 'blanco', mainOn = S.start === mainK || (S.start === 'propia' && !mine);
      const lastN = Object.values(LAST.picks).flat().filter(id => O[id] && O[id].linkedRecipeSlug).length + LAST.extras.length;
      const alt = (k, title, txt, img) => `<label class="alt"><input type="radio" name="start" value="${k}" ${S.start === k ? 'checked' : ''}>${img}<span class="alt-t"><strong>${title}</strong><span>${txt}</span></span></label>`;
      return `<h1 tabindex="-1">¿Por dónde empiezas?</h1>
      <p class="lead">Lo normal es empezar en blanco y elegir receta por receta en los pasos que siguen. Si prefieres, parte de algo ya armado y cámbialo a tu gusto.</p>
      <label class="start start--main"><input type="radio" name="start" value="${mainK}" ${mainOn ? 'checked' : ''}>
        <span class="slots" aria-hidden="true">${Array.from({ length: 15 }, (_, k) => `<i${k < Math.min(n, 15) ? ' class="is-full"' : ''}></i>`).join('')}</span>
        <span class="start-tx"><span class="start-t">${mine ? 'Las recetas que vas eligiendo' : 'Empezar en blanco'}</span>
        <span class="start-d">${mine ? `${n} ${n === 1 ? 'receta elegida' : 'recetas elegidas'} hasta ahora. Sigues desde ahí.` : 'Ninguna receta elegida. Las escoges una por una: proteínas, carbohidratos, vegetales y algo para acompañar.'}</span></span></label>
      <fieldset class="alts"><legend>O parte de algo ya armado</legend>
        ${alt('planeador', `Planeador ${PLANEADOR.name}`, `${PLANEADOR.n} recetas en una semana que armó Dani. Es un punto de partida, no un menú fijo.`, `<img src="${IMG}${PLANEADOR.cover}" alt="">`)}
        ${alt('ejemplo', LAST.name, `${lastN} recetas ya elegidas, para ver cómo queda una semana completa.`, photo('tinga-de-pollo', '', ''))}
      </fieldset>
      ${mine ? '<button type="button" class="linkish" data-blank>Quitar todas y empezar en blanco</button>' : ''}`;
    }
    if (GROUP[st.id]) {
      const g = GROUP[st.id], cat = st.id;
      const recs = D.options.filter(o => o.category === cat && o.linkedRecipeSlug), fresh = D.options.filter(o => o.category === cat && !o.linkedRecipeSlug && !/-ninguno$/.test(o.id));
      return `<h1 tabindex="-1">${g.h}</h1><p class="lead">${g.lead}</p>
        <ul class="picks">${recs.map(o => pickCard(o.linkedRecipeSlug, S.picks[cat].includes(o.id), `data-pick="${cat}" value="${o.id}"`)).join('')}</ul>
        <fieldset class="tiles"><legend>${g.fresh}</legend>${fresh.map(o => chip(o.id, cat)).join('')}</fieldset>
        ${S.picks[cat].length ? '' : `<p class="hint">${cat === 'proteina' ? 'Sin proteína elegida, tus comidas quedan sin proteína.' : 'Si no eliges nada, tus comidas van sin este grupo.'}</p>`}`;
    }
    if (st.id === 'acompanar') return `<h1 tabindex="-1">¿Qué más quieres tener a la mano?</h1>
      <p class="lead">Salsas, aderezo, algo dulce y algo de tomar. Se cocinan en el mismo lote y acompañan toda la semana. Todo es opcional.</p>
      <ul class="picks">${EXTRA_SLUGS.map(s => pickCard(s, S.extras.includes(s), `data-extra="${s}"`)).join('')}</ul>
      <fieldset class="tiles"><legend>Grasas, frescas</legend>${D.options.filter(o => o.category === 'grasas' && !/-ninguno$/.test(o.id)).map(o => chip(o.id, 'grasas')).join('')}</fieldset>
      <fieldset class="tiles"><legend>Frutas, con la primera comida del día</legend>${D.options.filter(o => o.category === 'frutas' && !/-ninguno$/.test(o.id)).map(o => chip(o.id, 'frutas')).join('')}</fieldset>`;
    const pi = PSTEPS.findIndex(s => s.id === 'proteina');
    if ((st.id === 'comidas' || st.id === 'revisa') && isEmpty()) return `<h1 tabindex="-1">${st.id === 'comidas' ? 'Todavía no hay comidas que repartir' : 'Tu semana sigue vacía'}</h1>
      <p class="lead">No elegiste ninguna receta. Elige al menos una proteína y Naella la reparte en tus días; después decides qué va en cada comida.</p>
      <div class="next-act"><button type="button" class="btn btn--primary" data-go="${pi}">${ico('back')}Elegir proteínas</button></div>`;
    if (st.id === 'comidas') return `<h1 tabindex="-1">Tus comidas, día por día</h1>
      <p class="lead">Naella reparte tus recetas en tus días; cámbialo como quieras. Abre un día, elige qué va en cada comida, quita la que no necesites o copia el día a otros.</p>
      ${mealsEditor()}`;
    // revisa
    const days = eatOrder().filter(d => S.days.includes(d)), meals = MEALS.filter(ml => days.some(d => !cell(d, ml).off));
    const ci = PSTEPS.findIndex(s => s.id === 'comidas');
    return `<h1 tabindex="-1">Así queda tu semana</h1>
      <p class="lead">Estas son tus comidas, día por día. Si algo no te cuadra, vuelve y cámbialo: la lista de mercado y la sesión de cocina se recalculan solas.</p>
      <button type="button" class="btn" data-go="${ci}">${ico('edit')}Cambiar tus comidas</button>
      <div class="review"><table><thead><tr><th scope="col">Día</th>${meals.map(m => `<th scope="col">${m}</th>`).join('')}</tr></thead><tbody>
      ${days.map(dn => `<tr><th scope="row">${dn}</th>${meals.map(ml => { const c = cell(dn, ml); if (c.off) return '<td class="is-off">No la planeas</td>'; const pr = c.parts.proteina; const rest = COMP.filter(k => k !== 'proteina' && c.parts[k]).map(k => esc(optName(c.parts[k]))); return `<td><strong>${pr ? esc(optName(pr)) : 'Sin proteína'}</strong><span>${rest.join(', ')}</span></td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>
      <label class="field"><span>Nombre de esta semana</span><input id="pname" value="${esc(S.planName || defaultPlanName())}" autocomplete="off"></label>
      <p class="hint">Queda guardada con este nombre para repetirla otra semana.</p>`;
  }
  function planAside() {
    const list = cookList();
    const meals = list.filter(e => e.kind === 'comida'), extras = list.filter(e => e.kind === 'extra');
    const li = e => { const fz = freezeInfo(e); return `<li>${photo(e.slug, 'thumb', '')}<div><a href="receta.html?slug=${e.slug}&from=planear">${esc(e.title)}</a>
      <span>${e.kind === 'comida' ? `${e.meals} ${e.meals === 1 ? 'comida' : 'comidas'}, ${e.portions} porciones` : `${e.portions} porciones para la semana`}</span>
      ${fz.n ? `<span class="fz">Congela ${fz.n} porciones: las del ${ylist(fz.late)}. En nevera dura ${fz.max} días.</span>` : ''}</div></li>`; };
    return `<h2>Lo que cocinarás el ${WD[S.sched.cocinar.day]}</h2>
      <p class="side-intro">Se recalcula con cada cambio: ${S.people} ${S.people === 1 ? 'porción' : 'porciones'} por cada comida en que aparece.</p>
      <ul class="cook-list">${meals.map(li).join('') || '<li class="empty">Todavía no eliges recetas. Empieza por las proteínas.</li>'}</ul>
      ${extras.length ? `<h3 class="side-h3">Para acompañar</h3><ul class="cook-list">${extras.map(li).join('')}</ul>` : ''}`;
  }
  function planBind(st, i, rerender) {
    const keep = (sel) => { rerender(); const n = $(sel); if (n) n.focus(); };
    $$('[data-people]').forEach(b => b.addEventListener('click', () => { S.people = Math.min(8, Math.max(1, S.people + +b.dataset.people)); save(); keep(`[data-people="${b.dataset.people}"]`); }));
    $$('[data-day]').forEach(c => c.addEventListener('change', () => {
      const d = c.dataset.day;
      if (c.checked) { if (!S.days.includes(d)) S.days.push(d); } else if (S.days.length > 1) S.days = S.days.filter(x => x !== d);
      distribute(); save(); keep(`[data-day="${d}"]`);
    }));
    $$('[data-meal]').forEach(c => c.addEventListener('change', () => {
      const m = c.dataset.meal;
      if (c.checked) { if (!S.meals.includes(m)) S.meals.push(m); S.meals.sort(); } else if (S.meals.length > 1) S.meals = S.meals.filter(x => x !== m);
      distribute(); save(); keep(`[data-meal="${m}"]`);
    }));
    $$('input[name=start]').forEach(r => r.addEventListener('change', () => { if (r.value !== 'propia') setStart(r.value); keep(`input[name=start][value="${r.value}"]`); }));
    $$('[data-blank]').forEach(b => b.addEventListener('click', () => { setStart('blanco'); keep('input[name=start][value="blanco"]'); }));
    $$('[data-pick]').forEach(c => c.addEventListener('change', () => { togglePick(c.dataset.pick, c.value); keep(`[data-pick="${c.dataset.pick}"][value="${c.value}"]`); }));
    $$('[data-extra]').forEach(c => c.addEventListener('change', () => { toggleExtra(c.dataset.extra); keep(`[data-extra="${c.dataset.extra}"]`); }));
    if (st.id === 'comidas') bindEditor(rerender);
    const pn = $('#pname'); if (pn) pn.addEventListener('input', () => { S.planName = pn.value; save(); });
  }

  /* ======================= S15: TUS COMIDAS, DÍA POR DÍA =======================
     El mismo editor vive en la sesión Planear (paso «Tus comidas, día por día») y en comidas.html.
     Los días van en filas, como en la agenda; uno abierto a la vez. Cada comida tiene un select por componente.
     Todo cambio va a S.over y de ahí a calcPlan(): NaellaCalc recalcula mercado, cocina y armar. */
  let openDay = null, edMsg = '';
  const eatOff = day => ((S.sched.cocinar.day - S.sched.planear.day + 7) % 7) + (((dayIdx(day) - S.sched.cocinar.day + 7) % 7) || 7);
  const CHANGED = 'Tu lista de mercado, la sesión de cocina y lo que armas ya cambiaron.';
  function partSelect(day, ml, cat, cur, mine) {
    const recs = D.options.filter(o => o.category === cat && o.linkedRecipeSlug);
    const a = recs.filter(o => mine.has(o.id)), b = recs.filter(o => !mine.has(o.id));
    const fresh = D.options.filter(o => o.category === cat && !o.linkedRecipeSlug && !/-ninguno$/.test(o.id));
    const op = o => `<option value="${o.id}" ${o.id === cur ? 'selected' : ''}>${esc(optName(o.id))}</option>`;
    const id = `p-${dayIdx(day)}-${MEALS.indexOf(ml)}-${cat}`;
    return `<div class="sel"><label for="${id}">${COMP1[cat]}</label><select id="${id}" data-part="${day}|${ml}|${cat}">
      <option value="" ${cur ? '' : 'selected'}>${NONE_TXT[cat]}</option>
      ${a.length ? `<optgroup label="Tus recetas">${a.map(op).join('')}</optgroup>` : ''}
      ${b.length ? `<optgroup label="Agregar otra receta">${b.map(op).join('')}</optgroup>` : ''}
      ${fresh.length ? `<optgroup label="${cat === 'frutas' ? 'Frutas frescas' : 'Sin receta, se compra'}">${fresh.map(op).join('')}</optgroup>` : ''}
    </select></div>`;
  }
  function mealBlock(day, ml, mine) {
    const c = cell(day, ml), id = `m-${dayIdx(day)}-${MEALS.indexOf(ml)}`;
    return `<div class="meal${c.off ? ' is-off' : ''}" role="group" aria-labelledby="${id}">
      <div class="meal-h"><h3 id="${id}">${ml}<span class="sr"> del ${day.toLowerCase()}</span></h3>
        <label class="check"><input type="checkbox" data-mealon="${day}|${ml}" ${c.off ? '' : 'checked'}><span>La planeo</span></label>
        ${c.edited && !c.off ? '<span class="meal-tag">Cambiada por ti</span>' : ''}</div>
      ${c.off ? '<p class="meal-off">No la planeas: no se cocina para ella ni sale en tu armado.</p>' : `<div class="meal-grid">${COMP.map(k => partSelect(day, ml, k, c.parts[k], mine)).join('')}</div>`}
    </div>`;
  }
  function copyBlock(day) {
    const wd = day.toLowerCase();
    return `<fieldset class="copy"><legend>${ico('copy')}Copiar el ${wd} a otros días</legend>
      <div class="copy-days">${eatOrder().filter(d => d !== day).map(d => `<label class="tile"><input type="checkbox" data-copyto="${d}"><span>${d}</span></label>`).join('')}</div>
      <div class="copy-foot"><button type="button" class="btn btn--sm" data-copy="${day}" disabled>Copiar el ${wd}</button><span class="hint">Reemplaza las comidas de los días que marques.</span></div></fieldset>`;
  }
  function dayRow(day, mine) {
    const on = S.days.includes(day), open = day === openDay, n = plannedMeals(day).length, ed = on && dayEdited(day), wd = day.toLowerCase();
    const sm = !on ? 'No lo planeas' : n ? `${n} ${n === 1 ? 'comida' : 'comidas'}: ${mealNames(day)}` : 'Ninguna comida planeada';
    return `<li class="wk-day${open ? ' is-open' : ''}${on ? '' : ' is-off'}">
      <h2 class="wk-h"><button type="button" class="wk-btn" data-open="${day}" aria-expanded="${open}" aria-controls="wk-${dayIdx(day)}">
        <span class="num">${dateOf(eatOff(day)).getDate()}</span><span class="wk-name"><span class="wk-wd">${wd}</span><span class="wk-sum">${esc(sm)}</span></span>
        ${ed ? '<span class="wk-tag">Lo cambiaste tú</span>' : ''}${ico('chev', 'ico wk-chev')}</button></h2>
      <div class="wk-body" id="wk-${dayIdx(day)}" ${open ? '' : 'hidden'}>
        <label class="check wk-on"><input type="checkbox" data-dayon="${day}" ${on ? 'checked' : ''} ${on && S.days.length === 1 ? 'disabled' : ''}><span>Planeo el ${wd}</span></label>
        ${on ? `<div class="meals">${MEALS.map(ml => mealBlock(day, ml, mine)).join('')}</div>${copyBlock(day)}
          ${ed ? `<button type="button" class="linkish" data-resetday="${day}">${ico('undo')}Volver al reparto de Naella para el ${wd}</button>` : ''}`
          : `<p class="hint">El ${wd} no cocinas para ti ni aparece en tu agenda. Márcalo y Naella te propone sus comidas; después las cambias como quieras.</p>`}
      </div></li>`;
  }
  function mealsEditor() {
    const days = eatOrder();
    if (openDay === null || (openDay !== '-' && !WDC.includes(openDay))) openDay = days.find(d => S.days.includes(d)) || days[0];
    const mine = new Set(Object.values(S.picks).flat());
    calcPlan().days.forEach(d => d.meals.forEach(m => mine.add(m.optionId)));
    const any = Object.keys(S.over).some(dayEdited);
    return `<div class="ed">
      <div class="ed-tools">${S.start === 'planeador' ? '' : `<button type="button" class="btn btn--sm" id="ed-shuffle">Pedir otro reparto</button>`}
        ${any ? `<button type="button" class="btn btn--sm" id="ed-reset">${ico('undo')}Volver al reparto de Naella</button>` : ''}
        <p class="ed-note">${any ? 'Otro reparto solo cambia las comidas que no has tocado.' : 'Todo lo que ves es el reparto que te sugiere Naella. Nada está fijo.'}</p></div>
      <p class="ed-status" role="status" aria-live="polite">${esc(edMsg)}</p>
      <ol class="wk">${days.map(d => dayRow(d, mine)).join('')}</ol></div>`;
  }
  function bindEditor(rer) {
    const keep = (sel, msg) => {
      if (msg != null) edMsg = msg;
      const sc = $('.stage'), top = sc ? sc.scrollTop : 0;
      rer();
      const sc2 = $('.stage'); if (sc2) sc2.scrollTop = top;
      const n = $(sel); if (n) n.focus({ preventScroll: true });
    };
    $$('[data-open]').forEach(b => b.addEventListener('click', () => { const d = b.dataset.open; openDay = openDay === d ? '-' : d; keep(`[data-open="${d}"]`, ''); }));
    $$('[data-part]').forEach(s => s.addEventListener('change', () => {
      const [day, ml, cat] = s.dataset.part.split('|');
      const o = O[s.value], slug = o && o.linkedRecipeSlug, isNew = slug && !inWeek(slug);
      setPart(day, ml, cat, s.value);
      const name = s.value ? optName(s.value) : NONE_TXT[cat];
      keep(`[data-part="${s.dataset.part}"]`, `${day}, ${low1(ml)}: ${low1(name)}.${isNew ? ` Nueva en tu semana: la cocinas el ${WD[S.sched.cocinar.day]}.` : ''} ${CHANGED}`);
    }));
    $$('[data-mealon]').forEach(c => c.addEventListener('change', () => {
      const [day, ml] = c.dataset.mealon.split('|');
      setMealOn(day, ml, c.checked);
      keep(`[data-mealon="${c.dataset.mealon}"]`, `${c.checked ? 'Planeas' : 'Ya no planeas'} la ${low1(ml)} del ${day.toLowerCase()}. ${CHANGED}`);
    }));
    $$('[data-dayon]').forEach(c => c.addEventListener('change', () => {
      const day = c.dataset.dayon; setDayOn(day, c.checked);
      keep(`[data-dayon="${day}"]`, `${c.checked ? 'Planeas' : 'Ya no planeas'} el ${day.toLowerCase()}. ${c.checked ? 'Naella te propone sus comidas. ' : 'Sale de tu agenda. '}${CHANGED}`);
    }));
    $$('[data-copyto]').forEach(c => c.addEventListener('change', () => {
      const fs = c.closest('.copy'), n = $$('[data-copyto]:checked', fs).length, b = $('[data-copy]', fs), wd = b.dataset.copy.toLowerCase();
      b.disabled = !n; b.textContent = n ? `Copiar el ${wd} a ${n} ${n === 1 ? 'día' : 'días'}` : `Copiar el ${wd}`;
    }));
    $$('[data-copy]').forEach(b => b.addEventListener('click', () => {
      const src = b.dataset.copy, to = $$('[data-copyto]:checked', b.closest('.copy')).map(c => c.dataset.copyto);
      if (!to.length) return;
      copyDay(src, to);
      keep(`[data-open="${src}"]`, `Copiaste el ${src.toLowerCase()} al ${ylist(to.map(d => d.toLowerCase()))}. ${CHANGED}`);
    }));
    $$('[data-resetday]').forEach(b => b.addEventListener('click', () => { const d = b.dataset.resetday; resetDay(d); keep(`[data-open="${d}"]`, `El ${d.toLowerCase()} volvió al reparto de Naella. ${CHANGED}`); }));
    const sh = $('#ed-shuffle'); if (sh) sh.addEventListener('click', () => { S.rot = (S.rot || 0) + 1; distribute(); save(); keep('#ed-shuffle', `Naella te propone otro reparto${Object.keys(S.over).some(dayEdited) ? ' para las comidas que no has cambiado' : ''}. ${CHANGED}`); });
    const rs = $('#ed-reset'); if (rs) rs.addEventListener('click', () => { S.over = {}; save(); keep('#ed-shuffle', `Tu semana volvió al reparto de Naella. ${CHANGED}`); });
  }
  function renderComidas() {
    if (openDay === null && WDC.includes(qs('day'))) openDay = qs('day');
    const ag = agenda(), cook = ag.cook;
    if (isEmpty()) return renderComidasEmpty(ag);
    const nItems = marketList().reduce((a, s) => a + s.items.length, 0);
    const bd = qs('day');
    const back = qs('from') === 'armar' && WDC.includes(bd) ? `<a class="back-link" href="armar.html?day=${encodeURIComponent(bd)}">${ico('back')}Volver a armar el ${bd.toLowerCase()}</a>` : '';
    app().innerHTML = topbar('comidas') + `<main id="main" class="mp">
      <div class="mp-main">${back}<h1>Tus comidas, día por día</h1>
        <p class="lead">Naella te propone un reparto de tus ${cook.recipes} recetas en tus días; cámbialo como quieras. Cada cambio recalcula tu lista de mercado, la sesión de cocina del ${WD[S.sched.cocinar.day]} y lo que armas cada día.</p>
        ${mealsEditor()}</div>
      <aside class="mp-side" aria-label="Lo que cambia con tus comidas">
        <h2>Con estas comidas</h2>
        <dl class="mp-sum">
          <div><dt>Tu semana</dt><dd>${mealCount()} comidas en ${S.days.length} ${S.days.length === 1 ? 'día' : 'días'}</dd><a href="index.html">Ver tu agenda</a></div>
          <div><dt>Cocinas el ${WD[S.sched.cocinar.day]}</dt><dd>${cook.recipes} recetas, ${est(cook.total)}</dd><a href="preparar.html">Ver la sesión</a></div>
          <div><dt>Lista de mercado</dt><dd>${nItems} cosas</dd><a href="mercado.html">Ver la lista</a></div>
        </dl>
        ${planAside()}
      </aside></main>`;
    bindEditor(renderComidas);
  }

  // S18: sin recetas no hay comidas que repartir. Se ven tus días con sus comidas por llenar, sin inventar menú.
  function renderComidasEmpty(ag) {
    const days = eatOrder().filter(d => S.days.includes(d));
    const slots = mealCount();
    app().innerHTML = topbar('comidas') + `<main id="main" class="mp">
      <div class="mp-main"><h1>Tus comidas, día por día</h1>
        <p class="lead">Todavía no hay comidas que repartir. Salen de las recetas que eliges al planear: Naella las reparte en tus días y aquí decides qué va en cada comida.</p>
        <div class="next-act"><a class="btn btn--primary btn--lg" href="planear.html">${ico('planear')}Elegir las recetas de tu semana</a></div>
        <ol class="wk wk--empty" aria-label="Tus días">${days.map(d => `<li class="wk-day"><div class="wk-row"><span class="num">${dateOf(eatOff(d)).getDate()}</span>
          <span class="wk-name"><span class="wk-wd">${d.toLowerCase()}</span><span class="wk-sum">${plannedMeals(d).length} comidas por llenar</span></span>
          <span class="wk-slots" aria-hidden="true">${plannedMeals(d).map(ml => `<i>${ml}</i>`).join('')}</span></div></li>`).join('')}</ol>
        <p class="hint">¿Otros días u otras comidas? Los eliges en el primer paso de la sesión de planear.</p></div>
      <aside class="mp-side" aria-label="Lo que falta">
        <h2>Lo que falta</h2>
        <dl class="mp-sum mp-sum--empty">
          <div><dt>Tu semana</dt><dd>${slots} comidas por llenar en ${days.length} ${days.length === 1 ? 'día' : 'días'}</dd></div>
          <div><dt>Cocinas el ${WD[S.sched.cocinar.day]}</dt><dd>Ninguna receta todavía</dd></div>
          <div><dt>Lista de mercado</dt><dd>Vacía</dd></div>
        </dl>
        <p class="side-intro">Todo esto se llena en tu cita de planear: ${whenWord(0).toLowerCase()}, ${clock(toMin(S.sched.planear.time))}, ${est(ag.ev[0].min)}.</p>
        <a class="btn side-btn" href="planear.html">${ico('planear')}Ir a planear</a>
      </aside></main>`;
  }

  /* ======================= S18: CITAS QUE ESPERAN TUS RECETAS =======================
     Con la semana vacía, mercado, cocina y armar siguen en la agenda con su día y su hora,
     pero no inventan contenido: dicen qué falta y llevan a la sesión de planear. */
  function chain(here, ag, day) {
    const pe = ag.ev.find(e => e.k === 'planear' && !e.next);
    const ae = ag.ev.find(e => e.k === 'armar' && (!day || e.day === day));
    const it = [
      { k: 'planear', off: 0, t: pe.t, need: 'Falta: elegir tus recetas' },
      { k: 'mercado', off: ag.mOff, t: toMin(S.sched.mercado.time), need: 'Tu lista, por secciones y con cantidades' },
      { k: 'cocinar', off: ag.cOff, t: toMin(S.sched.cocinar.time), need: 'Todo en una sesión, en orden' },
      { k: 'armar', off: ae ? ae.off : ag.cOff + 1, t: toMin(S.sched.armar.time), need: 'Cada comida en minutos' }
    ];
    return `<ol class="chain" aria-label="Tu ritual de la semana">${it.map(x => {
      const d = dateOf(x.off), cls = x.k === 'planear' ? ' is-blocker' : x.k === here ? ' is-here' : '';
      const name = x.k === 'armar' && day ? `Armar el ${day.toLowerCase()}` : RIT[x.k].long;
      return `<li class="ch ev--${x.k}${cls}"${x.k === here ? ' aria-current="step"' : ''}><span class="ev-ico" aria-hidden="true">${ico(x.k)}</span>
        <span class="ch-when">${cap(WD[(S.sched.planear.day + x.off) % 7])} ${d.getDate()}, ${clock(x.t)}</span>
        <strong>${esc(name)}</strong><span class="ch-need">${x.k === here ? 'Esta cita' : esc(x.need)}</span></li>`;
    }).join('')}</ol>`;
  }
  const WAIT = {
    mercado: () => ['Todavía no hay nada que comprar.', `Tu lista de mercado sale de las recetas que elijas: Naella suma los ingredientes de todas, los ordena por sección y calcula las cantidades para ${S.people} ${S.people === 1 ? 'comensal' : 'comensales'}.`],
    cocinar: () => ['Todavía no hay nada que cocinar.', `La sesión del ${WD[S.sched.cocinar.day]} se arma con tus recetas: los utensilios, el orden (lo que más se demora va primero) y lo que se cocina solo mientras tanto.`],
    armar: d => [`Todavía no hay nada que armar el ${d.toLowerCase()}.`, `Cada comida sale de lo que cocinas el ${WD[S.sched.cocinar.day]}. Cuando elijas tus recetas, aquí ves qué calentar y en cuántos minutos queda el plato.`]
  };
  function renderWait(k, off, day) {
    const ag = agenda(), [h, lead] = WAIT[k](day || '');
    app().className = 'app-sess';
    app().innerHTML = sessionTop(k, off, 'Espera tus recetas', '', true) + `<main id="main" class="wait" tabindex="-1"><div class="wait-in">
      <h1>${esc(h)}</h1><p class="lead">${esc(lead)}</p>
      ${chain(k, ag, day)}
      <div class="next-act"><a class="btn btn--primary btn--lg" href="planear.html">${ico('planear')}Elegir las recetas de tu semana</a><a class="btn btn--lg" href="index.html">Volver a tu agenda</a></div>
      </div></main>`;
  }

  /* ======================= MERCADO ======================= */
  function renderMercado() {
    const ag = agenda();
    if (isEmpty()) return renderWait('mercado', ag.mOff);
    session({
      ritual: 'mercado', off: ag.mOff, t0: toMin(S.sched.mercado.time),
      get steps() { return shopSteps(); }, get total() { return sum(shopSteps()); },
      get: () => S.step.mercado, set: k => { S.step.mercado = k; },
      stepDur: s => est(s.min),
      finishLabel: 'Terminar el mercado',
      finish: () => { S.done.mercado = true; S.step.mercado = 0; },
      body: shopBody, aside: shopAside,
      bind: (st, i, rer) => {
        $$('[data-cart]').forEach(c => c.addEventListener('change', () => { S.cart[c.dataset.cart] = c.checked; save(); $('.side').innerHTML = shopAside(); }));
        $$('[data-have]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.have; S.pantry[k] = !S.pantry[k]; if (S.pantry[k]) delete S.cart[k]; save(); rer(); const n = $(`[data-have="${CSS.escape(k)}"]`) || $('#main h1'); if (n) n.focus(); }));
      }
    });
  }
  function forWhat(it) {
    const names = uniq(it.uses.filter(u => u.recipeSlug).map(u => low1(short(u.recipeSlug))));
    const meals = it.uses.filter(u => u.optionId).reduce((a, u) => a + (u.meals || 0), 0);
    const parts = names.length === 4 ? names.slice() : names.slice(0, 3);
    if (names.length > 4) parts.push(`${names.length - 3} recetas más`);
    if (meals) parts.push(`${meals} ${meals === 1 ? 'comida' : 'comidas'} de tu semana`);
    return parts.length ? `<small>Para ${ylist(parts)}</small>` : '';
  }
  const amountOf = it => `<span class="item-q">${esc(it.total)}${it.buy ? `<small>compra ${esc(it.buy)}</small>` : ''}</span>`;
  const cartRow = it => `<li><label class="item"><input type="checkbox" data-cart="${esc(it.key)}" ${S.cart[it.key] ? 'checked' : ''}>
    <span class="item-n">${esc(it.name)}${forWhat(it)}</span>${amountOf(it)}</label></li>`;
  const haveRow = it => `<li class="item item--have"><span class="item-n">${esc(it.name)}${forWhat(it)}</span>${amountOf(it)}
    <button type="button" class="btn btn--sm" data-have="${esc(it.key)}">${S.pantry[it.key] ? `${ico('undo')}Devolver a la lista` : `${ico('home')}Ya lo tengo`}</button></li>`;
  function shopBody(st) {
    const list = marketList();
    if (st.id === 'despensa') {
      const all = list.flatMap(s => s.items).filter(it => it.pantry);
      const left = all.filter(it => !S.pantry[it.key]), have = all.filter(it => S.pantry[it.key]);
      return `<h1 tabindex="-1">Antes de salir, mira tu despensa</h1>
      <p class="lead">Son los condimentos y aceites de tus recetas. Si ya lo tienes en casa, toca «Ya lo tengo» y sale de tu lista. Lo demás lo compras.</p>
      <ul class="items">${left.map(haveRow).join('') || '<li class="empty">Tienes todo lo de la despensa.</li>'}</ul>
      ${have.length ? `<h2 class="h2">Ya lo tienes en casa (${have.length})</h2><ul class="items items--muted">${have.map(haveRow).join('')}</ul>` : ''}`;
    }
    if (st.id === 'sec') {
      const sec = list.find(s => s.si === st.si);
      const items = sec ? sec.items.filter(it => !S.pantry[it.key]) : [];
      const skipped = sec ? sec.items.length - items.length : 0;
      return `<h1 tabindex="-1">${esc(st.title)}</h1>
      <p class="lead">Marca cada cosa cuando la eches al carrito. Las cantidades ya están calculadas para tus recetas y ${S.people} ${S.people === 1 ? 'comensal' : 'comensales'}.</p>
      <ul class="items${items.length > 8 ? ' items--2' : ''}">${items.map(cartRow).join('') || '<li class="empty">Ya tienes en casa todo lo de esta sección.</li>'}</ul>
      ${skipped ? `<p class="hint">${skipped} ${skipped === 1 ? 'cosa no aparece porque ya la tienes' : 'cosas no aparecen porque ya las tienes'} en casa.</p>` : ''}`;
    }
    const missing = list.flatMap(s => s.items).filter(it => !S.cart[it.key] && !S.pantry[it.key]);
    const night = profile('carnitas-de-cerdo-express').night;
    const ag = agenda();
    const carn = ag.cook.steps.some(s => s.slug === 'carnitas-de-cerdo-express');
    return `<h1 tabindex="-1">De vuelta en casa</h1>
      ${night && carn && ag.cOff - ag.mOff === 1 ? `<div class="callout">${ico('noche')}<div><h2>Esta noche: deja marinando la bondiola</h2><p>${co(night.text)}</p><a href="receta.html?slug=carnitas-de-cerdo-express&from=mercado">Ver la receta de carnitas</a></div></div>` : ''}
      <h2 class="h2">Te quedó faltando</h2>
      ${missing.length ? `<p class="hint">Si lo consigues después, márcalo aquí.</p><ul class="items items--2">${missing.map(cartRow).join('')}</ul>` : '<p class="lead">Nada. Tienes todo para cocinar.</p>'}`;
  }
  function shopAside() {
    const list = marketList();
    const all = list.flatMap(s => s.items), need = all.filter(i => !S.pantry[i.key]), got = need.filter(i => S.cart[i.key]).length;
    const home = all.length - need.length;
    return `<h2>Tu lista</h2><p class="side-intro">Llevas ${got} de ${need.length} en el carrito.${home ? ` ${home} ${home === 1 ? 'cosa ya la tienes' : 'cosas ya las tienes'} en casa.` : ''}</p>
      <ul class="tally">${list.map(s => { const n = s.items.filter(i => !S.pantry[i.key]); const g = n.filter(i => S.cart[i.key]).length; return `<li><span>${esc(s.name)}</span><span>${g} de ${n.length}</span></li>`; }).join('')}</ul>
      <p class="side-foot">Calculada para ${cookList().filter(e => e.kind === 'comida').length} recetas de tu semana y ${S.people} ${S.people === 1 ? 'comensal' : 'comensales'}. Si cambias tus recetas, la lista cambia sola.</p>`;
  }

  /* ======================= COCINAR EN LOTE (preparar) ======================= */
  let estufaOpen = qs('vista') === 'estufa';
  function renderPreparar() {
    const ag = agenda();
    if (isEmpty()) return renderWait('cocinar', ag.cOff);
    const plan = cookPlan();
    const t0 = toMin(S.sched.cocinar.time);
    session({
      ritual: 'cocinar', off: ag.cOff, t0,
      steps: plan.steps, total: plan.total,
      get: () => S.step.cocinar, set: k => { S.step.cocinar = k; },
      onGo: () => { estufaOpen = false; },
      stepDur: s => s.kind === 'prep' && s.prof.passive.length ? `${est(s.hands)} con tus manos y ${dur(s.prof.passive.reduce((a, x) => a + x.min, 0))} al fuego` : est(s.hands),
      finishLabel: 'Terminar la sesión',
      finish: () => { S.done.cocinar = true; S.step.cocinar = 0; },
      strip: i => handsStrip(plan, i, t0),
      view: () => estufaOpen, viewBody: i => estufa(plan, i, t0),
      body: (st, i) => cookBody(st, i, plan), aside: (st, i) => cookAside(st, i, plan),
      bind: (st, i, rer) => {
        $$('[data-ready]').forEach(c => c.addEventListener('change', () => { S.ready[c.dataset.ready] = c.checked; save(); }));
        $$('[data-tool]').forEach(c => c.addEventListener('change', () => { S.tools[c.dataset.tool] = c.checked; save(); }));
        $$('[data-estufa]').forEach(b => b.addEventListener('click', () => { estufaOpen = b.dataset.estufa === '1'; rer(); const f = $(estufaOpen ? '.estufa h1' : '#main h1'); if (f) f.focus(); }));
      }
    });
  }
  // En la sesión solo se ven el paso de ahora y el siguiente con tus manos; la estufa completa es una vista aparte.
  function handsStrip(plan, i, t0) {
    const cur = plan.steps[i], nx = plan.steps[i + 1];
    return `<p class="hs"><span class="hs-k">Ahora con tus manos</span><strong>${esc(cur.title)}</strong><span class="hs-t">${range(t0 + cur.start, t0 + cur.end)}</span></p>
      ${nx ? `<p class="hs"><span class="hs-k">Después</span><strong>${esc(nx.title)}</strong><span class="hs-t">${clock(t0 + nx.start)}</span></p>` : '<p class="hs"><span class="hs-k">Después</span><strong>Terminaste</strong></p>'}
      <button type="button" class="btn btn--sm hs-btn" data-estufa="${estufaOpen ? '0' : '1'}" aria-pressed="${estufaOpen}">${ico('stove')}${estufaOpen ? 'Volver al paso' : 'Ver la estufa completa'}</button>`;
  }
  // La estufa, vista secundaria: una fila por preparación, el nombre siempre completo a la izquierda.
  function estufa(plan, cur, t0) {
    const T = plan.total, now = plan.steps[cur].start;
    const ticks = [];
    for (let m = 0; m <= T; m += 30) ticks.push(`<span style="left:${m / T * 100}%">${clock(t0 + m)}</span>`);
    const lanesUsed = ['presion', 'fogon', 'horno', 'reposo'].filter(l => plan.blocks.some(b => b.lane === l));
    return `<main id="main" class="estufa" tabindex="-1">
      <div class="estufa-head"><div><h1 tabindex="-1">La estufa</h1><p class="lead">Toda la sesión de un vistazo: lo que haces con tus manos y lo que se cocina solo mientras tanto. Toca una fila para ir a ese paso.</p></div>
        <ul class="legend"><li><i class="sw sw--manos"></i>Tus manos</li>${lanesUsed.map(l => `<li><i class="sw sw--${l}"></i>${LANES[l]}</li>`).join('')}</ul></div>
      <div class="gantt">
        <div class="g-row g-axis" aria-hidden="true"><span></span><div class="g-track">${ticks.join('')}</div><span></span></div>
        <ol>${plan.steps.map((st, i) => {
          const bl = plan.blocks.filter(b => b.i === i);
          const fire = bl.filter(b => b.lane !== 'manos');
          const lanes = uniq(fire.map(b => b.lane));
          const det = fire.length ? lanes.map(l => `<span><i class="sw sw--${l}"></i>${LANES[l]} ${ylist(fire.filter(b => b.lane === l).map(b => b.min))} min</span>`).join('') : '<span>Todo con tus manos</span>';
          return `<li><button type="button" class="g-row${i === cur ? ' is-cur' : ''}${i < cur ? ' is-done' : ''}" data-go="${i}">
            <span class="g-name"><span class="g-time">${clock(t0 + st.start)}</span>${esc(st.title)}</span>
            <span class="g-track">${bl.map(b => `<i class="g-b g-b--${b.lane}" style="left:${b.s / T * 100}%;width:${Math.max((b.e - b.s) / T * 100, .6)}%"></i>`).join('')}</span>
            <span class="g-det">${det}</span></button></li>`;
        }).join('')}</ol>
        <div class="g-now" style="--x:${now / T}" aria-hidden="true"><span>Ahora</span></div>
      </div>
      <p class="hint">Los minutos al fuego salen del texto de cada receta. Los minutos con tus manos son un estimado (${C.approx(HANDS)} por receta).</p>
    </main>`;
  }
  function cookBody(st, i, plan) {
    if (st.kind === 'tools') {
      const map = {};
      plan.steps.filter(s => s.slug).forEach(s => toolsOf(s.slug).forEach(t => { (map[t] = map[t] || []).push(low1(short(s.slug))); }));
      const order = TOOLS.map(([n]) => n).filter(n => map[n]);
      return `<h1 tabindex="-1">Alista tus utensilios</h1>
        <p class="lead">Ten todo a la mano antes de prender el fogón, así no paras a buscar nada a mitad de una receta. Sale de los pasos de tus ${plan.recipes} recetas.</p>
        <ul class="items items--2">${order.map(t => `<li><label class="item"><input type="checkbox" data-tool="${esc(t)}" ${S.tools[t] ? 'checked' : ''}><span class="item-n">${esc(t)}<small>Para ${ylist(map[t].length > 3 ? map[t].slice(0, 3).concat(`${map[t].length - 3} más`) : map[t])}</small></span></label></li>`).join('')}</ul>`;
    }
    if (st.kind === 'store') {
      const planned = cookList();
      return `<h1 tabindex="-1">Guarda y etiqueta</h1>
        <p class="lead">Deja enfriar antes de tapar. Marca cada recipiente con el nombre y la fecha de hoy.</p>
        <ul class="store">${planned.map(e => { const r = C.recipe(e.slug, plan.plan), fz = freezeInfo(e); return `<li>${photo(e.slug, 'thumb', '')}<div><h2>${esc(r.title)}</h2>
          <p><strong>Nevera:</strong> ${esc(r.conservation.fridge || '')}</p>${r.conservation.freezer ? `<p><strong>Congelador:</strong> ${esc(r.conservation.freezer)}</p>` : ''}
          ${fz.n ? `<p class="fz">Congela ${fz.n} porciones para el ${ylist(fz.late)}.</p>` : ''}</div></li>`; }).join('')}</ul>`;
    }
    const slug = st.slug, m = st.mise;
    const rec = slug ? C.recipe(slug, plan.plan) : null;
    const tinfo = {};
    (st.prof ? st.prof.passive : []).forEach(x => { tinfo[x.k] = x; });
    return `<div class="prep-head">${slug ? photo(slug, 'prep-photo') : ''}<div>
        <h1 tabindex="-1">${esc(st.title)}</h1>
        ${rec ? `<p class="prep-for">${rec.kind === 'comida' ? `Para ${rec.portions} porciones: ${rec.meals} ${rec.meals === 1 ? 'comida' : 'comidas'} de tu semana por ${S.people} ${S.people === 1 ? 'comensal' : 'comensales'}.` : `Para ${rec.portions} porciones, para acompañar toda la semana.`} ${esc(baseNote(rec))}</p>` : ''}
        <p class="why">${why(st, i, plan)}</p></div></div>
      <section class="block"><h2>Ten listo</h2><ul class="items">${m.items.map((x, k) => { const id = `${st.id}-${k}`; return `<li><label class="item"><input type="checkbox" data-ready="${id}" ${S.ready[id] ? 'checked' : ''}><span class="item-n">${esc(x.text)}</span>${x.amount ? `<span class="item-q">${esc(x.amount)}</span>` : ''}</label></li>`; }).join('')}</ul>
      ${m.tips ? `<p class="tip"><strong>Ojo:</strong> ${esc(m.tips)}</p>` : ''}</section>
      ${rec ? `<section class="block"><h2>Cómo va</h2><ol class="rsteps">${rec.steps.map((s, k) => `<li><p>${esc(s)}</p>${tinfo[k] ? timerBtn(`${slug}-${k}`, tinfo[k].min, rec.title) : ''}${st.prof.night && st.prof.night.k === k ? '<p class="done-note">Esto lo dejaste listo anoche.</p>' : ''}</li>`).join('')}</ol>
      <a class="more-link" href="receta.html?slug=${slug}&from=preparar">Ver la receta completa de ${esc(low1(short(slug)))}</a></section>` : ''}`;
  }
  // "Para 6 porciones: ¾ de la receta base (8 porciones)." -> "Equivale a ¾ de la receta base (8 porciones)."
  const baseNote = rec => { const m = /^Para [^:]+: (.*)$/.exec(rec.batchNote); return m ? `Equivale a ${m[1]}` : rec.batchNote; };
  function why(st, i, plan) {
    if (!st.slug) return 'La dejas lista para toda la semana: con esto a la mano, armar cada plato toma minutos.';
    const ps = st.prof.passive, tot = ps.reduce((a, x) => a + x.min, 0);
    const firstOven = !plan.steps.slice(0, i).some(s => s.prof && s.prof.passive.some(x => x.lane === 'horno'));
    if (ps.some(x => x.lane === 'presion')) return `Empieza ya: pasa ${dur(ps.find(x => x.lane === 'presion').min)} en la olla a presión y, mientras se cocina sola, avanzas con lo demás.`;
    if (tot >= 45) return `Empieza temprano: necesita ${dur(tot)} en el fogón y casi todo ese tiempo se cocina sola.`;
    if (ps.some(x => x.lane === 'horno')) return firstOven ? `Prende el horno al empezar este paso: se calienta mientras cortas. Después son ${dur(tot)} de horno.` : `El horno ya está caliente, aprovéchalo: son ${dur(tot)} más de horno.`;
    if (!ps.length && /congel/i.test(R[st.slug].steps.map(s => s.instruction).join(' '))) return 'No necesita fuego: se marina y va directo al congelador. Es el paso más rápido de la sesión.';
    if (ps.length && ps.every(x => x.lane === 'reposo')) return `Necesita ${dur(tot)} de reposo. Hazla ahora y, cuando termines lo demás, ya estará lista.`;
    if (!ps.length) return 'Se hace en minutos y sin fuego. Va ahora que lo demás ya está andando.';
    return `Son ${dur(tot)} entre fogón y reposo. Mientras tanto, sigue con el próximo paso.`;
  }
  function cookAside(st, i, plan) {
    const t0 = toMin(S.sched.cocinar.time);
    const running = plan.blocks.filter(b => b.lane !== 'manos' && b.i < i && b.s < st.end && b.e > st.start);
    const tools = st.slug ? toolsOf(st.slug) : [];
    const after = b => { const r = C.recipe(b.slug, plan.plan); return r.steps[b.k + 1] ? esc(r.steps[b.k + 1]) : ''; };
    return `<h2>Mientras tanto</h2>
      ${running.length ? `<ul class="meanwhile">${running.map(b => { const id = `${b.slug}-${b.k}`; return `<li><p class="mw-l">${LANES[b.lane]}</p><p class="mw-n">${esc(C.es(R[b.slug].title))}</p>
        <p class="mw-t">Termina hacia las ${clock(t0 + b.e)}</p>${timerBtn(id, b.min, R[b.slug].title)}${after(b) ? `<p class="mw-next"><strong>Cuando termine:</strong> ${after(b)}</p>` : ''}</li>`; }).join('')}</ul>`
        : `<p class="side-intro">${i === 0 ? 'Todavía no hay nada al fuego. Empieza por tener los utensilios a la mano.' : 'Nada más al fuego en este momento. Toda tu atención va a este paso.'}</p>`}
      ${tools.length ? `<h2 class="h2-side">Utensilios para este paso</h2><ul class="tools">${tools.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
  }

  /* ======================= ARMAR ======================= */
  function renderArmar() {
    const day = qs('day') && WDC.includes(qs('day')) ? qs('day') : orderedDays()[0];
    const ag = agenda();
    const e = ag.ev.find(x => x.k === 'armar' && x.day === day);
    const off = e ? e.off : ag.cOff + 1;
    if (isEmpty()) return renderWait('armar', off, day);
    const steps = armarSteps(day);
    if (!S.days.includes(day) || !steps.length) { location.replace(`comidas.html?day=${encodeURIComponent(day)}`); return; }
    const eat = eatOrder().filter(d => S.days.includes(d) && plannedMeals(d).length);
    const nextDay = eat[eat.indexOf(day) + 1];
    session({
      ritual: 'armar', off, t0: toMin(S.sched.armar.time), steps, total: sum(steps),
      get: () => S.armarStep[day] || 0, set: k => { S.armarStep[day] = k; },
      metaLead: st => `${st.meal} del ${day.toLowerCase()}`,
      stepDur: s => est(s.min),
      finishLabel: `Listo el ${day.toLowerCase()}`,
      finish: () => { S.done.armar[day] = true; S.armarStep[day] = 0; },
      body: st => armarBody(st, day),
      aside: () => `<h2>El ${day.toLowerCase()} completo</h2><ul class="day-list">${steps.map(s => { const pr = s.parts.find(p => p.cat === 'proteina'); return `<li><span>${s.meal}</span>${pr ? esc(pr.name) : 'Sin proteína'}</li>`; }).join('')}</ul>
        <a class="btn btn--sm side-btn" href="comidas.html?day=${encodeURIComponent(day)}&from=armar">${ico('edit')}Editar las comidas del ${day.toLowerCase()}</a>
        ${nextDay ? `<p class="side-foot">Mañana armas el ${nextDay.toLowerCase()}. <a href="armar.html?day=${encodeURIComponent(nextDay)}">Ver el ${nextDay.toLowerCase()}</a></p>` : ''}`,
      bind: () => $$('[data-ok]').forEach(c => c.addEventListener('change', () => { S.armarOk[c.dataset.ok] = c.checked; save(); }))
    });
  }
  // Regla de minutos, como en "Hoy": todo empieza a la vez y queda listo al mismo tiempo.
  function armarBody(st, day) {
    const pr = st.parts.find(p => p.cat === 'proteina'), carb = st.parts.find(p => p.cat === 'carbs');
    const title = pr ? `${pr.name}${carb ? ` con ${low1(carb.name)}` : ''}` : st.meal;
    const ph = (st.parts.find(p => p.cat === 'proteina' && p.slug) || st.parts.find(p => p.slug) || {}).slug;
    const parts = st.parts.slice().sort((a, b) => b.min - a.min);
    const MAX = Math.max(10, ...parts.map(p => p.min));
    const ticks = []; for (let m = 0; m <= MAX; m += 2) ticks.push(`<span style="left:${m / MAX * 100}%">${m}</span>`);
    return `<div class="prep-head">${ph ? photo(ph, 'prep-photo') : ''}<div><h1 tabindex="-1">${esc(title)}</h1>
      <p class="why">Ármalo en ${est(st.min)}. Empieza por lo que más tarda; todo queda listo al mismo tiempo.</p></div></div>
      <section class="block"><h2>Arma el plato</h2>
      <div class="ruler"><div class="r-row r-axis" aria-hidden="true"><span></span><div class="r-track">${ticks.join('')}</div></div>
      <ul>${parts.map(p => { const id = `${day}-${st.meal}-${p.id}`; return `<li class="r-row"><label class="item"><input type="checkbox" data-ok="${esc(id)}" ${S.armarOk[id] ? 'checked' : ''}><span class="item-n">${esc(p.act)}${p.slug ? ` <a href="receta.html?slug=${p.slug}&from=armar">receta</a>` : ''}<small>${esc(p.src)}</small></span></label>
        <div class="r-track"><i class="r-bar${p.slug ? ' r-bar--lote' : ''}" style="width:${p.min / MAX * 100}%"></i><span class="r-min" style="left:${p.min / MAX * 100}%">${est(p.min)}</span></div></li>`; }).join('')}</ul></div>
      <p class="hint">Sirve una porción por comensal: ${S.people} en total. Los minutos son un estimado.</p></section>`;
  }

  /* ======================= RECETA ======================= */
  function renderReceta() {
    const slug = R[qs('slug')] ? qs('slug') : 'tinga-de-pollo';
    const from = qs('from');
    const back = { planear: ['planear.html', 'Volver a planear'], mercado: ['mercado.html', 'Volver al mercado'], preparar: ['preparar.html', 'Volver a la sesión de cocina'], armar: ['armar.html', 'Volver a armar'], explorar: ['explorar.html', 'Volver a las recetas'] }[from] || ['index.html', 'Volver a tu agenda'];
    const rec = C.recipe(slug, calcPlan());
    const prof = profile(slug), tinfo = {};
    prof.passive.forEach(x => { tinfo[x.k] = x; });
    const entry = inWeek(slug), fz = freezeInfo(entry);
    const canAdd = EXTRA_SLUGS.includes(slug) || !!optOf(slug);
    app().innerHTML = topbar(from === 'explorar' ? 'explorar' : '') + `<main id="main" class="recipe">
      <div class="recipe-photo">${photo(slug, '')}</div>
      <article class="recipe-body">
        <a class="back-link" href="${back[0]}">${ico('back')}${back[1]}</a>
        <p class="recipe-cat">${RCAT[R[slug].category] || ''}${rec.inPlan ? (rec.kind === 'comida' ? `, en tu semana ${rec.meals} ${rec.meals === 1 ? 'vez' : 'veces'}` : ', para acompañar tu semana') : ''}</p>
        <h1>${esc(rec.title)}</h1>
        <p class="lead">${esc(rec.description)}</p>
        <div class="recipe-act">${canAdd ? `<button type="button" class="btn ${rec.inPlan ? '' : 'btn--primary'}" id="toggle-week">${rec.inPlan ? 'Quitar de tu semana' : `${ico('plus')}Agregar a tu semana`}</button>` : ''}
          <p class="hint">${rec.inPlan ? 'Las cantidades son las de tu semana: las mismas de tu lista de mercado y de la sesión de cocina.' : 'Aún no está en tu semana. Las cantidades son de la receta base; al agregarla, Naella la calcula para ti.'}</p></div>
        <dl class="facts">
          <div><dt>Para</dt><dd>${rec.inPlan ? (rec.kind === 'comida' ? `${rec.portions} porciones (${rec.meals} ${rec.meals === 1 ? 'comida' : 'comidas'} por ${S.people} ${S.people === 1 ? 'comensal' : 'comensales'})` : `${rec.portions} porciones`) : `${rec.portions} porciones, receta base`}</dd></div>
          ${prof.passive.length ? `<div><dt>Al fuego</dt><dd>${prof.passive.map(x => `${x.hi ? `${x.min} a ${x.hi}` : x.min} min`).join(' y ')}</dd></div>` : ''}
          ${prof.night ? '<div><dt>La noche anterior</dt><dd>Marinar mínimo 2 horas</dd></div>' : ''}
          <div><dt>Nevera</dt><dd>${fridgeDays(slug)} días aprox.</dd></div>
        </dl>
        <div class="recipe-cols">
          <section><h2>Ingredientes</h2><p class="hint">${esc(rec.batchNote)}</p>
            <ul class="ingr">${rec.ingredients.map(g => `<li><span>${esc(g.name)}${g.note && g.note.toLowerCase() !== String(g.amount).toLowerCase() ? ` <small>${esc(g.note)}</small>` : ''}</span><span class="q">${esc(g.amount)}</span></li>`).join('')}</ul>
            <h2 class="h2">Utensilios</h2><ul class="tools">${toolsOf(slug).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
          <section><h2>Paso a paso</h2><ol class="rsteps">${rec.steps.map((s, k) => `<li><p>${esc(s)}</p>${tinfo[k] ? timerBtn(`${slug}-${k}`, tinfo[k].min, rec.title) : ''}</li>`).join('')}</ol>
            <h2 class="h2">Para guardar</h2><p><strong>Nevera:</strong> ${esc(rec.conservation.fridge || '')}</p>${rec.conservation.freezer ? `<p><strong>Congelador:</strong> ${esc(rec.conservation.freezer)}</p>` : ''}
            ${fz.n ? `<p class="fz">Con tu semana: congela ${fz.n} porciones para el ${ylist(fz.late)}.</p>` : ''}
            ${rec.notes ? `<p class="tip"><strong>Ojo:</strong> ${esc(rec.notes)}</p>` : ''}</section>
        </div>
      </article></main>`;
    const tg = $('#toggle-week'); if (tg) tg.addEventListener('click', () => { toggleRecipe(slug); renderReceta(); $('#toggle-week').focus(); });
    bindTimers();
  }

  /* ======================= EXPLORAR: donde viven las recetas ======================= */
  const FILTERS = [['all', 'Todas', null], ['proteina', 'Proteínas', ['protein']], ['carbs', 'Carbohidratos', ['grain']], ['vegetales', 'Vegetales', ['vegetable']], ['salsas', 'Salsas y aderezos', ['sauce', 'dressing']], ['dulce', 'Postres y bebidas', ['dessert', 'hydration']]];
  function renderExplorar() {
    const f = FILTERS.find(x => x[0] === qs('cat')) || FILTERS[0];
    const list = D.recipes.filter(r => !f[2] || f[2].includes(r.category));
    const week = cookList();
    app().innerHTML = topbar('explorar') + `<main id="main" class="explore">
      <div class="explore-head"><div><h1>Recetas</h1><p class="lead">Míralas sin planear. Cuando agregas una a tu semana, Naella la calcula para ${S.people} ${S.people === 1 ? 'comensal' : 'comensales'} y la suma a tu lista de mercado.</p></div>
        <a class="collection" href="planear.html?paso=2"><img src="${IMG}${PLANEADOR.cover}" alt=""><span><strong>Planeador ${PLANEADOR.name}</strong><span>${PLANEADOR.n} recetas en una semana sugerida por Dani. Úsalo como punto de partida.</span></span></a></div>
      <div class="filters" role="group" aria-label="Filtrar por componente">${FILTERS.map(x => `<a href="explorar.html${x[0] === 'all' ? '' : `?cat=${x[0]}`}" class="chip" ${x === f ? 'aria-current="true"' : ''}>${x[1]}</a>`).join('')}</div>
      <p class="count" role="status">${list.length} recetas, ${list.filter(r => week.some(e => e.slug === r.slug)).length} en tu semana</p>
      <ul class="grid">${list.map(r => { const e = week.find(x => x.slug === r.slug); return `<li class="rcard">
        <a class="rcard-a" href="receta.html?slug=${r.slug}&from=explorar">${photo(r.slug, '', '')}<span class="rcard-c">${RCAT[r.category]}</span><span class="rcard-t">${esc(C.es(r.title))}</span><span class="rcard-d">${esc(C.es(r.description))}</span></a>
        <div class="rcard-f">${e ? `<span class="inweek">${ico('check')}${e.kind === 'comida' ? `${e.meals} ${e.meals === 1 ? 'comida' : 'comidas'} de tu semana` : 'Acompaña tu semana'}</span><button type="button" class="linkish" data-toggle="${r.slug}">Quitar<span class="sr"> ${esc(r.title)}</span></button>`
          : `<button type="button" class="btn btn--sm" data-toggle="${r.slug}">${ico('plus')}Agregar a tu semana<span class="sr">: ${esc(r.title)}</span></button>`}</div></li>`; }).join('')}</ul>
    </main>`;
    $$('[data-toggle]').forEach(b => b.addEventListener('click', () => { const s = b.dataset.toggle; toggleRecipe(s); renderExplorar(); const n = $(`[data-toggle="${s}"]`); if (n) n.focus(); }));
  }

  const pages = { home: renderHome, comidas: renderComidas, planear: renderPlanear, mercado: renderMercado, preparar: renderPreparar, armar: renderArmar, receta: renderReceta, explorar: renderExplorar };
  (pages[document.body.dataset.page] || renderHome)();
})();
