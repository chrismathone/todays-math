"""graph-1 `leaders` · `angleArcs` (2026-12-19 스캔 다시 그리기 8차).

HC20311-A30 (라벨 2 → 점근선) · HC20107-A23 (−2/3 → x 절편) · HC20307-A23 (y=f(x) → 곡선) 의 굽은
지시 화살표, HAL0203-A23 의 회전 화살표 α · β, HAL0212-A41 의 각 θ. 꼴은 v2 `leaders` 와 같다 —
줄기는 2차 곡선, 촉 꼭짓점이 끝점이고 줄기는 촉 밑동 가운데서 끝난다(촉 길이:반폭 = 3:1).
"""
import math
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()
from graph_scene import MARK_HEAD_HALF, MARK_HEAD_LENGTH, render_graph  # noqa: E402

BASE = {"version": "graph-1", "xRange": [-2, 2], "yRange": [-2, 2], "axes": False,
        "width": 448, "height": 448}   # 칸 352px / 4 = 88px 한 칸 — 가로세로 같은 배율


def quads(svg):
    return [list(map(float, m)) for m in re.findall(
        r'<path d="M ([-\d.]+) ([-\d.]+) Q ([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"', svg)]


def arcs(svg):
    return [list(map(float, m)) for m in re.findall(
        r'<path d="M ([-\d.]+) ([-\d.]+) A ([-\d.]+) [-\d.]+ 0 (\d) (\d) ([-\d.]+) ([-\d.]+)"', svg)]


def heads(svg):
    return [[tuple(map(float, p.split(","))) for p in m.split()]
            for m in re.findall(r'<polygon points="([^"]+)" fill="#111"/>', svg)]


def screen(x, y):
    return 48 + (x + 2) * 88, 400 - (y + 2) * 88


class Leaders(unittest.TestCase):
    def test_tip_is_the_target_and_stem_ends_at_head_base(self):
        svg = render_graph({**BASE, "leaders": [
            {"from": [0, 0], "fromOffset": [40, -30], "to": [0, 0], "toOffset": [3, -3]}]})
        (stem,), (head,) = quads(svg), heads(svg)
        tip = head[0]
        ox, oy = screen(0, 0)
        self.assertAlmostEqual(tip[0], ox + 3, places=2)
        self.assertAlmostEqual(tip[1], oy - 3, places=2)
        base = ((head[1][0] + head[2][0]) / 2, (head[1][1] + head[2][1]) / 2)
        self.assertAlmostEqual(math.dist(base, tip), MARK_HEAD_LENGTH, places=2)
        self.assertAlmostEqual(math.dist(head[1], head[2]) / 2, MARK_HEAD_HALF, places=2)
        self.assertAlmostEqual(stem[4], base[0], places=2)        # 줄기 끝 = 밑동 가운데
        self.assertAlmostEqual(stem[5], base[1], places=2)
        self.assertAlmostEqual(stem[0], ox + 40, places=2)        # 줄기 시작 = from + 오프셋
        self.assertIn('stroke-width="1"', svg)

    def test_bend_sign_and_both_heads(self):
        right = quads(render_graph({**BASE, "leaders": [{"from": [-1, 0], "to": [1, 0], "bend": 0.3}]}))[0]
        left = quads(render_graph({**BASE, "leaders": [{"from": [-1, 0], "to": [1, 0], "bend": -0.3}]}))[0]
        _, y0 = screen(0, 0)
        self.assertGreater(right[3], y0)    # 오른쪽으로 가며 양수 = 진행 방향 오른쪽 = 화면 아래
        self.assertLess(left[3], y0)
        self.assertEqual(len(heads(render_graph({**BASE, "leaders": [
            {"from": [-1, 0], "to": [1, 0], "head": "both"}]}))), 2)

    def test_refused(self):
        for bad in ({"from": [0, 0], "to": [0, 0]}, {"from": [0, 0], "to": [1, 0], "bend": 2},
                    {"from": [0, 0], "to": [1, 0], "head": "none"},
                    {"from": [0, 0], "to": [1, 0], "fromOffset": [1]},
                    {"from": [0, 0], "to": [1, 0], "color": "red"}):
            with self.assertRaises(ValueError):
                render_graph({**BASE, "leaders": [bad]})


class AngleArcs(unittest.TestCase):
    def test_plain_angle_arc(self):
        svg = render_graph({**BASE, "angleArcs": [
            {"vertex": [0, 0], "from": [1, 1 / 3], "to": [1, 2], "radius": 30}]})
        (a,), hs = arcs(svg), heads(svg)
        self.assertEqual(hs, [])
        ox, oy = screen(0, 0)
        t0, t1 = math.atan2(1 / 3, 1), math.atan2(2, 1)
        self.assertAlmostEqual(a[0], ox + 30 * math.cos(t0), places=2)
        self.assertAlmostEqual(a[1], oy - 30 * math.sin(t0), places=2)
        self.assertAlmostEqual(a[5], ox + 30 * math.cos(t1), places=2)
        self.assertEqual((a[3], a[4]), (0, 0))      # 작은 호 · 화면에서 반시계

    def test_rotation_arrow_head_on_the_end(self):
        svg = render_graph({**BASE, "angleArcs": [
            {"vertex": [0, 0], "from": [1, 0], "to": [2, 1], "radius": 44, "head": "end"}]})
        (a,), (head,) = arcs(svg), heads(svg)
        ox, oy = screen(0, 0)
        t1 = math.atan2(1, 2)
        tip = head[0]
        self.assertAlmostEqual(tip[0], ox + 44 * math.cos(t1), places=2)   # 촉 꼭짓점 = 반직선 위
        self.assertAlmostEqual(tip[1], oy - 44 * math.sin(t1), places=2)
        base = ((head[1][0] + head[2][0]) / 2, (head[1][1] + head[2][1]) / 2)
        self.assertAlmostEqual(math.dist(base, tip), MARK_HEAD_LENGTH, places=2)
        self.assertAlmostEqual(a[5], base[0], places=2)     # 호 줄기는 밑동에서 끝난다
        self.assertAlmostEqual(math.hypot(base[0] - ox, base[1] - oy), 44, places=2)

    def test_clockwise_and_reflex(self):
        (cw,) = arcs(render_graph({**BASE, "angleArcs": [
            {"vertex": [0, 0], "from": [1, 1], "to": [1, 0], "dir": "cw"}]}))
        self.assertEqual((cw[3], cw[4]), (0, 1))
        (reflex,) = arcs(render_graph({**BASE, "angleArcs": [
            {"vertex": [0, 0], "from": [1, 1], "to": [1, 0]}]}))
        self.assertEqual((reflex[3], reflex[4]), (1, 0))

    def test_refused(self):
        for bad in ({"vertex": [0, 0], "from": [0, 0], "to": [1, 0]},
                    {"vertex": [0, 0], "from": [1, 0], "to": [1, 1], "radius": 3},
                    {"vertex": [0, 0], "from": [1, 0], "to": [1, 1], "dir": "up"},
                    {"vertex": [0, 0], "from": [1, 0], "to": [1, 1], "head": True},
                    {"vertex": [0, 0], "from": [1, 0], "to": [1, 0.01], "radius": 6, "head": "both"}):
            with self.assertRaises(ValueError):
                render_graph({**BASE, "angleArcs": [bad]})


if __name__ == "__main__":
    unittest.main()
