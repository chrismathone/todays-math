"""수 모형 자리 맞춤 · 묶어 바꾸기 · 세로셈 자리 표시 (엔진 1차, 2026-12-09 — 초3 1-1 개념 원고).

🔴 선택 키가 없으면 지금과 **바이트가 같다** — 문제은행 spec 이 그 길로 그려진다.
"""
import hashlib
import re
import unittest
from xml.etree import ElementTree

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_quality import sanitize_svg  # noqa: E402
from elementary import _text_bboxes, render_elementary  # noqa: E402

NS = "{http://www.w3.org/2000/svg}"

GOLDEN = [
    ({"version": "elem-1", "kind": "base10", "rows": [{"hundreds": 2, "tens": 6, "ones": 4}, {"hundreds": 1, "tens": 2, "ones": 3}]},
     "cfffc9f2ed6b7ae4e4df9bf99f5f6a346f2afca17fc9ca93a64ab1528afca73f"),
    ({"version": "elem-1", "kind": "base10", "rows": [{"hundreds": 3, "tens": 4, "ones": 6}, {"hundreds": 2, "tens": 5, "ones": 8}]},
     "45273e1d2ca705a51c29a2efca23535a00856b3013e525ddad15ec3ad1eb604f"),
    ({"version": "elem-1", "kind": "base10", "rows": [{"hundreds": 1, "tens": 5, "ones": 9}], "equation": "159"},
     "10e70d7cc15e83bdbe2713baa1ecaee3fdf3bb3f29fcd553e8cefb0e347c1827"),
    ({"version": "elem-1", "kind": "base10", "rows": [{"tens": 3, "ones": 0}]},
     "0fc3121b178447b6d9d127f0ce595f5d298e1ea8142b4794f8aaf96b92840428"),
    ({"version": "elem-1", "kind": "base10", "rows": [{"ones": 7}]},
     "a0e2fefc0e0aa48bf017eb31980c7b20b9915d4f1e3d553adfb7193ff778a4fa"),
    ({"version": "elem-1", "kind": "base10", "rows": [{"hundreds": 5, "tens": 9, "ones": 9}, {"hundreds": 0, "tens": 0, "ones": 1}, {"hundreds": 4}]},
     "3112292f652b0da228dd5b8150ae87559be676b975c4c9ac51319f95e2a53fdd"),
    ({"version": "elem-1", "kind": "columnOp", "top": "126", "op": "+", "bottom": "745", "result": "871", "highlight": "t0"},
     "be0c453a3f06808c3bfac0babb77b502732098f03d8f4fc919a7c7941561a257"),
    ({"version": "elem-1", "kind": "columnOp", "top": "26", "op": "×", "bottom": "12"},
     "d1bad521370f738c74c613b8a1c6ebe19f5e23bcea58467bda61e47b9fe8c03c"),
    ({"version": "elem-1", "kind": "columnOp", "top": "381", "op": "×", "bottom": "5"},
     "5b81a2fb1cce4ab3573ca15f1ac3efe877838c03fe9ede9f5dfc9f005818d07a"),
    ({"version": "elem-1", "kind": "columnOp", "top": "925", "op": "−", "bottom": "372"},
     "f7c3b157070200a3c56283f736f46cdccaeedbf6958bcdfcb8775d27b73b6633"),
    ({"version": "elem-1", "kind": "columnOp", "top": "4061", "op": "+", "bottom": "78", "result": "4139", "highlight": "r2"},
     "5045bde79e8f2a2a69f3e98a34af6d979bc1bd679d48b2f04335656d30a92e2b"),
    ({"version": "elem-1", "kind": "columnOp", "top": "482", "op": "+", "bottom": "135", "highlight": "b1"},
     "683b1c438f5331dd0e75a016652b8c45a808bab7babd45850e233a6d04fa2c6d"),
]


def b10(**extra):
    return {"version": "elem-1", "kind": "base10", **extra}


def col(**extra):
    return {"version": "elem-1", "kind": "columnOp", **extra}


def root(svg):
    return ElementTree.fromstring(sanitize_svg(svg))


def view_w(svg):
    return float(re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).group(1))


def rects(svg, fill=None):
    out = []
    for m in re.finditer(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*fill="([^"]+)"', svg):
        x, y, w, h = map(float, m.groups()[:4])
        if fill is None or m.group(5) == fill:
            out.append((x, y, w, h))
    return out


def texts(svg):
    return [t[4] for t in _text_bboxes(svg)]


class Golden(unittest.TestCase):
    def test_existing_specs_keep_their_bytes(self):
        for spec, digest in GOLDEN:
            with self.subTest(spec=spec):
                svg = render_elementary(spec)
                self.assertEqual(hashlib.sha256(svg.encode()).hexdigest(), digest)


