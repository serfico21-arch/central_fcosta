/* FCOSTA — ligação comum com o Google Cloud (usa a chave do Cofre de Chaves Google: chaves-google.html).
   A chave fica só no navegador (localStorage 'fcosta_chaves_google'); nunca no código.
   Uso: <script src="fcosta-google.js" defer></script>  →  window.FCG
     FCG.chave('gemini'|'maps'|'tts')       → a chave salva (ou '')
     FCG.gemini(texto, {foto:dataURL, json:true, busca:true}) → Promise com a resposta do Gemini (texto ou objeto)
     FCG.enderecos(texto)                    → Promise com sugestões de endereço do Google (Places New)
     FCG.autoEndereco(input)                 → liga a lista de sugestões de endereço num campo
     FCG.traduzir(texto, 'en'|'es')          → Promise com o texto traduzido (Translation ou Gemini) */
(function () {
  if (window.FCG) return;
  function dados() { try { return JSON.parse(localStorage.getItem('fcosta_chaves_google')) || {}; } catch (e) { return {}; } }
  function chave(s) {
    if (window.FCK) { var c = window.FCK.chave(s); if (c) return c; }   /* mesma regra do fcosta-chaves.js (o Cofre manda) */
    var D = dados(), v = D[s], n;
    if (v && v.k && v.ok) return v.k;
    for (n in D) if (D[n] && D[n].ok && D[n].k && /^AIza/.test(D[n].k)) return D[n].k;
    if (v && v.k) return v.k;
    for (n in D) if (D[n] && D[n].k && /^AIza/.test(D[n].k)) return D[n].k;
    if (s === 'gemini') { try { n = localStorage.getItem('fc-gemini-key'); if (n) return n; } catch (e) {} }
    return '';
  }
  var MODELOS = ['gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-flash-lite-latest']; /* se um estiver cheio, tenta o próximo */
  function gemini(texto, o, i) {
    o = o || {}; i = i || 0;
    var k = chave('gemini');
    if (!k) return Promise.reject(new Error('Falta a chave do Google. Cole a chave no quadro 🔑 Chave do Google desta página (ou na Central › Chaves Google).'));
    var partes = [{ text: texto }];
    if (o.foto) { var m = /^data:([^;]+);base64,(.*)$/.exec(o.foto); if (m) partes.push({ inline_data: { mime_type: m[1], data: m[2] } }); }
    var corpo = { contents: [{ parts: partes }] };
    if (o.busca) corpo.tools = [{ google_search: {} }]; /* pesquisa de verdade na Busca do Google */
    else if (o.json) corpo.generationConfig = { responseMimeType: 'application/json' };
    if (o.rapido) (corpo.generationConfig = corpo.generationConfig || {}).thinkingConfig = { thinkingLevel: 'low' }; /* v198: responde mais depressa */
    /* v198: {limite: ms} → se o Google demorar demais, desiste e tenta o próximo modelo */
    var ctl = o.limite && window.AbortController ? new AbortController() : null, relogio = ctl && setTimeout(function () { ctl.abort(); }, o.limite);
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODELOS[i] + ':generateContent?key=' + encodeURIComponent(k), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) { clearTimeout(relogio); return j; }, function (e) {
      clearTimeout(relogio);
      if (ctl && ctl.signal.aborted) return { error: { code: 503, message: 'demorou demais' } };
      throw e;
    }).then(function (j) {
      if (j.error) {
        if ((j.error.code === 503 || j.error.code === 429 || j.error.code === 404) && i + 1 < MODELOS.length) return gemini(texto, o, i + 1);
        throw new Error(/key|API_KEY/i.test(j.error.message) ? 'A chave do Google não funcionou. Confira em Chaves Google.' : j.error.code === 503 || j.error.code === 429 ? 'O Google está ocupado agora. Tente de novo em 1 minuto.' : 'O Google respondeu: ' + j.error.message);
      }
      var t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('').trim();
      if (!t) throw new Error('O Google não devolveu resposta. Tente de novo.');
      var res = t;
      if (o.json) { try { res = JSON.parse(o.busca ? t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1) : t.replace(/^```(json)?|```$/g, '')); } catch (e) { throw new Error('Resposta do Google veio diferente. Tente de novo.'); } }
      /* v148: com {fontes:true} devolve também os sites que a Busca do Google abriu de verdade */
      if (o.fontes) {
        var gm = (((j.candidates || [])[0] || {}).groundingMetadata) || {};
        return { resposta: res, fontes: (gm.groundingChunks || []).map(function (c) { return c.web || {}; }).filter(function (w) { return w.uri; }) };
      }
      return res;
    });
  }
  function enderecos(txt) {
    var k = chave('maps');
    if (!k || String(txt).trim().length < 4) return Promise.resolve([]);
    return fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': k },
      body: JSON.stringify({ input: txt, languageCode: 'pt-BR', includedRegionCodes: ['br'],
        locationBias: { circle: { center: { latitude: -23.5429, longitude: -46.3112 }, radius: 50000 } } })
    }).then(function (r) { return r.json(); }).then(function (j) {
      return (j.suggestions || []).map(function (s) { return s.placePrediction && s.placePrediction.text && s.placePrediction.text.text; }).filter(Boolean).slice(0, 5);
    }).catch(function () { return []; });
  }
  var css = false;
  function autoEndereco(el) {
    if (!el || el._fcg || !chave('maps')) return;
    el._fcg = 1;
    if (!css) { css = true; var st = document.createElement('style');
      st.textContent = '.fcg-lista{position:absolute;z-index:99998;background:#fff;color:#1b2635;border:2px solid #3B9BD6;border-radius:12px;box-shadow:0 6px 18px #0003;overflow:hidden;font:500 15px/1.35 system-ui,sans-serif}.fcg-lista button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #e5eaf0;background:#fff;color:inherit;padding:11px 12px;font:inherit;cursor:pointer}.fcg-lista button:hover{background:#eef5fb}.fcg-lista small{display:block;padding:5px 12px;color:#5b6b80;font-size:11px}';
      document.head.appendChild(st); }
    var box = null, t = null, ult = '';
    function fechar() { if (box) { box.remove(); box = null; } }
    el.addEventListener('input', function (e) {
      if (e.isTrusted === false) return;
      clearTimeout(t); var v = el.value;
      t = setTimeout(function () {
        if (v === ult) return; ult = v;
        enderecos(v).then(function (l) {
          fechar(); if (!l.length || el.value !== v) return;
          var r = el.getBoundingClientRect();
          box = document.createElement('div'); box.className = 'fcg-lista';
          box.style.cssText = 'left:' + (r.left + scrollX) + 'px;top:' + (r.bottom + scrollY + 4) + 'px;width:' + Math.max(r.width, 260) + 'px';
          box.innerHTML = l.map(function (s) { return '<button type="button">📍 ' + s.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</button>'; }).join('') + '<small>Endereços do Google</small>';
          box.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
          box.addEventListener('click', function (ev) {
            var b = ev.target.closest('button'); if (!b) return;
            el.value = b.textContent.replace(/^📍 /, ''); ult = el.value; fechar();
            el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
          });
          document.body.appendChild(box);
        });
      }, 450);
    });
    el.addEventListener('blur', function () { setTimeout(fechar, 200); });
  }
  /* v147 (15/12/2026): tradução do anúncio. Usa a Cloud Translation do Cofre; se ela não estiver
     ativada na chave, traduz pelo Gemini (mesma chave). */
  function traduzir(texto, idioma) {
    var nome = { en: 'inglês', es: 'espanhol' }[idioma] || idioma;
    function peloGemini() {
      return gemini('Traduza para o ' + nome + ' este anúncio de imóvel, com tom profissional e as mesmas quebras de linha. ' +
        'Não traduza nomes próprios, endereços, CRECI, CNAI nem telefones. Responda só com a tradução.\n\n' + texto);
    }
    var k = chave('translate');
    if (!k) return peloGemini();
    return fetch('https://translation.googleapis.com/language/translate/v2?key=' + encodeURIComponent(k), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: texto, source: 'pt', target: idioma, format: 'text' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var t = j && j.data && j.data.translations && j.data.translations[0] && j.data.translations[0].translatedText;
      if (!t) throw new Error('sem tradução');
      return t;
    }).catch(peloGemini);
  }
  /* v147: sugestões de endereço do Google aparecem sozinhas nos campos de endereço das ferramentas
     (Vistoria, Precificação, Opinião de Valor). Só liga quando o Cofre tem a chave de Mapas. */
  var CAMPOS_END = /^(f-endereco|prec-endereco-alvo|prec-endereco\d|endereco)$/;
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (el && el.tagName === 'INPUT' && CAMPOS_END.test(el.id || '')) autoEndereco(el);
  });
  window.FCG = { chave: chave, gemini: gemini, enderecos: enderecos, autoEndereco: autoEndereco, traduzir: traduzir };
})();
