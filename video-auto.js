/* ═══════════════════════════════════════════════════════════════════
   video-auto.js — Vídeo automático do imóvel (Central v207, 23/12/2026)
   Escolhe um imóvel do site (Firebase do Painel ADM, só leitura) e faz sozinho
   um vídeo em pé (1080x1920) com fotos, preço, bairro, WhatsApp, CRECI e música.
   É o mesmo desenho do robô do dia (.github/robo/video-imovel.mjs), refeito para
   rodar no navegador. Não gasta I.A. e não posta nada: só cria o arquivo.

   ONDE APARECE: o botão entra sozinho nas páginas da lista LUGARES, aqui embaixo.
   Para pôr em outra página: acrescente a página na lista e o <script src="video-auto.js" defer>.
   Um botão com data-video-auto="ID DO IMÓVEL" abre direto naquele imóvel.
   AJUDA: tempo de cada foto = CENA. Tela final = FINAL. Quantas fotos = MAXFOTOS.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.FCVideo) return;
  var LUGARES = { /* página: [seletor, onde entra] */
    'tour-imoveis.html': ['.wrap > .grid', 'beforebegin'],
    'tour-aereo.html': ['.wrap > .grid', 'beforebegin'],
    'voo-globo.html': ['.wrap > .grid', 'beforebegin'],
    'video-em-fotos.html': ['.wrap > .card', 'beforebegin'],
    'vitrine-fcosta.html': ['main', 'afterbegin'],
    'modelo-i-a.html': ['.panel[data-panel="2"] > div', 'afterend'],
    'gravador-teleprompter.html': ['#p-roteiro', 'beforeend']
  };
  var W = 1080, H = 1920, FPS = 30, CENA = 3.6, FINAL = 5, TROCA = 0.5, MAXFOTOS = 5;
  var OURO = '#F2C14E', AZUL = '#0B1B33', LETRA = 'Inter, "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif';
  var DB = 'https://fcosta2026-847c3-default-rtdb.firebaseio.com', SITE = 'https://fcostacorretor.com';
  var meu = document.currentScript && document.currentScript.src, BASE = meu ? meu.replace(/[^\/]*$/, '') : './';
  var CFG = { nome: 'Sérgio Costa', creci: 'CRECI-SP 294791-F', whats: '11993509109' };
  try { var cf = JSON.parse(localStorage.getItem('pub2_fcosta') || 'null'); if (cf && cf.cfg) ['nome', 'creci', 'whats'].forEach(function (k) { if (cf.cfg[k]) CFG[k] = cf.cfg[k]; }); } catch (e) {}

  /* ===== Imóveis (mesmo banco e mesma regra do Divulgar em Tudo) ===== */
  function arr(v) { return Array.isArray(v) ? v : Object.keys(v || {}).map(function (k) { return v[k]; }); }
  function achaFotos(d) {
    var out = [];
    function add(u) { if (typeof u === 'string' && /^https?:\/\/\S+$/.test(u) && !/\.(mp4|mov|webm|pdf)(\?|$)/i.test(u) && !/supabase\.co\//i.test(u) && out.indexOf(u) < 0) out.push(u); }
    add(d.fotoDestaque); arr(d.fotos).forEach(function (f) { if (f && typeof f === 'object') add(f.url || f.src); else add(f); });
    ['foto', 'imagem', 'capa'].forEach(function (k) { add(d[k]); }); return out;
  }
  function norm(id, d) {
    var slug = String(d.slug || '').replace(/^\/+|\/+$/g, '');
    return { id: id, codigo: d.codigo || '', titulo: d.titulo || 'Imóvel', status: d.status || 'venda', preco: d.preco == null ? '' : d.preco, area: d.area || '',
      quartos: +d.quartos || 0, banheiros: +d.banheiros || 0, vagas: +d.vagas || 0, bairro: d.bairro || '', cidade: d.cidade || '', fotos: achaFotos(d), destaque: !!d.destaque,
      atualizado: d.atualizado || '', link: /^[a-z0-9-]+$/i.test(slug) ? SITE + '/' + slug + '/' : SITE + '/imovel?id=' + encodeURIComponent(id) };
  }
  /* mesmo tamanho de foto que o robô usa (w_1080): o Cloudinary reaproveita e não gasta a cota de novo */
  function cloud(u, w) { return u && u.indexOf('res.cloudinary.com') > -1 && u.indexOf('/upload/') > -1 ? u.replace('/upload/', '/upload/f_jpg,q_auto,w_' + w + '/') : u; }
  async function buscar() {
    try {
      var r = await fetch(DB + '/fcosta_imoveis.json', { cache: 'no-store' }); if (!r.ok) throw 0;
      var d = (await r.json()) || {};
      return Object.keys(d).filter(function (k) { var x = d[k]; return x && typeof x === 'object' && x.publicado !== false && x._del !== true && x._excluido !== true && x.status !== 'panfleto' && x.status !== 'vendido'; })
        .map(function (k) { return norm(k, d[k]); }).sort(function (a, b) { return (b.destaque - a.destaque) || String(b.atualizado).localeCompare(String(a.atualizado)); });
    } catch (e) {
      try { var c = JSON.parse(localStorage.getItem('pub2_imoveis') || 'null'); if (c && c.l && c.l.length) return c.l.map(function (x) { return norm(x.id, x); }); } catch (x) {}
      throw new Error('Não consegui buscar os imóveis. Confira a internet.');
    }
  }
  function money(p) {
    if (p === '' || p == null) return 'Consulte';
    if (typeof p === 'number') return p.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    p = String(p).trim(); if (/^\d+(\.\d{1,2})?$/.test(p)) return money(Number(p));
    return /^R\$/.test(p) || !/\d/.test(p) ? p : 'R$ ' + p;
  }
  function preco(i) { return money(i.preco).replace(/\u00a0/g, ' ').replace(/,00$/, '') + (i.status === 'aluguel' && /\d/.test(String(i.preco)) ? '/mês' : ''); }
  function onde(i) { return [i.bairro, i.cidade].filter(Boolean).join(' – ').replace(/(^|\s)(?!(?:d[aeo]s?|e)\s)[a-zà-ú]/g, function (m) { return m.toUpperCase(); }).replace(/\s*[–—-]\s*SP\.?$/i, '/SP').replace(/\.$/, ''); }
  function plural(n, s) { return n ? n + ' ' + s + (n > 1 ? 's' : '') : ''; }
  function feats(i) { return [plural(i.quartos, 'quarto'), plural(i.banheiros, 'banheiro'), plural(i.vagas, 'vaga'), i.area && String(i.area) + (/m/i.test(String(i.area)) ? '' : ' m²')].filter(Boolean); }
  function fone() { var d = String(CFG.whats || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d; }
  function negocio(i) { return i.status === 'aluguel' ? 'PARA ALUGAR' : i.status === 'lancamento' ? 'LANÇAMENTO' : 'À VENDA'; }
  function semEmoji(s) { return String(s || '').replace(/[\u200d\ufe0f\u2600-\u27bf]|[\ud83c-\ud83e][\udc00-\udfff]/g, '').replace(/\s+/g, ' ').trim(); }
  /* tira do título: **negrito**, "Ref: FCV006", "| Código FCV010" e "– FCV003" (o código já aparece no final) */
  function titulo(i) { return semEmoji(i.titulo).replace(/\*+/g, '').replace(/\s*[–—|(-]?\s*(?:(?:ref|c[óo]d(?:igo)?)\.?\s*:?\s*)?FC[A-Z]*\d+\)?\s*$/i, '').trim() || 'Imóvel'; }
  function legenda(i) {
    var f = feats(i);
    return ['🏠 ' + titulo(i), '', onde(i) && '📍 ' + onde(i), '💰 ' + preco(i), f.length && '🛏️ ' + f.join(' · '), '', '👉 Fotos e detalhes: ' + i.link, '💬 WhatsApp: ' + fone(), '',
      CFG.nome + ' · ' + CFG.creci + (i.codigo ? ' · Cód. ' + i.codigo : '')].filter(function (x) { return x !== false && x !== 0; }).join('\n').replace(/\n{3,}/g, '\n\n');
  }

  /* ===== Desenho das cenas ===== */
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function fonte(tam, fino) { return (fino ? 500 : 700) + ' ' + tam + 'px ' + LETRA; }
  /* escreve no centro e diminui a letra até caber */
  function escreve(g, t, y, o) {
    var tam = o.tam; if (!t) return;
    do { g.font = fonte(tam, o.fino); tam -= 2; } while (g.measureText(t).width > 940 && tam > 24);
    tam += 2; g.textAlign = 'center'; g.textBaseline = 'middle';
    var cy = y + tam / 2;
    if (o.caixa) { var w = g.measureText(t).width + 48, h = tam + 40; g.fillStyle = o.caixa; g.fillRect((W - w) / 2, cy - h / 2, w, h); }
    else { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3; }
    g.fillStyle = o.cor || '#fff'; g.fillText(t, W / 2, cy + tam * 0.04);
    g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0;
  }
  function quebra(g, t, tam, max) {
    var l = [], a = ''; g.font = fonte(tam);
    t.split(' ').forEach(function (p) { if (a && g.measureText(a + ' ' + p).width > 940) { l.push(a); a = p; } else a = a ? a + ' ' + p : p; });
    if (a) l.push(a);
    if (l.length > max) { l.length = max; l[max - 1] = l[max - 1].replace(/(\s+(e|de|da|do|com|em|a|o|para))?[\s,–-]*$/i, '') + '…'; }
    return l;
  }
  function cena(i, foto, k, logo, mascote) {
    var c = tela(W, H), g = c.getContext('2d'), m = tela(27, 48), mg = m.getContext('2d'), e = Math.max(27 / foto.width, 48 / foto.height);
    /* fundo: a própria foto borrada e escura (encolhe e estica: funciona em todo navegador) */
    mg.imageSmoothingQuality = 'high'; mg.drawImage(foto, (27 - foto.width * e) / 2, (48 - foto.height * e) / 2, foto.width * e, foto.height * e);
    var m2 = tela(270, 480), g2 = m2.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(m, 0, 0, 270, 480);
    g.imageSmoothingQuality = 'high'; g.drawImage(m2, 0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, H);
    escreve(g, negocio(i), 262, { tam: 44, cor: AZUL, caixa: OURO });
    quebra(g, titulo(i), 54, 3).forEach(function (l, n) { escreve(g, l, 350 + n * 66, { tam: 54 }); });
    var f = feats(i), v = k % 5; if (v === 2 && !f.length) v = 1;
    if (v === 0) { escreve(g, preco(i), 1400, { tam: 84, cor: OURO }); escreve(g, onde(i), 1510, { tam: 42, fino: 1 }); }
    else if (v === 1) quebra(g, onde(i), 56, 2).forEach(function (l, n) { escreve(g, l, 1400 + n * 70, { tam: 56 }); });
    else if (v === 2) f.slice(0, 4).forEach(function (l, n) { escreve(g, l, 1385 + n * 66, { tam: 50 }); });
    else if (v === 3) escreve(g, preco(i), 1400, { tam: 84, cor: OURO });
    else { escreve(g, 'Agende sua visita', 1400, { tam: 60 }); escreve(g, 'Chame no WhatsApp', 1490, { tam: 44, fino: 1 }); }
    var s = Math.min(W / foto.width, 780 / foto.height), w = foto.width * s, h = foto.height * s; /* foto inteira, sem cortar */
    if (logo && mascote) g.drawImage(logo, W - 270, 1640, 230, 230); /* a logo vai sempre junto do Costinha, e maior que ele */
    return { fundo: c, mascote: logo && mascote, pose: k ? 2 - k % 2 : 0, mx: 36, my: 1660, mt: 205, foto: foto, x: (W - w) / 2, y: 570 + (780 - h) / 2, w: w, h: h, abre: k % 2 === 0 };
  }
  function cenaFinal(i, logo, mascote) { /* logo grande em cima; Costinha pequeno embaixo, dando tchau */
    var c = tela(W, H), g = c.getContext('2d'); g.fillStyle = AZUL; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
    if (logo) g.drawImage(logo, (W - 480) / 2, 350, 480, 480);
    escreve(g, 'Gostou deste imóvel?', 900, { tam: 68 }); escreve(g, 'Fale comigo no WhatsApp', 1000, { tam: 48, fino: 1 });
    escreve(g, fone(), 1100, { tam: 82, cor: AZUL, caixa: OURO }); escreve(g, CFG.nome + ' · ' + CFG.creci, 1270, { tam: 40, fino: 1 });
    if (i.codigo) escreve(g, 'Cód. ' + i.codigo, 1335, { tam: 40, fino: 1 });
    return { fundo: c, mascote: mascote, pose: 3, mx: (W - 260) / 2, my: 1450, mt: 260 };
  }
  function pinta(g, c, t, a) {
    g.globalAlpha = a; g.drawImage(c.fundo, 0, 0);
    if (c.foto) {
      var p = Math.min(1, t / CENA), z = c.abre ? 1 + 0.1 * p : 1.1 - 0.1 * p, sw = c.foto.width / z, sh = c.foto.height / z;
      g.drawImage(c.foto, (c.foto.width - sw) / 2, (c.foto.height - sh) / 2, sw, sh, c.x, c.y, c.w, c.h);
    }
    /* costinha-poses.webp: 4 poses (linhas: cumprimenta, aponta, explica, tchau) x 8 quadros de 320 px */
    if (c.mascote) g.drawImage(c.mascote, 320 * (Math.floor(t * 8) % 8), 320 * c.pose, 320, 320, c.mx, c.my, c.mt, c.mt);
    g.globalAlpha = 1;
  }
  function quadro(g, cs, t) {
    var passo = CENA - TROCA, n = Math.min(cs.length - 1, Math.floor(t / passo)), tl = t - n * passo;
    if (n > 0 && tl < TROCA) { pinta(g, cs[n - 1], tl + passo, 1); pinta(g, cs[n], tl, tl / TROCA); } else pinta(g, cs[n], tl, 1);
  }
  /* música calma feita aqui mesmo: sem direitos autorais de ninguém */
  function musica(seg) {
    var sr = 48000, n = Math.floor(seg * sr), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }), d = b.getChannelData(0), P = 2 * Math.PI, k;
    var ac = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 392]];
    function nota(t0, f, dur, vol) {
      var a = Math.floor(t0 * sr), z = Math.min(n, a + Math.floor(dur * sr));
      for (var k = a; k < z; k++) { var t = (k - a) / sr; d[k] += vol * Math.min(1, t / 0.015) * Math.exp(-t * 2.2) * Math.min(1, (dur - t) / 0.05) * (Math.sin(P * f * t) + 0.3 * Math.sin(2 * P * f * t) + 0.1 * Math.sin(3 * P * f * t)); }
    }
    for (var t = 0, c = 0; t < seg; t += 2.4, c++) { var a = ac[c % 4]; nota(t, a[0] / 2, 2.4, 0.22); [0, 1, 2, 3, 2, 1, 2, 3].forEach(function (q, x) { nota(t + x * 0.3, a[q] * (x > 3 ? 2 : 1), 1.6, 0.13); }); }
    for (k = 0; k < n; k++) { var s = k / sr; d[k] = Math.max(-1, Math.min(1, d[k])) * Math.min(1, s / 0.8, (seg - s) / 1.5); }
    b.copyToChannel(d, 1); return b;
  }

  /* ===== Fazer o arquivo =====
     1º) MP4 rápido (WebCodecs). 2º) gravar tocando, para navegador que não faz som AAC. 3º) MP4 com som Opus, com aviso. */
  var lib = null;
  function carregaLib() { return lib || (lib = import(BASE + 'libs/mediabunny-1.66.8.min.mjs').catch(function () { lib = null; throw new Error('Não carregou uma parte da página. Confira a internet e tente de novo.'); })); }
  function respira() { return new Promise(function (r) { var c = new MessageChannel(); c.port1.onmessage = function () { c.port1.close(); r(); }; c.port2.postMessage(0); }); }
  function parou(v) { if (v.parar) { var e = new Error('parou'); e.parou = true; throw e; } }
  async function rapido(M, audio, cs, total, som, v, passo) {
    var cv = tela(W, H), g = cv.getContext('2d', { alpha: false }), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    var vs = new M.CanvasSource(cv, { codec: 'avc', bitrate: 5e6, keyFrameInterval: 2 }), as = new M.AudioBufferSource({ codec: audio, bitrate: 128e3 });
    out.addVideoTrack(vs, { frameRate: FPS }); out.addAudioTrack(as);
    try {
      await out.start(); await as.add(som); as.close();
      for (var f = 0, n = Math.round(total * FPS); f < n; f++) {
        parou(v); quadro(g, cs, f / FPS); await vs.add(f / FPS, 1 / FPS);
        if (f % 10 === 0) { passo(f / n); await respira(); }
      }
      vs.close(); await out.finalize();
    } catch (e) { try { await out.cancel(); } catch (x) {} throw e; }
    return new Blob([out.target.buffer], { type: 'video/mp4' });
  }
  function gravando(mime, ac, cs, total, som, v, passo) {
    return new Promise(function (ok, ruim) {
      var cv = tela(W, H), g = cv.getContext('2d', { alpha: false }); quadro(g, cs, 0);
      var st = cv.captureStream(FPS), dest = ac.createMediaStreamDestination(), src = ac.createBufferSource(), pedacos = [], erro = null, ini, tm;
      src.buffer = som; src.connect(dest); dest.stream.getAudioTracks().forEach(function (t) { st.addTrack(t); });
      var mr = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: 5e6, audioBitsPerSecond: 128e3 });
      function fim() { clearInterval(tm); if (mr.state !== 'inactive') mr.stop(); }
      mr.ondataavailable = function (e) { if (e.data.size) pedacos.push(e.data); };
      mr.onerror = function () { erro = new Error('A gravação parou no meio. Tente de novo.'); fim(); };
      mr.onstop = function () { try { src.stop(); } catch (e) {} st.getTracks().forEach(function (t) { t.stop(); }); if (erro) ruim(erro); else ok(new Blob(pedacos, { type: mime.split(';')[0] })); };
      mr.start(1000); src.start(); ini = performance.now();
      tm = setInterval(function () {
        var t = (performance.now() - ini) / 1000;
        try { parou(v); } catch (e) { erro = e; }
        if (!erro && document.hidden) erro = new Error('A tela saiu da frente e a gravação parou. Tente de novo e deixe esta tela aberta.');
        if (erro || t >= total) return fim();
        quadro(g, cs, t); passo(t / total);
      }, 1000 / FPS);
    });
  }
  async function baixaFoto(u) { var r = await fetch(cloud(u, 1080)); if (!r.ok) throw 0; return createImageBitmap(await r.blob()); }
  async function fazer(i, v, ac, passo) {
    passo(0, '📷 Buscando as fotos…');
    var fotos = [], u, k;
    for (k = 0; k < i.fotos.length && fotos.length < MAXFOTOS; k++) { parou(v); try { u = await baixaFoto(i.fotos[k]); fotos.push(u); } catch (e) { /* foto com defeito: usa a próxima */ } }
    parou(v);
    if (!fotos.length) throw new Error(i.fotos.length ? 'Não consegui abrir as fotos. Confira a internet e tente de novo.' : 'Este imóvel não tem fotos no site.');
    var logo = null; try { logo = await createImageBitmap(await (await fetch(BASE + 'sen_fundo_logo.png')).blob()); } catch (e) {}
    var mascote = null; try { var rm = await fetch(BASE + 'costinha-poses.webp?v=1'); if (rm.ok) mascote = await createImageBitmap(await rm.blob()); } catch (e) {}
    var cs = fotos.map(function (f, n) { return cena(i, f, n, logo, mascote); }).concat([cenaFinal(i, logo, mascote)]), total = fotos.length * (CENA - TROCA) + FINAL, som = musica(total);
    function p(x) { passo(x, '🎬 Montando o vídeo…'); }
    try {
      var M = null, avc = false, aac = false, opus = false, mp4 = '', outro = '';
      if (window.VideoEncoder && window.AudioEncoder) {
        M = await carregaLib(); avc = await M.canEncodeVideo('avc', { width: W, height: H, bitrate: 5e6 });
        if (avc) { aac = await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 128e3 }); opus = await M.canEncodeAudio('opus', { numberOfChannels: 2, sampleRate: 48000, bitrate: 128e3 }); }
      }
      parou(v);
      if (avc && aac) return { blob: await rapido(M, 'aac', cs, total, som, v, p) };
      if (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream) {
        var serve = function (m) { return MediaRecorder.isTypeSupported(m); };
        mp4 = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2'].filter(serve)[0] || '';
        outro = ['video/webm;codecs=vp9,opus', 'video/webm'].filter(serve)[0] || '';
      }
      if (mp4) return { blob: await gravando(mp4, ac, cs, total, som, v, p) };
      var aviso = 'Este navegador fez um vídeo que pode não abrir em todo celular. Para um vídeo melhor, use o Google Chrome atualizado no computador.';
      if (avc && opus) return { blob: await rapido(M, 'opus', cs, total, som, v, p), aviso: aviso };
      if (outro) return { blob: await gravando(outro, ac, cs, total, som, v, p), aviso: aviso };
      throw new Error('Este navegador não faz vídeo. Abra no Google Chrome atualizado.');
    } finally { fotos.forEach(function (f) { f.close(); }); cs.length = 0; }
  }

  /* ===== Tela ===== */
  var CSS = ':host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}.pg{font:18px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#0d1b2e;background:#f1f5fa}' +
    '.sobre{position:fixed;inset:0;z-index:2147483000;overflow:auto;-webkit-overflow-scrolling:touch}.topo{position:sticky;top:0;z-index:2;background:#1E3A5F;color:#fff;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px}' +
    '.topo div{max-width:640px;margin:0 auto;display:flex;align-items:center;gap:10px}.topo b{flex:1;font-size:20px}.x{min-height:48px;padding:0 16px;border-radius:12px;border:2px solid #fff;background:transparent;color:#fff;font:700 17px system-ui,sans-serif;cursor:pointer}' +
    '.meio{max-width:640px;margin:0 auto;padding:14px 16px calc(30px + env(safe-area-inset-bottom,0px))}.card{background:#fff;border:1px solid #d3dce8;border-radius:16px;padding:16px;margin-bottom:14px}h2{font-size:20px;margin:0 0 8px}p{margin:0 0 10px}.mut{color:#4f5d75;font-size:16px}' +
    'input{width:100%;font:inherit;padding:12px;border:1px solid #94a3b8;border-radius:12px;background:#fff;color:#0d1b2e}.imv{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background:#fff;border:1px solid #d3dce8;border-radius:14px;padding:10px;margin-bottom:8px;cursor:pointer;color:#0d1b2e;font:inherit}' +
    '.imv img,.ph{width:84px;height:64px;object-fit:cover;border-radius:10px;flex:none;background:#d3dce8}.imv b{display:block;font-size:17px}.imv span{font-size:15px;color:#4f5d75}' +
    '.btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:60px;padding:10px 16px;margin-top:10px;border-radius:14px;border:1px solid #94a3b8;background:#fff;color:#0d1b2e;font:700 18px system-ui,sans-serif;text-decoration:none;cursor:pointer;text-align:center}' +
    '.ok{background:#0a7d3b;border-color:#0a7d3b;color:#fff}.az{background:#1E3A5F;border-color:#1E3A5F;color:#fff}video{display:block;width:auto;max-width:100%;max-height:62vh;margin:0 auto;border-radius:12px;background:#000}' +
    '.barra{height:16px;border-radius:8px;background:#d3dce8;overflow:hidden;margin:12px 0}.barra i{display:block;height:100%;width:0;background:#0a7d3b}.av{background:#fff4dd;border:1px solid #f59e0b;color:#5c3600;border-radius:12px;padding:12px;margin:0 0 12px}:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}' +
    /* (v227) mesmo desenho da Início: parede de metal, chapas e teclas */
    '.pg{background:#b4b9be url(fundo-metal-claro.webp) 50% 0/720px 480px}.pg:not(.sobre){background:none}.topo{background:linear-gradient(165deg,#4b5259,#33393f 38%,#23282d);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 3px 6px rgba(0,0,0,.5)}' +
    '.card{border:0;border-radius:12px;background:linear-gradient(170deg,#fbfcfc,#dfe3e6);box-shadow:inset 0 1px 0 #fff,inset 0 -2px 2px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.4),0 4px 7px rgba(0,0,0,.3)}' +
    'input{border:0;background:linear-gradient(180deg,#a9c48d,#cfe2b4 40%);color:#16240f;box-shadow:inset 0 2px 7px rgba(20,40,5,.5),0 0 0 3px #191c20}input::placeholder{color:#3c5230;opacity:1}' +
    '.btn,.imv,.x{border:0;color:#0a101c;background:radial-gradient(130% 120% at 30% 8%,#fff,#c3cbd1 82%);box-shadow:inset 0 1px 0 #fff,inset 0 -3px 4px rgba(0,0,0,.2),0 3px 0 #59616a,0 5px 6px rgba(0,0,0,.45),0 0 0 2px #0c0e11}.btn,.imv{margin-bottom:12px}.btn{min-height:42px;padding:6px 14px;font-size:16px}.x{min-height:36px;padding:0 13px;font-size:15px}.imv span{color:#333c4a}' +
    '.ok{background:radial-gradient(130% 120% at 30% 8%,#c4f9d8,#4fdc8b 82%)}.az{background:radial-gradient(130% 120% at 30% 8%,#c8deff,#5c9bf0 82%)}.btn:active,.imv:active,.x:active{transform:translateY(2px)}.mut{color:#3c4453}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* host: onde a tela é montada; fechar: função, ou nada quando é a página própria */
  function montar(host, idPedido, fechar) {
    var sh = host.attachShadow({ mode: 'open' }), IM = null, busca = '', vez = null, url = '';
    ['keydown', 'keyup', 'keypress', 'input', 'change'].forEach(function (n) { host.addEventListener(n, function (e) { if (e.key !== 'Escape') e.stopPropagation(); }); }); /* não aciona atalhos da página de baixo */
    sh.innerHTML = '<style>' + CSS + '</style><div class="pg' + (fechar ? ' sobre" role="dialog" aria-modal="true" aria-label="Vídeo automático' : '') + '">' +
      (fechar ? '<div class="topo"><div><b>⚡ Vídeo automático</b><button type="button" class="x" data-a="fechar">✕ Fechar</button></div></div>' : '') + '<div class="meio" id="m"></div></div>';
    var m = sh.getElementById('m');
    function limpa() { if (url) { URL.revokeObjectURL(url); url = ''; } }
    function topo() { var p = sh.querySelector('.sobre'); if (p) p.scrollTop = 0; else window.scrollTo(0, 0); }
    function itens() {
      var t = busca.toLowerCase(), l = IM.filter(function (i) { return !t || (i.titulo + ' ' + i.codigo + ' ' + i.bairro + ' ' + i.cidade).toLowerCase().indexOf(t) > -1; });
      return l.map(function (i) { return '<button type="button" class="imv" data-im="' + esc(i.id) + '">' + (i.fotos[0] ? '<img loading="lazy" src="' + esc(cloud(i.fotos[0], 200)) + '" alt="">' : '<span class="ph"></span>') + '<span><b>' + esc(titulo(i)) + '</b>' + esc([i.codigo, onde(i)].filter(Boolean).join(' · ')) + '<br>' + esc(preco(i)) + '</span></button>'; }).join('') || '<p class="mut">Nenhum imóvel encontrado.</p>';
    }
    function lista() {
      limpa(); vez = null;
      m.innerHTML = '<div class="card"><h2>Qual imóvel vai no vídeo?</h2><p class="mut">Toque no imóvel e o vídeo começa a ser feito. As fotos e o preço vêm do site.</p><input id="b" type="search" placeholder="🔎 Procurar (nome, código, bairro)" aria-label="Procurar imóvel" value="' + esc(busca) + '"></div><div id="l">' + itens() + '</div>';
      sh.getElementById('b').oninput = function () { busca = this.value; sh.getElementById('l').innerHTML = itens(); }; topo();
    }
    function cabeca(i) { return '<h2>' + esc(titulo(i)) + '</h2><p class="mut">' + esc([i.codigo, onde(i), preco(i)].filter(Boolean).join(' · ')) + '</p>'; }
    async function comeca(i) {
      if (vez) return; limpa();
      var v = vez = { parar: false, i: i }, ac = null, trava = null;
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} /* tem que nascer no toque (iPhone) */
      m.innerHTML = '<div class="card">' + cabeca(i) + '<p id="s" role="status">⏳ Começando…</p><div class="barra"><i id="p"></i></div><p class="mut">Deixe esta tela aberta até terminar.</p><button type="button" class="btn" data-a="parar">Parar</button></div>'; topo();
      try { trava = await navigator.wakeLock.request('screen'); } catch (e) {}
      try {
        var r = await fazer(i, v, ac, function (x, t) { if (vez !== v) return; sh.getElementById('p').style.width = Math.round(x * 100) + '%'; var s = sh.getElementById('s'); t += x ? ' ' + Math.round(x * 100) + '%' : ''; if (s.textContent !== t) s.textContent = t; });
        if (vez === v) pronto(i, r);
      } catch (e) {
        if (vez === v) { console.warn('Vídeo automático:', e); m.innerHTML = '<div class="card">' + cabeca(i) + '<p class="av" role="alert">⚠️ ' + esc(/^(Este|Não|A |Não)/.test(e && e.message) ? e.message : 'O vídeo não saiu. Tente de novo.') + '</p><button type="button" class="btn ok" data-de="' + esc(i.id) + '">🔄 Tentar de novo</button><button type="button" class="btn" data-a="lista">🏠 Outro imóvel</button></div>'; }
      } finally { if (vez === v) vez = null; if (ac) try { ac.close(); } catch (e) {} if (trava) try { trava.release(); } catch (e) {} }
    }
    function pronto(i, r) {
      url = URL.createObjectURL(r.blob);
      var nome = 'FCOSTA-' + String(i.codigo || 'imovel').replace(/[^\w-]/g, '') + (/webm/.test(r.blob.type) ? '.webm' : '.mp4'), arq = new File([r.blob], nome, { type: r.blob.type }), manda = false;
      try { manda = navigator.canShare && navigator.canShare({ files: [arq] }); } catch (e) {}
      m.innerHTML = '<div class="card"><h2>✅ Vídeo pronto!</h2>' + (r.aviso ? '<p class="av">⚠️ ' + esc(r.aviso) + '</p>' : '') + '<video controls playsinline src="' + url + '"></video><p class="mut" style="margin-top:10px">Assista antes de postar.</p>' +
        '<a class="btn ok" href="' + url + '" download="' + esc(nome) + '">⬇️ Baixar o vídeo</a>' + (manda ? '<button type="button" class="btn az" id="env">📲 Enviar (WhatsApp, Instagram…)</button>' : '') +
        '<button type="button" class="btn" id="leg">📋 Copiar a legenda</button><button type="button" class="btn" data-a="lista">🏠 Fazer de outro imóvel</button></div>'; topo();
      if (manda) sh.getElementById('env').onclick = function () { navigator.share({ files: [arq] }).catch(function () {}); };
      sh.getElementById('leg').onclick = function () { var b = this; copiar(legenda(i)).then(function (ok) { b.textContent = ok ? '✅ Legenda copiada. Agora é só colar.' : '⚠️ Não copiou. Toque de novo.'; setTimeout(function () { b.textContent = '📋 Copiar a legenda'; }, 3000); }); };
    }
    async function copiar(t) {
      try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
      var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok;
    }
    sh.addEventListener('click', function (e) {
      var t = e.target.closest('[data-im],[data-de],[data-a]'); if (!t) return;
      var id = t.dataset.im || t.dataset.de, a = t.dataset.a;
      if (id) { var i = IM.filter(function (x) { return x.id === id; })[0]; if (i) comeca(i); return; }
      if (a === 'fechar') sair(); else if (a === 'recarregar') abre(); else if (a === 'parar' || a === 'lista') { if (vez) vez.parar = true; lista(); }
    });
    function sair() { if (vez) { vez.parar = true; vez = null; } limpa(); if (fechar) fechar(); }
    async function abre() {
      m.innerHTML = '<p role="status">🔄 Buscando os imóveis do site…</p>';
      try { IM = await buscar(); } catch (e) { m.innerHTML = '<div class="card"><p class="av" role="alert">⚠️ ' + esc(e.message) + '</p><button type="button" class="btn ok" data-a="recarregar">🔄 Tentar de novo</button></div>'; return; }
      var i = idPedido && IM.filter(function (x) { return x.id === idPedido || x.codigo === idPedido; })[0];
      if (i) m.innerHTML = '<div class="card">' + cabeca(i) + '<button type="button" class="btn ok" data-de="' + esc(i.id) + '">⚡ Fazer o vídeo deste imóvel</button><button type="button" class="btn" data-a="lista">🏠 Outro imóvel</button></div>';
      else lista();
    }
    abre();
    return { sair: sair, foco: function () { var b = sh.querySelector('.x'); if (b) b.focus(); } };
  }

  var aberto = null;
  function abrir(id) {
    if (aberto) return;
    var h = document.createElement('div'), antes = document.activeElement, rola = document.documentElement.style.overflow;
    function tecla(e) { if (e.key === 'Escape') { e.stopPropagation(); aberto.sair(); } }
    document.body.appendChild(h); document.documentElement.style.overflow = 'hidden'; document.addEventListener('keydown', tecla, true);
    aberto = montar(h, id || '', function () { document.removeEventListener('keydown', tecla, true); h.remove(); document.documentElement.style.overflow = rola; aberto = null; if (antes && antes.focus) antes.focus(); });
    aberto.foco();
  }
  function botao(id) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-video-auto', id || '');
    b.style.cssText = 'all:initial;display:block;box-sizing:border-box;width:100%;min-height:64px;margin:0 0 14px;padding:12px 16px;border-radius:14px;background:#0a7d3b;border:2px solid #34d399;color:#fff;cursor:pointer;font:700 19px/1.35 system-ui,Segoe UI,Arial,sans-serif;text-align:left';
    b.innerHTML = '⚡ Vídeo automático<span style="display:block;font-weight:400;font-size:16px;color:#fff">Escolha um imóvel do site e o vídeo sai pronto.</span>';
    b.onfocus = function () { if (b.matches(':focus-visible')) b.style.outline = '3px solid #f59e0b'; }; b.onblur = function () { b.style.outline = ''; };
    return b;
  }
  window.FCVideo = { imoveis: buscar, abrir: abrir, botao: botao, montar: montar };
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-video-auto]'); if (t) { e.preventDefault(); abrir(t.getAttribute('data-video-auto')); } });
  function entra() {
    var l = LUGARES[(location.pathname.split('/').pop() || '').toLowerCase()], e = l && document.querySelector(l[0]); if (e) e.insertAdjacentElement(l[1], botao());
    var p = document.getElementById('video-auto-aqui'); if (p) montar(p, new URLSearchParams(location.search).get('id') || '');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', entra); else entra();
})();
