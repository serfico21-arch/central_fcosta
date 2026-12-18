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
   Ligação KV (Cloudflare › Worker › Configurações › Ligações): nome CAIXA

   Caminhos:
     GET  /webhook                  a Meta confirma o endereço
     POST /webhook                  a Meta entrega mensagens novas e avisos de entregue/lido
     GET  /api/conversas            lista de conversas (precisa da senha)
     GET  /api/msgs?wa=55119...     mensagens de uma conversa (precisa da senha)
     POST /api/enviar {wa, texto}   responde o cliente (precisa da senha)
     POST /api/lida {wa}            marca como lida na Caixa
    GET/POST /api/regras           robô oficial: saudação, ausência, fluxos, follow up
    POST /api/semrobo {wa,valor}   desliga o robô só para um contato
    GET  /api/modelos              modelos aprovados (para envio em massa)
    POST /api/criar-modelo         pede um modelo novo à Meta
    POST /api/massa                envia um modelo para uma lista (até 20 por vez)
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
async function lerJSON(env, k, padrao) { const v = await env.CAIXA.get(k); return v ? JSON.parse(v) : padrao; }

/* guarda uma mensagem e atualiza a lista de conversas */
async function guardar(env, wa, nome, msg) {
  const msgs = await lerJSON(env, 'm:' + wa, []);
  if (msg.id && msgs.some(x => x.id === msg.id)) return;
  msgs.push(msg); while (msgs.length > MAX_MSGS) msgs.shift();
  await env.CAIXA.put('m:' + wa, JSON.stringify(msgs));
  const lista = await lerJSON(env, 'conversas', {});
  const c = lista[wa] || { wa, nome: '', naoLidas: 0 };
  if (nome) c.nome = nome;
  c.ultima = (msg.texto || '').slice(0, 120); c.quando = msg.quando; c.de = msg.de;
  if (msg.de === 'cliente') { c.naoLidas = (c.naoLidas || 0) + 1; c.ultimaCliente = msg.quando; }
  if (msg.de === 'eu' && !msg.robo) c.ultimaMinha = msg.quando;
  lista[wa] = c;
  await env.CAIXA.put('conversas', JSON.stringify(lista));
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

/* ---------- Robô oficial (API da Meta: sem risco de bloqueio) ---------- */
const REGRAS_PADRAO = {
  ligado: false, pausaMin: 30,
  auto: [
    { id: 'saudacao', nome: 'Saudação', tipo: 'saudacao', ativo: true, cadaHoras: 24, botoes: ['Comprar', 'Alugar', 'Vender meu imóvel'],
      texto: 'Olá {nome}! Aqui é o Sérgio Costa, corretor de imóveis (CRECI-SP 294791-F). Obrigado pela mensagem! Como posso te ajudar?' },
    { id: 'ausencia', nome: 'Ausência', tipo: 'ausencia', ativo: true, cadaHoras: 12, dias: [1, 2, 3, 4, 5, 6], de: '09:00', ate: '18:00', botoes: [],
      texto: 'Olá {nome}! Agora estou fora do horário de atendimento (segunda a sábado, das 9h às 18h). Assim que possível eu te respondo. Enquanto isso, veja os imóveis: https://fcostacorretor.com' }
  ],
  fluxos: [
    { id: 'comprar', nome: 'Comprar', ativo: true, gatilhos: ['comprar', 'compra', 'à venda'], botoes: [],
      texto: 'Ótimo, {nome}! Veja os imóveis à venda: https://fcostacorretor.com/comprar.html\nMe diga o bairro, quantos quartos e o valor que pretende pagar que eu separo as melhores opções.' },
    { id: 'alugar', nome: 'Alugar', ativo: true, gatilhos: ['alugar', 'aluguel', 'locação', 'locacao'], botoes: [],
      texto: 'Perfeito, {nome}! Veja os imóveis para alugar: https://fcostacorretor.com/alugar.html\nMe diga o bairro e o valor que cabe no seu bolso.' },
    { id: 'vender', nome: 'Vender meu imóvel', ativo: true, gatilhos: ['vender', 'anunciar', 'avaliar', 'avaliação'], botoes: [],
      texto: 'Que bom, {nome}! Me mande o endereço, a metragem, o valor que deseja e algumas fotos. Faço a avaliação sem compromisso.' }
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
  let item = achaFluxo(R, texto), chave;
  if (item) { chave = 'f:' + item.id; if (marca[chave] && Date.now() - marca[chave] < 120000) return; }
  else {
    const aus = (R.auto || []).find(a => a.ativo && a.tipo === 'ausencia' && foraHorario(a));
    const sau = (R.auto || []).find(a => a.ativo && a.tipo === 'saudacao');
    item = aus || sau; if (!item) return; chave = item.id;
    if (marca[chave] && Date.now() - marca[chave] < (item.cadaHoras || 24) * 3600e3) return;
  }
  const txt = preencher(item.texto, nome || c.nome);
  const id = await enviar(env, wa, txt, item.botoes);
  marca[chave] = Date.now(); await env.CAIXA.put('auto:' + wa, JSON.stringify(marca));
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
        marca[k] = Date.now(); await env.CAIXA.put('auto:' + wa, JSON.stringify(marca));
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
      const tarefas = [];
      (d.entry || []).forEach(en => (en.changes || []).forEach(ch => {
        const v = ch.value || {};
        const nomes = {}; (v.contacts || []).forEach(c => { nomes[c.wa_id] = (c.profile && c.profile.name) || ''; });
        (v.messages || []).forEach(m => {
          tarefas.push((async () => {
            await guardar(env, m.from, nomes[m.from], { id: m.id, de: 'cliente', texto: textoDe(m), quando: Number(m.timestamp) * 1000 });
            try { await autoResponder(env, m.from, nomes[m.from], textoDe(m)); } catch (e) { await env.CAIXA.put('ultimoErroRobo', String(e.message || e)); }
          })());
        });
        /* mensagens que o Sérgio mandou pelo app Business (coexistência) também aparecem */
        (v.message_echoes || []).forEach(m => {
          tarefas.push(guardar(env, m.to, '', { id: m.id, de: 'eu', texto: textoDe(m), quando: Number(m.timestamp) * 1000, app: true }));
        });
        (v.statuses || []).forEach(s => {
          tarefas.push((async () => {
            const msgs = await lerJSON(env, 'm:' + s.recipient_id, []);
            const x = msgs.find(y => y.id === s.id); if (!x) return;
            x.status = s.status; await env.CAIXA.put('m:' + s.recipient_id, JSON.stringify(msgs));
          })());
        });
      }));
      ctx.waitUntil(Promise.all(tarefas));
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
        const lista = await lerJSON(env, 'conversas', {}); if (lista[wa]) { lista[wa].naoLidas = 0; await env.CAIXA.put('conversas', JSON.stringify(lista)); }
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
      if (url.pathname === '/api/regras') {
        if (req.method === 'POST') { const b = await req.json().catch(() => null); if (!b || !Array.isArray(b.auto)) return json(req, { erro: 'regras inválidas' }, 400); await env.CAIXA.put('regras', JSON.stringify(b)); return json(req, { ok: true }); }
        const R = await regras(env); R.ultimoErro = await env.CAIXA.get('ultimoErroRobo'); return json(req, R);
      }
      if (url.pathname === '/api/semrobo' && req.method === 'POST') {
        const b = await req.json().catch(() => ({})); const wa = String(b.wa || '').replace(/\D/g, '');
        const lista = await lerJSON(env, 'conversas', {}); if (lista[wa]) { lista[wa].semRobo = !!b.valor; await env.CAIXA.put('conversas', JSON.stringify(lista)); }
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
