"""엔진 10차(2026-12-19, 스캔 다시 그리기 b0045) — 원본 교과서 꼴을 고르는 칸들.

① 입체(원뿔 · 원기둥 · 구) `lines` · `measures` — 꼭짓점→꼭짓점 굽은 가는 점선 · 값은 곡선 가운데를
   끊고 앉거나(on) 지시 화살표로(leader).  구는 `outline@각` 으로 겉 원 위 점을 집는다.
② 히스토그램 · 도수분포다각형 `textWeight` · `tickSize` · `leadGap` · `tailGap`.
③ cuboidPair `dimensionLabel` · `captionWeight` · 구 `centerLabelSide`.
④ v2 leaders `style: "hollow"`(속 빈 곧은 화살표 ⇨) · regions `round`(둥근 판).
칸을 주지 않으면 출력은 바이트까지 그대로다(스캔 요청문 전수 대조 — REPORT-10).
"""

import re
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import FigureSpecError, GeometryValidationError, render_figure_spec  # noqa: E402
from elementary import render_elementary  # noqa: E402

SVG = "{http://www.w3.org/2000/svg}"


def elem(kind, **fields):
    return render_elementary({"version": "elem-1", "kind": kind, **fields})


SOLID_SIZE = {"cone": {"r": 3, "h": 5}, "cylinder": {"r": 2, "h": 4}, "sphere": {"r": 3}}


def solid(kind, **view):
    """한 입체의 view 그림 — 스캔 요청문과 같은 꼴(`{"kind":..., "view": {...}}`)."""
    return elem(kind, **SOLID_SIZE[kind], view=view)


def sphere_row(**item):
    return elem("solidRow", panels=[{"items": [{"kind": "sphere", "r": 3, **item}]}])


def dashed_paths(svg):
    root = ElementTree.fromstring(svg)
    return [p for p in root.iter(f"{SVG}path") if p.get("stroke-dasharray") == "3 2.5"]


class SolidMeasures(unittest.TestCase):
    def test_cone_slant_measure_is_a_thin_dashed_curve_from_apex_to_rim(self):
        svg = solid("cone", measures=[
            {"from": "apex", "to": "rim@180", "side": "left", "text": "6 cm"}])
        curves = dashed_paths(svg)
        self.assertEqual(len(curves), 1)
        self.assertEqual(curves[0].get("stroke-width"), "0.8")
        self.assertIn(" Q ", " " + curves[0].get("d"))
        self.assertIn("6 cm", svg)
        # 값은 보통 굵기 · 둘레 종이색 테(곡선을 끊고 앉는다).
        self.assertRegex(svg, r'<text[^>]*paint-order="stroke"[^>]*>[^<]*6')

    def test_leader_label_draws_an_arrow_head(self):
        svg = solid("cylinder",
                   lines=[{"from": "topCenter", "to": "top@0"}],
                   measures=[{"from": "topCenter", "to": "top@0", "side": "above", "bow": 4,
                              "text": "2 cm", "label": "leader", "leaderAt": [26, -16]}])
        self.assertIn("<polygon", svg)
        self.assertIn("2 cm", svg)

    def test_sphere_radius_from_center_to_outline(self):
        svg = solid("sphere", center=True,
                   lines=[{"from": "center", "to": "outline@0", "dashed": True}],
                   measures=[{"from": "center", "to": "outline@0", "side": "above", "text": "3 cm"}])
        self.assertEqual(len(dashed_paths(svg)), 1)

    def test_bad_anchor_and_parallel_side_are_refused(self):
        with self.assertRaises(ValueError):
            solid("cone", measures=[
                {"from": "apex", "to": "nowhere", "side": "left", "text": "1"}])
        with self.assertRaises(ValueError):
            solid("cylinder", measures=[
                {"from": "topCenter", "to": "top@0", "side": "right", "text": "1"}])

    def test_no_measures_keeps_old_output(self):
        self.assertEqual(solid("cone", center=True), solid("cone", center=True, measures=[], lines=[]))


class SphereCenterLabelSide(unittest.TestCase):
    def test_right_side_starts_right_of_the_point(self):
        svg = sphere_row(center=True, centerLabel="O", centerLabelSide="right", fill="gray")
        self.assertRegex(svg, r'text-anchor="start"[^>]*>O<|<text[^>]*text-anchor="start"')
        self.assertIn('stroke="#eeeeee"', svg)

    def test_half_sphere_refuses_side(self):
        with self.assertRaises(ValueError):
            sphere_row(hemisphere=True, center=True, centerLabel="O", centerLabelSide="right")


