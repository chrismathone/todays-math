"""엔진 12차(2026-12-19, 스캔 다시 그리기 b0045) — 통계 그래프 맨 위 눈금 · 둥근 테 납작함.

(1) histogram · freqPolygon 은 맨 위를 yStep 배수로 올려 원본에 없는 «10» · «8» 을 붙였다
    (J10804-A14 · A33 · J10805-A25) → `topTickLabel: false` — 모눈은 그대로 올리고 맨 위 숫자 · 눈금 표지만 뺀다.
(2) 구 적도 타원 비가 0.15 로 박혀 아래쪽 치수 값의 바탕 테가 적도 앞 실선을 지웠다(J10706-A74 · A76)
    → solidRow 구 `rimRatio`(0.1~0.45) — 적도 · 단면 타원의 세로/가로 비.
(3) 원기둥 윗면 비가 0.15 로 박혀 반지름 지시 화살표 촉 밑동이 윗면 테에 걸렸다(J20706-A32 · A57 · A64)
    → 원기둥 · 원뿔 `rimRatio` — 윗면 · 밑면 · 단면 타원 비.
(4) 원뿔 모선 치수 «17 cm» 낱말 사이 틈으로 점선 한 토막이 보였다(J20801-A61 — 바탕 테는 글자 둘레만 덮는다)
    → measures `gap: true`(label on 만) — 값 글 상자(+2px) 안을 지나는 곡선 토막을 지운다.
주지 않으면 출력 불변(0.15 · 맨 위 숫자 있음 · 곡선 이어짐).
"""

import math
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from elementary import _text_bboxes, render_elementary  # noqa: E402

TEXT = re.compile(r'<text\b[^>]*>([^<]*)</text>')


def stat(kind, **extra):
    spec = {"version": "elem-1", "kind": kind, "yLabel": "(명)", "yStep": 2, "xLabel": "(점)",
            "classes": [50, 60, 70, 80, 90, 100], "values": [3, 6, 9, 8, 4],
            "textWeight": "normal", "tickSize": 12}
    spec.update(extra)
    return render_elementary(spec)


def spheres(**extra):
    item = lambda measure: {"kind": "sphere", "center": True, "fill": "gray", "r": 5,  # noqa: E731
                            "sections": [{"at": 5}], **extra, **measure}
    return {"version": "elem-1", "kind": "solidRow", "maxWidth": 480, "panels": [
        {"title": "(1)", "items": [item({
            "lines": [{"from": "center", "to": "equator@0"}],
            "measures": [{"from": "center", "to": "equator@0", "side": "below", "text": "3 cm", "bow": 3}]})]},
        {"title": "(2)", "items": [item({
            "lines": [{"from": "equator@180", "to": "equator@0"}],
            "measures": [{"from": "equator@180", "to": "equator@0", "side": "below", "text": "10 cm", "bow": 4}]})]},
    ]}


def cylinders(**extra):
    return {"version": "elem-1", "kind": "solidRow", "panels": [
        {"caption": "$A$", "items": [{"kind": "cylinder", "r": 2, "h": 2, "center": True, **extra,
                                      "lines": [{"from": "topCenter", "to": "top@0"}],
                                      "measures": [{"from": "topCenter", "to": "top@0", "side": "above", "bow": 2,
                                                    "text": "2 cm", "label": "leader", "leaderAt": [16, -14]},
                                                   {"from": "top@0", "to": "bottom@0", "side": "right",
                                                    "text": "2 cm"}]}]},
        {"caption": "$B$", "items": [{"kind": "cylinder", "r": 4, "h": 4, "center": True, **extra,
                                      "lines": [{"from": "topCenter", "to": "top@0"}],
                                      "measures": [{"from": "top@0", "to": "bottom@0", "side": "right",
                                                    "text": "4 cm"}]}]},
    ]}


