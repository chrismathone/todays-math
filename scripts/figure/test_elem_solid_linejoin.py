# -*- coding: utf-8 -*-
"""입체 면의 꼭짓점 미터 튐(원장님 12-09 — 쌓기나무 겨냥도 꼭짓점에서 선이 도형 밖으로 삐죽).
비스듬한 입체의 선 있는 면 · 윤곽은 예각 꼭짓점에서 stroke-linejoin=round 여야 한다."""
import json, math, re, unittest

from engine_path import ensure_on_path
ensure_on_path()
import elementary

SAMPLES = json.loads(r"""{"base10": {"version": "elem-1", "kind": "base10", "layout": "free", "rows": [[{"model": "ten", "count": 5}, {"model": "one", "count": 1}, {"model": "plate", "count": 3}]], "title": "$51\\div3$"},
"cone": {"version": "elem-1", "kind": "cone", "r": 20, "h": 9, "view": {"topRadius": 8, "removed": true, "rightAngle": true, "dimensions": ["radius", "topRadius", "fullHeight", "cutHeight", "fullSlant", "cutSlant"], "radiusLabel": "near", "cutDimensions": "parallel"}},
"cuboid": {"version": "elem-1", "kind": "cuboid", "w": 9, "d": 6, "h": 5},
"cuboidPair": {"version": "elem-1", "kind": "cuboidPair", "items": [{"w": 6, "d": 3, "h": 3, "caption": "작은 직육면체"}, {"w": 8, "d": 4, "h": 4, "caption": "큰 직육면체"}]},
"cuboidSurfacePath": {"version": "elem-1", "kind": "cuboidSurfacePath", "w": 8, "d": 12, "h": 21, "path": ["A", "G"]},
"solidRow": {"version": "elem-1", "kind": "solidRow", "panels": [{"items": [{"kind": "cone", "r": 2.5, "h": 6}]}, {"items": [{"kind": "cone", "r": 3, "h": 6, "surface": false, "rulings": 12}]}], "maxWidth": 480},
"stackCubes": {"version": "elem-1", "kind": "stackCubes", "voxels": [[0, 0, 0], [0, 0, 1], [1, 0, 0], [2, 0, 0], [0, 1, 0]], "panels": [{"type": "iso", "arrows": ["front", "top", "side"], "caption": "가"}], "width": 340},
"vesselRow": {"version": "elem-1", "kind": "vesselRow", "connector": "pour", "rimGuide": true, "items": [{"shape": "invertedCone", "r": 8, "h": 6, "level": 1}, {"shape": "cylinder", "r": 8, "h": 6, "level": 0.3333333333333333, "divisions": 3}]}}""")
SAMPLES.update(json.loads(r"""{"base10Flagged": {"version": "elem-1", "kind": "base10", "align": "place", "maxWidth": 240, "rows": [{"hundreds": 10}], "caption": ["백 모형 10개"], "then": {"rows": [{"thousands": 1, "note": "1000"}], "caption": ["천 모형 1개"]}}, "solidRowFlagged": {"version": "elem-1", "kind": "solidRow", "panels": [{"items": [{"kind": "revolvePlan", "pieces": [{"shape": "rect", "w": 2, "h": 3}], "generator": true, "arrowPosition": "above"}], "title": "(가)"}, {"items": [{"kind": "revolvePlan", "pieces": [{"shape": "rightTri", "w": 2, "h": 3}], "generator": true, "arrowPosition": "above"}], "title": "(나)"}, {"items": [{"kind": "revolvePlan", "pieces": [{"shape": "semicircle", "r": 1.5}], "generator": false, "arrowPosition": "above"}], "title": "(다)"}, {"items": [{"kind": "revolvePlan", "pieces": [{"shape": "rightTrap", "w": 2, "w2": 1, "h": 3}], "generator": true, "arrowPosition": "above"}], "title": "(라)"}], "equalPanels": true}, "vesselFlagged": {"version": "elem-1", "kind": "vesselRow", "connector": "pour", "items": [{"shape": "cylinder", "r": 30, "h": 45, "level": 0.93, "sphere": 15, "overflow": true}, {"shape": "cylinder", "r": 15, "h": 30, "divisions": 3, "comparisonSphere": 15, "levelAtDivision": 2}]}}"""))
SAMPLES.update({
    "prism": {"version": "elem-1", "kind": "prism", "sides": 3, "h": 2},
    "pyramid": {"version": "elem-1", "kind": "pyramid", "sides": 4, "h": 2},
    "cylinder": {"version": "elem-1", "kind": "cylinder", "r": 1, "h": 2},
    "coneBare": {"version": "elem-1", "kind": "cone", "r": 1, "h": 2},
})
NUM = r"-?\d+(?:\.\d+)?"


def _points(tag):
    m = re.search(r'points="([^"]+)"', tag)
    if m:
        return [tuple(map(float, p.split(","))) for p in m.group(1).split()], tag.startswith("<polygon")
    m = re.search(r'\sd="([^"]+)"', tag)
    if m and re.fullmatch(r"\s*M[\s\d.,\-L]+Z?\s*", m.group(1)):
        n = list(map(float, re.findall(NUM, m.group(1))))
        return list(zip(n[::2], n[1::2])), m.group(1).strip().endswith("Z")
    return None, False


def _sharpest(p, closed):
    best = 180.0
    idx = range(len(p)) if closed else range(1, len(p) - 1)
    for i in idx:
        a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]
        v1, v2 = (a[0] - b[0], a[1] - b[1]), (c[0] - b[0], c[1] - b[1])
        l1, l2 = math.hypot(*v1), math.hypot(*v2)
        if l1 > 1e-6 and l2 > 1e-6:
            best = min(best, math.degrees(math.acos(max(-1, min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2))))))
    return best


def spiky(svg):
    out = []
    for tag in re.findall(r"<(?:polygon|path|polyline)\b[^>]*>", svg):
        if 'stroke-linejoin="round"' in tag:
            continue
        sm = re.search(r'\sstroke="([^"]+)"', tag)
        sw = re.search(r'\sstroke-width="([^"]+)"', tag)
        if not sm or sm.group(1) == "none" or (sw and float(sw.group(1)) == 0):
            continue
        p, closed = _points(tag)
        if p and len(p) >= 3 and _sharpest(p, closed) < 80:
            out.append(tag[:120])
    return out


class SolidJoins(unittest.TestCase):
    def test_no_miter_spikes(self):
        for kind, spec in SAMPLES.items():
            with self.subTest(kind=kind):
                self.assertEqual(spiky(elementary.render_elementary(spec)), [])


if __name__ == "__main__":
    unittest.main()
