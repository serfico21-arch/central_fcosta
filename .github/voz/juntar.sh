#!/bin/bash
# Junta os pedaços (pedacos/003de010.wav) na ordem e faz o MP3 final. Se faltar algum, não faz nada (vira aviso de erro).
set -e
[[ "$ID" =~ ^[0-9a-f]{24}$ ]] || exit 1
cd pedacos; set -- *de*.wav; T=$((10#$(echo "${1%.wav}" | sed 's/.*de//')))
[ $# -eq "$T" ] && [ "$T" -gt 0 ] || { echo "faltam pedaços: $# de $T"; exit 1; }
for f in "$@"; do echo "file '$f'"; done > lista.txt
mkdir -p ../pronto
"${FFMPEG:-ffmpeg}" -nostdin -v error -y -f concat -i lista.txt -af "$(cat filtro.txt)" -b:a 128k "../pronto/$ID.mp3"
