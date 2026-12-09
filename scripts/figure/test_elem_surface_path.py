"""A cuboid path must cross the hinge at the same height in both views."""
from collections import Counter
import math
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402

SVG = "{http://www.w3.org/2000/svg}"


def draw(kind="cuboidSurfacePath", **fields):
    spec = {"version": "elem-1", "kind": kind, "w": 8, "d": 12, "h": 21}
    if kind == "cuboidSurfacePath":
        spec["path"] = ["A", "G"]
    return ElementTree.fromstring(sanitize_svg(render_elementary({**spec, **fields})))


def points(node):
    return [tuple(map(float, pair.split(","))) for pair in node.get("points").split()]


class SurfacePath(unittest.TestCase):
    def test_crossing_height_matches_the_exact_unfolded_diagonal(self):
        root = draw()
        projected, flat = [p for p in root.findall(f"{SVG}polyline") if p.get("stroke-dasharray") == "3 2"]
        a, bend, _ = points(projected)
        a_flat, g_flat = points(flat)
        self.assertEqual(a[1], a_flat[1])
        hinge = next(line for line in root.findall(f"{SVG}line") if float(line.get("x1")) > a_flat[0])
        self.assertEqual(hinge.get("x1"), hinge.get("x2"))
        self.assertIsNone(hinge.get("stroke-dasharray"))
        fraction = (float(hinge.get("x1")) - a_flat[0]) / (g_flat[0] - a_flat[0])
        self.assertAlmostEqual(fraction, 8 / 20, places=3)
        self.assertAlmostEqual(bend[1], a_flat[1] + fraction * (g_flat[1] - a_flat[1]), places=1)
        hidden = [line for line in root.findall(f"{SVG}line") if line.get("stroke-dasharray") == "5 4"]
        self.assertEqual(len(hidden), 3)
        edge = next(line for line in hidden
                    if a in [tuple(float(line.get(f"{axis}{i}")) for axis in ("x", "y")) for i in (1, 2)])
        dx = float(edge.get("x2")) - float(edge.get("x1"))
        dy = float(edge.get("y2")) - float(edge.get("y1"))
        self.assertGreater(abs(math.atan(dy / dx) - math.atan((bend[1] - a[1]) / (bend[0] - a[0]))),
                           math.radians(8))

    def test_only_requested_dimensions_and_names_are_printed(self):
        root = draw()
        labels = Counter(t.text for t in root.findall(f"{SVG}text"))
        self.assertEqual(labels, Counter([*"ABCDEFGH", *"ABCEFG", "8", "12", "21", "8", "12", "21"]))
        alternate = draw(path=["C", "E"], vertexLabels={"E": "P"}, dimensions=["w"])
        labels = Counter(t.text for t in alternate.findall(f"{SVG}text"))
        self.assertEqual(labels["P"], 2)
        self.assertEqual(labels["8"], 2)
        self.assertNotIn("12", labels)
        self.assertNotIn("21", labels)

    def test_invalid_path_and_vertex_overrides_are_rejected(self):
        for fields, key in [({"path": ["A", "F"]}, "path"), ({"path": ["A", []]}, "path"),
                            ({"vertexLabels": {"I": "P"}}, "vertexLabels"),
                            ({"vertexLabels": {"A": "B"}}, "vertexLabels"),
                            ({"dimensions": ["d", "d"]}, "dimensions")]:
            with self.subTest(fields=fields), self.assertRaisesRegex(ValueError, key):
                draw(**fields)

    def test_full_net_accepts_the_given_height_and_keeps_all_folds(self):
        root = draw("netCuboid")
        self.assertEqual(len([l for l in root.findall(f"{SVG}line") if l.get("stroke-dasharray") == "5 4"]), 5)
