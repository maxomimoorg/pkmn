#!/usr/bin/env python3
"""Extract VictorV111's credited HGSS-style badges, offline, without resampling.

Requires Pillow. Source: scripts/sprite-sources/victor-badges.png.
Coordinates and verified Italian names: scripts/badge-layout.json.
"""
import json
from collections import deque
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def transparent_background(sprite):
    """Flood-fill only edge-connected white; preserve white details inside badges."""
    sprite = sprite.convert("RGBA")
    pixels = sprite.load()
    queue = deque((x, y) for y in range(30) for x in range(30) if x in (0,29) or y in (0,29))
    seen = set()
    while queue:
        x, y = queue.popleft()
        if (x,y) in seen or not (0 <= x < 30 and 0 <= y < 30):
            continue
        seen.add((x,y))
        if pixels[x,y][:3] != (255,255,255):
            continue
        pixels[x,y] = (0,0,0,0)
        queue.extend([(x-1,y),(x+1,y),(x,y-1),(x,y+1)])
    bbox = sprite.getbbox()
    if not bbox:
        raise ValueError("Empty badge cell")
    cropped = sprite.crop(bbox)
    out = Image.new("RGBA", (30,30))
    out.paste(cropped, ((30-cropped.width)//2, (30-cropped.height)//2))
    return out


def main():
    source = Image.open(ROOT / "scripts/sprite-sources/victor-badges.png")
    if source.size != (1226,1202):
        raise ValueError("Unexpected source sheet dimensions; review coordinates before extraction")
    layout = json.loads((ROOT / "scripts/badge-layout.json").read_text())
    output = ROOT / "public/badge-icons"
    output.mkdir(parents=True,exist_ok=True)
    metadata = []
    for region, group in layout.items():
        ox, oy = group["origin"]
        for i, entry in enumerate(group["entries"]):
            slug, italian = entry[:2]
            x,y = entry[2] if len(entry)>2 else (ox+(i%4)*31,oy+(i//4)*31)
            sprite = transparent_background(source.crop((x+1,y+1,x+31,y+31)))
            identifier = f"{region}-{slug}"
            sprite.save(output / f"{identifier}.png")
            metadata.append({"id":identifier,"name":f"Medaglia {italian}","region":region,"src":f"/badge-icons/{identifier}.png"})
    (ROOT / "src/lib/badges.json").write_text(json.dumps(metadata,ensure_ascii=False,indent=2)+"\n")
    print(f"Extracted {len(metadata)} gym badges, 30x30, no resampling")


if __name__ == "__main__":
    main()