// Robô de postagem: todo dia pega o "Imóvel do dia" do Painel ADM (Firebase)
// e posta sozinho na Página do Facebook e no Instagram, com fotos, texto e link.
// A chave da Meta fica só no cofre do GitHub (secret META_PAGE_TOKEN), nunca aqui.
const DB = "https://fcosta2026-847c3-default-rtdb.firebaseio.com";
const SITE = "https://fcostacorretor.com";
const G = "https://graph.facebook.com/" + (process.env.META_VERSAO || "v27.0");
const TOKENS = [process.env.META_PAGE_TOKEN, process.env.META_PAGE_TOKEN_2].filter(Boolean); // uma chave por Página
let TOKEN = TOKENS[0] || "";
const TESTE = process.env.SO_PREVIA === "sim" || !TOKEN;
const CFG = { nome: "Sérgio Costa", creci: "CRECI-SP 294791-F", whats: "11993509109" };

const arr = v => Array.isArray(v) ? v : (v && typeof v === "object" ? Object.values(v) : []);
function achaFotos(d) { const out = []; const add = u => { if (typeof u === "string" && /^https?:\/\//.test(u) && !out.includes(u)) out.push(u) };
  add(d.fotoDestaque); arr(d.fotos).forEach(f => { if (typeof f === "string") add(f); else if (f && typeof f === "object") add(f.url || f.src) });
  ["foto", "imagem", "capa"].forEach(k => add(d[k])); return out }
const cloud = (u, w) => (u && u.includes("res.cloudinary.com") && u.includes("/upload/")) ? u.replace("/upload/", "/upload/f_jpg,q_auto,w_" + w + "/") : u;
function norm(id, d) { const slug = String(d.slug || "").replace(/^\/+|\/+$/g, "");
  return { id, codigo: d.codigo || "", titulo: String(d.titulo || "").replace(/\*+/g, "").trim() || "Imóvel", status: d.status || "venda", tipo: d.tipo || "", preco: d.preco ?? "", area: d.area || "",
    quartos: +d.quartos || 0, banheiros: +d.banheiros || 0, vagas: +d.vagas || 0, bairro: d.bairro || "", cidade: d.cidade || "",
    descricao: String(d.descricao || "").trim(), fotos: achaFotos(d), destaque: !!d.destaque, atualizado: d.atualizado || "",
    link: /^[a-z0-9-]+$/i.test(slug) ? SITE + "/" + slug + "/" : SITE + "/imovel?id=" + encodeURIComponent(id) } }
function money(p) { if (p === "" || p == null) return "Consulte"; if (typeof p === "number") return p.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }); p = String(p).trim(); return /^R\$/.test(p) ? p : "R$ " + p }
const preco = i => money(i.preco) + (i.status === "aluguel" ? "/mês" : "");
const onde = i => [i.bairro, i.cidade].filter(Boolean).join(" – ");
const feats = i => [i.quartos && i.quartos + (i.quartos > 1 ? " quartos" : " quarto"), i.banheiros && i.banheiros + (i.banheiros > 1 ? " banheiros" : " banheiro"), i.vagas && i.vagas + (i.vagas > 1 ? " vagas" : " vaga"), i.area && (i.area + (/m/i.test(String(i.area)) ? "" : " m²"))].filter(Boolean).join(" · ");
const curta = (i, n) => { const d = i.descricao.replace(/\s+/g, " "); return d.length > n ? d.slice(0, n).replace(/\s\S*$/, "") + "…" : d };
const lk = (i, src) => i.link + (i.link.includes("?") ? "&" : "?") + "utm_source=" + src + "&utm_medium=organico&utm_campaign=" + encodeURIComponent((i.codigo || i.id).toLowerCase());
const zap = () => "wa.me/55" + CFG.whats;
const ABRE = [
  i => (i.status === "aluguel" ? "🔑 PARA ALUGAR" : i.status === "lancamento" ? "🚀 LANÇAMENTO" : "🏡 À VENDA") + " – " + i.titulo,
  i => "📢 Oportunidade em " + (i.bairro || i.cidade || "São Paulo") + "!",
  i => "✨ Acabou de chegar: " + i.titulo,
  i => "👀 Procurando " + (i.tipo ? i.tipo.toLowerCase() : "imóvel") + " em " + (i.bairro || i.cidade || "SP") + "?",
  i => "🏠 " + i.titulo + " – " + preco(i)];
