"""columnOp 엔진 6차 B3 (2026-12-09) — 단위 세로셈(시간 · 분 · 초 / L · mL / kg · g).

초3 1-5-5 f2 · 1-5-6 f1 · 2-5-3 f2(왼쪽) · 2-5-6 f2(왼쪽). 칸 머리가 단위이고 칸마다 여러 자리 수 — 수는 칸의 오른쪽 끝에 맞춘다.
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import elementary  # noqa: E402


def render(**k):
    return elementary.render_elementary({"version": "elem-1", "kind": "columnOp", **k})


class Units(unittest.TestCase):
    def test_time_add(self):
        svg = render(units=["시간", "분", "초"], top=["1", "37", "48"], op="+", bottom=["2", "25", "36"], boxes=[0, 1])
        for t in ("시간", "분", "초", "37", "48", "25", "36"):
            self.assertIn(f">{t}</text>", svg)
        self.assertEqual(svg.count('stroke-dasharray="2 1.5"'), 2)      # 점선 받아올림 칸 둘
        self.assertEqual(len(re.findall(r'<rect [^>]*data-unit-answer', svg)), 0)
        # 같은 칸의 위 · 아래 수는 오른쪽 끝이 같다.
        xs = dict(re.findall(r'<text x="([\d.]+)"[^>]*text-anchor="end"[^>]*>(\d+)</text>', svg)[i][::-1]
                  for i in range(6))
        self.assertEqual(xs["48"], xs["36"])
        self.assertEqual(xs["37"], xs["25"])

    def test_liquid_head_math(self):
        svg = render(units=["$\\mathrm{L}$", "$\\mathrm{mL}$"], top=["7", "240"], op="−", bottom=["2", "670"], boxes=[0, 1])
        self.assertIn(">$\\mathrm{mL}$</text>", svg)

    def test_rejects(self):
        with self.assertRaises(ValueError):    # 칸 수가 다르다
            render(units=["분", "초"], top=["9", "14", "1"], op="−", bottom=["2", "46"])
        with self.assertRaises(ValueError):    # 숫자가 아니다
            render(units=["분", "초"], top=["9", "1a"], op="−", bottom=["2", "46"])
        with self.assertRaises(ValueError):    # boxes 범위
            render(units=["분", "초"], top=["9", "14"], op="−", bottom=["2", "46"], boxes=[2])
        with self.assertRaises(ValueError):    # 다른 꾸밈과 함께 쓰지 않는다
            render(units=["분", "초"], top=["9", "14"], op="−", bottom=["2", "46"], heads=2)


if __name__ == "__main__":
    unittest.main()