class Base10Place(unittest.TestCase):
    ROWS = [{"hundreds": 3, "tens": 4, "ones": 6, "label": "346"},
            {"hundreds": 2, "tens": 5, "ones": 8, "label": "258"}]

    def test_rows_share_place_columns_and_ones_stay_inside_their_row(self):
        svg = render_elementary(b10(rows=self.ROWS, align="place", heads=True))
        root(svg)
        small = sorted(r for r in rects(svg) if r[2] < 3 and r[3] < 3)  # 일 모형
        rods = sorted(r for r in rects(svg) if r[2] < 3 and r[3] > 20)  # 십 모형
        boxes = [r for r in rects(svg) if r[2] > 60 and r[3] > 20]
        self.assertEqual(len(boxes), 2)
        top_box, bottom_box = sorted(boxes, key=lambda r: r[1])
        top_rods = [r for r in rods if r[1] < bottom_box[1]]
        bottom_rods = [r for r in rods if r[1] > bottom_box[1]]
        self.assertEqual(top_rods[0][0], bottom_rods[0][0])
        top_ones = [r for r in small if r[1] < bottom_box[1]]
        bottom_ones = [r for r in small if r[1] > bottom_box[1]]
        self.assertEqual(min(r[0] for r in top_ones), min(r[0] for r in bottom_ones))
        for box, ones in ((top_box, top_ones), (bottom_box, bottom_ones)):
            for o in ones:
                self.assertLessEqual(o[1] + o[3], box[1] + box[3] - 1)
        self.assertEqual(len(top_ones), 6)
        self.assertEqual(len(bottom_ones), 8)
        labels = texts(svg)
        for t in ("백", "십", "일", "346", "258"):
            self.assertIn(t, labels)
        self.assertNotIn("천", labels)

    def test_heads_and_labels_need_place_alignment(self):
        with self.assertRaises(ValueError):
            render_elementary(b10(rows=self.ROWS))
        with self.assertRaises(ValueError):
            render_elementary(b10(rows=[{"hundreds": 1}], heads=True))

    def test_thousand_cube_and_then_panel_share_scale(self):
        svg = render_elementary(b10(
            align="place", maxWidth=240,
            rows=[{"hundreds": 10}], caption=["백 모형 10개"],
            then={"rows": [{"thousands": 1, "note": "1000"}], "caption": ["천 모형 1개"]},
        ))
        root(svg)
        self.assertLessEqual(view_w(svg), 240)
        flats = [r for r in rects(svg) if 15 < r[2] < 30 and abs(r[2] - r[3]) < 0.01]
        self.assertEqual(len(flats), 10)
        # 두 줄에 5개씩
        self.assertEqual(len({r[1] for r in flats}), 2)
        side = flats[0][2]
        faces = re.findall(r'<polygon points="([^"]+)"', svg)
        cube_front = [f for f in faces if len(f.split()) == 4]
        self.assertGreaterEqual(len(cube_front), 3)
        pts = [tuple(map(float, p.split(","))) for p in cube_front[0].split()]
        xs = [p[0] for p in pts]
        self.assertAlmostEqual(max(xs) - min(xs), side, places=1)
        labels = texts(svg)
        for t in ("백 모형 10개", "천 모형 1개", "1000"):
            self.assertIn(t, labels)

    def test_compose_loop_arrow_and_dashed_target(self):
        svg = render_elementary(b10(
            align="place", heads=True,
            rows=[{"hundreds": 1, "tens": 5, "ones": 9, "label": "159"},
                  {"hundreds": 2, "tens": 1, "ones": 6, "label": "216"}],
            exchange={"from": "ones", "to": "tens", "label": "일 모형 10개 → 십 모형 1개"},
        ))
        r = root(svg)
        loop = [p for p in r.iter(f"{NS}path") if p.get("data-figure-emphasis") == "1"]
        self.assertEqual(len(loop), 1)
        self.assertNotIn("stroke-dasharray", svg)  # 구조 점선은 조각선(치수 표식과 갈린다)
        self.assertIn("일 모형 10개 → 십 모형 1개", texts(svg))
        self.assertLessEqual(view_w(svg), 340)
        # 화살표 라벨과 자리 머리는 한 줄(13) 이상 떨어진다 — 붙으면 머리와 섞여 읽힌다(리드 1차 덧 ②).
        boxes = {b[4]: b for b in _text_bboxes(svg)}
        label, head = boxes["일 모형 10개 → 십 모형 1개"], boxes["십"]
        self.assertGreaterEqual(head[1] - label[3], 13)

    def test_decompose_dashed_box_beside_existing_ones(self):
        svg = render_elementary(b10(
            align="place", title="763", caption=["덜어 낼 수 518"],
            rows=[{"hundreds": 7, "tens": 6, "ones": 3}],
            exchange={"from": "tens", "to": "ones", "label": "십 모형 1개 → 일 모형 10개"},
        ))
        root(svg)
        small = [r for r in rects(svg) if r[2] < 3 and r[3] < 3]
        self.assertEqual(len(small), 13)
        self.assertLessEqual(view_w(svg), 340)

    def test_new_modules_are_the_only_filled_ones(self):
        svg = render_elementary(b10(
            align="place", maxWidth=340,
            rows=[{"hundreds": 8, "tens": 2, "ones": 4}], caption=["824", "백 8 · 십 2 · 일 4"],
            then={"title": "바꾼 뒤", "rows": [{"hundreds": 7, "tens": 11, "ones": 14,
                                              "new": {"tens": 10, "ones": 10}}],
                  "caption": ["백 7 · 십 11 · 일 14"]},
            title="처음",
        ))
        root(svg)
        self.assertLessEqual(view_w(svg), 340)
        r = root(svg)
        fresh = [p for p in r.iter(f"{NS}path") if p.get("data-figure-emphasis") == "1"]
        self.assertEqual(len(fresh), 20)
        self.assertTrue(all(p.get("fill") == "#d6d6d0" for p in fresh))
        self.assertFalse([r for r in rects(svg, "#f4f4f2") if r[2] < 3])  # 나머지는 흰 모형

    def test_too_wide_throws(self):
        with self.assertRaises(ValueError):
            render_elementary(b10(align="place", maxWidth=240,
                                  rows=[{"hundreds": 9, "tens": 19, "ones": 19}],
                                  then={"rows": [{"hundreds": 9, "tens": 19, "ones": 19}]}))


