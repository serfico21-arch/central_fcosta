/* RECIBOS DE LOCAÇÃO — FCosta
   Recebe o PDF do recibo que a Central envia e guarda na pasta
   "Recibos de Locação", numa subpasta com o nome do inquilino.
   Só GUARDA: não lê, não mostra e não apaga nada do Drive.
   Só enxerga os arquivos que ele mesmo criou (permissão drive.file).
   O endereço deste programa é secreto: não publicar nem mandar a ninguém. */
var PASTA = 'Recibos de Locação';
var CENTRAL = 'https://serfico21-arch.github.io/central_fcosta/recibos.html';
var TIPO_PASTA = 'application/vnd.google-apps.folder';

function doGet() {
  var u = ScriptApp.getService().getUrl();
  return HtmlService.createHtmlOutput(
    '<div style="font:20px/1.5 Arial,sans-serif;max-width:520px;margin:40px auto;text-align:center">' +
    '<h2>📁 Recibos de Locação</h2><p>Falta só um toque:</p>' +
    '<a target="_top" style="display:inline-block;background:#198754;color:#fff;padding:18px 28px;border-radius:12px;text-decoration:none;font-weight:bold" href="' +
    CENTRAL + '#pasta=' + encodeURIComponent(u) + '">✅ Ligar na Central</a></div>'
  ).setTitle('Recibos de Locação').addMetaTag('viewport', 'width=device-width,initial-scale=1');
}

function doPost(e) {
  var trava = LockService.getScriptLock();
  try {
    trava.waitLock(25000);
    var d = JSON.parse(e.postData.contents);
    if (d.teste) return resposta({ ok: true, pasta: link(acharPasta(PASTA, null)) });
    var chave = String(d.chave || '').slice(0, 90), nome = limpo(d.nome, 140), inq = limpo(d.inquilino, 80);
    var bytes = Utilities.base64Decode(String(d.pdf || ''));
    if (!chave || !nome || bytes.length < 500 || bytes.length > 10000000 ||
        String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== '%PDF') throw new Error('PDF inválido');
    var raiz = acharPasta(PASTA, null), dest = acharPasta(inq || 'Sem nome', raiz);
    var blob = Utilities.newBlob(bytes, 'application/pdf', nome + '.pdf');
    var ja = Drive.Files.list({
      q: "trashed=false and appProperties has { key='chave' and value='" + aspas(chave) + "' }",
      fields: 'files(id)', pageSize: 1
    }).files;
    // mesmo recibo de novo: atualiza o arquivo que já existe, sem criar repetido
    if (ja && ja.length) Drive.Files.update({ name: nome + '.pdf' }, ja[0].id, blob);
    else Drive.Files.create({ name: nome + '.pdf', parents: [dest], appProperties: { chave: chave } }, blob);
    return resposta({ ok: true, pasta: link(raiz) });
  } catch (err) {
    return resposta({ ok: false, erro: String(err && err.message || err) });
  } finally { try { trava.releaseLock(); } catch (x) {} }
}

function acharPasta(nome, mae) {
  var q = "trashed=false and mimeType='" + TIPO_PASTA + "' and name='" + aspas(nome) + "'" +
    (mae ? " and '" + mae + "' in parents" : " and 'root' in parents");
  var l = Drive.Files.list({ q: q, fields: 'files(id)', pageSize: 1, orderBy: 'createdTime' }).files;
  if (l && l.length) return l[0].id;
  var m = { name: nome, mimeType: TIPO_PASTA };
  if (mae) m.parents = [mae];
  return Drive.Files.create(m).id;
}
function link(id) { return 'https://drive.google.com/drive/folders/' + id; }
function aspas(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }
function limpo(s, n) { return String(s || '').replace(/[\x00-\x1f\/\\:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function resposta(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
