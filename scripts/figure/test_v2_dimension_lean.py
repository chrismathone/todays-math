"""v2 치수 `lean`(엔진 11차 2026-12-19, 스캔 다시 그리기 — 남은 치수 자리 셋).

① `lean` — 휨 꼭대기를 현을 따라 민다. 좁은 쐐기(J20602-A38 의 D–C, J20705-A46 의 G–C)에서
   한쪽 팔이 이웃 변(BC)에 묻히던 것을, 꼭대기를 반대 끝으로 밀어 팔을 현 쪽으로 세운다.
② 짧은 현(J10703-A29 축까지 1 cm)의 값 — 새 칸이 아니라 있는 `label_at: [dx, dy]` + v2 `leaders`
   («치수 → 제 곡선»)로 된다는 것을 못 박는다.
`lean` 을 주지 않으면 출력은 바이트까지 그대로다.
"""

import math
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, _polyline_intersects_box, compile_figure_spec,
    render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)
SVG = "{http://www.w3.org/2000/svg}"


def wedge(**dim):
    """A38 꼴 — D 에서 C 로 가는 짧은 치수가 C 의 좁은 쐐기(DC 와 BC 사이)에 든다."""
    return {
        "version": 2,
        "points": {"A": [67.8, 19.8], "E": [190.2, 19.8], "B": [22.8, 147],
                   "C": [226.8, 147], "D": [163.2, 96.1]},
        "segments": {"AE": ["A", "E"], "BC": ["B", "C"], "AB": ["B", "A"],
                     "ED": ["D", "E"], "AC": ["A", "C"]},
        "dimensions": {"dDC": {"points": ["D", "C"], "label": "2 cm", "side": "in",
                               "stroke": "dot", "label_at": "on_center", **dim}},
    }


def layout(spec, name):
    return compile_figure_spec(spec).resolve().dimension_layouts[name]


def arm_angle_above(spec, name, end):
    """끝점 `end`(C) 에서 곡선 팔이 BC(왼쪽 방향) 위로 이루는 각(도) — 음수면 BC 아래로 건넌다."""
    c = layout(spec, name).control
    return math.degrees(math.atan2(-(c.y - end[1]), -(c.x - end[0])))


class Lean(unittest.TestCase):
    def test_lean_lifts_the_arm_off_the_neighbour_side(self):
        # C 에서 BC(왼쪽 방향)와 팔이 이루는 각 — 대칭(0)이면 팔이 BC 쪽으로 눕는다.
        flat = arm_angle_above(wedge(bow=0.3, cross=True), "dDC", (226.8, 147))
        lifted = arm_angle_above(wedge(bow=0.3, lean=-0.4), "dDC", (226.8, 147))
        self.assertLess(flat, 0.0)      # 대칭 곡선은 BC 를 건너 아래에서 C 로 든다
        self.assertGreater(lifted, 3.0)  # 민 곡선은 BC 위에서 C 로 든다

    def test_lean_draws_where_the_symmetric_curve_collides(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(wedge(bow=0.3))
        render_figure_spec(wedge(bow=0.3, lean=-0.4))

    def test_zero_lean_is_byte_identical(self):
        self.assertEqual(render_figure_spec(wedge(bow=0.3, cross=True)),
                         render_figure_spec(wedge(bow=0.3, cross=True, lean=0)))

    def test_bad_lean_is_refused(self):
        for bad in (0.5, -0.41, "x", True):
            with self.assertRaises(REJECTED):
                render_figure_spec(wedge(bow=0.3, lean=bad))


def axis_figure(**dim):
    """A29 꼴 — 직사각형 모서리 D 에서 축 위 Q 까지 짧은 점선(27px), 위는 회전 화살표 자리."""
    return {
        "version": 2,
        "points": {"axT": [123.75, 20.9], "axB": [123.75, 187], "A": [48.4, 62.7],
                   "D": [96.8, 62.7], "C": [96.8, 160.6], "B": [48.4, 160.6],
                   "Q": [123.75, 62.7], "r1": [110, 34], "r2": [138, 34]},
        "segments": {"ax": ["axT", "axB"], "AD": ["A", "D"], "DC": ["D", "C"],
                     "CB": ["C", "B"], "BA": ["B", "A"], "q": {"points": ["D", "Q"], "dash": "4 3"},
                     "rot": ["r1", "r2"]},
        "dimensions": {"d1": {"points": ["D", "Q"], "label": "1 cm", "stroke": "dot",
                              "side": "right", "cross": True, "bow": 0.12, **dim}},
    }


class ShortChordValueOff(unittest.TestCase):
    """J10703-A29 — 짧은 현의 값은 새 칸 없이 이미 된다: `label_at: [dx, dy]` 로 곡선 밖에 두고
    v2 `leaders` 를 «그 치수 → 그 치수»(`from` = 값 글자 · `to` = 곡선 위)로 잇는다."""

    def spec(self):
        spec = axis_figure(label_at=[-28, -22])
        spec["leaders"] = {"L1": {"from": "d1", "to": "d1"}}
        return spec

    def test_value_sits_off_the_curve_with_a_pointer(self):
        lay = layout(self.spec(), "d1")
        self.assertFalse(_polyline_intersects_box(lay.path_samples, lay.label_box))
        root = ElementTree.fromstring(render_figure_spec(self.spec()))
        self.assertTrue([e for e in root.iter(f"{SVG}polygon") if e.get("data-leader") == "L1"])


if __name__ == "__main__":
    unittest.main()
