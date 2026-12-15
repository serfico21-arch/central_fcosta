/* SERVIÇOS FCOSTA — CADEADO ÚNICO (15/12/2026)
   Uma senha só para MEI, Receita e INSS. Um código de recuperação só.
   Entrou em uma página, as outras abrem sozinhas neste aparelho ("lembrar").

   Como funciona por dentro:
   - Uma chave mestra aleatória (M) fica guardada em localStorage "fcServicosCofre",
     trancada duas vezes: com a senha e com o código de recuperação.
   - Cada página tem a sua própria chave de dados (P), guardada trancada com M.
   - "Lembrar neste aparelho": M fica no IndexedDB "fcCofreServicos" como chave
     que não pode ser copiada (não exportável). "Travar agora" apaga.
   - Dados antigos (cada página com a sua senha) são juntados na primeira vez.

   A página chama FCS.iniciar({...}) e recebe a chave P em aoAbrir(P). */
(function () {
  'use strict';
  var LS_CAB = 'fcServicosCofre', IDB = 'fcCofreServicos', ITER = 600000;
  var EMAIL = 'serfico21@yahoo.com.br';
  var PAGINAS = 'MEI, Receita e INSS';
  var TE = new TextEncoder(), TD = new TextDecoder();
  var sorte = function (n) { return crypto.getRandomValues(new Uint8Array(n)); };
  var b64 = function (u) { u = new Uint8Array(u); var t = ''; for (var i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(t); };
  var bin = function (t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); };
  var limpo = function (c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };

  /* ---------- cripto ---------- */
  async function derivar(segredo, sal) {
    var m = await crypto.subtle.importKey('raw', TE.encode(segredo), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: ITER, hash: 'SHA-256' }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function trancar(chave, bytes) { var iv = sorte(12); return { iv: b64(iv), c: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, chave, bytes)) }; }
  async function abrirT(chave, t) { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin(t.iv) }, chave, bin(t.c))); }
  async function trancarCom(segredo, bytes) { var sal = sorte(16), t = await trancar(await derivar(segredo, sal), bytes); t.sal = b64(sal); return t; }
  async function abrirCom(segredo, t) { return abrirT(await derivar(segredo, bin(t.sal)), t); }
  var chaveDe = function (raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); };

  /* ---------- guardar ---------- */
  function cab() { try { return JSON.parse(localStorage.getItem(LS_CAB)); } catch (e) { return null; } }
  function idb(op, v) {
    return new Promise(function (ok, er) {
      var r = indexedDB.open(IDB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('k'); };
      r.onerror = function () { er(r.error); };
      r.onsuccess = function () {
        var t = r.result.transaction('k', op === 'get' ? 'readonly' : 'readwrite'), s = t.objectStore('k');
        var q = op === 'get' ? s.get('m') : op === 'set' ? s.put(v, 'm') : s.delete('m');
        t.oncomplete = function () { r.result.close(); ok(q.result); };
        t.onerror = t.onabort = function () { er(t.error); };
      };
    });
  }
  function codigoNovo() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from(sorte(12), function (n) { return abc[n % 32]; }).join('').match(/.{4}/g).join('-');
  }

  /* ---------- estado ---------- */
  var cfg = null, kM = null, P = null, lembrar = true, ocioso = null;

  async function criarCabecalho(senha) {
    var M = sorte(32), codigo = codigoNovo();
    var h = { v: 1, id: b64(sorte(9)), s: await trancarCom(senha, M), r: await trancarCom(limpo(codigo), M) };
    localStorage.setItem(LS_CAB, JSON.stringify(h));
    kM = await chaveDe(M);
    return codigo;
  }
  async function gravarP() { return cfg.gravarEmbrulho(await embrulhar(P), P); }
  async function embrulhar(raw) { var h = cab(), t = await trancar(kM, raw); t.id = h.id; return t; }
  async function desembrulhar(w) { return abrirT(kM, w); }
  async function guardarLembrar() {
    try { if (lembrar) await idb('set', { id: cab().id, k: kM }); else await idb('del'); } catch (e) { }
    vigiar();
  }
  /* trava sozinha após 15 min parado, só quando NÃO está lembrando */
  function vigiar() {
    clearTimeout(ocioso);
    if (lembrar || !P) return;
    ocioso = setTimeout(function () { location.reload(); }, 900000);
  }
  ['click', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, vigiar, { passive: true }); });

  /* ---------- tela ---------- */
  var css = '#fcs{max-width:440px;margin:24px auto;padding:0 16px;font:16px/1.45 system-ui,Arial,sans-serif;color:#17211d}' +
    '#fcs .fcs-c{background:#fff;border:1px solid #d7dfdb;border-radius:14px;padding:20px;box-shadow:0 6px 24px rgba(0,0,0,.06)}' +
    '#fcs h2{margin:0 0 6px;font-size:1.3rem}#fcs p{margin:6px 0}#fcs small{color:#5d6b65}' +
    '#fcs .fcs-in{display:flex;gap:6px;margin:14px 0 8px}#fcs input[type=password],#fcs input[type=text]{flex:1;min-width:0;font:inherit;font-size:1.15rem;padding:12px;border:2px solid #c9d3ce;border-radius:10px}' +
    '#fcs input:focus{outline:none;border-color:var(--fcs,#0f6b4f)}' +
    '#fcs button{font:inherit;border:0;border-radius:10px;padding:12px 16px;background:var(--fcs,#0f6b4f);color:#fff;cursor:pointer}' +
    '#fcs .fcs-ok{width:100%;font-size:1.1rem;font-weight:700;padding:14px;margin-top:6px}' +
    '#fcs .fcs-alt{background:#fff;color:var(--fcs,#0f6b4f);border:1px solid var(--fcs,#0f6b4f)}' +
    '#fcs .fcs-lk{background:none;color:var(--fcs,#0f6b4f);padding:8px 0;text-decoration:underline}' +
    '#fcs label.fcs-ck{display:flex;gap:10px;align-items:center;margin:10px 0;font-size:.95rem;color:#17211d}#fcs label.fcs-ck input{width:22px;height:22px;flex:none;margin:0;padding:0}' +
    '#fcs .fcs-in button{margin:0;flex:none}' +
    '#fcs .fcs-cod{font:700 1.6rem/1.2 ui-monospace,monospace;letter-spacing:.06em;text-align:center;background:#f3f6f4;border-radius:10px;padding:14px;margin:12px 0;user-select:all}' +
    '#fcs .fcs-msg{min-height:1.4em;color:#b42318;font-weight:600}#fcs .fcs-row{display:flex;gap:8px;flex-wrap:wrap}#fcs .fcs-row>*{flex:1}' +
    '#fcs .fcs-mais{margin-top:14px;border-top:1px solid #e3e9e6;padding-top:10px}#fcs [hidden]{display:none!important}' +
    '#fcs-dlg{border:0;border-radius:14px;padding:20px;max-width:380px;width:92%}#fcs-dlg::backdrop{background:rgba(0,0,0,.45)}';
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function caixa() {
    var b = document.getElementById('fcs');
    if (!b) {
      if (!document.getElementById('fcs-css')) { var s = document.createElement('style'); s.id = 'fcs-css'; s.textContent = css; document.head.appendChild(s); }
      b = document.createElement('div'); b.id = 'fcs';
      var m = document.querySelector('main'); m.parentNode.insertBefore(b, m);
    }
    document.querySelector('main').hidden = true; b.hidden = false;
    return b;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* Tela com UM campo. op: {tit, txt, rot, tipo:'senha'|'codigo', botao, lembrar, mais:[[texto,fn]], enviar:fn(valor) -> mensagem de erro ou nada} */
  function tela(op) {
    var b = caixa();
    b.innerHTML = '<div class="fcs-c"><h2>' + esc(op.tit) + '</h2>' + (op.txt ? '<p>' + op.txt + '</p>' : '') +
      '<form><div class="fcs-in"><input id="fcs-v" type="' + (op.tipo === 'codigo' || op.ver ? 'text' : 'password') + '" autocomplete="off" autocapitalize="' + (op.tipo === 'codigo' ? 'characters' : 'off') + '" spellcheck="false" aria-label="' + esc(op.rot) + '" placeholder="' + esc(op.rot) + '">' +
      (op.tipo === 'codigo' ? '' : '<button type="button" class="fcs-alt" id="fcs-olho" aria-label="Mostrar ou esconder">' + (op.ver ? 'Esconder' : 'Ver') + '</button>') + '</div>' +
      (op.lembrar ? '<label class="fcs-ck"><input type="checkbox" id="fcs-lb"' + (lembrar ? ' checked' : '') + '> Lembrar neste aparelho (não pedir de novo)</label>' : '') +
      '<p class="fcs-msg" id="fcs-msg" role="alert"></p><button class="fcs-ok" id="fcs-ok">' + esc(op.botao) + '</button></form>' +
      (op.mais && op.mais.length ? '<div class="fcs-mais"></div>' : '') + '</div>';
    var v = b.querySelector('#fcs-v'), msg = b.querySelector('#fcs-msg'), ok = b.querySelector('#fcs-ok');
    var olho = b.querySelector('#fcs-olho');
    if (olho) olho.onclick = function () { v.type = v.type === 'password' ? 'text' : 'password'; olho.textContent = v.type === 'password' ? 'Ver' : 'Esconder'; v.focus(); };
    var lb = b.querySelector('#fcs-lb'); if (lb) lb.onchange = function () { lembrar = lb.checked; };
    (op.mais || []).forEach(function (m) {
      var x = el(m[2] ? m[0] : '<button type="button" class="fcs-lk">' + esc(m[0]) + '</button>');
      if (!m[2]) x.onclick = m[1]; else m[1](x);
      b.querySelector('.fcs-mais').appendChild(x);
    });
    b.querySelector('form').onsubmit = async function (e) {
      e.preventDefault(); msg.textContent = '';
      if (!window.crypto || !crypto.subtle) { msg.textContent = 'Abra no Chrome, Edge ou Firefox atualizado.'; return; }
      ok.disabled = true; var t0 = ok.textContent; ok.textContent = 'Conferindo…';
      try { var r = await op.enviar(v.value); if (r) { msg.textContent = r; v.select(); } }
      catch (x) { msg.textContent = 'Algo deu errado. Tente de novo.'; if (window.console) console.warn(x); }
      ok.disabled = false; ok.textContent = t0;
    };
    setTimeout(function () { try { v.focus(); } catch (e) { } }, 50);
  }
  function telaCodigo(codigo, depois) {
    var b = caixa();
    var corpo = 'Código de recuperação dos Serviços FCosta (' + PAGINAS + '): ' + codigo + '\n\nServe se eu esquecer a senha. Não compartilhe.';
    b.innerHTML = '<div class="fcs-c"><h2>Guarde este código</h2><p>Se um dia esquecer a senha, é ele que abre tudo (' + PAGINAS + ').</p>' +
      '<div class="fcs-cod">' + esc(codigo) + '</div>' +
      '<div class="fcs-row"><a id="fcs-mail" style="text-align:center;text-decoration:none;font-weight:600;border-radius:10px;padding:12px;background:var(--fcs,#0f6b4f);color:#fff" href="mailto:' + EMAIL + '?subject=' + encodeURIComponent('Serviços FCosta - código de recuperação') + '&body=' + encodeURIComponent(corpo) + '">Mandar para meu e-mail</a>' +
      '<button type="button" class="fcs-alt" id="fcs-cop">Copiar</button></div>' +
      '<p><small>Vai para ' + EMAIL + '. Anote também num papel.</small></p>' +
      '<button class="fcs-ok" id="fcs-seg">Já guardei, continuar</button></div>';
    b.querySelector('#fcs-cop').onclick = function () { copiar(codigo); this.textContent = 'Copiado ✓'; };
    b.querySelector('#fcs-seg').onclick = depois;
  }
  function copiar(t) {
    var velho = function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } a.remove(); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).catch(velho); else velho();
  }
  /* janelinha que pede senha (para cópia de outro aparelho). Resolve com o texto ou null. */
  function pedirSenha(tit, txt) {
    return new Promise(function (ok) {
      if (!document.getElementById('fcs-css')) { var s = document.createElement('style'); s.id = 'fcs-css'; s.textContent = css; document.head.appendChild(s); }
      var d = el('<dialog id="fcs-dlg"><form method="dialog" id="fcs"><h2>' + esc(tit) + '</h2><p>' + txt + '</p><div class="fcs-in"><input type="password" autocomplete="off"></div><div class="fcs-row"><button value="ok">Abrir</button><button value="" class="fcs-alt" formnovalidate>Cancelar</button></div></form></dialog>');
      document.body.appendChild(d);
      d.addEventListener('close', function () { var v = d.querySelector('input').value; d.remove(); ok(d.returnValue === 'ok' ? v : null); });
      d.showModal();
    });
  }

  /* ---------- fluxos ---------- */
  async function abrirPagina() {
    var w = await cfg.lerEmbrulho(), h = cab();
    if (w && w.id === h.id) { try { P = await desembrulhar(w); return entrar(); } catch (e) { } }
    if (await cfg.antigo()) {
      var semSenha = cfg.migrarSemSenha && await cfg.migrarSemSenha();
      if (semSenha) { P = semSenha; await gravarP(); return entrar(); }
      return telaJuntar();
    }
    if (w) return telaPerdida();
    P = sorte(32); await gravarP(); return entrar();
  }
  async function entrar() {
    await guardarLembrar();
    var b = document.getElementById('fcs'); if (b) { b.hidden = true; b.innerHTML = ''; }
    document.querySelector('main').hidden = false;
    await cfg.aoAbrir(P);
  }
  function telaEntrar() {
    tela({
      tit: 'Serviços FCosta', rot: 'Senha', botao: 'Entrar', lembrar: true,
      txt: 'Digite sua senha. É a mesma para ' + PAGINAS + '.',
      mais: [['Esqueci a senha', telaEsqueci]],
      enviar: async function (s) {
        try { kM = await chaveDe(await abrirCom(s, cab().s)); } catch (e) { return 'Senha incorreta.'; }
        return abrirPagina();
      }
    });
  }
  function telaEsqueci() {
    tela({
      tit: 'Esqueci a senha', tipo: 'codigo', rot: 'Código (ex.: ABCD-EFGH-JKLM)', botao: 'Abrir com o código',
      txt: 'Digite o código de recuperação. Procure no e-mail ' + EMAIL + ' por “Serviços FCosta”.',
      mais: [['Voltar', telaEntrar], ['Perdi a senha e o código', telaZero]],
      enviar: async function (c) {
        var M; try { M = await abrirCom(limpo(c), cab().r); } catch (e) { return 'Código incorreto. Confira letra por letra.'; }
        kM = await chaveDe(M);
        telaNovaSenha(M, 'Crie uma senha nova');
      }
    });
  }
  /* troca só a senha; o código de recuperação continua o mesmo */
  function telaNovaSenha(M, tit) {
    tela({
      tit: tit, rot: 'Senha nova', botao: 'Salvar senha', lembrar: true, ver: true,
      txt: 'Pode ser só números, com pelo menos 4 (fácil de lembrar). Vale para ' + PAGINAS + '.',
      enviar: async function (s) {
        if (s.length < 4) return 'Use pelo menos 4 números ou letras.';
        var h = cab(); h.s = await trancarCom(s, M); localStorage.setItem(LS_CAB, JSON.stringify(h));
        return abrirPagina();
      }
    });
  }
  function telaCriar() {
    var temAntigo = cfg._antigo;
    tela({
      tit: temAntigo ? 'Uma senha só para tudo' : 'Crie sua senha',
      txt: temAntigo
        ? 'Agora ' + PAGINAS + ' usam <b>uma senha só</b>. Digite a senha que você já usava aqui no ' + esc(cfg.nome) + '. Ela passa a valer para os três.'
        : 'Uma senha só para ' + PAGINAS + '. Pode ser só números, com pelo menos 4 (fácil de lembrar).',
      rot: temAntigo ? 'Senha que você usava no ' + cfg.nome : 'Senha nova', botao: 'Continuar', lembrar: true, ver: !temAntigo,
      mais: temAntigo ? [['Esqueci a senha antiga', function () { telaCodigoAntigo(true); }]] : fresco(),
      enviar: async function (s) {
        if (temAntigo) {
          try { P = await cfg.migrar(s, 'senha'); } catch (e) { return 'Senha incorreta.'; }
          if (s.length < 4) { var p0 = P; return telaNovaCriar(p0, 'Sua senha antiga é curta. Crie uma nova com pelo menos 4 números ou letras.'); }
        } else if (s.length < 4) return 'Use pelo menos 4 números ou letras.';
        else P = sorte(32);
        var codigo = await criarCabecalho(s);
        await gravarP();
        telaCodigo(codigo, entrar);
      }
    });
  }
  function telaNovaCriar(p, txt) {
    tela({
      tit: 'Crie a senha única', txt: txt, rot: 'Senha nova', botao: 'Continuar', lembrar: true, ver: true,
      enviar: async function (s) {
        if (s.length < 4) return 'Use pelo menos 4 números ou letras.';
        P = p; var codigo = await criarCabecalho(s);
        await gravarP();
        telaCodigo(codigo, entrar);
      }
    });
  }
  /* página com dados antigos e o cadeado único já existe */
  function telaJuntar() {
    tela({
      tit: 'Juntar o ' + cfg.nome + ' (só desta vez)',
      txt: 'Os dados do ' + esc(cfg.nome) + ' ainda estão com a <b>senha antiga</b> dele. Digite essa senha antiga uma última vez. Depois disso, só a senha única.',
      rot: 'Senha antiga do ' + cfg.nome, botao: 'Juntar',
      mais: [['Esqueci a senha antiga', function () { telaCodigoAntigo(false); }], ['Não tenho nada importante aqui: começar vazio', apagarPagina]],
      enviar: async function (s) {
        try { P = await cfg.migrar(s, 'senha'); } catch (e) { return 'Senha antiga incorreta.'; }
        await gravarP(); return entrar();
      }
    });
  }
  function telaCodigoAntigo(criar) {
    tela({
      tit: 'Código antigo do ' + cfg.nome, tipo: 'codigo', rot: 'Código de recuperação antigo', botao: 'Abrir com o código',
      txt: 'Digite o código de recuperação antigo do ' + esc(cfg.nome) + ' (o do e-mail “Central Fcosta”).',
      mais: [['Voltar', criar ? telaCriar : telaJuntar]],
      enviar: async function (c) {
        var p; try { p = await cfg.migrar(c, 'codigo'); } catch (e) { return 'Código incorreto.'; }
        if (criar) return telaNovaCriar(p, 'Pronto, abriu. Agora crie a senha única para ' + PAGINAS + '.');
        P = p; await gravarP(); return entrar();
      }
    });
  }
  function telaPerdida() {
    var b = caixa();
    b.innerHTML = '<div class="fcs-c"><h2>Dados de outra senha</h2><p>Os dados do ' + esc(cfg.nome) + ' neste aparelho foram trancados com uma senha que não existe mais. Se você tem uma cópia de segurança, restaure dentro da página.</p><button class="fcs-ok">Começar o ' + esc(cfg.nome) + ' vazio</button></div>';
    b.querySelector('button').onclick = apagarPagina;
  }
  async function apagarPagina() {
    if (!confirm('Apagar os dados antigos do ' + cfg.nome + ' neste aparelho e começar vazio?')) return;
    await cfg.zerar(); P = sorte(32); await gravarP(); entrar();
  }
  function telaZero() {
    var b = caixa();
    b.innerHTML = '<div class="fcs-c"><h2>Começar do zero</h2><p>Sem a senha e sem o código não dá para abrir os dados. Começar do zero <b>apaga ' + PAGINAS + '</b> deste aparelho.</p><p>Se tem uma cópia de segurança, depois é só restaurar.</p>' +
      '<label class="fcs-ck"><input type="checkbox" id="fcs-cz"> Entendi, quero apagar tudo</label><button class="fcs-ok" id="fcs-z" disabled>Apagar e começar do zero</button><div class="fcs-mais"><button type="button" class="fcs-lk" id="fcs-v">Voltar</button></div></div>';
    b.querySelector('#fcs-cz').onchange = function () { b.querySelector('#fcs-z').disabled = !this.checked; };
    b.querySelector('#fcs-v').onclick = telaEsqueci;
    b.querySelector('#fcs-z').onclick = async function () {
      try { await idb('del'); } catch (e) { }
      localStorage.removeItem(LS_CAB); localStorage.removeItem('fcostaCofre');
      ['fcostaInss', 'fcostaReceita', 'fcostaLembrar'].forEach(function (n) { try { indexedDB.deleteDatabase(n); } catch (e) { } });
      setTimeout(function () { location.reload(); }, 300);
    };
  }
  /* aparelho novo: deixa restaurar a cópia antes de criar senha */
  function fresco() {
    if (!cfg.restaurar) return [];
    return [['<label style="display:block;font-size:.95rem">Tem uma cópia de segurança? Restaure aqui:<input type="file" accept=".json" style="display:block;margin-top:6px"></label>', function (x) {
      x.querySelector('input').onchange = function (e) { var f = e.target.files[0]; if (f) f.text().then(cfg.restaurar).catch(function () { alert('Arquivo inválido para esta página'); }); };
    }, 1]];
  }

  window.FCS = {
    iniciar: async function (c) {
      cfg = c;
      try {
        var h = cab();
        if (!h) {
          cfg._antigo = await cfg.antigo();
          var ja = cfg._antigo && cfg.migrarSemSenha && await cfg.migrarSemSenha();
          if (ja) return telaNovaCriar(ja, 'Agora ' + PAGINAS + ' usam <b>uma senha só</b>. Crie essa senha (pode ser a mesma que você já usa).');
          return telaCriar();
        }
        var lb = null; try { lb = await idb('get'); } catch (e) { }
        if (lb && lb.id === h.id && lb.k) { kM = lb.k; lembrar = true; return abrirPagina(); }
        lembrar = true; telaEntrar();
      } catch (e) {
        var b = caixa(); b.innerHTML = '<div class="fcs-c"><h2>Não abriu</h2><p>Este navegador bloqueou o armazenamento. Use Chrome, Edge ou Firefox, fora da janela anônima.</p></div>';
      }
    },
    /* para as páginas */
    embrulhar: embrulhar,
    cabecalho: cab,
    adotarCabecalho: function (h) { localStorage.setItem(LS_CAB, JSON.stringify(h)); },
    /* cópia que veio de outro aparelho (outra senha): pede a senha ou o código daquela cópia e devolve P */
    abrirOutraCopia: async function (h, w) {
      for (;;) {
        var s = await pedirSenha('Senha da cópia', 'Esta cópia foi feita com outra senha. Digite a senha (ou o código de recuperação) de quando ela foi feita.');
        if (s === null) return null;
        var M = null;
        try { M = await abrirCom(s, h.s); } catch (e) { try { M = await abrirCom(limpo(s), h.r); } catch (e2) { } }
        if (M) return abrirT(await chaveDe(M), w);
        alert('Senha ou código incorreto.');
      }
    },
    pedirSenha: pedirSenha,
    travar: async function () { try { await idb('del'); } catch (e) { } location.reload(); },
    trocarSenha: async function () {
      var s = await pedirSenha('Trocar senha', 'Primeiro, digite a senha de agora.');
      if (s === null) return;
      var M; try { M = await abrirCom(s, cab().s); } catch (e) { return alert('Senha incorreta.'); }
      var n = await pedirSenha('Senha nova', 'Digite a senha nova (pelo menos 4 números ou letras). Vale para ' + PAGINAS + '. O código de recuperação continua o mesmo.');
      if (n === null) return;
      if (n.length < 4) return alert('Use pelo menos 4 números ou letras.');
      var h = cab(); h.s = await trancarCom(n, M); localStorage.setItem(LS_CAB, JSON.stringify(h));
      alert('Senha trocada para ' + PAGINAS + '.');
    },
    novoCodigo: async function () {
      var s = await pedirSenha('Código novo', 'Digite sua senha para gerar um código de recuperação novo. O antigo deixa de valer.');
      if (s === null) return;
      var M; try { M = await abrirCom(s, cab().s); } catch (e) { return alert('Senha incorreta.'); }
      var codigo = codigoNovo(), h = cab(); h.r = await trancarCom(limpo(codigo), M); localStorage.setItem(LS_CAB, JSON.stringify(h));
      var main = document.querySelector('main'); telaCodigo(codigo, function () { document.getElementById('fcs').hidden = true; main.hidden = false; });
    },
    /* usados pelas páginas na migração */
    desembrulhar: function (w) { var h = cab(); if (!kM || !h || !w || w.id !== h.id) return Promise.reject(new Error('outra senha')); return desembrulhar(w); },
    abrirCom: abrirCom, limpo: limpo, b64: b64, bin: bin, sorte: sorte
  };
})();
