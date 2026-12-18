"""protractor 엔진 5차 (D) 2026-12-09(초4 1-2-2) — 안팎 두 줄 눈금 · 기준 변 왼/오른 · 이름표."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402


def draw(**kw):
    return elementary.render_elementary({"version": "elem-1", "kind": "protractor", "deg": 40, **kw})


class ProtractorBook(unittest.TestCase):
    def test_double_scale(self):
        svg = draw(labels={"center": "중심", "base": "밑금", "inner": "안쪽 눈금", "outer": "바깥쪽 눈금", "angle": "가"})
        self.assertEqual(svg.count(">180<"), 2)
        self.assertEqual(svg.count(">0<"), 2)
        for t in ("중심", "밑금", "안쪽 눈금", "바깥쪽 눈금", "가"):
            self.assertIn(f">{t}<", svg)
        self.assertGreater(svg.count("<line"), 181)

    def test_single_left(self):
        svg = draw(scales="single", base="left", labels={"angle": "나"})
        self.assertEqual(svg.count(">180<"), 1)

    def test_old_bytes(self):
        # 새 키가 없으면 옛 꼴 — 2026-12-17 좌우 여백만 눈금 수까지 줄였다(220 → 188.37 · 교재 칸 판 `test_elem_textbook_fit.py`).
        self.assertIn('viewBox="0 0 188.37 ', draw())

    def test_rejects(self):
        for kw in ({"base": "up"}, {"labels": {"foo": "x"}}, {"scales": "single", "labels": {"inner": "안"}},
                   {"width": 240}, {"labels": {"angle": "$x$"}}):
            with self.assertRaises(ValueError, msg=kw):
                draw(**kw)


if __name__ == "__main__":
    unittest.main()
