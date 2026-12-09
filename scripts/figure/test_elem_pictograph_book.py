"""pictograph 교과서 꼴(엔진 5차 2026-12-09, 초3 2-6) — 에셋 아이콘 · 큰·작은 두 단위 · 제목 · 설명 상자 · 줄 이름 칸."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402

BASE = {"version": "elem-1", "kind": "pictograph", "icon": "bicycle", "unit": 1, "bigUnit": 10, "unitName": "대",
        "columns": ["대여소", "자전거 수"]}


def render(**kw):
    return elementary.render_elementary({**BASE, **kw})


class Book(unittest.TestCase):
    def test_old_unchanged_path(self):
        svg = elementary.render_elementary({"version": "elem-1", "kind": "pictograph", "unit": 2,
                                            "items": [{"label": "가", "count": 3}]})
        self.assertIn("□ = 2", svg)

    def test_split_big_small(self):
        svg = render(items=[{"label": "호숫가", "count": 87}], legend=False)
        self.assertEqual(svg.count("<g transform"), 15)  # 큰 8 + 작은 7

    def test_legend_and_title(self):
        svg = render(items=[{"label": "정문", "count": 90}], title="제목")
        self.assertIn(">10대<", svg)
        self.assertIn(">1대<", svg)
        self.assertIn(">제목<", svg)
        self.assertEqual(svg.count("<g transform"), 9 + 2)

    def test_empty_rows_blank_title_example_beside(self):
        svg = render(icon="train-front", items=[{"label": "가"}, {"label": "나"}], blankTitle=True,
                     legendText={"big": "□대", "small": "□대"}, example={"caption": "예", "label": "가", "count": 56},
                     beside={"kind": "table", "headers": ["역", "가"], "rows": [["수", "56"]]}, width=480)
        self.assertEqual(svg.count(">□대<"), 2)
        self.assertEqual(svg.count("<g transform"), 1 + 2 + 11 + 2)  # 표 · 빈 틀 설명 · 예 줄 · 예 설명

    def test_rejects(self):
        with self.assertRaises(ValueError):
            render(items=[{"label": "가", "count": 87}], title="a", blankTitle=True)
        with self.assertRaises(ValueError):
            render(items=[{"label": "가", "count": 7}], bigUnit=15, unit=2)
        with self.assertRaises(ValueError):
            elementary.render_elementary({"version": "elem-1", "kind": "pictograph", "unit": 1, "bigUnit": 10,
                                          "items": [{"label": "가", "count": 3}]})


if __name__ == "__main__":
    unittest.main()
