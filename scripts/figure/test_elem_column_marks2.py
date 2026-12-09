"""columnOp 엔진 6차 B2+B5 (2026-12-09) — 점선 올림 칸 · 소수 세로셈 · 자리 금 · 오른쪽 차례 글 · 답 칸 나눔 · 옅은 숫자.

초3 1-4-4 f2 · 1-4-5 f2 · 2-1-2 f2 · 2-1-3 f2 · 초4 2-3-4~7 f2. 새 키가 없으면 옛 그림 그대로(해시 시험은 따로).
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import elementary  # noqa: E402


def render(**k):
    return elementary.render_elementary({"version": "elem-1", "kind": "columnOp", **k})


class Marks2(unittest.TestCase):
    def test_dashed_box(self):
        svg = render(top="17", op="×", bottom="4", marks=[{"place": "tens", "box": True, "dashed": True}])
        self.assertRegex(svg, r'<path d="M[^"]*Z" fill="none" stroke="#a4384b"[^>]*stroke-dasharray="2 1.5"')
        plain = render(top="17", op="×", bottom="4", marks=[{"place": "tens", "box": True}])
        self.assertNotIn("stroke-dasharray", plain)
        with self.assertRaises(ValueError):
            render(top="17", op="×", bottom="4", marks=[{"place": "tens", "text": "1", "dashed": True}])

    def test_decimal_point_column(self):
        svg = render(top="6.52", op="−", bottom="2.37", decimals=2,
                     marks=[{"place": "tenths", "box": True, "dashed": True},
                            {"place": "hundredths", "box": True, "dashed": True}])
        dots = re.findall(r'<text x="([\d.]+)"[^>]*>\.</text>', svg)
        self.assertEqual(len(dots), 2)          # 윗수 · 아랫수의 소수점
        self.assertEqual(dots[0], dots[1])     # 세로 한 줄
        # 숫자 칸에 점이 자리를 먹지 않는다 — 숫자는 여섯(6 5 2 · 2 3 7).
        digits = re.findall(r'font-weight="700"[^>]*>(\d)</text>', svg)
        self.assertEqual(sorted(digits), sorted("652237"))
        with self.assertRaises(ValueError):    # 소수 자리 수가 decimals 와 다르다
            render(top="6.5", op="−", bottom="2.37", decimals=2)
        with self.assertRaises(ValueError):    # decimals 없이 점
            render(top="6.5", op="−", bottom="2.3", heads=0, lines=True)

    def test_lines_notes_answer_muted(self):
        svg = render(top="67", op="×", bottom="70", lines=True, answer=0, muted=["b1"],
                     notes=["① $67\\times7$", "② $10$배"],
                     marks=[{"place": "tens", "box": True, "dashed": True}])
        self.assertEqual(svg.count('stroke="#646464" stroke-width="0.6"/>'), 1)   # 두 자리 사이 금 하나
        # 글과 수식이 섞인 줄은 조각으로 — 수식 조각만 따로 조판된다.
        self.assertIn(">①</text>", svg)
        self.assertIn(">$67\\times7$</text>", svg)
        self.assertIn(">배</text>", svg)
        self.assertIn('fill="#646464" data-figure-tone="muted"', svg)
        cells = render(top="38", op="×", bottom="7", answer=3, marks=[{"place": "tens", "box": True, "dashed": True}])
        self.assertEqual(len(re.findall(r'<rect [^>]*width="16" height="18" rx="2"', cells)), 3)
        with self.assertRaises(ValueError):
            render(top="38", op="×", bottom="7", answer=5)
        with self.assertRaises(ValueError):
            render(top="38", op="×", bottom="7", notes=["a", "b", "c", "d"])
        with self.assertRaises(ValueError):
            render(top="38", op="×", bottom="7", muted=["x9"])


if __name__ == "__main__":
    unittest.main()


class Order(unittest.TestCase):
    """B1 — 곱하는 차례 «①②③» 를 칸 위에(자리 머리가 있으면 그 위에)."""

    def test_order_above_heads(self):
        svg = render(top="124", op="×", bottom="2", heads=3, lines=True, answer=3, order=3)
        ys = {t: float(y) for y, t in re.findall(r'<text x="[\d.]+" y="([\d.]+)"[^>]*>([①②③백십일])</text>', svg)}
        self.assertEqual(set(ys), set("①②③백십일"))
        self.assertLess(ys["①"], ys["일"])                  # 차례가 머리 위
        xs = {t: float(x) for x, t in re.findall(r'<text x="([\d.]+)"[^>]*>([①②③백십일])</text>', svg)}
        self.assertEqual(xs["①"], xs["일"])
        self.assertEqual(xs["③"], xs["백"])

    def test_order_without_heads_and_rejects(self):
        svg = render(top="41", op="×", bottom="2", lines=True, order=2)
        self.assertIn(">②</text>", svg)
        with self.assertRaises(ValueError):
            render(top="41", op="×", bottom="2", order=5)
