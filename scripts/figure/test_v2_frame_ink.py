"""v2 `frame: "ink"` · 세 점 호 `arcs.*.through` (2026-12-19 스캔 다시 그리기 8차).

J20901-A84 · A80 — 호를 «그리지 않는 원 + on_circle 끝점»으로 지었더니 그 원의 중심(보조점)이
그림 밖 멀리 있어 그림 틀이 텅 빈 채로 커졌다. `frame: "ink"` 는 틀을 그려지는 것만으로 잰다.
세 점 호는 원을 엔진이 풀어 호 끝이 점 그 자체이고(끝점 각을 어림하지 않는다), 중심은 틀에 안 든다.
`frame` 을 안 주면 틀은 예전 그대로다.
"""

import copy
import math
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, compile_figure_spec, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)

# A84 꼴 — 선분 위로 휜 작도 호 하나, 그 원의 중심은 선분 아래 멀리.
HIDDEN = {
    "version": 2,
    "points": {"A": {"x": 0, "y": 0, "dot": True}, "B": {"x": 100, "y": 0, "dot": True},
               "Ok": [50, 120],
               "a0": {"type": "on_circle", "circle": "k", "angle": 180 - math.degrees(math.atan2(120, 50))},
               "a1": {"type": "on_circle", "circle": "k", "angle": math.degrees(math.atan2(120, 50))}},
    "circles": {"k": {"center": "Ok", "radius": 130, "draw": False}},
    "segments": {"AB": ["A", "B"]},
    "arcs": {"ak": {"circle": "k", "from": "a1", "to": "a0", "dir": "ccw"}},
}


def viewbox(svg):
    return [float(v) for v in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]


class FrameInk(unittest.TestCase):
    def test_default_keeps_hidden_centre(self):
        # 기본은 예전 그대로 — 중심(아래 120)까지 틀에 든다.
        self.assertGreater(viewbox(render_figure_spec(HIDDEN))[3], 120)

    def test_ink_drops_hidden_centre(self):
        spec = copy.deepcopy(HIDDEN)
        spec["frame"] = "ink"
        tight = viewbox(render_figure_spec(spec))
        self.assertLess(tight[3], 60)                       # 호의 불룩(위 10) + 여백뿐
        self.assertAlmostEqual(tight[2], viewbox(render_figure_spec(HIDDEN))[2], delta=1e-6)

    def test_ink_keeps_dotted_points(self):
        spec = copy.deepcopy(HIDDEN)
        spec["frame"] = "ink"
        spec["points"]["Ok"] = {"x": 50, "y": 120, "dot": True}
        self.assertGreater(viewbox(render_figure_spec(spec))[3], 120)

    def test_frame_value_checked(self):
        for bad in ("all", True, None):
            spec = copy.deepcopy(HIDDEN)
            spec["frame"] = bad
            with self.assertRaises(REJECTED):
                render_figure_spec(spec)


THROUGH = {
    "version": 2,
    "points": {"A": {"x": 0, "y": 60, "dot": True}, "B": {"x": 50, "y": 10, "dot": True},
               "C": {"x": 110, "y": 60, "dot": True}, "m1": [12, 22], "m2": [55, 85]},
    "arcs": {"ab": {"from": "A", "through": "m1", "to": "B"},
             "ac": {"from": "A", "through": "m2", "to": "C", "tone": "gray", "stroke_width": 2.6}},
}


def arc_paths(svg):
    return re.findall(r'<path d="M ([-\d.]+) ([-\d.]+) A ([-\d.]+) [-\d.]+ 0 (\d) (\d) ([-\d.]+) ([-\d.]+)"', svg)


class ThroughArc(unittest.TestCase):
    def test_ends_are_the_points_and_arc_passes_through(self):
        scene = compile_figure_spec(THROUGH)
        for name, (p, m, q) in (("ab", ("A", "m1", "B")), ("ac", ("A", "m2", "C"))):
            arc = scene.arcs[name]
            self.assertEqual((arc.p1, arc.p2), (p, q))
            center, radius, start, sweep = scene._arc_geometry(
                arc.circle, arc.p1, arc.p2, arc.direction, name)
            pm = scene.points[m]
            self.assertAlmostEqual(math.hypot(pm.x - center.x, pm.y - center.y), radius, places=6)
            # through 가 실제로 그려지는 쪽(쓸고 가는 범위 안)에 있다
            ang = math.degrees(math.atan2(-(pm.y - center.y), pm.x - center.x))
            along = (ang - start) % 360 if sweep > 0 else (start - ang) % 360
            self.assertLess(along, abs(sweep))

    def test_centre_not_in_frame_and_no_extra_ink(self):
        svg = render_figure_spec(THROUGH)
        self.assertEqual(len(arc_paths(svg)), 2)
        vb = viewbox(svg)
        self.assertLess(vb[3], 140)       # 중심(호 ac 는 반지름이 크다)이 틀을 키우지 않는다
        self.assertIn('stroke="#777777"', svg)

    def test_collinear_and_mixed_fields_refused(self):
        bad = copy.deepcopy(THROUGH)
        bad["points"]["m1"] = [25, 35]          # A–B 직선 위
        with self.assertRaises(REJECTED):
            render_figure_spec(bad)
        for extra in ({"circle": "x"}, {"dir": "cw"}):
            bad = copy.deepcopy(THROUGH)
            bad["arcs"]["ab"].update(extra)
            with self.assertRaises(REJECTED):
                render_figure_spec(bad)
        bad = copy.deepcopy(THROUGH)
        bad["arcs"]["ab"]["through"] = "nope"
        with self.assertRaises(REJECTED):
            render_figure_spec(bad)


if __name__ == "__main__":
    unittest.main()
