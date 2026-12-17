/* Naella flujos · cálculo único de cantidades (S13). Lo usan las 4 propuestas.
   Requiere window.DATA (../shared/data.js) cargado antes:
     <script src="../shared/data.js"></script>
     <script src="../shared/calc.js"></script>

   QUÉ SIGNIFICA CADA CANTIDAD DE data.js (decisión documentada; ver README "Modelo de cantidades")
   - Una porción = lo que come 1 comensal en 1 comida. Cada entrada de un plan que apunta a una receta
     (optionId con linkedRecipeSlug, o recipeSlug directo) cuenta 1 porción por comensal.
       porciones(receta) = nº de entradas del plan con esa receta × comensales
   - Proteína principal en gramos con decimales (198,4 g pechuga/bondiola/tofu, 176,4 g contramuslo) es
     POR PORCIÓN. El resto de ingredientes de la receta es POR TANDA BASE.
   - Tanda base ("yield"): en recetas con proteína por porción, la tanda es de 3,5 lb = 1587,6 g de
     proteína (así lo dice la mise en place: "3.5 lb de pechugas", "3.5 lb de contramuslos", "3.5 lb de
     tofu"), o sea round(1587,6 / g por porción): 8 porciones (198,4 g) y 9 porciones (176,4 g).
     Las demás recetas no dicen su rendimiento: se asume 8 porciones (2 comensales × 4 comidas, el
     plan por defecto del planeador). AMBIGÜEDAD a confirmar con la dueña.
   - Todos los ingredientes de una receta escalan igual: factor = porciones / yield. Así la proteína
     queda en g por porción × porciones y los condimentos en proporción.
   - Opciones sin receta con shoppingItems (huevos, queso feta, aguacate, queso para gratinar):
     quantityPerPerson es por comensal POR COMIDA en que aparece (4 huevos ≈ 200 g, igual a la porción
     de proteína de 198,4 g). Las demás opciones sin receta (frutas, arepa, pan, brotes, ensaladas...)
     se cuentan en "porciones" porque data.js no trae su cantidad.
   - Extras (salsas, aderezo, postre, bebida) no van en comidas: plan.extras. Una tanda base acompaña
     la semana de 2 comensales y escala con los comensales: porciones = yield × comensales / 2.
   - DATA.shopping y los números del texto de DATA.mise son de la tanda base y a veces contradicen la
     receta (p. ej. arroz: mise "½ taza de cilantro", receta 1½ tazas). No se usan para cantidades: la
     lista de mercado y preparar salen de las recetas escaladas. El texto de la mise se conserva sin
     sus números y cada renglón muestra la cantidad del ingrediente escalado.

   Plan (entrada de todas las funciones):
     { comensales: 2,
       days: [ { day: 'Lunes', meals: [ { optionId: 'p-tinga-pollo', mealLabel: 'Comida 1', category: 'proteina' },
                                        { recipeSlug: 'arroz-cilantro-y-limon' } ] } ],
       extras: [ 'salsa-verde', { recipeSlug: 'pan-de-churro', portions: 8 } ] }   // extras opcional

   API (window.NaellaCalc): ver README.md. Todas las cantidades mostrables vienen en `amount` (texto
   ya formateado en español de Colombia); `qty` es el número crudo en `unit` por si hace falta sumar. */
