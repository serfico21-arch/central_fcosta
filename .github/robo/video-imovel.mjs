// VÍDEO DO IMÓVEL DO DIA: junta as fotos do Painel num vídeo em pé (1080x1920) para Reels do Facebook.
// Usa só o ffmpeg (grátis, roda no GitHub). Preço, bairro, quartos e CRECI vêm do cadastro, nunca de I.A.
// AJUDA: para mudar o tempo de cada foto, mexa em CENA; o tempo da tela final é FINAL.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const W = 1080, H = 1920, FPS = 30, CENA = 3.6, FINAL = 5, TROCA = 0.5;
const OURO = "0xF2C14E", AZUL = "0x0B1B33";

const fonte = estilo => execFileSync("fc-match", ["-f", "%{file}", "Inter:style=" + estilo], { encoding: "utf8" });
const semEmoji = s => String(s || "").replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1F1E6}-\u{1F1FF}]/gu, "").replace(/\s+/g, " ").trim();
// quebra o texto em até "max" linhas; se não couber, termina com "…"
export function quebra(txt, porLinha, max) {
  const linhas = []; let l = "";
  for (const p of semEmoji(txt).split(" ")) { if (l && (l + " " + p).length > porLinha) { linhas.push(l); l = p } else l = l ? l + " " + p : p }
  if (l) linhas.push(l);
  if (linhas.length > max) { linhas.length = max; linhas[max - 1] = linhas[max - 1].replace(/(\s+(e|de|da|do|com|em|a|o|para))?[\s,–-]*$/i, "") + "…" }
  return linhas }

// música calma feita aqui mesmo (sem direitos autorais de ninguém)
function musica(arq, seg) {
  const sr = 48000, n = Math.floor(seg * sr), mix = new Float32Array(n);
  const acordes = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 392]];
  const nota = (t0, f, dur, vol) => { const a = Math.floor(t0 * sr), b = Math.min(n, a + Math.floor(dur * sr));
    for (let k = a; k < b; k++) { const t = (k - a) / sr, env = Math.min(1, t / 0.015) * Math.exp(-t * 2.2) * Math.min(1, (dur - t) / 0.05);
      mix[k] += vol * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) + 0.1 * Math.sin(6 * Math.PI * f * t)) } };
  for (let t = 0, c = 0; t < seg; t += 2.4, c++) { const a = acordes[c % 4]; nota(t, a[0] / 2, 2.4, 0.22);
    [0, 1, 2, 3, 2, 1, 2, 3].forEach((q, i) => nota(t + i * 0.3, a[q] * (i > 3 ? 2 : 1), 1.6, 0.13)) }
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let k = 0; k < n; k++) { const s = k / sr, v = mix[k] * Math.min(1, s / 0.8, (seg - s) / 1.5); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32000), 44 + k * 2) }
  fs.writeFileSync(arq, buf) }

