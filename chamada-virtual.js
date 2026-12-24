/* ═══ O FCOSTA VIRTUAL ESTÁ CHAMANDO (23/12/2026, v211) ═══
   Quando o robô do WhatsApp pede ajuda (a marca "chamar" na Caixa), a Central e a Caixa
   TOCAM ALTO, falam o nome do cliente e mostram uma faixa vermelha com "Abrir conversa" e "Já atendi, fechar".
   (v228) A faixa sai sozinha quando a conversa é aberta em qualquer aparelho, ou no botão "Já atendi, fechar".
   Toca 3 vezes (na hora, depois de 20 s e de 40 s) e para sozinho. Funciona com a página aberta, mesmo minimizada.
   O navegador só deixa tocar depois do 1º toque na página: antes disso a faixa pede para tocar nela.
   Usa o endereço e a senha da Caixa já guardados neste aparelho (caixa_cfg). Só lê, não muda nada na Caixa.
   Respeita o "Som" e a "Voz" do sino 🔔 (fc_avisos_cfg). Usa painel-som.js para o volume. */
(function () {
  'use strict';
  if (window.fcChamada) return;
  /* Caixa aberta dentro da Central: quem toca é a Central (senão tocaria dobrado) */
  try { if (window.parent !== window && window.parent.fcChamada) { window.fcChamada = window.parent.fcChamada; return; } } catch (e) { }
  var K_TOCOU = 'fc_chamada_tocou', K_VISTA = 'fc_chamada_vista', CADA = 20000, VALE = 12 * 3600e3;
  var ac = null, volume = null, ativas = [], tocando = '', relogios = [], indo = false;
  function ler(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function marcar(k, ids) {
    var o = ler(k), lim = Date.now() - 2 * VALE; ids.forEach(function (i) { o[i] = Date.now(); });
    Object.keys(o).forEach(function (i) { if (o[i] < lim) delete o[i]; });
    try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { }
  }
  function caixa() { var c = ler('caixa_cfg'); return c.url ? c : null; }
  function cfg() { var c = ler('fc_avisos_cfg'); return { som: c.som !== false, voz: c.voz !== false }; }
  function id(c) { return c.wa + '|' + c.chamar; }
  function nome(c) {
    try { var w = ler('wfc_celular').contatos || {}; for (var k in w) { var t = String(w[k].tel || '').replace(/\D/g, ''); if (t && t === c.wa) return k; } } catch (e) { }
    return c.nome || 'um cliente';
  }
  function audio() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!ac) ac = new AC();
    if (ac.state !== 'running') ac.resume().catch(function () { });
    return ac;
  }
  function liberado() { return !!ac && ac.state === 'running'; }

  /* toque de telefone: dois "trins" fortes */
  function toque() {
    var c = audio(); if (!liberado()) return false;
    if (!volume) { volume = c.createGain(); volume.connect(window.fcSomForte ? window.fcSomForte.saida(c) : c.destination); }
    var fim = volume, t0 = c.currentTime + 0.05;
    [0, 1.1].forEach(function (d) {
      for (var i = 0; i < 16; i++) {
        var t = t0 + d + i * 0.05, o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle'; o.frequency.value = i % 2 ? 1175 : 932;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9, t + 0.006); g.gain.setValueAtTime(0.9, t + 0.04); g.gain.linearRampToValueAtTime(0.0001, t + 0.05);
        o.connect(g); g.connect(fim); o.start(t); o.stop(t + 0.055);
      }
    });
    return true;
  }
  function falar(txt) {
    if (!('speechSynthesis' in window)) return;
    try {
      var u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 0.95; u.volume = 1;
      var v = speechSynthesis.getVoices().filter(function (x) { return /^pt(-|_)BR/i.test(x.lang); })[0]; if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { }
  }
  function calar() {
    relogios.forEach(clearTimeout); relogios = []; tocando = '';
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { }
    if (volume) { volume.disconnect(); volume = null; } /* corta o toque na hora */
  }
  function frase(l) { return 'Sérgio, o FCosta Virtual está chamando você. ' + (l.length === 1 ? 'Cliente: ' + nome(l[0]) + '.' : 'São ' + l.length + ' clientes esperando.'); }
  function tocarChamado(l) {
    calar(); tocando = l.map(id).join();
    var f = frase(l);
    [0, 20000, 40000].forEach(function (d) {
      relogios.push(setTimeout(function () { if (toque() && cfg().voz) relogios.push(setTimeout(function () { falar(f); }, 2200)); }, d));
    });
    relogios.push(setTimeout(function () { tocando = ''; }, 50000));
  }

  /* toca só o que ainda não tocou em nenhuma aba deste aparelho */
  function tentarTocar() {
    if (!cfg().som || !liberado()) return;
    var t = ler(K_TOCOU), novas = ativas.filter(function (c) { return !t[id(c)]; });
    if (!novas.length) return;
    marcar(K_TOCOU, novas.map(id)); tocarChamado(novas);
  }
  function avisoTela(l) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    l.forEach(function (c) {
      var tit = '🙋 O FCosta Virtual está chamando você', op = { body: 'Cliente: ' + nome(c), tag: 'chamada|' + id(c), icon: 'icon-192.png', data: { url: 'caixa-fcosta.html#wa=' + c.wa } };
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(function (r) { r.showNotification(tit, op); });
        else { var n = new Notification(tit, op); n.onclick = function () { window.focus(); n.close(); }; }
      } catch (e) { }
    });
  }

  /* tira da tela do computador os avisos de quem já foi atendido */
  function limparTela() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistration) return;
    navigator.serviceWorker.getRegistration().then(function (r) { return r && r.getNotifications ? r.getNotifications() : []; }).then(function (ns) {
      var vivos = ativas.map(function (c) { return 'chamada|' + id(c); });
      ns.forEach(function (n) { if (/^chamada\|/.test(n.tag) && vivos.indexOf(n.tag) < 0) n.close(); });
    }).catch(function () { });
  }
  /* a conversa foi aberta: o chamado sai da tela */
  function atendida(wa) {
    var l = ultima.filter(function (c) { return c && c.chamar && c.wa === wa; }); if (!l.length) return;
    marcar(K_TOCOU, l.map(id)); marcar(K_VISTA, l.map(id));
    ativas = ativas.filter(function (c) { return c.wa !== wa; });
    if (!ativas.length) calar(); faixa(); limparTela();
  }

  function faixa() {
    var f = document.getElementById('fc-chamada');
    if (!ativas.length) { if (f) f.remove(); return; }
    if (!f) {
      f = document.createElement('div'); f.id = 'fc-chamada'; f.setAttribute('role', 'alert');
      f.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483001;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 14px;background:#c81e1e;color:#fff;font:800 20px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.45)';
      f.innerHTML = '<div></div><p style="margin:6px 0 0;font-size:17px;font-weight:600"></p><button type="button" data-c="abrir"></button><button type="button" data-c="parar"></button>';
      [].forEach.call(f.querySelectorAll('button'), function (b, i) {
        b.textContent = i ? '✕ Já atendi, fechar' : 'Abrir conversa';
        b.style.cssText = 'font:800 18px system-ui,sans-serif;min-height:48px;padding:10px 20px;margin:10px 6px 0;border-radius:12px;border:2px solid #fff;cursor:pointer;' + (i ? 'background:transparent;color:#fff' : 'background:#fff;color:#8f1010');
      });
      f.addEventListener('click', function (e) {
        var b = e.target.closest('[data-c]'); if (!b) return;
        var c = ativas[0], abrir = b.getAttribute('data-c') === 'abrir';
        marcar(K_TOCOU, ativas.map(id)); marcar(K_VISTA, (abrir ? [c] : ativas).map(id));
        ativas = abrir ? ativas.slice(1) : []; calar(); faixa(); limparTela();
        if (abrir && c.wa) { if (window.fcAbrirConversa) window.fcAbrirConversa(c.wa); else location.href = 'caixa-fcosta.html#wa=' + c.wa; }
      });
      document.body.appendChild(f);
    }
    f.firstChild.textContent = '🙋 O FCosta Virtual está chamando você: ' + ativas.slice(0, 3).map(nome).join(', ') + (ativas.length > 3 ? ' e mais ' + (ativas.length - 3) : '');
    var p = f.querySelector('p'), mudo = !cfg().som;
    p.textContent = mudo ? 'O som está desligado no sino 🔔.' : 'Toque aqui para ouvir o aviso.';
    p.hidden = !mudo && liberado();
  }

  var avisadas = {}, ultima = [];
  function receber(l) {
    ultima = l;
    /* sem mensagem por ler = a conversa já foi aberta (aqui ou em outro aparelho) */
    var v = ler(K_VISTA), agora = Date.now(), lidas = l.filter(function (c) { return c && c.chamar && c.naoLidas === 0 && !v[id(c)]; }).map(id);
    if (lidas.length) { marcar(K_VISTA, lidas); v = ler(K_VISTA); }
    ativas = l.filter(function (c) { return c && c.chamar && agora - c.chamar < VALE && !v[id(c)]; });
    if (tocando && !ativas.length) calar(); /* ele já respondeu ao cliente */
    var t = ler(K_TOCOU);
    avisoTela(ativas.filter(function (c) { var i = id(c), n = !avisadas[i] && !t[i]; avisadas[i] = 1; return n; }));
    audio(); tentarTocar(); faixa(); limparTela();
  }
  function checar() {
    var c = caixa(); if (!c || indo || errada === c.senha) return;
    indo = true;
    fetch(c.url.replace(/\/+$/, '') + '/api/conversas', { headers: { 'X-Senha': c.senha || '' } })
      .then(function (r) { if (r.status === 401) { errada = c.senha; throw 0; } if (!r.ok) throw 0; return r.json(); })
      .then(function (l) { if (Array.isArray(l)) receber(l); })
      .catch(function () { }).then(function () { indo = false; });
  }
  var errada = null; /* senha errada: não fica insistindo */

  /* 1º toque na página libera o som */
  document.addEventListener('pointerup', liberar, true);
  document.addEventListener('keydown', liberar, true);
  function liberar() {
    if (liberado()) return;
    var c = audio(); if (!c) return;
    c.resume().then(function () { setTimeout(function () { tentarTocar(); if (ativas.length) faixa(); }, 250); }).catch(function () { });
  }
  window.addEventListener('storage', function (e) {
    if (e.key !== K_VISTA) return;
    var v = ler(K_VISTA); ativas = ativas.filter(function (c) { return !v[id(c)]; });
    if (!ativas.length) calar(); faixa();
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checar(); });
  function iniciar() { checar(); setInterval(checar, CADA); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  window.fcChamada = {
    checar: checar, receber: receber, atendida: atendida,
    testar: function () {
      var c = audio(); if (!c) return;
      c.resume().then(function () { calar();
        if (toque()) relogios.push(setTimeout(function () { falar('Sérgio, o FCosta Virtual está chamando você. Isto é um teste.'); }, 2200));
      });
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    }
  };
})();
