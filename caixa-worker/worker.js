/* Caixa de conversas FCosta — recebedor do WhatsApp oficial (Meta Cloud API)
   Roda grátis no Cloudflare Workers. NÃO tem senha nem chave aqui dentro:
   tudo secreto fica nas "Variáveis e segredos" do Worker, que só o Sérgio vê.

   Segredos (Cloudflare › Worker › Configurações › Variáveis e segredos):
     WA_TOKEN       token de acesso da Meta (começa com EAA)
     PHONE_ID       Identificação do número de telefone (Phone number ID)
     VERIFY_TOKEN   palavra que a gente inventa para a Meta confirmar o webhook
     WABA_ID       Identificação da conta do WhatsApp Business (para modelos e envio em massa)
    APP_SECRET     Chave secreta do app (Configurações do app › Básico) — confere que a mensagem veio da Meta
     SENHA_CAIXA    senha que a Caixa na Central pede uma vez em cada aparelho
     TG_TOKEN       (opcional) token do robô do Telegram, criado no @BotFather
     TG_CHAT        (opcional) número da sua conversa com esse robô — avisa quando um cliente NOVO escreve
   Ligação KV (Cloudflare › Worker › Configurações › Ligações): nome CAIXA

   Caminhos:
     GET  /webhook                  a Meta confirma o endereço
     POST /webhook                  a Meta entrega mensagens novas e avisos de entregue/lido
     GET  /api/conversas            lista de conversas (precisa da senha)
     GET  /api/msgs?wa=55119...     mensagens de uma conversa (precisa da senha)
     POST /api/enviar {wa, texto}   responde o cliente (precisa da senha)
     POST /api/subir                sobe um arquivo para a Meta (o arquivo é o corpo do pedido) e devolve o id
     POST /api/enviar-midia         manda foto, vídeo, áudio ou documento {wa, tipo, id, mime, nome, legenda, voz}
     GET  /api/midia?id=...         baixa uma foto, áudio, vídeo ou documento da conversa
     POST /api/lida {wa}            marca como lida na Caixa
    GET/POST /api/regras           robô oficial: saudação, ausência, fluxos, follow up
    POST /api/semrobo {wa,valor}   desliga o robô só para um contato
    GET  /api/modelos              modelos aprovados (para envio em massa)
    POST /api/criar-modelo         pede um modelo novo à Meta
    POST /api/massa                envia um modelo para uma lista (até 20 por vez)
    POST /api/assinar              liga o número (conta WABA_ID) ao webhook deste app
    POST /api/telegram             testa o aviso do Telegram (ou mostra o número para o TG_CHAT)
  Cron (Cloudflare › Worker › Configurações › Gatilhos › Cron, a cada 30 min): follow up automático.
*/
const GRAPH = 'https://graph.facebook.com/v23.0';
const ORIGENS = ['https://serfico21-arch.github.io', 'https://fcostacorretor.com', 'https://www.fcostacorretor.com'];
const MAX_MSGS = 300;

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGENS.includes(o) ? o : ORIGENS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Senha',
    'Vary': 'Origin'
  };
}
function json(req, obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors(req)) });
}
async function hmacOk(env, corpo, assinatura) {
  if (!env.APP_SECRET) return true; /* sem chave configurada: aceita (só no começo, para testar) */
  if (!assinatura || !assinatura.startsWith('sha256=')) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(corpo));
  const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
  const a = hex, b = assinatura.slice(7);
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function senhaOk(req, env) {
  const s = req.headers.get('X-Senha') || '';
  return !!env.SENHA_CAIXA && s.length > 0 && s === env.SENHA_CAIXA;
}
/* Onde guardar: banco D1 (ligação "DB", recomendado: grava na hora, sem limite de 1 gravação por segundo)
   ou, se não tiver D1, o KV antigo (ligação "CAIXA", pode atrasar até 60 s e perder mensagens seguidas) */
let d1pronto = false;
async function prepD1(env) { if (d1pronto) return; await env.DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)').run(); d1pronto = true; }
function loja(env) {
  if (!env.DB) return env.CAIXA;
  return {
    get: async k => { await prepD1(env); const r = await env.DB.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first(); if (r) return r.v; return env.CAIXA ? await env.CAIXA.get(k) : null; },
    put: async (k, v) => { await prepD1(env); await env.DB.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, v).run(); }
  };
}
async function lerJSON(env, k, padrao) { const v = await loja(env).get(k); return v ? JSON.parse(v) : padrao; }

