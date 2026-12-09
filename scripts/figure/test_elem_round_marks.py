"""둥근 입체 엔진 5차(2026-12-09, 초6 2-6) — 빗금 면 · 면 이름표 · 높이 화살표 · 통 · 컵 · 원뿔 선 긋기 · 점 이름 ·
구 겉면 점 · 펼친 그림 자른 변 · 기호 치수 · 칸 아래 이름 · 칸 사이 화살표 · 구 쌓기."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402


def row(*panels, **kw):
    return elementary.render_elementary({"version": "elem-1", "kind": "solidRow", "panels": list(panels), **kw})


def one(item, **panel):
    return row({"items": [item], **panel})


class Round(unittest.TestCase):
    def test_hatch_faces_and_labels(self):
        svg = one({"kind": "cylinder", "r": 2, "h": 6, "hatchFaces": ["top", "bottom"],
                   "faceLabels": {"top": "밑면", "bottom": "밑면", "side": "옆면"}})
        self.assertEqual(svg.count('data-figure-tone="hatch"'), 2)
        self.assertEqual(svg.count(">밑면<"), 2)
        self.assertIn(">옆면<", svg)
        with self.assertRaises(ValueError):
            one({"kind": "cone", "r": 2, "h": 4, "hatchFaces": ["top"]})
        with self.assertRaises(ValueError):
            one({"kind": "cylinder", "r": 2, "h": 4, "faceLabels": {"apex": "꼭짓점"}})

    def test_height_arrows(self):
        svg = one({"kind": "cylinder", "r": 2, "h": 6,
                   "heightArrows": [{"side": "left", "label": "㉠"}, {"side": "right", "label": "㉡"}]})
        self.assertIn(">㉠<", svg)
        self.assertIn(">㉡<", svg)
        with self.assertRaises(ValueError):
            one({"kind": "cylinder", "r": 2, "h": 6, "heightArrows": [{"side": "left"}, {"side": "left"}]})

    def test_cup_and_barrel(self):
        one({"kind": "cone", "r": 2, "topRadius": 3, "h": 6})
        svg = one({"kind": "cylinder", "r": 2, "h": 6, "bulge": 1.3})
        self.assertEqual(svg.count(" Q "), 2)
        with self.assertRaises(ValueError):
            one({"kind": "cone", "r": 2, "topRadius": 3, "h": 6, "removed": True})
        with self.assertRaises(ValueError):
            one({"kind": "cylinder", "r": 2, "h": 6, "bulge": 1.3, "hatchFaces": ["top"]})

    def test_cone_lines_and_points(self):
        svg = one({"kind": "cone", "r": 3, "h": 6, "surface": False, "rulings": 12})
        self.assertEqual(svg.count("<line"), 13)  # 선 12 + 점선 축
        svg = one({"kind": "cone", "r": 3, "h": 4, "points": {"apex": "ㄱ", "center": "ㅇ",
                   "rim": [{"angle": 130, "label": "ㄴ"}, {"angle": 55, "label": "ㄷ"}]},
                   "generators": [130, 55], "radiusTo": 130, "rightAngle": True})
        for t in "ㄱㅇㄴㄷ":
            self.assertIn(f">{t}<", svg)
        with self.assertRaises(ValueError):
            one({"kind": "cone", "r": 3, "h": 4, "rulings": 12})

    def test_sphere_points(self):
        svg = one({"kind": "sphere", "r": 4, "center": True, "centerLabel": "ㅇ",
                   "rimPoints": [{"angle": 40, "label": "ㄱ"}], "radii": "dashed"})
        self.assertIn(">ㄱ<", svg)
        with self.assertRaises(ValueError):
            one({"kind": "sphere", "r": 4, "rimPoints": [{"angle": 40, "label": "ㄱ"}]})
        svg = one({"kind": "sphere", "r": 4, "hemisphere": True, "hatchFaces": ["top"]})
        self.assertIn('data-figure-tone="hatch"', svg)
        bowl = svg.split("<path ")[1]           # 둥근 겉 윤곽 — 닫지 않는다(자른 면을 가로지르는 지름 선이 없어야)
        self.assertNotIn(" Z\"", bowl)

    def test_net_cut_and_symbols(self):
        svg = one({"kind": "netCylinder", "r": 3, "h": 5, "cutEdges": "dashed"})
        self.assertEqual(svg.count('stroke-width="2.4" stroke-dasharray="6 4"'), 2)
        svg = one({"kind": "netCylinder", "r": 3, "h": 5, "edgeLabels": {"top": "㉠", "left": "㉡"}})
        self.assertIn("㉠", svg)
        self.assertIn("㉡", svg)

    def test_row_caption_connector_stack(self):
        svg = row({"items": [{"kind": "cylinder", "r": 2, "h": 6}], "caption": "가"},
                  {"items": [{"kind": "cylinder", "r": 2, "h": 6}], "caption": "나"}, connector="arrow", maxWidth=480)
        self.assertIn(">가<", svg)
        self.assertIn("<polygon", svg)
        svg = row({"items": [{"kind": "sphere", "r": 9, "center": True}, {"kind": "sphere", "r": 6, "center": True}],
                   "stack": True, "floorLine": True, "centerLine": True, "heightArrow": {"side": "left"}})
        self.assertGreaterEqual(svg.count("<circle"), 5)
        with self.assertRaises(ValueError):
            row({"items": [{"kind": "cylinder", "r": 2, "h": 6}], "floorLine": True})


if __name__ == "__main__":
    unittest.main()
