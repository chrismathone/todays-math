"""elem-1 표의 칸 표시 · 머리 · 열 사이 화살표.

    python -m unittest discover -s scripts/figure -p test_elem_table.py -v
"""
from __future__ import annotations

import hashlib
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary, validate_elementary  # noqa: E402


def table(**over):
    return {"version": "elem-1", "kind": "table", "headers": ["A", "B", "C"],
            "rows": [["1", "2", "3"], ["4", "5", "6"]], **over}


def draw(**over):
    return ElementTree.fromstring(sanitize_svg(render_elementary(table(**over))))


def tags(svg, name):
    return svg.findall(f"{{http://www.w3.org/2000/svg}}{name}")


def shades(svg):
    return [rect for rect in tags(svg, "rect") if rect.get("fill") == "#f4f4f2"]


class LegacyOutput(unittest.TestCase):
    def test_svg_bytes_match_before_the_change(self):
        # 2026-12-26 세로줄을 칸 뒤에 긋게 바꾸며 지문을 새로 박았다(원장님 승인 · 실린 표도 같은 차례로 옮겼다).
        cases = [
            (table(headers=["요일", "횟수"], rows=[["월", "3"], ["화", "5"]]),
             "9b5006c7f853f2fbbbec9d66aad235008b112d10bb490484d2c8a652284435a2"),
            (table(headers=["줄기", "잎"], rows=[["1", "2 5 7"], ["2", "0 1 3 6 8"]],
                   align=["center", "left"]),
             "76ef54e637015d64739e67f0f96e874dc880058b6df03c06bedc67d7c73fa134"),
            (table(headers=list("1234567"), rows=[list(range(1, 8))]),
             "7d2ad015b771b1cb919d99bae86ba493f4c1147bb3bd896503675dc1bbff8e72"),
        ]
        for spec, expected in cases:
            with self.subTest(spec=spec):
                self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), expected)


