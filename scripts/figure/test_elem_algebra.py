"""중1 문자와 식 그림의 관계와 기존 출력 호환성."""
from __future__ import annotations

import hashlib
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary, validate_elementary  # noqa: E402


def elem(kind, **fields):
    return {"version": "elem-1", "kind": kind, **fields}


def draw(kind, **fields):
    return ElementTree.fromstring(sanitize_svg(render_elementary(elem(kind, **fields))))


def tags(svg, name):
    return svg.findall(f"{{http://www.w3.org/2000/svg}}{name}")


def values(element, *attrs):
    return tuple(float(element.attrib[attr]) for attr in attrs)


class LegacyOutput(unittest.TestCase):
    def test_tape_and_unadorned_clocks_keep_their_bytes(self):
        cases = [
            (elem("clocks", items=[{"hour": 5, "minute": 40}]),
             "307139e5260b8bcb1429235b45dc570877c99503132e65add2fba7280d99547b"),
            (elem("clocks", items=[{"hour": 8, "minute": 20, "second": 10}, {"hour": 12, "minute": 0}]),
             "7b15f03589176335387aed956b7b9d8042144da4fed15b470909995eafbea000"),
            (elem("tape", length=24, label="24 cm", segments=3, unit="8 cm"),
             "41c400b726aca48384027421a544004e61811274e56d2a026624917231488524"),
        ]
        for spec, expected in cases:
            with self.subTest(spec=spec):
                self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), expected)


class Balance(unittest.TestCase):
    def test_equal_pans_support_seven_equal_weights_and_one_box(self):
        weight = {"shape": "weight", "label": "100 g"}
        svg = draw("balance", left=[{"shape": "box", "label": "x g"}, weight, weight], right=[weight] * 5)
        plates = [p for p in tags(svg, "rect") if p.get("height") == "5"]
        self.assertEqual(len(plates), 2)
        self.assertEqual(values(plates[0], "y", "width"), values(plates[1], "y", "width"))
        weights = [p for p in tags(svg, "path") if p.get("data-region", "").startswith("weight-")]
        self.assertEqual(len(weights), 7)
        points = [p.get("d").split() for p in weights]
        # Same start height, bottom height and trapezoid width on both pans.
        self.assertTrue(all(row[2] == points[0][2] and row[5] == points[0][5] for row in points))
        self.assertTrue(all(abs(float(row[7]) - float(row[4]) - (float(points[0][7]) - float(points[0][4]))) < 0.03
                            for row in points))
        self.assertEqual([text.text for text in tags(svg, "text")].count("100 g"), 7)
        self.assertEqual([text.text for text in tags(svg, "text")].count("x g"), 1)
        self.assertTrue(any(float(l.get("y1")) == float(l.get("y2")) > values(plates[0], "y")[0]
                            for l in tags(svg, "line")))

    def test_bad_objects_point_to_the_pan_and_shape(self):
        with self.assertRaisesRegex(ValueError, r"right\[0\].*box.*weight"):
            validate_elementary(elem("balance", left=[], right=[{"shape": "circle"}]))


class RowArrows(unittest.TestCase):
    def test_outside_arrow_matches_body_row_centers_and_keeps_selected_cells(self):
        svg = draw("table", headers=["", "십의 자리", "일의 자리"],
                   rows=[["처음 수", "2", "x"], ["바꾼 수", "x", "2"]], headerFill=False,
                   headerColumn=True, equalDataColumns=True, shadeCells=[[1, 1], [2, 1]], shadeTone="light",
                   rowArrows=[{"from": 1, "to": 2, "label": "자리를 바꾼다"}], maxWidth=340)
        label = next(t for t in tags(svg, "text") if t.text == "자리를 바꾼다")
        tip = tags(svg, "polygon")[0].get("points").split()[-1]
        x, y = map(float, tip.split(","))
        outline = next(p for p in tags(svg, "rect") if p.get("stroke") == "#111111")
        self.assertGreater(x, sum(values(outline, "x", "width")))
        self.assertEqual(y, 68)
        self.assertEqual(float(label.get("y")), 56)
        self.assertEqual(len([p for p in tags(svg, "rect") if p.get("fill") == "#f6f6f6"]), 2)

    def test_bad_row_arrows_explain_the_rendered_row_range(self):
        base = {"headers": ["A"], "rows": [["1"], ["2"]]}
        for arrow, pattern in [({"from": 1, "to": 3, "label": "→"}, r"rowArrows\[0\].*행 0~2"),
                               ({"from": 1, "to": 1, "label": "→"}, r"rowArrows\[0\].*다른 행")]:
            with self.subTest(arrow=arrow), self.assertRaisesRegex(ValueError, pattern):
                validate_elementary(elem("table", **base, rowArrows=[arrow]))


