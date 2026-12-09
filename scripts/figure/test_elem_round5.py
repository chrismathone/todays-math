"""거꾸로 나눗셈 표 · 바둑돌 묶음 배열 · 수직선의 독립 점과 단위 (2026-12-09 — 초5 1-2 «약수와 배수»).

🔴 선택 키가 없으면 지금과 **바이트가 같다** — `golden_elem_round5.json` 은 고치기 전에 뽑았다.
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
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_round5.json").read_text(encoding="utf-8"))


def draw(kind, **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            with self.subTest(kind=spec["kind"]):
                self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


LADDER = [["2", "24", "60"], ["2", "12", "30"], ["3", "6", "15"], ["", "2", "5"]]


class Ladder(unittest.TestCase):
    def test_l_rules_only_beside_value_columns(self):
        svg = draw("table", headers=None, borders="ladder", rows=LADDER)
        self.assertEqual(tags(svg, "rect")[0].get("stroke"), "none")
        lines = tags(svg, "line")
        vertical = [l for l in lines if l.get("x1") == l.get("x2")]
        horizontal = [l for l in lines if l.get("y1") == l.get("y2")]
        self.assertEqual((len(vertical), len(horizontal)), (1, 3))
        x = float(vertical[0].get("x1"))
        self.assertTrue(all(float(l.get("x1")) == x for l in horizontal))
        # 마지막 줄(2 · 5)은 L 밖 — 세로줄은 셋째 단 아래에서 끝난다.
        last_rule = max(float(l.get("y1")) for l in horizontal)
        self.assertEqual(float(vertical[0].get("y2")), last_rule)
        texts = [t.text for t in tags(svg, "text")]
        self.assertEqual(texts, ["2", "24", "60", "2", "12", "30", "3", "6", "15", "2", "5"])  # 빈 칸은 <text> 없음
        self.assertTrue(all(t.get("font-weight") == "400" for t in tags(svg, "text")))

    def test_rejects(self):
        for spec in [
            {"headers": ["a", "b"], "rows": [["1", "2"]]},
            {"headers": None, "rows": [["1", "2"]]},
            {"headers": None, "rows": LADDER, "rowRules": [{"before": 1, "style": "double"}]},
        ]:
            with self.subTest(spec=spec), self.assertRaisesRegex(ValueError, "ladder"):
                draw("table", borders="ladder", **spec)


class StoneArrays(unittest.TestCase):
    def test_rings_loose_and_beside(self):
        svg = draw("dotGrid", rows=5, cols=4, ringRows=True, caption="4개씩",
                   beside={"rows": 2, "cols": 7, "ringRows": True, "loose": 6, "caption": "7개씩"})
        self.assertEqual(len(tags(svg, "circle")), 40)
        rings = [r for r in tags(svg, "rect") if r.get("rx") not in (None, "0")]
        self.assertEqual(len(rings), 7)
        self.assertEqual([t.text for t in tags(svg, "text")], ["4개씩", "7개씩"])
        self.assertNotIn("#c4a574", svg)

    def test_straight_dimension_lines(self):
        svg = draw("dotGrid", rows=4, cols=8, top="8개", left="4줄")
        self.assertEqual(len(tags(svg, "circle")), 32)
        self.assertEqual(len(tags(svg, "polygon")), 4)  # 치수선 둘 × 양끝 화살촉
        self.assertNotIn("#333", svg)
        t = {x.text: x for x in tags(svg, "text")}
        top_y = min(float(c.get("cy")) for c in tags(svg, "circle"))
        left_x = min(float(c.get("cx")) for c in tags(svg, "circle"))
        self.assertLess(float(t["8개"].get("y")), top_y)
        self.assertLess(float(t["4줄"].get("x")), left_x)

    def test_rejects(self):
        for spec, pattern in [({"loose": 30}, "loose"), ({"ringRows": 1}, "ringRows"),
                              ({"beside": {"rows": 2}}, "beside"), ({"top": ""}, "top")]:
            with self.subTest(spec=spec), self.assertRaisesRegex(ValueError, pattern):
                draw("dotGrid", rows=2, cols=3, **spec)


class NumberLinePoints(unittest.TestCase):
    def test_points_unit_and_arrows_without_end_dots(self):
        svg = draw("numberLine", max=60, tick=5, step=10, unit="(초)", lines=[
            {"label": "15초마다", "points": [0, 15, 30, 45, 60]}, {"label": "20초마다", "points": [0, 20, 40, 60]}])
        self.assertEqual(len(tags(svg, "circle")), 9)
        self.assertEqual([t.text for t in tags(svg, "text")].count("(초)"), 2)
        hops = draw("numberLine", max=15, step=1, lines=[
            {"arrows": [{"from": 0, "to": 3}, {"from": 3, "to": 6}], "endDots": False}])
        self.assertEqual(len(tags(hops, "circle")), 0)
        with self.assertRaisesRegex(ValueError, "points"):
            draw("numberLine", max=10, lines=[{"points": [11]}])
        with self.assertRaisesRegex(ValueError, "endDots"):
            draw("numberLine", max=10, lines=[{"endDots": "no"}])


if __name__ == "__main__":
    unittest.main()
