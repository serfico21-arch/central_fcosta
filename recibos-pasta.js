/* ═══════════════════════════════════════════════════════════════════
   recibos-pasta.js — Central FCosta v236 (25/12/2026)
   Guarda sozinho o PDF de cada recibo de locação na pasta
   "Recibos de Locação" do Google Drive do Sérgio (uma subpasta por inquilino).
   Usado por recibos.html e alugueis.html.

   COMO FUNCIONA
   - Um programinha do próprio Sérgio no Google (Apps Script) recebe o PDF.
     O endereço dele é SECRETO: fica só nos dados do aparelho/nuvem trancada,
     NUNCA neste arquivo (o repositório é público).
   - Recibo salvo entra na fila. Sem internet, fica na fila e tenta de novo.
   - Mesmo recibo de novo = atualiza o mesmo arquivo. Nada é apagado do Drive.
   Dados: localStorage 'fcosta_pasta_recibos_v1' = {url, pasta, ok:{chave:marca}, fila:{chave:1}}

   A PÁGINA USA:
     FCPasta.iniciar({prefixo, onde, itens, desenhar})
       itens()        → [{chave, marca, inquilino, nome}]
       desenhar(ch)   → elemento já pronto para virar PDF (será removido depois)
     FCPasta.guardar(chave)
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var K = 'fcosta_pasta_recibos_v1';
  var CERTO = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/;
  var LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
  var cfg = null, caixa = null, andando = false, erro = '', tentativas = 0, timer = null;

  function ler() {
    var d; try { d = JSON.parse(localStorage.getItem(K)); } catch (e) {}
    d = d && typeof d === 'object' ? d : {};
    d.ok = d.ok || {}; d.fila = d.fila || {};
    if (!CERTO.test(d.url || '')) d.url = '';
    return d;
  }
  // lê de novo antes de mudar, para não passar por cima do que outra aba gravou
  function mudar(f) { var d = ler(); f(d); try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} mostrar(); }
  function meus(o) { return Object.keys(o).filter(function (c) { return c.indexOf(cfg.prefixo) === 0; }); }
  function plural(n) { return n + (n === 1 ? ' recibo' : ' recibos'); }

  function marca(txt) { var h = 2166136261; for (var i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619) >>> 0; return h.toString(36); }

  function carregar() {
    if (window.html2canvas && window.jspdf) return Promise.resolve();
    return Promise.all(LIBS.map(function (u) {
      return new Promise(function (ok, no) {
        var s = document.createElement('script'); s.src = u; s.onload = ok;
        s.onerror = function () { s.remove(); no(new Error('sem internet')); }; document.head.appendChild(s);
      });
    }));
  }
  function pdf(el) {
    return carregar().then(function () {
      return html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, scrollX: 0, scrollY: 0, windowWidth: 1000 });
    }).then(function (cv) {
      var p = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), w = 190, h = cv.height * w / cv.width;
      if (h > 277) { h = 277; w = cv.width * h / cv.height; }
      p.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', (210 - w) / 2, 10, w, h);
      return p.output('datauristring').split('base64,')[1];
    });
  }
  function enviar(url, dados) {
    var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 90000);
    // texto simples de propósito: assim o Google aceita sem pedir permissão extra (CORS)
    return fetch(url, { method: 'POST', body: JSON.stringify(dados), signal: c ? c.signal : undefined }).then(function (r) { return r.json(); })
      .then(function (r) { clearTimeout(t); if (!r || !r.ok) throw new Error(r && r.erro || 'o Google não respondeu'); return r; },
        function (e) { clearTimeout(t); throw e; });
  }

  function andar() {
    var d = ler();
    if (andando || !cfg || !d.url) return;
    var itens = {}; cfg.itens().forEach(function (i) { itens[i.chave] = i; });
    var fila = meus(d.fila), it = null;
    // recibo que não existe mais, ou que já está guardado igual, sai da fila
    var fora = fila.filter(function (c) { return !itens[c] || d.ok[c] === itens[c].marca; });
    if (fora.length) mudar(function (x) { fora.forEach(function (c) { delete x.fila[c]; }); });
    fila = fila.filter(function (c) { return fora.indexOf(c) < 0; });
    if (!fila.length) { erro = ''; tentativas = 0; mostrar(); return; }
    it = itens[fila[0]]; andando = true; mostrar();
    var el = null;
    Promise.resolve().then(function () {
      el = cfg.desenhar(it.chave);
      el.style.cssText += ';position:absolute;left:-10000px;top:0';
      document.body.appendChild(el);
      return pdf(el);
    }).then(function (b) {
      return enviar(d.url, { chave: it.chave, inquilino: it.inquilino, nome: it.nome, pdf: b });
    }).then(function (r) {
      erro = ''; tentativas = 0;
      mudar(function (x) { if (x.url !== d.url) return; x.ok[it.chave] = it.marca; delete x.fila[it.chave]; x.pasta = r.pasta || x.pasta; });
    }).catch(function (e) {
      erro = String(e && e.message || e); tentativas++;
      if (window.console) console.warn('[pasta de recibos]', erro);
    }).then(function () {
      if (el) el.remove();
      andando = false; mostrar();
      clearTimeout(timer);
      if (!erro) timer = setTimeout(andar, 300);
      else if (tentativas < 6) timer = setTimeout(andar, 30000 * tentativas);
    });
  }

  function guardar(chave) { mudar(function (d) { d.fila[chave] = 1; }); tentativas = 0; andar(); }

  function faltam() { var d = ler(); return cfg.itens().filter(function (i) { return d.ok[i.chave] === undefined; }); }
  function todos() {
    var f = faltam(); if (!f.length) return;
    if (!confirm('Guardar no Drive também ' + plural(f.length) + ' que você já tinha?\n\nDeixe esta página aberta até terminar. Nada será apagado.')) return;
    mudar(function (d) { f.forEach(function (i) { d.fila[i.chave] = 1; }); }); tentativas = 0; andar();
  }

  function ligar(url) {
    var d = ler();
    if (!CERTO.test(url)) return alert('Este link da pasta não está certo. Nada foi mudado.');
    if (d.url === url) return alert('A pasta de recibos já está ligada. ✅');
    if (d.url) return alert('Já existe uma pasta de recibos ligada. Nada foi mudado.\n\nSe quiser trocar, toque antes em “Desligar”.');
    if (!confirm('Ligar a sua pasta “Recibos de Locação” do Google Drive?\n\nOs próximos recibos vão para ela sozinhos.\n\nSó toque em OK se foi VOCÊ que abriu a página da pasta agora. Se alguém lhe mandou este link, toque em Cancelar.')) return;
    enviar(url, { teste: 1 }).then(function (r) {
      mudar(function (x) { x.url = url; x.pasta = r.pasta || ''; });
      alert('Pronto! ✅ A pasta está ligada.\n\nCada recibo novo vai para lá sozinho.'); andar(); todos();
    }).catch(function () { alert('Não consegui falar com a pasta agora. Nada foi mudado. Confira a internet e tente de novo.'); });
  }
  function desligar() {
    if (confirm('Desligar a pasta automática?\n\nOs recibos que já estão no Drive continuam lá.')) mudar(function (d) { d.url = ''; d.pasta = ''; d.ok = {}; });
  }
  function doLink() {
    var h = location.hash.match(/[#&]pasta=([^&]+)/); if (!h) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var u = ''; try { u = decodeURIComponent(h[1]); } catch (e) {}
    ligar(u);
  }

  function botao(txt, f, cor) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.onclick = f;
    b.style.cssText = 'all:initial;cursor:pointer;font:700 15px system-ui,Arial,sans-serif;padding:11px 16px;border-radius:9px;color:#fff;background:' + (cor || '#0a1628');
    return b;
  }
  function mostrar() {
    if (!caixa) return;
    var d = ler(), n = meus(d.fila).length, txt, fundo = '#e8f5ec', borda = '#198754';
    caixa.textContent = '';
    if (!d.url) { txt = '📁 Pasta automática dos recibos: ainda não ligada.' + (n ? ' ' + plural(n) + ' esperando.' : ''); fundo = '#fff8e6'; borda = '#C9A84C'; }
    else if (andando) txt = '⏳ Guardando no Drive… falta' + (n > 1 ? 'm ' : ' ') + plural(n) + '. Não feche a página.';
    else if (erro && n) { txt = '⚠️ ' + plural(n) + ' ainda não ' + (n > 1 ? 'foram' : 'foi') + ' para o Drive. Está salvo aqui na Central.'; fundo = '#fdecea'; borda = '#c0392b'; }
    else txt = '📁 Pasta automática ligada ✅ ' + (meus(d.ok).length ? plural(meus(d.ok).length) + ' no Drive.' : 'O próximo recibo já vai para o Drive.');
    caixa.style.cssText = 'all:initial;display:flex;flex-wrap:wrap;gap:8px;align-items:center;box-sizing:border-box;max-width:1076px;margin:12px auto 0;padding:12px 14px;border-radius:10px;font:600 16px/1.4 system-ui,Arial,sans-serif;color:#1b2430;background:' + fundo + ';border:2px solid ' + borda;
    var s = document.createElement('span'); s.textContent = txt; s.style.cssText = 'flex:1 1 260px'; caixa.appendChild(s);
    if (!d.url || andando) return;
    if (erro && n) caixa.appendChild(botao('🔄 Tentar de novo', function () { tentativas = 0; andar(); }, '#c0392b'));
    if (/^https:\/\/drive\.google\.com\//.test(d.pasta || '')) caixa.appendChild(botao('📂 Abrir a pasta', function () { window.open(d.pasta, '_blank', 'noopener'); }, '#198754'));
    var f = faltam().filter(function (i) { return !d.fila[i.chave]; }).length;
    if (f) caixa.appendChild(botao('Guardar os que faltam (' + f + ')', todos));
    var x = botao('Desligar', desligar); x.style.background = 'transparent'; x.style.color = '#6b7785'; x.style.fontSize = '13px'; caixa.appendChild(x);
  }

  window.FCPasta = {
    marca: marca, guardar: guardar, mostrar: mostrar,
    iniciar: function (c) {
      cfg = c; caixa = document.createElement('div'); caixa.id = 'fc-pasta'; caixa.setAttribute('role', 'status');
      caixa.className = 'no-print';
      var st = document.createElement('style'); st.textContent = '@media print{#fc-pasta{display:none!important}}'; document.head.appendChild(st);
      c.onde.parentNode.insertBefore(caixa, c.onde);
      mostrar(); setTimeout(andar, 1500); setTimeout(doLink, 400);
      window.addEventListener('online', function () { tentativas = 0; andar(); });
      window.addEventListener('hashchange', doLink);
      window.addEventListener('storage', function (e) { if (e.key === K) mostrar(); });
    }
  };
})();
