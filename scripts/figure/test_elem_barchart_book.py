"""교과서 꼴 막대그래프 `barChart` + gridStep · tickLabels … (엔진 5차 (I), 2026-12-09).

새 키가 없으면 `golden_elem_barchart.json`의 출력과 같다.
단독 꺾은선그래프는 교재 81mm 칸에 맞춰 양옆 여백과 항목 글자를 조정했다(2026-12-17).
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
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_barchart.json").read_text(encoding="utf-8"))
ITEMS = [{"label": "과학관", "value": 14}, {"label": "동물원", "value": 7}, {"label": "박물관", "value": 4}]


def draw(kind="barChart", **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


def words(svg):
    return [t.text for t in tags(svg, "text")]


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class BookBars(unittest.TestCase):
    def test_sixteen_grid_lines_four_numbers_no_values(self):
        svg = draw(values=ITEMS, yMax=15, gridStep=1, tickLabels=[0, 5, 10, 15], width=340,
                   yLabel="학생 수(명)", xLabel="장소")
        grid = [l for l in tags(svg, "line") if l.get("stroke-width") == "0.45"]
        self.assertEqual(len(grid), 15)  # + 가로축 = 16줄
        self.assertEqual([w for w in words(svg) if w.isdigit()], ["0", "5", "10", "15"])
        bars = [r for r in tags(svg, "rect")]
        self.assertEqual(len({r.get("fill") for r in bars}), 1)
        self.assertEqual(float(ElementTree.fromstring(svg).get("viewBox").split()[2]), 340)

    def test_unknown_is_empty_slot_and_blank_box_guide(self):
        items = ITEMS[:2] + [{"label": "넷째 주", "unknown": True}]
        svg = draw(values=items, yMax=15, gridStep=1, tickLabels=[0, 15],
                   valueLabels=["14원", "7원", ""], blankBox=2, guide={"value": 10, "label": "평균"})
        self.assertNotIn("?", words(svg))
        self.assertIn("평균", words(svg))
        self.assertIn("14원", words(svg))
        squares = [r for r in tags(svg, "rect") if r.get("width") == "14"]
        self.assertEqual(len(squares), 1)

    def test_pair_keeps_one_cell_height(self):
        a = {"kind": "barChart", "values": ITEMS, "yMax": 15, "gridStep": 1, "cellHeight": 8}
        b = {"kind": "barChart", "values": ITEMS, "yMax": 20, "gridStep": 2, "cellHeight": 8}
        svg = draw("chartPair", charts=[a, b])
        heights = sorted({float(r.get("height")) for r in tags(svg, "rect")})
        self.assertIn(14 * 8.0, heights)  # 1반 14칸
        self.assertIn(7 / 2 * 8.0, heights)  # 2반 값 7 = 3.5칸

    def test_rejects(self):
        for extra, pattern in [
            ({"gridStep": 1}, "yMax"),
            ({"yMax": 15, "gridStep": 4}, "정수배"),
            ({"yMax": 15, "tickLabels": [3.5]}, "tickLabels"),
            ({"yMax": 15, "valueLabels": ["a"]}, "valueLabels"),
            ({"yMax": 15, "blankBox": 0}, "blankBox"),
            ({"yMax": 15, "gridStep": 1, "orient": "horizontal"}, "세로형"),
        ]:
            with self.subTest(extra=extra), self.assertRaisesRegex(ValueError, pattern):
                draw(values=ITEMS, **extra)


if __name__ == "__main__":
    unittest.main()
