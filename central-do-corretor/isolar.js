/* ═══════════════════════════════════════════════════════════════════
   CENTRAL DO CORRETOR — DADOS SEPARADOS
   Guarda todos os dados desta Central num espaço só dela no navegador
   (prefixo "cc~"). Assim ela nunca lê nem altera dados de outros sites
   ou sistemas abertos no mesmo endereço. Carregado antes de tudo.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__ccIsolado) return;
  window.__ccIsolado = true;
  var P = 'cc~';
  try {
    var S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem, k = S.key;
    var tam = Object.getOwnPropertyDescriptor(S, 'length').get;
    var nossas = function (st) {
      var o = [], n = tam.call(st);
      for (var i = 0; i < n; i++) { var x = k.call(st, i); if (x && x.indexOf(P) === 0) o.push(x); }
      return o;
    };
    S.getItem = function (x) { return g.call(this, P + x); };
    S.setItem = function (x, v) { return s.call(this, P + x, v); };
    S.removeItem = function (x) { return r.call(this, P + x); };
    S.key = function (i) { var l = nossas(this); return i >= 0 && i < l.length ? l[i].slice(P.length) : null; };
    S.clear = function () { var t = this; nossas(t).forEach(function (x) { r.call(t, x); }); };
    Object.defineProperty(S, 'length', { configurable: true, get: function () { return nossas(this).length; } });
  } catch (e) {}
  try {
    var F = IDBFactory.prototype, op = F.open, del = F.deleteDatabase;
    F.open = function (n) { var a = [].slice.call(arguments); a[0] = P + n; return op.apply(this, a); };
    F.deleteDatabase = function (n) { var a = [].slice.call(arguments); a[0] = P + n; return del.apply(this, a); };
  } catch (e) {}
})();
