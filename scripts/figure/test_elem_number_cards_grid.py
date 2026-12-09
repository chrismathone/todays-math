"""numberCards 엔진 5차(2026-12-09, 초3 2-6-2) — perRow · size · title · beside(표) · besideBelow."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402

CARDS = ["과학관", "놀이공원", "박물관", "수영장"] * 5 + ["과학관", "박물관"]
TABLE = {"kind": "table", "headers": ["장소", "과학관", "합계"], "rows": [["학생 수(명)", "", ""]]}


def draw(**kw):
    return elementary.render_elementary({"version": "elem-1", "kind": "numberCards", "cards": CARDS, **kw})


class CardsGrid(unittest.TestCase):
    def test_rows_and_table(self):
        svg = draw(perRow=6, size=11, title="조사 (친구 22명)", beside=TABLE, besideBelow=True)
        for c in set(CARDS):
            self.assertIn(c, svg)
        self.assertIn("학생 수(명)", svg)
        self.assertIn("친구 22명", svg)

    def test_old_bytes_kept(self):
        spec = {"version": "elem-1", "kind": "numberCards", "cards": ["3", "7", "0"]}
        self.assertNotIn('font-size="13"', elementary.render_elementary(spec))

    def test_rejects(self):
        for kw in ({"perRow": 0}, {"size": 30}, {"title": "$22$명"}, {"beside": {"kind": "bar"}},
                   {"perRow": 12, "beside": TABLE}):
            with self.assertRaises(ValueError, msg=kw):
                draw(**kw)


if __name__ == "__main__":
    unittest.main()
