#!/bin/bash
# Programa de voz Chatterbox (licença MIT), versão que só usa o processador.
set -e
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg; }
ffmpeg -hide_banner -filters 2>/dev/null | grep -q rubberband
pip install -q uv
uv pip install -q --system torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
uv pip install -q --system --no-deps -r "$(dirname "$0")/requisitos.txt" chatterbox-tts==0.1.7
