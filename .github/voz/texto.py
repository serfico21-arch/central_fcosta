"""Arruma o texto para ser falado: números, preços, medidas e siglas por extenso; corta em frases."""
import re
from num2words import num2words

N = lambda x: num2words(int(x), lang="pt_BR")
SIGLAS = {"m²": " metros quadrados", "m2": " metros quadrados", "km": " quilômetros"}


def _num(s):
    s = s.strip()
    if "," in s:
        a, b = s.split(",", 1)
        a = a.replace(".", "") or "0"
        return N(a) + (" vírgula " + " ".join(N(c) for c in b) if b.strip("0") else "")
    return N(s.replace(".", ""))


def _preco(m):
    inteiro, cent, esc = m.group(1), m.group(2), (m.group(3) or "").strip().lower()
    if esc:
        v = _num(inteiro + ("," + cent if cent else ""))
        return v + " " + {"mi": "milhões", "mil": "mil"}.get(esc, esc) + (" de reais" if esc != "mil" else " reais")
    n = int(inteiro.replace(".", ""))
    t = N(n) + (" de" if n and n % 1000000 == 0 else "") + (" real" if n == 1 else " reais")
    if cent and int(cent):
        t += " e " + N(cent) + " centavos"
    return t


def _fone(m):
    return " " + ", ".join(" ".join(N(c) for c in g) for g in re.findall(r"\d+", m.group(0)) if g) + " "


def arruma(t):
    t = re.sub(r"https?://\S+", "", t)
    t = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200D*_#>\"“”]", " ", t)
    t = re.sub(r"\(?\b\d{2}\)?[ .]?9?\d{4}[-. ]\d{4}\b", _fone, t)
    t = re.sub(r"R\$\s*(\d[\d.]*)(?:,(\d{1,2}))?(?:\s*(milhões|milhão|mil|mi)\b)?", _preco, t, flags=re.I)
    t = re.sub(r"(\d)\s*(m²|m2|km)(?!\w)", lambda m: m.group(1) + SIGLAS[m.group(2).lower()], t, flags=re.I)
    t = re.sub(r"(\d)\s*%", r"\1 por cento", t)
    t = re.sub(r"\b(\d{1,2})h(\d{2})?\b", lambda m: m.group(1) + " horas" + (" e " + m.group(2) if m.group(2) and int(m.group(2)) else ""), t)
    t = re.sub(r"(\d)º", lambda m: m.group(1), t)
    t = re.sub(r"\bn[º°]\s*", "número ", t, flags=re.I)
    fem = {"1": "uma", "2": "duas"}
    t = re.sub(r"\b([12]) (vagas?|salas?|suítes?|casas?|cozinhas?|garagens?|garagem|varandas?|unidades)\b", lambda m: fem[m.group(1)] + " " + m.group(2), t, flags=re.I)
    t = re.sub(r"\d+(?:\.\d{3})*(?:,\d+)?", lambda m: _num(m.group(0)), t)
    t = re.sub(r"\bCRECI\b", "Créci", t)
    t = re.sub(r"\bF ?Costa\b", "Éfe Costa", t, flags=re.I)
    t = re.sub(r"[–—|•]", ", ", t)
    t = re.sub(r"\s*\n+\s*", ". ", t)
    t = re.sub(r"\s+([,.!?…;:])", r"\1", re.sub(r"\s+", " ", t))
    t = re.sub(r"([.!?…])(?:\s*[.,])+", r"\1", t)
    return t.strip(" ,")


def frases(t, maximo=170):
    saida = []
    for f in re.split(r"(?<=[.!?…;])\s+", arruma(t)):
        while len(f) > maximo:
            c = max(f.rfind(", ", 40, maximo), 0) or f.rfind(" ", 40, maximo)
            if c <= 0:
                break
            saida.append(f[: c + 1].strip())
            f = f[c + 1:].strip()
        if not re.search(r"\w", f):
            continue
        # frase curta vai junto com a vizinha: sozinha, as palavras saem enroladas
        if saida and (len(f) < 45 or len(saida[-1]) < 45) and len(saida[-1]) + len(f) < maximo:
            saida[-1] += " " + f
        else:
            saida.append(f)
    return [f if f[-1] in ".!?…" else f.rstrip(",;:") + "." for f in saida]
