/* ÍCONES (26/12/2026, v244): a Central usa icones-fcosta.css, só com os ícones dela.
   Se aparecer um ícone que não está lá (ex.: escolhido por você ao editar um botão),
   busca o pacote completo, como era antes. */
(function () {
  'use strict';
  if (window.__fcIcones) return; window.__fcIcones = true;
  var COMPLETO = 'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css';
  var vistos = {}, espera = 0, obs = null;
  function conferir() {
    espera = 0;
    var l = document.querySelectorAll('.ti');
    for (var i = 0; i < l.length; i++) {
      var m = /(?:^|\s)(ti-[a-z0-9-]+)/.exec(l[i].getAttribute('class') || '');
      if (!m || vistos[m[1]]) continue;
      vistos[m[1]] = 1;
      var c = getComputedStyle(l[i], '::before').content;
      if (c === 'none' || c === 'normal') {
        if (obs) obs.disconnect();
        var k = document.createElement('link'); k.rel = 'stylesheet'; k.href = COMPLETO; document.head.appendChild(k);
        return;
      }
    }
  }
  function marcar() { if (!espera) espera = setTimeout(conferir, 400); }
  function iniciar() { obs = new MutationObserver(marcar); obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); marcar(); }
  if (document.readyState === 'complete') iniciar(); else window.addEventListener('load', iniciar);
})();
