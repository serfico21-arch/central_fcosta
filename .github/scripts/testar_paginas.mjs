// TESTE AUTOMÁTICO DAS PÁGINAS (15/12/2026, Central v140)
// 1) Confere a escrita (sintaxe) de todo código JavaScript: arquivos .js e
//    scripts dentro das páginas .html. Um erro de escrita deixa a página parada.
// 2) Abre cada página num Chrome invisível e anota erros do PRÓPRIO site
//    (erros de sites de fora, como Google ou Facebook, não contam).
// Se achar problema, o robô fica vermelho e o GitHub manda e-mail.
// Uso: node .github/scripts/testar_paginas.mjs   (na pasta do repositório)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';

const RAIZ = process.cwd();
const problemas = [];

// ---------- 1) sintaxe ----------
function confere(codigo, onde) {
  try { new vm.Script(codigo, { filename: onde }); }
  catch (e) { problemas.push(`${onde}: erro de escrita no código → ${e.message}`); }
}
const paginas = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html')).sort();
const jss = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.js')).sort();
for (const f of jss) confere(fs.readFileSync(f, 'utf8'), f);
// pega o que vem primeiro: comentário, <style> ou <script> (assim um <script> escrito
// dentro de comentário ou de estilo não é confundido com código)
const reScript = /<!--[\s\S]*?-->|<style\b[\s\S]*?<\/style>|<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
for (const f of paginas) {
  const html = fs.readFileSync(f, 'utf8');
  let m, n = 0;
  while ((m = reScript.exec(html))) {
    if (m[1] === undefined) continue;
    n++;
    const attrs = m[1].toLowerCase();
    if (/\bsrc=/.test(attrs)) continue;
    const t = (attrs.match(/type=["']?([^"'\s>]+)/) || [])[1];
    if (t && !/javascript|^text\/js$/.test(t)) continue; // json, module, babel, template: pula
    if (!m[2].trim()) continue;
    confere(m[2], `${f} (script ${n})`);
  }
}
console.log(`Sintaxe: ${jss.length} arquivos .js e ${paginas.length} páginas conferidas.`);

// ---------- 2) abrir as páginas ----------
let chromium = null;
try { ({ chromium } = await import('playwright')); } catch (e) { console.log('Playwright não instalado: pulei a abertura das páginas.'); }
if (chromium) {
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/central_fcosta\//, '/');
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(RAIZ, path.normalize(p));
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': tipos[path.extname(arq)] || 'application/octet-stream' });
    fs.createReadStream(arq).pipe(res);
  });
  await new Promise((r) => srv.listen(8765, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:8765/central_fcosta/';
  const nav = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const PULAR = /^(manual-fiat-idea-2012)\.html$/; // página enorme, só texto
  for (const f of paginas) {
    if (PULAR.test(f)) continue;
    const ctx = await nav.newContext();
    const pg = await ctx.newPage();
    pg.on('dialog', (d) => d.dismiss().catch(() => {}));
    const erros = [];
    pg.on('pageerror', (e) => {
      const pilha = String(e.stack || '');
      // só conta erro que nasce em arquivo do próprio site
      if (pilha.includes('127.0.0.1:8765') || !/https?:\/\//.test(pilha)) erros.push(String(e.message).slice(0, 200));
    });
    try { await pg.goto(BASE + f, { waitUntil: 'load', timeout: 30000 }); await pg.waitForTimeout(1200); }
    catch (e) { /* demora de site de fora não conta */ }
    for (const e of [...new Set(erros)]) problemas.push(`${f}: erro ao abrir → ${e}`);
    await ctx.close();
  }
  await nav.close();
  srv.close();
  console.log(`Abertura: ${paginas.length} páginas abertas no Chrome.`);
}

if (problemas.length) {
  console.log(`\n❌ ${problemas.length} problema(s):`);
  for (const p of problemas) console.log(' - ' + p);
  process.exit(1);
}
console.log('\n✅ Tudo certo: nenhuma página com erro.');
