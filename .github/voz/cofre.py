"""Cofre do perfil de voz. Qualquer um pode TRANCAR com a chave pública (voz/chave-publica.txt);
só ABRE quem tem o segredo FIREBASE_ROBO do GitHub. O segredo nunca aparece nem é gravado."""
import base64, os, sys
from cryptography.hazmat.primitives import hashes, serialization as S
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey as Pr, X25519PublicKey as Pu
from cryptography.hazmat.primitives.ciphers.aead import ChaCha20Poly1305
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

RAW = (S.Encoding.Raw, S.PublicFormat.Raw)
deriva = lambda x, info: HKDF(hashes.SHA256(), 32, b"fcosta-voz-v1", info).derive(x)


def _privada():
    s = os.environ.get("SEGREDO", "").strip()
    if len(s) < 100:
        raise SystemExit("falta o segredo")
    return Pr.from_private_bytes(deriva(s.encode(), b"chave"))


def publica():
    return base64.b64encode(_privada().public_key().public_bytes(*RAW)).decode()


def tranca(dados, pub_b64):
    pub = base64.b64decode(pub_b64); e = Pr.generate(); ep = e.public_key().public_bytes(*RAW); n = os.urandom(12)
    return ep + n + ChaCha20Poly1305(deriva(e.exchange(Pu.from_public_bytes(pub)), ep + pub)).encrypt(n, dados, b"perfil")


def abre(b):
    p = _privada(); pub = p.public_key().public_bytes(*RAW); ep, n = b[:32], b[32:44]
    return ChaCha20Poly1305(deriva(p.exchange(Pu.from_public_bytes(ep)), ep + pub)).decrypt(n, b[44:], b"perfil")


if __name__ == "__main__":
    if len(sys.argv) == 3:  # cofre.py trancado.bin aberto.pt
        open(sys.argv[2], "wb").write(abre(open(sys.argv[1], "rb").read()))
    else:
        print("CHAVE PUBLICA", publica())
