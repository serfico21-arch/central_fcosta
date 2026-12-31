// Posta um aviso avulso (imagem + texto) só na Página FCosta corretor do Facebook.
// Lê divulgar/avisos/NOME.jpg e NOME.txt. Depois de postar, grava NOME.postado, para nunca sair 2 vezes.
import fs from "node:fs";
const G = "https://graph.facebook.com/" + (process.env.META_VERSAO || "v27.0"), PAGINA = "510205592173482";
const TOKENS = [process.env.META_PAGE_TOKEN, process.env.META_PAGE_TOKEN_2].filter(Boolean);
const limpa = s => String(s).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 900);
async function le(r) { const j = await r.json(); if (!r.ok || j.error) throw new Error(JSON.stringify(j.error || j)); return j }
const pega = (c, tk, fields) => fetch(G + c + "?" + new URLSearchParams({ fields, limit: "100", access_token: tk })).then(le);
async function main() {
  const nome = process.env.AVISO || ""; if (!/^[a-z0-9-]+$/.test(nome)) throw new Error("Nome do aviso inválido");
  const base = "divulgar/avisos/" + nome, texto = fs.readFileSync(base + ".txt", "utf8").trim(), img = fs.readFileSync(base + ".jpg");
  console.log(texto + "\n\nImagem: " + base + ".jpg (" + Math.round(img.length / 1024) + " KB)");
  if (fs.existsSync(base + ".postado")) { console.log("Já foi postado. Nada a fazer."); return }
  let chave = "";
  for (const tk of TOKENS) { if (chave) break;
    try { chave = (((await pega("/me/accounts", tk, "id,access_token")).data || []).find(p => p.id === PAGINA) || {}).access_token || "" }
    catch (e) { try { if ((await pega("/me", tk, "id")).id === PAGINA) chave = tk } catch (e2) { console.log("::warning::Chave inválida: " + limpa(e2.message)) } } }
  if (!chave) throw new Error("Sem chave para a Página FCosta corretor. Nada foi postado.");
  if (process.env.SO_PREVIA !== "nao") { console.log("Chave certa. Só prévia: nada foi postado."); return }
  const f = new FormData(); f.set("caption", texto); f.set("access_token", chave); f.set("source", new Blob([img], { type: "image/jpeg" }), nome + ".jpg");
  const p = await le(await fetch(G + "/" + PAGINA + "/photos", { method: "POST", body: f })), id = p.post_id || p.id;
  fs.writeFileSync(base + ".postado", "https://www.facebook.com/" + id + "\n");
  console.log("Facebook postado: https://www.facebook.com/" + id);
}
main().catch(e => { console.log("::error::" + limpa(e.message)); process.exit(1) });
