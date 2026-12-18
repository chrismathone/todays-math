"""v2 변 이음 — 바깥 모서리 홈 없애기(2026-12-18 원장님 «원본은 모서리가 꽉 차 있다»).

변은 끝이 butt 인 ``<line>`` 하나씩이라 두 변이 만나는 바깥 모서리에 반 굵기 홈이 났다.
여기서 못 박는 것(잉크 덮임을 기하로 잰다 — 래스터 없이):
① 직각 · 둔각 모서리의 홈이 잉크로 찬다 — miter 를 바깥 이등분선 위 반 굵기 H 에서 평평하게 자른 꼴
② 예각은 순수 bevel(c1–c2) — 이음 잉크가 옛 잉크(두 butt 선의 볼록 껍질) 안이다.
   어느 각이든 이음 끝은 꼭짓점에서 이등분선 위 H 안(2026-12-18 — 예각 miter 끝이 라벨에 닿았다)
③ 선분 ``<line>`` 의 끝점 좌표는 그대로 · 외톨이 끝은 butt 그대로(끝 너머 잉크 없음)
④ 한 직선 · 점선 · 색이 다른 변 · 화살촉 끝에는 조각을 달지 않는다
"""

import math
import re
import unittest

from engine_path import ensure_on_path

ensure_on_path()

from core.figure_scene import render_figure_spec  # noqa: E402

H = 1.9 / 2.0  # 기본 변 굵기의 반


def svg_of(points, segments, **extra):
    spec = {"version": 2, "canvas": [320, 260], "points": points, "segments": segments}
    spec.update(extra)
    return render_figure_spec(spec)


def _num(attr, text):
    return float(re.search(rf'\b{attr}="([-\d.]+)"', text).group(1))


def ink(svg):
    """잉크 조각: ('line', x1, y1, x2, y2, half) · ('poly', [(x, y)…]) · ('disk', cx, cy, r)."""
    out = []
    main = svg  # 표시 · 라벨도 섞이지만 시험 그림엔 없다
    for m in re.finditer(r"<line [^>]*>", main):
        t = m.group(0)
        if "stroke-dasharray" in t:
            continue
        out.append(("line", _num("x1", t), _num("y1", t), _num("x2", t), _num("y2", t),
                    _num("stroke-width", t) / 2.0))
    for d in join_paths(main):
        for sub in re.findall(r"M[^MZ]*Z", d):
            if " C " in sub:  # 둥근 이음: M cx+r cy C … (베지어 넷) Z
                nums = [float(v) for v in re.findall(r"[-\d.]+", sub)]
                pts = list(zip(nums[0::2], nums[1::2]))
                ends = [pts[0]] + pts[3::3]  # 곡선 위의 점 다섯(처음 = 끝)
                cx = sum(p[0] for p in ends[:4]) / 4
                cy = sum(p[1] for p in ends[:4]) / 4
                out.append(("disk", cx, cy, math.dist(ends[0], (cx, cy))))
            else:
                nums = [float(v) for v in re.findall(r"[-\d.]+", sub)]
                out.append(("poly", list(zip(nums[0::2], nums[1::2]))))
    return out


def join_paths(svg):
    """이음 경로 — ``<svg>`` 바로 아래(묶음 밖), 문서 끝의 채운 ``<path>``."""
    tail = svg.rsplit("</g>", 1)[-1]
    return re.findall(r'<path d="([^"]+)" fill="[^"]+" stroke="none"', tail)


def _in_poly(x, y, poly):
    inside = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y):
            if x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
                inside = not inside
    return inside


def covered(x, y, pieces):
    for p in pieces:
        if p[0] == "line":
            _, x1, y1, x2, y2, h = p
            dx, dy = x2 - x1, y2 - y1
            length = math.hypot(dx, dy)
            ux, uy = dx / length, dy / length
            along = (x - x1) * ux + (y - y1) * uy
            across = abs(-(x - x1) * uy + (y - y1) * ux)
            if -1e-9 <= along <= length + 1e-9 and across <= h + 1e-9:
                return True
        elif p[0] == "poly":
            if _in_poly(x, y, p[1]):
                return True
        elif math.hypot(x - p[1], y - p[2]) <= p[3] + 1e-9:
            return True
    return False


def vertex_of(svg, name_xy):
    """요청 좌표 → SVG 좌표(이동량). 첫 ``<line>`` 의 시작점으로 잰다."""
    t = re.search(r"<line [^>]*>", svg).group(0)
    return _num("x1", t) - name_xy[0], _num("y1", t) - name_xy[1]


