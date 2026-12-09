"""표 · 표 쌓기 엔진 5차 (E) — 화살표 한 열 · 열 묶음 괄호 · 왼쪽 바깥 라벨 · 두 표 나란히 (2026-12-09).

🔴 새 키가 없으면 지금과 **바이트가 같다** — `golden_elem_table_chart.json` 은 고치기 전에 뽑았다.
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
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_table_chart.json").read_text(encoding="utf-8"))
HEAD = ["만", "천", "백", "십", "일"]


def draw(kind="table", **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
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


class SharedLane(unittest.TestCase):
    def test_five_adjacent_arrows_share_one_column(self):
        rows = [["1", "0", "0", "0", "0"]] * 6
        arrows = [{"from": r, "to": r + 1, "label": f"설명{r}"} for r in range(1, 6)]
        svg = draw(headers=HEAD, rows=rows, maxWidth=340, rowArrowLane="shared", rowArrows=arrows)
        t = texts(svg)
        self.assertEqual(len({t[f"설명{r}"].get("x") for r in range(1, 6)}), 1)

    def test_shared_lane_rejects_overlap_and_separate_keeps_four(self):
        rows = [["1"] * 5] * 6
        with self.assertRaisesRegex(ValueError, "겹치지"):
            draw(headers=HEAD, rows=rows, rowArrowLane="shared",
                 rowArrows=[{"from": 1, "to": 3, "label": "a"}, {"from": 2, "to": 4, "label": "b"}])
        with self.assertRaisesRegex(ValueError, "네 개"):
            draw(headers=HEAD, rows=rows, rowArrows=[{"from": r, "to": r + 1, "label": "a"} for r in range(1, 6)])


class BracesAndStarts(unittest.TestCase):
    def test_column_braces_under_groups(self):
        svg = draw(headers=["조", "천억", "백억", "십억", "억"], rows=[["5", "0", "7", "2", "0"]],
                   columnBraces=[{"from": 0, "to": 0, "label": "조"}, {"from": 1, "to": 4, "label": "억"}])
        braces = [p for p in tags(svg, "path") if "Q" in p.get("d", "")]
        self.assertEqual(len(braces), 2)
        labels = [t for t in tags(svg, "text") if t.text in ("조", "억")]
        self.assertEqual(len(labels), 4)  # 머리 둘 + 괄호 라벨 둘
        self.assertGreater(float(labels[-1].get("y")), float(labels[0].get("y")) + 40)

    def test_row_start_labels_sit_left_of_table(self):
        svg = draw(headers=HEAD, rows=[["", "9", "4", "0", "0"], ["", "", "", "", ""]],
                   rowStartLabels=["940000", ""], maxWidth=300)
        t = texts(svg)
        first_cell = min(float(r.get("x")) for r in tags(svg, "rect"))
        self.assertEqual(t["940000"].get("text-anchor"), "end")
        self.assertLessEqual(float(t["940000"].get("x")), first_cell)
        with self.assertRaisesRegex(ValueError, "rowStartLabels"):
            draw(headers=HEAD, rows=[["1"] * 5], rowStartLabels=["a", "b"])


class StackRow(unittest.TestCase):
    def test_two_tables_side_by_side_in_480(self):
        table = {"headers": ["백만", "십만", "만", "천", "백", "십", "일"], "maxWidth": 232,
                 "rows": [["1", "9", "4", "0", "0", "0", "0"], [""] * 7], "rowStartLabels": ["1940000", ""]}
        svg = draw("tableStack", layout="row", tables=[table, table])
        width = float(ElementTree.fromstring(svg).get("viewBox").split()[2])
        self.assertLessEqual(width, 480)
        starts = sorted(float(t.get("x")) for t in tags(svg, "text") if t.text == "1940000")
        self.assertGreater(starts[1] - starts[0], 200)
        with self.assertRaisesRegex(ValueError, "layout"):
            draw("tableStack", layout="grid", tables=[table, table])


if __name__ == "__main__":
    unittest.main()
