"""영어 시험 도표 kind 둘 — `groupedBarChart` · `multiLineChart` (2026-12-08).

    python -m unittest discover -s scripts/figure -p test_elem_charts.py -v

원장님 «수학의 도형 엔진을 빌려오면 충분히 도표같은건 그려낼수 있을텐데» → «필요한건 당겨써야지.
따로 만들필요 전혀 없지». 새 엔진이 아니라 elem-1 의 kind 둘이다. 여기서는 **엔진 쪽 규칙**을 잠근다
— 화면에 나가는 조판본(MathJax)의 겹침 · 폭은 `figureEnglishCharts.test.ts` 가 잰다.

기대값은 제품 상수에서 읽지 않는다(2026-08-18 «지표의 참이 제품 상수에서 나오면 성적이 오른다»).
"""
from __future__ import annotations

import os
import re
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from engine_path import ensure_on_path  # noqa: E402

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import render_elementary, _text_bboxes  # noqa: E402
import elem_advanced  # noqa: E402

# 지면 폭 — **실측 리터럴**. viewBox 폭 하나가 지면 등급을 가른다(09 §4-24 ㉠).
PINNED_W = 360.0


def bar(**over):
    spec = {
        "version": "elem-1",
        "kind": "groupedBarChart",
        "categories": ["2018", "2019", "2020", "2021"],
        "series": [
            {"name": "Boys", "values": [30, 45, 20, 50]},
            {"name": "Girls", "values": [25, 40, 35, 10]},
        ],
    }
    spec.update(over)
    return spec


def line(**over):
    spec = {
        "version": "elem-1",
        "kind": "multiLineChart",
        "categories": ["2016", "2017", "2018", "2019", "2020"],
        "series": [
            {"name": "Online", "values": [20, 30, 45, 50, 70]},
            {"name": "Offline", "values": [60, 55, 40, 35, 20]},
        ],
    }
    spec.update(over)
    return spec


def draw(spec) -> str:
    return sanitize_svg(render_elementary(spec))


def viewbox(svg: str) -> tuple[float, float]:
    m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
    assert m, svg[:120]
    return float(m.group(1)), float(m.group(2))


def rects(svg: str) -> list[dict]:
    out = []
    for m in re.finditer(r"<rect ([^>]*?)/>", svg):
        a = m.group(1)

        def g(k, a=a):
            mm = re.search(rf'\b{k}="([-\d.]+)"', a)
            return float(mm.group(1)) if mm else float("nan")

        fill = re.search(r'fill="([^"]*)"', a)
        out.append({"x": g("x"), "y": g("y"), "w": g("width"), "h": g("height"),
                    "fill": fill.group(1) if fill else ""})
    return out


def texts(svg: str) -> list[str]:
    return [re.sub(r"<[^>]+>", "", m.group(1)) for m in re.finditer(r"<text\b[^>]*>(.*?)</text>", svg)]


def bars_only(svg: str) -> list[dict]:
    """막대 — 범례 견본(높이 9 고정)과 바탕(그림 폭 전체)을 뺀다. 범례 견본은 키가 데이터와 무관하다.

    가로 막대는 두께가 11 이상이라(`BAR_MIN_H`) 견본과 갈린다.
    """
    w, h = viewbox(svg)
    return [r for r in rects(svg) if r["h"] > 9.5 and r["w"] < w - 1]


