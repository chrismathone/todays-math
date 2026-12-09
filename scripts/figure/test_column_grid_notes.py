"""columnOp grid 에 notes — 틀 오른쪽 차례 글(초3 1-4-3 f2 «1×4 · 8×4», 리드 2026-12-09).

grid 는 notes 를 받고도 그리지 않았다(폭도 그대로). 이제 칸 오른쪽에 그리고 그만큼 폭을 넓힌다.
"""
import re
import unittest

from elementary import render_elementary

BASE = {"version": "elem-1", "kind": "columnOp", "top": "81", "op": "×", "bottom": "4", "grid": {"places": 3}}


def width(svg):
    return float(re.match(r'<svg viewBox="0 0 ([\d.]+) ', svg).group(1))


class GridNotes(unittest.TestCase):
    def test_without_notes_unchanged(self):
        self.assertTrue(render_elementary(BASE).startswith('<svg viewBox="0 0 112 110"'))

    def test_notes_drawn_right_of_grid_and_widen(self):
        plain = render_elementary(BASE)
        svg = render_elementary({**BASE, "notes": ["$1\\times4$", "$8\\times4$"]})
        self.assertIn(">$1\\times4$</text>", svg)
        self.assertIn(">$8\\times4$</text>", svg)
        xs = [float(x) for x in re.findall(r'<text x="([\d.]+)"[^>]*>\$\d\\times4\$</text>', svg)]
        self.assertTrue(all(x > width(plain) - 6 for x in xs))
        self.assertGreater(width(svg), width(plain))

    def test_bad_notes_throw(self):
        for bad in (["a", "b", "c", "d"], [""], "x"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                render_elementary({**BASE, "notes": bad})


if __name__ == "__main__":
    unittest.main()
