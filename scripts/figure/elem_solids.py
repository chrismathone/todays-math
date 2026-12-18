"""Shared-scale compositions of textbook solids, sections, nets and vessels."""
from __future__ import annotations

from dataclasses import dataclass
import math
from random import Random

from core.figure_svg import dim_label
from elementary import (
    INK, PAPER, _arrow_right, _body_bbox, _circle, _length_mark, _n, _right_mark,
    _seg, _shift_body, _svg, _tape_list, _tape_object, _text, _text_extent,
    _vessel_in_range, _vessel_label,
)
from elem_advanced import (
    HIDDEN_DASH, ROUND_RATIO, SOLID_SW, _hidden_edges, _nc_arc_d,
    _nc_polar, _net_cone_angle, _net_cylinder_circles, _off_towards, _rev_arc,
)

PAINTS = {"blue": "#bedff0", "yellow": "#f8eabb", "gray": "#eeeeee", "orange": "#f8d7b4"}
AXIS_DASH = "7 3 1 3"


def _number(value, name, lo=0.4, hi=80):
    if not _vessel_in_range(value, lo, hi):
        raise ValueError(f"{name} must be a finite number in {lo}–{hi}.")
    return float(value)


def _rim_ratio(spec):
    """엔진 12차(2026-12-19, b0045 J10706-A74 · A76 · J20706-A32 · A57 · A64): 둥근 테(밑면 · 윗면 · 적도 · 단면)
    타원의 세로/가로 비. 주지 않으면 0.15(예전 그대로) — 원본이 덜 납작하면(0.25~0.4) 그 비를 준다."""
    if "rimRatio" not in spec:
        return ROUND_RATIO
    return _number(spec["rimRatio"], "rimRatio", 0.1, 0.45)


def _flag(spec, key):
    value = spec.get(key, False)
    if not isinstance(value, bool):
        raise ValueError(f"{key} must be true or false.")
    return value


def _choices(options, allowed, key):
    if not isinstance(options, list) or any(value not in allowed for value in options) or len(set(options)) != len(options):
        raise ValueError(f"{key} must list distinct values from {', '.join(allowed)}.")
    return set(options)


def _pt(p):
    return f"{_n(p[0])} {_n(p[1])}"


def _path(d, *, width=SOLID_SW, dash=None, fill="none", ghost=False):
    if fill not in ("none", *PAINTS):
        raise ValueError("Solid fill must be none, blue, yellow, gray or orange.")
    color = PAINTS.get(fill, "none")
    region = f' data-region="solid-fill-{fill}"' if fill != "none" else ""
    # 비스듬한 입체의 예각 꼭짓점 — 기본 miter 끝이 밖으로 튄다(원장님 12-09). 선 있는 윤곽은 모두 둥근 이음.
    stroke = f' stroke="{INK}" stroke-width="{_n(width)}" stroke-linejoin="round"' if width else ' stroke="none"'
    dashed = f' stroke-dasharray="{dash}"' if dash else ""
    opacity = ' stroke-opacity="0.45"' if ghost else ""
    return f'<path d="{d}" fill="{color}"{stroke}{dashed}{opacity}{region}/>'


def _polygon(points, **style):
    return _path("M " + " L ".join(map(_pt, points)) + " Z", **style)


def _dot(x, y):
    return f'<circle cx="{_n(x)}" cy="{_n(y)}" r="1.8" fill="{INK}"/>'


def _label(x, y, text, *, size=13):
    return _text(x, y, text, size=size, weight="400")


def _dimension(a, b, value, toward, offset=12, t=0.5):
    return _length_mark(*a, *b, f"{_n(value)} cm", off=_off_towards(a, b, toward, offset), fs=12, t=t)


# ── 원본 꼴 치수 · 지시 화살표 · 선(엔진 10차 2026-12-19, b0045 gap C) ──────────────────────────────────
# 원장님 원칙: 치수 곡선은 **꼭짓점 → 꼭짓점**, **가는 점선**, 얕은 휨, 값은 곡선 가운데를 끊고 앉는다.
# 값을 곡선 위에 못 앉히면(좁은 반지름) 곡선 바깥에 두고 굽은 지시 화살표로 곡선을 가리킨다(v2 leaders 꼴).
# 주지 않으면 출력 불변 — 칸이 없으면 아무것도 안 그린다.
MEASURE_SW = 0.8
MEASURE_DASH = "3 2.5"
MEASURE_FS = 12
LEADER_SW = 0.9
LEADER_HEAD = (6.0, 2.0)      # 촉 길이 · 반폭(v2 비율 3:1)
_SIDES = {"left": (-1.0, 0.0), "right": (1.0, 0.0), "above": (0.0, -1.0), "below": (0.0, 1.0)}
MARK_KEYS = ("measures", "lines")

# 엔진 13차(2026-12-19, b0045 J20706-A46): 라벨 폭을 **조판 폭**으로 잰다.
# 서버(`withLabelMetrics`)가 TeX 표기가 든 입체 라벨(`\mathrm{O}^{\prime}` 등)을 MathJax 로 재서
# `label_metrics` 로 넘긴다 — 없으면 날 글자 길이로 재 O′ 하나에 viewBox 가 340 폭으로 부풀었다.
# 한 그림을 그리는 동안만 쥔다(render_row 가 세우고 걷는다). 주지 않으면 None — 예전 셈 그대로.
_METRICS = None


def _tb(svg):
    """입체 라벨의 글 상자들 — 받은 조판 치수가 있으면 그것으로(`_text_bboxes` 한 자)."""
    from elementary import _text_bboxes
    return _text_bboxes(svg, _METRICS)


def _halo(label):
    """글 둘레 종이색 테 — 점선 · 선을 끊고 앉는다(centerLabel 빗금 갈래와 같은 테)."""
    return label.replace("<text ", '<text paint-order="stroke" stroke="#ffffff" stroke-width="4" '
                         'stroke-linejoin="round" ', 1)


def _anchor_point(anchors, name, what):
    """«이름» 또는 «이름@각» → 점. 각은 Rim 각(0 오른쪽 · 90 앞 · 180 왼쪽 · 270 뒤) 또는 윤곽 각."""
    if not isinstance(name, str):
        raise ValueError(f"{what} must name a point of the solid.")
    base, _, angle = name.partition("@")
    if base not in anchors:
        raise ValueError(f"{what}: unknown point {name!r} — use {', '.join(sorted(anchors))}.")
    point = anchors[base]
    if callable(point):
        if not angle:
            raise ValueError(f"{what}: {base} needs an angle, as {base}@0.")
        try:
            value = float(angle)
        except ValueError:
            raise ValueError(f"{what}: {name!r} has no number after @.") from None
        if not math.isfinite(value) or not 0 <= value <= 360:
            raise ValueError(f"{what}: angle must be 0–360.")
        return point(value)
    if angle:
        raise ValueError(f"{what}: {base} takes no angle.")
    return point


def _measure_curve(a, b, side, bow):
    """a → b 얕은 2차 곡선(끝이 두 점에 닿는다) — 가운데 점과 (경로, 가운데 점)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy)
    if length < 4:
        raise ValueError("A measure needs two points at least 4 px apart.")
    nx, ny = -dy / length, dx / length
    sx, sy = _SIDES[side]
    if nx * sx + ny * sy < 0:
        nx, ny = -nx, -ny
    if abs(nx * sx + ny * sy) < 0.2:
        raise ValueError(f"side {side!r} runs along the measured line — choose a side across it.")
    control = ((a[0] + b[0]) / 2 + 2 * bow * nx, (a[1] + b[1]) / 2 + 2 * bow * ny)
    middle = ((a[0] + b[0]) / 2 + bow * nx, (a[1] + b[1]) / 2 + bow * ny)
    d = f"M {_pt(a)} Q {_pt(control)} {_pt(b)}"
    return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{_n(MEASURE_SW)}" '
            f'stroke-dasharray="{MEASURE_DASH}"/>'), middle, (nx, ny)


def _gapped_curve(a, b, side, bow, box):
    """엔진 12차(2026-12-19, b0045 J20801-A61): `gap: true` — 값 글 상자(+2px) 안을 지나는 곡선 토막을 지운다.
    바탕 테는 글자 둘레만 덮어 낱말 사이(«17 · cm») 틈으로 점선 한 토막이 보였다. 곡선 식은 `_measure_curve` 와 같다."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy)
    nx, ny = -dy / length, dx / length
    sx, sy = _SIDES[side]
    if nx * sx + ny * sy < 0:
        nx, ny = -nx, -ny
    c = ((a[0] + b[0]) / 2 + 2 * bow * nx, (a[1] + b[1]) / 2 + 2 * bow * ny)
    x0, y0, x1, y1 = box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2

    def at(t):
        u = 1 - t
        return (u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1])

    def piece(t0, t1):
        # [t0, t1] 토막의 2차 곡선 제어점(드 카스텔조) — 같은 곡선 위를 그대로 따른다.
        p0, p1 = at(t0), at(t1)
        q = ((1 - t0) * ((1 - t1) * a[0] + t1 * c[0]) + t0 * ((1 - t1) * c[0] + t1 * b[0]),
             (1 - t0) * ((1 - t1) * a[1] + t1 * c[1]) + t0 * ((1 - t1) * c[1] + t1 * b[1]))
        return f"M {_pt(p0)} Q {_pt(q)} {_pt(p1)}"

    steps = 400
    inside = [x0 <= at(i / steps)[0] <= x1 and y0 <= at(i / steps)[1] <= y1 for i in range(steps + 1)]
    runs, start = [], None
    for i, hit in enumerate(inside):
        if not hit and start is None:
            start = i
        if (hit or i == steps) and start is not None:
            end = i if not hit else i - 1
            if end > start:
                runs.append(piece(start / steps, end / steps))
            start = None
    return (f'<path d="{" ".join(runs)}" fill="none" stroke="{INK}" stroke-width="{_n(MEASURE_SW)}" '
            f'stroke-dasharray="{MEASURE_DASH}"/>')


