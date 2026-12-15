/* PAINEL DE CONTROLE — CLIQUE DE TECLA DE VERDADE (15/12/2026)
   Som de interruptor mecânico (aperta + solta), bem mais alto que o antigo,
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
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + dur + 0.01);
  }
  function corpo(c, t, freq, vol, dur) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.6, t); o.frequency.exponentialRampToValueAtTime(freq, t + dur * 0.5);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.01);
  }
  function somLigado() { try { return localStorage.getItem('central_som') !== '0'; } catch (e) { return true; } }
  window.fcClique = function (el) {
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { }
    if (!somLigado()) return;
    var c = ctx(); if (!c) return;
    var nome = el ? (el.getAttribute && (el.getAttribute('data-ck') || el.getAttribute('href') || el.getAttribute('data-ir')) || '') + (el.textContent || '').trim() : '';
    var k = TIPOS[hash(nome) % TIPOS.length], t = c.currentTime + 0.005;
    estalo(c, t, k[0], 0.9 * k[2], 0.018);            /* aperta: estalo seco */
    corpo(c, t, k[1], 0.55, 0.07);                    /* aperta: batida da tecla no fundo */
    estalo(c, t + 0.075, k[0] * 1.25, 0.45, 0.012);   /* solta: estalo mais leve */
  };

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
  }
})();
