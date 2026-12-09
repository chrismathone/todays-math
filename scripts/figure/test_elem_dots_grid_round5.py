"""엔진 5차 (K) 바둑돌 판 여럿 · 칸 좌표 돌 / (M) 맞닿은 100칸 모눈 (2026-12-09).

옛 dotGrid · fracBars 바이트는 `golden_elem_tape_round5.json` 이 지킨다.
"""
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402

NS = "{http://www.w3.org/2000/svg}"


def draw(kind, **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


def T(n):
    c = 2 * n + 1
    return {"rows": n + 1, "cols": c, "grid": True, "caption": f"{n}단계",
            "stones": [[i, 0] for i in range(c)] + [[n, j] for j in range(1, n + 1)]}


class DotPanels(unittest.TestCase):
    def test_three_t_shapes_with_captions_on_one_line(self):
        svg = draw("dotGrid", **T(1), beside=[T(2), T(3)])
        self.assertEqual(len(tags(svg, "circle")), 4 + 7 + 10)
        caps = [t for t in tags(svg, "text") if t.text.endswith("단계")]
        self.assertEqual(len({t.get("y") for t in caps}), 1)

    def test_rejects_bad_stones_and_too_many_panels(self):
        for stones in ([[3, 0]], [[0, 0], [0, 0]], "x"):
            with self.subTest(stones=stones), self.assertRaisesRegex(ValueError, "stones"):
                draw("dotGrid", rows=1, cols=3, stones=stones)
        with self.assertRaisesRegex(ValueError, "beside"):
            draw("dotGrid", rows=1, cols=2, beside=[{"rows": 1, "cols": 2}] * 4)


class HundredGrid(unittest.TestCase):
    def test_two_colors_hatch_brace_legend(self):
        svg = draw("fracBars", cols=10, rows=10, cell=16, filled=32,
                   ranges=[{"from": 32, "to": 57, "shade": "dark"}], hatch=[{"from": 40, "to": 43}],
                   brace={"label": "$1$"}, legend=[{"shade": "light", "label": "$0.32$"}, {"label": "빗금", "hatch": True}])
        fills = [r.get("fill") for r in tags(svg, "rect") if r.get("stroke") == "none"]
        self.assertEqual(len(fills), 57)
        self.assertEqual(fills.count("#c8c8c8"), 25)
        self.assertEqual(len([p for p in tags(svg, "path") if p.get("data-figure-tone") == "hatch"]), 3 + 1)
        self.assertIn("$1$", [t.text for t in tags(svg, "text")])

    def test_side_by_side_same_cell(self):
        svg = draw("fracBars", cols=2, rows=2, cell=30, filled=4, caption="가",
                   beside={"cols": 3, "rows": 2, "filled": 6, "caption": "나"})
        self.assertEqual(len([r for r in tags(svg, "rect") if r.get("stroke") == "none"]), 10)

    def test_rejects(self):
        with self.assertRaisesRegex(ValueError, "cell"):
            draw("fracBars", cols=10, rows=10, cell=60, filled=0)
        with self.assertRaisesRegex(ValueError, "ranges"):
            draw("fracBars", cols=10, rows=10, cell=16, filled=0, ranges=[{"from": 5, "to": 5}])
        with self.assertRaisesRegex(ValueError, "480"):
            draw("fracBars", cols=10, rows=10, cell=40, filled=0, legend=[{"label": "가나다라마바"}])


if __name__ == "__main__":
    unittest.main()
