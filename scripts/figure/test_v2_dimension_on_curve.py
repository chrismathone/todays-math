"""v2 치수 `label_at: "on"` — 값이 곡선 가운데를 끊고 앉되 **양쪽 팔이 보인다**(2026-12-18 스캔 다시 그리기).

짧은 현(4 cm 값 ≈ 35px 인데 현 37px)에서 원본 꼴(`stroke: "dot"`) 곡선이 값 글자 테두리에 지워져
끝의 점 한두 개만 남던 흠. 원본은 곡선이 값을 감싸고 양 끝이 꼭짓점까지 보인다.
`"on"` 은 휨(`bow` 를 안 주면 사다리) · 값 자리(곡선 위 t) · 법선 비킴(걸친 채로만)을 엔진이 함께 골라,
곡선이 값 상자에 한 번 들었다 나오고 그 앞뒤 팔이 둘 다 `_DIMENSION_ON_MIN_ARM` 이상인 자리에 앉힌다.
틈은 곡선이 값 상자에 드나드는 자리 그대로 낸다. 주지 않으면 출력은 종전 그대로다.
"""

import math
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core import figure_scene  # noqa: E402
from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, compile_figure_spec, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)
MIN_ARM = getattr(figure_scene, "_DIMENSION_ON_MIN_ARM", 8.0)


def short_side(**dimension):
    """직각이등변삼각형의 짧은 토막 E–A(≈ 37px) 에 «4 cm» — J20502-A38 꼴."""
    d = {"points": ["E", "A"], "label": "4 cm", "stroke": "dot"}
    d.update(dimension)
    return {
        "version": 2,
        "points": {"A": [77.17, 16.54], "B": [14.17, 79.54], "C": [140.17, 79.54],
                   "E": [51.19, 42.52], "D": [51.19, 79.54]},
        "segments": {"BE": ["B", "E"], "EA": ["E", "A"], "AC": ["A", "C"], "BD": ["B", "D"],
                     "DC": ["D", "C"], "ED": ["E", "D"], "EC": ["E", "C"]},
        "dimensions": {"d": d},
        "labels": {"A": "A", "B": "B", "C": "C", "D": "D",
                   "E": {"text": "E", "dx": -12, "dy": -2}},
    }


def layout_of(spec, name="d"):
    return compile_figure_spec(spec).resolve().dimension_layouts[name]


def quad_point(layout, t):
    s, c, e = layout.start, layout.control, layout.end
    mt = 1.0 - t
    return (mt * mt * s.x + 2 * mt * t * c.x + t * t * e.x,
            mt * mt * s.y + 2 * mt * t * c.y + t * t * e.y)


def arc_length(layout, t0, t1, steps=400):
    pts = [quad_point(layout, t0 + (t1 - t0) * i / steps) for i in range(steps + 1)]
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def center_off_curve(layout):
    box = layout.label_box
    center = ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
    return min(math.dist(center, quad_point(layout, i / 400)) for i in range(401))


def inside(box, xy):
    return box[0] <= xy[0] <= box[2] and box[1] <= xy[1] <= box[3]


def dimension_path(svg):
    return re.findall(r'<path d="([^"]+)" fill="none"[^>]*stroke-dasharray="0 2\.1"', svg)


