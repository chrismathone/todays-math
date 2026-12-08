"""FigureSpec v2 keeps emphasis local to the chosen mark or label."""
from __future__ import annotations

import hashlib
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg, SvgSecurityError  # noqa: E402
from core.figure_scene import render_figure_spec, FigureSpecError  # noqa: E402


def triangle():
    return {
        "version": 2,
        "points": {"A": [20, 90], "B": [150, 20], "C": [150, 90]},
        "segments": {"AB": ["A", "B"], "BC": ["B", "C"], "CA": ["C", "A"]},
        "angles": {"a": {"vertex": "A", "points": ["C", "B"]},
                   "rightC": {"vertex": "C", "points": ["A", "B"], "right": True}},
        "labels": {"B": {"text": "높이", "dx": 12, "dy": -6}, "C": "C"},
    }


class FigureEmphasis(unittest.TestCase):
    def test_same_slot_colors_only_the_chosen_elements(self):
        spec = triangle()
        spec["angles"]["a"]["emphasis"] = 1
        spec["labels"]["B"]["emphasis"] = 1
        spec["labels"]["C"] = {"text": "C", "emphasis": 2}
        root = ElementTree.fromstring(sanitize_svg(render_figure_spec(spec)))
        slots = {i: [node for node in root.iter() if node.get("data-figure-emphasis") == i] for i in ("1", "2")}
        arc, label = slots["1"]
        self.assertTrue(arc.tag.endswith("path"))
        self.assertTrue(label.tag.endswith("text"))
        self.assertEqual(arc.get("stroke"), label.get("fill"))
        self.assertNotIn(slots["2"][0].get("fill"), (arc.get("stroke"), "#111111"))
        self.assertEqual(len(slots["2"]), 1)
        self.assertTrue(all(node.get("stroke") == "#111111" and not node.get("data-figure-emphasis")
                            for node in root.iter() if node.tag.endswith("line")))

    def test_omitted_emphasis_keeps_svg_bytes(self):
        svg = render_figure_spec(triangle())
        self.assertEqual(hashlib.sha256(svg.encode()).hexdigest(),
                         "58d09d78d56c87745ee7d0d55e2cf292c7c5e6b5d5f26fa8cb47d4d0b876f6a7")

    def test_invalid_slots_name_the_element_and_allowed_values(self):
        for key, element, value in (("angles", "a", True), ("angles", "a", 0),
                                    ("labels", "B", 3), ("labels", "B", "1")):
            spec = triangle()
            spec[key][element]["emphasis"] = value
            with self.subTest(value=value), self.assertRaisesRegex(FigureSpecError, rf"{key}\.{element}\.emphasis.*1.*2"):
                render_figure_spec(spec)

    def test_svg_rejects_unknown_emphasis_slots(self):
        svg = '<svg viewBox="0 0 30 30"><path d="M 2 2 L 20 20" data-figure-emphasis="4"/></svg>'
        with self.assertRaisesRegex(SvgSecurityError, r"data-figure-emphasis.*1.*2"):
            sanitize_svg(svg)
