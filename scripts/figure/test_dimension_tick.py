import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import FigureSpecError, compile_figure_spec  # noqa: E402


SVG = "{http://www.w3.org/2000/svg}"


def spec(**annotation):
    return {
        "version": 2,
        "canvas": [200, 130],
        "points": {"A": [40, 60], "B": [160, 60]},
        "segments": {"AB": ["A", "B"]},
        "dimensions": {
            "wholeAB": {"points": ["A", "B"], "side": "left", "offset": 12,
                        "inset": 0, **annotation},
        },
    }


class DimensionTickTest(unittest.TestCase):
    def test_tick_belongs_to_the_whole_dashed_curve(self):
        scene = compile_figure_spec(spec(tick=True))
        root = ElementTree.fromstring(scene.render_svg())
        curve, = root.findall(f".//{SVG}path")
        self.assertEqual(curve.get("d"), "M 40 60 Q 100 84 160 60")
        self.assertTrue(curve.get("stroke-dasharray"))
        _edge, tick = root.findall(f".//{SVG}line")
        self.assertEqual([float(tick.get(key)) for key in ("x1", "y1", "x2", "y2")],
                         [100, 68, 100, 76])
        self.assertFalse(root.findall(f".//{SVG}text"))
        self.assertFalse(scene.resolve().label_positions)

    def test_legacy_labeled_dimension_keeps_its_gap_and_no_tick(self):
        original = compile_figure_spec(spec(label="9 cm")).render_svg()
        explicit = compile_figure_spec(spec(label="9 cm", tick=False)).render_svg()
        self.assertEqual(original, explicit)
        root = ElementTree.fromstring(original)
        path, = root.findall(f".//{SVG}path")
        self.assertEqual(path.get("d").count("M "), 2)
        self.assertEqual(len(root.findall(f".//{SVG}line")), 1)
        self.assertEqual(len(root.findall(f".//{SVG}text")), 1)

    def test_rejects_a_mixed_missing_or_non_boolean_annotation(self):
        for annotation in ({}, {"tick": False}, {"tick": 1},
                           {"tick": True, "label": "9 cm"}):
            with self.subTest(annotation=annotation), self.assertRaises(FigureSpecError):
                compile_figure_spec(spec(**annotation))


if __name__ == "__main__":
    unittest.main()
