"""assetScene 선택 키 inset {x, y, w, spec} — elem-1 그림 하나를 장면 안 자리에 넣는다(리드 2026-12-09).

두 칸 그림(페인트 통 | 세로셈 · 계량컵 | 세로셈 · 접시저울 위 호박 …)이 장면 하나로 된다.
배율은 1 로 고정 — 넣은 그림의 글자 크기가 따로 그린 그림과 같아야 한다. 자리(w)가 모자라면 줄이지 않고 던진다.
"""
import re
import unittest

from elementary import render_elementary, validate_elementary
from figure_assets import render_asset_scene

COLUMN = {"version": "elem-1", "kind": "columnOp", "top": "3", "op": "+", "bottom": "1"}
BASE = {"version": "elem-1", "kind": "assetScene", "canvas": [340, 160],
        "items": [{"asset": "cup-cylinder", "x": 10, "y": 10, "w": 30}]}


def scene(**inset):
    return render_asset_scene({**BASE, "inset": {"x": 180, "y": 20, "w": 140, "spec": COLUMN, **inset}})


def font_sizes(svg):
    return sorted(set(re.findall(r'font-size="([\d.]+)"', svg)))


def view_w(svg):
    return float(re.match(r'<svg viewBox="0 0 ([\d.]+) ', svg).group(1))


class InsetDraws(unittest.TestCase):
    def test_same_font_size_as_standalone(self):
        alone = render_elementary(COLUMN)
        inner = re.findall(r'font-size="([\d.]+)"[^>]*font-weight="700"', scene())
        self.assertTrue(inner)
        self.assertEqual(set(inner), set(re.findall(r'font-size="([\d.]+)"[^>]*font-weight="700"', alone)))

    def test_centered_in_slot_without_scaling(self):
        alone = render_elementary(COLUMN)
        iw = view_w(alone)
        # 따로 그린 그림의 바깥 rect x=6 → 장면에서는 180 + (140 - iw)/2 + 6
        m = re.search(r'<rect x="([\d.]+)" y="([\d.]+)" width="104" height="94"', scene())
        self.assertIsNotNone(m)
        self.assertAlmostEqual(float(m.group(1)), 180 + (140 - iw) / 2 + 6, places=2)
        self.assertAlmostEqual(float(m.group(2)), 20 + 6, places=2)

    def test_inset_under_items(self):
        svg = scene()
        self.assertLess(svg.index('width="104"'), svg.index("<g transform"))


class InsetValidation(unittest.TestCase):
    def test_slot_too_narrow_throws(self):
        with self.assertRaises(ValueError):
            scene(w=60)

    def test_out_of_canvas_throws(self):
        with self.assertRaises(ValueError):
            scene(x=300)

    def test_nested_scene_and_bad_keys_throw(self):
        for bad in ({"spec": BASE}, {"spec": {"version": "elem-1", "kind": "nope"}}, {"wat": 1}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                scene(**bad)

    def test_validator_accepts_inset(self):
        validate_elementary({**BASE, "inset": {"x": 180, "y": 20, "w": 140, "spec": COLUMN}})


if __name__ == "__main__":
    unittest.main()