def corner_probe(svg, first_xy, v, a, b, scale):
    """꼭짓점 v 에서 변 va · vb 사이 바깥 이등분선 위, 꼭짓점에서 scale·H 떨어진 점."""
    tx, ty = vertex_of(svg, first_xy)
    ua = ((a[0] - v[0]), (a[1] - v[1]))
    ub = ((b[0] - v[0]), (b[1] - v[1]))
    la, lb = math.hypot(*ua), math.hypot(*ub)
    bx, by = -(ua[0] / la + ub[0] / lb), -(ua[1] / la + ub[1] / lb)
    lbis = math.hypot(bx, by)
    return v[0] + tx + bx / lbis * scale * H, v[1] + ty + by / lbis * scale * H


class CornerJoinTest(unittest.TestCase):
    def test_right_angle_outer_corner_is_filled(self):
        pts = {"A": [60, 40], "B": [60, 200], "C": [260, 200]}
        svg = svg_of(pts, {"AB": ["A", "B"], "BC": ["B", "C"]})
        # 홈(현 c1–c2 · 꼭짓점에서 H/√2)을 넘어 H 바로 안까지 찬다 — 그 밖은 잘렸다.
        x, y = corner_probe(svg, pts["A"], pts["B"], pts["A"], pts["C"], 0.95)
        self.assertTrue(covered(x, y, ink(svg)), "직각 바깥 모서리에 홈이 남았다")
        x, y = corner_probe(svg, pts["A"], pts["B"], pts["A"], pts["C"], 1.05)
        self.assertFalse(covered(x, y, ink(svg)), "직각 이음이 반 굵기 밖으로 넘쳤다")
        # 각진 모서리: 바깥 두 가장자리를 따라 꼭짓점 쪽 끝(c1 · c2)에서 0.3H 더 나간 자리도 찬다.
        tx, ty = vertex_of(svg, pts["A"])
        self.assertTrue(covered(60 + tx - H * 0.98, 200 + ty + H * 0.3, ink(svg)))
        self.assertTrue(covered(60 + tx - H * 0.3, 200 + ty + H * 0.98, ink(svg)))

    def test_obtuse_is_cut_flat_at_half_width(self):
        for c in ([260, 120], [300, 170]):  # 둔각 약 120° · 약 166°
            pts = {"A": [40, 200], "B": [180, 200], "C": c}
            svg = svg_of(pts, {"AB": ["A", "B"], "BC": ["B", "C"]})
            v, a, b = pts["B"], pts["A"], pts["C"]
            theta = _theta(v, a, b)
            reach = min(1.0, 1.0 / math.sin(theta / 2.0))
            x, y = corner_probe(svg, pts["A"], v, a, b, reach * 0.97)
            self.assertTrue(covered(x, y, ink(svg)), f"{c}: 둔각 홈이 안 찼다")
            x, y = corner_probe(svg, pts["A"], v, a, b, reach * 1.04)
            self.assertFalse(covered(x, y, ink(svg)), f"{c}: 이음이 반 굵기 밖으로 넘쳤다")

    def test_acute_is_pure_bevel(self):
        for c in ([100, 60], [80, 100], [30, 152.4]):  # 약 60° · 약 24° · 약 10°
            pts = {"A": [30, 200], "B": [300, 200], "C": c} if c[0] < 100 else \
                  {"A": [40, 200], "B": [180, 200], "C": c}
            svg = svg_of(pts, {"AB": ["A", "B"], "BC": ["B", "C"]})
            v, a, b = pts["B"], pts["A"], pts["C"]
            theta = _theta(v, a, b)
            self.assertLess(theta, math.pi / 2)
            chord = math.sin(theta / 2.0)  # 현 c1–c2 의 이등분선 위 자리(H 단위)
            x, y = corner_probe(svg, pts["A"], v, a, b, chord * 0.9)
            self.assertTrue(covered(x, y, ink(svg)), f"{c}: 예각 홈이 안 찼다")
            x, y = corner_probe(svg, pts["A"], v, a, b, chord + 0.08)
            self.assertFalse(covered(x, y, ink(svg)), f"{c}: 예각 이음이 현 밖으로 나갔다")

    def test_join_tip_stays_within_half_width_on_bisector(self):
        """이음 끝은 꼭짓점에서 바깥 이등분선 위 H 안 — 모든 각(10° ~ 170°)."""
        for deg in (10, 20, 30, 45, 60, 75, 89.8, 90, 100, 120, 150, 170):
            v, a = (180.0, 160.0), (40.0, 160.0)
            r = 120.0
            c = (v[0] - r * math.cos(math.radians(deg)), v[1] - r * math.sin(math.radians(deg)))
            pts = {"A": list(a), "B": list(v), "C": [round(c[0], 4), round(c[1], 4)]}
            svg = svg_of(pts, {"AB": ["A", "B"], "BC": ["B", "C"]})
            tx, ty = vertex_of(svg, pts["A"])
            vx, vy = v[0] + tx, v[1] + ty
            theta = _theta(v, a, c)
            mid = _outer_bisector(v, a, c)
            polys = [p[1] for p in ink(svg) if p[0] == "poly"]
            self.assertEqual(len(polys), 1, deg)
            far = max((px - vx) * mid[0] + (py - vy) * mid[1] for px, py in polys[0])
            self.assertLessEqual(far, H + 1e-3, f"{deg}°: 이음 끝이 이등분선 위 {far / H:.3f}H")
            if theta < math.pi / 2 - math.radians(0.5):
                # 예각 — 옛 잉크(두 butt 선)의 볼록 껍질 안
                hull = _hull(_rect(v, a, H) + _rect(v, c, H))
                for px, py in polys[0]:
                    self.assertTrue(_in_convex(px - tx, py - ty, hull, 1e-3),
                                    f"{deg}°: 예각 이음이 옛 잉크 껍질 밖 ({px - tx:.3f}, {py - ty:.3f})")

    def test_unequal_widths_nearly_straight_stay_near_vertex(self):
        # 굵은 변과 가는 변이 거의 한 직선(179.99°)으로 만나고 셋째 변이 아래로 — 자른 끝이 달아나지 않는다.
        v = (200.0, 100.0)
        d = (v[0] - 120 * math.cos(math.radians(30)), v[1] + 120 * math.sin(math.radians(30)))
        k = math.radians(30 - 0.01)
        x = (v[0] + 60 * math.cos(k), v[1] - 60 * math.sin(k))
        pts = {"V": list(v), "D": [round(d[0], 4), round(d[1], 4)],
               "X": [round(x[0], 4), round(x[1], 4)], "C": [200.0, 220.0]}
        svg = svg_of(pts, {"DV": ["D", "V"], "VX": {"points": ["V", "X"], "stroke_width": 1.1},
                           "VC": ["V", "C"]})
        tx, ty = vertex_of(svg, pts["D"])
        for p in ink(svg):
            if p[0] != "poly":
                continue
            for px, py in p[1]:
                if math.dist((px - tx, py - ty), v) < 30:
                    self.assertLessEqual(math.dist((px - tx, py - ty), v), math.sqrt(2) * H + 1e-3,
                                         f"이음 점 ({px - tx:.3f}, {py - ty:.3f}) 이 꼭짓점에서 멀다")
                self.assertLess(math.dist((px - tx, py - ty), v), 300, "이음 점이 그림 밖으로 달아났다")

    def test_line_endpoints_and_lone_ends_unchanged(self):
        pts = {"A": [60, 40], "B": [60, 200], "C": [260, 200]}
        svg = svg_of(pts, {"AB": ["A", "B"], "BC": ["B", "C"]})
        tx, ty = vertex_of(svg, pts["A"])
        lines = re.findall(r"<line [^>]*>", svg)
        self.assertEqual(len(lines), 2)
        ends = sorted((round(_num("x1", t) - tx, 3), round(_num("y1", t) - ty, 3),
                       round(_num("x2", t) - tx, 3), round(_num("y2", t) - ty, 3)) for t in lines)
        self.assertEqual(ends, sorted([(60, 40, 60, 200), (60, 200, 260, 200)]))
        # 외톨이 끝 A · C 너머는 비어 있다(butt 그대로)
        self.assertFalse(covered(60 + tx, 40 + ty - 0.3, ink(svg)))
        self.assertFalse(covered(260 + tx + 0.3, 200 + ty, ink(svg)))

    def test_no_join_for_straight_dashed_colored_or_arrowed(self):
        straight = svg_of({"A": [40, 100], "B": [160, 100], "C": [280, 100]},
                          {"AB": ["A", "B"], "BC": ["B", "C"]})
        self.assertEqual(_joins(straight), "")
        dashed = svg_of({"A": [60, 40], "B": [60, 200], "C": [260, 200]},
                        {"AB": {"points": ["A", "B"], "dash": "5 3"}, "BC": ["B", "C"]})
        self.assertEqual(_joins(dashed), "")
        colored = svg_of({"A": [60, 40], "B": [60, 200], "C": [260, 200]},
                         {"AB": {"points": ["A", "B"], "emphasis": 1}, "BC": ["B", "C"]})
        self.assertEqual(_joins(colored), "")
        arrowed = svg_of({"A": [60, 40], "B": [60, 200], "C": [260, 200]},
                         {"AB": {"points": ["A", "B"], "arrows": "end"}, "BC": ["B", "C"]})
        self.assertEqual(_joins(arrowed), "")

    def test_three_rays_only_the_reflex_gap_is_joined(self):
        # T 자가 아닌 세 갈래(90° · 135° · 135°) — 180° 를 넘는 틈이 없어 조각이 없다.
        pts = {"O": [160, 130], "A": [160, 30], "B": [60, 230], "C": [260, 230]}
        svg = svg_of(pts, {"OA": ["O", "A"], "OB": ["O", "B"], "OC": ["O", "C"]})
        self.assertEqual(_joins(svg), "")
        # 두 갈래(직각)는 정확히 한 조각
        svg = svg_of({"A": [60, 40], "B": [60, 200], "C": [260, 200]},
                     {"AB": ["A", "B"], "BC": ["B", "C"]})
        paths = join_paths(svg)
        self.assertEqual(len(paths), 1)
        self.assertEqual(paths[0].count("Z"), 1)

    def test_joins_stay_out_of_existing_readers(self):
        # 지면 · 채택 검사의 읽기: 첫 <path> · svg > g > path · 채운 <circle> · «M … L … L …».
        pts = {"A": [30, 200], "B": [300, 200], "C": [30, 152.4], "D": [160, 40]}
        svg = svg_of(pts, {"AB": ["A", "B"], "BC": ["B", "C"], "CD": ["C", "D"]})
        self.assertNotIn("<circle", svg)
        self.assertNotRegex(svg, r'<path\b[^>]*\bd="[^"]* A ')  # 호 = 각 표시로 읽힌다
        self.assertNotRegex(svg, r'<path\b[^>]*\bd="M [^"]+ L [^"]+ L [^"]+"')
        tail = svg.rsplit("</g>", 1)[-1]
        self.assertEqual(svg.count("<path"), tail.count("<path"))  # 묶음 밖 · 맨 끝에만
        self.assertGreaterEqual(len(join_paths(svg)), 1)
        # 표지: 도형 표지를 세는 자리가 이 속성으로 이음을 뺀다.
        self.assertEqual(tail.count('data-figure-role="corner-join"'), len(join_paths(svg)))
        self.assertEqual(svg.count('data-figure-role="corner-join"'), len(join_paths(svg)))

    def test_role_attribute_is_allowlisted_only_for_corner_join_paths(self):
        from core.figure_quality import SvgSecurityError, sanitize_svg
        ok = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">'
              '<path d="M 0 0 1 0 1 1 Z" fill="#111111" stroke="none" '
              'data-figure-role="corner-join"/></svg>')
        self.assertIn('data-figure-role="corner-join"', sanitize_svg(ok))
        for bad in (ok.replace("corner-join", "marker"),
                    ok.replace("<path d=\"M 0 0 1 0 1 1 Z\"", '<circle cx="1" cy="1" r="1"')):
            with self.assertRaises(SvgSecurityError):
                sanitize_svg(bad)


