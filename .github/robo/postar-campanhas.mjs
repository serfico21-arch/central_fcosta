// Robô das campanhas de captação: 1 vez por semana posta a próxima campanha
// ("Quer vender seu imóvel?" etc.) na Página FCosta corretor (Facebook) e no Instagram.
// Leva sempre ao formulário fcostacorretor.com/anuncie. Sem WhatsApp no post.
// A chave da Meta fica só no cofre do GitHub (secret META_PAGE_TOKEN).
import fs from "node:fs";
const G = "https://graph.facebook.com/" + (process.env.META_VERSAO || "v27.0");
const TOKENS = [process.env.META_PAGE_TOKEN, process.env.META_PAGE_TOKEN_2].filter(Boolean);
const TESTE = process.env.SO_PREVIA === "sim" || !TOKENS.length;
const IMG = "https://raw.githubusercontent.com/serfico21-arch/central_fcosta/main/divulgar/campanhas/";
const PAGINA = "510205592173482"; // FCosta corretor (só imóveis)
const ARQ = "divulgar/campanha-ultima.txt"; // "AAAA-MM-DD N"
const ASS = "Sergio Costa - Corretor de Imóveis | CRECI-SP 294791-F | CNAI 52708";
const LINK = "fcostacorretor.com/anuncie";
const C = [
  { fb: ["Quer vender seu imóvel com segurança?", "Cuido de tudo: anúncio no site e nas redes, atendimento aos interessados e acompanhamento da documentação até a escritura."],
    ig: ["Quer vender seu imóvel com segurança?", "Anúncio no site e nas redes, atendimento aos interessados e acompanhamento da documentação."], tags: "#vendaseuimovel #corretordeimoveis #imoveissp #fcostacorretor" },
  { fb: ["Você sabe quanto vale o seu imóvel hoje?", "Preço certo é o primeiro passo para vender bem. Sou corretor com registro no CNAI e analiso imóveis da região antes de você anunciar."],
    ig: ["Você sabe quanto vale o seu imóvel hoje?", "Preço certo é o primeiro passo para vender bem."], tags: "#avaliacaodeimoveis #vendaseuimovel #corretordeimoveis #fcostacorretor" },
  { fb: ["Seu imóvel está à venda há muito tempo e ninguém aparece?", "Aqui ele ganha tour em vídeo narrado, fotos grandes no site e divulgação nas redes sociais. Mais gente vendo o seu imóvel, todos os dias."],
    ig: ["Seu imóvel está parado?", "Tour em vídeo narrado, fotos grandes no site e divulgação nas redes."], tags: "#vendaseuimovel #tourvirtual #corretordeimoveis #fcostacorretor" },
  { fb: ["Herdou um imóvel e não sabe por onde começar?", "Converso com você sem compromisso, passo a lista do que precisa providenciar e acompanho até o cartório. Tudo com calma."],
    ig: ["Herdou um imóvel e não sabe por onde começar?", "Orientação para organizar a papelada e vender com calma."], tags: "#imoveldeheranca #vendaseuimovel #corretordeimoveis #fcostacorretor" },
  { fb: ["Vender um imóvel é uma decisão importante. Faça com quem você confia.", "Corretor credenciado, CRECI-SP 294791-F e CNAI 52708, com atendimento pessoal e direto em cada etapa."],
    ig: ["Vender um imóvel é uma decisão importante. Faça com quem você confia.", "CRECI-SP 294791-F | CNAI 52708"], tags: "#corretordeconfianca #vendaseuimovel #corretordeimoveis #fcostacorretor" }];
const textoFb = c => [...c.fb, "", "Preencha o formulário em poucos minutos:", "https://" + LINK + "/?utm_source=facebook&utm_medium=organico&utm_campaign=captacao", "", ASS].join("\n");
const textoIg = c => [...c.ig, "", "Preencha o formulário: link na bio.", "", ASS, "", c.tags].join("\n");

let TOKEN = "";
async function api(caminho, params = {}, metodo = "POST") {
  const u = new URL(G + caminho); const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const r = metodo === "GET" ? await fetch(u + "?" + body) : await fetch(u, { method: "POST", body });
  const j = await r.json(); if (!r.ok || j.error) throw new Error(caminho + ": " + JSON.stringify(j.error || j)); return j }
const espera = ms => new Promise(r => setTimeout(r, ms));
const limpa = s => String(s).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 900);

async function main() {
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const [ultData, ultN] = fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8").trim().split(/\s+/) : ["", "0"];
  const n = process.env.CAMPANHA ? +process.env.CAMPANHA : (+ultN % C.length) + 1; // 1..5 e recomeça
  const c = C[n - 1]; if (!c) throw new Error("Campanha " + n + " não existe (use 1 a " + C.length + ")");
  const img = IMG + "campanha-0" + n + ".jpg";
  console.log("CAMPANHA " + n + "\nARTE: " + img + "\n\n===== FACEBOOK =====\n" + textoFb(c) + "\n\n===== INSTAGRAM =====\n" + textoIg(c) + "\n");
  if (!TESTE && process.env.GITHUB_EVENT_NAME === "schedule" && ultData) {
    const dias = (Date.parse(hoje) - Date.parse(ultData)) / 864e5;
    if (dias < 6) { console.log("Última campanha em " + ultData + ". Próxima só daqui a uma semana."); return } }
  if (TESTE) { console.log(TOKENS.length ? "Só prévia: nada foi postado." : "Sem a chave da Meta: só prévia."); return }

  let chave = "";
  for (const tk of TOKENS) { if (chave) break; TOKEN = tk;
    try { const r = await api("/me/accounts", { fields: "id,access_token", limit: "100" }, "GET"); chave = ((r.data || []).find(p => p.id === PAGINA) || {}).access_token || "" }
    catch (e) { try { if ((await api("/me", { fields: "id" }, "GET")).id === PAGINA) chave = tk } catch (e2) { console.log("::error::Chave inválida: " + limpa(e2.message)) } } }
  if (!chave) throw new Error("Sem chave para a Página FCosta corretor");
  TOKEN = chave;
  let feitas = 0, erros = 0;
  try { const p = await api("/" + PAGINA + "/photos", { url: img, caption: textoFb(c) }); console.log("Facebook postado: " + (p.post_id || p.id)); feitas++ }
  catch (e) { erros++; console.log("::error::Facebook: " + limpa(e.message)) }
  try { const igId = ((await api("/" + PAGINA, { fields: "instagram_business_account" }, "GET")).instagram_business_account || {}).id;
    if (!igId) console.log("::warning::Página sem Instagram ligado.");
    else { const cont = (await api("/" + igId + "/media", { image_url: img, caption: textoIg(c) })).id;
      for (let k = 0; k < 20; k++) { const s = await api("/" + cont, { fields: "status_code" }, "GET"); if (s.status_code === "FINISHED") break; if (s.status_code === "ERROR") throw new Error("Instagram recusou a imagem"); await espera(5000) }
      console.log("Instagram postado: " + (await api("/" + igId + "/media_publish", { creation_id: cont })).id); feitas++ } }
  catch (e) { erros++; console.log("::error::Instagram: " + limpa(e.message)) }
  if (feitas) fs.writeFileSync(ARQ, hoje + " " + n + "\n");
  if (erros || !feitas) process.exit(1);
}
main().catch(e => { console.log("::error::" + limpa(e.message)); process.exit(1) });