const FECHA = ["💬 Chama no WhatsApp que eu mando fotos e vídeo:", "📲 Quer visitar? Fale comigo:", "👉 Mais informações no WhatsApp:", "📩 Me chama que eu explico tudo:", "🤝 Agende sua visita:"];
const limpa = a => a.filter(x => x !== false && x !== 0 && x != null).join("\n").replace(/\n{3,}/g, "\n\n");
const tag = s => "#" + s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
function textoFb(i, v) { const ft = feats(i);
  return limpa([ABRE[v % 5](i), "📍 " + onde(i) + " · 💰 " + preco(i), ft && "🛏️ " + ft, "",
    "👉 Fotos e detalhes no site: " + i.link, "💬 WhatsApp: https://wa.me/55" + CFG.whats, "",
    curta(i, 350), "", CFG.nome + " · " + CFG.creci + (i.codigo ? " · Cód. " + i.codigo : "")]) }
// Google Meu Negócio: sem telefone (o Google recusa); o link vai no botão Saiba mais.
function textoGoogle(i) { return limpa([(i.status === "aluguel" ? "PARA ALUGAR" : i.status === "lancamento" ? "LANÇAMENTO" : "À VENDA") + " – " + i.titulo, "📍 " + onde(i) + " · 💰 " + preco(i), feats(i), "", curta(i, 600).replace(/\(?\d{2}\)?\s*9?\d{4}[-\s]?\d{4}/g, "").trim(), "", CFG.nome + " · " + CFG.creci]).slice(0, 1400) }
// Threads aceita 500 letras, com o endereço. A descrição encolhe até caber; título, preço e endereço nunca são cortados.
function textoThreads(i, ch) { let t, n = 260; do { t = limpa((ch ? [ch.abre, "", curta({ descricao: ch.desc }, n), "", "👉 " + ch.acao + ": " + ch.url] : [(i.status === "aluguel" ? "PARA ALUGAR" : i.status === "lancamento" ? "LANÇAMENTO" : "À VENDA") + " – " + i.titulo, "📍 " + onde(i) + " · 💰 " + preco(i), feats(i), "", n > 30 ? curta(i, n) : "", "", "👉 Fotos e detalhes: " + i.link]).concat("", CFG.nome + " · " + CFG.creci)); n -= 30 } while (t.length > 490 && n > 0); return t }
function textoIg(i, v) { const ft = feats(i), tg = ["#imoveis", i.status === "aluguel" ? "#aluguel" : "#imovelavenda", "#corretordeimoveis", "#casapropria"];
  if (i.bairro) tg.push(tag(i.bairro)); if (i.cidade) tg.push(tag(i.cidade));
  return limpa([ABRE[v % 5](i), "📍 " + onde(i) + " · 💰 " + preco(i), ft && "🛏️ " + ft, "",
    "💬 WhatsApp: (11) 99350-9109", "🔗 Fotos e detalhes: link na bio (Cód. " + (i.codigo || "") + ")", "",
    curta(i, 300), "", CFG.nome + " · " + CFG.creci, "", tg.join(" ")]) }

async function api(caminho, params = {}, metodo = "POST") {
  const u = new URL(G + caminho); const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const r = metodo === "GET" ? await fetch(u + "?" + body) : await fetch(u, { method: "POST", body });
  const j = await r.json(); if (!r.ok || j.error) throw new Error(caminho + ": " + JSON.stringify(j.error || j)); return j }