class TopTickLabel(unittest.TestCase):
    def test_histogram_drops_the_top_number_but_keeps_the_grid(self):
        plain = stat("histogram")
        cut = stat("histogram", topTickLabel=False)
        self.assertIn("10", TEXT.findall(plain))
        self.assertNotIn("10", TEXT.findall(cut))
        self.assertIn("8", TEXT.findall(cut))
        # 모눈은 맨 위(10)까지 그대로 — 가로 모눈 줄 수가 같다
        grid = lambda svg: len(re.findall(r'<line [^>]*y1="([\d.]+)"[^>]*y2="\1"', svg))  # noqa: E731
        self.assertEqual(grid(plain) - 1, grid(cut))   # 빠진 것은 맨 위 눈금 표지 하나

    def test_freq_polygon_too(self):
        self.assertNotIn("10", TEXT.findall(stat("freqPolygon", topTickLabel=False)))

    def test_true_is_byte_identical(self):
        for kind in ("histogram", "freqPolygon"):
            self.assertEqual(stat(kind), stat(kind, topTickLabel=True))

    def test_rejects_non_bool(self):
        with self.assertRaises(ValueError):
            stat("histogram", topTickLabel="no")


def front_arc_y(cx, cy, rx, ry, x):
    t = (x - cx) / rx
    return cy + ry * math.sqrt(max(0.0, 1 - t * t))


