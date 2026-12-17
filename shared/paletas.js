/* Naella flujos · selector de paleta (S12). Chrome de prototipo, no es parte del diseño.

   Uso, en <head>, justo después de brand.css:
     <link rel="stylesheet" href="../shared/brand.css">
     <script src="../shared/paletas.js" data-default="plaza"></script>

   Elige la paleta en este orden: ?paleta=<id>  >  localStorage "naella-flujos-paleta:<carpeta>"  >  data-default.
   Carga shared/paletas/<id>.css (ninguna hoja para "marca") y la mueve al final de <body> para que gane
   sobre los estilos de la página. Pinta un <select> "Paleta" fijo abajo a la izquierda; al cambiarlo,
   cambia la hoja en vivo, guarda la elección y actualiza ?paleta en la URL. Los clics a enlaces de la
   misma carpeta conservan ?paleta. ?control=0 (o data-control="none") oculta el selector, p. ej. en
   miniaturas o iframes del índice.

   API: window.NaellaPaletas = { list, current(), set(id) }; al cambiar se emite el evento
   "naella:paleta" en document con detail {id}. */
(function () {
  'use strict';
  var LIST = [
    { id: 'marca', name: 'Marca 2025' },
    { id: 'plaza', name: 'Plaza verde' },
    { id: 'guayaba', name: 'Guayaba' },
    { id: 'tinta', name: 'Tinta y fuego' },
    { id: 'cilantro', name: 'Cilantro' }
  ];
  var IDS = LIST.map(function (p) { return p.id; });
  var script = document.currentScript;
  var base = script && script.src ? script.src : location.href;
  var parts = location.pathname.split('/');
  var folder = parts.length > 1 ? decodeURIComponent(parts[parts.length - 2]) : '';
  var KEY = 'naella-flujos-paleta:' + folder;
  var params = new URLSearchParams(location.search);
  var valid = function (id) { return IDS.indexOf(id) !== -1; };

  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) { /* modo privado */ }
  var def = script && script.getAttribute('data-default');
  var current = [params.get('paleta'), stored, def, 'marca'].filter(valid)[0];
  var showControl = params.get('control') !== '0' && !(script && script.getAttribute('data-control') === 'none');

  var link = null;
  function href(id) { return new URL('paletas/' + id + '.css', base).href; }
  function save(id) { try { localStorage.setItem(KEY, id); } catch (e) { /* modo privado */ } }
  function apply(id) {
    if (id === 'marca') {
      if (link) { link.remove(); link = null; }
      return;
    }
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.id = 'naella-paleta';
      (document.body || document.head).appendChild(link);
    }
    link.href = href(id);
  }

  if (valid(params.get('paleta'))) save(current);
  apply(current); // en <head> ya, para evitar un destello con la paleta de marca

  function set(id) {
    if (!valid(id) || id === current) return;
    current = id;
    apply(id);
    save(id);
    var u = new URL(location.href);
    u.searchParams.set('paleta', id);
    history.replaceState(history.state, '', u.href);
    var sel = document.getElementById('naella-paleta-select');
    if (sel && sel.value !== id) sel.value = id;
    document.dispatchEvent(new CustomEvent('naella:paleta', { detail: { id: id } }));
  }

  /* Enlaces de la misma carpeta conservan ?paleta (para compartir un enlace con su paleta). */
  var dir = location.pathname.replace(/[^/]*$/, '');
  function keepPalette(ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download')) return;
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
    if (u.origin !== location.origin || u.protocol !== location.protocol) return;
    if (u.pathname.replace(/[^/]*$/, '') !== dir) return;
    if (u.pathname === location.pathname && u.search === location.search && u.hash) return; // ancla en la misma página
    if (u.searchParams.get('paleta') === current) return;
    u.searchParams.set('paleta', current);
    a.href = u.href;
  }
  document.addEventListener('click', keepPalette, true);
  document.addEventListener('auxclick', keepPalette, true);
  document.addEventListener('contextmenu', keepPalette, true);

  function control() {
    // Compact by default (critic T15: the full box covered content). A native <details> pill,
    // ~44px tall; the select opens above it only when the user asks for it.
    var box = document.createElement('details');
    box.id = 'naella-paleta-control';
    box.setAttribute('data-prototype', '');
    box.innerHTML =
      '<style>' +
      '#naella-paleta-control{position:fixed;left:12px;bottom:12px;z-index:2147483000;' +
      'font:500 17px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1a1a1a}' +
      '#naella-paleta-control>summary{list-style:none;display:inline-flex;align-items:center;min-height:44px;padding:0 14px;' +
      'background:#fff;border:1px solid #8a8a8a;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.16);cursor:pointer;opacity:.9}' +
      '#naella-paleta-control>summary::-webkit-details-marker{display:none}' +
      '#naella-paleta-control>summary:hover,#naella-paleta-control[open]>summary{opacity:1}' +
      '#naella-paleta-control>summary:focus-visible{outline:3px solid #1a73e8;outline-offset:2px}' +
      '#naella-paleta-control .np-pop{position:absolute;left:0;bottom:52px;display:flex;align-items:center;gap:8px;white-space:nowrap;' +
      'padding:8px 10px;background:#fff;border:1px solid #8a8a8a;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.18)}' +
      '#naella-paleta-control label{font:inherit;color:inherit;margin:0}' +
      '#naella-paleta-control select{appearance:auto;-webkit-appearance:menulist;font:400 17px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;' +
      'color:#1a1a1a;background:#fff;border:1px solid #6b6b6b;border-radius:6px;padding:6px 8px;min-height:36px;margin:0;cursor:pointer}' +
      '#naella-paleta-control select:focus-visible{outline:3px solid #1a73e8;outline-offset:2px}' +
      '@media print{#naella-paleta-control{display:none}}' +
      '</style>' +
      '<summary title="Prueba otra paleta">Paleta</summary>' +
      '<div class="np-pop"><label for="naella-paleta-select">Paleta</label>' +
      '<select id="naella-paleta-select">' +
      LIST.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === current ? ' selected' : '') + '>' + p.name + '</option>';
      }).join('') +
      '</select></div>';
    document.body.appendChild(box);
    box.querySelector('select').addEventListener('change', function (e) { set(e.target.value); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.open) { box.open = false; box.querySelector('summary').focus(); } });
  }

  function ready() {
    if (link) document.body.appendChild(link); // después de los estilos de la página
    if (showControl) control();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();

  window.NaellaPaletas = {
    list: LIST.slice(),
    current: function () { return current; },
    set: set
  };
})();
