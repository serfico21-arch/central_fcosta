/* FCOSTA — NUVEM: guarda os dados das páginas (localStorage) no Firebase do Sérgio
   e traz de volta em qualquer aparelho (PC e celular).
   Uso: <script src="nuvem-sync.js"></script> logo no começo do <head> (sem defer, para pegar todas as gravações)
   - Precisa entrar UMA vez por aparelho (e-mail e senha do Firebase fcosta2026).
   - Nada é apagado na primeira vez: o que já está no aparelho sobe para a nuvem.
   - Cada dado tem um "horário"; vale sempre o mais novo.
   - Local na nuvem: central_sync/<uid>/k/<chave> = {v: valor (texto) ou null se apagado, t: horário} */
(function () {
  'use strict';
  if (window.__fcNuvem) return;
  window.__fcNuvem = true;

  var CFG = {
    apiKey: 'AIzaSyBo3zQ-yUNJ2Zk9d6jkEpslF-bsrFcRu8I',
    authDomain: 'fcosta2026-847c3.firebaseapp.com',
    databaseURL: 'https://fcosta2026-847c3-default-rtdb.firebaseio.com',
    projectId: 'fcosta2026-847c3',
    storageBucket: 'fcosta2026-847c3.firebasestorage.app',
    messagingSenderId: '131225040087',
    appId: '1:131225040087:web:d468aad3d80bd26aaa2c92'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/9.23.0/';
  var META = '_fc_nuvem_t';            // horários de cada chave neste aparelho
  // chaves que são só deste aparelho (não sobem)
  // e dados de outro site no mesmo navegador (fc_oracao, fc_visitas, esboco_, bib_v, mm): têm nuvem própria
  var SO_AQUI = /^(fc_oracao|fc_visitas|esboco_|bib_v|_?mm[-_]|_fc_nuvem|_fc_onde|_fc_nuvem_chave|firebase:|painel_versao_arquivo|painel_faixa_init|controle-v|_fc_copia|painel_vista$|painel_recentes$|painel_aba_|painel_ct_aba$|painel_botoes_som_b64$|central_luzes$)/;
  /* (02/01/2027, v290) a aba aberta, a tecla acesa e os recentes são de CADA aparelho. Antes subiam para a nuvem, e cada toque
     no PC fazia a Central do celular recarregar inteira (e o contrário). Os seus dados continuam indo e voltando igual.
     SEM_RECARGA: sobe e desce igual, mas não precisa recarregar a tela. */
  var SEM_RECARGA = /^(lgpd_registro|painel_checagem$|painel_ultimo_backup$)/;

  var LS = window.localStorage;
  if (!LS) return;
  var setOrig = Storage.prototype.setItem;
  var remOrig = Storage.prototype.removeItem;
  var clrOrig = Storage.prototype.clear;
  var getOrig = Storage.prototype.getItem;
  function lerLS(k) { return getOrig.call(LS, k); }

  /* (10/12/2026, v73) ONDE ESTÁ CADA DADO: anota qual página usa cada chave (_fc_onde, só deste aparelho).
     A busca da Central usa isso para dizer "está em Recibos" e abrir lá. Só anota, não muda nada. */
  var PAG = (function () {
    var p = location.pathname.replace(/^.*?\/central_fcosta\//i, '').replace(/^\/+/, '');
    if (!p || /\/$/.test(p)) p += 'index.html';
    return decodeURIComponent(p);
  })();
  var ondeMem = null, ondeTimer = null;
  function anotar(k, escrita) {
    if (!k || /^(_fc_|firebase:)/.test(k) || /(^|\/)(index|copias)\.html$/.test(PAG)) return;
    try {
      if (!ondeMem) { ondeMem = JSON.parse(lerLS('_fc_onde') || '{}'); if (!ondeMem || typeof ondeMem !== 'object') ondeMem = {}; }
      if (ondeMem[k] === PAG || (ondeMem[k] && !escrita)) return; // quem grava manda; quem só lê não troca
      ondeMem[k] = PAG;
      clearTimeout(ondeTimer);
      ondeTimer = setTimeout(function () { try { setOrig.call(LS, '_fc_onde', JSON.stringify(ondeMem)); } catch (e) {} }, 800);
    } catch (e) {}
  }
  /* (v74) também anota qual página abre cada banco IndexedDB ("idb:nome") */
  try {
    if (window.indexedDB && !/(^|\/)(index|copias)\.html$/.test(PAG)) {
      var idbOpen = indexedDB.open.bind(indexedDB);
      indexedDB.open = function (n) { anotar('idb:' + String(n), true); return idbOpen.apply(null, arguments); };
    }
  } catch (e) {}
  Storage.prototype.getItem = function (k) {
    if (this === LS) anotar(String(k), false);
    return getOrig.call(this, k);
  };

  function lerMeta() { try { return JSON.parse(lerLS(META)) || {}; } catch (e) { return {}; } }
  function gravarMeta(m) { try { setOrig.call(LS, META, JSON.stringify(m)); } catch (e) {} }
  function agora() { return Date.now(); }
  function cod(k) { return encodeURIComponent(k).replace(/\./g, '%2E'); }
  function dec(k) { try { return decodeURIComponent(k); } catch (e) { return k; } }

  var db = null, uid = null, fila = {}, timer = null, aplicando = false, precisaSenha = false;

  // marca toda mudança feita pelas páginas
  function marcar(k, v) {
    if (aplicando || !k || SO_AQUI.test(k)) return;
    var m = lerMeta(); m[k] = agora(); gravarMeta(m);
    fila[k] = { v: v, t: m[k] };
    agendar();
  }
  /* (15/12/2026, v140) AVISO QUANDO NÃO SALVA: se o navegador recusar a gravação
     (memória cheia), mostra uma faixa vermelha. Antes o erro sumia calado. */
  var avisoT = 0;
  function avisoNaoSalvou(k) {
    try {
      if (Date.now() - avisoT < 15000) return; avisoT = Date.now();
      var mostrar = function () {
        var d = document.getElementById('fc-nao-salvou');
        if (!d) {
          d = document.createElement('div'); d.id = 'fc-nao-salvou'; d.setAttribute('role', 'alert');
          d.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:2147483647;background:#b00020;color:#fff;font:600 18px/1.4 system-ui,Arial,sans-serif;padding:14px 16px;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.35)';
          document.body.appendChild(d);
        }
        d.innerHTML = '⚠️ <b>Não consegui salvar!</b> A memória deste navegador está cheia. O que você digitou agora pode se perder. ' +
          'Abra a Central › Início › 🛟 Desfazer e cópias e baixe uma cópia, ou chame o Claude. ' +
          '<button type="button" style="margin-left:8px;font:inherit;padding:4px 12px;border-radius:8px;border:0;cursor:pointer">Entendi</button>';
        d.querySelector('button').onclick = function () { d.remove(); };
      };
      if (document.body) mostrar(); else document.addEventListener('DOMContentLoaded', mostrar);
      if (window.console) console.warn('[FCosta] não salvou a chave', k);
    } catch (e) {}
  }
  window.__fcAvisoNaoSalvou = avisoNaoSalvou;
  Storage.prototype.setItem = function (k, v) {
    try { setOrig.call(this, k, v); }
    catch (e) { if (this === LS) avisoNaoSalvou(String(k)); throw e; }
    if (this === LS) { marcar(String(k), String(v)); anotar(String(k), true); }
  };
  Storage.prototype.removeItem = function (k) {
    var tinha = getOrig.call(this, k) !== null;
    remOrig.call(this, k);
    if (this === LS && tinha) marcar(String(k), null);
  };
  Storage.prototype.clear = function () {
    if (this === LS) { // nunca limpar a nuvem por causa de um clear(): só limpa o aparelho
      var meta = lerLS(META), ch = lerLS('_fc_nuvem_chave');
      clrOrig.call(this);
      if (meta) setOrig.call(LS, META, meta);
      if (ch) setOrig.call(LS, '_fc_nuvem_chave', ch);
      return;
    }
    clrOrig.call(this);
  };

  // ---- cadeado: os dados vão TRANCADOS (AES-GCM) com chave feita da sua senha.
  // Mesmo que alguém leia o banco, só vê letras embaralhadas.
  var CHAVE = '_fc_nuvem_chave', chave = null;
  var TE = new TextEncoder(), TD = new TextDecoder();
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function ub64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function importar(raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  function derivar(senha, sal) {
    return crypto.subtle.importKey('raw', TE.encode(senha), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: TE.encode('fcosta-nuvem:' + sal), iterations: 200000, hash: 'SHA-256' }, k, 256);
    }).then(function (bits) {
      var u = new Uint8Array(bits);
      try { setOrig.call(LS, CHAVE, b64(u)); } catch (e) {}
      return importar(u);
    });
  }
  // aparelho que JÁ estava ligado na nuvem antes da v102: não é "primeira vez"
  try { if (lerLS(CHAVE) && !lerLS('_fc_nuvem_ja')) setOrig.call(LS, '_fc_nuvem_ja', 'antes'); } catch (e) {}
  function carregarChave() { var s = lerLS(CHAVE); return s ? importar(ub64(s)) : Promise.resolve(null); }
  function cifrar(txt) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, chave, TE.encode(txt)).then(function (c) { return b64(iv) + '.' + b64(new Uint8Array(c)); });
  }
  function decifrar(s) {
    var p = String(s).split('.');
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(p[0]) }, chave, ub64(p[1])).then(function (b) { return TD.decode(b); });
  }
  // registro na nuvem: {e: texto trancado, t: horário}  ou  {t} = apagado
  function registro(v, t) {
    if (v === null || v === undefined) return Promise.resolve({ t: t });
    return cifrar(v).then(function (e) { return { e: e, t: t }; });
  }
  // (v103) se a senha não abre os dados da nuvem, NÃO sobe nada (não tranca por cima com outra senha)
  function pronto() { return !!(db && uid && chave && !precisaSenha); }

  function agendar() {
    if (!pronto()) return;
    clearTimeout(timer);
    timer = setTimeout(enviar, 1500);
  }
  function subir(itens) { // itens: {chave: {v,t}}
    var ks = Object.keys(itens);
    if (!ks.length || !pronto()) return Promise.resolve(false);
    status('Salvando…');
    return Promise.all(ks.map(function (k) { return registro(itens[k].v, itens[k].t); })).then(function (rs) {
      var up = {};
      ks.forEach(function (k, i) { up['k/' + cod(k)] = rs[i]; });
      up['ultimo'] = { t: agora(), aparelho: nomeAparelho() };
      return db.ref('central_sync/' + uid).update(up);
    }).then(function () { status('☁️ Salvo na nuvem'); return true; });
  }
  function enviar() {
    if (!pronto()) return;
    var copia = fila; fila = {};
    subir(copia).catch(function (e) {
      for (var k in copia) if (!fila[k]) fila[k] = copia[k];
      status('⚠️ Sem nuvem agora (fica salvo no aparelho)');
      console.warn('[nuvem]', e && e.message);
    });
  }
  function nomeAparelho() { return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'celular' : 'computador'; }

  // junta nuvem + aparelho; vale o mais novo. Devolve Promise(true se mudou algo aqui)
  var corrente = Promise.resolve(), avisouSenha = false;
  function juntar(nuvem) {
    corrente = corrente.then(function () { return juntarAgora(nuvem || {}); }, function () { return juntarAgora(nuvem || {}); });
    return corrente;
  }
  function juntarAgora(nuvem) {
    /* (11/12/2026, v102) PRIMEIRA VEZ neste navegador: a NUVEM manda. Antes, um navegador novo
       (quase vazio) podia ter um dado "mais novo" e escrever por cima do que estava guardado na nuvem.
       Agora: tira uma foto do que tem aqui (Desfazer e cópias) e traz tudo da nuvem por cima. */
    // (v104) vale por CONTA: trocou de e-mail na nuvem = primeira vez de novo (a nuvem dessa conta manda)
    var ja = lerLS('_fc_nuvem_ja'), primeiraVez = !(ja === 'antes' || ja === uid);
    if (primeiraVez) { try { window.__fcCopias && window.__fcCopias.foto('antes de entrar na nuvem'); } catch (e) {} }
    var m = lerMeta(), cks = Object.keys(nuvem).filter(function (ck) {
      var k = dec(ck), r = nuvem[ck] || {};
      if (SO_AQUI.test(k)) return false;
      if (primeiraVez && r.e) return true;
      return (r.t || 0) > (m[k] || 0);
    });
    return Promise.all(cks.map(function (ck) {
      var r = nuvem[ck] || {};
      if (!r.e) return Promise.resolve({ apagado: true });
      return decifrar(r.e).then(function (v) { return { v: v }; }, function () { return { erro: true }; });
    })).then(function (vals) {
      var mudou = false, erros = 0;
      m = lerMeta();
      aplicando = true;
      try {
        cks.forEach(function (ck, i) {
          var k = dec(ck), r = nuvem[ck] || {}, x = vals[i];
          if (x.erro) { erros++; return; } // não consegui abrir: não mexe em nada
          var atual = lerLS(k);
          if (x.apagado) { if (atual !== null) { remOrig.call(LS, k); if (!SEM_RECARGA.test(k)) mudou = true; } }
          else if (atual !== x.v) { try { setOrig.call(LS, k, x.v); if (!SEM_RECARGA.test(k)) mudou = true; } catch (e) {} }
          m[k] = r.t;
        });
      } finally { aplicando = false; }
      // o que só existe aqui (ou é mais novo aqui) sobe — inclusive dados antigos sem horário
      var sobe = {};
      for (var i = 0; i < LS.length; i++) {
        var kk = LS.key(i);
        if (!kk || SO_AQUI.test(kk)) continue;
        var rn = nuvem[cod(kk)];
        if (rn && rn.e && cks.indexOf(cod(kk)) >= 0) continue; // acabou de vir da nuvem (ou não abriu)
        var tAqui = m[kk] || 1; // dado antigo sem horário: sobe, mas perde para qualquer edição datada
        if (!rn || tAqui > (rn.t || 0)) { m[kk] = tAqui; sobe[kk] = { v: lerLS(kk), t: tAqui }; }
      }
      gravarMeta(m);
      if (!erros && uid && ja !== uid) { try { setOrig.call(LS, '_fc_nuvem_ja', uid); } catch (e) {} }
      if (erros && !avisouSenha) { avisouSenha = true; status('⚠️ Senha mudou? Toque para entrar de novo'); precisaSenha = true; }
      subir(sobe).then(function (ok) { if (!ok && !erros) status('☁️ Tudo em dia'); })
        .catch(function (e) { status('⚠️ Sem nuvem agora'); console.warn('[nuvem]', e && e.message); });
      return mudou;
    });
  }

  var recT = null;
  function recarregarSePuder() {
    var a = document.activeElement;
    var digitando = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) || (a && a.isContentEditable);
    if (digitando || document.querySelector('dialog[open]')) {
      status('🔄 Dados novos chegaram — toque aqui para ver', true);
      return;
    }
    location.reload();
  }

  // ---- botão pequeno de status / entrar ----
  var bolha = null, recarregarAoTocar = false;
  function status(txt, recarregar) {
    recarregarAoTocar = !!recarregar;
    if (!bolha) return;
    bolha.textContent = txt; bolha.title = txt;
    bolha.style.display = '';
    /* no celular e nas páginas soltas: recado de "está tudo bem" some sozinho; aviso ⚠️ e o que pede toque ficam */
    clearTimeout(status.t);
    if (/^☁️ (Salvo|Tudo)/.test(txt) && getComputedStyle(bolha).position === 'fixed') status.t = setTimeout(function () { bolha.style.display = 'none'; }, 4000);
  }
  function criarBolha() {
    if (window.self !== window.top) return; // dentro de iframe não mostra
    var st = document.createElement('style');
    st.textContent =
      '#fc-nuvem{position:fixed;right:10px;bottom:10px;z-index:2147483000;background:#047857;color:#fff;border:0;border-radius:999px;' +
      'padding:8px 14px;font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer;opacity:.92}' +
      '#fc-nuvem-box{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '#fc-nuvem-box form{background:#fff;color:#17332b;border-radius:16px;padding:20px;width:100%;max-width:380px;font:17px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
      '#fc-nuvem-box h3{margin:0 0 6px;font-size:21px}#fc-nuvem-box p{margin:0 0 12px;font-size:15px}' +
      '#fc-nuvem-box input{display:block;width:100%;box-sizing:border-box;font-size:18px;padding:12px;margin:0 0 10px;border:1px solid #9ca3af;border-radius:10px}' +
      '#fc-nuvem-box button{display:block!important;position:static!important;float:none!important;inset:auto!important;transform:none!important;box-sizing:border-box!important;width:100%!important;font-size:18px!important;font-weight:700!important;padding:12px 16px!important;border-radius:10px!important;border:0!important;cursor:pointer;margin:8px 0 0!important}' +
      '#fc-nuvem-box .fcn-ok{background:#047857!important;color:#fff!important}#fc-nuvem-box .fcn-b{background:#e5e7eb!important;color:#111!important}' +
      '#fc-nuvem-box .fcn-erro{color:#b91c1c;font-weight:700;min-height:1.2em}@media print{#fc-nuvem{display:none!important}}';
    document.head.appendChild(st);
    bolha = document.createElement('button');
    bolha.type = 'button'; bolha.id = 'fc-nuvem';
    bolha.textContent = '☁️ …';
    bolha.onclick = function () {
      if (recarregarAoTocar) { location.reload(); return; }
      if (!uid || !chave || precisaSenha) abrirLogin(); else menuSair();
    };
    if (window.fcCantos) window.fcCantos(bolha); else document.body.appendChild(bolha); /* (v228) na Central fica na barra de cima */
  }
  function menuSair() {
    if (confirm('Seus dados estão salvos na nuvem e aparecem no PC e no celular.\n\nQuer SAIR da nuvem neste aparelho?\n(Os dados continuam aqui e na nuvem.)')) {
      try { remOrig.call(LS, '_fc_nuvem_chave'); } catch (e) {}
      chave = null;
      firebase.auth().signOut();
    }
  }
  function abrirLogin() {
    if (document.getElementById('fc-nuvem-box')) return;
    var box = document.createElement('div');
    box.id = 'fc-nuvem-box';
    box.innerHTML = '<form><h3>☁️ Guardar na nuvem</h3>' +
      '<p>Digite seu e-mail e senha. Só precisa fazer isso uma vez em cada aparelho.</p>' +
      '<input type="email" name="e" placeholder="E-mail" autocomplete="username" required>' +
      '<input type="password" name="s" placeholder="Senha (mínimo 6 letras ou números)" autocomplete="current-password" required>' +
      '<div class="fcn-erro"></div><button class="fcn-ok" type="submit">Entrar</button>' +
      '<button class="fcn-b fcn-novo" type="button">Criar acesso novo</button>' +
      '<button class="fcn-b fcn-esq" type="button">Esqueci a senha</button>' +
      '<button class="fcn-b fcn-sair" type="button">Agora não</button></form>';
    document.body.appendChild(box);
    var f = box.querySelector('form'), er = box.querySelector('.fcn-erro');
    function msg(t, ok) { er.style.color = ok ? '#047857' : ''; er.textContent = t; }
    function entrou(cred, senha) {
      msg('Preparando o cadeado…', true);
      return derivar(senha, cred.user.uid).then(function (k) {
        chave = k; precisaSenha = false; avisouSenha = false; box.remove();
        ligar(cred.user.uid);
      });
    }
    box.querySelector('.fcn-sair').onclick = function () { box.remove(); };
    box.querySelector('.fcn-esq').onclick = function () {
      var em = f.e.value.trim();
      if (!em) { msg('Digite o seu e-mail primeiro.'); f.e.focus(); return; }
      msg('Enviando…', true);
      firebase.auth().sendPasswordResetEmail(em).then(function () {
        msg('Se este e-mail tiver acesso, chegou um link para criar senha nova. Veja também o Spam.', true);
      }).catch(function (e) {
        msg((e && /user-not-found/.test(e.code)) ? 'Este e-mail não tem acesso. Toque em "Criar acesso novo".' : 'Não consegui enviar agora. Confira o e-mail e tente de novo.');
      });
    };
    box.querySelector('.fcn-novo').onclick = function () {
      var em = f.e.value.trim(), senha = f.s.value;
      if (!em || senha.length < 6) { msg('Digite o e-mail e uma senha com pelo menos 6 letras ou números.'); return; }
      msg('Criando…', true);
      firebase.auth().createUserWithEmailAndPassword(em, senha).then(function (cred) { return entrou(cred, senha); })
        .catch(function (e) {
          var c = (e && e.code) || '';
          if (/email-already-in-use/.test(c)) msg('Este e-mail JÁ tem acesso. A senha é que está errada: toque em "Esqueci a senha".');
          else if (/weak-password/.test(c)) msg('Senha fraca. Use pelo menos 6 letras ou números.');
          else if (/invalid-email/.test(c)) msg('E-mail escrito errado. Confira.');
          else msg('Não consegui criar agora (' + c + ').');
        });
    };
    f.onsubmit = function (ev) {
      ev.preventDefault(); msg('Entrando…', true);
      var senha = f.s.value;
      firebase.auth().signInWithEmailAndPassword(f.e.value.trim(), senha).then(function (cred) { return entrou(cred, senha); })
        .catch(function (e) {
          var c = (e && e.code) || '';
          if (/too-many-requests/.test(c)) msg('Muitas tentativas. Espere uns minutos e tente de novo.');
          else if (/network/.test(c)) msg('Sem internet agora. Tente de novo.');
          else msg('E-mail ou senha não conferem. Digite a senha à mão (sem o preenchimento automático) ou toque em "Esqueci a senha".');
        });
    };
    setTimeout(function () { f.e.focus(); }, 50);
  }

  function carregar(src) {
    return new Promise(function (ok, erro) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro;
      document.head.appendChild(s);
    });
  }

  var ref = null, primeira = true, ligadoUid = null;
  function desligar() { if (ref) { ref.off(); ref = null; } ligadoUid = null; }
  function ligar(u) {
    if (ligadoUid === u && ref) return;
    desligar();
    uid = u; ligadoUid = u;
    status('☁️ Conectando…');
    ref = db.ref('central_sync/' + uid + '/k');
    var r0 = ref;
    /* (26/12/2026, v244) deixa UMA escuta aberta desde o começo. Sem ela, o Firebase baixava TODOS os dados
       duas vezes em cada página aberta (uma no once e outra nas escutas ao vivo lá embaixo). */
    ref.on('value', function () {}, function () {});
    ref.once('value').then(function (snap) { return juntar(snap.val()); }).then(function (mudou) {
      if (r0 !== ref) return;
      if (mudou && primeira && !sessionStorage.getItem('_fc_nuvem_rl')) {
        try { sessionStorage.setItem('_fc_nuvem_rl', '1'); } catch (e) {}
        primeira = false;
        recarregarSePuder();
      }
      primeira = false;
      enviar();
      // mudanças vindas do outro aparelho, ao vivo
      function chegou(s) {
        var k = dec(s.key), r = s.val() || {};
        if ((lerMeta()[k] || 0) >= (r.t || 0)) return;
        var o = {}; o[s.key] = r;
        juntar(o).then(function (mudou) { if (mudou) { clearTimeout(recT); recT = setTimeout(recarregarSePuder, 700); } }); // vários dados juntos = 1 recarga só
      }
      ref.on('child_changed', chegou);
      ref.on('child_added', chegou);
    }).catch(function (e) {
      status('⚠️ Nuvem sem permissão');
      console.warn('[nuvem]', e && e.message);
    });
  }

  function iniciar() {
    criarBolha();
    var p = window.firebase && firebase.database ? Promise.resolve() :
      carregar(SDK + 'firebase-app-compat.js')
        .then(function () { return Promise.all([carregar(SDK + 'firebase-auth-compat.js'), carregar(SDK + 'firebase-database-compat.js')]); });
    p.then(function () {
      if (!firebase.apps.length) firebase.initializeApp(CFG);
      var auth = firebase.auth();
      try { auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) {}
      db = firebase.database();
      auth.onAuthStateChanged(function (u) {
        if (!u) { desligar(); uid = null; chave = null; status('☁️ Entrar na nuvem'); return; }
        carregarChave().then(function (k) {
          chave = k;
          if (!chave) { uid = u.uid; status('☁️ Toque e digite a senha'); return; }
          ligar(u.uid);
        });
      });
    }).catch(function () { status('⚠️ Sem internet: dados ficam no aparelho'); });
  }

  window.addEventListener('pagehide', enviar);
  document.addEventListener('visibilitychange', function () { if (document.hidden) enviar(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
  // depois de 10 s a página pode recarregar de novo numa próxima mudança
  setTimeout(function () { try { sessionStorage.removeItem('_fc_nuvem_rl'); } catch (e) {} }, 10000);
  /* (10/12/2026, v73) ABRIR JÁ NO ACHADO: a busca da Central abre a página com ?achar=palavra.
     Aqui a página procura a palavra (sem ligar para acento/maiúscula), marca e rola até ela.
     Uma barrinha embaixo deixa ir para o próximo ▶ / anterior ◀. Não muda nenhum dado. */
  (function () {
    var m = location.search.match(/[?&]achar=([^&#]*)/); if (!m) return;
    function dc(x) { try { return decodeURIComponent(String(x || '').replace(/\+/g, ' ')); } catch (e) { return x; } }
    var q = dc(m[1]).trim(), onde = dc((location.search.match(/[?&]onde=([^&#]*)/) || [])[1] || '');
    if (!q) return;
    function nz(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
    var palavras = nz(q).split(/[^a-z0-9]+/).filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    var alvo = palavras[0]; if (!alvo) return;
    var bar, info, achados = [], pos = -1;
    function montar() {
      bar = document.createElement('div');
      bar.id = 'fc-achar';
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483646;background:#1d3a6e;color:#fff;border-radius:16px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 16px system-ui,sans-serif;max-width:94vw;display:flex;flex-wrap:wrap;align-items:center;gap:8px';
      function b(t, l, f) { var x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.setAttribute('aria-label', l); x.title = l; x.style.cssText = 'border:0;border-radius:10px;background:#fff;color:#1d3a6e;font:800 18px system-ui;min-width:44px;min-height:40px;cursor:pointer'; x.onclick = f; return x; }
      var t = document.createElement('span'); t.textContent = '🔎 “' + q + '”'; bar.appendChild(t);
      info = document.createElement('span'); info.style.cssText = 'font-weight:400;font-size:14px;opacity:.9'; bar.appendChild(info);
      bar.appendChild(b('◀', 'Achado anterior', function () { ir(-1); }));
      bar.appendChild(b('▶', 'Próximo achado', function () { ir(1); }));
      bar.appendChild(b('✕', 'Fechar a procura', function () { limpar(); bar.remove(); }));
      if (onde) { var o = document.createElement('div'); o.style.cssText = 'flex-basis:100%;font-weight:400;font-size:14px;opacity:.9'; o.textContent = 'O que achei: ' + onde; bar.appendChild(o); }
      document.body.appendChild(bar);
    }
    function limpar() { [].forEach.call(document.querySelectorAll('mark.fc-achar'), function (mk) { var p = mk.parentNode; p.replaceChild(document.createTextNode(mk.textContent), mk); p.normalize(); }); }
    function varrer() {
      limpar(); achados = []; pos = -1;
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
        var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION)$/.test(p.nodeName) || p.closest('#fc-achar') || p.isContentEditable) return NodeFilter.FILTER_REJECT;
        return nz(n.nodeValue).indexOf(alvo) > -1 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
      var nos = [], n; while ((n = w.nextNode())) nos.push(n);
      nos.forEach(function (no) {
        var txt = no.nodeValue, mapa = [], norm = '';
        for (var i = 0; i < txt.length; i++) { var c = nz(txt[i]); for (var j = 0; j < c.length; j++) { norm += c[j]; mapa.push(i); } }
        var i0 = norm.indexOf(alvo); if (i0 < 0) return;
        var ini = mapa[i0], fim = mapa[i0 + alvo.length - 1] + 1;
        var r = document.createRange(); r.setStart(no, ini); r.setEnd(no, fim);
        var mk = document.createElement('mark'); mk.className = 'fc-achar'; mk.style.cssText = 'background:#ffe14d;color:#000;border-radius:3px;outline:2px solid #ffb300';
        try { r.surroundContents(mk); achados.push(mk); } catch (e) {}
      });
      [].forEach.call(document.querySelectorAll('input,textarea'), function (el) {
        if (el.type === 'password' || el.type === 'hidden' || el.closest('#fc-achar')) return;
        if (nz(el.value).indexOf(alvo) > -1) achados.push(el);
      });
      achados.sort(function (a, b) { return a.compareDocumentPosition(b) & 2 ? 1 : -1; });
    }
    function visivel(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
    function ir(d) {
      varrer();
      var vis = achados.filter(visivel);
      if (!vis.length) { info.textContent = 'Não aparece na tela agora. Abra a lista ou a aba certa e toque ▶.'; return; }
      pos = window.__fcAcharPos;
      pos = pos == null ? (d > 0 ? 0 : vis.length - 1) : (pos + d + vis.length) % vis.length;
      window.__fcAcharPos = pos;
      var el = vis[pos];
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { try { el.focus({ preventScroll: true }); el.select(); } catch (e) {} }
      else el.style.outline = '3px solid #ff6d00';
      info.textContent = (pos + 1) + ' de ' + vis.length;
    }
    function comecar() { montar(); setTimeout(function () { window.__fcAcharPos = null; ir(1); }, 1200); }
    if (document.readyState === 'complete') comecar(); else window.addEventListener('load', comecar);
  })();
})();
