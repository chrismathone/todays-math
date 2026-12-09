"""cuboid · cuboidPair 엔진 6차 덤 B (2026-12-09) — 치수에 cm · 중간 폭 · 치수 하나만.

초5 2-5-2 f1(㉮ 정육면체 8 · ㉯ 직육면체 8·8·3, «8 cm») · f2(정육면체 앞 아래 모서리에만 «8 cm»).
"""
import os
import re
import sys
import unittest

from engine_path import ensure_on_path

ensure_on_path()
import elementary  # noqa: E402

PAIR = {"version": "elem-1", "kind": "cuboidPair", "items": [
    {"w": 8, "d": 8, "h": 8, "caption": "㉮"}, {"w": 8, "d": 8, "h": 3, "caption": "㉯"}]}
CUBE = {"version": "elem-1", "kind": "cuboid", "w": 8, "d": 8, "h": 8}


def labels(svg):
    return re.findall(r"<text[^>]*>([^<]+)</text>", svg)


class Units(unittest.TestCase):
    def test_pair_cm_and_width(self):
        plain = elementary.render_elementary(PAIR)
        self.assertNotIn("8 cm", labels(plain))
        svg = elementary.render_elementary({**PAIR, "unit": "cm", "width": 340})
        self.assertEqual(labels(svg).count("8 cm"), 5)
        self.assertIn("3 cm", labels(svg))
        self.assertTrue(svg.startswith("<svg") and 'viewBox="0 0 340 ' in svg)

    def test_cuboid_one_dimension(self):
        svg = elementary.render_elementary({**CUBE, "dimensions": ["w"]})
        self.assertEqual(labels(svg), ["8 cm"])

    def test_rejects(self):
        for bad in ({**PAIR, "unit": "mm"}, {**PAIR, "width": 300}, {**CUBE, "dimensions": ["x"]}):
            with self.assertRaises(ValueError):
                elementary.render_elementary(bad)


if __name__ == "__main__":
    unittest.main()
