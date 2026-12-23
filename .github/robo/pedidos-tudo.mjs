// Pedidos do botão "📣 Divulgar em tudo" (divulgar-tudo.html na Central).
// A página grava o pedido no Firebase (fcosta_publicacoes, pedido:"tudo"). Este robô roda junto com o
// "Divulgar automático" (a cada 5 min), pega os pedidos novos e posta o imóvel nas 2 Páginas do Facebook
// usando o mesmo robô do "Imóvel do dia" (postar-redes.mjs). O resultado fica em divulgar/pedidos-status.json.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const DB = "https://fcosta2026-847c3-default-rtdb.firebaseio.com";
const ARQ = "divulgar/pedidos-status.json";
const st = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, "utf8")) : {};
const d = await (await fetch(DB + "/fcosta_publicacoes.json")).json();
const novos = Object.entries(d || {}).filter(([k, p]) => p && p.pedido === "tudo" && !st[k] && (p.imovelId || p.codigo)
  && Date.now() - Date.parse(p.criado || 0) < 2 * 864e5) // pedidos com mais de 2 dias são ignorados
  .sort((a, b) => String(a[1].criado).localeCompare(String(b[1].criado))).slice(0, 3); // no máximo 3 por vez
if (!novos.length) { console.log("Nenhum pedido novo."); process.exit(0) }
const temChave = !!(process.env.META_PAGE_TOKEN || process.env.META_PAGE_TOKEN_2);
// Proteção (23/12/2026): o pedido chega sem senha, então há limite: o mesmo imóvel 1 vez por dia e 6 posts por dia no total.
const LIMITE_DIA = 6, dia = q => new Date(Date.parse(q || 0) - 3 * 3600e3).toISOString().slice(0, 10), hoje = dia(new Date().toISOString());
for (const [k, p] of novos) {
  const feitosHoje = Object.values(st).filter(x => x.paginas > 0 && dia(x.quando) === hoje);
  const repetido = feitosHoje.find(x => (p.imovelId && x.imovelId === p.imovelId) || (p.codigo && x.codigo === p.codigo));
  if (repetido || feitosHoje.length >= LIMITE_DIA) {
    const motivo = repetido ? "Este imóvel já foi postado hoje." : "Limite de " + LIMITE_DIA + " posts por dia.";
    console.log("Pedido " + k + " não postado: " + motivo);
    st[k] = { codigo: p.codigo || "", imovelId: p.imovelId || "", quando: new Date().toISOString(), ok: false, paginas: 0, posts: [], motivo };
    continue;
  }
  console.log("Pedido " + k + ": " + (p.codigo || p.imovelId));
  const r = spawnSync("node", [".github/robo/postar-redes.mjs"], { stdio: "pipe", encoding: "utf8",
    env: { ...process.env, IMOVEL: p.codigo || p.imovelId, PEDIDO: "1", SO_PREVIA: temChave ? "nao" : "sim" } });
  const saida = (r.stdout || "") + (r.stderr || ""); console.log(saida.replace(/EAA[A-Za-z0-9]+/g, "[chave]"));
  st[k] = { codigo: p.codigo || "", imovelId: p.imovelId || "", quando: new Date().toISOString(),
    ok: r.status === 0 && /Facebook postado/.test(saida), paginas: (saida.match(/✅ Facebook postado/g) || []).length,
    posts: [...saida.matchAll(/Facebook postado: (\d+_\d+)/g)].map(m => m[1]) };
}
fs.mkdirSync("divulgar", { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(st, null, 1) + "\n");
