"""v2 원 `stroke_width`(0.6~5) — ○ 같음 표지처럼 가는 원(2026-12-19 스캔 다시 그리기 J20507-A61 f3).

종전 원은 늘 `style.circle_width`(1.9)라 변 위 ○ 표지가 도형 선만큼 굵었다. 주지 않으면 출력은 종전 그대로다.
"""

import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)


def spec(**circle):
    c = {"center": "O", "radius": 3.5}
    c.update(circle)
    return {
        "version": 2,
        "points": {"A": [20, 20], "B": [180, 20], "O": [100, 20]},
        "segments": {"AB": ["A", "B"]},
        "circles": {"o": c},
    }


def widths(svg):
    return re.findall(r'<circle [^>]*fill="none"[^>]*stroke-width="([\d.]+)"', svg)


class CircleStrokeWidthTest(unittest.TestCase):
    def test_thin_circle(self):
        self.assertEqual(widths(render_figure_spec(spec(stroke_width=0.8))), ["0.8"])

    def test_default_keeps_style_width(self):
        self.assertEqual(widths(render_figure_spec(spec())), ["1.9"])

    def test_rejects_bad_values(self):
        for bad in (0.2, 9, "thin", True):
            with self.assertRaises(REJECTED, msg=repr(bad)):
                render_figure_spec(spec(stroke_width=bad))
        with self.assertRaises(REJECTED):
            render_figure_spec(spec(stroke_width=0.8, draw=False))


if __name__ == "__main__":
    unittest.main()