(function (root) {
  'use strict';
  var D = root.DATA;
  if (!D) throw new Error('NaellaCalc: falta window.DATA (carga ../shared/data.js antes de calc.js)');

  var BASE_COMENSALES = D.config.peopleCount || 2;
  var LOTE_PROTEINA_G = 1587.6; // 3,5 lb
  var YIELD_POR_DEFECTO = 8;

  var R = {}, O = {};
  D.recipes.forEach(function (r) { R[r.slug] = r; });
  D.options.forEach(function (o) { O[o.id] = o; });

  /* ---------------- texto ---------------- */
  function es(s) {
    if (s == null) return '';
    return String(s)
      .replace(/Zumos/g, 'Jugos').replace(/zumos/g, 'jugos')
      .replace(/Zumo/g, 'Jugo').replace(/zumo/g, 'jugo')
      .replace(/refrigerador/g, 'nevera')
      .replace(/(\d)\.(\d)/g, '$1,$2');
  }
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

  /* ---------------- formato ---------------- */
  var FR = [[0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, '']];
  var dec = function (n, d) { return String(Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).replace('.', ','); };
  /* número casero: entero + fracción (¼ ⅓ ½ ⅔ ¾ ⅛). Devuelve {text, value} con el valor redondeado. */
  function household(n) {
    if (n >= 20) return { text: String(Math.round(n)), value: Math.round(n) };
    if (n >= 10) { var h = Math.round(n * 2) / 2; return { text: Math.floor(h) + (h % 1 ? '½' : ''), value: h }; }
    var i = Math.floor(n), f = n - i, best = FR[0];
    FR.forEach(function (c) { if (Math.abs(c[0] - f) < Math.abs(best[0] - f)) best = c; });
    if (best[0] === 1) { i += 1; best = FR[0]; }
    var v = i + best[0];
    if (v === 0) return { text: dec(n, 2), value: n };
    return { text: (i ? String(i) : '') + best[1], value: v };
  }
  var PLURAL = { taza: 'tazas', cucharada: 'cucharadas', cucharadita: 'cucharaditas', unidad: 'unidades', 'porción': 'porciones' };
  /* format(qty, unit) -> texto. g/ml con kg/l sobre 1000; tazas, cucharadas y unidades con fracciones. Nunca lb. */
  function format(q, unit) {
    if (q == null) return 'al gusto';
    if (unit === 'g' || unit === 'ml') {
      var big = unit === 'g' ? 'kg' : 'l';
      if (q >= 1000) return dec(Math.round(q / 50) * 50 / 1000, 2) + ' ' + big;
      if (q >= 100) return Math.round(q / 10) * 10 + ' ' + unit;
      if (q >= 20) return Math.round(q / 5) * 5 + ' ' + unit;
      return dec(q, q < 10 ? 1 : 0) + ' ' + unit;
    }
    var h = household(q);
    if (!unit) return h.text;
    return h.text + ' ' + (h.value > 1 ? (PLURAL[unit] || unit) : unit);
  }
  function approx(n, unit) { return '≈ ' + dec(n, 1) + ' ' + (unit || 'min'); }

  /* ---------------- recetas ---------------- */
  var perPortion = function (i) { return i.unit === 'g' && i.quantity != null && i.quantity % 1 !== 0; };
  function yieldOf(r) {
    var pp = r.ingredients.filter(perPortion)[0];
    return pp ? Math.round(LOTE_PROTEINA_G / pp.quantity) : YIELD_POR_DEFECTO;
  }

  /* Renglón de mercado de cada ingrediente: [regex sobre el nombre normalizado, renglón, sección].
     Secciones = índices de DATA.shopping. null = no se compra (agua). */
  var S_PROT = 0, S_GRAS = 1, S_VEG = 2, S_CER = 3, S_FRU = 4, S_CON = 5;
  var CANON = [
    [/^agua/, null],
    [/^fondo de pollo/, 'Fondo de pollo o vegetales', S_CON],
    [/^pechuga/, 'Pechuga de pollo', S_PROT],
    [/^contramuslo/, 'Contramuslos de pollo deshuesados', S_PROT],
    [/^bondiola/, 'Bondiola de cerdo', S_PROT],
    [/^tofu/, 'Tofu firme', S_PROT],
    [/^huevo/, 'Huevos', S_PROT],
    [/^yogurt/, 'Yogurt griego sin azúcar', S_PROT],
    [/^lentejas/, 'Lentejas cocidas', S_CER],
    [/^aceite de oliva/, 'Aceite de oliva', S_GRAS],
    [/^aceite de coco/, 'Aceite de coco', S_GRAS],
    [/^queso feta/, 'Queso feta', S_GRAS],
    [/^aguacate/, 'Aguacate', S_GRAS],
    [/^queso para gratinar/, 'Queso para gratinar', S_GRAS],
    [/^linaza/, 'Linaza molida', S_GRAS],
    [/^cebolla (blanca|cabezona)/, 'Cebolla cabezona', S_VEG],
    [/^cebolla (larga|puerro)/, 'Cebolla larga', S_VEG],
    [/^cebolla morada/, 'Cebolla morada', S_VEG],
    [/^cebolla molida/, 'Cebolla en polvo', S_CON],
    [/^zucchini/, 'Zucchini', S_VEG],
    [/^repollo/, 'Repollo', S_VEG],
    [/^zanahoria/, 'Zanahoria', S_VEG],
    [/^tomatillo/, 'Tomatillo verde', S_VEG],
    [/^chile habanero/, 'Chile habanero', S_VEG],
    [/^jalapeno/, 'Jalapeño', S_VEG],
    [/^ajos? machacados?/, 'Ajo', S_VEG],
    [/^ajo molido/, 'Ajo en polvo', S_CON],
    [/^brotes/, 'Brotes', S_VEG],
    [/^pimenton/, 'Pimentón', S_VEG],
    [/^arroz/, 'Arroz blanco de grano largo', S_CER],
    [/^pure de platano/, 'Plátano pintón (para puré)', S_CER],
    [/^almidon/, 'Almidón de yuca o maíz', S_CER],
    [/^harina de avena/, 'Harina de avena', S_CER],
    [/^arepa/, 'Arepa de maíz', S_CER],
    [/^pan de masa madre/, 'Pan de masa madre', S_CER],
    [/^jugo de limon/, 'Jugo de limón', S_FRU],
    [/^ralladura de limon/, 'Limón (para ralladura)', S_FRU],
    [/^jugo de naranja/, 'Jugo de naranja', S_FRU],
    [/^pina/, 'Piña', S_FRU],
    [/^banano/, 'Banano', S_FRU],
    [/^sal y pimienta/, 'Sal', S_CON],
    [/^sal$/, 'Sal', S_CON],
    [/^paprika/, 'Paprika ahumada', S_CON],
    [/^oregano/, 'Orégano seco', S_CON],
    [/^tomillo/, 'Tomillo seco', S_CON],
    [/^comino/, 'Comino molido', S_CON],
    [/^pimienta cayena/, 'Pimienta cayena', S_CON],
    [/^pimienta/, 'Pimienta molida', S_CON],
    [/^peperoncino/, 'Peperoncino', S_CON],
    [/^mostaza/, 'Mostaza dijon', S_CON],
    [/laurel/, 'Hojas de laurel', S_CON],
    [/^cerveza/, 'Cerveza rubia', S_CON],
    [/^miel/, 'Miel', S_CON],
    [/^vinagre/, 'Vinagre de sidra de manzana', S_CON],
    [/^canela (molida|\(cobertura\))/, 'Canela molida', S_CON],
    [/^astillas de canela/, 'Canela en astillas', S_CON],
    [/^clavos/, 'Clavos', S_CON],
    [/^extracto de vainilla/, 'Extracto de vainilla', S_CON],
    [/^polvo para hornear/, 'Polvo para hornear', S_CON],
    [/^nuez moscada/, 'Nuez moscada', S_CON],
    [/^endulzante en polvo/, 'Endulzante en polvo', S_CON],
    [/^(endulzante|estevia)/, 'Endulzante (estevia o miel)', S_CON],
    [/^flores de jamaica/, 'Flores de jamaica secas', S_CON],
    [/^jengibre/, 'Jengibre', S_CON],
    [/^cilantro/, 'Cilantro fresco', S_CON],
    [/^pulpa de tomate/, 'Pulpa de tomate', S_CON],
    [/^especias y condimentos/, 'Especias y condimentos', S_CON]
  ];
  var UNMAPPED = {};
  function canon(name) {
    var n = norm(es(name));
    for (var k = 0; k < CANON.length; k++) {
      if (CANON[k][0].test(n)) return CANON[k][1] === null ? { skip: true } : { name: CANON[k][1], section: CANON[k][2] };
    }
    UNMAPPED[name] = true;
    return { name: cap(es(name)), section: S_CON };
  }

  /* ---------------- plan ---------------- */
  function defaultPlan() {
    return {
      comensales: BASE_COMENSALES,
      days: JSON.parse(JSON.stringify(D.config.days)),
      // extras del planeador: recetas sin opción de comida (salsas, aderezo, postre, bebida)
      extras: D.recipes.filter(function (r) {
        return !D.options.some(function (o) { return o.linkedRecipeSlug === r.slug; });
      }).map(function (r) { return r.slug; })
    };
  }
  var isNone = function (id) { return /-ninguno$/.test(id || ''); };
  function comensalesOf(plan) { var n = plan && (plan.comensales != null ? plan.comensales : plan.people); return n != null ? +n : BASE_COMENSALES; }
  function slugOfMeal(m) {
    if (m.recipeSlug) return R[m.recipeSlug] ? m.recipeSlug : null;
    var o = O[m.optionId];
    return o && o.linkedRecipeSlug && R[o.linkedRecipeSlug] ? o.linkedRecipeSlug : null;
  }
  /* index: slug -> {uses:[{dayIndex,day,mealLabel}], extraPortions} */
  function index(plan) {
    var idx = {};
    var get = function (s) { return idx[s] || (idx[s] = { uses: [], extra: null }); };
    ((plan && plan.days) || []).forEach(function (d, di) {
      (d.meals || []).forEach(function (m) {
        var s = slugOfMeal(m);
        if (s) get(s).uses.push({ dayIndex: di, day: d.day || null, mealLabel: m.mealLabel || null });
      });
    });
    var n = comensalesOf(plan);
    ((plan && plan.extras) || []).forEach(function (e) {
      var s = typeof e === 'string' ? e : e && e.recipeSlug;
      if (!R[s]) return;
      var p = typeof e === 'object' && e.portions != null ? +e.portions : yieldOf(R[s]) * n / BASE_COMENSALES;
      get(s).extra = (get(s).extra || 0) + p;
    });
    return idx;
  }
  function entryOf(slug, idx, n) {
    var r = R[slug], x = idx[slug] || { uses: [], extra: null };
    var meals = x.uses.length, portions = meals * n + (x.extra || 0), y = yieldOf(r);
    return { slug: slug, title: es(r.title), category: r.category, kind: meals ? 'comida' : 'extra',
      meals: meals, uses: x.uses, portions: portions, yield: y, factor: portions / y };
  }

  /* portions(plan) -> [{slug,title,category,kind,meals,uses,portions,yield,factor}] recetas con porciones > 0 */
  function portions(plan) {
    var idx = index(plan), n = comensalesOf(plan);
    return Object.keys(idx).map(function (s) { return entryOf(s, idx, n); })
      .filter(function (e) { return e.portions > 0; })
      .sort(function (a, b) { return (a.kind === 'extra') - (b.kind === 'extra') || b.portions - a.portions || a.title.localeCompare(b.title, 'es'); });
  }
  function portionsOf(slug, plan) { var idx = index(plan); return idx[slug] ? entryOf(slug, idx, comensalesOf(plan)).portions : 0; }

  function batchNote(p, y, f) {
    var P = function (n) { return dec(n, 1) + (n === 1 ? ' porción' : ' porciones'); };
    if (Math.abs(f - 1) < 1e-9) return 'Receta base completa: ' + P(y) + '.';
    var how = Math.abs(f - 2) < 1e-9 ? 'el doble de la' : Math.abs(f - 3) < 1e-9 ? 'el triple de la' :
      Math.abs(f - 0.5) < 1e-9 ? 'la mitad de la' : f < 1 ? household(f).text + ' de la' : household(f).text + ' veces la';
    return 'Para ' + P(p) + ': ' + how + ' receta base (' + P(y) + ').';
  }

  /* escala cantidades caseras dentro de un texto ("2 cditas de sal", "4 tazas de agua") */
  var NUM = '(\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔])';
  var UNIT_OF = function (u) { u = norm(u); return /^cdit|^cucharadit/.test(u) ? 'cucharadita' : /^cda|^cucharad/.test(u) ? 'cucharada' : 'taza'; };
  var VAL = function (t) { return { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }[t] || parseFloat(t.replace(',', '.')); };
  function scaleText(text, f) {
    return text.replace(new RegExp(NUM + '\\s+(cditas?|cdas?|cucharaditas?|cucharadas?|tazas?)\\b(?!\\s+medidora)', 'g'),
      function (_, n, u) { return format(VAL(n) * f, UNIT_OF(u)); });
  }

  /* recipe(slug, plan) -> receta escalada a las porciones del plan (o a su tanda base si no está en el plan) */
  function recipe(slug, plan) {
    var r = R[slug];
    if (!r) return null;
    var idx = index(plan), e = entryOf(slug, idx, comensalesOf(plan));
    var inPlan = e.portions > 0;
    if (!inPlan) { e.portions = e.yield; e.factor = 1; }
    var f = e.factor;
    return {
      slug: slug, title: e.title, description: es(r.description), category: r.category,
      inPlan: inPlan, kind: e.kind, meals: e.meals, uses: e.uses,
      portions: e.portions, yield: e.yield, factor: f, batchNote: batchNote(e.portions, e.yield, f),
      ingredients: r.ingredients.map(function (i, k) {
        // proteína por porción: g por porción × porciones; lo demás: cantidad de la tanda × factor
        var q = i.quantity == null ? null : perPortion(i) ? i.quantity * e.portions : i.quantity * f, c = canon(i.name);
        return { key: slug + '#' + k, name: es(i.name), qty: q, unit: i.unit || null, amount: format(q, i.unit),
          note: es(i.notes || ''), optional: /opcional/i.test(i.name), perPortion: perPortion(i),
          marketName: c.skip ? null : c.name, skip: !!c.skip };
      }),
      steps: r.steps.map(function (s) { return scaleText(es(s.instruction), f); }),
      notes: es(r.notes || ''),
      conservation: { fridge: es(r.conservation && r.conservation.fridge), freezer: es(r.conservation && r.conservation.freezer) }
    };
  }

  /* ---------------- lista de mercado ---------------- */
  var HH = { cucharadita: 1, cucharada: 3, taza: 48 };
  function sumParts(uses) {
    var byUnit = {}, order = [];
    uses.forEach(function (u) {
      if (u.qty == null) return;
      var k = u.unit || '';
      if (!(k in byUnit)) { byUnit[k] = 0; order.push(k); }
      byUnit[k] += u.qty;
    });
    var hh = order.filter(function (k) { return HH[k]; });
    if (hh.length > 1) { // tazas + cucharadas + cucharaditas: suma en cucharaditas y elige la unidad
      var t = 0; hh.forEach(function (k) { t += byUnit[k] * HH[k]; delete byUnit[k]; });
      var u = t >= 12 ? 'taza' : t >= 3 ? 'cucharada' : 'cucharadita';
      byUnit[u] = t / HH[u];
      order = order.filter(function (k) { return !HH[k]; }); order.splice(0, 0, u);
    }
    return order.map(function (k) { return { qty: byUnit[k], unit: k || null, amount: format(byUnit[k], k || null) }; });
  }
  /* market(plan) -> [{section, emoji, items:[{name,total,parts,buy,optional,noRecipe,uses}]}] */
  function market(plan) {
    var n = comensalesOf(plan), items = {};
    var add = function (name, section, use) {
      var it = items[name] || (items[name] = { name: name, section: section, uses: [] });
      it.uses.push(use);
    };
    portions(plan).forEach(function (p) {
      recipe(p.slug, plan).ingredients.forEach(function (i) {
        if (i.skip) return;
        add(i.marketName, canon(i.name).section, { key: i.key, recipeSlug: p.slug, label: p.title, ingredient: i.name,
          qty: i.qty, unit: i.unit, amount: i.amount, optional: i.optional, note: i.note });
      });
    });
    var CAT = { proteina: S_PROT, grasas: S_GRAS, vegetales: S_VEG, carbs: S_CER, frutas: S_FRU };
    var count = {};
    ((plan && plan.days) || []).forEach(function (d) {
      (d.meals || []).forEach(function (m) {
        if (m.recipeSlug || isNone(m.optionId)) return;
        var o = O[m.optionId];
        if (!o || o.linkedRecipeSlug) return;
        count[o.id] = (count[o.id] || 0) + 1;
      });
    });
    Object.keys(count).forEach(function (id) {
      var o = O[id], meals = count[id], label = es(o.name) + ' en ' + meals + (meals === 1 ? ' comida' : ' comidas');
      if (o.shoppingItems && o.shoppingItems.length) {
        o.shoppingItems.forEach(function (s) {
          var c = canon(s.name), q = s.quantityPerPerson * meals * n;
          add(c.name, c.section, { optionId: id, meals: meals, label: label, qty: q, unit: s.unit, amount: format(q, s.unit) });
        });
      } else {
        var c = o.type === 'salad' ? { name: es(o.name), section: S_VEG } : canon(o.name);
        if (UNMAPPED[o.name]) { delete UNMAPPED[o.name]; c = { name: es(o.name), section: CAT[o.category] != null ? CAT[o.category] : S_CON }; }
        var q = meals * n;
        add(c.name, c.section, { optionId: id, meals: meals, label: label, qty: q, unit: 'porción', amount: format(q, 'porción'),
          noRecipe: o.type === 'salad' });
      }
    });
    return D.shopping.map(function (sec, si) {
      var list = Object.keys(items).map(function (k) { return items[k]; }).filter(function (it) { return it.section === si; })
        .sort(function (a, b) { return a.name.localeCompare(b.name, 'es'); })
        .map(function (it) {
          var parts = sumParts(it.uses);
          var frac = parts.filter(function (p) { return p.unit === 'unidad' && Math.abs(p.qty - Math.round(p.qty)) > 1e-9; });
          return { name: it.name, total: parts.length ? parts.map(function (p) { return p.amount; }).join(' + ') : 'al gusto',
            parts: parts, buy: frac.length ? format(Math.ceil(frac[0].qty), 'unidad') : null,
            optional: it.uses.every(function (u) { return u.optional; }),
            noRecipe: it.uses.some(function (u) { return u.noRecipe; }), uses: it.uses };
        });
      return { section: sec.section, emoji: sec.emoji, items: list };
    }).filter(function (s) { return s.items.length; });
  }

  /* ---------------- mise en place ---------------- */
  var STOP = ['de', 'del', 'la', 'el', 'los', 'las', 'y', 'o', 'en', 'a', 'al', 'con', 'sin', 'para', 'su', 'mano',
    'condimento', 'especia', 'finamente', 'picado', 'picada', 'temperatura', 'ambiente', 'aprox', 'taza', 'cda', 'cdita', 'lb', 'g'];
  var sing = function (w) { return w.length > 4 && /es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w; };
  function tokens(s) {
    return norm(es(s)).replace(/[^a-zñ ]+/g, ' ').split(/\s+/).filter(Boolean).map(sing)
      .filter(function (w) { return STOP.indexOf(w) === -1 && w.length > 1; });
  }
  function stripQty(s) {
    return s
      .replace(/\([^)]*\d[^)]*\)/g, function (p) { return /\bcm\b|°/.test(p) ? p : ''; })
      .replace(new RegExp('^\\s*' + NUM + '\\s*(lb|kg|g|ml|tazas?|cdas?|cditas?|cucharadas?|cucharaditas?)?\\s*(de\\s+)?', 'i'), '')
      .replace(new RegExp('\\bde\\s+' + NUM + '\\s+', 'g'), 'de ')
      .replace(/\s{2,}/g, ' ').trim();
  }
  /* mise(plan) -> [{order, recipeSlug, title, base, vegetarian, portions, batchNote, items:[{text,amount,key}], text, tips, sourceText}] */
  function mise(plan) {
    var planned = {};
    portions(plan).forEach(function (p) { planned[p.slug] = true; });
    var base = D.mise.filter(function (m) { return !m.recipeIds || !m.recipeIds.length; });
    var main = D.mise.filter(function (m) { return m.recipeIds && m.recipeIds.some(function (s) { return planned[s]; }); });
    return base.concat(main).map(function (m) {
      var slug = m.recipeIds && m.recipeIds.filter(function (s) { return planned[s]; })[0];
      var rec = slug ? recipe(slug, plan) : null;
      var src = m.task.replace(/^\(Vegetariana\)\s*/, '').replace(/\.\s*$/, '');
      var items = src.split(';').map(function (frag) { return frag.trim(); }).filter(Boolean).map(function (frag) {
        var text = cap(es(stripQty(frag))), hit = null, best = 0;
        if (rec) {
          var ft = tokens(frag);
          rec.ingredients.forEach(function (i) {
            var it = tokens(i.name), score = ft.filter(function (w) { return it.indexOf(w) !== -1; }).length;
            if (score > best) { best = score; hit = i; }
          });
        }
        return hit && hit.qty != null ? { text: text, amount: hit.amount, key: hit.key } : { text: text, amount: null, key: null };
      });
      return {
        order: m.order, recipeSlug: slug || null, title: rec ? rec.title : 'Antes de empezar', base: !slug,
        vegetarian: /^\(Vegetariana\)/.test(m.task), portions: rec ? rec.portions : null, batchNote: rec ? rec.batchNote : null,
        items: items,
        text: items.map(function (i) { return i.amount ? i.text + ': ' + i.amount : i.text; }).join('; ') + '.',
        tips: es(m.tips || ''),
        sourceText: es(m.task) // NO mostrar: sus números son de la tanda base y a veces contradicen la receta
      };
    });
  }

  root.NaellaCalc = {
    version: '1.0.0',
    BASE_COMENSALES: BASE_COMENSALES,
    defaultPlan: defaultPlan,
    portions: portions,
    portionsOf: portionsOf,
    recipe: recipe,
    market: market,
    mise: mise,
    format: format,
    approx: approx,
    es: es,
    unmapped: function () { D.recipes.forEach(function (r) { r.ingredients.forEach(function (i) { canon(i.name); }); }); return Object.keys(UNMAPPED); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
