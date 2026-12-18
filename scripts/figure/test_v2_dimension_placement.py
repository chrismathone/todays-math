"""v2 치수(`dimensions`) 배치 넓히기 — 스캔 다시 그리기 «C 치수 배치» 35장(2026-12-18).

더한 칸(기본값이면 출력이 한 바이트도 안 바뀐다 — `dims_check/bytes.ts` 로 잰다):

- `cross`     : true | [이름…] — 치수 **곡선**이 그 선분 · 각 표시 · 호 · 원 · 점 · 다른 치수 곡선을
                건너도 된다(원본이 건넌다). 값 글자는 여전히 아무것도 덮지 못한다.
- `bow`       : 0 < bow ≤ 1 — 곡선 꼭대기가 현에서 «현 길이 × bow» 만큼 떨어진다(딱 그 자리 하나).
                `_scale` 이 점 좌표만 곱하므로 px 인 `offset`/`curvature` 대신 비로 준다.
- `label_at`  : 0~1(곡선 위 자리) | "out"(곡선 바깥 옆) | "in"(곡선과 현 사이) | [dx, dy](꼭대기에서 px).
- `side`      : 기존 left/right/auto 에 "out"(도형 바깥 쪽) · "in"(도형 안쪽) 을 더한다.
- `ticks`     : 1~3 — 값 대신 같음 표지를 그 수만큼(`tick: true` 는 1).
- `leaders`   : `from`/`to` 에 치수 이름 — 값 글자에서 · 곡선 위(`at`, 기본 0.5)로.
- `stroke`    : "dot" — 원본 꼴(가는 둥근 점 · 두 끝이 꼭짓점에 정확히 닿음 · 값은 곡선 가운데를
                끊고 제 크기로 앉음). 꼭짓점 둘레 곡선은 그 꼭짓점의 변 · 표지와 닿아도 된다.
"""

import math
import re
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, compile_figure_spec, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)
SVG = "{http://www.w3.org/2000/svg}"


def quad(**dimensions):
    """두 대각선이 만나는 사각형 — 대각선 위 치수는 다른 대각선을 건너야 한다."""
    return {
        "version": 2,
        "points": {"A": [30, 60], "B": [30, 200], "C": [230, 200], "D": [100, 20]},
        "segments": {"AB": ["A", "B"], "BC": ["B", "C"], "CD": ["C", "D"],
                     "DA": ["D", "A"], "AC": ["A", "C"], "BD": ["B", "D"]},
        "dimensions": dimensions,
    }


def triangle(**extra):
    spec = {
        "version": 2,
        "points": {"A": [150, 30], "B": [30, 230], "C": [270, 230], "D": [150, 230]},
        "segments": {"AB": ["A", "B"], "AC": ["A", "C"], "BD": ["B", "D"],
                     "DC": ["D", "C"], "AD": ["A", "D"]},
    }
    spec.update(extra)
    return spec


def layout_of(spec, name):
    return compile_figure_spec(spec).resolve().dimension_layouts[name]


def apex_distance(layout):
    """곡선 꼭대기(t=0.5)와 현 사이 거리."""
    sx, sy, ex, ey = layout.start.x, layout.start.y, layout.end.x, layout.end.y
    ax = 0.25 * sx + 0.5 * layout.control.x + 0.25 * ex
    ay = 0.25 * sy + 0.5 * layout.control.y + 0.25 * ey
    length = math.hypot(ex - sx, ey - sy)
    return abs((ex - sx) * (sy - ay) - (sx - ax) * (ey - sy)) / length


