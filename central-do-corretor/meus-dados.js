/* ═══════════════════════════════════════════════════════════════════
   CENTRAL DO CORRETOR — MEUS DADOS
   Coloca o SEU nome, CRECI, WhatsApp, logo e assinatura em todas as
   ferramentas, no lugar dos textos de exemplo ("Seu Nome", "CRECI 000000-F"...).
   Os dados vêm da tela "Meus dados" (configurar.html) e do config.js.
   Este arquivo é carregado no começo de cada página. Não precisa mexer.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__ccDados) return;
  window.__ccDados = true;

  var base = (window.CC_CONFIG && window.CC_CONFIG.corretor) || {};
  var salvo = {};
  try { salvo = JSON.parse(localStorage.getItem('cc_meus_dados')) || {}; } catch (e) {}
  var D = {};
  Object.keys(base).forEach(function (k) { if (base[k]) D[k] = String(base[k]); });
  Object.keys(salvo).forEach(function (k) { if (salvo[k]) D[k] = String(salvo[k]); });
  if (!D.nomeCompleto && D.nome) D.nomeCompleto = D.nome;
  if (!D.nome && D.nomeCompleto) D.nome = D.nomeCompleto.split(' ').slice(0, 2).join(' ');
  if (!D.marca && D.nome) D.marca = D.nome;
  window.CC_DADOS = D;
  if (D.logo) window.CC_LOGO = D.logo;
  if (D.assinatura) window.CC_ASSINATURA = D.assinatura;

  var dig = (D.whatsapp || '').replace(/\D/g, '');
  if (dig && dig.length <= 11) dig = '55' + dig;
  var creciNum = (D.creci || '').replace(/^\s*CRECI\s*[-–]?\s*[A-Z]{0,2}\s*(n[º°.]?\s*)?/i, '');
  var cnai = (D.cnai || '').replace(/^\s*CNAI\s*/i, '');
  var maiusc = function (s) { return (s || '').toLocaleUpperCase('pt-BR'); };

  // [texto de exemplo, valor do corretor] — do mais longo para o mais curto
  var P = [
    ['SEU NOME COMPLETO', maiusc(D.nomeCompleto)],
    ['Seu Nome Completo', D.nomeCompleto],
    ['SUA IMOBILIÁRIA', maiusc(D.marca)],
    ['Sua Imobiliária', D.marca],
    ['CRECI 000000-F', D.creci ? (/creci/i.test(D.creci) ? D.creci : 'CRECI ' + D.creci) : ''],
    ['000000-F', creciNum],
    ['CNAI 00000', cnai ? 'CNAI ' + cnai : ''],
    ['(00) 00000-0000', D.whatsapp],
    ['5500000000000', dig],
    ['seuemail@exemplo.com', D.email],
    ['seusite.com.br', (D.site || '').replace(/^https?:\/\//, '').replace(/\/$/, '')],
    ['Rua Exemplo, 100', D.endereco],
    ['SEU NOME', maiusc(D.nome)],
    ['Seu Nome', D.nome]
  ].filter(function (p) { return p[1]; });

  function R(s) {
    if (typeof s !== 'string' || !P.length || s.length > 400000) return s;
    for (var i = 0; i < P.length; i++) if (s.indexOf(P[i][0]) > -1) s = s.split(P[i][0]).join(P[i][1]);
    return s;
  }
  window.CC_TROCA = R;

  // Logo e assinatura de exemplo (o fim de cada imagem identifica qual é)
  var LOGO_MARCA = '5fzaerECmL1/vVm8rt4sXrLElLLMT5z4/5YLyCFE';
  var ASS_MARCA = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC8GapDAAFX';
  function trocaImg(el) {
    var s = el.getAttribute('src') || '';
    if (D.logo && (/logo-padrao\.png/.test(s) || (s.length > 1000 && s.indexOf(LOGO_MARCA) > -1))) el.src = D.logo;
    else if (D.assinatura && (/assinatura-vazia\.png/.test(s) || (s.length < 2000 && s.indexOf(ASS_MARCA) > -1))) el.src = D.assinatura;
  }

  var ATR = ['value', 'href', 'title', 'alt', 'content', 'placeholder'];
  function trocaNo(n) {
    if (n.nodeType === 3) { var t = R(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
    if (n.nodeType !== 1) return;
    var tag = n.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE') return;
    if (tag === 'IMG') trocaImg(n);
    for (var i = 0; i < ATR.length; i++) {
      var v = n.getAttribute(ATR[i]);
      if (v && v.length < 5000) { var w = R(v); if (w !== v) n.setAttribute(ATR[i], w); }
    }
    if ((tag === 'INPUT' || tag === 'TEXTAREA') && n.value) { var x = R(n.value); if (x !== n.value) n.value = x; }
    for (var c = n.firstChild; c; c = c.nextSibling) trocaNo(c);
  }

  if (P.length || D.logo || D.assinatura) {
    // textos que as páginas montam por código (WhatsApp, PDF, imagens)
    var enc = window.encodeURIComponent;
    window.encodeURIComponent = function (s) { return enc(R(String(s))); };
    var op = window.open;
    window.open = function (u) { var a = [].slice.call(arguments); if (typeof u === 'string') a[0] = R(u); return op.apply(window, a); };
    try {
      var C2 = CanvasRenderingContext2D.prototype, ft = C2.fillText, st = C2.strokeText;
      C2.fillText = function (t) { var a = [].slice.call(arguments); a[0] = R(String(t)); return ft.apply(this, a); };
      C2.strokeText = function (t) { var a = [].slice.call(arguments); a[0] = R(String(t)); return st.apply(this, a); };
    } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        var cw = navigator.clipboard.writeText.bind(navigator.clipboard);
        navigator.clipboard.writeText = function (t) { return cw(R(String(t))); };
      }
    } catch (e) {}
    var pdfOk = false;
    function ligaPdf() {
      if (pdfOk) return;
      var J = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
      if (!J || !J.API || !J.API.text) return;
      var tx = J.API.text;
      J.API.text = function (t) {
        var a = [].slice.call(arguments);
        a[0] = Array.isArray(t) ? t.map(function (x) { return R(String(x)); }) : R(String(t));
        return tx.apply(this, a);
      };
      pdfOk = true;
    }
    var vezes = 0, tm = setInterval(function () { ligaPdf(); if (pdfOk || ++vezes > 40) clearInterval(tm); }, 500);

    var inicio = function () {
      ligaPdf();
      trocaNo(document.body);
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          if (m.type === 'characterData') trocaNo(m.target);
          else if (m.type === 'attributes') { if (m.target.nodeType === 1) trocaNo(m.target); }
          else m.addedNodes.forEach(trocaNo);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'href', 'value'] });
      document.title = R(document.title);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicio); else inicio();
  }
})();
