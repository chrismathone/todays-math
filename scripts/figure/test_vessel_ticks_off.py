"""vesselRow 비커의 선택 키 ticks: false — 기본 4등분 눈금(왼쪽 짧은 선 셋)을 빼고 그린다(2026-12-09).

눈금을 큰 눈금 다섯 · 오른쪽에 두는 문항(초3 2-5-2 f1)은 assetScene 이 inset 둘레에 눈금을 덧그린다.
"""
import re
import unittest

from elementary import render_elementary


def spec(**extra):
    return {"version": "elem-1", "kind": "vesselRow", "items": [{"shape": "beaker", "level": 1, "shade": "light", **extra}]}


def tick_lines(svg):
    return [l for l in re.findall(r"<line [^>]*>", svg) if 'stroke-width="0.8"' in l]


class BeakerTicksOff(unittest.TestCase):
    def test_default_has_ticks_and_is_unchanged(self):
        self.assertEqual(len(tick_lines(render_elementary(spec()))), 3)

    def test_ticks_false_drops_them_only(self):
        on, off = render_elementary(spec()), render_elementary(spec(ticks=False))
        self.assertEqual(tick_lines(off), [])
        self.assertEqual(re.sub(r"<line [^>]*stroke-width=\"0.8\"[^>]*>", "", on), off)

    def test_ticks_must_be_bool_and_beaker(self):
        for bad in (spec(ticks=1), {"version": "elem-1", "kind": "vesselRow", "items": [{"shape": "cup", "ticks": False}]}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                render_elementary(bad)


if __name__ == "__main__":
    unittest.main()
