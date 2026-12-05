#!/bin/sh
# restore_private.sh <slate-native>/tools/tutorial-videos/slate-tut-writing : puts back what is kept out of this public repo
# (real shots, the voice takes, the sound library). See the README there.
set -e
src=$1; here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$here/assets/shots" "$here/audio/vo/takes" "$here/audio/sfx"
cp "$src"/shots/*.png "$here/assets/shots/" 2>/dev/null || true
for f in "$src"/vo/*.mp3; do
  id=$(basename "$f" .mp3); mkdir -p "$here/audio/vo/takes/$id"
  ffmpeg -v error -y -i "$f" -ac 1 -ar 48000 -c:a pcm_s24le "$here/audio/vo/takes/$id/1.wav"
  cp "$src/vo/$id.json" "$here/audio/vo/takes/$id/1.json"
done
[ -d "$src/sfx/lib" ] && cp -r "$src/sfx/lib" "$here/audio/sfx/" || cp -r "$src/../slate-tut-start/sfx/lib" "$here/audio/sfx/" 2>/dev/null || true
echo restored
