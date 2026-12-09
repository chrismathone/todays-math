"""비커 배열의 그릇·수위·농담·라벨 배치와 입력 검증."""
from __future__ import annotations

import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary, validate_elementary  # noqa: E402


def spec(items, **options):
    return {"version": "elem-1", "kind": "vesselRow", "items": items, **options}


def draw(items, **options):
    return ElementTree.fromstring(sanitize_svg(render_elementary(spec(items, **options))))


def tags(svg, kind):
    return svg.findall(f"{{http://www.w3.org/2000/svg}}{kind}")


def liquids(svg):
    return [path for path in tags(svg, "path") if path.get("data-region", "").startswith("liquid-")]


def surface(path):
    return float(path.get("d").split()[2])


class VesselRowTest(unittest.TestCase):
    def test_water_height_and_shade_are_independent(self):
        svg = draw([
            {"shape": "beaker", "size": [72, 76], "level": 0.50, "shade": "dark"},
            {"shape": "cup", "size": [42, 44], "level": 0.58, "shade": "clear"},
            {"shape": "beaker", "size": [72, 76], "level": 0.75, "shade": "light"},
        ], symbols=["+", "→"])
        marks = liquids(svg)
        self.assertEqual([path.get("fill") for path in marks], ["#c8c8c8", "none", "#f6f6f6"])
        self.assertAlmostEqual(surface(marks[0]) - surface(marks[2]), 19)
        self.assertTrue(any(line.get("y1") == str(surface(marks[1])) for line in tags(svg, "line")))
        self.assertEqual([label.text for label in tags(svg, "text")], ["+", "→"])

    def test_pile_is_ink_and_accepts_its_own_label(self):
        svg = draw([{"shape": "pile", "labels": ["소금"]}])
        self.assertFalse(liquids(svg))
        self.assertTrue(tags(svg, "circle"))
        self.assertEqual([label.text for label in tags(svg, "text")], ["소금"])

    def test_mixed_runs_share_a_baseline_and_rows_follow_measured_ink(self):
        formula = r"$\frac{22}{100}x$"
        svg = draw([
            {"shape": "beaker", "topLabel": "22%", "labels": [["소금", formula], "전체"]},
            {"shape": "beaker", "labels": ["결과", "확인"]},
        ], label_metrics={formula: [2.0, 1.05, 0.8]})
        text = {label.text: label for label in tags(svg, "text")}
        self.assertEqual(text["소금"].get("y"), text[formula].get("y"))
        self.assertEqual(text["결과"].get("y"), text[formula].get("y"))
        self.assertEqual(text["확인"].get("y"), text["전체"].get("y"))
        self.assertGreater(float(text["전체"].get("y")) - float(text[formula].get("y")), 26)
        self.assertEqual(text[formula].get("dominant-baseline"), "alphabetic")
        self.assertLess(float(text["소금"].get("x")), float(text[formula].get("x")))

    def test_dimensions_change_vessel_geometry_and_empty_draws_no_liquid(self):
        svg = draw([{"shape": "beaker", "size": [60, 60]},
                    {"shape": "beaker", "size": [90, 90], "level": 1, "shade": "medium"}])
        self.assertEqual([path.get("fill") for path in liquids(svg)], ["#ddd"])
        outline = [path.get("d").split() for path in tags(svg, "path") if not path.get("data-region")]
        self.assertEqual(len(outline), 2)
        self.assertAlmostEqual(float(outline[0][5]) - float(outline[1][5]), 30)

    def test_invalid_inputs_explain_how_to_correct_them(self):
        cases = [
            (spec([]), r"items.*1.*5"),
            (spec([{"shape": "bottle"}]), r"items\[0\].*beaker.*cup.*pile"),
            (spec([{"shape": "beaker", "size": 1}]), r"size.*\[너비, 높이\]"),
            (spec([{"shape": "beaker", "level": 1.1}]), r"level.*0.*1"),
            (spec([{"shape": "beaker", "level": True}]), r"level.*0.*1"),
            (spec([{"shape": "cup", "shade": "blue"}]), r"shade.*clear.*light.*medium.*dark"),
            (spec([{"shape": "pile", "level": 0.4}]), r"pile.*level"),
            (spec([{"shape": "cup", "labels": [[4]]}]), r"labels\[0\].*문자열"),
            (spec([{"shape": "cup", "labels": [r"소금 $x$"]}]), r"labels\[0\].*별도"),
            (spec([{"shape": "cup"}, {"shape": "cup"}], symbols=[]), r"symbols.*1"),
            (spec([{"shape": "cup"}], label_metrics={"x": [1, 1, float("nan")]}), r"label_metrics"),
        ]
        for invalid, reason in cases:
            with self.subTest(invalid=invalid), self.assertRaisesRegex(ValueError, reason):
                validate_elementary(invalid)

    def test_layout_reports_when_items_do_not_fit(self):
        with self.assertRaisesRegex(ValueError, r"480.*size"):
            render_elementary(spec([{"shape": "beaker", "size": [160, 80]}] * 4))

    def test_tall_symbols_also_fit_above_and_below_their_baseline(self):
        svg = draw([{"shape": "cup", "size": [25, 12]}] * 2,
                   symbols=["x"], label_metrics={"x": [1, 3, 3]})
        y = float(tags(svg, "text")[0].get("y"))
        height = float(svg.get("viewBox").split()[3])
        self.assertGreater(y - 3 * 16.8, 0)
        self.assertLess(y + 3 * 16.8, height)
