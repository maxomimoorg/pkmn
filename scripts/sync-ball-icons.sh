#!/usr/bin/env bash
# Reproducible local 30×30 PokeAPI sprites. No network at runtime.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import re, urllib.request, concurrent.futures
from pathlib import Path
from PIL import Image
ids=re.findall(r"^ \['([^']+)'",Path('src/lib/pokemon/balls.ts').read_text(),re.M)
out=Path('public/ball-icons');out.mkdir(parents=True,exist_ok=True)
def sync(id):
 if id=='strange-ball': return  # pokeemerald-expansion sprite, see build-custom-sprites.py
 p=out/(id+'.png'); tmp=Path('/tmp')/('ball-'+id+'.png')
 urllib.request.urlretrieve('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/'+id+'.png',tmp)
 im=Image.open(tmp).convert('RGBA'); im=im.crop(im.getbbox()); im.thumbnail((26,26),Image.Resampling.NEAREST)
 canvas=Image.new('RGBA',(30,30));canvas.paste(im,((30-im.width)//2,(30-im.height)//2));canvas.save(p)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as e:list(e.map(sync,ids))
print('Saved',len(ids),'local sprites')
PY
# Adds the Strange Ball and the second (rotated) frame to every ball.
python3 scripts/build-custom-sprites.py
