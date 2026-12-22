/* Caixa FCosta: prepara o arquivo do jeito que o WhatsApp aceita, dentro do próprio aparelho.
   Limites da API oficial da Meta (conferidos em 22/12/2026):
     foto       JPG ou PNG até 5 MB
     vídeo      MP4 (H.264 + AAC) até 16 MB
     áudio      MP3, M4A, AAC, AMR ou OGG/Opus mono até 16 MB
     documento  PDF, Word, Excel, PowerPoint ou TXT até 100 MB (aqui 90: o Cloudflare grátis para em 100)
   Foto ou vídeo fora do limite é diminuído; gravação do microfone vira OGG/Opus (mensagem de voz).
   Uso: CaixaMidia.preparar(arquivo, {voz, progresso}) → {blob, mime, tipo, nome, voz} */
window.CaixaMidia = (function () {
  'use strict';
  var MB = 1024 * 1024, LIM = { image: 5 * MB, video: 16 * MB, audio: 16 * MB, document: 90 * MB };
  var OGG = 'audio/ogg; codecs=opus', EXT = {
    pdf: 'application/pdf', txt: 'text/plain', csv: 'text/plain',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  };
  var AUDIO_OK = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', amr: 'audio/amr' };
  function ext(n) { return (String(n || '').match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase(); }
  function trocaExt(n, e) { return String(n || 'arquivo').replace(/\.[^.]*$/, '') + '.' + e; }
  function erro(t) { var e = new Error(t); e.simples = true; return e; }
  function tipoDe(f) {
    var e = ext(f.name), m = String(f.type || '');
    if (EXT[e]) return 'document';
    if (/^image\//.test(m) || /^(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/.test(e)) return 'image';
    if (/^audio\//.test(m) || /^(mp3|m4a|aac|amr|ogg|oga|opus|wav|flac|wma)$/.test(e)) return 'audio';
    if (/^video\//.test(m) || /^(mp4|mov|m4v|webm|mkv|avi|3gp|wmv)$/.test(e)) return 'video';
    return '';
  }
  var lib = null;
  function conversor() { return lib || (lib = import('./libs/mediabunny-1.66.8.min.mjs').catch(function () { lib = null; throw erro('Não carregou o conversor. Confira a internet e tente de novo.'); })); }

  /* ---------- foto ---------- */
  async function foto(f) {
    var jaServe = /^image\/(jpeg|png)$/.test(f.type);
    if (jaServe && f.size <= LIM.image) return { blob: f, mime: f.type, tipo: 'image', nome: f.name };
    var bmp; try { bmp = await createImageBitmap(f); } catch (e) { throw erro('Não consegui abrir esta foto. Salve como JPG e tente de novo.'); }
    for (var lado = 2560; lado >= 1280; lado -= 640) {
      var k = Math.min(1, lado / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      var b = await new Promise(function (r) { c.toBlob(r, 'image/jpeg', 0.88); });
      if (b && b.size <= LIM.image) return { blob: b, mime: 'image/jpeg', tipo: 'image', nome: trocaExt(f.name, 'jpg') };
    }
    throw erro('Esta foto é grande demais.');
  }

  /* ---------- conversão de áudio e vídeo ---------- */
  async function converter(M, entrada, formato, op, precisa, progresso) {
    var saida = new M.Output({ format: formato, target: new M.BufferTarget() });
    var c = await M.Conversion.init(Object.assign({ input: entrada, output: saida, tracks: 'primary', showWarnings: false }, op));
    /* se perder o som ou a imagem no caminho, é melhor avisar do que mandar pela metade */
    var perdeu = precisa.some(function (t) { return c.utilizedTracks.indexOf(t) < 0; });
    if (!c.isValid || perdeu) throw erro('perdeu');
    if (progresso) c.onProgress = function (p) { progresso(p); };
    await c.execute();
    return saida.target.buffer;
  }
  async function paraOgg(f, progresso) {
    var M = await conversor(), ent = new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS });
    try {
      var a = await ent.getPrimaryAudioTrack(); if (!a) throw erro('perdeu');
      var buf = await converter(M, ent, new M.OggOutputFormat(), { video: { discard: true }, audio: { codec: 'opus', numberOfChannels: 1, sampleRate: 48000, bitrate: 32000 } }, [a], progresso);
      return new Blob([buf], { type: OGG });
    } finally { ent.dispose(); }
  }
  async function audio(f, voz, progresso) {
    var e = ext(f.name), mime = AUDIO_OK[e];
    if (!voz && mime) {
      if (f.size > LIM.audio) throw erro('Este áudio passa de 16 MB, o máximo do WhatsApp.');
      return { blob: f, mime: mime, tipo: 'audio', nome: f.name };
    }
    var b;
    try { b = await paraOgg(f, progresso); }
    catch (x) {
      if (voz && /^audio\/mp4/.test(f.type)) return { blob: f, mime: 'audio/mp4', tipo: 'audio', nome: trocaExt(f.name, 'm4a') };
      if (x.simples && x.message !== 'perdeu') throw x;
      throw erro('Não consegui preparar este áudio. Tente em MP3.');
    }
    if (b.size > LIM.audio) throw erro('Este áudio é comprido demais: passa de 16 MB.');
    return { blob: b, mime: OGG, tipo: 'audio', nome: trocaExt(f.name, 'ogg'), voz: !!voz };
  }
  async function video(f, progresso) {
    var M = await conversor(), ent = new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS });
    try {
      var v, a, dur, larg, alt;
      try {
        v = await ent.getPrimaryVideoTrack(); a = await ent.getPrimaryAudioTrack(); dur = await ent.computeDuration();
        larg = await v.getDisplayWidth(); alt = await v.getDisplayHeight();
      } catch (e) { throw erro('Não consegui abrir este vídeo. Tente um vídeo em MP4.'); }
      var aac = a && (await a.getCodec()) === 'aac', h264 = (await v.getCodec()) === 'avc' && (!a || aac);
      /* Vídeo que já serve: só arruma por dentro, sem perder qualidade (imagem antes do som, índice no começo).
         Vídeo de celular e de editor às vezes grava o som primeiro, e a Meta recusa:
         erro 131053 "No video stream found in given video file". */
      if (h264 && f.size <= LIM.video) {
        try {
          var arrumado = await converter(M, ent, new M.Mp4OutputFormat({ fastStart: 'in-memory' }), {}, a ? [v, a] : [v], progresso);
          if (arrumado.byteLength <= LIM.video) return { blob: new Blob([arrumado], { type: 'video/mp4' }), mime: 'video/mp4', tipo: 'video', nome: trocaExt(f.name, 'mp4') };
        } catch (e) { /* não deu para só arrumar: refaz o vídeo abaixo */ }
      }
      /* a qualidade cabe no tempo do vídeo: 14 MB no total, com folga até os 16 */
      /* som que já é AAC vai igual (nem todo navegador sabe criar AAC) */
      var taxaSom = aac ? (await a.computePacketStats(500)).averageBitrate || 128000 : a ? 96000 : 0;
      for (var meta = 14; meta >= 10; meta -= 4) {
        var taxa = Math.min(2500000, Math.floor(meta * MB * 8 / dur - taxaSom));
        if (taxa < 300000) throw erro('Este vídeo tem ' + Math.round(dur / 60) + ' minutos. Para caber nos 16 MB do WhatsApp, ele precisa ter até 5 minutos. Mande o link do vídeo ou corte um pedaço.');
        var lado = taxa >= 1500000 ? 1280 : taxa >= 700000 ? 960 : 640, k = Math.min(1, lado / Math.max(larg, alt));
        var op = { video: { codec: 'avc', width: Math.round(larg * k / 2) * 2, height: Math.round(alt * k / 2) * 2, fit: 'fill', frameRate: 30, bitrate: taxa, forceTranscode: true, allowRotationMetadata: false } };
        if (a && !aac) op.audio = { codec: 'aac', numberOfChannels: 2, sampleRate: 48000, bitrate: taxaSom };
        var buf;
        try { buf = await converter(M, ent, new M.Mp4OutputFormat({ fastStart: 'in-memory' }), op, a ? [v, a] : [v], progresso); }
        catch (e) { throw erro('Este aparelho não conseguiu diminuir o vídeo. Tente no Chrome do computador ou mande um MP4 de até 16 MB.'); }
        if (buf.byteLength <= LIM.video) return { blob: new Blob([buf], { type: 'video/mp4' }), mime: 'video/mp4', tipo: 'video', nome: trocaExt(f.name, 'mp4') };
      }
      throw erro('Não consegui deixar este vídeo menor que 16 MB.');
    } finally { ent.dispose(); }
  }
  function documento(f) {
    if (f.size > LIM.document) throw erro('Este arquivo passa de 90 MB. Mande um link do Google Drive.');
    return { blob: f, mime: EXT[ext(f.name)], tipo: 'document', nome: f.name };
  }
  async function preparar(f, op) {
    op = op || {}; if (!f.size) throw erro('Este arquivo está vazio.');
    var t = op.voz ? 'audio' : tipoDe(f);
    if (t === 'image') return foto(f);
    if (t === 'video') return video(f, op.progresso);
    if (t === 'audio') return audio(f, op.voz, op.progresso);
    if (t === 'document') return documento(f);
    throw erro('O WhatsApp não aceita este tipo de arquivo. Pode mandar foto, vídeo, áudio, PDF, Word, Excel ou PowerPoint.');
  }
  return { preparar: preparar, tipoDe: tipoDe };
})();
