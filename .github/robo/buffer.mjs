// TikTok, YouTube Shorts e Google Meu Negócio pelo Buffer (01/01/2027, escolha do Sérgio: só onde o robô não posta; Facebook e Instagram ficam de fora).
// Chave: secret BUFFER_API_KEY. Manual: https://developers.buffer.com
// Só roda no pedido do botão Postar, depois que o Facebook saiu. Um erro aqui só avisa: nunca derruba nem repete o que já foi postado.
// TRAVA DO PLANO GRÁTIS (pedido do Sérgio: "não me deixe passar do limite free"). O grátis dá 3 redes e 1.000 consultas por rede em 30 dias.
//   Cada postagem gasta no máximo 12 consultas; com até 75 postagens em 30 dias são 900. Passou disso, ou há mais de 3 redes ligadas: não posta.
//   O robô nunca compra nem muda plano.
import fs from "node:fs";
// 01/01/2027: o Buffer parou de publicar Shorts sozinho no plano GRÁTIS (limite do Google; aviso em https://status.buffer.com). O Shorts sairia com erro.
// Enquanto durar, o YouTube fica no toque do Sérgio. Quando o aviso sair do ar, trocar para false.
const YOUTUBE_PAUSADO = process.env.YOUTUBE_PAUSADO !== "nao";
const API = process.env.BUFFER_API || "https://api.buffer.com", ENVIO = process.env.BUFFER_ENVIO || "https://uploads.buffer.com/uploads";
const REDES = { tiktok: "TIKTOK", youtube: "YOUTUBE", googlebusiness: "GOOGLE" };
const MAX_REDES = 3, MAX_MES = 75, MAX_CONSULTAS = 12; let gastas = 0;
const ESPERAS = process.env.BUFFER_ESPERA ? [50, 50, 50, 50] : [30e3, 60e3, 90e3, 180e3], dorme = ms => new Promise(r => setTimeout(r, ms));
const chave = () => (process.env.BUFFER_API_KEY || "").trim();
const limpo = e => { const k = chave(), m = String((e && e.message) || e); return (k ? m.split(k).join("[chave]") : m).slice(0, 400) };

