"""저울(엔진 5차 2026-12-09, 초3 2-5) — balance tilt · caption · beside, clocks 접시저울 눈금판."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402


def draw(kind, **kw):
    return elementary.render_elementary({"version": "elem-1", "kind": kind, **kw})


class Balance(unittest.TestCase):
    def test_level_unchanged(self):
        a = draw("balance", left=[{"shape": "weight"}], right=[{"shape": "box"}])
        self.assertTrue(a.startswith('<svg viewBox="0 0 '))
        self.assertIn(" 123\"", a)

    def test_tilt_moves_pans(self):
        svg = draw("balance", left=[], right=[], tilt="left", caption="기울어짐")
        self.assertIn(">기울어짐<", svg)
        level = draw("balance", left=[], right=[], caption="x")
        self.assertNotEqual(svg.replace("기울어짐", "x"), level)

    def test_beside(self):
        svg = draw("balance", left=[], right=[], caption="가", beside=[{"left": [], "right": [], "tilt": "right", "caption": "나"}])
        self.assertIn(">가<", svg)
        self.assertIn(">나<", svg)
        with self.assertRaises(ValueError):
            draw("balance", left=[], right=[], tilt="up")
        with self.assertRaises(ValueError):
            draw("balance", left=[], right=[], beside=[{"left": [{"shape": "box", "label": "a"}], "right": []}])


class Dial(unittest.TestCase):
    def test_ticks_and_needle(self):
        svg = draw("clocks", items=[{"dial": {"labels": ["0", "1 kg", "2 kg", "3 kg", "4 kg"], "minor": 4, "needle": 7}}])
        for t in ("0", "1 kg", "4 kg"):
            self.assertIn(f">{t}<", svg)
        self.assertEqual(svg.count('data-figure-emphasis="1"'), 1)

    def test_rejects(self):
        with self.assertRaises(ValueError):
            draw("clocks", items=[{"dial": {"labels": ["0", "1"], "minor": 4, "needle": 5}}])
        with self.assertRaises(ValueError):
            draw("clocks", items=[{"dial": {"labels": ["0", "1"]}}, {"hour": 3, "minute": 0}])


if __name__ == "__main__":
    unittest.main()
