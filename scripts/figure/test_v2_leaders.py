"""v2 `leaders` — 가는 굽은 지시 화살표(2026-12-18, 스캔 다시 그리기의 «2x° → 각 호» 화살표).

지금까지는 `arcs` + 짧은 `segments.arrows` 로 흉내 냈고 검수에서 같은 흠 둘로 걸렸다:
① 화살대가 도형 선 굵기(1.9)로 두껍다 ② 줄기 끝이 촉 꼭짓점 밖으로 삐져나온다.
여기서 못 박는 것: 줄기는 표시 굵기(`mark_width`) · 촉 꼭짓점은 정확히 `to` ·
줄기는 촉 밑동 한가운데서 끝난다 · 라벨에서 시작하면 라벨 상자에서 틈을 둔다.
"""

import math
import re
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, StyleProfile, compile_figure_spec,
    render_figure_spec)

# 스펙 단계(compile)의 거절은 FigureSpecError, 배치 단계(resolve)의 거절은
# GeometryValidationError 다 — `render_spec.py` 는 둘 다 «그리지 못했다»로 돌려준다.
REJECTED = (FigureSpecError, GeometryValidationError)

SVG = "{http://www.w3.org/2000/svg}"


def base(**extra):
    spec = {
        "version": 2,
        "canvas": [240, 160],
        "points": {"A": [30, 120], "O": [120, 120], "B": [210, 120],
                   "C": [175, 40], "T": [60, 60]},
        "segments": {"AB": ["A", "B"], "OC": ["O", "C"]},
        "angles": {"a": {"vertex": "O", "points": ["B", "C"], "radius": 20}},
    }
    spec.update(extra)
    return spec


def leader_ink(svg):
    """지시 화살표의 잉크 — 줄기(`data-leader` path)와 촉(`data-leader` polygon)."""
    root = ElementTree.fromstring(svg)
    stems = [e for e in root.iter(f"{SVG}path") if e.get("data-leader")]
    heads = [e for e in root.iter(f"{SVG}polygon") if e.get("data-leader")]
    return stems, heads