/* guarda uma mensagem e atualiza a lista de conversas. Devolve true se é a 1ª mensagem que este cliente manda na vida */
async function guardar(env, wa, nome, msg) {
  const msgs = await lerJSON(env, 'm:' + wa, []);
  if (msg.id && msgs.some(x => x.id === msg.id)) return false;
  const jaEscreveu = msgs.some(x => x.de === 'cliente');
  msgs.push(msg); while (msgs.length > MAX_MSGS) msgs.shift();
  await loja(env).put('m:' + wa, JSON.stringify(msgs));
  const lista = await lerJSON(env, 'conversas', {});
  const c = lista[wa] || { wa, nome: '', naoLidas: 0 };
  const novo = msg.de === 'cliente' && !jaEscreveu && !c.ultimaCliente;
  if (nome) c.nome = nome;
  c.ultima = (msg.texto || '').slice(0, 120); c.quando = msg.quando; c.de = msg.de;
  if (msg.de === 'cliente') { c.naoLidas = (c.naoLidas || 0) + 1; c.ultimaCliente = msg.quando; }
  if (msg.de === 'eu' && !msg.robo) c.ultimaMinha = msg.quando;
  lista[wa] = c;
  await loja(env).put('conversas', JSON.stringify(lista));
  return novo;
}
function textoDe(m) {
  if (m.type === 'text') return m.text.body;
  if (m.type === 'button') return m.button.text;
  if (m.type === 'interactive') return (m.interactive.button_reply || m.interactive.list_reply || {}).title || '[resposta]';
  if (m.type === 'image') return '[foto]' + (m.image.caption ? ' ' + m.image.caption : '');
  if (m.type === 'audio') return '[áudio]';
  if (m.type === 'video') return '[vídeo]';
  if (m.type === 'document') return '[documento] ' + (m.document.filename || '');
  if (m.type === 'location') return '[localização] ' + (m.location.name || '') + ' ' + m.location.latitude + ',' + m.location.longitude;
  if (m.type === 'sticker') return '[figurinha]';
  return '[' + m.type + ']';
}
/* Foto, áudio, vídeo e documento: guarda só a identificação. O arquivo fica na Meta
   (7 dias os do cliente, 30 dias os que a gente manda) e a Caixa busca quando abre a conversa. */
const TIPOS_MIDIA = ['image', 'video', 'audio', 'document', 'sticker'];
function midiaDe(m) {
  const x = TIPOS_MIDIA.includes(m.type) && m[m.type]; if (!x || !x.id) return undefined;
  return { id: String(x.id), tipo: m.type, mime: x.mime_type || '', nome: x.filename || '', legenda: x.caption || '', voz: !!x.voice };
}
const EXT_MIDIA = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'video/mp4': 'mp4', 'video/3gpp': '3gp',
  'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/amr': 'amr',
  'application/pdf': 'pdf', 'text/plain': 'txt', 'application/msword': 'doc', 'application/vnd.ms-excel': 'xls', 'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx'
};
/* Passa o arquivo direto do navegador para a Meta, sem guardar na memória do Worker (aguenta vídeo e PDF grande) */
async function subirMidia(env, req) {
  const mime = (req.headers.get('Content-Type') || '').trim(), ext = EXT_MIDIA[mime.split(';')[0].trim()];
  const tam = Number(req.headers.get('Content-Length') || 0);
  if (!ext) throw new Error('O WhatsApp não aceita este tipo de arquivo');
  if (!tam || !req.body) throw new Error('Arquivo vazio');
  const lim = 'fcosta' + crypto.randomUUID().replace(/-/g, ''), te = new TextEncoder();
  const campo = (n, v) => '--' + lim + '\r\nContent-Disposition: form-data; name="' + n + '"\r\n\r\n' + v + '\r\n';
  const antes = te.encode(campo('messaging_product', 'whatsapp') + campo('type', mime) + '--' + lim + '\r\nContent-Disposition: form-data; name="file"; filename="arquivo.' + ext + '"\r\nContent-Type: ' + mime + '\r\n\r\n');
  const depois = te.encode('\r\n--' + lim + '--\r\n');
  const { readable, writable } = new FixedLengthStream(antes.length + tam + depois.length);
  const passar = (async () => {
    let w = writable.getWriter(); await w.write(antes); w.releaseLock();
    await req.body.pipeTo(writable, { preventClose: true });
    w = writable.getWriter(); await w.write(depois); await w.close();
  })();
  passar.catch(() => {}); /* se a Meta recusar no meio, vale o erro dela */
  const r = await fetch(GRAPH + '/' + env.PHONE_ID + '/media', { method: 'POST', headers: { 'Authorization': 'Bearer ' + env.WA_TOKEN, 'Content-Type': 'multipart/form-data; boundary=' + lim }, body: readable });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.id) throw new Error((d.error && ((d.error.code ? '(#' + d.error.code + ') ' : '') + (d.error.error_user_msg || d.error.message))) || ('Erro ' + r.status));
  await passar;
  return String(d.id);
}
async function enviarMidia(env, wa, x) {
  const corpo = { id: x.id };
  if (x.legenda && x.tipo !== 'audio') corpo.caption = x.legenda;
  if (x.tipo === 'document') corpo.filename = x.nome || 'documento';
  if (x.tipo === 'audio' && x.voz) corpo.voice = true;
  const d = await chamarMeta(env, '/' + env.PHONE_ID + '/messages', { messaging_product: 'whatsapp', recipient_type: 'individual', to: wa, type: x.tipo, [x.tipo]: corpo });
  return d.messages && d.messages[0] && d.messages[0].id;
}
async function baixarMidia(env, req, id) {
  const m = await chamarMeta(env, '/' + id);
  const r = await fetch(m.url, { headers: { 'Authorization': 'Bearer ' + env.WA_TOKEN, 'User-Agent': 'caixa-fcosta' } });
  if (!r.ok) throw new Error('A Meta não entregou o arquivo (' + r.status + ')');
  const h = Object.assign({ 'Content-Type': m.mime_type || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=86400' }, cors(req));
  if (r.headers.get('Content-Length')) h['Content-Length'] = r.headers.get('Content-Length');
  return new Response(r.body, { headers: h });
}
async function chamarMeta(env, caminho, corpo, metodo) {
  const r = await fetch(GRAPH + caminho, {
    method: metodo || (corpo ? 'POST' : 'GET'),
    headers: Object.assign({ 'Authorization': 'Bearer ' + env.WA_TOKEN }, corpo ? { 'Content-Type': 'application/json' } : {}),
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && ((d.error.code ? '(#' + d.error.code + ') ' : '') + (d.error.error_user_msg || d.error.message))) || ('Erro ' + r.status));
  return d;
}
async function enviar(env, wa, texto, botoes) {
  const bt = (botoes || []).map(b => String(b || '').trim()).filter(Boolean).slice(0, 3);
  const corpo = bt.length
    ? { messaging_product: 'whatsapp', recipient_type: 'individual', to: wa, type: 'interactive', interactive: { type: 'button', body: { text: texto.slice(0, 1024) }, action: { buttons: bt.map((b, i) => ({ type: 'reply', reply: { id: 'b' + i + '_' + norm(b).slice(0, 100), title: b.slice(0, 20) } })) } } }
    : { messaging_product: 'whatsapp', recipient_type: 'individual', to: wa, type: 'text', text: { preview_url: true, body: texto } };
  const d = await chamarMeta(env, '/' + env.PHONE_ID + '/messages', corpo);
  return d.messages && d.messages[0] && d.messages[0].id;
}

/* ---------- Aviso no Telegram do Sérgio quando um cliente NOVO escreve (só na 1ª mensagem) ---------- */
async function chamarTelegram(env, metodo, corpo) {
  const tk = String(env.TG_TOKEN || '').trim();
  let r, d;
  try {
    r = await fetch('https://api.telegram.org/bot' + tk + '/' + metodo, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}), signal: AbortSignal.timeout(8000) });
    d = await r.json();
  } catch (e) { throw new Error('Telegram não respondeu'); } /* não repassa o erro original: ele pode trazer o endereço com o token */
  if (!d.ok) throw new Error('Telegram: ' + (d.description || r.status));
  return d.result;
}
function mandarTelegram(env, texto) { return chamarTelegram(env, 'sendMessage', { chat_id: String(env.TG_CHAT).trim(), text: texto }); }
/* Reserva o aviso deste cliente, para não sair 2 vezes quando chegam várias mensagens juntas.
   novo: cria a reserva. Senão: só pega de volta um aviso que falhou antes. */