class CrossTest(unittest.TestCase):
    def test_default_still_rejects_crossing_another_diagonal(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(quad(dAC={"points": ["A", "C"], "label": "10",
                                         "side": "left", "bow": 0.12}))

    def test_named_segment_may_be_crossed(self):
        svg = render_figure_spec(quad(dAC={"points": ["A", "C"], "label": "10",
                                           "side": "left", "bow": 0.12,
                                           "cross": ["BD"]}))
        self.assertIn("stroke-dasharray", svg)

    def test_cross_true_opens_every_crossing(self):
        render_figure_spec(quad(dAC={"points": ["A", "C"], "label": "10",
                                     "side": "left", "bow": 0.12, "cross": True}))

    def test_naming_the_wrong_segment_does_not_open(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(quad(dAC={"points": ["A", "C"], "label": "10",
                                         "side": "left", "bow": 0.12,
                                         "cross": ["AB"]}))

    def test_unknown_or_empty_cross_is_rejected(self):
        for bad in (["ZZ"], [], "BD", 3):
            with self.subTest(bad=bad), self.assertRaises(REJECTED):
                render_figure_spec(quad(dAC={"points": ["A", "C"], "label": "10",
                                             "cross": bad}))

    def test_value_label_still_may_not_cover_crossed_line(self):
        # 값을 다른 대각선 바로 위(교점 근처)에 앉히면 — 건너기를 열어도 글자는 거절.
        with self.assertRaises(REJECTED):
            render_figure_spec(quad(dAC={"points": ["A", "C"], "label": "10",
                                         "side": "left", "bow": 0.12,
                                         "cross": ["BD"], "label_at": 0.21}))

    def test_angle_mark_at_the_end_may_be_crossed(self):
        spec = {
            "version": 2,
            "points": {"P": [100, 40], "Q": [100, 140], "R": [180, 140]},
            "segments": {"PQ": ["P", "Q"], "QR": ["Q", "R"]},
            "angles": {"r": {"vertex": "Q", "points": ["P", "R"], "right": True,
                             "radius": 12}},
            "dimensions": {"d": {"points": ["P", "Q"], "label": "5",
                                 "side": "right", "bow": 0.3}},
        }
        with self.assertRaises(REJECTED):
            render_figure_spec(spec)
        spec["dimensions"]["d"]["cross"] = ["r"]
        render_figure_spec(spec)

    def test_dimension_curves_sharing_an_end_may_cross_when_named(self):
        dims = {"d4": {"points": ["D", "B"], "label": "4", "side": "right", "bow": 0.12},
                "dx": {"points": ["C", "B"], "label": "x", "side": "right", "bow": 0.18}}
        with self.assertRaises(REJECTED):
            render_figure_spec(triangle(dimensions=dims))
        dims["dx"]["cross"] = ["d4"]
        render_figure_spec(triangle(dimensions=dims))
        # 어느 쪽에 적어도 된다(이름 차례와 상관없이 짝으로 본다).
        dims["dx"].pop("cross")
        dims["d4"]["cross"] = ["dx"]
        render_figure_spec(triangle(dimensions=dims))


class BowTest(unittest.TestCase):
    def test_bow_is_apex_distance_over_chord(self):
        lay = layout_of(triangle(dimensions={"d": {"points": ["B", "C"], "label": "10",
                                                   "side": "left", "bow": 0.1}}), "d")
        self.assertAlmostEqual(apex_distance(lay), 24.0, places=6)

    def test_bow_is_exact_not_a_ladder(self):
        # 값이 현을 덮는 얕은 휨은 사다리로 밀려나지 않고 거절된다(요청문이 정한 자리).
        with self.assertRaises(REJECTED):
            render_figure_spec(triangle(dimensions={"d": {
                "points": ["B", "C"], "label": "10", "side": "left", "bow": 0.005}}))

    def test_bow_rejects_offset_and_bad_range(self):
        for extra in ({"offset": 10}, {"curvature": 10}):
            with self.subTest(extra=extra), self.assertRaises(REJECTED):
                render_figure_spec(triangle(dimensions={"d": {
                    "points": ["B", "C"], "label": "10", "bow": 0.1, **extra}}))
        for bad in (0, -0.1, 1.5, "0.1"):
            with self.subTest(bad=bad), self.assertRaises(REJECTED):
                render_figure_spec(triangle(dimensions={"d": {
                    "points": ["B", "C"], "label": "10", "bow": bad}}))


class LabelAtTest(unittest.TestCase):
    def dim(self, **extra):
        return triangle(dimensions={"d": {"points": ["B", "C"], "label": "10 cm",
                                          "side": "left", "bow": 0.12, **extra}})

    def test_label_rides_curve_at_t(self):
        lay = layout_of(self.dim(label_at=0.25), "d")
        self.assertAlmostEqual(lay.label_t, 0.25)
        self.assertLess(lay.label_position[0], 150 - 40)

    def test_out_puts_label_beyond_the_curve_with_whole_curve(self):
        lay = layout_of(self.dim(label_at="out"), "d")
        apex_y = 230 + apex_distance(lay)
        self.assertGreater(lay.label_box[1], apex_y)  # 상자 위끝이 꼭대기보다 아래(바깥)
        svg = render_figure_spec(self.dim(label_at="out"))
        dims = [e for e in ElementTree.fromstring(svg).iter(f"{SVG}path")
                if e.get("stroke-dasharray")]
        self.assertEqual(dims[0].get("d").count("M"), 1)  # 틈 없는 곡선 하나

    def test_in_puts_label_between_curve_and_chord(self):
        lay = layout_of(triangle(dimensions={"d": {
            "points": ["B", "C"], "label": "10", "side": "left", "bow": 0.25,
            "label_at": "in"}}), "d")
        apex_y = 230 + apex_distance(lay)
        self.assertLess(lay.label_box[3], apex_y)
        self.assertGreater(lay.label_box[1], 230)

    def test_offset_from_apex(self):
        lay = layout_of(self.dim(label_at=[30, 12]), "d")
        apex_y = 230 + apex_distance(lay)
        self.assertAlmostEqual(lay.label_position[0], 150 + 30, places=6)
        self.assertAlmostEqual(lay.label_position[1],
                               apex_y + 12 + 0.32 * lay.font_size, places=6)

    def test_out_label_does_not_jump_over_a_line(self):
        # 곡선 바깥에 선이 바짝 있으면 그 선을 넘어 앉지 않고 거절한다.
        spec = triangle(dimensions={"d": {"points": ["B", "C"], "label": "10 cm",
                                          "side": "left", "bow": 0.05,
                                          "label_at": "out"}})
        spec["points"].update({"P": [20, 248], "Q": [280, 248]})
        spec["segments"]["PQ"] = ["P", "Q"]
        with self.assertRaises(REJECTED):
            render_figure_spec(spec)

    def test_label_set_off_the_curve_keeps_full_size_on_a_short_chord(self):
        spec = triangle(dimensions={"d": {"points": ["B", "D"], "label": "x cm",
                                          "side": "left", "bow": 0.15}})
        spec["points"]["D"] = [75, 230]
        spec["segments"]["DC"] = ["D", "C"]
        shrunk = layout_of(spec, "d")
        spec["dimensions"]["d"]["label_at"] = "out"
        kept = layout_of(spec, "d")
        self.assertLess(shrunk.font_size, 16.8)
        self.assertAlmostEqual(kept.font_size, 16.8)

    def test_bad_label_at_is_rejected(self):
        for bad in (1.5, -0.1, "middle", [1], [1, 2, 3], True):
            with self.subTest(bad=bad), self.assertRaises(REJECTED):
                render_figure_spec(self.dim(label_at=bad))
        with self.assertRaises(REJECTED):  # 같음 표지에는 값이 없다
            render_figure_spec(triangle(dimensions={"d": {
                "points": ["B", "C"], "tick": True, "label_at": 0.3}}))


class SideInOutTest(unittest.TestCase):
    def test_out_and_in_follow_the_shape(self):
        out = layout_of(triangle(dimensions={"d": {"points": ["B", "C"], "label": "10",
                                                   "side": "out", "bow": 0.1}}), "d")
        self.assertGreater(out.control.y, 230)
        inner = layout_of(triangle(dimensions={"d": {"points": ["B", "C"], "label": "10",
                                                     "side": "in", "bow": 0.1,
                                                     "cross": True}}), "d")
        self.assertLess(inner.control.y, 230)
        # 방향을 뒤집어 적어도 같은 쪽
        flipped = layout_of(triangle(dimensions={"d": {"points": ["C", "B"],
                                                       "label": "10", "side": "out",
                                                       "bow": 0.1}}), "d")
        self.assertGreater(flipped.control.y, 230)

    def test_out_on_a_concave_step_without_regions(self):
        # ㄴ자의 패인 자리 옆 변 — 볼록 껍질로는 두 쪽 다 «안»이라 out 이 없었다.
        spec = {
            "version": 2,
            "points": {"P": [20, 20], "Q": [80, 20], "R": [80, 100], "S": [200, 100],
                       "T": [200, 160], "U": [20, 160]},
            "segments": {"a": ["P", "Q"], "b": ["Q", "R"], "c": ["R", "S"],
                         "d": ["S", "T"], "e": ["T", "U"], "f": ["U", "P"]},
            "dimensions": {"dQR": {"points": ["Q", "R"], "label": "8", "side": "out",
                                   "bow": 0.15}},
        }
        lay = layout_of(spec, "dQR")
        self.assertGreater(lay.control.x, 80)
        spec["dimensions"]["dQR"]["side"] = "in"
        self.assertLess(layout_of(spec, "dQR").control.x, 80)

    def test_out_on_an_inner_chord_is_rejected(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(triangle(dimensions={"d": {
                "points": ["A", "D"], "label": "10", "side": "out"}}))


class TicksTest(unittest.TestCase):
    def tick_lines(self, svg):
        # 같음 표지 = 길이 8(`_TICK_HALF` × 2)의 짧은 선. 도형 선분도 <line> 이라 길이로 가른다.
        out = []
        for e in ElementTree.fromstring(svg).iter(f"{SVG}line"):
            x1, y1, x2, y2 = (float(e.get(k)) for k in ("x1", "y1", "x2", "y2"))
            if abs(math.hypot(x2 - x1, y2 - y1) - 8.0) < 0.01:
                out.append(e)
        return out

    def test_two_ticks(self):
        svg = render_figure_spec(triangle(dimensions={
            "d": {"points": ["B", "D"], "ticks": 2, "side": "left", "bow": 0.12}}))
        lines = self.tick_lines(svg)
        self.assertEqual(len(lines), 2)
        xs = sorted(float(e.get("x1")) for e in lines)
        self.assertGreater(xs[1] - xs[0], 2.0)

    def test_ticks_rules(self):
        for item in ({"ticks": 2, "label": "4"}, {"ticks": 0}, {"ticks": 4},
                     {"ticks": True}, {"ticks": 2, "tick": False}):
            with self.subTest(item=item), self.assertRaises(REJECTED):
                render_figure_spec(triangle(dimensions={
                    "d": {"points": ["B", "D"], **item}}))
        render_figure_spec(triangle(dimensions={
            "d": {"points": ["B", "D"], "ticks": 1, "tick": True}}))


class LeaderToDimensionTest(unittest.TestCase):
    def test_leader_from_value_to_its_own_curve(self):
        spec = triangle(dimensions={"d": {"points": ["B", "D"], "label": "x cm",
                                          "side": "left", "bow": 0.1,
                                          "label_at": [0, 45]}},
                        leaders={"L": {"from": "d", "to": "d", "at": 0.5, "bend": 0}})
        svg = render_figure_spec(spec)
        heads = [e for e in ElementTree.fromstring(svg).iter(f"{SVG}polygon")
                 if e.get("data-leader")]
        self.assertEqual(len(heads), 1)
        resolved = compile_figure_spec(spec).resolve()
        lay = resolved.dimension_layouts["d"]
        tip = resolved.leaders["L"][1][0][0]
        apex = (0.25 * lay.start.x + 0.5 * lay.control.x + 0.25 * lay.end.x,
                0.25 * lay.start.y + 0.5 * lay.control.y + 0.25 * lay.end.y)
        self.assertAlmostEqual(tip[0], apex[0], places=6)
        self.assertAlmostEqual(tip[1], apex[1], places=6)

    def test_same_point_leader_still_rejected(self):
        with self.assertRaises(REJECTED):
            render_figure_spec(triangle(leaders={"L": {"from": "A", "to": "A"}}))


def _path_ends(svg, dash):
    """그 dasharray 를 쓴 치수 곡선의 두 끝(부분 경로의 마지막 점들)."""
    root = ElementTree.fromstring(svg)
    paths = [el for el in root.iter(f"{SVG}path")
             if el.get("stroke-dasharray") == dash]
    ends = []
    for el in paths:
        for part in el.get("d").split("M")[1:]:
            numbers = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", part)]
            ends.append((numbers[0], numbers[1], numbers[-2], numbers[-1]))
    return paths, ends


def right_corner(**dimension):
    return {
        "version": 2,
        "points": {"P": [100, 40], "Q": [100, 140], "R": [180, 140]},
        "segments": {"PQ": ["P", "Q"], "QR": ["Q", "R"]},
        "angles": {"r": {"vertex": "Q", "points": ["P", "R"], "right": True, "radius": 12}},
        "labels": {"P": "P", "Q": "Q", "R": "R"},
        "dimensions": {"d": {"points": ["Q", "R"], "label": "8", **dimension}},
    }


class StrokeDotTest(unittest.TestCase):
    def test_dot_is_thin_round_dots_and_default_is_unchanged(self):
        spec = triangle(dimensions={"d": {"points": ["B", "C"], "label": "10",
                                          "side": "left", "bow": 0.1}})
        paths, _ = _path_ends(render_figure_spec(spec), "5 3")
        self.assertEqual(len(paths), 1)
        spec["dimensions"]["d"]["stroke"] = "dot"
        svg = render_figure_spec(spec)
        self.assertEqual(len(_path_ends(svg, "5 3")[0]), 0)
        paths, _ = _path_ends(svg, "0 2.1")
        self.assertEqual(len(paths), 1)
        self.assertEqual(paths[0].get("stroke-linecap"), "round")
        self.assertLessEqual(float(paths[0].get("stroke-width")), 1.0)

    def test_dot_reaches_both_vertices_exactly(self):
        # 원장님 원칙(12-18): 치수선은 꼭짓점에서 꼭짓점까지.
        spec = triangle(dimensions={"d": {"points": ["B", "C"], "label": "10",
                                          "side": "left", "bow": 0.1, "stroke": "dot"}})
        lay = layout_of(spec, "d")
        self.assertEqual((lay.start.x, lay.start.y), (30.0, 230.0))
        self.assertEqual((lay.end.x, lay.end.y), (270.0, 230.0))
        # 지면에 그려진 두 끝 사이도 현 길이 그대로(240) — 평행 이동과 상관없이.
        _, ends = _path_ends(render_figure_spec(spec), "0 2.1")
        tips = [(e[2], e[3]) for e in ends]
        span = max(math.hypot(a[0] - b[0], a[1] - b[1]) for a in tips for b in tips)
        self.assertAlmostEqual(span, 240.0, places=1)
        # 종전(dash)은 양끝을 3 씩 띄운다.
        spec["dimensions"]["d"].pop("stroke")
        self.assertAlmostEqual(layout_of(spec, "d").start.x, 33.0)

    def test_dot_may_touch_the_vertex_edge_and_right_mark(self):
        # 띄움 0 의 종전 곡선은 꼭짓점에서 이웃 변에 닿아 거절된다 — 원본 꼴은 그것이 정상.
        for side, bow in (("left", 0.15), ("right", 0.25)):
            with self.subTest(side=side), self.assertRaises(REJECTED):
                render_figure_spec(right_corner(side=side, bow=bow, inset=0))
            render_figure_spec(right_corner(side=side, bow=bow, stroke="dot"))

    def test_dot_value_sits_on_the_curve_at_full_size(self):
        # 원장님(12-18) «x 가 치수선 밖에 있는 게 아쉽다» — 짧은 현에서도 값은 곡선 가운데.
        spec = triangle(dimensions={"d": {"points": ["B", "D"], "label": "x cm",
                                          "side": "left", "bow": 0.3}})
        spec["points"]["D"] = [75, 230]
        moved = layout_of(spec, "d")
        spec["dimensions"]["d"]["stroke"] = "dot"
        lay = layout_of(spec, "d")
        self.assertAlmostEqual(lay.font_size, 16.8)
        self.assertEqual(lay.label_t, 0.5)
        apex_y = 0.25 * lay.start.y + 0.5 * lay.control.y + 0.25 * lay.end.y
        self.assertAlmostEqual(lay.label_position[1] - 0.32 * lay.font_size, apex_y, places=6)
        self.assertNotAlmostEqual(moved.label_position[1] - 0.32 * moved.font_size,
                                  apex_y, places=1)

    def test_dot_rules(self):
        base = {"points": ["B", "C"], "label": "10", "side": "left", "bow": 0.1}
        for extra in ({"stroke": "dot", "inset": 3}, {"stroke": "dotted"},
                      {"stroke": 1}):
            with self.subTest(extra=extra), self.assertRaises(REJECTED):
                render_figure_spec(triangle(dimensions={"d": {**base, **extra}}))
        render_figure_spec(triangle(dimensions={"d": {**base, "stroke": "dash"}}))


if __name__ == "__main__":
    unittest.main()
