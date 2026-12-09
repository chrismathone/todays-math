"""table 엔진 6차 B6 (2026-12-09) — 칸 사이 금 위의 소수점 · 칸에서 칸으로 비스듬한 화살표.

초4 2-3-1 f2 · 2-3-3 f2(자릿값 표). 새 키가 없으면 옛 표 그대로(해시 시험은 따로).
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import elementary  # noqa: E402

BASE = {"version": "elem-1", "kind": "table", "headers": ["", "일", "소1", "소2"],
        "rows": [["처음", "0", "2", "3"], ["10배", "", "", ""]], "maxWidth": 340}


class TablePoints(unittest.TestCase):
    def test_point_sits_on_column_line(self):
        svg = elementary.render_elementary({**BASE, "points": [[1, 1]]})
        dot = re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="2.2" fill="#111111"', svg)
        self.assertEqual(len(dot), 1)
        lines = {round(float(x), 2) for x in re.findall(r'<line x1="([\d.]+)" y1="[\d.]+" x2="\1"', svg)}
        self.assertIn(round(float(dot[0][0]), 2), lines)   # 일 · 소1 사이 세로 금 위

    def test_cell_arrows(self):
        svg = elementary.render_elementary({**BASE, "cellArrows": [{"from": [1, 2], "to": [2, 1]}, {"from": [1, 3], "to": [2, 2]}]})
        self.assertEqual(svg.count("<polygon"), 2)
        plain = elementary.render_elementary(BASE)
        self.assertEqual(plain.count("<polygon"), 0)

    def test_rejects(self):
        for bad in ({"points": [[1, 3]]}, {"points": [[9, 1]]}, {"cellArrows": [{"from": [1, 2], "to": [1, 2]}]},
                    {"cellArrows": [{"from": [1, 2]}]}):
            with self.assertRaises(ValueError):
                elementary.render_elementary({**BASE, **bad})


if __name__ == "__main__":
    unittest.main()
