"""빈 세로 나눗셈 틀 `longDivision.frame` (엔진 5차 (A), 2026-12-09 — 초4 1-3 · 초6 1-3).

🔴 frame 이 없으면 지금과 **바이트가 같다** — `golden_elem_division.json` 은 고치기 전에 뽑았다.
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
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_division.json").read_text(encoding="utf-8"))


def frame(dividend, divisor, **fr):
    svg = render_elementary({"version": "elem-1", "kind": "longDivision", "dividend": dividend, "divisor": divisor,
                             "quotient": None, "steps": None, "frame": fr})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class Frame(unittest.TestCase):
    def test_only_divisor_and_dividend_digits_are_written(self):
        svg = frame("260", 40, boxes=[0, 1, 2], shadeBoxes=[2], rows=2)
        self.assertEqual([t.text for t in tags(svg, "text")], ["4", "0", "2", "6", "0"])
        boxes = tags(svg, "rect")
        self.assertEqual(len(boxes), 3)
        self.assertEqual([b.get("fill") for b in boxes], ["#ffffff", "#ffffff", "#dddddd"])
        digits_x = [float(t.get("x")) for t in tags(svg, "text")][2:]
        self.assertEqual([float(b.get("x")) + 6 for b in boxes], digits_x)  # 칸은 나뉠 수 숫자 바로 위
        self.assertEqual(len(tags(svg, "line")), 1)  # 둘째 줄 위 가로줄 하나

    def test_four_rows_two_rules_and_bring_down_arrow(self):
        svg = frame("587", 23, boxes=[1, 2], rows=4, arrow={"from": 2, "toRow": 3})
        lines = tags(svg, "line")
        rules = [l for l in lines if not l.get("stroke-dasharray")]
        dashed = [l for l in lines if l.get("stroke-dasharray")]
        self.assertEqual((len(rules), len(dashed)), (2, 1))
        seven_x = float(tags(svg, "text")[-1].get("x"))
        self.assertEqual(float(dashed[0].get("x1")), seven_x)
        tip_y = max(float(p.split(",")[1]) for p in tags(svg, "polygon")[0].get("points").split())
        self.assertGreater(tip_y, float(rules[0].get("y1")))
        self.assertLess(tip_y, float(rules[1].get("y1")))

    def test_decimal_dividend_keeps_point_and_boxes_skip_it(self):
        svg = frame("9.1", 7, boxes=[0, 1])
        self.assertEqual([t.text for t in tags(svg, "text")], ["7", "9", ".", "1"])
        self.assertEqual(len(tags(svg, "rect")), 2)
        empty = frame("5.7", 4)
        self.assertEqual(len(tags(empty, "rect")), 0)
        self.assertEqual(len(tags(empty, "line")), 0)

    def test_rejects(self):
        base = {"version": "elem-1", "kind": "longDivision", "dividend": "260", "divisor": 40}
        for extra, pattern in [
            ({"quotient": "6", "steps": None, "frame": {}}, "null"),
            ({"quotient": None, "steps": None, "frame": {"boxes": [3]}}, "boxes"),
            ({"quotient": None, "steps": None, "frame": {"boxes": [0], "shadeBoxes": [1]}}, "shadeBoxes"),
            ({"quotient": None, "steps": None, "frame": {"rows": 3}}, "rows"),
            ({"quotient": None, "steps": None, "frame": {"rows": 2, "arrow": {"from": 2, "toRow": 3}}}, "arrow"),
            ({"quotient": None, "steps": None, "frame": {"answer": 6}}, "frame"),
        ]:
            with self.subTest(extra=extra), self.assertRaisesRegex(ValueError, pattern):
                render_elementary({**base, **extra})


if __name__ == "__main__":
    unittest.main()
