/* \u26ea Preencher Church \u2014 Central FCosta
   Roda DENTRO do site do Church (church15.churchsoftware.com.br), chamado pelo
   favorito "\u26ea Preencher Church". L\u00ea a lista copiada no Financeiro OBPC da Central
   (\u00e1rea de transfer\u00eancia, come\u00e7a com "CHURCH-OBPC:") e preenche o formul\u00e1rio de
   Lan\u00e7ar Entradas / Lan\u00e7ar Sa\u00eddas. N\u00c3O clica em Incluir: o Pastor confere e clica.
*/
(function () {
  'use strict';
  var TOP = window.top || window;
  if (TOP.__churchPainel) { TOP.__churchPainel.mostrar(); return; }

  var LS = 'church_obpc_fila_v1';
  var D = TOP.document;

  // ---------- frames ----------
  function todosFrames(w, out) {
    out = out || [];
    try { out.push(w); var n = w.frames.length; for (var i = 0; i < n; i++) todosFrames(w.frames[i], out); } catch (e) {}
    return out;
  }
  function acharFrame(tipo) {
    var fs = todosFrames(TOP);
    for (var i = 0; i < fs.length; i++) {
      try {
        var d = fs[i].document, nm = fs[i].name || '';
        if (!d || !d.getElementById('id_sc_field_valor')) continue;
        var ent = !!d.getElementById('id_sc_field_nomecontribuinte') || /frmEntradas/i.test(nm);
        if (tipo === 'entrada' && ent) return fs[i];
        if (tipo === 'saida' && !ent) return fs[i];
      } catch (e) {}
    }
    return null;
  }
  function abrirAba(tipo) {
    var fs = todosFrames(TOP);
    for (var i = 0; i < fs.length; i++) {
      try {
        var f = fs[i][tipo === 'entrada' ? 'nm_gp_aba2' : 'nm_gp_aba4'];
        if (typeof f === 'function') { f.call(fs[i]); return true; }
      } catch (e) {}
    }
    return false;
  }

  // ---------- preencher campos ----------
  function semAcento(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); }
  function disparar(w, el) {
    ['input', 'change', 'blur'].forEach(function (t) { try { el.dispatchEvent(new w.Event(t, { bubbles: true })); } catch (e) {} });
    try { if (w.jQuery) w.jQuery(el).trigger('change'); } catch (e) {}
  }
  function texto(w, nome, valor) {
    if (valor == null || valor === '') return false;
    var el = w.document.getElementById('id_sc_field_' + nome);
    if (!el) return false;
    el.value = valor; disparar(w, el); return true;
  }
  // escolhe op\u00e7\u00e3o do select pelo valor (c\u00f3digo) ou por palavras do texto
  function escolher(w, nome, codigo, palavras) {
    var el = w.document.getElementById('id_sc_field_' + nome);
    if (!el || !el.options) return false;
    var achou = null, i, o;
    if (codigo != null && codigo !== '') {
      for (i = 0; i < el.options.length; i++) if (el.options[i].value === String(codigo)) { achou = el.options[i].value; break; }
    }
    if (achou == null && palavras && palavras.length) {
      for (var p = 0; p < palavras.length && achou == null; p++) {
        var pal = semAcento(palavras[p]);
        for (i = 0; i < el.options.length; i++) {
          o = el.options[i];
          if (o.value && semAcento(o.text).indexOf(pal) > -1) { achou = o.value; break; }
        }
      }
    }
    if (achou == null) return false;
    el.value = achou; disparar(w, el); return true;
  }

  function hojeBR() { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function valorBR(v) { return (Number(v) || 0).toFixed(2).replace('.', ','); }

  // Contas de ENTRADA (c\u00f3digos do Church da OBPC)
  var CONTA_ENT = { 'D\u00edzimo': '3101', 'D\u00edzimo e Oferta': '3101', 'Oferta': '3102', 'Oferta Especial': '3111', 'Campanha': '3111', 'Miss\u00f5es': '3102' };
  // Fornecedores de SA\u00cdDA (c\u00f3digos do Church) e palavras para achar a conta
  var FORN = { '\u00c1gua': '4', 'Luz': '2', 'Contabilidade': '1', 'Internet': '23', 'D\u00edzimo dos d\u00edzimos': '12' };
  var CONTA_SAI = {
    '\u00c1gua': ['AGUA', 'SABESP'], 'Luz': ['ENERGIA', 'LUZ'], 'Contabilidade': ['CONTAB', 'HONORAR'],
    'Internet': ['INTERNET', 'TELEFON', 'COMUNICA'], 'D\u00edzimo dos d\u00edzimos': ['DIZIMO DOS DIZIMOS', 'CONVEN', 'REPASSE'],
    'Oferta mission\u00e1ria': ['MISS'], 'Aluguel': ['ALUGUE'], 'Manuten\u00e7\u00e3o': ['MANUTEN', 'CONSERV'], 'Material': ['MATERIA', 'LIMPEZA']
  };

  function preencherEntrada(w, it, aviso) {
    var d = w.document;
    texto(w, 'data', it.data || hojeBR());
    if (it.culto) escolher(w, 'culto', null, [it.culto]);
    // Tipo de origem: 1 Membro, 3 Outros
    var tipo = it.nome ? '1' : '3';
    var r = d.getElementById('id-opt-tipoorigem-' + tipo);
    if (r) { r.checked = true; try { r.click(); } catch (e) {} }
    // depois que o Church responde ao clique, preenche o resto
    setTimeout(function () {
      escolher(w, 'congregacao', '2');
      escolher(w, 'caixa', '3');
      if (it.cat === 'Miss\u00f5es') escolher(w, 'departamento', '8');
      escolher(w, 'formapagto', it.forma || '', [it.formaTxt || 'DINHEIRO']);
      escolher(w, 'conta', CONTA_ENT[it.cat] || '', it.cat ? [it.cat] : null);
      texto(w, 'valor', valorBR(it.valor));
      texto(w, 'historico', it.hist || it.cat || 'Contribui\u00e7\u00e3o');
      function anxE() { return anexar(w, it) ? ' \ud83d\udcce Envelope anexado.' : (it.pdf ? ' \u26a0\ufe0f N\u00e3o consegui anexar: anexe \u00e0 m\u00e3o.' : ''); }
      if (it.ref) texto(w, 'data_referente', it.ref);
      if (it.nome) {
        var ac = d.getElementById('id_ac_nomecontribuinte');
        if (ac) {
          ac.value = it.nome; ac.focus(); disparar(w, ac);
          try { if (w.jQuery && w.jQuery(ac).autocomplete) w.jQuery(ac).autocomplete('search', it.nome); } catch (e) {}
        }
        texto(w, 'nomecontribuinte', it.nome);
        aviso('\u2705 Preenchido.' + anxE() + ' Escolha o nome <b>' + esc(it.nome) + '</b> na lista que abriu, confira e clique <b>Incluir</b>.');
      } else {
        texto(w, 'nomeoutro', 'Oferta do culto');
        aviso('\u2705 Preenchido.' + anxE() + ' Confira e clique <b>Incluir</b>.');
      }
    }, 1500);
  }

  // anexa o PDF do comprovante no campo de arquivo do Church (v96)
  function anexar(w, it) {
    if (!it.pdf || !it.pdf.b64) return false;
    try {
      var d = w.document, inp = d.getElementById('id_sc_field_anexo1') || d.getElementById('id_sc_field_anexo') || d.querySelector('input[type=file]');
      if (!inp) return false;
      var bin = w.atob(it.pdf.b64), n = bin.length, u8 = new w.Uint8Array(n);
      for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
      var f = new w.File([u8], it.pdf.nome || 'comprovante.pdf', { type: it.pdf.type || 'application/pdf' });
      var dt = new w.DataTransfer(); dt.items.add(f);
      inp.files = dt.files;
      inp.dispatchEvent(new w.Event('change', { bubbles: true }));
      try { if (w.jQuery) w.jQuery(inp).trigger('change'); } catch (e) {}
      return true;
    } catch (e) { return false; }
  }

  function preencherSaida(w, it, aviso) {
    texto(w, 'data', it.data || hojeBR());
    texto(w, 'balanco', it.data || hojeBR());
    texto(w, 'databalanco', it.data || hojeBR());
    escolher(w, 'caixa', '3', ['VILA MARGARIDA']);
    escolher(w, 'congregacao', '2', ['JARDIM SAO FERNANDO']);
    var okConta = escolher(w, 'conta', null, CONTA_SAI[it.cat] || [it.cat || '']);
    escolher(w, 'formapagto', it.forma || '', [it.formaTxt || 'PIX']);
    escolher(w, 'fornecedor', FORN[it.cat] || '', it.forn ? [it.forn] : null);
    texto(w, 'valor', valorBR(it.valor));
    texto(w, 'historico', it.hist || it.cat || '');
    texto(w, 'documento', it.doc || '');
    var anx = anexar(w, it) ? ' \ud83d\udcce Comprovante anexado.' : (it.pdf ? ' \u26a0\ufe0f N\u00e3o consegui anexar o PDF: anexe \u00e0 m\u00e3o.' : '');
    aviso(okConta ? '\u2705 Preenchido.' + anx + ' Confira e clique <b>Incluir</b>.'
      : '\u2705 Preenchido.' + anx + ' \u26a0\ufe0f Escolha a <b>Conta</b> (n\u00e3o achei sozinho), confira e clique <b>Incluir</b>.');
  }

  // ---------- fila ----------
  function lerFila() { try { return JSON.parse(TOP.localStorage.getItem(LS) || '[]'); } catch (e) { return []; } }
  function gravarFila(f) { try { TOP.localStorage.setItem(LS, JSON.stringify(f)); } catch (e) {} }
  function carregarTexto(t) {
    t = String(t || '').trim();
    var i = t.indexOf('CHURCH-OBPC:');
    if (i < 0) return false;
    try {
      var lista = JSON.parse(t.slice(i + 12));
      if (!Array.isArray(lista)) return false;
      var antiga = lerFila(), feitos = {};
      antiga.forEach(function (x) { if (x.feito) feitos[x.id] = 1; });
      lista.forEach(function (x) { if (feitos[x.id]) x.feito = 1; });
      gravarFila(lista); return true;
    } catch (e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- painel ----------
  var box = D.createElement('div');
  box.id = 'church-painel-fc';
  box.style.cssText = 'position:fixed;right:14px;bottom:14px;width:340px;max-height:78vh;overflow:auto;z-index:2147483647;background:#fff;border:3px solid #1d4ed8;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:15px/1.35 Arial,sans-serif;color:#111';
  D.body.appendChild(box);

  function aviso(html) { var a = D.getElementById('church-aviso-fc'); if (a) { a.innerHTML = html; a.style.display = 'block'; } }

  function render() {
    var fila = lerFila();
    var ents = fila.filter(function (x) { return x.tipo === 'entrada'; });
    var sais = fila.filter(function (x) { return x.tipo === 'saida'; });
    var falta = fila.filter(function (x) { return !x.feito; }).length;
    function linha(x) {
      return '<div style="display:flex;gap:6px;align-items:center;padding:7px 8px;border-bottom:1px solid #eee;' + (x.feito ? 'opacity:.45;' : '') + '">'
        + '<div style="flex:1;min-width:0"><b>' + esc(x.data || '') + '</b> \u00b7 ' + esc(x.cat || '') + '<br><span style="font-size:13px">' + esc(x.nome || x.forn || x.hist || '') + '</span>'
        + '<br><b style="color:' + (x.tipo === 'entrada' ? '#15803d' : '#b91c1c') + '">R$ ' + valorBR(x.valor) + '</b>' + (x.pdf ? ' \ud83d\udcce' : '') + '</div>'
        + (x.feito
          ? '<button data-desfaz="' + esc(x.id) + '" style="border:0;background:#f59e0b;color:#111;border-radius:8px;padding:8px 10px;font-size:13px;font-weight:bold;cursor:pointer">\u21ba Preencher<br>de novo</button>'
          : '<button data-id="' + esc(x.id) + '" style="border:0;background:#1d4ed8;color:#fff;border-radius:8px;padding:10px 12px;font-size:15px;font-weight:bold;cursor:pointer">Preencher</button>')
        + '</div>';
    }
    box.innerHTML = '<div style="background:#1d4ed8;color:#fff;padding:10px 12px;display:flex;align-items:center;gap:8px">'
      + '<b style="flex:1;font-size:16px">\u26ea Preencher Church</b>'
      + '<button id="church-x-fc" style="border:0;background:#fff;color:#1d4ed8;border-radius:6px;padding:4px 9px;font-weight:bold;cursor:pointer">\u2715</button></div>'
      + '<div id="church-aviso-fc" style="display:none;background:#fef9c3;padding:9px 12px;font-size:14px;border-bottom:1px solid #eee"></div>'
      + (fila.length ? '' : '<div style="padding:14px">Nada na lista.<br><br>1. Na Central, abra <b>Financeiro OBPC</b> e toque <b>\u26ea Passar para o Church</b> \u2192 <b>Copiar</b>.<br>2. Volte aqui e toque <b>\ud83d\udccb Colar lista</b>.</div>')
      + (ents.length ? '<div style="padding:6px 12px;background:#dcfce7;font-weight:bold">\ud83d\udc9a Entradas</div>' + ents.map(linha).join('') : '')
      + (sais.length ? '<div style="padding:6px 12px;background:#fee2e2;font-weight:bold">\ud83e\uddfe Sa\u00eddas</div>' + sais.map(linha).join('') : '')
      + '<div style="padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap">'
      + '<button id="church-colar-fc" style="flex:1;border:0;background:#16a34a;color:#fff;border-radius:8px;padding:10px;font-weight:bold;cursor:pointer">\ud83d\udccb Colar lista</button>'
      + (fila.length ? '<span style="align-self:center;font-size:13px">Faltam <b>' + falta + '</b></span>' : '')
      + '</div>';
    D.getElementById('church-x-fc').onclick = function () { box.style.display = 'none'; };
    D.getElementById('church-colar-fc').onclick = colar;
    [].forEach.call(box.querySelectorAll('button[data-id]'), function (b) { b.onclick = function () { preencher(b.getAttribute('data-id')); }; });
    [].forEach.call(box.querySelectorAll('button[data-desfaz]'), function (b) {
      b.onclick = function () { preencher(b.getAttribute('data-desfaz')); };
    });
  }

  function colar() {
    function manual() {
      var t = TOP.prompt('Cole aqui a lista (Ctrl + V) e clique OK:');
      if (t && carregarTexto(t)) { render(); aviso('\u2705 Lista carregada.'); }
      else if (t) aviso('\u26a0\ufe0f N\u00e3o \u00e9 a lista da Central. Copie de novo l\u00e1 no Financeiro OBPC.');
    }
    try {
      TOP.navigator.clipboard.readText().then(function (t) {
        if (carregarTexto(t)) { render(); aviso('\u2705 Lista carregada.'); } else manual();
      }, manual);
    } catch (e) { manual(); }
  }

  function preencher(id) {
    var fila = lerFila(), it = null;
    fila.forEach(function (x) { if (String(x.id) === String(id)) it = x; });
    if (!it) return;
    var w = acharFrame(it.tipo);
    function vai(w2) {
      if (it.tipo === 'entrada') preencherEntrada(w2, it, aviso); else preencherSaida(w2, it, aviso);
      it.feito = 1; gravarFila(fila);
      var a = D.getElementById('church-aviso-fc'), html = a ? a.innerHTML : '';
      render(); if (html) aviso(html);
    }
    if (w && w.frameElement && w.frameElement.offsetParent !== null) { vai(w); return; }
    aviso('\u23f3 Abrindo a aba <b>' + (it.tipo === 'entrada' ? 'Lan\u00e7ar Entradas' : 'Lan\u00e7ar Sa\u00eddas') + '</b>...');
    abrirAba(it.tipo);
    var tent = 0, t = setInterval(function () {
      var w3 = acharFrame(it.tipo);
      if (w3 || ++tent > 20) {
        clearInterval(t);
        if (w3) setTimeout(function () { vai(w3); }, 800);
        else aviso('\u26a0\ufe0f Abra a aba <b>' + (it.tipo === 'entrada' ? 'Lan\u00e7ar Entradas' : 'Lan\u00e7ar Sa\u00eddas') + '</b> do Financeiro e toque <b>Preencher</b> de novo.');
      }
    }, 500);
  }

  // (v97) toda vez que abre, pega sozinho a lista nova que foi copiada na Central
  function autoColar(fim) {
    try {
      TOP.navigator.clipboard.readText().then(function (t) {
        var antes = TOP.localStorage.getItem(LS);
        if (carregarTexto(t)) { render(); if (TOP.localStorage.getItem(LS) !== antes) aviso('\u2705 Lista nova carregada.'); }
        else if (fim) fim();
      }, function () { if (fim) fim(); });
    } catch (e) { if (fim) fim(); }
  }
  TOP.__churchPainel = { mostrar: function () { box.style.display = 'block'; render(); autoColar(); } };
  render();
  autoColar(function () { if (!lerFila().length) colar(); });
})();