class Validation(unittest.TestCase):
    def assertThrows(self, spec, needle: str):
        with self.assertRaises(ValueError) as ctx:
            render_elementary(spec)
        self.assertIn(needle, str(ctx.exception))

    def test_unknown_top_key(self):
        self.assertThrows(bar(colour="red"), "허용되지 않은 키")

    def test_unknown_series_key(self):
        spec = bar()
        spec["series"][0]["colour"] = "red"
        self.assertThrows(spec, "series[0]")

    def test_series_length_must_match_categories(self):
        spec = bar()
        spec["series"][1]["values"] = [1, 2, 3]
        self.assertThrows(spec, "categories")

    def test_two_series_need_names(self):
        spec = bar()
        del spec["series"][1]["name"]
        self.assertThrows(spec, "name")

    def test_series_names_must_differ(self):
        spec = bar()
        spec["series"][1]["name"] = "Boys"
        self.assertThrows(spec, "같은")

    def test_same_fill_twice_is_refused(self):
        # 흑백 지면에서 두 계열이 갈리지 않으면 범례가 거짓말을 한다.
        spec = bar()
        spec["series"][0]["fill"] = "hatch"
        spec["series"][1]["fill"] = "hatch"
        self.assertThrows(spec, "채움")

    def test_unknown_fill(self):
        spec = bar()
        spec["series"][0]["fill"] = "red"
        self.assertThrows(spec, "fill")

    def test_negative_value(self):
        spec = bar()
        spec["series"][0]["values"][0] = -3
        self.assertThrows(spec, "values")

    def test_series_all_unread(self):
        spec = bar()
        spec["series"][0]["values"] = [None, None, None, None]
        self.assertThrows(spec, "하나도")

    def test_too_many_series(self):
        spec = bar(series=[{"name": f"S{i}", "values": [1, 2, 3, 4]} for i in range(5)])
        self.assertThrows(spec, "series")

    def test_line_same_style_twice(self):
        spec = line()
        for s in spec["series"]:
            s["marker"] = "circle"
            s["line"] = "solid"
        self.assertThrows(spec, "표지")

    def test_line_ymin_above_a_value(self):
        self.assertThrows(line(yMin=25), "yMin")

    def test_ystep_beyond_eleven_ticks(self):
        self.assertThrows(bar(yMax=60, yStep=5), "줄")

    def test_bad_decimals(self):
        self.assertThrows(bar(decimals=4), "decimals")


class ProseMarks(unittest.TestCase):
    """영어 글월 부호 — 조판이 글로 읽는 글자로 바꾼다(`mathjaxLabel.ts` 의 `PROSE_MARKS`)."""

    def test_quotes_and_hyphens(self):
        from elem_charts import _words
        self.assertEqual(_words("Teens' Favorite", "t"), "Teens\u2019 Favorite")
        self.assertEqual(_words("'Yes' or 'No'", "t"), "\u2018Yes\u2019 or \u2018No\u2019")
        self.assertEqual(_words("Ages 8-10", "t"), "Ages 8\u201010")
        self.assertEqual(_words("E-books", "t"), "E\u2010books")

    def test_minus_and_korean_untouched(self):
        from elem_charts import _words
        self.assertEqual(_words("a - b", "t"), "a - b")
        self.assertEqual(_words("(-5)", "t"), "(-5)")
        # 한글이 든 글은 조판되지 않는다 — 바탕체에 U+2010 이 없을 수 있어 그대로 둔다.
        self.assertEqual(_words("10-20대", "t"), "10-20대")

    def test_ruler_measures_prose_marks_with_mathjax_table(self):
        # U+1100 위라도 표에 실린 글자는 한글 어림(바탕)으로 재지 않는다.
        from elementary import _label_w_max
        self.assertLess(_label_w_max("Ages 8\u201010", 12), _label_w_max("Ages 8-10", 12))
        self.assertLess(_label_w_max("Teens\u2019", 12), _label_w_max("Teens가", 12))


class AxisLadderUnchanged(unittest.TestCase):
    """기존 그래프의 눈금 상한(9줄)은 그대로 — 넓힌 것은 «부르는 쪽이 고르는 상한»뿐이다."""

    def test_default_limit_still_nine(self):
        with self.assertRaises(ValueError):
            elem_advanced._axis_top(100, 100, 10)
        self.assertEqual(elem_advanced._axis_top(100, 100), (100.0, 20))

    def test_wider_limit_on_request(self):
        self.assertEqual(elem_advanced._axis_top(100, 100, 10, max_ticks=11), (100.0, 10))
        self.assertEqual(elem_advanced._axis_top(100, 100, max_ticks=11), (100.0, 10))