// Chamadas do Divulgar em Tudo (26/12/2026): IMOVEL=ch-NOME. O texto vem do repositório, nunca do pedido. Vídeo e imagem prontos.
async function chamada(id) {
  const fs = await import("node:fs"), s = fs.readFileSync("divulgar/chamadas/chamadas.js", "utf8"), p = s.indexOf("[", s.indexOf("FC_CHAMADAS="));
  const c = JSON.parse(s.slice(p, s.lastIndexOf("]") + 1)).find(x => "ch-" + x[0] === id); if (!c) throw new Error("Chamada pedida (" + id + ") não encontrada. Nada foi postado.");
  const url = /^https:/.test(c[5]) ? c[5] : SITE + c[5], site = url.replace("https://", ""), ass = CFG.nome + " · " + CFG.creci, abre = c[1] + " " + c[2];
  return { url, abre, acao: c[4], desc: c[3], i: { id, codigo: "", titulo: c[2] }, video: "divulgar/chamadas/" + c[0] + ".mp4", fotos: ["https://raw.githubusercontent.com/serfico21-arch/central_fcosta/main/divulgar/chamadas/" + c[0] + ".jpg"],
    fb: [abre, "", c[3], "", "👉 " + c[4] + ": " + url, "", ass].join("\n"), ig: [abre, "", c[3], "", "👉 " + c[4] + ": " + site, "", ass, "", c[6] + " #corretordeimoveis #imoveissp #fcostacorretor"].join("\n") } }
