import re
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()
from core.figure_quality import sanitize_svg
from elementary import render_elementary


def draw(kind, **spec):
    raw = render_elementary({"version": "elem-1", "kind": kind, **spec})
    return ElementTree.fromstring(sanitize_svg(raw))


def panel(*items):
    return {"items": list(items)}


def solid(kind, **fields):
    return {"kind": kind, **fields}


class SolidComposition(unittest.TestCase):
    def test_shared_scale_and_height_guides(self):
        root = draw("solidRow", heightGuides=True, panels=[panel(solid("sphere", r=15)),
                    panel(solid("cylinder", r=15, h=30))])
        ns = "{http://www.w3.org/2000/svg}"
        sphere, = root.findall(f".//{ns}circle")
        rim, = root.findall(f".//{ns}ellipse")
        self.assertEqual(float(sphere.get("r")), float(rim.get("rx")))
        guides = [n for n in root.findall(f"./{ns}line") if n.get("stroke-dasharray")]
        self.assertEqual(len(guides), 2)
        self.assertAlmostEqual(abs(float(guides[1].get("y1")) - float(guides[0].get("y1"))),
                               2 * float(sphere.get("r")), delta=0.02)

    def test_spherical_section_radius_is_derived_and_hidden_half_is_dashed(self):
        root = draw("sphere", r=2, view={"sections": [{"at": 2, "fill": "blue"},
                    {"at": 3.2, "fill": "yellow", "radius": 1.6}], "center": True})
        arcs = [n for n in root.iter() if n.get("stroke-dasharray") and ' A ' in n.get("d", "")]
        radii = [float(re.search(r" A ([\d.]+)", n.get("d"))[1]) for n in arcs]
        self.assertEqual(len(radii), 2)
        self.assertAlmostEqual(radii[1] / radii[0], 0.8, places=2)
        with self.assertRaisesRegex(ValueError, "radius"):
            draw("sphere", r=2, view={"sections": [{"at": 3.2, "radius": 1.7}]})

    def test_cut_cone_dimensions_are_derived_and_removal_is_pale(self):
        root = draw("cone", r=20, h=9, view={"topRadius": 8, "removed": True,
                    "dimensions": ["fullHeight", "cutHeight", "fullSlant", "cutSlant"]})
        self.assertEqual(set(n.text for n in root.iter() if n.tag.endswith("text")),
                         {"15 cm", "6 cm", "25 cm", "10 cm"})
        self.assertEqual(sum(n.get("stroke-opacity") == "0.45" for n in root.iter()), 2)

    def test_net_arc_emphasis_does_not_thicken_radial_edges(self):
        root = draw("netCone", r=7, l=15, labels=[], arcEmphasis=True)
        thick, = [n for n in root.iter() if n.get("stroke-width") == "3"]
        self.assertIn(" A ", thick.get("d"))
        self.assertNotIn(" L ", thick.get("d"))

    def test_vessels_validate_overflow_and_have_three_equal_sections(self):
        root = draw("vesselRow", connector="arrow", items=[{"shape": "cylinder", "r": 15, "h": 30,
                    "level": 1, "sphere": 10, "overflow": True, "divisions": 3},
                    {"shape": "cylinder", "r": 15, "h": 30, "level": 1 / 3, "divisions": 3}])
        self.assertEqual(sum(n.get("data-region") == "solid-fill-blue" for n in root.iter()), 6)
        ticks = [n for n in root.iter() if n.get("stroke-width") == "0.8" and n.tag.endswith("line")]
        self.assertEqual(len(ticks), 8)
        self.assertAlmostEqual(float(ticks[1].get("y1")) - float(ticks[0].get("y1")),
                               float(ticks[2].get("y1")) - float(ticks[1].get("y1")), delta=0.02)
        with self.assertRaisesRegex(ValueError, "overflow"):
            draw("vesselRow", items=[{"shape": "cylinder", "r": 15, "h": 30, "overflow": True}])