class GroupedBars(unittest.TestCase):
    def test_width_pinned(self):
        for spec in (bar(), bar(orient="horizontal"), line(),
                     bar(categories=["A", "B"], series=[{"values": [1, 2]}])):
            self.assertEqual(viewbox(draw(spec))[0], PINNED_W, spec["kind"])

    def test_bar_heights_follow_values(self):
        # 높이의 비 = 값의 비 — 생성기와 다른 식으로 잰다.
        svg = draw(bar())
        bars = bars_only(svg)
        self.assertEqual(len(bars), 8)
        by_h = sorted(bars, key=lambda r: r["h"])
        values = sorted([30, 45, 20, 50, 25, 40, 35, 10])
        for r, v in zip(by_h, values):
            self.assertAlmostEqual(r["h"] / by_h[-1]["h"], v / values[-1], places=2)

    def test_series_alternate_within_category(self):
        # 같은 항목 안에서 계열 순서대로 왼쪽부터 붙어 선다.
        bars = sorted(bars_only(draw(bar())), key=lambda r: r["x"])
        for i in range(0, 8, 2):
            a, b = bars[i], bars[i + 1]
            self.assertAlmostEqual(a["x"] + a["w"], b["x"], places=1)

    def test_fills_differ_in_black_and_white(self):
        svg = draw(bar(series=[
            {"name": "A", "values": [1, 2, 3, 4], "fill": "white"},
            {"name": "B", "values": [2, 3, 4, 5], "fill": "hatch"},
            {"name": "C", "values": [3, 4, 5, 6], "fill": "black"},
            {"name": "D", "values": [4, 5, 6, 7], "fill": "dots"},
        ]))
        # 빗금은 선 모음 경로 · 점은 동그라미 경로 — 막대마다 하나, 범례 견본 하나.
        hatch = re.findall(r'<path d="[^"]*" fill="none" stroke="#111111" stroke-width="0.6"', svg)
        dots = re.findall(r'<path d="[^"]*" fill="#111111" stroke="none"', svg)
        self.assertEqual(len(hatch), 5)
        self.assertEqual(len(dots), 5)
        fills = {r["fill"] for r in bars_only(svg)}
        self.assertIn("#111111", fills)
        self.assertIn("#ffffff", fills)

    def test_legend_lists_series_in_order(self):
        t = texts(draw(bar()))
        self.assertLess(t.index("Boys"), t.index("Girls"))

    def test_single_series_has_no_legend(self):
        t = texts(draw(bar(series=[{"name": "Users", "values": [1, 2, 3, 4]}])))
        self.assertNotIn("Users", t)

    def test_value_labels(self):
        t = texts(draw(bar(valueLabels=True, decimals=1, valueSuffix="%")))
        for v in ("30.0%", "45.0%", "10.0%"):
            self.assertIn(v, t)

    def test_eleven_ticks_when_asked(self):
        t = texts(draw(bar(yMax=100, yStep=10)))
        for v in ("0", "50", "100"):
            self.assertIn(v, t)
        self.assertIn("90", t)

    def test_unread_value_is_a_question_mark_not_a_bar(self):
        spec = bar()
        spec["series"][0]["values"][2] = None
        svg = draw(spec)
        self.assertEqual(len(bars_only(svg)), 7)
        self.assertIn("?", texts(svg))

    def test_long_english_category_wraps(self):
        cats = ["Online Video Streaming Services", "Social Networking Sites",
                "Music", "Online Games"]
        t = texts(draw(bar(categories=cats)))
        self.assertNotIn(cats[0], t)  # 한 줄로는 칸을 넘는다
        joined = " ".join(t)
        for word in ("Online", "Video", "Streaming", "Services", "Networking"):
            self.assertIn(word, joined)

    def test_text_boxes_never_overlap(self):
        cats = ["Online Video Streaming Services", "Social Networking Sites",
                "Music", "Online Games"]
        for spec in (
            bar(categories=cats, valueLabels=True, title="Teens' Favorite Online Activities",
                yLabel="Percentage (%)", xLabel="Activity"),
            bar(orient="horizontal", categories=cats, valueLabels=True, yLabel="(%)"),
            line(valueLabels=True, yLabel="(%)", title="Shopping Channels"),
        ):
            svg = render_elementary(spec)
            boxes = _text_bboxes(svg)
            for i in range(len(boxes)):
                for j in range(i + 1, len(boxes)):
                    a, b = boxes[i], boxes[j]
                    apart = a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1]
                    self.assertTrue(apart, f"{spec['kind']}: «{a[4]}» × «{b[4]}»")

    def test_horizontal_bars_grow_rightward(self):
        bars = bars_only(draw(bar(orient="horizontal")))
        self.assertEqual(len(bars), 8)
        lefts = {round(r["x"], 1) for r in bars}
        self.assertEqual(len(lefts), 1)  # 모두 값 축 0 에서 시작한다


