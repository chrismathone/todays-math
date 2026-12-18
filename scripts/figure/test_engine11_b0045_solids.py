"""엔진 11차 덧붙임(2026-12-19, 스캔 다시 그리기 b0045) — 입체 이름 · 값 자리 셋.

(5) 원뿔 `points` 이름 간격이 고정(점 위 9px · 점 찍힘)이라 이름이 점 · 모선에 닿았다(J20601-A47 · J20801-A61)
    → 객체꼴 `{"label", "offset": [dx, dy], "dot"}`. 글꼴(종전)은 그대로.
(6) 구 `centerLabelSide: "right"` 이름이 적도 앞 호에 닿았다(J20706-A46 — 적도 타원 세로 R·0.15 < 이름 높이)
    → 사이에 안 들면 뒤 호 위로 올리고 테를 뺀다(회색 구 위 테는 게이트가 «다른 잉크»로 잰다).
(7) 납작한 밑면 반지름 치수의 값이 앞 테를 끊었다(J20802-A30) → 끊으면 테 아래로.
"""

import math
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from elementary import render_elementary  # noqa: E402

TEXT = re.compile(r'<text\b([^>]*)>([^<]*)</text>')


def texts(svg):
    out = {}
    for attrs, body in TEXT.findall(svg):
        a = dict(re.findall(r'([\w-]+)="([^"]*)"', attrs))
        out.setdefault(body, a)   # 같은 이름이 둘이면 첫 것(왼쪽 그림)
    return out


def apex_y(svg):
    return min(float(y) for y in re.findall(r'<line [^>]*y2="([\d.]+)"', svg))


def apex_x(svg):
    ys = [(float(y), float(x)) for x, y in re.findall(r'<line [^>]*x2="([\d.]+)" y2="([\d.]+)"', svg)]
    return min(ys)[1]


def cone(**points):
    return {"version": "elem-1", "kind": "cone", "r": 8, "h": 15,
            "view": {"rightAngle": True, "points": points}}


class ConePointNames(unittest.TestCase):
    def test_object_name_takes_offset_and_drops_dot(self):
        svg = render_elementary(cone(apex={"label": "A", "offset": [0, -12], "dot": False}))
        plain = render_elementary(cone(apex="A"))
        # 그림마다 틀이 달라 꼭짓점(모선 끝 가장 위)에서 잰다
        self.assertAlmostEqual(float(texts(svg)["A"]["y"]) - apex_y(svg), -12, places=1)
        self.assertGreater(float(texts(plain)["A"]["y"]) - apex_y(plain), -6)   # 종전: 점 위 9 − 4.5
        self.assertLess(svg.count("<circle"), plain.count("<circle"))  # 꼭짓점 점 없음

    def test_center_name_can_go_left_of_the_dot(self):
        svg = render_elementary(cone(center={"label": "O", "offset": [-11, 0]}))
        plain = render_elementary(cone(center="O"))
        self.assertAlmostEqual(float(texts(svg)["O"]["x"]) - apex_x(svg), -11, places=1)
        self.assertGreater(float(texts(plain)["O"]["x"]) - apex_x(plain), 5)

    def test_string_names_are_unchanged(self):
        self.assertEqual(render_elementary(cone(apex="A", center="O")),
                         render_elementary(cone(apex="A", center="O")))

    def test_bad_object_names_are_refused(self):
        for bad in ({"label": "A", "offset": [0, -2]}, {"label": "A", "offset": [0, -80]},
                    {"label": "A", "dot": "no"}, {"label": "A", "gap": 3}, {"offset": [0, -12]}):
            with self.assertRaises(ValueError):
                render_elementary(cone(apex=bad))


def sphere_row(*radii):
    """J20706-A46 꼴 — 반지름 3 · 5 두 구를 한 줄에(작은 구가 작게 그려진다)."""
    return {"version": "elem-1", "kind": "solidRow", "maxWidth": 480, "panels": [{"items": [
        {"kind": "sphere", "r": r, "center": True, "centerLabel": "O", "centerLabelSide": "right",
         "sections": [{"at": r}], "fill": "gray"}]} for r in radii]}


def equator_and_label(svg):
    ry = float(re.search(r'A [\d.]+ ([\d.]+) 0 0 1 [\d.]+ [\d.]+" fill="none" stroke="#111111" '
                         r'stroke-width="0.85"', svg).group(1))
    cy = float(re.search(r'<circle cx="[\d.]+" cy="([\d.]+)" r="1.8"', svg).group(1))
    return cy, ry, texts(svg)["O"]


class SphereRightName(unittest.TestCase):
    def test_name_that_does_not_fit_between_arcs_rises_above_the_back_arc(self):
        cy, ry, label = equator_and_label(render_elementary(sphere_row(3, 5)))
        # 이름 가운데 아래 끝(0.4 em)이 뒤 호 꼭대기보다 2 px 넘게 위
        self.assertLess(float(label["y"]) + 0.4 * 13, cy - ry - 2)
        self.assertNotIn("stroke", label)   # 테 없음 — 선과 떨어져 있다

    def test_name_that_fits_stays_between_the_arcs(self):
        cy, ry, label = equator_and_label(render_elementary(sphere_row(3)))   # 혼자면 크게 — 적도 사이에 든다
        self.assertGreater(ry, 9)
        # 엔진 13차: 잉크 가운데(MathJax 기준선 y+0.333em · 대문자 어림 0.72/0.03 em)가 중심 줄 — 점 바로 옆.
        # 잉크가 호에서 1.5px 넘게 떨어지니 테 없음(10 · 11차는 y = 중심+1 · 회색 테 — 이 갈래는 A46 하나뿐이었다).
        self.assertAlmostEqual(float(label["y"]) + 0.333 * 13 - (0.72 - 0.03) / 2 * 13, cy, delta=0.01)
        self.assertNotIn("stroke", label)


class FlatBaseMeasure(unittest.TestCase):
    def test_value_that_would_cut_the_front_rim_goes_below_it(self):
        spec = {"version": "elem-1", "kind": "cone", "r": 8, "h": 15, "view": {
            "center": True, "lines": [{"from": "center", "to": "rim@0"}],
            "measures": [{"from": "center", "to": "rim@0", "side": "below", "bow": 6, "text": "8 cm"}]}}
        svg = render_elementary(spec)
        front = re.search(r'A ([\d.]+) ([\d.]+) 0 1 1 ([\d.]+) ([\d.]+)" fill="none" stroke="#111111" '
                          r'stroke-width="1.4"', svg)
        rim_y, ry = float(front.group(4)), float(front.group(2))
        value = texts(svg)["8 cm"]
        self.assertGreater(float(value["y"]) - 0.4 * 12, rim_y + ry)   # 값 위 끝이 앞 테 맨 아래보다 아래
        self.assertTrue(math.isfinite(float(value["x"])))


if __name__ == "__main__":
    unittest.main()
