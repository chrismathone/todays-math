"""graph-1 points.stone (2026-12-09, 초6 1-4-3 바둑돌) — 검은 돌은 칠판에서도 검게.

잉크 #111 은 칠판에서 분필색으로 바뀌어 속이 찬 점이 «흰 돌»로 읽혔다. stone 은 속을 #333333
(지면 변환이 바꾸지 않는 진한 칠)으로 채우고 테만 잉크로 그린다.
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
from graph_scene import render_graph  # noqa: E402

BASE = {"version": "graph-1", "xRange": [0, 4], "yRange": [0, 4], "width": 240, "height": 240, "axes": False}


class StonePoints(unittest.TestCase):
    def test_stone_fill_is_dark_not_ink(self):
        svg = render_graph({**BASE, "points": [{"at": [1, 1], "radius": 6, "stone": True}]})
        self.assertIn('fill="#333333" stroke="#111" stroke-width="1.4"', svg)

    def test_plain_points_unchanged(self):
        svg = render_graph({**BASE, "points": [{"at": [1, 1]}, {"at": [2, 2], "open": True}]})
        self.assertIn('r="3" fill="#111"/>', svg)
        self.assertIn('fill="#fff" stroke="#111" stroke-width="1.4"', svg)
        self.assertNotIn("#333333", svg)

    def test_stone_rejects_open_and_non_bool(self):
        with self.assertRaises(ValueError):
            render_graph({**BASE, "points": [{"at": [1, 1], "stone": True, "open": True}]})
        with self.assertRaises(ValueError):
            render_graph({**BASE, "points": [{"at": [1, 1], "stone": 1}]})


if __name__ == "__main__":
    unittest.main()