def _leader(text_svg, target, bend):
    from core.figure_scene import leader_curve

    box = _tb(text_svg)[0][:4]
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    stem, heads = leader_curve((cx, cy), target, bend, "end", (box[0] - 1.5, box[1] - 1.5, box[2] + 1.5, box[3] + 1.5),
                               what="leader", head_length=LEADER_HEAD[0], head_half=LEADER_HEAD[1])
    (sx, sy), (qx, qy), (ex, ey) = stem
    out = [f'<path d="M {_n(sx)} {_n(sy)} Q {_n(qx)} {_n(qy)} {_n(ex)} {_n(ey)}" fill="none" '
           f'stroke="{INK}" stroke-width="{_n(LEADER_SW)}"/>']
    for head in heads:
        out.append(f'<polygon points="{" ".join(f"{_n(x)},{_n(y)}" for x, y in head)}" fill="{INK}"/>')
    return "".join(out)


def _below_rims(x, y, text, rims):
    """값 글(가운데 x, y)이 밑면 앞 테를 끊으면 테 아래로 내린 y — 아니면 그대로.

    엔진 11차(2026-12-19, b0045 J20802-A30): 납작한 밑면은 반지름과 앞 테 사이가 글 높이보다 좁아
    값이 테 위에 앉아 테를 끊었다(바탕색 테로 끊어도 게이트는 닿음으로 잰다). 그때만 테 밖으로."""
    box = _tb(_label(x, y, text, size=MEASURE_FS))[0]
    x0, x1 = box[0] - 1.0, box[2] + 1.0
    half = 0.4 * MEASURE_FS
    for rim in rims:
        if not rim.r:
            continue
        lo, hi = max(x0, -rim.r), min(x1, rim.r)
        if lo >= hi:
            continue
        xs = [lo + (hi - lo) * i / 12 for i in range(13)]
        fronts = [rim.y + rim.r * rim.ratio * math.sqrt(max(0.0, 1 - (v / rim.r) ** 2)) for v in xs]
        if any(y - half - 1.5 <= f <= y + half + 1.5 for f in fronts):
            y = max(fronts) + half + 3.0
    return y


def _solid_marks(spec, anchors, rims=()):
    """`lines` · `measures` — 입체의 이름 붙은 점 사이 선과 원본 꼴 치수."""
    parts = []
    for i, line in enumerate(_tape_list(spec.get("lines", []), "lines", 0, 6)):
        _tape_object(line, f"lines[{i}]", {"from", "to"}, {"dashed"})
        a = _anchor_point(anchors, line["from"], f"lines[{i}].from")
        b = _anchor_point(anchors, line["to"], f"lines[{i}].to")
        parts.append(_seg(a, b, sw=1.05, dash=HIDDEN_DASH if _flag(line, "dashed") else None))
    labels = []
    for i, m in enumerate(_tape_list(spec.get("measures", []), "measures", 0, 6)):
        what = f"measures[{i}]"
        _tape_object(m, what, {"from", "to", "text", "side"}, {"bow", "label", "leaderAt", "bend", "gap"})
        a = _anchor_point(anchors, m["from"], f"{what}.from")
        b = _anchor_point(anchors, m["to"], f"{what}.to")
        if m["side"] not in _SIDES:
            raise ValueError(f"{what}.side is left, right, above or below.")
        if not _vessel_label(m["text"]):
            raise ValueError(f"{what}.text must be a one-line label.")
        length = math.hypot(b[0] - a[0], b[1] - a[1])
        bow = m.get("bow", max(5.0, min(16.0, 0.16 * length)))
        bow = _number(bow, f"{what}.bow", 2, 60)
        curve, middle, normal = _measure_curve(a, b, m["side"], bow)
        curve_at = len(parts)
        parts.append(curve)
        how = m.get("label", "on")
        gap = _flag(m, "gap")
        if gap and how != "on":
            raise ValueError(f"{what}.gap belongs to label on.")
        if how == "on":
            if {"leaderAt", "bend"} & set(m):
                raise ValueError(f"{what}: leaderAt and bend belong to label leader.")
            # 곡선 가운데에 앉히되, 글 상자가 잰 선(현)에 닿으면 그만큼 바깥으로 — 선을 글이 덮지 않는다.
            box = _tb(_label(0, 0, m["text"], size=MEASURE_FS))[0]
            reach = (box[2] - box[0]) / 2 * abs(normal[0]) + (box[3] - box[1]) / 2 * abs(normal[1]) + 2.0
            lift = max(0.0, reach - bow)
            x, y = middle[0] + normal[0] * lift, middle[1] + normal[1] * lift
            if rims:
                y = _below_rims(x, y, m["text"], rims)
            labels.append(_halo(_label(x, y, m["text"], size=MEASURE_FS)))
            if gap:
                parts[curve_at] = _gapped_curve(a, b, m["side"], bow, _tb(labels[-1])[0][:4])
        elif how == "leader":
            at = m.get("leaderAt")
            if (not isinstance(at, list) or len(at) != 2
                    or not all(_vessel_in_range(v, -200, 200) for v in at)):
                raise ValueError(f"{what}.leaderAt is [dx, dy] in px from the curve middle (−200…200).")
            bend = m.get("bend", 0.3)
            if isinstance(bend, bool) or not isinstance(bend, (int, float)) or not -1 <= bend <= 1:
                raise ValueError(f"{what}.bend is −1…1.")
            x, y = middle[0] + at[0], middle[1] + at[1]
            anchor = "start" if at[0] > 6 else "end" if at[0] < -6 else "middle"
            text = _text(x, y, m["text"], size=MEASURE_FS, weight="400", anchor=anchor)
            labels.append(text + _leader(text, middle, float(bend)))
        else:
            raise ValueError(f"{what}.label is on or leader.")
    return "".join(parts + labels)


@dataclass(frozen=True)
class Rim:
    r: float
    y: float
    ratio: float = ROUND_RATIO

    def point(self, angle):
        angle = math.radians(angle)
        return self.r * math.cos(angle), self.y + self.r * self.ratio * math.sin(angle)

    def arc(self, start, end):
        if not self.r:
            return ""
        return (f" A {_n(self.r)} {_n(self.r * self.ratio)} 0 {int(end - start > 180)} 1 "
                + _pt(self.point(end)))

    def disk(self):
        return "M " + _pt(self.point(0)) + self.arc(0, 180) + self.arc(180, 360) + " Z"

    def outline(self, *, full=False, width=SOLID_SW, tangent=0):
        if not self.r:
            return ""
        if full:
            return (f'<ellipse cx="0" cy="{_n(self.y)}" rx="{_n(self.r)}" ry="{_n(self.r * self.ratio)}" '
                    f'fill="none" stroke="{INK}" stroke-width="{_n(width)}"/>')
        return "".join(self.halves(width, tangent))

    def halves(self, width, tangent):
        if not self.r:
            return "", ""
        opposite = 180 - tangent
        near = "M " + _pt(self.point(tangent)) + self.arc(tangent, opposite)
        far = "M " + _pt(self.point(opposite)) + self.arc(opposite, 360 + tangent)
        return _path(far, width=0.85, dash=HIDDEN_DASH), _path(near, width=width)


HATCH_STROKE = 'fill="none" stroke="#999999" stroke-width="0.8" data-figure-tone="hatch"'
MARK_SW = 2.4          # 굵은 모선 · 자르는 선
CUT_DASH = "6 4"


def _hatch_ellipse(cx, cy, a, b, gap=7.0):
    """타원 안 빗금(오른쪽 위로 45°) — 잘라 낼 clipPath 를 못 쓰므로 선마다 타원과 만나는 두 점을 푼다."""
    if a <= 0 or b <= 0:
        return ""
    A = 1 / a**2 + 1 / b**2
    reach = math.sqrt(a * a + b * b)
    segs = []
    k = -reach + (reach % gap)
    while k < reach:
        # 선: y - cy = k - (x - cx)  →  x² / a² + (k - x)² / b² = 1  (x 는 cx 기준)
        B, C = -2 * k / b**2, k * k / b**2 - 1
        disc = B * B - 4 * A * C
        if disc > 0:
            r = math.sqrt(disc)
            x0, x1 = (-B - r) / (2 * A), (-B + r) / (2 * A)
            if x1 - x0 > 0.6:
                segs.append(f"M{_n(cx + x0)} {_n(cy + k - x0)} L{_n(cx + x1)} {_n(cy + k - x1)}")
        k += gap
    return f'<path d="{" ".join(segs)}" {HATCH_STROKE}/>' if segs else ""


