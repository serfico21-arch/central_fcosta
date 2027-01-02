#!/bin/bash
# Programa de voz Chatterbox (licença MIT), versão que só usa o processador.
# Instala tudo na pasta indicada, que depois fica guardada (cache) para as próximas narrações.
set -e
D="$1"; V="$(cd "$(dirname "$0")" && pwd)"
pip install -q uv
uv pip install -q --target "$D" torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
uv pip install -q --target "$D" --no-deps -r "$V/requisitos.txt" chatterbox-tts==0.1.7 imageio-ffmpeg==0.6.0
mkdir -p "$D/bin"; mv "$D"/imageio_ffmpeg/binaries/ffmpeg-linux* "$D/bin/ffmpeg"
"$D/bin/ffmpeg" -hide_banner -filters 2>/dev/null | grep rubberband
