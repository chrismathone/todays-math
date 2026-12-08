"""Textbook panels, header cells and probability bags."""
from itertools import combinations
from math import hypot
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402
from graph_scene import render_graph  # noqa: E402

SVG = "{http://www.w3.org/2000/svg}"


def draw(kind, **fields):
    return ElementTree.fromstring(sanitize_svg(render_elementary({"version": "elem-1", "kind": kind, **fields})))


def graph(**fields):
    return {"version": "graph-1", "xRange": [-3, 5], "yRange": [-4, 4], **fields}


class GraphComposition(unittest.TestCase):
    def test_muted_labels_and_grid_are_distinct_from_plot_ink(self):
        spec = graph(grid={"xStep": 1, "yStep": 2},
                     labels=[{"at": [-2, 2], "text": "제2사분면", "muted": True}],
                     segments=[{"from": [1, 2], "to": [1, 0], "arrow": True, "dashed": True}],
                     polygons=[{"points": [[1, 2], [1, 0], [2, 0]], "fill": "#eeeeee"}])
        root = ElementTree.fromstring(sanitize_svg(render_graph(spec)))
        grid = [tag for tag in root if tag.get("stroke") == "#c8d7e4"]
        self.assertEqual(len(grid), 12)
        self.assertEqual(grid, list(root)[:12])
        self.assertTrue(all(float(tag.get("stroke-opacity")) < 1 for tag in grid))
        self.assertTrue(any(tag.get("stroke-dasharray") == "6 4" for tag in root))
        self.assertTrue(any(tag.get("fill") == "#eeeeee" for tag in root))
        label = next(tag for tag in root if tag.text == "제2사분면")
        self.assertEqual(label.get("data-figure-tone"), "muted")

    def test_three_panels_keep_their_own_ranges_axes_and_titles(self):
        root = draw("graphRow", panels=[
            {"title": "(가)", "graph": graph(points=[{"at": [1, 0]}])},
            {"title": "(나)", "graph": graph(xRange=[0, 4], axes=False, points=[{"at": [1, 0]}])},
            {"title": "(다)", "graph": graph(points=[{"at": [1, 0]}])},
        ])
        self.assertEqual(float(root.get("viewBox").split()[2]), 480)
        self.assertEqual([item.text for item in root.findall(f"{SVG}text")], ["(가)", "(나)", "(다)"])
        panels = root.findall(f"{SVG}g")
        self.assertEqual(len(panels), 3)
        self.assertEqual(len({panel.get("transform") for panel in panels}), 3)
        self.assertEqual([len(panel.findall(f"{SVG}line")) for panel in panels], [2, 0, 2])
        xs = [float(panel.find(f"{SVG}circle").get("cx")) for panel in panels]
        self.assertEqual(xs[0], xs[2])
        self.assertLess(xs[1], xs[0])
        self.assertFalse(root.findall(f".//{SVG}svg"))

    def test_rejects_individual_canvas_dimensions_in_an_equal_panel_row(self):
        with self.assertRaisesRegex(ValueError, r"panels\[1\]\.graph.*width"):
            draw("graphRow", panels=[
                {"title": "(가)", "graph": graph()},
                {"title": "(나)", "graph": graph(width=340)},
            ])


class TableComposition(unittest.TestCase):
    def test_stacked_titles_are_independently_anchored_at_grid_left(self):
        root = draw("tableStack", tables=[
            {"headers": None, "rows": [[1, 2, 3]], "columnTitle": "(가)", "columnTitleAlign": "left"},
            {"headers": None, "rows": [[4, 5]], "columnTitle": "(나)", "columnTitleAlign": "left"},
        ])
        titles = [t for t in root.findall(f"{SVG}text") if t.text in ("(가)", "(나)")]
        rows = root.findall(f"{SVG}rect")
        for title, row in zip(titles, rows):
            self.assertEqual(title.get("text-anchor"), "start")
            self.assertEqual(title.get("x"), row.get("x"))
            self.assertLess(float(title.get("y")), float(row.get("y")))

    def test_multiline_header_keeps_equal_widths_and_common_row_height(self):
        root = draw("table", headers=["", "", "2"], rows=[["", "1", "2"], ["2", "3", "4"]],
                    equalDataColumns=True, rowHeight=48,
                    label_metrics={"$1$": [0.58, 0.7, 0.1]},
                    cellLines=[{"at": [0, 1], "lines": ["파란", ["주사위", "$1$"]]},
                               {"at": [1, 0], "lines": ["빨간", ["주사위", "$1$"]]}])
        rows = root.findall(f"{SVG}rect")
        self.assertEqual([row.get("height") for row in rows], ["48", "48", "48"])
        lines = root.findall(f"{SVG}line")
        xs = [float(rows[0].get("x")), *[float(line.get("x1")) for line in lines],
              float(rows[0].get("x")) + float(rows[0].get("width"))]
        sizes = [b - a for a, b in zip(xs, xs[1:])]
        self.assertLess(max(sizes) - min(sizes), 0.02)
        texts = {t.text: float(t.get("y")) for t in root.findall(f"{SVG}text")}
        self.assertLess(texts["파란"], texts["빨간"])
        self.assertEqual(len([t for t in root.findall(f"{SVG}text") if t.text == "주사위"]), 2)

    def test_rejects_colliding_cell_lines_and_insufficient_explicit_height(self):
        for options, message in [
            ({"cellLines": [{"at": [2, 0], "lines": ["둘"]}]}, "cellLines"),
            ({"cellLines": [{"at": [0, 0], "lines": ["둘"]}] * 2}, "cellLines"),
            ({"cellLines": [{"at": [0, 0], "lines": ["둘", "셋"]}], "rowHeight": 24}, "rowHeight"),
        ]:
            with self.subTest(options=options), self.assertRaisesRegex(ValueError, message):
                draw("table", headers=None, rows=[[""]], **options)


class BallBag(unittest.TestCase):
    def test_disjoint_equal_balls_have_the_requested_fill_counts_and_no_labels(self):
        for white, black in [(5, 3), (1, 0), (0, 24)]:
            with self.subTest(white=white, black=black):
                root = draw("ballBag", whiteCount=white, blackCount=black)
                balls = root.findall(f"{SVG}circle")
                self.assertEqual(len(balls), white + black)
                self.assertEqual(sum(ball.get("fill") == "#ffffff" for ball in balls), white)
                self.assertEqual(sum(ball.get("fill") == "#111111" for ball in balls), black)
                self.assertEqual(len({ball.get("r") for ball in balls}), 1)
                for a, b in combinations(balls, 2):
                    self.assertGreater(hypot(float(a.get("cx")) - float(b.get("cx")),
                                             float(a.get("cy")) - float(b.get("cy"))),
                                       2 * float(a.get("r")))
                self.assertFalse(root.findall(f"{SVG}text"))

    def test_rejects_bad_counts(self):
        for white, black in [(0, 0), (-1, 2), (False, 2), (4, 24)]:
            with self.subTest(white=white, black=black), self.assertRaisesRegex(ValueError, "Count"):
                draw("ballBag", whiteCount=white, blackCount=black)
