/* COCKPIT-TEMA (14/12/2026): veste qualquer ferramenta da Central com o visual do cockpit (escuro, painéis de aço, fonte condensada).
   Não muda o arquivo da ferramenta: só pinta por cima, no navegador. Desligar: Início › Painel e Edição › "Visual cockpit nas ferramentas".
   Para usar numa página aberta direto (fora da Central), ponha antes de </body>:  <script src="cockpit-tema.js"></script> */
(function () {
  if (window.__ckTema) return; window.__ckTema = 1;
  try { if (localStorage.getItem('painel_skin_cockpit') === '0') return; } catch (e) { }
  var d = document;
  if (!d.documentElement || d.documentElement.hasAttribute('data-ck-skip')) return;
  var PAINEL = '#1b2128', TX = '#d8e2ea', EDGE = '#3d4953', CAMPO = '#05110a';
  var PULA = /^(SCRIPT|STYLE|LINK|META|HEAD|TITLE|IMG|SVG|CANVAS|VIDEO|AUDIO|IFRAME|OBJECT|EMBED|PATH|CIRCLE|RECT|LINE|G|USE|I|BR|HR|NOSCRIPT)$/i;
  function cor(s) {
    if (!s) return null; var m = s.match(/[\d.]+%?/g); if (!m || m.length < 3) return null;
    var srgb = /^color\(/.test(s), v = m.slice(0, 3).map(function (x) { var n = parseFloat(x); return srgb ? n * 255 : n; });
    var a = 1; var sl = s.indexOf('/'); if (sl > -1) a = parseFloat(s.slice(sl + 1)); else if (m.length > 3 && /^rgba/.test(s)) a = parseFloat(m[3]);
    return { r: v[0], g: v[1], b: v[2], a: isNaN(a) ? 1 : a };
  }
  function lum(c) { return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255; }
  var css = d.createElement('style'); css.id = 'ck-tema-css';
  css.textContent = '@import url("https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;700&family=Share+Tech+Mono&display=swap");' +
    'html{color-scheme:dark}' +
    'body{background:radial-gradient(1200px 500px at 50% -10%,#1a2530,#090c10) fixed!important;color:' + TX + '}' +
    'body,button,input,select,textarea{font-family:"Barlow Condensed","Arial Narrow",sans-serif}' +
    'h1,h2,h3{font-family:"Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.08em;text-transform:uppercase}' +
    'a{color:#5fd0ff}' +
    '::selection{background:#f0b94f;color:#090c10}' +
    ':focus-visible{outline:3px solid #f0b94f;outline-offset:2px}' +
    '[data-ck-painel]{background:linear-gradient(160deg,#2b333b,#1b2128)!important;border:1px solid ' + EDGE + '!important;border-radius:11px!important;box-shadow:inset 0 1px 0 #4a5762,inset 0 -8px 18px #0006,0 6px 14px #0008!important}' +
    '[data-ck-botao]{background:linear-gradient(#10151a,#0a0e12)!important;border:1px solid #000!important;box-shadow:inset 0 1px 0 #2b353d,0 3px 0 #000!important;text-shadow:0 0 8px #0008}' +
    '[data-ck-campo]{background:' + CAMPO + '!important;color:#7fffb0!important;border:1px solid #000!important;box-shadow:inset 0 0 10px #000}';
  (d.head || d.documentElement).appendChild(css);
  function efetivo(el) {
    for (var p = el; p && p.nodeType === 1; p = p.parentElement) {
      var c = cor(getComputedStyle(p).backgroundColor); if (c && c.a > .5) return c;
    }
    return { r: 9, g: 12, b: 16, a: 1 };
  }
  function pinta() {
    var tudo = d.body ? d.body.querySelectorAll('*') : [], n = Math.min(tudo.length, 6000), i, el, cs, c;
    for (i = 0; i < n; i++) {
      el = tudo[i]; if (PULA.test(el.tagName) || el.closest('svg') || el.hasAttribute('data-ck-keep')) continue;
      if (el.getAttribute('data-ck-f')) continue;
      cs = getComputedStyle(el); c = cor(cs.backgroundColor);
      if (c && c.a > .5 && lum(c) > .72) {
        var t = el.tagName;
        if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') { if (!/^(checkbox|radio|range|color|file|button|submit|image)$/i.test(el.type || '')) el.setAttribute('data-ck-campo', '1'); }
        else if (t === 'BUTTON' || el.getAttribute('role') === 'button' || /(^|\s)(btn|button)(\s|$)/.test(el.className || '')) el.setAttribute('data-ck-botao', '1');
        else if (parseFloat(cs.borderTopLeftRadius) > 3 || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none') el.setAttribute('data-ck-painel', '1');
        else { el.style.setProperty('background-color', 'transparent', 'important'); }
        el.setAttribute('data-ck-f', '1');
      }
    }
    for (i = 0; i < n; i++) {
      el = tudo[i]; if (PULA.test(el.tagName) || el.closest('svg') || el.hasAttribute('data-ck-keep')) continue;
      var tem = false, k, nodes = el.childNodes;
      for (k = 0; k < nodes.length; k++) if (nodes[k].nodeType === 3 && nodes[k].nodeValue.trim()) { tem = true; break; }
      if (!tem && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA' && el.tagName !== 'SELECT') continue;
      c = cor(getComputedStyle(el).color);
      if (c && lum(c) < .5 && lum(efetivo(el)) < .45) el.style.setProperty('color', TX, 'important');
    }
    [].forEach.call(d.querySelectorAll('table'), function (t) { t.style.setProperty('border-color', EDGE, 'important'); });
  }
  var agenda = null;
  function depois() { clearTimeout(agenda); agenda = setTimeout(function () { try { pinta(); } catch (e) { } }, 350); }
  function iniciar() {
    depois(); setTimeout(depois, 1200);
    try { new MutationObserver(depois).observe(d.body, { childList: true, subtree: true }); } catch (e) { }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
