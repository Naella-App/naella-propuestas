/* Naella flujos, 01: El ritual.
   Shared state, the week built from chosen recipes, header and the ritual band.
   Needs ../shared/data.js and ../shared/calc.js first. Every quantity on screen comes from
   NaellaCalc (S13): this file never multiplies an amount. */
(function(){
  const D = window.DATA, C = window.NaellaCalc;
  /* v3 (S18): a brand-new visitor starts with an empty week; older saved weeks (v2 seeded the example) are ignored */
  const KEY = 'naella-flujos-01-v3';
  /* S15: the whole week can be planned. data.js only has Monday to Friday, so the weekend borrows
     Monday's and Tuesday's meal pattern as Naella's starting proposal (off until she turns it on). */
  const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const DAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const TEMPLATE = i => D.config.days[i] || D.config.days[i - 5];
  const MEALS = ['Comida 1', 'Comida 2', 'Comida 3'];
  /* the components a meal is built from, in plate order; recipes come from the matching recipe component */
  const PARTS = [
    { cat: 'proteina', name: 'Proteína', comp: 'proteinas' },
    { cat: 'vegetales', name: 'Vegetal', comp: 'vegetales' },
    { cat: 'carbs', name: 'Base', comp: 'bases' },
    { cat: 'grasas', name: 'Grasa', comp: null },
    { cat: 'frutas', name: 'Fruta', comp: null }
  ];
  const daySlug = i => DAYS[i].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const R = Object.fromEntries(D.recipes.map(r => [r.slug, r]));
  const O = Object.fromEntries(D.options.map(o => [o.id, o]));
  const PHOTOS = new Set(['aderezo-de-cilantro-cremoso','aguita-fresca-de-jamaica','arroz-cilantro-y-limon','calabacitas-horneadas','carnitas-de-cerdo-express','ensalada-de-repollo','pan-de-churro','pollo-a-la-mexicana','salsa-de-pina','salsa-verde','tinga-de-pollo','tofu-fajita','tortillas-de-platano','tortitas-de-lentejas']);
  const IMG = '../shared/img/';

  const es = C.es;
  const esc = t => es(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const lower = t => t.charAt(0).toLowerCase() + t.slice(1);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const plural = (n, one, many) => `${n}\u00a0${n === 1 ? one : many}`;  /* number and noun never split */
  const approx = (n, u) => C.approx(n, u).replace(/ /g, '\u00a0');      /* every estimate: ≈ (S13) */
  const listJoin = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];

  /* ---------- recipes first (S10): components and collections ---------- */
  const COMPONENTS = [
    { key: 'proteinas', name: 'Proteínas', cats: ['protein'], meal: true, help: 'Una por comida. Si eliges varias, se turnan en la semana.' },
    { key: 'bases', name: 'Bases', cats: ['grain'], meal: true, help: 'Arroz, tortillas y lo que acompaña la proteína.' },
    { key: 'vegetales', name: 'Vegetales', cats: ['vegetable'], meal: true, help: 'Los que se cocinan en lote. Las ensaladas frescas van al momento.' },
    { key: 'salsas', name: 'Salsas y aderezos', cats: ['sauce', 'dressing'], meal: false, help: 'Una tanda acompaña toda la semana.' },
    { key: 'extras', name: 'Postre y bebida', cats: ['dessert', 'hydration'], meal: false, help: 'Una tanda para la semana.' }
  ];
  const compOf = slug => (COMPONENTS.find(c => c.cats.includes(R[slug]?.category)) || COMPONENTS[4]).key;
  const ORDER = D.recipes.map(r => r.slug);
  const COLLECTIONS = [{
    id: 'sabores-de-mexico', name: 'Sabores de México', cover: 'book-mexico-cover.jpg',
    slugs: C.portions(C.defaultPlan()).map(p => p.slug),
    all: ORDER.slice()
  }];
  const VEG = new Set(D.mise.filter(m => /^\(Vegetariana\)/.test(m.task)).flatMap(m => m.recipeIds || []));

  /* ---------- state ---------- */
  const marketId = name => 'i-' + name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  /* S18: the default week is empty: no recipes, nothing bought, nothing prepped */
  const SEED = () => ({ people: 2, days: DAYS.map((d, i) => i < 5), meals: MEALS.map(() => true), edits: {}, manual: [],
    picks: [], from: null, confirmed: false, shop: {}, mise: {}, tools: {}, steps: {}, last: null, example: false });
  /* the example week, only behind the quiet footer link */
  const EXAMPLE = () => {
    const s = { ...SEED(), picks: COLLECTIONS[0].slugs.slice(), from: COLLECTIONS[0].id, confirmed: true, example: true,
      last: { href: 'mercado.html#sec-2', text: 'Ibas en Vegetales, en la lista de mercado.' } };
    /* mid-week example: proteínas, grasas and cereales already in the bag */
    C.market(planOf(s)).forEach(sec => { if ([0, 1, 3].includes(secIndex(sec.section))) sec.items.forEach(i => { s.shop[marketId(i.name)] = true; }); });
    return s;
  };
  const secIndex = name => D.shopping.findIndex(x => x.section === name);
  let S;
  try { const raw = localStorage.getItem(KEY); S = raw ? { ...SEED(), ...JSON.parse(raw) } : SEED(); } catch (e) { S = SEED(); }
  /* states saved before S15 had 5 days and no per-meal edits */
  while (S.days.length < DAYS.length) S.days.push(false);
  if (!Array.isArray(S.meals) || S.meals.length !== MEALS.length) S.meals = MEALS.map(() => true);
  if (!S.edits || typeof S.edits !== 'object') S.edits = {};
  if (!Array.isArray(S.manual)) S.manual = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const isEmpty = () => !S.picks.length;
  const loadExample = () => { Object.keys(S).forEach(k => delete S[k]); Object.assign(S, EXAMPLE()); save(); location.href = 'index.html'; };
  const clearWeek = () => { Object.keys(S).forEach(k => delete S[k]); Object.assign(S, SEED()); save(); location.href = 'index.html'; };

  /* ---------- the week, built from the chosen recipes ----------
     The meal slots (3 comidas a day, which component each one carries, and what is served without a
     recipe: huevos, arepa, fruta, ensaladas) come from the starting week in data.js. Each recipe slot
     takes a chosen recipe of the same component: the starting recipe if it is still chosen, otherwise
     the chosen recipe with the fewest meals. A newly chosen recipe gets its fair share of slots.
     That is only Naella's proposal (S15): every meal she changes on semana.html is stored in S.edits
     under "<day index>|<meal label>" and replaces the proposal for that meal. The proposal is always
     computed over every planned meal, edited or not, so changing one meal never moves another one.
     Recipes she added from a meal (S.manual) go only where she put them. */
  function proposalOf(st){
    const manual = new Set(st.manual || []);
    const picks = new Set(st.picks.filter(s => !manual.has(s)));
    const days = DAYS.map((name, i) => ({ d: TEMPLATE(i), i, name })).filter(x => st.days[x.i]);
    const out = days.map(({ name, i }) => ({ day: name, i, meals: [] }));
    const slots = {};
    days.forEach(({ d }, di) => d.meals.forEach(m => {
      if (!st.meals[MEALS.indexOf(m.mealLabel)]) return;
      const o = O[m.optionId];
      if (!o || /-ninguno$/.test(o.id)) return;
      if (o.linkedRecipeSlug) {
        const ref = { recipeSlug: null, mealLabel: m.mealLabel, category: m.category };
        out[di].meals.push(ref);
        (slots[compOf(o.linkedRecipeSlug)] = slots[compOf(o.linkedRecipeSlug)] || []).push({ ref, base: o.linkedRecipeSlug });
      } else out[di].meals.push({ optionId: m.optionId, mealLabel: m.mealLabel, category: m.category });
    }));
    Object.entries(slots).forEach(([c, list]) => {
      const sel = ORDER.filter(s => picks.has(s) && compOf(s) === c);
      if (!sel.length) return;
      const count = Object.fromEntries(sel.map(s => [s, 0]));
      const least = () => sel.slice().sort((a, b) => count[a] - count[b])[0];
      const most = () => sel.slice().sort((a, b) => count[b] - count[a])[0];
      list.forEach(x => { if (count[x.base] != null) { x.ref.recipeSlug = x.base; count[x.base]++; } });
      const added = sel.filter(s => !count[s]);
      list.forEach(x => { if (!x.ref.recipeSlug) { const s = least(); x.ref.recipeSlug = s; count[s]++; } });
      if (added.length && list.length >= sel.length) {
        const target = Math.floor(list.length / sel.length);
        for (let g = 0; g < 60; g++) {
          const lo = added.slice().sort((a, b) => count[a] - count[b])[0]; if (count[lo] >= target) break;
          const hi = most(), x = list.slice().reverse().find(y => y.ref.recipeSlug === hi);
          x.ref.recipeSlug = lo; count[hi]--; count[lo]++;
        }
      }
    });
    out.forEach(d => { d.meals = d.meals.filter(m => m.optionId || m.recipeSlug); });
    return out;
  }
  function planOf(st){
    const picks = new Set(st.picks);
    const days = proposalOf(st).map(d => ({ day: d.day, i: d.i, meals: MEALS.filter((l, k) => st.meals[k]).flatMap(l => {
      const ed = st.edits[d.i + '|' + l];
      const list = ed ? ed.filter(e => !e.recipeSlug || picks.has(e.recipeSlug)) : d.meals.filter(m => m.mealLabel === l);
      return list.map(e => ({ ...e, mealLabel: l }));
    }) }));
    /* S18: with no recipes chosen nothing is planned yet, not even what is served without a recipe */
    if (!picks.size) days.forEach(d => { d.meals = []; });
    return { comensales: st.people, days, extras: ORDER.filter(s => picks.has(s) && !COMPONENTS.find(c => c.key === compOf(s)).meal) };
  }
  const plan = () => planOf(S);

  /* ---------- S15: per-day, per-meal choices ---------- */
  const isEdited = (i, l) => Object.prototype.hasOwnProperty.call(S.edits, i + '|' + l);
  const dayEdited = i => MEALS.some((l, k) => S.meals[k] && isEdited(i, l));
  const anyEdited = () => DAYS.some((d, i) => S.days[i] && dayEdited(i));
  /* the meals of one day as she sees them: [{label, edited, entries:[{category, recipeSlug|optionId}]}] */
  function dayPlan(i){
    const d = plan().days.find(x => x.i === i);
    return MEALS.map((l, k) => S.meals[k] ? { label: l, edited: isEdited(i, l), entries: d ? d.meals.filter(m => m.mealLabel === l).map(({ mealLabel, ...e }) => e) : [] } : null).filter(Boolean);
  }
  const entriesOf = (i, l) => (dayPlan(i).find(m => m.label === l) || { entries: [] }).entries;
  /* recipes she added from a meal leave her recipes when no meal uses them any more */
  function pruneManual(){
    const used = new Set(plan().days.flatMap(d => d.meals.map(m => m.recipeSlug).filter(Boolean)));
    const gone = S.manual.filter(s => !used.has(s));
    S.manual = S.manual.filter(s => used.has(s));
    S.picks = S.picks.filter(s => !gone.includes(s));
  }
  /* value: "r:<slug>" one of her recipes, "o:<optionId>" served without a recipe, "add:<slug>" another recipe, "" nothing */
  function setPart(i, l, cat, value){
    const list = entriesOf(i, l).filter(e => e.category !== cat);
    const [kind, id] = value.split(':');
    if (kind === 'add') {
      if (!S.picks.includes(id)) { S.picks = ORDER.filter(s => s === id || S.picks.includes(s)); S.manual.push(id); S.from = null; }
      list.push({ category: cat, recipeSlug: id });
    } else if (kind === 'r') list.push({ category: cat, recipeSlug: id });
    else if (kind === 'o') list.push({ category: cat, optionId: id });
    const rank = PARTS.map(p => p.cat);
    S.edits[i + '|' + l] = list.sort((a, b) => rank.indexOf(a.category) - rank.indexOf(b.category));
    pruneManual(); save();
  }
  function clearMeal(i, l){ S.edits[i + '|' + l] = []; pruneManual(); save(); }
  function resetMeal(i, l){ delete S.edits[i + '|' + l]; pruneManual(); save(); }
  function resetDay(i){ MEALS.forEach(l => delete S.edits[i + '|' + l]); pruneManual(); save(); }
  function resetWeek(){ S.edits = {}; pruneManual(); save(); }
  /* copy every planned meal of one day onto other days; a day that was off is turned on */
  function copyDay(from, targets){
    const src = dayPlan(from);
    targets.forEach(t => { S.days[t] = true; src.forEach(m => { S.edits[t + '|' + m.label] = m.entries.map(e => ({ ...e })); }); });
    save();
  }
  function toggleDay(i){ if (S.days[i] && S.days.filter(Boolean).length === 1) return false; S.days[i] = !S.days[i]; pruneManual(); save(); return true; }
  function toggleMeal(k){ if (S.meals[k] && S.meals.filter(Boolean).length === 1) return false; S.meals[k] = !S.meals[k]; pruneManual(); save(); return true; }
  /* what can go in one component of a meal */
  function choicesFor(cat){
    const part = PARTS.find(p => p.cat === cat);
    const recs = part.comp ? ORDER.filter(s => compOf(s) === part.comp) : [];
    return {
      mine: recs.filter(s => S.picks.includes(s)),
      more: recs.filter(s => !S.picks.includes(s)),
      plain: D.options.filter(o => o.category === cat && !o.linkedRecipeSlug && !/-ninguno$/.test(o.id))
    };
  }
  const entryName = e => e.recipeSlug ? es(R[e.recipeSlug].title) : es(O[e.optionId].name);

  /* ---------- everything below reads NaellaCalc ---------- */
  const SECTION_LABEL = ['Proteínas', 'Grasas', 'Vegetales', 'Cereales y almidones', 'Frutas', 'Condimentos y empacados'];
  function market(){
    return C.market(plan()).map(sec => {
      const si = secIndex(sec.section);
      const s = { id: 'sec-' + si, label: SECTION_LABEL[si] || sec.section, items: [] };
      s.items = sec.items.map(i => ({ ...i, id: marketId(i.name), section: s }));
      return s;
    });
  }
  const marketItems = () => market().flatMap(s => s.items);
  const portions = () => C.portions(plan());
  const cooked = () => portions().filter(p => p.kind === 'comida');
  const mealsCount = () => plan().days.reduce((n, d) => n + new Set(d.meals.map(m => m.mealLabel)).size, 0);
  const batchLine = p => p.kind === 'comida' ? `${plural(p.meals, 'comida', 'comidas')}, ${plural(p.portions, 'porción', 'porciones')}` : `Para la semana, ${plural(p.portions, 'porción', 'porciones')}`;

  /* utensils, derived from what each recipe's steps, notes and storage actually say (not quantities) */
  const TOOLS = [
    ['presion', 'Olla a presión', /presi[oó]n|pitadora|pitar/i],
    ['olla', 'Olla grande con tapa', /\bolla\b/i],
    ['sarten', 'Sartén', /sart[eé]n/i],
    ['horno', 'Horno y bandeja', /horno|bandeja/i],
    ['procesador', 'Procesador o licuadora', /procesador|licua/i],
    ['tazon', 'Tazón grande', /\bbowl\b|taz[oó]n/i],
    ['colador', 'Colador', /colador|cuela/i],
    ['molde', 'Molde para hornear', /molde/i],
    ['espatula', 'Espátula', /esp[aá]tula/i],
    ['tenedores', 'Dos tenedores para desmechar', /desmecha/i],
    ['ziploc', 'Bolsas para congelar', /ziploc/i],
    ['tabla', 'Tabla y cuchillo', /pic|part|cubos|rodaja|ralla|corta/i],
    ['frascos', 'Frascos o botellas de vidrio', /frasco|tarro|botella/i]
  ];
  const textOf = slug => { const r = R[slug]; if (!r) return ''; return [r.steps.map(s => s.instruction).join(' '), r.notes || ''].join(' '); };

  /* "Por qué ahora" (borrowed from 04): one plain sentence per preparation, from the recipe's own times. */
  const TIME = /(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|a|y)\s*(\d+(?:[.,]\d+)?))?\s*(minutos|min\b|horas?)/i;
  function profile(slug){
    const r = R[slug], p = { pressure: 0, oven: 0, stove: 0, rest: 0, freezer: false, night: null };
    if (!r) return p;
    r.steps.forEach(s => {
      const t = s.instruction, low = t.toLowerCase(), m = TIME.exec(t);
      if (/congel/.test(low)) p.freezer = true;
      if (/marinar/.test(low) && /noche/.test(low)) { p.night = { step: s.step, text: es(t) }; return; }
      if (!m) return;
      let lo = parseFloat(m[1].replace(',', '.')), hi = m[2] ? parseFloat(m[2].replace(',', '.')) : lo;
      if (/^h/i.test(m[3])) { lo *= 60; hi *= 60; }
      const mid = (lo + hi) / 2;
      if (/presi|pitar/.test(low)) p.pressure += mid;
      else if (/horne|horno|airfryer/.test(low) && !/precalienta/.test(low)) p.oven += mid;
      else if (/repos|infund|nevera|marina|prensa/.test(low)) p.rest += mid;
      else if (mid >= 5) p.stove += mid;
    });
    return p;
  }
  const dur = m => m >= 60 ? approx(Math.round(m / 30) / 2, 'h') : approx(Math.round(m / 5) * 5);
  function whyNow(entry, list){
    if (entry.base) return 'Va antes que todo: con ajo, limón y condimentos a la mano, cada receta sale más rápido.';
    const p = profile(entry.recipeSlug);
    const before = list.slice(0, list.indexOf(entry)).filter(e => e.recipeSlug).map(e => profile(e.recipeSlug));
    if (p.pressure) return `Va de primeras: pasa ${dur(p.pressure)} en la olla a presión y, mientras pita, avanzas con lo demás.`;
    if (p.stove >= 45) return `Empieza temprano: son ${dur(p.stove)} en el fogón, y casi todo ese tiempo se cocina sola.`;
    if (p.freezer && !p.stove && !p.oven) return 'No necesita fuego: se marina y va directo al congelador. Es lo más rápido de la sesión.';
    if (p.oven) return before.some(b => b.oven) ? `El horno ya está caliente: aprovéchalo, son ${dur(p.oven)} más.` : `Prende el horno al empezar: se calienta mientras cortas. Después son ${dur(p.oven)} de horno.`;
    if (p.rest && !p.stove) return `Necesita ${dur(p.rest)} de reposo: hazla ahora y estará lista cuando termines lo demás.`;
    if (!p.stove) return 'Se hace en minutos y sin fuego. Va ahora, cuando lo demás ya está andando.';
    return `Son ${dur(p.stove + p.rest)} entre fogón y reposo. Mientras tanto, sigue con lo siguiente.`;
  }
  /* the night-before reminder: recipes in the plan that say to marinate overnight */
  function nights(){
    return cooked().map(p => ({ p, prof: profile(p.slug) })).filter(x => x.prof.night).map(({ p, prof }) => {
      const main = C.recipe(p.slug, plan()).ingredients.find(i => i.perPortion) || C.recipe(p.slug, plan()).ingredients[0];
      const name = lower(main.marketName || main.name);
      return { slug: p.slug, title: p.title, step: prof.night.step, what: `${/a$/.test(name.split(' ')[0]) ? 'la' : 'el'} ${name}`, amount: main.amount };
    });
  }

  function mise(){
    if (isEmpty()) return [];
    const list = C.mise(plan());
    return list.map(m => ({ ...m, id: 'm' + m.order,
      tools: m.recipeSlug ? TOOLS.filter(([, , re]) => re.test(textOf(m.recipeSlug))).map(([id, name]) => ({ id, name })) : [],
      why: whyNow(m, list) }));
  }
  const allTools = list => TOOLS.filter(([id]) => list.some(m => m.tools.some(t => t.id === id))).map(([id, name]) => ({ id, name, uses: list.filter(m => m.tools.some(t => t.id === id)).length }));

  /* plates for armar: one per comida, components named from the plan */
  function plates(dayName){
    const d = plan().days.find(x => x.day === dayName); if (!d) return [];
    const by = {};
    d.meals.forEach(m => { (by[m.mealLabel] = by[m.mealLabel] || []).push(m); });
    const rank = ['proteina', 'vegetales', 'carbs', 'grasas', 'frutas'];
    return Object.entries(by).map(([label, meals]) => ({ label, items: meals.slice().sort((a, b) => rank.indexOf(a.category) - rank.indexOf(b.category)).map(m => m.recipeSlug
      ? { slug: m.recipeSlug, name: es(R[m.recipeSlug].title), fridge: true }
      : { name: es(O[m.optionId].name), fridge: false }) }));
  }

  /* ---------- progress per stage ---------- */
  const shopTotal = () => marketItems().length;
  const shopDone = () => marketItems().filter(i => S.shop[i.id]).length;
  const miseTotal = () => mise().length;
  const miseDone = () => mise().filter(m => S.mise[m.id]).length;
  const stageIndex = () => !S.confirmed || isEmpty() ? 0 : shopDone() < shopTotal() ? 1 : miseDone() < miseTotal() ? 2 : 3;

  const ICONS = {
    planear: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
    comprar: '<path d="M5 8.5h14l-1.1 10.6a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
    preparar: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 20.5h6M14.5 3.5l-2.5 8"/>',
    armar: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    next: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const icon = (k, cls = 'stage-icon') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

  /* each stage reads as one plain sentence (critic P2: no big number with a small label) */
  const STAGES = [
    { key: 'planear', name: 'Planear', href: 'plan.html', when: 'el viernes',
      line: () => isEmpty() ? 'Elige las recetas de tu semana' : S.confirmed ? `${plural(S.picks.length, 'receta', 'recetas')} para ${plural(S.people, 'comensal', 'comensales')}` : `Llevas ${plural(S.picks.length, 'receta', 'recetas')}, falta confirmar`,
      short: () => isEmpty() ? 'Elegir recetas' : S.confirmed ? plural(S.picks.length, 'receta', 'recetas') : `${plural(S.picks.length, 'receta', 'recetas')}, sin confirmar` },
    { key: 'comprar', name: 'Comprar', href: 'mercado.html', when: 'el sábado',
      line: () => { if (isEmpty()) return 'Tu lista de mercado sale sola de tus recetas'; const t = shopTotal(), d = shopDone(); return d === t ? `${t} cosas en la bolsa` : d ? `Te faltan ${t - d} de ${t} cosas` : `${t} cosas, ya calculadas`; },
      short: () => { if (isEmpty()) return 'Sale de tus recetas'; const t = shopTotal(), d = shopDone(); return d === t ? `${t} en la bolsa` : `Faltan ${t - d} de ${t}`; } },
    { key: 'preparar', name: 'Preparar', href: 'preparar.html', when: 'el domingo',
      line: () => { if (isEmpty()) return 'Cocinas todo en una sola sesión, en el orden que te damos'; const t = miseTotal(), d = miseDone(); return d === t ? `${t} preparaciones en la nevera` : d ? `Van ${d} de ${t} preparaciones` : `${t} preparaciones en orden`; },
      short: () => { if (isEmpty()) return 'En una sola sesión'; const t = miseTotal(), d = miseDone(); return d && d < t ? `Van ${d} de ${t}` : `${t} preparaciones`; } },
    { key: 'armar', name: 'Armar', href: 'armar.html',
      get when(){ return S.days.every((on, i) => on === (i < 5)) ? 'de lunes a viernes' : 'en los días que planeaste'; },
      line: () => isEmpty() ? `Cada día sacas, calientas y sirves: ${approx(10)} por plato` : `${mealsCount()} platos, ${approx(10)} cada uno`,
      short: () => isEmpty() ? `${approx(10)} por plato` : `${mealsCount()} platos` }
  ];
  const stateOf = i => { const c = stageIndex(); return i < c ? 'done' : i === c ? 'now' : 'later'; };
  const statusText = i => { const s = stateOf(i); return s === 'done' ? 'Listo' : s === 'now' ? 'Vas aquí' : 'Después, ' + STAGES[i].when; };

  /* ---------- header + slim band ---------- */
  const picksLabel = () => S.picks.length ? plural(S.picks.length, 'receta', 'recetas') : 'sin recetas todavía';
  function header(current){
    return `<a class="skip" href="#main">Saltar al contenido</a>
    <header class="top">
      <a class="brand" href="index.html" aria-label="naella, inicio"><img src="${IMG}naella-iso.png" alt=""><span>naella</span></a>
      <p class="top-plan">Tu semana: <a href="plan.html" data-picks>${picksLabel()}</a> para <a href="plan.html#comensales"><span data-people>${plural(S.people, 'comensal', 'comensales')}</span></a></p>
      <nav class="top-links" aria-label="Principal">
        <a href="index.html" ${current === 'inicio' ? 'aria-current="page"' : ''}>Tu semana</a>
        <a href="semana.html" ${current === 'semana' ? 'aria-current="page"' : ''}>Día por día</a>
        <a href="explorar.html" ${current === 'explorar' ? 'aria-current="page"' : ''}>Recetas</a>
      </nav>
    </header>`;
  }
  function slimBand(focus){
    return `<div class="ritual-slim-wrap"><nav aria-label="El ritual de tu semana"><ol class="ritual-slim">${STAGES.map((st, i) => {
      const s = stateOf(i), f = st.key === focus;
      return `<li class="is-${s}${f ? ' is-focus' : ''}" data-stage="${st.key}">
        <a href="${st.href}" ${f ? 'aria-current="page"' : ''}>
          ${s === 'done' ? icon('check') : icon(st.key)}
          <span class="seg-text"><span class="stage-name">${st.name}</span><span class="seg-result">${f ? statusText(i) + '. ' + (isEmpty() && s !== 'now' ? st.short() : st.line()) : (s === 'now' ? 'Vas aquí: ' + lower(st.short()) : st.short())}</span></span>
        </a></li>`;
    }).join('')}</ol></nav></div>`;
  }
  function mount(opts){
    const { page, focus } = opts;
    document.body.insertAdjacentHTML('afterbegin', header(page) + (opts.band === false ? '' : slimBand(focus)));
    /* S18/S19: the example week is one quiet link at the very bottom, never the default */
    document.body.insertAdjacentHTML('beforeend', `<footer class="foot" id="foot"></footer>`);
    const foot = document.getElementById('foot');
    foot.addEventListener('click', e => {
      if (e.target.closest('[data-example]')) loadExample();
      if (e.target.closest('[data-clear-week]') && (S.example || confirm('¿Vaciar tu semana? Se quitan tus recetas y lo que marcaste.'))) clearWeek();
    });
    renderFoot();
    N.focus = focus;
  }
  function renderFoot(){
    const foot = document.getElementById('foot'); if (!foot) return;
    foot.innerHTML = S.example
      ? `<span>Estás viendo una semana de ejemplo.</span><button type="button" data-clear-week>Vaciar la semana</button>`
      : (S.picks.length ? `<button type="button" data-clear-week>Vaciar la semana</button>` : '') + `<button type="button" data-example>Ver con una semana de ejemplo</button>`;
  }
  /* S18: an inner page with no recipes yet. Same voice as the band: what is missing, what will be here, one way forward. */
  const EMPTY = {
    comprar: { lede: 'Todavía no hay nada que comprar.',
      h: 'Tu lista de mercado sale sola de las recetas que elijas.',
      p: () => `Naella suma los ingredientes de todas tus recetas, los ordena por sección y los calcula para tus ${plural(S.people, 'comensal', 'comensales')}. Tú solo marcas lo que echas a la bolsa.`,
      see: ['Cada ingrediente una sola vez, con la cantidad total de la semana', 'Por sección: proteínas, vegetales, cereales, frutas y lo empacado', 'Para qué receta es cada cosa, si lo quieres saber'] },
    preparar: { lede: 'Todavía no hay nada que preparar.',
      h: 'El orden de preparación sale de las recetas que elijas.',
      p: () => 'Cocinas todo en una sola sesión, el domingo. Lo que más se demora va primero, y mientras la olla trabaja tú avanzas con lo siguiente.',
      see: ['Cada preparación en orden, con el porqué de su turno', 'Los utensilios que sacas antes de empezar', 'Qué dejar marinando la noche antes'] },
    armar: { lede: 'Todavía no hay platos que armar.',
      h: 'Cuando elijas recetas, aquí ves qué va en cada comida.',
      p: () => `Día por día, cada plato ya decidido. Sacas de la nevera, calientas lo que va caliente y sirves: ${approx(10)} por plato.`,
      see: ['Las comidas de cada día, una al lado de la otra', 'Qué sale de la nevera y qué se hace al momento', 'Las salsas que acompañan cualquier plato'] },
    planear: { lede: 'Todavía no hay comidas que repartir.',
      h: 'Primero elige tus recetas. Naella te sugiere qué va cada día.',
      p: () => 'Después lo cambias como quieras: una comida, un día entero o copiar un día a otros. La lista de mercado y la preparación se recalculan solas.',
      see: ['Los días de tu semana, cada uno con su resumen', 'Qué va en cada comida, por proteína, vegetal y base', 'Qué cambia en el mercado con cada cambio que hagas'] }
  };
  function showEmpty(key){
    const e = EMPTY[key], main = document.getElementById('main'), head = main.querySelector('.page-head');
    [...main.children].forEach(c => { if (c !== head) c.hidden = true; });
    const lede = head.querySelector('.lede'); if (lede) lede.textContent = e.lede;
    head.querySelectorAll('.page-head > :not(:first-child)').forEach(c => { c.hidden = true; });
    head.insertAdjacentHTML('afterend', `<section class="empty-stage" aria-labelledby="empty-h">
      <div class="empty-main">
        ${icon(key, 'empty-icon')}
        <h2 id="empty-h">${e.h}</h2>
        <p>${e.p()}</p>
        <div class="empty-actions"><a class="btn btn-primary btn-big" href="plan.html">Elegir recetas</a><a class="btn btn-quiet" href="explorar.html">Ver todas las recetas</a></div>
      </div>
      <div class="empty-see"><h3>Lo que vas a ver aquí</h3><ul>${e.see.map(t => `<li>${t}</li>`).join('')}</ul></div>
    </section>`);
  }
  function refreshBand(){
    const wrap = document.querySelector('.ritual-slim-wrap');
    document.querySelectorAll('[data-people]').forEach(e => e.textContent = plural(S.people, 'comensal', 'comensales'));
    document.querySelectorAll('[data-picks]').forEach(e => e.textContent = picksLabel());
    renderFoot();
    if (!wrap) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = slimBand(N.focus);
    const oldLis = wrap.querySelectorAll('li'), newLis = tmp.querySelectorAll('li');
    oldLis.forEach((li, i) => { li.className = newLis[i].className; li.innerHTML = newLis[i].innerHTML; });
  }
  function visit(href, text){ S.last = { href, text }; save(); }
  function togglePick(slug, on){
    const has = S.picks.includes(slug);
    if (on === undefined) on = !has;
    if (on && !has) S.picks = ORDER.filter(s => s === slug || S.picks.includes(s));
    if (!on && has) S.picks = S.picks.filter(s => s !== slug);
    /* chosen in Planear, the recipe joins Naella's proposal for the week */
    S.manual = S.manual.filter(s => s !== slug);
    S.from = null; save();
  }
  function useCollection(id){ const c = COLLECTIONS.find(x => x.id === id); if (!c) return; S.picks = c.slugs.slice(); S.manual = []; S.from = id; save(); }

  const photo = (slug, cls = '', alt) => PHOTOS.has(slug) ? `<img class="${cls}" src="${IMG}${slug}.jpg" alt="${esc(alt ?? R[slug]?.title ?? '')}" loading="lazy">` : '';

  window.N = { D, C, S, R, O, isEmpty, showEmpty, picksLabel, DAYS, DAY_SHORT, MEALS, PARTS, daySlug, IMG,
    isEdited, dayEdited, anyEdited, dayPlan, setPart, clearMeal, resetMeal, resetDay, resetWeek, copyDay, toggleDay, toggleMeal, choicesFor, entryName, PHOTOS, COMPONENTS, COLLECTIONS, ORDER, VEG, STAGES,
    es, esc, lower, cap, plural, approx, listJoin, save, plan, market, marketItems, portions, cooked, mealsCount, batchLine,
    mise, allTools, nights, plates, compOf, shopTotal, shopDone, miseTotal, miseDone, stageIndex, stateOf, statusText,
    icon, mount, refreshBand, visit, photo, togglePick, useCollection, focus: null };
})();
