#!/bin/bash
# Programa de voz Chatterbox (licença MIT), versão que só usa o processador.
set -e
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg; }
ffmpeg -hide_banner -filters 2>/dev/null | grep -q rubberband
pip install -q -r "$(dirname "$0")/requisitos.txt"
pip install -q --no-deps chatterbox-tts==0.1.7
