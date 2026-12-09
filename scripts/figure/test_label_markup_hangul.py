"""v2 라벨의 한글은 똑바로 선다 — 수식 변수(라틴 소문자 · 그리스)만 기울인다 (2026-12-09).

초6 2-4-4 f1 «양 끝 두 수» 가 글자마다 font-style="italic" 으로 나가 지면에서 기울었다.
"""
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.label_markup import label_pieces_svg  # noqa: E402


class HangulUpright(unittest.TestCase):
    def test_hangul_is_not_italic(self):
        svg = label_pieces_svg("양 끝 두 수", 16.8)
        self.assertNotIn('font-style="italic"', svg)

    def test_variable_beside_hangul_stays_italic(self):
        svg = label_pieces_svg("처음 x칸", 16.8)
        self.assertEqual(svg.count('font-style="italic"'), 1)
        self.assertIn(">x<", svg)


if __name__ == "__main__":
    unittest.main()