class ColumnOpMarks(unittest.TestCase):
    def test_heads_and_carry_digit(self):
        svg = render_elementary(col(top="482", op="+", bottom="135", heads=3,
                                    marks=[{"place": "hundreds", "text": "1"}]))
        r = root(svg)
        labels = texts(svg)
        for t in ("백", "십", "일"):
            self.assertIn(t, labels)
        self.assertNotIn("천", labels)
        carry = [t for t in r.iter(f"{NS}text") if t.get("data-figure-emphasis") == "1"]
        self.assertEqual([t.text for t in carry], ["1"])
        four = [t for t in r.iter(f"{NS}text") if t.text == "4"][0]
        self.assertAlmostEqual(float(carry[0].get("x")), float(four.get("x")))
        self.assertLess(float(carry[0].get("y")), float(four.get("y")))

    def test_empty_boxes_and_four_heads(self):
        svg = render_elementary(col(top="678", op="+", bottom="745", heads=4,
                                    marks=[{"place": "tens", "box": True},
                                           {"place": "hundreds", "box": True}]))
        r = root(svg)
        self.assertIn("천", texts(svg))
        boxes = [p for p in r.iter(f"{NS}path") if p.get("data-figure-emphasis") == "1"]
        self.assertEqual(len(boxes), 2)

    def test_borrow_strike_and_double_borrow(self):
        svg = render_elementary(col(top="406", op="−", bottom="178", marks=[
            {"place": "hundreds", "strike": True, "text": "3"},
            {"place": "tens", "strike": True, "text": ["10", "9"]},
            {"place": "ones", "text": "10"},
        ]))
        r = root(svg)
        strikes = [l for l in r.iter(f"{NS}line") if l.get("data-figure-emphasis") == "1"]
        self.assertEqual(len(strikes), 3)  # 4 · 0 · 그 위 10
        marks = [t.text for t in r.iter(f"{NS}text") if t.get("data-figure-emphasis") == "1"]
        self.assertEqual(sorted(marks), sorted(["3", "10", "9", "10"]))
        # 9 는 10 위에 쌓인다
        ys = {t.text + t.get("x"): float(t.get("y")) for t in r.iter(f"{NS}text")
              if t.get("data-figure-emphasis") == "1"}
        nine = [v for k, v in ys.items() if k.startswith("9")][0]
        tens = sorted(v for k, v in ys.items() if k.startswith("10"))
        self.assertLess(nine, max(tens))

    def test_gain_mark_has_its_own_tone(self):
        svg = render_elementary(col(top="925", op="−", bottom="372", marks=[
            {"place": "hundreds", "strike": True, "text": "8"},
            {"place": "tens", "text": "+10", "tone": "gain"},
        ]))
        r = root(svg)
        changed = [t for t in r.iter(f"{NS}text") if t.get("data-figure-emphasis") == "1"]
        gained = [t for t in r.iter(f"{NS}text") if t.get("data-figure-emphasis") == "2"]
        self.assertEqual([t.text for t in changed], ["8"])
        self.assertEqual([t.text for t in gained], ["+10"])
        self.assertNotEqual(changed[0].get("fill"), gained[0].get("fill"))
        self.assertLess(float(gained[0].get("font-size")), float(changed[0].get("font-size")))
        with self.assertRaises(ValueError):
            render_elementary(col(top="925", op="−", bottom="372",
                                  marks=[{"place": "tens", "text": "+10", "tone": "loud"}]))

    def test_marks_reject_bad_places(self):
        with self.assertRaises(ValueError):
            render_elementary(col(top="12", op="+", bottom="3", marks=[{"place": "hundreds", "text": "1"}]))
        with self.assertRaises(ValueError):
            render_elementary(col(top="12", op="+", bottom="3", heads=5))


if __name__ == "__main__":
    unittest.main()
