"""v2 각 `mark` — 같은 각 표지 •(dot) · ×(cross) · ••(dots)(2026-12-18 스캔 다시 그리기).

원본은 같은 각을 호가 아니라 각 안의 점 · 가위표로 적는다(J20602-A13 · A17 · A30).
`mark` 를 주면 호 대신 이등분선 위에 표지를 앉힌다 — 각 반지름의 0.72 배, 좁은 각이면 두 변에
닿지 않을 만큼 더 깊이. 가위표는 지면 대각(×), 점은 채운 베지어(`<circle>` 은 «점»으로 읽힌다).
주지 않으면 출력은 종전 그대로다.
"""

import math
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, compile_figure_spec, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)


def triangle(apex_x=150.0, apex_y=30.0, **angle):
    a = {"vertex": "A", "points": ["B", "C"]}
    a.update(angle)
    return {
        "version": 2,
        "points": {"A": [apex_x, apex_y], "B": [30, 230], "C": [270, 230]},
        "segments": {"AB": ["A", "B"], "AC": ["A", "C"], "BC": ["B", "C"]},
        "angles": {"a": a},
    }


def filled(svg):
    """채운 path 의 d — 모서리 이음(`corner-join`)은 뺀다."""
    return [d for d, rest in re.findall(r'<path d="(M [^"]+ Z)" fill="[^"n]+" stroke="none"([^>]*)>', svg)
            if "corner-join" not in rest]


def ray_distance(px, py, vx, vy, qx, qy):
    dx, dy = qx - vx, qy - vy
    t = max(0.0, min(1.0, ((px - vx) * dx + (py - vy) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - vx - t * dx, py - vy - t * dy)


class AngleSymbolTest(unittest.TestCase):
    def test_dot_replaces_the_arc(self):
        plain = render_figure_spec(triangle())
        dotted = render_figure_spec(triangle(mark="dot"))
        dots = filled(dotted)
        self.assertEqual(len(dots), 1, "채운 점 하나")
        self.assertEqual(dots[0].count("C "), 4, "베지어 넷")
        self.assertNotIn("<circle", dotted, "점은 <circle> 이 아니다(점 표기로 읽힌다)")
        arc = re.compile(r'<path d="M [^"]+ A [^"]+" fill="none"')
        self.assertEqual(len(arc.findall(plain)), 1)
        self.assertEqual(len(arc.findall(dotted)), 0, "호는 그리지 않는다")

    def test_dots_draws_two_discs(self):
        svg = render_figure_spec(triangle(mark="dots"))
        [d] = filled(svg)
        self.assertEqual(d.count("Z"), 2)

    def test_cross_is_a_page_diagonal_x(self):
        svg = render_figure_spec(triangle(mark="cross"))
        [d] = re.findall(r'<path d="(M [-\d. ]+ M [-\d. ]+)" fill="none"', svg)
        nums = [float(v) for v in re.findall(r"-?[\d.]+", d)]
        for i in (0, 4):
            dx, dy = nums[i + 2] - nums[i], nums[i + 3] - nums[i + 1]
            self.assertAlmostEqual(abs(dx), abs(dy), places=2, msg="지면 대각")
        self.assertNotRegex(d, r"M [^M]+ L ", "«M … L … L» 는 직각 표지로 읽힌다")

    def test_symbol_sits_on_the_bisector_inside_the_angle(self):
        scene = compile_figure_spec(triangle(mark="dot"))
        ink = scene._angle_symbol_ink(scene.angles["a"])
        cx = sum(x for x, _ in ink[0][:12]) / 12
        cy = sum(y for _, y in ink[0][:12]) / 12
        self.assertAlmostEqual(cx, 150.0, places=4)
        self.assertGreater(cy, 30.0)

    def test_narrow_angle_pushes_the_symbol_clear_of_both_rays(self):
        # 꼭지각 ≈ 12° — 반지름 0.72 배 자리에서는 표지가 변에 닿는다.
        spec = triangle(apex_x=150.0, apex_y=-900.0, mark="cross", radius=14)
        spec["points"] = {"A": [150, 10], "B": [135, 230], "C": [165, 230]}
        scene = compile_figure_spec(spec)
        width = scene.style.segment_width
        a, b, c = (scene.points[k] for k in "ABC")
        for stroke in scene._angle_symbol_ink(scene.angles["a"]):
            for x, y in stroke:
                for q in (b, c):
                    self.assertGreater(ray_distance(x, y, a.x, a.y, q.x, q.y), width / 2.0)
        render_figure_spec(spec)

    def test_mark_is_ink_for_label_placement(self):
        scene = compile_figure_spec(triangle(mark="dots"))
        self.assertEqual(len(scene._angle_mark_polylines(scene.angles["a"])), 2)

    def test_rejects_bad_values_and_mixes(self):
        for bad in ("star", 1, True):
            with self.assertRaises(REJECTED):
                render_figure_spec(triangle(mark=bad))
        with self.assertRaises(REJECTED):
            render_figure_spec(triangle(mark="dot", arcs=2))
        spec = triangle(mark="dot", right=True)
        with self.assertRaises(REJECTED):
            render_figure_spec(spec)

    def test_absent_mark_keeps_the_arc(self):
        svg = render_figure_spec(triangle())
        self.assertEqual(filled(svg), [])


if __name__ == "__main__":
    unittest.main()
