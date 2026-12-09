"""graph-1 braces (엔진 6차 덤 B, 2026-12-09) — 가로 · 세로 중괄호 여럿.

초5 2-2-4 f1(2⅓ × 1 2/7 넓이 모형 — 아래 · 왼쪽 큰 괄호) · 2-4-5 f2(0.3 × 0.9 — 아래 · 오른쪽 괄호).
"""
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()
from graph_scene import render_graph  # noqa: E402

BASE = {"version": "graph-1", "xRange": [-1, 3], "yRange": [-1, 3], "axes": False, "width": 300, "height": 300}


def paths(svg):
    return re.findall(r'<path d="(M [^"]+)" fill="none"', svg)


class Braces(unittest.TestCase):
    def test_below_and_left(self):
        svg = render_graph({**BASE, "braces": [
            {"from": [0, 0], "to": [2, 0], "side": "below", "label": "2"},
            {"from": [0, 0], "to": [0, 2], "side": "left", "label": "1", "offset": 20}]})
        ps = paths(svg)
        self.assertEqual(len(ps), 2)
        nums = [list(map(float, re.findall(r"-?[\d.]+", p))) for p in ps]
        self.assertGreater(nums[0][1], 0)                      # 가로 괄호: 시작 y
        self.assertTrue(all(abs(a - nums[1][0]) < 1e-6 for a in nums[1][0:1]))
        self.assertIn(">2<", svg)
        self.assertIn(">1<", svg)

    def test_rejects(self):
        for bad in ({"from": [0, 0], "to": [2, 1], "side": "below"},          # 비스듬
                    {"from": [0, 0], "to": [2, 0], "side": "left"},           # 가로인데 left
                    {"from": [0, 0], "to": [2, 0], "side": "below", "offset": 99},
                    {"from": [0, 0], "to": [0, 0], "side": "below"}):
            with self.assertRaises(ValueError):
                render_graph({**BASE, "braces": [bad]})


if __name__ == "__main__":
    unittest.main()
