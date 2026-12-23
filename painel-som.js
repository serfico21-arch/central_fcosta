/* PAINEL DE CONTROLE — CLIQUE DE TECLA DE VERDADE (15/12/2026)
   Som de interruptor mecânico (aperta + solta), gravação real e volume no máximo (v211),
   e diferente em cada botão: o nome do botão escolhe o tom e o "corpo" do clique.
   Desliga com o mesmo "Som ligado / desligado" da Central (localStorage central_som = "0").
   Uso: window.fcClique(botao). Nas páginas dos Serviços também acende a tecla tocada. */
(function () {
  'use strict';
  if (window.fcClique) return;
  var ac = null, ruido = null;
  function ctx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ac) {
      ac = new AC();
      var n = Math.floor(ac.sampleRate * 0.05), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      ruido = b;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function hash(t) { var h = 2166136261; t = String(t || ''); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /* 8 "modelos" de tecla: tom do estalo (Hz), corpo grave (Hz) e dureza */
  var TIPOS = [[3800, 150, 1.0], [2600, 110, 0.9], [4600, 190, 1.1], [1900, 90, 0.8], [3200, 130, 1.0], [5200, 210, 1.2], [2300, 100, 0.85], [4100, 170, 1.05]];
  function estalo(c, t, freq, vol, dur) {
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(saida(c)); s.start(t); s.stop(t + dur + 0.01);
  }
  function corpo(c, t, freq, vol, dur) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.6, t); o.frequency.exponentialRampToValueAtTime(freq, t + dur * 0.5);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(saida(c)); o.start(t); o.stop(t + dur + 0.01);
  }
  function somLigado() { try { return localStorage.getItem('central_som') !== '0'; } catch (e) { return true; } }

  /* (v211) SOM FORTE: tudo passa por aqui. Sobe o volume e segura o pico, para ficar bem mais alto sem estourar. */
  function saida(c) {
    if (c.fcSaida) return c.fcSaida;
    var w = c.createWaveShaper(), n = 2049, curva = new Float32Array(n);
    for (var i = 0; i < n; i++) curva[i] = Math.tanh((i / (n - 1) * 2 - 1) * FORCA) / Math.tanh(FORCA);
    w.curve = curva; w.connect(c.destination);
    return (c.fcSaida = w);
  }
  var FORCA = 5; /* mais = mais alto */

  /* (v211) CLIQUE REAL: gravação de um interruptor de verdade (Wikimedia Commons, domínio público),
     a mesma do Painel de Botões. Fica guardada no aparelho. Enquanto não chega, toca o clique feito aqui. */
  var URL_REAL = 'https://upload.wikimedia.org/wikipedia/commons/8/8e/Clickick_switch.ogg', K_REAL = 'painel_botoes_som_b64';
  var real = null, pedindo = false;
  function deB64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  function paraB64(ab) { var u = new Uint8Array(ab), s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
  function separar(b) {
    /* acha os dois estalos (aperta e solta) pelo volume e mede o pico de cada um */
    var d = b.getChannelData(0), sr = b.sampleRate, w = Math.round(sr * 0.004), ini = [], ult = -1e9, max = 0, i, j, m;
    for (i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
    if (max < 0.001) throw new Error('gravação muda');
    for (i = 0; i < d.length; i += w) {
      for (m = 0, j = i; j < i + w && j < d.length; j++) m = Math.max(m, Math.abs(d[j]));
      if (m > max * 0.2 && i - ult > sr * 0.06) { ini.push(i / sr); ult = i; }
    }
    var a = ini[0] || 0, s = ini[1] != null ? ini[1] : null;
    function parte(t, dur) {
      var de = Math.max(0, t - 0.004), p = 0, k = Math.floor(de * sr), f = Math.min(d.length, Math.floor((de + dur) * sr));
      for (; k < f; k++) p = Math.max(p, Math.abs(d[k]));
      return { ini: de, dur: dur, ganho: 1 / (p || 1) };
    }
    return { buf: b, aperta: parte(a, s ? Math.max(0.03, Math.min(0.13, s - a - 0.006)) : 0.13), solta: s ? parte(s, 0.16) : null };
  }
  function buscarReal() {
    if (real || pedindo) return; pedindo = true;
    var c = ctx(), g = null; if (!c) return;
    try { g = localStorage.getItem(K_REAL); } catch (e) { }
    Promise.resolve().then(function () {
      if (g) return deB64(g);
      return fetch(URL_REAL).then(function (r) { if (!r.ok) throw new Error('sem gravação'); return r.arrayBuffer(); })
        .then(function (ab) { try { localStorage.setItem(K_REAL, paraB64(ab)); } catch (e) { } return ab; });
    }).then(function (ab) { return new Promise(function (ok, no) { c.decodeAudioData(ab, ok, no); }); })
      .then(function (b) { real = separar(b); })
      .catch(function () { try { if (g) localStorage.removeItem(K_REAL); } catch (e) { } setTimeout(function () { pedindo = false; }, 60000); });
  }
  function tocarReal(c, p, t, tom, vol) {
    var s = c.createBufferSource(), g = c.createGain();
    s.buffer = real.buf; s.playbackRate.value = tom; g.gain.value = p.ganho * vol;
    s.connect(g); g.connect(saida(c)); s.start(t, p.ini, p.dur);
  }
  /* qual: 'aperta', 'solta' ou nada (os dois) */
  function tocarClique(c, nome, qual) {
    var h = hash(nome), t = c.currentTime + 0.005;
    if (real) {
      var tom = 0.9 + (h % 8) * 0.03; /* cada botão com um tom um pouquinho diferente */
      if (qual !== 'solta') tocarReal(c, real.aperta, t, tom, 1);
      if (real.solta && qual !== 'aperta') tocarReal(c, real.solta, qual ? t : t + 0.13, tom, 0.7);
      return;
    }
    var k = TIPOS[h % TIPOS.length];
    if (qual !== 'solta') { estalo(c, t, k[0], 1.6 * k[2], 0.03); corpo(c, t, k[1], 0.5, 0.09); }
    if (qual !== 'aperta') estalo(c, qual ? t : t + 0.09, k[0] * 1.25, 0.9, 0.02);
  }
  window.fcSomForte = { saida: saida, tocar: function (nome, qual) { var c = ctx(); if (c) { buscarReal(); tocarClique(c, nome, qual); } } };

  var ultimo = 0;
  window.fcClique = function (el) {
    var agora = Date.now(); if (agora - ultimo < 120) return; ultimo = agora; /* o mesmo toque não toca duas vezes */
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { }
    if (!somLigado()) return;
    window.fcSomForte.tocar(el ? (el.getAttribute && (el.getAttribute('data-ck') || el.getAttribute('href') || el.getAttribute('data-ir')) || '') + (el.textContent || '').trim() : '');
  };
  buscarReal();

  /* Nas páginas dos Serviços (MEI, Receita, INSS, Contas): acende a tecla tocada e toca o clique */
  if (document.documentElement.hasAttribute('data-painel')) {
    var SEL = 'button,a.btn,.btn,.tab,.chip,.tel a';
    document.addEventListener('pointerdown', function (e) {
      var b = e.target && e.target.closest && e.target.closest(SEL);
      if (!b || b.disabled || b.classList.contains('fcs-lk')) return;
      window.fcClique(b);
      if (b.hasAttribute('data-ir') && b.getAttribute('data-ir') !== 'inicio') {
        [].forEach.call(document.querySelectorAll('.led-fixo'), function (x) { x.classList.remove('led-fixo'); });
        b.classList.add('led-fixo');
      }
      b.classList.add('led');
      clearTimeout(b._ledT);
      b._ledT = setTimeout(function () { b.classList.remove('led'); }, 2600);
    }, { capture: true, passive: true });
  } else if (!document.documentElement.hasAttribute('data-som-proprio')) {
    /* (v211) Central e Caixa: TODO botão faz clique (antes só as teclas das ferramentas faziam) */
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('button,a[href],summary,[role="button"]');
      if (b && !b.disabled) window.fcClique(b);
    }, true);
  }
})();
