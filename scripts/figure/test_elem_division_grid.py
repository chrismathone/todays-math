"""longDivision frame 칸 틀(엔진 5차 2026-12-09, 초3 2-2) — 단마다 칸 · 점선 칸 · 화살표 여럿 · 자리 이름 · 몫/나머지 글."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "vendor", "figure-engine"))
import elementary  # noqa: E402


def render(dividend, divisor, frame):
    return elementary.render_elementary({"version": "elem-1", "kind": "longDivision", "dividend": dividend,
                                         "divisor": divisor, "quotient": None, "steps": None, "frame": frame})


class Decimal(unittest.TestCase):
    def test_shift_arcs_points_pad(self):
        svg = render("4", "0.16", {"pad": {"boxes": 2, "point": True}, "shift": {"places": 2, "newPoint": True}})
        self.assertEqual(svg.count("<path d=\"M"), 2 + 1)  # 굽은 화살표 둘 + 괄호
        self.assertEqual(svg.count('r="1.7"'), 2)
        self.assertEqual(svg.count("<rect "), 2)
        svg = render("4.35", "0.6", {"shift": {"places": 1, "oldPoint": "faint"}})
        self.assertEqual(svg.count('data-figure-tone="muted"'), 2)

    def test_shift_rejects(self):
        for dv, d, frame in (("0.72", "0.08", {"shift": {"places": 1}}),
                             ("1.8", "0.12", {"shift": {"places": 2}}),
                             ("4", "0.16", {"pad": {"boxes": 2}, "shift": {"places": 2}}),
                             ("0.72", "0.08", {"boxes": [0]})):
            with self.assertRaises(ValueError, msg=(dv, d, frame)):
                render(dv, d, frame)


class Grid(unittest.TestCase):
    def test_stages_cells_and_arrows(self):
        svg = render("876", 6, {"boxes": [0, 1, 2], "stages": [
            {"subtract": [0], "rest": [0, {"at": 1, "dashed": True}]},
            {"subtract": [0, 1], "rest": [1, {"at": 2, "dashed": True}]},
            {"subtract": [1, 2], "rest": [2]}],
            "arrows": [{"from": 1, "toStage": 0}, {"from": 2, "toStage": 1}]})
        self.assertEqual(svg.count("<rect "), 3 + 1 + 1 + 2 + 1 + 2 + 1)  # 몫 3 + 칸(점선 칸은 path)
        self.assertEqual(svg.count('data-figure-emphasis="1"'), 2)
        self.assertEqual(svg.count("<polygon"), 2)

    def test_notes_and_place_names(self):
        svg = render("75", 4, {"boxes": [0, 1], "quotientNote": "몫", "stages": [
            {"subtract": [0], "rest": [0, 1]}, {"subtract": [0, 1], "rest": [{"at": 1, "dashed": True, "note": "나머지"}]}]})
        self.assertIn(">몫<", svg)
        self.assertIn(">나머지<", svg)
        svg = render("44", 2, {"placeNames": {"below": ["십의 자리", "일의 자리"]}, "digitRules": True})
        self.assertEqual(svg.count('data-figure-tone="muted"'), 2)
        self.assertEqual(svg.count('stroke="#aaaaaa"'), 1)

    def test_stage_without_rest(self):
        svg = render("539", 5, {"boxes": [0, 1, 2], "placeNames": {"above": ["백의 자리", "십의 자리", "일의 자리"]},
                                "stages": [{"subtract": [0]}]})
        self.assertEqual(svg.count("<rect "), 3 + 1)

    def test_rejects(self):
        for frame in ({"stages": [{"subtract": [0]}], "rows": 2},
                      {"stages": [{"subtract": [0], "rest": [0]}], "arrows": [{"from": 1, "toStage": 0}]},
                      {"placeNames": {"below": ["십의 자리"]}},
                      {"quotientNote": "몫"},
                      {"stages": [{"subtract": [5]}]}):
            with self.assertRaises(ValueError, msg=frame):
                render("44", 2, frame)


if __name__ == "__main__":
    unittest.main()
