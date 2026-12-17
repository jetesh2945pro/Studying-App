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
python3 -B scripts/fixture-server.py "$temp" >"$temp/http.log" 2>&1 &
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
    if [[ "$scenario" == clock ]]; then
      # Web Locks and storage events require wall time across contexts.
      "$chrome" --headless --disable-gpu --no-first-run --disable-background-networking --user-data-dir="$temp/profile-$name" --window-size="$width,$height" "${flags[@]}" "$base?case=clock&width=$width" >"$temp/clock-out" 2>"$temp/stderr" &
      timer_pid=$!
      for i in {1..240}; do if [[ -s "$temp/$name" ]]; then break; fi; sleep .1; done
      kill "$timer_pid" 2>/dev/null || true
      wait "$timer_pid" || true
      if [[ -s "$temp/$name" ]]; then cat "$temp/$name" | tee "preview-evidence/$name.txt"; echo; else echo "FAIL clock timeout"; fi
      if ! grep -q 'PASS clock' "preview-evidence/$name.txt"; then failures=$((failures+1)); fi
      continue
    fi
    if ! timeout 30 "$chrome" --headless --disable-gpu --no-first-run --disable-background-networking \
      --user-data-dir="$temp/$name" --window-size="$width,$height" "${flags[@]}" --virtual-time-budget=24000 \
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
    if command -v java >/dev/null; then
      java scripts/Thumbnail.java "preview-evidence/$image-$width.png" "$image$width"
    fi
  done
done
grep ' 404 ' "$temp/http.log" | grep -v favicon.ico | sort -u | head -n 10 || true
echo "Failed browser scenarios: $failures"
test "$failures" -eq 0