def path_numbers(d):
    return [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", d)]


def polygon_points(e):
    values = [float(v) for v in re.split(r"[ ,]+", e.get("points").strip())]
    return [(values[i], values[i + 1]) for i in range(0, len(values), 2)]


class LeaderArrowTest(unittest.TestCase):
    def test_tip_is_exactly_on_target_and_stem_stops_at_head_base(self):
        svg = render_figure_spec(base(leaders={
            "L": {"from": "T", "to": "A", "bend": 0.3}}))
        (stem,), (head,) = leader_ink(svg)
        x0, y0, cx, cy, x1, y1 = path_numbers(stem.get("d"))
        tip, left, right = polygon_points(head)
        self.assertAlmostEqual(tip[0], 30, places=2)
        self.assertAlmostEqual(tip[1], 120, places=2)
        # 줄기는 촉 밑동의 **한가운데**에서 끝난다 — 꼭짓점 밖으로 나갈 수 없다.
        mid = ((left[0] + right[0]) / 2, (left[1] + right[1]) / 2)
        self.assertAlmostEqual(x1, mid[0], places=2)
        self.assertAlmostEqual(y1, mid[1], places=2)
        stem_to_tip = math.hypot(tip[0] - x1, tip[1] - y1)
        self.assertGreater(stem_to_tip, 3.0)
        # 줄기 시작은 `from` 점(라벨이 없는 점)
        self.assertAlmostEqual(x0, 60, places=2)
        self.assertAlmostEqual(y0, 60, places=2)

    def test_stem_is_thin_and_head_is_small_and_filled(self):
        style = StyleProfile()
        svg = render_figure_spec(base(leaders={"L": {"from": "T", "to": "A"}}))
        (stem,), (head,) = leader_ink(svg)
        self.assertEqual(float(stem.get("stroke-width")), style.mark_width)
        self.assertLess(float(stem.get("stroke-width")), style.segment_width)
        self.assertEqual(stem.get("fill"), "none")
        self.assertEqual(head.get("fill"), style.stroke)
        tip, left, right = polygon_points(head)
        width = math.hypot(left[0] - right[0], left[1] - right[1])
        length = math.hypot(tip[0] - (left[0] + right[0]) / 2,
                            tip[1] - (left[1] + right[1]) / 2)
        # 도형 선의 화살촉(길이 8 · 폭 7.2)보다 작다.
        self.assertLess(length, 8.0)
        self.assertLess(width, 7.2)
        self.assertGreater(width, 1.5 * style.mark_width)

    def test_head_follows_the_curve_tangent_at_the_tip(self):
        svg = render_figure_spec(base(leaders={
            "L": {"from": "T", "to": "A", "bend": 0.5}}))
        (stem,), (head,) = leader_ink(svg)
        _x0, _y0, _cx, _cy, x1, y1 = path_numbers(stem.get("d"))
        tip, left, right = polygon_points(head)
        # 촉 축은 밑동 가운데 → 꼭짓점. 밑변은 그 축에 수직이다(비뚤어진 촉 없음).
        ax, ay = tip[0] - x1, tip[1] - y1
        bx, by = right[0] - left[0], right[1] - left[1]
        self.assertAlmostEqual(ax * bx + ay * by, 0.0, places=2)

    def test_bend_sign_picks_the_side(self):
        def control(bend):
            svg = render_figure_spec(base(leaders={
                "L": {"from": "T", "to": "A", "bend": bend}}))
            (stem,), _ = leader_ink(svg)
            x0, y0, cx, cy, x1, y1 = path_numbers(stem.get("d"))
            # 줄기 현의 어느 쪽에 조절점이 있나(외적의 부호)
            return (x1 - x0) * (cy - y0) - (y1 - y0) * (cx - x0)

        self.assertGreater(control(0.4), 0)
        self.assertLess(control(-0.4), 0)
        self.assertAlmostEqual(control(0), 0.0, places=1)

    def test_from_label_starts_outside_the_label_box_with_a_gap(self):
        spec = base(labels={"T": {"text": "2x°"}},
                    leaders={"L": {"from": "T", "to": "A", "bend": 0.3}})
        scene = compile_figure_spec(spec)
        resolved = scene.resolve()
        box = resolved.label_boxes["T"]
        svg = scene.render_svg()
        (stem,), _ = leader_ink(svg)
        x0, y0 = path_numbers(stem.get("d"))[:2]
        dx = max(box[0] - x0, 0.0, x0 - box[2])
        dy = max(box[1] - y0, 0.0, y0 - box[3])
        gap = math.hypot(dx, dy)
        fs = StyleProfile().font_size
        self.assertGreaterEqual(gap, 0.15 * fs)
        self.assertLess(gap, 0.6 * fs)

    def test_to_angle_lands_on_the_arc(self):
        svg = render_figure_spec(base(leaders={
            "L": {"from": "T", "to": "a", "bend": -0.3}}))
        _, (head,) = leader_ink(svg)
        tip = polygon_points(head)[0]
        self.assertAlmostEqual(math.hypot(tip[0] - 120, tip[1] - 120), 20.0, places=3)
        # 기본 자리는 호의 한가운데(이등분선 위)
        ray_b = 0.0
        ray_c = math.atan2(40 - 120, 175 - 120)
        mid = (ray_b + ray_c) / 2
        self.assertAlmostEqual(tip[0], 120 + 20 * math.cos(mid), places=3)
        self.assertAlmostEqual(tip[1], 120 + 20 * math.sin(mid), places=3)

    def test_to_angle_at_moves_along_the_arc(self):
        svg = render_figure_spec(base(leaders={
            "L": {"from": "T", "to": "a", "at": 0.0}}))
        _, (head,) = leader_ink(svg)
        tip = polygon_points(head)[0]
        # at 0 = 첫 변(O→B) 위
        self.assertAlmostEqual(tip[0], 140.0, places=3)
        self.assertAlmostEqual(tip[1], 120.0, places=3)

    def test_coordinate_endpoints(self):
        svg = render_figure_spec(base(leaders={
            "L": {"from": [100, 30], "to": [150, 80], "bend": 0.2}}))
        (stem,), (head,) = leader_ink(svg)
        self.assertEqual(path_numbers(stem.get("d"))[:2], [100.0, 30.0])
        tip = polygon_points(head)[0]
        self.assertAlmostEqual(tip[0], 150, places=3)
        self.assertAlmostEqual(tip[1], 80, places=3)

    def test_head_start_and_both(self):
        svg = render_figure_spec(base(leaders={
            "L": {"from": "T", "to": "A", "head": "start"}}))
        (stem,), (head,) = leader_ink(svg)
        tip = polygon_points(head)[0]
        self.assertAlmostEqual(tip[0], 60, places=3)
        self.assertAlmostEqual(tip[1], 60, places=3)
        # 끝 쪽은 촉이 없으니 줄기가 `to` 까지 간다
        self.assertEqual(path_numbers(stem.get("d"))[-2:], [30.0, 120.0])
        svg = render_figure_spec(base(leaders={
            "L": {"from": "T", "to": "A", "head": "both"}}))
        _, heads = leader_ink(svg)
        self.assertEqual(len(heads), 2)

    def test_leader_ink_is_inside_the_auto_canvas(self):
        spec = base(leaders={"L": {"from": [300, -40], "to": "C", "bend": 0.3}})
        del spec["canvas"]
        scene = compile_figure_spec(spec)
        resolved = scene.resolve()
        content = resolved.content_bounds
        self.assertLessEqual(content[1], -40 + 0.01)
        self.assertGreaterEqual(content[2], 300 - 0.01)

    def test_fixed_canvas_clipping_a_leader_raises(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(base(leaders={
                "L": {"from": [300, 30], "to": "C"}}))

    def test_leader_must_not_cross_another_label(self):
        spec = base(points={"A": [30, 120], "O": [120, 120], "B": [210, 120],
                            "C": [175, 40], "T": [60, 60], "M": [110, 90]},
                    labels={"M": {"text": "M", "dx": 0, "dy": 0}},
                    leaders={"L": {"from": [40, 86], "to": [200, 86], "bend": 0}})
        with self.assertRaises(REJECTED) as caught:
            render_figure_spec(spec)
        self.assertIn("leader", str(caught.exception))

    def test_rejections(self):
        bad = [
            {"L": {"from": "T"}},
            {"L": {"from": "T", "to": "nowhere"}},
            {"L": {"from": "T", "to": "A", "head": "middle"}},
            {"L": {"from": "T", "to": "A", "bend": "big"}},
            {"L": {"from": "T", "to": "A", "bend": 3}},
            {"L": {"from": "T", "to": "A", "at": 0.5}},
            {"L": {"from": "T", "to": "a", "at": 1.5}},
            {"L": {"from": "T", "to": "A", "stroke_width": 2}},
            {"L": {"from": "T", "to": "T"}},
            {"L": {"from": [1, 2, 3], "to": "A"}},
            {"L": {"from": "AB", "to": "A"}},
        ]
        for leaders in bad:
            with self.subTest(leaders=leaders):
                with self.assertRaises(REJECTED):
                    render_figure_spec(base(leaders=leaders))

    def test_target_inside_its_own_label_raises(self):
        spec = base(labels={"T": {"text": "2x°", "dx": 0, "dy": 0}},
                    leaders={"L": {"from": "T", "to": [62, 58]}})
        with self.assertRaises(REJECTED):
            render_figure_spec(spec)

    def test_absent_and_empty_leaders_render_the_same_bytes(self):
        self.assertEqual(render_figure_spec(base()),
                         render_figure_spec(base(leaders={})))
        svg = render_figure_spec(base())
        self.assertNotIn("data-leader", svg)


if __name__ == "__main__":
    unittest.main()
