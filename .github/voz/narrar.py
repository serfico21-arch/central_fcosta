"""ROBÔ DA VOZ DO SÉRGIO COSTA (Chatterbox, programa livre, licença MIT).
Lê TEXTO, ESTILO e ID do ambiente e grava as frases na pasta SAIDA (001de003.wav); o juntar.sh faz o MP3.
Para andar depressa, vários computadores narram juntos: PARTE (0, 1, 2…) de PARTES diz quais frases são deste.
O perfil da voz fica trancado em voz/perfil.bin; o cofre.py abre com o segredo e entrega em PERFIL.
Com PERFIL=padrao usa a voz de teste do programa (não é a do Sérgio)."""
import os, re, subprocess, tempfile, time, unicodedata
from difflib import SequenceMatcher
from pathlib import Path

import librosa, numpy as np, soundfile as sf, torch
from faster_whisper import WhisperModel
from safetensors.torch import load_file
from chatterbox.models.t3.modules.cond_enc import T3Cond
from chatterbox.models.tokenizers import MTLTokenizer
from chatterbox.mtl_tts import ChatterboxMultilingualTTS, Conditionals, S3Gen, T3, T3Config

from texto import frases

M = Path(os.environ.get("MODELOS", "modelos"))
# Ritmo da fala, em vogais por segundo (amostra 1 "normal" = 6,5; amostra 2 "rápida" = 7,4).
# O Sérgio escolheu a normal (01/01/2027). O programa fala uma frase devagar e outra depressa; aqui todas ficam no mesmo ritmo.
RITMO_BASE = float(os.environ.get("RITMO_BASE") or 6.5)
# estilo: (emoção, firmeza, velocidade x, tom x, pausa s, acabamento do som)
ESTILOS = {
    "empolgante": (1.0, .3, 1.08, 1.05, .14, ""),
    "luxuoso": (.4, .5, .88, .98, .32, "bass=g=2:f=160"),
    "urgente": (.9, .3, 1.14, 1.03, .10, ""),
    "caloroso": (.7, .4, 1.0, 1.0, .18, ""),
    "confiante": (.5, .5, 1.0, .98, .2, ""),
    "suave": (.3, .5, .9, .98, .3, "volume=-3dB,treble=g=-2:f=5000"),
    "radio": (.85, .35, 1.05, 1.0, .14, "bass=g=4:f=140,acompressor=threshold=-20dB:ratio=3:attack=5:release=120"),
    "cinema": (.55, .4, .85, .93, .38, "bass=g=4:f=120,aecho=0.9:0.9:45:0.12"),
}


def limpa(t):
    t = unicodedata.normalize("NFD", t.lower())
    return re.sub(r"[^a-z ]", "", "".join(c for c in t if unicodedata.category(c) != "Mn"))


def carrega():
    from chatterbox.models.voice_encoder import VoiceEncoder
    t3 = T3(T3Config.multilingual()); t3.load_state_dict(load_file(M / "t3_pt_br.safetensors")); t3.eval()
    g = S3Gen(); g.load_state_dict(load_file(M / "s3gen_v3.safetensors"), strict=False); g.eval()
    m = ChatterboxMultilingualTTS(t3, g, VoiceEncoder().eval(), MTLTokenizer(str(M / "grapheme_mtl_merged_expanded_v1.json")), "cpu")
    if os.environ.get("PERFIL") == "padrao":
        m.conds = Conditionals.load(M / "conds.pt", map_location="cpu")
    else:
        d = torch.load(os.environ["PERFIL"], map_location="cpu", weights_only=True)
        m.conds = Conditionals(T3Cond(**d["t3"]), d["gen"])
    return m


def apara(y):
    """Tira o silêncio das pontas e encurta pausas compridas no meio."""
    z, fim = [], None
    for a, b in librosa.effects.split(y, top_db=34, frame_length=1024, hop_length=256):
        a, b = max(0, a - 480), min(len(y), b + 720)
        if fim is not None:
            g = y[fim:a] if a > fim else y[:0]
            z.append(g if len(g) < 6000 else np.concatenate([g[:3000], g[-3000:]]))
            a = max(a, fim)
        z.append(y[a:b]); fim = b
    y = np.concatenate(z) if z else y
    y = y * (.1 / (np.sqrt((y ** 2).mean()) + 1e-9))
    n = min(240, len(y) // 2)
    y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
    return y


def no_ritmo(y, frase, alvo, tom):
    """Deixa a frase no ritmo pedido, sem mudar a voz. Nunca estica nem aperta demais."""
    vogais = len(re.findall(r"[aeiouáéíóúâêôãõà]", frase.lower()))
    falado = sum(b - a for a, b in librosa.effects.split(y, top_db=30, frame_length=1024, hop_length=256)) / 24000
    k = min(1.55, max(.8, alvo * falado / max(vogais, 1)))
    with tempfile.TemporaryDirectory() as d:
        sf.write(d + "/a.wav", np.clip(y, -1, 1), 24000)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", d + "/a.wav", "-af",
                        f"rubberband=tempo={k:.3f}:pitch={tom}:transients=smooth:formant=preserved:pitchq=quality", d + "/b.wav"], check=True)
        return sf.read(d + "/b.wav", dtype="float32")[0], k