# 원장님 신고 2026-12-08 «세로막대그래프인데 가로막대그래프를 만들어버렷네? 그리고 아래쪽에 ( 괄호는 왜 생겼을까».
# 원본은 **세로** 묶음 막대 · 긴 나라 이름 둘 · 계열 둘 · 막대 위 값 · 세로축 위 «(%)» · 0~20 을 5 씩.
# 이름 · 값은 같은 꼴의 합성 값이다.
COUNTRIES = ["United Kingdom", "Netherlands", "Germany", "Spain", "Italy"]


def countries(**over):
    spec = bar(
        title="Share of Households Using Service X in Five Countries, 2018 and 2019",
        categories=COUNTRIES,
        series=[
            {"name": "2018", "values": [17.8, 9.1, 15.1, 4.8, 3.4], "fill": "white"},
            {"name": "2019", "values": [19.2, 15.3, 14.2, 7.8, 5.9], "fill": "hatch"},
        ],
        yLabel="(%)", yMax=20, yStep=5, valueLabels=True, decimals=1,
    )
    spec.update(over)
    return spec


def placed(svg: str) -> list[dict]:
    """글자마다 자리 · 닻 · 크기 — 엔진이 낸 `<text>` 그대로(조판 전)."""
    out = []
    for m in re.finditer(r"<text\b([^>]*)>(.*?)</text>", svg):
        a = m.group(1)

        def g(k, a=a):
            mm = re.search(rf'\b{k}="([^"]*)"', a)
            return mm.group(1) if mm else ""

        out.append({"x": float(g("x")), "y": float(g("y")), "anchor": g("text-anchor"),
                    "size": float(g("font-size")), "text": re.sub(r"<[^>]+>", "", m.group(2))})
    return out


