/* Naella · propuesta 2 · La revista
   El catálogo de recetas es la casa. Cada receta que eliges le dobla la esquina a su foto
   y entra a "tu semana"; la app reparte las comidas y NaellaCalc calcula todo lo demás.
   Estado: localStorage "naella-flujos-02-v2" (v2: arranca con la semana vacía, S18). Cantidades: solo NaellaCalc (S13). */
(function () {
  'use strict';
  var C = window.NaellaCalc, D = window.DATA;
  var KEY = 'naella-flujos-02-v2';
  var R = {};
  D.recipes.forEach(function (r) { R[r.slug] = r; });

  var DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  var DAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  /* Componentes del plato (la forma en que Dani enseña a combinar) */
  var COMP = [
    { id: 'proteinas', name: 'Proteínas', one: 'proteína', few: 'proteínas', cats: ['protein'], meal: true,
      intro: 'Es lo que más trabajo tiene, por eso se cocina en lote. Con 2 o 3 proteínas cubres la semana: cada una alcanza para varias comidas.' },
    { id: 'bases', name: 'Bases', one: 'base', few: 'bases', cats: ['grain'], meal: true,
      intro: 'El carbohidrato del plato. Una sola base puede acompañar toda la semana; con dos no te aburres.' },
    { id: 'vegetales', name: 'Vegetales', one: 'vegetal', few: 'vegetales', cats: ['vegetable'], meal: true,
      intro: 'Duran de 5 a 7 días en la nevera, así que llegan hasta el viernes.' },
    { id: 'salsas', name: 'Salsas', one: 'salsa', few: 'salsas', cats: ['sauce', 'dressing'], meal: false,
      intro: 'Una tanda dura 15 días en la nevera y le cambia la cara al mismo plato.' },
    { id: 'extras', name: 'Extras', one: 'extra', few: 'extras', cats: ['dessert', 'hydration'], meal: false,
      intro: 'Postre y bebida para tener listos toda la semana.' }
  ];
  function compOf(slug) { var c = R[slug] && R[slug].category; return COMP.filter(function (x) { return x.cats.indexOf(c) !== -1; })[0] || COMP[4]; }
  /* Orden en el recetario: abre la proteína que más se combina en el planeador (carnitas: 4 platos) */
  var LEAD_FIRST = ['carnitas-de-cerdo-express'];
  function recipesOf(comp) {
    return D.recipes.filter(function (r) { return comp.cats.indexOf(r.category) !== -1; })
      .sort(function (a, b) { return (LEAD_FIRST.indexOf(b.slug) !== -1) - (LEAD_FIRST.indexOf(a.slug) !== -1); });
  }

  /* Estimaciones (no vienen en data.js; se muestran siempre con ≈). Minutos con las manos por receta. */
  var PREP = { 'tinga-de-pollo': 40, 'carnitas-de-cerdo-express': 25, 'pollo-a-la-mexicana': 20, 'tortitas-de-lentejas': 40,
    'tofu-fajita': 20, 'arroz-cilantro-y-limon': 20, 'tortillas-de-platano': 35, 'calabacitas-horneadas': 15,
    'ensalada-de-repollo': 20, 'salsa-verde': 15, 'salsa-de-pina': 15, 'aderezo-de-cilantro-cremoso': 10,
    'pan-de-churro': 20, 'aguita-fresca-de-jamaica': 10 };
  var PREP_BASE = 10;
  var ARMAR_MIN = 10, ARMAR_MIN_CRUDO = 25;

  /* Por qué va en ese orden y con qué se hace: leído de los pasos de cada receta */
  var WHY = {
    base: 'Casi todas las recetas usan ajo, limón y aceite. Tenerlos listos desde el principio evita parar a picar en cada preparación.',
    'carnitas-de-cerdo-express': 'Va primero porque, después de sellarla, pasa 50 a 60 minutos en la olla a presión y trabaja sola mientras haces lo demás. Si puedes, márinala la noche anterior.',
    'tinga-de-pollo': 'El pollo se cocina 1 a 2 horas en agua: ponlo temprano. Ese fondo te sirve para el arroz y la salsa verde.',
    'pollo-a-la-mexicana': 'Hoy no se cocina: se marina y va crudo al congelador. Lo cocinas el día que toca, así no se seca en la nevera.',
    'calabacitas-horneadas': 'Usa el horno a 180 °C (15 a 20 minutos) mientras las ollas trabajan. Debe enfriarse del todo antes de guardarlo.',
    'ensalada-de-repollo': 'Necesita reposar al menos 20 minutos para que se integren los sabores: hazla temprano y sigue con otra cosa.',
    'tortillas-de-platano': 'El plátano hierve 10 minutos y se enfría antes de procesarlo: ponlo a cocinar y adelanta otra preparación mientras tanto.',
    'arroz-cilantro-y-limon': 'Reposa 10 minutos tapado y se enfría antes del limón y el cilantro. Si hiciste tinga, usa ese fondo.',
    'salsa-verde': 'Los vegetales se hornean 25 a 40 minutos a 200 °C: aprovecha que el horno ya está caliente.',
    'salsa-de-pina': 'Se cocina sola, tapada, 15 a 20 minutos. Después debe enfriarse muy bien antes de cerrar el frasco.',
    'aderezo-de-cilantro-cremoso': 'Va al final porque no necesita fuego: procesas y mezclas en pocos minutos.',
    'pan-de-churro': 'Ocupa el horno 40 a 45 minutos: mételo cuando ya salieron los vegetales y la salsa.',
    'aguita-fresca-de-jamaica': 'La infusión reposa de 20 minutos a 1 hora y se envasa fría: déjala para cerrar el día.',
    'tortitas-de-lentejas': 'La mezcla reposa 10 a 15 minutos en la nevera antes de formarlas: procésala y adelanta otra cosa.',
    'tofu-fajita': 'Se prensa 10 minutos y se marina al menos 30: empieza temprano y dóralo al final.'
  };
  var TOOLS = {
    base: ['Tabla de picar', 'Cuchillo'],
    'carnitas-de-cerdo-express': ['Olla a presión', 'Colador', 'Dos tenedores'],
    'tinga-de-pollo': ['Olla grande', 'Olla mediana', 'Procesador (opcional)'],
    'pollo-a-la-mexicana': ['Mazo de cocina', 'Bolsas ziploc', 'Tarro de vidrio o bowl'],
    'calabacitas-horneadas': ['Horno', 'Bandeja con papel antiadherente', 'Bowl'],
    'ensalada-de-repollo': ['Bowl grande'],
    'tortillas-de-platano': ['Olla', 'Procesador o pisa papas', 'Taza medidora de ¼', 'Bolsas plásticas', 'Prensa o rodillo', 'Sartén'],
    'arroz-cilantro-y-limon': ['Olla con tapa', 'Tenedor'],
    'salsa-verde': ['Horno', 'Bandeja', 'Licuadora'],
    'salsa-de-pina': ['Sartén', 'Olla con tapa', 'Frasco de vidrio'],
    'aderezo-de-cilantro-cremoso': ['Procesador o licuadora', 'Espátula', 'Frasco'],
    'pan-de-churro': ['Horno', 'Dos bowls', 'Molde'],
    'aguita-fresca-de-jamaica': ['Olla', 'Colador', 'Dos botellas de 1 litro'],
    'tortitas-de-lentejas': ['Procesador', 'Sartén', 'Taza medidora de ¼', 'Espátula'],
    'tofu-fajita': ['Toallas absorbentes', 'Bowl o frasco', 'Sartén, horno o airfryer']
  };

  /* Colecciones: puntos de partida que llenan tu semana. Nunca son el marco. */
  var COLLECTIONS = [
    { id: 'mexico', name: 'Sabores de México', kind: 'Planeador',
      text: 'El planeador de Dani: sus 12 preparaciones en lote, inspiradas en los sabores tradicionales de México.',
      cover: 'book-mexico-cover',
      picks: ['carnitas-de-cerdo-express', 'tinga-de-pollo', 'pollo-a-la-mexicana', 'arroz-cilantro-y-limon', 'tortillas-de-platano',
        'calabacitas-horneadas', 'ensalada-de-repollo', 'salsa-verde', 'salsa-de-pina', 'aderezo-de-cilantro-cremoso', 'pan-de-churro', 'aguita-fresca-de-jamaica'] },
    { id: 'vegetariana', name: 'Semana vegetariana', kind: 'Colección',
      text: 'Las dos proteínas vegetarianas del recetario, con bases, vegetales y salsas sin carne.',
      cover: 'tortitas-de-lentejas',
      picks: ['tortitas-de-lentejas', 'tofu-fajita', 'tortillas-de-platano', 'calabacitas-horneadas', 'ensalada-de-repollo', 'salsa-de-pina', 'aderezo-de-cilantro-cremoso'] }
  ];

  /* Ideas para combinar: los platos del planeador que juntan 2 o más recetas */
  var COMBOS = (function () {
    var seen = {}, out = [];
    D.config.days.forEach(function (d) {
      var by = {};
      d.meals.forEach(function (m) {
        var o = D.options.filter(function (x) { return x.id === m.optionId; })[0];
        if (o && o.linkedRecipeSlug) (by[m.mealLabel] = by[m.mealLabel] || []).push(o.linkedRecipeSlug);
      });
      Object.keys(by).forEach(function (k) {
        var s = by[k].slice().sort(function (a, b) { return COMP.indexOf(compOf(a)) - COMP.indexOf(compOf(b)); });
        if (s.length < 2 || compOf(s[0]).id !== 'proteinas') return;
        var id = s.join('+');
        if (!seen[id]) { seen[id] = true; out.push(s); }
      });
    });
    return out.sort(function (a, b) { return b.length - a.length; });
  })();
  function combosFor(slug) {
    var with_ = {};
    COMBOS.forEach(function (c) {
      if (c.indexOf(slug) === -1) return;
      c.forEach(function (s) { if (s !== slug) with_[s] = (with_[s] || 0) + 1; });
    });
    return Object.keys(with_).sort(function (a, b) { return with_[b] - with_[a]; });
  }

  /* ---------------- estado ---------------- */
  /* grid: null = la propuesta de Naella (reparto automático); objeto = el reparto que ella armó, por día y comida:
     { <díaÍndice>: [ {proteinas, bases, vegetales}, … ] }. Una comida con los tres en null está libre (no se planea). */
  /* S18: la semana arranca vacía. La semana de ejemplo solo se carga desde el enlace discreto del pie del recetario. */
  var SEED = { v: 2, picks: [],
    grid: null, comensales: 2, days: [0, 1, 2, 3, 4], perDay: 2, bag: {}, done: {}, tools: {}, armarDay: 0, hideBag: false };
  var EXAMPLE = ['tinga-de-pollo', 'carnitas-de-cerdo-express', 'arroz-cilantro-y-limon', 'tortillas-de-platano', 'calabacitas-horneadas', 'salsa-verde'];
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var S = clone(SEED);
  try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw); if (p && p.v === 2) S = Object.assign(clone(SEED), p); } } catch (e) { /* sin storage */ }
  S.picks = S.picks.filter(function (s) { return R[s]; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin storage */ } }

  /* ---------------- semana: reparto por día y plan para NaellaCalc ---------------- */
  var MEAL_COMPS = COMP.filter(function (c) { return c.meal; });
  function compById(id) { return COMP.filter(function (c) { return c.id === id; })[0]; }
  function emptyMeal() { return { proteinas: null, bases: null, vegetales: null }; }
  function isFree(cell) { return MEAL_COMPS.every(function (c) { return !cell[c.id]; }); }
  function sortedDays() { return S.days.slice().sort(function (a, b) { return a - b; }); }
  function picksIn(comp) { return S.picks.filter(function (s) { return compOf(s).id === comp.id; }); }
  function counts(comp, N) {
    var ps = picksIn(comp);
    if (!ps.length) return {};
    var base = Math.floor(N / ps.length), rem = N % ps.length, out = {};
    ps.forEach(function (s, i) { out[s] = base + (i < rem ? 1 : 0); });
    return out;
  }
  function sequence(cnt, order) {
    var left = Object.assign({}, cnt), seq = [], prev = null;
    var total = order.reduce(function (a, s) { return a + left[s]; }, 0);
    for (var i = 0; i < total; i++) {
      var c = order.filter(function (s) { return left[s] > 0; })
        .sort(function (a, b) { return left[b] - left[a] || order.indexOf(a) - order.indexOf(b); });
      var pick = c.filter(function (s) { return s !== prev; })[0] || c[0];
      seq.push(pick); left[pick]--; prev = pick;
    }
    return seq;
  }
  /* La propuesta de Naella: reparte cada componente por turnos entre los días y comidas que planeas */
  function proposal() {
    var days = sortedDays(), N = days.length * S.perDay, g = {};
    days.forEach(function (di) { g[di] = []; for (var m = 0; m < S.perDay; m++) g[di].push(emptyMeal()); });
    MEAL_COMPS.forEach(function (c) {
      var seq = sequence(counts(c, N), picksIn(c));
      if (c.id !== 'proteinas' && S.perDay > 1) { // en días alternos se cruzan las parejas: no siempre tinga con arroz
        for (var i0 = 0; i0 < seq.length; i0 += S.perDay) { if ((i0 / S.perDay) % 2) { var chunk = seq.slice(i0, i0 + S.perDay).reverse(); seq.splice.apply(seq, [i0, chunk.length].concat(chunk)); } }
      }
      seq.forEach(function (s, i) { g[days[Math.floor(i / S.perDay)]][i % S.perDay][c.id] = s; });
    });
    return g;
  }
  /* Lo que queda en cada comida: solo recetas que siguen en tu semana y del componente correcto */
  function clean(cell) {
    var o = emptyMeal();
    MEAL_COMPS.forEach(function (c) { var s = cell && cell[c.id]; o[c.id] = s && R[s] && S.picks.indexOf(s) !== -1 && compOf(s).id === c.id ? s : null; });
    return o;
  }
  /* El reparto real: el suyo si ya cambió algo; los huecos (un día o una comida nuevos) se llenan con la propuesta */
  function grid() {
    var prop = proposal();
    if (!S.grid) return prop;
    var g = {};
    sortedDays().forEach(function (di) {
      var src = S.grid[di] || [];
      g[di] = [];
      for (var m = 0; m < S.perDay; m++) g[di].push(src[m] ? clean(src[m]) : clone(prop[di][m]));
    });
    return g;
  }
  /* Antes del primer cambio, la propuesta pasa a ser su reparto */
  function own() {
    var g = grid();
    if (!S.grid) S.grid = {};
    Object.keys(g).forEach(function (di) {
      S.grid[di] = S.grid[di] || [];
      g[di].forEach(function (cell, m) { S.grid[di][m] = clone(cell); });
    });
  }
  function week() {
    var g = grid(), P = [], byComp = {};
    MEAL_COMPS.forEach(function (c) { byComp[c.id] = {}; });
    sortedDays().forEach(function (di) {
      g[di].forEach(function (cell, m) {
        var p = { dayIndex: di, day: DAYS[di], meal: m, mealLabel: 'Comida ' + (m + 1), items: {} };
        MEAL_COMPS.forEach(function (c) { var s = cell[c.id]; if (s) { p.items[c.id] = s; byComp[c.id][s] = (byComp[c.id][s] || 0) + 1; } });
        P.push(p);
      });
    });
    var days = [];
    P.forEach(function (pl) {
      var keys = Object.keys(pl.items);
      if (!keys.length) return;
      var d = days.filter(function (x) { return x.day === pl.day; })[0];
      if (!d) { d = { day: pl.day, meals: [] }; days.push(d); }
      keys.forEach(function (k) { d.meals.push({ recipeSlug: pl.items[k], mealLabel: pl.mealLabel }); });
    });
    var extras = S.picks.filter(function (s) { return !compOf(s).meal; });
    var planned = P.filter(function (p) { return Object.keys(p.items).length; }).length;
    return { plates: P, N: P.length, planned: planned, counts: byComp, grid: g, custom: !!S.grid,
      plan: { comensales: S.comensales, days: days, extras: extras } };
  }
  function mealsOf(slug, w) { var c = compOf(slug); return c.meal ? ((w.counts[c.id] || {})[slug] || 0) : null; }
  function summary() {
    var w = week(), m = C.market(w.plan);
    var items = m.reduce(function (a, s) { return a + s.items.length; }, 0);
    // ≈ minutos con las manos: la estimación de cada receta crece un poco con el tamaño de la tanda
    var por = C.portions(w.plan);
    var mins = por.length ? PREP_BASE + por.reduce(function (a, p) { return a + prepMin(p.slug, p.factor); }, 0) : 0;
    return { w: w, market: m, items: items, mins: mins, n: S.picks.length };
  }
  function prepMin(slug, factor) { return (PREP[slug] || 15) * (0.75 + 0.25 * Math.max(1, factor || 1)); }
  function hm(mins) {
    var m = Math.round(mins / 10) * 10, h = Math.floor(m / 60), r = m % 60;
    return '≈ ' + (h ? h + ' h' + (r ? ' ' + r : '') : r + ' min');
  }
  function sentence(s) {
    if (!s.n) return 'Elige recetas y aquí verás cuánto mercado y cuánta preparación suman.';
    if (!s.items) return 'Todas tus comidas están libres. Elige qué va en cada día y aquí verás el mercado y la preparación.';
    return (s.n === 1 ? 'Con esta receta: ' : 'Con estas ' + s.n + ' recetas: ') +
      '<strong>' + s.items + ' cosas del mercado</strong>, <strong>' + hm(s.mins) + ' de preparación</strong>.';
  }
  function daysPhrase() {
    var s = S.days.slice().sort(function (a, b) { return a - b; });
    if (s.length === 7) return 'toda la semana';
    var names = s.map(function (d) { return DAYS[d].toLowerCase(); });
    var contiguous = s.every(function (d, i) { return i === 0 || d === s[i - 1] + 1; });
    if (contiguous && s.length > 2) return names[0] + ' a ' + names[names.length - 1];
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1] : names[0];
  }
  function pickStatus(slug, w) {
    var c = compOf(slug), por = C.portionsOf(slug, w.plan);
    if (S.picks.indexOf(slug) === -1) return '';
    if (c.meal) {
      var n = mealsOf(slug, w);
      if (!n) return 'En tu semana, todavía sin día';
      return 'En tu semana: ' + n + (n === 1 ? ' comida, ' : ' comidas, ') + fmtNum(por) + ' porciones';
    }
    return 'En tu semana: una tanda, ' + fmtNum(por) + ' porciones';
  }
  function fmtNum(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }

  function toggle(slug) {
    var i = S.picks.indexOf(slug);
    if (i === -1) S.picks.push(slug); else S.picks.splice(i, 1);
    save();
  }
  /* Si ella ya armó su reparto, una receta nueva entra sin día: se lo decimos y la llevamos a elegirlo */
  function toggleWithNote(slug) {
    var adding = S.picks.indexOf(slug) === -1;
    toggle(slug);
    if (adding && S.grid && compOf(slug).meal) toast(esc(title(slug)) + ' entró a tu semana, todavía sin día.', null, '<a class="link" href="semana.html#dias">Elegir en qué días va</a>');
  }
  function snap() { return clone({ picks: S.picks, grid: S.grid, days: S.days, perDay: S.perDay }); }
  function restore(sn) { Object.assign(S, clone(sn)); save(); }
  function applyCollection(id, after) {
    var col = COLLECTIONS.filter(function (x) { return x.id === id; })[0], before = snap();
    S.picks = col.picks.slice(); S.grid = null; save(); after();
    toast('Tu semana ahora tiene las ' + col.picks.length + ' recetas de ' + col.name + '. Naella te propone cómo repartirlas.', function () { restore(before); after(); });
  }

  /* ---------------- utilidades de vista ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function img(slug, alt) { return '<img src="../shared/img/' + slug + '.jpg" alt="' + esc(alt == null ? (R[slug] ? C.es(R[slug].title) : '') : alt) + '" loading="lazy">'; }
  function title(slug) { return C.es(R[slug].title); }
  function lower(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function keep(slug) {
    var c = R[slug].conservation || {}, f = /(\d+) días aprox/.exec(c.fridge || '') || /(\d+) días/.exec(c.fridge || ''), z = /(\d+) meses/.exec(c.freezer || '');
    var t = f ? 'Nevera ' + f[1] + ' días' : '';
    t += /No se recomienda/.test(c.freezer || '') ? ', no se congela' : z ? ', congelador ' + z[1] + ' meses' : '';
    return t;
  }
  function fridgeDays(slug) { var f = /(\d+) días aprox/.exec((R[slug].conservation || {}).fridge || ''); return f ? +f[1] : 4; }
  function joinY(list) { return list.length > 1 ? list.slice(0, -1).join(', ') + ' y ' + list[list.length - 1] : (list[0] || ''); }
  function joinO(list) { return list.length > 1 ? list.slice(0, -1).join(', ') + ' o ' + list[list.length - 1] : (list[0] || ''); }
  var ICON = {
    check: '<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gap: '<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/></svg>',
    minus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10M10 5v10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };

  /* ---------------- cabecera común ---------------- */
  function header(page) {
    var items = [['recetas', 'index.html', 'Recetas'], ['semana', 'semana.html', 'Tu semana'], ['mercado', 'mercado.html', 'Lista de mercado'],
      ['preparar', 'preparar.html', 'Preparar'], ['armar', 'armar.html', 'Armar']];
    var h = document.createElement('header');
    h.className = 'bar';
    h.innerHTML = '<a class="logo" href="index.html"><img src="../shared/img/naella-iso.png" alt="">naella</a>' +
      '<nav aria-label="Principal">' + items.map(function (it) {
        return '<a href="' + it[1] + '"' + (it[0] === page ? ' aria-current="page"' : '') + '>' + it[2] +
          (it[0] === 'semana' ? ' <span class="count" data-count>' + S.picks.length + '</span>' : '') + '</a>';
      }).join('') + '</nav>' +
      '<a class="who" href="semana.html#ajustes" data-who>' + S.comensales + ' comensales, ' + daysPhrase() + '</a>';
    document.body.insertBefore(h, document.body.firstChild);
    var r = document.createElement('nav');
    r.className = 'ritual';
    r.setAttribute('aria-label', 'Tu ritual de la semana');
    r.innerHTML = ritual();
    h.insertAdjacentElement('afterend', r);
  }
  /* La franja del ritual: dónde va ella en la semana (elegir → comprar → preparar → armar) */
  function ritual() {
    var s = summary(), steps = s.items ? C.mise(s.w.plan) : [], total = s.items, inBag = 0;
    s.market.forEach(function (sec) { sec.items.forEach(function (it) { if (S.bag[it.name]) inBag++; }); });
    var done = steps.filter(function (st) { return S.done[st.recipeSlug || 'base']; }).length;
    var st = [
      { name: 'Elegir recetas', href: s.n ? 'semana.html' : 'index.html', ok: s.n > 0 && s.w.planned > 0,
        meta: s.n ? s.n + (s.n === 1 ? ' receta, ' : ' recetas, ') + s.w.planned + (s.w.planned === 1 ? ' plato' : ' platos') : 'Empieza aquí' },
      { name: 'Comprar', href: 'mercado.html', ok: total > 0 && inBag === total, meta: total ? inBag + ' de ' + total + ' en la bolsa' : '' },
      { name: 'Preparar', href: 'preparar.html', ok: steps.length > 0 && done === steps.length, meta: steps.length ? done + ' de ' + steps.length + ' pasos' : '' },
      { name: 'Armar', href: 'armar.html', ok: false, meta: s.w.planned ? s.w.planned + ' platos de ' + C.approx(ARMAR_MIN) : '' }
    ];
    var now = st.filter(function (x) { return !x.ok; })[0];
    return '<ol>' + st.map(function (x, i) {
      var state = x.ok ? 'done' : x === now ? 'now' : 'later';
      return '<li class="r-' + state + '"><a href="' + x.href + '"' + (state === 'now' ? ' aria-current="step"' : '') + '>' +
        (state === 'done' ? ICON.check : '<span class="dot" aria-hidden="true"></span>') +
        '<span class="r-name">' + x.name + '</span>' +
        '<span class="vh">' + (state === 'done' ? ', hecho' : state === 'now' ? ', vas aquí' : '') + '</span>' +
        (x.meta ? '<span class="r-meta">' + x.meta + '</span>' : '') + '</a>' +
        (i < st.length - 1 ? '<svg class="r-sep" viewBox="0 0 12 20" aria-hidden="true"><path d="M3 3l6 7-6 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '') +
        '</li>';
    }).join('') + '</ol>';
  }
  function refreshHeader() {
    var c = $('[data-count]'); if (c) c.textContent = S.picks.length;
    var w = $('[data-who]'); if (w) w.textContent = S.comensales + ' comensales, ' + daysPhrase();
    var r = $('nav.ritual'); if (r) r.innerHTML = ritual();
  }
  function toast(msg, undo, extra) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = '<span>' + msg + '</span>' + (undo ? '<button type="button" class="link">Deshacer</button>' : '') + (extra || '');
    t.classList.add('on');
    if (undo) t.querySelector('button').onclick = function () { undo(); t.classList.remove('on'); };
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 7000);
  }

  /* =============== INICIO: el catálogo =============== */
  function tile(slug, w, lead) {
    var r = R[slug], picked = S.picks.indexOf(slug) !== -1, c = compOf(slug);
    var combo = c.id !== 'salsas' && c.id !== 'extras' ? combosFor(slug).slice(0, 2).map(function (s) { return lower(title(s)); }) : [];
    var comboText = combo.length ? 'Combina con ' + joinO(combo) + '.' :
      /vegetariana/i.test(r.description) ? 'Alternativa vegetariana a la tinga o las carnitas.' : '';
    return '<article class="tile' + (lead ? ' lead' : '') + '" data-slug="' + slug + '"' + (picked ? ' data-picked' : '') + '>' +
      '<a class="ph" href="receta.html?r=' + slug + '" tabindex="-1" aria-hidden="true">' + img(slug, '') + '</a>' +
      '<div class="cap">' +
      '<h3><a href="receta.html?r=' + slug + '">' + esc(title(slug)) + '</a></h3>' +
      '<p class="desc">' + esc(C.es(r.description)) + '</p>' +
      (lead && comboText ? '<p class="combo">' + esc(comboText) + '</p>' : '') +
      '<p class="keep">' + esc(keep(slug)) + '</p>' +
      (!lead && comboText ? '<p class="combo">' + esc(comboText) + '</p>' : '') +
      '<p class="status" data-status>' + esc(pickStatus(slug, w)) + '</p>' +
      '<button type="button" class="pick" data-pick="' + slug + '" aria-pressed="' + picked + '">' + (picked ? 'Quitar de tu semana' : 'Agregar a tu semana') + '</button>' +
      '</div></article>';
  }
  /* Un espacio vacío de la portada: el contorno punteado de una página con la esquina doblada, esperando su foto */
  var WANT = { proteinas: ['Proteína', 'Elige 1 o 2', '1 o 2 proteínas'], bases: ['Base', 'Elige 1', 'Una base'],
    vegetales: ['Vegetal', 'Elige 1', 'Un vegetal'], salsas: ['Salsa', 'Si quieres', 'Salsas y extras, si quieres'] };
  var SLOT_SVG = '<svg class="slot-frame" viewBox="0 0 100 125" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="sf-page" d="M1 1H78L99 22V124H1Z"/><path class="sf-fold" d="M78 1V22H99"/></svg>';
  function slot(c) {
    var w = WANT[c.id];
    return '<li class="slot"><a href="#' + c.id + '" aria-label="' + w[0] + ': ' + lower(w[1]) + ', ver ' + lower(c.name) + '">' +
      '<span class="slot-ph">' + SLOT_SVG + '<span class="slot-plus" aria-hidden="true">' + ICON.plus + '</span></span>' +
      '<span class="sp-name">' + w[0] + '</span><span class="sp-meta">' + w[1] + '</span></a></li>';
  }
  function collectionCards() {
    return '<div class="starts">' + COLLECTIONS.map(function (col) {
      return '<div class="start"><span class="start-ph">' + img(col.cover, '') + '</span><div><p class="start-name">' + esc(col.name) + '</p>' +
        '<p>' + col.picks.length + ' recetas. Después quitas las que no quieras.</p>' +
        '<button type="button" class="btn ghost small" data-collection="' + col.id + '">Usar estas ' + col.picks.length + '</button></div></div>';
    }).join('') + '</div>';
  }
  function cover(s) {
    if (!s.n) {
      return '<div class="cover-text"><h1>Arma tu semana</h1>' +
        '<p class="lead">Elige las recetas que vas a cocinar en lote el fin de semana. Con 1 o 2 proteínas, una base y un vegetal ya tienes tus platos de ' + daysPhrase() + '.</p>' +
        '<p class="cover-sub">Naella suma la lista de mercado, ordena la preparación y te dice cómo armar cada plato. Tú decides qué va cada día.</p>' +
        '<p class="cover-actions"><a class="btn" href="#proteinas">Empezar por las proteínas</a></p></div>' +
        '<div class="cover-plan"><h2 class="h-small">Cada plato lleva</h2>' +
        '<ol class="spread slots" aria-label="Lo que vas a elegir">' + ['proteinas', 'bases', 'vegetales', 'salsas'].map(function (id) { return slot(compById(id)); }).join('') + '</ol>' +
        '<h2 class="h-small">O parte de una colección</h2>' + collectionCards() + '</div>';
    }
    var parts = COMP.map(function (c) {
      var n = picksIn(c).length;
      if (!n && !c.meal) return '';
      return '<li class="' + (n ? 'ok' : 'gap') + '">' + (n ? ICON.check : ICON.gap) +
        (n ? n + ' ' + (n === 1 ? c.one : c.few) : '<span>Aún sin <a href="#' + c.id + '">' + c.one + '</a></span>') + '</li>';
    }).join('');
    var heads = s.n === 1 ? 'Tu semana, en 1 receta' : 'Tu semana, en ' + s.n + ' recetas';
    var many = s.n > 6;
    return '<div class="cover-text"><h1>' + heads + '</h1>' +
      '<p class="lead" data-sentence>' + sentence(s) + '</p>' +
      (s.w.planned ? '<div class="parts-line"><span>Tus ' + s.w.planned + ' platos llevan</span><ul class="parts">' + parts + '</ul></div>' : '') +
      '<p class="cover-actions"><a class="btn" href="semana.html#dias">Ver tu semana día por día</a><a class="btn ghost" href="mercado.html">Lista de mercado</a></p></div>' +
      '<ol class="spread' + (many ? ' many' : '') + '" aria-label="Recetas de tu semana">' + S.picks.map(function (slug) {
        var n = mealsOf(slug, s.w);
        return '<li data-picked><a href="receta.html?r=' + slug + '"><span class="ph">' + img(slug, '') + '</span>' +
          '<span class="sp-name">' + esc(title(slug)) + '</span>' +
          '<span class="sp-meta">' + (n == null ? 'Una tanda' : n ? n + (n === 1 ? ' comida' : ' comidas') : 'Sin día todavía') + '</span></a></li>';
      }).join('') +
      // lo que falta para un plato completo se queda como espacio vacío en la portada
      MEAL_COMPS.filter(function (c) { return !picksIn(c).length; }).map(slot).join('') + '</ol>';
  }
  function miniSummary(s) {
    return s.n ? '<span>' + s.items + ' cosas del mercado, ' + hm(s.mins) + '</span><a class="btn small" href="semana.html#dias">Ver tu semana</a>'
      : '<span>Tu semana todavía no tiene recetas</span>';
  }
  function comboBand(w) {
    return '<section class="ideas" id="ideas" aria-labelledby="ideas-h"><div class="sec-head"><h2 id="ideas-h">Ideas para combinar</h2>' +
      '<p>Platos completos que ya funcionan juntos. Agrégalos enteros y Naella reparte las comidas.</p></div>' +
      '<div class="idea-row">' + COMBOS.slice(0, 5).map(function (c, i) {
        var all = c.every(function (s) { return S.picks.indexOf(s) !== -1; });
        var name = title(c[0]) + ' con ' + joinY(c.slice(1).map(function (s) { return lower(title(s)); }));
        return '<div class="idea" data-combo="' + i + '"' + (all ? ' data-picked' : '') + '><div class="stack s' + c.length + '">' +
          c.map(function (s) { return '<span class="ph">' + img(s, '') + '</span>'; }).join('') + '</div>' +
          '<p class="idea-name">' + esc(name) + '</p>' +
          '<button type="button" class="pick" data-combo-add="' + i + '" aria-pressed="' + all + '">' + (all ? 'Ya está en tu semana' : 'Agregar este plato') + '</button></div>';
      }).join('') + '</div></section>';
  }
  /* Cada sección del inicio muestra hasta CAP fotos; "Ver todas" abre la sección completa (index.html?ver=<id>).
     El recetario va a crecer: el inicio no debe crecer con él. */
  var CAP = 5;
  function seeAll(c) {
    var masc = c.id === 'vegetales' || c.id === 'extras';
    return '<a class="see-all" href="index.html?ver=' + c.id + '" aria-label="Ver ' + (masc ? 'todos los ' : 'todas las ') + lower(c.name) + ' (' + recipesOf(c).length + ')">Ver ' + (masc ? 'todos' : 'todas') + ' (' + recipesOf(c).length + ')</a>';
  }
  function homeClicks(main, refresh) {
    main.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-pick')) { toggleWithNote(b.getAttribute('data-pick')); refresh(); }
      else if (b.hasAttribute('data-combo-add')) {
        var c = COMBOS[+b.getAttribute('data-combo-add')];
        c.forEach(function (x) { if (S.picks.indexOf(x) === -1) S.picks.push(x); });
        save(); refresh();
      } else if (b.hasAttribute('data-collection')) {
        applyCollection(b.getAttribute('data-collection'), refresh);
        var top = $('#portada'); if (top) top.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      } else if (b.hasAttribute('data-example') || b.hasAttribute('data-clear-week')) {
        var before = clone(S), example = b.hasAttribute('data-example');
        S = Object.assign(clone(SEED), { comensales: before.comensales, days: before.days, perDay: before.perDay });
        if (example) S.picks = EXAMPLE.slice();
        save(); refresh();
        toast(example ? 'Cargaste una semana de ejemplo con ' + EXAMPLE.length + ' recetas.' : 'Vaciaste tu semana.', function () { S = before; save(); refresh(); });
        var top2 = $('#portada'); if (top2) top2.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        var h1 = $('#portada h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
      }
    });
  }
  /* Pie del recetario: vaciar es una acción real; la semana de ejemplo es la única puerta, discreta, al estado lleno */
  function foot() {
    return (S.picks.length ? '<button type="button" class="link" data-clear-week>Vaciar tu semana</button>' : '') +
      '<button type="button" class="link quiet" data-example>Ver con una semana de ejemplo</button>';
  }
  function refreshTiles() {
    var w = week();
    $$('.tile').forEach(function (t) {
      var slug = t.getAttribute('data-slug'), picked = S.picks.indexOf(slug) !== -1;
      t.toggleAttribute('data-picked', picked);
      var st = $('[data-status]', t); if (st) st.textContent = pickStatus(slug, w);
      var b = $('[data-pick]', t); b.setAttribute('aria-pressed', picked); b.textContent = picked ? 'Quitar de tu semana' : 'Agregar a tu semana';
    });
  }
  function renderSection(main, comp) {
    main.className = 'page-ver';
    document.title = comp.name + ' · Naella';
    var w = week();
    main.innerHTML = '<p class="crumbs"><a href="index.html#' + comp.id + '">Volver al recetario</a></p>' +
      '<div class="page-head"><h1>' + comp.name + '</h1><p class="lead">' + comp.intro + '</p></div>' +
      '<div class="grid-all">' + recipesOf(comp).map(function (r) { return tile(r.slug, w); }).join('') + '</div>';
    homeClicks(main, function () { refreshTiles(); refreshHeader(); });
  }
  function collectionsLine() {
    return '<p class="col-line">O parte de una colección: ' + COLLECTIONS.map(function (col) {
      return '<button type="button" class="link" data-collection="' + col.id + '">' + esc(col.name) + '</button>';
    }).join(' o ') + '.</p>';
  }
  function renderHome(main) {
    var verId = new URLSearchParams(location.search).get('ver'), verComp = verId && compById(verId);
    if (verComp) return renderSection(main, verComp);
    var s = summary();
    main.innerHTML =
      '<section class="cover' + (s.n ? '' : ' is-empty') + '" id="portada" aria-label="Tu semana">' + cover(s) + '</section>' +
      '<nav class="secnav" aria-label="Secciones del recetario"><div class="secnav-in"><ul>' +
      COMP.map(function (c) { return '<li><a href="#' + c.id + '">' + c.name + ' <span class="n">' + recipesOf(c).length + '</span></a></li>'; }).join('') +
      '<li><a href="#ideas">Ideas para combinar</a></li><li><a href="#colecciones">Colecciones</a></li></ul>' +
      '<div class="mini" data-mini>' + miniSummary(s) + '</div></div></nav>' +
      (function (secs) {
        return secs.proteinas + comboBand(s.w) + '<div class="pair p11">' + secs.bases + secs.vegetales + '</div>' +
          '<div class="pair p32">' + secs.salsas + secs.extras + '</div>';
      })(COMP.reduce(function (acc, c) {
        var list = recipesOf(c).slice(0, CAP), sec;
        if (c.id === 'proteinas') {
          sec = '<div class="grid-prot">' + tile(list[0].slug, s.w, true) + '<div class="grid-rest">' +
            list.slice(1).map(function (r) { return tile(r.slug, s.w); }).join('') + '</div></div>';
        } else {
          sec = '<div class="grid-' + list.length + '">' + list.map(function (r) { return tile(r.slug, s.w); }).join('') + '</div>';
        }
        acc[c.id] = '<section class="sec sec-' + c.id + '" id="' + c.id + '" aria-labelledby="h-' + c.id + '"><div class="sec-head"><h2 id="h-' + c.id + '">' + c.name + '</h2>' +
          '<p>' + c.intro + '</p>' + seeAll(c) + '</div>' + sec + '</section>';
        return acc;
      }, {})) +
      '<section class="sec collections" id="colecciones" aria-labelledby="h-col"><div class="sec-head"><h2 id="h-col">Colecciones</h2>' +
      '<p>Selecciones armadas que llenan tu semana de una vez. Después quitas o agregas lo que quieras.</p></div>' +
      COLLECTIONS.map(function (col) {
        return '<article class="col"><div class="col-ph">' + col.picks.slice(0, 4).map(function (sl) { return '<span>' + img(sl, '') + '</span>'; }).join('') + '</div>' +
          '<div class="col-body"><h3>' + esc(col.name) + '</h3><p>' + esc(col.text) + '</p>' +
          '<p class="col-list">' + esc(joinY(col.picks.map(title))) + '.</p>' +
          '<button type="button" class="btn ghost" data-collection="' + col.id + '">Usar estas ' + col.picks.length + ' recetas</button></div></article>';
      }).join('') + '</section>' +
      '<footer class="foot" data-foot>' + foot() + '</footer>';

    function refresh() {
      var s2 = summary();
      $('#portada').innerHTML = cover(s2);
      $('#portada').classList.toggle('is-empty', !s2.n);
      $('[data-foot]').innerHTML = foot();
      $('[data-mini]').innerHTML = miniSummary(s2);
      refreshTiles();
      $$('.idea').forEach(function (el) {
        var c = COMBOS[+el.getAttribute('data-combo')], all = c.every(function (x) { return S.picks.indexOf(x) !== -1; });
        el.toggleAttribute('data-picked', all);
        var b = $('button', el); b.setAttribute('aria-pressed', all); b.textContent = all ? 'Ya está en tu semana' : 'Agregar este plato';
      });
      refreshHeader();
    }
    homeClicks(main, refresh);
  }

  /* =============== RECETA =============== */
  function renderReceta(main) {
    var slug = new URLSearchParams(location.search).get('r');
    if (!R[slug]) slug = D.recipes[0].slug;
    var comp = compOf(slug);
    document.title = title(slug) + ' · Naella';
    function draw() {
      var w = week(), rec = C.recipe(slug, w.plan), picked = S.picks.indexOf(slug) !== -1;
      var sibs = recipesOf(comp), i = sibs.map(function (r) { return r.slug; }).indexOf(slug);
      var prev = sibs[(i - 1 + sibs.length) % sibs.length], next = sibs[(i + 1) % sibs.length];
      var n = comp.meal ? mealsOf(slug, w) : 0;
      var useDays = [];
      rec.uses.forEach(function (u) { if (useDays.indexOf(u.day) === -1) useDays.push(u.day); });
      var inWeek = picked && comp.meal && !n ?
        '<p class="in-week">Está en tu semana, pero todavía en ningún día.</p>' +
          '<p class="batch"><a href="semana.html#dias">Elige en qué comidas va</a>. Mientras no tenga día, no suma al mercado ni a preparar.</p>' :
        picked ?
        '<p class="in-week">' + (comp.meal ?
          'En tu semana cubre <strong>' + n + (n === 1 ? ' comida' : ' comidas') + '</strong> (' + esc(joinY(useDays.map(function (d) { return d.toLowerCase(); }))) + '): ' + n + ' × ' + S.comensales + ' comensales = <strong>' + fmtNum(rec.portions) + ' porciones</strong>.' :
          'Una tanda para la semana: <strong>' + fmtNum(rec.portions) + ' porciones</strong> para ' + S.comensales + ' comensales.') + '</p>' +
          '<p class="batch">' + esc(rec.batchNote) + ' Las cantidades de abajo ya están calculadas.</p>' :
        '<p class="in-week">Aún no está en tu semana. Abajo ves la receta base: <strong>' + fmtNum(rec.yield) + ' porciones</strong>.</p>' +
          '<p class="batch">Al agregarla, Naella le propone días y recalcula las cantidades para ' + S.comensales + ' comensales.</p>';
      var combos = combosFor(slug);
      var ideas = combos.length ? combos : comp.id === 'proteinas' ? ['tortillas-de-platano', 'calabacitas-horneadas', 'ensalada-de-repollo'] : [];
      var conserv = rec.conservation;
      main.innerHTML =
        '<p class="crumbs"><a href="index.html#' + comp.id + '">' + comp.name + '</a></p>' +
        '<article class="recipe" data-slug="' + slug + '"' + (picked ? ' data-picked' : '') + '>' +
        '<div class="r-hero"><div class="ph r-ph">' + img(slug) + '</div>' +
        '<div class="r-head"><h1>' + esc(rec.title) + '</h1><p class="lead">' + esc(rec.description) + '</p>' +
        inWeek +
        '<p class="r-actions"><button type="button" class="pick big" data-pick="' + slug + '" aria-pressed="' + picked + '">' + (picked ? 'Quitar de tu semana' : 'Agregar a tu semana') + '</button>' +
        (picked ? '<a class="btn ghost" href="semana.html">Ver tu semana</a>' : '') + '</p>' +
        '<dl class="r-keep"><div><dt>Nevera</dt><dd>' + esc(conserv.fridge) + '</dd></div><div><dt>Congelador</dt><dd>' + esc(conserv.freezer) + '</dd></div></dl>' +
        '</div></div>' +
        '<div class="r-body"><section class="ing" aria-labelledby="ing-h"><h2 id="ing-h">Ingredientes</h2>' +
        '<p class="for">Para ' + fmtNum(rec.portions) + ' porciones</p><ul>' +
        rec.ingredients.map(function (it) {
          return '<li><span class="amt">' + esc(it.amount) + '</span><span class="nm">' + esc(it.name) + (it.note && it.note !== 'al gusto' ? ' <em>(' + esc(it.note) + ')</em>' : '') + '</span></li>';
        }).join('') + '</ul></section>' +
        '<section class="steps" aria-labelledby="st-h"><h2 id="st-h">Paso a paso</h2><ol>' +
        rec.steps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
        (rec.notes ? '<p class="note"><strong>Nota de Dani.</strong> ' + esc(rec.notes) + '</p>' : '') +
        '<p class="tools"><strong>Vas a usar:</strong> ' + esc(joinY((TOOLS[slug] || []).map(lower)).replace(/^./, function (c) { return c.toUpperCase(); })) + '.</p>' +
        '</section></div>' +
        (ideas.length ? '<section class="r-ideas" aria-labelledby="ri-h"><h2 id="ri-h">Ideas para combinar</h2>' +
          '<p>' + (combos.length ? 'Recetas que ya funcionan juntas en un mismo plato.' : 'Va bien con estas bases y vegetales del recetario.') + '</p><div class="r-idea-row">' +
          ideas.slice(0, 4).map(function (s2) {
            var pk = S.picks.indexOf(s2) !== -1;
            return '<div class="tile mini-tile" data-slug="' + s2 + '"' + (pk ? ' data-picked' : '') + '><a class="ph" href="receta.html?r=' + s2 + '" tabindex="-1" aria-hidden="true">' + img(s2, '') + '</a>' +
              '<div class="cap"><h3><a href="receta.html?r=' + s2 + '">' + esc(title(s2)) + '</a></h3><p class="keep">' + compOf(s2).one.charAt(0).toUpperCase() + compOf(s2).one.slice(1) + '</p>' +
              '<button type="button" class="pick" data-pick="' + s2 + '" aria-pressed="' + pk + '">' + (pk ? 'Quitar de tu semana' : 'Agregar a tu semana') + '</button></div></div>';
          }).join('') + '</div></section>' : '') +
        '<nav class="r-pager" aria-label="Más ' + lower(comp.name) + '"><a href="receta.html?r=' + prev.slug + '">Anterior: ' + esc(title(prev.slug)) + '</a>' +
        '<a href="receta.html?r=' + next.slug + '">Siguiente: ' + esc(title(next.slug)) + '</a></nav>' +
        '</article>';
    }
    draw();
    main.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]'); if (!b) return;
      toggleWithNote(b.getAttribute('data-pick')); draw(); refreshHeader();
    });
  }

  /* =============== TU SEMANA: día por día =============== */
  /* Ella decide qué va en cada día y comida. Naella arranca con una propuesta (reparto por turnos);
     el primer cambio la vuelve suya (S.grid). Todo cambio pasa por week() → NaellaCalc. */
  function cellId(di, m) { return di + '-' + m; }
  function weekLead(s) {
    if (!s.items) return sentence(s);
    var steps = C.mise(s.w.plan).length;
    return 'Con este reparto, Naella ya sumó tu <a href="mercado.html">lista de mercado</a> (' + s.items + ' cosas), ' +
      'ordenó los ' + steps + ' pasos para <a href="preparar.html">preparar</a> (' + hm(s.mins) + ') ' +
      'y te dice cómo <a href="armar.html">armar</a> ' + (s.w.planned === 1 ? 'tu plato' : 'cada uno de tus ' + s.w.planned + ' platos') + '.';
  }
  function settingsBand(w) {
    return '<section class="settings" id="ajustes" aria-label="Qué días y comidas planeas">' +
      '<div class="set"><span class="set-label" id="lbl-com">Comensales</span><div class="stepper" role="group" aria-labelledby="lbl-com">' +
      '<button type="button" data-com="-1" aria-label="Un comensal menos"' + (S.comensales <= 1 ? ' disabled' : '') + '>' + ICON.minus + '</button>' +
      '<output aria-live="polite">' + S.comensales + '</output>' +
      '<button type="button" data-com="1" aria-label="Un comensal más"' + (S.comensales >= 8 ? ' disabled' : '') + '>' + ICON.plus + '</button></div></div>' +
      '<div class="set"><span class="set-label" id="lbl-days">Días que planeas</span><div class="days" role="group" aria-labelledby="lbl-days">' +
      DAYS.map(function (d, i) {
        var on = S.days.indexOf(i) !== -1;
        return '<button type="button" data-day="' + i + '" aria-pressed="' + on + '" aria-label="' + d + '">' + DAYS_SHORT[i] + '</button>';
      }).join('') + '</div></div>' +
      '<div class="set"><span class="set-label" id="lbl-per">Comidas al día</span><div class="seg" role="radiogroup" aria-labelledby="lbl-per">' +
      [1, 2, 3].map(function (n) { return '<button type="button" role="radio" data-per="' + n + '" aria-checked="' + (S.perDay === n) + '">' + n + '</button>'; }).join('') +
      '</div></div>' +
      '<p class="set-note">' + (!w.planned ? w.N + ' comidas por planear: ' : w.planned === w.N ? w.N + ' platos: ' : w.planned + ' de ' + w.N + ' comidas planeadas: ') +
      S.days.length + (S.days.length === 1 ? ' día' : ' días') + ' × ' + S.perDay + (S.perDay === 1 ? ' comida' : ' comidas') + '.</p>' +
      '</section>';
  }
  function mealSelect(di, m, c, value) {
    var id = 's-' + cellId(di, m) + '-' + c.id, mine = picksIn(c), rest = recipesOf(c).filter(function (r) { return mine.indexOf(r.slug) === -1; });
    return '<select id="' + id + '" data-cell="' + cellId(di, m) + '" data-comp="' + c.id + '" aria-label="' +
      c.one.charAt(0).toUpperCase() + c.one.slice(1) + ', comida ' + (m + 1) + ' del ' + DAYS[di].toLowerCase() + '">' +
      '<option value=""' + (!value ? ' selected' : '') + '>Sin ' + c.one + '</option>' +
      (mine.length ? '<optgroup label="Tus recetas">' + mine.map(function (s) {
        return '<option value="' + s + '"' + (s === value ? ' selected' : '') + '>' + esc(title(s)) + '</option>';
      }).join('') + '</optgroup>' : '') +
      (rest.length ? '<optgroup label="Agregar del recetario">' + rest.map(function (r) {
        return '<option value="' + r.slug + '">' + esc(title(r.slug)) + '</option>';
      }).join('') + '</optgroup>' : '') +
      '</select>';
  }
  function dayBlock(di, w, openCopy) {
    var cells = w.grid[di], planned = cells.filter(function (c) { return !isFree(c); }).length;
    var name = DAYS[di], low = name.toLowerCase();
    return '<section class="day" id="dia-' + di + '" aria-labelledby="dh-' + di + '">' +
      '<header class="day-h"><h3 id="dh-' + di + '">' + name + '</h3>' +
      '<p class="day-meta">' + (planned ? planned + ' de ' + cells.length + (cells.length === 1 ? ' comida planeada' : ' comidas planeadas') : 'Día libre: no cocinas para este día') + '</p>' +
      '<div class="day-actions">' +
      '<details class="copy"' + (openCopy === di ? ' open' : '') + ' data-copy-for="' + di + '"><summary>Copiar a otros días</summary>' +
      '<div class="copy-pop"><fieldset><legend>Copiar el ' + low + ' a</legend><div class="copy-days">' +
      DAYS.map(function (d, i) {
        if (i === di) return '';
        return '<label><input type="checkbox" data-copy-to="' + i + '"> ' + d + (S.days.indexOf(i) === -1 ? ' <span class="off">(se agrega)</span>' : '') + '</label>';
      }).join('') + '</div></fieldset>' +
      '<p class="copy-note">Lo que tengan esos días se reemplaza por lo del ' + low + '.</p>' +
      '<button type="button" class="btn small" data-copy="' + di + '">Copiar</button></div></details>' +
      '<button type="button" class="link" data-dayoff="' + di + '">No planear este día</button></div></header>' +
      '<table class="day-t"><thead><tr><th scope="col">Comida</th>' +
      MEAL_COMPS.map(function (c) { return '<th scope="col">' + c.one.charAt(0).toUpperCase() + c.one.slice(1) + '</th>'; }).join('') +
      '<th scope="col"><span class="vh">Acciones</span></th></tr></thead><tbody>' +
      cells.map(function (cell, m) {
        var free = isFree(cell), parts = MEAL_COMPS.map(function (c) { return cell[c.id]; }).filter(Boolean);
        return '<tr class="' + (free ? 'free' : '') + '"><th scope="row"><span class="meal-n">Comida ' + (m + 1) + '</span>' +
          (free ? '<span class="free-tag">Libre</span>' : '<span class="thumbs" aria-hidden="true">' + parts.map(function (s) { return '<span>' + img(s, '') + '</span>'; }).join('') + '</span>') + '</th>' +
          MEAL_COMPS.map(function (c) { return '<td>' + mealSelect(di, m, c, cell[c.id]) + '</td>'; }).join('') +
          '<td class="act"><button type="button" class="link" data-clear="' + cellId(di, m) + '"' + (free ? ' disabled' : '') +
          ' aria-label="Vaciar la comida ' + (m + 1) + ' del ' + low + '">Vaciar</button></td></tr>';
      }).join('') + '</tbody></table></section>';
  }
  function myRecipes(w) {
    return '<aside class="mine" aria-labelledby="mine-h"><div class="mine-in"><h2 id="mine-h">Tus recetas</h2>' +
      '<p class="hint">Cada comida suma ' + S.comensales + (S.comensales === 1 ? ' porción.' : ' porciones, una por comensal.') + '</p>' +
      COMP.map(function (c) {
        var ps = picksIn(c);
        if (!ps.length && !c.meal) return '';
        return '<div class="pk-group"><h3 class="pk-h">' + c.name + '</h3>' +
          (ps.length ? '<ul>' + ps.map(function (slug) {
            var n = mealsOf(slug, w);
            return '<li class="pk" data-picked><a class="ph" href="receta.html?r=' + slug + '" tabindex="-1" aria-hidden="true">' + img(slug, '') + '</a>' +
              '<div class="pk-main"><a class="pk-name" href="receta.html?r=' + slug + '">' + esc(title(slug)) + '</a>' +
              '<span class="pk-meta' + (n === 0 ? ' none' : '') + '">' + (n == null ? 'Una tanda' : n ? n + (n === 1 ? ' comida' : ' comidas') : 'Sin día todavía') + '</span></div>' +
              '<button type="button" class="link" data-remove="' + slug + '" aria-label="Quitar ' + esc(title(slug)) + '">Quitar</button></li>';
          }).join('') + '</ul>' :
            '<p class="pk-empty">Aún sin ' + c.one + '. <a href="index.html#' + c.id + '">Ver ' + lower(c.name) + '</a></p>') + '</div>';
      }).join('') +
      (S.picks.length ? '<p class="add-more"><a class="btn ghost" href="index.html#proteinas">Agregar más recetas</a></p>' : '') + '</div></aside>';
  }
  /* Semana vacía: el tablero ya muestra sus espacios (días × comidas que planeas) para que se entienda qué se va a llenar */
  function emptyWeek(w) {
    var days = sortedDays(), meals = [];
    for (var m = 0; m < S.perDay; m++) meals.push(m);
    return '<div class="week-grid"><section class="board" id="dias" aria-labelledby="dias-h">' +
      '<div class="board-h"><h2 id="dias-h">Día por día</h2>' +
      '<p class="proposal">Aquí decides qué va en cada comida. Elige en el recetario 1 o 2 proteínas, una base y un vegetal: Naella te propone cómo repartirlos en estos ' +
      w.N + ' espacios y tú cambias lo que quieras.</p></div>' +
      '<div class="ew-actions"><a class="btn" href="index.html#proteinas">Elegir recetas</a>' + collectionsLine() + '</div>' +
      '<ol class="ghost-week" style="--cols:' + days.length + '" aria-label="Espacios por llenar">' + days.map(function (di) {
        return '<li class="gw-day"><h3>' + DAYS[di] + '</h3><ul>' + meals.map(function (mm) {
          return '<li><span class="gw-meal">Comida ' + (mm + 1) + '</span><span class="gw-parts">Por elegir</span></li>';
        }).join('') + '</ul></li>';
      }).join('') + '</ol></section>' + myRecipes(w) + '</div>';
  }
  function renderSemana(main) {
    var openCopy = null;
    function draw() {
      var s = summary(), w = s.w;
      var head = '<div class="page-head"><h1>Tu semana</h1><p class="lead">' + (s.n ? weekLead(s) :
        'Todavía está vacía. Primero eliges recetas en el recetario; después decides qué va en cada día.') + '</p></div>';
      if (!s.n) { main.innerHTML = head + settingsBand(w) + emptyWeek(w); return; }
      var unassigned = S.picks.filter(function (x) { return mealsOf(x, w) === 0; });
      main.innerHTML = head + settingsBand(w) +
        '<div class="week-grid"><section class="board" id="dias" aria-labelledby="dias-h">' +
        '<div class="board-h"><h2 id="dias-h">Día por día</h2>' +
        (w.custom ?
          '<p class="proposal">Este reparto es tuyo. Cada cambio recalcula la lista de mercado y el orden para preparar.</p>' +
          '<button type="button" class="btn ghost small" data-proposal>Volver al reparto de Naella</button>' :
          '<p class="proposal">Naella te propone este reparto de tus recetas; cámbialo como quieras. Cada cambio recalcula la lista de mercado y el orden para preparar.</p>') +
        '</div>' +
        (unassigned.length ? '<p class="unassigned">' + esc(joinY(unassigned.map(title))) + (unassigned.length === 1 ? ' está' : ' están') +
          ' en tu semana pero en ningún día. Elígela' + (unassigned.length === 1 ? '' : 's') + ' en una comida o quítala' + (unassigned.length === 1 ? '' : 's') + ' de tus recetas.</p>' : '') +
        sortedDays().map(function (di) { return dayBlock(di, w, openCopy); }).join('') +
        '</section>' + myRecipes(w) + '</div>';
    }
    function done(focusSel, msg, before) {
      save(); draw(); refreshHeader();
      if (msg) toast(msg, before ? function () { restore(before); draw(); refreshHeader(); } : null);
      if (focusSel) {
        var n = $(focusSel);
        if (!n || n.disabled) n = $('#dias-h') || $('h1');
        if (n) { if (!/^(BUTTON|SELECT|INPUT|A|SUMMARY)$/.test(n.tagName)) n.tabIndex = -1; n.focus(); }
      }
    }
    draw();
    main.addEventListener('change', function (e) {
      var t = e.target;
      if (!t.hasAttribute('data-cell')) return;
      var p = t.getAttribute('data-cell').split('-'), di = +p[0], m = +p[1], comp = t.getAttribute('data-comp'), v = t.value || null;
      var before = snap(), msg = '';
      own();
      if (v && S.picks.indexOf(v) === -1) { S.picks.push(v); msg = esc(title(v)) + ' entró a tu semana.'; }
      S.grid[di][m][comp] = v;
      done('#' + t.id, msg, msg ? before : null);
    });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      var before = snap();
      if (b.hasAttribute('data-com')) { S.comensales = Math.max(1, Math.min(8, S.comensales + +b.getAttribute('data-com'))); done('[data-com="' + b.getAttribute('data-com') + '"]'); }
      else if (b.hasAttribute('data-day')) {
        var d = +b.getAttribute('data-day'), i = S.days.indexOf(d);
        if (i === -1) S.days.push(d); else if (S.days.length > 1) S.days.splice(i, 1); else { toast('Deja al menos un día en tu semana.'); return; }
        done('[data-day="' + d + '"]');
      } else if (b.hasAttribute('data-per')) { S.perDay = +b.getAttribute('data-per'); done('[data-per="' + S.perDay + '"]'); }
      else if (b.hasAttribute('data-clear')) {
        var q = b.getAttribute('data-clear').split('-');
        own(); S.grid[+q[0]][+q[1]] = emptyMeal();
        done('#s-' + b.getAttribute('data-clear') + '-proteinas', 'Vaciaste la comida ' + (+q[1] + 1) + ' del ' + DAYS[+q[0]].toLowerCase() + '.', before);
      } else if (b.hasAttribute('data-dayoff')) {
        var dd = +b.getAttribute('data-dayoff');
        if (S.days.length <= 1) { toast('Deja al menos un día en tu semana.'); return; }
        S.days.splice(S.days.indexOf(dd), 1);
        done(null, 'Quitaste el ' + DAYS[dd].toLowerCase() + ' de tu semana.', before);
      } else if (b.hasAttribute('data-copy')) {
        var src = +b.getAttribute('data-copy'), box = b.closest('.copy');
        var to = $$('[data-copy-to]:checked', box).map(function (x) { return +x.getAttribute('data-copy-to'); });
        if (!to.length) { toast('Marca al menos un día para copiar el ' + DAYS[src].toLowerCase() + '.'); return; }
        own();
        var cells = clone(S.grid[src]);
        to.forEach(function (t) { if (S.days.indexOf(t) === -1) S.days.push(t); S.grid[t] = clone(cells); });
        openCopy = null;
        done('#dh-' + src, 'Copiaste el ' + DAYS[src].toLowerCase() + ' al ' + joinY(to.sort(function (a, c) { return a - c; }).map(function (t) { return DAYS[t].toLowerCase(); })) + '.', before);
      } else if (b.hasAttribute('data-proposal')) {
        S.grid = null; done('#dias-h', 'Volviste al reparto de Naella.', before);
      } else if (b.hasAttribute('data-remove')) {
        var sl = b.getAttribute('data-remove'); toggle(sl);
        done('#mine-h', esc(title(sl)) + ' salió de tu semana.', before);
      } else if (b.hasAttribute('data-collection')) {
        applyCollection(b.getAttribute('data-collection'), function () { draw(); refreshHeader(); });
      }
    });
    main.addEventListener('toggle', function (e) {
      var d = e.target; if (!d.matches || !d.matches('details.copy')) return;
      if (d.open) { openCopy = +d.getAttribute('data-copy-for'); $$('details.copy[open]').forEach(function (o) { if (o !== d) o.open = false; }); }
      else if (openCopy === +d.getAttribute('data-copy-for')) openCopy = null;
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var o = $('details.copy[open]'); if (o) { o.open = false; $('summary', o).focus(); }
    });
    document.addEventListener('click', function (e) {
      $$('details.copy[open]').forEach(function (o) { if (!o.contains(e.target)) o.open = false; });
    });
  }

  /* =============== LISTA DE MERCADO =============== */
  function renderMercado(main) {
    function draw() {
      var s = summary(), total = s.items, inBag = 0;
      s.market.forEach(function (sec) { sec.items.forEach(function (it) { if (S.bag[it.name]) inBag++; }); });
      if (!s.n) { main.innerHTML = firstRun('Lista de mercado', 'Todavía no hay nada que comprar. Cuando elijas recetas, aquí se arma la lista sola: sumada entre recetas, por sección del mercado, para ' + S.comensales + (S.comensales === 1 ? ' comensal.' : ' comensales.')); return; }
      if (!total) { main.innerHTML = emptyPage('Lista de mercado', 'Todas tus comidas están libres, así que no hay nada que comprar. Elige qué va en cada día y la lista se arma sola.', 'semana.html#dias', 'Ir a tu semana'); return; }
      var used = S.picks.filter(function (sl) { return C.portionsOf(sl, s.w.plan) > 0; }), left = total - inBag;
      main.innerHTML =
        '<div class="page-head"><h1>Lista de mercado</h1><p class="lead">' + total + ' cosas para tus ' + s.n + ' recetas y ' + S.comensales + ' comensales. ' +
        'Marca lo que ya está en tu bolsa o en tu despensa.</p></div>' +
        '<div class="two"><div class="market">' + s.market.map(function (sec) {
          var name = sec.section.replace('Vegetales hojas verdes y variedad de colores', 'Vegetales').replace('Cereales / Legumbres / Almidonados', 'Cereales, legumbres y almidones')
            .replace('Condimentos, hierbas y otros productos empacados', 'Condimentos y empacados');
          return '<section class="m-sec" aria-labelledby="m-' + esc(name) + '"><h2 id="m-' + esc(name) + '">' + esc(name) + ' <span class="n">' + sec.items.length + '</span></h2><ul>' +
            sec.items.map(function (it) {
              var id = 'b-' + it.name.replace(/[^a-z0-9]+/gi, '-');
              var on = !!S.bag[it.name];
              if (S.hideBag && on) return '';
              var uses = it.uses.map(function (u) { return esc(u.label) + (u.amount ? ' ' + esc(u.amount) : ''); });
              return '<li class="m-item' + (on ? ' on' : '') + '"><input type="checkbox" id="' + id + '" data-bag="' + esc(it.name) + '"' + (on ? ' checked' : '') + '>' +
                '<label for="' + id + '"><span class="m-name">' + esc(it.name) + (it.optional ? ' <em>(opcional)</em>' : '') + '</span>' +
                (on ? '<span class="in-bag">En la bolsa</span>' : '') + '<span class="m-amt">' + esc(it.total) + (it.buy ? ' <span class="buy">compra ' + esc(it.buy) + '</span>' : '') + '</span>' +
                (it.uses.length > 1 ? '<span class="m-uses">' + uses.join('; ') + '</span>' : '<span class="m-uses">' + esc(it.uses[0].label) + '</span>') +
                '</label></li>';
            }).join('') + '</ul></section>';
        }).join('') + '</div>' +
        '<aside class="side"><div class="side-in"><p class="side-lead">' +
        (!inBag ? 'Tienes <strong>' + total + ' cosas</strong> por comprar. Márcalas a medida que entran a la bolsa.' :
          !left ? 'Ya tienes <strong>todo en la bolsa</strong>. Sigue con preparar.' :
          'Te ' + (left === 1 ? 'falta <strong>1 cosa' : 'faltan <strong>' + left + ' cosas') + '</strong> de ' + total + '; ' + (inBag === 1 ? 'la otra ya está' : 'las otras ' + inBag + ' ya están') + ' en tu bolsa.') + '</p>' +
        '<label class="toggle"><input type="checkbox" data-hide' + (S.hideBag ? ' checked' : '') + '> Ocultar lo que ya está en la bolsa</label>' +
        '<h2 class="h-small">Para estas recetas</h2><ul class="side-picks">' +
        used.map(function (sl) { return '<li data-picked><a href="receta.html?r=' + sl + '"><span class="ph">' + img(sl, '') + '</span>' + esc(title(sl)) + '</a></li>'; }).join('') + '</ul>' +
        '<p class="next"><a class="btn" href="preparar.html">Sigue: preparar</a></p>' +
        '<button type="button" class="link" data-clear>Desmarcar todo</button></div></aside></div>';
    }
    draw();
    main.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-bag')) { var n = t.getAttribute('data-bag'); if (t.checked) S.bag[n] = true; else delete S.bag[n]; save(); draw(); refreshHeader(); var x = $('[data-bag="' + n.replace(/"/g, '\\"') + '"]'); if (x) x.focus(); }
      if (t.hasAttribute('data-hide')) { S.hideBag = t.checked; save(); draw(); $('[data-hide]').focus(); }
    });
    main.addEventListener('click', function (e) { if (e.target.closest('[data-clear]')) { S.bag = {}; save(); draw(); refreshHeader(); } });
    collectionClicks(main, draw);
  }
  function emptyPage(h, p, href, cta) {
    return '<div class="empty"><h1>' + h + '</h1><p class="lead">' + p + '</p><p><a class="btn" href="' + (href || 'index.html') + '">' + (cta || 'Elegir recetas') + '</a></p></div>';
  }
  /* Primera vez (semana vacía) en mercado, preparar y armar: qué aparece aquí, qué falta elegir y la vuelta al recetario,
     con las fotos de las proteínas como primer paso. Una colección llena la semana sin salir de la página. */
  function firstRun(h, lead) {
    var prot = recipesOf(COMP[0]);
    return '<div class="first"><div class="first-text"><h1>' + h + '</h1><p class="lead">' + lead + '</p>' +
      '<div><h2 class="h-small">Te falta elegir en el recetario</h2><ul class="need">' +
      MEAL_COMPS.map(function (c) {
        return '<li>' + ICON.gap + '<span><a href="index.html#' + c.id + '">' + WANT[c.id][2] + '</a> <span class="need-n">entre ' + recipesOf(c).length + '</span></span></li>';
      }).join('') +
      '<li class="opt">' + ICON.gap + '<span>' + WANT.salsas[2] + '</span></li></ul></div>' +
      '<div class="ew-actions"><a class="btn" href="index.html">Ir al recetario</a>' + collectionsLine() + '</div></div>' +
      '<aside class="first-ph" aria-labelledby="fp-h"><h2 id="fp-h">Empieza por una proteína</h2>' +
      '<p>Es lo que se cocina en lote: cada una alcanza para varias comidas.</p><ul>' +
      prot.slice(0, 4).map(function (r) {
        return '<li><a href="receta.html?r=' + r.slug + '"><span class="ph">' + img(r.slug, '') + '</span><span class="fp-name">' + esc(title(r.slug)) + '</span></a></li>';
      }).join('') + '</ul>' +
      '<a class="see-all" href="index.html#proteinas">Ver las ' + prot.length + ' proteínas</a></aside></div>';
  }
  function collectionClicks(main, draw) {
    main.addEventListener('click', function (e) {
      var b = e.target.closest('[data-collection]'); if (!b) return;
      applyCollection(b.getAttribute('data-collection'), function () { draw(); refreshHeader(); });
      var h = $('h1'); if (h) { h.tabIndex = -1; h.focus(); }
    });
  }

  /* =============== PREPARAR =============== */
  function renderPreparar(main) {
    function draw() {
      var s = summary(), steps = C.mise(s.w.plan);
      if (!s.n) { main.innerHTML = firstRun('Preparar', 'Todavía no hay nada que cocinar. Cuando elijas recetas, aquí aparece el orden para cocinarlas en una sola sesión, con lo que vas a usar en cada paso.'); return; }
      if (!s.items) { main.innerHTML = emptyPage('Preparar', 'Todas tus comidas están libres, así que no hay nada que cocinar. Elige qué va en cada día y aquí verás el orden.', 'semana.html#dias', 'Ir a tu semana'); return; }
      var tools = [];
      steps.forEach(function (st) { (TOOLS[st.recipeSlug || 'base'] || []).forEach(function (t) { if (tools.indexOf(t) === -1) tools.push(t); }); });
      var done = steps.filter(function (st) { return S.done[st.recipeSlug || 'base']; }).length;
      var first = steps.filter(function (st) { return !S.done[st.recipeSlug || 'base']; })[0];
      main.innerHTML =
        '<div class="page-head"><h1>Preparar</h1><p class="lead">' + steps.length + ' pasos en este orden, ' + hm(s.mins) + ' en la cocina. ' +
        'El orden pone primero lo que más tarda solo, para que la olla y el horno trabajen mientras tú adelantas lo demás.</p></div>' +
        '<div class="two prep-two"><ol class="prep">' + steps.map(function (st, i) {
          var k = st.recipeSlug || 'base', on = !!S.done[k], now = first === st;
          return '<li class="step' + (on ? ' on' : '') + (now ? ' now' : '') + '" id="p-' + k + '">' +
            '<div class="step-num" aria-hidden="true">' + (i + 1) + '</div>' +
            (st.recipeSlug ? '<a class="ph step-ph" href="receta.html?r=' + k + '" tabindex="-1" aria-hidden="true">' + img(k, '') + '</a>' : '') +
            '<div class="step-main"><h2>' + (now ? '<span class="now-tag">Ahora</span>' : '') + (st.recipeSlug ? '<a href="receta.html?r=' + k + '">' + esc(st.title) + '</a>' : esc(st.title)) +
            ' <span class="step-min">' + C.approx(st.recipeSlug ? Math.round(prepMin(k, (C.portions(s.w.plan).filter(function (p) { return p.slug === k; })[0] || {}).factor) / 5) * 5 : PREP_BASE) + '</span></h2>' +
            (st.batchNote ? '<p class="step-batch">' + esc(st.batchNote) + '</p>' : '') +
            '<p class="why"><strong>Por qué ahora.</strong> ' + esc(WHY[k] || '') + '</p>' +
            '<div class="step-cols"><div><h3>Deja listo</h3><ul class="mise">' + st.items.map(function (it) {
              return '<li>' + esc(it.text) + (it.amount ? ': <strong>' + esc(it.amount) + '</strong>' : '') + '</li>';
            }).join('') + '</ul></div>' +
            '<div><h3>Utensilios</h3><ul class="tl">' + (TOOLS[k] || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div></div>' +
            (st.tips ? '<p class="tip"><strong>Truco.</strong> ' + esc(st.tips) + '</p>' : '') +
            '<label class="done"><input type="checkbox" data-done="' + k + '"' + (on ? ' checked' : '') + '> Hecho</label>' +
            '</div></li>';
        }).join('') + '</ol>' +
        '<aside class="side"><div class="side-in"><p class="side-lead">' +
        (first ? (done ? 'Llevas <strong>' + done + ' de ' + steps.length + ' pasos</strong>. Sigue con el paso ' : 'Son <strong>' + steps.length + ' pasos</strong>. Empieza por el paso ') +
          (steps.indexOf(first) + 1) + ': <a href="#p-' + (first.recipeSlug || 'base') + '">' + esc(first.title) + '</a>.' :
          'Hiciste <strong>los ' + steps.length + ' pasos</strong>. Guarda en recipientes y a la nevera.') + '</p>' +
        '<h2 class="h-small">Antes de empezar, saca esto</h2><ul class="checks">' + tools.map(function (t, i) {
          return '<li><input type="checkbox" id="t' + i + '" data-tool="' + esc(t) + '"' + (S.tools[t] ? ' checked' : '') + '><label for="t' + i + '">' + esc(t) + '</label></li>';
        }).join('') + '</ul>' +
        '<p class="next"><a class="btn" href="armar.html">Sigue: armar</a></p></div></aside></div>';
    }
    draw();
    main.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-done')) { var k = t.getAttribute('data-done'); if (t.checked) S.done[k] = true; else delete S.done[k]; save(); draw(); refreshHeader(); var x = $('[data-done="' + k + '"]'); if (x) x.focus(); }
      if (t.hasAttribute('data-tool')) { var n = t.getAttribute('data-tool'); if (t.checked) S.tools[n] = true; else delete S.tools[n]; save(); }
    });
    collectionClicks(main, draw);
  }

  /* =============== ARMAR =============== */
  function renderArmar(main) {
    function draw() {
      var s = summary(), w = s.w;
      if (!s.n) { main.innerHTML = firstRun('Armar', 'Todavía no hay platos. Cuando elijas recetas, aquí ves cada plato de la semana, día por día: qué sacar de la nevera y cómo servirlo.'); return; }
      if (!w.planned) { main.innerHTML = emptyPage('Armar', 'Todas tus comidas están libres. Elige qué va en cada día y aquí verás cada plato.', 'semana.html#dias', 'Ir a tu semana'); return; }
      var days = S.days.slice().sort(function (a, b) { return a - b; });
      if (days.indexOf(S.armarDay) === -1) S.armarDay = days[0];
      var salsas = S.picks.filter(function (x) { return compOf(x).id === 'salsas'; });
      var extras = S.picks.filter(function (x) { return compOf(x).id === 'extras'; });
      var di = S.armarDay;
      main.innerHTML =
        '<div class="page-head"><h1>Armar</h1><p class="lead">Lo que cocinaste el fin de semana, plato por plato. Cada uno toma ' + C.approx(ARMAR_MIN) + ': sacas, calientas y sirves. ' +
        '<a href="semana.html#dias">Cambia qué va cada día</a> en tu semana.</p></div>' +
        '<div class="tabs" role="tablist" aria-label="Días">' + days.map(function (d) {
          return '<button type="button" role="tab" id="tab-' + d + '" aria-controls="panel" aria-selected="' + (d === di) + '" tabindex="' + (d === di ? 0 : -1) + '" data-tab="' + d + '">' + DAYS[d] + '</button>';
        }).join('') + '</div>' +
        '<div class="plates" id="panel" role="tabpanel" aria-labelledby="tab-' + di + '">' +
        w.plates.filter(function (p) { return p.dayIndex === di; }).map(function (p) {
          var parts = ['proteinas', 'bases', 'vegetales'].map(function (c) { return p.items[c]; }).filter(Boolean);
          if (!parts.length) return '<article class="plate free"><div class="plate-main"><p class="plate-meal">' + p.mealLabel + '</p>' +
            '<p>Libre: no planeaste nada para esta comida. <a href="semana.html#dia-' + di + '">Cambiarlo en tu semana</a></p></div></article>';
          var sauce = salsas.length ? salsas[w.plates.indexOf(p) % salsas.length] : null;
          var all = parts.concat(sauce ? [sauce] : []);
          var crudo = parts.indexOf('pollo-a-la-mexicana') !== -1;
          var notes = [];
          parts.forEach(function (x) {
            if (x === 'pollo-a-la-mexicana') notes.push('El pollo a la mexicana está crudo en el congelador: pásalo a la nevera la noche anterior, déjalo reposar 20 a 30 minutos y cocínalo al momento.');
            else if (di + 1 > fridgeDays(x)) notes.push(title(x) + ' dura ' + fridgeDays(x) + ' días en la nevera: guarda estas porciones en el congelador el domingo y pásalas a la nevera la noche anterior.');
          });
          if (parts.indexOf('calabacitas-horneadas') !== -1) notes.push('Al servir las calabacitas, agrega jugo de limón, queso feta y cilantro fresco.');
          if (sauce === 'salsa-verde') notes.push('A la salsa verde, antes de servir, agrégale cilantro fresco y un chorrito de limón.');
          var name = parts.length ? title(parts[0]) + (parts.length > 1 ? ' con ' + joinY(parts.slice(1).map(function (x) { return lower(title(x)); })) : '') : 'Plato sin recetas';
          return '<article class="plate"><div class="plate-ph s' + Math.min(all.length, 4) + '">' + all.map(function (x) { return '<span class="ph">' + img(x, '') + '</span>'; }).join('') + '</div>' +
            '<div class="plate-main"><p class="plate-meal">' + p.mealLabel + ' <span class="step-min">' + C.approx(crudo ? ARMAR_MIN_CRUDO : ARMAR_MIN) + '</span></p>' +
            '<h2>' + esc(name) + '</h2>' +
            '<p class="from">Saca de la nevera: ' + esc(joinY(parts.map(function (x) { return S.comensales + (S.comensales === 1 ? ' porción de ' : ' porciones de ') + lower(title(x)); }))) +
            (sauce ? ', y ' + lower(title(sauce)) + ' al gusto' : '') + '.</p>' +
            (notes.length ? '<ul class="plate-notes">' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
            '<p class="links">' + all.map(function (x) { return '<a href="receta.html?r=' + x + '">' + esc(title(x)) + '</a>'; }).join('') + '</p></div></article>';
        }).join('') + '</div>' +
        (extras.length ? '<p class="extras-note">También tienes listo: ' + esc(joinY(extras.map(function (x) { return lower(title(x)); }))) + '.</p>' : '');
    }
    draw();
    main.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return;
      S.armarDay = +b.getAttribute('data-tab'); save(); draw(); $('[data-tab="' + S.armarDay + '"]').focus();
    });
    main.addEventListener('keydown', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      var tabs = $$('[data-tab]'), i = tabs.indexOf(b), n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      S.armarDay = +n.getAttribute('data-tab'); save(); draw(); $('[data-tab="' + S.armarDay + '"]').focus(); e.preventDefault();
    });
    collectionClicks(main, draw);
  }

  /* ---------------- arranque ---------------- */
  var page = document.body.getAttribute('data-page');
  header(page);
  var main = $('main');
  ({ recetas: renderHome, receta: renderReceta, semana: renderSemana, mercado: renderMercado, preparar: renderPreparar, armar: renderArmar }[page] || renderHome)(main);
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }

  window.Revista = { state: function () { return S; }, week: week, summary: summary };
})();
