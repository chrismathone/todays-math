"""numberLine 엔진 5차(2026-12-09, 초5 1-4-5) — links(줄 사이 대응 점선) · upperTick(위쪽만 다른 눈금)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402


def draw(**kw):
    return elementary.render_elementary({"version": "elem-1", "kind": "numberLine", "max": 1, "tick": 0.1,
                                         "major": 1, **kw})


class Links(unittest.TestCase):
    def test_links(self):
        lines = [{"numbers": [0, 0.1, 1]}, {"min": 0, "max": 0.1, "tick": 0.01, "major": 0.1, "fit": True}]
        plain = draw(lines=lines)
        svg = draw(lines=lines, links=[{"from": [0, 0], "to": [1, 0]}, {"from": [0, 0.1], "to": [1, 0.1]}])
        self.assertEqual(svg.count('stroke-dasharray="4 3"') - plain.count('stroke-dasharray="4 3"'), 2)
        with self.assertRaises(ValueError):
            draw(lines=lines, links=[{"from": [1, 0], "to": [0, 0]}])

    def test_upper_tick(self):
        plain = draw(lines=[{}])
        svg = draw(lines=[{"upperTick": 0.2}])
        self.assertEqual(svg.count("<line") - plain.count("<line"), 6)
        with self.assertRaises(ValueError):
            draw(lines=[{"upperTick": 0}])


if __name__ == "__main__":
    unittest.main()