class LongNamesKeepOrientation(unittest.TestCase):
    """긴 항목 이름 때문에 방향이 바뀌면 안 된다 — 세로 원본은 세로로 그린다."""

    def test_vertical_original_draws_vertical(self):
        bars = bars_only(draw(countries()))
        self.assertEqual(len(bars), 10)
        # 세로 막대: 밑변이 하나(값 축 0)이고 막대마다 왼쪽 끝이 다르다.
        self.assertEqual(len({round(r["y"] + r["h"], 1) for r in bars}), 1)
        self.assertEqual(len({round(r["x"], 1) for r in bars}), 10)

    def test_long_names_fold_at_spaces(self):
        t = texts(draw(countries()))
        self.assertNotIn("United Kingdom", t)   # 띄어쓰기에서 두 줄로 접는다
        self.assertIn("United", t)
        self.assertIn("Kingdom", t)
        self.assertIn("Netherlands", t)          # 한 낱말은 쪼개지 않는다
        for name in ("Germany", "Spain", "Italy"):
            self.assertIn(name, t)

    def test_category_names_same_size_and_apart(self):
        svg = render_elementary(countries())
        names = [p for p in placed(svg)
                 if p["text"] in ("United", "Kingdom", "Netherlands", "Germany", "Spain", "Italy")]
        self.assertEqual(len(names), 6)
        self.assertEqual(len({p["size"] for p in names}), 1)  # 항목마다 크기가 갈리지 않는다
        self.assertGreaterEqual(names[0]["size"], 9.0)
        boxes = _text_bboxes(svg)
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                apart = a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1]
                self.assertTrue(apart, f"«{a[4]}» × «{b[4]}»")

    def test_unit_sits_above_value_axis_whole(self):
        svg = draw(countries())
        ps = placed(svg)
        unit = [p for p in ps if p["text"] == "(%)"]
        self.assertEqual(len(unit), 1, [p["text"] for p in ps])
        top_tick = next(p for p in ps if p["text"] == "20")
        zero = next(p for p in ps if p["text"] == "0")
        self.assertLess(unit[0]["y"], top_tick["y"])          # 맨 위 눈금보다 위
        self.assertLess(unit[0]["x"], zero["x"] + 30)          # 값 축 열(왼쪽)에 선다 — 가로축 아래 가운데가 아니다

    def test_line_chart_long_names(self):
        t = texts(draw(line(categories=COUNTRIES, yLabel="(%)")))
        self.assertIn("Netherlands", t)
        self.assertIn("Kingdom", t)

    def test_hints_never_suggest_flipping_orientation(self):
        long_words = ["Communication", "Entertainment", "Transportation", "Accommodation",
                      "Infrastructure", "Administration", "Manufacturing", "Construction",
                      "Agriculture", "Electricity"]
        cases = [
            bar(categories=long_words,
                series=[{"name": "A", "values": [1] * 10}, {"name": "B", "values": [2] * 10}]),
            line(categories=long_words,
                 series=[{"name": "A", "values": [1] * 10}, {"name": "B", "values": [2] * 10}]),
            bar(categories=[f"C{i}" for i in range(10)], valueLabels=True, decimals=2, valueSuffix="%",
                series=[{"name": n, "values": [12.34 + i for i in range(10)]}
                        for n in ("A", "B", "C", "D")]),
        ]
        for spec in cases:
            with self.assertRaises(ValueError) as cm:
                render_elementary(spec)
            msg = str(cm.exception)
            self.assertNotIn("horizontal", msg)
            self.assertIn("방향", msg)


class MultiLines(unittest.TestCase):
    def test_markers_and_dashes_differ(self):
        svg = draw(line())
        self.assertIn("<circle", svg)
        lines = re.findall(r"<polyline [^>]*>", svg)
        dashed = [l for l in lines if "stroke-dasharray" in l]
        self.assertGreaterEqual(len(lines) - len(dashed), 1)
        self.assertGreaterEqual(len(dashed), 1)

    def test_ymin_starts_axis(self):
        t = texts(draw(line(yMin=10, series=[
            {"name": "A", "values": [20, 30, 45, 50, 70]},
            {"name": "B", "values": [60, 55, 40, 35, 20]},
        ])))
        self.assertIn("10", t)
        self.assertNotIn("0", t)

    def test_unread_point_breaks_the_line(self):
        spec = line()
        spec["series"][0]["values"][2] = None
        svg = draw(spec)
        self.assertEqual(len(re.findall(r"<polyline ", svg)), 3 + 2)  # 끊긴 선 둘 + 다른 계열 하나 + 범례 둘

    def test_value_labels(self):
        t = texts(draw(line(valueLabels=True)))
        for v in ("20", "70", "60"):
            self.assertIn(v, t)


if __name__ == "__main__":
    unittest.main()
