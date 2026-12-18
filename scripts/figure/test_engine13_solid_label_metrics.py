"""엔진 13차(2026-12-19, 스캔 다시 그리기 b0045 J20706-A46) — 입체 라벨 폭을 조판 폭으로.

구 centerLabel `\\mathrm{O}^{\\prime}` 은 지면에 O′ 로 바르게 찍히지만, 엔진이 틀 · 닿음을 **날 글자 길이**
(19자)로 재 칸이 부풀고(viewBox 338×56) 구가 작아져 이름이 윤곽에 닿았다.
→ solidRow(및 `view` 를 단 한 입체)가 서버의 `label_metrics`(MathJax 로 잰 [폭, 위, 아래] em)를 받아
   `_bounds` · 마지막 `_svg` · 치수 값 · 지시 화살표 글 상자를 그 폭으로 잰다.
→ 오른쪽 중심 이름(`centerLabelSide: "right"`)은 잉크 높이와 적도 앞뒤 호 사이를 견줘, 들면 점 바로 옆
   (잉크 가운데가 중심 줄) · 테 없이 — 안 들면 11차대로 뒤 호 위로.
서버는 TeX 표기(`\\ ^ _ { }`)가 든 입체 라벨만 잰다 — 주지 않으면 출력 불변.
"""

import copy
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from elementary import render_elementary  # noqa: E402

PRIME = "\\mathrm{O}^{\\prime}"
# MathJax 가 잰 O′ (mathjaxLabel.typesetLabel — 폭 · 위 · 아래 em)
PRIME_METRIC = [1.0556, 0.759, 0.022]
VIEWBOX = re.compile(r'viewBox="0 0 ([\d.]+) ([\d.]+)"')


def a46(ratio=0.28, metrics=True):
    def sphere(r, label):
        return {"kind": "sphere", "r": r, "center": True, "centerLabel": label, "centerLabelSide": "right",
                "sections": [{"at": r}], "fill": "gray", "rimRatio": ratio}
    spec = {"version": "elem-1", "kind": "solidRow",
            "panels": [{"items": [sphere(3, "O")]}, {"items": [sphere(5, PRIME)]}]}
    if metrics:
        spec["label_metrics"] = {PRIME: list(PRIME_METRIC)}
    return spec


def viewbox(svg):
    w, h = VIEWBOX.search(svg).groups()
    return float(w), float(h)


def circles(svg):
    return [(float(cx), float(cy), float(r)) for cx, cy, r in
            re.findall(r'<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"', svg) if float(r) > 3]


def label_tag(svg, text):
    return re.search(r'<text\b[^>]*>' + re.escape(text) + '</text>', svg).group(0)


