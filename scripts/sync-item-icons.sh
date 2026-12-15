#!/usr/bin/env bash
# Downloads static item sprites (PokeAPI, 30x30 pixel art) into public/item-icons/.
# File names match ItemEntry.file in src/lib/pokemon/items.ts. Oversized sprites
# (apples, armors) are trimmed and downscaled to 30x30 with Pillow if available.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=public/item-icons; BASE=https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items
mkdir -p "$OUT"
ids=$(grep -oE '^\s*\["[a-z-]+", "' src/lib/pokemon/items.ts | grep -oE '[a-z-]+' )
for id in $ids; do
  # Hand-curated sprites come from scripts/sprite-sources/, never from PokeAPI.
  case "$id" in tart-apple|sweet-apple|syrupy-apple|auspicious-armor|malicious-armor|ash-cap|seal-bag|medal-box) continue ;; esac
  src=$id; [ "$id" = upgrade ] && src=up-grade
  curl -sfL -o "$OUT/$id.png" "$BASE/$src.png" || echo "missing: $id"
done
python3 - <<'PY' || echo "Pillow not available: skipped resize"
from PIL import Image; import glob
for f in glob.glob("public/item-icons/*.png"):
    im = Image.open(f).convert("RGBA")
    if im.size != (30, 30):
        im = im.crop(im.getbbox()); im.thumbnail((30, 30), Image.LANCZOS)
        c = Image.new("RGBA", (30, 30)); c.paste(im, ((30 - im.width) // 2, (30 - im.height) // 2)); c.save(f)
PY
python3 scripts/build-custom-sprites.py
