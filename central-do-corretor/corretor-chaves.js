/* SUA IMOBILIÁRIA — leva as chaves validadas do Cofre (chaves-google.html) para as páginas.
   Uso: <script src="corretor-chaves.js"></script> logo depois do nuvem-sync.js */
(function () {
  var D = {}; try { D = JSON.parse(localStorage.getItem('corretor_chaves_google')) || {}; } catch (e) {}
  var g = D.gemini && D.gemini.ok && D.gemini.k, m = D.maps && D.maps.ok && D.maps.k;
  if (g) ['ak', 'esb_chave', 'esboco_api_key', 'fc-gemini-key', 'vistoria-app-apikey'].forEach(function (n) {
    try { if (localStorage.getItem(n) !== g) localStorage.setItem(n, g); } catch (e) {}
  });
  function pr(id, v) {
    var el = document.getElementById(id);
    if (el && v && !el.value) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function dom() { pr('aiKey', g); pr('gkey', m); }
  document.addEventListener('DOMContentLoaded', function () { dom(); setTimeout(dom, 800); });
})();
