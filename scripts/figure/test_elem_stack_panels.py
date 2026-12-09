"""stackCubes 교과서 꼴 판(panels) — 엔진 5차(2026-12-09, 초6 2-3 gen/stack_2_3.py 를 엔진으로)."""
import os
import sys
import unittest
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402

A = [[0, 0, 0], [0, 0, 1], [1, 0, 0], [2, 0, 0], [0, 1, 0]]


def render(panels, **kw):
    return elementary.render_elementary({"version": "elem-1", "kind": "stackCubes", "voxels": A, "panels": panels, **kw})


def texts(svg):
    return [t.text for t in ET.fromstring(svg).iter("{http://www.w3.org/2000/svg}text")] or \
        [t.text for t in ET.fromstring(svg).iter("text")]


class Panels(unittest.TestCase):
    def test_old_spec_untouched(self):
        svg = elementary.render_elementary({"version": "elem-1", "kind": "stackCubes", "voxels": A, "views": ["iso", "top"]})
        self.assertIn('data-figure-tone="paper"', svg)  # 옛 views 도 바탕을 깐다(리드 결정 2026-12-09)
        self.assertIn(">위<", svg)

    def test_iso_arrows_and_caption(self):
        svg = render([{"type": "iso", "arrows": ["front", "top", "side"], "caption": "가"}], width=340)
        for w in ("앞", "위", "옆", "가"):
            self.assertIn(f">{w}<", svg)
        # 면마다 종이색 바탕 — 지면 꼴 칠이 반투명이라 뒤 면이 비치지 않게
        self.assertEqual(svg.count('data-figure-tone="paper"'), svg.count('stroke-width="1.05"'))

    def test_top_view_no_numbers_by_default(self):
        svg = render([{"type": "view", "which": "top", "caption": "위에서 본 모양"}])
        self.assertNotIn(">2<", svg)
        svg = render([{"type": "view", "which": "top", "numbers": True, "frontArrow": True}])
        self.assertIn(">2<", svg)
        self.assertIn(">앞<", svg)

    def test_numbers_only_on_top(self):
        with self.assertRaises(ValueError):
            render([{"type": "view", "which": "front", "numbers": True}])

    def test_heights_override(self):
        svg = render([{"type": "iso"}, {"type": "iso", "heights": [[0, 0, 3]]}])
        self.assertEqual(svg.count('data-figure-tone="paper"'), 11 + 7)  # A: 이웃이 비어 그리는 면 11 · 3층 기둥 7

    def test_layer_dashed_empty(self):
        svg = render([{"type": "layer", "cols": 3, "rows": 2, "filled": [[0, 0]], "caption": "1층"}])
        self.assertEqual(svg.count("stroke-dasharray"), 5)

    def test_tiles_outline_and_hatch(self):
        L = [[0, 0], [1, 0], [2, 0], [0, 1]]
        svg = render([{"type": "tiles", "cols": 4, "rows": 2,
                       "pieces": [{"cells": L, "fill": "medium"},
                                  {"cells": [[3 - c, 1 - r] for c, r in L], "hatch": True}]}], width=340)
        self.assertEqual(svg.count('data-figure-tone="hatch"'), 4)
        self.assertEqual(svg.count("<polygon"), 2)

    def test_unknown_key_and_too_wide(self):
        with self.assertRaises(ValueError):
            render([{"type": "iso", "bogus": 1}])
        with self.assertRaises(ValueError):
            render([{"type": "iso", "heights": [[x, 0, 1] for x in range(7)]}] * 4, width=240)


if __name__ == "__main__":
    unittest.main()
