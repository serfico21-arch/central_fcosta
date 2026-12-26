/* ═══ AVISOS COM SOM (dez/2026) ═══
   Toca um som (e fala em voz alta) quando a Central tem algo novo, dizendo DE ONDE veio:
   🎂 aniversário · 📅 visita hoje · 📞 cliente para retornar · 🔁 renovar Marketplace · 📝 pendência.
   Lê os mesmos dados que as páginas já guardam neste navegador (nada vai para a internet).
   Cada aviso toca UMA vez por dia. Sino 🔔 no canto: lista dos avisos, testar som, ligar/desligar,
   e o passo a passo para ligar o som do WhatsApp, Messenger e Facebook (a Central não lê esses apps). */
(function () {
  if (window.__fcAvisos) return; window.__fcAvisos = 1;
  var CFG_K = 'fc_avisos_cfg', TOC_K = 'fc_avisos_tocados', HIS_K = 'fc_avisos_hist', VIS_K = 'fc_avisos_vistos';
  function ler(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function lista(k) { var l = ler(k, []); return Array.isArray(l) ? l : []; }
  function hoje() { return new Date().toLocaleDateString('sv'); }
  function dm(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  /* minutos do dia de "HH:MM" (ou null) */
  function mins(hm) { var m = /^(\d{1,2}):(\d{2})/.exec(String(hm || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function agoraMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  /* da 1 hora antes até a hora da visita */
  function perto(hm, antes) { var m = mins(hm), n = agoraMin(), a = antes == null ? 60 : antes; return m != null && n >= m - a && n <= m; }
  function amanha() { var d = new Date(); d.setDate(d.getDate() + 1); return d.toLocaleDateString('sv'); }
  function cfg() { var c = ler(CFG_K, {}); return { som: c.som !== false, voz: c.voz !== false }; }

  /* Tipos de aviso: ícone, nome (de onde veio), página para abrir, som (notas em Hz) */
  var TIPOS = {
    aniv: { i: '🎂', n: 'Aniversário', p: 'aniversarios.html', s: [523, 659, 784, 1047] },
    visita: { i: '📅', n: 'Visita marcada', p: 'agenda-fcosta.html', s: [880, 0, 880, 0, 880] },
    cliente: { i: '📞', n: 'Cliente para retornar', p: 'followup-leads.html', s: [660, 990] },
    mkt: { i: '🔁', n: 'Renovar no Marketplace', p: 'marketplace.html?renovar=1', s: [440, 660, 440] },
    tarefa: { i: '📝', n: 'Pendência aberta', p: '', s: [600] },
    agenda: { i: '🗓️', n: 'Agenda FCosta', p: 'agenda-fcosta.html', s: [784, 0, 988, 0, 784] },
    lembrete: { i: '📌', n: 'Lembrete', p: 'agenda-fcosta.html', s: [988, 784, 988] }
  };

  /* Junta tudo o que merece aviso hoje. id = chave única (toca uma vez por dia). */
  /* (v228) "Feito": o aviso sai do sino. Volta amanhã se ainda valer; o do Marketplace só volta em 7 dias. */
  function coletar() { var v = ler(VIS_K, {}), h = hoje(); return coletarTudo().filter(function (x) { return !(v[x.id] >= h); }); }
  function jaVi(itens) {
    var v = ler(VIS_K, {}), h = hoje(), d = new Date(); d.setDate(d.getDate() + 6); var sem = d.toLocaleDateString('sv');
    Object.keys(v).forEach(function (k) { if (v[k] < h) delete v[k]; });
    itens.forEach(function (x) { v[x.id] = x.t === 'mkt' ? sem : h; });
    gravar(VIS_K, v);
    /* feito: sai também das faixas grandes da Início... */
    [].forEach.call(document.querySelectorAll('.av-feito'), function (f) { try { if (JSON.parse(f.getAttribute('data-ids')).every(function (k) { return v[k] >= h; })) f.remove(); } catch (e) { } });
    /* ...e da lista do que já passou */
    gravar(HIS_K, lista(HIS_K).filter(function (o) { return !itens.some(function (x) { return x.t === o.t && (x.t === 'mkt' || x.txt === o.txt); }); }));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-av-feito]'); if (!b) return;
    var ids = JSON.parse(b.parentNode.getAttribute('data-ids'));
    jaVi(coletarTudo().filter(function (x) { return ids.indexOf(x.id) >= 0; })); atualizarSino();
  });
  function coletarTudo() {
    var a = [], h = hoje(), md = h.slice(5);
    lista('fc_aniv').forEach(function (o) {
      if (o && o.nasc && String(o.nasc).slice(5, 10) === md) {
        /* (v88) membro da igreja: o aviso abre o painel da igreja, onde tem "Mandar o banner" para o grupo do WhatsApp (o site já mostra o banner sozinho) */
        var igr = o.rel === 'Membro da igreja';
        a.push({ t: 'aniv', id: 'aniv|' + o.nome, txt: o.nome + (igr ? ' (igreja: toque para mandar o banner no grupo)' : ''), p: igr ? 'https://obpcsaofernando199-sudo.github.io/Obpc/painel.html' : '' });
      }
    });
    /* (v89) agendas antigas (fcosta_visitas) tiradas: a agenda agora é o Google Agenda, que avisa sozinho */
    var fu = ler('fcosta_followup_v1', null), cs = fu && Array.isArray(fu.c) ? fu.c : [];
    cs.forEach(function (c) {
      if (!c || c.del || c.etapa === 'Fechado' || c.etapa === 'Desistiu') return;
      if (c.visita && String(c.visita).slice(0, 10) === h) a.push({ t: 'visita', id: 'fuv|' + c.id, txt: c.nome + (String(c.visita).length > 10 ? ' às ' + String(c.visita).slice(11, 16) : '') });
      if (c.visita && String(c.visita).slice(0, 10) === h && perto(String(c.visita).slice(11, 16))) a.push({ t: 'visita', id: 'fuv1h|' + c.id, txt: 'Daqui a pouco: ' + c.nome + ' às ' + String(c.visita).slice(11, 16) });
      if (c.ret && c.ret <= h) a.push({ t: 'cliente', id: 'fur|' + c.id, txt: c.nome + (c.ret < h ? ' (atrasado desde ' + dm(c.ret) + ')' : ' (hoje)') });
    });
    var f = ler('mkt_fcosta', {}), nm = ler('mkt_nomes', {});
    var vel = Object.keys(f || {}).filter(function (k) { return typeof f[k] === 'number' && Date.now() - f[k] >= 7 * 864e5; });
    if (vel.length) a.push({ t: 'mkt', id: 'mkt|' + vel.slice().sort().join(), txt: vel.length + (vel.length === 1 ? ' imóvel' : ' imóveis') + (vel.map(function (k) { return nm[k]; }).filter(Boolean).slice(0, 3).map(function (n) { n = String(n); return n.length > 32 ? n.slice(0, 30).trim() + '…' : n; }).join(' · ').replace(/^(?=.)/, ': ')) });
    var tp = lista('painel_tarefas').filter(function (x) { return x && !x.ok; }).length;
    if (tp) a.push({ t: 'tarefa', id: 'tar|' + tp, txt: tp + (tp === 1 ? ' coisa para fazer' : ' coisas para fazer') });
    return a;
  }

  /* ── Som (gerado aqui, não baixa nada) ── */
  var ctx = null, fila = [];
  function audio() {
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tocarNotas(notas) {
    var c = audio(); if (!c || c.state !== 'running') return false;
    var t = c.currentTime + 0.05;
    notas.forEach(function (hz) {
      if (hz) {
        var o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle'; o.frequency.value = hz; /* (v211) mais cheio e bem mais alto */
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(window.fcSomForte ? 0.9 : 1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        o.connect(g); g.connect(window.fcSomForte ? window.fcSomForte.saida(c) : c.destination); o.start(t); o.stop(t + 0.35);
      }
      t += 0.2;
    });
    return true;
  }
  function falar(txt) {
    if (!('speechSynthesis' in window)) return;
    try {
      var u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 0.95;
      var v = speechSynthesis.getVoices().filter(function (x) { return /^pt(-|_)BR/i.test(x.lang); })[0]; if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { }
  }
  function anunciar(itens) {
    var c = cfg(); if (!c.som || !itens.length) return true;
    if (!tocarNotas(TIPOS[itens[0].t].s)) return false;
    if (c.voz) {
      var frase = itens.length === 1 ? 'Aviso da Central. ' + TIPOS[itens[0].t].n + ': ' + itens[0].txt
        : 'Avisos da Central. ' + itens.slice(0, 4).map(function (x) { return TIPOS[x.t].n + ': ' + x.txt; }).join('. ') + '.';
      setTimeout(function () { falar(frase); }, 900);
    }
    return true;
  }
  /* Aviso do computador/celular (aparece mesmo com a Central minimizada) */
  function avisoSistema(it) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var T = TIPOS[it.t], tit = T.i + ' ' + T.n + ' — Central FCosta', op = { body: it.txt, tag: it.id, icon: 'icon-192.png', renotify: true };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(function (r) { r.showNotification(tit, op); });
      else new Notification(tit, op);
    } catch (e) { }
  }

  /* ── Checar: acha o que é novo hoje, guarda no histórico e toca ── */
  function checar() {
    var h = hoje(), toc = ler(TOC_K, {}), novos = [];
    if (toc.d !== h) toc = { d: h, ids: {} };
    coletar().forEach(function (it) { if (!toc.ids[it.id]) { toc.ids[it.id] = 1; novos.push(it); } });
    if (novos.length) {
      var his = lista(HIS_K), agora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      novos.forEach(function (it) { his.unshift({ t: it.t, txt: it.txt, h: agora, d: h }); avisoSistema(it); });
      gravar(HIS_K, his.slice(0, 40)); gravar(TOC_K, toc);
      if (!anunciar(novos)) fila = fila.concat(novos); /* navegador ainda não deixou tocar: toca no 1º toque na tela */
    }
    atualizarSino();
  }
  document.addEventListener('pointerdown', function () {
    audio();
    if (fila.length) { var f = fila; fila = []; setTimeout(function () { anunciar(f); }, 150); }
  }, true);

  /* ── Sino 🔔 e janela ── */
  var css = '#fc-sino{position:fixed;right:10px;bottom:calc(70px + env(safe-area-inset-bottom,0px));z-index:2147482999;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;background:#b45309;color:#fff;font-size:28px;box-shadow:0 6px 18px rgba(0,0,0,.35)}' +
    '#fc-sino b{position:absolute;top:-4px;right:-4px;min-width:24px;height:24px;padding:0 6px;border-radius:12px;background:#dc2626;color:#fff;font:800 14px/24px system-ui,sans-serif}' +
    '#fc-sino.off{background:#64748b}' +
    '#fc-av{position:fixed;inset:0;z-index:2147483002;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px}' +
    '#fc-av .cx{background:#fff;color:#111;max-width:560px;width:100%;max-height:92vh;overflow:auto;border-radius:20px;padding:20px;font:17px/1.45 system-ui,sans-serif}' +
    '#fc-av .cx{padding-top:0}#fc-av .alto{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 -20px 10px;padding:12px 20px;background:#fff;border-bottom:1px solid #e2e8f0}#fc-av .alto h2{margin:0}#fc-av .alto button.bt.x{background:#b91c1c;color:#fff;border-color:#b91c1c;margin:0;flex:none}' +
    '#fc-av .lin{display:flex;gap:8px;align-items:stretch;margin:8px 0}#fc-av .lin .it{flex:1;margin:0;min-width:0}#fc-av .lin button.bt{margin:0;flex:none}' +
    '#fc-av h2{margin:0 0 10px;font-size:23px}#fc-av h3{margin:18px 0 8px;font-size:19px}' +
    '#fc-av .it{display:flex;gap:12px;align-items:center;padding:12px;margin:8px 0;border-radius:14px;background:#fff7ed;border:1px solid #fed7aa;color:#111;text-decoration:none}' +
    '#fc-av .it span:first-child{font-size:30px}#fc-av .it b{display:block;font-size:17px}#fc-av .it small{display:block;font-size:16px;color:#444}' +
    '#fc-av button.bt{font:700 17px system-ui,sans-serif;padding:12px 16px;margin:4px 6px 4px 0;border-radius:12px;border:1px solid #cbd5e1;background:#f1f5f9;color:#111;cursor:pointer}' +
    '#fc-av button.ok{background:#047857;color:#fff;border-color:#047857}' +
    '#fc-av details{margin:8px 0;padding:10px 12px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0}#fc-av summary{font-weight:800;cursor:pointer}' +
    '#fc-av ol{padding-left:22px;margin:8px 0}#fc-av li{margin:6px 0}#fc-av .mu{color:#555;font-size:15px}';
  function montar() {
    if (document.getElementById('fc-sino')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var b = document.createElement('button'); b.type = 'button'; b.id = 'fc-sino'; b.title = 'Avisos com som'; b.setAttribute('aria-label', 'Avisos com som');
    b.innerHTML = '🔔<b hidden></b>'; b.onclick = abrir; (window.fcCantos || function (x) { document.body.appendChild(x); })(b); /* (v228) na Central fica na barra de cima */
    atualizarSino();
  }
  function atualizarSino() {
    var b = document.getElementById('fc-sino'); if (!b) return;
    var n = coletar().length, e = b.querySelector('b');
    e.hidden = !n; e.textContent = n; b.classList.toggle('off', !cfg().som);
  }
  /* na lista do que já passou, o mesmo aviso aparece uma vez só (o Marketplace, só o mais novo) */
  function semRepetir(l) { var ja = {}; return l.filter(function (x) { var k = x.t === 'mkt' ? 'mkt' : x.t + '|' + x.txt; if (ja[k]) return false; ja[k] = 1; return true; }); }
  function abrir() {
    audio();
    var c = cfg(), ag = coletar(), his = semRepetir(lista(HIS_K)).filter(function (o) { return !ag.some(function (x) { return x.t === o.t && (x.t === 'mkt' || x.txt === o.txt); }); }).slice(0, 5), perm = 'Notification' in window ? Notification.permission : 'x';
    var w = document.createElement('div'); w.id = 'fc-av';
    w.innerHTML = '<div class="cx"><div class="alto"><h2>🔔 Avisos</h2><button type="button" class="bt x" data-a="fechar">✕ Fechar</button></div>' +
      '<p class="mu">A Central toca um som e fala de onde veio o aviso. Funciona com a Central aberta (pode ficar minimizada).</p>' +
      '<h3>Agora</h3>' + (ag.length ? '<p class="mu">Toque no aviso para abrir. Depois de fazer, toque em <b>Feito</b> e ele sai daqui.</p>' + ag.map(function (x, i) { var T = TIPOS[x.t], P = x.p || T.p; return '<div class="lin"><a class="it" href="' + (P || '#') + '"' + (P ? '' : ' data-fechar="1"') + '><span>' + T.i + '</span><span><b>' + esc(T.n) + '</b><small>' + esc(x.txt) + '</small></span></a><button type="button" class="bt" data-a="vi" data-i="' + i + '">✓ Feito</button></div>'; }).join('') + '<button type="button" class="bt ok" data-a="vitudo">✓ Tudo feito, limpar</button>' : '<p>Tudo em dia. 🙌</p>') +
      '<h3>Ligar e desligar</h3>' +
      '<button type="button" class="bt' + (c.som ? ' ok' : '') + '" data-a="som">' + (c.som ? '🔊 Som LIGADO' : '🔇 Som DESLIGADO') + '</button>' +
      '<button type="button" class="bt' + (c.voz ? ' ok' : '') + '" data-a="voz">' + (c.voz ? '🗣️ Voz LIGADA' : '🤐 Voz DESLIGADA') + '</button>' +
      '<button type="button" class="bt" data-a="teste">▶️ Testar o som</button>' +
      (perm === 'granted' ? '<p>✅ Avisos na tela do aparelho: <b>ligados</b>.</p>' : perm === 'x' ? '' :
        '<button type="button" class="bt ok" data-a="perm">🖥️ Ligar avisos na tela do aparelho</button><p class="mu">' + (perm === 'denied' ? 'Está bloqueado. Toque no cadeado ao lado do endereço do site › Notificações › Permitir.' : 'Depois toque em <b>Permitir</b>.') + '</p>') +
      '<h3>Avisos que já passaram</h3>' + (his.length ? '<p class="mu">É só para lembrar. Não precisa fazer nada aqui.</p><button type="button" class="bt" data-a="limpar">🧹 Limpar esta lista</button><ol>' + his.map(function (x) { var T = TIPOS[x.t] || { i: '•', n: '' }; return '<li>' + T.i + ' <b>' + esc(T.n) + '</b>: ' + esc(x.txt) + ' <span class="mu">(' + dm(x.d) + ' ' + esc(x.h) + ')</span></li>'; }).join('') + '</ol>' : '<p class="mu">Nenhum ainda.</p>') +
      '<h3>WhatsApp, Messenger e Facebook</h3>' +
      '<p class="mu">A Central não consegue ler esses apps (a Meta não deixa). O aviso com som vem do próprio app, e ele já mostra o nome (WhatsApp, Messenger ou Facebook). Ligue assim:</p>' +
      '<details><summary>📱 No celular</summary><ol>' +
      '<li><b>WhatsApp</b>: ⋮ › Configurações › <b>Notificações</b> › ligue <b>Sons de conversa</b> e escolha um <b>Toque</b> para Mensagens e para Grupos.</li>' +
      '<li><b>Messenger</b>: toque na sua foto › <b>Notificações e sons</b> › ligue tudo e o <b>Som</b>.</li>' +
      '<li><b>Facebook</b> (curtidas e comentários): ☰ Menu › ⚙️ Configurações › <b>Notificações</b> › entre em <b>Reações</b> e <b>Comentários</b> › ligue <b>Push</b>.</li>' +
      '<li>No aparelho: Configurações › <b>Apps</b> › WhatsApp / Messenger / Facebook › <b>Notificações</b> › ligue tudo com <b>som</b>; e em <b>Bateria</b> escolha <b>Sem restrições</b>.</li>' +
      '<li>Dica: escolha um <b>toque diferente</b> para cada app. Assim você sabe de onde veio só pelo som.</li></ol></details>' +
      '<details><summary>💻 No computador</summary><ol>' +
      '<li><b>WhatsApp</b> (programa do Windows): ⚙️ Configurações › <b>Notificações</b> › ligue <b>Sons</b> e <b>Mostrar notificações</b>.</li>' +
      '<li><b>Facebook e Messenger</b> no navegador: abra facebook.com › cadeado ao lado do endereço › <b>Notificações: Permitir</b>.</li>' +
      '<li>No Windows: Iniciar › Configurações › Sistema › <b>Notificações</b> › ligue para o navegador e para o WhatsApp, com <b>som</b>.</li></ol></details>' +
      '<p style="margin-top:16px"><button type="button" class="bt ok" data-a="fechar">Fechar</button></p></div>';
    w.addEventListener('click', function (e) {
      var t = e.target.closest('[data-a],[data-fechar]');
      if (e.target === w) { w.remove(); return; }
      if (!t) return;
      var a = t.getAttribute('data-a'), k = ler(CFG_K, {});
      if (t.hasAttribute('data-fechar')) { e.preventDefault(); w.remove(); return; }
      if (a === 'fechar') { w.remove(); return; }
      if (a === 'vi' || a === 'vitudo') { jaVi(a === 'vi' ? [ag[+t.getAttribute('data-i')]] : ag); w.remove(); atualizarSino(); abrir(); return; }
      if (a === 'limpar') { gravar(HIS_K, []); w.remove(); abrir(); return; }
      if (a === 'teste') { var s = cfg().som; if (!s) { k.som = true; gravar(CFG_K, k); } tocarNotas(TIPOS.visita.s); if (cfg().voz) setTimeout(function () { falar('Teste. Os avisos da Central estão funcionando.'); }, 900); if (!s) { k.som = false; gravar(CFG_K, k); } return; }
      if (a === 'som' || a === 'voz') { k[a] = !cfg()[a]; gravar(CFG_K, k); w.remove(); atualizarSino(); abrir(); return; }
      if (a === 'perm') { Notification.requestPermission().then(function () { w.remove(); abrir(); }); }
    });
    document.body.appendChild(w);
  }

  /* ═══ LIGAÇÕES DO CELULAR (dez/2026): a Central não atende ligação (site não pode).
     Quem atende é o "Vincular ao Celular" (Phone Link) do Windows: o aviso de chamada aparece por cima da Central,
     com som, e dá para atender ali. Aqui fica o botão 📞 que abre o app (ms-phone://) e o passo a passo. ═══ */
  var LIG_K = 'fc_lig_auto', ehPC = !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  function abrirPhoneLink() { try { location.href = 'ms-phone://'; } catch (e) { } }
  var cssLig = '#fc-lig{position:fixed;right:10px;bottom:calc(136px + env(safe-area-inset-bottom,0px));z-index:2147482999;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;background:#1d4ed8;color:#fff;font-size:28px;box-shadow:0 6px 18px rgba(0,0,0,.35)}';
  function montarLig() {
    if (!ehPC || document.getElementById('fc-lig')) return;
    var st = document.createElement('style'); st.textContent = cssLig; document.head.appendChild(st);
    var b = document.createElement('button'); b.type = 'button'; b.id = 'fc-lig'; b.title = 'Ligações do celular'; b.setAttribute('aria-label', 'Ligações do celular');
    b.textContent = '📞'; b.onclick = janelaLig; (window.fcCantos || function (x) { document.body.appendChild(x); })(b);
    if (ler(LIG_K, false)) document.addEventListener('pointerdown', function um() { document.removeEventListener('pointerdown', um, true); abrirPhoneLink(); }, true);
  }
  function janelaLig() {
    var auto = ler(LIG_K, false), w = document.createElement('div'); w.id = 'fc-av';
    w.innerHTML = '<div class="cx"><div class="alto"><h2>📞 Ligações do celular</h2><button type="button" class="bt x" data-l="fechar">✕ Fechar</button></div>' +
      '<p>Com o app <b>Vincular ao Celular</b> do Windows, quando o celular tocar, <b>o computador toca junto</b> e aparece um aviso por cima da Central com o nome de quem liga. É só clicar em <b>Atender</b> (fale pelo fone ou pelo microfone do computador).</p>' +
      '<button type="button" class="bt ok" data-l="abrir">📞 Abrir o Vincular ao Celular</button>' +
      '<button type="button" class="bt' + (auto ? ' ok' : '') + '" data-l="auto">' + (auto ? '✅ Abre junto com a Central' : '⬜ Abrir junto com a Central') + '</button>' +
      '<p class="mu">Se o navegador perguntar "Abrir Vincular ao Celular?", marque <b>Sempre permitir</b> e clique em <b>Abrir</b>.</p>' +
      '<details open><summary>1️⃣ Ligar uma vez só (celular Android)</summary><ol>' +
      '<li>No computador: Iniciar › digite <b>Vincular ao Celular</b> › abra › escolha <b>Android</b>.</li>' +
      '<li>Vai aparecer um <b>QR code</b>. No celular, abra a câmera (ou o app <b>Vincular ao Windows</b>) e aponte para ele. Aceite tudo o que pedir.</li>' +
      '<li>No computador, clique em <b>Chamadas</b> › <b>Configurar</b> e aceite o <b>Bluetooth</b> nos dois aparelhos (aparece um número igual nos dois: confirme).</li></ol></details>' +
      '<details><summary>2️⃣ Para NÃO desconectar</summary><ol>' +
      '<li>No Vincular ao Celular: ⚙️ Configurações › <b>Geral</b> › ligue <b>Iniciar ao entrar no Windows</b>.</li>' +
      '<li>No celular: Configurações › Apps › <b>Vincular ao Windows</b> › <b>Bateria</b> › <b>Sem restrições</b>.</li>' +
      '<li>Deixe o <b>Bluetooth ligado</b> no computador e no celular, e os dois perto (até uns 10 metros).</li></ol></details>' +
      '<details><summary>3️⃣ Para ouvir o toque</summary><ol>' +
      '<li>No Vincular ao Celular: ⚙️ Configurações › <b>Recursos</b> › <b>Chamadas</b> › ligue <b>Mostrar notificações de chamadas</b>.</li>' +
      '<li>No Windows: Iniciar › Configurações › Sistema › <b>Notificações</b> › <b>Vincular ao Celular</b> › ligue <b>Tocar um som</b>.</li>' +
      '<li>Deixe o <b>volume do computador</b> ligado e o <b>Não perturbe</b> desligado.</li></ol></details>' +
      '<details><summary>📲 Ligar para um cliente pelo computador</summary><ol>' +
      '<li>No Vincular ao Celular, clique em <b>Chamadas</b>, procure o nome ou digite o número e clique no telefone.</li>' +
      '<li>No Follow-up da Central, o botão <b>Ligar</b> também abre a ligação. Depois toque em <b>Já falei ✓</b> e marque a data de <b>Retornar</b>: no dia, o sino 🔔 avisa com som.</li></ol></details>' +
      '<p class="mu">iPhone: o Vincular ao Celular também funciona, mas pede para parear de novo de vez em quando.</p>' +
      '<p style="margin-top:16px"><button type="button" class="bt ok" data-l="fechar">Fechar</button></p></div>';
    w.addEventListener('click', function (e) {
      if (e.target === w) { w.remove(); return; }
      var t = e.target.closest('[data-l]'); if (!t) return;
      var a = t.getAttribute('data-l');
      if (a === 'fechar') w.remove();
      else if (a === 'abrir') abrirPhoneLink();
      else if (a === 'auto') { gravar(LIG_K, !ler(LIG_K, false)); w.remove(); janelaLig(); }
    });
    document.body.appendChild(w);
  }

  document.addEventListener('keydown', function (e) { var w = e.key === 'Escape' && document.getElementById('fc-av'); if (w) w.remove(); });

  /* ═══ FAIXA FIXA NA TELA (10/12/2026): visita de hoje fica no alto da Central
     desde 1 hora antes até 30 min depois do horário. Some sozinha depois, ou no botão ✕ Já vi (v228). ═══ */
  function visitasDaFaixa() {
    var h = hoje(), n = agoraMin(), r = [];
    function ok(hm) { var m = mins(hm); return m != null && n >= m - 60 && n <= m + 30; }
    var fu = ler('fcosta_followup_v1', null), cs = fu && Array.isArray(fu.c) ? fu.c : [];
    cs.forEach(function (c) {
      if (!c || c.del || !c.visita) return; var vs = String(c.visita);
      if (vs.slice(0, 10) === h && ok(vs.slice(11, 16))) r.push({ k: 'faixa|' + c.id + '|' + vs, h: vs.slice(11, 16), txt: c.nome, obs: '' });
    });
    var v = ler(VIS_K, {});
    return r.filter(function (x) { return !(v[x.k] >= h); }).sort(function (a, b) { return a.h.localeCompare(b.h); });
  }
  function faixa() {
    var r = visitasDaFaixa(), f = document.getElementById('fc-faixa-vis');
    if (!r.length) { if (f) f.remove(); return; }
    if (!f) {
      f = document.createElement('div'); f.id = 'fc-faixa-vis';
      f.style.cssText = 'position:sticky;top:0;z-index:2147482998;display:block;padding:14px 16px;background:#dc2626;color:#fff;text-decoration:none;font:800 20px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.35)';
      f.addEventListener('click', function (e) { if (e.target.closest('button')) { jaVi(visitasDaFaixa().map(function (x) { return { id: x.k, t: 'visita' }; })); faixa(); } });
      document.body.insertBefore(f, document.body.firstChild);
    }
    var n = agoraMin();
    f.innerHTML = '<a href="agenda-fcosta.html" style="color:inherit;text-decoration:none">' + r.map(function (x) {
      var falta = mins(x.h) - n;
      return '📅 HOJE às ' + esc(x.h) + ' — ' + esc(x.txt) + ' <span style="font-weight:600;font-size:17px">(' + (falta > 0 ? 'faltam ' + falta + ' min' : falta === 0 ? 'é agora' : 'começou') + ')</span>' + (x.obs ? '<br><span style="font-weight:500;font-size:16px">' + esc(x.obs) + '</span>' : '');
    }).join('<hr style="border:0;border-top:1px solid rgba(255,255,255,.4);margin:8px 0">') + '</a><br><button type="button" style="font:800 17px system-ui,sans-serif;min-height:46px;margin-top:8px;padding:8px 18px;border-radius:12px;border:2px solid #fff;background:transparent;color:#fff;cursor:pointer">✕ Já vi, fechar</button>';
  }

  function iniciar() { montar(); montarLig(); checar(); faixa(); setInterval(function () { checar(); faixa(); }, 60 * 1000); }
  window.addEventListener('storage', function (e) { if (e.key && /^(fc_aniv|fcosta_visitas|fcosta_followup_v1|mkt_fcosta|painel_tarefas|fcosta-ag2)$/.test(e.key)) { checar(); faixa(); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { checar(); faixa(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window.fcAvisos = { checar: checar, abrir: abrir, ligacoes: janelaLig };
})();