async function reservarAviso(env, k, novo) {
  if (!env.DB) { const v = await loja(env).get(k); if (novo ? v : v !== 'falhou') return false; await loja(env).put(k, 'enviando'); return true; }
  await prepD1(env);
  const q = novo ? "INSERT INTO kv (k, v) VALUES (?, 'enviando') ON CONFLICT(k) DO NOTHING" : "UPDATE kv SET v = 'enviando' WHERE k = ? AND v = 'falhou'";
  const x = await env.DB.prepare(q).bind(k).run();
  return !!(x.meta && x.meta.changes);
}
async function avisarClienteNovo(env, wa, nome, texto, novo) {
  if (!env.TG_TOKEN || !env.TG_CHAT) return;
  const k = 'tg:' + wa;
  if (!(await reservarAviso(env, k, novo))) return;
  try {
    await mandarTelegram(env, '🔔 Cliente novo no WhatsApp da empresa\n\nNome: ' + (nome || 'sem nome') + '\nTelefone: +' + wa + '\nMensagem: ' + String(texto || '').slice(0, 500) + '\n\nResponder na Caixa:\nhttps://serfico21-arch.github.io/central_fcosta/caixa-fcosta.html');
    await loja(env).put(k, 'ok');
  } catch (e) {
    await loja(env).put(k, 'falhou'); /* tenta de novo na próxima mensagem deste cliente */
    await loja(env).put('ultimoErroRobo', String(e.message || e));
  }
}