class SolidLabelMetrics(unittest.TestCase):
    def test_typeset_width_lets_the_spheres_grow(self):
        """날 글자 길이로 재면 O′ 하나가 칸을 먹어 구 반지름이 작다 — 조판 폭이면 커진다."""
        raw = render_elementary(a46(metrics=False))
        typeset = render_elementary(a46())
        big_raw = max(r for _, _, r in circles(raw))
        big_new = max(r for _, _, r in circles(typeset))
        self.assertGreater(big_new, big_raw * 1.5)
        self.assertGreater(viewbox(typeset)[1], viewbox(raw)[1] * 1.5)

    def test_prime_sits_beside_the_center_without_halo(self):
        svg = render_elementary(a46())
        (cx, cy, r) = max(circles(svg), key=lambda c: c[2])
        tag = label_tag(svg, PRIME)
        y = float(re.search(r' y="([-\d.]+)"', tag).group(1))
        x = float(re.search(r' x="([-\d.]+)"', tag).group(1))
        self.assertAlmostEqual(x, cx + 5, places=1)
        # 잉크 가운데(기준선 y+0.333em 에서 ascent/descent)가 중심 줄
        ink_mid = y + 0.333 * 13 - (PRIME_METRIC[1] - PRIME_METRIC[2]) / 2 * 13
        self.assertAlmostEqual(ink_mid, cy, delta=0.05)
        self.assertNotIn("paint-order", tag)

    def test_small_sphere_lifts_when_the_equator_is_too_flat(self):
        """작은 구(0.28): 잉크가 호 사이에 안 든다 — 11차대로 뒤 호 위(점보다 위)."""
        svg = render_elementary(a46())
        (cx, cy, r) = min(circles(svg), key=lambda c: c[2])
        y = float(re.search(r' y="([-\d.]+)"', label_tag(svg, "O")).group(1))
        self.assertLess(y, cy - r * 0.28)

    def test_small_sphere_beside_center_with_rounder_equator(self):
        svg = render_elementary(a46(ratio=0.32))
        (cx, cy, r) = min(circles(svg), key=lambda c: c[2])
        tag = label_tag(svg, "O")
        y = float(re.search(r' y="([-\d.]+)"', tag).group(1))
        self.assertLess(abs(y + 0.333 * 13 - (0.72 - 0.03) / 2 * 13 - cy), 0.05)
        self.assertNotIn("paint-order", tag)

    def test_empty_or_unused_metrics_keep_bytes(self):
        """받은 치수가 비었거나 그림에 없는 라벨뿐이면 예전 그대로."""
        spec = a46(metrics=False)
        spec["panels"][1]["items"][0]["centerLabel"] = "P"
        spec["panels"][1]["items"][0].pop("centerLabelSide")
        spec["panels"][0]["items"][0].pop("centerLabelSide")
        base = render_elementary(spec)
        for metrics in ({}, {"Q^{2}": [1.0, 0.8, 0.1]}):
            given = copy.deepcopy(spec)
            given["label_metrics"] = metrics
            self.assertEqual(render_elementary(given), base)

    def test_single_solid_view_takes_metrics(self):
        spec = {"version": "elem-1", "kind": "sphere", "r": 5, "view": {
            "center": True, "centerLabel": PRIME, "centerLabelSide": "right", "sections": [{"at": 5}]}}
        raw = render_elementary(spec)
        given = render_elementary({**spec, "label_metrics": {PRIME: list(PRIME_METRIC)}})
        self.assertLess(viewbox(given)[0] / viewbox(given)[1], viewbox(raw)[0] / viewbox(raw)[1])

    def test_metrics_reach_measure_values(self):
        """치수 값(measures.text)도 같은 자 — TeX 값이 날 길이로 재이면 값이 곡선에서 멀리 뜬다."""
        def cyl(metrics):
            spec = {"version": "elem-1", "kind": "solidRow", "panels": [{"items": [{
                "kind": "cylinder", "r": 3, "h": 4, "center": True,
                "measures": [{"from": "top@0", "to": "bottom@0", "side": "right", "text": "\\sqrt{3}\\,\\mathrm{cm}"}]}]}]}
            if metrics:
                spec["label_metrics"] = {"\\sqrt{3}\\,\\mathrm{cm}": [2.6, 0.8, 0.1]}
            return render_elementary(spec)
        def gap(svg):
            # 값 글의 x(가운데) − 치수 곡선 시작점 x — 값이 곡선에서 얼마나 밖으로 밀렸나
            text_x = float(re.search(r'<text\b[^>]* x="([-\d.]+)"[^>]*>\\sqrt', svg).group(1))
            start_x = float(re.search(r'<path d="M ([-\d.]+) [-\d.]+ Q[^"]*" fill="none"[^>]*stroke-dasharray="3 2.5"',
                                      svg).group(1))
            return text_x - start_x
        self.assertNotEqual(cyl(True), cyl(False))
        self.assertLess(gap(cyl(True)), gap(cyl(False)))

    def test_bad_metrics_rejected(self):
        for bad in ({PRIME: [1.0, 0.7]}, {PRIME: "wide"}, [1, 2, 3], {PRIME: [-1, 0.7, 0.1]}):
            spec = a46()
            spec["label_metrics"] = bad
            with self.assertRaises(ValueError):
                render_elementary(spec)


if __name__ == "__main__":
    unittest.main()
