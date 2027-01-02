#!/bin/bash
# Põe o MP3 (ou o aviso de erro) no ramo "voz-pronta", que guarda só os últimos 3 dias.
set -e
[[ "$ID" =~ ^[0-9a-f]{24}$ ]] || exit 1
A="$PWD/pronto/$ID.mp3"; W=$(mktemp -d); U="https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
for n in 1 2 3 4 5; do
  rm -rf "$W"; git clone -q --depth 1 --branch voz-pronta "$U" "$W" 2>/dev/null || git init -q "$W"
  cd "$W"; L=$(git rev-parse -q --verify HEAD || true); AGORA=$(date +%s); rm -f "$ID".*
  if [ -s "$A" ]; then cp "$A" "$ID.mp3"; else echo "erro" > "$ID.txt"; fi
  echo "$ID $AGORA" >> datas.txt
  awk -v a="$AGORA" '$2>a-259200{t[$1]=$2} END{for(i in t)print i,t[i]}' datas.txt > d && mv d datas.txt
  for f in *.mp3 *.txt; do [ "$f" = datas.txt ] || [ ! -e "$f" ] || grep -q "^${f%.*} " datas.txt || rm -f "$f"; done
  git checkout -q --orphan novo; git add -A
  git -c user.name=robo-voz -c user.email=robo-voz@users.noreply.github.com commit -qm "Robô: narrações prontas"
  git push -q --force-with-lease="voz-pronta:$L" "$U" novo:voz-pronta && exit 0
  cd /; sleep $((n * 3))
done
exit 1
