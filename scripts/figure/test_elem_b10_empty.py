"""base10 엔진 6차 B7 (2026-12-09) — 빈 자리 칸(emptyPlaces): 모형이 없는 자리도 열을 두고 옅은 점선 칸으로.

초3 2-1-1 f3(104×2 — 십 칸이 비어 있음).
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import elementary  # noqa: E402

ROW = {"hundreds": 1, "tens": 0, "ones": 4, "label": "104"}
SPEC = {"version": "elem-1", "kind": "base10", "align": "place", "heads": True, "rows": [ROW, ROW]}


class Empty(unittest.TestCase):
    def test_empty_column_kept_with_head(self):
        plain = elementary.render_elementary(SPEC)
        self.assertNotIn(">십<", plain)
        svg = elementary.render_elementary({**SPEC, "emptyPlaces": ["tens"]})
        heads = {t: float(x) for x, t in re.findall(r'<text x="([\d.]+)"[^>]*>([백십일])</text>', svg)}
        self.assertLess(heads["백"], heads["십"])
        self.assertLess(heads["십"], heads["일"])
        self.assertEqual(svg.count('fill="#f6f6f6"'), 2)   # 줄마다 옅은 빈 칸 하나

    def test_rejects(self):
        for bad in (["tenz"], ["tens", "tens"], "tens"):
            with self.assertRaises(ValueError):
                elementary.render_elementary({**SPEC, "emptyPlaces": bad})


if __name__ == "__main__":
    unittest.main()