class OnCurveLabelTest(unittest.TestCase):
    def test_short_side_keeps_both_arms(self):
        lay = layout_of(short_side(label_at="on"))
        self.assertIsNotNone(lay.gap)
        left, right = lay.gap
        self.assertGreaterEqual(arc_length(lay, 0.0, left), MIN_ARM - 0.5, "시작 쪽 팔이 짧다")
        self.assertGreaterEqual(arc_length(lay, right, 1.0), MIN_ARM - 0.5, "끝 쪽 팔이 짧다")
        # 값은 곡선 «위»: 틈 안쪽 곡선은 값 상자 안, 틈 밖 곡선은 상자 밖
        self.assertTrue(inside(lay.label_box, quad_point(lay, (left + right) / 2)))
        self.assertFalse(inside(lay.label_box, quad_point(lay, left - 0.02)))
        self.assertFalse(inside(lay.label_box, quad_point(lay, right + 0.02)))

    def test_svg_has_two_arms_reaching_the_vertices(self):
        spec = short_side(label_at="on")
        svg = render_figure_spec(spec)
        [d] = dimension_path(svg)
        self.assertEqual(d.count("M "), 2, "틈 하나로 갈린 두 팔")
        lay = layout_of(spec)
        nums = [float(v) for v in re.findall(r"-?[\d.]+", d)]
        ends = [(nums[4], nums[5]), (nums[10], nums[11])]  # 각 팔의 끝 = 꼭짓점
        tx = ends[0][0] - lay.start.x
        ty = ends[0][1] - lay.start.y
        self.assertAlmostEqual(ends[1][0] - tx, lay.end.x, places=2)
        self.assertAlmostEqual(ends[1][1] - ty, lay.end.y, places=2)

    def test_default_still_swallows_the_short_curve(self):
        # 대조 — 같은 그림에서 값 자리를 주지 않으면 종전 틈(현에 비춘 폭)으로 팔이 거의 없다.
        lay = layout_of(short_side(bow=0.25))
        self.assertIsNone(lay.gap)
        svg = render_figure_spec(short_side(bow=0.25))
        [d] = dimension_path(svg)
        nums = [float(v) for v in re.findall(r"-?[\d.]+", d)]
        arm = math.dist((nums[0], nums[1]), (nums[4], nums[5]))
        self.assertLess(arm, MIN_ARM, "종전 틈이 짧은 현의 팔을 거의 다 지운다(이 시험의 전제)")

    def test_given_bow_is_kept(self):
        lay = layout_of(short_side(label_at="on", bow=0.5))
        chord = math.dist((lay.start.x, lay.start.y), (lay.end.x, lay.end.y))
        apex = quad_point(lay, 0.5)
        mid = ((lay.start.x + lay.end.x) / 2, (lay.start.y + lay.end.y) / 2)
        self.assertAlmostEqual(math.dist(apex, mid) / chord, 0.5, places=3)

    def test_engine_picks_a_bow_when_not_given(self):
        lay = layout_of(short_side(label_at="on"))
        chord = math.dist((lay.start.x, lay.start.y), (lay.end.x, lay.end.y))
        apex = quad_point(lay, 0.5)
        mid = ((lay.start.x + lay.end.x) / 2, (lay.start.y + lay.end.y) / 2)
        bow = math.dist(apex, mid) / chord
        self.assertTrue(any(abs(bow - b) < 1e-3 for b in figure_scene._DIMENSION_ON_BOWS), bow)

    def test_long_side_on_curve_gap_is_tight(self):
        # 긴 현에서도 틈은 값 상자만큼 — 종전 «현에 비춘 폭»(세로 변의 가로 글자면 넓다)이 아니다.
        spec = short_side(label_at="on")
        spec["dimensions"]["d"]["points"] = ["B", "C"]
        spec["dimensions"]["d"]["side"] = "right"
        spec.pop("labels")
        lay = layout_of(spec)
        left, right = lay.gap
        self.assertTrue(inside(lay.label_box, quad_point(lay, (left + right) / 2)))
        self.assertFalse(inside(lay.label_box, quad_point(lay, left - 0.01)))
        self.assertFalse(inside(lay.label_box, quad_point(lay, right + 0.01)))

    def test_on_center_box_center_is_on_the_curve(self):
        # "on_center" — 값은 곡선이 끊긴 자리에 앉는다 — 법선으로 비켜 곡선 밖에 뜨지 않는다
        # (J20504-A32 «4 cm»).
        for figure in (short_side(label_at="on_center"),
                       short_side(label_at="on_center", bow=0.85)):
            lay = layout_of(figure)
            self.assertLess(center_off_curve(lay), 0.6)
            left, right = lay.gap
            self.assertLess(left, lay.label_t)
            self.assertGreater(right, lay.label_t)

    def test_on_center_with_no_room_is_refused_not_shifted(self):
        # 이 휨에서는 값 중심을 곡선 위에 두면 팔이 안 남는다 — 비켜 앉히지 않고 거절한다.
        with self.assertRaises(REJECTED):
            render_figure_spec(short_side(label_at="on_center", bow=0.35))

    def test_on_keeps_its_old_shifted_form(self):
        # "on" 은 검수를 지난 그림 때문에 옛 꼴 그대로다 — 같은 휨에서 법선으로 비켜 선다.
        lay = layout_of(short_side(label_at="on", bow=0.35))
        self.assertGreater(center_off_curve(lay), 2.0)

    def test_on_needs_a_label(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(short_side(label_at="on", label=None, tick=True))


if __name__ == "__main__":
    unittest.main()
