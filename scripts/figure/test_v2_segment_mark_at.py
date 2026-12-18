"""v2 선분 `mark_at` — 같음 · 평행 표지가 앉는 자리(p1→p2 의 비, 0~1)(2026-12-18 스캔 다시 그리기).

종전 표지는 선분 위에 얹힌 점을 피해 «가장 넓은 빈 구간의 한복판»에 앉는다. 원본이 그 점을 아랑곳하지
않고 선분 한가운데에 적은 그림(J20503-A42 · A47 — 외심 O 가 AD 위)은 점을 1.2 비켜 우회했다.
`mark_at` 을 주면 그 자리 그대로다. 주지 않으면 출력은 종전 그대로다.
"""

import math
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, compile_figure_spec, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)


def spec(**segment):
    seg = {"points": ["A", "D"], "ticks": 2}
    seg.update(segment)
    return {
        "version": 2,
        # O 는 AD 위 t ≈ 0.58 — 종전 표지는 빈 구간 A–O 의 한복판(t ≈ 0.29)으로 간다.
        "points": {"A": [62, 21], "D": [106, 168.5], "O": [87.5, 106.36], "B": [20, 168.5]},
        "segments": {"AD": seg, "BO": ["B", "O"], "BD": ["B", "D"]},
    }


def mark_t(figure, name="AD"):
    scene = compile_figure_spec(figure)
    seg = scene.segments[name]
    a, b = scene.points[seg.p1], scene.points[seg.p2]
    length = math.hypot(b.x - a.x, b.y - a.y)
    lines = scene._segment_mark_lines(seg)
    cx = sum(x for line in lines for x, _ in line) / (2 * len(lines))
    cy = sum(y for line in lines for _, y in line) / (2 * len(lines))
    return ((cx - a.x) * (b.x - a.x) + (cy - a.y) * (b.y - a.y)) / length ** 2


class SegmentMarkAtTest(unittest.TestCase):
    def test_default_dodges_the_point_on_the_segment(self):
        self.assertLess(mark_t(spec()), 0.35)

    def test_mark_at_puts_ticks_where_asked(self):
        self.assertAlmostEqual(mark_t(spec(mark_at=0.5)), 0.5, places=6)
        self.assertAlmostEqual(mark_t(spec(mark_at=0.25)), 0.25, places=6)

    def test_mark_at_moves_parallel_chevrons_too(self):
        figure = spec(ticks=0, parallel=1, mark_at=0.7)
        self.assertAlmostEqual(mark_t(figure), 0.7, delta=0.02)
        render_figure_spec(figure)

    def test_mark_at_renders(self):
        a = render_figure_spec(spec())
        b = render_figure_spec(spec(mark_at=0.5))
        self.assertNotEqual(a, b)

    def test_marks_still_may_not_spill_past_an_end(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(spec(ticks=3, mark_at=0.01))

    def test_rejects_bad_values(self):
        for bad in (0, 1, 1.5, -0.2, "mid", True, float("nan")):
            with self.assertRaises(REJECTED, msg=repr(bad)):
                render_figure_spec(spec(mark_at=bad))
        with self.assertRaises(REJECTED):
            render_figure_spec(spec(ticks=0, mark_at=0.5))


if __name__ == "__main__":
    unittest.main()