class Marks(unittest.TestCase):
    def test_column_arrows_have_sides_and_separate_levels_for_two_spans(self):
        svg = draw(headers=None, rows=[["x", "1", "2", "3"], ["y", "4", "8", "12"]],
                   columnArrows=[
                       {"from": 1, "to": 2, "side": "above", "label": "2배"},
                       {"from": 1, "to": 3, "side": "above", "label": "3배"},
                       {"from": 1, "to": 2, "side": "below", "label": "2배"},
                       {"from": 1, "to": 3, "side": "below", "label": "3배"},
                   ], rowEndLabels=["", "y=4x"])
        arrows = [line for line in tags(svg, "line") if line.get("y1") == line.get("y2")]
        upper_near, upper_far, lower_near, lower_far = [float(a.get("y1")) for a in arrows]
        grid_top = float(tags(svg, "rect")[0].get("y"))
        self.assertLess(upper_far, upper_near)
        self.assertLess(upper_near, grid_top)
        self.assertGreater(lower_near, grid_top + 48)
        self.assertGreater(lower_far, lower_near)
        relation = next(t for t in tags(svg, "text") if t.text == "y=4x")
        self.assertEqual(float(relation.get("y")), grid_top + 36)

    def test_hatch_and_muting_are_independent_and_include_headers(self):
        svg = draw(shadeColumns=[0], hatchColumns=[1], mutedColumns=[2])
        self.assertEqual([t.text for t in tags(svg, "text")
                          if t.get("data-figure-tone") == "muted"], ["C", "3", "6"])
        paths = [p for p in tags(svg, "path") if p.get("data-figure-tone") == "hatch"]
        self.assertEqual(len(paths), 3)
        for y, path in zip([8, 32, 56], paths):
            points = [float(v) for v in path.get("d").replace("M", " ").replace("L", " ").split()]
            self.assertTrue(all(64 <= x <= 120 for x in points[::2]))
            self.assertTrue(all(y <= py <= y + 24 for py in points[1::2]))
        self.assertEqual(len(shades(svg)), 3)

    def test_new_column_marks_validate_indices(self):
        for key in ("hatchColumns", "mutedColumns"):
            for invalid in (1, [-1], [3], [True], [1.0]):
                with self.subTest(key=key, invalid=invalid), self.assertRaisesRegex(ValueError, key):
                    validate_elementary(table(**{key: invalid}))

    def test_only_selected_cells_are_shaded_and_grid_is_visible(self):
        svg = draw(headerFill=False, shadeCells=[[0, 2], [1, 0], [2, 0], [1, 0]])
        colored = shades(svg)
        self.assertEqual(
            [(float(rect.get("x")), float(rect.get("y")), float(rect.get("width")),
              float(rect.get("height"))) for rect in colored],
            [(120, 8, 56, 24), (8, 32, 56, 24), (8, 56, 56, 24)],
        )
        self.assertFalse(any(rect.get("fill") == "#d7e0e8" for rect in tags(svg, "rect")))
        dividers = tags(svg, "line")
        self.assertEqual(len(dividers), 2)
        self.assertTrue(all(line.get("y2") == "80" for line in dividers))
        self.assertGreater(list(svg).index(dividers[0]), list(svg).index(colored[-1]))

    def test_filled_header_does_not_hide_the_column_dividers(self):
        svg = draw()
        last_cell = max(i for i, tag in enumerate(svg) if tag.tag.endswith("rect"))
        dividers = [i for i, tag in enumerate(svg) if tag.tag.endswith("line")]
        self.assertEqual(len(dividers), 2)
        self.assertGreater(min(dividers), last_cell)

    def test_whole_columns_include_the_header_and_combine_with_cell_shading(self):
        svg = draw(headerFill=False, shadeColumns=[2, 0, 2], shadeCells=[[1, 0], [1, 1]])
        self.assertEqual([(rect.get("x"), rect.get("y")) for rect in shades(svg)],
                         [("8", "8"), ("120", "8"), ("8", "32"), ("64", "32"),
                          ("120", "32"), ("8", "56"), ("120", "56")])

    def test_ring_encloses_only_the_selected_centered_or_left_aligned_label(self):
        svg = draw(circleCells=[[1, 1], [2, 2]], align=["center", "center", "left"])
        rings = [rect for rect in tags(svg, "rect") if float(rect.get("rx")) > 0]
        self.assertEqual(len(rings), 2)
        self.assertTrue(all(rect.get("fill") == "none" and rect.get("stroke") == "#111111" for rect in rings))
        for ring, value in zip(rings, ["2", "6"]):
            label = next(text for text in tags(svg, "text") if text.text == value)
            x, y = float(ring.get("x")), float(ring.get("y"))
            self.assertLess(x, float(label.get("x")))
            self.assertLess(float(label.get("x")), x + float(ring.get("width")))
            self.assertEqual(y + float(ring.get("height")) / 2, float(label.get("y")))
            self.assertGreater(list(svg).index(label), list(svg).index(ring))

    def test_headerless_table_preserves_row_heads_and_result_outside_grid(self):
        svg = draw(headers=None, rows=[["44", "2²", "", "11"], ["66", "2", "3", "11"],
                                      ["최대공약수", "2", "", "11"]], headerColumn=True,
                   shadeCells=[[0, 1], [1, 1], [2, 1]], rowEndLabels=["", "", "= 22"])
        labels = {text.text: text for text in tags(svg, "text")}
        self.assertEqual(labels["44"].get("y"), "20")
        self.assertEqual(labels["44"].get("font-weight"), "700")
        self.assertEqual(labels["2²"].get("font-weight"), "600")
        self.assertEqual(labels["= 22"].get("y"), labels["최대공약수"].get("y"))
        outline = tags(svg, "rect")[0]
        self.assertGreater(float(labels["= 22"].get("x")),
                           float(outline.get("x")) + float(outline.get("width")))
        self.assertLessEqual(float(svg.get("viewBox").split()[2]), 240)
        self.assertEqual([rect.get("y") for rect in shades(svg)], ["8", "32", "56"])

    def test_column_title_sits_over_the_value_columns(self):
        svg = draw(columnTitle="2²의 약수", headerColumn=True, shadeCells=[[1, 1]])
        labels = {text.text: text for text in tags(svg, "text")}
        self.assertLess(float(labels["2²의 약수"].get("y")), float(labels["B"].get("y")))
        self.assertEqual(float(labels["2²의 약수"].get("x")),
                         (float(labels["B"].get("x")) + float(labels["C"].get("x"))) / 2)
        self.assertEqual(shades(svg)[0].get("y"), "56")

    def test_square_root_table_fits_and_shades_two_decimal_values(self):
        svg = draw(headers=["수", "0", "1", "2", "3"], headerFill=False, headerColumn=True,
                   rows=[["12", "3.464", "3.479", "3.493", "3.507"],
                         ["13", "3.606", "3.619", "3.633", "3.647"],
                         ["14", "3.742", "3.755", "3.768", "3.782"]],
                   shadeCells=[[2, 1], [2, 3]])
        self.assertEqual(len(shades(svg)), 2)
        self.assertLessEqual(float(svg.get("viewBox").split()[2]), 240)
        labels = {text.text: text for text in tags(svg, "text")}
        for rect, value in zip(shades(svg), ["3.606", "3.633"]):
            self.assertAlmostEqual(float(rect.get("x")) + float(rect.get("width")) / 2,
                                   float(labels[value].get("x")), places=1)
            self.assertEqual(float(rect.get("y")) + 12, float(labels[value].get("y")))

    def test_arrows_keep_equal_value_columns_and_individual_dash_styles(self):
        svg = draw(headers=["곱하는 수", "3", "2", "1", "0", "-1", "-2"],
                   rows=[["(-5)×(곱하는 수)", "-15", "-10", "-5", "0", "?", "?"]],
                   maxWidth=364, headerFill=False, headerColumn=True, equalDataColumns=True,
                   shadeCells=[[0, 5], [0, 6], [1, 5], [1, 6]],
                   columnArrows=[{"from": i, "to": i + 1, "label": "+5", "dashed": i >= 4}
                                 for i in range(1, 6)])
        w, h = map(float, svg.get("viewBox").split()[2:])
        self.assertGreater(w, 240)
        self.assertLessEqual(w, 364)
        dividers = [float(line.get("x1")) for line in tags(svg, "line") if line.get("y1") == "8"]
        for left, right in zip(dividers, dividers[1:]):
            self.assertAlmostEqual(right - left, dividers[1] - dividers[0], places=1)
        arrows = [line for line in tags(svg, "line") if float(line.get("y1")) > 56]
        self.assertEqual(["stroke-dasharray" in line.attrib for line in arrows],
                         [False, False, False, True, True])
        self.assertEqual(len(tags(svg, "polygon")), 5)
        labels = [t for t in tags(svg, "text") if t.text == "+5"]
        self.assertEqual(len(labels), 5)
        self.assertTrue(all(56 < float(label.get("y")) < h for label in labels))


