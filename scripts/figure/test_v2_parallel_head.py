"""v2 선분 `parallel_head: "filled"` — 평행 표지를 채운 촉(밑이 오목)으로(2026-12-19 스캔 다시 그리기).

원본(J20505-A94 · J20602-A38)의 평행 표지는 » 가 아니라 채운 촉이다. 주면 촉마다 채운 path 하나 —
암묵 lineto 로만 쓴다(«M … L … L …» 는 직각 표지로 읽힌다). 충돌 판정은 그 윤곽 네 획을 본다.
주지 않거나 "open" 이면 출력은 종전 그대로다.
"""


import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, compile_figure_spec, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)


def spec(**segment):
    seg = {"points": ["A", "B"], "parallel": 1}
    seg.update(segment)
    return {
        "version": 2,
        "points": {"A": [20, 20], "B": [180, 20], "C": [20, 120]},
        "segments": {"AB": seg, "AC": ["A", "C"]},
    }


def heads(svg):
    return [d for d, rest in re.findall(r'<path d="(M [^"]+ Z)" fill="[^"n]+" stroke="none"([^>]*)>', svg)
            if "corner-join" not in rest]


class ParallelHeadTest(unittest.TestCase):
    def test_filled_draws_one_filled_head_per_mark(self):
        for count in (1, 2):
            svg = render_figure_spec(spec(parallel=count, parallel_head="filled"))
            found = heads(svg)
            self.assertEqual(len(found), count)
            for d in found:
                self.assertNotIn(" L ", d, "«M … L … L» 는 직각 표지로 읽힌다")
                self.assertEqual(len(re.findall(r"-?[\d.]+", d)), 8, "꼭짓점 넷")
            self.assertNotRegex(svg, r'<line [^>]*stroke-linecap="round"', "» 획은 그리지 않는다")

    def test_head_points_from_p1_to_p2_and_is_notched(self):
        svg = render_figure_spec(spec(parallel_head="filled"))
        [d] = heads(svg)
        xs = [float(v) for v in re.findall(r"-?[\d.]+", d)][0::2]
        tip, right, notch, left = xs
        self.assertGreater(tip, notch)
        self.assertGreater(notch, right)
        self.assertAlmostEqual(right, left, places=3)

    def test_outline_is_collision_ink(self):
        scene = compile_figure_spec(spec(parallel=2, parallel_head="filled"))
        lines = scene._segment_mark_lines(scene.segments["AB"])
        self.assertEqual(len(lines), 8)
        for (x1, y1), (x2, y2) in lines:
            self.assertLess(abs(y1 - 20), 3.01 + 1e-6)
            self.assertLess(abs(y2 - 20), 3.01 + 1e-6)

    def test_ticks_and_filled_heads_together(self):
        svg = render_figure_spec(spec(ticks=1, parallel=1, parallel_head="filled"))
        self.assertEqual(len(heads(svg)), 1)
        self.assertEqual(len(re.findall(r'<line [^>]*stroke-linecap="round"', svg)), 1)

    def test_open_is_the_old_chevron(self):
        self.assertEqual(render_figure_spec(spec(parallel_head="open")), render_figure_spec(spec()))

    def test_rejects_bad_values(self):
        for bad in ("solid", True, 1):
            with self.assertRaises(REJECTED, msg=repr(bad)):
                render_figure_spec(spec(parallel_head=bad))
        with self.assertRaises(REJECTED):
            render_figure_spec(spec(parallel=0, ticks=1, parallel_head="filled"))

    def test_short_segment_still_refuses_spill(self):
        figure = spec(parallel=2, parallel_head="filled")
        figure["points"]["B"] = [34, 20]
        with self.assertRaises(REJECTED):
            render_figure_spec(figure)


if __name__ == "__main__":
    unittest.main()
