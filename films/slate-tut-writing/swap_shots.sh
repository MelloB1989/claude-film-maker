#!/bin/sh
# swap_shots.sh <dir of real shots>: copies the real shots (same file names as data/placeholders.json) over the
# placeholders and removes their markers. Re-run make_placeholders.py afterwards for any still missing.
set -e
d=$(dirname "$0")/assets/shots; mkdir -p "$d"
for f in "$1"/*.png; do b=$(basename "$f"); cp "$f" "$d/$b"; rm -f "$d/$b.placeholder"; echo "swapped $b"; done