def _theta(v, a, b):
    ua = math.atan2(a[1] - v[1], a[0] - v[0])
    ub = math.atan2(b[1] - v[1], b[0] - v[0])
    return abs((ua - ub + math.pi) % (2 * math.pi) - math.pi)


def _outer_bisector(v, a, b):
    ua = ((a[0] - v[0]), (a[1] - v[1]))
    ub = ((b[0] - v[0]), (b[1] - v[1]))
    la, lb = math.hypot(*ua), math.hypot(*ub)
    bx, by = -(ua[0] / la + ub[0] / lb), -(ua[1] / la + ub[1] / lb)
    lbis = math.hypot(bx, by)
    return bx / lbis, by / lbis


def _rect(p, q, h):
    dx, dy = q[0] - p[0], q[1] - p[1]
    length = math.hypot(dx, dy)
    nx, ny = -dy / length * h, dx / length * h
    return [(p[0] + nx, p[1] + ny), (p[0] - nx, p[1] - ny),
            (q[0] + nx, q[1] + ny), (q[0] - nx, q[1] - ny)]


def _hull(points):
    pts = sorted(set(points))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def _in_convex(x, y, hull, eps):
    for (x1, y1), (x2, y2) in zip(hull, hull[1:] + hull[:1]):
        length = math.hypot(x2 - x1, y2 - y1)
        if ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / length < -eps:
            return False
    return True


def _joins(svg):
    return "".join(join_paths(svg))


if __name__ == "__main__":
    unittest.main()