// Nunca posta em branco (29/12/2026): só usa foto que abre de verdade. Se o Cloudinary falhar, usa a cópia guardada no site.
const copiaSite = u => { const m = /^https?:\/\/res\.cloudinary\.com\/[^\/]+\/image\/upload\/(?:[^?#]*\/)?([A-Za-z0-9_-]+)(?:\.[A-Za-z0-9]+)?(?:[?#].*)?$/.exec(u || ""); return m ? "https://fcostacorretor.com/fotos/nuvem/" + m[1] + ".jpg" : "" };
const abre = async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); return r.ok && /^image\//i.test(r.headers.get("content-type") || "") && (await r.arrayBuffer()).byteLength > 1000 } catch (e) { return false } };
async function fotosBoas(lista, max) { const boas = [];
  for (const o of lista) { if (boas.length >= max) break; const u = cloud(o, 1080), c = copiaSite(o);
    if (await abre(u)) boas.push(u); else if (c && await abre(c)) { console.log("foto trocada pela cópia do site: " + c); boas.push(c) } else console.log("foto fora do ar, não usada: " + o) }
  return boas }
// 30/12/2026: fotos do site com logo e celular (/logo-NN.jpg em pé e /capa-logo.jpg deitada).
// No vídeo, que já leva logo e celular, entra a foto limpa da mesma pasta. No Instagram o carrossel não garante foto 9:16: vai só a capa.
const comLogo = u => /\/fotos\/[a-z0-9]+\/logo-\d+\.jpg$/.test(u);
const fotoLimpa = u => u.replace(/\/(?:capa-logo|logo-40)\.jpg$/, "/01.jpg").replace(/\/logo-(\d+)\.jpg$/, "/$1.jpg");
const paraInsta = l => { if (!l.some(comLogo)) return l; const s = l.filter(u => !comLogo(u)); return s.length ? s : l };
const IG_FEITO = new Set(); // cada Instagram recebe o imóvel uma vez só
const espera = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const ch = /^ch-/.test(process.env.IMOVEL || "") ? await chamada(process.env.IMOVEL) : null;
  if (ch) console.log("CHAMADA: " + ch.i.titulo + "\n\n===== FACEBOOK =====\n" + ch.fb + "\n\n===== INSTAGRAM =====\n" + ch.ig + "\n");
  if (ch && TESTE) { console.log("Só prévia: nada foi postado."); return }
  const d = ch ? {} : process.env.DADOS_ARQ ? JSON.parse((await import("node:fs")).readFileSync(process.env.DADOS_ARQ, "utf8")) : await (await fetch(DB + "/fcosta_imoveis.json")).json();
  const l = Object.keys(d || {}).filter(k => { const x = d[k]; return x && typeof x === "object" && x.publicado !== false && x._del !== true && x._excluido !== true && x.status !== "panfleto" && x.status !== "vendido" }).map(k => norm(k, d[k]));
  l.sort((a, b) => (b.destaque - a.destaque) || String(b.atualizado).localeCompare(String(a.atualizado)));
  const comFoto = l.filter(i => i.fotos.length);
  if (!ch && !comFoto.length) throw new Error("Nenhum imóvel com foto no Painel");
  const dia = Math.floor((Date.now() - 3 * 3600e3) / 864e5); // dia de Brasília, igual à Central
  const escolhido = process.env.IMOVEL && !ch ? comFoto.find(i => i.codigo === process.env.IMOVEL || i.id === process.env.IMOVEL) : null;
  if (process.env.IMOVEL && !ch && !escolhido) throw new Error("Imóvel pedido (" + process.env.IMOVEL + ") não encontrado, vendido ou sem foto. Nada foi postado (não troca por outro)."); // 23/12/2026
  let i = ch ? ch.i : escolhido || comFoto[dia % comFoto.length], fotos = ch ? ch.fotos : await fotosBoas(i.fotos, 5); const v = dia % 5;
  if (!fotos.length && escolhido) throw new Error("Imóvel pedido (" + process.env.IMOVEL + ") não encontrado, vendido ou sem foto. As fotos não abrem agora. Nada foi postado.");
  for (let n = 1; !fotos.length && n < comFoto.length; n++) { console.log("::warning::" + i.codigo + " está com as fotos fora do ar; passo para o próximo imóvel."); i = comFoto[(dia + n) % comFoto.length]; fotos = await fotosBoas(i.fotos, 5) }
  if (!fotos.length) { i = comFoto[dia % comFoto.length]; SEM_FOTO = true; // último recurso: nenhum imóvel tem foto no ar; vai um vídeo só com os dados
    console.log("::warning::SEM FOTOS: as fotos de todos os imóveis estão fora do ar. Vai o vídeo só com os dados de " + i.codigo + ".");
    if (process.env.VIDEO !== "sim") throw new Error("As fotos de todos os imóveis estão fora do ar. Nada foi postado.") }
  const semFotoTxt = t => SEM_FOTO ? t.replace("Fotos e detalhes", "Detalhes") : t, fb = ch ? ch.fb : semFotoTxt(textoFb(i, v)), ig = ch ? ch.ig : semFotoTxt(textoIg(i, v));
  if (!ch) console.log("IMÓVEL DO DIA: " + i.codigo + " · " + i.titulo + "\nFOTOS:\n" + fotos.join("\n") + "\n\n===== FACEBOOK =====\n" + fb + "\n\n===== INSTAGRAM =====\n" + ig + "\n");
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), fs = await import("node:fs"), ARQ = "divulgar/robo-ultimo-dia.txt";
  if (!TESTE && !process.env.PEDIDO && process.env.GITHUB_EVENT_NAME === "schedule" && fs.existsSync(ARQ) && fs.readFileSync(ARQ, "utf8").trim() === hoje) { console.log("Hoje (" + hoje + ") já foi postado. Nada a fazer."); return }
  if (!TOKEN && process.env.SO_PREVIA !== "sim" && !process.env.PEDIDO) { console.log("::error::SECRET META_PAGE_TOKEN ausente ou vazio. Crie em Settings > Secrets and variables > Actions. Nada foi postado."); process.exit(1) }
  // Vídeo (Reels e Stories), no imóvel do dia e no pedido do botão "Divulgar em tudo" (desde 23/12/2026). Se o vídeo não sair, posta as fotos.
  let video = ch ? ch.video : "";
  if (!ch && process.env.VIDEO === "sim" && process.env.SO_CONFERIR !== "sim") { try { video = await fazVideo(i, fotos, process.env.ESTILO ? +process.env.ESTILO : dia); console.log("🎬 Vídeo pronto: " + video + " (" + Math.round(fs.statSync(video).size / 1024) + " KB)") }
    catch (e) { console.log("::warning::O vídeo não saiu; vai com fotos. Detalhe: " + String(e.message).slice(0, 400)) } }
  if (TESTE) { console.log(TOKEN ? "Só prévia: nada foi postado." : "Sem a chave da Meta ainda: só prévia."); return }

  // As chaves podem ser de USUÁRIO (vida longa) ou de PÁGINA: o robô descobre sozinho as chaves de cada Página
  const PAGINAS = [{ id: "510205592173482", nome: "FCosta corretor", insta: true }, { id: "104288041290126", nome: "Canal de Missões em Ação", insta: true }];
  const chaves = {};
  for (const tk of TOKENS) { TOKEN = tk;
    try { const c = await api("/me/accounts", { fields: "id,name,access_token", limit: "100" }, "GET"); (c.data || []).forEach(p => { if (!chaves[p.id]) chaves[p.id] = p.access_token }) }
    catch (e) { try { const eu = await api("/me", { fields: "id,name" }, "GET"); if (!chaves[eu.id]) chaves[eu.id] = tk } catch (e2) { console.log("::error::SECRET " + (tk === process.env.META_PAGE_TOKEN ? "META_PAGE_TOKEN" : "META_PAGE_TOKEN_2") + " vencido ou cancelado pelo Facebook. Gere uma chave nova e troque o secret. Detalhe: " + String(e2.message).slice(0, 300)) } } }
  if (process.env.SO_CONFERIR === "sim") { // só olha a chave e as ligações; não posta nada
    for (const tk of TOKENS) { TOKEN = tk; const nome = tk === process.env.META_PAGE_TOKEN ? "META_PAGE_TOKEN" : "META_PAGE_TOKEN_2";
      try { console.log("🔑 " + nome + " permissões: " + ((await api("/me/permissions", {}, "GET")).data || []).filter(x => x.status === "granted").map(x => x.permission).join(", ")) } catch (e) { console.log("🔑 " + nome + ": não deu para ler as permissões") } }
    for (const pg of PAGINAS) { if (!chaves[pg.id]) { console.log("🔎 " + pg.nome + ": sem chave"); continue } TOKEN = chaves[pg.id];
      try { const x = await api("/" + pg.id, { fields: "instagram_business_account{id,username},connected_instagram_account{id,username}" }, "GET"); console.log("🔎 " + pg.nome + ": " + JSON.stringify({ profissional: x.instagram_business_account || null, ligado: x.connected_instagram_account || null })) }
      catch (e) { console.log("🔎 " + pg.nome + ": " + String(e.message).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 300)) } }
    if (process.env.BUFFER_API_KEY) await (await import("./buffer.mjs")).conferirBuffer(); else console.log("🔎 Buffer: sem chave (BUFFER_API_KEY)");
    return }
  if (!ch) ATUAL = { chave: i.codigo || i.id, dia: hoje };
  let erros = 0, feitas = 0, enviadas = 0; // enviadas: o vídeo foi, mas a confirmação falhou
  for (const pg of PAGINAS) { if (!chaves[pg.id]) { console.log("::error::Nada postado na Página " + pg.nome + ": nenhuma chave válida para ela."); continue }
    TOKEN = chaves[pg.id];
    // Chamada: no Facebook, só a Página FCosta corretor. O Instagram do Sérgio está ligado à outra Página, por isso ela entra só para ele.
    if (ch && pg.id !== PAGINAS[0].id) { console.log("Página: " + pg.nome + " (só o Instagram)"); await instaReel(pg, video, ig); continue }
    try { const link = await postar(pg, fotos, fb, ig, video); feitas++; if (!process.env.PEDIDO) anotaVideo(fs, pg, i, link, hoje); if (pg.id === PAGINAS[0].id) await anotaPostagem("Facebook", link) } catch (e) { erros++; if (e.jaEnviado) enviadas++; console.error("❌ " + pg.nome + ": " + e.message); console.log("::error::" + pg.nome + ": " + String(e.message).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 900)) } }
  if ((feitas || enviadas) && !process.env.PEDIDO) { fs.mkdirSync("divulgar", { recursive: true }); fs.writeFileSync(ARQ, hoje + "\n") } /* pedido do botão "Divulgar em tudo" não conta como o imóvel do dia */
  // TikTok, Threads e Google pelo Buffer: só no pedido do botão, e só se o Facebook saiu (assim "Tentar de novo" não repete).
  if (process.env.PEDIDO && process.env.BUFFER_API_KEY && video && feitas) { try {
    const reg = ch ? "divulgar/chamadas/" + i.id.slice(3) : "";
    await (await import("./buffer.mjs")).postarBuffer({ video, threads: textoThreads(i, ch), legenda: ig, ia: i.id === "ch-costinha", link: ch ? ch.url : i.link, imagem: ch ? reg + "-google.jpg" : fotos[0],
      google: ch ? [ch.i.titulo, "", ch.desc, "", CFG.nome + " · " + CFG.creci].join("\n") : textoGoogle(i) }) } catch (e) { console.log("::error::Buffer: " + String(e.message).slice(0, 300)) } }
  if (erros || !feitas) process.exit(1);
}
// Guarda o link do post do dia para a página "Vídeo do dia no meu grupo" (grupo-facebook.html) da Central.
// Vale o da Página FCosta corretor; o da outra Página só entra se o da FCosta não saiu hoje. Um erro aqui só avisa.
const ARQ_VIDEO = "divulgar/video-do-dia.json";
function anotaVideo(fs, pg, i, link, hoje) {
  try { if (!link) return; let ja = {}; try { ja = JSON.parse(fs.readFileSync(ARQ_VIDEO, "utf8")) } catch (e) {}
    if (pg.id !== "510205592173482" && ja.dia === hoje && ja.codigo === i.codigo) return;
    fs.mkdirSync("divulgar", { recursive: true });
    fs.writeFileSync(ARQ_VIDEO, JSON.stringify({ dia: hoje, tipo: link.includes("/reel/") ? "video" : "fotos", post: link, pagina: pg.nome, codigo: i.codigo, titulo: i.titulo, onde: onde(i), preco: preco(i), detalhes: feats(i), status: i.status, foto: cloud(i.fotos[0], 600), link: i.link }, null, 1) + "\n");
  } catch (e) { console.log("::warning::Não guardei o link do vídeo do dia: " + e.message) } }
