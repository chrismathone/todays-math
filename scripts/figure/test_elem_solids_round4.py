"""직육면체 꼭짓점 이름 · 면 칠 · 직각 표시 · 얕은 깊이 · 가려진 모서리 없이 · 전개도 면 이름 · 고른 변 라벨 ·
칸 배치 전개도 (엔진 4차, 2026-12-09 — 초5 2-5 «직육면체» 개념 원고).

🔴 선택 키가 없으면 지금과 **바이트가 같다** — `golden_elem_solids_round4.json` 은 고치기 전에 뽑았다.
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
from elementary import _label_w_max, render_elementary  # noqa: E402

NS = "{http://www.w3.org/2000/svg}"
GOLDEN = json.loads((Path(__file__).parent / "golden_elem_solids_round4.json").read_text(encoding="utf-8"))
NAMES = {"E": "ㄱ", "F": "ㄴ", "G": "ㄷ", "H": "ㄹ", "A": "ㅁ", "B": "ㅂ", "C": "ㅅ", "D": "ㅇ"}


def draw(kind, **spec):
    svg = render_elementary({"version": "elem-1", "kind": kind, **spec})
    sanitize_svg(svg)
    return svg


def tags(svg, name):
    return list(ElementTree.fromstring(svg).iter(NS + name))


def num(el, key):
    return float(el.get(key))


def texts(svg):
    return {t.text: (num(t, "x"), num(t, "y")) for t in tags(svg, "text")}


class Golden(unittest.TestCase):
    def test_old_specs_render_byte_identical(self):
        for spec, digest in GOLDEN:
            with self.subTest(kind=spec["kind"]):
                self.assertEqual(hashlib.sha256(render_elementary(spec).encode()).hexdigest(), digest)


class CuboidMarked(unittest.TestCase):
    def test_vertex_names_sit_beside_their_corners(self):
        svg = draw("cuboid", w=7, d=4, h=3, showDimensions=False, vertexLabels=NAMES)
        t = texts(svg)
        self.assertEqual(set(NAMES.values()) <= set(t), True)
        # 앞 아래 ㅁ·ㅂ 은 위 ㄱ·ㄴ 보다 아래, 뒤 ㄹ·ㄷ 은 앞 ㄱ·ㄴ 보다 오른쪽 위.
        self.assertGreater(t["ㅁ"][1], t["ㄱ"][1])
        self.assertGreater(t["ㅂ"][0], t["ㅁ"][0])
        self.assertLess(t["ㄹ"][1], t["ㄱ"][1])
        self.assertGreater(t["ㄷ"][0], t["ㄴ"][0])

    def test_shade_only_top_and_bottom(self):
        svg = draw("cuboid", w=7, d=4, h=3, showDimensions=False, shadeFaces=["top", "bottom"])
        fills = [p.get("fill") for p in tags(svg, "polygon")]
        self.assertEqual(fills.count("#efe7da"), 2)
        self.assertEqual(fills.count("none"), 2)
        self.assertNotIn("#e4d3b8", svg)

    def test_face_labels_and_right_angle(self):
        svg = draw("cuboid", w=7, d=4, h=3, showDimensions=False, vertexLabels=NAMES,
                   shadeFaces=["top", "bottom"], faceLabels={"top": "밑면", "bottom": "밑면"},
                   rightAngle={"edge": ["A", "B"]})
        words = [t for t in tags(svg, "text") if t.text == "밑면"]
        self.assertEqual(len(words), 2)
        self.assertGreater(num(words[1], "y"), num(words[0], "y"))
        self.assertGreater(min(num(w, "x") for w in words), texts(svg)["ㄷ"][0])
        self.assertEqual(len(tags(svg, "polyline")), 1)

    def test_right_angle_line_on_hidden_bottom_is_dashed(self):
        # 앞면 위의 선(ㅂㄴ 방향)은 실선 하나, 아랫면 위의 선(ㅂㅅ 방향)은 앞면에 가려 점선 조각들.
        plain = draw("cuboid", w=7, d=4, h=3, showDimensions=False)
        marked = draw("cuboid", w=7, d=4, h=3, showDimensions=False, rightAngle={"edge": ["A", "B"]})
        thick = [l for l in tags(marked, "line") if l.get("stroke-width") == "1.15"]
        self.assertGreaterEqual(len(thick), 3)
        verticals = [l for l in thick if l.get("x1") == l.get("x2")]
        self.assertEqual(len(verticals), 1)
        self.assertGreater(len(tags(marked, "line")), len(tags(plain, "line")) + 3)

    def test_depth_scale_makes_depth_shorter_than_height(self):
        svg = draw("cuboid", w=10, d=6, h=3, depthScale=0.3)
        pts = [tuple(map(float, p.split(","))) for p in tags(svg, "polygon")[1].get("points").split()]
        # 옆면: 앞 아래 → 뒤 아래 가 깊이, 뒤 아래 → 뒤 위 가 높이.
        (x0, y0), (x1, y1), (x2, y2) = pts[:3]
        depth = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5
        height = abs(y2 - y1)
        self.assertLess(depth, 0.75 * height)

    def test_rejects_bad_marks(self):
        for changes, pattern in [
            ({"vertexLabels": {"Z": "ㄱ"}}, r"vertexLabels"),
            ({"vertexLabels": {"A": "ㄱ", "B": "ㄱ"}}, r"vertexLabels"),
            ({"shadeFaces": ["back"]}, r"shadeFaces"),
            ({"faceLabels": {"front": "옆"}}, r"faceLabels"),
            ({"rightAngle": {"edge": ["A", "G"]}}, r"rightAngle"),
            ({"depthScale": 0.1}, r"depthScale"),
        ]:
            with self.subTest(changes=changes), self.assertRaisesRegex(ValueError, pattern):
                draw("cuboid", w=7, d=4, h=3, **changes)


class CuboidPairHidden(unittest.TestCase):
    def test_none_leaves_hidden_edges_out(self):
        base = {"w": 6, "d": 3, "h": 4, "dimensions": []}
        svg = draw("cuboidPair", items=[{**base, "hidden": "none", "caption": "㉮"}, {**base, "caption": "㉯"}])
        dashed = [l for l in tags(svg, "line") if l.get("stroke-dasharray")]
        self.assertEqual(len(dashed), 3)
        mid = 240
        self.assertTrue(all(num(l, "x1") > mid for l in dashed))
        with self.assertRaisesRegex(ValueError, r"hidden"):
            draw("cuboidPair", items=[{**base, "hidden": "dotted"}, base])


FACES = {"top": "가", "left": "나", "front": "다", "right": "라", "bottom": "마", "back": "바"}


class NetCuboidMarks(unittest.TestCase):
    def test_face_labels_and_default_dimensions(self):
        svg = draw("netCuboid", w=9, d=2, h=7, faceLabels=FACES)
        # 마주 보는 면 찾기의 그림 — 크기별 짝 색이 답을 보이지 않게 여섯 면 한 색.
        self.assertEqual(len({r.get("fill") for r in tags(svg, "rect") if r.get("fill") not in ("none", "#ffffff")}), 1)
        t = [x.text for x in tags(svg, "text")]
        self.assertTrue(set(FACES.values()) <= set(t))
        self.assertTrue({"9 cm", "2 cm", "7 cm"} <= set(t))

    def test_marks_replace_defaults_with_straight_lines_or_inside_labels(self):
        svg = draw("netCuboid", w=9, d=2, h=7, faceLabels=FACES, marks=[
            {"face": "top", "side": "left", "label": "2 cm"},
            {"face": "left", "side": "top", "label": "□ cm", "place": "inside"}])
        t = {x.text: x for x in tags(svg, "text")}
        self.assertNotIn("9 cm", t)
        self.assertNotIn("7 cm", t)
        self.assertNotIn("<path", svg)  # 큰 호(measured)가 아니다
        self.assertNotIn("#333", svg)
        self.assertEqual(len(tags(svg, "polygon")), 2)  # 곧은 치수선의 양끝 화살촉
        heads = [tuple(map(float, p.get("points").split()[0].split(","))) for p in tags(svg, "polygon")]
        self.assertEqual(heads[0][0], heads[1][0])  # 세로 치수선
        label_2, label_box = num(t["2 cm"], "x"), num(t["□ cm"], "y")
        self.assertLess(label_2, heads[0][0])  # «2 cm» 는 치수선 바깥 왼쪽
        self.assertGreater(label_box, max(h[1] for h in heads))  # «□ cm» 는 나 윗변 아래(면 안)

    def test_overlapping_outside_marks_are_refused(self):
        with self.assertRaisesRegex(ValueError, r"marks\[1\].*겹칩니다.*inside"):
            draw("netCuboid", w=9, d=2, h=7, marks=[
                {"face": "top", "side": "left", "label": "2 cm"},
                {"face": "left", "side": "top", "label": "□ cm"}])

    def test_cells_layout_with_folds(self):
        cells = [[2, 1, "가"], [1, 2, "나"], [2, 2, "다"], [3, 2, "라"], [4, 2, "마"], [3, 3, "바"]]
        svg = draw("netCuboid", w=1, d=1, h=1, cells=cells)
        folds = [l for l in tags(svg, "line") if l.get("stroke-dasharray")]
        self.assertEqual(len(folds), 5)
        self.assertEqual(re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups(), ("180", "140"))
        # 윤곽은 모퉁이가 아니라 곧은 변 가운데에서 시작한다 — 모퉁이면 butt 마개가 꼬리를 남겼다.
        ring = [tuple(map(float, p.split(","))) for p in tags(svg, "polyline")[0].get("points").split()]
        (x0, y0), (x1, y1), (x2, y2) = ring[-2], ring[0], ring[1]
        self.assertAlmostEqual((x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1), 0)
        strip = draw("netCuboid", w=1, d=1, h=1, cells=[[i, 1, "①②③④⑤⑥"[i - 1]] for i in range(1, 7)])
        self.assertEqual(len([l for l in tags(strip, "line") if l.get("stroke-dasharray")]), 5)

    def test_rejects_bad_cells_and_marks(self):
        for spec, pattern in [
            ({"w": 2, "d": 1, "h": 1, "cells": [[1, 1]]}, r"정육면체"),
            ({"w": 1, "d": 1, "h": 1, "cells": [[1, 1], [3, 1]]}, r"이어져"),
            ({"w": 1, "d": 1, "h": 1, "cells": [[1, 1], [1, 1]]}, r"두 번"),
            ({"w": 9, "d": 2, "h": 7, "marks": [{"face": "top", "side": "middle", "label": "x"}]}, r"marks\[0\]"),
            ({"w": 9, "d": 2, "h": 7, "marks": [{"face": "top", "side": "left", "label": "x", "place": "far"}]},
             r"marks\[0\]"),
            ({"w": 9, "d": 2, "h": 7, "faceLabels": {"lid": "x"}}, r"faceLabels"),
            ({"w": 9, "d": 2, "h": 7, "cellSize": 30}, r"cellSize"),
        ]:
            with self.subTest(spec=spec), self.assertRaisesRegex(ValueError, pattern):
                draw("netCuboid", **spec)


if __name__ == "__main__":
    unittest.main()
