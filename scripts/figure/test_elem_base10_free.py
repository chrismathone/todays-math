"""수 모형 자유 배치 `base10` + `layout:"free"` (엔진 5차 (C), 2026-12-09).

🔴 새 키가 없으면 지금과 **바이트가 같다** — `golden_elem_base10.json` 은 고치기 전에 뽑았다.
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
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_base10.json").read_text(encoding="utf-8"))


def draw(rows, **extra):
    svg = render_elementary({"version": "elem-1", "kind": "base10", "layout": "free", "rows": rows, **extra})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


def width(svg):
    return float(ElementTree.fromstring(svg).get("viewBox").split()[2])


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class FreeLayout(unittest.TestCase):
    def test_six_flats_one_row_fit_medium(self):
        svg = draw([[{"model": "hundred", "count": 6, "label": {"text": "1"}},
                     {"model": "ten", "count": 9, "fill": "dark", "label": {"text": "0.1"}}]])
        self.assertEqual(width(svg), 340)
        flats = [r for r in tags(svg, "rect") if float(r.get("width")) == float(r.get("height")) > 20]
        self.assertEqual(len(flats), 6)
        self.assertEqual(len({r.get("y") for r in flats}), 1)  # 한 줄
        self.assertEqual(sorted(t.text for t in tags(svg, "text")), ["0.1", "1"])

    def test_box_each_piles_and_bottles(self):
        svg = draw([[{"model": "hundred", "count": 8, "perRow": 4, "boxEach": True},
                     {"model": "ten", "count": 30, "piles": 3}]], width=480, below={"bottles": 8})
        rods = sorted(float(r.get("x")) for r in tags(svg, "rect") if float(r.get("height")) > 4 * float(r.get("width")))
        self.assertEqual(len(rods), 30)
        gaps = sorted(b - a for a, b in zip(rods, rods[1:]))
        self.assertGreater(gaps[-2], 2 * gaps[0])  # 무더기 사이가 벌어진다(두 곳)
        self.assertEqual(sum(1 for p in tags(svg, "path") if "Q" in p.get("d", "")), 8)

    def test_ring_each_label_and_table(self):
        svg = draw([[{"model": "thousand", "count": 10, "ring": True, "eachLabel": "1000"}]], width=480,
                   below={"table": ["만", "천", "백", "십", "일"]})
        words = [t.text for t in tags(svg, "text")]
        self.assertEqual(words.count("1000"), 10)
        self.assertEqual(words[-5:], ["만", "천", "백", "십", "일"])
        self.assertLessEqual(width(svg), 480)

    def test_arrow_and_split(self):
        svg = draw([[{"model": "ten", "count": 1}, {"arrow": True},
                     {"model": "ten", "count": 1, "split": "cells", "label": {"text": "0.01", "side": "right"}}]])
        self.assertEqual(len(tags(svg, "polygon")), 1)
        self.assertGreaterEqual(len(tags(svg, "line")), 10)

    def test_rejects(self):
        for rows, extra, pattern in [
            ([[{"model": "cube", "count": 1}]], {}, "model"),
            ([[{"model": "ten", "count": 7, "piles": 3}]], {}, "piles"),
            ([[{"model": "one", "count": 2, "split": "cells"}]], {}, "split"),
            ([[{"model": "hundred", "count": 40}]], {"width": 240}, "폭"),
            ([[{"arrow": True}]], {}, "무리"),
            ([[{"model": "ten", "count": 1}]], {"below": {"cups": 3}}, "below"),
        ]:
            with self.subTest(pattern=pattern), self.assertRaisesRegex(ValueError, pattern):
                draw(rows, **extra)
        with self.assertRaisesRegex(ValueError, "free"):
            render_elementary({"version": "elem-1", "kind": "base10", "rows": [{"tens": 1}], "width": 340})


if __name__ == "__main__":
    unittest.main()