/* ---------- Imóveis do site: cada imóvel vai em UMA mensagem (foto + legenda), para economizar ---------- */
const FB_IMOVEIS = 'https://fcosta2026-847c3-default-rtdb.firebaseio.com/fcosta_imoveis.json';
const TIPOS = [['apartamento', /\b(apartamento|apto|ap)\b/], ['casa', /\bcasa\b/], ['sobrado', /\bsobrado\b/], ['terreno', /\b(terreno|lote)\b/], ['salao', /\b(salao|comercial|loja|galpao)\b/], ['kitnet', /\b(kitnet|kit|studio)\b/]];
let cacheImv = null, cacheImvT = 0;
async function listaImoveis() {
  if (cacheImv && Date.now() - cacheImvT < 600000) return cacheImv;
  const r = await fetch(FB_IMOVEIS); const d = await r.json().catch(() => null); const l = [];
  Object.keys(d || {}).forEach(k => { const o = d[k]; if (!o || typeof o !== 'object') return; if (o.status === 'panfleto' || o.status === 'vendido' || o.publicado === false) return; o._id = k; l.push(o); });
  cacheImv = l; cacheImvT = Date.now(); return l;
}
function entenderPedido(texto, lista) {
  const t = ' ' + norm(texto).replace(/[^a-z0-9]+/g, ' ') + ' ', r = { quer: '', tipo: '', imoveis: [], porCodigo: false };
  const cods = lista.filter(o => { const c = norm(o.codigo).replace(/[^a-z0-9]/g, ''); return c && t.indexOf(' ' + c + ' ') >= 0; });
  if (cods.length) { r.imoveis = cods.slice(0, 5); r.porCodigo = true; return r; }
  if (/ alug| locac| locar /.test(t)) r.quer = 'aluguel'; else if (/ compr| adquir| financ/.test(t)) r.quer = 'venda';
  const tps = TIPOS.filter(x => x[1].test(t)); r.tipo = tps.length === 1 ? tps[0][0] : '';
  const GEN = /^(jardim|jd|vila|vl|parque|pq|cidade|conjunto|residencial|chacara|bairro|nova|novo|sao|santa|santo|centro|alto|recanto)$/;
  const bs = {};
  lista.forEach(o => { const b = norm(o.bairro).replace(/[^a-z0-9]+/g, ' ').trim(); if (b.length < 4) return; if (t.indexOf(' ' + b + ' ') >= 0 || b.split(' ').some(w => w.length >= 4 && !GEN.test(w) && t.indexOf(' ' + w + ' ') >= 0)) bs[b] = 1; });
  const bairros = Object.keys(bs);
  if (!bairros.length && !(r.quer && r.tipo)) return r;
  r.imoveis = lista.filter(o => {
    const b = norm(o.bairro).replace(/[^a-z0-9]+/g, ' ').trim(), tx = norm([o.tipo, o.titulo].join(' '));
    if (bairros.length && bairros.indexOf(b) < 0) return false;
    if (r.quer === 'aluguel' && o.status !== 'aluguel') return false;
    if (r.quer === 'venda' && o.status === 'aluguel') return false;
    if (r.tipo && tx.indexOf(r.tipo === 'apartamento' ? 'ap' : r.tipo) < 0) return false;
    return true;
  }).slice(0, 5);
  return r;
}
function precoImv(o) { const p = o.preco; if (p == null || p === '') return ''; const n = typeof p === 'number' ? p : Number(String(p).replace(/[^\d,]/g, '').replace(',', '.')); let t = n ? 'R$ ' + n.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : String(p); if (o.status === 'aluguel' && !/m[eê]s/i.test(t)) t += '/mês'; return t; }
function linkImv(o) { if (o.slug) { const sl = String(o.slug); return 'https://fcostacorretor.com' + (sl.charAt(0) === '/' ? '' : '/') + sl; } return 'https://fcostacorretor.com/imovel?id=' + encodeURIComponent(o._id); }
function fotoImv(o) {
  let f = o.fotoDestaque && /^https?:/.test(o.fotoDestaque) ? o.fotoDestaque : '';
  if (!f && o.fotos) (Array.isArray(o.fotos) ? o.fotos : Object.values(o.fotos)).some(u => { if (u && typeof u === 'object') u = u.url || u.src; if (u && /^https?:/.test(u)) { f = u; return true; } return false; });
  /* Cloudinary: só converte se não for JPG/PNG (o WhatsApp só aceita JPG/PNG até 5 MB); converter gasta crédito */
  if (f && !/\.(jpe?g|png)(\?|$)/i.test(f) && /res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(f) && !/\/upload\/[a-z]_/.test(f)) f = f.replace('/upload/', '/upload/f_jpg,q_80,w_1080/');
  return f;
}
function legendaImv(o, nome, outros) {
  const c = []; if (+o.quartos) c.push(o.quartos + ' quarto(s)'); if (+o.banheiros) c.push(o.banheiros + ' banheiro(s)'); if (+o.vagas) c.push(o.vagas + ' vaga(s)'); if (o.area) c.push(String(o.area).replace(/\s*m.*$/i, '') + ' m²');
  const pn = primeiro(nome), pr = precoImv(o);
  let t = (pn ? pn + ', olha' : 'Olha') + ' este imóvel:\n\n*' + (o.titulo || 'Imóvel') + '*' + (o.codigo ? ' (' + o.codigo + ')' : '') + (o.bairro ? '\n' + o.bairro + (o.cidade ? ' - ' + o.cidade : '') : '') + (c.length ? '\n' + c.join(' | ') : '') + (pr ? '\n' + pr : '') + '\n\nTodas as fotos e vídeo: ' + linkImv(o);
  if (outros && outros.length) t += '\n\nOutras opções:\n' + outros.map(x => '• ' + (x.titulo || 'Imóvel') + (x.codigo ? ' (' + x.codigo + ')' : '') + (precoImv(x) ? ' — ' + precoImv(x) : '') + '\n' + linkImv(x)).join('\n');
  return (t + '\n\nQuer marcar uma visita?').slice(0, 1024);
}
async function enviarImagem(env, wa, foto, legenda) {
  const d = await chamarMeta(env, '/' + env.PHONE_ID + '/messages', { messaging_product: 'whatsapp', recipient_type: 'individual', to: wa, type: 'image', image: { link: foto, caption: legenda } });
  return d.messages && d.messages[0] && d.messages[0].id;
}
/* Responde com o imóvel pedido. 1 mensagem só: foto principal + legenda (e as outras opções na mesma legenda) */
async function responderImovel(env, wa, nome, texto, R) {
  if (R.imoveis === false) return false;
  let lista; try { lista = await listaImoveis(); } catch (e) { return false; }
  const p = entenderPedido(texto, lista); if (!p.imoveis.length) return false;
  const [o, ...outros] = p.imoveis, foto = fotoImv(o), leg = legendaImv(o, nome, outros);
  let id, tx = leg;
  if (foto) { try { id = await enviarImagem(env, wa, foto, leg); tx = '[foto do imóvel] ' + leg; } catch (e) { id = null; } }
  if (!id) id = await enviar(env, wa, leg);
  await guardar(env, wa, '', { id, de: 'eu', robo: true, texto: tx, quando: Date.now(), status: 'sent' });
  return true;
}

