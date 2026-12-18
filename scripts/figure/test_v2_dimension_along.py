"""v2 치수 `label_at: "out_along"/"in_along"` — 값 자리를 꼭대기 하나가 아니라 곡선을 따라 찾는다
(2026-12-19 스캔 다시 그리기 J20705-A46 — ∠GCB 좁은 쐐기 안 GC «12 cm»).

"out"/"in" 은 꼭대기(t=0.5) 옆만 보아 좁은 쐐기에서 다 막힌다. 새 값은 곡선 위 t 를 가운데부터
미끄러지며 그 자리 곡선의 법선 쪽으로 같은 사다리를 본다. "out"/"in" 의 출력은 그대로다.
"""

import copy
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import (  # noqa: E402
    FigureSpecError, GeometryValidationError, compile_figure_spec, render_figure_spec)

REJECTED = (FigureSpecError, GeometryValidationError)

# J20705-A46 f0 — 삼각형 ABC 의 무게중심 G, GC 치수가 ∠GCB 안으로 휜다.
WEDGE = {
    "version": 2,
    "points": {"A": [105.57778, 16.242735], "B": [15.430599, 133.19043],
               "C": [146.996755, 133.19043], "D": [60.504189, 74.716583],
               "E": [83.040984, 45.479659], "F": [126.287267, 74.716583],
               "G": {"x": 89.335044, "y": 94.207865, "dot": True}},
    "segments": {"AE": {"points": ["A", "E"], "ticks": 2}, "ED": {"points": ["E", "D"], "ticks": 2},
                 "DB": ["D", "B"], "AF": ["A", "F"], "FC": ["F", "C"], "BC": ["B", "C"],
                 "EF": ["E", "F"], "DF": ["D", "F"], "DC": ["D", "C"], "BF": ["B", "F"]},
    "dimensions": {"dGC": {"points": ["G", "C"], "label": "12 cm", "side": "left",
                           "stroke": "dot", "cross": True, "bow": 0.2, "font_size": 14}},
    "labels": {k: {"text": k, "position": p} for k, p in
               (("A", "N"), ("B", "W"), ("C", "E"), ("D", "W"), ("E", "W"), ("F", "E"), ("G", "N"))},
}


def wedge(**dimension):
    spec = copy.deepcopy(WEDGE)
    spec["dimensions"]["dGC"].update(dimension)
    return spec


def layout(spec):
    return compile_figure_spec(spec).resolve().dimension_layouts["dGC"]


class AlongLabelTest(unittest.TestCase):
    def test_out_is_refused_in_the_narrow_wedge(self):
        # 이 시험의 전제 — 꼭대기 한 자리만 보는 "out" 은 쐐기 안에 자리가 없다.
        with self.assertRaises(REJECTED):
            render_figure_spec(wedge(label_at="out"))

    def test_out_along_finds_room_inside_the_wedge(self):
        lay = layout(wedge(label_at="out_along"))
        self.assertLess(lay.label_t, 0.4)          # 꼭대기가 아니라 G 쪽으로 미끄러졌다
        box = lay.label_box
        bc_y = WEDGE["points"]["B"][1]
        self.assertLess(box[3], bc_y)              # 값이 BC 위 — 삼각형 안에 있다
        self.assertGreater(box[0], WEDGE["points"]["B"][0])

    def test_value_does_not_break_the_curve(self):
        svg = render_figure_spec(wedge(label_at="out_along"))
        self.assertIn("12", svg)
        lay = layout(wedge(label_at="out_along"))
        self.assertIsNone(lay.gap)

    def test_old_values_unchanged_and_bad_value_rejected(self):
        same = wedge(label_at="out", bow=0.35, cross=["BC"], font_size=None)
        same["dimensions"]["dGC"].pop("font_size")
        self.assertEqual(layout(same).label_t, 0.5)
        with self.assertRaises(REJECTED):
            render_figure_spec(wedge(label_at="along"))


if __name__ == "__main__":
    unittest.main()
