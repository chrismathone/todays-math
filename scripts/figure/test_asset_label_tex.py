"""assetScene 라벨의 $ — 지면 조판은 라벨 «전체»가 $…$ 일 때만 수식으로 읽는다.
«약 $1\\,\\mathrm{km}$» 처럼 글 속에 섞인 $ 는 TeX 원문이 그대로 찍혔다(e3 1-5-3 f2, 리드 2026-12-09).
그런 라벨은 엔진이 던진다 — 글로 쓰거나(«약 1 km») 라벨 전체를 수식으로."""
import unittest

from figure_assets import render_asset_scene

BASE = {"version": "elem-1", "kind": "assetScene", "canvas": [240, 120],
        "items": [{"asset": "cup-cylinder", "x": 10, "y": 10, "w": 30}]}


def scene(text):
    return render_asset_scene({**BASE, "labels": [{"x": 120, "y": 100, "text": text}]})


class LabelDollar(unittest.TestCase):
    def test_mixed_dollar_throws(self):
        for bad in ("약 $1\\,\\mathrm{km}$", "$1$ 칸", "가격 $", "$a$ 와 $b$"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                scene(bad)

    def test_whole_math_and_plain_text_pass(self):
        for ok in ("$2\\,\\mathrm{kg}\\ 690\\,\\mathrm{g}$", "약 1 km", "3 L 650 mL", "(가)"):
            with self.subTest(ok=ok):
                self.assertIn("<text", scene(ok))


if __name__ == "__main__":
    unittest.main()
