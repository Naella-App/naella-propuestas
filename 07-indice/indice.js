/* Naella · El índice: el recetario se busca con una frase (qué, con qué, cuánto aguanta, cuánto trabajo)
   y tu semana vive en la columna de la izquierda, con los cuatro pasos del ritual.
   Estado: localStorage "naella-flujos-08" (arranca con la semana vacía). Filtros: en la URL.
   Cantidades: solo NaellaCalc. Estimaciones siempre con ≈. */
(function () {
  'use strict';
  var C = window.NaellaCalc, D = window.DATA;
  var KEY = 'naella-flujos-08';
  var R = {};
  D.recipes.forEach(function (r) { R[r.slug] = r; });
  var PAGE = document.body.getAttribute('data-page');
  var main = document.getElementById('main');

  var DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  var SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  var MEALS = ['Desayuno', 'Almuerzo', 'Cena'];

  /* Componentes del plato: así enseña Dani a combinar */
  var COMP = [
    { id: 'proteinas', name: 'Proteínas', one: 'proteína', few: 'proteínas', un: 'una', cats: ['protein'], meal: true, col: 'Proteína', all: 'Ver todas las proteínas',
      intro: 'Es lo que más trabajo tiene, por eso se cocina en lote. Con 2 o 3 proteínas cubres la semana: cada una alcanza para varias comidas.' },
    { id: 'bases', name: 'Bases', one: 'base', few: 'bases', un: 'una', cats: ['grain'], meal: true, col: 'Base', all: 'Ver todas las bases',
      intro: 'El carbohidrato del plato. Una sola base acompaña toda la semana; con dos no te aburres.' },
    { id: 'vegetales', name: 'Vegetales', one: 'vegetal', few: 'vegetales', un: 'un', cats: ['vegetable'], meal: true, col: 'Vegetal', all: 'Ver todos los vegetales',
      intro: 'Duran de 5 a 7 días en la nevera, así que llegan hasta el viernes.' },
    { id: 'salsas', name: 'Salsas', one: 'salsa', few: 'salsas', un: 'una', cats: ['sauce', 'dressing'], meal: false, all: 'Ver todas las salsas',
      intro: 'Una tanda dura 15 días en la nevera y le cambia la cara al mismo plato.' },
    { id: 'extras', name: 'Postre y bebida', one: 'extra', few: 'extras', un: 'un', cats: ['dessert', 'hydration'], meal: false, all: 'Ver todo',
      intro: 'Para tener listos toda la semana.' }
  ];
  var MEAL_COMPS = COMP.filter(function (c) { return c.meal; });
  /* Guía de la portada vacía: cuántas elegir de cada componente y por qué */
  var GUIDE = {
    proteinas: ['Elige 2 o 3', 'Cada una alcanza para varias comidas.'],
    bases: ['Elige 1 o 2', 'Acompaña los platos de toda la semana.'],
    vegetales: ['Elige 1 o 2', 'Llegan hasta el viernes en la nevera.'],
    salsas: ['Si quieres, 1', 'Le cambia la cara al mismo plato.'],
    extras: ['Si quieres, 1', 'Para tener listo toda la semana.']
  };
  function compOf(slug) { var c = R[slug] && R[slug].category; return COMP.filter(function (x) { return x.cats.indexOf(c) !== -1; })[0] || COMP[4]; }
  function compById(id) { return COMP.filter(function (c) { return c.id === id; })[0]; }
  var LEAD = 'carnitas-de-cerdo-express';
  function recipesOf(comp) {
    return D.recipes.filter(function (r) { return comp.cats.indexOf(r.category) !== -1; })
      .sort(function (a, b) { return (b.slug === LEAD) - (a.slug === LEAD); });
  }

  /* ---------- estimaciones del prototipo (no vienen en data.js; siempre con ≈) ---------- */
  var HANDS = { 'tinga-de-pollo': 40, 'carnitas-de-cerdo-express': 25, 'pollo-a-la-mexicana': 20, 'tortitas-de-lentejas': 40,
    'tofu-fajita': 20, 'arroz-cilantro-y-limon': 20, 'tortillas-de-platano': 35, 'calabacitas-horneadas': 15,
    'ensalada-de-repollo': 20, 'salsa-verde': 15, 'salsa-de-pina': 15, 'aderezo-de-cilantro-cremoso': 10,
    'pan-de-churro': 20, 'aguita-fresca-de-jamaica': 10, base: 10 };
  var ALONE = { 'carnitas-de-cerdo-express': [55, 'en la olla a presión'], 'tinga-de-pollo': [60, 'el pollo hierve en la olla'],
    'calabacitas-horneadas': [18, 'en el horno'], 'ensalada-de-repollo': [20, 'reposando en la nevera'],
    'tortillas-de-platano': [10, 'el plátano hierve'], 'arroz-cilantro-y-limon': [25, 'el arroz se cocina y reposa'],
    'salsa-verde': [30, 'los vegetales en el horno'], 'salsa-de-pina': [18, 'se cocina tapada'],
    'pan-de-churro': [42, 'en el horno'], 'aguita-fresca-de-jamaica': [30, 'la infusión reposa'],
    'tortitas-de-lentejas': [12, 'la mezcla reposa en la nevera'], 'tofu-fajita': [30, 'el tofu se marina'],
    'pollo-a-la-mexicana': [0, ''], 'aderezo-de-cilantro-cremoso': [0, ''] };
  var WHY = {
    base: 'Casi todas las recetas usan ajo, limón y aceite. Tenerlos listos desde el principio evita parar a picar en cada preparación.',
    'carnitas-de-cerdo-express': 'Va primero porque, después de sellarla, pasa 50 a 60 minutos en la olla a presión y trabaja sola mientras haces lo demás.',
    'tinga-de-pollo': 'El pollo se cocina 1 a 2 horas en agua: ponlo temprano. Ese fondo te sirve después para el arroz.',
    'pollo-a-la-mexicana': 'Hoy no se cocina: se marina y va crudo al congelador. Lo cocinas el día que toca, así no se seca en la nevera.',
    'calabacitas-horneadas': 'Usa el horno a 180 °C mientras las ollas trabajan. Debe enfriarse del todo antes de guardarla.',
    'ensalada-de-repollo': 'Necesita reposar al menos 20 minutos para que se integren los sabores: hazla temprano y sigue con otra cosa.',
    'tortillas-de-platano': 'El plátano hierve 10 minutos y se enfría antes de procesarlo: ponlo a cocinar y adelanta otra preparación.',
    'arroz-cilantro-y-limon': 'Reposa 10 minutos tapado y se enfría antes del limón y el cilantro. Si hiciste tinga, usa ese fondo.',
    'salsa-verde': 'Los vegetales se hornean 25 a 40 minutos a 200 °C: aprovecha que el horno ya está caliente.',
    'salsa-de-pina': 'Se cocina sola, tapada, 15 a 20 minutos. Después debe enfriarse muy bien antes de cerrar el frasco.',
    'aderezo-de-cilantro-cremoso': 'Va al final porque no necesita fuego: procesas y mezclas en pocos minutos.',
    'pan-de-churro': 'Ocupa el horno 40 a 45 minutos: mételo cuando ya salieron los vegetales.',
    'aguita-fresca-de-jamaica': 'La infusión reposa de 20 minutos a 1 hora y se envasa fría: déjala para cerrar el día.',
    'tortitas-de-lentejas': 'La mezcla reposa 10 a 15 minutos en la nevera antes de formarlas: procésala y adelanta otra cosa.',
    'tofu-fajita': 'Se prensa 10 minutos y se marina al menos 30: empieza temprano y dóralo al final.'
  };
  var TOOLS = {
    base: ['Tabla de picar', 'Cuchillo'],
    'carnitas-de-cerdo-express': ['Olla a presión', 'Colador', 'Dos tenedores'],
    'tinga-de-pollo': ['Olla grande', 'Olla mediana', 'Procesador (opcional)'],
    'pollo-a-la-mexicana': ['Mazo de cocina', 'Bolsas ziploc', 'Bowl'],
    'calabacitas-horneadas': ['Horno', 'Bandeja con papel antiadherente', 'Bowl'],
    'ensalada-de-repollo': ['Bowl grande'],
    'tortillas-de-platano': ['Olla', 'Procesador o pisa papas', 'Taza medidora de ¼', 'Rodillo', 'Sartén'],
    'arroz-cilantro-y-limon': ['Olla con tapa', 'Tenedor'],
    'salsa-verde': ['Horno', 'Bandeja', 'Licuadora'],
    'salsa-de-pina': ['Sartén', 'Olla con tapa', 'Frasco de vidrio'],
    'aderezo-de-cilantro-cremoso': ['Procesador o licuadora', 'Espátula', 'Frasco de vidrio'],
    'pan-de-churro': ['Horno', 'Dos bowls', 'Molde'],
    'aguita-fresca-de-jamaica': ['Olla', 'Colador', 'Dos botellas de 1 litro'],
    'tortitas-de-lentejas': ['Procesador', 'Sartén', 'Taza medidora de ¼', 'Espátula'],
    'tofu-fajita': ['Toallas absorbentes', 'Bowl', 'Sartén']
  };
  /* Armar: minutos por componente el día que comes (≈) y si va al fuego */
  var ASM = { 'tinga-de-pollo': [4, 1, 'Calienta'], 'carnitas-de-cerdo-express': [5, 1, 'Dora en sartén'], 'pollo-a-la-mexicana': [12, 1, 'Cocina en sartén'],
    'tortitas-de-lentejas': [5, 1, 'Calienta en sartén'], 'tofu-fajita': [5, 1, 'Dora'], 'arroz-cilantro-y-limon': [3, 1, 'Calienta'],
    'tortillas-de-platano': [3, 1, 'Calienta en sartén'], 'calabacitas-horneadas': [3, 1, 'Calienta'], 'ensalada-de-repollo': [1, 0, 'Sirve frío'] };

  /* ---------- el índice: facetas que salen de los datos de cada receta ---------- */
  /* Los días de nevera son el número que va con "aprox." (el texto también dice "cambiar cada 2 días") */
  function fridgeDays(slug) {
    var t = R[slug].conservation.fridge, m = /(\d+)\s*d[ií]as\s*aprox/i.exec(t) || /(\d+)\s*d[ií]as(?!.*\d+\s*d[ií]as)/i.exec(t);
    return m ? +m[1] : 4;
  }
  function freezeTxt(slug) {
    var z = R[slug].conservation.freezer, m = /(\d+)\s*mes/.exec(z);
    return /no se recomienda/i.test(z) ? 'Mejor no congelarla' : m ? '≈ ' + m[1] + ' meses' : 'Se puede congelar';
  }
  /* Ingredientes que se pueden buscar: solo los que de verdad están en la lista de cada receta */
  var ING = [
    ['pollo', 'pollo', /pechuga de pollo|contramuslo/i], ['cerdo', 'cerdo', /bondiola|cerdo/i], ['lentejas', 'lentejas', /lenteja/i],
    ['tofu', 'tofu', /tofu/i], ['huevo', 'huevo', /huevo/i], ['platano', 'plátano', /plátano/i], ['arroz', 'arroz', /^arroz/i],
    ['zucchini', 'zucchini', /zucchini/i], ['repollo', 'repollo', /repollo/i], ['tomatillo', 'tomatillo', /tomatillo/i],
    ['pina', 'piña', /piña/i], ['banano', 'banano', /banano/i], ['jamaica', 'flor de jamaica', /jamaica/i],
    ['cilantro', 'cilantro', /cilantro/i], ['naranja', 'naranja', /naranja/i], ['yogurt', 'yogurt', /yogurt/i]
  ];
  function hasIng(slug, id) {
    var g = ING.filter(function (x) { return x[0] === id; })[0];
    return !!g && R[slug].ingredients.some(function (i) { return g[2].test(i.name); });
  }
  function isVeg(slug) { return !R[slug].ingredients.some(function (i) { return /pollo|cerdo|bondiola|pechuga|contramuslo/i.test(i.name) && !/o vegetales/i.test(i.name); }); }
  function noFire(slug) { return !(TOOLS[slug] || []).some(function (t) { return /horno|olla|sartén/i.test(t); }); }
  var FACETS = {
    tipo: { label: 'Qué', any: 'cualquier receta', opts: [['proteinas', 'una proteína'], ['bases', 'una base'], ['vegetales', 'un vegetal'], ['salsas', 'una salsa o un aderezo'], ['extras', 'un postre o una bebida']],
      test: function (s, v) { return compOf(s).id === v; } },
    con: { label: 'Con qué', any: 'cualquier ingrediente', opts: ING.map(function (g) { return [g[0], g[1]]; }),
      test: function (s, v) { return hasIng(s, v); } },
    dura: { label: 'Cuánto aguanta en la nevera', any: 'lo que sea', opts: [['5', 'hasta el viernes'], ['7', 'toda la semana'], ['15', 'dos semanas']],
      test: function (s, v) { return fridgeDays(s) >= +v; } },
    manos: { label: 'Cuánto trabajo', any: 'el trabajo que sea', opts: [['15', '≈ 15 min de trabajo o menos'], ['20', '≈ 20 min de trabajo o menos'], ['30', '≈ 30 min de trabajo o menos']],
      test: function (s, v) { return (HANDS[s] || 15) <= +v; } }
  };
  var FACET_KEYS = ['tipo', 'con', 'dura', 'manos'];
  /* Atajos: búsquedas que la gente hace seguido, ya armadas */
  var MODES = {
    veg: { name: 'Sin carne', chip: 'sin carne', test: isVeg },
    sola: { name: 'Que se cocine sola', chip: 'que se cocine sola', test: function (s) { return (ALONE[s] || [0])[0] >= 25; } },
    frio: { name: 'Sin prender el fogón', chip: 'sin prender el fogón', test: noFire }
  };
  var SHORTCUTS = [
    { id: 'veg', name: 'Sin carne', set: { modo: 'veg' } },
    { id: 'sola', name: 'Que se cocine sola', set: { modo: 'sola' } },
    { id: 'frio', name: 'Sin prender el fogón', set: { modo: 'frio' } },
    { id: 'dos', name: 'Aguanta dos semanas', set: { dura: '15' } },
    { id: 'corto', name: 'Domingo corto', set: { manos: '15' } }
  ];
  function readF() {
    var u = new URLSearchParams(location.search), f = {};
    FACET_KEYS.forEach(function (k) { var v = u.get(k); if (v && FACETS[k].opts.some(function (o) { return o[0] === v; })) f[k] = v; });
    var m = u.get('modo'); if (m && MODES[m]) f.modo = m;
    return f;
  }
  function writeF(f) {
    var u = new URLSearchParams();
    FACET_KEYS.concat(['modo']).forEach(function (k) { if (f[k]) u.set(k, f[k]); });
    var s = u.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }
  function matches(slug, f) {
    return FACET_KEYS.every(function (k) { return !f[k] || FACETS[k].test(slug, f[k]); }) && (!f.modo || MODES[f.modo].test(slug));
  }
  function optLabel(k, v) { var o = FACETS[k].opts.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : FACETS[k].any; }
  function chipLabel(k, v) { return ({ con: 'con ', dura: 'aguanta ' }[k] || '') + optLabel(k, v); }
  /* Orden del índice: como se arma un plato (proteína, base, vegetal, salsa, extras) */
  var ORDER = [];
  COMP.forEach(function (c) { recipesOf(c).forEach(function (r) { ORDER.push(r.slug); }); });

  var COLLECTIONS = [
    { id: 'mexico', name: 'Sabores de México', kind: 'Planeador de Dani', cover: 'book-mexico-cover',
      text: 'Las 12 preparaciones en lote del planeador, inspiradas en los sabores tradicionales de México.',
      picks: ['carnitas-de-cerdo-express', 'tinga-de-pollo', 'pollo-a-la-mexicana', 'arroz-cilantro-y-limon', 'tortillas-de-platano',
        'calabacitas-horneadas', 'ensalada-de-repollo', 'salsa-verde', 'salsa-de-pina', 'aderezo-de-cilantro-cremoso', 'pan-de-churro', 'aguita-fresca-de-jamaica'] },
    { id: 'vegetariana', name: 'Semana vegetariana', kind: 'Colección', cover: 'tortitas-de-lentejas',
      text: 'Las dos proteínas vegetarianas del recetario, con bases, vegetales y salsas sin carne.',
      picks: ['tortitas-de-lentejas', 'tofu-fajita', 'tortillas-de-platano', 'calabacitas-horneadas', 'ensalada-de-repollo', 'salsa-de-pina', 'aderezo-de-cilantro-cremoso'] }
  ];

  /* Ideas para combinar: los platos del planeador que juntan proteína con base o vegetal con receta */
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
    var w = {};
    COMBOS.forEach(function (c) { if (c.indexOf(slug) === -1) return; c.forEach(function (s) { if (s !== slug) w[s] = (w[s] || 0) + 1; }); });
    return Object.keys(w).sort(function (a, b) { return w[b] - w[a]; });
  }

  /* ---------- estado ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  /* Por defecto la semana está vacía (S18). La semana de ejemplo solo se carga desde el pie de página. */
  var EMPTY = { v: 2, picks: [], comensales: 2, days: [0, 1, 2, 3, 4], meals: [1, 2], ov: {}, confirmed: false, bag: {}, hideHave: false,
    done: {}, step: 0, tools: {}, armed: {}, armarDay: null };
  var EXAMPLE = Object.assign(clone(EMPTY), { picks: ['carnitas-de-cerdo-express', 'tinga-de-pollo', 'arroz-cilantro-y-limon', 'tortillas-de-platano', 'calabacitas-horneadas'],
    confirmed: true, bag: null });
  var S = clone(EMPTY);
  try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw); if (p && p.v === 2) S = Object.assign(clone(EMPTY), p); } } catch (e) { /* sin storage */ }
  S.picks = S.picks.filter(function (s) { return R[s]; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin storage */ } }

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function img(slug) { return '../shared/img/' + slug + '.jpg'; }
  function q(name) { return new URLSearchParams(location.search).get(name); }
  function listJoin(a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
  function lc(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function hm(mins) {
    var m = Math.round(mins / 10) * 10, h = Math.floor(m / 60), r = m % 60;
    return '≈ ' + (h ? h + ' h' + (r ? ' ' + r : '') : r + ' min');
  }
  function clock(min) { // minutos desde las 9:00 a. m.
    var t = 9 * 60 + Math.round(min), h = Math.floor(t / 60), m = t % 60, ap = h >= 12 ? 'p. m.' : 'a. m.';
    var h12 = h > 12 ? h - 12 : h;
    return h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }
  var ICO = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    bag: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
    pot: '<path d="M4 10h16v5a5 5 0 01-5 5H9a5 5 0 01-5-5v-5z"/><path d="M2 10h2M20 10h2M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/>',
    plate: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    clear: '<path d="M6 6l12 12M18 6L6 18"/>',
    minus: '<path d="M6 12h12"/>', plus: '<path d="M12 6v12M6 12h12"/>',
    moon: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',
    hand: '<path d="M8 13V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7a7 7 0 01-7 7h-.5A6.5 6.5 0 014 15.5V12a1.5 1.5 0 013 0v2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
    back: '<path d="M15 6l-6 6 6 6"/>', next: '<path d="M9 6l6 6-6 6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    fridge: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6v2M9 13v3"/>',
    flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.6 3-5.6 3.6-9 2.2 1.4 3 3.4 3 5 1-.8 1.6-2 1.7-3.3 2.4 1.8 4.7 4.4 4.7 7.3 0 3.4-2.6 6-6.5 6z"/>'
  };
  function ico(n, label) { return '<svg class="ico" viewBox="0 0 24 24" ' + (label ? 'role="img" aria-label="' + esc(label) + '"' : 'aria-hidden="true"') + '>' + ICO[n] + '</svg>'; }
  /* La foto manda: recorte vertical, igual para todas, sin marcos ni sombras */
  function ph(slug, cls, href, alt) {
    var tag = href ? 'a' : 'span';
    return '<' + tag + (href ? ' href="' + href + '"' : '') + ' class="ph ' + (cls || '') + '" data-ph="' + slug + '"' + (href ? ' tabindex="-1" aria-hidden="true"' : '') + '>' +
      '<img src="' + img(slug) + '" alt="' + esc(alt || '') + '" width="636" height="900"' + (cls && /ph--(xs|s)\b/.test(cls) ? ' loading="lazy"' : '') + '></' + tag + '>';
  }
  function emptyPlate(compId) { return '<span class="ph empty" data-comp="' + compId + '" aria-hidden="true"></span>'; }

  /* ---------- la semana: propuesta de Naella + lo que ella cambia ---------- */
  function days() { return S.days.slice().sort(function (a, b) { return a - b; }); }
  function meals() { return S.meals.slice().sort(function (a, b) { return a - b; }); }
  function picksIn(comp) { return S.picks.filter(function (s) { return compOf(s).id === comp.id; }); }
  function sequence(cnt, order) {
    var left = Object.assign({}, cnt), seq = [], prev = null;
    var total = order.reduce(function (a, s) { return a + left[s]; }, 0);
    for (var i = 0; i < total; i++) {
      var c = order.filter(function (s) { return left[s] > 0; }).sort(function (a, b) { return left[b] - left[a] || order.indexOf(a) - order.indexOf(b); });
      var pick = c.filter(function (s) { return s !== prev; })[0] || c[0];
      seq.push(pick); left[pick]--; prev = pick;
    }
    return seq;
  }
  function proposal() {
    var P = [];
    days().forEach(function (d) { meals().forEach(function (m) { P.push({ d: d, m: m, key: d + '-' + m, items: {}, mine: {} }); }); });
    var perDay = meals().length;
    MEAL_COMPS.forEach(function (c) {
      var ps = picksIn(c); if (!ps.length || !P.length) return;
      var N = P.length, base = Math.floor(N / ps.length), rem = N % ps.length, cnt = {};
      ps.forEach(function (s, i) { cnt[s] = base + (i < rem ? 1 : 0); });
      var seq = sequence(cnt, ps);
      if (c.id !== 'proteinas' && perDay > 1) { // en días alternos se cruzan: no siempre la misma pareja
        for (var i0 = 0; i0 < seq.length; i0 += perDay) {
          if ((i0 / perDay) % 2) { var ch = seq.slice(i0, i0 + perDay).reverse(); seq.splice.apply(seq, [i0, ch.length].concat(ch)); }
        }
      }
      seq.forEach(function (s, i) { if (P[i]) P[i].items[c.id] = s; });
    });
    return P;
  }
  function board() {
    var P = proposal();
    P.forEach(function (p) {
      var o = S.ov[p.key]; if (!o) return;
      MEAL_COMPS.forEach(function (c) {
        if (!(c.id in o)) return;
        var v = o[c.id];
        if (v && S.picks.indexOf(v) === -1) return; // ya no está en tu semana: vuelve la propuesta
        p.items[c.id] = v || null; p.mine[c.id] = true;
      });
    });
    return P;
  }
  function planFrom(P) {
    var byDay = [];
    P.forEach(function (p) {
      var d = byDay.filter(function (x) { return x.di === p.d; })[0];
      if (!d) { d = { di: p.d, day: DAYS[p.d], meals: [] }; byDay.push(d); }
      MEAL_COMPS.forEach(function (c) { var s = p.items[c.id]; if (s) d.meals.push({ recipeSlug: s, mealLabel: MEALS[p.m] }); });
    });
    var extras = S.picks.filter(function (s) { return !compOf(s).meal; });
    return { comensales: S.comensales, days: byDay.map(function (d) { return { day: d.day, meals: d.meals }; }), extras: extras };
  }
  var _cache = null;
  function week() {
    var sig = JSON.stringify([S.picks, S.comensales, S.days, S.meals, S.ov]);
    if (_cache && _cache.sig === sig) return _cache;
    var P = board(), plan = planFrom(P), por = C.portions(plan), market = C.market(plan), mise = C.mise(plan);
    var items = market.reduce(function (a, s) { return a + s.items.length; }, 0);
    var full = P.filter(function (p) { return MEAL_COMPS.some(function (c) { return p.items[c.id]; }); });
    _cache = { sig: sig, P: P, plan: plan, por: por, market: market, mise: mise, items: items, comidas: full.length };
    _cache.steps = sessionSteps(_cache);
    _cache.mins = _cache.steps.length ? _cache.steps.end : 0;
    return _cache;
  }
  function porOf(slug, w) { return w.por.filter(function (p) { return p.slug === slug; })[0]; }
  function itemKey(it) { return it.name; }
  function bag(w) {
    if (!S.bag) { // semana de ejemplo: lo de la despensa ya lo tienes
      S.bag = {};
      w.market.forEach(function (s) { if (/condimentos/i.test(s.section)) s.items.slice(0, 12).forEach(function (it) { S.bag[itemKey(it)] = 1; }); });
      save();
    }
    var have = 0;
    w.market.forEach(function (s) { s.items.forEach(function (it) { if (S.bag[itemKey(it)]) have++; }); });
    return have;
  }

  /* lo que lleva cada comida: el checklist del plato */
  function plateCheck(w) {
    return COMP.filter(function (c) { return c.id !== 'extras'; }).map(function (c) {
      var n = picksIn(c).length;
      return { c: c, n: n, ok: n > 0, label: n ? plural(n, c.one, c.few) : 'Falta ' + c.un + ' ' + c.one };
    });
  }
  function checkHTML(w, linkBase) {
    return '<ul class="check" aria-label="Lo que lleva tu semana">' + plateCheck(w).map(function (x) {
      return x.ok ? '<li>' + ico('check') + x.label + '</li>' :
        '<li class="miss"><a href="index.html?tipo=' + x.c.id + '#indice">' + x.label + '</a></li>';
    }).join('') + '</ul>';
  }
  function summarySentence(w) {
    var n = S.picks.length;
    if (!n) return 'Elige recetas y aquí verás cuánto mercado y cuánta preparación suman.';
    return (n === 1 ? 'Con esta receta: ' : 'Con estas ' + n + ' recetas: ') + '<strong>' + w.items + ' cosas del mercado</strong>, <strong>' + hm(w.mins) + ' de preparación</strong> el domingo.';
  }
  function daysPhrase() {
    var s = days();
    if (!s.length) return 'sin días';
    if (s.length === 7) return 'toda la semana';
    var contiguous = s.every(function (d, i) { return i === 0 || d === s[i - 1] + 1; });
    if (contiguous && s.length > 2) return lc(DAYS[s[0]]) + ' a ' + lc(DAYS[s[s.length - 1]]);
    return listJoin(s.map(function (d) { return lc(DAYS[d]); }));
  }
  function usesLine(slug, w) {
    var p = porOf(slug, w); if (!p) return '';
    if (p.kind === 'extra') return 'Una tanda para la semana, ' + plural(p.portions, 'porción', 'porciones');
    return plural(p.meals, 'comida', 'comidas') + ', ' + plural(p.portions, 'porción', 'porciones');
  }

  /* ---------- sesión de preparar: pasos y tiempos ---------- */
  function prepMin(slug, factor) { return Math.round((HANDS[slug] || 15) * (0.75 + 0.25 * Math.max(1, factor || 1))); }
  function sessionSteps(w) {
    if (!S.picks.length) { var e = []; e.end = 0; return e; }
    var steps = [], t = 0;
    var toolUse = {};
    w.mise.forEach(function (m) {
      (TOOLS[m.recipeSlug || 'base'] || []).forEach(function (tl) { (toolUse[tl] = toolUse[tl] || []).push(m.base ? 'todo' : lc(m.title)); });
    });
    steps.push({ id: 'utensilios', title: 'Alista tus utensilios', hands: 5, alone: 0,
      why: 'Ten todo a la mano antes de prender el fogón: así no paras a buscar nada a mitad de una receta.',
      tools: Object.keys(toolUse).map(function (k) { return { name: k, for: toolUse[k] }; }) });
    w.mise.forEach(function (m) {
      var slug = m.recipeSlug || 'base', p = m.recipeSlug ? porOf(m.recipeSlug, w) : null;
      var al = ALONE[slug] || [0, ''];
      steps.push({ id: 'm-' + slug, slug: m.recipeSlug, title: m.title, base: m.base, hands: m.base ? HANDS.base : prepMin(slug, p && p.factor),
        alone: al[0], aloneWhere: al[1], why: WHY[slug] || '', items: m.items, tips: m.tips, batchNote: m.batchNote,
        tools: (TOOLS[slug] || []).map(function (k) { return { name: k }; }) });
    });
    steps.push({ id: 'guardar', title: 'Guarda y etiqueta', hands: 15, alone: 0,
      why: 'Todo se guarda frío. Etiqueta cada recipiente con el nombre y el día: el miércoles no tendrás que adivinar.',
      keep: S.picks.map(function (s) { return { slug: s, title: R[s].title, fridge: C.es(R[s].conservation.fridge), freezer: C.es(R[s].conservation.freezer) }; }) });
    var end = 0;
    steps.forEach(function (s, i) { s.i = i; s.start = t; t += s.hands; end = Math.max(end, t, s.start + s.hands + s.alone); });
    steps.end = end;
    return steps;
  }

  /* ---------- etapas del ritual (cinta de 01) ---------- */
  function stages() {
    var w = week(), have = bag(w), steps = w.steps;
    var doneSteps = steps.filter(function (s) { return S.done[s.id]; }).length;
    var armedN = w.P.filter(function (p) { return S.armed[p.key] && MEAL_COMPS.some(function (c) { return p.items[c.id]; }); }).length;
    /* Sin recetas, cada etapa dice en una línea qué va a pasar en ella */
    var st = [
      { id: 'planear', name: 'Planear', ic: 'plan', href: 'semana.html', done: S.confirmed && S.picks.length > 0,
        line: S.picks.length ? plural(S.picks.length, 'receta', 'recetas') + ', ' + plural(w.comidas, 'comida', 'comidas') : 'Elige tus recetas' },
      { id: 'comprar', name: 'Comprar', ic: 'bag', href: 'mercado.html', done: w.items > 0 && have >= w.items,
        line: !S.picks.length ? 'Sale de tus recetas' : !w.items ? 'Sin lista todavía' : have >= w.items ? 'Mercado completo' : !have ? plural(w.items, 'cosa', 'cosas') + ' en la lista' : 'Te faltan ' + (w.items - have) + ' de ' + w.items },
      { id: 'preparar', name: 'Preparar', ic: 'pot', href: 'preparar.html', done: steps.length > 0 && doneSteps >= steps.length,
        line: !steps.length ? 'Cocinas el domingo' : doneSteps >= steps.length ? 'Semana cocinada' : doneSteps ? 'Paso ' + (Math.min(S.step, steps.length - 1) + 1) + ' de ' + steps.length : steps.length + ' pasos, ' + hm(w.mins) },
      { id: 'armar', name: 'Armar', ic: 'plate', href: 'armar.html', done: w.comidas > 0 && armedN >= w.comidas,
        line: armedN ? armedN + ' de ' + w.comidas + ' armadas' : '≈ 10 min por comida' }
    ];
    var now = st.filter(function (s) { return !s.done; })[0] || st[3], seen = false;
    now.now = true;
    st.forEach(function (s) { if (s.now) seen = true; else if (seen && !s.done) s.later = true; });
    return st;
  }
  function header() {
    var st = stages();
    var pageStage = { semana: 'planear', mercado: 'comprar', preparar: 'preparar', armar: 'armar' }[PAGE];
    var w = week(), n = S.picks.length;
    /* La columna de tu semana: la marca, el recetario y los cuatro pasos del ritual con sus cuentas.
       Bajo Planear van tus recetas: lo que eliges en el índice aparece aquí. */
    var picks;
    if (n) {
      var gaps = plateCheck(w).filter(function (x) { return !x.ok && x.c.meal; });
      picks = '<ul class="picks" aria-label="Tus recetas">' + ORDER.filter(function (s) { return S.picks.indexOf(s) !== -1; }).map(function (s) {
        var p = porOf(s, w), line = p ? (p.kind === 'extra' ? 'Una tanda para la semana' : plural(p.meals, 'comida', 'comidas')) : 'En ninguna comida';
        return '<li data-pk="' + s + '">' + ph(s, 'ph--xs') + '<span class="pk-t"><a href="receta.html?r=' + s + '">' + esc(R[s].title) + '</a><span>' + esc(line) + '</span></span>' +
          '<button type="button" class="icon-btn" data-pick="' + s + '" aria-pressed="true" aria-label="Quitar ' + esc(R[s].title) + ' de tu semana">' + ico('clear') + '</button></li>';
      }).join('') + '</ul>' +
        (gaps.length ? '<p class="gaps">' + gaps.map(function (x) { return '<a href="index.html?tipo=' + x.c.id + '#indice">' + x.label + '</a>'; }).join('') + '</p>' : '');
    } else {
      picks = '<ul class="picks picks--ghost" aria-label="Lo que lleva tu semana">' + MEAL_COMPS.map(function (c) {
        return '<li><a href="index.html?tipo=' + c.id + '#indice"><span class="slot-ghost" aria-hidden="true"></span><span class="pk-t"><b>' + c.col + '</b><span>' + GUIDE[c.id][0] + '</span></span></a></li>';
      }).join('') + '</ul>';
    }
    var steps = '<ol class="ritual">' + st.map(function (s, i) {
      var cls = s.now ? 'is-now' : s.done ? 'is-done' : s.later ? 'is-later' : '';
      return '<li class="' + cls + '"><a class="stage" href="' + s.href + '"' + (pageStage === s.id ? ' aria-current="page"' : '') + '>' +
        '<span class="num" aria-hidden="true">' + (s.done && !s.now ? ico('check') : i + 1) + '</span><span class="st-txt"><b>' + s.name + '</b><span class="st-line">' + esc(s.line) + '</span></span>' +
        (s.now ? '<span class="sr">(vas aquí)</span>' : (s.done ? '<span class="sr">(listo)</span>' : '')) + '</a>' +
        (s.id === 'planear' ? picks : '') + '</li>';
    }).join('') + '</ol>';
    var size = '<div class="wk-size"><p>' + esc(sizePhrase()) + '. <a href="semana.html#ajustes">Cambiar</a></p>' +
      '<div class="stepper" role="group" aria-label="Comensales"><button type="button" data-com="-1" aria-label="Un comensal menos">' + ico('minus') + '</button><output aria-live="polite">' + plural(S.comensales, 'comensal', 'comensales') + '</output><button type="button" data-com="1" aria-label="Un comensal más">' + ico('plus') + '</button></div></div>';
    var colls = n ? '' : '<div class="rail-colls"><p>¿Prefieres partir de algo?</p>' + COLLECTIONS.map(function (k) {
      return '<button class="btn btn--sm btn--line" type="button" data-coll="' + k.id + '">' + esc(k.name) + '</button>';
    }).join('') + '</div>';
    var rail = '<a class="skip" href="#main">Saltar al contenido</a><div class="rail-in">' +
      '<a class="logo" href="index.html"><img src="../shared/img/naella-iso.png" alt="">naella</a>' +
      '<nav class="rail-nav" aria-label="Recetario"><a href="index.html#indice"' + (PAGE === 'recetas' || PAGE === 'receta' ? ' aria-current="page"' : '') + '>' + ico('search') + 'Buscar recetas</a></nav>' +
      '<section class="wk" aria-labelledby="h-wk"><h2 id="h-wk">Tu semana</h2>' + size +
      '<nav aria-label="Tu semana, paso a paso">' + steps + '</nav>' + colls +
      (n ? '<a class="btn btn--main btn--full" href="semana.html">Ver tu semana día por día</a>' : '') + '</section></div>';
    var h = document.getElementById('top');
    h.innerHTML = rail;
  }
  function sizePhrase(withCom) {
    var m = meals().map(function (x) { return lc(MEALS[x]); }), d = daysPhrase();
    return (withCom ? plural(S.comensales, 'comensal', 'comensales') + ', ' + d : d.charAt(0).toUpperCase() + d.slice(1)) + ', ' + listJoin(m);
  }

  /* ---------- acciones comunes ---------- */
  function togglePick(slug) {
    var i = S.picks.indexOf(slug);
    if (i === -1) S.picks.push(slug); else S.picks.splice(i, 1);
    save();
  }
  var toastTimer = null, undoFn = null;
  function toast(msg, undo) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" data-undo>Deshacer</button>' : '');
    t.hidden = false; undoFn = undo || null;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 7000);
  }
  function rerender(focusSel) {
    _cache = null;
    header(); PAGES[PAGE]();
    if (focusSel) { var f = document.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
  }
  /* Llegar: lo que agregas entra a tu semana, en la columna de la izquierda, y la foto se marca.
     Solo transform y opacity; con movimiento reducido no se anima (el CSS también lo apaga). */
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function serve(sel) {
    if (REDUCED) return;
    var els = document.querySelectorAll(sel);
    Array.prototype.forEach.call(els, function (el, i) { el.style.setProperty('--i', Math.min(i, 20)); el.classList.add('serve'); });
  }
  function serveSlug(slug) {
    serve('.picks [data-pk="' + slug + '"], .tile[data-pk="' + slug + '"] .tag');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]');
    if (b) {
      var slug = b.getAttribute('data-pick'), adding = S.picks.indexOf(slug) === -1, inRail = !!b.closest('.rail-in');
      togglePick(slug);
      rerender(inRail ? '#h-wk' : '[data-pick="' + slug + '"]:not(.icon-btn)');
      if (adding) serveSlug(slug);
      else if (inRail) toast(R[slug].title + ' salió de tu semana.', function () { S.picks.push(slug); save(); rerender(); });
      return;
    }
    var u = e.target.closest('[data-undo]');
    if (u && undoFn) { undoFn(); document.getElementById('toast').hidden = true; return; }
    var r = e.target.closest('[data-reset]');
    if (r) {
      var kind = r.getAttribute('data-reset'), before = clone(S);
      S = clone(kind === 'example' ? EXAMPLE : EMPTY);
      save(); rerender(); window.scrollTo({ top: 0 });
      toast(kind === 'example' ? 'Estás viendo una semana de ejemplo con 5 recetas.' : 'Vaciaste tu semana.', function () { S = before; save(); rerender(); });
    }
  });
  function pickBtn(slug, small) {
    var on = S.picks.indexOf(slug) !== -1;
    return '<button type="button" class="btn ' + (on ? 'btn--on ' : 'btn--main ') + (small ? 'btn--sm' : '') + '" data-pick="' + slug + '" aria-pressed="' + on + '">' + (on ? ico('check') + 'En tu semana' : ico('plus') + 'Agregar a tu semana') + '</button>';
  }
  function footer() {
    return '<footer class="foot"><p>Los minutos de trabajo, de cocción y de armado son aproximados (≈).</p><div class="foot-act">' +
      (S.picks.length ? '<button class="btn btn--sm btn--quiet" type="button" data-reset="empty">Vaciar tu semana</button>' : '') +
      '<button class="btn btn--sm btn--quiet" type="button" data-reset="example">Ver con una semana de ejemplo</button></div></footer>';
  }

  /* Estado vacío de las páginas del ritual: qué falta, qué va a aparecer aquí y el camino de vuelta a las recetas */
  function emptyBlock(o) {
    return '<section class="void" aria-labelledby="h-empty"><div class="empty-say"><h2 id="h-empty">' + o.title + '</h2>' +
      '<p class="missing">' + o.missing + '</p><p>' + o.text + '</p>' +
      '<div class="actions"><a class="btn btn--main" href="index.html#indice">Buscar recetas</a><a class="btn btn--line" href="index.html#colecciones">Partir de una colección</a></div></div>' +
      '<div class="empty-show"><h3>' + o.showTitle + '</h3>' + o.show + '</div></section>';
  }

  /* =================== páginas =================== */
  var PAGES = {};

  /* ---------- inicio: el índice (una frase que filtra + todas las fotos) ---------- */
  var KIND = { protein: 'Proteína', grain: 'Base', vegetable: 'Vegetal', sauce: 'Salsa', dressing: 'Aderezo', dessert: 'Postre', hydration: 'Bebida' };
  var F = readF();
  function fsel(k) {
    var fc = FACETS[k], v = F[k] || '';
    return '<label class="sr" for="f-' + k + '">' + fc.label + '</label><span class="blank' + (v ? ' is-set' : '') + '"><select id="f-' + k + '" data-f="' + k + '">' +
      '<option value=""' + (v ? '' : ' selected') + '>' + esc(fc.any) + '</option>' +
      fc.opts.map(function (o) {
        var n = ORDER.filter(function (s) { var g = Object.assign({}, F); g[k] = o[0]; return matches(s, g); }).length;
        return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + (n ? '' : ' disabled') + '>' + esc(o[1]) + (n ? '' : ' (ninguna)') + '</option>';
      }).join('') + '</select>' + ico('down') + '</span>';
  }
  function tile(s) {
    var r = R[s], on = S.picks.indexOf(s) !== -1, al = ALONE[s] || [0, ''];
    return '<li class="tile' + (on ? ' is-on' : '') + '" data-pk="' + s + '">' +
      '<a class="tile-ph" href="receta.html?r=' + s + '" tabindex="-1" aria-hidden="true">' + '<img src="' + img(s) + '" alt="" width="636" height="900" loading="lazy">' +
      (on ? '<span class="tag">' + ico('check') + 'En tu semana</span>' : '') + '</a>' +
      '<p class="kind">' + KIND[r.category] + '</p><h3><a href="receta.html?r=' + s + '">' + esc(r.title) + '</a></h3>' +
      '<ul class="tfacts"><li class="cold">' + ico('fridge') + '≈ ' + fridgeDays(s) + ' días en la nevera</li>' +
      '<li class="heat">' + ico('flame') + C.approx(HANDS[s] || 15) + ' de trabajo</li>' +
      (al[0] >= 25 ? '<li>' + ico('clock') + C.approx(al[0]) + ' se cocina sola</li>' : '') + '</ul>' +
      pickBtn(s, true) + '</li>';
  }
  PAGES.recetas = function () {
    var w = week(), n = S.picks.length, list = ORDER.filter(function (s) { return matches(s, F); });
    var active = FACET_KEYS.filter(function (k) { return F[k]; });
    var any = active.length || F.modo;
    var lead = n ? 'Tienes ' + plural(n, 'receta', 'recetas') + ' en tu semana. Sigue buscando o mira tu semana día por día.' :
      'Elige recetas: Naella las reparte en tus comidas, suma el mercado y ordena tu domingo.';
    var band = '<section class="band" aria-labelledby="h-home"><h1 id="h-home">¿Qué cocinas este domingo?</h1><p class="lead">' + lead + '</p>' +
      '<form class="frase" id="frase" role="search" aria-label="Buscar recetas" onsubmit="return false"><p>Busco ' + fsel('tipo') + ' con ' + fsel('con') + ', que aguante ' + fsel('dura') + ' en la nevera y me dé ' + fsel('manos') + '.</p></form>' +
      '<div class="atajos" role="group" aria-labelledby="l-atajos"><span id="l-atajos">Atajos</span>' + SHORTCUTS.map(function (sc) {
        var on = Object.keys(sc.set).every(function (k) { return F[k] === sc.set[k]; }) && Object.keys(F).length === Object.keys(sc.set).length;
        return '<button type="button" class="chip" data-short="' + sc.id + '" aria-pressed="' + on + '">' + esc(sc.name) + '</button>';
      }).join('') + '</div></section>';
    var chips = active.map(function (k) {
      return '<button type="button" class="fchip" data-fdrop="' + k + '" aria-label="Quitar: ' + esc(chipLabel(k, F[k])) + '">' + esc(chipLabel(k, F[k])) + ico('clear') + '</button>';
    }).join('') + (F.modo ? '<button type="button" class="fchip" data-fdrop="modo" aria-label="Quitar: ' + esc(MODES[F.modo].chip) + '">' + esc(MODES[F.modo].chip) + ico('clear') + '</button>' : '');
    var resbar = '<div class="resbar" id="indice" tabindex="-1"><p class="count" aria-live="polite"><b>' + (any ? plural(list.length, 'receta', 'recetas') + ' de ' + ORDER.length : 'Las ' + ORDER.length + ' recetas') + '</b>' +
      (any ? '' : ', en el orden en que se arma un plato') + '</p>' + (chips ? '<div class="fchips">' + chips + '</div>' : '') +
      (any ? '<button type="button" class="btn btn--sm btn--quiet" data-fclear>Ver todas</button>' : '') + '<a class="up" href="#frase">' + ico('search') + 'Cambiar la búsqueda</a></div>';
    var grid = list.length ? '<ul class="grid" aria-label="Recetas">' + list.map(tile).join('') + '</ul>' :
      '<div class="none"><h2>Ninguna receta cumple todo eso</h2><p>Quita una condición y vuelve a mirar.</p><div class="actions">' + chips + '</div></div>';
    var colls = '<section id="colecciones" class="colls" aria-labelledby="h-coll"><h2 id="h-coll">O parte de una colección</h2><p>Un grupo de recetas que ya funcionan juntas. Reemplaza tus recetas, y puedes deshacerlo.</p><ul>' +
      COLLECTIONS.map(function (k) {
        return '<li class="coll"><img src="' + img(k.cover) + '" alt="" loading="lazy"><div><h3>' + esc(k.name) + '</h3><p>' + esc(k.kind) + '. ' + esc(k.text) + '</p>' +
          '<button type="button" class="btn btn--sm btn--line" data-coll="' + k.id + '">Usar estas ' + k.picks.length + ' recetas</button></div></li>';
      }).join('') + '</ul></section>';
    main.innerHTML = band + resbar + grid + colls + footer();
  };
  function refilter(focusSel) {
    writeF(F); rerender(focusSel);
  }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('select[data-f]')) {
      var k = t.getAttribute('data-f');
      if (t.value) F[k] = t.value; else delete F[k];
      refilter('#f-' + k);
    }
  });
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-short]'))) {
      var sc = SHORTCUTS.filter(function (x) { return x.id === t.getAttribute('data-short'); })[0];
      F = t.getAttribute('aria-pressed') === 'true' ? {} : Object.assign({}, sc.set);
      refilter('[data-short="' + sc.id + '"]');
      return;
    }
    if ((t = e.target.closest('[data-fdrop]'))) { delete F[t.getAttribute('data-fdrop')]; refilter('#indice'); return; }
    if ((t = e.target.closest('[data-fclear]'))) { F = {}; refilter('#indice'); return; }
    var k = e.target.closest('[data-coll]');
    if (k) {
      var col = COLLECTIONS.filter(function (x) { return x.id === k.getAttribute('data-coll'); })[0];
      var prev = S.picks.slice(), prevOv = clone(S.ov);
      S.picks = col.picks.slice(); S.ov = {}; save(); rerender('#h-wk');
      serve('.picks li');
      toast('Tu semana ahora tiene las ' + col.picks.length + ' recetas de ' + col.name + '.', function () { S.picks = prev; S.ov = prevOv; save(); rerender(); });
    }
  });

  /* ---------- receta: foto y nombre a la par, los datos de la tanda en una franja, y saltos dentro de la página ---------- */
  PAGES.receta = function () {
    var slug = q('r'); if (!R[slug]) slug = 'tinga-de-pollo';
    var w = week(), r = C.recipe(slug, w.plan), comp = compOf(slug), p = porOf(slug, w), on = S.picks.indexOf(slug) !== -1, al = ALONE[slug] || [0, ''];
    document.title = r.title + ' · Naella';
    var uses = '';
    if (on && p && p.kind === 'comida') {
      var ds = {}; p.uses.forEach(function (u) { ds[u.day] = (ds[u.day] || 0) + 1; });
      uses = '<div class="uses"><p><strong>En tu semana: ' + plural(p.meals, 'comida', 'comidas') + '</strong>. ' + p.meals + ' × ' + plural(S.comensales, 'comensal', 'comensales') + ' = ' + plural(p.portions, 'porción', 'porciones') + '.</p>' +
        '<ul class="daydots" aria-label="Días en que la comes">' + DAYS.map(function (d, i) {
          return '<li class="' + (ds[d] ? 'is-on' : 'is-off') + '"><abbr title="' + d + '">' + SHORT[i] + '</abbr><span class="sr">' + (ds[d] ? ': ' + plural(ds[d], 'comida', 'comidas') : ': no') + '</span>' + (ds[d] > 1 ? '<span aria-hidden="true"> ×' + ds[d] + '</span>' : '') + '</li>';
        }).join('') + '</ul><p class="small">' + esc(r.batchNote) + ' <a href="semana.html">Cambiar en qué comidas va</a></p></div>';
    } else if (on && p) {
      uses = '<div class="uses"><p><strong>En tu semana: una tanda</strong> para acompañar cualquier comida, ' + plural(p.portions, 'porción', 'porciones') + '.</p><p class="small">' + esc(r.batchNote) + '</p></div>';
    } else if (on) {
      uses = '<div class="uses"><p><strong>Está en tu semana, pero no va en ninguna comida.</strong> <a href="semana.html">Ponla en un día</a>.</p></div>';
    } else {
      uses = '<div class="uses"><p>Ves la receta base, para ' + plural(r.yield || r.portions, 'porción', 'porciones') + '. Al agregarla a tu semana, las cantidades se ajustan a tus comidas y comensales.</p></div>';
    }
    var quick = '<dl class="quick">' +
      '<div class="heat"><dt>' + ico('flame') + 'Trabajo</dt><dd>' + C.approx(HANDS[slug] || 15) + '</dd></div>' +
      '<div><dt>' + ico('clock') + 'Sola</dt><dd>' + (al[0] ? C.approx(al[0]) : 'No hace falta') + '</dd></div>' +
      '<div class="cold"><dt>' + ico('fridge') + 'Nevera</dt><dd>≈ ' + fridgeDays(slug) + ' días</dd></div>' +
      '<div class="cold"><dt>' + ico('snow') + 'Congelador</dt><dd>' + freezeTxt(slug) + '</dd></div></dl>';
    var mates = combosFor(slug).slice(0, 4);
    if (mates.length < 4) recipesOf(comp.id === 'proteinas' ? COMP[1] : COMP[0]).concat(recipesOf(COMP[2])).forEach(function (x) { if (mates.length < 4 && mates.indexOf(x.slug) === -1 && x.slug !== slug) mates.push(x.slug); });
    var sib = recipesOf(comp), si = sib.map(function (x) { return x.slug; }).indexOf(slug);
    var prev = sib[(si - 1 + sib.length) % sib.length], next = sib[(si + 1) % sib.length];
    main.innerHTML = '<div class="page">' +
      '<p class="back"><a href="index.html#indice">' + ico('back') + 'Volver a buscar recetas</a></p>' +
      '<div class="rec-top"><div class="rec-ph">' + ph(slug, '', null, r.title) + '</div><div class="rec-say">' +
      '<p class="kind">' + KIND[R[slug].category] + '</p><h1>' + esc(r.title) + '</h1><p class="desc">' + esc(r.description) + '</p>' + quick + uses +
      '<div class="actions">' + pickBtn(slug) + (on ? '<a class="btn btn--line" href="semana.html">Ver tu semana</a>' : '') + '</div>' +
      '<nav class="jump" aria-label="En esta receta"><span>Ir a</span><a href="#h-ing">Ingredientes</a><a href="#h-st">Paso a paso</a><a href="#h-keep">Cómo guardarla</a><a href="#h-comb">Combina con</a></nav>' +
      '</div></div>' +
      '<div class="rec-body"><section aria-labelledby="h-ing" class="stick"><h2 id="h-ing">Ingredientes</h2><p class="small">' + (on && r.inPlan ? 'Para tus ' + plural(r.portions, 'porción', 'porciones') : 'Receta base, ' + plural(r.yield || r.portions, 'porción', 'porciones')) + '</p><ul class="ing">' +
      r.ingredients.map(function (i) { return '<li><span>' + esc(i.name) + (i.note ? ', ' + esc(i.note) : '') + '</span><b>' + esc(i.amount || '') + '</b></li>'; }).join('') +
      '</ul></section><section aria-labelledby="h-st"><h2 id="h-st">Paso a paso</h2><ol class="steps">' + r.steps.map(function (s) { return '<li><p>' + esc(s) + '</p></li>'; }).join('') + '</ol>' +
      (r.notes ? '<p class="note">' + esc(C.es(r.notes)) + '</p>' : '') +
      '<div class="keep"><h2 id="h-keep">Cómo guardarla</h2><div class="keep-2"><div class="cold"><h3>' + ico('fridge') + 'En la nevera</h3><p>' + esc(r.conservation.fridge) + '</p></div><div class="cold"><h3>' + ico('snow') + 'En el congelador</h3><p>' + esc(r.conservation.freezer) + '</p></div></div></div></section></div>' +
      '<section class="mates" aria-labelledby="h-comb"><h2 id="h-comb">Combina con</h2><p>' + (combosFor(slug).length ? 'Lo que Dani sirve con ' + esc(lc(r.title)) + ' en su planeador.' : 'Para completar el plato.') + '</p>' +
      '<ul class="grid grid--4">' + mates.map(tile).join('') + '</ul></section>' +
      '<nav class="pn" aria-label="Más recetas de este tipo"><a href="receta.html?r=' + prev.slug + '">' + ico('back') + esc(prev.title) + '</a><a href="receta.html?r=' + next.slug + '">' + esc(next.title) + ico('next') + '</a></nav></div>' + footer();
  };

  /* ---------- tu semana: el reparto día por día (S15) ---------- */
  function slotSelect(p, c) {
    var cur = p.items[c.id] || '', mine = S.picks.filter(function (s) { return compOf(s).id === c.id; });
    var others = recipesOf(c).filter(function (r) { return mine.indexOf(r.slug) === -1; });
    var id = 'sel-' + p.key + '-' + c.id;
    return '<div class="slot" data-comp="' + c.id + '">' + (cur ? ph(cur, 'ph--xs') : emptyPlate(c.id)) +
      '<div class="sel"><label for="' + id + '">' + c.col + '<span class="sr">, ' + esc(lc(MEALS[p.m]) + ' del ' + lc(DAYS[p.d])) + '</span></label><select id="' + id + '" data-slot="' + p.key + '" data-comp="' + c.id + '" class="' + (p.mine[c.id] ? 'mine' : '') + (cur ? '' : ' none') + '">' +
      '<option value=""' + (cur ? '' : ' selected') + '>Sin ' + c.one + '</option>' +
      (mine.length ? '<optgroup label="Tus ' + c.few + '">' + mine.map(function (s) { return '<option value="' + s + '"' + (s === cur ? ' selected' : '') + '>' + esc(R[s].title) + '</option>'; }).join('') + '</optgroup>' : '') +
      (others.length ? '<optgroup label="Agregar otra receta">' + others.map(function (r) { return '<option value="' + r.slug + '">' + esc(r.title) + '</option>'; }).join('') + '</optgroup>' : '') +
      '</select>' + ico('down') + '</div></div>';
  }
  PAGES.semana = function () {
    var w = week(), P = w.P, hasOv = Object.keys(S.ov).length > 0, n = S.picks.length, slots = P.length;
    var ajustes = '<section class="ajustes" id="ajustes" aria-label="Qué planeas">' +
      '<fieldset><legend>Comensales</legend><div class="stepper"><button type="button" data-com="-1" aria-label="Un comensal menos">' + ico('minus') + '</button><output aria-live="polite">' + S.comensales + '</output><button type="button" data-com="1" aria-label="Un comensal más">' + ico('plus') + '</button></div></fieldset>' +
      '<fieldset><legend>Días que planeas</legend><div class="days">' + DAYS.map(function (d, i) {
        return '<label class="day"><input type="checkbox" data-pday="' + i + '"' + (S.days.indexOf(i) !== -1 ? ' checked' : '') + ' aria-label="' + d + '">' + SHORT[i] + '</label>';
      }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Comidas que planeas</legend><div class="days">' + MEALS.map(function (m, i) {
        return '<label class="day"><input type="checkbox" data-pmeal="' + i + '"' + (S.meals.indexOf(i) !== -1 ? ' checked' : '') + '>' + m + '</label>';
      }).join('') + '</div></fieldset></section>';
    var rows = DAYS.map(function (dname, d) {
      if (S.days.indexOf(d) === -1) {
        return '<section class="day-row is-off" aria-label="' + dname + '"><div class="dh"><h2>' + dname + '</h2></div><div class="off"><p>No planeas este día.</p><button type="button" class="btn btn--sm btn--quiet" data-pday-on="' + d + '">Planear el ' + lc(dname) + '</button></div></section>';
      }
      var mine = P.filter(function (x) { return x.d === d; });
      var otherDays = days().filter(function (x) { return x !== d; });
      var copy = otherDays.length ? '<details class="copy"><summary class="btn btn--sm btn--quiet">' + ico('copy') + 'Copiar a otros días</summary>' +
        '<div class="copy-pop" role="group" aria-label="Copiar el ' + lc(dname) + '"><p>Las comidas del ' + lc(dname) + ' reemplazan las de los días que marques.</p><div class="days">' +
        otherDays.map(function (x) { return '<label class="day"><input type="checkbox" data-copyto="' + x + '" aria-label="' + DAYS[x] + '">' + SHORT[x] + '</label>'; }).join('') +
        '</div><button type="button" class="btn btn--main btn--sm" data-copy="' + d + '">Copiar el ' + lc(dname) + '</button></div></details>' : '';
      return '<section class="day-row" aria-labelledby="d-' + d + '"><div class="dh"><h2 id="d-' + d + '" tabindex="-1">' + dname + '</h2>' + copy + '</div>' +
        '<div class="meals" style="--n:' + mine.length + '">' + mine.map(function (cell) {
          var empty = !MEAL_COMPS.some(function (c) { return cell.items[c.id]; });
          var miss = MEAL_COMPS.filter(function (c) { return !cell.items[c.id]; });
          var touched = MEAL_COMPS.some(function (c) { return cell.mine[c.id]; });
          var note = empty ? 'Vacía' : miss.length ? 'Falta ' + miss[0].un + ' ' + miss[0].one : touched ? 'Elegida por ti' : 'Repartida por Naella';
          return '<article class="meal' + (touched ? ' is-mine' : '') + (empty ? ' is-empty' : '') + '"><div class="meal-h"><h3>' + MEALS[cell.m] + '</h3><span class="meal-note">' + note + '</span>' +
            '<button type="button" class="icon-btn" data-clear="' + cell.key + '" aria-label="Vaciar ' + lc(MEALS[cell.m]) + ' del ' + lc(dname) + '" title="Vaciar esta comida"' + (empty ? ' disabled' : '') + '>' + ico('clear') + '</button></div>' +
            MEAL_COMPS.map(function (c) { return slotSelect(cell, c); }).join('') + '</article>';
        }).join('') + '</div></section>';
    }).join('');
    var recs = '<section class="queda" aria-labelledby="h-queda"><h2 id="h-queda">Tus recetas en la semana</h2><ul class="mine-recs">' + ORDER.filter(function (s) { return S.picks.indexOf(s) !== -1; }).map(function (s) {
        var po = porOf(s, w), line = po ? (po.kind === 'extra' ? 'Una tanda, ' + plural(po.portions, 'porción', 'porciones') : usesLine(s, w)) : '';
        return '<li>' + ph(s, 'ph--xs') + '<div><a href="receta.html?r=' + s + '">' + esc(R[s].title) + '</a><span class="' + (po ? '' : 'zero') + '">' + (line || 'En ninguna comida') + '</span></div></li>';
      }).join('') + '</ul></section>';
    var sum = '<div class="queda-line" aria-live="polite"><p><b>Así queda:</b> ' + summarySentence(w) + '</p>' + checkHTML(w, 'index.html') + '</div>';
    var ghost = '<ul class="ghost-week">' + days().map(function (d) {
      return '<li><b>' + DAYS[d] + '</b><span class="gw-meals">' + meals().map(function (m) {
        return '<span class="gw-meal">' + MEALS[m] + '</span>';
      }).join('') + '</span></li>';
    }).join('') + '</ul><p class="small">Cada comida lleva una proteína, una base y un vegetal. Cambia arriba los días y las comidas, y esto se ajusta.</p>';
    main.innerHTML = '<div class="page"><div class="page-head"><div><h1>Tu semana, día por día</h1>' +
      (n ? '<p>Naella reparte tus ' + plural(n, 'receta', 'recetas') + ' en las comidas. Cambia lo que quieras: cada cambio rehace la lista de mercado y el orden para cocinar.</p>' :
        '<p>Aquí decides qué comes cada día. Primero marca para cuántos cocinas y qué días y comidas planeas.</p>') + '</div>' +
      (n ? '<div class="actions"><a class="btn btn--line" href="index.html#indice">Buscar más recetas</a><a class="btn btn--main" href="mercado.html" data-confirm>Listo, a la lista de mercado</a></div>' : '') + '</div>' +
      ajustes + (n ? sum + '<div class="board-top"><p>' + (hasOv ? 'Las comidas con borde grueso las elegiste tú.' : 'Todo lo repartió Naella. Cambia cualquier comida con sus listas.') + '</p>' +
        (hasOv ? '<button type="button" class="btn btn--sm btn--quiet" data-unov>Volver al reparto de Naella</button>' : '') + '</div><div class="week">' + rows + '</div>' + recs :
        emptyBlock({ title: 'Tus ' + plural(slots, 'comida está', 'comidas están') + ' por llenar', missing: 'Faltan tus recetas.',
          text: 'Elige las que vas a cocinar el domingo y Naella las reparte en estos días. Después cambias lo que quieras, comida por comida.',
          showTitle: 'Lo que vas a llenar', show: ghost })) + '</div>' + footer();
  };
  function setOv(key, comp, val) { S.ov[key] = S.ov[key] || {}; S.ov[key][comp] = val; }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('select[data-slot]')) {
      var v = t.value, key = t.getAttribute('data-slot'), comp = t.getAttribute('data-comp');
      if (v && S.picks.indexOf(v) === -1) { S.picks.push(v); toast(R[v].title + ' entró a tu semana.'); }
      setOv(key, comp, v); save(); rerender('#' + CSS.escape(t.id));
    } else if (t.matches('[data-pday]')) {
      var d = +t.getAttribute('data-pday'), i = S.days.indexOf(d);
      if (!t.checked && S.days.length === 1) { t.checked = true; toast('Planea al menos un día.'); return; }
      if (t.checked && i === -1) S.days.push(d); else if (!t.checked && i !== -1) S.days.splice(i, 1);
      save(); rerender('[data-pday="' + d + '"]');
    } else if (t.matches('[data-pmeal]')) {
      var m = +t.getAttribute('data-pmeal'), j = S.meals.indexOf(m);
      if (!t.checked && S.meals.length === 1) { t.checked = true; toast('Planea al menos una comida al día.'); return; }
      if (t.checked && j === -1) S.meals.push(m); else if (!t.checked && j !== -1) S.meals.splice(j, 1);
      save(); rerender('[data-pmeal="' + m + '"]');
    } else if (t.matches('[data-have]')) {
      S.bag = S.bag || {}; if (t.checked) S.bag[t.getAttribute('data-have')] = 1; else delete S.bag[t.getAttribute('data-have')];
      save(); rerender('[data-have="' + CSS.escape(t.getAttribute('data-have')) + '"]');
    } else if (t.matches('[data-hidehave]')) {
      S.hideHave = t.checked; save(); rerender('[data-hidehave]');
    } else if (t.matches('[data-tool]')) {
      S.tools[t.getAttribute('data-tool')] = t.checked; save();
    }
  });
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-com]'))) {
      S.comensales = Math.max(1, Math.min(8, S.comensales + +t.getAttribute('data-com'))); save(); rerender('[data-com="' + t.getAttribute('data-com') + '"]');
    } else if ((t = e.target.closest('[data-clear]'))) {
      var key = t.getAttribute('data-clear'); MEAL_COMPS.forEach(function (c) { setOv(key, c.id, ''); }); save();
      rerender('select[data-slot="' + key + '"]');
    } else if ((t = e.target.closest('[data-copy]'))) {
      var from = +t.getAttribute('data-copy'), pop = t.closest('.copy-pop');
      var to = Array.prototype.map.call(pop.querySelectorAll('[data-copyto]:checked'), function (x) { return +x.getAttribute('data-copyto'); });
      if (!to.length) { toast('Marca a qué días quieres copiar el ' + lc(DAYS[from]) + '.'); return; }
      var P = week().P;
      to.forEach(function (d) {
        meals().forEach(function (m) {
          var src = P.filter(function (p) { return p.d === from && p.m === m; })[0];
          MEAL_COMPS.forEach(function (c) { setOv(d + '-' + m, c.id, src.items[c.id] || ''); });
        });
      });
      save(); rerender('#d-' + from);
      toast('Copiaste el ' + lc(DAYS[from]) + ' a ' + listJoin(to.map(function (d) { return lc(DAYS[d]); })) + '.');
    } else if ((t = e.target.closest('[data-unov]'))) {
      var prev = clone(S.ov); S.ov = {}; save(); rerender();
      toast('Volviste al reparto de Naella.', function () { S.ov = prev; save(); rerender(); });
    } else if ((t = e.target.closest('[data-pday-on]'))) {
      S.days.push(+t.getAttribute('data-pday-on')); save(); rerender('#d-' + t.getAttribute('data-pday-on'));
    } else if ((t = e.target.closest('[data-confirm]'))) {
      S.confirmed = true; save();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('details.copy[open]').forEach(function (d) { d.open = false; d.querySelector('summary').focus(); });
  });

  /* ---------- lista de mercado ---------- */
  PAGES.mercado = function () {
    var w = week(), have = bag(w), left = w.items - have;
    var carn = porOf('carnitas-de-cerdo-express', w), bond = null;
    if (carn) w.market.forEach(function (s) { s.items.forEach(function (it) { if (/bondiola/i.test(it.name)) bond = it.total; }); });
    function sid(s) { return 'mk-' + s.section.replace(/\W+/g, '-'); }
    if (!w.items) {
      var ghost = '<ul class="ghost-list">' + D.shopping.map(function (s) { return '<li><span class="gbox" aria-hidden="true"></span>' + esc(s.section) + '</li>'; }).join('') + '</ul>';
      main.innerHTML = '<div class="page"><div class="page-head"><div><h1>Lista de mercado</h1><p>Se arma sola con las recetas de tu semana, sumadas para tus comensales.</p></div></div>' +
        emptyBlock({ title: 'Todavía no hay nada que comprar', missing: S.picks.length ? 'Faltan comidas con recetas en tu semana.' : 'Faltan tus recetas.',
          text: 'Con ellas, Naella suma los ingredientes de toda la semana para ' + plural(S.comensales, 'comensal', 'comensales') + ' y te dice para qué receta es cada uno. Marcas lo que ya tienes y ves cuánto te falta.',
          showTitle: 'Tu lista vendrá ordenada por secciones', show: ghost }) + '</div>' + footer();
      return;
    }
    var jump = '<nav class="mk-jump" aria-label="Secciones de la lista"><span>Ir a</span>' + w.market.map(function (s) {
      var got = s.items.filter(function (it) { return S.bag[itemKey(it)]; }).length, full = got === s.items.length;
      return '<a href="#' + esc(sid(s)) + '"' + (full ? ' class="is-full"' : '') + '>' + esc(s.section) + '<span class="mk-n">' + (full ? ico('check') + '<span class="sr">completa</span>' : got + ' de ' + s.items.length) + '</span></a>';
    }).join('') + '</nav>';
    var cols = w.market.map(function (s) {
      var got = s.items.filter(function (it) { return S.bag[itemKey(it)]; }).length;
      return '<section class="mk-sec" id="' + esc(sid(s)) + '" tabindex="-1"><div class="mk-head"><h2>' + esc(s.section) + '</h2><span>' + got + ' de ' + s.items.length + '</span></div><ul class="mk-list">' +
        s.items.map(function (it) {
          var k = itemKey(it), on = !!S.bag[k];
          var labels = []; it.uses.forEach(function (u) { if (u.label && labels.indexOf(u.label) === -1) labels.push(u.label); });
          var forTxt = it.noRecipe ? 'La receta todavía no está en la app.' : labels.length ? 'Para ' + listJoin(labels.map(lc)) + '.' : '';
          return '<li class="mk-item' + (on ? ' is-have' : '') + '"><label><input type="checkbox" data-have="' + esc(k) + '"' + (on ? ' checked' : '') + '><span class="nm">' + esc(it.name) + (it.optional ? ' (opcional)' : '') + '</span><span class="qt">' + esc(it.total) + (it.buy ? '<span class="buy">compra ' + esc(it.buy) + '</span>' : '') + '</span>' +
            (forTxt ? '<span class="for">' + esc(forTxt) + '</span>' : '') + '</label></li>';
        }).join('') + '</ul></section>';
    }).join('');
    var status = '<div class="mk-status"><p class="mk-left" aria-live="polite">' + (left ? 'Te faltan <b>' + left + '</b> de ' + w.items : '<b>Tienes todo el mercado</b>') + '</p>' +
      '<p>Para ' + plural(S.comensales, 'comensal', 'comensales') + ', ' + daysPhrase() + '.</p>' +
      '<label class="toggle"><input type="checkbox" data-hidehave' + (S.hideHave ? ' checked' : '') + '>Ocultar lo que ya tienes</label>' +
      '<a class="btn btn--main" href="preparar.html">Sigue: preparar</a></div>';
    main.innerHTML = '<div class="page"><div class="page-head mk-top"><div><h1>Lista de mercado</h1><p>Sale de tus ' + plural(S.picks.length, 'receta', 'recetas') + ' repartidas en ' + plural(w.comidas, 'comida', 'comidas') + '. Marca lo que ya tienes en la despensa o ya echaste a la bolsa.</p>' +
      (bond ? '<div class="remind">' + ico('moon') + '<p><b>La noche antes de preparar</b>, deja marinando la bondiola (' + esc(bond) + '). Así las carnitas quedan mejor.</p></div>' : '') + '</div>' + status + '</div>' +
      jump + '<div class="mk-cols' + (S.hideHave ? ' hide-have' : '') + '">' + cols + '</div></div>' + footer();
  };

  /* ---------- preparar: la línea del domingo arriba, el paso grande abajo ---------- */
  PAGES.preparar = function () {
    var w = week(), steps = w.steps;
    if (!steps.length) {
      var ghost = '<ol class="ghost-rail"><li><time>' + clock(0) + '</time><span><b>Alista tus utensilios</b>Todo a la mano antes de prender el fogón.</span></li>' +
        '<li class="gr-mid"><time>Después</time><span><b>Tus recetas, en orden</b>Lo que más tarda va primero y lo demás se hace mientras tanto.</span></li>' +
        '<li><time>Al final</time><span><b>Guarda y etiqueta</b>Cada recipiente con su nombre y su día.</span></li></ol>';
      main.innerHTML = '<div class="page"><div class="page-head"><div><h1>Preparar</h1><p>Una sola sesión el domingo para cocinar toda la semana, paso a paso.</p></div></div>' +
        emptyBlock({ title: 'Todavía no hay nada que cocinar', missing: 'Faltan tus recetas y el mercado.',
          text: 'Cuando los tengas, Naella te guía con la hora de cada paso, lo que necesitas a mano y lo que se está cocinando solo mientras tanto.',
          showTitle: 'Así va el domingo', show: ghost }) + '</div>' + footer();
      return;
    }
    var qp = parseInt(q('paso'), 10);
    if (!isNaN(qp) && !PAGES._paso) { S.step = Math.max(0, Math.min(steps.length, qp - 1)); PAGES._paso = true; save(); }
    S.step = Math.max(0, Math.min(steps.length, S.step));
    var allDone = steps.every(function (s) { return S.done[s.id]; });
    var rail = '<nav class="timeline" aria-label="Pasos de la sesión"><div class="tl-head"><h2>Tu domingo</h2><p>' + clock(0) + ' a ' + clock(steps.end) + ', ' + hm(steps.end) + '</p><p class="rail-key" aria-hidden="true"><span><i class="tl-h"></i>Tu trabajo</span><span><i class="tl-a"></i>Se cocina sola</span></p></div><ol>' + steps.map(function (s, i) {
      var cls = S.done[s.id] ? 'is-done' : i === S.step ? 'is-cur' : '';
      return '<li class="' + cls + '"><button type="button" data-goto="' + i + '"' + (i === S.step ? ' aria-current="step"' : '') + '>' + '<time>' + clock(s.start) + '</time><span class="rt">' + esc(s.title) + '</span>' + (S.done[s.id] ? ico('check', 'Hecho') : '<span></span>') +
        '<span class="tl" aria-hidden="true"><i class="tl-h" style="left:' + (s.start / steps.end * 100) + '%;width:' + (s.hands / steps.end * 100) + '%"></i>' + (s.alone ? '<i class="tl-a" style="left:' + ((s.start + s.hands) / steps.end * 100) + '%;width:' + (s.alone / steps.end * 100) + '%"></i>' : '') + '</span></button></li>';
    }).join('') + '</ol></nav>';
    var center, sideHTML;
    if (S.step >= steps.length || (allDone && S.step >= steps.length - 1 && S.done[steps[steps.length - 1].id])) {
      center = '<div class="donecard"><h1>Tu semana está cocinada</h1><p>' + plural(S.picks.length, 'receta', 'recetas') + ' en la nevera, para ' + plural(w.comidas, 'comida', 'comidas') + '. Entre semana solo armas: cada comida en ≈ 5 a 15 minutos.</p>' +
        '<div class="actions"><a class="btn btn--main" href="armar.html">Ver cómo se arma el ' + lc(DAYS[days()[0] || 0]) + '</a><button type="button" class="btn" data-goto="0">Repasar la sesión</button></div></div>';
      sideHTML = '';
    } else {
      var s = steps[S.step], nx = steps[S.step + 1];
      var body = '';
      if (s.id === 'utensilios') {
        body = '<div class="block"><h2>Saca esto</h2><ul class="tools">' + s.tools.map(function (t) {
          var id = 'tl-' + t.name.replace(/\W+/g, '-');
          return '<li><label for="' + id + '"><input type="checkbox" id="' + id + '" data-tool="' + esc(t.name) + '"' + (S.tools[t.name] ? ' checked' : '') + '><span>' + esc(t.name) + '<small>Para ' + esc(listJoin(t.for.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 3))) + '</small></span></label></li>';
        }).join('') + '</ul></div>';
      } else if (s.id === 'guardar') {
        body = '<div class="block"><h2>Dónde va cada cosa</h2><ul class="ready">' + s.keep.map(function (k) { return '<li><span><b style="white-space:normal">' + esc(k.title) + '</b><br><span class="small">' + esc(k.fridge) + '</span></span></li>'; }).join('') + '</ul></div>';
      } else {
        body = '<div class="block"><h2>Ten listo</h2><ul class="ready">' + s.items.map(function (it) { return '<li><span>' + esc(it.text) + '</span>' + (it.amount ? '<b>' + esc(it.amount) + '</b>' : '') + '</li>'; }).join('') + '</ul>' +
          (s.batchNote ? '<p class="small muted" style="margin-top:8px">' + esc(s.batchNote) + '</p>' : '') + '</div>' +
          '<div class="block"><h2>Utensilios</h2><ul class="tools">' + s.tools.map(function (t) {
            var id = 'tl-' + s.id + '-' + t.name.replace(/\W+/g, '-');
            return '<li><label for="' + id + '"><input type="checkbox" id="' + id + '" data-tool="' + esc(t.name) + '"' + (S.tools[t.name] ? ' checked' : '') + '><span>' + esc(t.name) + '</span></label></li>';
          }).join('') + '</ul></div>' +
          (s.slug ? '<details class="how block"><summary>Cómo se hace, con tus cantidades</summary><ol class="steps">' + C.recipe(s.slug, w.plan).steps.map(function (x) { return '<li><p>' + esc(x) + '</p></li>'; }).join('') + '</ol></details>' : '') +
          (s.tips ? '<p class="note">' + esc(C.es(s.tips)) + '</p>' : '');
      }
      center = '<article class="stepcard" aria-labelledby="h-step"><div class="in"><h1 id="h-step">' + esc(s.title) + '</h1>' +
        '<p class="stepmeta">Paso ' + (S.step + 1) + ' de ' + steps.length + ', ' + clock(s.start) + '</p>' +
        '<div class="why"><h2>Por qué ahora</h2><p>' + esc(s.why) + '</p></div>' +
        '<div class="hands"><div>' + ico('hand') + '<span><b>Tu trabajo</b>' + C.approx(s.hands) + '</span></div><div>' + ico('clock') + '<span><b>Después, sola</b>' + (s.alone ? C.approx(s.alone) + ', ' + esc(s.aloneWhere) : 'Nada: queda lista') + '</span></div></div>' +
        body + '</div><div class="stepbar">' + (S.step > 0 ? '<button type="button" class="btn" data-goto="' + (S.step - 1) + '">' + ico('back') + 'Atrás</button>' : '<span></span>') +
        '<button type="button" class="btn btn--main" data-listo="' + S.step + '">' + (nx ? 'Listo, sigue: ' + esc(nx.title) : 'Listo, terminé la sesión') + '</button></div></article>';
      var cooking = steps.filter(function (x, i) { return i < S.step && x.alone && x.start + x.hands + x.alone > s.start; });
      sideHTML = '<aside class="panel stick" aria-labelledby="h-mt"><h2 id="h-mt">Mientras tanto</h2>' +
        (cooking.length ? '<ul class="meanwhile">' + cooking.map(function (x) {
          return '<li><b>' + esc(x.title) + '</b><span>Sigue sola: ' + esc(x.aloneWhere) + '. Le quedan ' + C.approx(x.start + x.hands + x.alone - s.start) + '.</span></li>';
        }).join('') + '</ul>' : '<p style="margin-top:8px">Todavía no hay nada al fuego.</p>') +
        (nx ? '<p class="small" style="margin-top:16px"><b>Después:</b> ' + esc(nx.title) + ', a las ' + clock(nx.start) + '</p>' : '') + '</aside>';
    }
    main.innerHTML = '<div class="page">' + rail + '<div class="session"><div>' + center + '</div>' + (sideHTML || '<div></div>') + '</div></div>' + footer();
  };
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-goto]'))) {
      S.step = +t.getAttribute('data-goto'); save(); rerender('#h-step'); window.scrollTo({ top: 0 });
    } else if ((t = e.target.closest('[data-listo]'))) {
      var w = week(), i = +t.getAttribute('data-listo');
      S.done[w.steps[i].id] = true; S.step = i + 1; save(); rerender('#h-step'); window.scrollTo({ top: 0 });
      if (S.step >= w.steps.length) { var h = document.querySelector('.donecard h1'); if (h) { h.tabIndex = -1; h.focus(); } }
    }
  });

  /* ---------- armar: regla de minutos (03/04) ---------- */
  PAGES.armar = function () {
    var w = week(), ds = days().filter(function (d) { return w.P.some(function (p) { return p.d === d; }); });
    if (!ds.length || !w.comidas) {
      var gticks = []; for (var gt = 0; gt <= 10; gt += 2) gticks.push('<span style="left:' + (gt * 10) + '%">' + gt + '</span>');
      var grow = function (what, src, cls, a, b) {
        return '<div class="rrow" role="row"><div class="what" role="cell"><b>' + what + '</b><span>' + src + '</span></div><div class="track" role="cell"><span class="barx ' + cls + '" style="left:' + a * 10 + '%;width:' + b * 10 + '%"></span></div></div>';
      };
      var ghost = '<div class="ruler" role="table" aria-label="Ejemplo de orden para armar"><div class="ruler-scale" role="row"><span role="columnheader">Qué haces</span><div class="ticks" aria-hidden="true">' + gticks.join('') + '</div></div>' +
        grow('Calienta la proteína', 'De la nevera', 'heat', 1, 5) + grow('Calienta la base', 'De la nevera', 'heat', 3, 3) + grow('Sirve el vegetal', 'En frío', 'cold', 5, 1) +
        '<div class="rrow" role="row"><div class="what" role="cell"><b>Sirve y siéntate</b><span>Todo caliente a la vez</span></div><div class="track" role="cell"><span class="barx serve" style="left:60%"></span></div></div></div>' +
        '<div class="ruler-key" aria-hidden="true"><span><i class="heat"></i>Al fuego</span><span><i class="cold"></i>Del mesón, en frío</span></div>';
      main.innerHTML = '<div class="page"><div class="page-head"><div><h1>Armar</h1><p>Entre semana no cocinas: calientas, juntas y sirves lo que preparaste el domingo.</p></div></div>' +
        emptyBlock({ title: 'Todavía no hay comidas para armar', missing: S.picks.length ? 'Faltan comidas con recetas en tu semana.' : 'Faltan tus recetas, el mercado y la sesión del domingo.',
          text: 'Después, cada día abres aquí tu comida y ves en qué orden armarla: empiezas por lo que más tarda y todo queda listo al mismo tiempo, en ≈ 10 minutos.',
          showTitle: 'Así se arma un plato', show: ghost }) + '</div>' + footer();
      return;
    }
    var qd = DAYS.indexOf(q('dia') || ''); if (qd !== -1 && ds.indexOf(qd) !== -1 && !PAGES._dia) { S.armarDay = qd; PAGES._dia = true; }
    if (ds.indexOf(S.armarDay) === -1) S.armarDay = ds[0];
    var d = S.armarDay, sauces = S.picks.filter(function (s) { return compOf(s).id === 'salsas'; });
    var tabs = '<div class="days" role="tablist" aria-label="Día">' + ds.map(function (x) {
      return '<button type="button" class="day" role="tab" id="tab-' + x + '" aria-selected="' + (x === d) + '" tabindex="' + (x === d ? 0 : -1) + '" data-aday="' + x + '" aria-label="' + DAYS[x] + '">' + SHORT[x] + '</button>';
    }).join('') + '</div>';
    var plates = w.P.filter(function (p) { return p.d === d; }).map(function (p) {
      var comps = MEAL_COMPS.map(function (c) { return p.items[c.id]; }).filter(Boolean);
      if (!comps.length) return '<article class="plate"><div></div><div><h2>' + MEALS[p.m] + '</h2><p class="sub muted">Esta comida está vacía. <a href="semana.html">Ponle algo en tu semana</a>.</p></div></article>';
      var dayOffset = p.d + 1; // se cocina el domingo anterior
      var rows = comps.map(function (s) {
        var a = ASM[s] || [3, 1, 'Calienta'], frozen = s === 'pollo-a-la-mexicana' || dayOffset > fridgeDays(s);
        var src = s === 'pollo-a-la-mexicana' ? 'Del congelador, crudo y marinado' : frozen ? 'Del congelador' : 'De la nevera';
        return { slug: s, min: a[0], heat: a[1], what: a[2] + ' ' + lc(R[s].title), src: src, frozen: frozen };
      });
      if (sauces.length) rows.push({ min: 1, heat: 0, what: 'Sirve con ' + lc(R[sauces[(p.d + p.m) % sauces.length]].title), src: 'Una tanda para la semana' });
      var T = Math.max.apply(null, rows.map(function (r) { return r.min; })) + 1, scale = Math.max(10, T);
      rows.sort(function (a, b) { return b.min - a.min; });
      var ticks = []; for (var t = 0; t <= scale; t += 2) ticks.push('<span style="left:' + (t / scale * 100) + '%">' + t + '</span>');
      var frozenList = rows.filter(function (r) { return r.frozen; });
      var title = R[comps[0]].title + (comps.length > 1 ? ' con ' + listJoin(comps.slice(1).map(function (s) { return lc(R[s].title); })) : '');
      var armed = !!S.armed[p.key];
      return '<article class="plate' + (armed ? ' is-armed' : '') + '" aria-labelledby="h-' + p.key + '">' + ph(comps[0], 'ph--s', 'receta.html?r=' + comps[0]) +
        '<div><h2 id="h-' + p.key + '">' + MEALS[p.m] + ': ' + esc(lc(title)) + '</h2><p class="sub">Ármalo en ' + C.approx(T) + '. Empieza por lo que más tarda y todo queda listo al mismo tiempo.</p>' +
        '<div class="ruler" role="table" aria-label="Orden para armar"><div class="ruler-scale" role="row"><span role="columnheader">Qué haces</span><div class="ticks" aria-hidden="true">' + ticks.join('') + '</div><span role="columnheader" class="small" style="text-align:right">min</span></div>' +
        rows.map(function (r) {
          var start = T - 1 - r.min;
          return '<div class="rrow" role="row"><div class="what" role="cell"><b>' + esc(r.what) + '</b><span>' + esc(r.src) + '</span></div>' +
            '<div class="track" role="cell" aria-label="Del minuto ' + start + ' al ' + (start + r.min) + '"><span class="barx ' + (r.heat ? 'heat' : 'cold') + '" style="left:' + (start / scale * 100) + '%;width:' + (r.min / scale * 100) + '%"></span></div><span class="dur" role="cell">' + C.approx(r.min) + '</span></div>';
        }).join('') +
        '<div class="rrow" role="row"><div class="what" role="cell"><b>Sirve y siéntate a comer</b><span>Todo caliente a la vez</span></div><div class="track" role="cell" aria-label="Minuto ' + (T - 1) + '"><span class="barx serve" style="left:' + ((T - 1) / scale * 100) + '%"></span></div><span class="dur" role="cell">min ' + (T - 1) + '</span></div></div>' +
        '<div class="ruler-key" aria-hidden="true"><span><i class="heat"></i>Al fuego</span><span><i class="cold"></i>Del mesón, en frío</span></div>' +
        (frozenList.length ? '<div class="warn">' + ico('snow') + '<p><b>La noche anterior:</b> pasa del congelador a la nevera ' + esc(listJoin(frozenList.map(function (r) { return lc(R[r.slug].title); }))) + '.' + (frozenList.some(function (r) { return r.slug !== 'pollo-a-la-mexicana'; }) ? ' El ' + lc(DAYS[p.d]) + ' ya pasa los días que dura en la nevera, por eso lo congelaste el domingo.' : '') + '</p></div>' : '') +
        '<div class="plate-actions"><button type="button" class="btn' + (armed ? '' : ' btn--main') + '" data-armed="' + p.key + '" aria-pressed="' + armed + '">' + (armed ? ico('check') + 'Armada' : 'Ya la armé') + '</button></div></div></article>';
    }).join('');
    main.innerHTML = '<div class="page"><div class="page-head"><div><h1>Armar el ' + lc(DAYS[d]) + '</h1><p>Lo cocinaste el domingo. Hoy solo calientas, juntas y sirves.</p></div></div>' +
      '<div class="armar-days">' + tabs + '<a href="semana.html" class="small">Cambiar lo que comes este día</a></div>' +
      '<div class="plates" role="tabpanel" aria-labelledby="tab-' + d + '">' + plates + '</div></div>' + footer();
  };
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-aday]'))) { S.armarDay = +t.getAttribute('data-aday'); save(); rerender('#tab-' + S.armarDay); }
    else if ((t = e.target.closest('[data-armed]'))) { var k = t.getAttribute('data-armed'); S.armed[k] = !S.armed[k]; save(); rerender('[data-armed="' + k + '"]'); }
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('[data-aday]');
    if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var all = Array.prototype.slice.call(document.querySelectorAll('[data-aday]')), i = all.indexOf(t);
    var n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
    S.armarDay = +n.getAttribute('data-aday'); save(); rerender('#tab-' + S.armarDay);
  });

  header();
  PAGES[PAGE]();
})();
