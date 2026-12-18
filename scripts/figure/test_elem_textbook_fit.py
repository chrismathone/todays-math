"""교재 칸 판(글 폭 81mm)에 드는 옛 꼴 그림 (2026-12-17 · 리드 ② · 원장님 «너무 큰 그림은 억지로 넣지마»).

교재 인쇄 폭은 라벨 글자에서 거꾸로 정한다 — `폭 = viewBox 폭 × 3.6018mm ÷ 라벨 글꼴 단위`
(`src/lib/figurePrintSize.ts` 의 `figureSvgLabelWidthMm` · 대문자 2.46mm). 그래서 엔진 쪽 조건은
**viewBox 폭 ÷ 라벨 크기 ≤ 81 ÷ 3.6018 ≈ 22.49** 하나다. 이 시험은 그 비를 엔진 출력에서 바로 잰다
(조판까지 거친 실측은 `src/__tests__/unit/textbookFigureOversizeEngine.test.ts`).

묶음마다 까닭(보고서 `docs/planning/tracks/reports/textbook-figure-oversize-20261217.md` §4):
- 원그래프(옛 꼴) — viewBox 여백: 폭을 240 으로 박아 범례 뒤 70 단위가 비었다(86.4mm).
- 띠그래프(옛 꼴) — 라벨이 작다: 글자 9 라 240 폭이 96mm.
- 점 모눈 — 둘레 여백 + 라벨 11(초등 그림 라벨의 대표 크기는 13): 10칸이면 83.8mm.
- 각도기(옛 꼴) — 좌우 여백 25 · 20 단위: 88mm.
"""
import unittest
from collections import Counter
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import _label_w_max, render_elementary  # noqa: E402

NS = "{http://www.w3.org/2000/svg}"
RATIO_MAX = 81 / (2.46 / 0.683)
# 학습지 · 시험지 크기 등급(`src/lib/figure/figureSvgFrame.ts`) — viewBox 폭이 160 이하면 37mm 틀로 작아진다.
WORKSHEET_COMPACT_MAX = 160


