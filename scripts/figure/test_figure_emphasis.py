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
    def test_segment_emphasis_preserves_dashes_marks_and_independent_widths(self):
        spec = triangle()
        spec["segments"]["AB"] = {"points": ["A", "B"], "emphasis": 1,
                                  "dash": "5 3", "stroke_width": 2.8, "parallel": 1}
        spec["segments"]["BC"] = {"points": ["B", "C"], "emphasis": 2,
                                  "stroke_width": 3.5}
        spec["angles"]["a"]["emphasis"] = 1
        del spec["labels"]["B"]
        root = ElementTree.fromstring(sanitize_svg(render_figure_spec(spec)))
        first, second, ordinary, *marks = (node for node in root.iter() if node.tag.endswith("line"))
        mark = next(node for node in root.iter() if node.tag.endswith("path") and
                    node.get("data-figure-emphasis") == "1")
        self.assertEqual(first.get("stroke"), mark.get("stroke"))
        self.assertEqual(first.get("data-figure-emphasis"), "1")
        self.assertEqual(first.get("stroke-dasharray"), "5 3")
        self.assertAlmostEqual(float(first.get("stroke-width")), 2.8)
        self.assertNotEqual(second.get("stroke"), first.get("stroke"))
        self.assertEqual(second.get("data-figure-emphasis"), "2")
        self.assertIsNone(second.get("stroke-dasharray"))
        self.assertAlmostEqual(float(second.get("stroke-width")), 3.5)
        for line in [ordinary, *marks]:
            self.assertEqual(line.get("stroke"), "#111111")
            self.assertIsNone(line.get("data-figure-emphasis"))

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
        # 2026-12-09 «높이» 가 정자로 선 뒤의 값(한글 기울임 고침 — test_label_markup_hangul.py).
        # 2026-12-18 변 이음 — 옛 92ea8691… 에서 끝의 이음 <path> 하나만 더해졌다(같은 날 이음 끝을 반 굵기 안으로 자름).
        self.assertEqual(hashlib.sha256(svg.encode()).hexdigest(),
                         "1c1ef8e8cadda1cb7321eac2f487b8e1b82e41b6176557573c5dcc5f0119eadb")

    def test_invalid_slots_name_the_element_and_allowed_values(self):
        for key, element, value in (("angles", "a", True), ("angles", "a", 0),
                                    ("labels", "B", 3), ("labels", "B", "1"),
                                    ("segments", "AB", True), ("segments", "AB", 3)):
            spec = triangle()
            if key == "segments":
                spec[key][element] = {"points": spec[key][element]}
            spec[key][element]["emphasis"] = value
            with self.subTest(value=value), self.assertRaisesRegex(FigureSpecError, rf"{key}\.{element}\.emphasis.*1.*2"):
                render_figure_spec(spec)

    def test_segment_width_has_bounded_numeric_values(self):
        for width in (True, 0, 5.1, float("inf"), "thick"):
            spec = triangle()
            spec["segments"]["AB"] = {"points": ["A", "B"], "stroke_width": width}
            with self.subTest(width=width), self.assertRaisesRegex(FigureSpecError, r"segments\.AB\.stroke_width.*0\.6.*5"):
                render_figure_spec(spec)

    def test_wider_segment_expands_the_automatic_viewbox(self):
        spec = {"version": 2, "points": {"A": [0, 0], "B": [100, 0]},
                "segments": {"AB": ["A", "B"]}}
        ordinary = ElementTree.fromstring(render_figure_spec(spec))
        spec["segments"]["AB"] = {"points": ["A", "B"], "stroke_width": 5}
        wide = ElementTree.fromstring(render_figure_spec(spec))
        self.assertGreater(float(wide.get("viewBox").split()[3]),
                           float(ordinary.get("viewBox").split()[3]))

    def test_svg_rejects_unknown_emphasis_slots(self):
        svg = '<svg viewBox="0 0 30 30"><path d="M 2 2 L 20 20" data-figure-emphasis="4"/></svg>'
        with self.assertRaisesRegex(SvgSecurityError, r"data-figure-emphasis.*1.*2"):
            sanitize_svg(svg)
