/* FCOSTA — leva a chave do Cofre (chaves-google.html) SOZINHA para todas as ferramentas.
   Uso: <script src="fcosta-chaves.js"></script> no <head> (antes do código da página).
   v115 (11/12/2026): "Uma chave para tudo" — o Cofre manda. Se o serviço não tem chave própria
   testada, usa a chave AIza que já funcionou em outro serviço. A chave velha que a ferramenta
   tinha guardada NÃO é apagada: fica guardada em _fc_chave_antiga_<nome>.
   window.FCK.chave('gemini'|'maps'|'tts') → a chave do Cofre (ou '') */
(function () {
  var LS = window.localStorage, K = 'fcosta_chaves_google';
  function dados() { try { return JSON.parse(LS.getItem(K)) || {}; } catch (e) { return {}; } }
  function boa(x) { return x && typeof x.k === 'string' && x.k.trim().length > 20; }
  function chave(s) {
    var D = dados(), v = D[s], n;
    if (boa(v) && v.ok) return v.k.trim();                                   /* 1) a do serviço, testada */
    for (n in D) if (boa(D[n]) && D[n].ok && /^AIza/.test(D[n].k.trim())) return D[n].k.trim(); /* 2) a única que já funcionou */
    if (boa(v)) return v.k.trim();                                           /* 3) a do serviço, mesmo sem teste */
    for (n in D) if (boa(D[n]) && /^AIza/.test(D[n].k.trim())) return D[n].k.trim();            /* 4) qualquer AIza do Cofre */
    return '';
  }
  /* v153 (15/12/2026): AUTOMÁTICO em todo lugar — se o Cofre está vazio neste aparelho, procura a chave
     AIza que alguma ferramenta já guardou aqui e põe no Cofre sozinha (não apaga nada). */
  (function achar() {
    var D = dados(), n, i, v;
    for (n in D) if (boa(D[n])) return;
    var nomes = ['ak', 'esb_chave', 'esboco_api_key', 'fc-gemini-key', 'vistoria-app-apikey', 'tv2ai_key', 'rv_key', 'pp:gkey', 'ta1_gkey', 'vg1_gkey'];
    try { for (i = 0; i < LS.length; i++) { n = LS.key(i); if (/^_fc_chave_antiga_/.test(n)) nomes.push(n); } } catch (e) {}
    for (i = 0; i < nomes.length; i++) {
      try { v = (LS.getItem(nomes[i]) || '').trim(); } catch (e) { v = ''; }
      if (/^AIza[0-9A-Za-z_\-]{30,}$/.test(v)) { D.gemini = { k: v, ok: false, msg: 'achada sozinha' }; try { LS.setItem(K, JSON.stringify(D)); } catch (e) {} return; }
    }
  })();
  window.FCK = { chave: chave };
  var g = chave('gemini'), m = chave('maps');
  function por(n, v) {
    if (!v) return;
    try {
      var a = LS.getItem(n);
      if (a === v) return;
      if (a && a.length > 15 && !LS.getItem('_fc_chave_antiga_' + n)) LS.setItem('_fc_chave_antiga_' + n, a); /* guarda a velha */
      LS.setItem(n, v);
    } catch (e) {}
  }
  /* chaves que cada ferramenta guardava sozinha → recebem a do Cofre */
  ['ak', 'esb_chave', 'esboco_api_key', 'fc-gemini-key', 'vistoria-app-apikey', 'tv2ai_key', 'rv_key'].forEach(function (n) { por(n, g); });
  ['ta1_gkey', 'vg1_gkey'].forEach(function (n) { por(n, m); });
  /* campos de chave na tela */
  function pr(id, v, troca) {
    var el = document.getElementById(id);
    if (!el || !v || el.value === v || (el.value && !troca)) return;
    el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function dom() {
    pr('aiKey', g, true); pr('gkey', m, true); pr('gkeySV', m, false); pr('f-apikey', g, true); pr('v-key', g, true);
    var c = document.getElementById('chave'); if (c && c.type === 'password') pr('chave', g, true);
    pr('gKey', m, false); /* Drive do Editor de Fotos: só se estiver vazio */
  }
  document.addEventListener('DOMContentLoaded', function () { dom(); setTimeout(dom, 800); });
})();
