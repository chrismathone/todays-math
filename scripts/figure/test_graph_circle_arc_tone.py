"""graph-1 `circles[].arc` · 선 · 곡선 · 원의 `tone:"gray"` (2026-12-19 스캔 다시 그리기 9차).

b0039 J10405-C21 f2 — 보기 ③ 의 사분원(제1사분면 · 회색). b0040 J20402-A82 — 원본에서 회색으로 그은
기준선 y=2x. 주지 않으면 예전 바이트 그대로다(검정 #111 · #000 · 온 원 ellipse).
"""
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()
from graph_scene import GRAY_TONE, render_graph  # noqa: E402

BASE = {"version": "graph-1", "xRange": [-2, 2], "yRange": [-2, 2], "axes": False,
        "width": 448, "height": 448}   # 칸 352px / 4 = 88px 한 칸 — 가로세로 같은 배율


def screen(x, y):
    return 48 + (x + 2) * 88, 400 - (y + 2) * 88


def arc_paths(svg):
    return re.findall(
        r'<path d="M ([-\d.]+) ([-\d.]+) A ([-\d.]+) ([-\d.]+) 0 (\d) (\d) ([-\d.]+) ([-\d.]+)" '
        r'fill="none" stroke="([^"]+)"', svg)


class CircleArc(unittest.TestCase):
    def test_quarter_circle_runs_from_start_to_end_counter_clockwise(self):
        svg = render_graph({**BASE, "circles": [{"center": [0, 0], "radius": 1, "arc": [0, 90]}]})
        self.assertNotIn("<ellipse", svg)
        (x0, y0, rx, ry, large, sweep, x1, y1, color), = arc_paths(svg)
        self.assertAlmostEqual(float(x0), screen(1, 0)[0], places=2)
        self.assertAlmostEqual(float(y0), screen(1, 0)[1], places=2)
        self.assertAlmostEqual(float(x1), screen(0, 1)[0], places=2)
        self.assertAlmostEqual(float(y1), screen(0, 1)[1], places=2)
        self.assertEqual((float(rx), float(ry)), (88.0, 88.0))
        # 반시계(데이터) = 화면에서도 반시계 = sweep 0 · 90도라 작은 호.
        self.assertEqual((large, sweep), ("0", "0"))
        self.assertEqual(color, "#111")

    def test_more_than_half_turn_takes_the_large_arc(self):
        svg = render_graph({**BASE, "circles": [{"center": [0, 0], "radius": 1, "arc": [90, 360]}]})
        (_, _, _, _, large, sweep, _, _, _), = arc_paths(svg)
        self.assertEqual((large, sweep), ("1", "0"))

    def test_bad_spans_are_refused(self):
        for arc in ([0, 0], [90, 0], [0, 360], [0], "0,90", [0, True]):
            with self.subTest(arc=arc), self.assertRaises(ValueError):
                render_graph({**BASE, "circles": [{"center": [0, 0], "radius": 1, "arc": arc}]})


class GrayTone(unittest.TestCase):
    def test_segment_circle_and_curve_take_the_v2_gray(self):
        from core.figure_scene import _STROKE_TONES
        self.assertEqual(GRAY_TONE, _STROKE_TONES["gray"])
        svg = render_graph({**BASE,
                            "segments": [{"from": [-2, -2], "to": [2, 2], "tone": "gray", "arrow": True}],
                            "circles": [{"center": [0, 0], "radius": 1, "arc": [0, 90], "tone": "gray"}],
                            "curves": [{"coefficients": [1, 0, 0], "domain": [-1, 1], "tone": "gray"},
                                       {"type": "exponential", "base": 2, "domain": [-2, 1],
                                        "tone": "gray"}]})
        self.assertNotIn('stroke="#000"', svg)
        self.assertNotIn('stroke="#111"', svg)
        self.assertNotIn('fill="#111"', svg)   # 화살촉도 같은 회색
        self.assertGreaterEqual(svg.count(f'stroke="{GRAY_TONE}"'), 4)
        self.assertIn(f'fill="{GRAY_TONE}"', svg)

    def test_without_tone_the_output_is_unchanged_black(self):
        spec = {**BASE, "segments": [{"from": [-2, -2], "to": [2, 2]}],
                "circles": [{"center": [0, 0], "radius": 1}],
                "curves": [{"coefficients": [1, 0, 0], "domain": [-1, 1]}]}
        svg = render_graph(spec)
        self.assertNotIn(GRAY_TONE, svg)
        self.assertIn('<ellipse cx="224.000" cy="224.000" rx="88.000" ry="88.000" fill="none" '
                      'stroke="#111" stroke-width="1.7"/>', svg)

    def test_other_tones_are_refused(self):
        for key, obj in (("segments", {"from": [0, 0], "to": [1, 1]}),
                         ("circles", {"center": [0, 0], "radius": 1}),
                         ("curves", {"coefficients": [1, 0], "domain": [-1, 1]})):
            with self.subTest(key=key), self.assertRaises(ValueError):
                render_graph({**BASE, key: [{**obj, "tone": "red"}]})


if __name__ == "__main__":
    unittest.main()
