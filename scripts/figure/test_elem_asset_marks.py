"""assetScene 엔진 5차(2026-12-09) — 묶음 상자 · 원/타원 · 흐림 · 굵은 선 · 라벨 크기."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402

BASE = {"version": "elem-1", "kind": "assetScene", "canvas": [200, 120], "items": [{"asset": "can", "x": 20, "y": 10, "w": 30}]}


def draw(**kw):
    return elementary.render_elementary({**BASE, **kw})


class Marks(unittest.TestCase):
    def test_box_under_items(self):
        svg = draw(boxes=[{"x": 10, "y": 5, "w": 60, "h": 80, "fill": "light"}])
        self.assertLess(svg.index('stroke-dasharray="4 3"'), svg.index("<g transform"))
        self.assertIn('fill="#f6f6f6"', svg)

    def test_circles_opacity_bold_size(self):
        svg = elementary.render_elementary({**BASE, "items": [{"asset": "can", "x": 20, "y": 10, "w": 30, "opacity": 0.4}],
                                            "circles": [{"cx": 100, "cy": 60, "r": 20, "center": True}, {"cx": 100, "cy": 100, "rx": 40, "ry": 8, "dash": True}],
                                            "segments": [[100, 60, 120, 60, "bold"]], "fontSize": 13,
                                            "labels": [{"x": 130, "y": 60, "text": "가", "anchor": "start"}]})
        self.assertIn('opacity="0.4"', svg)
        self.assertEqual(svg.count("<ellipse cx=\"100\""), 2)
        self.assertIn('stroke-width="2.4"', svg)
        self.assertIn('font-size="13" text-anchor="start"', svg)

    def test_label_rotate(self):
        svg = draw(labels=[{"x": 50, "y": 40, "text": "25 cm", "rotate": -22.5}])
        self.assertIn('<g transform="rotate(-22.5 50 40)"><text', svg)
        with self.assertRaises(ValueError):
            draw(labels=[{"x": 0, "y": 0, "text": "a", "rotate": 120}])
        svg = draw(labels=[{"x": 50, "y": 40, "text": "25 cm", "halo": True}])
        self.assertIn('<text paint-order="stroke" stroke="#ffffff"', svg)

    def test_overlay_ink_follows_board(self):
        """덧그림(상자 · 선 · 원 · 글)의 잉크는 지면이 currentColor 로 바꾸는 #111111 — #333 은 칠판에서 검게 남았다(e3 2-4-1)."""
        svg = elementary.render_elementary({**BASE, "boxes": [{"x": 10, "y": 5, "w": 60, "h": 80}],
                                            "circles": [{"cx": 100, "cy": 60, "r": 20, "center": True}],
                                            "segments": [[100, 60, 120, 60]],
                                            "labels": [{"x": 130, "y": 60, "text": "가"}]})
        overlay = svg[:svg.index("<g transform")] + svg[svg.rindex("</g>"):]
        self.assertNotIn("#333", overlay)
        self.assertGreaterEqual(svg.count('"#111111"'), 5)

    def test_rejects(self):
        for kw in ({"boxes": [{"x": 0, "y": 0, "w": 10, "h": 10, "fill": "red"}]},
                   {"circles": [{"cx": 0, "cy": 0, "r": 3, "rx": 2}]},
                   {"segments": [[0, 0, 1, 1, "thick"]]},
                   {"fontSize": 30, "labels": [{"x": 0, "y": 0, "text": "a"}]}):
            with self.assertRaises(ValueError, msg=kw):
                draw(**kw)


if __name__ == "__main__":
    unittest.main()
