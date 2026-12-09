"""띠 늘어놓기 · 분수 막대 (엔진 2차, 2026-12-09 — 초6 1-1 «분수의 나눗셈» 개념 원고).

🔴 선택 키가 없으면 지금과 **바이트가 같다** — `golden_elem_tape_frac.json` 은 고치기 전에 뽑았다
(운영 원고 spec 둘은 조판 치수 label_metrics 를 실은 그대로).
"""
import hashlib
import json
import re
import unittest
from pathlib import Path
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary, validate_elementary  # noqa: E402

NS = "{http://www.w3.org/2000/svg}"
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_tape_frac.json").read_text(encoding="utf-8"))


def draw(kind, **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


def num(el, key):
    return float(el.get(key))


def borders(svg):
    return [r for r in tags(svg, "rect") if r.get("stroke") == "#111111" and r.get("fill") == "none"]


def texts(svg):
    return {t.text: t for t in tags(svg, "text")}


def bars(whole, wlen, parts, gap=8, group_gap=None):
    cells = [{"length": wlen, "shade": "medium", **({"gap": gap} if i else {})} for i in range(whole)]
    cells += [{"length": 1, **({"gap": group_gap or gap} if k == 0 else {})} for k in range(parts)]
    return cells


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            with self.subTest(kind=spec["kind"]):
                self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class TapeRowsSpread(unittest.TestCase):
    def test_gaps_separate_bars_on_one_scale(self):
        svg = draw("tapeRows", rows=[{"cells": bars(4, 7, 7)}])
        rects = borders(svg)
        self.assertEqual(len(rects), 11)
        whole, cell = num(rects[0], "width"), num(rects[4], "width")
        self.assertAlmostEqual(whole / cell, 7, places=2)
        self.assertAlmostEqual(num(rects[1], "x") - (num(rects[0], "x") + whole), 8, places=2)
        self.assertAlmostEqual(num(rects[5], "x"), num(rects[4], "x") + cell, places=2)
        right = num(rects[-1], "x") + num(rects[-1], "width")
        self.assertAlmostEqual(right, 470, places=1)

    def test_up_to_sixty_cells_and_width(self):
        cells = [{"length": 6}] * 6 + [{"length": 1, **({"gap": 14} if k == 0 else {})} for k in range(30)]
        svg = draw("tapeRows", rows=[{"cells": cells}], width=340)
        self.assertEqual(re.search(r'viewBox="0 0 ([\d.]+)', svg).group(1), "340")
        self.assertEqual(len(borders(svg)), 36)
        with self.assertRaisesRegex(ValueError, r"cells.*1~60"):
            validate_elementary({"version": "elem-1", "kind": "tapeRows", "rows": [{"cells": [{"length": 1}] * 61}]})

    def test_outside_labels_end_label_and_notes(self):
        cells = bars(1, 4, 4)
        cells[0]["below"] = "1 kg"
        cells[2]["above"] = "1/4"
        svg = draw("tapeRows", rows=[{"cells": cells, "endLabel": "끝"}],
                   notes=[{"row": 0, "side": "below", "from": 4, "to": 8, "label": "나눈 막대"}])
        rects = borders(svg)
        top, bottom = num(rects[0], "y"), num(rects[0], "y") + num(rects[0], "height")
        t = texts(svg)
        self.assertGreater(num(t["1 kg"], "y"), bottom)
        self.assertLess(num(t["1/4"], "y"), top)
        self.assertGreater(num(t["끝"], "x"), num(rects[-1], "x") + num(rects[-1], "width"))
        self.assertGreater(num(t["나눈 막대"], "x"), num(rects[1], "x"))

    def test_many_unlabeled_braces_on_one_side(self):
        cells = [{"length": 1, **({"shade": "medium"} if i < 8 else {})} for i in range(11)]
        svg = draw("tapeRows", rows=[{"cells": cells}],
                   braces=[{"row": 0, "side": "below", "from": 2 * k, "to": 2 * k + 2} for k in range(4)],
                   notes=[{"row": 0, "side": "below", "from": 11, "to": 11, "label": "1 m"}])
        self.assertEqual(len(tags(svg, "path")), 4)
        bottom = num(borders(svg)[0], "y") + num(borders(svg)[0], "height")
        # 괄호와 겹치지 않는 «1 m» 은 괄호 너머로 밀리지 않고 띠 바로 아래.
        self.assertLess(num(texts(svg)["1 m"], "y") - bottom, 20)

    def test_rejects_bad_gaps_and_overlapping_braces(self):
        base = {"version": "elem-1", "kind": "tapeRows"}
        for spec, pattern in [
            ({"rows": [{"cells": [{"length": 1, "gap": 4}]}]}, r"gap.*둘째"),
            ({"rows": [{"cells": [{"length": 1}, {"length": 1, "gap": 60}]}]}, r"gap"),
            ({"rows": [{"cells": [{"length": 4}]}],
              "braces": [{"row": 0, "side": "below", "from": 0, "to": 3},
                         {"row": 0, "side": "below", "from": 2, "to": 4}]}, r"braces\[1\].*겹치지"),
            ({"rows": [{"cells": [{"length": 4}]}], "width": 200}, r"width"),
            ({"rows": [{"cells": [{"length": 4}]}],
              "notes": [{"row": 0, "side": "below", "from": 3, "to": 1, "label": "x"}]}, r"notes\[0\]"),
        ]:
            with self.subTest(spec=spec), self.assertRaisesRegex(ValueError, pattern):
                validate_elementary({**base, **spec})


class FracBarsSized(unittest.TestCase):
    def spec(self, **changes):
        return {"cols": 5, "rows": 1, "filled": 3, "fill": "#e6e6e6", "boxWidth": 180, "boxHeight": 180,
                "split": {"cells": [0, 1, 2]}, "labels": [{"cell": 0, "label": "1/5"}], **changes}

    def test_square_split_cells_and_two_fills(self):
        svg = draw("fracBars", **self.spec())
        cells = [r for r in tags(svg, "rect") if r.get("stroke") == "#111111" and r.get("fill") != "none"]
        self.assertEqual(len(cells), 5)
        self.assertAlmostEqual(sum(num(r, "width") for r in cells), 180, places=2)
        self.assertEqual(num(cells[0], "height"), 180)
        self.assertEqual([r.get("fill") for r in cells], ["#e6e6e6"] * 3 + ["#ffffff"] * 2)
        halves = [r for r in tags(svg, "rect") if r.get("fill") == "#c8c8c8"]
        self.assertEqual(len(halves), 3)
        self.assertAlmostEqual(num(halves[0], "y"), num(cells[0], "y") + 90, places=2)
        dashes = tags(svg, "line")
        self.assertGreater(len(dashes), 3)
        self.assertNotIn("stroke-dasharray", svg)
        right_of_third = num(cells[2], "x") + num(cells[2], "width")
        self.assertTrue(all(num(d, "x2") <= right_of_third + 0.01 for d in dashes))
        # 분수 라벨의 분모가 윗변에 닿지 않게 — 기준선은 칸에서 10 넘게 띄운다(2차 덧).
        self.assertLessEqual(num(texts(svg)["1/5"], "y"), num(cells[0], "y") - 10)

    def test_upper_and_no_shade(self):
        upper = draw("fracBars", **self.spec(split={"cells": [1], "shade": "upper"}))
        half = next(r for r in tags(upper, "rect") if r.get("fill") == "#c8c8c8")
        self.assertEqual(num(half, "height"), 90)
        none = draw("fracBars", **self.spec(split={"cells": [1], "shade": "none"}))
        self.assertNotIn("#c8c8c8", none)

    def test_rejects_bad_options(self):
        for changes, pattern in [
            ({"boxWidth": 20}, r"boxWidth"),
            ({"split": {"cells": []}}, r"split\.cells"),
            ({"split": {"cells": [9]}}, r"split\.cells"),
            ({"split": {"cells": [0], "shade": "dark"}}, r"split\.shade"),
            ({"labels": [{"cell": 0, "label": "x", "side": "below"}], "rows": 2, "filled": 3}, r"below"),
            ({"labels": [{"cell": 0, "label": ""}]}, r"labels\[0\]\.label"),
        ]:
            with self.subTest(changes=changes), self.assertRaisesRegex(ValueError, pattern):
                draw("fracBars", **self.spec(**changes))


if __name__ == "__main__":
    unittest.main()
