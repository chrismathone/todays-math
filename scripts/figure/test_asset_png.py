# -*- coding: utf-8 -*-
"""assetScene 의 PNG 에셋(리드 2026-12-09 — 손 · 얼굴 등 자연스러운 그림은 Codex PNG, SVG 는 감싸기만)."""
import base64, json, os, shutil, struct, tempfile, unittest, zlib

from engine_path import ensure_on_path
ensure_on_path()
import figure_assets as fa


def _png(w, h):
    raw = b"".join(b"\x00" + b"\x00\x00\x00\x00" * w for _ in range(h))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


class PngAsset(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        shutil.copy(os.path.join(fa.ASSET_DIR, "can.svg"), self.dir)
        with open(os.path.join(self.dir, "hand.png"), "wb") as f:
            f.write(_png(200, 140))
        with open(os.path.join(self.dir, "wide.png"), "wb") as f:
            f.write(_png(300, 100))
        with open(os.path.join(self.dir, "fake.png"), "wb") as f:
            f.write(b"<svg/>")
        rows = [{"slug": "can", "label": "캔", "file": "can.svg", "viewBox": [80, 100], "tags": []},
                {"slug": "hand-open", "label": "손", "file": "hand.png", "viewBox": [100, 70], "tags": []},
                {"slug": "bad-ratio", "label": "x", "file": "wide.png", "viewBox": [100, 70], "tags": []},
                {"slug": "not-png", "label": "x", "file": "fake.png", "viewBox": [100, 70], "tags": []}]
        with open(os.path.join(self.dir, "manifest.json"), "w") as f:
            json.dump({"assets": rows}, f)
        self.saved = fa.ASSET_DIR
        fa.ASSET_DIR = self.dir
        fa._manifest_cache = None
        fa._body_cache.clear()

    def tearDown(self):
        fa.ASSET_DIR = self.saved
        fa._manifest_cache = None
        fa._body_cache.clear()
        shutil.rmtree(self.dir)

    def scene(self, *items):
        return fa.render_asset_scene({"items": list(items), "canvas": [480, 120]})

    def test_png_embedded_once_and_reused(self):
        svg = self.scene(*({"asset": "hand-open", "x": 10 + 100 * k, "y": 10, "w": 100} for k in range(4)))
        self.assertEqual(svg.count("data:image/png;base64,"), 1)
        self.assertEqual(svg.count("<use "), 4)
        self.assertIn('<image width="100" height="70"', svg)
        self.assertIn('href="#asset-hand-open"', svg)

    def test_svg_asset_unchanged(self):
        svg = self.scene({"asset": "can", "x": 0, "y": 0, "w": 80})
        self.assertNotIn("<image", svg)
        self.assertNotIn("<defs", svg)

    def test_ratio_must_match_viewbox(self):
        with self.assertRaises(ValueError):
            self.scene({"asset": "bad-ratio", "x": 0, "y": 0, "w": 80})

    def test_must_be_png(self):
        with self.assertRaises(ValueError):
            self.scene({"asset": "not-png", "x": 0, "y": 0, "w": 80})


if __name__ == "__main__":
    unittest.main()
