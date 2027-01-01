// Pedidos do botão "🤖 Postar agora" (divulgar-tudo.html na Central).
// A página grava o pedido no Firebase (fcosta_publicacoes, pedido:"tudo"). Este robô (divulgar-auto.yml) pega os
// pedidos novos e posta o VÍDEO do imóvel nas 2 Páginas do Facebook e no Instagram (Reels e Stories), usando o mesmo
// robô do "Imóvel do dia" (postar-redes.mjs). O resultado fica em divulgar/pedidos-status.json, que a página lê.
// Com --ver, só diz se há pedido novo (para não instalar o programa de vídeo à toa).
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const DB = process.env.DB_TESTE || "https://fcosta2026-847c3-default-rtdb.firebaseio.com";
const ARQ = "divulgar/pedidos-status.json";
const st = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, "utf8")) : {};
const d = await (await fetch(DB + "/fcosta_publicacoes.json")).json();
const novos = Object.entries(d || {}).filter(([k, p]) => p && p.pedido === "tudo" && !st[k] && (p.imovelId || p.codigo)
  && Date.now() - Date.parse(p.criado || 0) < 2 * 864e5) // pedidos com mais de 2 dias são ignorados
  .sort((a, b) => String(a[1].criado).localeCompare(String(b[1].criado))).slice(0, 3); // no máximo 3 por vez
