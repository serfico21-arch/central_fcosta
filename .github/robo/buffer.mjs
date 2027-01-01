// TikTok, YouTube Shorts e Google Meu Negócio pelo Buffer (01/01/2027, escolha do Sérgio: só onde o robô não posta; Facebook e Instagram ficam de fora).
// Chave: secret BUFFER_API_KEY. Manual: https://developers.buffer.com
// Só roda no pedido do botão Postar, depois que o Facebook saiu. Um erro aqui só avisa: nunca derruba nem repete o que já foi postado.
import fs from "node:fs";
const API = process.env.BUFFER_API || "https://api.buffer.com", ENVIO = process.env.BUFFER_ENVIO || "https://uploads.buffer.com/uploads";
const REDES = { tiktok: "TIKTOK", youtube: "YOUTUBE", googlebusiness: "GOOGLE" };
const ESPERA = +process.env.BUFFER_ESPERA || 10000, dorme = ms => new Promise(r => setTimeout(r, ms));
const chave = () => (process.env.BUFFER_API_KEY || "").trim();
const limpo = e => { const k = chave(), m = String((e && e.message) || e); return (k ? m.split(k).join("[chave]") : m).slice(0, 400) };

async function gql(query, variables = {}) {
  const r = await fetch(API, { method: "POST", headers: { Authorization: "Bearer " + chave(), "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(60000) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error("a chave do Buffer não vale mais");
  if (!r.ok || j.errors) throw new Error("HTTP " + r.status + " " + JSON.stringify(j.errors || j).slice(0, 300));
  return j.data }

async function canais() {
  const orgs = (await gql("query{account{organizations{id}}}")).account.organizations, out = {};
  for (const o of orgs) for (const c of (await gql("query($o:OrganizationId!){channels(input:{organizationId:$o}){id name service isDisconnected isLocked}}", { o: o.id })).channels)
    if (REDES[c.service] && (!out[c.service] || out[c.service].isDisconnected || out[c.service].isLocked)) out[c.service] = { ...c, org: o.id };
  return out }

async function envia(org, arquivo, dados) {
  const b = s => Buffer.from(s).toString("base64");
  const r = await fetch(ENVIO, { method: "POST", headers: { Authorization: "Bearer " + chave(), "Tus-Resumable": "1.0.0", "Content-Type": "application/offset+octet-stream", "Upload-Length": String(dados.length),
    "Upload-Metadata": "filename " + b(arquivo) + ",organizationId " + b(org) }, body: dados, signal: AbortSignal.timeout(300000) });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t) } catch (e) {}
  if (r.status !== 201 || !j.id) throw new Error("envio do arquivo: HTTP " + r.status + " " + t.slice(0, 200));
  return j.id }

/* Só mostra o que está ligado. Não posta nada. */
export async function conferirBuffer() {
  try { const c = await canais();
    for (const s in REDES) console.log("🔎 Buffer " + REDES[s] + ": " + (!c[s] ? "não está ligado" : c[s].isDisconnected || c[s].isLocked ? "precisa ligar de novo" : "ligado (" + c[s].name + ")"))
  } catch (e) { console.log("🔎 Buffer: " + limpo(e)) } }

/* p = { video, titulo, texto, legenda, google, imagem (arquivo ou endereço), link, ia } */
export async function postarBuffer(p) {
  let c; try { c = await canais() } catch (e) { console.log("::error::Buffer: " + limpo(e)); return }
  const videos = {}; // o mesmo vídeo serve para TikTok e YouTube: sobe uma vez por conta
  const video = org => videos[org] = videos[org] || envia(org, "fcosta.mp4", fs.readFileSync(p.video));
  await Promise.all(Object.keys(REDES).map(async s => { const nome = REDES[s], x = c[s];
    if (!x) { console.log("Buffer " + nome + ": não está ligado."); return }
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
      let u = { status: "" };
      for (let n = 0; n < 36 && u.status !== "sent" && u.status !== "error"; n++) { await dorme(ESPERA);
        try { u = (await gql("query($i:PostId!){post(input:{id:$i}){status externalLink error{message}}}", { i: r.post.id })).post } catch (e) {} }
      if (u.status === "error") throw new Error((u.error || {}).message || "a rede recusou");
      console.log(u.status === "sent" ? "✅ Buffer " + nome + " postado: " + (u.externalLink || "-") : "⏳ Buffer " + nome + " enviado, ainda processando.");
    } catch (e) { console.log("::error::Buffer " + nome + ": " + limpo(e)) } })) }
