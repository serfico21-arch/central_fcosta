/* =====================================================================
   CÓPIAS DE SEGURANÇA E DESFAZER — Central FCosta (10/12/2026, v75)
   ---------------------------------------------------------------------
   Para o Sérgio NÃO perder o que editou:
   1) LIXEIRA: antes de qualquer página APAGAR um dado, ou trocar um dado
      grande por um bem menor (ex.: lista com 20 itens virar lista vazia),
      o valor antigo é guardado aqui no aparelho (banco "fc_copias").
   2) FOTO DE TUDO: guarda uma cópia de todos os dados deste navegador
      - na primeira vez que abre uma página depois de 3 horas;
      - sempre que a Central muda de versão (antes de atualizar);
      - antes de "limpar tudo".
      Fica com as 40 últimas fotos e 200 itens na lixeira.
   Para voltar: Central → "Desfazer e cópias" (copias.html).
   Este arquivo vem ANTES do nuvem-sync.js em cada página.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__fcCopias) return;
  var LS; try { LS = window.localStorage; } catch (e) { return; }
  if (!LS || !window.indexedDB) return;

  var DB = 'fc_copias', MAX_FOTOS = 40, MAX_LIX = 200, HORAS = 3;
  var MIN_TAM = 120;            // dados menores que isso não vão para a lixeira (são só ajustes pequenos)
  // não guarda: senha/chave da nuvem, controles internos e o que muda sozinho a toda hora
  // nem os dados de outro site no mesmo navegador (fc_oracao, fc_visitas, esboco_, bib_v, mm), que tem cópia própria
  var IGNORAR = /^(fc_oracao|fc_visitas|esboco_|bib_v|_?mm[-_]|_fc_nuvem_chave|_fc_nuvem_t|_fc_onde|_fc_copia|firebase:|painel_versao_arquivo|painel_faixa_init|painel_vista|painel_recentes|controle-v|lgpd_)/;

  var getO = Storage.prototype.getItem, setO = Storage.prototype.setItem,
      remO = Storage.prototype.removeItem, clrO = Storage.prototype.clear, keyO = Storage.prototype.key;

  var PAG = (function () {
    var p = location.pathname.replace(/^.*?\/central_fcosta\//i, '').replace(/^\/+/, '');
    if (!p || /\/$/.test(p)) p += 'index.html';
    try { return decodeURIComponent(p); } catch (e) { return p; }
  })();

  var dbP = null;
  function abrir() {
    if (dbP) return dbP;
    dbP = new Promise(function (ok, erro) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('fotos')) d.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true });
        if (!d.objectStoreNames.contains('lixeira')) d.createObjectStore('lixeira', { keyPath: 'id', autoIncrement: true });
      };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { erro(r.error); };
    });
    return dbP;
  }
  function guardar(loja, obj, max) {
    return abrir().then(function (d) {
      return new Promise(function (ok) {
        var tx = d.transaction(loja, 'readwrite'), st = tx.objectStore(loja);
        st.add(obj);
        var c = st.count();
        c.onsuccess = function () {
          var sobra = c.result - max;
          if (sobra > 0) st.openCursor().onsuccess = function (e) { var cur = e.target.result; if (cur && sobra-- > 0) { cur.delete(); cur.continue(); } };
        };
        tx.oncomplete = function () { ok(true); };
        tx.onerror = tx.onabort = function () { ok(false); };
      });
    }).catch(function () { return false; });
  }

  function tudo() {
    var o = {}, n = LS.length;
    for (var i = 0; i < n; i++) {
      var k = keyO.call(LS, i);
      if (k == null || IGNORAR.test(k)) continue;
      o[k] = getO.call(LS, k);
    }
    return o;
  }
  function foto(motivo) {
    var d = tudo(), n = Object.keys(d).length;
    if (!n) return Promise.resolve(false);
    try { setO.call(LS, '_fc_copia_ult', String(Date.now())); } catch (e) {}
    return guardar('fotos', { t: Date.now(), pag: PAG, motivo: motivo || 'automática', n: n, dados: d }, MAX_FOTOS);
  }
  function lixo(k, antes, depois, como) {
    return guardar('lixeira', { t: Date.now(), pag: PAG, k: k, v: antes, tamDepois: depois == null ? 0 : String(depois).length, como: como }, MAX_LIX);
  }
  // é uma perda? (apagou algo com conteúdo, ou encolheu muito)
  function perda(antes, depois) {
    if (antes == null || antes.length < MIN_TAM) return false;
    if (depois == null) return true;
    depois = String(depois);
    if (depois === antes) return false;
    if (depois.length < antes.length * 0.6) return true;
    // listas: perdeu itens?
    try {
      var a = JSON.parse(antes), b = JSON.parse(depois);
      if (Array.isArray(a) && Array.isArray(b) && b.length < a.length) return true;
      if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && Object.keys(b).length < Object.keys(a).length) return true;
    } catch (e) {}
    return false;
  }

  Storage.prototype.setItem = function (k, v) {
    if (this === LS) {
      try { k = String(k); if (!IGNORAR.test(k)) { var a = getO.call(LS, k); if (perda(a, v)) lixo(k, a, v, 'trocado'); } } catch (e) {}
    }
    return setO.apply(this, arguments);
  };
  Storage.prototype.removeItem = function (k) {
    if (this === LS) {
      try { k = String(k); if (!IGNORAR.test(k)) { var a = getO.call(LS, k); if (perda(a, null)) lixo(k, a, null, 'apagado'); } } catch (e) {}
    }
    return remO.apply(this, arguments);
  };
  Storage.prototype.clear = function () {
    if (this === LS) { try { foto('antes de limpar tudo'); } catch (e) {} }
    return clrO.apply(this, arguments);
  };

  // foto automática: a cada 3 horas (já ao abrir), ou quando a Central muda de versão
  try {
    var ult = +(getO.call(LS, '_fc_copia_ult') || 0);
    if (Date.now() - ult > HORAS * 3600000) foto('automática');
  } catch (e) {}
  function verVersao() {
    try {
      var ver = (window.VERSAO_CENTRAL || {}).n, verAnt = getO.call(LS, '_fc_copia_ver');
      if (!ver || String(ver) === verAnt) return;
      setO.call(LS, '_fc_copia_ver', String(ver));
      if (verAnt) foto('versão nova ' + ver + ' (antes era ' + verAnt + ')');
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', verVersao); else verVersao();

  window.__fcCopias = {
    abrir: abrir, foto: foto, tudo: tudo,
    gravarSemLixeira: function (k, v) { return setO.call(LS, k, v); }
  };
})();
