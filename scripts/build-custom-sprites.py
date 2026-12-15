#!/usr/bin/env python3
"""Rebuilds every hand-curated sprite (no network): sources live in scripts/sprite-sources/.

- item-icons: apples/armors (pokeemerald-expansion, Gen 3 pixel art), ash-cap (Cobblemon Mega
  Showdown), seal-bag and medal-box (PokeSprite): centred on a 30x30 canvas.
  Only Syrupy Apple is reduced to 19x20 pixels with nearest-neighbour sampling.
- ball-icons/strange-ball: pokeemerald-expansion 18x18 sprite.
- ui-icons/x.png: hand-drawn red cross with black outline (UI icon, not a collectible).
- ball-icons/*.png: 2-frame APNG (250 ms, loop), frame 2 = frame 1 rotated 25 degrees around the
  bottom pivot with RotSprite (Scale2x three times, nearest rotation, point downsample).

Run: python3 scripts/build-custom-sprites.py   (needs Pillow + numpy)
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / "sprite-sources"
ITEMS = ROOT / "public" / "item-icons"
BALLS = ROOT / "public" / "ball-icons"
UI = ROOT / "public" / "ui-icons"
CANVAS = 30
FRAME_MS = 250
ANGLE = 25

# output id -> (source file, True when palette index 0 is the GBA background colour)
ITEM_SOURCES = {
    "tart-apple": ("tart_apple.png", True),
    "sweet-apple": ("sweet_apple.png", True),
    "syrupy-apple": ("syrupy_apple.png", True),
    "auspicious-armor": ("auspicious_armor.png", True),
    "malicious-armor": ("malicious_armor.png", True),
    "ash-cap": ("ash_cap.png", False),
    "seal-bag": ("seal-bag.png", False),
    "medal-box": ("medal-box.png", False),
}
BALL_SOURCES = {"strange-ball": ("strange_ball.png", True)}


def load(name: str, index0_is_bg: bool) -> Image.Image:
    im = Image.open(SRC / name)
    if index0_is_bg and im.mode == "P":
        idx = np.array(im)
        rgba = np.array(im.convert("RGBA"))
        rgba[idx == 0] = 0
        return Image.fromarray(rgba, "RGBA")
    return im.convert("RGBA")


def centred(im: Image.Image) -> Image.Image:
    im = im.crop(im.getbbox())
    out = Image.new("RGBA", (CANVAS, CANVAS))
    out.paste(im, ((CANVAS - im.width) // 2, (CANVAS - im.height) // 2))
    return out


def draw_x() -> Image.Image:
    n = 14  # red cross 14x14, +1 px black outline = 16x16
    red, light, dark, black = (224, 48, 40, 255), (248, 112, 96, 255), (160, 24, 32, 255), (16, 16, 16, 255)
    mask = np.zeros((n + 2, n + 2), bool)
    for y in range(n):
        for x in range(n):
            if abs(x - y) <= 1 or abs(x + y - (n - 1)) <= 1:
                mask[y + 1, x + 1] = True
    pad = np.pad(mask, 1)
    near = np.zeros_like(mask)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            near |= pad[1 + dy : 1 + dy + n + 2, 1 + dx : 1 + dx + n + 2]
    px = np.zeros((n + 2, n + 2, 4), np.uint8)
    px[near] = black
    px[mask] = red
    for y in range(1, n + 1):
        for x in range(1, n + 1):
            if mask[y, x]:
                if not mask[y - 1, x] and not mask[y, x - 1]:
                    px[y, x] = light
                elif not mask[y + 1, x] and not mask[y, x + 1]:
                    px[y, x] = dark
    return centred(Image.fromarray(px, "RGBA"))


def scale2x(a: np.ndarray) -> np.ndarray:
    p = np.pad(a, 1, mode="edge")
    e, b, h, d, f = a, p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    out = np.empty((a.shape[0] * 2, a.shape[1] * 2), a.dtype)
    out[0::2, 0::2] = np.where((d == b) & (b != f) & (d != h), d, e)
    out[0::2, 1::2] = np.where((b == f) & (b != d) & (f != h), f, e)
    out[1::2, 0::2] = np.where((d == h) & (d != b) & (h != f), d, e)
    out[1::2, 1::2] = np.where((h == f) & (d != h) & (b != f), f, e)
    return out


def rotsprite(frame: Image.Image, angle: float) -> Image.Image:
    """Rotates clockwise around the bottom-centre of the sprite, then nudges it back inside the canvas."""
    pad = CANVAS // 2
    big = Image.new("RGBA", (CANVAS + 2 * pad, CANVAS + 2 * pad))
    big.paste(frame, (pad, pad))
    px = np.array(big)
    px[px[..., 3] == 0] = 0
    packed = px.view(np.uint32)[..., 0]
    for _ in range(3):
        packed = scale2x(packed)
    left, _top, right, bottom = big.getbbox()
    up = Image.fromarray(packed.view(np.uint8).reshape(*packed.shape, 4), "RGBA")
    up = up.rotate(-angle, resample=Image.Resampling.NEAREST, center=((left + right) * 4, bottom * 8))
    small = Image.fromarray(np.array(up)[4::8, 4::8], "RGBA")
    l, t, r, b = small.getbbox()
    x0 = min(max(pad, r - CANVAS), l) if r - l <= CANVAS else pad
    y0 = min(max(pad, b - CANVAS), t) if b - t <= CANVAS else pad
    return small.crop((x0, y0, x0 + CANVAS, y0 + CANVAS))


def first_frame(path: Path) -> Image.Image:
    im = Image.open(path)
    im.seek(0)
    return im.convert("RGBA")


def main() -> None:
    UI.mkdir(parents=True, exist_ok=True)
    for out_id, (name, bg) in ITEM_SOURCES.items():
        if (SRC / name).exists():
            sprite = load(name, bg)
            if out_id == "syrupy-apple":
                sprite = sprite.crop(sprite.getbbox()).resize((19, 20), Image.Resampling.NEAREST)
            centred(sprite).save(ITEMS / f"{out_id}.png")
    for out_id, (name, bg) in BALL_SOURCES.items():
        centred(load(name, bg)).save(BALLS / f"{out_id}.png")
    draw_x().save(UI / "x.png")
    balls = sorted(BALLS.glob("*.png"))
    for path in balls:
        one = first_frame(path)
        two = rotsprite(one, ANGLE)
        one.save(path, save_all=True, append_images=[two], duration=FRAME_MS, loop=0, disposal=0, blend=0)
    print(f"items: {len(ITEM_SOURCES)}, ui: 1, animated balls: {len(balls)}")


if __name__ == "__main__":
    main()
