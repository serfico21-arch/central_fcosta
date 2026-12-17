/* Caixa de conversas FCosta — recebedor do WhatsApp oficial (Meta Cloud API)
   Roda grátis no Cloudflare Workers. NÃO tem senha nem chave aqui dentro:
   tudo secreto fica nas "Variáveis e segredos" do Worker, que só o Sérgio vê.

   Segredos (Cloudflare › Worker › Configurações › Variáveis e segredos):
     WA_TOKEN       token de acesso da Meta (começa com EAA)
     PHONE_ID       Identificação do número de telefone (Phone number ID)
     VERIFY_TOKEN   palavra que a gente inventa para a Meta confirmar o webhook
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
async function enviar(env, wa, texto) {
  const r = await fetch(GRAPH + '/' + env.PHONE_ID + '/messages', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + env.WA_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: wa, type: 'text', text: { preview_url: true, body: texto } })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && (d.error.error_user_msg || d.error.message)) || ('Erro ' + r.status));
  return d.messages && d.messages[0] && d.messages[0].id;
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
          tarefas.push(guardar(env, m.from, nomes[m.from], { id: m.id, de: 'cliente', texto: textoDe(m), quando: Number(m.timestamp) * 1000 }));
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
      return json(req, { erro: 'caminho' }, 404);
    }

    return new Response('Caixa FCosta: funcionando.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
};
