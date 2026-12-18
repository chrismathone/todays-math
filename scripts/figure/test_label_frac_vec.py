"""v2 라벨의 쌓는 분수 `\\frac` · `\\dfrac` · `\\tfrac` 와 글자 위 화살표 `\\vec` · `\\overrightarrow`
(2026-12-19 스캔 다시 그리기 8차 — HAL0203-A23 · HAL0212-A41 `y=\\frac{1}{2}x`, HGE0304-A21 `\\vec{a}`).

지면 조판은 MathJax(`data-mj`), 자리 잡기는 TS 가 잰 `label_metrics`. 파이썬은 받기만 하고,
잰 치수가 없을 때 위아래로 높은 어림 상자를 내며, 물러선 글은 `(a)/(b)` 로 편다(괄호로 뜻이 같다).
분수 · 화살표가 없는 라벨의 상자와 글은 예전 그대로다.
"""

import copy
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import _text_box, compile_figure_spec, render_figure_spec  # noqa: E402
from core.label_markup import (  # noqa: E402
    LabelMarkupError, label_extent_em, label_pieces_svg, parse_label)


class Parse(unittest.TestCase):
    def test_fracs_flatten_with_parentheses(self):
        text = "".join(p.text for p in parse_label(r"$y=\frac{1}{2}x$"))
        self.assertEqual(text, "y=(1)/(2)x")
        self.assertEqual("".join(p.text for p in parse_label(r"$\dfrac{a+b}{c}$")), "(a+b)/(c)")
        self.assertEqual("".join(p.text for p in parse_label(r"$\tfrac12$")), "(1)/(2)")
        self.assertEqual("".join(p.text for p in parse_label(r"$\frac{\frac{1}{2}}{3}$")),
                         "((1)/(2))/(3)")

    def test_arrows(self):
        (piece,) = parse_label(r"$\vec{a}$")
        self.assertTrue(piece.arrow and piece.italic)
        (piece,) = parse_label(r"$\vec b$")
        self.assertTrue(piece.arrow)
        pieces = parse_label(r"$\overrightarrow{AB}+c$")
        self.assertEqual([(p.text, p.arrow) for p in pieces], [("AB", True), ("+", False), ("c", False)])
        self.assertIn("a\u20d7", label_pieces_svg(r"$\vec{a}$", 12))

    def test_still_refuses_unknown_and_broken(self):
        for bad in (r"$\frac{1}$", r"$\frac{1{2}$", r"$\sqrt[3]{x}\hat{x}$"):
            with self.assertRaises(LabelMarkupError):
                parse_label(bad)


class Extent(unittest.TestCase):
    def test_none_without_frac_or_arrow(self):
        for plain in ("A", "$y=2x$", r"$\overline{AB}$", "3 cm"):
            self.assertIsNone(label_extent_em(plain))

    def test_heights_follow_mathjax(self):
        w, a, d = label_extent_em(r"$\dfrac{1}{2}$")
        self.assertAlmostEqual(a, 1.37)
        self.assertAlmostEqual(d, 0.70)
        self.assertAlmostEqual(w, 0.74)
        w, a, d = label_extent_em(r"$y=\frac{1}{2}x$")
        self.assertAlmostEqual((a, d), (0.87, 0.35))
        self.assertGreater(label_extent_em(r"$\overrightarrow{AB}$")[1], 1.5)
        self.assertAlmostEqual(label_extent_em(r"$\vec{a}$")[1], 1.10)

    def test_box_uses_extent_without_metrics_and_metrics_win(self):
        box = _text_box(0, 0, r"$\dfrac{1}{2}$", 10)
        self.assertAlmostEqual(box[1], -13.7)
        self.assertAlmostEqual(box[3], 7.0)
        box = _text_box(0, 0, r"$\dfrac{1}{2}$", 10, {r"$\dfrac{1}{2}$": (0.94, 1.342, 0.686)})
        self.assertAlmostEqual(box[1], -13.42)
        plain = _text_box(0, 0, "AB", 10)
        self.assertAlmostEqual(plain[1], -7.5)      # 예전 어림 그대로


LINES = {
    "version": 2,
    "points": {"O": [42, 165], "Xl": [5, 165], "Xr": [212, 165], "Yb": [42, 205], "Yt": [42, 5],
               "L1a": [22, 205], "L1b": [122, 5], "L2a": [5, 177.3333333], "L2b": [210, 109]},
    "segments": {"ax": {"p1": "Xl", "p2": "Xr", "arrows": "end"}, "ay": {"p1": "Yb", "p2": "Yt", "arrows": "end"},
                 "l1": ["L1a", "L1b"], "l2": ["L2a", "L2b"]},
    "labels": {"L2b": {"text": r"$y=\dfrac{1}{3}x$", "dx": -10, "dy": -24}},
}


class Scene(unittest.TestCase):
    def test_frac_label_renders_with_mj_and_tall_box(self):
        svg = render_figure_spec(LINES)
        self.assertIn(r'data-mj="$y=\dfrac{1}{3}x$"', svg)
        scene = compile_figure_spec(LINES)
        box = scene.resolve().label_boxes["L2b"]
        self.assertGreater(box[3] - box[1], 1.9 * scene.style.font_size)

    def test_vec_label_renders(self):
        spec = copy.deepcopy(LINES)
        spec["labels"]["L2b"]["text"] = r"$\vec{a}$"
        self.assertRegex(render_figure_spec(spec), re.escape(r'data-mj="$\vec{a}$"'))


if __name__ == "__main__":
    unittest.main()
