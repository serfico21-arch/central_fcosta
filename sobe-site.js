/* sobe-site.js — FCosta (30/12/2026)
   O Cloudinary desligou a conta (plano grátis) em 27/12/2026. Agora foto e vídeo vão para o próprio GitHub
   da Central (pasta midia/), que é grátis. Usa o mesmo código do GitHub da TV FCosta (guardado neste aparelho).
   Uso: fcSobe(arquivo, nome, progresso) -> Promise com o endereço do arquivo. */
(function () {
  'use strict';
  if (window.fcSobe) return;
  var REPO = 'serfico21-arch/central_fcosta', BRANCH = 'main', SITE = 'https://serfico21-arch.github.io/central_fcosta/';
  var CHAVE = 'tvfc_gh', MAX = 45 * 1024 * 1024;
  function token() {
    var t = ''; try { t = localStorage.getItem(CHAVE) || ''; } catch (e) {}
    if (t) return t;
    t = (prompt('Para enviar foto ou vídeo, cole aqui o seu código do GitHub (token). Só na primeira vez neste aparelho.\n\n' +
      'Como criar: github.com/settings/personal-access-tokens/new\n• Repository access: central_fcosta\n• Permissions → Contents: Read and write') || '').trim();
    if (t) { try { localStorage.setItem(CHAVE, t); } catch (e) {} }
    return t;
  }
  function limpa(n) { return String(n || 'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'arquivo'; }
  /* foto grande fica com até 1600 px (JPEG), para o site abrir rápido */
  function prepara(bl) {
    if (!/^image\//.test(bl.type || '') || /gif|svg/.test(bl.type)) return Promise.resolve(bl);
    return new Promise(function (ok) {
      var u = URL.createObjectURL(bl), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); ok(bl); };
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(u); cv.toBlob(function (b) { ok(b || bl); }, 'image/jpeg', 0.85);
      };
      im.src = u;
    });
  }
  function base64(bl) {
    return new Promise(function (ok, ruim) {
      var fr = new FileReader();
      fr.onload = function () { ok(String(fr.result).split(',')[1] || ''); };
      fr.onerror = function () { ruim(new Error('não consegui ler o arquivo')); };
      fr.readAsDataURL(bl);
    });
  }
  window.fcSobe = function (arquivo, nome, prog) {
    return prepara(arquivo).then(function (bl) {
      if (bl.size > MAX) throw new Error('arquivo grande demais (mais de 45 MB). Use um vídeo mais curto.');
      var tk = token(); if (!tk) throw new Error('falta o código do GitHub');
      var img = /^image\//.test(bl.type || ''), ext = img ? 'jpg' : ((String(nome).match(/\.([a-z0-9]{2,4})$/i) || [])[1] || 'mp4').toLowerCase();
      if (ext === 'webm' || ext === 'mov') ext = 'mp4';
      var d = new Date(), pasta = 'midia/' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0');
      var caminho = pasta + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '-' + limpa(String(nome).replace(/\.[^.]*$/, '')) + '.' + ext;
      return base64(bl).then(function (b64) {
        return new Promise(function (ok, ruim) {
          var x = new XMLHttpRequest();
          x.open('PUT', 'https://api.github.com/repos/' + REPO + '/contents/' + caminho);
          x.setRequestHeader('Authorization', 'Bearer ' + tk); x.setRequestHeader('Accept', 'application/vnd.github+json');
          x.upload.onprogress = function (e) { if (prog && e.lengthComputable) prog(e.loaded / e.total); };
          x.onload = function () {
            if (x.status === 200 || x.status === 201) return ok(SITE + caminho);
            if (x.status === 401 || x.status === 403 || x.status === 404) { try { localStorage.removeItem(CHAVE); } catch (e) {} }
            var m = ''; try { m = JSON.parse(x.responseText).message; } catch (e) {}
            ruim(new Error('o GitHub não aceitou (' + x.status + (m ? ': ' + m : '') + '). Toque de novo e cole um código novo.'));
          };
          x.onerror = function () { ruim(new Error('sem internet')); };
          x.send(JSON.stringify({ message: 'Central: arquivo enviado (' + limpa(nome) + ')', content: b64, branch: BRANCH }));
        });
      });
    });
  };
})();
