"""base10 free 무리의 선택 키 gap: 0 — 모형을 빈틈없이 붙인다(초3 2-1-3 f1 · 백 모형 8×2 직사각형, 2026-12-09)."""
import re
import unittest

from elementary import render_elementary


def spec(**g):
    return {"version": "elem-1", "kind": "base10", "layout": "free", "width": 340,
            "rows": [[{"model": "hundred", "count": 16, "perRow": 8, **g}]]}


def flats(svg):
    return sorted({(float(x), float(y)) for x, y, _w in re.findall(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="\3"', svg)})


class Gap0(unittest.TestCase):
    def test_default_unchanged_has_gaps(self):
        self.assertIn("<svg", render_elementary(spec()))

    def test_gap0_tiles_touch(self):
        svg = render_elementary(spec(gap=0))
        pts = flats(svg)
        xs = sorted({x for x, _ in pts}); ys = sorted({y for _, y in pts})
        self.assertEqual(len(xs), 8); self.assertEqual(len(ys), 2)
        w = re.search(r'<rect x="[\d.]+" y="[\d.]+" width="([\d.]+)" height="\1"', svg).group(1)
        steps = {round(b - a, 2) for a, b in zip(xs, xs[1:])} | {round(ys[1] - ys[0], 2)}
        self.assertEqual(steps, {round(float(w), 2)})

    def test_gap_only_zero(self):
        for bad in (1, True, "0"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                render_elementary(spec(gap=bad))


if __name__ == "__main__":
    unittest.main()