def draw(kind, **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
    sanitize_svg(svg)
    return svg


def view_box(svg):
    x, y, w, h = (float(v) for v in ElementTree.fromstring(svg).get("viewBox").split())
    return x, y, w, h


def texts(svg):
    # 두 줄 라벨은 같은 text 안에 있으며, 각 줄은 부모의 글꼴과 정렬을 따른다.
    result = []
    for label in ElementTree.fromstring(svg).iter(NS + "text"):
        for line in label.findall(NS + "tspan") or [label]:
            if (line.text or "").strip():
                run = ElementTree.Element(NS + "text", {**label.attrib, **line.attrib})
                run.text = line.text
                result.append(run)
    return result


def label_units(svg):
    sizes = Counter(float(t.get("font-size")) for t in texts(svg))
    top = max(sizes.values())
    return max(s for s, n in sizes.items() if n == top)


def ratio(svg):
    return view_box(svg)[2] / label_units(svg)


def text_box(t):
    size = float(t.get("font-size"))
    w = _label_w_max(t.text, size)
    x, y = float(t.get("x")), float(t.get("y"))
    anchor = t.get("text-anchor", "start")
    x0 = x - w / 2 if anchor == "middle" else (x - w if anchor == "end" else x)
    return x0, y - size * 0.5, x0 + w, y + size * 0.5


def overlaps(a, b):
    return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


STRIPS = [
    [{"label": "버스", "pct": 40}, {"label": "지하철", "pct": 35}, {"label": "도보", "pct": 25}],
    [{"label": "버스", "pct": 25}, {"label": "지하철", "pct": 20}, {"label": "도보", "pct": 55}],
    [{"label": "봄", "pct": 55}, {"label": "여름", "pct": 15}, {"label": "가을", "pct": 15}, {"label": "겨울", "pct": 15}],
    [{"label": "피구", "pct": 50}, {"label": "배드민턴", "pct": 12}, {"label": "줄넘기", "pct": 18}, {"label": "축구", "pct": 20}],
]


class StripOld(unittest.TestCase):
    def test_fits_textbook_slot(self):
        for segs in STRIPS:
            svg = draw("stripChart", segments=segs)
            self.assertLessEqual(ratio(svg), RATIO_MAX, segs)
            self.assertEqual({float(t.get("font-size")) for t in texts(svg)}, {11.0})

    def test_every_label_once_inside_its_segment_or_below_without_overlap(self):
        for segs in STRIPS:
            svg = draw("stripChart", segments=segs)
            boxes = [text_box(t) for t in texts(svg)]
            # 한 줄 «이름 pct%» 이거나 두 줄(이름 · pct%) — 낱말로 견준다.
            self.assertEqual(sorted(w for t in texts(svg) for w in t.text.split()),
                             sorted(w for s in segs for w in (s["label"], f"{s['pct']}%")))
            for i in range(len(boxes)):
                for j in range(i + 1, len(boxes)):
                    self.assertFalse(overlaps(boxes[i], boxes[j]), (segs, i, j))
            _, _, vw, vh = view_box(svg)
            for b in boxes:
                self.assertGreaterEqual(b[0], 0)
                self.assertLessEqual(b[2], vw)
                self.assertLessEqual(b[3], vh)

    def test_inside_label_stays_inside_segment(self):
        svg = draw("stripChart", segments=STRIPS[0])
        # 둘레 테(띠 전체 224)는 빼고 조각만.
        rects = [r for r in ElementTree.fromstring(svg).iter(NS + "rect")
                 if float(r.get("width")) < 223 and r.get("height") == "28"]
        inside = [t for t in texts(svg) if float(t.get("y")) < 40]
        self.assertGreaterEqual(len(inside), 3)
        for t in inside:
            b = text_box(t)
            r = next(r for r in rects if float(r.get("x")) <= float(t.get("x")) <= float(r.get("x")) + float(r.get("width")))
            x, w = float(r.get("x")), float(r.get("width"))
            self.assertGreaterEqual(b[0], x)
            self.assertLessEqual(b[2], x + w)
            self.assertGreaterEqual(b[1], float(r.get("y")))
            self.assertLessEqual(b[3], float(r.get("y")) + float(r.get("height")))

    def test_two_lines_before_going_below(self):
        # «지하철 20%»는 두 줄이면 조각에 들어가고 원문은 한 라벨로 남는다.
        svg = draw("stripChart", segments=STRIPS[1])
        below = [t for t in texts(svg) if float(t.get("y")) > 40]
        self.assertEqual([t.text for t in below], [])
        split = [t for t in ElementTree.fromstring(svg).iter(NS + "text") if t.findall(NS + "tspan")]
        self.assertEqual([t.get("data-mj") for t in split], ["지하철 20%"])

    def test_legend_keeps_the_segment_color(self):
        svg = draw("stripChart", segments=STRIPS[3])
        rects = list(ElementTree.fromstring(svg).iter(NS + "rect"))
        segment = rects[2]  # 바깥 테, 피구, 배드민턴 순
        key = next(r for r in rects if r.get("width") == "8" and r.get("height") == "8")
        self.assertEqual(key.get("fill"), segment.get("fill"))
        self.assertIn("배드민턴 12%", [t.text for t in texts(svg) if float(t.get("y")) > 36])


PIES = [
    [{"label": "축구", "pct": 55}, {"label": "농구", "pct": 15}, {"label": "배구", "pct": 15}, {"label": "야구", "pct": 15}],
    [{"label": "가", "pct": 50}, {"label": "나", "pct": 30}, {"label": "다", "pct": 20}],
    [{"label": "배드민턴", "pct": 40}, {"label": "줄넘기", "pct": 35}, {"label": "피구", "pct": 25}],
]


class PieOld(unittest.TestCase):
    def test_width_ends_at_legend(self):
        for slices in PIES:
            svg = draw("pieChart", slices=slices)
            _, _, vw, _ = view_box(svg)
            self.assertLessEqual(ratio(svg), RATIO_MAX, slices)
            right = max(text_box(t)[2] for t in texts(svg))
            self.assertLessEqual(right, vw)
            self.assertLessEqual(vw - right, 12, slices)
            self.assertGreater(vw, WORKSHEET_COMPACT_MAX)


class PointGrid(unittest.TestCase):
    def test_ten_columns_fit_textbook_slot(self):
        dots = [{"c": c, "r": 2, "label": "가나다"[c // 4] if c % 4 == 0 else "", "side": "down"} for c in range(0, 11)]
        svg = draw("pointGrid", cols=10, rows=2, dots=dots, lines=[[[0, 2], [1, 0]]])
        self.assertLessEqual(ratio(svg), RATIO_MAX)
        self.assertEqual(label_units(svg), 13.0)
        _, _, vw, vh = view_box(svg)
        for t in texts(svg):
            b = text_box(t)
            self.assertGreaterEqual(b[0], 0)
            self.assertLessEqual(b[2], vw)
            self.assertLessEqual(b[3], vh)


class ProtractorOld(unittest.TestCase):
    def test_fits_textbook_slot_and_keeps_tick_numbers(self):
        for deg in (35, 90, 145):
            svg = draw("protractor", deg=deg)
            self.assertLessEqual(ratio(svg), RATIO_MAX, deg)
            self.assertEqual(sorted(int(t.text) for t in texts(svg)), list(range(0, 181, 30)))
            _, _, vw, _ = view_box(svg)
            for t in texts(svg):
                b = text_box(t)
                self.assertGreaterEqual(b[0], 0)
                self.assertLessEqual(b[2], vw)
            self.assertGreater(vw, WORKSHEET_COMPACT_MAX)


if __name__ == "__main__":
    unittest.main()
