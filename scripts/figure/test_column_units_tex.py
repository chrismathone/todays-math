"""단위 세로셈의 칸 머리를 `$\\mathrm{g}$` 로 적어도 그림 폭이 «g» 와 같다(2026-12-09).

홑 소문자 «g» 는 지면 조판기에서 변수(기울임)로 나간다 — 정자체로 쓰려면 `$\\mathrm{g}$` 로 적는다.
그런데 넘침 검사가 날 TeX 를 글자로 재서 viewBox 가 128.5 → 162 로 벌어졌다. 머리 칸은 조판된 폭으로 잰다.
"""
import re
import unittest

from elementary import render_elementary


def spec(unit):
    return {"version": "elem-1", "kind": "columnOp", "units": ["kg", unit], "top": ["2", "690"],
            "op": "+", "bottom": ["3", "730"], "boxes": [0]}


class UnitsTexWidth(unittest.TestCase):
    def test_mathrm_head_keeps_width(self):
        plain = render_elementary(spec("g"))
        tex = render_elementary(spec("$\\mathrm{g}$"))
        vb = lambda s: re.match(r'<svg viewBox="([^"]+)"', s).group(1)
        self.assertEqual(vb(plain), vb(tex))
        self.assertIn("$\\mathrm{g}$</text>", tex)

    def test_plain_head_unchanged(self):
        self.assertTrue(render_elementary(spec("g")).startswith('<svg viewBox="0 0 128.5 136"'))


if __name__ == "__main__":
    unittest.main()
