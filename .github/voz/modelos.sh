#!/bin/bash
# Baixa os modelos livres (licença MIT) do Hugging Face para a pasta indicada.
set -e
D="$1"; H=https://huggingface.co; mkdir -p "$D/whisper"
b(){ curl -fsSL --retry 5 --retry-all-errors -o "$D/$1" "$H/$2"; }
P=ResembleAI/Chatterbox-Multilingual-pt-br/resolve/main
b t3_pt_br.safetensors $P/t3_pt_br.safetensors &
b s3gen_v3.safetensors $P/s3gen_v3.safetensors &
wait %1; wait %2
b grapheme_mtl_merged_expanded_v1.json $P/grapheme_mtl_merged_expanded_v1.json
b conds.pt ResembleAI/chatterbox/resolve/main/conds.pt
for f in config.json tokenizer.json vocabulary.txt model.bin; do b whisper/$f Systran/faster-whisper-small/resolve/main/$f; done
echo "074aaf65255eb9cb960288f7cc72e09d3b5008f6e0b14868c0d4e5b0bd7cbb6c  $D/t3_pt_br.safetensors" | sha256sum -c
# Tira a parte que só serve para criar um perfil novo (500 MB). A narração não usa.
python - "$D/s3gen_v3.safetensors" <<'P'
import sys
from safetensors.torch import load_file, save_file
save_file({k: v for k, v in load_file(sys.argv[1]).items() if not k.startswith(("tokenizer.", "speaker_encoder."))}, sys.argv[1])
P
