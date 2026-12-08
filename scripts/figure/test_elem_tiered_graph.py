"""A stepped open vessel alongside a separately scaled graph."""
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402


def tiered(**changes):
    return {
        "version": "elem-1", "kind": "tieredCylinderGraph",
        "tiers": [{"diameter": 2 ** 0.5, "height": 18}, {"diameter": 1, "height": 16}],
        "unit": "cm",
        "graph": {"version": "graph-1", "width": 340, "height": 270, "xRange": [0, 14], "yRange": [0, 36],
                  "segments": [{"from": [0, 0], "to": [9, 18]}, {"from": [9, 18], "to": [13, 34]}]},
        **changes,
    }


class TieredCylinderGraph(unittest.TestCase):
    def test_open_rim_has_proportional_tiers_and_graph_is_a_separate_group(self):
        svg = render_elementary(tiered(tiers=[
            {"diameter": 10 * 2 ** .5, "height": 18}, {"diameter": 10, "height": 16},
        ]))
        ns = "{http://www.w3.org/2000/svg}"
        root = ElementTree.fromstring(sanitize_svg(svg))
        self.assertEqual(root.get("viewBox"), "0 0 480 270")
        top = root.find(f"{ns}ellipse")
        self.assertEqual(top.get("fill"), "none")
        lines = root.findall(f"{ns}line")
        walls = [line for line in lines if line.get("x1") == line.get("x2")]
        by_span = sorted([abs(float(line.get("y1")) - float(line.get("y2"))) for line in walls])
        self.assertAlmostEqual(by_span[-1] / by_span[0], 18 / 16, places=3)
        xs = sorted({float(line.get("x1")) for line in walls})
        self.assertAlmostEqual((xs[-1] - xs[0]) / (xs[2] - xs[1]), 2 ** 0.5, places=3)
        self.assertEqual({label.text for label in root.findall(f"{ns}text")}, {"18 cm", "16 cm"})
        graph = root.find(f"{ns}g")
        self.assertEqual(graph.get("transform"), "translate(140 0)")
        self.assertEqual(len(graph.findall(f"{ns}line")), 4)

    def test_invalid_tiers_and_injected_graph_types_are_rejected(self):
        for changes, error in [
            ({"tiers": [{"diameter": 2, "height": 10}, {"diameter": 3, "height": 10}]}, "diameter"),
            ({"tiers": [{"diameter": 2, "height": 0}, {"diameter": 1, "height": 10}]}, "height"),
            ({"graph": {"version": 2}}, "graph-1"),
        ]:
            with self.subTest(changes=changes), self.assertRaisesRegex(ValueError, error):
                render_elementary(tiered(**changes))
