"""수직선 줄마다 범위 · 라벨 달린 점 · 눈금 글 라벨과 빈 네모 · 굵은 구간 · 끝 화살촉 (엔진 5차 (B), 2026-12-09).

🔴 새 키가 없으면 지금과 **바이트가 같다** — `golden_elem_numberline.json` 은 고치기 전에 뽑았다.
"""
import hashlib
import json
import unittest
from pathlib import Path
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402

NS = "{http://www.w3.org/2000/svg}"
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_numberline.json").read_text(encoding="utf-8"))


def draw(**spec):
    svg = render_elementary({"version": "elem-1", "kind": "numberLine", **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


def texts(svg):
    return {t.text: t for t in tags(svg, "text")}


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class PerLineRange(unittest.TestCase):
    def test_fit_lines_share_width_with_own_range(self):
        svg = draw(min=400, max=500, tick=10, major=100, lines=[
            {"numbers": [400, 500], "points": [{"at": 489, "label": "489"}]},
            {"fit": True, "min": 30, "max": 40, "tick": 1, "major": 10, "numbers": [30, 40],
             "points": [{"at": 31, "label": "31"}]}])
        t = texts(svg)
        self.assertEqual(float(t["400"].get("x")), float(t["30"].get("x")))
        self.assertEqual(float(t["500"].get("x")), float(t["40"].get("x")))
        dots = tags(svg, "circle")
        self.assertEqual(len(dots), 2)
        x = float(t["489"].get("x"))  # 띠 라벨 꼴 — 왼쪽 끝에서 시작하는 글
        self.assertLess(x, float(dots[0].get("cx")))
        self.assertLess(float(dots[0].get("cx")), x + 30)
        self.assertLess(float(t["489"].get("y")), float(dots[0].get("cy")))  # 점 위

    def test_shared_scale_line_is_shorter(self):
        svg = draw(min=0, max=400, tick=80, major=400, numbers=[0], lines=[
            {"axisArrow": True, "tickLabels": [{"at": 400, "label": "400 km"}]},
            {"max": 300, "tick": 75, "axisArrow": True, "tickLabels": [{"at": 300, "label": "300 km"}]}])
        t = texts(svg)
        axes = [l for l in tags(svg, "line") if l.get("stroke-width") == "1.3"]
        (a0, a1), (b0, b1) = [(float(l.get("x1")), float(l.get("x2"))) for l in axes]
        self.assertEqual(a0, b0)
        self.assertAlmostEqual((b1 - b0) / (a1 - a0), 0.75)
        self.assertEqual(len(tags(svg, "polygon")), 2)
        width = float(ElementTree.fromstring(svg).get("viewBox").split()[2])
        self.assertLess(float(t["400 km"].get("x")) + 40, width)  # 끝 라벨이 그림 안

    def test_tick_labels_blank_bold_and_end_dots(self):
        svg = draw(min=0, max=4, tick=1, step=1, lines=[{
            "arrows": [{"from": 0, "to": 1}, {"from": 1, "to": 2}, {"from": 2, "to": 3}], "endDots": False,
            "tickLabels": [{"at": 0, "label": "64만"}, {"at": 3, "label": "94만"}, {"at": 4, "blank": True}]}])
        words = [x.text for x in tags(svg, "text")]
        self.assertIn("64만", words)
        self.assertNotIn("0", words)
        self.assertNotIn("4", words)
        self.assertEqual(len(tags(svg, "rect")), 1)
        bold = draw(min=0, max=157, tick=157, major=157, numbers=[0, 157],
                    lines=[{"bold": [{"from": 132, "to": 157}]}])
        self.assertEqual(sum(1 for l in tags(bold, "line") if l.get("stroke-width") == "3.4"), 1)

    def test_rejects(self):
        for line, pattern in [
            ({"min": 30, "max": 40}, "fit"),
            ({"tickLabels": [{"at": 1, "label": "a", "blank": True}]}, "tickLabels"),
            ({"points": [{"at": 11}]}, "points"),
            ({"bold": [{"from": 5, "to": 2}]}, "bold"),
            ({"fit": "yes"}, "fit"),
        ]:
            with self.subTest(line=line), self.assertRaisesRegex(ValueError, pattern):
                draw(max=10, lines=[line])


if __name__ == "__main__":
    unittest.main()
