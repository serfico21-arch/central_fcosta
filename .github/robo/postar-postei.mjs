// ROBÔ DO POSTEI (29/12/2026): publica no Instagram do Sérgio o post do dia que está em divulgar/postei/semana.json.
// Só posta se semana.json tiver "ligado": true. Imagens prontas em divulgar/postei/<pasta>/. Não usa nada pago.
// Nunca posta duas vezes: anota "reservado" e guarda no GitHub ANTES de publicar. Se falhar antes de publicar, tenta de novo na próxima hora.
// Prévia (não posta nada): SO_PREVIA=sim node .github/robo/postar-postei.mjs
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const DIR = "divulgar/postei/", ARQ = DIR + "semana.json", ST = DIR + "status.json";
const G = process.env.GRAPH_TESTE || "https://graph.facebook.com/" + (process.env.META_VERSAO || "v27.0");
const DB = process.env.DB_TESTE || "https://fcosta2026-847c3-default-rtdb.firebaseio.com";
const FOTO = "https://raw.githubusercontent.com/serfico21-arch/central_fcosta/main/" + DIR;
const PAUSA = +(process.env.PAUSA_TESTE || 5000), PREVIA = process.env.SO_PREVIA === "sim";
const INSTA = "f.costa_corretor"; // só este Instagram, nunca outro
const PAGINAS = ["104288041290126", "510205592173482"]; // o Instagram está ligado à primeira
const agora = process.env.AGORA ? new Date(process.env.AGORA) : new Date(), br = new Date(agora - 3 * 3600e3), hoje = br.toISOString().slice(0, 10), hora = br.getUTCHours();
const semChave = e => String(e.message || e).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 700), espera = ms => new Promise(r => setTimeout(r, ms));
let TOKEN = "";
async function api(c, p = {}, m = "POST") {
  const b = new URLSearchParams({ ...p, access_token: TOKEN }), r = m === "GET" ? await fetch(G + c + "?" + b) : await fetch(G + c, { method: "POST", body: b });
  const j = await r.json(); if (!r.ok || j.error) throw new Error(c + ": " + JSON.stringify(j.error || j)); return j }

const st = fs.existsSync(ST) ? JSON.parse(fs.readFileSync(ST, "utf8")) : {};
function guarda(dia, v, msg) { st[dia] = { ...v, quando: new Date().toISOString() }; fs.writeFileSync(ST, JSON.stringify(st, null, 1) + "\n");
  if (process.env.SEM_GIT) return; const g = (...a) => execFileSync("git", a, { stdio: "inherit" });
  g("add", ST); g("commit", "-q", "-m", "Robô do Postei: " + msg); g("pull", "--rebase", "--autostash", "-q", "origin", "main"); g("push", "-q", "origin", "HEAD:main") }

// O imóvel do post ainda está à venda e com o mesmo preço? Se não, não posta.
async function confereImovel(im) {
  const d = await (await fetch(DB + "/fcosta_imoveis.json")).json(), x = Object.values(d || {}).find(i => i && i.codigo === im.codigo);
  if (!x || x.publicado === false || x._del === true || x._excluido === true || x.status !== "venda") return "o imóvel " + im.codigo + " não está mais à venda no Painel";
  const p = typeof x.preco === "number" ? x.preco : parseFloat(String(x.preco || "").replace(/[^\d,]/g, "").replace(",", "."));
  return p === im.preco ? "" : "o preço do " + im.codigo + " mudou no Painel (era " + im.preco + ", agora " + x.preco + ")" }

async function pronto(id) { for (let n = 0; n < 24; n++) { const s = (await api("/" + id, { fields: "status_code" }, "GET")).status_code; if (s === "FINISHED") return id; if (s === "ERROR" || s === "EXPIRED") throw new Error("o Instagram recusou uma imagem (" + s + ")"); await espera(PAUSA) } throw new Error("o Instagram demorou para preparar a imagem") }