def shortage(**changes):
    return {
        "rows": [{"label": "3자루씩", "cells": [{"length": 48, "label": "3x"}, {"length": 23, "label": "23자루 남음"}]},
                 {"label": "5자루씩", "cells": [{"length": 71}, {"length": 9, "dashed": True, "label": ["9자루", "모자람"]}],
                  "shades": [{"from": 48, "to": 80, "shade": "light"}]}],
        "guides": [{"at": 48, "fromRow": 0, "toRow": 1}, {"at": 71, "fromRow": 0, "toRow": 1}],
        "braces": [{"row": 0, "side": "above", "from": 0, "to": 71, "label": "연필 전체"},
                   {"row": 1, "side": "below", "from": 0, "to": 80, "label": "5x"}],
        **changes,
    }


class TapeRows(unittest.TestCase):
    def test_shared_scale_partial_fill_and_guides_follow_divisions(self):
        svg = draw("tapeRows", **shortage())
        borders = [r for r in tags(svg, "rect") if r.get("stroke") == "#111111"]
        self.assertEqual(len(borders), 4)
        x, y0, w0, height = values(borders[0], "x", "y", "width", "height")
        _, y1, w1 = values(borders[2], "x", "y", "width")
        self.assertEqual(values(borders[2], "x")[0], x)
        self.assertAlmostEqual(w0 / 48, w1 / 71, places=3)
        y1_right = sum(values(borders[2], "x", "width"))
        self.assertAlmostEqual(y1_right, values(borders[3], "x")[0], places=1)
        self.assertIsNotNone(borders[3].get("stroke-dasharray"))
        shade = next(r for r in tags(svg, "rect") if r.get("fill") == "#f6f6f6")
        self.assertAlmostEqual(values(shade, "x")[0], x + w0, places=1)
        self.assertAlmostEqual(values(shade, "width")[0] / w0, 32 / 48, places=3)
        guides = tags(svg, "line")
        self.assertEqual(len(guides), 2)
        for i, gx in enumerate((x + w0, y1_right)):
            self.assertAlmostEqual(values(guides[i], "x1")[0], gx, places=1)
            self.assertEqual(values(guides[i], "y1", "y2"), (y0 + height, y1))
        self.assertEqual(len(tags(svg, "path")), 2)
        labels = {t.text: t for t in tags(svg, "text")}
        self.assertLess(values(labels["연필 전체"], "y")[0], y0)
        self.assertGreater(values(labels["5x"], "y")[0], y1 + height)
        self.assertLess(values(labels["3자루씩"], "x")[0], x)
        self.assertLess(values(labels["9자루"], "y")[0], values(labels["모자람"], "y")[0])

    def test_rejects_locations_outside_the_scale_and_duplicate_braces(self):
        cases = [
            (shortage(guides=[{"at": 75, "fromRow": 0, "toRow": 1}]), r"guides\[0\].*띠.*범위"),
            (shortage(braces=[{"row": 0, "side": "above", "from": 32, "to": 72, "label": "A"}]),
             r"braces\[0\].*0.*71"),
            (shortage(braces=[shortage()["braces"][0]] * 2), r"braces\[1\].*한 개"),
        ]
        for options, pattern in cases:
            with self.subTest(options=options), self.assertRaisesRegex(ValueError, pattern):
                validate_elementary(elem("tapeRows", **options))


class TableStack(unittest.TestCase):
    def test_tables_keep_their_titles_columns_and_centered_positions(self):
        svg = draw("tableStack", tables=[
            {"headers": None, "rows": [["x", "1", "2"], ["y", "3", "2"]],
             "columnTitle": "x+y=4", "shadeColumns": [1]},
            {"headers": None, "rows": [["y", "1"], ["x", "3"]],
             "columnTitle": "2x+y=7", "shadeColumns": [1], "hatchColumns": [0]},
        ])
        labels = {t.text: values(t, "x", "y") for t in tags(svg, "text")}
        top_x, top_y = labels["x+y=4"]
        bottom_x, bottom_y = labels["2x+y=7"]
        self.assertEqual(top_x, bottom_x)
        self.assertGreater(bottom_y - top_y, 72)
        self.assertEqual(len([r for r in tags(svg, "rect") if r.get("fill") == "#f4f4f2"]), 4)
        self.assertEqual(len(tags(svg, "path")), 2)

    def test_each_nested_table_uses_the_table_validator(self):
        top = {"headers": None, "rows": [["x"]]}
        for bottom, error in [({**top, "unknown": 1}, "unknown"),
                              ({**top, "mutedColumns": [1]}, "mutedColumns")]:
            with self.subTest(bottom=bottom), self.assertRaisesRegex(ValueError, rf"tables\[1\].*{error}"):
                validate_elementary(elem("tableStack", tables=[top, bottom]))


