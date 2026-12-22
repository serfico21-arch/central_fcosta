// Teste da Lara com inteligência artificial. Não usa internet: Meta, Google, Telegram e site são de mentira.
// Uso: node caixa-worker/testar-lara.mjs   (Node 22.5 ou mais novo)
import fs from 'node:fs'; import assert from 'node:assert'; import { DatabaseSync } from 'node:sqlite';
const codigo = fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
const W = await import('data:text/javascript;base64,' + Buffer.from(codigo + '\nexport { conferirIA, catalogoIA, semDocumento, regrasIA };').toString('base64'));
const IMOVEIS = {
  a: { codigo: 'FCV014', titulo: 'Apartamento São Mateus', tipo: 'Apartamento', preco: '296.000', status: 'venda', bairro: 'São Mateus', cidade: 'São Paulo', quartos: 2, area: '43 m²', slug: 'comprar-ap-fcv014', endereco: 'Rua Secreta, 10', fotoDestaque: 'https://x.com/a.jpg', descricao: 'Condomínio R$ 350. Fone (11) 99999-8888' },
  b: { codigo: 'FCV003', titulo: 'Galpão', preco: 900000, status: 'venda', bairro: 'Cidade Kemel', slug: 'galpao-fcv003' },
  c: { codigo: 'FCA001', titulo: 'Casa', preco: '1.200', status: 'aluguel', bairro: 'Itaim Paulista', slug: 'alugar-fca001' },
  d: { codigo: 'FCV099', titulo: 'Apagado', preco: '1', status: 'venda', bairro: 'X', _del: true }
};
let env, enviadas, google, pedidos, telegram;
function novo(ia, extra) {
  const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT)');
  env = Object.assign({ PHONE_ID: '1', WA_TOKEN: 't', SENHA_CAIXA: 's', GEMINI_KEY: 'k', TG_TOKEN: 't', TG_CHAT: '1', IA_ESPERA: 0, DB: { prepare: q => { const st = db.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }), first: async () => st.get(...a) || null, all: async () => ({ results: st.all(...a) }) }; return o; } } }, extra);
  enviadas = []; pedidos = []; telegram = []; google = () => ({ resposta: 'Oi! Aqui é a Lara.', passar: false });
  return api('/api/regras', { ligado: true, imoveis: true, auto: [{ id: 'saudacao', nome: 'Saudação', tipo: 'saudacao', ativo: true, cadaHoras: 24, botoes: ['Comprar'], texto: 'SAUDACAO' }], fluxos: [{ id: 'comprar', nome: 'Comprar', ativo: true, gatilhos: ['comprar'], botoes: [], texto: 'FLUXO' }], follow: [], ia });
}
const resp = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.includes('firebaseio')) return resp(IMOVEIS);
  if (u.includes('api.telegram')) { telegram.push(JSON.parse(o.body).text); return resp({ ok: true, result: {} }); }
  if (u.includes('graph.facebook')) { if (env.META_RECUSA) return resp({ error: { code: 1, message: 'recusada' } }, 400); enviadas.push(JSON.parse(o.body)); return resp({ messages: [{ id: 'r' + Math.random() }] }); }
  if (u.includes('generativelanguage')) { pedidos.push(JSON.parse(o.body)); const g = await google(); if (g.http) return resp({ error: { message: 'x' } }, g.http); return resp({ candidates: [{ content: { parts: [{ text: typeof g === 'string' ? g : JSON.stringify(g) }] } }], usageMetadata: { promptTokenCount: env.MUITOS ? Math.round(o.body.length / 4) : 5600, candidatesTokenCount: 65 } }); }
  throw new Error('endereço inesperado ' + u);
};
async function chamar(c, corpo, h) { const esperas = []; const r = await W.default.fetch(new Request('https://w' + c, { method: corpo ? 'POST' : 'GET', headers: h || {}, body: corpo ? JSON.stringify(corpo) : undefined }), env, { waitUntil: p => esperas.push(p) }); await Promise.all(esperas); return r; }
async function api(c, corpo) { return (await chamar(c, corpo, { 'X-Senha': 's' })).json(); }
let n = 0; const WA = '5511900000001';
const msg = (t, tipo = 'text') => Object.assign({ id: 'm' + (++n), from: WA, timestamp: String(Math.floor(Date.now() / 1000)), type: tipo }, tipo === 'text' ? { text: { body: t } } : tipo === 'interactive' ? { interactive: { button_reply: { title: t } } } : { [tipo]: { id: '9' } });
const manda = (...ms) => chamar('/webhook', { entry: [{ changes: [{ value: { contacts: [{ wa_id: WA, profile: { name: 'Marta Teste' } }], messages: ms } }] }] });
const ultimo = () => { const e = enviadas.at(-1); return e && (e.text?.body || e.image?.caption || e.interactive?.body?.text); };
const LIGADA = { ligada: true, tetoMes: 15, tetoDia: 2 };
const limites = async z => api('/api/regras', Object.assign(await api('/api/regras'), { zap: z }));
const casos = {
  'desligada: tudo igual a antes, sem chamar o Google': async () => { await novo({ ligada: false }); await manda(msg('tem quintal?')); assert.equal(pedidos.length, 0); assert.equal(ultimo(), 'SAUDACAO'); },
  'regras antigas, sem o campo ia: começa desligada': async () => { await novo(undefined); await manda(msg('tem quintal?')); assert.equal(pedidos.length, 0); assert.equal((await api('/api/regras')).ia.ligada, false); },
  'sem a chave: botões respondem': async () => { await novo(LIGADA, { GEMINI_KEY: '' }); await manda(msg('tem quintal?')); assert.equal(ultimo(), 'SAUDACAO'); },
  '"oi" e botão continuam com o robô de hoje': async () => { await novo(LIGADA); await manda(msg('Bom dia!')); assert.equal(ultimo(), 'SAUDACAO'); await manda(msg('Comprar', 'interactive')); assert.match(ultimo(), /^FLUXO/); assert.equal(pedidos.length, 0); },
  'texto livre: a Lara responde uma vez e conta o gasto': async () => { await novo(LIGADA); await manda(msg('procuro algo com quintal')); assert.equal(enviadas.length, 1); assert.equal(ultimo(), 'Oi! Aqui é a Lara.'); const g = await api('/api/ia'); assert.equal(g.n, 1); assert.ok(g.mes > .009 && g.mes < .011, g.mes); assert.equal(g.mes, g.dia); },
  'imóvel citado: foto e texto numa mensagem só, sem repetir a foto': async () => { await novo(LIGADA); google = () => ({ resposta: 'O FCV014 custa R$ 296.000 https://fcostacorretor.com/comprar-ap-fcv014', passar: false }); await manda(msg('e o de são mateus?')); assert.equal(enviadas.length, 1); assert.equal(enviadas[0].type, 'image'); await manda(msg('e tem vaga?')); assert.equal(enviadas[1].type, 'text'); },
  'preço inventado: resposta barrada e Sérgio chamado': async () => { await novo(LIGADA); google = () => ({ resposta: 'O FCV003 sai por R$ 100.000', passar: false }); await manda(msg('o FCV003 é 100 mil?')); assert.match(ultimo(), /confirmar com o Sérgio/); assert.ok((await api('/api/conversas'))[0].chamar); assert.ok(telegram.some(t => /te chamando/.test(t))); },
  'marca "chamando" some quando o Sérgio responde': async () => { await novo(LIGADA); google = () => ({ resposta: 'Vou chamar o Sérgio.', passar: true }); await manda(msg('quero visitar')); assert.ok((await api('/api/conversas'))[0].chamar); await api('/api/enviar', { wa: WA, texto: 'oi, é o Sérgio' }); assert.ok(!(await api('/api/conversas'))[0].chamar); const e = enviadas.length; await manda(msg('ótimo')); assert.equal(enviadas.length, e, 'a Lara fica quieta'); },
  'teto do dia: botões no lugar e o gasto não passa': async () => { await novo({ ligada: true, tetoMes: 15, tetoDia: .001 }); await manda(msg('tem quintal?')); assert.equal(pedidos.length, 0); assert.equal(ultimo(), 'SAUDACAO'); assert.ok(Math.abs((await api('/api/ia')).dia) < 1e-9); assert.match((await api('/api/regras')).ultimoErro, /teto do dia/); },
  'muitas perguntas juntas não furam o teto': async () => { await novo({ ligada: true, tetoMes: .05, tetoDia: 9 }, { MUITOS: 1 }); await Promise.all(Array.from({ length: 20 }, () => api('/api/ia', { conversa: [{ de: 'cliente', texto: 'oi' }] }))); const g = await api('/api/ia'); assert.ok(g.mes <= .05 && g.n >= 1 && g.n < 20, JSON.stringify(g)); },
  'Google fora do ar ou sem crédito: botões no lugar': async () => { for (const h of [402, 429, 500]) { await novo(LIGADA); google = () => ({ http: h }); await manda(msg('tem quintal?')); assert.equal(ultimo(), 'SAUDACAO'); assert.equal((await api('/api/ia')).mes < 1e-9, true); } },
  'Google cheio uma vez: tenta de novo e responde': async () => { await novo(LIGADA); let v = 0; google = () => v++ ? { resposta: 'Oi!', passar: false } : { http: 503 }; await manda(msg('tem quintal?')); assert.equal(ultimo(), 'Oi!'); },
  'Google cai no meio da conversa: o Sérgio é chamado': async () => { await novo(LIGADA); await manda(msg('tem quintal?')); google = () => ({ http: 503 }); await manda(msg('e varanda?')); assert.ok((await api('/api/conversas'))[0].chamar); },
  'links saem do jeito do WhatsApp': async () => { await novo(LIGADA); google = () => ({ resposta: 'Veja o [FCV014](https://fcostacorretor.com/comprar-ap-fcv014) por **R$ 296.000** e o [FCV003]', passar: false }); await manda(msg('mostra')); assert.equal(ultimo(), 'Veja o FCV014 https://fcostacorretor.com/comprar-ap-fcv014 por *R$ 296.000* e o FCV003'); },
  'resposta quebrada: chama o Sérgio': async () => { await novo(LIGADA); google = () => '{"respo'; await manda(msg('tem quintal?')); assert.match(ultimo(), /confirmar com o Sérgio/); },
  'mensagens seguidas: uma resposta só': async () => { await novo(LIGADA, { IA_ESPERA: 30 }); const a = manda(msg('procuro casa grande')); await new Promise(r => setTimeout(r, 10)); await Promise.all([a, manda(msg('com quintal'))]); assert.equal(enviadas.length, 1); assert.match(pedidos[0].contents.at(-1).parts[0].text, /casa grande\ncom quintal/); },
  'aviso repetido da Meta não gera resposta repetida': async () => { await novo(LIGADA); const m = msg('tem quintal?'); await manda(m); await manda(m); assert.equal(enviadas.length, 1); },
  'Sérgio responde enquanto ela pensa: ela não atropela': async () => { await novo(LIGADA); google = async () => { await api('/api/enviar', { wa: WA, texto: 'deixa comigo' }); return { resposta: 'ATROPELO', passar: false }; }; await manda(msg('tem quintal?')); assert.equal(ultimo(), 'deixa comigo'); },
  'áudio: chama o Sérgio sem gastar': async () => { await novo(LIGADA); await manda(msg('', 'audio')); assert.equal(pedidos.length, 0); assert.match(ultimo(), /Recebi aqui/); assert.ok((await api('/api/conversas'))[0].chamar); },
  'limite de 30 por pessoa no dia': async () => { await novo({ ligada: true, tetoMes: 99, tetoDia: 99 }); for (let i = 0; i < 32; i++) await manda(msg('pergunta ' + i)); assert.equal(pedidos.length, 30); },
  'teste na Caixa não manda nada no WhatsApp': async () => { await novo({ ligada: false }); assert.equal((await api('/api/ia', { conversa: [{ de: 'cliente', texto: 'oi' }] })).texto, 'Oi! Aqui é a Lara.'); assert.equal(enviadas.length, 0); assert.equal((await chamar('/api/ia', { conversa: [] })).status, 401); },
  'endereço, telefone, CPF e imóvel apagado não vão para o Google': async () => { await novo(LIGADA); await manda(msg('meu cpf é 123.456.789-09, me liga no 11993509109')); const p = JSON.stringify(pedidos[0]); for (const x of ['Secreta', '99999-8888', '123.456', 'FCV099', WA]) assert.ok(!p.includes(x), x); assert.ok(p.includes('11993509109')); assert.ok(p.includes('R$ 1.200/mês')); },
  'limite do dia: o robô para sem gastar com o Google, o Sérgio ainda manda': async () => {
    await novo(LIGADA); await limites({ dia: 2 }); for (let i = 0; i < 4; i++) await manda(msg('pergunta ' + i));
    assert.equal(enviadas.length, 2); assert.equal(pedidos.length, 2); const z = (await api('/api/ia')).zap; assert.equal(z.robo, 'dia'); assert.equal(z.voce, ''); assert.match(z.volta, /^\d{4}-\d\d-\d\d$/); assert.ok(z.volta > new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10));
    assert.equal(telegram.filter(t => /parou/.test(t)).length, 1); assert.ok((await api('/api/conversas'))[0].chamar); assert.ok((await api('/api/enviar', { wa: WA, texto: 'oi' })).ok); },
  'limite do mês: robô para antes, depois para os dois, com a data': async () => {
    await novo(LIGADA); await limites({ mes: 10, dia: 99 }); for (let i = 0; i < 12; i++) await manda(msg('pergunta ' + i)); assert.equal(enviadas.length, 9);
    assert.ok((await api('/api/enviar', { wa: WA, texto: 'a' })).ok); assert.match((await api('/api/enviar', { wa: WA, texto: 'b' })).erro, /^LIMITE: .*01\/\d\d\/\d{4}/); assert.match((await api('/api/enviar-midia', { wa: WA, id: '1', tipo: 'image' })).erro, /^LIMITE/); assert.equal(enviadas.length, 10);
    await limites({ mes: 10, dia: 99, ativo: false }); assert.ok((await api('/api/enviar', { wa: WA, texto: 'c' })).ok); },
  'muitas mensagens juntas não furam o limite do mês': async () => { await novo({ ligada: false }); await limites({ mes: 5 }); await api('/api/ia'); await Promise.all(Array.from({ length: 20 }, () => api('/api/enviar', { wa: WA, texto: 'x' }))); assert.ok(enviadas.length <= 5 && enviadas.length >= 1, enviadas.length); },
  'começa contando o que já foi mandado no mês': async () => { await novo({ ligada: false }); const a = Date.now(); env.DB.prepare('INSERT INTO kv VALUES (?, ?)').bind('m:' + WA, JSON.stringify([{ de: 'eu', quando: a }, { de: 'eu', quando: a, robo: true }, { de: 'cliente', quando: a }, { de: 'eu', massa: true, quando: a }, { de: 'eu', quando: a - 40 * 864e5 }])).run(); assert.equal((await api('/api/ia')).zap.usadasMes, 2); },
  'mensagem recusada pela Meta não conta': async () => { await novo({ ligada: false }, { META_RECUSA: 1 }); await api('/api/enviar', { wa: WA, texto: 'x' }); assert.equal((await api('/api/ia')).zap.usadasMes, 0); },
  'a Meta avisou que cobrou: trava até o mês que vem': async () => { await novo(LIGADA); const st = p => chamar('/webhook', { entry: [{ changes: [{ value: { statuses: [{ id: 'x', recipient_id: WA, status: 'delivered', pricing: p }] } }] }] }); await st({ billable: false, type: 'free_customer_service', category: 'service' }); await st({ billable: true, category: 'marketing' }); assert.equal((await api('/api/ia')).zap.voce, ''); await st({ billable: true, type: 'regular', category: 'service' }); assert.equal((await api('/api/ia')).zap.voce, 'cobrou'); await manda(msg('oi')); assert.equal(enviadas.length, 0); },
  'teto da Lara mostra a data em que volta': async () => { await novo({ ligada: true, tetoMes: 15, tetoDia: .001 }); assert.match((await api('/api/ia')).volta, /^\d{4}-/); await novo(LIGADA); assert.equal((await api('/api/ia')).volta, ''); },
  'trava de preço, código e link': async () => {
    const c = W.catalogoIA(Object.values(IMOVEIS).slice(0, 3)), ok = t => assert.deepEqual(W.conferirIA(t, c), [], t), nao = t => assert.ok(W.conferirIA(t, c).length, t);
    ok('O *FCV014* custa R$ 296.000,00.'); ok('FCV 014 por R$ 296 mil'); ok('FCV014: condomínio R$ 350'); ok('casa até R$ 1.500 no Itaim'); ok('A FCA001 é R$ 1.200/mês'); ok('Tem 43 m² e 2 quartos'); ok('veja https://fcostacorretor.com/comprar-ap-fcv014.');
    assert.deepEqual(W.conferirIA('O FCV016 não está mais disponível.', c, 'e o fcv016?'), []); assert.ok(W.conferirIA('O FCV016 não está por R$ 296.000', c, 'fcv016').length); assert.ok(W.conferirIA('O FCV016 está disponível', c, 'fcv016').length);
    nao('FCV014 por R$ 900.000'); nao('FCV003 até 100 mil'); nao('fica por 100 mil sim'); nao('FCV077 é lindo'); nao('https://golpe.com'); nao('https://fcostacorretor.com/outro');
  }
};
let ruim = 0; for (const [t, f] of Object.entries(casos)) try { await f(); console.log('✓', t); } catch (e) { ruim++; console.log('✗', t, '\n   ', e.message); }
console.log(ruim ? ruim + ' com problema' : 'Tudo certo: ' + Object.keys(casos).length + ' testes'); process.exit(ruim ? 1 : 0);