if (process.argv.includes("--ver")) {
  console.log(novos.length + " pedido(s) novo(s).");
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, "novos=" + (novos.length ? 1 : 0) + "\n");
  process.exit(0);
}
if (!novos.length) { console.log("Nenhum pedido novo."); process.exit(0) }
const temChave = !!(process.env.META_PAGE_TOKEN || process.env.META_PAGE_TOKEN_2);
const grava = () => { fs.mkdirSync("divulgar", { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(st, null, 1) + "\n") };
// Proteção (23/12/2026): o pedido chega sem senha, então há limite: o mesmo imóvel 1 vez por dia e 6 posts por dia no total.
const LIMITE_DIA = 6, dia = q => new Date(Date.parse(q || 0) - 3 * 3600e3).toISOString().slice(0, 10), hoje = dia(new Date().toISOString());
let doDia = {}; try { doDia = JSON.parse(fs.readFileSync("divulgar/video-do-dia.json", "utf8")) } catch (e) {}

// Lê o que o postar-redes.mjs escreveu e tira os links de cada lugar.
function leSaida(saida) {
  const links = [], paginas = new Set(); let pg = "Facebook", m;
  for (const l of saida.split("\n")) {
    if ((m = /^Página: (.+)/.exec(l))) pg = m[1].trim();
    else if ((m = /(?:✅ Vídeo \(Reels\) postado|Facebook ainda está processando): (https:\/\/www\.facebook\.com\/reel\/\d+)/.exec(l))) { paginas.add(pg); links.push({ n: "Facebook: " + pg, u: m[1] }) }
    else if ((m = /✅ Facebook postado: (\d+_\d+)/.exec(l))) { paginas.add(pg); links.push({ n: "Facebook: " + pg, u: "https://www.facebook.com/" + m[1] }) }
    else if ((m = /✅ Instagram REELS postado: \d+ (https:\/\/www\.instagram\.com\/\S+)/.exec(l))) links.push({ n: "Instagram", u: m[1] });
  }
  // TikTok, Threads e Google (buffer.mjs): endereço do post, "" quando a rede não deu o endereço, ou "erro".
  const extras = {}, K = { TIKTOK: "tiktok", THREADS: "threads", GOOGLE: "gmn" };
  for (const x of saida.matchAll(/(✅|⏳|::error::)\s?Buffer (TIKTOK|THREADS|GOOGLE)(?: postado: (\S+))?/g)) extras[K[x[2]]] = x[1] === "::error::" ? "erro" : /^https:/.test(x[3] || "") ? x[3] : "";
  return { extras, links, paginas: paginas.size, stories: { fb: /✅ Stories do Facebook postado/.test(saida), ig: /✅ Instagram STORIES postado/.test(saida) }, insta: /✅ Instagram (REELS )?postado/.test(saida) } }

let n = 0;
for (const [k, p] of novos) {
  const base = { codigo: p.codigo || "", imovelId: p.imovelId || "" }, agora = () => new Date().toISOString();
  const feitosHoje = Object.values(st).filter(x => x.paginas > 0 && dia(x.quando) === hoje);
  const repetido = feitosHoje.find(x => (p.imovelId && x.imovelId === p.imovelId) || (p.codigo && x.codigo === p.codigo));
  const noDia = doDia.dia === hoje && p.codigo && doDia.codigo === p.codigo;
  if (repetido || noDia || feitosHoje.length >= LIMITE_DIA) {
    const motivo = repetido ? "Já foi postado hoje." : noDia ? "Este imóvel já saiu hoje, no vídeo do dia." : "Limite de " + LIMITE_DIA + " posts por dia.";
    console.log("Pedido " + k + " não postado: " + motivo);
    st[k] = { ...base, quando: agora(), ok: !!(repetido || noDia), paginas: 0, posts: [], motivo, // ok: já está no ar
      links: repetido ? repetido.links || (repetido.posts || []).map(id => ({ n: "Facebook", u: "https://www.facebook.com/" + id })) : noDia ? [{ n: "Facebook", u: doDia.post }] : [] };
    grava(); continue;
  }
  console.log("Pedido " + k + ": " + (p.codigo || p.imovelId));
  // Anota ANTES de postar: se o robô for interrompido no meio, não posta o mesmo pedido de novo.
  st[k] = { ...base, quando: agora(), ok: false, paginas: 0, posts: [], links: [], motivo: "O robô parou no meio. Olhe nas suas Páginas antes de pedir de novo." }; grava();
  fs.rmSync("/tmp/video-do-dia", { recursive: true, force: true });
  const estilo = Math.floor((Date.now() - 3 * 3600e3) / 864e5) + 1 + n++; // outro estilo, diferente do vídeo do dia
  const r = spawnSync("node", [".github/robo/postar-redes.mjs"], { stdio: "pipe", encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, IMOVEL: p.codigo || p.imovelId, PEDIDO: "1", BUFFER_USOS: String(Object.values(st).filter(x => x.extras && Date.now() - Date.parse(x.quando) < 30 * 864e5).length), VIDEO: "sim", ESTILO: String(estilo), SO_PREVIA: temChave ? "nao" : "sim" } });
  const saida = (r.stdout || "") + "\n" + (r.stderr || ""); console.log(saida.replace(/EAA[A-Za-z0-9]+/g, "[chave]"));
  const x = leSaida(saida), falta = [];
  if (x.paginas < (/^ch-/.test(p.imovelId || "") ? 1 : 2)) falta.push("uma das Páginas do Facebook"); if (!x.insta) falta.push("o Instagram");
  st[k] = { ...base, quando: agora(), ok: x.paginas > 0, paginas: x.paginas, posts: [...saida.matchAll(/Facebook postado: (\d+_\d+)/g)].map(m => m[1]), links: x.links, stories: x.stories, ...(Object.keys(x.extras).length ? { extras: x.extras } : {}) };
  if (!x.paginas) st[k].motivo = /vencido ou cancelado|ausente ou vazio/.test(saida) && !/^Página: /m.test(saida) ? "A chave do Facebook venceu. Peça ao Claude para renovar."
    : /não encontrado, vendido ou sem foto/.test(saida) ? "Imóvel sem foto, vendido ou não publicado no Painel." : "O Facebook recusou. Tente de novo mais tarde.";
  else if (falta.length) st[k].motivo = "Não saiu em: " + falta.join(" e ") + ".";
  grava();
}
