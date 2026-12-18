"""v2 작도 호 · 원의 가는 회색 — arcs `stroke_width`(0.6~5) · arcs/circles `tone: "gray"`
(2026-12-19 스캔 다시 그리기 J10506-A38 · A56 … 의 컴퍼스 자국).

종전 호는 늘 `style.segment_width`(1.9) 검은 선이라 도형 선과 같았다. 주지 않으면 출력은 종전 그대로다.
"""

import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)


def spec(arc=None, circle=None):
    return {
        "version": 2,
        "points": {"A": [20, 60], "B": [120, 60],
                   "b0": {"type": "on_circle", "circle": "cA", "angle": 20},
                   "b1": {"type": "on_circle", "circle": "cA", "angle": 340}},
        "segments": {"AB": ["A", "B"]},
        "circles": {"cA": {"center": "A", "radius": 100, "draw": False},
                    "cB": dict({"center": "B", "radius": 30}, **(circle or {}))},
        "arcs": {"aB": dict({"circle": "cA", "from": "b1", "to": "b0"}, **(arc or {}))},
    }


def arc_attrs(svg):
    return re.findall(r'<path d="M [^"]* A [^"]*" fill="none" stroke="([^"]+)" stroke-width="([\d.]+)"', svg)


def circle_attrs(svg):
    return re.findall(r'<circle [^>]*fill="none" stroke="([^"]+)" stroke-width="([\d.]+)"', svg)


class ArcToneTest(unittest.TestCase):
    def test_thin_gray_arc_and_circle(self):
        svg = render_figure_spec(spec({"stroke_width": 0.8, "tone": "gray"},
                                      {"stroke_width": 0.8, "tone": "gray"}))
        self.assertEqual(arc_attrs(svg), [("#777777", "0.8")])
        self.assertEqual(circle_attrs(svg), [("#777777", "0.8")])

    def test_default_keeps_black_style_width(self):
        svg = render_figure_spec(spec())
        (stroke, width), = arc_attrs(svg)
        self.assertNotEqual(stroke, "#777777")
        self.assertEqual(width, "1.9")
        self.assertNotEqual(circle_attrs(svg)[0][0], "#777777")

    def test_width_alone_keeps_ink(self):
        svg = render_figure_spec(spec({"stroke_width": 0.8}))
        self.assertEqual(arc_attrs(svg)[0][1], "0.8")
        self.assertEqual(arc_attrs(svg)[0][0], arc_attrs(render_figure_spec(spec()))[0][0])

    def test_rejects_bad_values(self):
        for bad in ({"tone": "grey"}, {"tone": "#999999"}, {"tone": 1},
                    {"stroke_width": 0.2}, {"stroke_width": 9}):
            with self.assertRaises(REJECTED, msg=repr(bad)):
                render_figure_spec(spec(bad))
        with self.assertRaises(REJECTED):
            render_figure_spec(spec(circle={"tone": "gray", "draw": False}))


if __name__ == "__main__":
    unittest.main()
