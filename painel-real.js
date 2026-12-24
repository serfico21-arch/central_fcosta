/* ═══ PAINEL REALISTA NAS FERRAMENTAS (23/12/2026, v212; refeito em 24/12/2026, v227) ═══
   Só aparência: cada ferramenta fica com o MESMO desenho da Início (painel-real.css). O ajuda.js carrega este arquivo.
   - Fundo: a parede de chapas de aço rebitadas (clara nas páginas claras, grafite nas escuras).
   - Topo, cartões e textos soltos viram chapas de metal. Campos viram visor verde. Botões viram teclas.
   - A letra que ficaria fraca em cima do metal é escurecida (ou clareada) sozinha.
   - Não vale para impressão, para folhas de contrato/recibo, nem para as páginas que o cliente vê.
   Para desligar tudo: apague a linha "painel-real.js" no fim do ajuda.js. */
(function () {
  'use strict';
  if (window.__painelReal) return; window.__painelReal = 1;
  var pg = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  /* a Central tem o painel-real.css; as outras são páginas do cliente ou já têm visual próprio de painel */
  if (/^(index|painel-botoes|painel-cockpit-completo|autorizacao-cliente|captacao-fcosta|portfolio-fcosta|tv-fcosta|fcosta-zap|fcosta-gestor)\.html$/.test(pg) || /^v-/.test(pg)) return;
  var raiz = document.documentElement, eu = document.currentScript, BASE = eu && eu.src ? eu.src.replace(/painel-real\.js.*$/, '') : '';

  var ESC = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'600\' height=\'300\'%3E%3Cfilter id=\'a\' x=\'0\' y=\'0\' width=\'100%25\' height=\'100%25\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.003 1.1\' numOctaves=\'3\' seed=\'4\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix values=\'0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 .42 0 0 0 -.1\'/%3E%3C/filter%3E%3Crect width=\'600\' height=\'300\' filter=\'url(%23a)\'/%3E%3C/svg%3E")';
  var PAR = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E%3CradialGradient id=\'g\' cx=\'.35\' cy=\'.28\' r=\'.85\'%3E%3Cstop offset=\'0\' stop-color=\'%23f7f9fa\'/%3E%3Cstop offset=\'.45\' stop-color=\'%239aa2a9\'/%3E%3Cstop offset=\'1\' stop-color=\'%23434a51\'/%3E%3C/radialGradient%3E%3Ccircle cx=\'16\' cy=\'16\' r=\'15.5\' opacity=\'.6\'/%3E%3Ccircle cx=\'16\' cy=\'16\' r=\'13\' fill=\'url(%23g)\'/%3E%3Cpath transform=\'rotate(28 16 16)\' d=\'M14.2 7h3.6v7.2H25v3.6h-7.2V25h-3.6v-7.2H7v-3.6h7.2z\' fill=\'%2314181c\'/%3E%3C/svg%3E")';
  var FTEC = '"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var CLARO = 'linear-gradient(170deg,#fbfcfc,#dfe3e6)', GRAFITE = 'linear-gradient(165deg,#4b5259 0%,#33393f 38%,#23282d 100%)';
  var CHAPA = 'inset 0 1px 0 rgba(255,255,255,.28),inset 1px 0 0 rgba(255,255,255,.07),inset 0 -2px 3px rgba(0,0,0,.5),0 0 0 1px #0a0c0e,0 3px 5px rgba(0,0,0,.55)';
  var CHAPAC = 'inset 0 1px 0 #fff,inset 0 -2px 2px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.4),0 4px 7px rgba(0,0,0,.3)';
  function paraf(t, m) { var d = 'calc(100% - ' + m + 'px)', e = m + 'px', z = '/' + t + 'px ' + t + 'px no-repeat'; return [[e, e], [d, e], [e, d], [d, d]].map(function (p) { return PAR + ' ' + p[0] + ' ' + p[1] + z; }).join(','); }
  var st = document.createElement('style'); st.id = 'painel-real-paginas'; st.media = 'screen';
  st.textContent =
    /* parede */
    'html.pk-w.pk-w.pk-w{background:#b4b9be url(' + BASE + 'fundo-metal-claro.webp) 50% 0/960px 640px repeat!important}' +
    'html.pk-w.pk-w.pk-e{background:#22272c url(' + BASE + 'fundo-metal-escuro.webp) 50% 0/960px 640px repeat!important}' +
    '@media(max-width:640px){html.pk-w.pk-w.pk-w,html.pk-w.pk-w.pk-e{background-size:720px 480px!important}}' +
    'html:not(#z) .pk-n.pk-n.pk-n{background:none!important}.pk-w body.pk-d::before,.pk-w body.pk-d::after{display:none!important}' +
    /* teclas */
    'html:not(#z) .pk-t.pk-t.pk-t{background:radial-gradient(130% 120% at 30% 8%,var(--k1),var(--k2) 82%)!important;color:var(--ki)!important;text-shadow:var(--ks)!important;border-color:transparent!important;font-family:' + FTEC + '!important;font-weight:700!important;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,var(--kb)),inset 0 0 0 1px rgba(255,255,255,.18),inset 0 -3px 4px rgba(0,0,0,.2),0 3px 0 color-mix(in srgb,var(--k2) 48%,#000),0 5px 6px rgba(0,0,0,.45),0 0 0 2px #0c0e11!important;transition:transform .08s ease,filter .15s ease!important;touch-action:manipulation}' +
    'html:not(#z) .pk-t.pk-t.pk-t *:not(.pk-o,.pk-o *,option){color:inherit!important;-webkit-text-fill-color:currentColor!important}' +
    '@media(hover:hover){html:not(#z) .pk-t.pk-t.pk-t:hover:not(:disabled){filter:brightness(1.06) saturate(1.12)}}' +
    'html:not(#z) .pk-t.pk-t.pk-t:active:not(:disabled){transform:translateY(2px);box-shadow:inset 0 2px 5px rgba(0,0,0,.4),0 1px 0 color-mix(in srgb,var(--k2) 48%,#000),0 0 0 2px #0c0e11!important}' +
    'html:not(#z) .pk-t.pk-t.pk-t:is(.on,.ativo,.ativa,.active,.sel,[aria-pressed=true],[aria-selected=true]){background:radial-gradient(110% 95% at 50% 38%,#fff,color-mix(in srgb,var(--l1) 55%,#fff) 26%,var(--l1) 55%,var(--l2))!important;color:#0a101c!important;text-shadow:none!important;box-shadow:inset 0 0 10px 2px rgba(255,255,255,.7),0 1px 0 color-mix(in srgb,var(--l2) 60%,#000),0 0 0 3px color-mix(in srgb,var(--l2) 50%,#0c0e11),0 0 13px 5px color-mix(in srgb,var(--l2) 70%,transparent)!important}' +
    'html:not(#z) .pk-t.pk-t.pk-t:focus-visible{outline:3px solid #ff9f1a!important;outline-offset:4px}' +
    /* tamanho menor */
    'html:not(#z) .pk-m.pk-m{height:auto!important;min-height:min(var(--mh),44px)!important;font-size:var(--mf)!important;padding:var(--mt) var(--md) var(--mb) var(--ml)!important;line-height:1.2!important}' +
    'html:not(#z) .pk-j.pk-j{width:var(--mh)!important;height:var(--mh)!important;min-width:0!important;min-height:0!important;padding:0!important}' +
    /* topo */
    'html:not(#z) .pk-r.pk-r.pk-r{background:' + PAR + ' 5px 5px/11px 11px no-repeat,' + PAR + ' calc(100% - 5px) 5px/11px 11px no-repeat,' + ESC + ',linear-gradient(180deg,#f2f4f5,#c9ced2 60%,#aab0b6)!important;box-shadow:inset 0 1px 0 #fff,inset 0 -2px 2px rgba(0,0,0,.18),0 1px 0 #6d747b,0 5px 10px rgba(0,0,0,.28)!important}' +
    'html:not(#z) .pk-r.pk-r.pk-r.pk-g{background:' + PAR + ' 5px 5px/11px 11px no-repeat,' + PAR + ' calc(100% - 5px) 5px/11px 11px no-repeat,' + ESC + ',' + GRAFITE + '!important;box-shadow:' + CHAPA + '!important}' +
    /* chapas: clara, grafite e colorida (aviso) */
    'html:not(#z) .pk-c.pk-c.pk-c{background:' + ESC + ',' + CLARO + '!important;box-shadow:' + CHAPAC + '!important}' +
    'html:not(#z) .pk-c.pk-c.pk-g{background:' + ESC + ',' + GRAFITE + '!important;box-shadow:' + CHAPA + '!important}' +
    'html:not(#z) .pk-c.pk-c.pk-p{background:' + paraf(11, 5) + ',' + ESC + ',' + CLARO + '!important}' +
    'html:not(#z) .pk-c.pk-c.pk-g.pk-p{background:' + paraf(11, 5) + ',' + ESC + ',' + GRAFITE + '!important}' +
    'html:not(#z) .pk-s.pk-s{background-image:' + ESC + ',linear-gradient(180deg,rgba(255,255,255,.22),transparent 45%,rgba(0,0,0,.1))!important;background-size:600px 300px,auto!important;background-repeat:repeat!important;background-color:var(--pc)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 2px rgba(0,0,0,.14),0 0 0 1px rgba(0,0,0,.35),0 3px 6px rgba(0,0,0,.28)!important}' +
    /* texto solto: chapa sem mudar o lugar das coisas */
    'html:not(#z) .pk-l.pk-l{border-radius:10px}html:not(#z) .pk-q.pk-q{box-sizing:border-box!important;padding-left:14px!important;padding-right:14px!important}html:not(#z) .pk-v.pk-v{padding-top:10px!important;padding-bottom:10px!important}' +
    /* visores */
    'html:not(#z) .pk-i.pk-i.pk-i{background-color:#cfe2b4!important;background-image:linear-gradient(180deg,rgba(255,255,255,.28),transparent 30%),linear-gradient(180deg,#a9c48d,#cfe2b4 40%)!important;color:#16240f!important;-webkit-text-fill-color:#16240f!important;caret-color:#16240f;border-color:#1a2214!important;box-shadow:inset 0 2px 7px rgba(20,40,5,.5),0 0 0 3px #191c20,0 1px 0 4px rgba(255,255,255,.3)!important;color-scheme:light;background-size:auto!important;background-repeat:no-repeat!important}' +
    'html:not(#z) select.pk-i.pk-i.pk-u{background-image:linear-gradient(45deg,transparent 50%,#16240f 50%),linear-gradient(135deg,#16240f 50%,transparent 50%),linear-gradient(180deg,#a9c48d,#cfe2b4 40%)!important;background-position:calc(100% - 17px) 50%,calc(100% - 11px) 50%,0 0!important;background-size:6px 6px,6px 6px,auto!important}' +
    'html:not(#z) .pk-i.pk-i.pk-i::placeholder{color:#3c5230!important;-webkit-text-fill-color:#3c5230!important;opacity:1!important}html:not(#z) .pk-i option,html:not(#z) .pk-i optgroup{background:#fff!important;color:#111!important}' +
    'html:not(#z) .pk-i.pk-i.pk-i:focus{outline:3px solid #ffb32e!important;outline-offset:3px}html:not(#z) .pk-i.pk-i.pk-i:disabled{filter:saturate(.35)}' +
    'html:not(#z) .pk-y.pk-y{background:' + ESC + ',#2c3238!important}' +
    'html:not(#z) .pk-x.pk-x.pk-x.pk-x{color:var(--px)!important}' +
    'html:not(#z) .pk-h.pk-h{font-family:' + FTEC + '!important}' +
    '#fca-flut{width:auto!important}' +
    'html.pk-parada{scroll-behavior:auto!important;overflow-anchor:none!important}.pk-medir,.pk-medir *,.pk-medir *::before{transition:none!important}' +
    '@media(prefers-reduced-motion:reduce){html:not(#z) .pk-t.pk-t.pk-t{transition:none!important}}';

  var TEC = 'button,input[type=button],input[type=submit],input[type=reset],[role=button],a,label[class*=btn],label[class*=bot]';
  var BLO = 'div,section,article,aside,details,fieldset,li,nav,form,footer,main,ul,ol,table,label,p,figure,summary,header,dl';
  var CAM = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=button]):not([type=submit]):not([type=reset]):not([type=hidden]),select,textarea';
  /* papel e arte que vira imagem ou PDF: não tocar */
  var PAPEL = '.folha,.page,.pagina,.a4,.sheet,.paper,.papel,.doc,.documento,.contrato,.recibo,.preview,.previa,.arte,.slide,[id*=folha],[id*=preview],[id*=previa],[id*=documento],#banner-thumbs,[contenteditable=true],canvas,svg,#rb,#paper,#doc,[style*="-9999px"],[style*="-10000px"],#fc-sino,#fca-fundo,.leaflet-container,.maplibregl-map,.mapboxgl-map';
  var NOSSAS = ['pk-t', 'pk-c', 'pk-g', 'pk-p', 'pk-s', 'pk-l', 'pk-q', 'pk-v', 'pk-i', 'pk-u', 'pk-x', 'pk-o', 'pk-n', 'pk-h', 'pk-y', 'pk-m', 'pk-j', 'pk-r'];

  function cor(s) { var m = (s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; var v = m[1].split(/[\s,\/]+/).map(parseFloat); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
  function luz(c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  function forca(c) { return (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2])) / 255; }
  function matiz(c) { var a = Math.max(c[0], c[1], c[2]), d = a - Math.min(c[0], c[1], c[2]); if (!d) return 0; var h = a === c[0] ? (c[1] - c[2]) / d % 6 : a === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; return Math.round((h * 60 + 360) % 360); }
  function mix(c, n, p) { return [0, 1, 2].map(function (i) { return c[i] * p + n * (1 - p); }); }
  function rgb(c) { return 'rgb(' + c.slice(0, 3).map(Math.round).join(',') + ')'; }
  function rel(c) { var l = c.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; }
  function contraste(a, b) { var x = rel(a), y = rel(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function corDoFundo(cs) {
    if (/gradient/.test(cs.backgroundImage)) {
      var l = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(cor).filter(function (x) { return x && x[3] > 0.5; });
      if (l.length) { var a = l[0], b = l[l.length - 1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1]; }
    }
    var c = cor(cs.backgroundColor); return c && c[3] > 0.5 ? c : null;
  }
  function todos(base, sel) { var l = [].slice.call(base.querySelectorAll(sel)); if (base.matches && base.matches(sel)) l.unshift(base); return l; }
  function livre(e) { return !e.closest(PAPEL); }
  function temTexto(e) { for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true; return false; }
  function pintar(plano) { plano.forEach(function (p) { for (var k in p[2]) p[0].style.setProperty(k, p[2][k]); p[1].split(' ').forEach(function (c) { p[0].classList.add(c); }); }); }

  var escura = false;
  /* (v229) teclas menores: pedido do Sérgio. Só encolhe o que passa de 36px de altura; a letra não desce de 14px.
     Tecla quadrada só com ícone encolhe nos dois lados. Para voltar ao tamanho grande: tire a chamada de menor(). */
  function menor(e, cs, plano) {
    var h = e.offsetHeight, w = e.offsetWidth, f = parseFloat(cs.fontSize), t = parseFloat(cs.paddingTop), b = parseFloat(cs.paddingBottom), l = parseFloat(cs.paddingLeft), d = parseFloat(cs.paddingRight);
    if (!h || h <= 36) return;
    var so = Math.abs(w - h) < 8 && h < 70, n = Math.max(34, Math.round(h * 0.72));
    plano.push([e, so ? 'pk-m pk-j' : 'pk-m', { '--mh': n + 'px', '--mf': (f > 15 ? Math.max(14.5, f * 0.86) : f).toFixed(1) + 'px', '--mt': Math.min(t, Math.max(4, t * 0.5)) + 'px', '--mb': Math.min(b, Math.max(4, b * 0.5)) + 'px', '--ml': Math.min(l, Math.max(9, l * 0.75)) + 'px', '--md': Math.min(d, Math.max(9, d * 0.75)) + 'px' }]);
  }
  function tecla(c, tx) {
    var q = forca(c), l = luz(c), k1, k2;
    if (q < 0.22 && l < 0.42 || l < 0.1 && q < 0.3) return { '--k1': '#5b636b', '--k2': '#282d32', '--ki': '#f3f6f8', '--ks': '0 -1px 0 #000', '--kb': '.45', '--l1': '#ffdf8e', '--l2': '#f5ad2d' };
    if (q < 0.13) { k1 = '#fff'; k2 = '#c3cbd1'; return { '--k1': k1, '--k2': k2, '--ki': '#0a101c', '--ks': '0 1px 0 rgba(255,255,255,.4)', '--kb': '.9', '--l1': '#ffdf8e', '--l2': '#f5ad2d' }; }
    /* cor viva, como nas teclas da Início */
    var h = matiz(c); k1 = 'hsl(' + h + ',96%,88%)'; k2 = 'hsl(' + h + ',' + (l > 0.75 ? 70 : 74) + '%,' + (l > 0.75 ? 74 : 63) + '%)';
    return { '--k1': k1, '--k2': k2, '--ki': '#0a101c', '--ks': '0 1px 0 rgba(255,255,255,.4)', '--kb': '.9', '--l1': k1, '--l2': k2 };
  }
  /* de que tom é a chapa onde este elemento está? (null = está solto em cima da parede) */
  function chao(e) {
    for (; e && e !== raiz; e = e.parentElement) {
      var k = e.classList;
      if (k.contains('pk-i')) return 'visor'; if (k.contains('pk-t')) return 'tecla';
      if (k.contains('pk-c') || k.contains('pk-r')) return k.contains('pk-g') ? [62, 69, 76] : [216, 221, 225];
      if (k.contains('pk-n')) continue; if (k.contains('pk-y')) return [48, 54, 60];
      var cs = getComputedStyle(e), c = corDoFundo(cs); if (c) return c;
      if (/url\(/.test(cs.backgroundImage)) return 'foto';
    }
    return null;
  }

  function vestir(base) {
    var inteiro = base === document.body, W = innerWidth, H = innerHeight, plano = [];
    raiz.classList.add('pk-medir');
    [base].concat([].slice.call(base.querySelectorAll('[class*=pk-]'))).forEach(function (e) { if (e.classList) NOSSAS.forEach(function (c) { if (c !== 'pk-r' || inteiro) e.classList.remove(c); }); });
    if (inteiro) parede();
    if (inteiro) topo();

    /* 1. teclas, chapas e visores (primeiro só lê, depois só escreve: não pesa no celular) */
    var teclas = [];
    todos(base, TEC).forEach(function (e) {
      if (!livre(e)) return;
      var cs = getComputedStyle(e), tx = cor(cs.color) || [0, 0, 0, 1], c = corDoFundo(cs), w = e.offsetWidth;
      if (w && (w < 28 || e.offsetHeight < 22)) return;                  /* x pequeno, bolinha */
      if (/url\(/.test(cs.backgroundImage)) return;                       /* botão que é foto */
      if (!e.children.length && !(e.textContent || e.value || '').trim()) return; /* amostra de cor: a cor tem que ser a verdadeira */
      if (e.tagName === 'A') {                                            /* link comum fica como está: só vira tecla o que já parece botão */
        if (!/flex|inline-block|^block|grid/.test(cs.display) || parseFloat(cs.borderTopLeftRadius) < 5 || (parseFloat(cs.paddingLeft) < 6 && !(c && (cs.textAlign === 'center' || cs.justifyContent === 'center'))) || e.offsetHeight > 130) return;
      }
      if (!c) { if (parseFloat(cs.borderTopWidth) < 1 || cs.borderTopStyle === 'none') return; c = luz(tx) > 0.55 ? [52, 58, 65] : [232, 236, 239]; }
      if (e.offsetHeight > 190) return;
      plano.push([e, 'pk-t', tecla(c, tx)]); teclas.push(e); menor(e, cs, plano);
      [].forEach.call(e.querySelectorAll('*'), function (f) { var s = getComputedStyle(f), b = corDoFundo(s); if (b || /url\(/.test(s.backgroundImage)) plano.push([f, 'pk-o pk-x', { '--px': s.color }]); });
    });
    todos(base, CAM).forEach(function (e) {
      if (!livre(e)) return; var cs = getComputedStyle(e);
      plano.push([e, e.tagName === 'SELECT' && cs.appearance === 'none' ? 'pk-i pk-u' : 'pk-i', {}]);
    });
    todos(base, BLO).forEach(function (e) {
      if (e === document.body || !livre(e) || e.classList.contains('pk-r')) return;
      var cs = getComputedStyle(e), c = corDoFundo(cs), w = e.offsetWidth, h = e.offsetHeight;
      if (!c || /url\(/.test(cs.backgroundImage) || cs.webkitBackgroundClip === 'text') return;
      if (teclas.indexOf(e) > -1 || e.closest('button,a,[role=button]')) return;
      if (w && (w < 64 || h < 32)) return;                               /* etiqueta, barrinha, chave de ligar */
      if (parseFloat(cs.borderTopLeftRadius) >= h / 2 && h && h < 60 && w < 300) return;
      var l = luz(c), q = forca(c), fixo = cs.position === 'fixed';
      if (fixo && w >= W * 0.96 && h >= H * 0.9 && /^(absolute|fixed)$/.test(cs.position) && c[3] < 1) return; /* véu de janela */
      if (!fixo && w >= W * 0.94 && h >= H * 0.6 && (l < 0.4) === escura) { plano.push([e, 'pk-n', {}]); return; } /* fundo da página: deixa ver a parede */
      if (l < 0.3 || (q < 0.12 && l < 0.45)) plano.push([e, 'pk-c pk-g' + furos(cs, w, h, temTexto(e)), {}]);
      else if (l > 0.86 || q < 0.1) plano.push([e, 'pk-c' + furos(cs, w, h, temTexto(e)), {}]);
      else plano.push([e, 'pk-s', { '--pc': rgb(c) }]);
    });
    todos(base, 'thead,thead tr,th').forEach(function (e) { if (!livre(e)) return; var c = corDoFundo(getComputedStyle(e)); if (c && luz(c) < 0.42) plano.push([e, 'pk-y', {}]); });
    pintar(plano); plano = [];

    /* 2. texto solto em cima da parede ganha chapa */
    var fracos = [], textos = [], vistos = [];
    var pilha = document.createTreeWalker(base, NodeFilter.SHOW_ELEMENT, { acceptNode: function (e) { return e.matches(PAPEL) || /^(SCRIPT|STYLE|TEMPLATE|OPTION|SELECT|TEXTAREA|IFRAME|VIDEO)$/.test(e.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    if (base !== document.body && (temTexto(base) && livre(base))) textos.push(base);
    while (pilha.nextNode()) if (temTexto(pilha.currentNode)) textos.push(pilha.currentNode);
    textos.forEach(function (e) {
      if (!e.offsetWidth || chao(e)) return;
      var alvo = e, p = e;
      if (getComputedStyle(e).position === 'fixed') return;
      while ((p = p.parentElement) && p !== document.body && !p.classList.contains('pk-n')) {
        if (p.offsetWidth >= W * 0.94 && p.offsetHeight >= H * 0.6 && W > 700) break;
        if (/^(TR|TBODY|THEAD)$/.test(p.tagName) || getComputedStyle(p).display === 'contents') { alvo = p.closest('table') || p; p = alvo; continue; }
        /* sobe só enquanto a chapa não engole o que já é chapa */
        if (p.querySelector('.pk-c,.pk-s,.pk-r') || p.querySelector(PAPEL.replace(',svg', ''))) break;
        alvo = p;
      }
      if (alvo.offsetWidth >= W * 0.94 && alvo.parentElement === document.body && W > 700) { /* faixa inteira: a chapa vai no bloco de dentro, se houver um só */
        var d = [].filter.call(alvo.children, function (x) { return x.offsetWidth; }); if (d.length === 1 && d[0].offsetWidth < W * 0.94 && d[0].contains(e)) alvo = d[0];
      }
      if (vistos.indexOf(alvo) < 0) vistos.push(alvo);
    });
    vistos.filter(function (a) { return !vistos.some(function (b) { return b !== a && b.contains(a); }); }).forEach(function (a) {
      var cs = getComputedStyle(a), k = 'pk-c pk-l' + (escura ? ' pk-g' : '');
      if (parseFloat(cs.paddingLeft) < 9 || parseFloat(cs.paddingRight) < 9) k += ' pk-q';
      if (parseFloat(cs.paddingTop) < 7 || parseFloat(cs.paddingBottom) < 7) k += ' pk-v';
      plano.push([a, k, {}]);
    });
    pintar(plano); plano = [];

    /* 3. letra fraca em cima do metal: escurece ou clareia; títulos com a letra da Início */
    textos.forEach(function (e) {
      if (/^H[1-3]$/.test(e.tagName)) plano.push([e, 'pk-h', {}]);
      if (e.classList.contains('pk-o')) return;
      var b = chao(e); if (!b) b = escura ? [40, 45, 50] : [180, 185, 190]; if (typeof b === 'string') return;
      var cs = getComputedStyle(e), c = cor(cs.color); if (!c || cs.webkitBackgroundClip === 'text' || contraste(c, b) >= 4.6) return;
      var n = luz(b) > 0.45 ? 0 : 255, r = c; for (var i = 1; i < 11 && contraste(r, b) < 4.8; i++) r = mix(c, n, 1 - i / 10);
      plano.push([e, 'pk-x', { '--px': rgb(r) }]);
    });
    pintar(plano);
    raiz.classList.remove('pk-medir');
  }
  function furos(cs, w, h, solto) { return w > 220 && h > 70 && parseFloat(cs.paddingTop) >= 14 && parseFloat(cs.paddingLeft) >= 14 ? ' pk-p' : parseFloat(cs.paddingLeft) < 5 && solto ? ' pk-q' : ''; }
  function parede() {
    var b = document.body; raiz.classList.remove('pk-w', 'pk-e'); b.classList.remove('pk-n', 'pk-d');
    var c = corDoFundo(getComputedStyle(b)) || corDoFundo(getComputedStyle(raiz));
    if (!c) { var m = [].filter.call(b.children, function (e) { return e.offsetWidth > innerWidth * 0.94 && e.offsetHeight > innerHeight * 0.6; })[0]; c = m && corDoFundo(getComputedStyle(m)); }
    escura = !!c && luz(c) < 0.4;
    ['::before', '::after'].forEach(function (q) { var s = getComputedStyle(b, q); if (s.content !== 'none' && /^(fixed|absolute)$/.test(s.position)) b.classList.add('pk-d'); });
    raiz.classList.add('pk-w'); if (escura) raiz.classList.add('pk-e'); b.classList.add('pk-n');
  }
  function topo() {
    var t = [].slice.call(document.querySelectorAll('header,#fc-barra,.topo,.topbar,.cabecalho,.header')).filter(livre);
    for (var i = 0; i < t.length; i++) {
      var e = t[i], cs = getComputedStyle(e), c = corDoFundo(cs), r = e.getBoundingClientRect();
      if (!c || e.parentElement.closest('.pk-r') || /url\(/.test(cs.backgroundImage) || r.width < innerWidth * 0.6 || r.height > 320) continue;
      e.classList.add('pk-r'); if (luz(c) < 0.55) e.classList.add('pk-g');
    }
  }
  var obs, fila = [], esp = 0, vis = new WeakMap(), OPC = { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-theme', 'aria-pressed', 'aria-selected', 'disabled', 'hidden', 'open', 'style'] };
  function rodar() {
    esp = 0; var l = fila; fila = [];
    if (l.indexOf(document.body) > -1 || l.length > 60) l = [document.body];
    l = l.filter(function (e, i) { return e.isConnected && l.indexOf(e) === i && !l.some(function (o) { return o !== e && o.contains(e); }); });
    obs.disconnect();
    /* a página não pode pular de lugar enquanto se veste: guarda o que está na tela e volta a ele */
    var no = scrollY > 0 && document.elementFromPoint(innerWidth / 2, innerHeight / 3), y0 = no && no !== raiz && no !== document.body ? no.getBoundingClientRect().top : null;
    raiz.classList.add('pk-parada');
    try { l.forEach(vestir); } catch (er) { raiz.classList.remove('pk-medir'); }
    if (y0 !== null && no.isConnected) { var dy = no.getBoundingClientRect().top - y0; if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: 'instant' }); }
    raiz.classList.remove('pk-parada');
    obs.observe(raiz, OPC);
  }
  function pedir(e) { fila.push(e); if (!esp) esp = setTimeout(rodar, 90); }
  function ligar() {
    var f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@500;600;700&display=swap'; document.head.appendChild(f);
    document.head.appendChild(st);
    obs = new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        var e = m.target;
        if (m.type === 'childList') { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 && !/^(SCRIPT|STYLE|LINK)$/.test(n.tagName)) pedir(document.body.contains(n) ? n : document.body); else if (n.nodeType === 3 && e !== document.head && e.classList && !e.classList.contains('pk-x')) pedir(e); }); }
        else if (m.attributeName === 'style') { /* só interessa quando algo aparece ou some */
          var d = e.style && e.style.display, a = vis.get(e); vis.set(e, d); if (a !== d && d !== 'none' && (a !== undefined || d) && document.body.contains(e)) pedir(e); }
        else pedir(e === raiz ? document.body : e);
      });
    });
    [].forEach.call(document.querySelectorAll('[style*=display]'), function (e) { vis.set(e, e.style.display); });
    fila = [document.body]; rodar();
    function pronto() { pedir(document.body); setTimeout(marca, 300); }
    if (document.readyState === 'complete') setTimeout(pronto, 0); else window.addEventListener('load', pronto);
    /* página aberta num ponto certo (#capitulo): o visual muda as alturas, então volta ao ponto, se a pessoa ainda não mexeu */
    var mexeu = false; ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (n) { window.addEventListener(n, function () { mexeu = true; }, { passive: true, once: true }); });
    function marca() { var e = null; try { e = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (er) { } if (e && !mexeu && e.offsetWidth) e.scrollIntoView({ behavior: 'instant', block: 'start' }); }
  }
  if (document.body) ligar(); else document.addEventListener('DOMContentLoaded', ligar);
})();
