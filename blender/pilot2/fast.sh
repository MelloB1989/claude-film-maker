#!/bin/bash
# fast.sh <film dir> <shot...>: a film's plates the compositor's way, on the engine box (see README "Fast renders").
# <film dir> holds plan.json, src/ (the screens), out/blend/<shot>.blend (shots.py, macro shots only). Writes
# <film dir>/plates/<shot>/####.png for each shot's render span, ready for assemble.sh (it holds the rest).
#   open   the shared opener move ($SHARED/open, rendered once) with this film's screen put through it: no GPU
#   end    the shared end-card move ($SHARED/end): no GPU
#   teach  the shared locked-camera plate ($SHARED/teach) + a Cycles border render of the stylus's corner per frame
#          where it is in the picture (passes.py --what stylus); a shot with an 'anim' option gets its screen
#          sequence from screen.py first (anim/<shot>/) and the stylus renders over it
#   macro  path-traced as before (out/blend/<shot>.blend), at $MACRO_SPP (64) samples
# Env: SHARED (~/films/shared), BL (Blender), GPU (the OptiX prefs script, ~/films/gpu.py), J (parallel composites, 6,
# at most nproc; each single-threaded), NICE (their niceness, 10), PYV (a python with PIL for screen.py), STAGE (all;
# gpu: only the teaching shots' screens and stylus renders, comp: only the composites, so a film can queue every GPU
# render before its composites).
set -e
D=$(cd "$1" && pwd); shift
SHARED=${SHARED:-$HOME/films/shared}
BL=${BL:-$HOME/tools/blender/blender-5.2.2-linux-x64/blender}
PY=$(ls -d "$(dirname "$BL")"/5.2/python/bin/python3.* | head -1)
PYV=${PYV:-$HOME/a08p/venv/bin/python}
J=${J:-6}
NP=$(nproc)
J=$(( J < NP ? J : NP ))  # never more composites than cores
NICE=${NICE:-10}
MACRO_SPP=${MACRO_SPP:-64}
STAGE=${STAGE:-all}
P2=$(cd "$(dirname "$0")" && pwd)
cd "$D"
info() { python3 -c "import json;p=json.load(open('plan.json'));s=[x for x in p['shots'] if x['id']=='$1'][0];r=s['render'];print(s['kind'],s['f0'],s['f1'],r[0][0],r[-1][1],s['screen'],1 if s.get('opts',{}).get('anim') else 0)"; }
comp() {  # comp <out> <frames a> <b> <comp.py args...>: the frames split over J processes, one thread each; any
          # failure stops the film (its log in <out>.comp-<frame>.log)
  local out=$1 a=$2 b=$3; shift 3
  local n=$(( (b - a + J - 1) / J )) c e pids=() logs=() i bad=0
  for ((c = a; c < b; c += n)); do
    e=$(( c + n < b ? c + n : b ))
    logs+=("$out.comp-$c.log")
    OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1 \
      nice -n "$NICE" "$PY" "$P2/comp.py" "$@" --frames $c:$e --out "$out" > "$out.comp-$c.log" 2>&1 &
    pids+=($!)
  done
  for i in "${!pids[@]}"; do
    if ! wait "${pids[$i]}"; then
      echo "comp FAILED: $out frames from ${logs[$i]#$out.comp-}:" >&2; tail -5 "${logs[$i]}" >&2; bad=1
    fi
  done
  [ $bad = 0 ] || exit 1
  rm -f "${logs[@]}"
}
for s in "$@"; do
  read kind f0 f1 ra rb screen anim < <(info "$s")
  mkdir -p plates/$s
  t=$(date +%s)
  case $kind in
    open)
      [ $STAGE = gpu ] && continue
      [ $((f1 - f0)) -le 192 ] || { echo "$s: the shared opener is 192 frames (6.4 s)"; exit 1; }
      comp plates/$s $f0 $f1 --plates "$SHARED/open" --plate-start 0 --screen "src/$screen" ;;
    end)
      [ $STAGE = gpu ] && continue
      [ $((f1 - f0)) -le 180 ] || { echo "$s: the shared end card is 180 frames (6.0 s)"; exit 1; }
      comp plates/$s $f0 $f1 --plates "$SHARED/end" --plate-start 2532 --screen "src/$screen" ;;
    teach)
      scr="src/$screen"; an=()
      [ "$anim" = 1 ] && { scr="anim/$s"; an=(--anim "$D/anim"); }
      if [ $STAGE != comp ]; then
        [ "$anim" = 1 ] && "$PYV" "$P2/screen.py" plan.json src anim $s > /dev/null
        ~/render-slot.sh "$BL" -b -P "$P2/passes.py" -- --plan plan.json --src src --shot $s --out "fast/$s" \
          --what stylus --frames $ra:$rb "${an[@]}" 2>&1 | grep -E "Traceback|rror:" || true
      fi
      [ $STAGE = gpu ] && { echo "fast $s: stylus in $(( $(date +%s) - t )) s"; continue; }
      comp plates/$s $ra $rb --plates "$SHARED/teach" --plate-start 384 --still --screen "$scr" --stylus "fast/$s" ;;
    macro)
      ~/render-slot.sh "$BL" -b out/blend/$s.blend -P "${GPU:-$HOME/films/gpu.py}" \
        --python-expr "import bpy; bpy.context.scene.cycles.samples = $MACRO_SPP" \
        -o "$D/plates/$s/####" -a 2>&1 | grep -E "Traceback|rror:" || true ;;
  esac
  echo "fast $s ($kind): $(ls plates/$s | wc -l) frames in $(( $(date +%s) - t )) s"
done
