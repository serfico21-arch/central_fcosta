// VÍDEO DO IMÓVEL DO DIA: junta as fotos do Painel num vídeo em pé (1080x1920) para Reels e Stories.
// Usa só o ffmpeg (grátis, roda no GitHub). Preço, bairro, quartos e CRECI vêm do cadastro, nunca de I.A.
// AJUDA: para mudar o tempo de cada foto, mexa em CENA; o tempo da tela final é FINAL (Stories aceita até 60 s no total).
// AJUDA: cada dia usa um ESTILO da lista abaixo. Para criar outro, copie uma linha e troque cores, passagem e música.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const W = 1080, H = 1920, FPS = 30, CENA = 3.6, FINAL = 5, TROCA = 0.5, FAIXA = 270;
const FFMPEG = process.env.FFMPEG || "ffmpeg", FONTES = path.join(path.dirname(fileURLToPath(import.meta.url)), "fontes");
// 30/12/2026 (pedido do Sérgio): em todos os estilos a foto enche a tela e os dados ficam numa faixa PEQUENA no rodapé. Antes a faixa tomava quase metade.
// AJUDA: a altura da faixa é FAIXA. "fundo" é a cor da faixa e da tela final.
export const ESTILOS = [
  { nome: "Azul e ouro",     fundo: "0x0B1B33", cor: "0xF2C14E", texto: "white",    troca: "fade",       musica: 0, fim: "Gostou deste imóvel?" },
  { nome: "Verde painel",    fundo: "0x0F3D2E", cor: "0xF6D98B", texto: "white",    troca: "slideleft",  musica: 1, fim: "Quer conhecer de perto?" },
  { nome: "Claro moldura",   fundo: "0xF5F1E8", cor: "0xB5482A", texto: "0x1B2A41", troca: "wipeleft",   musica: 2, fim: "Vamos agendar uma visita?" },
  { nome: "Vinho",           fundo: "0x4A1224", cor: "0xFFD27A", texto: "white",    troca: "circleopen", musica: 1, fim: "Ficou interessado?" },
  { nome: "Azul painel",     fundo: "0x12305C", cor: "0xFFFFFF", texto: "white",    troca: "smoothup",   musica: 2, fim: "Este pode ser o seu!" },
  { nome: "Preto moldura",   fundo: "0x141414", cor: "0xF2C14E", texto: "white",    troca: "fadeblack",  musica: 0, fim: "Quer saber mais?" },
  { nome: "Terra painel",    fundo: "0x7A3B1D", cor: "0xFFE3B0", texto: "white",    troca: "slideup",    musica: 0, fim: "Fale com o corretor!" }];

// Costinha, o mascote (01/01/2027): pequeno, sempre embaixo e menor que a logo. Cumprimenta na 1ª foto, aponta o preço, explica e dá tchau na tela final. costinha-poses.webp: 4 poses (linhas) x 8 quadros de 320 px. Sem o arquivo, o vídeo sai igual a antes.
const COSTINHA = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../costinha-poses.webp"), TEM = fs.existsSync(COSTINHA), MASCOTE = TEM ? ["-loop", "1", "-framerate", String(FPS), "-i", COSTINHA] : [];
const pose = (n, alt) => "crop=320:320:x='320*mod(floor(t*8),8)':y=" + 320 * n + ",scale=-1:" + alt + ":flags=lanczos"; // 0 cumprimenta, 1 aponta, 2 explica, 3 tchau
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