class SegmentLine(unittest.TestCase):
    def test_one_segment_with_proportional_tick_endpoints_labels_and_brace(self):
        svg = draw("segmentLine", startLabel="집", endLabel="도서관", braceLabel="7 km", segments=[
            {"length": 0.45, "above": "x km", "below": [["시속", "4 km", "걷기"]]},
            {"length": 0.55, "above": "y km", "below": "달리기"},
        ])
        self.assertEqual(len(tags(svg, "rect")), 0)
        axis, start, division, end = tags(svg, "line")
        x0, x1, y = values(axis, "x1", "x2", "y1")
        self.assertEqual([values(t, "x1")[0] for t in (start, end)], [x0, x1])
        self.assertAlmostEqual((values(division, "x1")[0] - x0) / (x1 - x0), 0.45, places=3)
        labels = {t.text: values(t, "x", "y") for t in tags(svg, "text")}
        self.assertLess(labels["x km"][1], y)
        self.assertGreater(labels["4 km"][1], y)
        self.assertEqual(labels["x km"][1], labels["y km"][1])
        self.assertEqual(labels["4 km"][1], labels["달리기"][1])
        self.assertLess(labels["집"][0], x0)
        self.assertGreater(labels["도서관"][0], x1)
        brace = tags(svg, "path")[0].get("d").split()
        self.assertEqual([float(brace[1]), float(brace[-2])], [x0, x1])
        self.assertGreater(labels["7 km"][1], labels["달리기"][1])
        self.assertNotIn("0.45", labels)

    def test_rejects_nonpositive_parts_and_disallows_unknown_keys(self):
        for part, error in [({"length": 0}, "length"), ({"length": True}, "length"),
                            ({"length": 1, "tick": False}, "tick")]:
            with self.subTest(part=part), self.assertRaisesRegex(ValueError, rf"segments\[0\].*{error}"):
                validate_elementary(elem("segmentLine", segments=[part]))


class ClockAnnotations(unittest.TestCase):
    def test_ticks_exact_angles_and_small_sector(self):
        svg = draw("clocks", items=[{"hour": 5, "minute": 40, "minuteTicks": True,
                                    "arcs": [{"hand": "minute", "radius": 0.55, "label": "분침"},
                                             {"hand": "hour", "radius": 0.32, "label": "시침"}],
                                    "shadeBetweenHands": "light"}])
        self.assertEqual(len([line for line in tags(svg, "line") if line.get("stroke-linecap") != "round"]), 60)
        self.assertEqual({text.text for text in tags(svg, "text")}, {*map(str, range(1, 13)), "분침", "시침"})
        paths = tags(svg, "path")
        wedge = next(p for p in paths if p.get("fill") == "#f6f6f6").get("d").split()
        self.assertEqual(wedge[-1], "Z")
        self.assertEqual(wedge[wedge.index("A") + 3:wedge.index("A") + 5], ["0", "0"])
        arcs = [p.get("d").split() for p in paths if p.get("fill") == "none"]
        self.assertEqual([p[7:9] for p in arcs], [["1", "1"], ["0", "1"]])
        cx, cy = values(tags(svg, "circle")[0], "cx", "cy")
        self.assertLess(float(arcs[0][-2]), cx)  # 240°
        self.assertGreater(float(arcs[1][-2]), cx)  # 170°
        self.assertTrue(all(float(p[2]) < cy < float(p[-1]) for p in arcs))

    def test_clock_options_require_valid_hand_and_radius(self):
        for extra, expected in [({"minuteTicks": 1}, r"minuteTicks.*true.*false"),
                                ({"arcs": [{"hand": "second", "radius": .3, "label": "초침"}]}, r"hand.*hour.*minute"),
                                ({"arcs": [{"hand": "minute", "radius": 2, "label": "분침"}]}, r"radius.*0.*1")]:
            with self.subTest(extra=extra), self.assertRaisesRegex(ValueError, expected):
                validate_elementary(elem("clocks", items=[{"hour": 5, "minute": 40, **extra}]))