/* ---------- Robô oficial (API da Meta: sem risco de bloqueio) ---------- */
const REGRAS_PADRAO = {
  ligado: false, pausaMin: 30,
  auto: [
    { id: 'saudacao', nome: 'Saudação', tipo: 'saudacao', ativo: true, cadaHoras: 24, botoes: ['Comprar', 'Alugar', 'Vender meu imóvel'],
      texto: 'Olá {nome}! Aqui é o Sérgio Costa, corretor de imóveis (CRECI-SP 294791-F). Obrigado pela mensagem!\n\nTodos os imóveis com fotos e vídeos: https://fcostacorretor.com\nSe já tem o código do imóvel (ex.: FCV003) ou o bairro, é só mandar que eu te envio as fotos e o valor.\n\nOu toque numa opção:' },
    { id: 'ausencia', nome: 'Ausência', tipo: 'ausencia', ativo: true, cadaHoras: 12, dias: [1, 2, 3, 4, 5, 6], de: '09:00', ate: '18:00', botoes: ['Comprar', 'Alugar', 'Vender meu imóvel'],
      texto: 'Olá {nome}! Aqui é o Sérgio Costa, corretor (CRECI-SP 294791-F). Agora estou fora do horário (segunda a sábado, das 9h às 18h) e te respondo assim que possível.\n\nEnquanto isso, veja os imóveis com fotos e vídeos: https://fcostacorretor.com\nMande o código do imóvel ou o bairro que eu já te envio as fotos e o valor.' }
  ],
  fluxos: [
    { id: 'comprar', nome: 'Comprar', ativo: true, gatilhos: ['comprar', 'compra', 'à venda'], botoes: [],
      texto: 'Ótimo, {nome}! Todos à venda: https://fcostacorretor.com/comprar.html\nMe diga o bairro, quantos quartos e o valor que pretende pagar.' },
    { id: 'alugar', nome: 'Alugar', ativo: true, gatilhos: ['alugar', 'aluguel', 'locação', 'locacao'], botoes: [],
      texto: 'Perfeito, {nome}! Todos para alugar: https://fcostacorretor.com/alugar.html\nMe diga o bairro e o valor que cabe no seu bolso.' },
    { id: 'vender', nome: 'Vender meu imóvel', ativo: true, gatilhos: ['vender', 'anunciar', 'avaliar', 'avaliação'], botoes: [],
      texto: 'Que bom, {nome}! Para eu avaliar sem compromisso, mande numa mensagem só: endereço, metragem, quartos, vagas, valor que deseja, se é venda ou aluguel, e algumas fotos. Anuncio no site, nas redes e nos portais.\nPágina para anunciar: https://serfico21-arch.github.io/central_fcosta/captacao-fcosta.html' }
  ],
  follow: [
    { id: 'semresposta', nome: 'Cliente não respondeu', ativo: false, horas: 4,
      texto: '{nome}, conseguiu ver as opções que te mandei? Se quiser, marco uma visita.' }
  ]
};
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
function escRe(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function primeiro(n) { n = String(n || '').trim().split(/\s+/)[0] || ''; return /\d/.test(n) ? '' : n.charAt(0).toUpperCase() + n.slice(1).toLowerCase(); }
function preencher(t, nome) { const p = primeiro(nome); return String(t || '').replace(/\{nome\}/g, p).replace(/^Olá !/, 'Olá!').replace(/^Ótimo, !/, 'Ótimo!').replace(/^Perfeito, !/, 'Perfeito!').replace(/^Que bom, !/, 'Que bom!').replace(/^, /, '').replace(/ ,/g, ','); }
async function regras(env) { const r = await lerJSON(env, 'regras', null); return r || JSON.parse(JSON.stringify(REGRAS_PADRAO)); }
function agoraSP() { const d = new Date(Date.now() - 3 * 3600e3); return { dia: d.getUTCDay(), hm: String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') }; }
function foraHorario(a) { const n = agoraSP(); const dias = a.dias || [1, 2, 3, 4, 5, 6]; return dias.indexOf(n.dia) < 0 || n.hm < (a.de || '09:00') || n.hm >= (a.ate || '18:00'); }
function achaFluxo(R, texto) {
  const t = norm(texto); if (!t) return null;
  return (R.fluxos || []).find(f => f.ativo !== false && (norm(f.nome) === t || (f.gatilhos || []).some(g => { g = norm(g); return g && (t === g || new RegExp('(^|[^a-z0-9])' + escRe(g) + '($|[^a-z0-9])').test(t)); })));
}
async function autoResponder(env, wa, nome, texto) {
  const R = await regras(env); if (!R.ligado) return;
  const lista = await lerJSON(env, 'conversas', {}); const c = lista[wa] || {};
  if (c.semRobo) return;
  if (c.ultimaMinha && Date.now() - c.ultimaMinha < (R.pausaMin || 30) * 60000) return; /* você está conversando: o robô fica quieto */
  const marca = await lerJSON(env, 'auto:' + wa, {});
  if (!marca['imv'] || Date.now() - marca['imv'] > 60000) {
    if (await responderImovel(env, wa, nome || c.nome, texto, R)) { marca['imv'] = Date.now(); if (!marca.saudacao) marca.saudacao = Date.now(); await loja(env).put('auto:' + wa, JSON.stringify(marca)); return; }
  }
  let item = achaFluxo(R, texto), chave;
  if (item) { chave = 'f:' + item.id; if (marca[chave] && Date.now() - marca[chave] < 120000) return; }
  else {
    const aus = (R.auto || []).find(a => a.ativo && a.tipo === 'ausencia' && foraHorario(a));
    const sau = (R.auto || []).find(a => a.ativo && a.tipo === 'saudacao');
    item = aus || sau; if (!item) return; chave = item.id;
    if (marca[chave] && Date.now() - marca[chave] < (item.cadaHoras || 24) * 3600e3) return;
  }
  let txt = preencher(item.texto, nome || c.nome), id = null;
  /* Comprar / Alugar: na MESMA mensagem vai a foto do 1º imóvel + a lista com preços e links (mais informação, menos mensagens) */
  const listar = item.listar || (item.id === 'comprar' ? 'venda' : item.id === 'alugar' ? 'aluguel' : '');
  if (listar && R.imoveis !== false) {
    try {
      const l = (await listaImoveis()).filter(o => listar === 'aluguel' ? o.status === 'aluguel' : o.status !== 'aluguel').slice(0, 5);
      if (l.length) {
        const ext = '\n\nAlguns imóveis agora:\n' + l.map(o => '• ' + (o.titulo || 'Imóvel') + (o.codigo ? ' (' + o.codigo + ')' : '') + (o.bairro ? ', ' + o.bairro : '') + (precoImv(o) ? ' — ' + precoImv(o) : '') + '\n' + linkImv(o)).join('\n') + '\n\nMe mande o código ou o bairro que eu te mostro as fotos.';
        txt = (txt + ext).slice(0, 1024);
        const foto = fotoImv(l[0]);
        if (foto) { try { id = await enviarImagem(env, wa, foto, txt); } catch (e) { id = null; } }
      }
    } catch (e) {}
  }
  if (!id) id = await enviar(env, wa, txt, item.botoes);
  marca[chave] = Date.now(); await loja(env).put('auto:' + wa, JSON.stringify(marca));
  const bt = (item.botoes || []).filter(Boolean);
  await guardar(env, wa, '', { id, de: 'eu', robo: true, texto: txt + (bt.length ? '\n[' + bt.join('] [') + ']' : ''), quando: Date.now(), status: 'sent' });
}
/* follow up automático: roda pelo Cron. Só dentro das 24h do WhatsApp (grátis); 1 vez por mensagem do cliente */
async function rodarFollow(env) {
  const R = await regras(env); if (!R.ligado) return 0;
  const fus = (R.follow || []).filter(f => f.ativo); if (!fus.length) return 0;
  const lista = await lerJSON(env, 'conversas', {}); let n = 0;
  for (const wa of Object.keys(lista)) {
    if (n >= 10) break;
    const c = lista[wa]; if (c.semRobo || c.de !== 'eu' || !c.ultimaCliente) continue;
    if (Date.now() - c.ultimaCliente > 23 * 3600e3) continue;
    for (const fu of fus) {
      if (Date.now() - (c.quando || 0) < (fu.horas || 4) * 3600e3) continue;
      const marca = await lerJSON(env, 'auto:' + wa, {}), k = 'fu:' + fu.id;
      if (marca[k] && marca[k] >= c.ultimaCliente) continue;
      try {
        const txt = preencher(fu.texto, c.nome), id = await enviar(env, wa, txt);
        marca[k] = Date.now(); await loja(env).put('auto:' + wa, JSON.stringify(marca));
        await guardar(env, wa, '', { id, de: 'eu', robo: true, texto: txt, quando: Date.now(), status: 'sent' }); n++;
      } catch (e) {}
      break;
    }
  }
  return n;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });

    /* 1) a Meta confirma o endereço */
    if (url.pathname === '/webhook' && req.method === 'GET') {
      if (url.searchParams.get('hub.mode') === 'subscribe' && env.VERIFY_TOKEN && url.searchParams.get('hub.verify_token') === env.VERIFY_TOKEN)
        return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
      return new Response('não', { status: 403 });
    }

    /* 2) a Meta entrega mensagens */
    if (url.pathname === '/webhook' && req.method === 'POST') {
      const corpo = await req.text();
      if (!(await hmacOk(env, corpo, req.headers.get('X-Hub-Signature-256')))) return new Response('assinatura', { status: 401 });
      let d; try { d = JSON.parse(corpo); } catch (e) { return new Response('ok'); }
      try {
      const tarefas = [];
      (d.entry || []).forEach(en => (en.changes || []).forEach(ch => {
        const v = ch.value || {};
        const nomes = {}; (v.contacts || []).forEach(c => { nomes[c.wa_id] = (c.profile && c.profile.name) || ''; });
        (v.messages || []).forEach(m => {
          tarefas.push((async () => {
            const novo = await guardar(env, m.from, nomes[m.from], { id: m.id, de: 'cliente', texto: textoDe(m), midia: midiaDe(m), quando: Number(m.timestamp) * 1000 });
            const aviso = avisarClienteNovo(env, m.from, nomes[m.from], textoDe(m), novo).catch(() => {}); /* o Telegram nunca segura nem derruba a resposta ao cliente */
            try { await autoResponder(env, m.from, nomes[m.from], textoDe(m)); } catch (e) { await loja(env).put('ultimoErroRobo', String(e.message || e)); }
            await aviso;
          })());
        });
        /* mensagens que o Sérgio mandou pelo app Business (coexistência) também aparecem */
        (v.message_echoes || []).forEach(m => {
          tarefas.push(guardar(env, m.to, '', { id: m.id, de: 'eu', texto: textoDe(m), midia: midiaDe(m), quando: Number(m.timestamp) * 1000, app: true }));
        });
        (v.statuses || []).forEach(s => {
          tarefas.push((async () => {
            const msgs = await lerJSON(env, 'm:' + s.recipient_id, []);
            const x = msgs.find(y => y.id === s.id); if (!x) return;
            x.status = s.status;
            if (s.status === 'failed') { const e = (s.errors || [])[0] || {}; x.erro = (e.code ? '(#' + e.code + ') ' : '') + ((e.error_data && e.error_data.details) || e.title || 'não entregue'); }
            await loja(env).put('m:' + s.recipient_id, JSON.stringify(msgs));
          })());
        });
      }));
      ctx.waitUntil(Promise.all(tarefas).catch(e => loja(env).put('ultimoErroRobo', 'guardar: ' + String(e.message || e)).catch(() => {})));
      } catch (e) { try { ctx.waitUntil(loja(env).put('ultimoErroRobo', 'webhook: ' + String(e.message || e))); } catch (x) {} }
      return new Response('ok');
    }

    /* 3) a Caixa na Central (com senha) */
    if (url.pathname.startsWith('/api/')) {
      if (!senhaOk(req, env)) return json(req, { erro: 'senha' }, 401);
      if (url.pathname === '/api/conversas') {
        const lista = await lerJSON(env, 'conversas', {});
        return json(req, Object.values(lista).sort((a, b) => (b.quando || 0) - (a.quando || 0)));
      }
      if (url.pathname === '/api/msgs') {
        const wa = (url.searchParams.get('wa') || '').replace(/\D/g, '');
        return json(req, await lerJSON(env, 'm:' + wa, []));
      }
      if (url.pathname === '/api/lida' && req.method === 'POST') {
        const b = await req.json().catch(() => ({})); const wa = String(b.wa || '').replace(/\D/g, '');
        const lista = await lerJSON(env, 'conversas', {}); if (lista[wa]) { lista[wa].naoLidas = 0; await loja(env).put('conversas', JSON.stringify(lista)); }
        return json(req, { ok: true });
      }
      if (url.pathname === '/api/enviar' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const wa = String(b.wa || '').replace(/\D/g, ''), texto = String(b.texto || '').trim();
        if (wa.length < 12 || !texto) return json(req, { erro: 'Falta número ou texto' }, 400);
        try {
          const id = await enviar(env, wa, texto);
          await guardar(env, wa, '', { id, de: 'eu', texto, quando: Date.now(), status: 'sent' });
          return json(req, { ok: true, id });
        } catch (e) {
          return json(req, { erro: String(e.message || e) }, 502);
        }
      }
      if (url.pathname === '/api/subir' && req.method === 'POST') {
        try { return json(req, { ok: true, id: await subirMidia(env, req) }); }
        catch (e) { return json(req, { erro: String(e.message || e) }, 502); }
      }
      if (url.pathname === '/api/enviar-midia' && req.method === 'POST') {
        const b = await req.json().catch(() => ({})), wa = String(b.wa || '').replace(/\D/g, '');
        const x = { id: String(b.id || ''), tipo: String(b.tipo || ''), mime: String(b.mime || '').slice(0, 120), nome: String(b.nome || '').slice(0, 200), legenda: String(b.legenda || '').trim().slice(0, 1024), voz: !!b.voz };
        if (wa.length < 12 || !/^\d+$/.test(x.id) || !['image', 'video', 'audio', 'document'].includes(x.tipo)) return json(req, { erro: 'Falta número ou arquivo' }, 400);
        try {
          const id = await enviarMidia(env, wa, x);
          const rotulo = { image: '[foto]', video: '[vídeo]', audio: '[áudio]', document: '[documento] ' + x.nome }[x.tipo];
          await guardar(env, wa, '', { id, de: 'eu', texto: rotulo + (x.legenda ? ' ' + x.legenda : ''), midia: x, quando: Date.now(), status: 'sent' });
          return json(req, { ok: true, id });
        } catch (e) { return json(req, { erro: String(e.message || e) }, 502); }
      }
      if (url.pathname === '/api/midia' && req.method === 'GET') {
        const id = url.searchParams.get('id') || ''; if (!/^\d+$/.test(id)) return json(req, { erro: 'arquivo' }, 400);
        try { return await baixarMidia(env, req, id); }
        catch (e) { return json(req, { erro: String(e.message || e) }, 502); }
      }
      if (url.pathname === '/api/regras') {
        if (req.method === 'POST') { const b = await req.json().catch(() => null); if (!b || !Array.isArray(b.auto)) return json(req, { erro: 'regras inválidas' }, 400); await loja(env).put('regras', JSON.stringify(b)); return json(req, { ok: true }); }
        const R = await regras(env); R.ultimoErro = await loja(env).get('ultimoErroRobo'); return json(req, R);
      }
      if (url.pathname === '/api/padrao') return json(req, REGRAS_PADRAO);
      if (url.pathname === '/api/assinar' && req.method === 'POST') {
        if (!env.WABA_ID) return json(req, { erro: 'Falta o segredo WABA_ID no Cloudflare' }, 400);
        try { await chamarMeta(env, '/' + env.WABA_ID + '/subscribed_apps', {}); const d = await chamarMeta(env, '/' + env.WABA_ID + '/subscribed_apps'); return json(req, { ok: true, apps: (d.data || []).length }); }
        catch (e) { return json(req, { erro: String(e.message || e) }, 502); }
      }
      if (url.pathname === '/api/telegram' && req.method === 'POST') {
        if (!env.TG_TOKEN) return json(req, { erro: 'Falta o segredo TG_TOKEN no Cloudflare' }, 400);
        try {
          if (env.TG_CHAT) { await mandarTelegram(env, '✅ Teste da Caixa FCosta: os avisos de cliente novo vão chegar aqui.'); return json(req, { ok: true }); }
          const chats = {};
          (await chamarTelegram(env, 'getUpdates')).forEach(u => { const c = u.message && u.message.chat; if (c && c.type === 'private') chats[c.id] = [c.first_name, c.last_name].filter(Boolean).join(' '); });
          return json(req, { ok: false, chats: Object.keys(chats).map(id => ({ id, nome: chats[id] })) });
        } catch (e) { return json(req, { erro: String(e.message || e) }, 502); }
      }
      if (url.pathname === '/api/semrobo' && req.method === 'POST') {
        const b = await req.json().catch(() => ({})); const wa = String(b.wa || '').replace(/\D/g, '');
        const lista = await lerJSON(env, 'conversas', {}); if (lista[wa]) { lista[wa].semRobo = !!b.valor; await loja(env).put('conversas', JSON.stringify(lista)); }
        return json(req, { ok: true });
      }
      if (url.pathname === '/api/modelos') {
        if (!env.WABA_ID) return json(req, { erro: 'Falta o segredo WABA_ID no Cloudflare' }, 400);
        try { const d = await chamarMeta(env, '/' + env.WABA_ID + '/message_templates?fields=name,status,category,language,components&limit=100'); return json(req, d.data || []); }
        catch (e) { return json(req, { erro: String(e.message || e) }, 502); }
      }
      if (url.pathname === '/api/criar-modelo' && req.method === 'POST') {
        if (!env.WABA_ID) return json(req, { erro: 'Falta o segredo WABA_ID no Cloudflare' }, 400);
        const b = await req.json().catch(() => ({}));
        const nome = norm(b.nome).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60), texto = String(b.texto || '').trim();
        if (!nome || !texto) return json(req, { erro: 'Falta nome ou texto' }, 400);
        const corpo = { type: 'BODY', text: texto }; if (/\{\{1\}\}/.test(texto)) corpo.example = { body_text: [['Maria']] };
        try { const d = await chamarMeta(env, '/' + env.WABA_ID + '/message_templates', { name: nome, language: b.idioma || 'pt_BR', category: b.categoria === 'UTILITY' ? 'UTILITY' : 'MARKETING', components: [corpo] }); return json(req, d); }
        catch (e) { return json(req, { erro: String(e.message || e) }, 502); }
      }
      if (url.pathname === '/api/massa' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const modelo = String(b.modelo || ''), idioma = String(b.idioma || 'pt_BR'), lista = (b.contatos || []).slice(0, 20), usaNome = !!b.usaNome;
        if (!modelo || !lista.length) return json(req, { erro: 'Falta modelo ou contatos' }, 400);
        const res = [];
        for (const ct of lista) {
          const wa = String(ct.wa || '').replace(/\D/g, ''); if (wa.length < 12) { res.push({ wa, ok: false, erro: 'número inválido' }); continue; }
          const tpl = { name: modelo, language: { code: idioma } };
          if (usaNome) tpl.components = [{ type: 'body', parameters: [{ type: 'text', text: primeiro(ct.nome) || 'tudo bem' }] }];
          try {
            const d = await chamarMeta(env, '/' + env.PHONE_ID + '/messages', { messaging_product: 'whatsapp', to: wa, type: 'template', template: tpl });
            const id = d.messages && d.messages[0] && d.messages[0].id;
            await guardar(env, wa, ct.nome || '', { id, de: 'eu', texto: '[modelo: ' + modelo + ']', quando: Date.now(), status: 'sent', massa: true });
            res.push({ wa, ok: true });
          } catch (e) { res.push({ wa, ok: false, erro: String(e.message || e) }); }
        }
        return json(req, res);
      }
      return json(req, { erro: 'caminho' }, 404);
    }

    return new Response('Caixa FCosta: funcionando.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  },

  /* Cron do Cloudflare (a cada 30 min): follow up automático */
  async scheduled(event, env, ctx) {
    ctx.waitUntil(rodarFollow(env).catch(() => 0));
  }
};