// dados: { etiqueta, titulo, onde, preco, feats:[...], codigo, creci, nome, whats, fotos:[arquivos] }
export function montar(dados, pasta, saida) {
  fs.mkdirSync(pasta, { recursive: true });
  const F = { b: fonte("Bold"), r: fonte("Medium") }; let nt = 0;
  const ff = a => execFileSync("ffmpeg", ["-y", "-v", "error", ...a], { stdio: ["ignore", "inherit", "inherit"] });
  const txt = (t, o) => { const arq = path.join(pasta, "t" + (nt++) + ".txt"); fs.writeFileSync(arq, t);
    return "drawtext=fontfile=" + (o.fino ? F.r : F.b) + ":textfile=" + arq + ":expansion=none:fontsize=" + o.tam + ":fontcolor=" + (o.cor || "white") + ":x=(w-text_w)/2:y=" + o.y
      + (o.caixa ? ":box=1:boxcolor=" + o.caixa + ":boxborderw=22" : ":shadowcolor=black@0.7:shadowx=2:shadowy=3") };
  const varias = (linhas, y, passo, o) => linhas.map((l, k) => txt(l, { ...o, y: y + k * passo }));
  const titulo = quebra(dados.titulo, 30, 3), partes = [];
  const embaixo = [ // o que aparece embaixo de cada foto
    () => [txt(dados.preco, { tam: Math.min(84, Math.floor(1500 / dados.preco.length)), y: 1400, cor: OURO }), txt(dados.onde, { tam: Math.min(42, Math.floor(1700 / Math.max(1, dados.onde.length))), y: 1510, fino: 1 })],
    () => varias(quebra(dados.onde, 26, 2), 1400, 70, { tam: 56 }),
    () => varias(dados.feats.slice(0, 4), 1385, 66, { tam: 50 }),
    () => [txt(dados.preco, { tam: Math.min(84, Math.floor(1500 / dados.preco.length)), y: 1400, cor: OURO })],
    () => [txt("Agende sua visita", { tam: 60, y: 1400 }), txt("Chame no WhatsApp", { tam: 44, y: 1490, fino: 1 })]];
  const X264 = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(FPS)];
  const topo = [txt(dados.etiqueta, { tam: 44, y: 262, cor: AZUL, caixa: OURO }), ...varias(titulo, 350, 66, { tam: 54 })];
  dados.fotos.forEach((foto, k) => {
    const [fw, fh] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", foto], { encoding: "utf8" }).trim().split(",").map(Number);
    const esc = Math.min(W / fw, 780 / fh), w = 2 * Math.round(fw * esc / 2), h = 2 * Math.round(fh * esc / 2); // a foto aparece inteira, sem cortar
    const q = Math.round(CENA * FPS), z = k % 2 ? "1.10-0.10*on/" + q : "1+0.10*on/" + q, out = path.join(pasta, "c" + k + ".mp4");
    const baixo = k % 5 === 2 && !dados.feats.length ? embaixo[1]() : embaixo[k % 5]();
    ff(["-i", foto, "-filter_complex",
      "[0:v]split[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,gblur=sigma=10,eq=brightness=-0.25,scale=" + W + ":" + H + ",setsar=1," + [...topo, ...baixo].join(",") + ",loop=" + (q - 1) + ":1:0,setpts=N/" + FPS + "/TB[bg];" +
      "[b]scale=" + w * 2 + ":" + h * 2 + ",setsar=1,zoompan=z='" + z + "':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=" + q + ":fps=" + FPS + ":s=" + w + "x" + h + "[ft];" +
      "[bg][ft]overlay=(W-w)/2:" + Math.round(570 + (780 - h) / 2) + "[v]", "-map", "[v]", "-frames:v", String(q), ...X264, out]);
    partes.push([out, CENA]) });
  // tela final: logo, WhatsApp e CRECI
  const fim = path.join(pasta, "fim.mp4");
  ff(["-f", "lavfi", "-i", "color=c=" + AZUL + ":s=" + W + "x" + H + ":r=" + FPS + ":d=" + FINAL, "-i", dados.logo, "-filter_complex",
    "[1:v]scale=440:440:flags=lanczos[l];[0:v][l]overlay=(W-w)/2:380," + [
      txt("Gostou deste imóvel?", { tam: 68, y: 900 }), txt("Fale comigo no WhatsApp", { tam: 48, y: 1000, fino: 1 }),
      txt(dados.whats, { tam: 82, y: 1100, cor: AZUL, caixa: OURO }), txt(dados.nome + " · " + dados.creci, { tam: 40, y: 1270, fino: 1 }),
      ...(dados.codigo ? [txt("Cód. " + dados.codigo, { tam: 40, y: 1335, fino: 1 })] : [])].join(",") + "[v]",
    "-map", "[v]", ...X264, fim]);
  partes.push([fim, FINAL]);
  // junta tudo com passagem suave e música
  let f = "", ant = "0:v", t = 0;
  for (let k = 1; k < partes.length; k++) { t += partes[k - 1][1] - TROCA; f += "[" + ant + "][" + k + ":v]xfade=transition=fade:duration=" + TROCA + ":offset=" + t.toFixed(3) + "[x" + k + "];"; ant = "x" + k }
  const total = t + partes[partes.length - 1][1], wav = path.join(pasta, "musica.wav"); musica(wav, total);
  ff([...partes.flatMap(p => ["-i", p[0]]), "-i", wav, "-filter_complex", f + "[" + ant + "]format=yuv420p[v];[" + partes.length + ":a]aformat=channel_layouts=stereo[a]", "-map", "[v]", "-map", "[a]",
    ...X264, "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-t", total.toFixed(3), "-movflags", "+faststart", saida]);
  return total }
