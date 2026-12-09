"""assetScene 선택 키 ruler — 물건을 자 위에 대는 그림(크레파스 · 열쇠 · 못 · 컴퍼스)이 같은 자를 쓴다(리드 2026-12-09).

자: 윗변 y, 0 눈금 x, 1 cm = unit. 큰 눈금 0..max · 사이 작은 눈금 10칸(가운데 5 mm 는 조금 길게) · 숫자는 큰 눈금 아래 ·
«cm» 은 자 오른쪽 끝(끄기 cm:false). 장면의 선 · 글로 펴므로 글꼴 · 잉크는 다른 덧그림과 같다.
"""
import re
import unittest

from figure_assets import render_asset_scene
from elementary import validate_elementary

BASE = {"version": "elem-1", "kind": "assetScene", "canvas": [340, 120],
        "items": [{"asset": "cup-cylinder", "x": 10, "y": 10, "w": 30}]}


def scene(**ruler):
    return render_asset_scene({**BASE, "ruler": {"x": 20, "y": 60, "unit": 30, "max": 9, **ruler}})


def lines(svg):
    return [tuple(float(v) for v in m) for m in
            re.findall(r'<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"', svg)]


def texts(svg):
    return re.findall(r"<text[^>]*>([^<]*)</text>", svg)


class RulerTicks(unittest.TestCase):
    def test_tick_count_and_places(self):
        ticks = [l for l in lines(scene()) if l[0] == l[2] and l[1] == 60 and 60 < l[3] < 60 + 30]  # 테의 세로 변 제외
        self.assertEqual(len(ticks), 9 * 10 + 1)
        xs = sorted(l[0] for l in ticks)
        self.assertAlmostEqual(xs[0], 20)
        self.assertAlmostEqual(xs[1], 23)
        self.assertAlmostEqual(xs[-1], 20 + 9 * 30)

    def test_cm_ticks_longest_and_half_cm_longer_than_mm(self):
        by_x = {round(l[0], 2): l[3] - l[1] for l in lines(scene()) if l[0] == l[2] and l[1] == 60}
        cm, half, mm = by_x[20 + 30], by_x[20 + 15], by_x[20 + 3]
        self.assertGreater(cm, half)
        self.assertGreater(half, mm)

    def test_numbers_and_unit(self):
        t = texts(scene())
        for c in range(10):
            self.assertIn(str(c), t)
        self.assertIn("cm", t)

    def test_unit_label_can_be_off(self):
        self.assertNotIn("cm", texts(scene(cm=False)))

    def test_min_start(self):
        t = texts(scene(min=4, max=10))
        self.assertIn("4", t)
        self.assertNotIn("3", t)

    def test_frame_encloses_ticks(self):
        svg = scene()
        frame = [l for l in lines(svg) if l[1] == l[3]]  # 가로 테
        self.assertTrue(any(l[0] < 20 and l[2] > 20 + 9 * 30 for l in frame))


class RulerValidation(unittest.TestCase):
    def test_bad_keys_and_values_throw(self):
        for bad in ({"unit": 0}, {"max": 0}, {"max": 31}, {"min": 5, "max": 5}, {"wat": 1}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                scene(**bad)

    def test_ruler_must_fit_canvas(self):
        with self.assertRaises(ValueError):
            scene(unit=40)  # 20 + 9*40 > 340

    def test_validator_accepts_ruler(self):
        validate_elementary({**BASE, "ruler": {"x": 20, "y": 60, "unit": 30, "max": 9}})

    def test_old_spec_unchanged(self):
        self.assertNotIn("cm", texts(render_asset_scene(BASE)))
        self.assertEqual(render_asset_scene(BASE), render_asset_scene(dict(BASE)))


if __name__ == "__main__":
    unittest.main()