class SphereRimRatio(unittest.TestCase):
    def test_equator_takes_the_ratio(self):
        svg = render_elementary(spheres(rimRatio=0.4))
        r = float(re.search(r'<circle [^>]*r="([\d.]+)" fill="none"', svg).group(1))
        ry = float(re.search(rf'A {r:g} ([\d.]+) 0 [01] 1', svg.replace(f"A {r:g} {r:g}", "")).group(1))
        self.assertAlmostEqual(ry / r, 0.4, places=2)

    def test_values_leave_the_front_equator_whole(self):
        # 값 글 상자 + 바탕 테(2px)가 적도 앞 호 위에 머문다 — 기본 0.15 에서는 호를 덮는다
        def overlaps(svg):
            circles = [(float(x), float(y), float(r)) for x, y, r in
                       re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="none"', svg)]
            ry = [float(v) for v in re.findall(r'A [\d.]+ ([\d.]+) 0 0 1', svg)]
            hits = 0
            for box in _text_bboxes(svg):
                if "cm" not in box[4]:
                    continue
                cx, cy, r = min(circles, key=lambda c: abs(c[0] - (box[0] + box[2]) / 2))
                e = min(v for v in ry if v < r)
                # 글 상자 추정은 실제 조판보다 넓다 — 가운데 ± 0.4 폭 · 아래는 가운데 + 0.4em + 테 2 + 선 반 굵기
                mid_x, mid_y = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
                for x in (mid_x - 0.4 * (box[2] - box[0]), mid_x, mid_x + 0.4 * (box[2] - box[0])):
                    if mid_y + 0.4 * 12 + 2.0 + 0.7 > front_arc_y(cx, cy, r, e, x):
                        hits += 1
            return hits
        self.assertGreater(overlaps(render_elementary(spheres())), 0)
        self.assertEqual(overlaps(render_elementary(spheres(rimRatio=0.42))), 0)

    def test_default_ratio_is_byte_identical(self):
        self.assertEqual(render_elementary(spheres()), render_elementary(spheres(rimRatio=0.15)))

    def test_rejects_out_of_range(self):
        for bad in (0.05, 0.6, True, "0.3"):
            with self.assertRaises(ValueError):
                render_elementary(spheres(rimRatio=bad))


class CylinderRimRatio(unittest.TestCase):
    def head_inside_top(self, svg):
        cx, cy, rx, ry = map(float, re.search(
            r'<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"', svg).groups())
        head = re.search(r'<polygon points="([^"]+)"', svg).group(1)
        pts = [tuple(map(float, p.split(","))) for p in head.split()]
        # 촉의 세 꼭짓점이 테 선(굵기 1.4)의 안쪽 가장자리보다 안에 있다
        return all(((x - cx) / (rx - 0.7)) ** 2 + ((y - cy) / (ry - 0.7)) ** 2 < 1 for x, y in pts)

    def test_leader_head_base_clears_the_top_rim(self):
        self.assertFalse(self.head_inside_top(render_elementary(cylinders())))
        self.assertTrue(self.head_inside_top(render_elementary(cylinders(rimRatio=0.45))))

    def test_top_and_bottom_take_the_ratio(self):
        svg = render_elementary(cylinders(rimRatio=0.4))
        rx, ry = map(float, re.search(r'<ellipse [^>]*rx="([\d.]+)" ry="([\d.]+)"', svg).groups())
        self.assertAlmostEqual(ry / rx, 0.4, places=2)
        self.assertIn(f"A {rx:g} {ry:g}", svg)   # 밑면 반 호도 같은 비

    def test_default_ratio_is_byte_identical(self):
        self.assertEqual(render_elementary(cylinders()), render_elementary(cylinders(rimRatio=0.15)))
        cone = {"version": "elem-1", "kind": "cone", "r": 6, "h": 8, "view": {"dimensions": ["radius"]}}
        cone_r = {**cone, "view": {**cone["view"], "rimRatio": 0.15}}
        self.assertEqual(render_elementary(cone), render_elementary(cone_r))

    def test_cone_takes_the_ratio(self):
        svg = render_elementary({"version": "elem-1", "kind": "cone", "r": 6, "h": 8,
                                 "view": {"rimRatio": 0.3}})
        self.assertTrue(re.search(r'A ([\d.]+) ([\d.]+) ', svg))
        rx, ry = map(float, re.search(r'A ([\d.]+) ([\d.]+) ', svg).groups())
        self.assertAlmostEqual(ry / rx, 0.3, places=2)

    def test_barrel_refuses(self):
        with self.assertRaises(ValueError):
            render_elementary({"version": "elem-1", "kind": "solidRow", "panels": [
                {"items": [{"kind": "cylinder", "r": 4, "h": 6, "bulge": 1.2, "rimRatio": 0.3}]}]})


def a61(**measure):
    return {"version": "elem-1", "kind": "cone", "r": 8, "h": 15, "view": {
        "rightAngle": True,
        "measures": [{"from": "apex", "to": "rim@0", "side": "right", "text": "17 cm", **measure}]}}


class MeasureGap(unittest.TestCase):
    def curve(self, svg):
        return re.search(r'<path d="(M [^"]+)" fill="none" stroke="#111111" stroke-width="[\d.]+" '
                         r'stroke-dasharray', svg).group(1)

    def test_gap_cuts_the_curve_around_the_value(self):
        plain, cut = render_elementary(a61()), render_elementary(a61(gap=True))
        self.assertEqual(self.curve(plain).count("M "), 1)
        self.assertEqual(self.curve(cut).count("M "), 2)
        box = [b for b in _text_bboxes(cut) if b[4] == "17 cm"][0]
        nums = [float(v) for v in re.findall(r"-?[\d.]+", self.curve(cut))]
        ends = [(nums[i], nums[i + 1]) for i in range(0, len(nums), 2)]
        # 토막 끝점은 글 상자 밖(+2px 가장자리)에 머문다
        for x, y in ends[::3] + ends[2::3]:
            inside = box[0] - 1.9 < x < box[2] + 1.9 and box[1] - 1.9 < y < box[3] + 1.9
            self.assertFalse(inside, (x, y, box))

    def test_gap_false_is_byte_identical(self):
        self.assertEqual(render_elementary(a61()), render_elementary(a61(gap=False)))

    def test_gap_is_for_label_on_only(self):
        with self.assertRaises(ValueError):
            render_elementary(a61(gap=True, label="leader", leaderAt=[20, 10]))
        with self.assertRaises(ValueError):
            render_elementary(a61(gap="yes"))


if __name__ == "__main__":
    unittest.main()
