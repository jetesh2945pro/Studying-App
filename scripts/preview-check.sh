#!/usr/bin/env bash
# Only disposable runner origins and fictional data. Never run on a deployed domain.
set -euo pipefail
cd "$(dirname "$0")/.."
temp="$(mktemp -d)"
server=""
cleanup() {
  if [[ -n "$server" ]]; then kill "$server" 2>/dev/null || true; fi
  rm -rf -- "$temp"
}
trap cleanup EXIT
mkdir -p "$temp/site" preview-evidence
cp -R dist/. "$temp/site/"
node scripts/build-preview.mjs
cp Fieldnote-preview.html "$temp/site/"
cp scripts/preview-tests.html "$temp/site/"
python3 -B -m http.server 8251 --bind 127.0.0.1 --directory "$temp/site" >"$temp/http.log" 2>&1 &
server=$!
base=http://127.0.0.1:8251/preview-tests.html
for i in {1..40}; do if curl --silent --fail "$base" >/dev/null; then break; fi; sleep 0.1; done
kill -0 "$server"
chrome="$(command -v google-chrome || command -v chromium)"
"$chrome" --version
failures=0
for width in 1440 390; do
  height=900
  flags=()
  if [[ "$width" == 390 ]]; then height=844; flags+=(--force-prefers-reduced-motion); fi
  for scenario in setup upload sample loop clock tools legacy portable; do
    name="$scenario-$width"
    echo "Browser test $name"
    variant=""
    if [[ "$scenario" == portable ]]; then variant="&portable=1"; fi
    # The test document mounts the real pages at the exact CSS viewport.
    if ! timeout 30 "$chrome" --headless --disable-gpu --no-first-run --disable-background-networking \
      --user-data-dir="$temp/$name" --window-size="$width,$height" "${flags[@]}" --virtual-time-budget=120000 \
      --dump-dom "$base?case=$scenario&width=$width$variant" >"$temp/dom" 2>"$temp/stderr"; then
      tail -n 5 "$temp/stderr"; exit 1
    fi
    sed -n '/<pre id="results"/,/<\/pre>/p' "$temp/dom" | sed 's/<\/pre>.*//' | tee "preview-evidence/$name.txt"
    if ! grep -q "PASS $scenario" "preview-evidence/$name.txt"; then failures=$((failures+1)); fi
  done
  for image in setup today feedback; do
    scenario=loop
    if [[ "$image" == setup ]]; then scenario=setup; fi
    timeout 25 "$chrome" --headless --disable-gpu --no-first-run --disable-background-networking \
      --user-data-dir="$temp/image-$image-$width" --window-size="$width,$height" "${flags[@]}" --virtual-time-budget=9000 \
      --screenshot="preview-evidence/$image-$width.png" "$base?case=$scenario&width=$width&image=$image" 2>"$temp/stderr"
    if command -v ffmpeg >/dev/null; then echo "VIEW_$image$width $(ffmpeg -loglevel error -i "preview-evidence/$image-$width.png" -vf scale=540:-2 -frames:v 1 -f mjpeg - | base64 -w0)"; fi
  done
done
grep ' 404 ' "$temp/http.log" | grep -v favicon.ico | sort -u | head -n 10 || true
echo "Failed browser scenarios: $failures"
test "$failures" -eq 0