def _arrow(a, b, *, sw=0.95, head=6.0, both=False):
    """a → b 곧은 화살표(both 면 양쪽)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    ln = math.hypot(dx, dy) or 1.0
    ux, uy = dx / ln, dy / ln

    def tip(p, sx, sy):
        bx, by = p[0] - sx * head, p[1] - sy * head
        w = head * 0.45
        return (f'<polygon points="{_n(p[0])},{_n(p[1])} {_n(bx - sy * w)},{_n(by + sx * w)} '
                f'{_n(bx + sy * w)},{_n(by - sx * w)}" fill="{INK}"/>')

    start = (a[0] + ux * head * 0.8, a[1] + uy * head * 0.8) if both else a
    end = (b[0] - ux * head * 0.8, b[1] - uy * head * 0.8)
    return _seg(start, end, sw=sw) + tip(b, ux, uy) + (tip(a, -ux, -uy) if both else "")


def _face_labels(spec, tips, reach):
    """tips: {이름: (면 위 점, 쪽, 글 높이)}. reach: 입체가 좌우로 차지하는 반폭."""
    labels = spec.get("faceLabels")
    if labels is None:
        return ""
    if not isinstance(labels, dict) or not labels or set(labels) - set(tips):
        raise ValueError(f"faceLabels takes {', '.join(tips)}.")
    parts = []
    for key, text in labels.items():
        if not _vessel_label(text):
            raise ValueError("faceLabels entries must be one-line labels.")
        tip, side, y = tips[key]
        sign = -1 if side == "left" else 1
        x = sign * (reach + 22)
        parts.append(_text(x + sign * 4, y, text, size=13, weight="400",
                           anchor="end" if sign < 0 else "start"))
        parts.append(_arrow((x, y), tip))
    return "".join(parts)


def _hatch_faces(spec, allowed):
    faces = spec.get("hatchFaces", [])
    return _choices(faces, allowed, "hatchFaces")


def _point_label(at, text, toward, gap=11.0):
    if isinstance(text, dict):
        # 엔진 11차(2026-12-19, b0045 J20601-A47 · J20801-A61): 이름 간격이 고정이라 이름이 점 · 모선 · 직각
        # 표지에 닿던 것 — 객체꼴 {label, offset:[dx, dy], dot} 로 이름 가운데 자리와 점 찍기를 고른다.
        _tape_object(text, "point label", {"label"}, {"offset", "dot"})
        if not _vessel_label(text["label"]):
            raise ValueError("Point labels must be one-line labels.")
        off = text.get("offset")
        if off is None:
            ln = math.hypot(*toward) or 1.0
            off = [toward[0] / ln * gap, toward[1] / ln * gap]
        elif (not isinstance(off, list) or len(off) != 2
                or not all(_vessel_in_range(v, -60, 60) for v in off) or math.hypot(*off) < 6):
            raise ValueError("point label offset is [dx, dy] in px (−60…60, at least 6 from the point).")
        dot = text.get("dot", True)
        if not isinstance(dot, bool):
            raise ValueError("point label dot is true or false.")
        return (_dot(*at) if dot else "") + _label(at[0] + off[0], at[1] + off[1], text["label"])
    if not _vessel_label(text):
        raise ValueError("Point labels must be one-line labels.")
    ln = math.hypot(*toward) or 1.0
    return _dot(*at) + _label(at[0] + toward[0] / ln * gap, at[1] + toward[1] / ln * gap + 4.5, text)


def _tangent(lower, upper):
    slope = lower.ratio * (upper.r - lower.r) / (lower.y - upper.y)
    if abs(slope) >= 1:
        raise ValueError("The height is too short to separate the rounded solid's rims in this view.")
    return math.degrees(math.asin(slope))


def _side(left, right, tangent):
    opposite = 180 - tangent
    return ("M " + _pt(left.point(tangent)) + left.arc(tangent, opposite)
            + " L " + _pt(right.point(opposite)) + right.arc(opposite, 360 + tangent) + " Z")


def _shell(lower, upper, *, fill="none", topFill="none", width=SOLID_SW, hidden_top=False, inside="", under_edges=""):
    tangent = _tangent(lower, upper)
    parts = []
    if fill != "none":
        parts.append(_path(_side(lower, upper, tangent), width=0, fill=fill))
    if topFill != "none" and upper.r:
        parts.append(_path(upper.disk(), width=0, fill=topFill))
    back, front = lower.halves(width, tangent)
    parts.extend((under_edges, back, inside, front))
    for angle in (tangent, 180 - tangent):
        parts.append(_seg(lower.point(angle), upper.point(angle), sw=width))
    parts.append(upper.outline(full=not hidden_top, width=width))
    return "".join(parts)


def _radius_mark(rim, value, *, center=False, dashed=False, label=True, above=True, near=False):
    a, b = (0, rim.y), (rim.r, rim.y)
    parts = [_seg(a, b, sw=1.05 if near else 0.9, dash=HIDDEN_DASH if dashed else None)]
    if center:
        parts.append(_dot(*a))
    if label and near:
        # Use the same halo and text clearance as a measured edge, without a second line.
        fs = max(7.5, min(11, rim.r / 3.05))
        parts.append(dim_label(*a, *b, -8 if above else 8, f"{_n(value)} cm", fs=fs, t=0.47))
    elif label:
        offset = max(10, rim.r * rim.ratio + 8) if rim.ratio < 0.5 else 10
        parts.append(_label(rim.r / 2, rim.y + (-offset if above else offset), f"{_n(value)} cm", size=12))
    return "".join(parts)


def _near_radius(spec):
    value = spec.get("radiusLabel", "outside")
    if value not in ("outside", "near"):
        raise ValueError("radiusLabel must be outside or near.")
    return value == "near"


def _axis(top, floor=0):
    return (_seg((0, top - 12), (0, floor + 11), sw=0.85, dash=AXIS_DASH)
            + _label(0, top - 22, "$l$"))


def _sections(spec, u, h, radius_at, *, sphere=False, ratio=ROUND_RATIO):
    parts = []
    for i, section in enumerate(_tape_list(spec.get("sections", []), "sections", 0, 4)):
        _tape_object(section, f"sections[{i}]", {"at"}, {"radius", "fill", "full"})
        at = _number(section["at"], "section.at", 0, h)
        r = radius_at(at)
        if r <= 1e-5:
            raise ValueError("A section must have positive radius.")
        if "radius" in section and not math.isclose(r, _number(section["radius"], "section.radius"), abs_tol=1e-7):
            raise ValueError("section.radius must match the solid at its given height.")
        y = (-(h / 2) - (at - h / 2) * math.sqrt(1 - ratio**2)) if sphere else -at
        rim = Rim(r * u, y * u, ratio)
        parts.append(_path(rim.disk(), width=0, fill=section.get("fill", "none")))
        parts.append(rim.outline(full=_flag(section, "full"), width=1.05))
    return "".join(parts)


def _axial_section(lower, upper, fill, angle, *, behind_shell=False):
    l0, r0 = lower.point(angle + 180), lower.point(angle)
    l1, r1 = upper.point(angle + 180), upper.point(angle)
    shade = _polygon([l0, r0, r1, l1], fill=fill, width=0)
    rear_edge, front_edge = [l1, l0, r0], [r0, r1, l1]
    if behind_shell:
        tangent = _tangent(lower, upper)
        for ray, edge in ((angle + 180, rear_edge), (angle, front_edge)):
            if any(abs(math.remainder(ray - side, 360)) < 1e-8 for side in (tangent, 180 - tangent)):
                del edge[0]  # The shell already draws this side of the plane.
    rear = _path("M " + " L ".join(map(_pt, rear_edge)), width=0.95, dash=HIDDEN_DASH)
    front = _path("M " + " L ".join(map(_pt, front_edge)), width=1.15)
    return (shade, rear + front) if behind_shell else ("", shade + rear + front)


def _parallel_cut_dimensions(upper, tip, items, dims, tangent):
    parts = []
    heights = [(end, value) for key, end, value, _ in items if key in dims and key.endswith("Height")]
    if heights:
        far = max(end.r for end, _ in heights)
        parts.append(_seg((-far - 8, tip[1]), tip, sw=0.65, dash="2 3"))
    for end, value in heights:
        lane = -end.r - 8
        parts.append(_seg((lane, end.y), (-end.r, end.y), sw=0.65, dash="2 3"))
        parts.append(_dimension((lane, tip[1]), (lane, end.y), value, (-1, 0), 8))
    for key, end, value, _ in items:
        if key in dims and key.endswith("Slant"):
            # Translate both chord endpoints by the same horizontal amount. This
            # keeps the measured bracket parallel to the generatrix it identifies.
            shift = 12 if end is upper else 29
            x, y = end.point(tangent)
            parts.append(_seg(tip, (shift, tip[1]), sw=0.65, dash="1 2"))
            parts.append(_seg((x, y), (x + shift, y), sw=0.65, dash="1 2"))
            parts.append(_dimension((shift, tip[1]), (x + shift, y), value, (1, -0.2), 7,
                                    t=0.72 if end is upper else 0.65))
    return "".join(parts)


def _round(spec, u):
    kind = spec["kind"]
    common = {"kind", "r", "h"}
    _tape_object(spec, kind, common, {"topRadius", "removed", "center", "axis", "generator", "sections",
                 "axialFill", "axialAngle", "dimensions", "fill", "topFill", "thin", "rightAngle",
                 "radiusLabel", "cutDimensions",
                 # 엔진 5차(2026-12-09, 초6 2-6): 빗금 면 · 면 이름표 · 높이 화살표 · 통 · 원뿔 선 긋기 · 점 이름
                 "hatchFaces", "faceLabels", "heightArrows", "bulge", "rulings", "surface", "points",
                 "generators", "radiusTo", "rimRatio", *MARK_KEYS})
    polar = kind == "cone"
    r, h = (_number(spec[key], key) for key in ("r", "h"))
    # 위가 넓은 뿔대(컵) — topRadius 가 밑면보다 크면 위로 벌어진다(잘라 낸 원뿔과 함께 쓰지 않는다).
    r2 = _number(spec.get("topRadius", 0), "topRadius", 0, 2 * r) if polar else r
    if (polar and (math.isclose(r2, r) or (r2 > r and _flag(spec, "removed")))) or (not polar and "topRadius" in spec):
        raise ValueError("A cone's topRadius must differ from its base radius (larger only without removed).")
    if polar and ({"bulge", "heightArrows"} & set(spec)):
        raise ValueError("bulge and heightArrows are cylinder options.")
    if not polar and ({"rulings", "surface", "points", "generators", "radiusTo"} & set(spec)):
        raise ValueError("rulings, surface, points, generators and radiusTo are cone options.")
    ratio = _rim_ratio(spec)
    if "bulge" in spec:
        return _barrel(spec, u, r, h)
    if polar and "surface" in spec and not _flag(spec, "surface"):
        return _cone_lines(spec, u, r, h)
    if "rulings" in spec or "surface" in spec:
        raise ValueError("rulings needs surface:false (lines only).")
    removed = _flag(spec, "removed")
    if removed and not (polar and r2):
        raise ValueError("removed requires a nonzero topRadius on a cone.")
    cut_style = spec.get("cutDimensions", "curved")
    if cut_style not in ("curved", "parallel") or ("cutDimensions" in spec and not removed):
        raise ValueError("cutDimensions is curved or parallel and requires a removed cone.")
    allowed = ["radius", "height"] + (["slant"] if polar and not r2 else []) + ([] if polar else ["diameter"])
    if removed:
        allowed += ["topRadius", "fullHeight", "cutHeight", "fullSlant", "cutSlant"]
    dims = _choices(spec.get("dimensions", []), allowed, "dimensions")
    lower, upper = Rim(r * u, 0, ratio), Rim(r2 * u, -h * u, ratio)
    section_shade, section_outline = "", ""
    if "axialAngle" in spec and "axialFill" not in spec:
        raise ValueError("axialAngle requires axialFill.")
    if "axialFill" in spec:
        angle = _number(spec.get("axialAngle", 25), "axialAngle", 0, 75)
        section_shade, section_outline = _axial_section(lower, upper, spec["axialFill"], angle,
                                                        behind_shell="axialAngle" in spec)
    hatch = _hatch_faces(spec, ["top", "bottom"] if not polar else ["bottom"])
    hatch_d = ""
    if "bottom" in hatch:
        hatch_d += _hatch_ellipse(0, 0, lower.r, lower.r * lower.ratio)
    if "top" in hatch:
        hatch_d += _hatch_ellipse(0, upper.y, upper.r, upper.r * upper.ratio)
    parts = [hatch_d + _shell(lower, upper, fill=spec.get("fill", "none"), topFill=spec.get("topFill", "none"),
                    width=0.95 if _flag(spec, "thin") else SOLID_SW, hidden_top=removed, under_edges=section_shade)]
    parts.append(_sections(spec, u, h, lambda at: r + (r2 - r) * at / h, ratio=ratio))
    parts.append(section_outline)
    top = upper.y
    if removed:
        full = h * r / (r - r2)
        top = -u * full
        tip = (0, top)
        tangent = _tangent(upper, Rim(0, top, ratio))
        for t in (tangent, 180 - tangent):
            parts.append(_path("M " + _pt(tip) + " L " + _pt(upper.point(t)), width=0.9, ghost=True))
        measures = [("fullHeight", lower, full, 33), ("cutHeight", upper, full - h, 13),
                                        ("fullSlant", lower, math.hypot(full, r), 27),
                                        ("cutSlant", upper, math.hypot(full - h, r2), 12)]
        if cut_style == "parallel":
            parts.append(_parallel_cut_dimensions(upper, tip, measures, dims, tangent))
        for key, end, value, offset in measures if cut_style == "curved" else ():
            if key not in dims:
                continue
            if key.endswith("Height"):
                x = -end.r - 4
                a, b = (x, top), (x, end.y)
                direction = (-1, 0)
            else:
                a, b = tip, end.point(tangent)
                direction = (1, -0.2)
            parts.append(_dimension(a, b, value, direction, offset))
    if _flag(spec, "axis"):
        parts.append(_axis(top))
    generator = spec.get("generator", False)
    if isinstance(generator, dict):
        # {dash?, angle?, cutRims?} — 펼치기 전 «자르는 선»(초6 2-6-2): 굵은 점선 모선과 테두리를 따라 자르는 가는 점선.
        _tape_object(generator, "generator", set(), {"dash", "angle", "cutRims"})
        g_angle = _number(generator.get("angle", 65), "generator.angle", 20, 160)
        parts.append(_seg(lower.point(g_angle), upper.point(g_angle), sw=MARK_SW if _flag(generator, "dash") else 2.9,
                          dash=CUT_DASH if _flag(generator, "dash") else None))
        if _flag(generator, "cutRims"):
            tangent = _tangent(lower, upper)
            for rim, keep, lo, hi in ((upper, 118, 0, 360), (lower, 62, tangent, 180 - tangent)):
                guide = Rim(rim.r + 3.5, rim.y, (rim.r * rim.ratio + 3.5) / (rim.r + 3.5))
                # 붙어 남는 짧은 자리(펼친 그림에서 원이 변에 닿는 곳) 둘레 14° 만 비운다.
                for a, b in ((lo, keep - 14), (keep + 14, hi)):
                    if b - a > 2:
                        parts.append(_path("M " + _pt(guide.point(a)) + guide.arc(a, b), width=0.8, dash="1.5 2"))
    elif _flag(spec, "generator"):
        parts.append(_seg(lower.point(65), upper.point(65), sw=2.9))
    if "height" in dims:
        if polar:
            parts.append(_seg((0, upper.y), (0, 0), sw=0.85, dash=HIDDEN_DASH))
            parts.append(_label(-14, upper.y * 0.39, f"{_n(h)} cm", size=12))
        else:
            parts.append(_dimension((r * u, upper.y), (r * u, lower.y), h, (1, 0)))
    if removed:
        parts.append(_seg((0, top), (0, 0), sw=0.85, dash=HIDDEN_DASH))
    if "slant" in dims:
        tangent = _tangent(lower, upper)
        parts.append(_dimension((0, upper.y), lower.point(tangent), math.hypot(r, h), (1, -0.2)))
    if "radius" in dims:
        near_radius = _near_radius(spec)
        parts.append(_radius_mark(lower if polar else upper, r, center=_flag(spec, "center"),
                                  dashed=polar, above=near_radius or not polar, near=near_radius))
    elif _flag(spec, "center"):
        parts.append(_dot(0, lower.y if polar else upper.y))
    if "topRadius" in dims:
        parts.append(_radius_mark(upper, r2, dashed=True, above=False, near=_near_radius(spec)))
    if "diameter" in dims:
        parts.append(_seg((-upper.r, upper.y), (upper.r, upper.y), sw=0.9) + _dot(0, upper.y))
        parts.append(_label(0, upper.y - max(10, upper.r * upper.ratio + 8), f"{_n(2 * r)} cm", size=12))
    if polar:
        parts.append(_cone_marks(spec, lower, top))
    if _flag(spec, "rightAngle") and "radiusTo" not in spec:
        parts.append(_right_mark((0, 0), (0, top), (lower.r, 0), size=5))
    parts.append(_height_arrows(spec, lower, upper))
    reach = max(lower.r, upper.r)
    mid = (upper.y + lower.y) / 2
    tips = {"top": ((-upper.r * 0.3, upper.y), "left", upper.y - 14),
            "bottom": ((-lower.r * 0.3, lower.y + lower.r * lower.ratio * 0.4), "left", lower.y + lower.r * lower.ratio + 14),
            "side": ((reach * 0.42 if not polar else lower.r * 0.3, mid + (lower.r * lower.ratio * 0.6 if not polar else lower.r * lower.ratio * 0.2)), "right", mid)}
    if polar:
        tips = {"bottom": tips["bottom"], "side": ((lower.r * 0.32, mid * 0.75 + lower.r * lower.ratio * 0.3), "right", mid * 0.75),
                "apex": ((2, top + 2), "right", top - 2)}
    parts.append(_face_labels(spec, tips, reach))
    if any(key in spec for key in MARK_KEYS):
        if polar:
            anchors = {"apex": (0, top), "center": (0, 0), "rim": lower.point}
        else:
            anchors = {"topCenter": (0, upper.y), "bottomCenter": (0, 0), "top": upper.point, "bottom": lower.point}
        parts.append(_solid_marks(spec, anchors, (lower,) if polar else ()))
    return "".join(parts)


def _height_arrows(spec, lower, upper):
    """원기둥 옆 바깥에 두 밑면 사이 양쪽 화살표(수 대신 기호) · 바닥선 · 직각 · 위 밑면 끝에서 보조 점선(초6 2-6-1)."""
    arrows = spec.get("heightArrows")
    if arrows is None:
        return ""
    arrows = _tape_list(arrows, "heightArrows", 1, 2)
    sides = []
    for i, item in enumerate(arrows):
        _tape_object(item, f"heightArrows[{i}]", {"side"}, {"label"})
        if item["side"] not in ("left", "right") or item["side"] in sides:
            raise ValueError("heightArrows sides must be distinct left/right.")
        sides.append(item["side"])
    R, top = lower.r, upper.y
    parts = [_seg((-R - 34, 0), (R + 34, 0), sw=1.0)]
    for item in arrows:
        sign = -1 if item["side"] == "left" else 1
        x = sign * (R + 13)
        parts.append(_seg((sign * R, top), (sign * (R + 22), top), sw=0.8, dash="3 2.5"))
        parts.append(_arrow((x, top), (x, 0), both=True))
        parts.append(_right_mark((x, 0), (x, top), (x + sign * 10, 0), size=5))
        if "label" in item:
            if not _vessel_label(item["label"]):
                raise ValueError("heightArrows label must be a one-line label.")
            parts.append(_text(x + sign * 7, top / 2 + 4.5, item["label"], size=13, weight="400",
                               anchor="end" if sign < 0 else "start"))
    return "".join(parts)


def _barrel(spec, u, r, h):
    """옆이 부푼 통(초6 2-6-1 «다») — 위아래 원이 같고 옆 윤곽이 매끄럽게 bulge 배까지 부푼다."""
    for key in spec:
        if key not in {"kind", "r", "h", "bulge", "thin"}:
            raise ValueError(f"bulge does not combine with {key}.")
    k = _number(spec["bulge"], "bulge", 1.05, 1.6)
    R, H = r * u, h * u
    lower, upper = Rim(R, 0), Rim(R, -H)
    width = 0.95 if _flag(spec, "thin") else SOLID_SW
    cx = (2 * k - 1) * R
    back, front = lower.halves(width, 0)
    sides = "".join(_path(f"M {_pt((sg * R, 0))} Q {_pt((sg * cx, -H / 2))} {_pt((sg * R, -H))}", width=width)
                    for sg in (-1, 1))
    return back + front + sides + upper.outline(full=True, width=width)


def _cone_points(spec):
    pts = spec.get("points", {})
    if not isinstance(pts, dict) or set(pts) - {"apex", "center", "rim"}:
        raise ValueError("points takes apex, center and rim.")
    return pts


def _cone_marks(spec, lower, top):
    """원뿔의 점 이름 · 고른 모선 · 점선 반지름(초6 2-6-3). 각도는 밑면 둘레의 Rim 각(0 오른쪽 · 90 앞)."""
    parts = []
    pts = _cone_points(spec)
    gens = _tape_list(spec.get("generators", []), "generators", 0, 4)
    for g in gens:
        a = _number(g, "generators[]", 0, 360)
        parts.append(_seg((0, top), lower.point(a), sw=MARK_SW))
    if "radiusTo" in spec:
        a = _number(spec["radiusTo"], "radiusTo", 0, 360)
        rim = lower.point(a)
        parts.append(_seg((0, 0), rim, sw=0.9, dash=HIDDEN_DASH))
        if _flag(spec, "rightAngle"):
            parts.append(_right_mark((0, 0), (0, top), rim, size=6))
    if "center" in pts or "radiusTo" in spec:
        parts.append(_seg((0, top), (0, 0), sw=0.9, dash=HIDDEN_DASH))
    if "apex" in pts:
        parts.append(_point_label((0, top), pts["apex"], (0, -1), 9))
    elif spec.get("faceLabels", {}).get("apex") if isinstance(spec.get("faceLabels"), dict) else False:
        parts.append(_dot(0, top))
    if "center" in pts:
        parts.append(_point_label((0, 0), pts["center"], (1, -0.55), 11))
    for i, item in enumerate(_tape_list(pts.get("rim", []), "points.rim", 0, 4)):
        _tape_object(item, f"points.rim[{i}]", {"angle", "label"}, set())
        a = _number(item["angle"], "points.rim.angle", 0, 360)
        x, y = lower.point(a)
        parts.append(_point_label((x, y), item["label"], (math.cos(math.radians(a)), 0.9 * math.sin(math.radians(a)) + 0.25), 9))
    return "".join(parts)


def _cone_lines(spec, u, r, h):
    """옆면 없이 꼭짓점에서 밑면 둘레 점으로 가는 선만(원뿔 만들기 — 초6 2-6-3). 앞 선 실선 · 뒤 선 점선."""
    for key in spec:
        if key not in {"kind", "r", "h", "surface", "rulings", "center"}:
            raise ValueError(f"surface:false does not combine with {key}.")
    n = int(_number(spec.get("rulings", 12), "rulings", 4, 24))
    R, H = r * u, h * u
    lower, apex = Rim(R, 0), (0, -H)
    tangent = _tangent(lower, Rim(0, -H))
    parts = list(lower.halves(1.05, 0))
    for i in range(n):
        a = 360 * (i + 0.5) / n     # 반 칸 돌려 앞 한가운데 선이 점선 축과 겹치지 않게
        front = tangent < a < 180 - tangent
        parts.append(_seg(apex, lower.point(a), sw=0.85, dash=None if front else HIDDEN_DASH))
    parts.append(_seg(apex, (0, 0), sw=0.85, dash=HIDDEN_DASH) + _dot(*apex) + _dot(0, 0))
    return "".join(parts)


def _ball(spec, u):
    kind = spec["kind"]
    _tape_object(spec, kind, {"kind", "r"}, {"hemisphere", "fill", "topFill", "sections", "dimensions",
                 "center", "centerLabel", "axis", "radiusLabel",
                 # 엔진 5차(2026-12-09, 초6 2-6-4): 겉면 · 자른 면 둘레 점과 중심에서 긋는 선 · 자른 면 빗금
                 "rimPoints", "radii", "hatchFaces", "centerLabelSide", "rimRatio", *MARK_KEYS})
    r = _number(spec["r"], "r")
    half = _flag(spec, "hemisphere")
    h, R = (r if half else 2 * r), r * u
    ratio = _rim_ratio(spec)
    rim = Rim(R, -R, ratio)
    fill = spec.get("fill", "none")
    parts = []
    if half:
        bowl = "M " + _pt((-R, -R)) + f" A {_n(R)} {_n(R)} 0 0 0 " + _pt((R, -R))
        # 칠은 닫은 경로, 윤곽은 열린 경로 — 닫는 Z 가 자른 면을 가로지르는 지름 선을 긋고 있었다(2026-12-09).
        if fill != "none":
            parts.append(_path(bowl + " Z", width=0, fill=fill))
        parts.append(_path(bowl))
        if "top" in _hatch_faces(spec, ["top"]):
            parts.append(_path(rim.disk(), fill=spec.get("topFill", "none")) + _hatch_ellipse(0, -R, R, R * rim.ratio))
        else:
            parts.append(_path(rim.disk(), fill=spec.get("topFill", "none")))
        if spec.get("sections"):
            raise ValueError("A hemisphere shows its exposed cut face directly.")
    else:
        if fill != "none":
            parts.append(_path(Rim(R, -R, 1).disk(), width=0, fill=fill))
        parts.append(_circle(0, -R, R))
        parts.append(_sections(spec, u, h, lambda at: math.sqrt(max(0, r * r - (at - r)**2)), sphere=True,
                               ratio=ratio))
    if _flag(spec, "axis"):
        parts.append(_axis(-h * u))
    center = _flag(spec, "center")
    if "radius" in _choices(spec.get("dimensions", []), ["radius"], "dimensions"):
        parts.append(_radius_mark(rim, r, center=center, near=_near_radius(spec)))
    elif center:
        parts.append(_dot(0, -R))
    if "centerLabel" in spec:
        if not center or not _vessel_label(spec["centerLabel"]):
            raise ValueError("centerLabel requires a center point and a one-line label.")
        hatched = half and "top" in _hatch_faces(spec, ["top"])
        # 빗금 자른 면: 중심점 바로 왼쪽 아래 — 테두리에서 떨어진 빗금 안(리드 2026-12-09).
        at = (-11, -R + min(5.0, R * rim.ratio * 0.35)) if hatched else (-13, -R - 6 if half else -R + 1)
        label = _label(*at, spec["centerLabel"])
        side = spec.get("centerLabelSide", "left")
        if side not in ("left", "right") or ("centerLabelSide" in spec and (half or hatched)):
            raise ValueError("centerLabelSide is left or right (whole spheres only).")
        if side == "right":
            # 엔진 10차(2026-12-19, J20706-A46): 점 오른쪽 — 적도 앞 호에서 떨어진 자리(원본 꼴).
            # 세로는 적도 앞뒤 호 사이 한가운데(중심 줄) · 작은 구에서 호에 닿을 만큼 좁으면 구 바탕색 테가 끊는다.
            y, lifted = -R + 1, False
            # 엔진 11차(2026-12-19, b0045 J20706-A46): 적도 타원(세로 R·0.15)은 13px 이름보다 낮아
            # 이름이 앞 호에 닿았다(테로 끊어도 게이트는 닿음). 사이에 안 들면 뒤 호 위로 올린다.
            equator = [sec for sec in spec.get("sections", []) if isinstance(sec, dict)
                       and math.isclose(float(sec.get("at", -1)), r, abs_tol=1e-9)]
            halo = True
            if equator:
                # 엔진 13차(2026-12-19, A46 재검수): 글자 **잉크** 높이(조판 치수 — 없으면 대문자 어림)와
                # 이름이 차지하는 가로 끝에서의 적도 앞뒤 호 사이를 견준다. 들면 잉크 가운데를 중심 줄에 —
                # 원본처럼 점 바로 옆 · 테 없이(틈이 있으니 끊을 선이 없다 — 게이트는 테를 글로 잰다). 안 들면 11차대로 올린다.
                text = spec["centerLabel"]
                box = _tb(_text(5, 0, text, size=13, weight="400", anchor="start"))[0]
                ascent, descent = (_METRICS[text][1], _METRICS[text][2]) if _METRICS and text in _METRICS else (0.72, 0.03)
                half_ink = (ascent + descent) / 2 * 13
                far = min(box[2], R - 0.5)
                ry = R * ratio * math.sqrt(max(0.0, 1 - (far / R) ** 2))
                room = ry - 0.6 - half_ink          # 호 선 굵기 반 · 잉크 반 높이를 뺀 틈
                if box[2] < R - 2 and room >= 1.5:
                    # MathJax 가운데 기준선: 기준선 = y + 0.333em · 잉크 = 기준선 − ascent … + descent.
                    y = -R - 0.333 * 13 + (ascent - descent) / 2 * 13
                    halo = False   # 잉크가 호에서 1.5px 넘게 떨어진다 — 테가 할 일이 없다
                else:
                    y, lifted = -R - R * ratio * math.sqrt(max(0.0, 1 - (5 / R) ** 2)) - 2.5 - 0.42 * 13, True
            label = _text(5, y, spec["centerLabel"], size=13, weight="400", anchor="start")
            if not lifted and halo:
                # 올린 이름은 선과 떨어져 테가 필요 없다 — 회색 구 위 테는 게이트가 «다른 잉크»로 잰다.
                paper = PAINTS.get(spec.get("fill", "none"), "#ffffff")
                label = label.replace("<text ", f'<text paint-order="stroke" stroke="{paper}" stroke-width="3" '
                                      'stroke-linejoin="round" ', 1)
        if hatched:
            # 빗금 위에 앉는 글 — 종이색 테로 빗금을 끊는다(자리는 그대로, 리드 2026-12-09).
            label = label.replace("<text ", '<text paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" ', 1)
        parts.append(label)
    if "hatchFaces" in spec and not half:
        raise ValueError("A whole sphere has no flat face to hatch.")
    points = _tape_list(spec.get("rimPoints", []), "rimPoints", 0, 4)
    style = spec.get("radii")
    if style not in (None, "dashed", "solid") or (style and not points) or (points and not center):
        raise ValueError("rimPoints need center:true; radii is dashed or solid.")
    for i, item in enumerate(points):
        _tape_object(item, f"rimPoints[{i}]", {"angle", "label"}, set())
        a = math.radians(_number(item["angle"], "rimPoints.angle", 0, 360))
        # 구: 바깥 윤곽 원 위(0° 오른쪽 · 90° 위) — 반구: 자른 면 둘레(Rim 각 — 0° 오른쪽 · 90° 앞).
        at = (R * math.cos(a), -R + (R * rim.ratio * math.sin(a) if half else -R * math.sin(a)))
        out = (math.cos(a), (math.sin(a) if half else -math.sin(a)))
        if style:
            parts.append(_seg((0, -R), at, sw=1.05 if style == "solid" else 0.9,
                              dash=HIDDEN_DASH if style == "dashed" else None))
        parts.append(_point_label(at, item["label"], out, 11))
    if any(key in spec for key in MARK_KEYS):
        def outline(angle):
            a = math.radians(angle)
            return R * math.cos(a), -R - R * math.sin(a)
        anchors = {"center": (0, -R), "equator": rim.point}
        if not half:
            anchors["outline"] = outline
        parts.append(_solid_marks(spec, anchors))
    return "".join(parts)


def _rectangular(spec, u):
    from core.figure_solid import View

    _tape_object(spec, "cuboid", {"kind", "w", "d", "h"}, {"topScale", "removed"})
    w, d, h = (_number(spec[key], key) for key in ("w", "d", "h"))
    taper = _number(spec.get("topScale", 1), "topScale", 0, 1)

    def corners(z, scale):
        return [(scale * x * w / 2, scale * y * d / 2, z) for x, y in
                [(-1, -1), (1, -1), (1, 1), (-1, 1)]]

    def edges(lower, upper, *, ghost=False):
        verts = lower + upper
        if len(upper) == 1:
            faces = [[0, 1, 2, 3]] + [[i, (i + 1) % 4, 4] for i in range(4)]
        else:
            faces = [[0, 1, 2, 3], [4, 5, 6, 7]] + [[i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4] for i in range(4)]
        possible = {tuple(sorted((a, b))) for face in faces for a, b in zip(face, face[1:] + face[:1])}
        hidden = set(_hidden_edges(view, verts, faces))
        parts = []
        for a, b in sorted(possible):
            if ghost:
                if (a, b) not in hidden and b == 4:
                    parts.append(_path(f"M {_pt(view(verts[a]))} L {_pt(view(verts[b]))}", width=0.9, ghost=True))
            else:
                dash = HIDDEN_DASH if (a, b) in hidden else None
                parts.append(_seg(view(verts[a]), view(verts[b]), sw=0.9 if dash else SOLID_SW, dash=dash))
        return "".join(parts)

    view = View(0.5, 45, u, (0, 0))
    top = corners(h, taper) if taper else [(0, 0, h)]
    parts = [edges(corners(0, 1), top)]
    if _flag(spec, "removed"):
        if not 0 < taper < 1:
            raise ValueError("removed requires a topScale strictly between 0 and 1.")
        parts.append(edges(top, [(0, 0, h / (1 - taper))], ghost=True))
    return "".join(parts)


def _net(spec, u):
    kind = spec["kind"]
    cone = kind == "netCone"
    key = "l" if cone else "h"
    optional = {"fill", "topFill", "dimensions", "center", "radii"}
    optional |= {"arcEmphasis", "labels"} if cone else {"layout", "pi", "cutEdges", "edgeLabels"}
    _tape_object(spec, kind, {"kind", "r", key}, optional)
    r, span = _number(spec["r"], "r"), _number(spec[key], key)
    R, height = r * u, span * u
    center = _flag(spec, "center")
    radii = _flag(spec, "radii")
    labels = _choices(spec.get("dimensions", spec.get("labels", [])),
                      ["radius", "slant", "angle"] if cone else ["radius", "height"], "dimensions")
    fill, cap = spec.get("fill", "none"), spec.get("topFill", "none")
    parts = []
    if cone:
        deg = _net_cone_angle(r, span)
        a, b = 90 - deg / 2, 90 + deg / 2
        apex_y = -(height + 2 * R)
        ax, ay = _nc_polar(a, height)
        start = (ax, ay + apex_y)
        d = f"M {_pt(start)} {_nc_arc_d(0, apex_y, height, a, b)}"
        parts.append(_path(f"M 0 {_n(apex_y)} L {_pt(start)} {_nc_arc_d(0, apex_y, height, a, b)} Z", fill=fill))
        if _flag(spec, "arcEmphasis"):
            parts.append(_path(d, width=3))
        if "slant" in labels:
            parts.append(_dimension((0, apex_y), start, span, (1, -0.2), 12))
        if "angle" in labels:
            x, y = _nc_polar(a, 14)
            parts.append(_path(f"M {_pt((x, y + apex_y))} {_nc_arc_d(0, apex_y, 14, a, b)}", width=0.9))
            parts.append(_label(0, apex_y + 24, f"{deg:.0f}°"))
        centers = [(0, -R)]
    else:
        pi = _number(spec.get("pi", math.pi), "pi", 3, 3.15)
        w = 2 * R * pi
        left, bottom = -w / 2, -2 * R
        top = bottom - height
        cut = spec.get("cutEdges")
        if cut not in (None, "dashed"):
            raise ValueError("cutEdges must be dashed.")
        rect = [(left, top), (-left, top), (-left, bottom), (left, bottom)]
        if cut:
            # 왼쪽 · 오른쪽 변은 겨냥도의 자르는 선과 같은 굵은 점선(초6 2-6-2).
            parts.append(_polygon(rect, fill=fill, width=0))
            parts.append(_path(f"M {_pt(rect[0])} L {_pt(rect[1])} M {_pt(rect[3])} L {_pt(rect[2])}"))
            for x in (left, -left):
                parts.append(_seg((x, top), (x, bottom), sw=MARK_SW, dash=CUT_DASH))
        else:
            parts.append(_polygon(rect, fill=fill))
        marks = spec.get("edgeLabels", {})
        if not isinstance(marks, dict) or set(marks) - {"top", "left"} or not all(map(_vessel_label, marks.values())):
            raise ValueError("edgeLabels takes top and left one-line labels.")
        if "top" in marks:   # 위 변에는 원이 붙어 있어 치수선은 변 안쪽(아래)에 둔다.
            parts.append(_length_mark(left, top, -left, top, marks["top"],
                                      off=_off_towards((left, top), (-left, top), (0, 1), 11), fs=13))
        if "left" in marks:
            parts.append(_length_mark(left, top, left, bottom, marks["left"],
                                      off=_off_towards((left, top), (left, bottom), (-1, 0), 12), fs=13))
        centers = [(left + cx, top + cy) for cx, cy in
                   _net_cylinder_circles(w, height, R, str(spec.get("layout", "opp")))]
        if "height" in labels:
            parts.append(_dimension((-left, top), (-left, bottom), span, (1, 0)))
    for i, (cx, cy) in enumerate(centers):
        rim = Rim(R, cy, 1)
        circle = _path(rim.disk(), fill=cap)
        radius_label = i == 0 and "radius" in labels
        if radii or radius_label:
            circle += _radius_mark(rim, r, center=center, label=radius_label)
        elif center:
            circle += _dot(0, cy)
        parts.append(_shift_body(circle, cx, 0) if cx else circle)
    return "".join(parts)


def _revolution(spec, u):
    _tape_object(spec, "revolvePlan", {"kind", "pieces"}, {"generator", "arrowPosition"})
    position = spec.get("arrowPosition", "side")
    if position not in ("side", "above"):
        raise ValueError("arrowPosition must be side or above.")
    piece, = _tape_list(spec["pieces"], "pieces", 1, 1)
    if not isinstance(piece, dict):
        raise ValueError("A revolution pair requires a single profile object.")
    shape = piece.get("shape")
    if shape == "semicircle":
        _tape_object(piece, "piece", {"shape", "r"}, set())
        r = _number(piece["r"], "r")
        height = 2 * r
        outline = _rev_arc(0, r, r, -90, 90)
        body = _ball({"kind": "sphere", "r": r, "axis": True}, u)
    else:
        if shape not in ("rect", "rightTri", "rightTrap"):
            raise ValueError("A revolution pair requires rect, rightTri, semicircle or rightTrap.")
        _tape_object(piece, "piece", {"shape", "w", "h"} | ({"w2"} if shape == "rightTrap" else set()), set())
        r, height = _number(piece["w"], "w"), _number(piece["h"], "h")
        top = r if shape == "rect" else _number(piece["w2"], "w2", 0.4, r) if shape == "rightTrap" else 0
        outline = [(0, 0), (r, 0), (top, height), (0, height)]
        options = {"kind": "cylinder" if shape == "rect" else "cone", "r": r, "h": height,
                   "axis": True, "generator": _flag(spec, "generator")}
        if shape == "rightTrap":
            options["topRadius"] = top
        body = _round(options, u)
    floor = -height * u - 45
    points = [(x * u, floor - y * u) for x, y in outline]
    plan = _polygon(points)
    if shape != "semicircle":
        plan += _right_mark((0, floor), (0, floor - height * u), (r * u, floor), size=5)
    plan += _shift_body(_axis(-height * u), 0, floor)
    arrow_y = floor - height * u + (-8 if position == "above" else 8)
    plan += _path(f"M -8 {_n(arrow_y)} A 8 3 0 1 1 7 {_n(arrow_y + 2)}", width=0.9)
    plan += f'<polygon points="7,{_n(arrow_y + 2)} 2.5,{_n(arrow_y + 4)} 4,{_n(arrow_y - 0.7)}" fill="{INK}"/>'
    return body + plan


def _vessel(spec, u):
    _tape_object(spec, "vessel", {"kind", "shape", "r", "h"},
                 {"level", "divisions", "levelAtDivision", "sphere", "comparisonSphere", "overflow"})
    r, h = (_number(spec[key], key) for key in ("r", "h"))
    if spec["shape"] not in ("cylinder", "invertedCone"):
        raise ValueError("A round vessel must be a cylinder or an invertedCone.")
    cone = spec["shape"] == "invertedCone"
    steps = spec.get("divisions")
    if "divisions" in spec and (type(steps) is not int or not 2 <= steps <= 8):
        raise ValueError("divisions must be an integer in 2–8.")
    division = spec.get("levelAtDivision")
    if "levelAtDivision" in spec and ("level" in spec or steps is None or type(division) is not int
                                      or not 1 <= division < steps):
        raise ValueError("levelAtDivision must name an interior division instead of level.")
    level = division / steps if division is not None else _number(spec.get("level", 0), "level", 0, 1)
    sphere = spec.get("sphere")
    overflow = _flag(spec, "overflow")
    if "sphere" in spec:
        sphere = _number(sphere, "sphere")
        if cone or sphere > r or 2 * sphere > h:
            raise ValueError("The sphere must fit the cylinder.")
    if overflow and (sphere is None or sphere >= r or level * h <= 2 * sphere or level < 0.8):
        raise ValueError("overflow requires a completely submerged sphere in a wider cylinder filled near its rim.")
    R, height = r * u, h * u
    lower, upper = Rim(0 if cone else R, 0), Rim(R, -height)
    liquid = Rim(R * level if cone else R, -height * level)
    parts = []
    if level:
        parts.append(_path(_side(lower, liquid, _tangent(lower, liquid)), fill="blue", width=0))
        parts.append(_path(liquid.disk(), fill="blue", width=0))
    inside = _ball({"kind": "sphere", "r": sphere, "fill": "gray"}, u) if sphere is not None else ""
    parts.append(_shell(lower, upper, inside=inside))
    if level and level < 1:
        parts.append(liquid.outline(full=True, width=0.85))
    if overflow:
        end = R + 20
        parts.append(_path(f"M {_pt((R, liquid.y - 2))} L {_pt((end, liquid.y + 2))} "
                           f"L {_pt((end - 1, liquid.y + 6))} L {_pt((R, liquid.y + 2))}", width=1.05))
        catcher_r = min(15, R / 2)
        catcher_h = min(23, height / 3)
        parts.append(_path(f"M {_pt((end - 2, liquid.y + 5))} Q {_pt((end + 3, -height * 0.42))} "
                           + _pt((end, -catcher_h * 0.55)), width=1.1))
        lower_cup, upper_cup = Rim(catcher_r, 0), Rim(catcher_r, -catcher_h)
        water_cup = Rim(catcher_r, -catcher_h * 0.55)
        catcher = (_path(_side(lower_cup, water_cup, 0), width=0, fill="blue")
                   + _path(water_cup.disk(), width=0, fill="blue")
                   + _shell(lower_cup, upper_cup) + water_cup.outline(full=True, width=0.85))
        parts.append(_shift_body(catcher, end, 0))
    if "comparisonSphere" in spec:
        reference = _number(spec["comparisonSphere"], "comparisonSphere")
        if cone or not math.isclose(reference, r) or not math.isclose(h, 2 * reference):
            raise ValueError("comparisonSphere must match the cylinder's radius and half its height.")
        reference *= u
        outline = _path(Rim(reference, -reference, 1).disk(), width=1, dash=HIDDEN_DASH, ghost=True)
        parts.append(_shift_body(outline, -R - reference - 8, 0))
    if steps is not None:
        x = R + 9
        parts.append(_seg((x, -height), (x, 0), sw=0.9))
        for i in range(steps + 1):
            y = liquid.y if i == division else -height * i / steps
            parts.append(_seg((x - 3, y), (x + 3, y), sw=0.8))
        if division is not None:
            parts.append(_seg((liquid.r, liquid.y), (x - 3, liquid.y), sw=0.9, dash="2 2"))
    return "".join(parts)


def _clip_to_cell(polygon, seed, neighbor):
    """Keep the side of the perpendicular bisector nearer to the seed."""
    dx, dy = neighbor[0] - seed[0], neighbor[1] - seed[1]
    limit = dx * (seed[0] + neighbor[0]) / 2 + dy * (seed[1] + neighbor[1]) / 2
    distances = [dx * x + dy * y - limit for x, y in polygon]
    clipped = []
    for i, (point, distance) in enumerate(zip(polygon, distances)):
        previous = distances[i - 1]
        if (distance < 0 < previous) or (previous < 0 < distance):
            t = previous / (previous - distance)
            a, b = polygon[i - 1]
            clipped.append((a + t * (point[0] - a), b + t * (point[1] - b)))
        if distance <= 0:
            clipped.append(point)
    return clipped


def _rounded_piece(points, fill):
    def inset(a, b):
        return (0.84 * a[0] + 0.16 * b[0], 0.84 * a[1] + 0.16 * b[1])

    parts = ["M " + _pt(inset(points[-1], points[0]))]
    for i, vertex in enumerate(points):
        before, after = points[i - 1], points[(i + 1) % len(points)]
        parts.append(f"L {_pt(inset(vertex, before))} Q {_pt(vertex)} {_pt(inset(vertex, after))}")
    return _path(" ".join(parts) + " Z", width=0, fill=fill)


def _circle_pieces(cx, cy, radius, coverage, fill, index):
    # Divide an inset disk into neighboring cells, then contract each cell
    # about its seed to leave narrow gaps. Corner curves stay inside the cell.
    rng = Random(index)
    seeds = [(0, 0)]
    for ring, count in ((0.40, 6), (0.78, 12)):
        phase = rng.uniform(0, 360)
        for i in range(count):
            distance = ring + rng.uniform(-0.05, 0.05)
            angle = phase + i * 360 / count + rng.uniform(-8, 8)
            seeds.append(Rim(distance, 0, 1).point(angle))
    rim = Rim(0.975, 0, 1)
    disk = [rim.point(angle) for angle in range(0, 360, 10)]
    for seed in seeds:
        sx, sy = seed
        if coverage == "half" and sy + 0.20 * sx < 0:
            continue
        polygon = disk
        for neighbor in seeds:
            if neighbor != seed:
                polygon = _clip_to_cell(polygon, seed, neighbor)
        points = [
            (cx + radius * (sx + 0.94 * (x - sx)), cy + radius * (sy + 0.94 * (y - sy)))
            for x, y in polygon
        ]
        yield _rounded_piece(points, fill)


def _circle_row(spec, u):
    radius = spec["r"] * u
    step = (2 * spec["r"] + spec["gap"]) * u
    coverage = spec["coverage"]
    parts = []
    for i, amount in enumerate(coverage):
        x = (i - (len(coverage) - 1) / 2) * step
        parts.append(_circle(x, -radius, radius, PAPER, tone="ball-light"))
        if amount != "empty":
            parts.extend(_circle_pieces(x, -radius, radius, amount, spec["fill"], i))
    return "".join(parts)


_DRAW = {"cylinder": _round, "cone": _round, "sphere": _ball, "cuboid": _rectangular,
         "netCylinder": _net, "netCone": _net, "revolvePlan": _revolution, "vessel": _vessel,
         "circleRow": _circle_row}


def _size(spec):
    kind = spec.get("kind")
    if kind not in _DRAW:
        raise ValueError(f"Unsupported solidRow item: {kind!r}.")
    if kind == "revolvePlan":
        piece, = _tape_list(spec.get("pieces"), "pieces", 1, 1)
        if not isinstance(piece, dict):
            raise ValueError("pieces must contain a profile object.")
        r = _number(piece.get("w", piece.get("r")), "profile width")
        h = _number(piece.get("h", r * 2), "profile height")
        return 2 * r, 2 * h
    if kind == "cuboid":
        return _number(spec.get("w"), "w") + 0.36 * _number(spec.get("d"), "d"), _number(spec.get("h"), "h")
    if kind == "circleRow":
        _tape_object(spec, kind, {"kind", "r", "gap", "coverage", "fill"}, set())
        r = _number(spec["r"], "r")
        gap = _number(spec["gap"], "gap", 0.1, 80)
        coverage = _tape_list(spec["coverage"], "coverage", 1, 6)
        if any(amount not in ("nearFull", "half", "empty") for amount in coverage):
            raise ValueError("coverage entries must be nearFull, half or empty.")
        if spec["fill"] not in tuple(PAINTS):
            raise ValueError("circleRow fill must be blue, yellow, gray or orange.")
        return 2 * r * len(coverage) + gap * (len(coverage) - 1), 2 * r
    r = _number(spec.get("r"), "r")
    if kind == "sphere":
        return 2 * r, r if spec.get("hemisphere") is True else 2 * r
    if kind == "netCone":
        l = _number(spec.get("l"), "l")
        return 2 * l, l + 2 * r
    h = _number(spec.get("h"), "h")
    if kind == "netCylinder":
        return 2 * math.pi * r, h + 4 * r
    if kind == "cone" and isinstance(spec.get("topRadius"), (int, float)) and spec["topRadius"] > r:
        r = float(spec["topRadius"])
    return (4 if "comparisonSphere" in spec else 2) * r, h


def _bounds(body):
    boxes = [b for b in (_body_bbox(body), _text_extent(body, _METRICS)) if b]
    return min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)


def _pour_arrow(x1, x2, y1, y2):
    control = ((x1 + x2) / 2, min(y1, y2) - 20)
    d = f"M {_pt((x1, y1))} Q {_pt(control)} {_pt((x2, y2))}"
    length = math.hypot(x2 - control[0], y2 - control[1])
    ax, ay = (x2 - control[0]) / length, (y2 - control[1]) / length
    head = (f'{_n(x2 - 8*ax + 3*ay)},{_n(y2 - 8*ay - 3*ax)} '
            f'{_n(x2 - 8*ax - 3*ay)},{_n(y2 - 8*ay + 3*ax)} {_n(x2)},{_n(y2)}')
    return _path(d, width=1.25) + f'<polygon points="{head}" fill="{INK}"/>'


def render_row(spec, *, connector=None, rimGuide=False, label_metrics=None):
    """Fit all panel bodies, including annotations, at a single physical scale."""
    global _METRICS
    if "label_metrics" in spec:
        from elementary import _validate_label_metrics
        _validate_label_metrics(spec)
        label_metrics = spec["label_metrics"] or None
    held, _METRICS = _METRICS, label_metrics
    try:
        return _render_row(spec, connector=connector, rimGuide=rimGuide)
    finally:
        _METRICS = held


def _render_row(spec, *, connector, rimGuide):
    panels = _tape_list(spec["panels"], "panels", 1, 4)
    # 엔진 5차(2026-12-09, 초6 2-6): 칸 아래 이름 caption · 칸 사이 화살표 connector · 한 칸에 구 쌓기 stack
    if "connector" in spec:
        if connector or spec["connector"] != "arrow" or len(panels) < 2:
            raise ValueError("solidRow connector is arrow between two or more panels.")
        connector = "arrow"
    for i, panel in enumerate(panels):
        _tape_object(panel, f"panels[{i}]", {"items"}, {"title", "caption", "stack", "floorLine", "centerLine", "heightArrow"})
        stack = _flag(panel, "stack")
        items = _tape_list(panel["items"], f"panels[{i}].items", 1, 3 if stack else 2)
        if not all(isinstance(item, dict) for item in items):
            raise ValueError("Each solidRow item must be an object with a kind.")
        for key in ("title", "caption"):
            if key in panel and not _vessel_label(panel[key]):
                raise ValueError(f"A panel {key} must be a one-line label.")
        if not stack and {"floorLine", "centerLine", "heightArrow"} & set(panel):
            raise ValueError("floorLine, centerLine and heightArrow belong to a stack panel.")
        if stack:
            if len(items) < 2 or any(it.get("kind") != "sphere" or it.get("hemisphere") for it in items):
                raise ValueError("A stack panel piles two or three whole spheres.")
            continue
        if len(items) == 2:
            ball, tube = items
            if (ball.get("kind") != "sphere" or ball.get("hemisphere") or tube.get("kind") != "cylinder"
                    or tube.get("fill", "none") != "none" or tube.get("topFill", "none") != "none"
                    or ball.get("r") != tube.get("r") or _size(ball)[1] != _size(tube)[1]):
                raise ValueError("A concentric overlay needs a full sphere and a transparent cylinder with matching diameter and height.")
    sizes = [[_size(item) for item in panel["items"]] for panel in panels]
    spans = [max(w for w, _ in size) for size in sizes]
    heights = [sum(h for _, h in size) if panel.get("stack") else max(h for _, h in size)
               for panel, size in zip(panels, sizes)]
    shared_height = heights[0]
    guides = _flag(spec, "heightGuides")
    align = spec.get("align", "floor")
    if align not in ("floor", "center") or ((guides or rimGuide) and align != "floor"):
        raise ValueError("align must be floor or center. Guides require floor alignment.")
    if (guides or rimGuide) and (len(heights) < 2 or not all(math.isclose(h, shared_height) for h in heights)):
        raise ValueError("Guides require at least two panels of equal height.")
    width = _number(spec.get("maxWidth", 480 if len(panels) >= 3 else 340), "maxWidth", 240, 480)
    gap = 48 if connector else 17
    pad = 9
    available = width - 2 * pad - gap * (len(panels) - 1)
    equal_panels = _flag(spec, "equalPanels")
    panel_span = len(spans) * max(spans) if equal_panels else sum(spans)
    u = min(48, available / panel_span, 170 / max(heights))
    for _ in range(12):
        bodies = [_stack_body(panel, size, u) if panel.get("stack") else
                  "".join(_DRAW[item["kind"]](item, u) for item in panel["items"]) for panel, size in zip(panels, sizes)]
        bounds = list(map(_bounds, bodies))
        if equal_panels:
            half = max(max(-left, right) for left, _, right, _ in bounds)
            bounds = [(-half, top, half, bottom) for _, top, _, bottom in bounds]
        occupied = sum(b[2] - b[0] for b in bounds)
        if occupied <= available + 0.05:
            break
        u *= min(0.97, available / occupied)
    else:
        raise ValueError("Solid panels do not fit the requested width.")
    offsets = [-(b[1] + b[3]) / 2 if align == "center" else 0 for b in bounds]
    y_top = min(b[1] + offset for b, offset in zip(bounds, offsets))
    floor = pad - y_top + (19 if any("title" in panel for panel in panels) else 0)
    result = []
    slots = []
    origins = []
    x = pad
    for panel, body, (left, _, right, _), offset in zip(panels, bodies, bounds, offsets):
        span = right - left
        slots.append((x, x + span))
        origins.append(x - left)
        if "title" in panel:
            result.append(_label(x + span / 2, pad, panel["title"], size=14))
        result.append(_shift_body(body, x - left, floor + offset))
        x += span + gap
    stroke = []
    if guides:
        for y in (floor - shared_height * u, floor):
            stroke.append(_seg((pad, y), (slots[-1][1], y), sw=0.8, dash="3 3"))
    if rimGuide:
        y = floor - shared_height * u
        for (_, right), (left, _) in zip(slots, slots[1:]):
            stroke.append(_seg((right, y), (left, y), sw=0.8, dash="3 3"))
    if connector:
        for i, ((_, right), (left, _)) in enumerate(zip(slots, slots[1:])):
            overflow = panels[i]["items"][0].get("overflow", False)
            y = floor - (heights[i] * u * 0.22 if overflow else min(heights[i:i+2]) * u * 0.63)
            if connector == "pour":
                next_item = panels[i + 1]["items"][0]
                compare = next_item.get("comparisonSphere")
                end_x = origins[i + 1] - next_item["r"] * u - 4 if compare else left - 2
                end_y = floor - heights[i + 1] * u - 8 if compare else y - 2
                stroke.append(_pour_arrow(right - 11 if overflow else right + 1, end_x, y, end_y))
            else:
                stroke.append(_arrow_right(right + 6, left - 5, y))
    y_bottom = max(b[3] + offset for b, offset in zip(bounds, offsets))
    if any("caption" in panel for panel in panels):
        cap_y = floor + y_bottom + 22
        for panel, (a, b) in zip(panels, slots):
            if "caption" in panel:
                result.append(_label((a + b) / 2, cap_y, panel["caption"], size=14))
        y_bottom += 30
    return _svg(x - gap + pad, floor + y_bottom + pad, "".join(stroke + result), label_metrics=_METRICS)


def _stack_body(panel, size, u):
    """구를 아래부터 쌓는다 — 다음 구가 아래 구 맨 위 한 점에 닿는다(초6 2-6-4 눈사람)."""
    parts, y, reach = [], 0.0, 0.0
    tops = []
    for item, (w, h) in zip(panel["items"], size):
        parts.append(_shift_body(_DRAW[item["kind"]](item, u), 0, -y * u))
        y += h
        tops.append(y)
        reach = max(reach, w / 2 * u)
    total = y * u
    if _flag(panel, "floorLine"):
        parts.insert(0, _seg((-reach - 30, 0), (reach + 18, 0), sw=1.0))
    if _flag(panel, "centerLine"):
        parts.insert(0, _seg((0, 0), (0, -total), sw=0.85, dash=HIDDEN_DASH))
        for t in tops[:-1]:
            parts.append(_dot(0, -t * u))
    if "heightArrow" in panel:
        arrow = panel["heightArrow"]
        _tape_object(arrow, "heightArrow", {"side"}, {"label"})
        if arrow["side"] not in ("left", "right"):
            raise ValueError("heightArrow side is left or right.")
        sign = -1 if arrow["side"] == "left" else 1
        x = sign * (reach + 16)
        parts.append(_seg((sign * 6, -total), (x + sign * 6, -total), sw=0.8, dash="3 2.5"))
        parts.append(_arrow((x, 0), (x, -total), both=True))
        if "label" in arrow:
            if not _vessel_label(arrow["label"]):
                raise ValueError("heightArrow label must be a one-line label.")
            parts.append(_text(x + sign * 7, -total / 2 + 4.5, arrow["label"], size=13, weight="400",
                               anchor="end" if sign < 0 else "start"))
    return "".join(parts)


def render_single(spec):
    view = spec["view"]
    if not isinstance(view, dict) or set(view) & {"kind", "version", "r", "h", "l", "pieces"}:
        raise ValueError("view must be an object of drawing options.")
    item = {k: v for k, v in spec.items() if k not in ("version", "view", "label_metrics")}
    row = {"panels": [{"items": [{**item, **view}]}]}
    if "label_metrics" in spec:  # 엔진 13차 — 서버가 잰 조판 치수(위 `_METRICS`)
        row["label_metrics"] = spec["label_metrics"]
    return render_row(row)


def round_vessels(spec):
    items = spec["items"]
    connector = spec.get("connector")
    if connector not in (None, "arrow", "pour") or (connector and len(items) < 2) or "symbols" in spec:
        raise ValueError("Round vessels support connector arrow or pour between items.")
    return render_row({"panels": [{"items": [{**item, "kind": "vessel"}]} for item in items],
                       "maxWidth": 340 if len(items) < 3 else 480},
                      connector=connector, rimGuide=_flag(spec, "rimGuide"))
