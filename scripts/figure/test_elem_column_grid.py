"""columnOp 엔진 5차 (G) 2026-12-09(초4 1-3-2) — 자리 칸 틀 grid."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402


def draw(grid, **kw):
    return elementary.render_elementary({"version": "elem-1", "kind": "columnOp", "top": "418", "op": "×",
                                         "bottom": "37", "grid": grid, **kw})


class ColumnGrid(unittest.TestCase):
    def test_grid(self):
        svg = draw({"places": 5, "carry": True, "partials": 2, "hatch": [{"partial": 2, "place": 0}]})
        self.assertIn(">만<", svg)
        # 머리 5 + 받아올림 5 + 두 수 10 + 부분 곱 10 + 곱 5
        self.assertEqual(svg.count("<rect "), 35)
        self.assertEqual(svg.count('stroke-width="1.6"'), 2)
        plain = draw({"places": 5, "carry": True, "partials": 2})
        self.assertEqual(svg.count("<path "), plain.count("<path ") + 1)

    def test_rejects(self):
        for g in ({"places": 7}, {"places": 2}, {"partials": 1, "hatch": [{"partial": 2, "place": 0}]},
                  {"foo": 1}, {"places": 5, "carry": "y"}):
            with self.assertRaises(ValueError, msg=g):
                draw(g)
        with self.assertRaises(ValueError):
            draw({"places": 5}, heads=3)


if __name__ == "__main__":
    unittest.main()
