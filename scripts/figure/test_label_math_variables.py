"""물러선 라벨 조판 — `$…$` 안의 소문자 이어짐은 변수 곱(기울임)이다 (2026-12-19 스캔 다시 그리기 9차).

TS `labelTex.toTex` 와 같은 규칙: 수식 안에서는 단위 · 함수 낱말(`_MATH_WORDS`)만 정자체, `$` 없는 글은 예전대로.
"""
import unittest

from engine_path import ensure_on_path

ensure_on_path()
from core.label_markup import parse_label  # noqa: E402


def runs(label):
    return [(p.text, p.italic) for p in parse_label(label)]


class MathVariables(unittest.TestCase):
    def test_lowercase_product_in_math_is_italic(self):
        self.assertIn(("ax", True), runs("$y=ax$"))
        self.assertNotIn(("ax", False), runs("$y=ax$"))

    def test_units_in_math_stay_upright(self):
        for label in ("$5cm$", "$5 cm$", "$x cm$"):
            with self.subTest(label=label):
                self.assertFalse(any("cm" in t and i for t, i in runs(label)))

    def test_plain_text_labels_are_unchanged(self):
        self.assertTrue(any("ax" in t and not i for t, i in runs("y=ax")))
        self.assertEqual(runs("5 cm"), [("5 cm", False)])


if __name__ == "__main__":
    unittest.main()
