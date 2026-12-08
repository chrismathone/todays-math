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
    stroke = f' stroke="{INK}" stroke-width="{_n(width)}"' if width else ' stroke="none"'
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


def _tangent(lower, upper):
    slope = ROUND_RATIO * (upper.r - lower.r) / (lower.y - upper.y)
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


def _sections(spec, u, h, radius_at, *, sphere=False):
    parts = []
    for i, section in enumerate(_tape_list(spec.get("sections", []), "sections", 0, 4)):
        _tape_object(section, f"sections[{i}]", {"at"}, {"radius", "fill", "full"})
        at = _number(section["at"], "section.at", 0, h)
        r = radius_at(at)
        if r <= 1e-5:
            raise ValueError("A section must have positive radius.")
        if "radius" in section and not math.isclose(r, _number(section["radius"], "section.radius"), abs_tol=1e-7):
            raise ValueError("section.radius must match the solid at its given height.")
        y = (-(h / 2) - (at - h / 2) * math.sqrt(1 - ROUND_RATIO**2)) if sphere else -at
        rim = Rim(r * u, y * u)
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
                 "radiusLabel", "cutDimensions"})
    polar = kind == "cone"
    r, h = (_number(spec[key], key) for key in ("r", "h"))
    r2 = _number(spec.get("topRadius", 0), "topRadius", 0, r) if polar else r
    if (polar and r2 >= r) or (not polar and "topRadius" in spec):
        raise ValueError("A cone's topRadius must be smaller than its base radius.")
    removed = _flag(spec, "removed")
    if removed and not (polar and r2):
        raise ValueError("removed requires a nonzero topRadius on a cone.")
    cut_style = spec.get("cutDimensions", "curved")
    if cut_style not in ("curved", "parallel") or ("cutDimensions" in spec and not removed):
        raise ValueError("cutDimensions is curved or parallel and requires a removed cone.")
    allowed = ["radius", "height"] + (["slant"] if polar and not r2 else [])
    if removed:
        allowed += ["topRadius", "fullHeight", "cutHeight", "fullSlant", "cutSlant"]
    dims = _choices(spec.get("dimensions", []), allowed, "dimensions")
    lower, upper = Rim(r * u, 0), Rim(r2 * u, -h * u)
    section_shade, section_outline = "", ""
    if "axialAngle" in spec and "axialFill" not in spec:
        raise ValueError("axialAngle requires axialFill.")
    if "axialFill" in spec:
        angle = _number(spec.get("axialAngle", 25), "axialAngle", 0, 75)
        section_shade, section_outline = _axial_section(lower, upper, spec["axialFill"], angle,
                                                        behind_shell="axialAngle" in spec)
    parts = [_shell(lower, upper, fill=spec.get("fill", "none"), topFill=spec.get("topFill", "none"),
                    width=0.95 if _flag(spec, "thin") else SOLID_SW, hidden_top=removed, under_edges=section_shade)]
    parts.append(_sections(spec, u, h, lambda at: r + (r2 - r) * at / h))
    parts.append(section_outline)
    top = upper.y
    if removed:
        full = h * r / (r - r2)
        top = -u * full
        tip = (0, top)
        tangent = _tangent(upper, Rim(0, top))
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
    if _flag(spec, "generator"):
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
    if _flag(spec, "rightAngle"):
        parts.append(_right_mark((0, 0), (0, top), (lower.r, 0), size=5))
    return "".join(parts)


