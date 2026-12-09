"""graph-1 엔진 5차 (J) 2026-12-09(초4 1-4 평면도형의 이동) — segments.strokeWidth · marginRight."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
from graph_scene import render_graph  # noqa: E402

BASE = {"version": "graph-1", "xRange": [1, 5], "yRange": [1, 5], "width": 240, "height": 240, "axes": False,
        "grid": {"xStep": 1, "yStep": 1}}


class GridMoves(unittest.TestCase):
    def test_stroke_width(self):
        svg = render_graph({**BASE, "segments": [{"from": [2, 1], "to": [2, 4], "strokeWidth": 3}]})
        self.assertIn('stroke-width="3"', svg)
        with self.assertRaises(ValueError):
            render_graph({**BASE, "segments": [{"from": [2, 1], "to": [2, 4], "strokeWidth": 9}]})

    def test_margin_right(self):
        plain = render_graph(BASE)
        wide = render_graph({**BASE, "marginRight": 100})
        self.assertIn('viewBox="0 0 240 240"', plain)
        self.assertIn('viewBox="0 0 340 240"', wide)
        # 칸의 자리(축척)는 그대로 — 바탕만 넓힌다.
        self.assertEqual(plain.split(">", 1)[1], wide.split(">", 1)[1])
        with self.assertRaises(ValueError):
            render_graph({**BASE, "marginRight": 500})


if __name__ == "__main__":
    unittest.main()