const conta = () => { if (++gastas > MAX_CONSULTAS) throw new Error("parei para não passar do limite grátis") };
async function gql(query, variables = {}) { conta();
  const r = await fetch(API, { method: "POST", headers: { Authorization: "Bearer " + chave(), "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(60000) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error("a chave do Buffer não vale mais");
  if (!r.ok || j.errors) throw new Error("HTTP " + r.status + " " + JSON.stringify(j.errors || j).slice(0, 300));
  return j.data }

async function canais() {
  const orgs = (await gql("query{account{organizations{id channelCount limits{channels}}}}")).account.organizations, out = {}; canais.total = orgs.reduce((n, o) => n + o.channelCount, 0); canais.plano = Math.max(0, ...orgs.map(o => o.limits.channels));
  for (const o of orgs) for (const c of (await gql("query($o:OrganizationId!){channels(input:{organizationId:$o}){id name service externalLink isDisconnected isLocked}}", { o: o.id })).channels)
    if (REDES[c.service] && (!out[c.service] || out[c.service].isDisconnected || out[c.service].isLocked)) out[c.service] = { ...c, org: o.id };
  return out }

async function envia(org, arquivo, dados) { conta();
  const b = s => Buffer.from(s).toString("base64");
  const r = await fetch(ENVIO, { method: "POST", headers: { Authorization: "Bearer " + chave(), "Tus-Resumable": "1.0.0", "Content-Type": "application/offset+octet-stream", "Upload-Length": String(dados.length),
    "Upload-Metadata": "filename " + b(arquivo) + ",organizationId " + b(org) }, body: dados, signal: AbortSignal.timeout(300000) });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t) } catch (e) {}
  if (r.status !== 201 || !j.id) throw new Error("envio do arquivo: HTTP " + r.status + " " + t.slice(0, 200));
  return j.id }

/* Só mostra o que está ligado. Não posta nada. */
export async function conferirBuffer() {
  try { const c = await canais();
    for (const s in REDES) console.log("🔎 Buffer " + REDES[s] + ": " + (!c[s] ? "não está ligado" : c[s].isDisconnected || c[s].isLocked ? "precisa ligar de novo" : "ligado (" + c[s].name + " " + (c[s].externalLink || "") + ")"))
    const x = Object.values(c)[0]; // testa a permissão de enviar arquivos (a chave precisa dela); o arquivo não vira post
    if (x) try { await envia(x.org, "teste.jpg", fs.readFileSync("divulgar/chamadas/costinha-google.jpg")); console.log("🔎 Buffer envio de arquivo: permitido") } catch (e) { console.log("🔎 Buffer envio de arquivo: NÃO permitido. " + limpo(e)) }
    console.log("🔎 Buffer: " + canais.total + " rede(s) ligada(s); o plano da conta aceita " + canais.plano + ". " + (canais.total > MAX_REDES ? "PASSOU do grátis (3)." : canais.plano > MAX_REDES ? "Não parece o plano grátis: pode ser um período de teste." : "Dentro do grátis."));
  } catch (e) { console.log("🔎 Buffer: " + limpo(e)) } }

/* p = { video, titulo, texto, legenda, google, imagem (arquivo ou endereço), link, ia } */
export async function postarBuffer(p) {
  const para = m => { for (const s in REDES) console.log("::error::Buffer " + REDES[s] + ": " + m) };
  const usos = +process.env.BUFFER_USOS || 0; gastas = 0;
  if (usos >= MAX_MES) return para("limite grátis do mês (" + MAX_MES + " postagens). Não postei.");
  let c; try { c = await canais() } catch (e) { return para(limpo(e)) }
  if (canais.total > MAX_REDES) return para("há mais de 3 redes ligadas, fora do plano grátis. Não postei.");
  const feitos = {};
  const videos = {}; // o mesmo vídeo serve para TikTok e YouTube: sobe uma vez por conta
  const video = org => videos[org] = videos[org] || envia(org, "fcosta.mp4", fs.readFileSync(p.video));
  await Promise.all(Object.keys(REDES).map(async s => { const nome = REDES[s], x = c[s];
    if (!x) { console.log("Buffer " + nome + ": não está ligado."); return }
    if (s === "youtube" && YOUTUBE_PAUSADO) { console.log("Buffer YOUTUBE: em pausa, o plano grátis está sem Shorts automático."); return }
    try {
      if (x.isDisconnected || x.isLocked) throw new Error("a conta se desligou do Buffer. Ligue de novo.");
      const i = { channelId: x.id, schedulingType: "automatic", mode: "shareNow" };
      if (s === "googlebusiness") { let d;
        if (/^https?:/.test(p.imagem)) { const r = await fetch(p.imagem, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error("foto fora do ar"); d = Buffer.from(await r.arrayBuffer()) } else d = fs.readFileSync(p.imagem);
        Object.assign(i, { text: p.google, assets: [{ image: { id: await envia(x.org, "fcosta.jpg", d) } }], metadata: { google: { type: "whats_new", detailsWhatsNew: { button: "learn_more", link: p.link } } } }) }
      else { const a = [{ video: { id: await video(x.org) } }];
        if (s === "tiktok") Object.assign(i, { text: p.legenda.slice(0, 2200), assets: a, metadata: { tiktok: { isBrandOrganic: true, ...(p.ia ? { isAiGenerated: true } : {}) } } });
        else Object.assign(i, { text: p.texto.replace(/[<>]/g, ""), assets: a, metadata: { youtube: { title: p.titulo.replace(/[<>]/g, "").slice(0, 100), categoryId: "22", type: "short", privacy: "public", madeForKids: false } } }) }
      const r = (await gql("mutation($i:CreatePostInput!){createPost(input:$i){... on PostActionSuccess{post{id}} ... on MutationError{message}}}", { i })).createPost;
      if (!r.post) throw new Error(r.message || "o Buffer recusou");
      feitos[s] = r.post.id;
    } catch (e) { console.log("::error::Buffer " + nome + ": " + limpo(e)) } }));
  /* confere todas as redes numa consulta só, no máximo 4 vezes */
  for (const ms of ESPERAS) { const f = Object.keys(feitos); if (!f.length) break; await dorme(ms); let d;
    try { d = await gql("query(" + f.map(s => "$" + s + ":PostId!").join(",") + "){" + f.map(s => s + ":post(input:{id:$" + s + "}){status externalLink error{message}}").join(" ") + "}", feitos) } catch (e) { continue }
    for (const s of f) { const u = d[s] || {};
      if (u.status === "sent") console.log("✅ Buffer " + REDES[s] + " postado: " + (u.externalLink || "-"));
      else if (u.status === "error") console.log("::error::Buffer " + REDES[s] + ": " + limpo((u.error || {}).message || "a rede recusou"));
      else continue;
      delete feitos[s] } }
  for (const s in feitos) console.log("⏳ Buffer " + REDES[s] + " enviado, ainda processando.");
  console.log("Buffer: " + gastas + " consultas nesta postagem; " + (usos + 1) + " de " + MAX_MES + " postagens em 30 dias.") }
