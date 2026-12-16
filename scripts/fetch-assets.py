#!/usr/bin/env python3
# Fetch optional runtime assets, pinned to the published release's SHA-256 hashes.
import hashlib
import json
import urllib.parse
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parent.parent
manifest = json.loads((root / "scripts" / "asset-manifest.json").read_text())
for name, record in manifest["assets"].items():
    target = root / name
    expected = record["sha256"]
    size = record["size"]
    if target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest() == expected:
        continue
    url = manifest["origin"] + urllib.parse.quote(name.removeprefix("dist/"), safe="/")
    with urllib.request.urlopen(url, timeout=25) as response:
        data = response.read(size + 1)
    if len(data) != size or hashlib.sha256(data).hexdigest() != expected:
        raise SystemExit(f"{name}: the downloaded file does not match this release.")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    print("Verified", name)