// 30/12/2026: histórico por imóvel (só código, data, rede e link). A página do proprietário (meu-imovel.html) lê daqui.
// NUNCA gravar aqui nome nem telefone do proprietário: este arquivo é público. Os pedidos do botão já ficam em pedidos-status.json.
const ARQ_POSTAGENS = "divulgar/postagens.json"; let ATUAL = null;
async function anotaPostagem(rede, link) {
  try { if (!link || !ATUAL || process.env.PEDIDO) return; const fs = await import("node:fs"); let h = {}; try { h = JSON.parse(fs.readFileSync(ARQ_POSTAGENS, "utf8")) } catch (e) { if (fs.existsSync(ARQ_POSTAGENS)) throw e }
    const l = h[ATUAL.chave] = h[ATUAL.chave] || []; if (l.some(x => x.u === link)) return;
    l.push({ d: ATUAL.dia, n: rede, u: link }); fs.writeFileSync(ARQ_POSTAGENS, JSON.stringify(h, null, 1) + "\n");
  } catch (e) { console.log("::warning::Não guardei a postagem no histórico: " + e.message) } }
let SEM_FOTO = false; // ligado só quando nenhum imóvel tem foto que abre
async function fazVideo(i, fotos, estilo) { // o estilo muda a cada dia (lista ESTILOS em video-imovel.mjs)
  const { montar } = await import("./video-imovel.mjs"), fs = await import("node:fs"), dir = "/tmp/video-do-dia"; fs.mkdirSync(dir, { recursive: true });
  const arqs = [];
  for (const u of fotos.filter((x, n) => fotos.findIndex(y => fotoLimpa(y) === fotoLimpa(x)) === n)) { try { let r = await fetch(fotoLimpa(u)); if (!r.ok) r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status); const a = dir + "/foto" + arqs.length + ".jpg"; fs.writeFileSync(a, Buffer.from(await r.arrayBuffer())); arqs.push(a) } catch (e) { console.log("foto fora do vídeo: " + e.message) } }
  if (arqs.length < 2 && !SEM_FOTO) throw new Error("menos de 2 fotos baixadas");
  const w = CFG.whats, saida = dir + "/video.mp4";
  const seg = montar({ etiqueta: i.status === "aluguel" ? "PARA ALUGAR" : i.status === "lancamento" ? "LANÇAMENTO" : "À VENDA", tipo: i.tipo, titulo: i.titulo.replace(/\s*[–—-]\s*FC[A-Z]*\d+\s*$/i, ""), onde: onde(i).replace(/(^|\s)(?!(?:d[aeo]s?|e)\s)\p{Ll}/gu, m => m.toUpperCase()).replace(/\s*[–—-]\s*SP\.?$/i, "/SP").replace(/\bSao Paulo\b/g, "São Paulo"), preco: preco(i).replace(/,00(?=$|\/)/, ""), feats: feats(i).split(" · ").filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)),
    codigo: i.codigo, creci: CFG.creci, nome: CFG.nome, whats: "(" + w.slice(0, 2) + ") " + w.slice(2, 7) + "-" + w.slice(7), logo: "sen_fundo_logo.png", fotos: arqs, estilo }, dir + "/partes", saida);
  console.log("Duração: " + seg.toFixed(1) + " s"); return saida }
