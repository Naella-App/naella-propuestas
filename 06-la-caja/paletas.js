/* Naella flujos · 6 · La caja · selector de paleta (S29). Chrome de prototipo, no es parte del diseño.

   Mismo contrato que ../shared/paletas.js y que ../05-almanaque/paletas.js: las paletas son bloques de tokens de rol en tokens.css
   (html[data-paleta="..."]), así que todo color sigue siendo un token (Hallmark, regla 1 del Floor).

   Uso, en <head>, antes de rr.css y tokens.css (síncrono, para fijar la paleta antes del primer pintado):
     <script src="paletas.js"></script>

   Elige la paleta en este orden: ?paleta=<id>  >  localStorage "naella-flujos-paleta:06-la-caja"  >  "caja".
   Pone data-paleta en <html>. Pinta una píldora "Paleta" (<details>, 44 px) fija abajo a la izquierda con
   un <select>; al cambiarlo, cambia la paleta en vivo, la guarda y actualiza ?paleta en la URL. Los clics a
   enlaces de la misma carpeta conservan ?paleta. ?control=0 (o data-control="none") oculta la píldora.
   Los estilos de la píldora (#naella-paleta-control) están al final de rr.css, con tokens. El estado de la semana sigue en "naella-flujos-07b".

   API: window.NaellaPaletas = { list, current(), set(id) }; al cambiar se emite "naella:paleta" en document
   con detail {id}. */
(function () {
  'use strict';
  var LIST = [
    { id: 'caja', name: 'La caja' },
    { id: 'marca', name: 'Marca 2025' },
    { id: 'plaza', name: 'Plaza verde' },
    { id: 'guayaba', name: 'Guayaba' },
    { id: 'tinta', name: 'Tinta y fuego' },
    { id: 'cilantro', name: 'Cilantro' }
  ];
  var IDS = LIST.map(function (p) { return p.id; });
  var KEY = 'naella-flujos-paleta:06-la-caja';
  var script = document.currentScript;
  var params = new URLSearchParams(location.search);
  var valid = function (id) { return IDS.indexOf(id) !== -1; };
  var root = document.documentElement;

  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) { /* modo privado */ }
  var current = [params.get('paleta'), stored, 'caja'].filter(valid)[0];
  var showControl = params.get('control') !== '0' && !(script && script.getAttribute('data-control') === 'none');

  function save(id) { try { localStorage.setItem(KEY, id); } catch (e) { /* modo privado */ } }
  function apply(id) { root.setAttribute('data-paleta', id); }

  if (valid(params.get('paleta'))) save(current);
  apply(current); // en <head>: sin destello de otra paleta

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
    var box = document.createElement('details');
    box.id = 'naella-paleta-control';
    box.setAttribute('data-prototype', '');
    box.innerHTML =
      '<summary title="Prueba otra paleta">Paleta</summary>' +
      '<div class="np-pop"><label for="naella-paleta-select">Paleta</label>' +
      '<select id="naella-paleta-select">' +
      LIST.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === current ? ' selected' : '') + '>' + p.name + '</option>';
      }).join('') +
      '</select></div>';
    // Sit in the top bar, next to "Recetas", so the pill never covers the stage or the box.
    // rr.js may redraw the bar, so put the pill back whenever #top changes.
    function place() {
      var cat = document.querySelector('#top .bar .cat');
      if (cat) { box.classList.add('np-inbar'); if (box.parentNode !== cat) cat.appendChild(box); }
      else if (!box.parentNode) { document.body.appendChild(box); }
    }
    place();
    var top = document.getElementById('top');
    if (top && window.MutationObserver) new MutationObserver(place).observe(top, { childList: true, subtree: true });
    box.querySelector('select').addEventListener('change', function (e) { set(e.target.value); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.open) { box.open = false; box.querySelector('summary').focus(); }
    });
  }

  function ready() { if (showControl) control(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();

  window.NaellaPaletas = {
    list: LIST.slice(),
    current: function () { return current; },
    set: set
  };
})();