class TextbookTable(unittest.TestCase):
    """고등 교과서 표(표준정규분포표 · 확률분포표) — 2026-12-23."""

    def test_normal_weight_applies_to_header_first_column_and_body(self):
        svg = draw(textWeight="normal", headerColumn=True)
        self.assertEqual({t.get("font-weight") for t in tags(svg, "text")}, {"400"})
        self.assertIn("700", {t.get("font-weight") for t in tags(draw(headerColumn=True), "text")})

    def test_open_borders_drop_only_the_outer_side_edges(self):
        def verticals(svg):
            return sorted({float(l.get("x1")) for l in tags(svg, "line") if l.get("x1") == l.get("x2")})

        def horizontals(svg):
            return len({l.get("y1") for l in tags(svg, "line") if l.get("y1") == l.get("y2")})

        full = draw(rowRules=[{"before": 1, "style": "single"}])
        opened = draw(borders="open")
        self.assertEqual(verticals(opened), verticals(full)[1:-1])
        self.assertEqual(len(verticals(opened)), 2)
        self.assertEqual(horizontals(opened), 4)

    def test_two_line_cells_share_one_center(self):
        cell = [{"at": [0, 2], "lines": ["상금", "(만 원)"]}]
        svg = draw(textWeight="normal", cellLines=cell)
        lines = [t for t in tags(svg, "text") if t.text in ("상금", "(만 원)")]
        self.assertEqual([t.get("text-anchor") for t in lines], ["middle", "middle"])
        self.assertEqual(len({t.get("x") for t in lines}), 1)
        old = [t for t in tags(draw(cellLines=cell), "text") if t.text in ("상금", "(만 원)")]
        self.assertEqual({t.get("text-anchor") for t in old}, {"start"})

    def test_default_bytes_do_not_change(self):
        self.assertEqual(render_elementary(table()), render_elementary(table(textWeight="bold", borders="grid")))


class Validation(unittest.TestCase):
    def test_invalid_marks_are_rejected_by_the_validator_with_a_correction(self):
        cases = [({"shadeCells": "1,2"}, r"shadeCells.*배열"),
                 ({"shadeCells": [[1]]}, r"shadeCells\[0\].*\[행, 열\]"),
                 ({"shadeCells": [[-1, 0]]}, r"shadeCells\[0\].*행 0~2"),
                 ({"shadeColumns": 1}, r"shadeColumns.*배열"),
                 ({"shadeColumns": [3]}, r"shadeColumns\[0\].*열 0~2"),
                 ({"shadeColumns": [False]}, r"shadeColumns\[0\].*정수"),
                 ({"circleCells": [[1, 3]]}, r"circleCells\[0\].*열 0~2"),
                 ({"circleCells": [[True, 1]]}, r"circleCells\[0\].*정수"),
                 ({"circleCells": [[1.0, 1]]}, r"circleCells\[0\].*정수"),
                 ({"headers": None, "shadeCells": [[2, 0]]}, r"shadeCells\[0\].*행 0~1"),
                 ({"headerFill": "false"}, r"headerFill.*true.*false"),
                 ({"headerColumn": 1}, r"headerColumn.*true.*false"),
                 ({"textWeight": "light"}, r"textWeight.*bold.*normal"),
                 ({"borders": "none"}, r"borders.*open"),
                 ({"rowEndLabels": ["= 22"]}, r"rowEndLabels.*행 수"),
                 ({"maxWidth": 600}, r"maxWidth.*240.*480"),
                 ({"columnArrows": [{"from": 2, "to": 0, "label": "+5"}]}, r"columnArrows\[0\].*오른쪽"),
                 ({"columnArrows": [{"from": 2, "to": 3, "label": "+5"}]}, r"columnArrows\[0\].*열 0~2"),
                 ({"columnArrows": [{"from": 0, "to": 1, "label": "+5", "dashed": 1}]},
                  r"columnArrows\[0\]\.dashed.*true.*false")]
        for over, message in cases:
            with self.subTest(over=over), self.assertRaisesRegex(ValueError, message):
                validate_elementary(table(**over))