def nota(w, y, frase):
    """De 0 a 1: quanto do texto o computador entendeu."""
    ouviu = " ".join(s.text for s in w.transcribe(librosa.resample(y, orig_sr=24000, target_sr=16000), language="pt")[0])
    # números: compara por extenso dos dois lados
    from texto import arruma
    return SequenceMatcher(None, limpa(arruma(ouviu)).split(), limpa(frase).split()).ratio(), ouviu


def divide(fs, partes):
    """Reparte as frases para todos os computadores acabarem quase juntos: as maiores primeiro."""
    carga, dono = [0] * partes, {}
    for i in sorted(range(len(fs)), key=lambda i: -len(fs[i])):
        p = carga.index(min(carga)); dono[i] = p
        carga[p] += len(fs[i]) + 60  # 60 = o tempo fixo de cada frase
    return dono


def narra(texto, estilo, saida, parte=0, partes=1):
    ex, cfg, vel, tom, pausa, som = ESTILOS[estilo]
    fs = frases(texto)
    if not fs:
        raise SystemExit("texto vazio")
    dono = divide(fs, partes)
    (saida / "filtro.txt").write_text((som + "," if som else "") + "loudnorm=I=-16:TP=-1.5,aresample=44100")
    if parte not in dono.values():
        print("sem frase para este computador"); return
    t0 = time.time(); m = carrega()
    w = WhisperModel(str(M / "whisper"), device="cpu", compute_type="int8")
    print(f"programa pronto em {time.time() - t0:.0f}s, {len(fs)} frases", flush=True)
    alvo = RITMO_BASE * vel * min(1.4, max(.7, float(os.environ.get("RITMO") or 1)))
    for i, f in enumerate(fs):
        if dono[i] != parte:
            continue
        melhor = (-1, None)
        for tentativa in range(3):
            torch.manual_seed(1 + tentativa * 7)
            t0 = time.time()
            # nas novas tentativas, menos emoção e mais firmeza: as palavras saem mais claras
            y = m.generate(f, "pt", exaggeration=ex - .15 * tentativa * (ex > .5), cfg_weight=min(.6, cfg + .08 * tentativa), temperature=.6 - .08 * tentativa)[0].numpy()
            dur = len(y) / 24000
            y, k = no_ritmo(apara(y), f, alvo, tom)
            n, ouviu = nota(w, y, f)
            # mais de 0,14 s por letra é som inventado ou arrastado
            n -= .5 if dur > 1.5 + .14 * len(f) else 0
            print(f"frase {i + 1}/{len(fs)} tentativa {tentativa + 1}: nota {n:.2f}, {dur:.1f}s, ritmo x{k:.2f}, em {time.time() - t0:.0f}s" + (" | " + ouviu if os.environ.get("VER") else ""), flush=True)
            if n > melhor[0]:
                melhor = (n, y)
            if n >= .85:
                break
        y = np.concatenate([melhor[1], np.zeros(int(pausa * 24000), dtype=np.float32)])
        sf.write(saida / f"{i + 1:03d}de{len(fs):03d}.wav", np.clip(y, -1, 1), 24000)


if __name__ == "__main__":
    idt, estilo = os.environ["ID"], os.environ.get("ESTILO") or "caloroso"
    if not re.fullmatch(r"[0-9a-f]{24}", idt) or estilo not in ESTILOS:
        raise SystemExit("pedido inválido")
    texto = os.environ["TEXTO"][:1500]
    s = Path(os.environ.get("SAIDA", "pedacos")); s.mkdir(parents=True, exist_ok=True)
    torch.set_num_threads(os.cpu_count() or 4)
    parte, partes = int(os.environ.get("PARTE") or 0), int(os.environ.get("PARTES") or 1)
    if not 0 <= parte < partes <= 10:
        raise SystemExit("pedido inválido")
    narra(texto, estilo, s, parte, partes)
