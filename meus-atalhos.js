/* MEUS ATALHOS - botões mais usados, de qualquer categoria, no topo do painel.
   Instalação: em index.html, antes de </body>:  <script src="meus-atalhos.js"></script>
   Os atalhos ficam em localStorage ('painel_meus_atalhos'), fora dos arquivos do GitHub. */
(function () {
  var CHAVE = 'painel_meus_atalhos';
  function ler() {
    try { var l = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function gravar(l) {
    try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) { alert('Não foi possível salvar o atalho neste aparelho.'); }
    pintar();
  }
  /* usa a lista de ferramentas que o próprio painel já oferece */
  function catalogo() {
    for (var k in window) {
      try {
        var v = window[k];
        if (v && typeof v.itens === 'function' && typeof v.novaArea === 'function') return v.itens();
      } catch (e) { }
    }
    return null;
  }
  function limpo(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto) e.textContent = texto;
    return e;
  }
  function link(it) {
    var a = el('a', 'ma-link', it.t);
    a.href = /^\s*javascript:/i.test(it.h) ? '#' : it.h;
    if (/^https?:/i.test(it.h)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function botao(texto, rotulo, acao) {
    var b = el('button', 'ma-b', texto);
    b.type = 'button'; b.title = rotulo; b.setAttribute('aria-label', rotulo); b.onclick = acao;
    return b;
  }

  var vista = document.getElementById('vista');
  if (!vista) return;
  var css = el('style');
  css.textContent = '#ma{max-width:1100px;margin:12px auto;padding:0 12px}' +
    '#ma input{width:100%;box-sizing:border-box;font:inherit;font-size:18px;padding:14px;border-radius:12px;border:2px solid var(--brand,#1d3a6e);background:transparent;color:inherit}' +
    '.ma-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}' +
    '.ma-c{display:flex;align-items:stretch;border:1px solid var(--brand,#1d3a6e);border-radius:12px;overflow:hidden}' +
    '.ma-link{flex:1;padding:14px 10px;font-weight:700;color:inherit;text-decoration:none}' +
    '.ma-b{border:0;background:transparent;color:inherit;min-width:40px;font-size:18px;cursor:pointer}' +
    /* (08/12/2026) atalhos FIXADOS com a mesma cara dos botões grandes da Início */
    '.ma-fix{grid-template-columns:repeat(4,1fr);gap:12px}' +
    '@media(max-width:899px){.ma-fix{grid-template-columns:repeat(2,1fr);gap:10px}}' +
    '.ma-fix .ma-c{position:relative;min-height:128px;border-radius:20px;border:2px solid color-mix(in srgb,var(--c) 45%,var(--line,#ccc));background:linear-gradient(150deg,color-mix(in srgb,var(--c) 18%,var(--card,#fff)),var(--card,#fff) 80%);box-shadow:var(--sombra,none)}' +
    '.ma-fix .ma-link{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:16px 40px 16px 16px;border:0;background:transparent;text-align:left;font:inherit;cursor:pointer;color:var(--tx,inherit)}' +
    '.ma-fix .ma-link i{font-size:36px;color:var(--c)}' +
    ".ma-fix .ma-link b{font:800 19px/1.2 'Sora',system-ui,sans-serif}" +
    '.ma-fix .ma-link small{font-size:15px;line-height:1.3;color:var(--texto-muted,#666);font-weight:400}' +
    '.ma-fix .ma-ctl{position:absolute;top:6px;right:4px;display:flex;flex-direction:column}' +
    '.ma-fix .ma-b{min-width:34px;height:34px;font-size:17px;opacity:.55}.ma-fix .ma-b:hover{opacity:1}' +
    '.ma-fix .ma-vazio{grid-column:1/-1}';
  document.head.appendChild(css);

  var caixa = el('section'); caixa.id = 'ma';
  var campo = el('input'); campo.type = 'search';
  campo.placeholder = 'Procurar em tudo com 1 palavra (ex.: cdhu, wilder, dezembro)';
  campo.setAttribute('aria-label', 'Procurar ferramenta');
  var achados = el('div', 'ma-g'), fixos = el('div', 'ma-g ma-fix');
  caixa.appendChild(campo); caixa.appendChild(achados); caixa.appendChild(fixos);
  vista.parentNode.insertBefore(caixa, vista);

  function cartao(it) {
    var c = el('div', 'ma-c');
    if (it.cat) { /* (08/12/2026) categoria inteira = 1 botão: abre a página só dela */
      var b = el('button', 'ma-link', it.t); b.type = 'button'; b.style.cssText = 'border:0;background:transparent;text-align:left;font:inherit;font-weight:700;cursor:pointer';
      b.onclick = function () { if (window.__painel && window.__painel.abrirCat) window.__painel.abrirCat(it.cat); };
      c.appendChild(b); c.style.borderWidth = '2px'; return c;
    }
    c.appendChild(link(it)); return c;
  }
  /* cartão grande (igual aos da Início): ícone, título e frase, na cor da categoria */
  function info(it) {
    var P = window.__painel || {};
    if (it.cat) {
      var g = (P.cats ? P.cats() : []).filter(function (x) { return x.k === it.cat; })[0] || {};
      return { t: g.n || String(it.t).replace(/^📂\s*/, '').replace(/\s*\(\d+\)$/, ''), s: g.s || (g.q ? g.q + ' ferramentas' : 'Abrir a categoria'), i: g.i || 'ti-folder', c: g.c || '--em' };
    }
    var f = (catalogo() || []).filter(function (x) { return x.h === it.h; })[0] || {};
    return { t: it.t, s: f.s || '', i: f.i || 'ti-link', c: f.c || '--em' };
  }
  function grande(it) {
    var d = info(it), c = el('div', 'ma-c'), a;
    c.style.setProperty('--c', 'var(' + d.c + ')');
    if (it.cat) { a = el('button', 'ma-link'); a.type = 'button'; a.onclick = function () { if (window.__painel && window.__painel.abrirCat) window.__painel.abrirCat(it.cat); }; }
    else { a = link(it); a.textContent = ''; }
    var ic = el('i', 'ti ' + d.i); a.appendChild(ic); a.appendChild(el('b', '', d.t));
    if (d.s) a.appendChild(el('small', '', d.s.length > 48 ? d.s.slice(0, 46).replace(/[\s,(—-]+\S*$/, '') + '…' : d.s));
    c.appendChild(a); return c;
  }
  function mesmo(a, b) { return a.cat ? a.cat === b.cat : (!b.cat && a.h === b.h); }

  /* (10/12/2026, v72) uma palavra só acha TUDO (abas, categorias, botões e o que está dentro das páginas).
     Usa o motor de busca do próprio painel: window.__painel.procurar */
  function titulo(t) { var p = el('div', '', t); p.style.cssText = 'grid-column:1/-1;font-weight:800;margin-top:6px'; return p; }
  function buscar() {
    achados.textContent = '';
    var q = campo.value.trim();
    if (!limpo(q).trim()) return;
    var P = window.__painel;
    if (!P || !P.procurar) { achados.textContent = 'Não encontrei a lista de ferramentas do painel.'; return; }
    var r = P.procurar(q);
    achados.appendChild(titulo(r.total ? 'Achei ' + r.total + ' lugar' + (r.total > 1 ? 'es' : '') + ' com “' + q + '”. Toque no que quer:' : 'Nada encontrado com “' + q + '”. Tente outra palavra.'));
    if (r.abas.length) {
      achados.appendChild(titulo('Abas'));
      r.abas.forEach(function (m) {
        var c = el('div', 'ma-c'), b = el('button', 'ma-link', '🗂️ ' + m.n); b.type = 'button';
        b.style.cssText = 'border:0;background:transparent;text-align:left;font:inherit;font-weight:700;cursor:pointer';
        b.onclick = function () { if (P.ir) P.ir(m.id); campo.value = ''; buscar(); };
        c.appendChild(b); c.style.borderWidth = '2px'; achados.appendChild(c);
      });
    }
    if (r.cats.length) {
      achados.appendChild(titulo('Categorias'));
      r.cats.forEach(function (g) {
        var it = { t: '📂 ' + g.n + ' (' + g.q + ')', cat: g.k, h: '#cat:' + g.k }, c = cartao(it), ja = ler().some(function (x) { return mesmo(x, it); });
        c.appendChild(botao(ja ? '✓' : '+', (ja ? 'Já está nos atalhos: ' : 'Fixar a categoria inteira: ') + g.n, function () {
          if (!ler().some(function (x) { return mesmo(x, it); })) gravar(ler().concat(it));
          if (P.fixarCat) P.fixarCat(g.k, true);
        }));
        achados.appendChild(c);
      });
    }
    function itens(lista, nome) {
      if (!lista.length) return;
      achados.appendChild(titulo(nome));
      lista.forEach(function (it) {
        var c = cartao(it), ja = ler().some(function (x) { return !x.cat && x.h === it.h; });
        c.title = it.s || '';
        c.appendChild(botao(ja ? '✓' : '+', (ja ? 'Já está nos atalhos: ' : 'Fixar nos atalhos: ') + it.t, function () {
          if (!ler().some(function (x) { return !x.cat && x.h === it.h; })) gravar(ler().concat({ t: it.t, h: it.h }));
        }));
        achados.appendChild(c);
      });
    }
    itens(r.itens, 'Botões e ferramentas');
    itens(r.paginas, 'Dentro das páginas');
    /* (v73) nos dados salvos: mostra a ferramenta e o que achou; tocando, abre lá já marcando */
    function dados(lista, nome) {
      if (!lista || !lista.length) return;
      achados.appendChild(titulo(nome));
      lista.forEach(function (it) {
        var c = el('div', 'ma-c'), a = el(it.h ? 'a' : 'div', 'ma-link');
        if (it.h) a.href = it.h;
        a.appendChild(el('b', '', '📌 ' + it.t));
        var sm = el('small', '', it.s); sm.style.cssText = 'display:block;font-weight:400;font-size:14px;opacity:.85;margin-top:4px';
        a.appendChild(sm); c.appendChild(a); c.style.gridColumn = 'span 2'; achados.appendChild(c);
      });
    }
    dados(r.dados, 'Nos seus dados (onde está)');
    /* (v74) também nos "bancos" (IndexedDB) das ferramentas: chega um instante depois */
    if (P.procurarBancos) P.procurarBancos(q).then(function (b) { if (b.length && campo.value.trim() === q) dados(b, 'Nos bancos das ferramentas'); });
  }

  function pintar() {
    fixos.textContent = '';
    var l = ler();
    if (!l.length) fixos.appendChild(el('div', 'ma-vazio', 'Procure uma ferramenta e toque em + para fixar aqui.'));
    l.forEach(function (it, i) {
      var c = grande(it), ctl = el('span', 'ma-ctl'); c.appendChild(ctl);
      if (i) ctl.appendChild(botao('↑', 'Subir ' + it.t, function () {
        var n = ler(); n.splice(i - 1, 0, n.splice(i, 1)[0]); gravar(n);
      }));
      ctl.appendChild(botao('×', 'Tirar ' + it.t, function () {
        gravar(ler().filter(function (x) { return !mesmo(x, it); }));
        if (it.cat && window.__painel && window.__painel.fixarCat) window.__painel.fixarCat(it.cat, false);
      }));
      fixos.appendChild(c);
    });
    buscar();
  }

  var buscaT = 0; /* (v244) espera uma pausa na digitação */
  campo.addEventListener('input', function () { clearTimeout(buscaT); buscaT = setTimeout(buscar, campo.value.trim() ? 220 : 0); });
  var pintarT = 0; window.addEventListener('storage', function () { clearTimeout(pintarT); pintarT = setTimeout(function () { if (!limpo(campo.value).trim()) pintar(); }, 500); });
  /* (v245) voltar para a janela não refaz a busca que já está na tela */
  window.addEventListener('focus', function () { if (!limpo(campo.value).trim()) pintar(); });
  pintar();
})();