// Reels da Página: abre o envio, manda o arquivo, publica e confere. Antes de "publicar", qualquer erro volta para as fotos;
// depois não, para nunca sair duas vezes.
async function mandaVideo(pg, dados, onde) {
  const ini = await api("/" + pg.id + "/" + onde, { upload_phase: "start" });
  const r = await fetch(ini.upload_url, { method: "POST", headers: { Authorization: "OAuth " + TOKEN, offset: "0", file_size: String(dados.length), "Content-Type": "application/octet-stream" }, body: dados });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.success) throw new Error("envio do vídeo: " + JSON.stringify(j).slice(0, 300));
  return ini }
// Stories do Facebook (some em 24 h). Se falhar, só avisa: o Reels já saiu.
async function storyFb(pg, video) {
  try { const ini = await mandaVideo(pg, (await import("node:fs")).readFileSync(video), "video_stories");
    const f = await api("/" + pg.id + "/video_stories", { upload_phase: "finish", video_id: ini.video_id });
    console.log("✅ Stories do Facebook postado: " + (f.post_id || ini.video_id));
  } catch (e) { console.log("::error::Stories de " + pg.nome + ": " + semChave(e).slice(0, 600)) } }
const semChave = e => String(e.message).replace(/EAA[A-Za-z0-9]+/g, "[chave]");
async function postarReel(pg, video, texto) {
  const fs = await import("node:fs"), dados = fs.readFileSync(video);
  const ini = await mandaVideo(pg, dados, "video_reels");
  try {
    await api("/" + pg.id + "/video_reels", { upload_phase: "finish", video_id: ini.video_id, video_state: "PUBLISHED", description: texto });
    for (let n = 0; n < 30; n++) { await espera(10000); let s;
      try { s = (await api("/" + ini.video_id, { fields: "status" }, "GET")).status || {} } catch (e) { continue }
      if (s.video_status === "error" || (s.publishing_phase || {}).status === "error" || (s.processing_phase || {}).status === "error") throw new Error("Facebook recusou o vídeo: " + JSON.stringify(s).slice(0, 400));
      if ((s.publishing_phase || {}).status === "complete") { console.log("✅ Vídeo (Reels) postado: https://www.facebook.com/reel/" + ini.video_id); return "https://www.facebook.com/reel/" + ini.video_id } }
    console.log("::warning::Vídeo enviado, mas o Facebook ainda está processando: https://www.facebook.com/reel/" + ini.video_id); return "https://www.facebook.com/reel/" + ini.video_id;
  } catch (e) { e.jaEnviado = true; throw e } }
