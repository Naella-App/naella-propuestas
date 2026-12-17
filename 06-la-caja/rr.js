/* Naella · Arma tu semana (07b, con el recetario completo): la semana es una caja de recipientes
   (comensales × días × comidas) que se llena con las recetas que eliges, una receta a la vez sobre su campo de color.
   Con un recetario grande: un estante corto por defecto, búsqueda y filtros con conteo, y el catálogo entero en grilla.
   Estado: localStorage "naella-flujos-07b" (arranca con la semana vacía). Cantidades: solo NaellaCalc. Estimaciones siempre con ≈.
   Recetario: ../shared/data.js + catalogo-prueba.js (recetas de prueba, marcadas `prueba: true`). */
(function () {
  'use strict';
  var C = window.NaellaCalc, D = window.DATA, K = window.CATALOGO;
  var KEY = 'naella-flujos-07b';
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
  /* Encuadre del plato redondo: UNA regla para todas las fotos (centro y zoom en catalogo-prueba.js, encuadre.general)
     y una corrección opcional por FOTO solo si esa foto incumple el estándar. Ninguna receta se ajusta a mano.
     [x, y] = centro del plato en la foto (0 a 1), z = zoom. Fotos verticales 636 × 900. */
  var FRAME = (K && K.encuadre) || { general: [0.5, 0.6, 1.22], fotos: {} };
  function photoOf(slug) { return (R[slug] && R[slug].foto) || slug; }
  function crop(slug) {
    var p = photoOf(slug), f = FRAME.fotos[p] || FRAME.general, H = 900 / 636, z = f[2];
    var off = Math.max(0, Math.min(H - 1, f[1] * H - 0.5)), cy = f[1] * H - off, lim = (z - 1) / 2;
    var tx = Math.max(-lim, Math.min(lim, -z * (f[0] - 0.5))), ty = Math.max(-lim, Math.min(lim, -z * (cy - 0.5)));
    return 'object-position:50% ' + (off / (H - 1) * 100).toFixed(1) + '%;transform:translate(' + (tx * 100).toFixed(1) + '%,' + (ty * 100).toFixed(1) + '%) scale(' + z + ')';
  }
  function compOf(slug) { var c = R[slug] && R[slug].category; return COMP.filter(function (x) { return x.cats.indexOf(c) !== -1; })[0] || COMP[4]; }
  function compById(id) { return COMP.filter(function (c) { return c.id === id; })[0]; }
  /* Orden del recetario completo: por tipo y, dentro de cada tipo, alfabético */
  function recipesOf(comp) {
    var tipos = (TIPOS[comp.id] || []).map(function (t) { return t[0]; });
    return D.recipes.filter(function (r) { return comp.cats.indexOf(r.category) !== -1; })
      .sort(function (a, b) { return tipos.indexOf(a.tipo) - tipos.indexOf(b.tipo) || a.title.localeCompare(b.title, 'es'); });
  }

  /* ---------- el recetario a escala: tipos, filtros, estantes ---------- */
  var TIPOS = {
    proteinas: [['pollo', 'Pollo'], ['cerdo', 'Cerdo'], ['res', 'Res'], ['pescado', 'Pescado y mar'], ['vegetal', 'Sin carne']],
    bases: [['arroz', 'Arroz'], ['platano', 'Plátano y yuca'], ['papa', 'Papa'], ['maiz', 'Maíz y arepa'], ['granos', 'Granos y pasta']],
    vegetales: [['fria', 'Ensaladas frías'], ['horno', 'Al horno'], ['salteado', 'Salteados'], ['guiso', 'Guisos y cremas']],
    salsas: [['picante', 'Con picante'], ['suave', 'Suaves']],
    extras: [['postre', 'Postres'], ['bebida', 'Bebidas']]
  };
  function tipoName(slug) { var t = (TIPOS[compOf(slug).id] || []).filter(function (x) { return x[0] === R[slug].tipo; })[0]; return t ? t[1] : ''; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function hands(slug) { return HANDS[slug] || (R[slug] && R[slug].manos) || 15; }
  function alone(slug) { return ALONE[slug] || (R[slug] && R[slug].sola) || [0, '']; }
  function toolsOf(slug) { return TOOLS[slug] || (R[slug] && R[slug].tools) || []; }
  /* Lista de mercado: calc.js deja en "Condimentos" lo que no conoce (res, pescado, tomate, papa…).
     Aquí solo se cambia de sección; las cantidades son las de NaellaCalc. */
  function resection(market) {
    var rules = (K && K.secciones) || [], secs = D.shopping.map(function (x) { return { section: x.section, emoji: x.emoji, items: [] }; });
    market.forEach(function (sec) {
      var si = D.shopping.map(function (x) { return x.section; }).indexOf(sec.section);
      sec.items.forEach(function (it) {
        var to = si, n = norm(it.name);
        if (si === D.shopping.length - 1) rules.forEach(function (r) { if (to === si && r[1].test(n)) to = r[0]; });
        secs[to].items.push(it);
      });
    });
    secs.forEach(function (x) { x.items.sort(function (a, b) { return a.name.localeCompare(b.name, 'es'); }); });
    return secs.filter(function (x) { return x.items.length; });
  }
  function freezes(slug) { return !/no se recomienda/i.test(R[slug].conservation.freezer); }
  var MEAT = /pechuga|contramuslo|bondiola|cerdo|de res|falda|posta|carne|muchacho|bistec|punta de anca|tilapia|salm[oó]n|merluza|bagre|at[uú]n|camar|pollo(?! o vegetales)/i;
  function hasMeat(slug) { return R[slug].ingredients.some(function (i) { return MEAT.test(i.name); }); }
  /* Filtros: lo que pregunta quien cocina en lote el domingo (los mismos de 08, dichos en el idioma de la caja) */
  var FILTERS = {
    tipo: { label: 'Tipo', any: 'Tipo', opts: function (c) { return TIPOS[c.id] || []; }, test: function (s, v) { return R[s].tipo === v; } },
    trabajo: { label: 'Minutos de trabajo', any: 'Trabajo', opts: function () { return [['15', 'Hasta ≈ 15 min'], ['25', 'Hasta ≈ 25 min'], ['sola', 'Que se cocine sola']]; },
      test: function (s, v) { return v === 'sola' ? alone(s)[0] >= 25 : hands(s) <= +v; } },
    aguanta: { label: 'Cuánto aguanta en la nevera o el congelador', any: 'Cuánto aguanta', opts: function () { return [['4', '4 días o más'], ['5', 'Hasta el viernes'], ['7', 'Toda la semana'], ['congela', 'Se congela']]; },
      test: function (s, v) { return v === 'congela' ? freezes(s) : fridgeDays(s) >= +v; } },
    col: { label: 'Colección', any: 'Colección', opts: function () { return COLLECTIONS.map(function (k) { return [k.id, k.name]; }); },
      test: function (s, v) { var k = COLLECTIONS.filter(function (x) { return x.id === v; })[0]; return !!k && k.has(s); } }
  };
  var FKEYS = ['tipo', 'trabajo', 'aguanta', 'col'];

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

  var COLLECTIONS = [
    { id: 'mexico', name: 'Sabores de México', kind: 'Planeador de Dani', cover: 'book-mexico-cover',
      text: 'Las 12 preparaciones en lote del planeador, inspiradas en los sabores tradicionales de México.',
      picks: ['carnitas-de-cerdo-express', 'tinga-de-pollo', 'pollo-a-la-mexicana', 'arroz-cilantro-y-limon', 'tortillas-de-platano',
        'calabacitas-horneadas', 'ensalada-de-repollo', 'salsa-verde', 'salsa-de-pina', 'aderezo-de-cilantro-cremoso', 'pan-de-churro', 'aguita-fresca-de-jamaica'] },
    { id: 'vegetariana', name: 'Semana vegetariana', kind: 'Colección', cover: 'tortitas-de-lentejas',
      text: 'Proteínas sin carne, con bases, vegetales y salsas que tampoco la llevan.',
      picks: ['tortitas-de-lentejas', 'tofu-fajita', 'tortillas-de-platano', 'calabacitas-horneadas', 'ensalada-de-repollo', 'salsa-de-pina', 'aderezo-de-cilantro-cremoso'] }
  ].concat((K && K.colecciones) || []);
  /* Qué recetas pertenecen a cada colección (para el filtro): más que las que llenan la caja de una vez */
  var MEMBERS = {
    vegetariana: function (s) { return !hasMeat(s); },
    casera: function (s) { return R[s].familia === 'casera'; },
    costa: function (s) { return R[s].familia === 'costa'; },
    corto: function (s) { return hands(s) <= 20; }
  };
  COLLECTIONS.forEach(function (k) { k.has = function (s) { return k.picks.indexOf(s) !== -1 || (!!MEMBERS[k.id] && MEMBERS[k.id](s)); }; });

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

  /* ---------- lo que combina con lo que ya está en tu caja ----------
     Puntaje por pareja: misma cocina (3) o cocina vecina (1), platos que Dani sirve juntos en su planeador (4),
     y textura: con algo en salsa, un vegetal fresco (2) o una base que recoja la salsa (1). */
  var FRIENDS = { casera: ['costa', 'mexicana'], costa: ['casera'], mexicana: ['casera'], ligera: ['casera', 'costa', 'mexicana', 'asiatica'], asiatica: ['ligera'] };
  function pairScore(cand, pick) {
    var a = R[cand], b = R[pick], s = 0;
    if (a.familia === b.familia) s += 3; else if ((FRIENDS[a.familia] || []).indexOf(b.familia) !== -1) s += 1;
    if (COMBOS.some(function (c) { return c.indexOf(cand) !== -1 && c.indexOf(pick) !== -1; })) s += 4;
    var saucy = /guiso|desmechado|legumbre/.test(b.plantilla || '');
    if (compOf(cand).id === 'vegetales' && saucy && a.plantilla === 'fria') s += 2;
    if (compOf(cand).id === 'bases' && saucy && /arroz|almidon/.test(a.plantilla || '')) s += 1;
    return s;
  }
  function pairing(comp) {
    var others = S.picks.filter(function (p) { return compOf(p).meal && compOf(p).id !== comp.id; });
    if (!others.length) return [];
    return recipesOf(comp).filter(function (r) { return S.picks.indexOf(r.slug) === -1; }).map(function (r) {
      var tot = 0, by = [];
      others.forEach(function (p) { var v = pairScore(r.slug, p); tot += v; if (v >= 3) by.push(p); });
      return { slug: r.slug, score: tot, by: by };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score || (!!R[a.slug].prueba - !!R[b.slug].prueba) || a.slug.localeCompare(b.slug); });
  }

  /* ---------- estado ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  /* Por defecto la semana está vacía (S18). La semana de ejemplo solo se carga desde el pie de página. */
  var EMPTY = { v: 2, picks: [], comensales: 2, days: [0, 1, 2, 3, 4], meals: [1, 2], ov: {}, confirmed: false, bag: {}, hideHave: false,
    done: {}, step: 0, tools: {}, armed: {}, armarDay: null, favs: [], cooked: [] };
  /* La semana de ejemplo trae también favoritas e historial, como los tendría alguien que ya usa la app */
  var EXAMPLE = Object.assign(clone(EMPTY), { picks: ['carnitas-de-cerdo-express', 'tinga-de-pollo', 'arroz-cilantro-y-limon', 'tortillas-de-platano', 'calabacitas-horneadas'],
    confirmed: true, bag: null,
    favs: ['carnitas-de-cerdo-express', 'sobrebarriga-en-salsa-criolla', 'pollo-sudado-con-papa-criolla', 'lentejas-guisadas-con-platano',
      'arroz-con-coco', 'patacones-al-horno', 'ensalada-de-pepino-y-tomate', 'ahuyama-asada-con-canela', 'hogao'],
    cooked: [{ s: 'pollo-a-la-mexicana', when: 'Hace 1 semana' }, { s: 'carne-desmechada-ropa-vieja', when: 'Hace 1 semana' }, { s: 'arroz-blanco-con-ajo', when: 'Hace 1 semana' },
      { s: 'ensalada-de-repollo', when: 'Hace 1 semana' }, { s: 'tilapia-al-horno-con-limon-y-alcaparras', when: 'Hace 2 semanas' }, { s: 'lentejas-guisadas-con-platano', when: 'Hace 2 semanas' },
      { s: 'papas-criollas-al-horno', when: 'Hace 2 semanas' }, { s: 'brocoli-al-horno-con-ajo', when: 'Hace 2 semanas' }, { s: 'pollo-sudado-con-papa-criolla', when: 'Hace 3 semanas' },
      { s: 'tortillas-de-platano', when: 'Hace 3 semanas' }, { s: 'salsa-verde', when: 'Hace 3 semanas' }] });
  var S = clone(EMPTY);
  try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw); if (p && p.v === 2) S = Object.assign(clone(EMPTY), p); } } catch (e) { /* sin storage */ }
  S.picks = S.picks.filter(function (s) { return R[s]; });
  S.favs = (S.favs || []).filter(function (s) { return R[s]; });
  S.cooked = (S.cooked || []).filter(function (h) { return h && R[h.s]; });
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
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.4 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z"/>'
  };
  function ico(n, label) { return '<svg class="ico" viewBox="0 0 24 24" ' + (label ? 'role="img" aria-label="' + esc(label) + '"' : 'aria-hidden="true"') + '>' + ICO[n] + '</svg>'; }
  /* El plato: recorte redondo centrado en la comida, misma escala y misma sombra para todas las fotos */
  function ph(slug, cls, href, alt) {
    var picked = S.picks.indexOf(slug) !== -1;
    var tag = href ? 'a' : 'span';
    return '<' + tag + (href ? ' href="' + href + '"' : '') + ' class="ph ' + (cls || '') + (picked ? ' is-picked' : '') + '" data-ph="' + slug + '" data-comp="' + compOf(slug).id + '"' + (href ? ' tabindex="-1" aria-hidden="true"' : '') + '>' +
      '<span class="pc"><img src="' + img(photoOf(slug)) + '" alt="' + esc(alt || '') + '" style="' + crop(slug) + '"></span>' +
      (picked ? '<span class="tick" aria-hidden="true">' + ico('check') + '</span>' : '') + '</' + tag + '>';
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
    var P = board(), plan = planFrom(P), por = C.portions(plan), market = resection(C.market(plan)), mise = C.mise(plan);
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
        '<li class="miss"><a href="' + (linkBase || '') + (linkBase ? '?ver=' + x.c.id : '#' + x.c.id) + '">' + x.label + '</a></li>';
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
  function prepMin(slug, factor) { return Math.round(hands(slug) * (0.75 + 0.25 * Math.max(1, factor || 1))); }
  function sessionSteps(w) {
    if (!S.picks.length) { var e = []; e.end = 0; return e; }
    var steps = [], t = 0;
    var toolUse = {};
    w.mise.forEach(function (m) {
      toolsOf(m.recipeSlug || 'base').forEach(function (tl) { (toolUse[tl] = toolUse[tl] || []).push(m.base ? 'todo' : lc(m.title)); });
    });
    steps.push({ id: 'utensilios', title: 'Alista tus utensilios', hands: 5, alone: 0,
      why: 'Ten todo a la mano antes de prender el fogón: así no paras a buscar nada a mitad de una receta.',
      tools: Object.keys(toolUse).map(function (k) { return { name: k, for: toolUse[k] }; }) });
    w.mise.forEach(function (m) {
      var slug = m.recipeSlug || 'base', p = m.recipeSlug ? porOf(m.recipeSlug, w) : null;
      var al = alone(slug);
      steps.push({ id: 'm-' + slug, slug: m.recipeSlug, title: m.title, base: m.base, hands: m.base ? HANDS.base : prepMin(slug, p && p.factor),
        alone: al[0], aloneWhere: al[1], why: WHY[slug] || (R[slug] && R[slug].why) || '', items: m.items, tips: m.tips, batchNote: m.batchNote,
        tools: toolsOf(slug).map(function (k) { return { name: k }; }) });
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
    /* Una sola barra: la marca, el recetario y los cuatro pasos del ritual, que son estado y navegación */
    var strip = '<nav class="ritual" aria-label="Tu semana, paso a paso"><ol>' + st.map(function (s, i) {
      var cls = s.now ? 'is-now' : s.done ? 'is-done' : s.later ? 'is-later' : '';
      return '<li><a class="stage ' + cls + '" href="' + s.href + '"' + (pageStage === s.id ? ' aria-current="page"' : '') + '>' +
        '<span class="num" aria-hidden="true">' + (s.done && !s.now ? ico('check') : i + 1) + '</span><span class="st-txt"><b>' + s.name + '</b><span class="st-line">' + esc(s.line) + '</span></span>' +
        (s.now ? '<span class="sr">(vas aquí)</span>' : (s.done ? '<span class="sr">(listo)</span>' : '')) + '</a></li>';
    }).join('') + '</ol></nav>';
    var bar = '<header class="bar"><div class="wrap">' +
      '<a class="logo" href="index.html"><img src="../shared/img/naella-iso.png" alt="">naella</a>' +
      '<nav class="cat" aria-label="Recetario"><a href="index.html"' + (PAGE === 'recetas' || PAGE === 'receta' ? ' aria-current="page"' : '') + '>Recetas</a></nav>' +
      strip + '</div></header>';
    var h = document.getElementById('top');
    h.innerHTML = '<a class="skip" href="#main">Saltar al contenido</a>' + bar;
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
  /* Servir: el momento propio. La receta que agregas cae en cada recipiente que llena, día por día.
     Solo transform y opacity; con movimiento reducido no se anima (el CSS también lo apaga). */
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function serve(sel) {
    if (REDUCED) return;
    var els = document.querySelectorAll(sel);
    Array.prototype.forEach.call(els, function (el, i) { el.style.setProperty('--i', Math.min(i, 40)); el.classList.add('serve'); });
  }
  function serveSlug(slug) {
    var s = '[data-ph="' + slug + '"]';
    serve('.feature ' + s + ', .rec-top ' + s + ', .cell ' + s + ', .weekly ' + s);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]');
    if (b) {
      var slug = b.getAttribute('data-pick'), adding = S.picks.indexOf(slug) === -1;
      togglePick(slug); rerender('[data-pick="' + slug + '"]');
      if (adding) serveSlug(slug);
      return;
    }
    var u = e.target.closest('[data-undo]');
    if (u && undoFn) { undoFn(); document.getElementById('toast').hidden = true; return; }
    var r = e.target.closest('[data-reset]');
    if (r) {
      var kind = r.getAttribute('data-reset'), before = clone(S);
      S = kind === 'example' ? clone(EXAMPLE) : Object.assign(clone(EMPTY), { favs: S.favs, cooked: S.cooked });
      save(); rerender(); window.scrollTo({ top: 0 });
      toast(kind === 'example' ? 'Estás viendo una semana de ejemplo con 5 recetas.' : 'Vaciaste tu semana.', function () { S = before; save(); rerender(); });
    }
  });
  function pickBtn(slug, small) {
    var on = S.picks.indexOf(slug) !== -1;
    return '<button type="button" class="btn ' + (on ? '' : 'btn--main ') + (small ? 'btn--sm' : '') + '" data-pick="' + slug + '" aria-pressed="' + on + '">' + (on ? ico('check') + 'Quitar de tu semana' : 'Agregar a tu semana') + '</button>';
  }
  function footer() {
    var nt = (K && K.pruebas) || 0;
    return '<footer class="wrap"><div class="foot"><p class="small muted">Los minutos de preparación y de armado son aproximados (≈).</p>' +
      (S.picks.length ? '<button class="btn btn--sm btn--quiet" type="button" data-reset="empty">Vaciar tu semana</button>' : '') +
      '<button class="btn btn--sm btn--quiet" type="button" data-reset="example">Ver con una semana de ejemplo</button>' +
      (nt ? '<p class="small muted test-note">Recetario de prueba: ' + nt + ' de las ' + D.recipes.length + ' recetas son inventadas para ver la app con un recetario grande, y repiten las fotos de las ' + (D.recipes.length - nt) + ' recetas de Dani.</p>' : '') +
      '</div></footer>';
  }

  /* Estado vacío de las páginas del ritual: qué falta, qué va a aparecer aquí y el camino de vuelta a las recetas */
  function emptyBlock(o) {
    return '<section class="void" aria-labelledby="h-empty"><div class="empty-say"><h2 id="h-empty">' + o.title + '</h2>' +
      '<p class="missing">' + o.missing + '</p><p>' + o.text + '</p>' +
      '<div class="actions"><a class="btn btn--main" href="index.html">Elegir recetas</a><a class="btn btn--quiet" href="index.html#colecciones">Partir de una colección</a></div></div>' +
      '<div class="empty-show"><h3>' + o.showTitle + '</h3>' + o.show + '</div></section>';
  }

  /* =================== páginas =================== */
  var PAGES = {};

  /* ---------- inicio: el escenario (una receta a la vez) + la caja de tu semana ---------- */
  /* Estado del escenario: componente, receta en escena, estante y si el recetario completo está abierto.
     La búsqueda y los filtros viven en la URL (?q= ?tipo= ?trabajo= ?aguanta= ?col= ?todas=1), así se pueden recargar. */
  var STAGE = { comp: (compById(q('ver')) || COMP[0]).id, slug: null, shelf: q('estante'), grid: q('todas') === '1' };
  if (R[q('r') || ''] && !q('ver')) { STAGE.comp = compOf(q('r')).id; STAGE.slug = q('r'); }
  var F = { q: q('q') || '' };
  FKEYS.forEach(function (k) { var v = q(k); if (v) F[k] = v; });
  function cleanF() {
    var c = compById(STAGE.comp);
    FKEYS.forEach(function (k) { if (F[k] && !FILTERS[k].opts(c).some(function (o) { return o[0] === F[k]; })) delete F[k]; });
  }
  cleanF();
  function filtering() { return !!(F.q.trim() || FKEYS.some(function (k) { return F[k]; })); }
  function writeURL() {
    if (PAGE !== 'recetas') return;
    var u = new URLSearchParams();
    if (STAGE.comp !== COMP[0].id) u.set('ver', STAGE.comp);
    if (F.q.trim()) u.set('q', F.q.trim());
    FKEYS.forEach(function (k) { if (F[k]) u.set(k, F[k]); });
    if (STAGE.grid) u.set('todas', '1');
    if (q('paleta')) u.set('paleta', q('paleta')); /* paletas.js: el enlace compartido conserva su paleta */
    var s = u.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }
  /* Búsqueda: cada palabra debe aparecer en el nombre, la descripción, los ingredientes o el tipo */
  var FAM = { casera: 'cocina de casa colombiana', costa: 'costa pacifico caribe', mexicana: 'mexicana mexico', ligera: 'ligera', asiatica: 'asiatica oriental' };
  var _hay = {};
  function hay(slug) {
    if (_hay[slug]) return _hay[slug];
    var r = R[slug];
    return (_hay[slug] = norm([r.title, r.description, tipoName(slug), FAM[r.familia] || '']
      .concat(r.ingredients.filter(function (i) { return !/^(fondo|agua|sal\b|sal y)/i.test(i.name); }).map(function (i) { return i.name; })).join(' ')));
  }
  function matchQ(slug) {
    var t = norm(F.q).split(/\s+/).filter(Boolean);
    return t.every(function (w) { var h = hay(slug); return h.indexOf(w) !== -1 || (w.length > 4 && /s$/.test(w) && h.indexOf(w.slice(0, -1)) !== -1); });
  }
  function match(slug, skip) { return matchQ(slug) && FKEYS.every(function (k) { return k === skip || !F[k] || FILTERS[k].test(slug, F[k]); }); }
  function results(c) { return recipesOf(c).filter(function (r) { return match(r.slug); }).map(function (r) { return r.slug; }); }

  /* Estantes: lo que se ve sin buscar. Cortos a propósito; el resto está en "Ver las N". */
  var SHELVES = [
    { id: 'semana', name: 'Esta semana', long: 'Para esta semana', say: 'Lo que Naella propone esta semana.' },
    { id: 'combina', name: 'Van con tu caja', long: 'Combinan con lo que ya elegiste' },
    { id: 'favs', name: 'Favoritas', long: 'Tus favoritas', say: 'Las que guardaste con el corazón.' },
    { id: 'hechas', name: 'Ya cocinadas', long: 'Las que ya cocinaste', say: 'De tus semanas anteriores.' }
  ];
  function shelfList(c, id) {
    var mine = function (s) { return R[s] && compOf(s).id === c.id; };
    if (id === 'combina') return pairing(c).slice(0, 8).map(function (x) { return x.slug; });
    if (id === 'favs') return S.favs.filter(mine);
    if (id === 'hechas') return S.cooked.map(function (h) { return h.s; }).filter(function (s, i, a) { return mine(s) && a.indexOf(s) === i; });
    return ((K && K.curadas[c.id]) || recipesOf(c).slice(0, 6).map(function (r) { return r.slug; })).filter(mine);
  }
  function shelvesFor(c) { return SHELVES.filter(function (x) { return x.id === 'semana' || shelfList(c, x.id).length; }); }
  function defaultShelf(c) { return c.meal && S.picks.length && !picksIn(c).length && shelfList(c, 'combina').length ? 'combina' : 'semana'; }
  function curShelf(c) { return shelvesFor(c).some(function (x) { return x.id === STAGE.shelf; }) ? STAGE.shelf : defaultShelf(c); }
  function stageList(c) { return filtering() ? results(c) : shelfList(c, curShelf(c)); }
  function stageSlug() {
    var c = compById(STAGE.comp), l = stageList(c), ok = STAGE.slug && R[STAGE.slug] && compOf(STAGE.slug).id === c.id;
    if (ok && filtering() && !match(STAGE.slug) && l.length) ok = false;
    if (!ok) STAGE.slug = l[0] || recipesOf(c)[0].slug;
    return STAGE.slug;
  }
  function facts(slug, inline) {
    var c = R[slug].conservation, f = fridgeDays(slug), z = /(\d+)\s*mes/.exec(c.freezer), al = alone(slug);
    return '<ul class="facts' + (inline ? ' facts--row' : '') + '"><li>' + ico('hand') + C.approx(hands(slug)) + ' de trabajo' + (al[0] >= 25 && !inline ? ', y ' + C.approx(al[0]) + ' sola' : '') + '</li>' +
      '<li>' + ico('clock') + '≈ ' + f + ' días en la nevera</li>' +
      '<li>' + ico('snow') + (/no se recomienda/i.test(c.freezer) ? 'Mejor no congelarla' : z ? '≈ ' + z[1] + ' meses en el congelador' : 'Se puede congelar') + '</li></ul>';
  }
  function titleSize(t) { return t.length > 40 ? ' t-s' : t.length > 24 ? ' t-m' : ''; }
  function favBtn(slug) {
    var on = S.favs.indexOf(slug) !== -1;
    return '<button type="button" class="round fav" data-fav="' + slug + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Quitar de tus favoritas' : 'Guardar en tus favoritas') + '" title="' + (on ? 'Está en tus favoritas' : 'Guardar en tus favoritas') + '">' + ico('heart') + '</button>';
  }
  function art(c) { return c.un === 'un' ? 'los' : 'las'; }
  function thumb(s, cur, sub) {
    return '<li><button type="button" class="thumb" data-stage="' + s + '" aria-current="' + (s === cur) + '">' + ph(s, '') +
      '<span>' + esc(R[s].title) + (S.picks.indexOf(s) !== -1 ? '<span class="sr"> (en tu semana)</span>' : '') + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button></li>';
  }
  function finderHTML(c) {
    var all = recipesOf(c);
    var sel = function (k) {
      var fl = FILTERS[k], opts = fl.opts(c), v = F[k] || '';
      if (!opts.length) return '';
      var any = { tipo: 'Tipo', trabajo: 'Trabajo', aguanta: 'Duración', col: 'Colección' }[k];
      return '<label class="fsel' + (v ? ' is-on' : '') + '"><span class="sr">' + fl.label + ' (cualquiera si no eliges)</span><select data-f="' + k + '">' +
        '<option value="">' + any + '</option>' + opts.map(function (o) {
          var n = all.filter(function (r) { return match(r.slug, k) && fl.test(r.slug, o[0]); }).length;
          return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + (n || o[0] === v ? '' : ' disabled') + '>' + esc(o[1]) + (o[0] === v ? '' : ' (' + n + ')') + '</option>';
        }).join('') + '</select>' + ico('down') + '</label>';
    };
    return '<div class="finder" role="search" aria-label="Buscar ' + esc(lc(c.name)) + '">' +
      '<label class="find-q' + (F.q.trim() ? ' is-on' : '') + '">' + ico('search') + '<span class="sr">Buscar ' + esc(lc(c.name)) + ' por nombre o ingrediente</span>' +
      '<input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="' + (FKEYS.some(function (k) { return F[k]; }) ? 'Buscar' : 'Plato o ingrediente') + '" value="' + esc(F.q) + '"></label>' +
      FKEYS.map(sel).join('') + '</div>';
  }
  /* El conteo siempre a la vista cuando hay filtros: "12 de 54" */
  function countHTML(c) {
    var total = recipesOf(c).length, n = results(c).length;
    return '<p class="count" aria-live="polite">' + (filtering() ? '<b>' + n + ' de ' + total + '</b> ' + esc(lc(c.name)) : '<b>' + total + '</b> ' + esc(lc(c.name)) + ' en el recetario') + '</p>' +
      (filtering() ? '<button type="button" class="btn btn--sm btn--quiet" data-fclear>Quitar filtros</button>' : '');
  }
  function noneHTML(c) {
    var drops = (F.q.trim() ? ['<button type="button" class="chip-x" data-fdrop="q">«' + esc(F.q.trim()) + '»' + ico('clear') + '</button>'] : [])
      .concat(FKEYS.filter(function (k) { return F[k]; }).map(function (k) {
        var o = FILTERS[k].opts(c).filter(function (x) { return x[0] === F[k]; })[0];
        return '<button type="button" class="chip-x" data-fdrop="' + k + '"><span class="sr">Quitar </span>' + esc(o ? o[1] : F[k]) + ico('clear') + '</button>';
      }));
    return '<div class="none"><p><b>Ninguna receta de ' + esc(lc(c.name)) + ' cumple todo eso.</b> Quita una condición:</p><div class="chips">' + drops.join('') + '</div></div>';
  }
  function tabsHTML(c, panel) {
    return '<div class="tabs" role="tablist" aria-label="Componentes del plato">' + COMP.map(function (x) {
      var n = picksIn(x).length, sel = x.id === c.id;
      return '<button type="button" role="tab" class="tab" id="tab-' + x.id + '" aria-selected="' + sel + '" aria-controls="' + panel + '" tabindex="' + (sel ? 0 : -1) + '" data-stage-comp="' + x.id + '">' +
        esc(x.name) + (n ? '<span class="n"><span class="sr">, en tu semana: </span>' + n + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function sceneHTML(w) {
    var c = compById(STAGE.comp), slug = stageSlug(), r = R[slug], on = S.picks.indexOf(slug) !== -1;
    var total = recipesOf(c).length, res = results(c), f = filtering();
    var seeAll = '<button type="button" class="btn btn--sm" data-grid="1">Ver ' + art(c) + ' ' + (f ? res.length : total) + '</button>';
    if (STAGE.grid) return gridHTML(c, slug, res, w);
    var feature = '<div class="feature" id="scene-panel" role="tabpanel" aria-labelledby="tab-' + c.id + '"><div>' +
      '<h2 id="h-stage" class="' + titleSize(r.title) + '">' + esc(r.title) + '</h2><p class="desc">' + esc(C.es(r.description)) + '</p>' + facts(slug) +
      (on ? '<p class="in-week">En tu semana: ' + esc(lc(usesLine(slug, w) || 'todavía en ninguna comida')) + '</p>' : '') +
      '<div class="actions">' + pickBtn(slug) + '<a class="btn btn--quiet" href="receta.html?r=' + slug + '">Ver la receta</a></div></div>' +
      '<div class="plate-wrap">' + ph(slug, 'ph--xl', null, r.title) + favBtn(slug) + '</div></div>';
    /* El estante: con filtros muestra los resultados; sin filtros, el estante elegido */
    var shelfId = curShelf(c), list = f ? res : shelfList(c, shelfId), WIN = 5;
    var idx = list.indexOf(slug), start = idx < 0 ? 0 : Math.floor(idx / WIN) * WIN;
    var head = f ? '<div class="shelf-head">' + countHTML(c) + '<span class="sh-end">' + (res.length ? seeAll : '') + '</span></div>' :
      '<div class="shelf-head"><div class="sw" role="group" aria-label="Qué mostrar">' + shelvesFor(c).map(function (x) {
        var n = x.id === 'favs' || x.id === 'hechas' ? shelfList(c, x.id).length : 0;
        return '<button type="button" class="sw-btn" data-shelf="' + x.id + '" aria-pressed="' + (x.id === shelfId) + '" title="' + x.long + '">' + x.name + (n ? ' <span class="n">' + n + '</span>' : '') + '</button>';
      }).join('') + '</div><span class="sh-end">' + seeAll + '</span></div>';
    var say;
    if (f) say = res.length > WIN ? 'Del ' + (start + 1) + ' al ' + Math.min(start + WIN, res.length) + '. ' + 'Ábrelas todas para verlas juntas.' : GUIDE[c.id][1];
    else if (shelfId === 'combina') {
      var by = []; pairing(c).slice(0, 8).forEach(function (x) { x.by.forEach(function (p) { if (by.indexOf(p) === -1) by.push(p); }); });
      say = by.length ? 'Van con ' + listJoin(by.slice(0, 2).map(function (p) { return lc(R[p].title); })) + '.' : 'Van con lo que ya elegiste.';
    } else say = (SHELVES.filter(function (x) { return x.id === shelfId; })[0].say || '');
    var when = {}; S.cooked.forEach(function (h) { if (!when[h.s]) when[h.s] = h.when; });
    var shelf = '<div class="shelf-wrap">' + head + (list.length ? '<div class="shelf"><ul aria-label="' + esc(f ? 'Resultados' : SHELVES.filter(function (x) { return x.id === shelfId; })[0].name) + '">' +
      list.slice(start, start + WIN).map(function (s) { return thumb(s, slug, !f && shelfId === 'hechas' ? when[s] : ''); }).join('') +
      '</ul><div class="shelf-side"><p class="shelf-say"><b>' + GUIDE[c.id][0] + '.</b> ' + esc(say) + '</p>' +
      (list.length > 1 ? '<div class="arrows"><button type="button" class="round" data-stage-step="-1" aria-label="Receta anterior">' + ico('back') + '</button>' +
      '<button type="button" class="round" data-stage-step="1" aria-label="Receta siguiente">' + ico('next') + '</button></div>' : '') + '</div></div>' : noneHTML(c)) + '</div>';
    return '<section class="scene" data-comp="' + c.id + '" aria-labelledby="h-stage">' + tabsHTML(c, 'scene-panel') + feature + finderHTML(c) + shelf + '</section>';
  }
  /* El recetario completo: grilla densa agrupada por tipo. La receta elegida sube al escenario, que queda fijo arriba. */
  function gridHTML(c, slug, res, w) {
    var r = R[slug], on = S.picks.indexOf(slug) !== -1;
    var mini = '<div class="mini" aria-live="polite"><div class="mini-plate">' + ph(slug, '', null, r.title) + '</div><div class="mini-txt">' +
      '<h2 id="h-stage">' + esc(r.title) + '</h2>' + facts(slug, true) +
      (on ? '<p class="in-week">En tu semana: ' + esc(lc(usesLine(slug, w) || 'todavía en ninguna comida')) + '</p>' : '') +
      '<div class="actions">' + pickBtn(slug, true) + '<a class="btn btn--sm btn--quiet" href="receta.html?r=' + slug + '">Ver la receta</a>' + favBtn(slug) + '</div></div></div>';
    var groups = (TIPOS[c.id] || []).map(function (t) {
      var l = res.filter(function (s) { return R[s].tipo === t[0]; });
      if (!l.length) return '';
      return '<section class="grp" aria-labelledby="g-' + t[0] + '"><div class="grp-h"><h3 id="g-' + t[0] + '">' + t[1] + '</h3><span class="grp-n" aria-label="' + plural(l.length, 'receta', 'recetas') + '">' + l.length + '</span></div><ul class="cat-list">' +
        l.map(function (s) { return thumb(s, slug); }).join('') + '</ul></section>';
    }).join('');
    return '<section class="scene is-cat" data-comp="' + c.id + '" aria-labelledby="h-cat">' + tabsHTML(c, 'cat-panel') +
      '<div class="cat-head"><h2 id="h-cat" class="sr">Todas las ' + esc(lc(c.name)) + '</h2>' + finderHTML(c) +
      '<div class="cat-bar">' + countHTML(c) + '<button type="button" class="btn btn--sm btn--main" data-grid="0">' + ico('back') + 'Ver menos</button></div>' + mini + '</div>' +
      '<div class="cat-body" id="cat-panel" role="tabpanel" aria-labelledby="tab-' + c.id + '">' + (res.length ? groups : noneHTML(c)) + '</div></section>';
  }
  function mealText(p) {
    return DAYS[p.d] + ', ' + lc(MEALS[p.m]) + ': ' + MEAL_COMPS.map(function (c) { return p.items[c.id] ? R[p.items[c.id]].title : 'sin ' + c.one; }).join(', ');
  }
  function boxHTML(w) {
    var n = S.picks.length, P = w.P, total = P.length;
    var full = P.filter(function (p) { return MEAL_COMPS.every(function (c) { return p.items[c.id]; }); }).length;
    var st = !n ? ['w-empty', 'Vacía.', 'Elige recetas y se llenan tus recipientes.'] :
      full === total ? ['w-full', 'Llena.', 'Tus ' + total + ' comidas están completas.'] :
      ['w-half', 'A medias.', full + ' de ' + total + ' comidas completas.'];
    var nd = days().length, nm = meals().length;
    var gaps = n ? plateCheck(w).filter(function (x) { return !x.ok && x.c.meal; }) : [];
    var lid = '<div class="lid"><h1 id="h-box">Arma tu semana</h1><p class="state" aria-live="polite"><b class="' + st[0] + '">' + st[1] + '</b>' + st[2] + '</p>' +
      (gaps.length ? '<div class="gaps">' + gaps.map(function (x) {
        return '<button type="button" class="gap-btn" data-comp="' + x.c.id + '" data-stage-comp="' + x.c.id + '" data-gap>' + x.label + '</button>';
      }).join('') + '</div>' : '') +
      (n ? '<div class="actions"><a class="btn" href="semana.html">Ver tu semana día por día</a></div>' : '') + '</div>';
    var size = '<div class="size"><p class="math"><b>' + plural(S.comensales, 'comensal', 'comensales') + ' × ' + plural(nd, 'día', 'días') + ' × ' + plural(nm, 'comida', 'comidas') + '</b> = ' + (S.comensales * nd * nm) + ' porciones</p>' +
      '<div class="size-row"><span id="l-com">Comensales</span><div class="stepper" role="group" aria-labelledby="l-com"><button type="button" data-com="-1" aria-label="Un comensal menos">' + ico('minus') + '</button><output>' + S.comensales + '</output><button type="button" data-com="1" aria-label="Un comensal más">' + ico('plus') + '</button></div></div>' +
      '<div class="size-row"><span id="l-dias">Días</span><div class="days" role="group" aria-labelledby="l-dias">' + DAYS.map(function (d, i) {
        return '<label class="day"><input type="checkbox" data-pday="' + i + '"' + (S.days.indexOf(i) !== -1 ? ' checked' : '') + ' aria-label="' + d + '">' + d.charAt(0) + '</label>';
      }).join('') + '</div></div>' +
      '<div class="size-row"><span id="l-com2">Comidas</span><div class="days" role="group" aria-labelledby="l-com2">' + MEALS.map(function (m, i) {
        return '<label class="day"><input type="checkbox" data-pmeal="' + i + '"' + (S.meals.indexOf(i) !== -1 ? ' checked' : '') + '>' + m + '</label>';
      }).join('') + '</div></div></div>';
    var grid = '<div class="grid-box"><table class="compart"><caption class="sr">Tus recipientes: uno por comida, con proteína, base y vegetal</caption><thead><tr><th scope="col"><span class="sr">Día</span></th>' +
      meals().map(function (m) { return '<th scope="col">' + MEALS[m] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      days().map(function (d) {
        return '<tr><th scope="row"><abbr title="' + DAYS[d] + '" style="text-decoration:none">' + SHORT[d] + '</abbr></th>' + meals().map(function (m) {
          var p = P.filter(function (x) { return x.d === d && x.m === m; })[0];
          var ok = MEAL_COMPS.every(function (c) { return p.items[c.id]; });
          return '<td class="cell' + (ok ? ' is-full' : '') + '"><span class="trio" aria-hidden="true">' + MEAL_COMPS.map(function (c) {
            return p.items[c.id] ? ph(p.items[c.id], '') : emptyPlate(c.id);
          }).join('') + '</span><span class="sr">' + esc(mealText(p)) + '</span></td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table>' +
      '<p class="legend" aria-hidden="true">' + MEAL_COMPS.map(function (c) { return '<span data-comp="' + c.id + '"><i class="dot"></i>' + c.col + '</span>'; }).join('') + '</p></div>';
    var wk = S.picks.filter(function (s) { return !compOf(s).meal; });
    var weekly = '<div class="weekly"><span>Para toda la semana</span>' + (wk.length ? wk.map(function (s) { return ph(s, '', null, R[s].title); }).join('') :
      '<span class="hint">Una salsa, un postre o una bebida, si quieres.</span>') + '</div>';
    var foot;
    if (!n) {
      foot = '<div class="box-foot"><div class="colls-q"><b>¿Prefieres partir de algo? Llénala con una colección.</b><div class="actions">' + COLLECTIONS.map(function (k) {
        return '<button class="btn btn--sm" type="button" data-coll="' + k.id + '">' + esc(k.name) + '</button>';
      }).join('') + '</div></div></div>';
    } else {
      foot = '<div class="box-foot"><p class="small">' + summarySentence(w) + '</p>' +
        '<div class="actions"><a class="btn" href="mercado.html">Ver la lista de mercado</a></div></div>';
    }
    return '<section class="box" aria-labelledby="h-box">' + lid + '<div class="box-body">' + size + grid + weekly + foot + '</div></section>';
  }
  PAGES.recetas = function () {
    var w = week();
    var combos = COMBOS.slice(0, 3).map(function (cb) {
      var missing = cb.filter(function (s) { return S.picks.indexOf(s) === -1; });
      return '<li class="combo"><div class="trio">' + cb.map(function (s) { return ph(s, 'ph--xs', 'receta.html?r=' + s); }).join('') + '</div>' +
        '<div><h3>' + esc(R[cb[0]].title) + ' con ' + esc(listJoin(cb.slice(1).map(function (s) { return lc(R[s].title); }))) + '</h3><p>Así lo sirve Dani en su planeador.</p></div>' +
        (missing.length ? '<button type="button" class="btn btn--sm" data-combo="' + cb.join('+') + '">Agregar ' + (missing.length === cb.length ? 'las ' + cb.length : 'lo que falta (' + missing.length + ')') + '</button>' : '<span class="done">Ya está en tu semana</span>') + '</li>';
    }).join('');
    var below = '<div class="below"><section aria-labelledby="h-ideas"><h2 id="h-ideas">Ideas para combinar</h2><p class="intro">Platos que ya funcionan juntos. Agrégalos y júntalos en una misma comida desde tu semana.</p><ul class="combos">' + combos + '</ul></section>' +
      '<section id="colecciones" aria-labelledby="h-coll"><h2 id="h-coll">Colecciones</h2><p class="intro">Puntos de partida. Reemplazan tus recetas, y puedes deshacerlo.</p><ul class="colls">' +
      COLLECTIONS.map(function (k) {
        var cov = k.cover === 'book-mexico-cover' ? '<img class="cover-img" src="' + img(k.cover) + '" alt="">' : ph(k.cover, '');
        return '<li class="coll">' + cov + '<div><h3>' + esc(k.name) + '</h3><p>' + esc(k.kind) + '. ' + esc(k.text) + '</p><button type="button" class="btn btn--sm" data-coll="' + k.id + '">Usar estas ' + k.picks.length + ' recetas</button></div></li>';
      }).join('') + '</ul></section></div>';
    main.innerHTML = '<div class="wrap"><div class="hero">' + sceneHTML(w) + boxHTML(w) + '</div>' + below + '</div>' + footer();
  };
  function toScene() {
    var sc = document.querySelector('.scene'); if (sc && sc.getBoundingClientRect().top < 0) sc.scrollIntoView({ block: 'start', behavior: REDUCED ? 'auto' : 'smooth' });
  }
  function setComp(id) { STAGE.comp = id; STAGE.slug = null; STAGE.shelf = null; delete F.tipo; cleanF(); writeURL(); }
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-stage-comp]'))) {
      var id = t.getAttribute('data-stage-comp');
      /* "Falta un vegetal": abre ese componente con lo que combina con tu caja, sin filtros */
      if (t.hasAttribute('data-gap')) { F = { q: '' }; STAGE.grid = false; }
      if (PAGE !== 'recetas') { location.href = 'index.html?ver=' + id; return; }
      setComp(id);
      rerender('#tab-' + STAGE.comp); toScene();
      return;
    }
    if ((t = e.target.closest('[data-stage]'))) { STAGE.slug = t.getAttribute('data-stage'); rerender('[data-stage="' + STAGE.slug + '"]'); return; }
    if ((t = e.target.closest('[data-stage-step]'))) {
      var c0 = compById(STAGE.comp), l = stageList(c0);
      if (!l.length) l = recipesOf(c0).map(function (r) { return r.slug; });
      var i = l.indexOf(stageSlug()), st = +t.getAttribute('data-stage-step');
      STAGE.slug = l[i < 0 ? (st > 0 ? 0 : l.length - 1) : (i + st + l.length) % l.length];
      rerender('[data-stage-step="' + st + '"]'); return;
    }
    if ((t = e.target.closest('[data-shelf]'))) { STAGE.shelf = t.getAttribute('data-shelf'); STAGE.slug = null; rerender('[data-shelf="' + STAGE.shelf + '"]'); return; }
    if ((t = e.target.closest('[data-grid]'))) {
      STAGE.grid = t.getAttribute('data-grid') === '1'; writeURL();
      rerender(STAGE.grid ? '[data-grid="0"]' : '[data-grid="1"]'); toScene(); return;
    }
    if ((t = e.target.closest('[data-fclear]'))) { F = { q: '' }; writeURL(); rerender('#q'); return; }
    if ((t = e.target.closest('[data-fdrop]'))) {
      var fk = t.getAttribute('data-fdrop'); if (fk === 'q') F.q = ''; else delete F[fk];
      writeURL(); rerender(document.querySelector('[data-fdrop]:not([data-fdrop="' + fk + '"])') ? '[data-fdrop]' : '#q'); return;
    }
    if ((t = e.target.closest('[data-fav]'))) {
      var fs = t.getAttribute('data-fav'), fi = S.favs.indexOf(fs);
      if (fi === -1) S.favs.push(fs); else S.favs.splice(fi, 1);
      save(); rerender('[data-fav="' + fs + '"]');
      toast(fi === -1 ? R[fs].title + ' quedó en tus favoritas.' : R[fs].title + ' salió de tus favoritas.');
      return;
    }
    var k = e.target.closest('[data-coll]');
    if (k) {
      var col = COLLECTIONS.filter(function (x) { return x.id === k.getAttribute('data-coll'); })[0];
      var prev = S.picks.slice(), prevOv = clone(S.ov);
      S.picks = col.picks.slice(); S.ov = {}; save(); rerender();
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
      serve('.cell .ph:not(.empty), .weekly .ph');
      toast('Tu semana ahora tiene las ' + col.picks.length + ' recetas de ' + col.name + '.', function () { S.picks = prev; S.ov = prevOv; save(); rerender(); });
      return;
    }
    var cb = e.target.closest('[data-combo]');
    if (cb) {
      var added = cb.getAttribute('data-combo').split('+').filter(function (s) { return S.picks.indexOf(s) === -1; });
      added.forEach(function (s) { S.picks.push(s); });
      save(); rerender('[data-combo]');
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
      added.forEach(serveSlug);
    }
  });
  /* Buscar y filtrar: cada cambio rehace el estante y el conteo, sin perder el foco ni el cursor */
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'q' || PAGE !== 'recetas') return;
    var pos = e.target.selectionStart;
    F.q = e.target.value; writeURL(); rerender();
    var n = document.getElementById('q'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch (x) { /* type=search */ } }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.matches || !t.matches('select[data-f]')) return;
    var fk = t.getAttribute('data-f'); if (t.value) F[fk] = t.value; else delete F[fk];
    writeURL(); rerender('select[data-f="' + fk + '"]');
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('[role="tab"][data-stage-comp]');
    if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var i = COMP.map(function (c) { return c.id; }).indexOf(t.getAttribute('data-stage-comp'));
    setComp(COMP[(i + (e.key === 'ArrowRight' ? 1 : -1) + COMP.length) % COMP.length].id);
    rerender('#tab-' + STAGE.comp);
  });

  /* ---------- receta: el plato sobre su campo; ingredientes y pasos en calma ---------- */
  PAGES.receta = function () {
    var slug = q('r'); if (!R[slug]) slug = 'tinga-de-pollo';
    var w = week(), r = C.recipe(slug, w.plan), comp = compOf(slug), p = porOf(slug, w), on = S.picks.indexOf(slug) !== -1;
    document.title = r.title + ' · Naella';
    var uses = '';
    if (on && p && p.kind === 'comida') {
      var ds = {}; p.uses.forEach(function (u) { ds[u.day] = (ds[u.day] || 0) + 1; });
      uses = '<div class="uses"><p><strong>En tu semana: ' + plural(p.meals, 'comida', 'comidas') + '</strong>. ' + p.meals + ' × ' + plural(S.comensales, 'comensal', 'comensales') + ' = ' + plural(p.portions, 'porción', 'porciones') + '.</p>' +
        '<div class="days" aria-label="Días en que la comes">' + DAYS.map(function (d, i) {
          return '<span class="day ' + (ds[d] ? 'is-on' : 'is-off') + '" aria-label="' + d + (ds[d] ? ': ' + plural(ds[d], 'comida', 'comidas') : ': no') + '">' + SHORT[i] + (ds[d] > 1 ? ' ×' + ds[d] : '') + '</span>';
        }).join('') + '</div><p class="small" style="margin-top:12px">' + esc(r.batchNote) + ' <a href="semana.html">Cambiar en qué comidas va</a></p></div>';
    } else if (on && p) {
      uses = '<div class="uses"><p><strong>En tu semana: una tanda</strong> para acompañar cualquier comida, ' + plural(p.portions, 'porción', 'porciones') + '.</p><p class="small">' + esc(r.batchNote) + '</p></div>';
    } else if (on) {
      uses = '<div class="uses"><p><strong>Está en tu semana, pero no va en ninguna comida.</strong> <a href="semana.html">Ponla en un día</a>.</p></div>';
    } else {
      uses = '<div class="uses"><p>No está en tu semana. Ves la receta base, para ' + plural(r.yield || r.portions, 'porción', 'porciones') + '. Al agregarla, las cantidades se ajustan a tus comidas y comensales.</p></div>';
    }
    var mates = combosFor(slug).slice(0, 3);
    if (mates.length < 3) { // lo que mejor combina, de los otros componentes del plato, en turnos
      var pools = MEAL_COMPS.filter(function (c) { return c.id !== comp.id; }).map(function (c) {
        return recipesOf(c).map(function (x) { return x.slug; }).filter(function (s) { return mates.indexOf(s) === -1; })
          .sort(function (a, b) { return pairScore(b, slug) - pairScore(a, slug) || (!!R[a].prueba - !!R[b].prueba); });
      });
      for (var pi = 0; mates.length < 3 && pi < 6; pi++) { var pool = pools[pi % pools.length]; if (pool.length) mates.push(pool.shift()); }
    }
    var sib = recipesOf(comp), si = sib.map(function (x) { return x.slug; }).indexOf(slug);
    var prev = sib[(si - 1 + sib.length) % sib.length], next = sib[(si + 1) % sib.length];
    main.innerHTML = '<div class="wrap"><div class="rec-top" data-comp="' + comp.id + '"><div>' +
      '<h1>' + esc(r.title) + '</h1><p class="desc">' + esc(r.description) + '</p>' + uses +
      '<div class="actions">' + pickBtn(slug) + (on ? '<a class="btn" href="semana.html">Ver tu semana</a>' : '') + '<a class="btn btn--quiet" href="index.html?ver=' + comp.id + '">Más ' + esc(lc(comp.name)) + '</a></div>' +
      '<div class="keep"><div><h3>En la nevera</h3><p>' + esc(r.conservation.fridge) + '</p></div><div><h3>En el congelador</h3><p>' + esc(r.conservation.freezer) + '</p></div></div>' +
      '</div>' + ph(slug, 'ph--xl', null, r.title) + '</div>' +
      '<div class="rec-body"><section aria-labelledby="h-ing" class="stick"><h2 id="h-ing">Ingredientes</h2><p class="small muted" style="margin-top:4px">' + (on ? 'Para tus ' + plural(r.portions, 'porción', 'porciones') : 'Receta base') + '</p><ul class="ing">' +
      r.ingredients.map(function (i) { return '<li><span>' + esc(i.name) + (i.note ? ', ' + esc(i.note) : '') + '</span><b>' + esc(i.amount || '') + '</b></li>'; }).join('') +
      '</ul></section><section aria-labelledby="h-st"><h2 id="h-st">Paso a paso</h2><ol class="steps">' + r.steps.map(function (s) { return '<li><p>' + esc(s) + '</p></li>'; }).join('') + '</ol>' +
      (r.notes ? '<p class="note">' + esc(r.notes) + '</p>' : '') + '</section></div>' +
      '<section class="mates" aria-labelledby="h-comb"><h2 id="h-comb">Combina con…</h2><p>' + (combosFor(slug).length ? 'Lo que Dani sirve con ' + esc(lc(r.title)) + ' en su planeador.' : 'Sugerencias para completar el plato.') + '</p>' +
      '<ul class="mate-row">' + mates.map(function (s) {
        return '<li class="mate" data-comp="' + compOf(s).id + '">' + ph(s, '', 'receta.html?r=' + s) + '<div><h3><a href="receta.html?r=' + s + '">' + esc(R[s].title) + '</a></h3>' + pickBtn(s, true) + '</div></li>';
      }).join('') + '</ul></section>' +
      '<nav class="pn" aria-label="Más ' + esc(lc(comp.name)) + '"><a href="receta.html?r=' + prev.slug + '">' + ico('back') + '<span class="pn-t">' + esc(prev.title) + '</span></a><a href="receta.html?r=' + next.slug + '"><span class="pn-t">' + esc(next.title) + '</span>' + ico('next') + '</a></nav></div>' + footer();
  };

  /* ---------- tu semana: el reparto día por día (S15) ---------- */
  function slotSelect(p, c) {
    var cur = p.items[c.id] || '', mine = S.picks.filter(function (s) { return compOf(s).id === c.id; });
    var others = recipesOf(c).filter(function (r) { return mine.indexOf(r.slug) === -1; });
    var id = 'sel-' + p.key + '-' + c.id;
    var label = c.col + ', ' + lc(MEALS[p.m]) + ' del ' + lc(DAYS[p.d]);
    return '<div class="slot" data-comp="' + c.id + '">' + (cur ? ph(cur, '') : emptyPlate(c.id)) +
      '<div class="sel"><label class="sr" for="' + id + '">' + esc(label) + '</label><select id="' + id + '" data-slot="' + p.key + '" data-comp="' + c.id + '" class="' + (p.mine[c.id] ? 'mine' : '') + (cur ? '' : ' none') + '">' +
      '<option value=""' + (cur ? '' : ' selected') + '>Sin ' + c.one + '</option>' +
      (mine.length ? '<optgroup label="Tus ' + c.few + '">' + mine.map(function (s) { return '<option value="' + s + '"' + (s === cur ? ' selected' : '') + '>' + esc(R[s].title) + '</option>'; }).join('') + '</optgroup>' : '') +
      /* Con el recetario completo, las demás van agrupadas por tipo para encontrarlas en una lista larga */
      (TIPOS[c.id] || []).map(function (t) {
        var g = others.filter(function (r) { return r.tipo === t[0]; });
        return g.length ? '<optgroup label="Agregar: ' + esc(lc(t[1])) + '">' + g.map(function (r) { return '<option value="' + r.slug + '">' + esc(r.title) + '</option>'; }).join('') + '</optgroup>' : '';
      }).join('') +
      '</select>' + ico('down') + '</div></div>';
  }
  PAGES.semana = function () {
    var w = week(), P = w.P, hasOv = Object.keys(S.ov).length > 0;
    var ajustes = '<section class="ajustes" id="ajustes" aria-label="Qué planeas">' +
      '<fieldset><legend>Comensales</legend><div class="stepper"><button type="button" data-com="-1" aria-label="Un comensal menos">' + ico('minus') + '</button><output aria-live="polite">' + S.comensales + '</output><button type="button" data-com="1" aria-label="Un comensal más">' + ico('plus') + '</button></div></fieldset>' +
      '<fieldset><legend>Días que planeas</legend><div class="days">' + DAYS.map(function (d, i) {
        return '<label class="day"><input type="checkbox" data-pday="' + i + '"' + (S.days.indexOf(i) !== -1 ? ' checked' : '') + ' aria-label="' + d + '">' + SHORT[i] + '</label>';
      }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Comidas que planeas</legend><div class="days">' + MEALS.map(function (m, i) {
        return '<label class="day"><input type="checkbox" data-pmeal="' + i + '"' + (S.meals.indexOf(i) !== -1 ? ' checked' : '') + '>' + m + '</label>';
      }).join('') + '</div></fieldset></section>';
    var rows = '';
    DAYS.forEach(function (dname, d) {
      if (S.days.indexOf(d) === -1) {
        rows += '<tr class="offrow"><td colspan="5"><div class="dh"><h3>' + dname + '</h3><span class="muted small">No planeas este día.</span><button type="button" class="btn btn--sm btn--quiet" data-pday-on="' + d + '">Planear el ' + lc(dname) + '</button></div></td></tr>';
        return;
      }
      var mine = P.filter(function (p) { return p.d === d; });
      var otherDays = days().filter(function (x) { return x !== d; });
      rows += '<tr class="dayrow"><th colspan="5" scope="rowgroup"><div class="dh"><h3 id="d-' + d + '">' + dname + '</h3>' +
        '<div class="tools"><details class="copy"><summary class="btn btn--sm btn--quiet">' + ico('copy') + 'Copiar el ' + lc(dname) + ' a…</summary>' +
        '<div class="copy-pop" role="group" aria-label="Copiar el ' + lc(dname) + '"><p>Las comidas del ' + lc(dname) + ' reemplazan las de los días que marques.</p><div class="days">' +
        otherDays.map(function (x) { return '<label class="day"><input type="checkbox" data-copyto="' + x + '" aria-label="' + DAYS[x] + '">' + SHORT[x] + '</label>'; }).join('') +
        '</div><button type="button" class="btn btn--main btn--sm" data-copy="' + d + '">Copiar</button></div></details></div></div></th></tr>';
      mine.forEach(function (p, i) {
        var empty = !MEAL_COMPS.some(function (c) { return p.items[c.id]; });
        var miss = MEAL_COMPS.filter(function (c) { return !p.items[c.id]; });
        var touched = MEAL_COMPS.some(function (c) { return p.mine[c.id]; });
        var note = empty ? 'Vacía' : miss.length ? 'Falta ' + miss[0].un + ' ' + miss[0].one : touched ? 'Elegida por ti' : '';
        rows += '<tr class="mealrow' + (i === 0 ? ' first' : '') + (i === mine.length - 1 ? ' last' : '') + '"><th scope="row" class="ml">' + MEALS[p.m] + (note ? '<small>' + note + '</small>' : '') + '</th>' +
          MEAL_COMPS.map(function (c) { return '<td>' + slotSelect(p, c) + '</td>'; }).join('') +
          '<td><button type="button" class="icon-btn" data-clear="' + p.key + '" aria-label="Vaciar ' + lc(MEALS[p.m]) + ' del ' + lc(dname) + '" title="Vaciar esta comida"' + (empty ? ' disabled' : '') + '>' + ico('clear') + '</button></td></tr>';
      });
    });
    var table = '<table class="board"><caption class="sr">Tu semana, comida por comida</caption><colgroup><col style="width:150px"><col><col><col><col style="width:64px"></colgroup><thead><tr><th scope="col">Comida</th>' + MEAL_COMPS.map(function (c) { return '<th scope="col" data-comp="' + c.id + '"><span>' + c.col + '</span></th>'; }).join('') + '<th scope="col"><span class="sr">Vaciar</span></th></tr></thead><tbody>' + rows + '</tbody></table>';
    var recs = '<section class="queda" aria-labelledby="h-queda"><h2 id="h-queda">Tus recetas en la semana</h2><ul class="mine-recs">' + S.picks.map(function (s) {
        var p = porOf(s, w), line = p ? (p.kind === 'extra' ? 'Una tanda, ' + plural(p.portions, 'porción', 'porciones') : usesLine(s, w)) : '';
        return '<li>' + ph(s, 'ph--xs') + '<div><a href="receta.html?r=' + s + '">' + esc(R[s].title) + '</a><span class="' + (p ? '' : 'zero') + '">' + (line || 'En ninguna comida') + '</span></div></li>';
      }).join('') + '</ul></section>';
    var sum = '<div class="queda-line" aria-live="polite"><p><b>Así queda:</b> ' + summarySentence(w) + '</p>' + checkHTML(w, 'index.html') + '</div>';
    var n = S.picks.length, slots = P.length;
    var ghost = '<ul class="ghost-week">' + days().map(function (d) {
      return '<li><b>' + DAYS[d] + '</b><span class="gw-meals">' + meals().map(function (m) {
        return '<span class="gw-meal">' + MEALS[m] + '<span class="gw-dots" aria-hidden="true"><i data-comp="proteinas"></i><i data-comp="bases"></i><i data-comp="vegetales"></i></span></span>';
      }).join('') + '</span></li>';
    }).join('') + '</ul><p class="small">Cada comida: una proteína, una base y un vegetal. Cambia arriba los días y las comidas, y esto se ajusta.</p>';
    main.innerHTML = '<div class="wrap"><div class="page-head"><div><h1>Tu semana, día por día</h1>' +
      (n ? '<p>Naella te propone este reparto con tus ' + plural(n, 'receta', 'recetas') + '; cámbialo como quieras. Cada cambio rehace la lista de mercado y el orden para cocinar.</p>' :
        '<p>Aquí decides qué comes cada día. Primero marca para cuántos cocinas y qué días planeas.</p>') + '</div>' +
      (n ? '<div class="actions"><a class="btn" href="index.html">Agregar recetas</a><a class="btn btn--main" href="mercado.html" data-confirm>Listo, a la lista de mercado ' + ico('next') + '</a></div>' : '') + '</div>' +
      '<div class="panel plan-panel">' + ajustes + (n ? sum : '') + '</div>' +
      (n ? '<div class="board-top"><p class="legend"><span class="sample">Así se ve lo que eliges tú</span>' + (hasOv ? '<button type="button" class="btn btn--sm btn--quiet" data-unov>Volver al reparto de Naella</button>' : '<span class="muted">Lo demás lo repartió Naella.</span>') + '</p></div>' + table + recs :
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
    var cols = w.market.map(function (s) {
      var got = s.items.filter(function (it) { return S.bag[itemKey(it)]; }).length;
      return '<section class="mk-sec" id="mk-' + esc(s.section.replace(/\W+/g, '-')) + '"><div class="mk-head"><h2>' + esc(s.section) + '</h2><span>' + got + ' de ' + s.items.length + '</span></div><ul class="mk-list">' +
        s.items.map(function (it) {
          var k = itemKey(it), on = !!S.bag[k];
          var labels = []; it.uses.forEach(function (u) { if (u.label && labels.indexOf(u.label) === -1) labels.push(u.label); });
          var forTxt = it.noRecipe ? 'La receta todavía no está en la app.' : labels.length ? 'Para ' + listJoin(labels.map(lc)) + '.' : '';
          return '<li class="mk-item' + (on ? ' is-have' : '') + '"><label><input type="checkbox" data-have="' + esc(k) + '"' + (on ? ' checked' : '') + '><span class="nm">' + esc(it.name) + (it.optional ? ' (opcional)' : '') + '</span><span class="qt">' + esc(it.total) + (it.buy ? '<br><span class="small">compra ' + esc(it.buy) + '</span>' : '') + '</span>' +
            (forTxt ? '<span class="for">' + esc(forTxt) + '</span>' : '') + '</label></li>';
        }).join('') + '</ul></section>';
    }).join('');
    var side = '<aside class="panel stick mk-side" aria-labelledby="h-mk-side"><h2 id="h-mk-side">' + (left ? 'Te faltan ' + left + ' de ' + w.items : 'Tienes todo el mercado') + '</h2>' +
      '<p class="small" style="margin-top:4px">Para ' + plural(S.comensales, 'comensal', 'comensales') + ', ' + daysPhrase() + '.</p>' +
      '<label class="toggle"><input type="checkbox" data-hidehave' + (S.hideHave ? ' checked' : '') + '>Ocultar lo que ya tienes</label>' +
      '<ul class="secprog">' + w.market.map(function (s) {
        var got = s.items.filter(function (it) { return S.bag[itemKey(it)]; }).length;
        return '<li><a href="#mk-' + esc(s.section.replace(/\W+/g, '-')) + '">' + esc(s.section) + '</a><span>' + (got === s.items.length ? 'Completa' : got + ' de ' + s.items.length) + '</span></li>';
      }).join('') + '</ul>' +
      (bond ? '<div class="remind">' + ico('moon') + '<p><b>La noche antes de preparar</b>, deja marinando la bondiola (' + esc(bond) + '). Así las carnitas quedan mejor.</p></div>' : '') +
      '<div class="links" style="display:grid;gap:8px;margin-top:24px"><a class="btn btn--main" href="preparar.html">Sigue: preparar ' + ico('next') + '</a></div></aside>';
    var ghost = '<ul class="ghost-list">' + D.shopping.map(function (s) { return '<li><span class="gbox" aria-hidden="true"></span>' + esc(s.section) + '</li>'; }).join('') + '</ul>';
    main.innerHTML = '<div class="wrap"><div class="page-head"><div><h1>Lista de mercado</h1><p>' +
      (w.items ? 'Sale de tus ' + plural(S.picks.length, 'receta', 'recetas') + ' repartidas en ' + plural(w.comidas, 'comida', 'comidas') + '. Marca lo que ya tienes en la despensa o ya echaste a la bolsa.' :
        'Se arma sola con las recetas de tu semana, sumadas para tus comensales.') + '</p></div></div>' +
      (w.items ? '<div class="mk-wrap' + (S.hideHave ? ' hide-have' : '') + '"><div class="mk-cols">' + cols + '</div>' + side + '</div>' :
        emptyBlock({ title: 'Todavía no hay nada que comprar', missing: S.picks.length ? 'Faltan comidas con recetas en tu semana.' : 'Faltan tus recetas.',
          text: 'Con ellas, Naella suma los ingredientes de toda la semana para ' + plural(S.comensales, 'comensal', 'comensales') + ' y te dice para qué receta es cada uno. Marcas lo que ya tienes y ves cuánto te falta.',
          showTitle: 'Tu lista vendrá ordenada por secciones', show: ghost })) + '</div>' + footer();
  };

  /* ---------- preparar: sesión guiada con riel de tiempo (04) ---------- */
  PAGES.preparar = function () {
    var w = week(), steps = w.steps;
    if (!steps.length) {
      var ghost = '<ol class="ghost-rail"><li><time>' + clock(0) + '</time><span><b>Alista tus utensilios</b>Todo a la mano antes de prender el fogón.</span></li>' +
        '<li class="gr-mid"><time>Después</time><span><b>Tus recetas, en orden</b>Lo que más tarda va primero y lo demás se hace mientras tanto.</span></li>' +
        '<li><time>Al final</time><span><b>Guarda y etiqueta</b>Cada recipiente con su nombre y su día.</span></li></ol>';
      main.innerHTML = '<div class="wrap"><div class="page-head"><div><h1>Preparar</h1><p>Una sola sesión el domingo para cocinar toda la semana, paso a paso.</p></div></div>' +
        emptyBlock({ title: 'Todavía no hay nada que cocinar', missing: 'Faltan tus recetas y el mercado.',
          text: 'Cuando los tengas, Naella te guía con la hora de cada paso, lo que necesitas a mano y lo que se está cocinando solo mientras tanto.',
          showTitle: 'Así va el domingo', show: ghost }) + '</div>' + footer();
      return;
    }
    var qp = parseInt(q('paso'), 10);
    if (!isNaN(qp) && !PAGES._paso) { S.step = Math.max(0, Math.min(steps.length, qp - 1)); PAGES._paso = true; save(); }
    S.step = Math.max(0, Math.min(steps.length, S.step));
    var allDone = steps.every(function (s) { return S.done[s.id]; });
    var rail = '<nav class="rail" aria-label="Pasos de la sesión"><h2>Domingo</h2><p class="small">' + clock(0) + ' a ' + clock(steps.end) + ', ' + hm(steps.end) + '</p><p class="rail-key small" aria-hidden="true"><span><i class="tl-h"></i>Tus manos</span><span><i class="tl-a"></i>Se cocina sola</span></p><ol>' + steps.map(function (s, i) {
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
        '<div class="hands"><div>' + ico('hand') + '<span><b>Tus manos</b>' + C.approx(s.hands) + '</span></div><div>' + ico('clock') + '<span><b>Después, sola</b>' + (s.alone ? C.approx(s.alone) + ', ' + esc(s.aloneWhere) : 'Nada: queda lista') + '</span></div></div>' +
        body + '</div><div class="stepbar">' + (S.step > 0 ? '<button type="button" class="btn" data-goto="' + (S.step - 1) + '">' + ico('back') + 'Atrás</button>' : '<span></span>') +
        '<button type="button" class="btn btn--main" data-listo="' + S.step + '">' + (nx ? 'Listo, sigue: ' + esc(nx.title) : 'Listo, terminé la sesión') + '</button></div></article>';
      var cooking = steps.filter(function (x, i) { return i < S.step && x.alone && x.start + x.hands + x.alone > s.start; });
      sideHTML = '<aside class="panel stick" aria-labelledby="h-mt"><h2 id="h-mt">Mientras tanto</h2>' +
        (cooking.length ? '<ul class="meanwhile">' + cooking.map(function (x) {
          return '<li><b>' + esc(x.title) + '</b><span>Sigue sola: ' + esc(x.aloneWhere) + '. Le quedan ' + C.approx(x.start + x.hands + x.alone - s.start) + '.</span></li>';
        }).join('') + '</ul>' : '<p style="margin-top:8px">Todavía no hay nada al fuego.</p>') +
        (nx ? '<p class="small" style="margin-top:16px"><b>Después:</b> ' + esc(nx.title) + ', a las ' + clock(nx.start) + '</p>' : '') + '</aside>';
    }
    main.innerHTML = '<div class="wrap"><div class="session">' + rail + '<div>' + center + '</div>' + (sideHTML || '<div></div>') + '</div></div>' + footer();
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
  function fridgeDays(slug) { var t = R[slug].conservation.fridge, m = /(\d+)\s*d[ií]as\s*aprox/i.exec(t) || /(\d+)\s*d[ií]as/.exec(t); return m ? +m[1] : 4; }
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
      main.innerHTML = '<div class="wrap"><div class="page-head"><div><h1>Armar</h1><p>Entre semana no cocinas: calientas, juntas y sirves lo que preparaste el domingo.</p></div></div>' +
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
        var a = ASM[s] || R[s].asm || [3, 1, 'Calienta'], frozen = s === 'pollo-a-la-mexicana' || dayOffset > fridgeDays(s);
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
    main.innerHTML = '<div class="wrap"><div class="page-head"><div><h1>Armar el ' + lc(DAYS[d]) + '</h1><p>Lo cocinaste el domingo. Hoy solo calientas, juntas y sirves.</p></div></div>' +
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
