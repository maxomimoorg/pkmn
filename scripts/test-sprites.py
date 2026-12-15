"""Regression tests for agreed sprite geometry. Run: python3 scripts/test-sprites.py."""
import importlib.util
import json
import unittest
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("sprites", ROOT / "scripts/build-custom-sprites.py")
sprites = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sprites)


class SpriteRules(unittest.TestCase):
    def test_syrupy_apple_matches_other_apples_scale(self):
        im = Image.open(ROOT / "public/item-icons/syrupy-apple.png").convert("RGBA")
        self.assertEqual(im.size, (30,30))
        left,top,right,bottom = im.getbbox()
        self.assertEqual((right-left,bottom-top), (19,20))
        self.assertLessEqual(abs(left-(30-right)),1)
        self.assertEqual(top,30-bottom)

    def test_apple_resampling_introduces_no_blur_or_new_colors(self):
        original = sprites.load("syrupy_apple.png", True)
        resized = Image.open(ROOT / "public/item-icons/syrupy-apple.png").convert("RGBA")
        self.assertTrue(set(resized.getdata()) <= set(original.getdata()) | {(0,0,0,0)})

    def test_ash_cap_stays_original_size_and_pixels(self):
        expected = sprites.centred(sprites.load("ash_cap.png", False))
        actual = Image.open(ROOT / "public/item-icons/ash-cap.png").convert("RGBA")
        self.assertEqual(actual.tobytes(),expected.tobytes())

    def test_badges_have_transparent_30px_canvas_without_clipping(self):
        badges = json.loads((ROOT / "src/lib/badges.json").read_text())
        self.assertEqual(len(badges),68)
        for badge in badges:
            with self.subTest(badge=badge["id"]):
                im = Image.open(ROOT / "public" / badge["src"].lstrip("/")).convert("RGBA")
                self.assertEqual(im.size,(30,30))
                self.assertEqual(im.getpixel((0,0))[3],0)
                left,top,right,bottom = im.getbbox()
                self.assertTrue(0 < left < right < 30 and 0 < top < bottom < 30)
                self.assertLessEqual(abs(left-(30-right)),1)
                self.assertLessEqual(abs(top-(30-bottom)),1)


if __name__ == "__main__":
    unittest.main()