// O mesmo vídeo no Instagram ligado à Página. Um erro aqui só avisa: o Facebook já saiu e não pode sair de novo.
async function instaReel(pg, video, texto) {
  try {
    const igId = ((await api("/" + pg.id, { fields: "instagram_business_account" }, "GET")).instagram_business_account || {}).id;
    if (!igId || IG_FEITO.has(igId)) { if (!igId) console.log("Esta Página não tem Instagram ligado: só o Facebook."); return }
    IG_FEITO.add(igId);
    for (const tipo of ["REELS", "STORIES"]) { try { await instaVideo(igId, video, tipo, texto) } catch (e) { console.log("::error::Instagram " + tipo + ": " + semChave(e).slice(0, 600)) } }
  } catch (e) { console.log("::error::Instagram: " + semChave(e).slice(0, 600)) } }
async function instaVideo(igId, video, tipo, texto) {
  const dados = (await import("node:fs")).readFileSync(video);
  const c = await api("/" + igId + "/media", { media_type: tipo, upload_type: "resumable", ...(tipo === "REELS" ? { caption: texto } : {}) });
  const r = await fetch(c.uri || "https://rupload.facebook.com/ig-api-upload/" + (process.env.META_VERSAO || "v27.0") + "/" + c.id, { method: "POST", headers: { Authorization: "OAuth " + TOKEN, offset: "0", file_size: String(dados.length) }, body: dados });
  if (!r.ok) throw new Error("envio do vídeo: HTTP " + r.status + " " + (await r.text()).slice(0, 300));
  let st = ""; for (let n = 0; n < 20 && st !== "FINISHED"; n++) { await espera(15000); st = (await api("/" + c.id, { fields: "status_code" }, "GET")).status_code; if (st === "ERROR" || st === "EXPIRED") throw new Error("recusou o vídeo (" + st + ")") }
  if (st !== "FINISHED") throw new Error("demorou demais para preparar o vídeo");
  const pub = await api("/" + igId + "/media_publish", { creation_id: c.id }); let link = "";
  try { link = (await api("/" + pub.id, { fields: "permalink" }, "GET")).permalink || "" } catch (e) {}
  console.log("✅ Instagram " + tipo + " postado: " + pub.id + " " + link); if (tipo === "REELS") await anotaPostagem("Instagram", link) }