// dados: { etiqueta, tipo, titulo, onde, preco, feats:[...], codigo, creci, nome, whats, logo, fotos:[arquivos], estilo: número (muda a cada dia) }
export function montar(dados, pasta, saida) {
  fs.mkdirSync(pasta, { recursive: true });
  const E = ESTILOS[(((dados.estilo || 0) % ESTILOS.length) + ESTILOS.length) % ESTILOS.length]; let nt = 0;
  const claro = E.texto !== "white", sombra = claro ? "" : ":shadowcolor=black@0.7:shadowx=2:shadowy=3";
  const txt = (t, o) => { const arq = path.join(pasta, "t" + (nt++) + ".txt"); fs.writeFileSync(arq, t);
    return "drawtext=fontfile=" + path.join(FONTES, o.fino ? "Inter-Medium.otf" : "Inter-Bold.otf") + ":textfile=" + arq + ":expansion=none:fontsize=" + o.tam + ":fontcolor=" + (o.cor || E.texto) + ":x=" + (o.x || "(w-text_w)/2") + ":y=" + o.y
      + (o.caixa ? ":box=1:boxcolor=" + o.caixa + ":boxborderw=22" : sombra) };
  const varias = (linhas, y, passo, o) => linhas.map((l, k) => txt(l, { ...o, y: y + k * passo }));
  const chip = y => txt(dados.etiqueta, { tam: 44, y, cor: claro ? "white" : E.fundo, caixa: E.cor });
  const preco = y => txt(dados.preco, { tam: Math.min(84, Math.floor(1500 / dados.preco.length)), y, cor: E.cor });
  const lugar = y => txt(dados.onde, { tam: Math.min(42, Math.floor(1700 / Math.max(1, dados.onde.length))), y, fino: 1 });
  const info = dados.feats.slice(0, 4), partes = [];
  const X264 = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-g", String(FPS * 2), "-r", String(FPS)];
  // faixa do rodapé, igual em todas as fotos: preço e WhatsApp, tipo e bairro, detalhes e código. Só o que está no cadastro.
  const alt = H - FAIXA, larg = (t, max, tam) => Math.min(tam, Math.floor(max / (0.56 * Math.max(1, t.length)))); // diminui a letra para caber
  const nomeImovel = dados.etiqueta === "LANÇAMENTO" ? quebra(dados.titulo, 30, 1)[0] : semEmoji(dados.tipo);
  const linha2 = [nomeImovel, dados.onde].filter(Boolean).join(" · ") || quebra(dados.titulo, 40, 1)[0];
  const base3 = [...info, dados.codigo && "Cód. " + dados.codigo].filter(Boolean).join(" · "); // com muitos detalhes, o CRECI fica só na logo e na tela final, para a letra não encolher
  const linha3 = base3.length > 36 ? base3 : [base3, dados.creci].filter(Boolean).join(" · ");
  const faixa = ["drawbox=x=0:y=" + alt + ":w=" + W + ":h=6:color=" + E.cor + ":t=fill",
    txt(dados.preco, { tam: larg(dados.preco, 520, 62), x: "40", y: alt + 36, cor: E.cor }), txt(dados.whats, { tam: 50, x: "w-text_w-40", y: alt + 42 }),
    txt(linha2, { tam: larg(linha2, 1000, 40), x: "40", y: alt + 124 }), txt(linha3, { tam: larg(linha3, 1000, 34), x: "40", y: alt + 190, fino: 1 })].join(",");
  const fim = "loop=" + (Math.round(CENA * FPS) - 1) + ":1:0,setpts=N/" + FPS + "/TB";
  const liso = "color=c=" + E.fundo + ":s=" + W + "x" + H + ":r=" + FPS + ":d=" + CENA + ",format=yuv420p,setsar=1";
  // Cada formato de foto entra de um jeito. As fotos já trazem a logo FCosta no canto de baixo, à direita: ela nunca pode sair cortada.
  const inteira = "[0:v]split[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,gblur=sigma=10,eq=brightness=-0.2,scale=" + W + ":" + H + ",setsar=1[bg];[b]scale=" + W + ":" + alt + ":force_original_aspect_ratio=decrease,setsar=1[ft];[bg][ft]overlay=(W-w)/2:(" + alt + "-h)/2,";
  const encher = (fw, fh, k, q) => {
    if (fw / fh > 2 || dados.etiqueta === "LANÇAMENTO") return inteira + fim + "[f]"; // panorâmica e arte de construtora (tem texto): inteira, com fundo desfocado
    const e = Math.max(W / fw, alt / fh), w = 2 * Math.ceil(fw * e / 2), h = 2 * Math.ceil(fh * e / 2);
    if (fw <= fh) return "[0:v]scale=" + w * 2 + ":" + h * 2 + ",crop=" + W * 2 + ":" + alt * 2 + ":iw-ow:ih-oh,setsar=1,zoompan=z='" + (k % 2 ? "1.08-0.08*on/" : "1+0.08*on/") + q + "':x='iw-iw/zoom':y='ih-ih/zoom':d=" + q + ":fps=" + FPS + ":s=" + W + "x" + alt + "[f]"; // em pé: aproxima, presa no canto da logo
    const anda = Math.max(0, Math.floor(w * 0.765 - W)), p = "n/" + (q - 1); // deitada: anda para o lado e para antes da logo da foto; a logo entra inteira por cima
    return "[1:v]scale=250:250:flags=lanczos[l];[0:v]scale=" + w + ":" + h + ",setsar=1," + fim + ",crop=" + W + ":" + alt + ":x='" + anda + "*" + (k % 2 ? "(1-" + p + ")" : p) + "':y=ih-oh[an];[an][l]overlay=W-w-24:H-h-24[f]" };
  dados.fotos.forEach((foto, k) => {
    const [fw, fh] = medida(foto), q = Math.round(CENA * FPS), out = path.join(pasta, "c" + k + ".mp4");
    ff(["-i", foto, "-i", dados.logo, ...MASCOTE, "-filter_complex", encher(fw, fh, k, q) + ";[f]crop=" + W + ":" + alt + ":0:0,pad=" + W + ":" + H + ":0:0:" + E.fundo + "," + chip(262) + "," + faixa + (TEM ? "[z];[2:v]" + pose(k ? 2 - k % 2 : 0, 205) + "[m];[z][m]overlay=28:" + (alt - 202) + ":shortest=1" : "") + "[v]", "-map", "[v]", "-frames:v", String(q), ...X264, out]);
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
  ff(["-f", "lavfi", "-i", "color=c=" + E.fundo + ":s=" + W + "x" + H + ":r=" + FPS + ":d=" + FINAL, "-i", dados.logo, ...MASCOTE, "-filter_complex",
    "[1:v]scale=480:480:flags=lanczos[l];[0:v][l]overlay=(W-w)/2:350" + (TEM ? "[z];[2:v]" + pose(3, 260) + "[m];[z][m]overlay=(W-w)/2:1450:shortest=1," : ",") + [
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
