// VÍDEO DO IMÓVEL DO DIA: junta as fotos do Painel num vídeo em pé (1080x1920) para Reels e Stories.
// Usa só o ffmpeg (grátis, roda no GitHub). Preço, bairro, quartos e CRECI vêm do cadastro, nunca de I.A.
// AJUDA: para mudar o tempo de cada foto, mexa em CENA; o tempo da tela final é FINAL (Stories aceita até 60 s no total).
// AJUDA: cada dia usa um ESTILO da lista abaixo. Para criar outro, copie uma linha e troque cores, desenho, passagem e música.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const W = 1080, H = 1920, FPS = 30, CENA = 3.6, FINAL = 5, TROCA = 0.5;
const FFMPEG = process.env.FFMPEG || "ffmpeg", FONTES = path.join(path.dirname(fileURLToPath(import.meta.url)), "fontes");
// desenho: "centro" (foto no meio, fundo desfocado) · "painel" (foto grande andando, faixa de cor embaixo) · "moldura" (fundo liso, foto com borda)
export const ESTILOS = [
  { nome: "Azul e ouro",    desenho: "centro",  fundo: "0x0B1B33", cor: "0xF2C14E", texto: "white",    troca: "fade",       musica: 0, fim: "Gostou deste imóvel?" },
  { nome: "Verde painel",   desenho: "painel",  fundo: "0x0F3D2E", cor: "0xF6D98B", texto: "white",    troca: "slideleft",  musica: 1, fim: "Quer conhecer de perto?" },
  { nome: "Claro moldura",  desenho: "moldura", fundo: "0xF5F1E8", cor: "0xB5482A", texto: "0x1B2A41", troca: "wipeleft",   musica: 2, fim: "Vamos agendar uma visita?" },
  { nome: "Vinho",          desenho: "centro",  fundo: "0x4A1224", cor: "0xFFD27A", texto: "white",    troca: "circleopen", musica: 1, fim: "Ficou interessado?" },
  { nome: "Azul painel",    desenho: "painel",  fundo: "0x12305C", cor: "0xFFFFFF", texto: "white",    troca: "smoothup",   musica: 2, fim: "Este pode ser o seu!" },
  { nome: "Preto moldura",  desenho: "moldura", fundo: "0x141414", cor: "0xF2C14E", texto: "white",    troca: "fadeblack",  musica: 0, fim: "Quer saber mais?" },
  { nome: "Terra painel",   desenho: "painel",  fundo: "0x7A3B1D", cor: "0xFFE3B0", texto: "white",    troca: "slideup",    musica: 0, fim: "Fale com o corretor!" }];

const semEmoji = s => String(s || "").replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1F1E6}-\u{1F1FF}]/gu, "").replace(/\s+/g, " ").trim();
// quebra o texto em até "max" linhas; se não couber, termina com "…"
export function quebra(txt, porLinha, max) {
  const linhas = []; let l = "";
  for (const p of semEmoji(txt).split(" ")) { if (l && (l + " " + p).length > porLinha) { linhas.push(l); l = p } else l = l ? l + " " + p : p }
  if (l) linhas.push(l);
  if (linhas.length > max) { linhas.length = max; linhas[max - 1] = linhas[max - 1].replace(/(\s+(e|de|da|do|com|em|a|o|para))?[\s,–-]*$/i, "") + "…" }
  return linhas }

// música calma feita aqui mesmo (sem direitos autorais de ninguém); 3 jeitos
const MUSICAS = [
  { passo: 0.3, ordem: [0, 1, 2, 3, 2, 1, 2, 3], acordes: [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 392]] },
  { passo: 0.22, ordem: [0, 2, 1, 3, 1, 2, 3, 2], acordes: [[293.66, 369.99, 440, 587.33], [246.94, 293.66, 369.99, 493.88], [196, 246.94, 293.66, 392], [220, 277.18, 329.63, 440]] },
  { passo: 0.4, ordem: [0, 1, 3, 2, 1, 3], acordes: [[174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392], [220, 261.63, 329.63, 440], [261.63, 329.63, 392, 523.25]] }];
function musica(arq, seg, qual) {
  const sr = 48000, n = Math.floor(seg * sr), mix = new Float32Array(n), { passo, ordem, acordes } = MUSICAS[qual], comp = passo * ordem.length;
  const nota = (t0, f, dur, vol) => { const a = Math.floor(t0 * sr), b = Math.min(n, a + Math.floor(dur * sr));
    for (let k = a; k < b; k++) { const t = (k - a) / sr, env = Math.min(1, t / 0.015) * Math.exp(-t * 2.2) * Math.min(1, (dur - t) / 0.05);
      mix[k] += vol * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) + 0.1 * Math.sin(6 * Math.PI * f * t)) } };
  for (let t = 0, c = 0; t < seg; t += comp, c++) { const a = acordes[c % 4]; nota(t, a[0] / 2, comp, 0.22);
    ordem.forEach((q, i) => nota(t + i * passo, a[q] * (i > 3 ? 2 : 1), 1.6, 0.13)) }
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let k = 0; k < n; k++) { const s = k / sr, v = mix[k] * Math.min(1, s / 0.8, (seg - s) / 1.5); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32000), 44 + k * 2) }
  fs.writeFileSync(arq, buf) }

