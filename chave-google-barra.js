/* FCOSTA — Barra "🔑 Chave do Google" dentro da ferramenta (Precificação e Opinião de Valor).
   15/12/2026 (Central v151): o Sérgio não via onde pôr a chave. A barra mostra se a chave
   do Cofre (chaves-google.html, localStorage 'fcosta_chaves_google') foi achada; se não,
   tem um campo para colar, testar e salvar no MESMO Cofre (vale para todas as ferramentas).
   Uso: <div id="chave-barra"></div> onde a barra deve aparecer + <script src="chave-google-barra.js" defer>.
   Nunca apaga chave: só grava a do Gemini quando ele cola uma nova. */
(function () {
  var K = 'fcosta_chaves_google';
  function dados() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  /* v152: AUTOMÁTICO — se o Cofre está vazio, procura a chave que outra ferramenta já guardou
     neste aparelho e põe no Cofre sozinha (não apaga nada). */
  function achar() {
    var nomes = ['ak', 'esb_chave', 'esboco_api_key', 'fc-gemini-key', 'vistoria-app-apikey', 'tv2ai_key', 'rv_key', 'pp:gkey', 'ta1_gkey', 'vg1_gkey'], i, n, v;
    for (i = 0; i < localStorage.length; i++) { n = localStorage.key(i); if (/^_fc_chave_antiga_/.test(n)) nomes.push(n); }
    for (i = 0; i < nomes.length; i++) { v = (localStorage.getItem(nomes[i]) || '').trim(); if (/^AIza[0-9A-Za-z_\-]{30,}$/.test(v)) return v; }
    return '';
  }
  function atual() {
    var k = (window.FCK && window.FCK.chave('gemini')) || '';
    if (k) return k;
    k = achar();
    if (k) { var D = dados(); if (!D.gemini || !D.gemini.k) { D.gemini = { k: k, ok: false, msg: 'achada sozinha' }; try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) {} } }
    return k;
  }
  function fim(k) { return k ? k.slice(0, 4) + '…' + k.slice(-4) : ''; }
  function testar(k) {
    return fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(k))
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, msg: (j && j.error && j.error.message) || '' }; }, function () { return { ok: r.ok, msg: '' }; }); })
      .catch(function () { return { ok: false, msg: 'Sem internet, ou o navegador bloqueou o teste.' }; });
  }
  function encher(k) { /* campo antigo da Opinião de Valor */
    var a = document.getElementById('aiKey'); if (a && k) a.value = k;
  }
  function montar() {
    var box = document.getElementById('chave-barra'); if (!box) return;
    var k = atual();
    box.style.cssText = 'border:2px solid ' + (k ? '#27ae60' : '#e67e22') + ';background:' + (k ? '#eafaf1' : '#fff4e6') + ';border-radius:10px;padding:12px 14px;margin:0 0 14px;font-size:15px;line-height:1.45;color:#1a2b3c';
    box.innerHTML =
      '<div style="font-weight:700;font-size:16px">🔑 Chave do Google</div>' +
      (k ? '<div>✅ Chave do Google ligada sozinha (<code>' + fim(k) + '</code>). Não precisa fazer nada.</div>'
         : '<div>⚠️ Ainda não tem chave. Cole a chave abaixo e toque em <b>Salvar</b>. Ela fica guardada no Cofre e vale para todas as ferramentas.</div>') +
      '<div id="cgb-linha" style="display:' + (k ? 'none' : 'flex') + ';gap:8px;flex-wrap:wrap;margin-top:8px">' +
      '<input id="cgb-in" type="password" autocomplete="off" placeholder="Cole aqui a chave (começa com AIza)" style="flex:1;min-width:200px;padding:10px;border:1px solid #aab;border-radius:7px;font-size:15px">' +
      '<button type="button" id="cgb-salvar" style="padding:10px 16px;border:0;border-radius:7px;background:#1a73e8;color:#fff;font-weight:700;font-size:15px;cursor:pointer">Salvar</button></div>' +
      '<div style="margin-top:6px;font-size:13px">' + (k ? '<a href="#" id="cgb-trocar">Trocar a chave</a> · ' : '') +
      '<a href="chaves-google.html" target="_blank" rel="noopener">Abrir o Cofre de Chaves</a></div>' +
      '<div id="cgb-msg" style="margin-top:6px;font-size:14px;font-weight:600"></div>';
    encher(k);
    var tr = document.getElementById('cgb-trocar');
    if (tr) tr.onclick = function (e) { e.preventDefault(); document.getElementById('cgb-linha').style.display = 'flex'; document.getElementById('cgb-in').focus(); };
    document.getElementById('cgb-salvar').onclick = function () {
      var b = this, v = document.getElementById('cgb-in').value.trim(), m = document.getElementById('cgb-msg');
      if (!/^[A-Za-z0-9._\-]{20,}$/.test(v)) { m.style.color = '#c0392b'; m.textContent = 'Isso não parece uma chave. Ela começa com AIza.'; return; }
      b.disabled = true; m.style.color = '#1a2b3c'; m.textContent = '⏳ Testando a chave…';
      testar(v).then(function (r) {
        b.disabled = false;
        if (!r.ok) { m.style.color = '#c0392b'; m.textContent = '✖ O Google não aceitou esta chave. Confira se copiou inteira. ' + (r.msg || ''); return; }
        var D = dados(); D.gemini = { k: v, ok: true, msg: '' };
        try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) {}
        encher(v); montar();
        var m2 = document.getElementById('cgb-msg'); m2.style.color = '#27ae60'; m2.textContent = '✔ Chave salva e funcionando!';
      });
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