def _ball(spec, u):
    kind = spec["kind"]
    _tape_object(spec, kind, {"kind", "r"}, {"hemisphere", "fill", "topFill", "sections", "dimensions",
                 "center", "centerLabel", "axis", "radiusLabel"})
    r = _number(spec["r"], "r")
    half = _flag(spec, "hemisphere")
    h, R = (r if half else 2 * r), r * u
    rim = Rim(R, -R)
    fill = spec.get("fill", "none")
    parts = []
    if half:
        parts.append(_path("M " + _pt((-R, -R)) + f" A {_n(R)} {_n(R)} 0 0 0 " + _pt((R, -R)) + " Z",
                           fill=fill))
        parts.append(_path(rim.disk(), fill=spec.get("topFill", "none")))
        if spec.get("sections"):
            raise ValueError("A hemisphere shows its exposed cut face directly.")
    else:
        if fill != "none":
            parts.append(_path(Rim(R, -R, 1).disk(), width=0, fill=fill))
        parts.append(_circle(0, -R, R))
        parts.append(_sections(spec, u, h, lambda at: math.sqrt(max(0, r * r - (at - r)**2)), sphere=True))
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
        parts.append(_label(-13, -R + 1, spec["centerLabel"]))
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
    optional |= {"arcEmphasis", "labels"} if cone else {"layout", "pi"}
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
        parts.append(_polygon([(left, top), (-left, top), (-left, bottom), (left, bottom)], fill=fill))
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
    return (4 if "comparisonSphere" in spec else 2) * r, h


def _bounds(body):
    boxes = [b for b in (_body_bbox(body), _text_extent(body, None)) if b]
    return min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)


def _pour_arrow(x1, x2, y1, y2):
    control = ((x1 + x2) / 2, min(y1, y2) - 20)
    d = f"M {_pt((x1, y1))} Q {_pt(control)} {_pt((x2, y2))}"
    length = math.hypot(x2 - control[0], y2 - control[1])
    ax, ay = (x2 - control[0]) / length, (y2 - control[1]) / length
    head = (f'{_n(x2 - 8*ax + 3*ay)},{_n(y2 - 8*ay - 3*ax)} '
            f'{_n(x2 - 8*ax - 3*ay)},{_n(y2 - 8*ay + 3*ax)} {_n(x2)},{_n(y2)}')
    return _path(d, width=1.25) + f'<polygon points="{head}" fill="{INK}"/>'


def render_row(spec, *, connector=None, rimGuide=False):
    """Fit all panel bodies, including annotations, at a single physical scale."""
    panels = _tape_list(spec["panels"], "panels", 1, 4)
    for i, panel in enumerate(panels):
        _tape_object(panel, f"panels[{i}]", {"items"}, {"title"})
        items = _tape_list(panel["items"], f"panels[{i}].items", 1, 2)
        if not all(isinstance(item, dict) for item in items):
            raise ValueError("Each solidRow item must be an object with a kind.")
        if "title" in panel and not _vessel_label(panel["title"]):
            raise ValueError("A panel title must be a one-line label.")
        if len(items) == 2:
            ball, tube = items
            if (ball.get("kind") != "sphere" or ball.get("hemisphere") or tube.get("kind") != "cylinder"
                    or tube.get("fill", "none") != "none" or tube.get("topFill", "none") != "none"
                    or ball.get("r") != tube.get("r") or _size(ball)[1] != _size(tube)[1]):
                raise ValueError("A concentric overlay needs a full sphere and a transparent cylinder with matching diameter and height.")
    sizes = [[_size(item) for item in panel["items"]] for panel in panels]
    spans = [max(w for w, _ in size) for size in sizes]
    heights = [max(h for _, h in size) for size in sizes]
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
        bodies = ["".join(_DRAW[item["kind"]](item, u) for item in panel["items"]) for panel in panels]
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
    return _svg(x - gap + pad, floor + y_bottom + pad, "".join(stroke + result))


def render_single(spec):
    view = spec["view"]
    if not isinstance(view, dict) or set(view) & {"kind", "version", "r", "h", "l", "pieces"}:
        raise ValueError("view must be an object of drawing options.")
    item = {k: v for k, v in spec.items() if k not in ("version", "view")}
    return render_row({"panels": [{"items": [{**item, **view}]}]})


def round_vessels(spec):
    items = spec["items"]
    connector = spec.get("connector")
    if connector not in (None, "arrow", "pour") or (connector and len(items) < 2) or "symbols" in spec:
        raise ValueError("Round vessels support connector arrow or pour between items.")
    return render_row({"panels": [{"items": [{**item, "kind": "vessel"}]} for item in items],
                       "maxWidth": 340 if len(items) < 3 else 480},
                      connector=connector, rimGuide=_flag(spec, "rimGuide"))