async function main() {
  const s = JSON.parse(fs.readFileSync(ARQ, "utf8")), p = s.posts.find(x => x.dia === (process.env.DIA_PREVIA && PREVIA ? process.env.DIA_PREVIA : hoje));
  if (!p) { console.log("Nenhum post do Postei para " + hoje + "."); return }
  if (!/^[0-9-]+$/.test(s.pasta) || !p.imagens.length || p.imagens.length > 10 || p.imagens.some(f => !/^[a-z0-9-]+\.jpg$/.test(f) || !fs.existsSync(DIR + s.pasta + "/" + f))) throw new Error("semana.json com imagem errada ou faltando em " + p.dia);
  if (p.tipo === "feed" && (p.legenda.length > 2200 || !p.legenda.includes("CRECI-SP 294791-F") || (p.legenda.match(/#/g) || []).length > 5)) throw new Error("legenda fora das regras em " + p.dia);
  console.log("POST DE " + p.dia + " (" + p.tipo + ", " + p.imagens.length + " imagem(ns)): " + p.titulo + "\n" + p.legenda + "\n");
  if (PREVIA) { console.log("Só prévia: nada foi postado."); return }
  if (s.ligado !== true) { console.log("Robô do Postei DESLIGADO. Nada foi postado."); return }
  if (hora < s.hora) { console.log("Ainda não deu a hora (" + s.hora + "h). Nada a fazer."); return }
  if (st[hoje] && st[hoje].estado !== "erro-antes") { console.log("Hoje já foi tratado (" + st[hoje].estado + "). Nada a fazer."); return }
  if (p.imovel) { const m = await confereImovel(p.imovel); if (m) { guarda(hoje, { estado: "pulado", motivo: m }, "post pulado"); console.log("::error::Post não saiu: " + m); process.exitCode = 1; return } }

  TOKEN = process.env.META_PAGE_TOKEN || ""; if (!TOKEN) throw new Error("SECRET META_PAGE_TOKEN ausente");
  const contas = (await api("/me/accounts", { fields: "id,access_token", limit: "100" }, "GET")).data || []; let ig = "";
  for (const id of PAGINAS) { const c = contas.find(x => x.id === id); if (!c) continue; TOKEN = c.access_token;
    const i = (await api("/" + id, { fields: "instagram_business_account{id,username}" }, "GET")).instagram_business_account; if (i && i.username === INSTA) { ig = i.id; break } }
  if (!ig) throw new Error("não achei o Instagram @" + INSTA + " ligado às Páginas");

  if (p.tipo === "feed") { const ja = ((await api("/" + ig + "/media", { fields: "caption,permalink", limit: "25" }, "GET")).data || []).find(m => (m.caption || "").trim() === p.legenda.trim());
    if (ja) { guarda(hoje, { estado: "postado", link: ja.permalink }, "post já estava no ar"); console.log("Já estava no ar: " + ja.permalink); return } }

  // Prepara tudo antes. Até aqui, um erro não deixa nada publicado.
  const url = f => FOTO + s.pasta + "/" + f, conts = [];
  if (p.tipo === "stories") for (const f of p.imagens) conts.push(await pronto((await api("/" + ig + "/media", { media_type: "STORIES", image_url: url(f) })).id));
  else if (p.imagens.length === 1) conts.push(await pronto((await api("/" + ig + "/media", { image_url: url(p.imagens[0]), caption: p.legenda })).id));
  else { const f = []; for (const x of p.imagens) f.push(await pronto((await api("/" + ig + "/media", { image_url: url(x), is_carousel_item: "true" })).id));
    conts.push(await pronto((await api("/" + ig + "/media", { media_type: "CAROUSEL", children: f.join(","), caption: p.legenda })).id)) }

  guarda(hoje, { estado: "reservado" }, "vai postar"); // daqui em diante não tenta de novo sozinho
  let link = "", n = 0;
  try { for (const c of conts) { const r = await api("/" + ig + "/media_publish", { creation_id: c }); n++; try { link = (await api("/" + r.id, { fields: "permalink" }, "GET")).permalink || link } catch (e) {} } }
  catch (e) { guarda(hoje, { estado: "conferir", publicados: n, motivo: semChave(e) }, "conferir o post de hoje"); throw e }
  console.log("✅ Instagram postado: " + link); guarda(hoje, { estado: "postado", link }, "postou") }
main().catch(e => { console.log("::error::Robô do Postei: " + semChave(e)); process.exitCode = 1 });
