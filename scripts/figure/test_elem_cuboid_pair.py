"""Same-scale cuboid comparisons retain the single-cuboid drawing rules."""
import unittest
from collections import Counter
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402


def pair(**extra):
    return {"version": "elem-1", "kind": "cuboidPair", "items": [
        {"w": 6, "d": 3, "h": 3, "caption": "작은 직육면체"},
        {"w": 8, "d": 4, "h": 4, "caption": "큰 직육면체"},
    ], **extra}


class CuboidPair(unittest.TestCase):
    def test_same_scale_all_axes_share_front_baseline_and_only_front_is_shaded(self):
        root = ElementTree.fromstring(sanitize_svg(render_elementary(pair())))
        ns = "{http://www.w3.org/2000/svg}"
        faces = root.findall(f"{ns}polygon")
        front = [face for face in faces if face.get("fill") != "none"]
        self.assertEqual(len(front), 2)
        self.assertEqual(front[0].get("fill"), front[1].get("fill"))

        def points(face):
            return [tuple(map(float, p.split(","))) for p in face.get("points").split()]

        a, b = list(map(points, front))
        self.assertEqual(a[0][1], b[0][1])
        self.assertAlmostEqual((b[1][0] - b[0][0]) / (a[1][0] - a[0][0]), 4 / 3, places=3)
        self.assertAlmostEqual((b[0][1] - b[3][1]) / (a[0][1] - a[3][1]), 4 / 3, places=3)
        left_side, right_side = [points(face) for face in faces[1::3]]
        self.assertAlmostEqual((right_side[1][0] - right_side[0][0])
                               / (left_side[1][0] - left_side[0][0]), 4 / 3, places=3)
        dashed = [line for line in root.findall(f"{ns}line") if line.get("stroke-dasharray") == "5 4"]
        self.assertEqual(len(dashed), 6)
        labels = root.findall(f"{ns}text")
        self.assertEqual(Counter(t.text for t in labels), Counter(["6", "3", "3", "8", "4", "4",
                                                                 "작은 직육면체", "큰 직육면체"]))
        captions = [t for t in labels if (t.text or "").endswith("직육면체")]
        self.assertEqual(captions[0].get("y"), captions[1].get("y"))

    def test_rejects_invalid_dimensions_and_unknown_nested_fields(self):
        valid = {"w": 6, "d": 3, "h": 3}
        for invalid, field in [({"d": False}, "d"), ({"h": 0}, "h"), ({"w": float("nan")}, "w"),
                               ({"unit": "cm"}, "unit")]:
            with self.subTest(invalid=invalid), self.assertRaisesRegex(ValueError, rf"items\[1\].*{field}"):
                render_elementary(pair(items=[valid, {**valid, **invalid}]))

    def test_cube_comparison_labels_only_the_front_lower_edges(self):
        svg = render_elementary(pair(items=[
            {"w": side, "d": side, "h": side, "dimensions": ["w"]} for side in (4, 10)
        ]))
        ns = "{http://www.w3.org/2000/svg}"
        labels = ElementTree.fromstring(sanitize_svg(svg)).findall(f"{ns}text")
        self.assertEqual([label.text for label in labels], ["4", "10"])
        self.assertEqual(labels[0].get("y"), labels[1].get("y"))