async function postar(pg, fotos, fb, ig, video) {
  console.log("Página: " + pg.nome);
  if (video) { try { const link = await postarReel(pg, video, fb); await storyFb(pg, video); if (pg.insta) await instaReel(pg, video, ig); return link } catch (e) { if (e.jaEnviado) throw e; console.log("::warning::Vídeo não aceito em " + pg.nome + "; vai com fotos. Detalhe: " + String(e.message).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 400)) } }
  // Facebook: sobe as fotos sem publicar e depois faz um post único com todas
  const ids = []; for (const u of fotos) { try { ids.push((await api("/" + pg.id + "/photos", { url: u, published: "false" })).id) } catch (e) { console.log("foto pulada: " + e.message) } }
  if (!ids.length) throw new Error("O Facebook não aceitou nenhuma foto. Nada foi postado, para não sair em branco."); // 29/12/2026
  const p = {}; ids.forEach((id, n) => p["attached_media[" + n + "]"] = JSON.stringify({ media_fbid: id }));
  const post = await api("/" + pg.id + "/feed", { message: fb, ...p });
  console.log("✅ Facebook postado: " + post.id); const link = "https://www.facebook.com/" + post.id;
  if (!pg.insta) return link;
  const igId = ((await api("/" + pg.id, { fields: "instagram_business_account" }, "GET")).instagram_business_account || {}).id;
  // Instagram: carrossel (ou foto única)
  if (!igId || IG_FEITO.has(igId)) { if (!igId) console.log("Esta Página não tem Instagram ligado: só o Facebook."); return link }
    IG_FEITO.add(igId);
  fotos = paraInsta(fotos); let cont;
  if (fotos.length > 1) { const filhos = []; for (const u of fotos) filhos.push((await api("/" + igId + "/media", { image_url: u, is_carousel_item: "true" })).id);
    cont = (await api("/" + igId + "/media", { media_type: "CAROUSEL", children: filhos.join(","), caption: ig })).id }
  else cont = (await api("/" + igId + "/media", { image_url: fotos[0], caption: ig })).id;
  for (let n = 0; n < 20; n++) { const s = await api("/" + cont, { fields: "status_code" }, "GET"); if (s.status_code === "FINISHED") break; if (s.status_code === "ERROR") throw new Error("Instagram recusou a mídia"); await espera(5000) }
  const pub = await api("/" + igId + "/media_publish", { creation_id: cont });
  console.log("✅ Instagram postado: " + pub.id);
  try { await anotaPostagem("Instagram", (await api("/" + pub.id, { fields: "permalink" }, "GET")).permalink) } catch (e) {}
  return link;
}
main().catch(e => { console.error("❌ " + e.message); console.log("::error::" + String(e.message).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 900)); process.exit(1) });
