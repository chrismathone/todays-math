from itertools import combinations, pairwise
from math import hypot, pi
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


def separated(a, b):
    for polygon in (a, b):
        for (x, y), (nx, ny) in pairwise(polygon + polygon[:1]):
            dx, dy = ny - y, x - nx
            if dx or dy:
                left = [px * dx + py * dy for px, py in a]
                right = [px * dx + py * dy for px, py in b]
                if max(left) < min(right) or max(right) < min(left):
                    return True
    return False


class SolidComposition(unittest.TestCase):
    def test_circle_row_shares_hemisphere_scale_and_shows_partial_coverage(self):
        root = draw("solidRow", align="center", maxWidth=480, panels=[
            panel(solid("sphere", r=3, hemisphere=True, fill="orange", topFill="yellow")),
            panel(solid("circleRow", r=3, gap=1, fill="orange",
                        coverage=["nearFull", "nearFull", "half", "empty", "empty"])),
        ])
        circles = [tag for tag in root.iter() if tag.tag.endswith("circle")]
        self.assertEqual(len(circles), 5)
        radius = float(circles[0].get("r"))
        xs = [float(circle.get("cx")) for circle in circles]
        ys = [float(circle.get("cy")) for circle in circles]
        for circle in circles:
            self.assertEqual(float(circle.get("r")), radius)
            self.assertEqual(float(circle.get("cy")), ys[0])
            self.assertEqual(circle.get("fill"), "#ffffff")
            self.assertIsNone(circle.get("stroke-dasharray"))
        for x1, x2 in zip(xs, xs[1:]):
            self.assertAlmostEqual(x2 - x1, radius * (2 + 1 / 3), delta=0.02)
        top, = [tag for tag in root.iter() if tag.get("data-region") == "solid-fill-yellow"]
        self.assertEqual(float(re.search(r" A ([\d.]+)", top.get("d"))[1]), radius)
        self.assertFalse(any(tag.tag.endswith("text") for tag in root.iter()))

        # Each Q uses the original convex vertex as its control point. The
        # polygon through those vertices encloses the rounded peel piece.
        areas = [0.0] * len(circles)
        pieces = [[] for _ in circles]
        for tag in root.iter():
            path = tag.get("d", "")
            if " Q " not in path:
                continue
            self.assertEqual(tag.get("data-region"), "solid-fill-orange")
            vertices = [(float(x), float(y)) for x, y in re.findall(r"Q ([\d.]+) ([\d.]+)", path)]
            inside = [i for i, x in enumerate(xs)
                      if all(hypot(px - x, py - ys[i]) < radius for px, py in vertices)]
            self.assertEqual(len(inside), 1)
            pieces[inside[0]].append(vertices)
            areas[inside[0]] += abs(sum(x * ny - y * nx for (x, y), (nx, ny) in
                                        pairwise(vertices + vertices[:1]))) / 2
        for group in pieces:
            for a, b in combinations(group, 2):
                self.assertTrue(separated(a, b))
        coverage = [area / (pi * radius ** 2) for area in areas]
        for nearly_full in coverage[:2]:
            self.assertGreater(nearly_full, 0.80)
            self.assertLess(nearly_full, 0.95)
        self.assertGreater(coverage[2], 0.38)
        self.assertLess(coverage[2], 0.55)
        self.assertEqual(coverage[3:], [0, 0])

    def test_circle_row_rejects_invalid_gap_fill_coverage_and_unknown_keys(self):
        base = solid("circleRow", r=3, gap=1, coverage=["half"], fill="orange")
        for patch, reason in [
            ({"gap": -1}, "gap"),
            ({"gap": True}, "gap"),
            ({"coverage": []}, "coverage"),
            ({"coverage": ["quarter"]}, "coverage"),
            ({"fill": "none"}, "fill"),
            ({"width": 480}, "width"),
        ]:
            with self.subTest(patch=patch), self.assertRaisesRegex(ValueError, reason):
                draw("solidRow", panels=[panel({**base, **patch})])

    def test_adjusted_cut_dimensions_keep_height_witnesses_horizontal(self):
        root = draw("cone", r=20, h=9, view={
            "topRadius": 8, "removed": True, "radiusLabel": "near",
            "cutDimensions": "parallel",
            "dimensions": ["radius", "topRadius", "fullHeight", "cutHeight", "fullSlant", "cutSlant"],
        })
        witnesses = [n for n in root.iter() if n.tag.endswith("line") and n.get("stroke-dasharray") == "2 3"]
        self.assertEqual(len(witnesses), 3)
        self.assertTrue(all(n.get("y1") == n.get("y2") for n in witnesses))
        marks = [n for n in root.iter() if n.tag.endswith("text") and n.text in ("8 cm", "20 cm")]
        self.assertEqual(len(marks), 2)
        self.assertTrue(all(n.get("paint-order") == "stroke" for n in marks))

    def test_equal_panels_align_the_axes_even_when_objects_differ_in_width(self):
        root = draw("solidRow", equalPanels=True, panels=[panel(solid("cylinder", r=2, h=3, axis=True)),
                    panel(solid("sphere", r=1.5, axis=True)), panel(solid("cone", r=1, h=3, axis=True))])
        xs = [float(n.get("x1")) for n in root.iter() if n.get("stroke-dasharray") == "7 3 1 3"]
        self.assertEqual(len(xs), 3)
        self.assertAlmostEqual(xs[1] - xs[0], xs[2] - xs[1], delta=0.02)

    def test_division_level_guide_shares_the_ellipse_center_and_tick(self):
        root = draw("vesselRow", items=[{"shape": "cylinder", "r": 15, "h": 30, "divisions": 3,
                                       "levelAtDivision": 2}])
        guide, = [n for n in root.iter() if n.get("stroke-dasharray") == "2 2"]
        ellipses = [n for n in root.iter() if n.tag.endswith("ellipse")]
        top, surface = sorted(float(n.get("cy")) for n in ellipses)
        ticks = sorted(float(n.get("y1")) for n in root.iter() if n.tag.endswith("line") and n.get("stroke-width") == "0.8")
        self.assertEqual(float(guide.get("y1")), surface)
        self.assertEqual(surface, ticks[1])
        self.assertEqual(top, ticks[0])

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
