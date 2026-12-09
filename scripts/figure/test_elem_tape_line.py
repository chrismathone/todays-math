"""tapeRows 엔진 6차 B7 (2026-12-09) — 띠 아래 같은 길이의 수직선 줄(row.line) · 칸 나눔 20까지.

초6 1-4-3 f2(바둑돌 20개 띠 + 0 · 1 수직선).
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import elementary  # noqa: E402

TAPE = {"cells": [{"length": 13, "divide": 13, "shade": "medium", "label": "흰 돌 13개"}, {"length": 7, "divide": 7}]}
LINE = {"line": True, "cells": [{"length": 20}]}


def render(**k):
    return elementary.render_elementary({"version": "elem-1", "kind": "tapeRows", **k})


class Line(unittest.TestCase):
    def test_line_row_spans_tape(self):
        svg = render(rows=[TAPE, LINE], notes=[{"row": 1, "side": "below", "from": 0, "to": 0, "label": "0"},
                                              {"row": 1, "side": "below", "from": 20, "to": 20, "label": "1"}])
        rects = re.findall(r'<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"', svg)
        left = min(float(x) for x, _ in rects)
        right = max(float(x) + float(w) for x, w in rects)
        segs = [tuple(map(float, m)) for m in re.findall(
            r'<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="\2"', svg)]
        axis = max(segs, key=lambda s: s[2] - s[0])
        self.assertAlmostEqual(axis[0], left, places=1)
        self.assertAlmostEqual(axis[2], right, places=1)

    def test_rejects(self):
        for bad in ({"line": True, "cells": [{"length": 20, "shade": "light"}]},
                    {"line": "yes", "cells": [{"length": 20}]},
                    {"cells": [{"length": 21, "divide": 21}]}):
            with self.assertRaises(ValueError):
                render(rows=[TAPE, bad])


if __name__ == "__main__":
    unittest.main()


class Ticks(unittest.TestCase):
    def test_ticks_at_cell_bounds(self):
        one = render(rows=[TAPE, LINE])
        many = render(rows=[TAPE, {"line": True, "cells": [{"length": 1} for _ in range(19)] + [{"length": 1}]}])
        self.assertEqual(many.count("<line") - one.count("<line"), 19)
