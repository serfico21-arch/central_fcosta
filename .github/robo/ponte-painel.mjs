// Ponte do Claude com o Painel ADM (Firebase do site fcostacorretor.com).
// Lê pedidos em ponte/pedidos/*.json, guarda o valor antigo (backup),
// grava no Firebase com a chave do robô (secret FIREBASE_ROBO) e
// atualiza o espelho público em ponte/espelho/.
// A chave nunca fica no código: vem só do cofre do GitHub.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DB = "https://fcosta2026-847c3-default-rtdb.firebaseio.com";
// Só estas pastas do Painel podem ser mexidas pela ponte.
const LIBERADAS = ["fcosta_imoveis", "fcosta_imoveis_paginas", "fcosta_config", "fcosta_dicas", "fcosta_curiosidades", "fcosta_secundario"];
// O espelho só copia o que já é público (lido sem senha).
const ESPELHO = ["fcosta_imoveis", "fcosta_config", "fcosta_dicas", "fcosta_curiosidades"];
const DIR = "ponte", PED = path.join(DIR, "pedidos"), FEITOS = path.join(DIR, "feitos"), ESP = path.join(DIR, "espelho");
const agora = () => new Date().toISOString();
const b64u = b => Buffer.from(b).toString("base64url");

async function tokenRobo() {
  const bruto = process.env.FIREBASE_ROBO;
  if (!bruto) return null;
  const sa = JSON.parse(bruto), t = Math.floor(Date.now() / 1000);
  const cab = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corpo = b64u(JSON.stringify({ iss: sa.client_email, aud: "https://oauth2.googleapis.com/token", iat: t, exp: t + 3600,
    scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email" }));
  const ass = crypto.createSign("RSA-SHA256").update(cab + "." + corpo).sign(sa.private_key, "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: cab + "." + corpo + "." + ass }) });
  const j = await r.json(); if (!r.ok) throw new Error("Chave do robô recusada: " + JSON.stringify(j));
  return j.access_token;
}

function caminhoOk(c) {
  if (typeof c !== "string" || !c || /[.#$\[\]]/.test(c) || c.includes("//") || c.startsWith("/")) return false;
  return LIBERADAS.includes(c.split("/")[0]);
}

async function fb(caminho, metodo, token, valor) {
  const u = DB + "/" + caminho + ".json" + (token ? "?access_token=" + encodeURIComponent(token) : "");
  const r = await fetch(u, { method: metodo, headers: { "Content-Type": "application/json" }, body: valor === undefined ? undefined : JSON.stringify(valor) });
  const txt = await r.text(); if (!r.ok) throw new Error(metodo + " " + caminho + ": HTTP " + r.status + " " + txt.slice(0, 200));
  return txt ? JSON.parse(txt) : null;
}

const METODO = { atualizar: "PATCH", gravar: "PUT", apagar: "DELETE" };

async function main() {
  fs.mkdirSync(FEITOS, { recursive: true }); fs.mkdirSync(ESP, { recursive: true });
  const arquivos = fs.existsSync(PED) ? fs.readdirSync(PED).filter(f => f.endsWith(".json")).sort() : [];
  let token = null, erroToken = null;
  if (arquivos.length) { try { token = await tokenRobo(); } catch (e) { erroToken = e.message; } }
  let falhou = false;
  for (const f of arquivos) {
    const res = { arquivo: f, quando: agora(), status: "ok", ops: [] };
    try {
      const p = JSON.parse(fs.readFileSync(path.join(PED, f), "utf8"));
      res.descricao = p.descricao || ""; res.teste = !!p.teste;
      const ops = Array.isArray(p.ops) ? p.ops : [];
      for (const o of ops) {
        if (!METODO[o.tipo]) throw new Error("Tipo inválido: " + o.tipo + " (use atualizar, gravar ou apagar)");
        if (!caminhoOk(o.caminho)) throw new Error("Caminho não liberado: " + o.caminho);
        if (o.tipo !== "apagar" && (o.valor === undefined || o.valor === null)) throw new Error("Falta valor em " + o.caminho);
        if (o.tipo === "atualizar" && typeof o.valor !== "object") throw new Error("atualizar precisa de um objeto em " + o.caminho);
      }
      if (ops.length && !p.teste && !token) throw new Error(erroToken || "Falta a chave do robô (secret FIREBASE_ROBO)");
      for (const o of ops) {
        const antes = await fb(o.caminho, "GET", token);
        const r = { tipo: o.tipo, caminho: o.caminho, antes };
        if (!p.teste) { await fb(o.caminho, METODO[o.tipo], token, o.tipo === "apagar" ? undefined : o.valor); r.depois = await fb(o.caminho, "GET", token); }
        else r.seria = o.valor ?? null;
        res.ops.push(r);
      }
    } catch (e) { res.status = "erro"; res.erro = e.message; falhou = true; }
    fs.writeFileSync(path.join(FEITOS, f.replace(/\.json$/, "") + "." + Date.now() + ".json"), JSON.stringify(res, null, 2));
    fs.unlinkSync(path.join(PED, f));
    console.log((res.status === "ok" ? "OK " : "ERRO ") + f + (res.erro ? " → " + res.erro : ""));
  }
  for (const n of ESPELHO) {
    try {
      const d = await fb(n, "GET", null);
      // Endereço completo não vai para o GitHub (repositório público).
      if (n === "fcosta_imoveis" && d) for (const v of Object.values(d)) if (v && typeof v === "object") delete v.endereco;
      fs.writeFileSync(path.join(ESP, n + ".json"), JSON.stringify(d, null, 1));
    }
    catch (e) { console.log("Espelho " + n + " não é público: " + e.message.slice(0, 80)); try { fs.unlinkSync(path.join(ESP, n + ".json")); } catch {} }
  }
  fs.writeFileSync(path.join(ESP, "ATUALIZADO.txt"), agora() + "\n");
  if (falhou) { console.log("::error::Algum pedido falhou. Veja ponte/feitos/."); process.exitCode = 1; }
}
main().catch(e => { console.log("::error::" + e.message); process.exit(1); });
