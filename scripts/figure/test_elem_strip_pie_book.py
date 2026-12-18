"""교과서 꼴 띠 · 원그래프(엔진 5차 (M), 2026-12-09 — 초6 1-5).

🔴 새 키가 없으면 옛 꼴과 **바이트가 같다** — `golden_elem_strip_pie.json` 은 고치기 전 엔진으로 뽑았다.
   2026-12-17 옛 꼴 자체를 교재 칸 판(글 폭 81mm)에 맞춰 고쳤다(띠 글자 9 → 11 · 원 폭 240 → 범례 끝 —
   `test_elem_textbook_fit.py`) — 그 엔진으로 다시 뽑았다. 책 꼴(새 키)은 그대로다.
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
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_strip_pie.json").read_text(encoding="utf-8"))
SEGS = [{"label": "피구", "pct": 36}, {"label": "축구", "pct": 26}, {"label": "줄넘기", "pct": 18},
        {"label": "배드민턴", "pct": 12}, {"text": "기타", "pct": 8}]


def draw(kind, **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


def words(svg):
    return [t.text for t in tags(svg, "text")]


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class Strip(unittest.TestCase):
    def test_hundred_ticks_and_labels(self):
        svg = draw("stripChart", scale=True, title="좋아하는 운동", segments=SEGS)
        self.assertEqual(len(tags(svg, "line")), 101)
        for k in range(0, 101, 10):
            self.assertIn(str(k), words(svg))
        self.assertIn("(%)", words(svg))
        self.assertIn("기타", words(svg))
        self.assertNotIn("기타 8%", words(svg))

    def test_neighbours_differ_and_open_is_unfilled(self):
        svg = draw("stripChart", scale=True, segments=SEGS)
        fills = [r.get("fill") for r in tags(svg, "rect") if r.get("fill") != "none"]
        self.assertTrue(all(a != b for a, b in zip(fills, fills[1:])))
        svg = draw("stripChart", scale=True, segments=[{"text": "과학관", "pct": 44}, {"text": "", "pct": 56, "open": True}])
        self.assertEqual(len([r for r in tags(svg, "rect") if r.get("fill") != "none"]), 1)

    def test_also_strip_and_pair(self):
        svg = draw("stripChart", scale=True, label="과학", segments=[{"label": "간다", "pct": 36}, {"label": "아니", "pct": 64}],
                   also=[{"label": "미술", "segments": [{"label": "간다", "pct": 12}, {"label": "아니", "pct": 88}]}])
        self.assertEqual(len(tags(svg, "line")), 202)
        bar = {"kind": "barChart", "values": [{"label": "빵", "value": 3}], "yMax": 5, "gridStep": 1}
        svg = draw("chartPair", title="간식", charts=[bar, {"kind": "stripChart", "scale": True, "segments": SEGS[:1] + [
            {"label": "나머지", "pct": 64}]}])
        self.assertIn("간식", words(svg))

    def test_rejects(self):
        with self.assertRaisesRegex(ValueError, "100"):
            draw("stripChart", scale=True, segments=[{"label": "a", "pct": 40}])
        with self.assertRaisesRegex(ValueError, "넓습니다"):
            draw("stripChart", scale=True, width=240, segments=[{"label": "아주 긴 이름의 조각", "pct": 5}, {"pct": 95}])


class Pie(unittest.TestCase):
    def test_empty_scale_circle(self):
        svg = draw("pieChart", scale=True, tickLabels=True, center=True, slices=[{"pct": 100, "open": True}])
        self.assertEqual(len(tags(svg, "line")), 100)
        self.assertEqual([w for w in words(svg)], [str(k) for k in range(0, 100, 10)])

    def test_outside_label_has_leader_and_wrap_colour(self):
        svg = draw("pieChart", scale=True, slices=[{"label": "걷기", "pct": 54}, {"label": "버스", "pct": 27},
                                                   {"label": "자전거", "pct": 13}, {"label": "기타", "pct": 6, "outside": True}])
        self.assertIn("기타 6%", words(svg))
        fills = [p.get("fill") for p in tags(svg, "path")]
        self.assertTrue(all(a != b for a, b in zip(fills, fills[1:] + fills[:1])))


if __name__ == "__main__":
    unittest.main()