const rodar = a => { const x = spawnSync(FFMPEG, ["-hide_banner", "-y", ...a], { encoding: "utf8", maxBuffer: 1 << 26 }); if (x.error) throw x.error; return x };
const ff = a => { const x = rodar(["-loglevel", "error", ...a]); if (x.status !== 0) throw new Error("ffmpeg: " + x.stderr.slice(-400)) };
function medida(foto) { const m = rodar(["-i", foto]).stderr.match(/Video:.*?\s(\d{2,5})x(\d{2,5})/); if (!m) throw new Error("foto ilegível: " + foto); return [+m[1], +m[2]] }

// dados: { etiqueta, titulo, onde, preco, feats:[...], codigo, creci, nome, whats, logo, fotos:[arquivos], estilo: número (muda a cada dia) }
export function montar(dados, pasta, saida) {
  fs.mkdirSync(pasta, { recursive: true });
  const E = ESTILOS[(((dados.estilo || 0) % ESTILOS.length) + ESTILOS.length) % ESTILOS.length]; let nt = 0;
  const claro = E.texto !== "white", sombra = claro ? "" : ":shadowcolor=black@0.7:shadowx=2:shadowy=3";
  const txt = (t, o) => { const arq = path.join(pasta, "t" + (nt++) + ".txt"); fs.writeFileSync(arq, t);
    return "drawtext=fontfile=" + path.join(FONTES, o.fino ? "Inter-Medium.otf" : "Inter-Bold.otf") + ":textfile=" + arq + ":expansion=none:fontsize=" + o.tam + ":fontcolor=" + (o.cor || E.texto) + ":x=(w-text_w)/2:y=" + o.y
      + (o.caixa ? ":box=1:boxcolor=" + o.caixa + ":boxborderw=22" : sombra) };
  const varias = (linhas, y, passo, o) => linhas.map((l, k) => txt(l, { ...o, y: y + k * passo }));
  const chip = y => txt(dados.etiqueta, { tam: 44, y, cor: claro ? "white" : E.fundo, caixa: E.cor });
  const preco = y => txt(dados.preco, { tam: Math.min(84, Math.floor(1500 / dados.preco.length)), y, cor: E.cor });
  const lugar = y => txt(dados.onde, { tam: Math.min(42, Math.floor(1700 / Math.max(1, dados.onde.length))), y, fino: 1 });
  const info = dados.feats.slice(0, 4), titulo = quebra(dados.titulo, 30, 3), partes = [];
  const X264 = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-g", String(FPS * 2), "-r", String(FPS)];
  const recado = (k, y) => [ // o que muda embaixo de cada foto
    () => [preco(y), lugar(y + 110)],
    () => varias(quebra(dados.onde, 26, 2), y, 70, { tam: 56 }),
    () => info.length ? varias(info, y - 15, 62, { tam: 48 }) : [preco(y)],
    () => [preco(y)],
    () => [txt("Agende sua visita", { tam: 60, y }), txt("Chame no WhatsApp", { tam: 44, y: y + 90, fino: 1 })]][k % 5]();
  // cada desenho diz como pôr a foto; devolve o filtro completo até [v]
  const fim = "loop=" + (Math.round(CENA * FPS) - 1) + ":1:0,setpts=N/" + FPS + "/TB";
  const zoom = (k, w, h, q) => "scale=" + w * 2 + ":" + h * 2 + ",setsar=1,zoompan=z='" + (k % 2 ? "1.10-0.10*on/" : "1+0.10*on/") + q + "':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=" + q + ":fps=" + FPS + ":s=" + w + "x" + h;
  const cabe = (fw, fh, mw, mh) => { const e = Math.min(mw / fw, mh / fh); return [2 * Math.round(fw * e / 2), 2 * Math.round(fh * e / 2)] }; // a foto aparece inteira, sem cortar
  const liso = "color=c=" + E.fundo + ":s=" + W + "x" + H + ":r=" + FPS + ":d=" + CENA + ",format=yuv420p,setsar=1";
  const DESENHO = {
    centro: (fw, fh, k, q) => { const [w, h] = cabe(fw, fh, W, 780);
      return "[0:v]split[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,gblur=sigma=10,eq=brightness=-0.25,scale=" + W + ":" + H + ",setsar=1," + [chip(262), ...varias(titulo, 350, 66, { tam: 54 }), ...recado(k, 1400)].join(",") + "," + fim + "[bg];[b]" + zoom(k, w, h, q) + "[ft];[bg][ft]overlay=(W-w)/2:" + Math.round(570 + (780 - h) / 2) + "[v]" },
    painel: (fw, fh, k, q) => { const alt = 1120, e = Math.max(W * 1.06 / fw, alt / fh), w = 2 * Math.round(fw * e / 2), h = 2 * Math.round(fh * e / 2), p = "n/" + (q - 1); // a foto anda de um lado para o outro
      return liso + "," + [...varias(titulo, 1180, 62, { tam: 50 }), ...recado(k, 1400)].join(",") + "[bg];[0:v]scale=" + w + ":" + h + ",setsar=1," + fim + ",crop=" + W + ":" + alt + ":x='(iw-ow)*" + (k % 2 ? "(1-" + p + ")" : p) + "':y='(ih-oh)/2'," + chip(262) + "[ft];[bg][ft]overlay=0:0:shortest=1[v]" },
    moldura: (fw, fh, k, q) => { const [w, h] = cabe(fw, fh, 980, 760);
      return liso + "," + [chip(262), ...varias(titulo, 350, 66, { tam: 54 }), ...recado(k, 1420)].join(",") + "[bg];[0:v]" + zoom(k, w, h, q) + ",pad=iw+28:ih+28:14:14:" + (claro ? "white" : E.cor) + "[ft];[bg][ft]overlay=(W-w)/2:" + Math.round(575 + (788 - h - 28) / 2) + ":shortest=1[v]" } };
  dados.fotos.forEach((foto, k) => {
    const [fw, fh] = medida(foto), q = Math.round(CENA * FPS), out = path.join(pasta, "c" + k + ".mp4");
    ff(["-i", foto, "-filter_complex", DESENHO[E.desenho](fw, fh, k, q), "-map", "[v]", "-frames:v", String(q), ...X264, out]);
    partes.push([out, CENA]) });
  // Sem foto (29/12/2026): telas só com os dados do cadastro e a logo, para o robô nunca postar texto pelado.
  if (!dados.fotos.length) [
    () => [chip(860), ...varias(quebra(dados.titulo, 24, 4), 980, 84, { tam: 68 }), lugar(1360)],
    () => [txt("Valor", { tam: 48, y: 900, fino: 1 }), preco(990), lugar(1140)],
    ...(info.length ? [() => varias(info, 900, 110, { tam: 72 })] : []),
    () => [txt("Quer ver as fotos?", { tam: 76, y: 920 }), txt("Peça no WhatsApp", { tam: 56, y: 1040, cor: E.cor }), txt(dados.whats, { tam: 72, y: 1160 })]
  ].forEach((tela, k) => { const out = path.join(pasta, "c" + k + ".mp4");
    ff(["-f", "lavfi", "-i", liso, "-i", dados.logo, "-filter_complex", "[1:v]scale=380:380:flags=lanczos[l];[0:v][l]overlay=(W-w)/2:380," + tela().join(",") + "[v]", "-map", "[v]", ...X264, out]);
    partes.push([out, CENA]) });
  // tela final: logo, WhatsApp e CRECI
  const ult = path.join(pasta, "fim.mp4");
  ff(["-f", "lavfi", "-i", "color=c=" + E.fundo + ":s=" + W + "x" + H + ":r=" + FPS + ":d=" + FINAL, "-i", dados.logo, "-filter_complex",
    "[1:v]scale=440:440:flags=lanczos[l];[0:v][l]overlay=(W-w)/2:380," + [
      txt(E.fim, { tam: 66, y: 900 }), txt("Fale comigo no WhatsApp", { tam: 48, y: 1000, fino: 1 }),
      txt(dados.whats, { tam: 82, y: 1100, cor: claro ? "white" : E.fundo, caixa: E.cor }), txt(dados.nome + " · " + dados.creci, { tam: 40, y: 1270, fino: 1 }),
      ...(dados.codigo ? [txt("Cód. " + dados.codigo, { tam: 40, y: 1335, fino: 1 })] : [])].join(",") + "[v]",
    "-map", "[v]", ...X264, ult]);
  partes.push([ult, FINAL]);
  // junta tudo com a passagem do estilo e música
  let f = "", ant = "0:v", t = 0;
  for (let k = 1; k < partes.length; k++) { t += partes[k - 1][1] - TROCA; f += "[" + ant + "][" + k + ":v]xfade=transition=" + E.troca + ":duration=" + TROCA + ":offset=" + t.toFixed(3) + "[x" + k + "];"; ant = "x" + k }
  const total = t + partes[partes.length - 1][1], wav = path.join(pasta, "musica.wav"); musica(wav, total, E.musica);
  ff([...partes.flatMap(p => ["-i", p[0]]), "-i", wav, "-filter_complex", f + "[" + ant + "]format=yuv420p[v];[" + partes.length + ":a]aformat=channel_layouts=stereo[a]", "-map", "[v]", "-map", "[a]",
    ...X264, "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-t", total.toFixed(3), "-movflags", "+faststart", saida]);
  return total }
