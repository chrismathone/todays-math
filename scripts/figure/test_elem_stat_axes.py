"""점그래프와 상자그림의 공통 수직선 및 기존 SVG 회귀 시험."""
from __future__ import annotations

import hashlib
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402


def elem(kind, **fields):
    return {"version": "elem-1", "kind": kind, **fields}


def dot(**over):
    return elem("dotPlot", **{
        "axisMin": 5, "axisMax": 47, "axisStep": 1, "axisLabelStep": 5,
        "rows": [
            {"label": "가 모둠", "values": [9, 11, 12, 13, 15]},
            {"label": "모두 4를 더한 자료", "values": [13, 15, 16, 17, 19]},
            {"label": "모두 3배 한 자료", "values": [27, 33, 36, 39, 45]},
        ],
        **over,
    })


def box(**over):
    return elem("boxPlot", **{
        "values": [13, 18, 24, 33, 44],
        "axisMin": 10, "axisMax": 45, "axisStep": 5,
        **over,
    })


def draw(spec):
    return ElementTree.fromstring(sanitize_svg(render_elementary(spec)))


def tags(svg, name):
    return svg.findall(f"{{http://www.w3.org/2000/svg}}{name}")


def axes(svg):
    return [line for line in tags(svg, "line") if line.get("y1") == line.get("y2")]


def ticks(svg, axis):
    return [line for line in tags(svg, "line")
            if line.get("x1") == line.get("x2") and line.get("y1") == axis.get("y1")]


class LegacySvg(unittest.TestCase):
    def test_existing_svg_bytes(self):
        cases = [
            (elem("numberLine", min=5, max=20, step=5, hops=[[5, 10]], blanks=[15],
                  ranges=[{"from": 5, "to": 12, "fromIn": True, "toIn": False}]),
             "cf40e762f8a9979f4f094db8a7800f0626ceb87b81c6490b47d74d1241af8b4a"),
            (box(), "473451c393dafb272d9a23a02fcd66900cf5abdc327e17ef22e25ede7f127eef"),
            (box(label="갑 모둠", series2={"values": [14, 20, 27, 32, 40], "label": "을 모둠"},
                 xLabel="(회)"),
             "252d72d81e5c38b63241989f2c744fa98cefc5a3209d8b81494e73f83fca1648"),
        ]
        for spec, sha in cases:
            with self.subTest(spec=spec):
                self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), sha)


class DotPlot(unittest.TestCase):
    def test_three_rows_share_ticks_and_scale(self):
        spec = dot()
        svg = draw(spec)
        axis_lines = axes(svg)
        self.assertEqual(len(axis_lines), 3)
        first_ticks = [tick.get("x1") for tick in ticks(svg, axis_lines[0])]
        self.assertEqual(len(first_ticks), 43)
        points = tags(svg, "circle")
        self.assertEqual(len(points), 15)
        self.assertEqual(len({point.get("r") for point in points}), 1)
        labels = tags(svg, "text")
        for index, (row, axis) in enumerate(zip(spec["rows"], axis_lines)):
            self.assertEqual([tick.get("x1") for tick in ticks(svg, axis)], first_ticks)
            expected = [first_ticks[value - 5] for value in row["values"]]
            self.assertCountEqual([p.get("cx") for p in points[index * 5:(index + 1) * 5]], expected)
            self.assertIn(row["label"], [label.text for label in labels])
        self.assertEqual([label.text for label in labels if label.text.isdecimal()],
                         [str(value) for value in range(5, 46, 5)] * 3)

    def test_repeated_values_stack_vertically(self):
        svg = draw(dot(axisMin=0, axisMax=3, axisLabelStep=1,
                       rows=[{"label": "반복", "values": [2, 2, 2]}]))
        points = tags(svg, "circle")
        self.assertEqual(len(points), 3)
        self.assertEqual(len({p.get("cx") for p in points}), 1)
        self.assertEqual(len({p.get("cy") for p in points}), 3)

    def test_invalid_rows_and_axis_steps_name_what_to_fix(self):
        for fields, error in (
            ({"rows": []}, "rows"),
            ({"rows": [{"label": False, "values": [5]}]}, "rows\\[0\\].label"),
            ({"rows": [{"label": "모둠", "values": [True]}]}, "rows\\[0\\].values"),
            ({"rows": [{"label": "모둠", "values": [48]}]}, "축 범위"),
            ({"axisLabelStep": 1.5}, "axisLabelStep"),
        ):
            with self.subTest(fields=fields), self.assertRaisesRegex(ValueError, error):
                render_elementary(dot(**fields))


class BoxPlot(unittest.TestCase):
    def test_single_label_and_sparse_numbers_on_a_wide_axis(self):
        svg = draw(box(label="갑 모둠", axisMax=46, axisStep=1, axisLabelStep=5,
                       xLabel="줄넘기 기록(회)", xLabelPosition="below", maxWidth=480))
        self.assertEqual(svg.get("viewBox").split()[2], "480")
        axis = axes(svg)[-1]
        axis_ticks = ticks(svg, axis)
        self.assertEqual(len(axis_ticks), 37)
        labels = tags(svg, "text")
        numbers = [label for label in labels if label.text.isdecimal()]
        self.assertEqual([label.text for label in numbers], [str(v) for v in range(10, 46, 5)])
        self.assertEqual([label.get("x") for label in numbers],
                         [tick.get("x1") for tick in axis_ticks[::5]])
        self.assertGreater(float(axis_ticks[0].get("y2")), float(axis_ticks[1].get("y2")))
        group = next(label for label in labels if label.text == "갑 모둠")
        self.assertLess(float(group.get("x")), float(axis.get("x1")))
        title = next(label for label in labels if label.text == "줄넘기 기록(회)")
        self.assertGreater(float(title.get("y")), float(numbers[-1].get("y")))
        self.assertAlmostEqual(float(title.get("x")),
                               (float(axis.get("x1")) + float(axis.get("x2"))) / 2, places=2)

    def test_bad_new_options_name_what_to_fix(self):
        for fields, error in (
            ({"maxWidth": 481}, "maxWidth"),
            ({"xLabelPosition": "above"}, "xLabelPosition"),
            ({"axisLabelStep": 6}, "axisLabelStep"),
            ({"axisLabelStep": float("nan")}, "axisLabelStep"),
        ):
            with self.subTest(fields=fields), self.assertRaisesRegex(ValueError, error):
                render_elementary(box(**fields))
