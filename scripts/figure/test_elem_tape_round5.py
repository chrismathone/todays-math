"""띠 `tapeRows` 엔진 5차 (L) — 칸 hatch · 행 bold · 행 사이 links (2026-12-09).

🔴 새 키가 없으면 지금과 **바이트가 같다** — `golden_elem_tape_round5.json` 은 고치기 전에 뽑았다.
"""
import hashlib
import json
import unittest
from pathlib import Path
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary  # noqa: E402

NS = "{http://www.w3.org/2000/svg}"
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_tape_round5.json").read_text(encoding="utf-8"))


def bar(n, shaded=0, **extra):
    return [{"length": 1, **({"shade": "light"} if i < shaded else {}), **extra} for i in range(n)]


def draw(**spec):
    svg = render_elementary({"version": "elem-1", "kind": "tapeRows", **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class Hatch(unittest.TestCase):
    def test_only_marked_cells_get_hatch(self):
        cells = bar(10, 8)
        for i in (5, 6, 7):
            cells[i]["hatch"] = True
        svg = draw(rows=[{"cells": cells}])
        self.assertEqual(len([p for p in tags(svg, "path") if p.get("data-figure-tone") == "hatch"]), 3)


class Bold(unittest.TestCase):
    def test_bold_inner_boundaries_per_row(self):
        svg = draw(rows=[{"cells": bar(10), "bold": [2, 4, 6, 8]}, {"cells": bar(10), "bold": [5]}])
        thick = [l for l in tags(svg, "line") if l.get("stroke-width") == "2.6"]
        self.assertEqual(len(thick), 5)
        xs = sorted({round(float(l.get("x1")), 1) for l in thick})
        self.assertEqual(len(xs), 5)  # 위 줄 2·4·6·8 과 아래 줄 5 — 줄마다 따로
        for bad in ([0], [10], [11]):
            with self.subTest(bad=bad), self.assertRaisesRegex(ValueError, "bold"):
                draw(rows=[{"cells": bar(10), "bold": bad}])


class Links(unittest.TestCase):
    def test_arrow_between_rows_and_zoom_lines(self):
        svg = draw(rows=[{"cells": bar(5)}, {"cells": bar(10)}],
                   links=[{"from": {"row": 0, "cell": 2}, "to": {"row": 1, "cell": 4, "edge": "end"},
                           "arrow": True, "solid": True}])
        self.assertEqual(len(tags(svg, "polygon")), 1)
        svg = draw(rows=[{"cells": bar(10, 1)}, {"cells": bar(10, 1)}],
                   links=[{"from": {"row": 0, "cell": 0, "edge": "start"}, "to": {"row": 1, "cell": 0, "edge": "start"}},
                          {"from": {"row": 0, "cell": 0, "edge": "end"}, "to": {"row": 1, "cell": 9, "edge": "end"}}])
        self.assertEqual(len(tags(svg, "polygon")), 0)
        self.assertGreater(len(tags(svg, "line")), 20)  # 점선은 짧은 금으로 끊어 그린다

    def test_link_gap_is_wider_than_plain_gap(self):
        plain = draw(rows=[{"cells": bar(4)}, {"cells": bar(4)}])
        linked = draw(rows=[{"cells": bar(4)}, {"cells": bar(4)}],
                      links=[{"from": {"row": 0, "cell": 1}, "to": {"row": 1, "cell": 1}, "arrow": True}])
        h = lambda s: float(ElementTree.fromstring(s).get("viewBox").split()[3])
        self.assertEqual(h(linked) - h(plain), 16)

    def test_rejects(self):
        rows = [{"cells": bar(4)}, {"cells": bar(4)}]
        for link in ({"from": {"row": 0, "cell": 0}, "to": {"row": 0, "cell": 1}},
                     {"from": {"row": 0, "cell": 9}, "to": {"row": 1, "cell": 1}},
                     {"from": {"row": 0, "cell": 0, "edge": "left"}, "to": {"row": 1, "cell": 1}}):
            with self.subTest(link=link), self.assertRaisesRegex(ValueError, "links"):
                draw(rows=rows, links=[link])


class Stack(unittest.TestCase):
    """엔진 5차 (F) 칸 stack — 칸 안 막대 묶음(초4 1-3-1 «40장을 4장씩»)."""

    def test_bundles_draw_bars_and_ring(self):
        cells = [{"length": 1, "stack": 4, "shade": "light", **({"gap": 10} if i else {})} for i in range(5)]
        cells[0]["stackLabel"] = "132"
        svg = draw(rows=[{"label": "4개", "cells": cells}, {"cells": [{k: v for k, v in c.items() if k != "stackLabel"} for c in cells]}])
        rects = tags(svg, "rect")
        self.assertEqual(len([r for r in rects if r.get("rx") == "6"]), 10)
        self.assertEqual(len([r for r in rects if r.get("height") == "13"]), 40)
        self.assertEqual([t.text for t in tags(svg, "text")].count("132"), 1)

    def test_row_grows_to_fit_stack(self):
        svg = draw(rows=[{"cells": [{"length": 1, "stack": 20}]}])
        self.assertGreater(float(ElementTree.fromstring(svg).get("viewBox").split()[3]), 20 * 7 + 19 * 3)

    def test_rejects(self):
        for cell in ({"length": 1, "stack": 1}, {"length": 1, "stack": 4, "label": "a"},
                     {"length": 1, "stackLabel": "a"}):
            with self.subTest(cell=cell), self.assertRaisesRegex(ValueError, "stack"):
                draw(rows=[{"cells": [cell]}])


if __name__ == "__main__":
    unittest.main()