class CuboidPairForms(unittest.TestCase):
    def pair(self, **extra):
        return elem("cuboidPair", items=[
            {"w": 3, "d": 3, "h": 3, "caption": "(가)"},
            {"w": 8, "d": 8, "h": 8, "caption": "(나)", "dimensions": ["h"]},
        ], unit="cm", **extra)

    def test_normal_caption_and_label_on_curve(self):
        old = self.pair()
        new = self.pair(dimensionLabel="on", captionWeight="normal")
        self.assertNotEqual(old, new)
        self.assertRegex(new, r'font-weight="400"[^>]*>\(가\)|>\(가\)<')
        self.assertNotRegex(new, r'font-weight="700"[^>]*>\(가\)')
        self.assertRegex(new, r'paint-order="stroke"[^>]*>8')

    def test_bad_values_are_refused(self):
        with self.assertRaises(ValueError):
            self.pair(dimensionLabel="inside")
        with self.assertRaises(ValueError):
            self.pair(captionWeight="light")


class StatChartForms(unittest.TestCase):
    A33 = {"yLabel": "(명)", "yStep": 2, "xLabel": "(시간)",
           "classes": [6, 6.5, 7, 7.5, 8, 8.5], "values": [4, 6, 7, 4, 2]}
    A27 = {"yLabel": "(명)", "yStep": 2, "xLabel": "(점)",
           "classes": [50, 60, 70, 80, 90, 100], "values": [4, 5, 8, 2, 1]}

    def test_long_ticks_were_refused_and_fit_when_smaller(self):
        with self.assertRaises(ValueError):
            elem("histogram", **self.A33)
        with self.assertRaises(ValueError):
            elem("freqPolygon", **self.A27)
        self.assertIn("8.5", elem("histogram", **self.A33, tickSize=12))
        self.assertIn("100", elem("freqPolygon", **self.A27, tickSize=12))

    def test_normal_weight_has_no_bold_text(self):
        svg = elem("histogram", **self.A33, tickSize=12, textWeight="normal")
        self.assertNotIn('font-weight="700"', svg)

    def test_lead_gap_puts_zero_and_a_wave_before_the_first_class(self):
        spec = {"yLabel": "(명)", "yStep": 2, "yMax": 10, "xLabel": "(초)",
                "classes": [10, 12, 14, 16, 18, 20], "values": [1, 3, 6, 9, 5]}
        plain = elem("histogram", **spec)
        gap = elem("histogram", **spec, leadGap=True, tailGap=True)
        self.assertGreater(len(re.findall(r">0<", gap)), len(re.findall(r">0<", plain)) - 1)
        self.assertNotEqual(plain, gap)
        width = lambda s: float(re.search(r'viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+)', s).group(1))  # noqa: E731
        self.assertGreaterEqual(width(gap), width(plain))

    def test_bad_values_are_refused(self):
        with self.assertRaises(ValueError):
            elem("histogram", **self.A33, tickSize=20)
        with self.assertRaises(ValueError):
            elem("histogram", **self.A33, tickSize=12, textWeight="thin")


class V2HollowArrowAndRoundPanel(unittest.TestCase):
    def spec(self, **leader):
        return {"version": 2,
                "points": {"a": [0, 0], "b": [40, 0], "c": [40, 30], "d": [0, 30],
                           "s": [60, 15], "t": [80, 15]},
                "segments": {"ab": ["a", "b"]},
                "regions": {"bg": {"boundary": [{"seg": ["a", "b"]}, {"seg": ["b", "c"]},
                                                {"seg": ["c", "d"]}, {"seg": ["d", "a"]}],
                                   "fill": "#eeeeee", "round": 6}},
                "leaders": {"L": {"from": "s", "to": "t", **leader}}}

    def test_hollow_arrow_is_one_white_outlined_polygon_ending_at_to(self):
        svg = render_figure_spec(self.spec(style="hollow"))
        polygons = [p for p in ElementTree.fromstring(svg).iter(f"{SVG}polygon") if p.get("data-leader") == "L"]
        self.assertEqual(len(polygons), 1)
        self.assertEqual(polygons[0].get("fill"), "#ffffff")
        self.assertEqual(len(polygons[0].get("points").split()), 7)

    def test_round_region_uses_quadratic_corners(self):
        svg = render_figure_spec(self.spec())
        region = [p for p in ElementTree.fromstring(svg).iter(f"{SVG}path") if p.get("data-region") == "bg"][0]
        self.assertEqual(region.get("d").count(" Q "), 4)

    def test_hollow_refuses_bend_and_round_range(self):
        with self.assertRaises((FigureSpecError, GeometryValidationError)):
            render_figure_spec(self.spec(style="hollow", bend=0.3))
        bad = self.spec()
        bad["regions"]["bg"]["round"] = 80
        with self.assertRaises((FigureSpecError, GeometryValidationError)):
            render_figure_spec(bad)

    def test_default_style_is_unchanged(self):
        plain = self.spec()
        del plain["regions"]["bg"]["round"]
        explicit = self.spec(style="curve")
        del explicit["regions"]["bg"]["round"]
        explicit["regions"]["bg"]["round"] = 0
        self.assertEqual(render_figure_spec(plain), render_figure_spec(explicit))


if __name__ == "__main__":
    unittest.main()
