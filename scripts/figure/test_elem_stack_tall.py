"""stackCubes 엔진 6차 덤 B (2026-12-09) — 판의 층수 상한 6 → 10 (초5 2-6-1 f1 · 3 · 8 · 2 · 7 탑)."""
import unittest

from engine_path import ensure_on_path

ensure_on_path()
import elementary  # noqa: E402


def towers(*n):
    return {"version": "elem-1", "kind": "stackCubes", "voxels": [[0, 0, 0]], "width": 340,
            "panels": [{"type": "iso", "heights": [[0, 0, k]], "caption": f"{k}개"} for k in n]}


class Tall(unittest.TestCase):
    def test_eight_layers(self):
        svg = elementary.render_elementary(towers(3, 8, 2, 7))
        self.assertIn(">8개<", svg)

    def test_eleven_rejected(self):
        with self.assertRaises(ValueError):
            elementary.render_elementary(towers(11))


if __name__ == "__main__":
    unittest.main()


class Floor(unittest.TestCase):
    def test_floor_line(self):
        plain = elementary.render_elementary(towers(3, 8))
        svg = elementary.render_elementary({**towers(3, 8), "floor": True})
        self.assertEqual(svg.count("<line") - plain.count("<line"), 1)
        with self.assertRaises(ValueError):
            elementary.render_elementary({**towers(3), "floor": "yes"})
