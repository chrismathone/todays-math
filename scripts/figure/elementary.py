# -*- coding: utf-8 -*-
"""초등 교재 그림 — FigureSpec v2 에 없는 상자·수 모형·수 카드.

버전은 `elem-1`. 기하 작도(각·원·치수선)는 여기 넣지 않는다 — 그건 엔진 A.
허용 종류 밖·모르는 키는 예외. 빈 SVG 로 통과시키지 않는다.

같은 그림이 두 번 나오면 좌표 일회성으로 맞추지 말고 kind 를 추가한다 (D-61, 09 §2.1).
재발 금지: 사다리꼴 두 대각선, FigureSpec labels 로 가/나, 표 viewBox 키우기,
피자 오림, 치수 손 곡선, 점격자 진한 점선, 원기둥 전개도 떠 있는 원, 원뿔 삼각형+타원 — 09 §4-6~4-13.
"""
from __future__ import annotations

import io as io
import json as _json
import math
import os as _os
import re
from html import escape, unescape
from typing import Any, Mapping

INK = "#111111"
PAPER = "#ffffff"
FAINT = "#f4f4f2"
MUTED_TEXT_PAINT = 'fill="#646464" data-figure-tone="muted"'
# 점격자 바탕선. 교재 모눈은 연한 청색 — #7aa0c4·1.05px 는 발문 대비 진했다.
GRID = "#c8d7e4"
GRID_SW = 0.7
# 수직선의 수의 범위(초5 2-1) — 원장님 확정 2026-10-18 Wire R1 · Hi-fi H1(`/dev/elem-numberline-hifi`).
# 축 위 진한 적갈색 3px · 포함 ● · 불포함 ○(속 흰색) · 점 반지름 3.6. 진한 색이라 흑백 인쇄에서도 검게 나온다.
RANGE_INK = "#a8432f"
RANGE_SW = 3.0
RANGE_DOT = 3.6
RANGE_HEAD = 8.0
# 기존 문항 표의 viewBox 상한. 교재 표는 maxWidth 로 폭을 명시할 수 있다 (09 §4-8).
TABLE_VIEWBOX_MAX = 240.0
TABLE_WIDE_VIEWBOX_MAX = 480
# 치수 점선이 도형에서 벌어지는 거리. 한 값만 쓴다 — 도형마다 다르면 같은 시험지에서
# 삼각형 치수는 붙어 있고 직육면체 치수만 붕 뜬다 (09 §4-16).
DIM_OFF = 12.0
# 그린 것과 viewBox 사이 최소 여유. 획 굵기 절반 + 반올림.
FIT_PAD = 2.0
KIND_FIELDS: dict[str, frozenset[str]] = {
    "numberCards": frozenset({"cards"}),
    # ② 도형 위 표시 — 성질 문항. 고르기(`namedShapes`)와 **모양 목록을 공유**한다.
    "markedShape": frozenset({"shape"}),
    # ③ 두 직선의 관계 — 수직·평행(+ 평행선 사이 거리). 초4 2-4-1·2·3.
    "lineRelation": frozenset({"relation"}),
    # ⑥ 조각과 목표를 나란히 — **채운 모습은 안 그린다**(답이 샌다). 초4 2-6-4.
    "tiling": frozenset({"piece", "target"}),
    # ① 원과 그 부분 — 초3 2-3. **용어 라벨은 안 그린다**(그 용어가 답이다).
    "circleParts": frozenset(),
    "placeValue": frozenset({"hundreds", "tens", "ones"}),
    "base10": frozenset({"rows"}),
    "opBox": frozenset({"input", "op"}),
    "sumBox": frozenset({"left", "right"}),
    "opTree": frozenset({"start", "ops"}),
    "boxChain": frozenset({"start", "steps"}),
    "columnOp": frozenset({"top", "op", "bottom"}),
    "longDivision": frozenset({"dividend", "divisor", "quotient", "steps"}),
    "numberLine": frozenset({"max"}),
    "clocks": frozenset({"items"}),
    "table": frozenset({"headers", "rows"}),
    "tableStack": frozenset({"tables"}),
    "vesselRow": frozenset({"items"}),
    "ballBag": frozenset({"whiteCount", "blackCount"}),
    "graphRow": frozenset({"panels"}),
    "tieredCylinderGraph": frozenset({"tiers", "graph"}),
    "balance": frozenset({"left", "right"}),
    "tape": frozenset({"length", "label"}),
    "tapeRows": frozenset({"rows"}),
    "segmentLine": frozenset({"segments"}),
    "dotGrid": frozenset({"rows", "cols"}),
    "boxedList": frozenset({"items"}),
    "pills": frozenset({"items"}),
    "geoLine": frozenset(),
    "anglePick": frozenset(),
    "timeAdd": frozenset({"start", "add"}),
    "pointGrid": frozenset({"cols", "rows", "dots"}),
    "divideTriangle": frozenset({"n"}),
    "fracPie": frozenset({"n", "filled"}),
    "triRow": frozenset({"n", "filled"}),
    "trapFour": frozenset({"filled"}),
    "namedShapes": frozenset({"items"}),
}
OPTIONAL: dict[str, frozenset[str]] = {
    # `stones` · `grid` · `beside` 배열(판 셋까지) — 엔진 5차 (K) 2026-12-09.
    "dotGrid": frozenset({"ringRows", "loose", "top", "left", "caption", "beside", "stones", "grid"}),
    # 글 카드 여러 줄 · 글자 크기 · 위 제목 · 오른쪽 표 — 엔진 5차 2026-12-09(초3 2-6-2).
    "numberCards": frozenset({"perRow", "size", "title", "beside", "besideBelow"}),
    # 자리 맞춤 · 묶어 바꾸기 · 두 장면(엔진 1차 2026-12-09). `align:"place"` 일 때만 —
    # 없으면 옛 그림과 바이트가 같다(`test_elem_place_value.py` GOLDEN).
    # `layout:"free"` · `width` · `below` · `label_metrics` — 엔진 5차 (C) 자유 배치(2026-12-09).
    "base10": frozenset({"equation", "align", "heads", "title", "caption", "then", "exchange", "maxWidth", "emptyPlaces",
                         "layout", "width", "below", "label_metrics"}),
    "markedShape": frozenset({"sides", "angles", "equal", "right", "diagonals"}),
    "lineRelation": frozenset({"labels", "distance", "marks", "perpCount"}),
    "tiling": frozenset({"pieceSide", "targetSide", "labels"}),
    "circleParts": frozenset({"radius", "diameter", "center", "show"}),
    "opBox": frozenset({"output"}),
    # `heads`(자리 머리 칸 수) · `marks`(받아올림 · 빈 네모 · 받아내림 빗금) — 엔진 1차.
    "columnOp": frozenset({"result", "highlight", "heads", "marks", "grid",
                           "decimals", "lines", "notes", "answer", "muted", "units", "boxes", "order"}),
    "longDivision": frozenset({"highlightRemainders", "frame"}),
    "vesselRow": frozenset({"symbols", "label_metrics", "connector", "rimGuide"}),
    "ballBag": frozenset({"width"}),
    "graphRow": frozenset({"panelHeight"}),
    "tieredCylinderGraph": frozenset({"unit"}),
    "balance": frozenset({"label_metrics", "tilt", "caption", "beside"}),
    # `lines` · `numbers` · `major` · `width` · `label_metrics` — 엔진 3차(2026-12-09, 초5 1-1 «47-19+6»).
    "numberLine": frozenset(
        {"min", "step", "hops", "barTo", "tick", "blanks", "ranges",
         "lines", "numbers", "major", "width", "label_metrics", "unit", "links"}
    ),
    "tape": frozenset({"unit", "segments"}),
    # `width` · `notes` · 칸의 gap/above/below · 행의 endLabel — 엔진 2차(2026-12-09, 초6 1-1).
    # `cellHeight` · 칸의 divide/dots/outline — 엔진 3차(2026-12-09, 초5 1-1).
    # `links` — 엔진 5차 (L) 행 사이 점선 · 화살표(2026-12-09). 칸 `hatch` · 행 `bold` 도 같은 차.
    "tapeRows": frozenset({"guides", "braces", "label_metrics", "width", "notes", "cellHeight", "links"}),
    "segmentLine": frozenset({"startLabel", "endLabel", "braceLabel", "label_metrics"}),
    "tableStack": frozenset({"label_metrics", "layout"}),
    # 엔진 6차 B4 — 시간 띠 band · 띠 자리 bandSide · 시계 사이 화살표 끄기 arrow(2026-12-09, 초3 1-5-5 · 1-5-6).
    "clocks": frozenset({"band", "bandSide", "arrow"}),
    "boxedList": frozenset({"marks"}),
    "pointGrid": frozenset({"lines", "square"}),
    "fracPie": frozenset({"start", "fill"}),
    "triRow": frozenset({"fill"}),
    "trapFour": frozenset({"fill"}),
    # `align` — 칸 정렬("center" 기본 / "left"). 줄기와 잎의 **잎**이 왼쪽이어야 한다.
    "table": frozenset({
        "align", "shadeCells", "shadeColumns", "shadeTone", "circleCells", "headerFill", "headerColumn",
        "columnTitle", "rowEndLabels", "maxWidth", "equalDataColumns", "columnArrows", "rowArrows",
        "hatchColumns", "mutedColumns", "label_metrics",
        "columnTitleAlign", "cellLines", "rowHeight", "footer", "borders", "rowRules", "columnRules",
        # 엔진 5차 (E) — 화살표 한 열 · 열 묶음 괄호 · 왼쪽 바깥 라벨(2026-12-09, 초4 1-1).
        "rowArrowLane", "columnBraces", "rowStartLabels",
        # 엔진 6차 B6 — 칸 사이 금 위 소수점 · 칸에서 칸으로 화살표(2026-12-09, 초4 2-3-1 · 2-3-3).
        "points", "cellArrows",
        # 고등 교과서 표(표준정규분포표 · 확률분포표) — 보통 굵기 글자(2026-12-23, 미래엔). 양옆 테두리 없는 꼴은 borders:"open".
        "textWeight",
    }),
}


def validate_elementary(spec: Mapping[str, Any]) -> str:
    """스펙을 검증하고 kind 를 돌려준다. **검증은 한 벌뿐이다.**

    `chartPair` 는 안쪽 그래프를 «좁게» 그려야 해서 렌더 함수를 직접 부르는데,
    그때도 이 검증을 그대로 탄다 — 안 그러면 짝 안에서만 오타 키가 통과한다.
    """
    if not isinstance(spec, Mapping):
        raise ValueError("초등 스펙이 객체가 아닙니다")
    if spec.get("version") != "elem-1":
        raise ValueError("초등 스펙 version 은 elem-1 이어야 합니다")
    kind = spec.get("kind")
    if not isinstance(kind, str) or kind not in KIND_FIELDS:
        raise ValueError(f"모르는 초등 그림 종류입니다: {kind}")
    allowed = {"version", "kind"} | KIND_FIELDS[kind] | OPTIONAL.get(kind, frozenset())
    extra = set(spec) - allowed
    if extra:
        raise ValueError(f"허용되지 않은 키: {', '.join(sorted(str(k) for k in extra))}")
    missing = KIND_FIELDS[kind] - set(spec)
    if missing:
        raise ValueError(f"빠진 키: {', '.join(sorted(missing))}")
    if kind == "table":
        _validate_table(spec)
    elif kind == "tableStack":
        _validate_table_stack(spec)
    elif kind == "longDivision":
        _validate_long_division(spec)
    elif kind == "vesselRow":
        _validate_vessel_row(spec)
    elif kind == "ballBag":
        _validate_ball_bag(spec)
    elif kind == "graphRow":
        _validate_graph_row(spec)
    elif kind == "tieredCylinderGraph":
        _validate_tiered_cylinder_graph(spec)
    elif kind == "balance":
        _validate_balance(spec)
    elif kind == "clocks":
        _validate_clock_annotations(spec["items"])
        _validate_clock_band(spec)
    elif kind == "tapeRows":
        _validate_tape_rows(spec)
    elif kind == "segmentLine":
        _validate_segment_line(spec)
    return kind


def render_elementary(spec: Mapping[str, Any]) -> str:
    return _RENDER[validate_elementary(spec)](spec)


def _svg(
    w: float, h: float, body: str, *, label_metrics: Mapping[str, list[float]] | None = None,
) -> str:
    """viewBox 는 **그린 것을 모두 담는다** (09 §4-14).

    kind 마다 여백을 손으로 맞추면 도형이 조금만 달라져도 같은 결함이 다시 난다 —
    오각기둥 전개도에서 위·아래 꼭짓점이 잘려 나갔다(원장님 2026-08-22). 문항마다
    좌표를 고치지 말고(D-61) 여기 한 곳에서 맞춘다: 몸통의 경계 상자를 재서
    음수 쪽으로 나가면 **내용을 밀고**, 모자라면 viewBox 를 **넓힌다**.

    ⚠️ `<g transform>` 로 못 민다 — `sanitize_svg` 가 `transform` 을 막는다.
       그래서 좌표 숫자를 직접 옮긴다. 모르는 그리기 태그나 상대 경로 명령이 오면
       **조용히 지나가지 않고 예외**를 낸다(못 옮긴 것이 잘려도 아무도 모른다).
    """
    box = _body_bbox(body)
    # 🔴 **글자는 따로 본다.** `_body_bbox` 는 `<text>` 를 닻점 하나로 세므로,
    #    글자가 지면 밖으로 나가도 viewBox 가 안 넓어지고 **에러도 안 난다** —
    #    실측으로 `12 cm` 의 `1` 이 왼쪽으로 5.24단위 잘려 나가고 있었다
    #    (원장님 지적 2026-08-28, `netCuboid` 계열).
    #
    #    ⚠️ 다만 글자에는 **여백(FIT_PAD)을 요구하지 않는다.** 요구하면 가장자리에
    #       딱 붙여 놓은 축 이름표(x=0)가 밀려 그림 전체가 넓어지고, 폭을 박는
    #       kind(통계·좌표평면)가 「폭이 벌어졌다」로 던진다(실측 240 → 243).
    #       글자에 필요한 것은 **안 잘리는 것**이지 여백이 아니다.
    tbox = _text_extent(body, label_metrics)
    if box is not None or tbox is not None:
        gx0, gy0, gx1, gy1 = box if box is not None else (FIT_PAD, FIT_PAD, 0.0, 0.0)
        tx0, ty0, tx1, ty1 = tbox if tbox is not None else (0.0, 0.0, 0.0, 0.0)
        dx = max(0.0, FIT_PAD - gx0, -tx0)
        dy = max(0.0, FIT_PAD - gy0, -ty0)
        if dx or dy:
            body = _shift_body(body, dx, dy)
        w = max(w + dx, gx1 + dx + FIT_PAD, tx1 + dx)
        h = max(h + dy, gy1 + dy + FIT_PAD, ty1 + dy)
    return _svg_raw(w, h, body)


def _svg_raw(w: float, h: float, body: str) -> str:
    return (
        f'<svg viewBox="0 0 {_n(w)} {_n(h)}" xmlns="http://www.w3.org/2000/svg">'
        f"{body}</svg>"
    )


_NUM = r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?"
_TAG_RE = re.compile(r"<([a-zA-Z][\w:-]*)((?:\s+[\w:-]+=\"[^\"]*\")*)\s*/?>")
_ATTR_RE = re.compile(r"([\w:-]+)=\"([^\"]*)\"")
_PATH_TOKEN_RE = re.compile(rf"[A-Za-z]|{_NUM}")
_NUM_PAIR_RE = re.compile(rf"({_NUM})[ ,]+({_NUM})")
# 좌표를 갖는 태그. `text` 는 **닻점만** 센다 — 글꼴 폭은 여기서 알 수 없다.
# 라벨은 measured() 가 스스로 바깥으로 밀고, kind 가 그만큼 여백을 잡는다.
_GEOM_TAGS = frozenset({"rect", "circle", "ellipse", "line", "polygon", "polyline", "path", "text"})
_IGNORED_TAGS = frozenset({"svg", "g", "defs", "title", "desc", "tspan"})
# 절대 명령만 쓴다. 상대(소문자)는 안 만들고, 오면 예외로 드러낸다.
_PATH_ARGC = {"M": 2, "L": 2, "T": 2, "H": 1, "V": 1, "C": 6, "S": 4, "Q": 4, "A": 7, "Z": 0}


def _body_bbox(body: str) -> tuple[float, float, float, float] | None:
    pts: list[tuple[float, float]] = []
    for tag, attrs in _iter_tags(body):
        pts.extend(_tag_points(tag, attrs))
    if not pts:
        return None
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def _text_extent(
    body: str, label_metrics: Mapping[str, list[float]] | None,
) -> tuple[float, float, float, float] | None:
    """그려진 글자 전체의 경계. 자는 `_text_bboxes` **하나**뿐이다."""
    rows = _text_bboxes(body, label_metrics)
    if not rows:
        return None
    return (
        min(r[0] for r in rows),
        min(r[1] for r in rows),
        max(r[2] for r in rows),
        max(r[3] for r in rows),
    )


def _iter_tags(body: str):
    for m in _TAG_RE.finditer(body):
        tag = m.group(1)
        if tag in _IGNORED_TAGS:
            continue
        if tag not in _GEOM_TAGS:
            raise ValueError(f"경계 상자를 잴 수 없는 태그입니다: {tag}")
        yield tag, dict(_ATTR_RE.findall(m.group(2)))


def _f(attrs: Mapping[str, str], key: str, default: float = 0.0) -> float:
    raw = attrs.get(key)
    return default if raw is None else float(raw)


def _tag_points(tag: str, attrs: Mapping[str, str]) -> list[tuple[float, float]]:
    if tag == "rect":
        x, y = _f(attrs, "x"), _f(attrs, "y")
        return [(x, y), (x + _f(attrs, "width"), y + _f(attrs, "height"))]
    if tag in ("circle", "ellipse"):
        cx, cy = _f(attrs, "cx"), _f(attrs, "cy")
        rx = _f(attrs, "r") or _f(attrs, "rx")
        ry = _f(attrs, "r") or _f(attrs, "ry")
        return [(cx - rx, cy - ry), (cx + rx, cy + ry)]
    if tag == "line":
        return [
            (_f(attrs, "x1"), _f(attrs, "y1")),
            (_f(attrs, "x2"), _f(attrs, "y2")),
        ]
    if tag in ("polygon", "polyline"):
        return [
            (float(a), float(b)) for a, b in _NUM_PAIR_RE.findall(attrs.get("points", ""))
        ]
    if tag == "path":
        return _path_points(attrs.get("d", ""))
    return [(_f(attrs, "x"), _f(attrs, "y"))]


def _bezier_extrema(p0: float, ctrl: list[float], p1: float) -> list[float]:
    """한 축의 베지에 극값 — 제어점을 그대로 담으면 measured() 곡선이 실제보다
    두 배 부풀어 쓸데없는 여백이 생긴다(제어점은 곡선이 닿지 않는 자리다)."""
    out = [p0, p1]
    if len(ctrl) == 1:
        den = p0 - 2 * ctrl[0] + p1
        ts = [] if abs(den) < 1e-12 else [(p0 - ctrl[0]) / den]
        for t in ts:
            if 0 < t < 1:
                out.append((1 - t) ** 2 * p0 + 2 * (1 - t) * t * ctrl[0] + t * t * p1)
        return out
    c0, c1 = ctrl
    a = -p0 + 3 * c0 - 3 * c1 + p1
    b = 2 * (p0 - 2 * c0 + c1)
    c = c0 - p0
    roots: list[float] = []
    if abs(a) < 1e-12:
        if abs(b) > 1e-12:
            roots.append(-c / b)
    else:
        disc = b * b - 4 * a * c
        if disc >= 0:
            sq = math.sqrt(disc)
            roots += [(-b + sq) / (2 * a), (-b - sq) / (2 * a)]
    for t in roots:
        if 0 < t < 1:
            out.append(
                (1 - t) ** 3 * p0
                + 3 * (1 - t) ** 2 * t * c0
                + 3 * (1 - t) * t * t * c1
                + t**3 * p1
            )
    return out


def _arc_points(
    p0: tuple[float, float], rx: float, ry: float, large: float, sweep: float, p1: tuple[float, float]
) -> list[tuple[float, float]]:
    """호의 극값. 우리는 회전 없는 **정원** 호만 그린다 — 그 경우만 정확히 풀고,
    그 밖은 반지름만큼 넉넉히 잡는다(넘치는 쪽이 잘리는 쪽보다 낫다)."""
    if abs(rx - ry) > 1e-9 or rx <= 0:
        return [
            (p0[0] - rx, p0[1] - ry),
            (p0[0] + rx, p0[1] + ry),
            (p1[0] - rx, p1[1] - ry),
            (p1[0] + rx, p1[1] + ry),
        ]
    mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
    dx, dy = (p1[0] - p0[0]) / 2, (p1[1] - p0[1]) / 2
    d2 = dx * dx + dy * dy
    hh = max(0.0, rx * rx - d2)
    k = math.sqrt(hh / d2) if d2 > 0 else 0.0
    # SVG 끝점→중심 변환: c' = ±(y', −x'), x'y' 는 (p0−p1)/2 다. (p1−p0) 로 잡으면
    # 부호가 통째로 뒤집혀 중심이 반대편에 앉는다 — 분수 원 viewBox 가 112 → 264 가 됐다.
    sign = 1.0 if (large != sweep) else -1.0
    cx, cy = mx - sign * k * dy, my + sign * k * dx
    a0 = math.atan2(p0[1] - cy, p0[0] - cx)
    a1 = math.atan2(p1[1] - cy, p1[0] - cx)
    if sweep:
        while a1 < a0:
            a1 += 2 * math.pi
    else:
        while a1 > a0:
            a1 -= 2 * math.pi
    out = [p0, p1]
    for q in range(-4, 9):
        ang = q * math.pi / 2
        if min(a0, a1) - 1e-9 <= ang <= max(a0, a1) + 1e-9:
            out.append((cx + rx * math.cos(ang), cy + rx * math.sin(ang)))
    return out


def _path_points(d: str) -> list[tuple[float, float]]:
    out: list[tuple[float, float]] = []
    cur = (0.0, 0.0)
    for cmd, args in _walk_path(d):
        if cmd == "Z":
            continue
        if cmd == "H":
            cur = (args[0], cur[1])
            out.append(cur)
        elif cmd == "V":
            cur = (cur[0], args[0])
            out.append(cur)
        elif cmd in ("M", "L", "T"):
            for i in range(0, len(args), 2):
                cur = (args[i], args[i + 1])
                out.append(cur)
        elif cmd in ("Q", "S", "C"):
            cx_ctrl = [args[0]] if cmd != "C" else [args[0], args[2]]
            cy_ctrl = [args[1]] if cmd != "C" else [args[1], args[3]]
            end = (args[2], args[3]) if cmd != "C" else (args[4], args[5])
            # 축마다 따로 극값을 낸다 — 상자는 x·y 를 독립으로 합치므로 짝은 상관없다.
            xs = _bezier_extrema(cur[0], cx_ctrl, end[0])
            ys = _bezier_extrema(cur[1], cy_ctrl, end[1])
            out += [(x, cur[1]) for x in xs] + [(cur[0], y) for y in ys]
            cur = end
        elif cmd == "A":
            end = (args[5], args[6])
            out += _arc_points(cur, args[0], args[1], args[3], args[4], end)
            cur = end
    return out


def _walk_path(d: str):
    tokens = _PATH_TOKEN_RE.findall(d)
    i = 0
    cmd = ""
    while i < len(tokens):
        tok = tokens[i]
        if tok.isalpha():
            cmd = tok
            i += 1
            if cmd not in _PATH_ARGC:
                raise ValueError(f"모르는 경로 명령입니다: {cmd}")
        if not cmd:
            raise ValueError("경로가 명령 없이 시작합니다")
        argc = _PATH_ARGC[cmd]
        if argc == 0:
            yield cmd, []
            continue
        args = [float(t) for t in tokens[i : i + argc]]
        if len(args) < argc:
            raise ValueError(f"경로 명령 {cmd} 의 인자가 모자랍니다")
        i += argc
        yield cmd, args
        if cmd == "M":
            cmd = "L"


def _shift_body(body: str, dx: float, dy: float) -> str:
    def repl(m: re.Match[str]) -> str:
        tag = m.group(1)
        if tag in _IGNORED_TAGS:
            return m.group(0)
        if tag not in _GEOM_TAGS:
            raise ValueError(f"옮길 수 없는 태그입니다: {tag}")
        attrs = m.group(2)

        def one(a: re.Match[str]) -> str:
            key, val = a.group(1), a.group(2)
            if key in ("x", "x1", "x2", "cx"):
                return f'{key}="{_n(float(val) + dx)}"'
            if key in ("y", "y1", "y2", "cy"):
                return f'{key}="{_n(float(val) + dy)}"'
            if key == "points":
                moved = _NUM_PAIR_RE.sub(
                    lambda p: f"{_n(float(p.group(1)) + dx)},{_n(float(p.group(2)) + dy)}", val
                )
                return f'{key}="{moved}"'
            if key == "d":
                return f'{key}="{_shift_path(val, dx, dy)}"'
            return a.group(0)

        return m.group(0).replace(attrs, _ATTR_RE.sub(one, attrs), 1) if attrs else m.group(0)

    return _TAG_RE.sub(repl, body)


def _shift_path(d: str, dx: float, dy: float) -> str:
    out: list[str] = []
    for cmd, args in _walk_path(d):
        moved: list[float] = []
        if cmd == "H":
            moved = [args[0] + dx]
        elif cmd == "V":
            moved = [args[0] + dy]
        elif cmd == "A":
            moved = args[:5] + [args[5] + dx, args[6] + dy]
        else:
            moved = [a + (dx if i % 2 == 0 else dy) for i, a in enumerate(args)]
        out.append(cmd + " " + " ".join(_n(v) for v in moved) if moved else cmd)
    return " ".join(out)


def _n(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".")


def _esc(v: Any) -> str:
    return escape(str(v), quote=True)


def _dashed_polyline(
    pts: list[tuple[float, float]],
    dash: str,
    *,
    stroke: str = INK,
    sw: float = 1.3,
) -> str:
    """치수가 아닌 점선을 짧은 실선 조각으로 그린다.

    `measured()` 의 inline `stroke-dasharray` 는 치수 판정기의 식별자다. 숨은 모서리·
    보조선까지 같은 표식을 쓰면 판정기가 둘을 구별할 수 없으므로, 보이는 무늬는
    유지하되 구조용 점선은 명시적인 조각들로 낸다.
    """
    pattern = [float(v) for v in dash.split()]
    if not pattern or any(v <= 0 for v in pattern):
        raise ValueError("dash 는 양수 길이 목록이어야 합니다")
    if len(pattern) % 2:
        pattern *= 2
    out: list[str] = []
    pi = 0
    remain = pattern[0]
    drawing = True
    for a, b in zip(pts, pts[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]
        length = math.hypot(dx, dy)
        if length <= 1e-9:
            continue
        at = 0.0
        while at < length - 1e-9:
            take = min(remain, length - at)
            if drawing and take > 1e-9:
                t0, t1 = at / length, (at + take) / length
                x0, y0 = a[0] + dx * t0, a[1] + dy * t0
                x1, y1 = a[0] + dx * t1, a[1] + dy * t1
                out.append(
                    f'<line x1="{_n(x0)}" y1="{_n(y0)}" x2="{_n(x1)}" y2="{_n(y1)}" '
                    f'stroke="{_esc(stroke)}" stroke-width="{_n(sw)}"/>'
                )
            at += take
            remain -= take
            if remain <= 1e-9:
                pi = (pi + 1) % len(pattern)
                remain = pattern[pi]
                drawing = pi % 2 == 0
    return "".join(out)


def _circle(x, y, radius, fill="none", *, tone=None):
    tone_attr = f' data-figure-tone="{tone}"' if tone else ""
    return (f'<circle cx="{_n(x)}" cy="{_n(y)}" r="{_n(radius)}" fill="{fill}" '
            f'stroke="{INK}" stroke-width="1.4"{tone_attr}/>')


def _rect(
    x: float,
    y: float,
    w: float,
    h: float,
    *,
    rx: float = 0,
    fill: str = PAPER,
    stroke: str = INK,
    sw: float = 1.3,
    dash: str | None = None,
) -> str:
    d = f' stroke-dasharray="{_esc(dash)}"' if dash else ""
    return (
        f'<rect x="{_n(x)}" y="{_n(y)}" width="{_n(w)}" height="{_n(h)}" '
        f'rx="{_n(rx)}" fill="{fill}" stroke="{stroke}" stroke-width="{_n(sw)}"{d}/>'
    )


def _text(
    x: float,
    y: float,
    t: Any,
    *,
    size: float = 14,
    anchor: str = "middle",
    weight: str = "700",
    baseline: str = "middle",
    muted: bool = False,
) -> str:
    paint = MUTED_TEXT_PAINT if muted else f'fill="{INK}"'
    return (
        f'<text x="{_n(x)}" y="{_n(y)}" {paint} font-size="{_n(size)}" '
        f'font-family="Batang, serif" font-weight="{weight}" text-anchor="{anchor}" '
        f'dominant-baseline="{baseline}">{_esc(t)}</text>'
    )


def _diagonal_offsets(lo: float, hi: float, gap: float):
    step = gap * math.sqrt(2.0)
    c = (math.floor(lo / step) + 1) * step
    while c < hi:
        yield c
        c += step


def _diagonal_hatch(x: float, y: float, w: float, h: float, gap: float) -> str:
    """Clip the diagonals to a rectangle, sharing their phase across the figure."""
    segments = []
    for c in _diagonal_offsets(x + y, x + w + y + h, gap):
        lo, hi = max(x, c - (y + h)), min(x + w, c - y)
        if hi - lo > 0.3:
            segments.append(f"M{_n(lo)} {_n(c - lo)} L{_n(hi)} {_n(c - hi)}")
    return " ".join(segments)


# 13pt 글자 폭 **상한** — 실측 「바닐라」 39.72/3 = 13.24(한글), 숫자 7.99.
# 라틴·괄호는 숫자보다도 좁아서(「(개)」 23.54 = 한글 13.24 + 괄호 둘 10.3) 8.0 이면 넉넉하다.
# 잘림을 막는 용도라 **상한이면 맞다** — 다만 너무 헐거우면 배치에서 폭을 낭비하므로
# 한글과 나머지를 나눈다(모두 한글로 치면 「(개)」가 39.7 로 16단위 부풀었다).
#
# ⚠️ **여기가 한 곳이다.** 표 열 폭(`_table`)과 그래프 라벨(`elem_advanced`)이 같은 자를
#    써야 한다 — 두 벌이 되면 한쪽만 고쳐진다(2026-08-18 「같은 규칙을 쓰는 자리가 둘이면
#    한 숫자를 두 곳이 쓰게 하라」). elem_advanced 는 이것을 import 한다.
HANGUL_W_13 = 13.24
ASCII_W_13 = 8.0

# ── 글자 폭 표는 **MathJax 에서 뽑는다** (2026-08-28) ───────────────────────
#
# 🔴 위 `ASCII_W_13 = 8.0`(= 0.6154em) 은 **한 값**이었다. 그런데 지면을 그리는
#    것은 이제 MathJax 이고, 그 글꼴에서 **34종이 그 값보다 넓다** — `M` 1.71배 ·
#    `m` 1.43배 · `+` 1.26배. 어림이 실제보다 좁으면 배치기는 「자리가 남는다」고
#    판단하고 지면에서는 라벨이 **잘린다**(실측: `12 cm` 의 `1` 이 왼쪽으로
#    5.24단위 나갔다 — 원장님 지적 2026-08-28).
#
#    그래서 손으로 정한 한 값을 버리고 **정본에서 뽑은 표**를 쓴다
#    (`scripts/qa/build-label-width-table.ts` 가 굽는다). 표를 못 읽으면 옛 값으로
#    물러서되 **조용히 넘어가지 않는다** — 그 자리가 곧 잘림이기 때문이다.
_WIDTHS_PATH = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)),
                            "label-widths.json")
_WIDTH_TABLE: dict | None = None


def _width_table() -> dict:
    global _WIDTH_TABLE
    if _WIDTH_TABLE is None:
        try:
            with io.open(_WIDTHS_PATH, encoding="utf-8") as fh:
                _WIDTH_TABLE = _json.load(fh)
        except Exception:  # 표가 없으면 옛 어림 — 다만 상한이 아니다.
            _WIDTH_TABLE = {}
    return _WIDTH_TABLE


def _label_w_max(text: str, size: float = 13.0) -> float:
    """글자 폭 **상한**. 지면을 그리는 MathJax 에서 뽑은 표로 잰다.

    ⚠️ 「가운데 낀 이항 연산자」는 앞뒤에 여백을 얻는다(TeX 규칙) — 그 항이 없으면
       `x°-9°` 가 16.3% 좁게 나온다. 표에 실린 `opSpace` 를 그대로 쓴다.
    """
    # 🔴 **한글이 한 글자라도 있으면 MathJax 가 그 라벨을 조판하지 않는다** —
    #    TeX 글꼴에 글리프가 없어서다(`mathjaxLabel.ts` 의 `CJK_RE` 와 같은 규칙).
    #    그러면 지면을 그리는 것은 브라우저의 Batang 이므로 **MathJax 표를 대면
    #    엉뚱한 자로 재는 것**이다. 실측으로 `A반` 이 1.8단위 부풀어 상자그림이
    #    240 한계를 넘고 던졌다(2026-08-28). 그 라벨은 옛 실측 어림 그대로 잰다.
    #
    #    ⚠️ 「조판되나」의 판정이 여기와 `mathjaxLabel.ts` 두 곳에 있다. 한쪽만
    #       바꾸면 자와 그림이 갈라진다 — 바꿀 때는 둘 다 본다.
    #    ⚠️ 표에 실린 글자는 U+1100 위라도 MathJax 가 조판한다 — 영어 도표의 글월 부호
    #       (’ ‐ – —, `mathjaxLabel.ts` 의 `PROSE_MARKS`)가 그렇다(2026-12-08). 지금 표에서
    #       U+1100 위의 글자는 그 여섯뿐이라 수학 라벨의 판정은 그대로다.
    table = _width_table()
    widths = table.get("widths")
    if not widths or any(ord(ch) >= 0x1100 and ch not in widths for ch in text):
        scale = size / 13.0
        return scale * sum(
            HANGUL_W_13 if ord(ch) >= 0x1100 else ASCII_W_13 for ch in text
        )
    default = float(table.get("default", ASCII_W_13 / 13.0))
    ops = set(table.get("operators", ()))
    op_space = float(table.get("opSpace", 0.0))
    chars = list(text)
    total = 0.0
    for ch in chars:
        total += float(widths.get(ch, default))
    for i in range(1, len(chars) - 1):
        if chars[i] in ops:
            total += op_space
    return total * size * float(table.get("safety", 1.0))


_TEXT_TAG_RE = re.compile(r"<text\b([^>]*)>(.*?)</text>", re.S)


def _text_bboxes(
    body: str, label_metrics: Mapping[str, list[float]] | None = None,
) -> list[tuple[float, float, float, float, str]]:
    """그려진 `<text>` 의 **경계 상자**들. `_body_bbox` 는 닻점만 세므로 여기가 그 몫이다.

    🔴 이것이 「그림이 잘린다」의 뿌리다 — `_svg` 는 글자를 **점 하나**로 보고
       viewBox 를 맞춘다(그 함수 위 `_GEOM_TAGS` 주석이 그렇게 적어 두었다).
       그래서 축 단위 이름표(`(점)`)가 프레임 밖으로 반쯤 나가도 **아무 에러가 안 난다**
       (원장님 지적 2026-08-25, `J30702-A03-002`·`A04-002`).

    폭은 `_label_w_max`(상한)를 쓴다 — 자리를 미리 빼는 부르는 쪽과 **같은 자**여야
    「부르는 쪽은 넉넉히 뺐는데 검사는 좁게 재서 통과」가 안 생긴다.
    """
    out: list[tuple[float, float, float, float, str]] = []
    for match in _TEXT_TAG_RE.finditer(body):
        attrs = dict(_ATTR_RE.findall(match.group(1)))
        text = re.sub(r"<[^>]+>", "", match.group(2))
        if not text.strip():
            continue
        size = float(attrs.get("font-size", 13.0))
        x = float(attrs.get("x", 0.0))
        y = float(attrs.get("y", 0.0))
        metric = label_metrics.get(unescape(text)) if label_metrics else None
        width = metric[0] * size if metric else _label_w_max(text, size)
        anchor = attrs.get("text-anchor", "start")
        x0 = x - width if anchor == "end" else x - width / 2.0 if anchor == "middle" else x
        if attrs.get("dominant-baseline") in ("middle", "central"):
            y0, y1 = y - size * 0.56, y + size * 0.56
        else:
            y0, y1 = y - size * 0.85, y + size * 0.25
        if metric:
            y0 = min(y0, y - metric[1] * size)
            # Centered MathJax labels place the baseline a partial em below the anchor.
            y1 = max(y1, y + (metric[2] + 0.4) * size)
        out.append((x0, y0, x0 + width, y1, text))
    return out


def _arrow_down(x: float, y0: float, y1: float) -> str:
    return (
        f'<line x1="{_n(x)}" y1="{_n(y0)}" x2="{_n(x)}" y2="{_n(y1 - 4)}" '
        f'stroke="{INK}" stroke-width="1.2"/>'
        f'<polygon points="{_n(x - 3.5)},{_n(y1 - 6)} {_n(x + 3.5)},{_n(y1 - 6)} '
        f'{_n(x)},{_n(y1)}" fill="{INK}"/>'
    )


def _arrow_up(x: float, y_from: float, y_to: float) -> str:
    """아래 상자(y_from)에서 위 상자(y_to)로. 꼭짓점 y 가 더 작다."""
    return (
        f'<line x1="{_n(x)}" y1="{_n(y_from)}" x2="{_n(x)}" y2="{_n(y_to + 4)}" '
        f'stroke="{INK}" stroke-width="1.2"/>'
        f'<polygon points="{_n(x - 3.5)},{_n(y_to + 6)} {_n(x + 3.5)},{_n(y_to + 6)} '
        f'{_n(x)},{_n(y_to)}" fill="{INK}"/>'
    )


def _arrow_right(x0: float, x1: float, y: float, *, dashed: bool = False) -> str:
    dash = ' stroke-dasharray="3 2"' if dashed else ""
    return (
        f'<line x1="{_n(x0)}" y1="{_n(y)}" x2="{_n(x1 - 4)}" y2="{_n(y)}" '
        f'stroke="{INK}" stroke-width="1.2"{dash}/>'
        f'<polygon points="{_n(x1 - 6)},{_n(y - 3.5)} {_n(x1 - 6)},{_n(y + 3.5)} '
        f'{_n(x1)},{_n(y)}" fill="{INK}"/>'
    )


def _length_mark(
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    label: str,
    *,
    off: float = -10.0,
    fs: float = 11,
    t: float = 0.5,
) -> str:
    """길이 치수 — 도형 엔진 `measured()` 와 같다.

    점선(`6 4`)이 잰 두 점에 닿고, 라벨은 곡선 정점에서 흰 halo 로 배경 처리한다
    (`core.figure_svg.measured` / `dim_label`). 여기서 다시 그리지 않는다.
    t 는 선분 위 위치(0.5=중점). 교차점에 묻히면 밖으로 빼거나 t 를 옮긴다.
    """
    from core.figure_svg import measured

    return measured(x0, y0, x1, y1, off, str(label), fs=fs, t=t)


# 엔진 5차(2026-12-09, 초3 2-6-2): 글 카드 여러 줄 · 글자 크기 · 위 제목 · 오른쪽 표. 없으면 옛 바이트 그대로.
CARDS_GRID_KEYS = frozenset({"perRow", "size", "title", "beside", "besideBelow"})


def _number_cards_grid(spec: Mapping[str, Any]) -> str:
    cards = [str(c) for c in spec["cards"]]
    if len(cards) > 40:
        raise ValueError("cards 는 40장까지입니다")
    per = spec.get("perRow", len(cards))
    fs = spec.get("size", 13)
    if type(per) is not int or not 1 <= per <= 12:
        raise ValueError("perRow 는 한 줄의 카드 수 1~12 입니다")
    if not isinstance(fs, (int, float)) or isinstance(fs, bool) or not 9 <= fs <= 18:
        raise ValueError("size 는 글자 크기 9~18 입니다")
    pad, gap = 8.0, 5.0
    cw = max(_label_w_max(c, fs) for c in cards) + 10
    ch = fs + 14
    parts: list[str] = []
    top = pad
    if spec.get("title"):
        if not isinstance(spec["title"], str) or "$" in spec["title"]:
            raise ValueError("title 은 글 한 줄입니다 — 수는 $ 없이(조판하지 않는 글자 라벨)")
        parts.append(_text(pad, pad + 8, spec["title"], size=12, anchor="start", weight="400"))
        top += 22
    rows = (len(cards) + per - 1) // per
    for i, c in enumerate(cards):
        r, k = divmod(i, per)
        x, y = pad + k * (cw + gap), top + r * (ch + gap)
        parts.append(_rect(x, y, cw, ch, rx=3, sw=1.2))
        parts.append(_text(x + cw / 2, y + ch / 2, c, size=fs, weight="400"))
    right = pad + per * cw + (per - 1) * gap
    bottom = top + rows * ch + (rows - 1) * gap
    if "beside" in spec:
        table = spec["beside"]
        if not isinstance(table, Mapping) or table.get("kind") != "table":
            raise ValueError("beside 는 elem-1 표(kind table) 하나입니다")
        svg = render_elementary({"version": "elem-1", **table})
        m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
        tw, th = float(m.group(1)), float(m.group(2))
        inner = re.sub(r"^<svg[^>]*>", "", svg)[: -len("</svg>")]
        below = spec.get("besideBelow", False)
        if not isinstance(below, bool):
            raise ValueError("besideBelow 는 true 또는 false 입니다")
        if below:
            # 폭이 모자라면 표를 카드 아래 가운데로(6장 한 줄 + 표가 480 을 넘었다 — 초3 2-6-2 f1).
            parts.append(_shift_body(inner, max(pad, (right + pad - tw) / 2), bottom + 14))
            right = max(right, pad + tw)
            bottom += 14 + th
        else:
            parts.append(_shift_body(inner, right + 16, top))
            right += 16 + tw
            bottom = max(bottom, top + th)
    if right + pad > 480:
        raise ValueError(f"카드와 표가 폭 480 을 넘습니다({right + pad:.0f}) — perRow · size 를 줄이십시오")
    return _svg(right + pad, bottom + pad, "".join(parts))


def _number_cards(spec: Mapping[str, Any]) -> str:
    cards = spec["cards"]
    if not isinstance(cards, list) or not cards:
        raise ValueError("cards 는 비어 있지 않은 배열이어야 합니다")
    if CARDS_GRID_KEYS & set(spec):
        return _number_cards_grid(spec)
    w, h, gap = 36, 42, 10
    pad = 4
    total = pad * 2 + len(cards) * w + (len(cards) - 1) * gap
    parts = []
    x = pad
    for c in cards:
        parts.append(_rect(x, pad, w, h, rx=5, sw=1.6))
        parts.append(_text(x + w / 2, pad + h / 2, c, size=18))
        x += w + gap
    return _svg(total, h + pad * 2, "".join(parts))


def _place_value(spec: Mapping[str, Any]) -> str:
    counts = {
        "100": _count(spec["hundreds"]),
        "10": _count(spec["tens"]),
        "1": _count(spec["ones"]),
    }
    cw, ch, gap = 28, 22, 5
    rows = []
    y = 4
    max_w = 0
    for label, n in counts.items():
        x = 4
        row = []
        for _ in range(n):
            row.append(_rect(x, y, cw, ch, rx=3, sw=1.2))
            row.append(_text(x + cw / 2, y + ch / 2, label, size=10))
            x += cw + gap
        max_w = max(max_w, x)
        rows.extend(row)
        y += ch + gap
    return _svg(max(max_w, 40), y, "".join(rows))


def _count(v: Any) -> int:
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        raise ValueError("개수는 정수여야 합니다")
    n = int(v)
    if n < 0 or n > 20:
        raise ValueError("개수는 0 이상 20 이하여야 합니다")
    return n


def _hundred_grid(x: float, y: float, cell: float = 2.2) -> str:
    s = cell * 10
    parts = [_rect(x, y, s, s, sw=1.1, fill=FAINT)]
    for i in range(11):
        d = i * cell
        parts.append(
            f'<line x1="{_n(x + d)}" y1="{_n(y)}" x2="{_n(x + d)}" y2="{_n(y + s)}" '
            f'stroke="{INK}" stroke-width="0.5"/>'
        )
        parts.append(
            f'<line x1="{_n(x)}" y1="{_n(y + d)}" x2="{_n(x + s)}" y2="{_n(y + d)}" '
            f'stroke="{INK}" stroke-width="0.5"/>'
        )
    return "".join(parts)


def _ten_rod(x: float, y: float, cell: float = 2.2) -> str:
    return _rect(x, y, cell, cell * 10, sw=1.0, fill=FAINT)


def _one(x: float, y: float, cell: float = 2.2) -> str:
    return _rect(x, y, cell, cell, sw=0.9, fill=FAINT)


def _base10(spec: Mapping[str, Any]) -> str:
    """수 모형. rows:[{hundreds,tens,ones}] — 키가 그뿐이면 옛 그림(문제은행) 그대로.

    align:"place" 를 주면 자리 맞춤 그림이 된다:
    - 줄 사이 백 · 십 · 일(· 천)이 공통 열. heads:true 로 자리 머리. rows[].label(왼쪽) · note(오른쪽).
    - rows[].thousands 천 모형(정육면체, 앞면 = 백 모형). 백이 6개 이상이면 «두 줄에 5개씩».
    - rows[].new:{tens,ones,…} — 그 자리 마지막 n개는 새로 생긴 모형(옅은 채움 + 강조 테두리), 나머지는 흰 모형.
    - exchange:{from,to,label?,rows?} — 이웃 자리 바꾸기. 위로(ones→tens)는 rows 의 낱개 10개를 고리로 묶고
      첫 줄 to 칸에 점선 모형 1개, 아래로(tens→ones)는 첫 줄의 마지막 from 모형에서 점선 상자 속 10개로 화살표.
    - title · caption(글자 또는 배열) · then:{rows,title?,caption?} — 같은 축척의 오른쪽 장면과 가운데 화살표.
    - maxWidth(160~480) — 원고 size(240 · 340 · 480)에 맞춰 칸을 줄이고, 못 담으면 던진다.
    """
    if "layout" in spec or "below" in spec or "width" in spec or "label_metrics" in spec:
        if spec.get("layout") != "free" or set(spec) & ((B10_PLACE_KEYS - {"title"}) | {"equation"}):
            raise ValueError('width · below 는 layout:"free" 와 함께 쓰고, free 에는 align · heads · then · equation 을 '
                             '쓰지 않습니다')
        return _base10_free(spec)
    if any(k in spec for k in B10_PLACE_KEYS):
        if spec.get("align") != "place":
            raise ValueError('heads · title · caption · then · exchange · maxWidth 는 align:"place" 와 함께 씁니다')
        return _base10_place(spec)
    rows = spec["rows"]
    if not isinstance(rows, list) or not rows:
        raise ValueError("rows 는 비어 있지 않은 배열이어야 합니다")
    for row in rows:
        if isinstance(row, Mapping) and set(row) & (B10_ROW_KEYS - set(B10_ORDER[1:])):
            raise ValueError('rows 의 thousands · label · note · new 는 align:"place" 와 함께 씁니다')
    cell = 2.4
    pad = 8
    row_h = cell * 10 + 12
    boxes: list[str] = []
    bits: list[str] = []
    y = pad
    width = 120.0
    for row in rows:
        if not isinstance(row, Mapping):
            raise ValueError("rows 항목은 객체여야 합니다")
        h = _count(row.get("hundreds", 0))
        t = _count(row.get("tens", 0))
        o = _count(row.get("ones", 0))
        x = pad + 10
        gy = y + 6
        for _ in range(h):
            bits.append(_hundred_grid(x, gy, cell))
            x += cell * 10 + 6
        x += 4
        for _ in range(t):
            bits.append(_ten_rod(x, gy, cell))
            x += cell + 4
        x += 6
        for i in range(o):
            bits.append(_one(x, gy + i * (cell + 2), cell))
        width = max(width, x + 18)
        boxes.append(_rect(pad, y, width - pad, row_h, rx=6, sw=1.2, fill=PAPER))
        y += row_h + 8
    # 상자 폭을 최종 width 에 맞춘다 — 행마다 다시 그린다.
    y = pad
    boxes = []
    for _row in rows:
        boxes.append(_rect(pad, y, width - pad, row_h, rx=6, sw=1.2, fill=PAPER))
        y += row_h + 8
    parts = boxes + bits
    eq = spec.get("equation")
    if eq:
        parts.append(_text(width / 2, y + 10, eq, size=14))
        y += 24
    return _svg(width + pad, y + pad, "".join(parts))


# ── 수 모형 자리 맞춤 (`base10` + `align:"place"`) — 엔진 1차 2026-12-09 ────────────
#
# 초3 1-1 개념 원고의 그림 다섯 장이 옛 `base10` 으로는 안 됐다(문의 `e3/figures/1-1.md`):
# 두 줄의 십 · 일 시작점이 서로 다르고(112 vs 82), 낱개 8개가 줄 테두리를 넘었다(91.2 > 88).
# 옛 길은 **그대로 둔다** — 문제은행 SVG 가 그 길로 구워져 있다. 새 키는 이 함수만 탄다.
#
# - 열: 천 · 백 · 십 · 일을 **줄 사이 공통 열**에 둔다. 열 폭 = 그 열의 가장 넓은 줄.
# - 띠: 백 모형이 5개를 넘으면 두 줄(«두 줄에 5개씩»). 띠 높이는 그림 전체가 같다.
#   낱개는 5개씩 세로 묶음 — 묶음 높이 9칸 < 모형 길이 10칸이라 줄을 안 넘는다.
# - 묶어 바꾸기(`exchange`): 위로(낱개 10 → 윗자리 1)는 고리 + 화살표 + 점선 모형,
#   아래로(윗자리 1 → 낱개 10)는 화살표 + 점선 상자 속 10개. 화살표는 첫 줄 위로 굽는다.
# - 두 장면(`then`): 같은 축척(칸 크기)으로 오른쪽 칸에, 가운데 화살표.
# - 새로 생긴 모형(`rows[].new`)만 옅게 칠한다 — 그림에 `new` 가 있으면 나머지는 흰 모형.
# - 점선은 조각선(`_dashed_polyline`) — `stroke-dasharray` 는 치수 판정기의 표식이다.
B10_ORDER = ("thousands", "hundreds", "tens", "ones")
B10_HEAD = {"thousands": "천", "hundreds": "백", "tens": "십", "ones": "일"}
B10_ROW_KEYS = frozenset({"thousands", "hundreds", "tens", "ones", "label", "note", "new"})
B10_PLACE_KEYS = frozenset({"align", "heads", "title", "caption", "then", "exchange", "maxWidth", "emptyPlaces"})
B10_THEN_KEYS = frozenset({"title", "rows", "caption"})
B10_LABEL = 13.0
EMPH = "#a4384b"  # FigureSpec v2 `emphasis:1` 과 같은 색 — 지면은 `--tb-figure-emphasis` 로 바뀐다.
_CUBE_TOP = "#e8e8e3"
# 새로 생긴 모형의 채움. 흰 모형과 엔진 PNG 에서도 갈리게 FAINT 보다 짙다 — 밝기 0.84 라
# 지면 저장 단계(`conceptFigureSvg.lightFill`, 문턱 0.78)에서 `--tb-figure-fill` 로 바뀐다.
B10_NEW_FILL = "#d6d6d0"
_CUBE_SIDE = "#dadad4"


def _b10_lines(text_or_list: Any, key: str) -> list[str]:
    if text_or_list is None:
        return []
    items = [text_or_list] if isinstance(text_or_list, str) else text_or_list
    if not isinstance(items, list) or not all(isinstance(t, str) and t.strip() for t in items):
        raise ValueError(f"{key} 는 글자 또는 글자 배열이어야 합니다")
    return list(items)


def _b10_rows(rows: Any) -> list[dict[str, Any]]:
    if not isinstance(rows, list) or not rows:
        raise ValueError("rows 는 비어 있지 않은 배열이어야 합니다")
    out = []
    for row in rows:
        if not isinstance(row, Mapping):
            raise ValueError("rows 항목은 객체여야 합니다")
        extra = set(row) - B10_ROW_KEYS
        if extra:
            raise ValueError(f"rows 항목에 허용되지 않은 키: {', '.join(sorted(extra))}")
        counts = {p: _count(row.get(p, 0)) for p in B10_ORDER}
        if counts["thousands"] > 5:
            raise ValueError("천 모형은 5개까지입니다")
        new = row.get("new", {})
        if not isinstance(new, Mapping) or set(new) - set(B10_ORDER[1:]):
            raise ValueError("new 는 hundreds · tens · ones 개수 객체여야 합니다")
        new_counts = {p: _count(new.get(p, 0)) for p in B10_ORDER}
        for p in B10_ORDER:
            if new_counts[p] > counts[p]:
                raise ValueError(f"new.{p} 가 그 자리 모형 수보다 많습니다")
        for key in ("label", "note"):
            if key in row and not (isinstance(row[key], str) and row[key].strip()):
                raise ValueError(f"rows[].{key} 는 비어 있지 않은 글자여야 합니다")
        out.append({"counts": counts, "new": new_counts,
                    "label": row.get("label"), "note": row.get("note")})
    return out


def _b10_groups(row: Mapping[str, Any], place: str) -> list[list[Any]]:
    """한 줄 · 한 자리의 모형 무리: [개수, 모양]. 모양은 plain · new · dash · boxed."""
    n, k = row["counts"][place], row["new"][place]
    groups = [[n - k, "plain"], [k, "new"]] + row.get("extra", {}).get(place, [])
    return [g for g in groups if g[0] > 0]


def _b10_pack(place: str, groups: list[list[Any]], c: float, lines: int):
    """무리를 칸 안에 놓는다. 돌려주는 것: ([(x, y, w, h, 무리 번호, 모양)], 폭). 원점은 칸 왼쪽 위."""
    big = 10 * c
    items: list[tuple[float, float, float, float, int, str]] = []
    x = 0.0
    for gi, (count, style) in enumerate(groups):
        if place == "ones":
            blocks = math.ceil(count / 5)
            for b in range(blocks):
                col, line = divmod(b, lines)
                for j in range(min(5, count - b * 5)):
                    items.append((x + col * 2 * c, line * (big + 4) + j * 2 * c, c, c, gi, style))
            gw = (math.ceil(blocks / lines) - 1) * 2 * c + c
        elif place == "thousands":
            d = big * 0.5 * math.cos(math.radians(45))
            band = lines * big + (lines - 1) * 4
            top = max(0.0, (band - big - d) / 2)  # 띠 가운데 — 백 모형 두 줄 옆에서 위로 붙지 않게
            for i in range(count):
                items.append((x + i * (big + d + 6), top, big + d, big + d, gi, style))
            gw = count * (big + d + 6) - 6
        else:
            w, pitch = (big, big + 5) if place == "hundreds" else (c, c + 3)
            # 백은 «두 줄에 5개씩», 십은 10개 이상일 때만 5개씩 나눈다 — 십 6개가 3 · 3 으로
            # 갈리면 «맨 오른쪽 십 모형»이 아랫줄로 가 화살표가 모형을 가로지른다(1-1-3 f1).
            used = min(lines, math.ceil(count / 5)) if place == "hundreds" or count >= 10 else 1
            per = math.ceil(count / used)
            for i in range(count):
                line, col = divmod(i, per)
                items.append((x + col * pitch, line * (big + 4), w, big, gi, style))
            gw = (per - 1) * pitch + w
        x += gw + (6 if style == "boxed" or (gi + 1 < len(groups) and groups[gi + 1][1] == "boxed") else 4 * c / 2.4 + 2)
    width = x - (4 * c / 2.4 + 2) if groups else 0.0
    if groups and groups[-1][1] == "boxed":
        width = x - 6
    return items, max(width, 0.0)


def _b10_cube(x: float, y: float, big: float) -> str:
    from core.figure_solid import View

    d = big * 0.5 * math.cos(math.radians(45))
    view = View(0.5, 45, big, (x, y + big + d))

    def face(pts, fill):
        s = " ".join(f"{_n(px)},{_n(py)}" for px, py in (view(p) for p in pts))
        return f'<polygon points="{s}" fill="{fill}" stroke="{INK}" stroke-width="1" stroke-linejoin="round"/>'

    parts = [
        face([(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)], FAINT),
        face([(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)], _CUBE_TOP),
        face([(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)], _CUBE_SIDE),
    ]
    for i in range(1, 10):
        t = i / 10
        segs = [((t, 0, 0), (t, 0, 1)), ((0, 0, t), (1, 0, t)),      # 앞면
                ((t, 0, 1), (t, 1, 1)), ((1, 0, t), (1, 1, t))]      # 윗면 · 옆면의 깊이 방향 선
        if i % 2 == 0:
            # 깊이를 가르는 선은 둘에 하나 — 깊이가 앞면의 0.35 배라 열 줄이면 칠판에서 면이 뭉갰다(1-1-2 f3).
            segs += [((0, t, 1), (1, t, 1)), ((1, t, 0), (1, t, 1))]
        for a, b in segs:
            (x1, y1), (x2, y2) = view(a), view(b)
            parts.append(f'<line x1="{_n(x1)}" y1="{_n(y1)}" x2="{_n(x2)}" y2="{_n(y2)}" '
                         f'stroke="{INK}" stroke-width="0.3"/>')
    return "".join(parts)


def _b10_dashed_rect(x: float, y: float, w: float, h: float, dash: str) -> str:
    return _dashed_polyline([(x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y)], dash, sw=1.0)


def _b10_module(place: str, x: float, y: float, c: float, style: str, plain_fill: str) -> str:
    if place == "thousands":
        return _b10_cube(x, y, 10 * c)
    if style == "dash":
        w, h = {"hundreds": (10 * c, 10 * c), "tens": (c, 10 * c), "ones": (c, c)}[place]
        return _b10_dashed_rect(x, y, w, h, "2 1.6")
    fill = B10_NEW_FILL if style == "new" else plain_fill
    if style == "new":
        # 새로 생긴 모형 — 옅은 채움 + **강조색 테두리**. 십 · 일 모형은 폭이 0.5mm 남짓이라
        # 지면의 옅은 채움(18 %)만으로는 책 · 칠판 어디서도 안 갈렸다(1-1-4 f1 지면 실측).
        # `<rect>` 는 강조 표지를 못 받으므로(sanitize_svg) 테두리는 `<path>` 로 낸다.
        w, h = {"hundreds": (10 * c, 10 * c), "tens": (c, 10 * c), "ones": (c, c)}[place]
        grid = ""
        if place == "hundreds":
            for i in range(1, 10):
                dd = i * c
                grid += (f'<line x1="{_n(x + dd)}" y1="{_n(y)}" x2="{_n(x + dd)}" y2="{_n(y + h)}" '
                         f'stroke="{INK}" stroke-width="0.5"/>'
                         f'<line x1="{_n(x)}" y1="{_n(y + dd)}" x2="{_n(x + w)}" y2="{_n(y + dd)}" '
                         f'stroke="{INK}" stroke-width="0.5"/>')
        return (f'<path d="M{_n(x)} {_n(y)} L{_n(x + w)} {_n(y)} L{_n(x + w)} {_n(y + h)} L{_n(x)} {_n(y + h)} Z" '
                f'fill="{fill}" stroke="{EMPH}" stroke-width="1.1" data-figure-emphasis="1"/>' + grid)
    if place == "hundreds":
        s = c * 10
        parts = [_rect(x, y, s, s, sw=1.1, fill=fill)]
        for i in range(11):
            dd = i * c
            parts.append(f'<line x1="{_n(x + dd)}" y1="{_n(y)}" x2="{_n(x + dd)}" y2="{_n(y + s)}" '
                         f'stroke="{INK}" stroke-width="0.5"/>')
            parts.append(f'<line x1="{_n(x)}" y1="{_n(y + dd)}" x2="{_n(x + s)}" y2="{_n(y + dd)}" '
                         f'stroke="{INK}" stroke-width="0.5"/>')
        return "".join(parts)
    if place == "tens":
        return _rect(x, y, c, c * 10, sw=1.0, fill=fill)
    return _rect(x, y, c, c, sw=0.9, fill=fill)


def _union_outline(rects: list[tuple[float, float, float, float]]) -> list[list[tuple[float, float]]]:
    """축에 나란한 직사각형들의 합집합 둘레(시계 방향 꼭짓점 목록들)."""
    xs = sorted({v for r in rects for v in (r[0], r[2])})
    ys = sorted({v for r in rects for v in (r[1], r[3])})

    def covered(i: int, j: int) -> bool:
        if i < 0 or j < 0 or i >= len(xs) - 1 or j >= len(ys) - 1:
            return False
        cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
        return any(r[0] <= cx <= r[2] and r[1] <= cy <= r[3] for r in rects)

    edges: dict[tuple[float, float], tuple[float, float]] = {}
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            if not covered(i, j):
                continue
            x0, x1, y0, y1 = xs[i], xs[i + 1], ys[j], ys[j + 1]
            if not covered(i, j - 1):
                edges[(x0, y0)] = (x1, y0)
            if not covered(i + 1, j):
                edges[(x1, y0)] = (x1, y1)
            if not covered(i, j + 1):
                edges[(x1, y1)] = (x0, y1)
            if not covered(i - 1, j):
                edges[(x0, y1)] = (x0, y0)
    loops = []
    while edges:
        start, nxt = next(iter(edges.items()))
        pts = [start]
        edges.pop(start)
        while nxt != start:
            pts.append(nxt)
            nxt = edges.pop(nxt)
        # 한 직선 위의 가운데 점을 걷는다.
        clean = []
        for k, p in enumerate(pts):
            a, b = pts[k - 1], pts[(k + 1) % len(pts)]
            if (a[0] == p[0] == b[0]) or (a[1] == p[1] == b[1]):
                continue
            clean.append(p)
        loops.append(clean)
    return loops


def _rounded_path(pts: list[tuple[float, float]], r: float) -> str:
    n = len(pts)
    segs = []
    for k in range(n):
        p, a, b = pts[k], pts[k - 1], pts[(k + 1) % n]
        la = math.hypot(a[0] - p[0], a[1] - p[1])
        lb = math.hypot(b[0] - p[0], b[1] - p[1])
        rr = min(r, la / 2, lb / 2)
        p_in = (p[0] + (a[0] - p[0]) * rr / la, p[1] + (a[1] - p[1]) * rr / la)
        p_out = (p[0] + (b[0] - p[0]) * rr / lb, p[1] + (b[1] - p[1]) * rr / lb)
        segs.append((p_in, p, p_out))
    d = f"M{_n(segs[0][2][0])} {_n(segs[0][2][1])}"
    for k in range(1, n + 1):
        p_in, p, p_out = segs[k % n]
        d += f" L{_n(p_in[0])} {_n(p_in[1])} Q{_n(p[0])} {_n(p[1])} {_n(p_out[0])} {_n(p_out[1])}"
    return d + " Z"


def _b10_exchange(spec: Mapping[str, Any], rows: list[dict[str, Any]]) -> dict[str, Any] | None:
    ex = spec.get("exchange")
    if ex is None:
        return None
    if not isinstance(ex, Mapping) or set(ex) - {"from", "to", "label", "rows"}:
        raise ValueError("exchange 는 {from, to, label?, rows?} 객체여야 합니다")
    src, dst = ex.get("from"), ex.get("to")
    if src not in B10_ORDER or dst not in B10_ORDER or abs(B10_ORDER.index(src) - B10_ORDER.index(dst)) != 1:
        raise ValueError("exchange.from · to 는 이웃한 두 자리여야 합니다")
    if "thousands" in (src, dst):
        raise ValueError("exchange 는 백 · 십 · 일 사이만 그립니다 (천은 then 으로 두 장면)")
    label = ex.get("label")
    if label is not None and not (isinstance(label, str) and label.strip()):
        raise ValueError("exchange.label 은 비어 있지 않은 글자여야 합니다")
    up = B10_ORDER.index(dst) < B10_ORDER.index(src)
    if up:
        pick_rows = ex.get("rows", list(range(len(rows))))
        if not isinstance(pick_rows, list) or not all(isinstance(i, int) and 0 <= i < len(rows) for i in pick_rows):
            raise ValueError("exchange.rows 는 줄 번호 배열이어야 합니다")
        if sum(rows[i]["counts"][src] - rows[i]["new"][src] for i in pick_rows) < 10:
            raise ValueError("묶을 모형이 10개가 안 됩니다")
        rows[0].setdefault("extra", {}).setdefault(dst, []).append([1, "dash"])
    else:
        if "rows" in ex:
            raise ValueError("exchange.rows 는 묶어 올릴 때만 씁니다")
        if rows[0]["counts"][src] < 1:
            raise ValueError("첫 줄에 풀 모형이 없습니다")
        rows[0].setdefault("extra", {}).setdefault(dst, []).append([10, "boxed"])
        pick_rows = []
    return {"from": src, "to": dst, "label": label, "up": up, "rows": pick_rows}


def _b10_panel_layout(panel: dict[str, Any], c: float, lines: int, heads: bool, top_h: float):
    """한 장면의 모양을 잰다. 원점 (0,0) 기준 조각들과 폭 · 줄 띠 위치를 돌려준다."""
    rows = panel["rows"]
    big = 10 * c
    band = lines * big + (lines - 1) * 4
    if any(r["counts"]["thousands"] for r in rows):
        band = max(band, big * (1 + 0.5 * math.cos(math.radians(45))))
    empty = panel.get("empty", [])
    places = [p for p in B10_ORDER if any(_b10_groups(r, p) for r in rows) or p in empty]
    packs = {p: [_b10_pack(p, _b10_groups(r, p), c, lines) for r in rows] for p in places}
    col_w = {p: max([w for _items, w in packs[p]] + ([big * 0.7] if p in empty else [])) for p in places}
    inner, gap = 6.0, 10.0
    label_w = max([_label_w_max(r["label"], B10_LABEL) + 6 for r in rows if r["label"]] or [0.0])
    note_w = max([_label_w_max(r["note"], B10_LABEL) + 6 for r in rows if r["note"]] or [0.0])
    box_x = label_w
    col_x, x = {}, box_x + inner
    for p in places:
        col_x[p] = x
        x += col_w[p] + gap
    box_w = x - gap + inner - box_x
    row_h = band + 2 * inner
    row_y = [top_h + i * (row_h + 8) for i in range(len(rows))]
    width = box_x + box_w + note_w
    return {"places": places, "packs": packs, "col_x": col_x, "col_w": col_w, "box_x": box_x,
            "box_w": box_w, "row_y": row_y, "row_h": row_h, "inner": inner, "width": width,
            "bottom": row_y[-1] + row_h}


def _b10_draw_panel(panel, lay, c, ox, heads, ex, plain_fill, head_y):
    parts: list[str] = []
    rows = panel["rows"]
    picked: list[tuple[int, float, float, float, float]] = []
    anchors: dict[str, tuple[float, float]] = {}
    for ri, row in enumerate(rows):
        by = lay["row_y"][ri]
        bx = ox + lay["box_x"]
        parts.append(_rect(bx, by, lay["box_w"], lay["row_h"], rx=6, sw=1.2, fill=PAPER))
        if row["label"]:
            parts.append(_text(bx - 6, by + lay["row_h"] / 2, row["label"], size=B10_LABEL, anchor="end"))
        if row["note"]:
            parts.append(_text(bx + lay["box_w"] + 6, by + lay["row_h"] / 2, row["note"],
                               size=B10_LABEL, anchor="start"))
    band_h = lay["row_h"] - 2 * lay["inner"]
    for ri, row in enumerate(rows):
        gy = lay["row_y"][ri] + lay["inner"]
        for p in lay["places"]:
            items, _w = lay["packs"][p][ri]
            gx = ox + lay["col_x"][p]
            groups = _b10_groups(row, p)
            if not groups and p in panel.get("empty", []):
                parts.append(_rect(gx, gy, lay["col_w"][p], band_h, fill=_LIGHT_SHADES["light"], stroke="none", sw=0))
                parts.append(_b10_dashed_rect(gx, gy, lay["col_w"][p], band_h, "3 2"))
            taken = 0
            # 묶을 낱개는 **줄의 끝에서부터** 고른다 — 둘째 줄에서 한 개만 묶을 때
            # 묶음 둘레에 안 묶인 이웃이 끼지 않는다(1-1-1 f1 첫 시안).
            plain_items = [it for it in items if it[5] == "plain"]
            if ex and ex["up"] and p == ex["from"] and ri in ex["rows"]:
                for (x, y, w, h, _gi, _st) in reversed(plain_items):
                    if len(picked) < 10:
                        picked.append((ri, gx + x, gy + y, w, h))
            for (x, y, w, h, gi, style) in items:
                parts.append(_b10_module(p, gx + x, gy + y, c, style, plain_fill))
                if ex and ri == 0 and p == ex["to"] and style == "dash":
                    anchors["to"] = (gx + x + w / 2, gy + y)
                if ex and not ex["up"] and ri == 0 and p == ex["from"] and style == "plain":
                    anchors["from"] = (gx + x + w / 2, gy + y)  # 마지막 것이 남는다
                taken += 1
            for gi, (count, style) in enumerate(groups):
                if style != "boxed":
                    continue
                mine = [it for it in items if it[4] == gi]
                x0 = min(it[0] for it in mine) - 2.5
                y0 = min(it[1] for it in mine) - 2.5
                x1 = max(it[0] + it[2] for it in mine) + 2.5
                y1 = max(it[1] + it[3] for it in mine) + 2.5
                parts.append(_b10_dashed_rect(gx + x0, gy + y0, x1 - x0, y1 - y0, "3 2"))
                anchors["to"] = (gx + (x0 + x1) / 2, gy + y0)
    if ex and ex["up"]:
        m = 1.6
        rects = []
        by_row: dict[int, dict[float, list]] = {}
        for ri, x, y, w, h in picked:
            by_row.setdefault(ri, {}).setdefault(x, []).append((x, y, w, h))
        spans = []
        for ri in sorted(by_row):
            cols = by_row[ri]
            row_rects = []
            for x, cells in cols.items():
                row_rects.append((x - m, min(cy for _x, cy, _w, _h in cells) - m,
                                  x + cells[0][2] + m, max(cy + ch for _x, cy, _w, ch in cells) + m))
            rects.extend(row_rects)
            spans.append(row_rects)
        for a, b in zip(spans, spans[1:]):
            ax0, ax1 = min(r[0] for r in a), max(r[2] for r in a)
            bx0, bx1 = min(r[0] for r in b), max(r[2] for r in b)
            lo, hi = max(ax0, bx0), min(ax1, bx1)
            if hi - lo < 2 * m:
                lo, hi = b[0][0], b[0][2]
            rects.append((lo, max(r[3] for r in a), hi, min(r[1] for r in b)))
        loops = _union_outline(rects)
        if len(loops) != 1:
            raise ValueError("묶음 고리가 한 덩어리로 안 이어집니다")
        parts.append(f'<path d="{_rounded_path(loops[0], 2.5)}" fill="none" stroke="{EMPH}" '
                     f'stroke-width="1.3" data-figure-emphasis="1"/>')
        first = spans[0]
        anchors["from"] = ((min(r[0] for r in first) + max(r[2] for r in first)) / 2,
                           min(r[1] for r in first))
    if heads:
        for p in lay["places"]:
            parts.append(_text(ox + lay["col_x"][p] + lay["col_w"][p] / 2, head_y, B10_HEAD[p],
                               size=B10_LABEL))
    return parts, anchors


def _b10_arc(a: tuple[float, float], b: tuple[float, float], apex_y: float) -> str:
    (sx, sy), (tx, ty) = a, b
    cy = (4 * apex_y - (sy + ty) / 2) / 3
    tip = ty - 1
    return (
        f'<path d="M{_n(sx)} {_n(sy - 1)} C{_n(sx)} {_n(cy)} {_n(tx)} {_n(cy)} {_n(tx)} {_n(tip - 5)}" '
        f'fill="none" stroke="{INK}" stroke-width="1.2"/>'
        f'<polygon points="{_n(tx - 3.5)},{_n(tip - 6)} {_n(tx + 3.5)},{_n(tip - 6)} {_n(tx)},{_n(tip)}" '
        f'fill="{INK}"/>'
    )


# ── 수 모형 자유 배치 (`base10` + `layout:"free"`) — 엔진 5차 (C) 2026-12-09 ──────────
#
# 자리 맞춤(`align:"place"`)은 줄 사이 공통 열 · 백 6개부터 두 줄로 접기 · 낱개 세로 묶음이 규칙이라
# 초6 1-3(소수의 나눗셈)의 «판 여섯 장 한 줄 + 막대 아홉» · «판마다 점선 묶음» · «막대 서른을 열씩 세 무더기»
# · 아래의 빈 상자 · 병, 초4 1-1-1 의 «천 모형 열 개 한 줄 + 빈 자릿값 표»를 못 그렸다(문의 e4/figures/1-1.md ·
# e6/figures/1-3.md). 자유 배치는 **무리(group)를 왼쪽에서 오른쪽으로** 놓는다:
#   rows: [[무리 | {"arrow": true}, …], …] — 바깥 배열은 줄(위에서 아래로), 줄 안은 왼쪽부터.
#   무리: {model:"thousand"|"hundred"|"ten"|"one", count, perRow?, piles?, loose?, fill?, split?,
#          boxEach?, ring?, eachLabel?, label?:{text, side:"above"|"below", at?}}
#   below: {boxes:n} | {bottles:n} | {table:[열 머리, …]} — 그림 아래 가운데에 빈 자리.
# 칸 크기는 width(240 · 340 · 480, 기본 340)에 맞춰 줄인다(최대 4.4). 모형 부품은 자리 맞춤과 같다.
# 엔진 5차 2026-12-09(초3 2-2): model "plate" — 빈 접시(나눠 담을 자리) · zone — 무리 둘레 옅은 점선 자리 ·
# 맨 위 title(«$51\div3$»).
B10_FREE_MODELS = {"thousand": "thousands", "hundred": "hundreds", "ten": "tens", "one": "ones", "plate": "plate"}
B10_FREE_GROUP_KEYS = frozenset({"model", "count", "perRow", "piles", "loose", "fill", "split", "boxEach",
                                 "ring", "eachLabel", "label", "zone", "gap"})
B10_FREE_FILLS = {"light": FAINT, "medium": "#e2e2dc", "dark": "#cfcfc8"}


def _b10_free_group(g: Any, path: str) -> dict[str, Any]:
    if isinstance(g, Mapping) and set(g) == {"arrow"}:
        if g["arrow"] is not True:
            raise ValueError(f"{path}.arrow 는 true 여야 합니다")
        return {"arrow": True}
    _tape_object(g, path, {"model", "count"}, B10_FREE_GROUP_KEYS - {"model", "count"})
    if g["model"] not in B10_FREE_MODELS:
        raise ValueError(f"{path}.model 은 thousand · hundred · ten · one · plate 가운데 하나여야 합니다")
    count = g["count"]
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= 40:
        raise ValueError(f"{path}.count 는 1~40 정수여야 합니다")
    out: dict[str, Any] = {"place": B10_FREE_MODELS[g["model"]], "count": count}
    for key, hi in (("perRow", 40), ("piles", 8)):
        v = g.get(key, count if key == "perRow" else 1)
        if isinstance(v, bool) or not isinstance(v, int) or not 1 <= v <= hi:
            raise ValueError(f"{path}.{key} 는 1~{hi} 정수여야 합니다")
        out[key] = v
    if out["piles"] > 1 and (count % out["piles"] or "perRow" in g):
        raise ValueError(f"{path}.piles 는 count 를 나누어떨어지게 하고 perRow 와 같이 쓰지 않습니다")
    for key in ("loose", "boxEach", "ring", "zone"):
        if not isinstance(g.get(key, False), bool):
            raise ValueError(f"{path}.{key} 는 true 또는 false 여야 합니다")
        out[key] = g.get(key, False)
    if out["zone"]:
        if out["ring"]:
            raise ValueError(f"{path} 의 ring(실선 묶음)과 zone(점선 자리)은 하나만 씁니다")
        out["ring"] = True  # 자리 · 여백은 ring 과 같고 그리기만 점선이다.
    fill = g.get("fill", "light")
    if fill not in B10_FREE_FILLS:
        raise ValueError(f"{path}.fill 은 light · medium · dark 가운데 하나여야 합니다")
    out["fill"] = B10_FREE_FILLS[fill]
    split = g.get("split")
    if split is not None and not (split == "columns" and out["place"] == "hundreds"
                                  or split == "cells" and out["place"] == "tens"):
        raise ValueError(f'{path}.split 은 판의 "columns"(세로 금 진하게) · 막대의 "cells"(작은 칸 열) 만 됩니다')
    out["split"] = split
    # 선택 키 gap: 0 — 모형을 빈틈없이 붙인다(백 모형으로 만든 직사각형 — 초3 2-1-3 f1, 2026-12-09). 0 만 받는다.
    if "gap" in g and (isinstance(g["gap"], bool) or g["gap"] != 0 or not isinstance(g["gap"], int)):
        raise ValueError(f"{path}.gap 은 0 만 씁니다(빈틈없이 붙이기)")
    out["tight"] = "gap" in g
    if "eachLabel" in g:
        _validate_tape_label(g["eachLabel"], f"{path}.eachLabel")
    out["each"] = g.get("eachLabel")
    out["label"] = None
    if "label" in g:
        lab = g["label"]
        _tape_object(lab, f"{path}.label", {"text"}, {"side", "at"})
        _validate_tape_label(lab["text"], f"{path}.label.text")
        side = lab.get("side", "below")
        at = lab.get("at", 0)
        if side not in ("above", "below", "right") or isinstance(at, bool) or not isinstance(at, int) \
                or not 0 <= at < count:
            raise ValueError(f'{path}.label 의 side 는 above · below · right, at 은 0~{count - 1} 입니다')
        out["label"] = (lab["text"], side, at)
    return out


def _b10_free_items(g: dict[str, Any], c: float) -> tuple[list[tuple[float, float, float, float]], float, float]:
    """한 무리의 모형 자리(왼쪽 위 원점) · 폭 · 높이."""
    big = 10 * c
    place = g["place"]
    if place == "thousands":
        d = big * 0.5 * math.cos(math.radians(45))
        w = h = big + d
    else:
        w, h = {"hundreds": (big, big), "tens": (c, big), "ones": (c, c), "plate": (big * 0.9, big * 0.34)}[place]
    gap = {"thousands": 6, "hundreds": 5, "tens": 3, "ones": 3, "plate": 8}[place] * (2.2 if g["loose"] else 1)
    if g["boxEach"]:
        gap = max(gap, 12)
    if g.get("tight"):
        gap = 0
    pile_gap = max(3 * gap, 3 * c)
    per = g["count"] // g["piles"] if g["piles"] > 1 else g["perRow"]
    items = []
    for i in range(g["count"]):
        line, col = divmod(i, per) if g["piles"] == 1 else (0, i)
        x = col * (w + gap)
        if g["piles"] > 1:
            x += (i // per) * (pile_gap - gap)
        items.append((x, line * (h + (0 if g.get("tight") else max(gap, 8 if g["boxEach"] else 6))), w, h))
    gw = max(x + w for x, _, w, _ in items)
    gh = max(y + h for _, y, _, h in items)
    return items, gw, gh


def _b10_free_model(g: dict[str, Any], x: float, y: float, c: float) -> str:
    place = g["place"]
    if place == "plate":
        w, h = 9 * c, 3.4 * c
        cx, cy = x + w / 2, y + h / 2
        return (f'<ellipse cx="{_n(cx)}" cy="{_n(cy)}" rx="{_n(w / 2)}" ry="{_n(h / 2)}" fill="{PAPER}" '
                f'stroke="{INK}" stroke-width="1.3"/>'
                f'<ellipse cx="{_n(cx)}" cy="{_n(cy - h * 0.04)}" rx="{_n(w * 0.33)}" ry="{_n(h * 0.3)}" fill="none" '
                f'stroke="{INK}" stroke-width="0.9"/>')
    if place == "tens" and g["split"] == "cells":
        out = [_rect(x, y, c, 10 * c, sw=1.0, fill=g["fill"])]
        out += [_seg((x, y + k * c), (x + c, y + k * c), sw=0.6) for k in range(1, 10)]
        return "".join(out)
    body = _b10_module(place, x, y, c, "plain", g["fill"])
    if place == "hundreds" and g["split"] == "columns":
        body += "".join(_seg((x + k * c, y), (x + k * c, y + 10 * c), sw=1.1) for k in range(1, 10))
    return body


def _base10_free(spec: Mapping[str, Any]) -> str:
    metrics = spec.get("label_metrics", {})
    width = spec.get("width", 340)
    if width not in (240, 340, 480):
        raise ValueError("width 는 240 · 340 · 480 가운데 하나입니다")
    raw = spec["rows"]
    if not isinstance(raw, list) or not 1 <= len(raw) <= 4:
        raise ValueError('layout:"free" 의 rows 는 줄 1~4개 배열이고 줄마다 무리 배열입니다')
    lines = []
    for r, line in enumerate(raw):
        if not isinstance(line, list) or not 1 <= len(line) <= 8:
            raise ValueError(f"rows[{r}] 는 무리 1~8개 배열이어야 합니다")
        lines.append([_b10_free_group(g, f"rows[{r}][{i}]") for i, g in enumerate(line)])
        if all("arrow" in g for g in lines[-1]):
            raise ValueError(f"rows[{r}] 에 모형 무리가 없습니다")
    below = spec.get("below")
    if below is not None:
        if not isinstance(below, Mapping) or len(below) != 1 or next(iter(below)) not in ("boxes", "bottles", "table"):
            raise ValueError("below 는 {boxes:n} · {bottles:n} · {table:[열 머리…]} 가운데 하나입니다")
        key, val = next(iter(below.items()))
        if key == "table":
            if not isinstance(val, list) or not 1 <= len(val) <= 8 or not all(_vessel_label(v) for v in val):
                raise ValueError("below.table 은 열 머리 글자 1~8개입니다")
        elif isinstance(val, bool) or not isinstance(val, int) or not 1 <= val <= 10:
            raise ValueError(f"below.{key} 는 1~10 정수입니다")

    fs, pad, arrow_w, group_gap = 13.0, 10.0, 34.0, 14.0

    def lab_box(v):
        return _tape_label_layout(v, metrics, fs)

    def label_room(g, gw):
        """위 · 아래 라벨이 무리보다 넓으면 그만큼 양옆을 비운다 — 좁은 무리끼리 라벨이 겹쳤다(2026-12-09)."""
        if not g["label"] or g["label"][1] == "right":
            return 0.0
        return max(0.0, lab_box(g["label"][0])[0] + 8 - gw) / 2

    def line_width(line, c):
        total = 0.0
        for k, g in enumerate(line):
            gw = arrow_w if "arrow" in g else _b10_free_items(g, c)[1] + (12 if g["ring"] else 0)
            if "arrow" not in g:
                gw += 2 * label_room(g, gw)
            if "arrow" not in g and g["label"] and g["label"][1] == "right":
                gw += 6 + lab_box(g["label"][0])[0]
            total += gw + (group_gap if k else 0)
        return total

    c = 6.0
    avail = width - 2 * pad
    while c > 1.6 and max(line_width(line, c) for line in lines) > avail:
        c = round(c - 0.1, 2)
    if max(line_width(line, c) for line in lines) > avail:
        raise ValueError(f"모형이 많아 폭 {width} 에 담지 못합니다 — width 를 넓히거나 perRow 로 접으십시오")

    parts: list[str] = []
    y = pad
    if "title" in spec:
        _validate_tape_label(spec["title"], "title")
        b = lab_box(spec["title"])
        parts.extend(_tape_text_block(pad + avail / 2, y, b, fs))
        y += b[1] + 10
    for line in lines:
        dims = [None if "arrow" in g else _b10_free_items(g, c) for g in line]
        body_h = max(d[2] for d in dims if d)
        up = max([lab_box(g["each"])[1] + 4 + (6 if g["ring"] else 0) for g in line
                  if "arrow" not in g and g["each"]] +
                 [lab_box(g["label"][0])[1] + 5 for g in line if "arrow" not in g and g["label"]
                  and g["label"][1] == "above"] + [0])
        down = max([lab_box(g["label"][0])[1] + 6 for g in line if "arrow" not in g and g["label"]
                    and g["label"][1] == "below"] + [0])
        ring_pad = 6 if any("arrow" not in g and (g["ring"] or g["boxEach"]) for g in line) else 0
        top = y + up + ring_pad
        x = pad + (avail - line_width(line, c)) / 2
        for g, d in zip(line, dims):
            if d is None:
                ay = top + body_h / 2
                parts.append(_seg((x + 6, ay), (x + arrow_w - 9, ay), sw=1.3))
                parts.append(f'<polygon points="{_n(x + arrow_w - 4)},{_n(ay)} {_n(x + arrow_w - 11)},{_n(ay - 3.8)} '
                             f'{_n(x + arrow_w - 11)},{_n(ay + 3.8)}" fill="{INK}"/>')
                x += arrow_w + group_gap
                continue
            items, gw, gh = d
            room = label_room(g, gw + (12 if g["ring"] else 0))
            x += room
            ox = x + (6 if g["ring"] else 0)
            oy = top + (body_h - gh) / 2
            for k, (ix, iy, iw, ih) in enumerate(items):
                parts.append(_b10_free_model(g, ox + ix, oy + iy, c))
                if g["boxEach"]:
                    parts.append(_b10_dashed_rect(ox + ix - 4, oy + iy - 4, iw + 8, ih + 8, "3 2"))
                if g["each"]:
                    b = lab_box(g["each"])
                    parts.extend(_tape_text_block(ox + ix + iw / 2, oy + iy - 4 - b[1], b, fs))
            if g["ring"]:
                # 모형마다 붙은 위 라벨(«1000»)은 묶음 안에 든다 — 테두리가 글자를 지나지 않게.
                lift = lab_box(g["each"])[1] + 4 if g["each"] else 0
                if g["zone"]:
                    parts.append(f'<rect x="{_n(x)}" y="{_n(oy - 6 - lift)}" width="{_n(gw + 12)}" '
                                 f'height="{_n(gh + 12 + lift)}" rx="6" fill="none" stroke="#999999" '
                                 f'stroke-width="1" stroke-dasharray="4 3"/>')
                else:
                    parts.append(_rect(x, oy - 6 - lift, gw + 12, gh + 12 + lift, rx=8, sw=1.2, fill="none"))
            if g["label"]:
                text, side, at = g["label"]
                ix, iy, iw, ih = items[at]
                b = lab_box(text)
                # 위 · 아래 라벨은 줄의 머리 · 발치에 가지런히 — 무리 높이가 달라도 한 줄로 읽힌다.
                if side == "above":
                    parts.extend(_tape_text_block(ox + ix + iw / 2, top - ring_pad - 5 - b[1], b, fs))
                elif side == "below":
                    parts.extend(_tape_text_block(ox + ix + iw / 2, top + body_h + ring_pad + 6, b, fs))
                else:
                    parts.extend(_tape_text_block(ox + ix + iw + 6, oy + iy + ih / 2 - b[1] / 2, b, fs, left=True))
            x += gw + (12 if g["ring"] else 0) + group_gap + room
            if g["label"] and g["label"][1] == "right":
                x += 6 + lab_box(g["label"][0])[0]
        y = top + body_h + ring_pad + down + 14
    if below is not None:
        key, val = next(iter(below.items()))
        y += 4
        if key == "table":
            n = len(val)
            cw = min(56.0, (avail - 20) / n)
            x0 = pad + (avail - cw * n) / 2
            rh = 24.0
            parts.append(_rect(x0, y, cw * n, rh * 2, sw=1.2, fill="none"))
            parts.append(_seg((x0, y + rh), (x0 + cw * n, y + rh), sw=1.0))
            for k, head in enumerate(val):
                if k:
                    parts.append(_seg((x0 + k * cw, y), (x0 + k * cw, y + 2 * rh), sw=1.0))
                parts.append(_text(x0 + (k + 0.5) * cw, y + rh / 2, head, size=fs, weight="400"))
            y += 2 * rh
        else:
            n = val
            bw = min(44.0, (avail - (n - 1) * 10) / n)
            bh = bw * (0.8 if key == "boxes" else 1.5)
            x0 = pad + (avail - n * bw - (n - 1) * 10) / 2
            for k in range(n):
                bx = x0 + k * (bw + 10)
                if key == "boxes":
                    parts.append(_rect(bx, y, bw, bh, rx=2, sw=1.2, fill="none"))
                else:
                    neck = bw * 0.36
                    nx = bx + (bw - neck) / 2
                    sh = bh * 0.28
                    d = (f"M {_n(nx)} {_n(y)} H {_n(nx + neck)} V {_n(y + sh * 0.6)} "
                         f"Q {_n(bx + bw)} {_n(y + sh * 0.75)} {_n(bx + bw)} {_n(y + sh * 1.4)} "
                         f"V {_n(y + bh - 3)} Q {_n(bx + bw)} {_n(y + bh)} {_n(bx + bw - 3)} {_n(y + bh)} "
                         f"H {_n(bx + 3)} Q {_n(bx)} {_n(y + bh)} {_n(bx)} {_n(y + bh - 3)} "
                         f"V {_n(y + sh * 1.4)} Q {_n(bx)} {_n(y + sh * 0.75)} {_n(nx)} {_n(y + sh * 0.6)} Z")
                    parts.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="1.3" stroke-linejoin="round"/>')
            y += bh
        y += pad
    else:
        y = y - 14 + pad
    return _svg(width, y, "".join(parts), label_metrics=metrics)


def _base10_place(spec: Mapping[str, Any]) -> str:
    heads = spec.get("heads", False)
    if not isinstance(heads, bool):
        raise ValueError("heads 는 참 또는 거짓이어야 합니다")
    if "equation" in spec:
        raise ValueError('align:"place" 에서는 equation 대신 caption 을 씁니다')
    panels = [{"title": spec.get("title"), "rows": _b10_rows(spec["rows"]),
               "caption": _b10_lines(spec.get("caption"), "caption")}]
    for key in ("title",):
        if key in spec and not (isinstance(spec[key], str) and spec[key].strip()):
            raise ValueError("title 은 비어 있지 않은 글자여야 합니다")
    then = spec.get("then")
    if then is not None:
        if not isinstance(then, Mapping) or "rows" not in then or set(then) - B10_THEN_KEYS:
            raise ValueError("then 은 {rows, title?, caption?} 객체여야 합니다")
        if "title" in then and not (isinstance(then["title"], str) and then["title"].strip()):
            raise ValueError("then.title 은 비어 있지 않은 글자여야 합니다")
        panels.append({"title": then.get("title"), "rows": _b10_rows(then["rows"]),
                       "caption": _b10_lines(then.get("caption"), "then.caption")})
    # 엔진 6차 B7(2026-12-09, 초3 2-1-1 f3): 모형이 없는 자리도 열을 두고 옅은 점선 칸으로(«비어 있음»).
    empty = spec.get("emptyPlaces", [])
    if not isinstance(empty, list) or len(set(empty)) != len(empty) or not set(empty) <= set(B10_ORDER):
        raise ValueError("emptyPlaces 는 thousands · hundreds · tens · ones 중 겹치지 않는 자리 이름 배열입니다")
    for pnl in panels:
        pnl["empty"] = list(empty)
    ex = _b10_exchange(spec, panels[0]["rows"])
    max_w = spec.get("maxWidth")
    if max_w is not None and (isinstance(max_w, bool) or not isinstance(max_w, (int, float))
                              or not 160 <= max_w <= TABLE_WIDE_VIEWBOX_MAX):
        raise ValueError("maxWidth 는 160~480 사이 수여야 합니다")
    any_new = any(r["new"][p] for pnl in panels for r in pnl["rows"] for p in B10_ORDER)
    plain_fill = PAPER if any_new else FAINT
    lines = max(max(1, math.ceil(r["counts"]["hundreds"] / 5)) for pnl in panels for r in pnl["rows"])
    pad, arrow_w = 8.0, 34.0
    # 위에서부터: 제목 · 화살표 라벨 · 자리 머리 · 화살표 띠 · 줄. 머리는 상자 바로 위에 붙는다.
    title_h = 20.0 if any(p["title"] for p in panels) else 0.0
    # 라벨과 자리 머리 사이에 한 줄을 비운다 — 붙어 있으면 «일 모형 … 개»가 «백 · 십 · 일»과 한 줄로
    # 읽혔다(리드 1차 덧 ②, 칠판에서 더 심함). 라벨은 띠 위쪽에 두고 머리가 있을 때만 아래 16 을 비운다
    # — 머리가 없으면 그 빈 줄이 라벨을 화살표에서 떼어 놓기만 한다(1-1-3 f1).
    label_h = (18.0 + (16.0 if heads else 0.0)) if ex and ex["label"] else 0.0
    head_h = 18.0 if heads else 0.0
    ex_h = 16.0 if ex else 0.0
    top_h = pad + title_h + label_h + head_h + ex_h

    def measure(c: float):
        lays = [_b10_panel_layout(p, c, lines, heads, top_h) for p in panels]
        widths = []
        for pnl, lay in zip(panels, lays):
            texts = ([pnl["title"]] if pnl["title"] else []) + pnl["caption"]
            tw = max([_label_w_max(t, B10_LABEL) for t in texts] or [0.0])
            widths.append(max(lay["width"], tw))
        if ex and ex["label"]:
            widths[0] = max(widths[0], _label_w_max(ex["label"], B10_LABEL))
        return lays, widths, pad * 2 + sum(widths) + arrow_w * (len(panels) - 1)

    c = 2.4
    lays, widths, total = measure(c)
    if max_w is not None:
        while total > max_w and c > 1.65:
            c = round(c - 0.1, 2)
            lays, widths, total = measure(c)
        if total > max_w:
            raise ValueError(f"수 모형이 maxWidth {max_w} 에 안 들어갑니다 (폭 {total:.0f})")
    parts: list[str] = []
    ox = pad
    bottom = 0.0
    anchors0: dict[str, tuple[float, float]] = {}
    for k, (pnl, lay, w) in enumerate(zip(panels, lays, widths)):
        shift = ox + (w - lay["width"]) / 2
        box_mid = shift + lay["box_x"] + lay["box_w"] / 2
        body, anchors = _b10_draw_panel(pnl, lay, c, shift, heads, ex if k == 0 else None,
                                        plain_fill, pad + title_h + label_h + head_h / 2)
        parts.extend(body)
        if k == 0:
            anchors0 = anchors
        if pnl["title"]:
            parts.append(_text(box_mid, pad + title_h / 2 - 2, pnl["title"], size=B10_LABEL))
        y = lay["bottom"] + 6
        for line in pnl["caption"]:
            parts.append(_text(box_mid, y + 9, line, size=B10_LABEL))
            y += 18
        bottom = max(bottom, y)
        if k + 1 < len(panels):
            mid_y = (lay["row_y"][0] + lay["bottom"]) / 2
            parts.append(_arrow_right(ox + w + 8, ox + w + arrow_w - 8, mid_y))
        ox += w + arrow_w
    if ex:
        if "from" not in anchors0 or "to" not in anchors0:
            raise ValueError("묶어 바꾸기의 화살표 자리를 못 찾았습니다")
        band_top = pad + title_h + label_h + head_h
        parts.append(_b10_arc(anchors0["from"], anchors0["to"], band_top + 3))
        if ex["label"]:
            mid_x = (anchors0["from"][0] + anchors0["to"][0]) / 2
            parts.append(_text(mid_x, pad + title_h + 9, ex["label"], size=B10_LABEL))
    svg = _svg(ox - arrow_w + pad, bottom + pad - 6, "".join(parts))
    if max_w is not None and float(re.search(r'viewBox="0 0 ([\d.]+)', svg).group(1)) > max_w + 0.01:
        raise ValueError(f"수 모형이 maxWidth {max_w} 를 넘었습니다")
    return svg


# ── 세로셈 자리 머리 · 받아올림 · 받아내림 (`columnOp` + heads/marks) — 엔진 1차 ──────
#
# 옛 `_column_op` 은 그대로 둔다(키가 없으면 그 함수). 여기서는 옛 배치를 위로 밀고
# 머리 띠와 표시 띠만 더한다 — 칸 · 글자 크기 · 답 칸이 옛 그림과 같다.
# 표시는 `data-figure-emphasis="1"` — 지면에서 강조색(책 주황 · 칠판 제목색)으로 바뀐다.
COL_PLACES = ("ones", "tens", "hundreds", "thousands")
COL_HEAD = ("일", "십", "백", "천")


# 받은 양(«+10»)은 바뀐 숫자(빗금 위 «8»)와 **다른 색 · 더 작은 글자** — 1-1-3 f2 요청문.
# 강조 2(FigureSpec v2 `emphasis:2` 와 같은 색) → 지면 `--tb-figure-emphasis-2`(책 풀이색 · 칠판 둘째 학생색).
EMPH_2 = "#215e91"
COL_MARK_TONES = ("change", "gain")


def _col_mark_text(x: float, y: float, t: str, tone: str = "change") -> str:
    # 두 글자(«10»)는 한 칸(18)에 이웃 «10» 과 붙지 않게 한 단계 작게 — 1-1-4 f2 실측.
    size = 11 if len(t) == 1 else 10
    if tone == "gain":
        paint, level, size = EMPH_2, "2", min(size, 9 if len(t) >= 3 else 10)
    else:
        paint, level = EMPH, "1"
    return (f'<text x="{_n(x)}" y="{_n(y)}" fill="{paint}" font-size="{size}" '
            f'font-family="Batang, serif" font-weight="700" text-anchor="middle" '
            f'dominant-baseline="central" data-figure-emphasis="{level}">{_esc(t)}</text>')


def _col_strike(cx: float, cy: float, half_w: float, half_h: float) -> str:
    return (f'<line x1="{_n(cx - half_w)}" y1="{_n(cy + half_h)}" x2="{_n(cx + half_w)}" '
            f'y2="{_n(cy - half_h)}" stroke="{EMPH}" stroke-width="1.2" data-figure-emphasis="1"/>')


COL_DECIMAL_PLACES = ("hundredths", "tenths")


def _column_op_marked(spec: Mapping[str, Any]) -> str:
    top, bottom = str(spec["top"]), str(spec["bottom"])
    op = str(spec["op"])
    result = spec.get("result")
    result_s = None if result is None else str(result)
    hi = spec.get("highlight")
    slots = 4
    heads = spec.get("heads", 0)
    if isinstance(heads, bool) or not isinstance(heads, int) or not 0 <= heads <= slots:
        raise ValueError("heads 는 0~4 정수(오른쪽부터 일 · 십 · 백 · 천)여야 합니다")
    # 엔진 6차 B5(2026-12-09, 초4 2-3-4~7): 소수 세로셈 — 점은 칸을 먹지 않고 일 · 소수 첫째 칸 사이 금에 선다.
    decimals = spec.get("decimals", 0)
    if type(decimals) is not int or not 0 <= decimals <= 2:
        raise ValueError("decimals 는 소수 자리 수 1 · 2 입니다")
    if decimals and heads:
        raise ValueError("decimals 는 heads 와 함께 쓰지 않습니다(머리는 자연수 자리 이름)")
    nums = [top, bottom] + ([result_s] if result_s else [])
    for num in nums:
        if decimals:
            whole, dot, frac = num.partition(".")
            if dot != "." or len(frac) != decimals or not (whole + frac).isdigit():
                raise ValueError(f"{num} 은 소수 {decimals}자리 수여야 합니다(decimals)")
        elif "." in num:
            raise ValueError("소수점이 든 수는 decimals 를 함께 줍니다")
    if decimals:
        top, bottom = top.replace(".", ""), bottom.replace(".", "")
        result_s = result_s.replace(".", "") if result_s else result_s
    places = COL_DECIMAL_PLACES[2 - decimals:] + COL_PLACES
    # 엔진 6차 B2 · B1(2026-12-09, 초3 1-4-4 · 1-4-5 · 2-1-2 · 2-1-3): 자리 금 · 오른쪽 차례 글 · 답 칸 나눔 · 옅은 숫자.
    lines = spec.get("lines", False)
    if not isinstance(lines, bool):
        raise ValueError("lines 는 참 · 거짓(윗수 · 아랫수 자리 사이 옅은 세로 금)입니다")
    notes = spec.get("notes", [])
    if not isinstance(notes, list) or len(notes) > 3 or not all(isinstance(t, str) and t.strip() for t in notes):
        raise ValueError("notes 는 오른쪽 차례 글 1~3줄입니다")
    answer = spec.get("answer", 0)
    if type(answer) is not int or not 0 <= answer <= slots:
        raise ValueError("answer 는 답 칸 수 0~4(0 이면 나누지 않은 한 칸)입니다")
    if answer and result_s:
        raise ValueError("answer 는 result 가 없을 때(빈 답 칸)만 씁니다")
    # 엔진 6차 B1(2026-12-09, 초3 1-4-2 · 2-1-1): 곱하는 차례 «①②③» — 일의 자리부터, 자리 머리 위에.
    order = spec.get("order", 0)
    if type(order) is not int or not 0 <= order <= slots:
        raise ValueError("order 는 차례 표시 «①②…» 칸 수 0~4(일의 자리부터)입니다")
    muted = spec.get("muted", [])
    if not isinstance(muted, list) or not all(isinstance(m, str) and re.fullmatch(r"[tbr][0-3]", m) for m in muted):
        raise ValueError("muted 는 옅게 쓸 숫자 열쇠(t · b · r + 왼쪽부터 0~3) 배열입니다")
    marks = spec.get("marks", [])
    if not isinstance(marks, list):
        raise ValueError("marks 는 배열이어야 합니다")
    parsed = []
    used = set()
    for m in marks:
        if not isinstance(m, Mapping) or set(m) - {"place", "text", "box", "strike", "tone", "dashed"}:
            raise ValueError("marks 항목은 {place, text?, box?, dashed?, strike?, tone?} 객체여야 합니다")
        dashed = m.get("dashed", False)
        if not isinstance(dashed, bool) or (dashed and not m.get("box")):
            raise ValueError("marks.dashed 는 box 와 함께만 씁니다(작은 점선 올림 칸)")
        tone = m.get("tone", "change")
        if tone not in COL_MARK_TONES:
            raise ValueError("marks.tone 은 change(바뀐 숫자) · gain(받은 양) 중 하나입니다")
        place = m.get("place")
        if place not in places:
            raise ValueError(f"marks.place 는 {' · '.join(places)} 여야 합니다")
        idx = places.index(place)
        if place in used:
            raise ValueError(f"marks 에 {place} 가 두 번 나옵니다")
        used.add(place)
        text = m.get("text", [])
        text = [text] if isinstance(text, str) else text
        if not isinstance(text, list) or not all(isinstance(t, str) and t.strip() and len(t) <= 3 for t in text):
            raise ValueError("marks.text 는 세 글자 이하 글자(«+10» 까지) 또는 그 배열이어야 합니다")
        box = m.get("box", False)
        strike = m.get("strike", False)
        if not isinstance(box, bool) or not isinstance(strike, bool):
            raise ValueError("marks.box · strike 는 참 또는 거짓이어야 합니다")
        if box and text:
            raise ValueError("marks 의 box 와 text 는 함께 쓰지 않습니다")
        if not box and not text and not strike:
            raise ValueError("marks 항목에 표시할 것이 없습니다")
        has_digit = idx < len(top) and top[len(top) - 1 - idx] != " "
        if strike and not has_digit:
            raise ValueError(f"빗금 칠 윗수 숫자가 {place} 자리에 없습니다")
        if not has_digit and idx >= heads:
            raise ValueError(f"{place} 자리에 숫자도 머리도 없습니다")
        parsed.append((idx, text, box, strike, tone, dashed))
    levels = max([max(len(t), 1) for _i, t, _b, _s, _tn, _d in parsed] or [0])
    dw, dh = 18.0, 22.0
    box_pad = 12.0
    x0 = box_pad + 22
    head_h = 18.0 if heads else 0.0
    order_h = 16.0 if order else 0.0
    mark_h = levels * 12.0 + (2.0 if levels else 0.0)
    off = order_h + head_h + mark_h
    y_top = box_pad + 8 + off
    inner_w = x0 + slots * dw + 10
    inner_h = box_pad * 2 + dh * 3 + 16 + off
    parts = [_rect(6, 6, inner_w - 12, inner_h - 12, rx=6, sw=1.2)]

    def slot_x(idx: int) -> float:
        return x0 + (slots - 1 - idx) * dw + dw / 2

    if order:
        for idx in range(order):
            parts.append(_text(slot_x(idx), box_pad + 8, "①②③④"[idx], size=12, weight="400"))
    if heads:
        hy = box_pad + 8 + order_h
        for idx in range(heads):
            parts.append(_text(slot_x(idx), hy, COL_HEAD[idx], size=12))
        parts.append(
            f'<line x1="{_n(x0 + (slots - heads) * dw)}" y1="{_n(hy + 9)}" x2="{_n(x0 + slots * dw)}" '
            f'y2="{_n(hy + 9)}" stroke="{INK}" stroke-width="0.6"/>'
        )

    def digits(s: str, y: float, key: str) -> None:
        raw = s
        s = s.rjust(slots)
        shift = slots - len(raw)
        for i, ch in enumerate(s):
            if ch == " ":
                continue
            cx = x0 + i * dw + dw / 2
            if hi == f"{key}{i - shift}":
                bs = 15.0
                parts.append(
                    _rect(cx - bs / 2, y - bs / 2, bs, bs, rx=1.5, sw=1.1, stroke="#b45a55")
                )
            paint = MUTED_TEXT_PAINT if f"{key}{i - shift}" in muted else f'fill="{INK}"'
            parts.append(
                f'<text x="{_n(cx)}" y="{_n(y)}" {paint} font-size="15" '
                f'font-family="Batang, serif" font-weight="700" text-anchor="middle" '
                f'dominant-baseline="central">{_esc(ch)}</text>'
            )
        if decimals:
            parts.append(
                f'<text x="{_n(x0 + (slots - decimals) * dw)}" y="{_n(y + 3)}" fill="{INK}" font-size="15" '
                f'font-family="Batang, serif" font-weight="700" text-anchor="middle" '
                f'dominant-baseline="central">.</text>'
            )

    y_digit = y_top + 8
    digits(top, y_digit, "t")
    for idx, text, box, strike, tone, dashed in parsed:
        cx = slot_x(idx)
        if strike:
            parts.append(_col_strike(cx, y_digit, 5.5, 6.5))
        if box:
            s, by = 9.0, y_digit - 15
            parts.append(
                f'<path d="M{_n(cx - s / 2)} {_n(by - s / 2)} L{_n(cx + s / 2)} {_n(by - s / 2)} '
                f'L{_n(cx + s / 2)} {_n(by + s / 2)} L{_n(cx - s / 2)} {_n(by + s / 2)} Z" '
                f'fill="none" stroke="{EMPH}" stroke-width="1.1" data-figure-emphasis="1"'
                + (' stroke-dasharray="2 1.5"/>' if dashed else "/>")
            )
        for k, t in enumerate(text):
            ty = y_digit - 14 - 12 * k
            parts.append(_col_mark_text(cx, ty, t, tone))
            if strike and k + 1 < len(text):
                parts.append(_col_strike(cx, ty, 3.0 * len(t) + 1.5, 4.0))
    parts.append(_text(x0 - 12, y_top + dh + 8, op, size=15))
    digits(bottom, y_top + dh + 8, "b")
    y_line = y_top + dh * 2 + 2
    parts.append(
        f'<line x1="{_n(x0 - 16)}" y1="{_n(y_line)}" x2="{_n(x0 + slots * dw)}" '
        f'y2="{_n(y_line)}" stroke="{INK}" stroke-width="1.3"/>'
    )
    if lines:
        cols = max(len(top), len(bottom))
        for k in range(slots - cols + 1, slots):
            parts.append(
                f'<line x1="{_n(x0 + k * dw)}" y1="{_n(y_top - 4)}" x2="{_n(x0 + k * dw)}" y2="{_n(y_line)}" '
                f'stroke="#646464" stroke-width="0.6"/>'
            )
    if result_s:
        digits(result_s, y_line + 16, "r")
    elif answer:
        for idx in range(answer):
            ax = x0 + (slots - 1 - idx) * dw
            parts.append(
                f'<rect x="{_n(ax + 1)}" y="{_n(y_line + 6)}" width="{_n(dw - 2)}" height="18" rx="2" '
                f'fill="{PAPER}" stroke="{INK}" stroke-width="1.1"/>'
            )
    else:
        parts.append(_rect(x0, y_line + 6, slots * dw, 18, rx=2, sw=1.1))
    parts.extend(_column_notes(notes, inner_w + 2, y_top + 8)[0])
    return _svg(inner_w, inner_h, "".join(parts))


# 엔진 6차 B3 2026-12-09(초3 1-5-5 · 1-5-6 · 2-5-3 · 2-5-6): 단위 세로셈 — 칸 머리가 단위(시간 · 분 · 초,
# L · mL, kg · g)이고 칸마다 여러 자리 수. 수는 칸의 오른쪽 끝에 맞추고, boxes 의 칸 위에 작은 점선 받아올림
# · 받아내림 칸, 답 줄은 칸마다 빈 네모 하나.
def _column_op_units(spec: Mapping[str, Any]) -> str:
    units, top, bottom = spec["units"], spec["top"], spec["bottom"]
    if set(spec) & {"heads", "marks", "grid", "result", "highlight", "decimals", "lines", "notes", "answer", "muted"}:
        raise ValueError("units 는 boxes 말고 다른 세로셈 꾸밈과 함께 쓰지 않습니다")
    if not isinstance(units, list) or not 2 <= len(units) <= 3 or not all(isinstance(u, str) and u.strip() for u in units):
        raise ValueError("units 는 칸 머리 단위 2~3개입니다(«시간» · «분» · «초»)")
    n = len(units)
    for name, row in (("top", top), ("bottom", bottom)):
        if not isinstance(row, list) or len(row) != n or not all(isinstance(v, str) and v.isdigit() and len(v) <= 4 for v in row):
            raise ValueError(f"{name} 는 units 와 같은 수의 1~4자리 수 글 배열입니다")
    boxes = spec.get("boxes", [])
    if not isinstance(boxes, list) or len(set(boxes)) != len(boxes) or \
            not all(type(b) is int and 0 <= b < n for b in boxes):
        raise ValueError(f"boxes 는 받아올림 · 받아내림 칸을 둘 단위 칸 번호(0~{n - 1}) 배열입니다")
    op = str(spec["op"])
    dw, dh, pad, op_w, gap = 9.5, 22.0, 12.0, 22.0, 12.0
    widths = [max(30.0, dw * max(len(a), len(b)) + 12, _label_w_max(re.sub(r"\\mathrm|[${}]", "", u), 12.0) + 8)
              for u, a, b in zip(units, top, bottom)]
    x0 = pad + op_w
    lefts = []
    x = x0
    for w in widths:
        lefts.append(x)
        x += w + gap
    right_edge = x - gap
    head_y = pad + 10
    box_h = 14.0 if boxes else 0.0
    y_top = head_y + 18 + box_h + 8
    y_bot = y_top + dh
    y_line = y_bot + 14
    inner_w = right_edge + pad
    inner_h = y_line + 6 + 20 + pad
    parts = [_rect(6, 6, inner_w - 12, inner_h - 12, rx=6, sw=1.2)]
    for u, lx, w in zip(units, lefts, widths):
        parts.append(_text(lx + w / 2, head_y, u, size=12, weight="400"))
    parts.append(_line_raw(x0, head_y + 10, right_edge, head_y + 10, 0.6))

    def number(v: str, lx: float, w: float, y: float) -> None:
        parts.append(
            f'<text x="{_n(lx + w - 4)}" y="{_n(y)}" fill="{INK}" font-size="15" font-family="Batang, serif" '
            f'font-weight="700" text-anchor="end" dominant-baseline="central">{_esc(v)}</text>'
        )

    for k, (lx, w) in enumerate(zip(lefts, widths)):
        number(top[k], lx, w, y_top)
        number(bottom[k], lx, w, y_bot)
        if k in boxes:
            sz, cx, cy = 9.0, lx + w - 4 - dw * len(top[k]) / 2, y_top - 15
            parts.append(
                f'<path d="M{_n(cx - sz / 2)} {_n(cy - sz / 2)} L{_n(cx + sz / 2)} {_n(cy - sz / 2)} '
                f'L{_n(cx + sz / 2)} {_n(cy + sz / 2)} L{_n(cx - sz / 2)} {_n(cy + sz / 2)} Z" fill="none" '
                f'stroke="{EMPH}" stroke-width="1.1" data-figure-emphasis="1" stroke-dasharray="2 1.5"/>'
            )
        parts.append(_rect(lx, y_line + 6, w, 20, rx=2, sw=1.1))
    parts.append(_text(x0 - op_w / 2, y_bot, op, size=15))
    parts.append(_line_raw(x0 - 16, y_line, right_edge, y_line, 1.3))
    # 통째 `$…$` 머리(`$\mathrm{g}$` — 홑 «g» 를 정자체로)는 조판된 폭으로 잰다 — 날 TeX 를 글자로 재면
    # 넘침 검사가 viewBox 를 벌린다(2026-12-09). 높이는 건드리지 않는다(올림 0 · 내림 -1).
    metrics = {u: [_label_w_max(re.sub(r"\\mathrm|\\[,;! ]|[${}]", "", u), 12.0) / 12.0, 0.0, -1.0]
               for u in units if re.fullmatch(r"\$[^$]+\$", u)}
    return _svg(inner_w, inner_h, "".join(parts), label_metrics=metrics or None)


# 엔진 5차 (G) 2026-12-09(초4 1-3-2): 세로셈 «자리 칸» — 열 머리(일 ~ 십만) · 낮은 받아올림 줄 ·
# 빈 부분 곱 줄 · 칸 빗금 · 곱 줄. grid 가 없으면 옛 그림 그대로.
GRID_HEAD = ("일", "십", "백", "천", "만", "십만")


def _column_notes(notes: list[str], x0: float, y0: float) -> tuple[list[str], float]:
    """세로셈 틀 오른쪽 차례 글(notes) — 줄마다 20 아래로. (그린 조각, 가장 오른쪽 끝 x) 를 돌려준다.

    글과 수식이 섞인 줄(«① $8\\times7$»)은 조각마다 따로 쓴다 — 한글이 든 라벨은 MathJax 가 조판하지 않는다.
    marked · grid 두 꼴이 이 한 함수를 쓴다(2026-12-09 grid 가 notes 를 받고도 안 그리던 것)."""
    parts: list[str] = []
    right = x0
    for k, t in enumerate(notes):
        nx = x0
        for seg in re.split(r"(\$[^$]+\$)", t):
            if not seg.strip():
                nx += 4 if seg else 0
                continue
            if seg[0] == " ":
                nx += 4
            word = seg.strip()
            parts.append(_text(nx, y0 + 20 * k, word, size=13, anchor="start", weight="400"))
            # 수식은 조판된 꼴로 잰다 — «\\times» 는 한 글자 «×», «$» · 「\\,」 · 중괄호는 폭이 없다.
            shown = re.sub(r"\\[,;! ]|[${}]", "", word.replace("\\times", "×")) if word.startswith("$") else word
            nx += _label_w_max(shown, 13.0) + (4 if seg.endswith(" ") else 1)
        right = max(right, nx)
    return parts, right


def _column_op_grid(spec: Mapping[str, Any]) -> str:
    g = spec["grid"]
    if not isinstance(g, Mapping) or set(g) - {"places", "carry", "partials", "hatch"}:
        raise ValueError("grid 는 {places, carry?, partials?, hatch?} 입니다")
    if set(spec) & {"heads", "marks", "result", "highlight"}:
        raise ValueError("grid 는 heads · marks · result · highlight 와 함께 쓰지 않습니다")
    notes = spec.get("notes", [])
    if not isinstance(notes, list) or len(notes) > 3 or not all(isinstance(t, str) and t.strip() for t in notes):
        raise ValueError("notes 는 오른쪽 차례 글 1~3줄입니다")
    n = g.get("places", 4)
    carry = g.get("carry", False)
    partials = g.get("partials", 0)
    if type(n) is not int or not 2 <= n <= 6:
        raise ValueError("grid.places 는 열 수 2~6(오른쪽부터 일 · 십 · 백 · 천 · 만 · 십만) 입니다")
    if not isinstance(carry, bool) or type(partials) is not int or not 0 <= partials <= 3:
        raise ValueError("grid.carry 는 true|false, grid.partials 는 빈 부분 곱 줄 수 0~3 입니다")
    top, bottom, op = str(spec["top"]), str(spec["bottom"]), str(spec["op"])
    if not (top.isdigit() and bottom.isdigit()) or max(len(top), len(bottom)) > n:
        raise ValueError("top · bottom 은 grid.places 칸에 드는 자연수입니다")
    hatch = set()
    for i, h in enumerate(_tape_list(g.get("hatch", []), "grid.hatch", 0, 6)):
        _tape_object(h, f"grid.hatch[{i}]", {"partial", "place"}, set())
        if type(h["partial"]) is not int or not 1 <= h["partial"] <= partials or type(h["place"]) is not int \
                or not 0 <= h["place"] < n:
            raise ValueError(f"grid.hatch[{i}] 는 {{partial: 1~{partials}, place: 0(일)~{n - 1}}} 입니다")
        hatch.add((h["partial"], h["place"]))
    cw, rh, head_h, carry_h = 26.0, 26.0, 20.0, 13.0
    pad, op_w = 6.0, 22.0
    gx = pad + op_w
    gw = n * cw
    parts: list[str] = []
    y = pad

    def col_x(place: int) -> float:
        return gx + (n - 1 - place) * cw

    def row_cells(y0: float, h: float) -> None:
        for k in range(n):
            parts.append(_rect(gx + k * cw, y0, cw, h, sw=0.8))

    # 열 머리 — 옅게 칠한 칸.
    for k in range(n):
        parts.append(_rect(gx + k * cw, y, cw, head_h, fill=FAINT, sw=0.8))
        parts.append(_text(gx + k * cw + cw / 2, y + head_h / 2, GRID_HEAD[n - 1 - k], size=11, weight="400"))
    y += head_h
    if carry:
        row_cells(y, carry_h)
        y += carry_h

    def number_row(num: str, y0: float) -> None:
        row_cells(y0, rh)
        for i, ch in enumerate(reversed(num)):
            parts.append(_text(col_x(i) + cw / 2, y0 + rh / 2, ch, size=15, weight="400"))

    number_y = y
    number_row(top, y)
    y += rh
    number_row(bottom, y)
    parts.append(_text(gx - op_w / 2, y + rh / 2, op, size=15, weight="400"))
    y += rh

    def rule(y0: float) -> None:
        parts.append(_line_raw(gx - 4, y0, gx + gw, y0, 1.6))

    rule(y)
    if partials:
        for p in range(1, partials + 1):
            row_cells(y, rh)
            for place in range(n):
                if (p, place) in hatch:
                    d = _diagonal_hatch(col_x(place) + 0.5, y + 0.5, cw - 1, rh - 1, 5.0)
                    parts.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="0.8"/>')
            y += rh
        rule(y)
    row_cells(y, rh)
    y += rh
    right = gx + gw + pad
    if notes:  # 칸 오른쪽, 윗수 줄 높이부터 — 그만큼 폭을 넓힌다(1-4-3 f2 «1×4 · 8×4»).
        note_parts, note_right = _column_notes(notes, gx + gw + 10, number_y + rh / 2 + 4)
        parts.extend(note_parts)
        right = max(right, note_right + pad)
    return _svg(right, y + pad, "".join(parts))


def _line_raw(x1: float, y1: float, x2: float, y2: float, sw: float) -> str:
    return (f'<line x1="{_n(x1)}" y1="{_n(y1)}" x2="{_n(x2)}" y2="{_n(y2)}" stroke="{INK}" '
            f'stroke-width="{_n(sw)}"/>')


def _op_box(spec: Mapping[str, Any]) -> str:
    inp = spec["input"]
    op = spec["op"]
    w, cx = 140, 70
    op_s = str(op)
    # 숫자만 감싼다. 예전 100×36 막대는 발문 대비 쓸데없이 컸다.
    pw = min(64.0, max(48.0, 9.0 * len(op_s) + 20))
    ph = 22.0
    px = cx - pw / 2
    ew, eh = 36.0, 18.0
    parts = [
        _text(cx, 13, inp, size=14),
        _arrow_down(cx, 22, 34),
        _rect(px, 34, pw, ph, rx=ph / 2, fill="#f3e6e4", sw=1.3, stroke="#b45a55"),
        _text(cx, 34 + ph / 2, op, size=14),
        _arrow_down(cx, 34 + ph, 70),
        _rect(cx - ew / 2, 70, ew, eh, rx=3, sw=1.2),
    ]
    return _svg(w, 70 + eh + 8, "".join(parts))


def _sum_box(spec: Mapping[str, Any]) -> str:
    left, right = spec["left"], spec["right"]
    cw, ch = 70, 28
    parts = [
        _rect(2, 2, cw, ch, sw=1.3, fill="#d7e4df"),
        _rect(2 + cw, 2, cw, ch, sw=1.3, fill="#d7e4df"),
        _rect(2, 2 + ch, cw * 2, ch + 6, sw=1.3),
        _text(2 + cw / 2, 2 + ch / 2, left, size=15),
        _text(2 + cw + cw / 2, 2 + ch / 2, right, size=15),
    ]
    return _svg(cw * 2 + 4, ch * 2 + 10, "".join(parts))


def _op_arch(x0: float, y0: float, x1: float, y1: float) -> str:
    """상자 위 → 타원 아래, 또는 타원 아래 → 상자 위. 끝점에서 수직."""
    dy = abs(y1 - y0) * 0.55
    c1y = y0 + (dy if y1 > y0 else -dy)
    c2y = y1 + (dy if y0 > y1 else -dy)
    return (
        f'<path d="M{_n(x0)} {_n(y0)} C{_n(x0)} {_n(c1y)} {_n(x1)} {_n(c2y)} '
        f'{_n(x1)} {_n(y1)}" fill="none" stroke="{INK}" stroke-width="1.2"/>'
    )


def _op_tree(spec: Mapping[str, Any]) -> str:
    ops = spec["ops"]
    if not isinstance(ops, list) or len(ops) != 2:
        raise ValueError("ops 는 길이 2 배열이어야 합니다")
    start = spec["start"]
    bw, bh, gap, pad = 60, 32, 52, 10
    oval_rx, oval_ry = 32, 15
    n = 3
    box_y = pad + oval_ry * 2 + 30
    xs = [pad + i * (bw + gap) for i in range(n)]
    parts: list[str] = []
    labels = [start, "", ""]
    for i, label in enumerate(labels):
        filled = bool(label)
        parts.append(
            _rect(
                xs[i],
                box_y,
                bw,
                bh,
                rx=5,
                fill="#f3ead4" if filled else PAPER,
                sw=1.3,
            )
        )
        if label:
            parts.append(_text(xs[i] + bw / 2, box_y + bh / 2, label, size=14))
    for i, op in enumerate(ops):
        left = xs[i] + bw / 2
        right = xs[i + 1] + bw / 2
        cx = (left + right) / 2
        cy = pad + oval_ry
        oval_bottom = cy + oval_ry
        parts.append(
            f'<ellipse cx="{_n(cx)}" cy="{_n(cy)}" rx="{_n(oval_rx)}" '
            f'ry="{_n(oval_ry)}" fill="#f3ead4" stroke="{INK}" stroke-width="1.2"/>'
        )
        parts.append(_text(cx, cy, op, size=12))
        parts.append(_op_arch(left, box_y, cx, oval_bottom))
        tip = box_y - 2
        parts.append(_op_arch(cx, oval_bottom, right, tip - 6))
        parts.append(
            f'<polygon points="{_n(right - 3.5)},{_n(tip - 6)} {_n(right + 3.5)},'
            f'{_n(tip - 6)} {_n(right)},{_n(tip)}" fill="{INK}"/>'
        )
    width = pad * 2 + n * bw + (n - 1) * gap
    height = box_y + bh + pad
    return _svg(width, height, "".join(parts))


def _box_chain(spec: Mapping[str, Any]) -> str:
    steps = spec["steps"]
    if not isinstance(steps, list) or not steps:
        raise ValueError("steps 는 비어 있지 않은 배열이어야 합니다")
    start = spec["start"]
    n = len(steps)
    bw, bh = 58, 30
    gap_x, gap_y = 24, 24
    pad = 10

    def xy(col: int, row: int) -> tuple[float, float]:
        return pad + col * (bw + gap_x), pad + (n - row) * (bh + gap_y)

    parts: list[str] = []

    def cell(col: int, row: int, label: str | None) -> None:
        x, y = xy(col, row)
        filled = label is not None
        parts.append(
            _rect(
                x,
                y,
                bw,
                bh,
                rx=5,
                fill="#f3ead4" if filled else PAPER,
                sw=1.3,
            )
        )
        if label:
            parts.append(_text(x + bw / 2, y + bh / 2, label, size=13))

    def right(col: int, row: int) -> None:
        x0, y0 = xy(col, row)
        x1, _ = xy(col + 1, row)
        parts.append(_arrow_right(x0 + bw, x1, y0 + bh / 2))

    def up(col: int, row: int) -> None:
        x0, y_low = xy(col, row)
        _, y_up = xy(col, row + 1)
        parts.append(_arrow_up(x0 + bw / 2, y_low, y_up + bh))

    cell(0, 0, str(start))
    right(0, 0)
    for i, step in enumerate(steps):
        cell(i + 1, i, str(step))
        cell(i + 1, i + 1, None)
        up(i + 1, i)
        if i + 1 < n:
            right(i + 1, i + 1)
    cols = n + 1
    rows = n + 1
    width = pad * 2 + cols * bw + (cols - 1) * gap_x
    height = pad * 2 + rows * bh + (rows - 1) * gap_y
    return _svg(width, height, "".join(parts))


def _column_op(spec: Mapping[str, Any]) -> str:
    """세로셈. top · op · bottom(+ result · highlight) — 그뿐이면 옛 그림 그대로.

    heads:n(1~4) — 오른쪽부터 일 · 십 · 백 · 천 자리 머리.
    marks:[{place, text?, box?, strike?, tone?}] — place 는 ones · tens · hundreds · thousands, 윗수 위에 강조색으로.
    tone:"gain" 은 받은 양(«+10»)을 바뀐 숫자와 다른 색(강조 2) · 더 작은 글자로:
    text 는 작은 받아올림 · 받은 수(배열이면 아래부터 쌓고 strike 면 마지막 것만 남기고 빗금),
    box:true 는 빈 네모, strike:true 는 그 자리 윗수에 빗금. 답 칸은 result 가 없으면 빈 칸.
    marks[].dashed:true(box 와 함께) — 작은 점선 올림 · 내림 칸.
    decimals:1|2 — 소수 세로셈(top · bottom 에 «5.7»). 점은 칸을 먹지 않고 세로 한 줄. marks.place 에 tenths · hundredths.
    order:n — 곱하는 차례 «①②…» 를 일의 자리부터 n 칸 위에(heads 가 있으면 그 위).
    lines:true — 윗수 · 아랫수 자리 사이 옅은 세로 금(답 줄에는 없음). answer:n — 답 줄을 오른쪽부터 n 칸으로.
    units:[단위 2~3] — 단위 세로셈: top · bottom 은 칸마다 수 글 배열, boxes:[칸 번호] 위에 점선 받아올림 칸.
    notes:[글 1~3줄] — 틀 오른쪽 차례 글(«① $8\\times7$» — 글과 수식은 조각으로). muted:["b1"] — 옅게 쓸 숫자.
    """
    if "units" in spec:
        return _column_op_units(spec)
    if "grid" in spec:
        return _column_op_grid(spec)
    if {"heads", "marks", "decimals", "lines", "notes", "answer", "muted", "order"} & set(spec):
        return _column_op_marked(spec)
    top, bottom = str(spec["top"]), str(spec["bottom"])
    op = str(spec["op"])
    result = spec.get("result")
    result_s = None if result is None else str(result)
    hi = spec.get("highlight")
    # 자릿수와 무관하게 같은 viewBox·같은 글자 크기. 칸만 4자리로 고정한다.
    slots = 4
    dw, dh = 18.0, 22.0
    box_pad = 12.0
    x0 = box_pad + 22
    y_top = box_pad + 8
    inner_w = x0 + slots * dw + 10
    inner_h = box_pad * 2 + dh * 3 + 16
    parts = [_rect(6, 6, inner_w - 12, inner_h - 12, rx=6, sw=1.2)]

    def digits(s: str, y: float, key: str) -> None:
        raw = s
        s = s.rjust(slots)
        shift = slots - len(raw)
        for i, ch in enumerate(s):
            if ch == " ":
                continue
            cx = x0 + i * dw + dw / 2
            if hi == f"{key}{i - shift}":
                bs = 15.0
                parts.append(
                    _rect(cx - bs / 2, y - bs / 2, bs, bs, rx=1.5, sw=1.1, stroke="#b45a55")
                )
            parts.append(
                f'<text x="{_n(cx)}" y="{_n(y)}" fill="{INK}" font-size="15" '
                f'font-family="Batang, serif" font-weight="700" text-anchor="middle" '
                f'dominant-baseline="central">{_esc(ch)}</text>'
            )

    digits(top, y_top + 8, "t")
    parts.append(_text(x0 - 12, y_top + dh + 8, op, size=15))
    digits(bottom, y_top + dh + 8, "b")
    y_line = y_top + dh * 2 + 2
    parts.append(
        f'<line x1="{_n(x0 - 16)}" y1="{_n(y_line)}" x2="{_n(x0 + slots * dw)}" '
        f'y2="{_n(y_line)}" stroke="{INK}" stroke-width="1.3"/>'
    )
    if result_s:
        digits(result_s, y_line + 16, "r")
    else:
        parts.append(_rect(x0, y_line + 6, slots * dw, 18, rx=2, sw=1.1))
    return _svg(inner_w, inner_h, "".join(parts))


_DIVISION_WIDTH = 340
_DIVISION_DIGIT_STEP = 16
_DIVISION_GUTTER = 30
_DIVISION_PAD = 14


def _division_content_width(digits: str, divisor: str) -> int:
    return (len(digits) + len(divisor)) * _DIVISION_DIGIT_STEP + _DIVISION_GUTTER


def _validate_division_frame(spec: Mapping[str, Any]) -> None:
    """빈 세로 나눗셈 틀 — 답(몫 · 단계)을 받지 않는다. quotient · steps 는 null 로 둔다."""
    dividend, divisor, frame = spec["dividend"], spec["divisor"], spec["frame"]
    if spec["quotient"] is not None or spec["steps"] is not None or "highlightRemainders" in spec:
        raise ValueError("frame(빈 틀)에는 quotient · steps 를 null 로 두고 highlightRemainders 를 쓰지 않습니다")
    if not isinstance(dividend, str) or not re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.[0-9]+)?", dividend):
        raise ValueError("세로 나눗셈의 나뉠 수는 자릿수가 보존되는 수 문자열이어야 합니다")
    grid = isinstance(frame, Mapping) and bool(FRAME_GRID_KEYS & set(frame))
    if not (type(divisor) is int and divisor >= 1
            or grid and isinstance(divisor, str) and _DECIMAL_DIVISOR_RE.fullmatch(divisor)):
        raise ValueError("세로 나눗셈의 나누는 수는 양의 정수여야 합니다(칸 틀에서는 소수 문자열 \"0.08\" 도 된다)")
    digits = dividend.replace(".", "")
    if _division_content_width(digits, str(divisor)) > _DIVISION_WIDTH - 2 * _DIVISION_PAD:
        raise ValueError("세로 나눗셈의 자릿수가 지면 폭을 넘습니다")
    if grid:
        pad_n, pad_point = _frame_pad(frame)
        if pad_point and "." in dividend:
            raise ValueError("frame.pad.point 는 소수점이 없는 나뉠 수(4 → 4.□□)에만 씁니다")
        digits += "□" * pad_n
        if "shift" in frame:
            sh = frame["shift"]
            if (not isinstance(sh, Mapping) or set(sh) - {"places", "newPoint", "oldPoint"}
                    or type(sh.get("places")) is not int or not 1 <= sh["places"] <= 3
                    or not isinstance(sh.get("newPoint", False), bool) or sh.get("oldPoint", "keep") not in ("keep", "faint")):
                raise ValueError("frame.shift 는 {places: 1~3, newPoint?, oldPoint?: keep|faint} 입니다")
            if not isinstance(divisor, str) or len(divisor.partition(".")[2]) != sh["places"]:
                raise ValueError("frame.shift.places 는 나누는 수의 소수 자릿수와 같아야 합니다(나누는 수가 자연수가 되게)")
            after = len(dividend.partition(".")[2]) + pad_n
            if "." not in dividend and not pad_point:
                raise ValueError("소수점이 없는 나뉠 수는 pad.point 로 소수점을 찍어야 옮길 수 있습니다")
            if after < sh["places"]:
                raise ValueError("나뉠 수의 소수점 뒤 칸이 모자랍니다 — pad.boxes 로 빈 칸을 붙이십시오")
    if not isinstance(frame, Mapping) or set(frame) - {"boxes", "shadeBoxes", "rows", "arrow"} - FRAME_GRID_KEYS:
        raise ValueError("frame 은 {boxes?, shadeBoxes?, rows?, arrow?, stages?, arrows?, placeNames?, digitRules?, quotientNote?} 객체여야 합니다")
    if grid:
        _validate_frame_grid(frame, len(digits))
    boxes = frame.get("boxes", [])
    if (not isinstance(boxes, list) or len(set(boxes)) != len(boxes)
            or any(type(i) is not int or not 0 <= i < len(digits) for i in boxes)):
        raise ValueError(f"frame.boxes 는 나뉠 수 숫자 자리(0~{len(digits) - 1}, 소수점 빼고 왼쪽부터)의 중복 없는 배열이어야 합니다")
    shade = frame.get("shadeBoxes", [])
    if not isinstance(shade, list) or any(i not in boxes for i in shade) or len(set(shade)) != len(shade):
        raise ValueError("frame.shadeBoxes 는 boxes 안의 자리여야 합니다")
    rows = frame.get("rows", 0)
    if type(rows) is not int or rows not in (0, 2, 4, 6):
        raise ValueError("frame.rows 는 빈 계산 줄 수 0 · 2 · 4 · 6(빼는 수 · 남는 수 짝)이어야 합니다")
    if "arrow" in frame:
        arrow = frame["arrow"]
        if (not isinstance(arrow, Mapping) or set(arrow) != {"from", "toRow"}
                or type(arrow["from"]) is not int or not 0 <= arrow["from"] < len(digits)
                or type(arrow["toRow"]) is not int or not 1 <= arrow["toRow"] <= rows):
            raise ValueError("frame.arrow 는 {from: 내려 쓸 숫자 자리, toRow: 1~rows 의 빈 줄} 이어야 합니다")


# 엔진 5차(2026-12-09, 초3 2-2) — 계산 단마다의 빈 칸 · 점선 칸 · 화살표 여럿 · 자리 이름 · «몫»«나머지».
# 이 키가 하나라도 있으면 칸 간격이 넓은 «칸 틀»로 그린다(옛 frame 은 바이트 그대로).
FRAME_GRID_KEYS = frozenset({"stages", "arrows", "placeNames", "digitRules", "quotientNote", "shift", "pad"})
_DECIMAL_DIVISOR_RE = re.compile(r"(?:0|[1-9][0-9]*)\.[0-9]+")


def _frame_pad(frame: Mapping[str, Any]) -> tuple[int, bool]:
    pad = frame.get("pad")
    if pad is None:
        return 0, False
    if (not isinstance(pad, Mapping) or set(pad) - {"boxes", "point"} or type(pad.get("boxes")) is not int
            or not 1 <= pad["boxes"] <= 3 or not isinstance(pad.get("point", False), bool)):
        raise ValueError("frame.pad 는 {boxes: 1~3, point?} 입니다 — 나뉠 수 끝에 붙는 빈 칸(point 면 그 앞에 소수점)")
    return pad["boxes"], pad.get("point", False)


def _frame_cell(cell: Any, where: str, n: int) -> dict:
    if type(cell) is int:
        cell = {"at": cell}
    if not isinstance(cell, Mapping) or set(cell) - {"at", "dashed", "note"} or "at" not in cell:
        raise ValueError(f"{where} 는 자리 번호 또는 {{at, dashed?, note?}} 입니다")
    if type(cell["at"]) is not int or not 0 <= cell["at"] < n:
        raise ValueError(f"{where}.at 은 나뉠 수 숫자 자리(0~{n - 1})입니다")
    if not isinstance(cell.get("dashed", False), bool) or not isinstance(cell.get("note", ""), str):
        raise ValueError(f"{where} 의 dashed 는 true/false · note 는 글입니다")
    return {"at": cell["at"], "dashed": cell.get("dashed", False), "note": cell.get("note", "")}


def _validate_frame_grid(frame: Mapping[str, Any], n: int) -> None:
    if "rows" in frame or "arrow" in frame:
        raise ValueError("frame.stages · arrows · placeNames … 와 rows · arrow 는 함께 쓰지 않습니다")
    stages = frame.get("stages", [])
    if not isinstance(stages, list) or len(stages) > 4:
        raise ValueError("frame.stages 는 계산 단 0~4개입니다")
    for k, st in enumerate(stages):
        if not isinstance(st, Mapping) or set(st) - {"subtract", "rest"} or not st.get("subtract"):
            raise ValueError(f"frame.stages[{k}] 는 {{subtract:[자리], rest?:[칸]}} 입니다")
        for key in ("subtract", "rest"):
            cells = st.get(key, [])
            if not isinstance(cells, list):
                raise ValueError(f"frame.stages[{k}].{key} 는 배열입니다")
            ats = [_frame_cell(c, f"frame.stages[{k}].{key}[{i}]", n)["at"] for i, c in enumerate(cells)]
            if len(set(ats)) != len(ats):
                raise ValueError(f"frame.stages[{k}].{key} 에 같은 자리가 두 번 있습니다")
    for i, ar in enumerate(frame.get("arrows", [])):
        if (not isinstance(ar, Mapping) or set(ar) != {"from", "toStage"} or type(ar["from"]) is not int
                or type(ar["toStage"]) is not int or not 0 <= ar["toStage"] < len(stages)):
            raise ValueError(f"frame.arrows[{i}] 는 {{from: 나뉠 수 자리, toStage: 0부터의 단}} 입니다")
        rest = [_frame_cell(c, "rest", n)["at"] for c in stages[ar["toStage"]].get("rest", [])]
        if ar["from"] not in rest:
            raise ValueError(f"frame.arrows[{i}] 는 그 단의 남은 수 줄에 있는 칸(rest)으로 내려와야 합니다")
    names = frame.get("placeNames", {})
    if not isinstance(names, Mapping) or set(names) - {"above", "below"}:
        raise ValueError("frame.placeNames 는 {above?, below?} 입니다")
    for key, val in names.items():
        if not isinstance(val, list) or len(val) != n or not all(v is None or isinstance(v, str) for v in val):
            raise ValueError(f"frame.placeNames.{key} 는 나뉠 수 숫자마다 하나(글 또는 null)인 배열입니다")
    if "above" in names and not frame.get("boxes"):
        raise ValueError("frame.placeNames.above 는 몫 칸(boxes) 위에 답니다")
    if not isinstance(frame.get("digitRules", False), bool) or not isinstance(frame.get("quotientNote", ""), str):
        raise ValueError("frame.digitRules 는 true/false · quotientNote 는 글입니다")
    if frame.get("quotientNote") and not frame.get("boxes"):
        raise ValueError("frame.quotientNote 는 몫 칸(boxes) 옆에 답니다")


def _validate_long_division(spec: Mapping[str, Any]) -> None:
    if "frame" in spec:
        _validate_division_frame(spec)
        return
    dividend, divisor, quotient = spec["dividend"], spec["divisor"], spec["quotient"]
    for value, name in ((dividend, "나뉠 수"), (quotient, "몫")):
        if not isinstance(value, str) or not re.fullmatch(
            r"(?:0|[1-9][0-9]*)(?:\.[0-9]+)?", value
        ):
            raise ValueError(f"세로 나눗셈의 {name}는 자릿수가 보존되는 수 문자열이어야 합니다")
    if type(divisor) is not int or divisor < 1:
        raise ValueError("세로 나눗셈의 나누는 수는 양의 정수여야 합니다")
    if len(dividend.partition(".")[2]) != len(quotient.partition(".")[2]):
        raise ValueError("나뉠 수와 몫의 소수 자릿수가 같아야 합니다")

    digits = dividend.replace(".", "")
    if _division_content_width(digits, str(divisor)) > _DIVISION_WIDTH - 2 * _DIVISION_PAD:
        raise ValueError("세로 나눗셈의 자릿수가 지면 폭을 넘습니다")
    quotient_digits = quotient.replace(".", "")
    if len(quotient_digits) > len(digits) or int(digits) // divisor != int(quotient_digits):
        raise ValueError("세로 나눗셈의 몫이 맞지 않습니다")

    # 0으로 시작하는 소수 몫은 소수 첫째 자리부터 뺄셈을 쓴다.
    start = len(digits) - len(quotient_digits) + int(quotient.startswith("0."))
    steps = spec["steps"]
    if not isinstance(steps, list) or len(steps) != len(digits) - start:
        raise ValueError("세로 나눗셈의 단계 수가 몫의 자릿수와 맞지 않습니다")
    remainder = int(digits[:start] or "0")
    for index, (digit, step) in enumerate(zip(digits[start:], steps), 1):
        if not isinstance(step, Mapping) or set(step) != {"subtract", "remainder"}:
            raise ValueError(f"{index}단계에 빼는 수와 나머지가 필요합니다")
        total = remainder * 10 + int(digit)
        digit_quotient, remainder = divmod(total, divisor)
        if type(step["subtract"]) is not int or step["subtract"] != digit_quotient * divisor:
            raise ValueError(f"{index}단계에서 빼는 수가 맞지 않습니다")
        if type(step["remainder"]) is not int or step["remainder"] != remainder:
            raise ValueError(f"{index}단계의 나머지가 맞지 않습니다")

    marks = spec.get("highlightRemainders", [])
    if (
        not isinstance(marks, list)
        or any(type(index) is not int or not 0 <= index < len(steps) for index in marks)
        or len(set(marks)) != len(marks)
    ):
        raise ValueError("나머지 표시는 중복 없는 0부터의 단계 번호여야 합니다")


def _long_division(spec: Mapping[str, Any]) -> str:
    """세로 나눗셈. dividend/quotient 는 같은 소수 자릿수의 문자열, divisor 는 양의 정수.

    steps: [{subtract, remainder}, ...]. 0.x 몫은 소수 첫째 자리부터 단계를 준다.
    highlightRemainders: 동그라미 칠 단계 번호 배열(0부터).
    """
    if "frame" in spec:
        return _long_division_frame(spec)
    dividend, divisor, quotient = spec["dividend"], str(spec["divisor"]), spec["quotient"]
    digits = dividend.replace(".", "")
    steps = spec["steps"]
    marks = set(spec.get("highlightRemainders", []))
    step_x = _DIVISION_DIGIT_STEP
    left = (_DIVISION_WIDTH - _division_content_width(digits, divisor)) / 2
    bracket_x = left + len(divisor) * step_x + 5
    first_x = left + len(divisor) * step_x + _DIVISION_GUTTER + step_x / 2
    rule_end = first_x + (len(digits) - 0.5) * step_x
    parts = [
        f'<path d="M {_n(bracket_x - 6)} 67 Q {_n(bracket_x + 9)} 57 '
        f'{_n(bracket_x)} 41 L {_n(rule_end)} 41" fill="none" '
        f'stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'
    ]

    def row(value: str, x: float, y: float) -> None:
        for char in value:
            if char == ".":
                parts.append(_text(x - step_x / 2, y, char, size=16.8, weight="400"))
            else:
                parts.append(_text(x, y, char, size=16.8, weight="400"))
                x += step_x

    quotient_start = len(digits) - len(quotient.replace(".", ""))
    row(quotient, first_x + quotient_start * step_x, 26)
    row(divisor, left + step_x / 2, 55)
    row(dividend, first_x, 55)
    first_subtract_y, step_y = 83, 54
    for index, step in enumerate(steps):
        column = len(digits) - len(steps) + index
        x = first_x + column * step_x
        y = first_subtract_y + index * step_y
        subtract, remainder = str(step["subtract"]), str(step["remainder"])
        subtract_x = x - (len(subtract) - 1) * step_x
        remainder_x = x - (len(remainder) - 1) * step_x
        row("−" + subtract, subtract_x - step_x, y)
        parts.append(_seg(
            (min(subtract_x - step_x, remainder_x) - 7, y + 13),
            (x + 7, y + 13),
            sw=1.1,
        ))
        row(remainder, remainder_x, y + 27)
        if index in marks:
            parts.append(
                f'<ellipse cx="{_n((remainder_x + x) / 2)}" cy="{_n(y + 27)}" '
                f'rx="{_n((x - remainder_x) / 2 + 7)}" ry="9.5" '
                f'fill="none" stroke="{INK}" stroke-width="1.15"/>'
            )
        if column + 1 < len(digits):
            row(digits[column + 1], x + step_x, y + 27)
    height = first_subtract_y + (len(steps) - 1) * step_y + 43
    return _svg(_DIVISION_WIDTH, height, "".join(parts))


def _long_division_frame(spec: Mapping[str, Any]) -> str:
    """빈 세로 나눗셈 틀 — 기호 · 나누는 수 · 나뉠 수는 `_long_division` 과 같은 자리 · 크기.

    frame.boxes: 몫 줄의 빈 네모(나뉠 수 숫자 자리, 소수점 빼고 왼쪽부터 0) · shadeBoxes: 그 가운데 옅게
    칠할 칸 · rows: 빈 계산 줄 수(짝수 — 둘째 · 넷째 · 여섯째 줄 위에 가로줄) · arrow {from, toRow}:
    나뉠 수의 그 자리 숫자에서 toRow 번째 빈 줄의 같은 자리로 내려오는 점선 화살표(내려 쓰기).
    몫의 숫자 · 소수점 · 빼는 수 · 남는 수는 그리지 않는다(문제의 답).
    """
    dividend, divisor, frame = spec["dividend"], str(spec["divisor"]), spec["frame"]
    if FRAME_GRID_KEYS & set(frame):
        return _long_division_grid(dividend, divisor, frame)
    digits = dividend.replace(".", "")
    step_x = _DIVISION_DIGIT_STEP
    left = (_DIVISION_WIDTH - _division_content_width(digits, divisor)) / 2
    bracket_x = left + len(divisor) * step_x + 5
    first_x = left + len(divisor) * step_x + _DIVISION_GUTTER + step_x / 2
    rule_end = first_x + (len(digits) - 0.5) * step_x
    parts = [
        f'<path d="M {_n(bracket_x - 6)} 67 Q {_n(bracket_x + 9)} 57 '
        f'{_n(bracket_x)} 41 L {_n(rule_end)} 41" fill="none" '
        f'stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'
    ]

    def row(value: str, x: float, y: float) -> None:
        for char in value:
            if char == ".":
                parts.append(_text(x - step_x / 2, y, char, size=16.8, weight="400"))
            else:
                parts.append(_text(x, y, char, size=16.8, weight="400"))
                x += step_x

    shade = set(frame.get("shadeBoxes", []))
    for i in frame.get("boxes", []):
        cx = first_x + i * step_x
        parts.append(_rect(cx - 6, 16, 12, 18, rx=1.5, sw=1.0, fill="#dddddd" if i in shade else PAPER))
    # 나누는 수는 한 수로 읽히게 숫자 사이를 좁힌다(나뉠 수의 자리 간격은 몫 칸과 맞춰야 해서 그대로).
    for j, char in enumerate(divisor):
        parts.append(_text(bracket_x - 13 - (len(divisor) - 1 - j) * 9.5, 55, char, size=16.8, weight="400"))
    row(dividend, first_x, 55)
    rows, row_y, gap = frame.get("rows", 0), 83, 27
    lo_x, hi_x = first_x - step_x / 2 - 9, rule_end + 7
    for r in range(1, rows, 2):
        y = row_y + r * gap - 14
        parts.append(_seg((lo_x, y), (hi_x, y), sw=1.1))
    if "arrow" in frame:
        x = first_x + frame["arrow"]["from"] * step_x
        y1 = row_y + (frame["arrow"]["toRow"] - 1) * gap - 9
        parts.append(_seg((x, 64), (x, y1 - 4), sw=1.0, dash="3 2.4"))
        parts.append(f'<polygon points="{_n(x - 3.2)},{_n(y1 - 6)} {_n(x + 3.2)},{_n(y1 - 6)} '
                     f'{_n(x)},{_n(y1)}" fill="{INK}"/>')
    height = row_y + max(rows - 1, 0) * gap + (16 if rows else -6)
    return _svg(_DIVISION_WIDTH, height, "".join(parts))


def _dec_point(x: float, num_y: float, faint: bool) -> str:
    """소수 세로식의 소수점 — 숫자 바닥선에 앉은 작은 점(두 열 사이 가운데)."""
    paint = 'fill="#646464"' if faint else f'fill="{INK}"'
    return f'<circle cx="{_n(x)}" cy="{_n(num_y + 5.5)}" r="1.4" {paint}/>'


def _long_division_grid(dividend: str, divisor: str, frame: Mapping[str, Any]) -> str:
    """칸 틀(엔진 5차 2026-12-09, 초3 2-2) — 교과서의 빈 나눗셈 칸.

    stages: [{subtract:[자리], rest?:[칸]}] — 단마다 뺄 수 칸 줄 · 짧은 가로줄 · 남은 수 칸 줄(rest 가 없으면 줄까지만).
      칸은 자리 번호 또는 {at, dashed?, note?} — dashed 는 다른 색 점선 칸(내려 쓸 칸 · 나머지), note 는 칸 오른쪽 작은 글.
    arrows: [{from, toStage}] — 나뉠 수 그 자리 숫자에서 그 단의 같은 자리 남은 수 칸으로 내려오는 점선 화살표.
    placeNames: {above?, below?} — 숫자 자리마다 옅은 작은 글(«십의 자리») · above 는 몫 칸 위, below 는 나뉠 수 아래.
    digitRules: 나뉠 수 숫자 사이 옅은 짧은 세로 금(가로줄 아래만). quotientNote: 몫 칸 오른쪽 작은 글(«몫»).
    """
    pad_n, pad_point = _frame_pad(frame)
    digits = dividend.replace(".", "") + "□" * pad_n
    n = len(digits)
    names = frame.get("placeNames", {})
    name_fs = 9.0
    name_w = max([0.0] + [_label_w_max(t, name_fs) for v in names.values() for t in v if t])
    # 소수점을 칸 앞에 찍으면(4.□□) 점이 칸에 붙지 않게 열을 조금 넓힌다 — 열 간격은 그래도 모두 같다.
    step = max((24.0 if pad_point else 20.0) if "shift" in frame and not names else 24.0, name_w + 6)
    bw, bh = 16.0, 20.0
    dec = "." in divisor
    # 소수 나누는 수는 숫자를 같은 간격의 열에 두고 점은 두 열 사이 가운데(교과서 세로식 — 리드 2026-12-09),
    # 괄호에서 더 띄운다 — 옮긴 소수점이 괄호 곡선에 닿지 않게.
    d_step, d_point, d_gap = (16.0, 16.0, 22.0) if dec else (9.5, 13.0, 13.0)
    # 나누는 수의 글자 자리 — 숫자 사이 9.5, 소수점을 낀 사이는 13(점이 그 가운데).
    div_pos: list[tuple[str, float]] = []
    off, prev, pending = 0.0, None, False
    for ch in divisor:
        if ch == ".":
            pending = True
            continue
        if prev is not None:
            off += d_point if pending else d_step
        if pending:
            div_pos.append((".", (prev + off) / 2))
            pending = False
        div_pos.append((ch, off))
        prev = off
    div_w = off + 10 + (d_gap - 13)
    # 첫 숫자는 자리 간격과 상관없이 기호에서 같은 거리(자리 이름이 넓혀도 기호와 벌어지지 않게).
    content = div_w + 4 + 34 + (n - 0.5) * step + 6
    left = (_DIVISION_WIDTH - content) / 2
    bracket_x = left + div_w + 4
    first_x = bracket_x + 34
    rule_end = first_x + (n - 0.5) * step
    oy = 16.0 if names.get("above") else 0.0
    q_top = 12 + oy
    bar = q_top + bh + 7
    num_y = bar + 15
    parts = [
        f'<path d="M {_n(bracket_x - 6)} {_n(bar + 26)} Q {_n(bracket_x + 9)} {_n(bar + 16)} '
        f'{_n(bracket_x)} {_n(bar)} L {_n(rule_end)} {_n(bar)}" fill="none" '
        f'stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'
    ]

    def cx(i: int) -> float:
        return first_x + i * step

    def box(i: int, top: float, dashed: bool = False, fill: str = PAPER) -> str:
        x = cx(i) - bw / 2
        if dashed:
            return (f'<path d="M {_n(x)} {_n(top)} L {_n(x + bw)} {_n(top)} L {_n(x + bw)} {_n(top + bh)} L {_n(x)} {_n(top + bh)} Z" fill="{PAPER}" '
                    f'stroke="{EMPH}" stroke-width="1.2" stroke-dasharray="3 2" data-figure-emphasis="1"/>')
        return _rect(x, top, bw, bh, rx=1.5, sw=1.0, fill=fill)

    shade = set(frame.get("shadeBoxes", []))
    boxes = frame.get("boxes", [])
    for i in boxes:
        parts.append(box(i, q_top, fill="#dddddd" if i in shade else PAPER))
    for i, t in enumerate(names.get("above") or []):
        if t:
            parts.append(_text(cx(i), q_top - 7, t, size=name_fs, weight="400", muted=True))
    if frame.get("quotientNote"):
        parts.append(_text(cx(max(boxes)) + bw / 2 + 5, q_top + bh / 2, frame["quotientNote"],
                           size=10, anchor="start", weight="400"))
    shift = frame.get("shift")
    faint_old = bool(shift) and shift.get("oldPoint") == "faint"
    div_x0 = bracket_x - d_gap - off
    for char, ox in div_pos:
        if char == "." and dec:
            parts.append(_dec_point(div_x0 + ox, num_y, faint_old))
        else:
            parts.append(_text(div_x0 + ox, num_y, char, size=16.8, weight="400", muted=char == "." and faint_old))
    x = first_x
    # 소수점은 두 열(숫자 · 칸) 사이 가운데 — 열 간격은 모두 같다(교과서 세로식 — 리드 2026-12-09).
    pt_off = -step / 2
    # 소수 틀(나누는 수가 소수 · 점 옮기기 · 칸 앞 점)의 소수점은 글자가 아니라 점으로 — 글꼴의 «.» 잉크는
    # 글자 칸 한쪽에 앉아 두 열 사이 가운데로 안 보였다(리드 2026-12-09). 옛 칸 틀은 글자 그대로.
    dec_grid = dec or "shift" in frame or pad_point
    for char in dividend:
        if char == ".":
            parts.append(_dec_point(x + pt_off, num_y, faint_old) if dec_grid else
                         _text(x + pt_off, num_y, char, size=16.8, weight="400", muted=faint_old))
        else:
            parts.append(_text(x, num_y, char, size=16.8, weight="400"))
            x += step
    int_digits = len(dividend.partition(".")[0])
    # 끝 빈 칸은 숫자 높이(가로줄에서 띄운다) · 소수점은 앞 숫자와 첫 칸 사이 가운데(리드 2026-12-09).
    pw, ph = 12.0, 15.0
    if pad_point:
        parts.append(_dec_point(first_x + int_digits * step + pt_off, num_y, faint_old))
    for k in range(n - pad_n, n):
        parts.append(_rect(cx(k) - pw / 2, num_y - ph / 2 - 1.5, pw, ph, rx=1.5, sw=1.0))
    below = names.get("below")
    num_bottom = num_y + 9
    if shift:
        # 소수점 옮기기 — 옛 점에서 places 칸 오른쪽으로 숫자 아래 굽은 화살표, newPoint 면 끝에 작은 점.
        places = shift["places"]
        digit_x = [ox for ch, ox in div_pos if ch != "."]
        point_i = next(i for i, (ch, _) in enumerate(div_pos) if ch == ".")
        old_d = div_x0 + div_pos[point_i][1]
        before = sum(1 for ch, _ in div_pos[:point_i] if ch != ".")
        tgt = before + places - 1
        new_d = div_x0 + digit_x[tgt] + d_step / 2
        old_n = first_x + int_digits * step + pt_off
        new_n = old_n + places * step
        for x0, x1 in ((old_d, new_d), (old_n, new_n)):
            yb = num_y + 10
            parts.append(f'<path d="M {_n(x0)} {_n(yb)} Q {_n((x0 + x1) / 2)} {_n(yb + 11)} {_n(x1)} {_n(yb)}" '
                         f'fill="none" stroke="{INK}" stroke-width="1"/>')
            parts.append(f'<polygon points="{_n(x1)},{_n(yb - 0.5)} {_n(x1 - 5)},{_n(yb + 1.2)} {_n(x1 - 1.6)},{_n(yb + 4.6)}" '
                         f'fill="{INK}"/>')
            if shift.get("newPoint"):
                parts.append(f'<circle cx="{_n(x1)}" cy="{_n(num_y + 5.5)}" r="1.7" fill="{INK}"/>')
        num_bottom = num_y + 22
    if below:
        for i, t in enumerate(below):
            if t:
                parts.append(_text(cx(i), num_y + 17, t, size=name_fs, weight="400", muted=True))
        num_bottom = num_y + 23
    if frame.get("digitRules"):
        for i in range(1, n):
            xr = cx(i) - step / 2
            parts.append(f'<line x1="{_n(xr)}" y1="{_n(bar + 3)}" x2="{_n(xr)}" y2="{_n(num_bottom)}" '
                         f'stroke="#aaaaaa" stroke-width="0.8"/>')
    y = num_bottom + 10
    rest_tops: dict[tuple[int, int], float] = {}
    for k, st in enumerate(frame.get("stages", [])):
        sub = [_frame_cell(c, "", n) for c in st["subtract"]]
        rest = [_frame_cell(c, "", n) for c in st.get("rest", [])]
        for c in sub:
            parts.append(box(c["at"], y, c["dashed"]))
        ats = [c["at"] for c in sub + rest]
        line_y = y + bh + 5
        parts.append(_seg((cx(min(ats)) - bw / 2 - 4, line_y), (cx(max(ats)) + bw / 2 + 4, line_y), sw=1.1))
        if rest:
            top = line_y + 5
            for c in rest:
                parts.append(box(c["at"], top, c["dashed"]))
                rest_tops[(k, c["at"])] = top
                if c["note"]:
                    parts.append(_text(cx(c["at"]) + bw / 2 + 5, top + bh / 2, c["note"], size=10,
                                       anchor="start", weight="400"))
            y = top + bh + 10
        else:
            y = line_y + 10
    for ar in frame.get("arrows", []):
        xa = cx(ar["from"])
        y1 = rest_tops[(ar["toStage"], ar["from"])] - 1.5
        parts.append(_seg((xa, num_bottom - (2 if below else 0)), (xa, y1 - 4), sw=1.0, dash="3 2.4"))
        parts.append(f'<polygon points="{_n(xa - 3.2)},{_n(y1 - 6)} {_n(xa + 3.2)},{_n(y1 - 6)} '
                     f'{_n(xa)},{_n(y1)}" fill="{INK}"/>')
    return _svg(_DIVISION_WIDTH, y + 2, "".join(parts))


def _fmt_tick(v: float) -> str:
    if abs(v - round(v)) < 1e-8:
        return str(int(round(v)))
    return f"{v:.4f}".rstrip("0").rstrip(".")


NL_ROW_KEYS = frozenset({"lines", "numbers", "major", "width", "label_metrics", "unit", "links"})


def _number_line(spec: Mapping[str, Any]) -> str:
    """Number line from min (default 0) to max. tick = minor tick step, step = numbered tick step.

    hops [[a,b]…] dashed arcs · blanks [v…] empty boxes · barTo · ranges [{from,to,fromIn,toIn,arrow?}] (arrow: open end gets an arrowhead).
    Several lines on one scale (any of these keys switches to it):
    lines: [{label?, arrows:[{from,to,label?,side?:"above"|"below"}], braces?:[{from,to,label?}]}]
      — label sits left of the line; arrows are arcs with an arrowhead and a dot at both ends,
      braces sit above the arrows. numbers: the only tick values printed (default every step).
    major: long tick every major units. width: 240–480 (default 480). The server supplies label_metrics.
    """
    if NL_ROW_KEYS & set(spec):
        return _number_line_rows(spec)
    lo = float(spec.get("min", 0))
    hi = float(spec["max"])
    step = float(spec.get("step", 5))
    tick = float(spec.get("tick", 1))
    hops = spec.get("hops") or []
    blanks = spec.get("blanks") or []
    if hi <= lo:
        raise ValueError("max 는 min 보다 커야 합니다")
    if tick <= 0 or step <= 0:
        raise ValueError("step·tick 은 양수여야 합니다")
    blank_vals = []
    if not isinstance(blanks, list):
        raise ValueError("blanks 는 배열이어야 합니다")
    for item in blanks:
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise ValueError("blanks 항목은 수여야 합니다")
        blank_vals.append(float(item))
    pad, y = 16.0, 48.0
    span = 220.0
    x0 = pad + 8

    def xp(v: float) -> float:
        return x0 + (v - lo) / (hi - lo) * span

    def on_step(v: float) -> bool:
        q = (v - lo) / step
        return abs(q - round(q)) < 1e-6

    def is_blank(v: float) -> bool:
        return any(abs(v - b) < 1e-6 for b in blank_vals)

    parts = [
        f'<line x1="{_n(xp(lo))}" y1="{_n(y)}" x2="{_n(xp(hi))}" y2="{_n(y)}" '
        f'stroke="{INK}" stroke-width="1.4"/>'
    ]
    v = lo
    n_ticks = 0
    while v <= hi + 1e-8:
        x = xp(v)
        parts.append(
            f'<line x1="{_n(x)}" y1="{_n(y - 5)}" x2="{_n(x)}" y2="{_n(y + 5)}" '
            f'stroke="{INK}" stroke-width="1.1"/>'
        )
        if is_blank(v):
            parts.append(_rect(x - 8, y + 10, 16, 14, rx=2, sw=1.05))
        elif on_step(v):
            parts.append(_text(x, y + 16, _fmt_tick(v), size=11, weight="600"))
        n_ticks += 1
        if n_ticks > 40:
            raise ValueError("눈금이 너무 많습니다")
        v += tick
    if isinstance(hops, list):
        for a, b in hops:
            xa, xb = xp(float(a)), xp(float(b))
            mx = (xa + xb) / 2
            parts.append(
                f'<path d="M{_n(xa)} {_n(y - 2)} Q{_n(mx)} {_n(y - 22)} {_n(xb)} {_n(y - 2)}" '
                f'fill="none" stroke="{INK}" stroke-width="1.1" stroke-dasharray="3 2"/>'
            )
    bar_to = spec.get("barTo")
    if bar_to is not None:
        x1 = xp(float(bar_to))
        parts.append(_rect(xp(lo), y - 28, x1 - xp(lo), 12, rx=2, fill="#e8d3a8", sw=1.1))
    for rng in _number_line_ranges(spec.get("ranges"), lo, hi):
        start, end, start_in, end_in, arrow = rng
        # 끝이 없는 쪽(이상 · 초과의 오른쪽, 이하 · 미만의 왼쪽)은 축 끝까지 긋는다.
        x1 = xp(lo) if start is None else xp(start)
        x2 = xp(hi) if end is None else xp(end)
        if arrow:
            # `arrow` — 끝이 없는 쪽을 축 끝 너머 화살촉으로 잇는다(«끝없이 이어진다»).
            # 선은 화살촉 밑동까지만 그어 굵은 선 끝이 촉 밖으로 비죽 나오지 않게 한다.
            sign = 1.0 if end is None else -1.0
            base = (x2 if end is None else x1) + sign * 2.0
            tip = base + sign * RANGE_HEAD
            if end is None:
                x2 = base
            else:
                x1 = base
            parts.append(
                f'<polygon points="{_n(tip)},{_n(y)} {_n(base)},{_n(y - RANGE_HEAD * 0.55)} '
                f'{_n(base)},{_n(y + RANGE_HEAD * 0.55)}" fill="{RANGE_INK}" stroke="none"/>'
            )
        parts.append(
            f'<line x1="{_n(x1)}" y1="{_n(y)}" x2="{_n(x2)}" y2="{_n(y)}" '
            f'stroke="{RANGE_INK}" stroke-width="{_n(RANGE_SW)}"/>'
        )
        for v, inside in ((start, start_in), (end, end_in)):
            if v is None:
                continue
            parts.append(
                f'<circle cx="{_n(xp(v))}" cy="{_n(y)}" r="{_n(RANGE_DOT)}" '
                f'fill="{RANGE_INK if inside else PAPER}" stroke="{RANGE_INK}" stroke-width="1.5"/>'
            )
    return _svg(span + pad * 2 + 16, 78, "".join(parts))



def _nl_num(value: Any, path: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{path} 는 수여야 합니다")
    return float(value)


def _nl_arc(xa: float, xb: float, y: float, sign: int, h: float) -> str:
    """xa → xb 로 가는 활 화살표. sign -1 이면 축 위, 1 이면 축 아래."""
    mx, y0 = (xa + xb) / 2, y + sign * 3
    cy = y0 + sign * 2 * h
    path = (f'<path d="M {_n(xa)} {_n(y0)} Q {_n(mx)} {_n(cy)} {_n(xb)} {_n(y0)}" fill="none" '
            f'stroke="{INK}" stroke-width="1.2"/>')
    dx, dy = xb - mx, y0 - cy
    length = math.hypot(dx, dy) or 1.0
    ux, uy = dx / length, dy / length
    size = 6.0
    bx, by = xb - ux * size, y0 - uy * size
    px, py = -uy * size * 0.45, ux * size * 0.45
    head = (f'<polygon points="{_n(xb)},{_n(y0)} {_n(bx + px)},{_n(by + py)} {_n(bx - px)},{_n(by - py)}" '
            f'fill="{INK}" stroke="none"/>')
    return path + head


def _nl_line_scale(line, path, lo, hi, tick, major, numbers) -> dict:
    """한 줄의 범위 · 눈금. 기본은 전체 축척 그대로. 줄의 min · max 는 전체 축척 안에서 그 구간만
    긋는다(같은 거리 = 같은 길이 — 초6 1-4-4) · fit:true 면 그 구간을 폭 전체에 펴서 줄마다 다른 범위를
    둔다(400~500 과 30~40 — 초4 1-3-3). tick · major · numbers 는 그 줄만."""
    l_lo = _nl_num(line.get("min", lo), f"{path}.min")
    l_hi = _nl_num(line.get("max", hi), f"{path}.max")
    fit = line.get("fit", False)
    if l_hi <= l_lo:
        raise ValueError(f"{path}.max 는 {path}.min 보다 커야 합니다")
    if not fit and (l_lo < lo - 1e-9 or l_hi > hi + 1e-9):
        raise ValueError(f"{path} 의 min · max 는 전체 수직선({lo:g}~{hi:g}) 안이어야 합니다 — 따로 펴려면 fit:true")
    l_tick = _nl_num(line.get("tick", tick), f"{path}.tick")
    l_major = _nl_num(line.get("major", major), f"{path}.major")
    if l_tick <= 0 or l_major <= 0 or (l_hi - l_lo) / l_tick > 100:
        raise ValueError(f"{path}.tick · major 는 양수이고 눈금은 100개 이하여야 합니다")

    def inside(v: float, spot: str) -> float:
        if not l_lo - 1e-9 <= v <= l_hi + 1e-9:
            raise ValueError(f"{spot}={v:g} 가 수직선({l_lo:g}~{l_hi:g}) 밖입니다")
        return v

    l_numbers = numbers
    if "numbers" in line:
        raw = line["numbers"]
        if not isinstance(raw, list) or len(raw) > 40:
            raise ValueError(f"{path}.numbers 는 적을 눈금 값 0~40개 배열이어야 합니다")
        l_numbers = [inside(_nl_num(v, f"{path}.numbers[{i}]"), f"{path}.numbers[{i}]") for i, v in enumerate(raw)]

    def xp_factory(left, right, xp_global):
        if not fit:
            return xp_global
        return lambda v: left + (v - l_lo) * (right - left) / (l_hi - l_lo)

    return {"lo": l_lo, "hi": l_hi, "tick": l_tick, "major": l_major, "numbers": l_numbers,
            "inside": inside, "xp_factory": xp_factory}


def _number_line_rows(spec: Mapping[str, Any]) -> str:
    lo = _nl_num(spec.get("min", 0), "min")
    hi = _nl_num(spec["max"], "max")
    tick = _nl_num(spec.get("tick", 1), "tick")
    step = _nl_num(spec.get("step", 5), "step")
    major = _nl_num(spec.get("major", step), "major")
    if hi <= lo or tick <= 0 or step <= 0 or major <= 0:
        raise ValueError("max 는 min 보다 크고 tick · step · major 는 양수여야 합니다")
    if (hi - lo) / tick > 100:
        raise ValueError("눈금이 100개를 넘습니다. tick 을 늘리십시오")
    for key in ("hops", "blanks", "barTo", "ranges"):
        if key in spec:
            raise ValueError(f"lines 를 쓰는 수직선에는 {key} 대신 lines[].arrows 를 쓰십시오")
    width = spec.get("width", 480)
    if isinstance(width, bool) or not isinstance(width, (int, float)) or not 240 <= width <= TABLE_WIDE_VIEWBOX_MAX:
        raise ValueError("width 는 240~480 사이 수여야 합니다")
    _validate_label_metrics(spec)
    metrics = spec.get("label_metrics", {})

    def inside(v: float, path: str) -> float:
        if not lo - 1e-9 <= v <= hi + 1e-9:
            raise ValueError(f"{path}={v:g} 가 수직선({lo:g}~{hi:g}) 밖입니다")
        return v

    def on(v: float, unit: float) -> bool:
        q = (v - lo) / unit
        return abs(q - round(q)) < 1e-6

    raw_numbers = spec.get("numbers")
    if raw_numbers is None:
        numbers = None
    else:
        if not isinstance(raw_numbers, list) or len(raw_numbers) > 40:
            raise ValueError("numbers 는 적을 눈금 값 0~40개 배열이어야 합니다")
        numbers = [inside(_nl_num(v, f"numbers[{i}]"), f"numbers[{i}]") for i, v in enumerate(raw_numbers)]

    lines = spec.get("lines", [{}])
    if not isinstance(lines, list) or not 1 <= len(lines) <= 4:
        raise ValueError("lines 에 수직선 1~4줄을 배열로 넣으십시오")
    rows = []
    for r, line in enumerate(lines):
        path = f"lines[{r}]"
        _tape_object(line, path, set(), {"label", "arrows", "braces", "points", "endDots", "min", "max",
                                         "tick", "major", "numbers", "fit", "tickLabels", "bold", "axisArrow",
                                         "upperTick"})
        for key in ("endDots", "fit", "axisArrow"):
            if not isinstance(line.get(key, key == "endDots"), bool):
                raise ValueError(f"{path}.{key} 는 true 또는 false 여야 합니다")
        own = _nl_line_scale(line, path, lo, hi, tick, major, numbers)
        inside = own["inside"]
        points = []
        for i, v in enumerate(_tape_list(line.get("points", []), f"{path}.points", 0, 40)):
            spot = f"{path}.points[{i}]"
            if isinstance(v, Mapping):
                _tape_object(v, spot, {"at"}, {"label"})
                if "label" in v:
                    _validate_tape_label(v["label"], f"{spot}.label")
                points.append((inside(_nl_num(v["at"], f"{spot}.at"), f"{spot}.at"), v.get("label")))
            else:
                points.append((inside(_nl_num(v, spot), spot), None))
        tick_labels = []
        for i, item in enumerate(_tape_list(line.get("tickLabels", []), f"{path}.tickLabels", 0, 40)):
            spot = f"{path}.tickLabels[{i}]"
            _tape_object(item, spot, {"at"}, {"label", "blank"})
            if ("label" in item) == bool(item.get("blank")) or ("blank" in item and item["blank"] is not True):
                raise ValueError(f"{spot} 에는 label 과 blank:true 가운데 하나만 넣으십시오")
            if "label" in item:
                _validate_tape_label(item["label"], f"{spot}.label")
            tick_labels.append((inside(_nl_num(item["at"], f"{spot}.at"), f"{spot}.at"), item.get("label")))
        bold = []
        for i, seg in enumerate(_tape_list(line.get("bold", []), f"{path}.bold", 0, 4)):
            spot = f"{path}.bold[{i}]"
            _tape_object(seg, spot, {"from", "to"}, set())
            a = inside(_nl_num(seg["from"], f"{spot}.from"), f"{spot}.from")
            b = inside(_nl_num(seg["to"], f"{spot}.to"), f"{spot}.to")
            if a >= b:
                raise ValueError(f"{spot} 의 from 을 to 보다 작게 쓰십시오")
            bold.append((a, b))
        if "label" in line:
            _validate_tape_label(line["label"], f"{path}.label")
        arrows = []
        for i, arrow in enumerate(_tape_list(line.get("arrows", []), f"{path}.arrows", 0, 8)):
            spot = f"{path}.arrows[{i}]"
            _tape_object(arrow, spot, {"from", "to"}, {"label", "side"})
            a = inside(_nl_num(arrow["from"], f"{spot}.from"), f"{spot}.from")
            b = inside(_nl_num(arrow["to"], f"{spot}.to"), f"{spot}.to")
            side = arrow.get("side", "above")
            if a == b or side not in ("above", "below"):
                raise ValueError(f"{spot} 의 from · to 를 다르게, side 는 above 또는 below 로 쓰십시오")
            if "label" in arrow:
                _validate_tape_label(arrow["label"], f"{spot}.label")
            arrows.append((a, b, side, arrow.get("label")))
        braces = []
        for i, brace in enumerate(_tape_list(line.get("braces", []), f"{path}.braces", 0, 4)):
            spot = f"{path}.braces[{i}]"
            _tape_object(brace, spot, {"from", "to"}, {"label"})
            a = inside(_nl_num(brace["from"], f"{spot}.from"), f"{spot}.from")
            b = inside(_nl_num(brace["to"], f"{spot}.to"), f"{spot}.to")
            if a >= b:
                raise ValueError(f"{spot} 의 from 을 to 보다 작게 쓰십시오")
            if "label" in brace:
                _validate_tape_label(brace["label"], f"{spot}.label")
            braces.append((a, b, brace.get("label")))
        # upperTick(엔진 5차 2026-12-09, 초5 1-4-5): 축 위쪽에만 다른 간격의 눈금 — 그때 tick 눈금은 아래쪽에만.
        upper = None
        if "upperTick" in line:
            upper = _nl_num(line["upperTick"], f"{path}.upperTick")
            if upper <= 0 or (own["hi"] - own["lo"]) / upper > 100:
                raise ValueError(f"{path}.upperTick 은 양수이고 눈금은 100개 이하여야 합니다")
        own.update(points=points, tick_labels=tick_labels, bold=bold, end_dots=line.get("endDots", True),
                   axis_arrow=line.get("axisArrow", False), upper_tick=upper)
        rows.append((line.get("label"), arrows, braces, own))

    # links(엔진 5차): 줄 사이 대응 점선 — 위 줄의 한 칸을 아래 줄로 넓혀 그린다(확대 수직선).
    links = []
    for i, ln in enumerate(_tape_list(spec.get("links", []), "links", 0, 4)):
        spot = f"links[{i}]"
        _tape_object(ln, spot, {"from", "to"}, set())
        ends = []
        for key in ("from", "to"):
            pair = ln[key]
            if (not isinstance(pair, list) or len(pair) != 2 or type(pair[0]) is not int
                    or not 0 <= pair[0] < len(rows)):
                raise ValueError(f"{spot}.{key} 는 [줄 번호, 값] 입니다")
            ends.append((pair[0], rows[pair[0]][3]["inside"](_nl_num(pair[1], f"{spot}.{key}[1]"), f"{spot}.{key}[1]")))
        if ends[1][0] != ends[0][0] + 1:
            raise ValueError(f"{spot} 은 바로 아래 줄로 잇습니다(from 줄 + 1 = to 줄)")
        links.append(tuple(ends))

    fs, pad, arc_h = 13.0, 10.0, 12.0
    def box(label: Any) -> tuple[float, float, list]:
        return _tape_label_layout(label, metrics, fs)

    unit = spec.get("unit")
    if unit is not None and not _vessel_label(unit):
        raise ValueError("unit 에 단위 라벨 문자열을 넣으십시오")
    gutter = max([box(row[0])[0] for row in rows if row[0]] or [0])
    left = pad + (gutter + 12 if gutter else 0) + 6
    right = width - pad - 6 - (_label_w_max(unit, fs) + 10 if unit else 0)
    # 줄 끝 눈금의 글 라벨(«400 km»)은 가운데 정렬이라 반이 오른쪽으로 나간다 — 그만큼 들인다.
    end_half = max([box(lab)[0] / 2 - 6 for row in rows for v, lab in row[3]["tick_labels"]
                    if lab and abs(v - row[3]["hi"]) < 1e-9 and not row[3].get("fit")] + [0])
    right -= end_half
    scale = (right - left) / (hi - lo)

    def xp_global(v: float) -> float:
        return left + (v - lo) * scale

    # 줄마다 위(활 · 활 라벨 · 괄호)와 아래(눈금 수 · 아래 활)의 높이를 잰다.
    plans, y = [], pad
    for label, arrows, braces, own in rows:
        above_arcs = [a for a in arrows if a[2] == "above"]
        below_arcs = [a for a in arrows if a[2] == "below"]
        lab_up = max([box(a[3])[1] for a in above_arcs] or [0])
        up = 8.0
        if above_arcs:
            up = 3 + arc_h + (4 + lab_up if lab_up else 0) + 2
        arc_top = up
        if braces:
            brace_lab = max([box(b[2])[1] for b in braces] or [0])
            up += 14 + (6 + brace_lab if brace_lab else 0)
        down = 8 + fs
        if below_arcs:
            lab_down = max([box(a[3])[1] for a in below_arcs] or [0])
            down = max(down, 3 + arc_h + (4 + lab_down if lab_down else 0) + 2)
        if any(lab for _, lab in own["points"]):
            up = max(up, 8 + fs + 6)
            arc_top = max(arc_top, 8 + fs + 4) if not above_arcs else arc_top
        y += up
        plans.append((y, arc_top, label, above_arcs, below_arcs, braces, own))
        y += down + 14 + (26 if any(a[0] == len(plans) - 1 for a, _ in links) else 0)
    height = y - 14 + pad

    parts: list[str] = []
    for axis_y, arc_top, label, above_arcs, below_arcs, braces, own in plans:
        line_lo, line_hi, line_tick, line_major = own["lo"], own["hi"], own["tick"], own["major"]
        xp = own["xp_factory"](left, right, xp_global)
        end_dots, points = own["end_dots"], own["points"]
        parts.append(_seg((xp(line_lo), axis_y), (xp(line_hi), axis_y), sw=1.3))
        if own["axis_arrow"]:
            tip = xp(line_hi) + 7
            parts.append(f'<polygon points="{_n(tip)},{_n(axis_y)} {_n(tip - 7)},{_n(axis_y - 3.6)} '
                         f'{_n(tip - 7)},{_n(axis_y + 3.6)}" fill="{INK}"/>')
        for a, b in own["bold"]:
            parts.append(_seg((xp(a), axis_y), (xp(b), axis_y), sw=3.4))
        count = int(round((line_hi - line_lo) / line_tick))
        upper = own["upper_tick"]
        for k in range(count + 1):
            v = line_lo + k * line_tick
            long = abs(v / line_major - round(v / line_major)) < 1e-6  # 긴 눈금은 0 부터의 배수(10, 20, …)
            t = 6.0 if long else 3.5
            parts.append(_seg((xp(v), axis_y - (0 if upper else t)), (xp(v), axis_y + t), sw=1.1 if long else 0.8))
        if upper:
            for k in range(int(round((line_hi - line_lo) / upper)) + 1):
                v = line_lo + k * upper
                parts.append(_seg((xp(v), axis_y - 6.0), (xp(v), axis_y), sw=1.1))
        line_numbers = own["numbers"]
        shown = line_numbers if line_numbers is not None else [
            line_lo + k * step for k in range(int((line_hi - line_lo) / step + 1e-9) + 1)]
        labelled = {v for v, _ in own["tick_labels"]}
        for v in shown:
            if v in labelled:
                continue
            parts.append(_text(xp(v), axis_y + 8 + fs * 0.85, _fmt_tick(v), size=fs, weight="400", baseline="alphabetic"))
        for v, lab in own["tick_labels"]:
            if lab is None:
                parts.append(_rect(xp(v) - 7, axis_y + 9, 14, 16, rx=1.5, sw=1.0))
            else:
                # 글 라벨은 띠 라벨 꼴(문자열 또는 [«$64$», «만»] 조각) — 수는 조판, 한글은 글자로.
                parts.extend(_tape_text_block(xp(v), axis_y + 8, box(lab), fs))
        if label:
            block = box(label)
            parts.extend(_tape_text_block(pad + gutter / 2, axis_y - block[1] / 2, block, fs))
        dots = set()
        for a, b, side, lab in above_arcs + below_arcs:
            sign = -1 if side == "above" else 1
            parts.append(_nl_arc(xp(a), xp(b), axis_y, sign, arc_h))
            if end_dots:
                dots.update((a, b))
            if lab:
                block = box(lab)
                apex = axis_y + sign * (3 + arc_h)
                top = apex - 4 - block[1] if side == "above" else apex + 4
                cx = min(max((xp(a) + xp(b)) / 2, pad + block[0] / 2), width - pad - block[0] / 2)
                parts.extend(_tape_text_block(cx, top, block, fs))
        for v in sorted(dots):
            parts.append(f'<circle cx="{_n(xp(v))}" cy="{_n(axis_y)}" r="2.6" fill="{INK}" stroke="none"/>')
        for v, lab in points:
            # 칠한 큰 점 — 옅은 채움은 칠판에서 비쳐 눈금이 점을 가로질렀다.
            parts.append(f'<circle cx="{_n(xp(v))}" cy="{_n(axis_y)}" r="4.2" fill="{INK}" stroke="none"/>')
            if lab:
                # 위 활이 이 점에서 떠나면 라벨은 점 왼쪽 위로 비킨다(활과 겹치지 않게).
                starts_arc = any(abs(a - v) < 1e-9 or abs(b - v) < 1e-9 for a, b, _, _ in above_arcs)
                block = box(lab)
                cx = xp(v) - 5 - block[0] / 2 if starts_arc else xp(v)
                parts.extend(_tape_text_block(cx, axis_y - 9 - block[1], block, fs))
        if unit:
            parts.append(_text(xp(line_hi) + 10, axis_y + 8 + fs * 0.85, unit, size=fs, weight="400",
                               anchor="start", baseline="alphabetic"))
        for a, b, lab in braces:
            edge = axis_y - arc_top - 2
            parts.append(_tape_brace(xp(a), xp(b), edge, -1))
            if lab:
                block = box(lab)
                parts.extend(_tape_text_block((xp(a) + xp(b)) / 2, edge - 17 - block[1], block, fs))
    for (fl, fv), (tl, tv) in links:
        fy, tyy = plans[fl][0], plans[tl][0]
        fx = plans[fl][6]["xp_factory"](left, right, xp_global)(fv)
        tx = plans[tl][6]["xp_factory"](left, right, xp_global)(tv)
        parts.append(_seg((fx, fy + 8 + fs + 4), (tx, tyy - 8), sw=0.9, dash="4 3"))
    return _svg_raw(width, height, "".join(parts))

def _number_line_ranges(
    raw: Any, lo: float, hi: float
) -> list[tuple[float | None, float | None, bool, bool, bool]]:
    """`ranges` — [{from, to, fromIn, toIn, arrow?}]. from/to 가 null 이면 그 쪽 끝이 없다(축 끝까지).
    `arrow: true` 면 끝이 없는 쪽을 축 끝 너머 화살촉으로 잇는다(엔진 6차, 초5 2-1).

    끝은 축 안에 있어야 하고(밖이면 점이 안 보인다) 적어도 한 끝은 있어야 한다.
    포함 여부를 빠뜨리면 던진다 — ●/○ 가 곧 답이라 기본값으로 메우지 않는다.
    """
    if raw is None:
        return []
    if not isinstance(raw, list) or not raw:
        raise ValueError("ranges 는 비어 있지 않은 배열이어야 합니다")
    out: list[tuple[float | None, float | None, bool, bool, bool]] = []
    for item in raw:
        if not isinstance(item, Mapping):
            raise ValueError("ranges 항목은 객체여야 합니다")
        extra = set(item) - {"from", "to", "fromIn", "toIn", "arrow"}
        if extra:
            raise ValueError(f"ranges 에 모르는 키: {sorted(extra)}")
        ends: list[float | None] = []
        for key in ("from", "to"):
            v = item.get(key)
            if v is None:
                ends.append(None)
                continue
            if isinstance(v, bool) or not isinstance(v, (int, float)):
                raise ValueError(f"ranges.{key} 는 수이거나 null 이어야 합니다")
            if v < lo - 1e-9 or v > hi + 1e-9:
                raise ValueError(f"ranges.{key}={v} 가 수직선 밖입니다")
            ends.append(float(v))
        start, end = ends
        if start is None and end is None:
            raise ValueError("ranges 는 적어도 한 끝이 있어야 합니다")
        if start is not None and end is not None and start >= end:
            raise ValueError("ranges.from 은 to 보다 작아야 합니다")
        flags: list[bool] = []
        for key, v in (("fromIn", start), ("toIn", end)):
            flag = item.get(key)
            if v is None:
                if flag is not None:
                    raise ValueError(f"끝이 없는 쪽에 {key} 를 줄 수 없습니다")
                flags.append(False)
                continue
            if not isinstance(flag, bool):
                raise ValueError(f"ranges.{key} 는 true/false 여야 합니다")
            flags.append(flag)
        arrow = item.get("arrow", False)
        if not isinstance(arrow, bool):
            raise ValueError("ranges.arrow 는 true/false 여야 합니다")
        if arrow and start is not None and end is not None:
            raise ValueError("ranges.arrow 는 끝이 없는(null) 쪽이 있을 때만 씁니다")
        out.append((start, end, flags[0], flags[1], arrow))
    return out


def _validate_scale_dials(items: list) -> None:
    for i, item in enumerate(items):
        path = f"items[{i}]"
        if not isinstance(item, Mapping) or set(item) - {"dial", "caption"} or "dial" not in item:
            raise ValueError(f"{path} 는 {{dial, caption?}} 입니다(시계와 접시저울을 한 그림에 섞지 않는다)")
        d = item["dial"]
        if not isinstance(d, Mapping) or set(d) - {"labels", "minor", "needle", "sweep"} or "labels" not in d:
            raise ValueError(f"{path}.dial 은 {{labels, minor?, needle?, sweep?}} 입니다")
        labels = d["labels"]
        if not isinstance(labels, list) or not 2 <= len(labels) <= 12 or not all(isinstance(t, str) for t in labels):
            raise ValueError(f"{path}.dial.labels 는 숫자 눈금 글 2~12개입니다(0 부터 시계 방향)")
        minor = d.get("minor", 1)
        if type(minor) is not int or not 1 <= minor <= 10:
            raise ValueError(f"{path}.dial.minor 는 숫자 눈금 사이 칸 수 1~10 입니다")
        steps = (len(labels) - 1) * minor
        if "needle" in d and (type(d["needle"]) is not int or not 0 <= d["needle"] <= steps):
            raise ValueError(f"{path}.dial.needle 은 0 에서 센 작은 눈금 번호(0~{steps})입니다 — 바늘은 눈금 줄 위에 선다")
        sweep = d.get("sweep", 360 * (len(labels) - 1) / len(labels))
        if not isinstance(sweep, (int, float)) or not 60 <= sweep <= 360:
            raise ValueError(f"{path}.dial.sweep 은 0 에서 마지막 숫자까지의 각 60~360 입니다")


def _validate_clock_annotations(items: Any) -> None:
    if not isinstance(items, list) or not items:
        raise ValueError("items 에 시계 객체를 한 개 이상 넣으십시오")
    if any(isinstance(item, Mapping) and "dial" in item for item in items):
        _validate_scale_dials(items)
        return
    for i, item in enumerate(items):
        if not isinstance(item, Mapping):
            raise ValueError(f"items[{i}] 에 시계 설정을 객체로 넣으십시오")
        path = f"items[{i}]"
        if not isinstance(item.get("minuteTicks", False), bool):
            raise ValueError(f"{path}.minuteTicks 는 true 또는 false 로 쓰십시오")
        if not isinstance(item.get("smooth", False), bool):
            raise ValueError(f"{path}.smooth 는 true 또는 false 로 쓰십시오")
        cap = item.get("caption", [])
        if not isinstance(cap, list) or len(cap) > 2 or not all(isinstance(c, str) and c.strip() for c in cap):
            raise ValueError(f"{path}.caption 은 시계 아래 글 1~2줄(문자열 배열)입니다")
        if "shadeBetweenHands" in item and item["shadeBetweenHands"] not in ("light", "medium", "dark"):
            raise ValueError(f"{path}.shadeBetweenHands 를 light, medium, dark 중 하나로 쓰십시오")
        arcs = item.get("arcs", [])
        if not isinstance(arcs, list) or len(arcs) > 2:
            raise ValueError(f"{path}.arcs 에 시침·분침 호를 최대 두 개 넣으십시오")
        hands, radii = set(), set()
        for j, arc in enumerate(arcs):
            name = f"{path}.arcs[{j}]"
            if not isinstance(arc, Mapping) or set(arc) - {"hand", "radius", "label", "labelAngle", "labelSide"}:
                raise ValueError(f"{name} 에 hand, radius 및 선택 키 label, labelAngle, labelSide 를 넣으십시오")
            hand, radius = arc.get("hand"), arc.get("radius")
            if hand not in ("hour", "minute") or hand in hands:
                raise ValueError(f"{name}.hand 를 hour 또는 minute 중 아직 호가 없는 바늘로 쓰십시오")
            if not _vessel_in_range(radius, 0.1, 0.70) or radius in radii:
                raise ValueError(f"{name}.radius 에 시계 반지름의 0.1~0.70 배 사이에서 다른 호와 다른 수를 넣으십시오 (1 = 시계판 반지름)")
            if "label" in arc and not _vessel_label(arc["label"]):
                raise ValueError(f"{name}.label 에 시곗바늘 이름을 한 줄 문자열로 넣으십시오")
            if "labelAngle" in arc and not _vessel_in_range(arc["labelAngle"], 0, 360):
                raise ValueError(f"{name}.labelAngle 에 12시부터 시계 방향 각도 0~360 을 넣으십시오")
            if arc.get("labelSide", "outside") not in ("inside", "outside"):
                raise ValueError(f"{name}.labelSide 에 inside 또는 outside 를 넣으십시오")
            hands.add(hand)
            radii.add(radius)


def _validate_clock_band(spec: Mapping[str, Any]) -> None:
    if not isinstance(spec.get("arrow", True), bool):
        raise ValueError("arrow 는 true 또는 false 입니다(시계 사이 → 표시)")
    if "bandSide" in spec and spec["bandSide"] not in ("right", "below"):
        raise ValueError('bandSide 는 "right" 또는 "below" 입니다')
    if "band" not in spec:
        if "bandSide" in spec:
            raise ValueError("bandSide 는 band 와 함께 씁니다")
        return
    band = spec["band"]
    if not isinstance(band, Mapping) or set(band) - {"length", "minor", "marks", "shade", "brace", "note", "ends"}:
        raise ValueError("band 에 length 와 선택 키 minor, marks, shade, brace, note, ends 를 넣으십시오")
    length = band.get("length")
    if type(length) is not int or not 1 <= length <= 1440:
        raise ValueError("band.length 는 띠 전체 길이(분) 1~1440 정수입니다")
    minor = band.get("minor")
    if minor is not None and (type(minor) is not int or minor <= 0 or length % minor or length // minor > 48):
        raise ValueError("band.minor 는 length 를 나누어떨어지게 하는 작은 눈금 간격(칸 48개 이하)입니다")
    if band.get("ends", "tick") not in ("tick", "dot"):
        raise ValueError('band.ends 는 "tick"(기본) 또는 "dot" 입니다')
    marks = band.get("marks", [])
    if not isinstance(marks, list) or len(marks) > 10:
        raise ValueError("band.marks 에 눈금 글을 최대 열 개 넣으십시오")
    for i, mark in enumerate(marks):
        path = f"band.marks[{i}]"
        if not isinstance(mark, Mapping) or "at" not in mark or set(mark) - {"at", "label", "side", "arrow", "tall"}:
            raise ValueError(f"{path} 에 at 과 선택 키 label, side, arrow, tall 을 넣으십시오")
        if type(mark["at"]) is not int or not 0 <= mark["at"] <= length:
            raise ValueError(f"{path}.at 은 0~{length} 정수(분)입니다")
        if "label" in mark and not (isinstance(mark["label"], str) and mark["label"].strip()):
            raise ValueError(f"{path}.label 은 한 줄 글입니다")
        if mark.get("side", "below") not in ("above", "below"):
            raise ValueError(f'{path}.side 는 "above" 또는 "below" 입니다')
        for key in ("arrow", "tall"):
            if not isinstance(mark.get(key, False), bool):
                raise ValueError(f"{path}.{key} 는 true 또는 false 입니다")
        if mark.get("arrow") and mark.get("side") != "above":
            raise ValueError(f"{path}.arrow 는 side:\"above\" 글에만 씁니다")
    for key in ("shade", "brace"):
        if key in band:
            part = band[key]
            allowed = {"from", "to", "label"} if key == "brace" else {"from", "to"}
            if not isinstance(part, Mapping) or set(part) - allowed or not {"from", "to"} <= set(part):
                raise ValueError(f"band.{key} 에 from, to{' 와 선택 키 label' if key == 'brace' else ''} 을 넣으십시오")
            if not all(type(part[k]) is int for k in ("from", "to")) or not 0 <= part["from"] < part["to"] <= length:
                raise ValueError(f"band.{key} 는 0 ≤ from < to ≤ {length} 입니다")
    if "note" in band and not (isinstance(band["note"], str) and band["note"].strip()):
        raise ValueError("band.note 는 띠 아래 오른쪽 한 줄 글입니다")


def _clock_band(band: Mapping[str, Any], x0: float, span: float, y: float) -> str:
    """시간 띠 — 분 단위 수직선. y 는 띠 가운데 줄. 위 · 아래 자리는 `_clock_band_room` 과 같다."""
    length = band["length"]

    def xp(v: float) -> float:
        return x0 + v / length * span

    fs = 12
    parts: list[str] = []
    if "shade" in band:
        a, b = xp(band["shade"]["from"]), xp(band["shade"]["to"])
        parts.append(_rect(a, y - 6, b - a, 12, fill=_LIGHT_SHADES["medium"], stroke="none", sw=0))
    parts.append(_seg((xp(0), y), (xp(length), y), sw=1.4))
    marks = band.get("marks", [])
    tall = {m["at"] for m in marks if m.get("tall")}
    if band.get("minor"):
        for v in range(0, length + 1, band["minor"]):
            h = 9 if v in tall else 5
            parts.append(_seg((xp(v), y - h), (xp(v), y + h), sw=1.2 if v in tall else 0.9))
    for v in tall - set(range(0, length + 1, band.get("minor") or length + 1)):
        parts.append(_seg((xp(v), y - 9), (xp(v), y + 9), sw=1.2))
    if band.get("ends", "tick") == "dot":
        parts.extend(f'<circle cx="{_n(xp(v))}" cy="{_n(y)}" r="3" fill="{INK}"/>' for v in (0, length))
    elif not band.get("minor"):
        parts.extend(_seg((xp(v), y - 6), (xp(v), y + 6), sw=1.2) for v in (0, length))
    up = _clock_band_room(band, span)[0]
    rows = _clock_band_rows(band, span)
    brace_base = y - 10
    if "brace" in band:
        a, b = xp(band["brace"]["from"]) + 3, xp(band["brace"]["to"]) - 3
        parts.append(_tape_brace(a, b, brace_base, -1))
        if band["brace"].get("label"):
            parts.append(_text((a + b) / 2, brace_base - 20, band["brace"]["label"], size=fs, weight="600"))
    for m in marks:
        if "label" not in m:
            continue
        x = xp(m["at"])
        if m.get("side") == "above" and m.get("arrow"):
            ty = y - up + 7
            parts.append(_text(x, ty, m["label"], size=fs, weight="600"))
            tip = y - (9 if m["at"] in tall else 6) - 1
            parts.append(_seg((x, ty + 9), (x, tip - 5), sw=1.1))
            parts.append(f'<polygon points="{_n(x - 3.2)},{_n(tip - 6)} {_n(x + 3.2)},{_n(tip - 6)} {_n(x)},{_n(tip)}" fill="{INK}"/>')
        else:
            above = m.get("side") == "above"
            row = rows[id(m)]
            parts.append(_text(x, y + (-1 if above else 1) * (19 + 15 * row), m["label"], size=fs, weight="600"))
    if band.get("note"):
        parts.append(_text(xp(length), y + _clock_band_room(band, span)[1] - 9, band["note"], size=fs,
                           anchor="end", weight="400"))
    return "".join(parts)


def _clock_band_rows(band: Mapping[str, Any], span: float) -> dict[int, int]:
    """같은 쪽 이웃 글이 겹치면 다음 줄로(0 · 1). 화살표 글은 따로 그린다."""
    rows: dict[int, int] = {}
    for side in ("above", "below"):
        placed: list[tuple[float, float, int]] = []
        for m in sorted((m for m in band.get("marks", []) if "label" in m and not m.get("arrow")
                         and m.get("side", "below") == side), key=lambda m: m["at"]):
            x = m["at"] / band["length"] * span
            half = _label_w_max(m["label"], 12) / 2
            row = 0
            while any(r == row and x - half < right + 4 and x + half > left - 4 for left, right, r in placed):
                row += 1
            if row > 1:
                raise ValueError("시간 띠 글이 세 줄로 겹칩니다 — 글을 줄이거나 bandSide 를 바꾸십시오")
            placed.append((x - half, x + half, row))
            rows[id(m)] = row
    return rows


def _clock_band_room(band: Mapping[str, Any], span: float = 1e9) -> tuple[float, float, float]:
    """(위 자리, 아래 자리, 양 끝 글 반폭) — 띠 가운데 줄에서 잰다."""
    marks = band.get("marks", [])
    rows = _clock_band_rows(band, span)
    extra = {side: 15.0 * max([rows[id(m)] for m in marks if id(m) in rows
                               and m.get("side", "below") == side] or [0]) for side in ("above", "below")}
    up = 10.0
    if any(m.get("side") == "above" and "label" in m and not m.get("arrow") for m in marks):
        up = 27.0 + extra["above"]
    if "brace" in band:
        up = max(up, 21.0 + (16 if band["brace"].get("label") else 0))
    if any(m.get("arrow") for m in marks):
        up += 30.0
    down = 10.0
    if any(m.get("side", "below") == "below" and "label" in m for m in marks):
        down = 27.0 + extra["below"]
    if band.get("note"):
        down += 18.0
    half = max([_label_w_max(m["label"], 12) / 2 for m in marks if "label" in m] or [0])
    return up, down, half


def _clock_face(
    cx: float, cy: float, r: float, hour: int, minute: int, second: int | None,
    annotations: Mapping[str, Any],
) -> str:
    parts = [
        f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(r)}" fill="{PAPER}" '
        f'stroke="{INK}" stroke-width="2"/>',
    ]
    full = annotations.get("minuteTicks", False)
    arcs, shade = annotations.get("arcs", []), annotations.get("shadeBetweenHands")
    enhanced = bool(full or arcs or shade)
    if not enhanced:
        parts.append(f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(r + 4)}" fill="none" '
                     f'stroke="#7a9e86" stroke-width="5"/>')
    h_angle, m_angle = 30 * (hour % 12) + 0.5 * minute, 6 * minute
    if annotations.get("smooth") and second:
        # 초에 따라 분침 · 시침도 움직인다(초3 1-5-4 f1 — 2시 0분 38초의 분침은 한 칸의 38/60).
        h_angle += second / 120
        m_angle += second / 10
    reach = r - (26 if enhanced else 20)

    def at(angle: float, radius: float) -> tuple[float, float]:
        ang = math.radians(angle - 90)
        return cx + radius * math.cos(ang), cy + radius * math.sin(ang)

    def arc_path(start: float, size: float, radius: float) -> str:
        x0, y0 = at(start, radius)
        x1, y1 = at(start + size, radius)
        command = f'A {_n(radius)} {_n(radius)} 0 {int(size > 180)} 1 {_n(x1)} {_n(y1)}'
        return f'M {_n(x0)} {_n(y0)} {command}'

    if shade:
        size = (m_angle - h_angle) % 360
        start = h_angle
        if size > 180:
            start, size = m_angle, 360 - size
        if size:
            d = arc_path(start, size, reach * 0.64).replace("M ", f"M {_n(cx)} {_n(cy)} L ", 1)
            parts.append(f'<path d="{d} Z" fill="{_LIGHT_SHADES[shade]}" stroke="none"/>')
    for arc in arcs:
        angle = h_angle if arc["hand"] == "hour" else m_angle
        radius = r * arc["radius"]
        if angle:
            parts.append(f'<path d="{arc_path(0, angle, radius)}" fill="none" stroke="{INK}" stroke-width="1"/>')

    tick_count = 60 if full else 12
    marks_per_hour = tick_count // 12
    for i in range(tick_count):
        ang = math.radians(i * (360 // tick_count) - 90)
        major = i % marks_per_hour == 0
        inner, outer = r - (9 if enhanced and major else 7 if major else 5), r - 2
        sw = "1.2" if major else "0.65"
        parts.append(
            f'<line x1="{_n(cx + inner * math.cos(ang))}" y1="{_n(cy + inner * math.sin(ang))}" '
            f'x2="{_n(cx + outer * math.cos(ang))}" y2="{_n(cy + outer * math.sin(ang))}" '
            f'stroke="{INK}" stroke-width="{sw}"/>'
        )
        if major:
            lab = i // marks_per_hour or 12
            lx = cx + (r - (19 if enhanced else 14)) * math.cos(ang)
            ly = cy + (r - (19 if enhanced else 14)) * math.sin(ang)
            parts.append(_text(lx, ly, lab, size=13 if enhanced else 8, weight="600"))

    def hand(deg: float, length: float, sw: float, color: str) -> str:
        ang = math.radians(deg - 90)
        return (
            f'<line x1="{_n(cx)}" y1="{_n(cy)}" x2="{_n(cx + length * math.cos(ang))}" '
            f'y2="{_n(cy + length * math.sin(ang))}" stroke="{color}" stroke-width="{_n(sw)}" '
            f'stroke-linecap="round"/>'
        )

    # 바늘은 숫자 고리(r - 14) 안에서 멈춘다 — 긴바늘이 숫자를 덮으면 «12» 가 뭉개진다
    parts.append(hand(h_angle, reach * 0.64, 2.4, INK))
    parts.append(hand(m_angle, reach, 1.8, INK))
    if second is not None:
        s_angle = 6 * second
        # smooth 시계의 초침은 가장 길게 — 숫자 고리를 지나 작은 눈금까지(초3 1-5-4 f1).
        parts.append(hand(s_angle, r - 8 if annotations.get("smooth") else reach + 1, 1.0, "#c04545"))
    parts.append(f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="2.2" fill="{INK}"/>')
    for arc in arcs:
        if arc.get("label"):
            angle = h_angle if arc["hand"] == "hour" else m_angle
            direction = arc.get("labelAngle", angle / 2)
            theta = math.radians(direction)
            fs = 11
            offset = abs(math.sin(theta)) * _label_w_max(arc["label"], fs) / 2 + abs(math.cos(theta)) * fs * 0.56 + 3
            inside = arc.get("labelSide") == "inside"
            radius = arc["radius"] * r + (-offset if inside else offset)
            if radius <= 0:
                raise ValueError("시계 호 안쪽에 라벨 자리가 없습니다. radius 또는 labelSide 를 확인하십시오")
            x, y = at(direction, radius)
            parts.append(_text(x, y, arc["label"], size=fs, weight="600"))
    return "".join(parts)


def _clocks(spec: Mapping[str, Any]) -> str:
    """items: [{hour, minute, second?, label?, minuteTicks?, arcs?, shadeBetweenHands?, caption?, smooth?}].

    caption: 1–2 lines under the clock. smooth:true moves the minute and hour hands with the seconds.
    arrow:false drops the → between clocks. band: a time strip in minutes — {length, minor?, ends?:"tick"|"dot",
    marks?:[{at, label?, side?:"above"|"below", arrow?, tall?}], shade?:{from,to}, brace?:{from,to,label?}, note?}.
    bandSide "right" (default, beside the clocks, width 480) or "below".

    minuteTicks:true draws 60 tick marks and keeps the 12 hour numbers.
    arcs: up to two {hand:"hour"|"minute", radius:0.1..0.70, label?, labelAngle?, labelSide?}.
    Each arc sweeps clockwise from 12 to the indicated hand. Radius is a fraction
    of the dial radius. labelAngle positions the name clockwise from 12 in degrees.
    labelSide can be inside or outside (default) of the arc.
    shadeBetweenHands:"light"|"medium"|"dark" fills the smaller sector between the hands.
    """
    items = spec["items"]
    if "dial" in items[0]:
        return _scale_dials(items)
    enhanced = any(item.get("minuteTicks") or item.get("arcs") or item.get("shadeBetweenHands") for item in items)
    r, gap, pad = (86.0 if enhanced else 42.0), 28.0, 12.0
    if "band" in spec or not spec.get("arrow", True) or any(item.get("caption") for item in items):
        return _clocks_band(spec, r, gap, pad)
    parts: list[str] = []
    for i, item in enumerate(items):
        cx = pad + r + 8 + i * (2 * r + gap + 16)
        cy = pad + r + 22
        lab = item.get("label")
        if lab:
            parts.append(_text(cx, pad + 8, lab, size=11, weight="600"))
        parts.append(
            _clock_face(
                cx,
                cy,
                r,
                int(item["hour"]),
                int(item["minute"]),
                None if item.get("second") is None else int(item["second"]),
                item,
            )
        )
        if i + 1 < len(items):
            mx = cx + r + gap / 2 + 4
            parts.append(_text(mx, cy, "→", size=14))
    n = len(items)
    width = pad * 2 + n * (2 * r + 16) + (n - 1) * gap
    return _svg(width, pad + 2 * r + 36, "".join(parts))


def _clocks_band(spec: Mapping[str, Any], r: float, gap: float, pad: float) -> str:
    """엔진 6차 B4 — 시계 아래 글(caption) · 화살표 끄기 · 시간 띠(band) 를 쓰는 시계 줄."""
    items = spec["items"]
    arrow = spec.get("arrow", True)
    lines = max(len(item.get("caption", [])) for item in items)
    parts: list[str] = []
    top = pad + (22 if any(item.get("label") for item in items) else 8)
    cy = top + r
    step = 2 * r + gap + 16
    for i, item in enumerate(items):
        cx = pad + r + 8 + i * step
        if item.get("label"):
            parts.append(_text(cx, pad + 8, item["label"], size=11, weight="600"))
        parts.append(_clock_face(cx, cy, r, int(item["hour"]), int(item["minute"]),
                                 None if item.get("second") is None else int(item["second"]), item))
        for j, line in enumerate(item.get("caption", [])):
            parts.append(_text(cx, cy + r + 16 + 17 * j, line, size=12, weight="600" if j == 0 else "400"))
        if arrow and i + 1 < len(items):
            parts.append(_text(cx + r + gap / 2 + 4, cy, "→", size=14))
    n = len(items)
    width = pad * 2 + n * (2 * r + 16) + (n - 1) * gap
    height = cy + r + (8 + 17 * lines if lines else 4) + pad
    band = spec.get("band")
    if band:
        half = _clock_band_room(band)[2]
        if spec.get("bandSide", "right") == "right":
            x0 = width + 6 + half
            span = TABLE_WIDE_VIEWBOX_MAX - pad - half - x0
            if span < 120:
                raise ValueError("시계 오른쪽에 시간 띠 자리가 모자랍니다 — bandSide:\"below\" 를 쓰십시오")
            up, down, _ = _clock_band_room(band, span)
            y = max(cy, pad + up)
            parts.append(_clock_band(band, x0, span, y))
            width = TABLE_WIDE_VIEWBOX_MAX
            height = max(height, y + down + pad)
        else:
            x0 = pad + 8 + half
            span = width - pad - 8 - half - x0
            up, down, _ = _clock_band_room(band, span)
            y = height + up
            parts.append(_clock_band(band, x0, span, y))
            height = y + down + pad
    return _svg(width, height, "".join(parts))


def _scale_dials(items: list) -> str:
    """접시저울(엔진 5차 2026-12-09, 초3 2-5-5) — clocks 의 item 이 {dial:{labels, minor, needle, sweep}, caption?} 이면.

    맨 위 0 에서 시계 방향으로 숫자 눈금 labels 를 같은 간격(sweep 안)에 두고, 이웃 숫자 사이를 minor 칸으로 나눈다.
    needle 은 0 에서 센 작은 눈금 번호 — 바늘이 그 눈금 줄 위에 선다(끝은 강조색). 접시 · 받침 · 몸통을 함께 그린다.
    """
    r, pad, gap = 54.0, 10.0, 30.0
    bw = 2 * r + 34
    parts: list[str] = []
    height = 0.0
    for i, item in enumerate(items):
        d = item["dial"]
        labels, minor = d["labels"], d.get("minor", 1)
        steps = (len(labels) - 1) * minor
        sweep = float(d.get("sweep", 360 * (len(labels) - 1) / len(labels)))
        x0 = pad + i * (bw + 16 + gap)
        cx = x0 + 8 + bw / 2
        plate_y = pad + 10
        parts.append(_rect(cx - bw / 2 - 8, plate_y, bw + 16, 7, rx=3, fill="#e8e8e3", sw=1.4))
        parts.append(_rect(cx - 9, plate_y + 7, 18, 9, fill="#e8e8e3", sw=1.3))
        top = plate_y + 16
        bh = 2 * r + 34
        parts.append(f'<path d="M {_n(cx - bw / 2)} {_n(top)} L {_n(cx + bw / 2)} {_n(top)} '
                     f'L {_n(cx + bw / 2 + 6)} {_n(top + bh)} L {_n(cx - bw / 2 - 6)} {_n(top + bh)} Z" '
                     f'fill="#f4f4f2" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>')
        cy = top + 17 + r
        parts.append(f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(r)}" fill="{PAPER}" stroke="{INK}" stroke-width="1.6"/>')

        def at(k: float, rad: float) -> tuple[float, float]:
            a = math.radians(sweep * k / steps)
            return cx + rad * math.sin(a), cy - rad * math.cos(a)

        for k in range(steps + 1):
            major = k % minor == 0
            parts.append(_seg(at(k, r - (10 if major else 5.5)), at(k, r - 1), sw=1.5 if major else 0.8))
            if major:
                x, y = at(k, r - 21)
                parts.append(_text(x, y, labels[k // minor], size=10, weight="400"))
        if "needle" in d:
            tip, mid = at(d["needle"], r - 3), at(d["needle"], r * 0.45)
            parts.append(_seg((cx, cy), mid, sw=1.8))
            parts.append(f'<line x1="{_n(mid[0])}" y1="{_n(mid[1])}" x2="{_n(tip[0])}" y2="{_n(tip[1])}" '
                         f'stroke="{EMPH}" stroke-width="1.8" data-figure-emphasis="1"/>')
            parts.append(f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="3.2" fill="{INK}"/>')
        height = top + bh
        if item.get("caption"):
            parts.append(_text(cx, height + 14, item["caption"], size=12, weight="400"))
            height += 22
    n = len(items)
    return _svg(pad * 2 + n * (bw + 16) + (n - 1) * gap, height + pad, "".join(parts))


# 표 칸의 좌우 여백(한쪽). 글자와 세로줄 사이 최소 틈.
TABLE_CELL_PAD = 5.0
# 열 최소 폭. 숫자 한 칸짜리 열이 실보다 좁아지지 않게.
TABLE_MIN_CW = 24.0


def _table_widths(
    label_widths: list[list[float]], usable: float, base: float, *, equal_from: int | None,
    min_cw: float = TABLE_MIN_CW, cell_pad: float = TABLE_CELL_PAD,
) -> list[float]:
    """열 폭을 **내용에 비례해** 나눈다. 못 담으면 **던진다** (D-70).

    옛 규칙은 `cw = min(56, usable/cols)` 균등이었다. 그러면 「10이상~20미만」 같은
    8자 계급 라벨이 든 열과 「5」 한 자짜리 도수 열이 **같은 폭**이라 긴 쪽 첫 글자가
    열 밖으로 나갔다(실렌더 확인, `C:/tmp/wave3-probe.png`). 잘린 그림은 지면에서
    티가 안 나고 에러도 안 난다 — 그래서 **조용히 자르지 않고 던진다.**

    ## 총 폭은 «오늘의 지면»을 바닥으로 깐다

    `base`(= 옛 규칙이 내던 총 폭) 보다 **모자라면 base 를 그대로 쓰고 배분만 바꾼다.**
    그래야 지금 잘 나오는 표가 **viewBox 폭이 한 단위도 안 바뀐다** — 폭 하나로 지면
    등급(140/240px)이 갈리므로, 안 그러면 멀쩡한 표의 글자 크기까지 같이 뒤집힌다
    (CLAUDE.md 2026-08-23). 필요 폭이 base 를 넘을 때에만 넓히고, 상한(`usable`)을
    넘으면 던진다.
    """
    need = [
        max(min_cw, max(col) + cell_pad * 2)
        for col in label_widths
    ]
    if equal_from is not None and equal_from < len(need):
        data_width = max(need[equal_from:])
        need[equal_from:] = [data_width] * (len(need) - equal_from)
    total_need = sum(need)
    if total_need > usable:
        widest = max(range(len(need)), key=lambda i: need[i])
        raise ValueError(
            f"표가 지면 폭을 넘습니다 (필요 {total_need:.0f} > {usable:.0f}단위, "
            f"가장 넓은 열 {widest + 1}번 {need[widest]:.0f}). maxWidth 를 확인하거나 표를 나누십시오"
        )
    total = max(base, total_need)
    return [w * total / total_need for w in need]


def _table_align(spec: Mapping[str, Any], cols: int) -> list[str]:
    """칸 정렬. 문자열이면 모든 열에, 배열이면 열마다.

    줄기와 잎 그림은 **잎이 왼쪽 정렬**이라야 자릿수가 세로로 맞는다 — 가운데 정렬이면
    행마다 잎의 시작 x 가 달라져 「몇 번째 잎인가」를 셀 수 없다.
    """
    raw = spec.get("align", "center")
    vals = raw if isinstance(raw, list) else [raw] * cols
    if len(vals) != cols:
        raise ValueError(f"align 배열은 열 수({cols})와 같아야 합니다")
    for v in vals:
        if v not in ("center", "left"):
            raise ValueError('align 은 "center" 또는 "left" 여야 합니다')
    return list(vals)


def _table_grid(spec: Mapping[str, Any]) -> list[list[Any]]:
    headers = spec["headers"]
    rows = spec["rows"]
    if not isinstance(rows, list):
        raise ValueError("rows 는 행 배열이어야 합니다")
    if headers is not None and (not isinstance(headers, list) or not headers):
        raise ValueError("headers 는 비어 있지 않은 배열이어야 합니다. 머리 행이 없으면 null 을 쓰십시오")
    grid = rows if headers is None else [headers, *rows]
    if not grid or not isinstance(grid[0], list) or not grid[0]:
        raise ValueError("headers 가 null 이면 rows 에 한 칸 이상의 행을 넣으십시오")
    cols = len(grid[0])
    if any(not isinstance(row, list) or len(row) != cols for row in grid):
        raise ValueError(f"모든 행을 같은 칸 수({cols})의 배열로 맞추십시오")
    return grid


def _validate_table(spec: Mapping[str, Any], *, narrow_ok: bool = False) -> None:
    _validate_label_metrics(spec)
    grid = _table_grid(spec)
    rows, cols = len(grid), len(grid[0])
    if "shadeTone" in spec:
        _validate_tape_shade(spec["shadeTone"], "shadeTone")
    for key in ("headerFill", "headerColumn", "equalDataColumns"):
        if key in spec and not isinstance(spec[key], bool):
            raise ValueError(f"{key} 는 true 또는 false 여야 합니다")
    for key in ("shadeCells", "circleCells"):
        cells = spec.get(key, [])
        if not isinstance(cells, list):
            raise ValueError(f"{key} 에 [행, 열] 좌표의 배열을 넣으십시오")
        for i, cell in enumerate(cells):
            if not isinstance(cell, list) or len(cell) != 2 or any(type(n) is not int for n in cell):
                raise ValueError(f"{key}[{i}] 에 0부터 세는 정수 [행, 열] 을 넣으십시오")
            r, c = cell
            if not (0 <= r < rows and 0 <= c < cols):
                raise ValueError(f"{key}[{i}] 를 행 0~{rows - 1}, 열 0~{cols - 1} 안의 칸으로 고치십시오")
    for key in ("shadeColumns", "hatchColumns", "mutedColumns"):
        columns = spec.get(key, [])
        if not isinstance(columns, list):
            raise ValueError(f"{key} 에 0부터 세는 열 번호의 배열을 넣으십시오")
        for i, c in enumerate(columns):
            if type(c) is not int or not 0 <= c < cols:
                raise ValueError(f"{key}[{i}] 를 열 0~{cols - 1} 사이의 정수로 고치십시오")
    if "columnTitle" in spec and not isinstance(spec["columnTitle"], str):
        raise ValueError("columnTitle 에 열 제목 문자열을 넣으십시오")
    if spec.get("columnTitleAlign", "center") not in ("center", "left", "right"):
        raise ValueError('columnTitleAlign 은 "center", "left" 또는 "right" 여야 합니다')
    if "footer" in spec:
        _validate_tape_label(spec["footer"], "footer")
    if spec.get("textWeight", "bold") not in ("bold", "normal"):
        raise ValueError('textWeight 는 "bold" 또는 "normal" 이어야 합니다')
    if spec.get("borders", "grid") not in ("grid", "columns", "ladder", "open"):
        raise ValueError('borders 는 "grid", "columns", "ladder" 또는 "open" 이어야 합니다')
    if spec.get("borders") == "ladder" and (spec["headers"] is not None or rows < 2 or cols < 2
                                            or "rowRules" in spec or "columnRules" in spec):
        raise ValueError('borders:"ladder" 는 headers:null · 두 줄 · 두 칸 이상, rowRules · columnRules 없이 씁니다')
    for key, count in (("rowRules", rows), ("columnRules", cols)):
        if key not in spec:
            continue
        seen = set()
        for i, rule in enumerate(_tape_list(spec[key], key, 0, count - 1)):
            path = f"{key}[{i}]"
            _tape_object(rule, path, {"before", "style"}, set())
            index = rule["before"]
            if type(index) is not int or not 1 <= index < count or index in seen:
                raise ValueError(f"{path}.before 에 1~{count - 1} 사이의 서로 다른 칸 번호를 넣으십시오")
            if rule["style"] not in ("single", "double", "thick"):
                raise ValueError(f'{path}.style 은 "single", "double" 또는 "thick" 여야 합니다')
            seen.add(index)
    if "rowHeight" in spec and not _vessel_in_range(spec["rowHeight"], 24, 96):
        raise ValueError("rowHeight 는 24~96 사이여야 합니다")
    cell_lines = spec.get("cellLines", [])
    if not isinstance(cell_lines, list) or len(cell_lines) > rows * cols:
        raise ValueError("cellLines 에 {at:[행, 열], lines} 객체를 칸마다 하나씩 넣으십시오")
    seen = set()
    for i, cell in enumerate(cell_lines):
        path = f"cellLines[{i}]"
        _tape_object(cell, path, {"at", "lines"}, set())
        at = cell["at"]
        if (not isinstance(at, list) or len(at) != 2 or any(type(n) is not int for n in at)
                or not (0 <= at[0] < rows and 0 <= at[1] < cols)):
            raise ValueError(f"{path}.at 에 표 안의 [행, 열] 번호를 0부터 넣으십시오")
        if tuple(at) in seen:
            raise ValueError(f"{path} 의 칸에 여러 줄 라벨이 이미 있습니다")
        seen.add(tuple(at))
        _validate_tape_label(cell["lines"], f"{path}.lines")
    if "rowEndLabels" in spec:
        labels = spec["rowEndLabels"]
        count = len(spec["rows"])
        if not isinstance(labels, list) or len(labels) != count or any(not isinstance(s, str) for s in labels):
            raise ValueError(f"rowEndLabels 는 본문 행 수({count})와 같은 문자열 배열이어야 합니다. 빈 라벨은 \"\" 를 쓰십시오")
    max_width = spec.get("maxWidth", int(TABLE_VIEWBOX_MAX))
    # 나란한 두 표(tableStack layout:"row")는 한 표가 넓은 지면의 반 — 160 부터 받는다.
    floor = 160 if narrow_ok else TABLE_VIEWBOX_MAX
    if type(max_width) is not int or not floor <= max_width <= TABLE_WIDE_VIEWBOX_MAX:
        raise ValueError(f"maxWidth 는 {floor:g}~{TABLE_WIDE_VIEWBOX_MAX} 사이의 정수여야 합니다")
    arrows = spec.get("columnArrows", [])
    if not isinstance(arrows, list):
        raise ValueError("columnArrows 에 {from, to, label, dashed?} 객체의 배열을 넣으십시오")
    lanes: dict[tuple[str, int], set[int]] = {}
    for i, arrow in enumerate(arrows):
        path = f"columnArrows[{i}]"
        if not isinstance(arrow, Mapping) or set(arrow) - {"from", "to", "label", "dashed", "side"}:
            raise ValueError(f"{path} 에 from, to, label 과 선택 키 dashed·side 만 넣으십시오")
        start, end = arrow.get("from"), arrow.get("to")
        if any(type(col) is not int or not 0 <= col < cols for col in (start, end)):
            raise ValueError(f"{path} 의 from·to 를 열 0~{cols - 1} 사이의 정수로 고치십시오")
        if end - start not in (1, 2):
            raise ValueError(f"{path} 는 오른쪽 이웃 열 또는 한 열을 건너뛴 열로 향하게 하십시오")
        side = arrow.get("side", "below")
        if side not in ("above", "below"):
            raise ValueError(f'{path}.side 는 "above" 또는 "below" 여야 합니다')
        occupied = lanes.setdefault((side, end - start), set())
        intervals = range(start, end)
        if not occupied.isdisjoint(intervals):
            raise ValueError(f"{path} 는 같은 쪽·같은 높이의 다른 화살표와 겹칩니다")
        occupied.update(intervals)
        if not isinstance(arrow.get("label"), str) or not arrow["label"].strip():
            raise ValueError(f"{path}.label 에 화살표 라벨 문자열을 넣으십시오")
        if not isinstance(arrow.get("dashed", False), bool):
            raise ValueError(f"{path}.dashed 는 true 또는 false 여야 합니다")
    row_arrows = spec.get("rowArrows", [])
    shared = spec.get("rowArrowLane", "separate")
    if shared not in ("separate", "shared"):
        raise ValueError('rowArrowLane 은 "separate"(기본) 또는 "shared" 입니다')
    if not isinstance(row_arrows, list) or len(row_arrows) > (8 if shared == "shared" else 4):
        raise ValueError("rowArrows 에 {from, to, label} 객체를 최대 네 개(rowArrowLane:\"shared\" 면 여덟 개) 넣으십시오")
    if shared == "shared":
        spans = sorted((min(a.get("from", 0), a.get("to", 0)), max(a.get("from", 0), a.get("to", 0)))
                       for a in row_arrows if isinstance(a, Mapping))
        if any(b[0] < a[1] for a, b in zip(spans, spans[1:])):
            raise ValueError('rowArrowLane:"shared" 의 화살표는 행 구간이 겹치지 않아야 합니다')
    body_rows = rows - int(spec["headers"] is not None)
    starts = spec.get("rowStartLabels")
    if starts is not None and (not isinstance(starts, list) or len(starts) != body_rows
                               or not all(isinstance(v, str) for v in starts)):
        raise ValueError(f"rowStartLabels 는 본문 행마다 하나씩 글자 {body_rows}개(없으면 \"\")입니다")
    # points: [[행, 열]] — 그 칸 오른쪽 세로 금 위(글줄 높이)에 소수점. 마지막 열은 오른쪽 금이 테두리라 안 된다.
    for i, at in enumerate(_tape_list(spec.get("points", []), "points", 0, 8)):
        if not (isinstance(at, list) and len(at) == 2 and all(type(v) is int for v in at)
                and 0 <= at[0] < rows and 0 <= at[1] < cols - 1):
            raise ValueError(f"points[{i}] 는 [행 0~{rows - 1}, 열 0~{cols - 2}] — 그 칸 오른쪽 금 위의 소수점입니다")
    # cellArrows: [{from:[행,열], to:[행,열]}] — 칸 가운데에서 칸 가운데로(끝을 조금 줄인) 곧은 화살표.
    for i, arrow in enumerate(_tape_list(spec.get("cellArrows", []), "cellArrows", 0, 8)):
        path = f"cellArrows[{i}]"
        _tape_object(arrow, path, {"from", "to"}, set())
        cells = (arrow["from"], arrow["to"])
        if not all(isinstance(c, list) and len(c) == 2 and all(type(v) is int for v in c)
                   and 0 <= c[0] < rows and 0 <= c[1] < cols for c in cells) or cells[0] == cells[1]:
            raise ValueError(f"{path} 의 from · to 는 서로 다른 칸 [행, 열] 입니다")
    for i, brace in enumerate(_tape_list(spec.get("columnBraces", []), "columnBraces", 0, 8)):
        path = f"columnBraces[{i}]"
        _tape_object(brace, path, {"from", "to"}, {"label", "side"})
        if any(type(brace[k]) is not int or not 0 <= brace[k] < cols for k in ("from", "to")) \
                or brace["from"] > brace["to"]:
            raise ValueError(f"{path} 의 from ≤ to 를 열 0~{cols - 1} 로 쓰십시오")
        if brace.get("side", "below") not in ("above", "below"):
            raise ValueError(f'{path}.side 는 "above" 또는 "below" 입니다')
        if "label" in brace:
            _validate_tape_label(brace["label"], f"{path}.label")
    for i, arrow in enumerate(row_arrows):
        path = f"rowArrows[{i}]"
        if not isinstance(arrow, Mapping) or set(arrow) != {"from", "to", "label"}:
            raise ValueError(f"{path} 에 from, to, label 을 넣으십시오")
        start, end = arrow["from"], arrow["to"]
        if any(type(r) is not int or not 0 <= r < rows for r in (start, end)):
            raise ValueError(f"{path} 의 from·to 를 행 0~{rows - 1} 사이의 정수로 고치십시오")
        if start == end:
            raise ValueError(f"{path} 의 from 과 to 에 서로 다른 행 번호를 넣으십시오")
        if not _vessel_label(arrow["label"]):
            raise ValueError(f"{path}.label 에 한 줄 문자열을 넣으십시오")


def _validate_table_stack(spec: Mapping[str, Any]) -> None:
    _validate_label_metrics(spec)
    if spec.get("layout", "column") not in ("column", "row"):
        raise ValueError('tableStack.layout 은 "column"(위아래, 기본) 또는 "row"(나란히) 입니다')
    allowed = OPTIONAL["table"] - {"label_metrics"}
    for i, table in enumerate(_tape_list(spec["tables"], "tables", 2, 2)):
        path = f"tables[{i}]"
        _tape_object(table, path, KIND_FIELDS["table"], allowed)
        try:
            _validate_table(table, narrow_ok=spec.get("layout") == "row")
        except ValueError as exc:
            raise ValueError(f"{path}: {exc}") from exc


def _table(spec: Mapping[str, Any]) -> str:
    """Cell marks use [row, column] indices in the rendered grid, starting at 0.

    headers:null omits the top row; with headers, row 0 is the header.
    shadeCells paints selected cells; shadeColumns takes zero-based column indices and paints
    the entire columns, including headers. circleCells draws rounded rings around selected labels.
    hatchColumns adds pale diagonal strokes; mutedColumns lightens the text. The two lists
    are independent and use the same zero-based indices, including the row-head column.
    shadeTone optionally selects light, medium or dark for the marked cells and columns.
    headerFill:false removes the default header color; headerColumn:true bolds the first body column.
    columnTitle (string) is centered above the data columns by default. columnTitleAlign:"left"
    or "right" aligns it to that edge of the whole table. footer centers a tapeRows-style label
    below the table and its arrows. rowEndLabels (one string per body row, or "" for no label)
    places text outside the right edge.
    borders:"columns" keeps only interior column dividers; "grid" is the default.
    borders:"open" keeps every row rule and interior divider but no outer left/right edge
    (high-school probability tables). textWeight:"normal" sets every cell in regular weight.
borders:"ladder" (headers:null) draws the short-division ladder of elementary textbooks:
a vertical rule after the first column and a rule under each row but the last, both only
beside the value columns — first column = divisors, last row = what remains ("" in column 0).
    rowRules and columnRules take [{before,style:"single"|"double"|"thick"}]. The index
    before is zero-based in the rendered grid, including headers. Only interior boundaries
    may be specified. A rule draws in place of the default boundary, even in columns mode.
    maxWidth (integer 240–480, default 240) allows a wider table. equalDataColumns:true gives
    the value columns equal widths, excluding the first column when headerColumn:true.
    columnArrows takes [{from, to, label, dashed?, side?}], pointing rightward one or two
    zero-based columns. side is above or below (default). Two-column arrows sit farther from
    the table than adjacent-column arrows. Arrows in the same lane may not overlap.
    rowArrows takes [{from, to, label}] with distinct zero-based rows in the rendered grid.
    It connects the row centers on the right of the table and labels each arrow once.
    cellLines takes [{at:[row,column],lines}] to replace a cell's rendered label. It uses
    the tapeRows label syntax: a list of lines, each a string or a list of text/math runs.
    points [[row, column]] puts a decimal point on the vertical line right of that cell (not the last column).
    cellArrows [{from:[row,column], to:[row,column]}] draws a straight arrow between cell centers.
    rowHeight (24–96) sets one common height for the grid, including its header. If unset,
    the renderer grows all rows as needed. Explicit heights must fit every label.
    The server supplies label_metrics for typeset labels in marked tables.
    """
    metrics = spec.get("label_metrics", {})
    return _svg(*_table_layout(spec, metrics), label_metrics=metrics)


def _table_rules(positions, start, end, rules, indices, *, vertical=False):
    styles = {rule["before"]: rule["style"] for rule in rules}
    width = 1.0 if vertical else 1.2
    for i in sorted(set(indices) | styles.keys()):
        style = styles.get(i, "single")
        for offset in ((-1.5, 1.5) if style == "double" else (0,)):
            at = positions[i] + offset
            a, b = ((at, start), (at, end)) if vertical else ((start, at), (end, at))
            yield _seg(a, b, sw=2.4 if style == "thick" else width)


def _table_layout(
    spec: Mapping[str, Any], metrics: Mapping[str, list[float]], *, compact: bool = False,
) -> tuple[float, float, str]:
    """compact — 나란한 두 표(tableStack layout:"row") 안: 글자 12 로 재고 열 최소 20 · 칸 안 여백 3 · 바깥 여백 4."""
    headers, rows = spec["headers"], spec["rows"]
    grid = rows if headers is None else [headers, *rows]
    cols = len(grid[0])
    align = _table_align(spec, cols)
    shade_cells = {tuple(cell) for cell in spec.get("shadeCells", [])}
    shade_columns = set(spec.get("shadeColumns", []))
    hatch_columns = set(spec.get("hatchColumns", []))
    muted_columns = set(spec.get("mutedColumns", []))
    shade_fill = _LIGHT_SHADES.get(spec.get("shadeTone"), FAINT)
    circle_cells = {tuple(cell) for cell in spec.get("circleCells", [])}
    header_fill = spec.get("headerFill", True)
    header_column = spec.get("headerColumn", False)
    column_title = spec.get("columnTitle", "")
    row_ends = spec.get("rowEndLabels", [])
    arrows = spec.get("columnArrows", [])
    row_arrows = spec.get("rowArrows", [])
    multiline = {tuple(item["at"]): item["lines"] for item in spec.get("cellLines", [])}
    columns_only = spec.get("borders") == "columns"
    ladder = spec.get("borders") == "ladder"
    row_rules = spec.get("rowRules", [])
    column_rules = spec.get("columnRules", [])
    open_sides = spec.get("borders") == "open"
    plain = spec.get("textWeight") == "normal"
    custom_grid = columns_only or ladder or open_sides or bool(row_rules or column_rules)

    def label_width(label: str, size: float) -> float:
        return _measured_label(label, size, metrics)[0]

    pad, rh = (4.0, 24.0) if compact else (8.0, 24.0)
    size0 = 12 if compact else 13
    end_space = max((label_width(label, size0) for label in row_ends), default=0)
    end_space += TABLE_CELL_PAD if end_space else 0
    side_widths = [label_width(arrow["label"], size0) + 23 for arrow in row_arrows]
    if spec.get("rowArrowLane") == "shared" and side_widths:
        # 이웃 행 사이 화살표가 한 열을 같이 쓴다(초4 1-1-1 f2 — 묶음 풀기 다섯 번).
        side_widths = [max(side_widths)] + [0.0] * (len(side_widths) - 1)
    side_space = sum(side_widths)
    row_starts = spec.get("rowStartLabels", [])
    start_space = max((label_width(label, size0) for label in row_starts), default=0)
    start_space += TABLE_CELL_PAD if start_space else 0
    column_braces = spec.get("columnBraces", [])
    usable = spec.get("maxWidth", TABLE_VIEWBOX_MAX) - pad * 2 - end_space - side_space - start_space
    # 옛 균등 규칙이 내던 총 폭 — 이보다 좁히지 않는다(지금 지면을 그대로 둔다).
    base = min(56.0, usable / cols) * cols
    cell_blocks = {at: _tape_label_layout(lines, metrics) for at, lines in multiline.items()}
    label_widths = [
        [cell_blocks[r, c][0] if (r, c) in cell_blocks else label_width(str(row[c]), size0)
         for r, row in enumerate(grid)]
        for c in range(cols)
    ]
    data_start = int(header_column)
    widths = _table_widths(label_widths, usable, base,
                           equal_from=data_start if spec.get("equalDataColumns") else None,
                           min_cw=20.0 if compact else TABLE_MIN_CW,
                           cell_pad=3.0 if compact else TABLE_CELL_PAD)
    if ladder:
        # 교과서의 거꾸로 나눗셈은 칸이 좁다 — 나누는 수 칸은 글자 + 여백, 수 칸은 고르게.
        data = max(max(col) for col in label_widths[1:]) + 22
        widths = [max(label_widths[0]) + 18] + [data] * (cols - 1)
    # 글자 크기는 **가장 좁은 열**이 정한다 — 균등이던 시절과 같은 규칙이라
    # 폭이 안 바뀐 표는 크기도 그대로다.
    fs = 13 if min(widths) >= 36 else 12
    if metrics:
        # Allow for the numeric baseline shift when MathJax centers a tall fraction.
        plain_cells = (str(cell) for r, row in enumerate(grid) for c, cell in enumerate(row)
                       if (r, c) not in multiline)
        for label in [column_title, *row_ends, *plain_cells]:
            if label in metrics:
                _, ascent, descent = _measured_label(label, fs, metrics)
                rh = max(rh, 2 * max(ascent, descent + fs * 0.4) + 4)
    title_height = rh
    if fs != 13:
        cell_blocks = {at: _tape_label_layout(lines, metrics, fs) for at, lines in multiline.items()}
    if cell_blocks:
        rh = max(rh, 6 + max(block[1] for block in cell_blocks.values()))
    if "rowHeight" in spec:
        if spec["rowHeight"] < rh:
            raise ValueError(f"rowHeight 를 글자가 들어가는 {rh:.1f} 이상으로 정하십시오")
        rh = spec["rowHeight"]
    else:
        title_height = rh
    above = max((a["to"] - a["from"] for a in arrows if a.get("side") == "above"), default=0)
    below = max((a["to"] - a["from"] for a in arrows if a.get("side", "below") == "below"), default=0)
    brace_blocks = [(b, _tape_label_layout(b.get("label"), metrics, fs)) for b in column_braces]
    brace_up = max([18 + blk[1] for b, blk in brace_blocks if b.get("side") == "above"] or [0])
    brace_down = max([18 + blk[1] for b, blk in brace_blocks if b.get("side", "below") == "below"] or [0])
    top = pad + (title_height if column_title else 0) + rh * above + brace_up
    bottom = top + rh * len(grid)
    xs = [pad + start_space]
    for w in widths:
        xs.append(xs[-1] + w)
    total_w = xs[-1] - pad - start_space
    pad_l = pad + start_space  # 표의 왼쪽 끝(왼쪽 바깥 라벨이 있으면 그만큼 오른쪽)

    centers = [xs[i] + widths[i] / 2 for i in range(cols)]
    # 기존 표의 세로줄 순서는 SVG 바이트 호환을 위해 유지한다.
    grid_in_front = bool(shade_cells or shade_columns or hatch_columns or circle_cells or column_title or arrows or row_arrows or multiline
                         or header_column or headers is None or not header_fill)
    parts = []
    if column_title:
        title_align = spec.get("columnTitleAlign", "center")
        x0 = xs[data_start] if title_align == "center" else pad_l
        if label_width(column_title, fs) > xs[-1] - x0:
            raise ValueError("columnTitle 이 본문 열 폭을 넘습니다. maxWidth 또는 제목 위치를 확인하십시오")
        x, anchor = {"left": (x0, "start"), "center": ((x0 + xs[-1]) / 2, "middle"),
                     "right": (xs[-1], "end")}[title_align]
        parts.append(_text(x, pad + title_height / 2, column_title, size=fs, anchor=anchor))

    def divider(x: float) -> str:
        return (f'<line x1="{_n(x)}" y1="{_n(top)}" x2="{_n(x)}" y2="{_n(bottom)}" '
                f'stroke="{INK}" stroke-width="1"/>')

    for r, row in enumerate(grid):
        y = top + rh * r
        is_header = headers is not None and r == 0
        fill = "#d7e0e8" if is_header and header_fill else PAPER
        marked = [i for i in range(cols) if i in shade_columns or (r, i) in shade_cells]
        if marked or hatch_columns:
            parts.append(_rect(pad_l, y, total_w, rh, fill=fill, stroke="none", sw=0))
            parts.extend(_rect(xs[i], y, widths[i], rh, fill=shade_fill, stroke="none", sw=0)
                         for i in marked)
            for i in sorted(hatch_columns):
                d = _diagonal_hatch(xs[i] + 0.5, y + 0.5, widths[i] - 1, rh - 1, 4.5)
                parts.append(f'<path d="{d}" fill="none" stroke="#cccccc" stroke-width="0.7" data-figure-tone="hatch"/>')
            fill = "none"
        if custom_grid:
            if fill != "none":
                parts.append(_rect(pad_l, y, total_w, rh, fill=fill, stroke="none", sw=0))
        else:
            parts.append(_rect(pad_l, y, total_w, rh, sw=1.2, fill=fill))
        for i, cell in enumerate(row):
            left = not is_header and align[i] == "left"
            cx = xs[i] + TABLE_CELL_PAD if left else centers[i]
            block = cell_blocks.get((r, i))
            if (r, i) in circle_cells:
                ink_width = block[0] if block else label_width(str(cell), fs)
                ring_h = rh - 4
                ring_w = min(widths[i] - 4, max(ring_h, ink_width + 6))
                center = cx + ink_width / 2 if left else cx
                ring_x = max(xs[i] + 2, min(center - ring_w / 2, xs[i + 1] - ring_w - 2))
                parts.append(_rect(ring_x, y + 2, ring_w, ring_h, rx=ring_h / 2,
                                   fill="none", sw=1.2))
            weight = "400" if plain else "700" if is_header or (header_column and i == 0) else "400" if ladder else "600"
            if ladder and str(cell) == "":
                continue  # 빈 <text> 가 지면 조판에서 옆 칸 라벨을 못 바꾸게 했다(L 밖 첫 칸)
            if block:
                parts.extend(_tape_text_block(cx, y + (rh - block[1]) / 2, block, fs,
                                              left=left, weight=weight, muted=i in muted_columns,
                                              center_runs=plain))
            else:
                parts.append(_text(cx, y + rh / 2, cell, size=fs,
                                   anchor="start" if left else "middle", weight=weight, muted=i in muted_columns))
            if is_header and i and not grid_in_front and not custom_grid:
                parts.append(divider(xs[i]))
    if ladder:
        # 거꾸로 나눗셈(공약수로 나누기): 나누는 수 오른쪽 세로줄 + 각 단 아래 가로줄 — 마지막 줄은 L 밖.
        last = top + rh * (len(grid) - 1)
        parts.append(_seg((xs[1], top + 3), (xs[1], last), sw=1.2))
        parts.extend(_seg((xs[1], top + rh * (r + 1)), (xs[-1], top + rh * (r + 1)), sw=1.2)
                     for r in range(len(grid) - 1))
    elif custom_grid:
        ys = [top + rh * r for r in range(len(grid) + 1)]
        parts.extend(_table_rules(ys, pad_l, xs[-1], row_rules, () if columns_only else range(len(ys))))
        parts.extend(_table_rules(xs, top, bottom, column_rules,
                                  range(1, cols) if columns_only or open_sides else range(cols + 1), vertical=True))
    elif grid_in_front:
        parts.extend(divider(x) for x in xs[1:-1])
    for r, label in enumerate(row_ends):
        if label:
            y = top + rh * (r + int(headers is not None) + 0.5)
            parts.append(_text(xs[-1] + TABLE_CELL_PAD, y, label, size=fs, anchor="start"))
    for arrow in arrows:
        x0, x1 = centers[arrow["from"]], centers[arrow["to"]]
        if label_width(arrow["label"], fs) > x1 - x0 - 4:
            raise ValueError(f"columnArrows 의 {arrow['from']}→{arrow['to']} 라벨이 열 간격을 넘습니다. maxWidth 를 확인하십시오")
        offset = (arrow["to"] - arrow["from"] - 1) * rh
        edge, sign = (top, -1) if arrow.get("side") == "above" else (bottom, 1)
        parts.append(_arrow_right(x0 + 3, x1 - 3, edge + sign * (offset + 9), dashed=arrow.get("dashed", False)))
        parts.append(_text((x0 + x1) / 2, edge + sign * (offset + 23), arrow["label"], size=fs))
    x = xs[-1] + end_space + 13
    shared_lane = spec.get("rowArrowLane") == "shared"
    for arrow, slot in zip(row_arrows, side_widths):
        y0 = top + (arrow["from"] + 0.5) * rh
        y1 = top + (arrow["to"] + 0.5) * rh
        draw_arrow = _arrow_down if y1 > y0 else _arrow_up
        parts.append(draw_arrow(x, y0, y1))
        parts.append(_text(x + 8, (y0 + y1) / 2, arrow["label"], size=fs, anchor="start"))
        x += 0 if shared_lane else slot
    for r, label in enumerate(row_starts):
        if label:
            y = top + rh * (r + int(headers is not None) + 0.5)
            parts.append(_text(pad_l - TABLE_CELL_PAD, y, label, size=fs, anchor="end"))
    brace_base = {"below": bottom + rh * below + 4, "above": top - rh * above - 4}
    for brace, block in brace_blocks:
        side = brace.get("side", "below")
        sign = 1 if side == "below" else -1
        x0, x1 = xs[brace["from"]] + 3, xs[brace["to"] + 1] - 3
        y0 = brace_base[side]
        parts.append(_tape_brace(x0, x1, y0, sign))
        if block[2]:
            ty = y0 + 14 if side == "below" else y0 - 14 - block[1]
            parts.extend(_tape_text_block((x0 + x1) / 2, ty, block, fs))
    for r, c in spec.get("points", []):
        parts.append(f'<circle cx="{_n(xs[c + 1])}" cy="{_n(top + rh * r + rh / 2 + fs * 0.32)}" r="2.2" fill="{INK}"/>')
    for arrow in spec.get("cellArrows", []):
        (r0, c0), (r1, c1) = arrow["from"], arrow["to"]
        ax, ay = centers[c0], top + rh * (r0 + 0.5)
        bx, by = centers[c1], top + rh * (r1 + 0.5)
        dx, dy = bx - ax, by - ay
        d = math.hypot(dx, dy)
        ux, uy = dx / d, dy / d
        sx, sy, ex, ey = ax + ux * fs * 0.7, ay + uy * fs * 0.7, bx - ux * fs * 0.7, by - uy * fs * 0.7
        hx, hy = ex - ux * 6, ey - uy * 6
        parts.append(_seg((sx, sy), (hx, hy), sw=1.1))
        parts.append(f'<polygon points="{_n(ex)},{_n(ey)} {_n(hx - uy * 3.2)},{_n(hy + ux * 3.2)} '
                     f'{_n(hx + uy * 3.2)},{_n(hy - ux * 3.2)}" fill="{INK}"/>')
    height = bottom + pad + rh * below + brace_down
    if "footer" in spec:
        block = _tape_label_layout(spec["footer"], metrics, fs)
        if block[0] > total_w:
            raise ValueError("footer 가 표 폭을 넘습니다. 줄을 나누거나 maxWidth 를 확인하십시오")
        parts.extend(_tape_text_block(pad_l + total_w / 2, height, block, fs))
        height += block[1] + pad
    return pad * 2 + start_space + total_w + end_space + side_space, height, "".join(parts)


def _table_stack(spec: Mapping[str, Any]) -> str:
    """Two vertically stacked tables, centered independently in one SVG.

    tables: exactly two table objects (headers, rows, and table options, without version or kind).
    A table's columnTitle, shadeColumns, hatchColumns and mutedColumns apply only to that table.
    Use the same shadeTone in both tables for a visual match. The server supplies label_metrics.
    """
    metrics = spec.get("label_metrics", {})
    row = spec.get("layout", "column") == "row"
    layouts = [_table_layout(table, metrics, compact=row) for table in spec["tables"]]
    if row:
        # 두 표를 나란히(엔진 5차 (E), 초4 1-1-6 f2) — 위를 맞추고 사이 16. 넓은 지면 480 안.
        gap = 16.0
        width = sum(w for w, _, _ in layouts) + gap
        if width > TABLE_WIDE_VIEWBOX_MAX + 1e-6:
            raise ValueError(f"나란한 두 표의 폭 {width:.0f} 이 지면 {TABLE_WIDE_VIEWBOX_MAX} 을 넘습니다 — "
                             "각 표의 maxWidth 를 줄이십시오")
        x, parts = 0.0, []
        for w, h, body in layouts:
            parts.append(_shift_body(body, x, 0))
            x += w + gap
        return _svg(width, max(h for _, h, _ in layouts), "".join(parts), label_metrics=metrics)
    width = max(w for w, _, _ in layouts)
    gap, y = 8, 0
    parts = []
    for w, h, body in layouts:
        parts.append(_shift_body(body, (width - w) / 2, y))
        y += h + gap
    return _svg(width, y - gap, "".join(parts), label_metrics=metrics)


def _tape(spec: Mapping[str, Any]) -> str:
    length = float(spec["length"])
    label = str(spec["label"])
    segs = int(spec.get("segments", 1))
    w, h, pad = 200.0, 18.0, 16.0
    bar_y = 26.0
    parts = [
        _rect(pad, bar_y, w, h, rx=2, fill="#e8d3a8", sw=1.2),
        _length_mark(pad, bar_y, pad + w, bar_y, label),
    ]
    if segs > 1:
        for i in range(1, segs):
            x = pad + w * i / segs
            parts.append(
                f'<line x1="{_n(x)}" y1="{_n(bar_y)}" x2="{_n(x)}" y2="{_n(bar_y + h)}" '
                f'stroke="{INK}" stroke-width="1"/>'
            )
    return _svg(w + pad * 2, bar_y + h + 8, "".join(parts))


DOT_MARK_KEYS = frozenset({"ringRows", "loose", "top", "left", "caption", "beside", "stones", "grid"})
DOT_STONE = "#dddddd"


def _straight_dim(a, b, normal, label: str, *, gap: float = 10.0, fs: float = 12.0):
    """곧은 양끝 화살표 치수선 + 연장선 + 라벨 — 변 `a→b` 의 `normal` 쪽 `gap` 만큼 밖.

    돌려주는 것은 (svg, 라벨 상자). 화살촉은 엔진 에셋 `_dim_arrow` 를 쓰고 잉크만 엔진 INK 로
    바꾼다(#333 은 지면이 currentColor 로 못 바꿔 칠판에서 검게 남았다).
    """
    from figure_assets import _dim_arrow

    half = _label_w_max(label, fs) / 2
    ox, oy = normal[0] * gap, normal[1] * gap
    p, q = (a[0] + ox, a[1] + oy), (b[0] + ox, b[1] + oy)
    ext = "".join(_seg((e[0] + normal[0] * 2, e[1] + normal[1] * 2),
                       (e[0] + normal[0] * (gap + 3), e[1] + normal[1] * (gap + 3)), sw=0.6) for e in (a, b))
    arrow = _dim_arrow(*p, *q, "", fs).replace('"#333"', f'"{INK}"')
    if normal[0]:
        tx, ty = p[0] + normal[0] * (half + 4), (p[1] + q[1]) / 2
    else:
        tx, ty = (p[0] + q[0]) / 2, p[1] + normal[1] * 9
    return (ext + arrow + _text(tx, ty, label, size=fs, weight="400"),
            (tx - half - 1, ty - 7, tx + half + 1, ty + 7))


def _dot_int(value: Any, name: str, lo: int, hi: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not lo <= value <= hi:
        raise ValueError(f"{name} 은 {lo} 이상 {hi} 이하의 정수여야 합니다")
    return value


def _dot_panel(spec: Mapping[str, Any], path: str):
    """바둑돌 한 판 — (폭, 높이, 그리기(ox, oy) → svg)."""
    rows = _dot_int(spec["rows"], f"{path}rows", 1, 12)
    cols = _dot_int(spec["cols"], f"{path}cols", 1, 12)
    ring = spec.get("ringRows", False)
    if not isinstance(ring, bool):
        raise ValueError(f"{path}ringRows 는 true 또는 false 여야 합니다")
    loose = _dot_int(spec.get("loose", 0), f"{path}loose", 0, 24)
    # stones — 판(cols × rows) 안의 칸 좌표 [열, 줄] 에만 돌을 놓는다(T 모양 · 계단 모양).
    stones = None
    if "stones" in spec:
        raw = spec["stones"]
        if ring or loose or not isinstance(raw, list) or not 1 <= len(raw) <= cols * rows:
            raise ValueError(f"{path}stones 는 [열, 줄] 칸 좌표 배열이고 ringRows · loose 와 함께 쓰지 않습니다")
        stones = []
        for k, cell in enumerate(raw):
            if (not isinstance(cell, list) or len(cell) != 2 or not all(type(v) is int for v in cell)
                    or not (0 <= cell[0] < cols and 0 <= cell[1] < rows) or tuple(cell) in stones):
                raise ValueError(f"{path}stones[{k}] 는 판 안의 겹치지 않는 [열 0~{cols - 1}, 줄 0~{rows - 1}] 입니다")
            stones.append(tuple(cell))
    grid = spec.get("grid", False)
    if not isinstance(grid, bool):
        raise ValueError(f"{path}grid 는 true 또는 false 여야 합니다")
    for key in ("top", "left", "caption"):
        if key in spec and not _vessel_label(spec[key]):
            raise ValueError(f"{path}{key} 에 라벨 문자열을 넣으십시오")
    r, gx = 5.5, 16.0
    gy = 22.0 if ring else 16.0
    fs = 12.0
    lead_l = (_label_w_max(spec["left"], fs) + 4 + 13) if "left" in spec else 0.0
    lead_t = (13.0 + 16) if "top" in spec else 0.0
    ring_pad = 4.0 if ring else 0.0
    body_w = (cols - 1) * gx + 2 * r + 2 * ring_pad
    loose_rows = -(-loose // cols) if loose else 0
    body_h = (rows - 1) * gy + 2 * r + 2 * ring_pad + (loose_rows * gx + 6 if loose else 0)
    if grid:
        # 모눈 칸에 맞춘 돌 — 칸 한 변이 돌 간격, 둘레에 반 칸.
        body_w += gx - 2 * r
        body_h += gx - 2 * r
    cap_h = 24.0 if "caption" in spec else 0.0
    stones_w = body_w
    if "caption" in spec:
        body_w = max(body_w, _label_w_max(spec["caption"], 13) + 4)
    w, h = lead_l + body_w, lead_t + body_h + cap_h
    new_style = stones is not None or grid

    def draw(ox: float, oy: float, cap_y: float | None = None) -> str:
        x0 = ox + lead_l + ring_pad + r
        y0 = oy + lead_t + ring_pad + r
        out: list[str] = []
        if new_style:
            x0 += (body_w - stones_w) / 2
            if grid:
                x0 += gx / 2 - r
                y0 += gx / 2 - r
                gl, gt = x0 - gx / 2, y0 - gx / 2
                line = lambda a, b: (f'<line x1="{_n(a[0])}" y1="{_n(a[1])}" x2="{_n(b[0])}" y2="{_n(b[1])}" '
                                     f'stroke="{GRID}" stroke-width="{_n(GRID_SW)}"/>')
                for i in range(cols + 1):
                    out.append(line((gl + i * gx, gt), (gl + i * gx, gt + rows * gx)))
                for j in range(rows + 1):
                    out.append(line((gl, gt + j * gx), (gl + cols * gx, gt + j * gx)))
        stone = lambda cx, cy: (f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(r)}" fill="{DOT_STONE}" '
                                f'stroke="{INK}" stroke-width="1"/>')
        for j in range(rows):
            cy = y0 + j * gy
            if ring:
                rh = 2 * r + 2 * ring_pad
                out.append(_rect(x0 - r - ring_pad, cy - rh / 2, (cols - 1) * gx + rh, rh,
                                 rx=rh / 2, fill="none", sw=1.1))
            out.extend(stone(x0 + i * gx, cy) for i in range(cols) if stones is None or (i, j) in stones)
        last = y0 + (rows - 1) * gy + r + ring_pad
        for k in range(loose):
            out.append(stone(x0 + (k % cols) * gx, last + 6 + r + (k // cols) * gx))
        left_x, right_x = x0 - r, x0 + (cols - 1) * gx + r
        top_y, bot_y = y0 - r, y0 + (rows - 1) * gy + r
        if "top" in spec:
            out.append(_straight_dim((left_x, top_y - ring_pad), (right_x, top_y - ring_pad), (0, -1),
                                     spec["top"], fs=fs)[0])
        if "left" in spec:
            out.append(_straight_dim((left_x - ring_pad, top_y), (left_x - ring_pad, bot_y), (-1, 0),
                                     spec["left"], fs=fs)[0])
        if "caption" in spec:
            out.append(_text(ox + lead_l + (w - lead_l) / 2, cap_y if cap_y is not None else oy + h - 9,
                             spec["caption"], size=13, weight="400"))
        return "".join(out)

    return w, h, draw


def _dot_grid_marked(spec: Mapping[str, Any]) -> str:
    """바둑돌 배열 — 줄마다 둥근 묶음(`ringRows`) · 묶음 밖 남는 돌(`loose`) · 위 · 왼쪽 곧은
    치수선(`top` «8개» · `left` «4줄») · 아래 라벨(`caption`) · 오른쪽에 둘째 판(`beside`, 같은 키).
    돌은 옅은 회색(지면에서 교재 채움)."""
    panels = [_dot_panel(spec, "")]
    many = isinstance(spec.get("beside"), list)
    if "beside" in spec:
        others = spec["beside"] if many else [spec["beside"]]
        if many and not 1 <= len(others) <= 3:
            raise ValueError("beside 배열은 판 1~3개입니다(모두 판 넷까지)")
        for k, other in enumerate(others):
            if not isinstance(other, Mapping) or not {"rows", "cols"} <= set(other) or set(other) - (
                    {"rows", "cols"} | (DOT_MARK_KEYS - {"beside"})):
                raise ValueError("beside 는 {rows, cols, ringRows?, loose?, top?, left?, caption?, stones?, grid?} 이어야 합니다")
            panels.append(_dot_panel(other, f"beside[{k}]." if many else "beside."))
    pad, between = 10.0, 28.0 if many else 40.0
    width = pad * 2 + sum(p[0] for p in panels) + between * (len(panels) - 1)
    height = pad * 2 + max(p[1] for p in panels)
    if width > TABLE_WIDE_VIEWBOX_MAX:
        raise ValueError(f"바둑돌 판을 나란히 놓으니 폭이 {width:.0f} 입니다(480 이하) — 판 수나 돌 수를 줄이십시오")
    parts, x = [], pad
    for w, h, draw in panels:
        # 판이 여럿이면 아래 글을 한 줄에 맞춘다(키가 다른 판).
        parts.append(draw(x, pad, height - pad - 9) if many else draw(x, pad))
        x += w + between
    return _svg_raw(width, height, "".join(parts))


def _dot_grid(spec: Mapping[str, Any]) -> str:
    if DOT_MARK_KEYS & set(spec):
        return _dot_grid_marked(spec)
    rows, cols = int(spec["rows"]), int(spec["cols"])
    if rows < 1 or cols < 1 or rows > 12 or cols > 12:
        raise ValueError("rows·cols 는 1 이상 12 이하여야 합니다")
    gap, r, pad = 16.0, 5.0, 10.0
    parts = []
    for y in range(rows):
        for x in range(cols):
            cx = pad + r + x * gap
            cy = pad + r + y * gap
            parts.append(
                f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(r)}" fill="#c4a574" '
                f'stroke="{INK}" stroke-width="0.8"/>'
            )
    return _svg(pad * 2 + (cols - 1) * gap + r * 2, pad * 2 + (rows - 1) * gap + r * 2, "".join(parts))


def _boxed_list(spec: Mapping[str, Any]) -> str:
    items = spec["items"]
    if not isinstance(items, list) or not items:
        raise ValueError("items 는 비어 있지 않은 배열이어야 합니다")
    marks = spec.get("marks") or [f"{i + 1}" for i in range(len(items))]
    pad, rh, w = 10.0, 22.0, 200.0
    parts = [_rect(pad, pad, w, rh * len(items) + 10, rx=4, sw=1.3)]
    for i, item in enumerate(items):
        y = pad + 8 + i * rh
        label = f"{marks[i]}  {item}".strip() if str(marks[i]).strip() else str(item)
        parts.append(_text(pad + 16, y + 8, label, size=12, anchor="start", weight="600"))
    return _svg(w + pad * 2, rh * len(items) + pad * 2 + 8, "".join(parts))


def _pills(spec: Mapping[str, Any]) -> str:
    items = spec["items"]
    if not isinstance(items, list) or len(items) < 2:
        raise ValueError("items 는 2개 이상이어야 합니다")
    bw, bh, gap, pad = 88.0, 28.0, 26.0, 10.0
    parts: list[str] = []
    for i, item in enumerate(items):
        x = pad + i * (bw + gap)
        parts.append(_rect(x, pad, bw, bh, rx=6, fill="#e4eee6", sw=1.2))
        parts.append(_text(x + bw / 2, pad + bh / 2, item, size=12))
        if i + 1 < len(items):
            parts.append(_arrow_right(x + bw, x + bw + gap, pad + bh / 2))
    n = len(items)
    return _svg(pad * 2 + n * bw + (n - 1) * gap, pad * 2 + bh, "".join(parts))


def _geo_line(_spec: Mapping[str, Any]) -> str:
    y, x0, x1 = 36.0, 18.0, 200.0
    parts = [
        f'<line x1="{_n(x0)}" y1="{_n(y)}" x2="{_n(x1)}" y2="{_n(y)}" '
        f'stroke="{INK}" stroke-width="1.6"/>',
        f'<polygon points="{_n(x0)},{_n(y)} {_n(x0 + 10)},{_n(y - 4)} {_n(x0 + 10)},{_n(y + 4)}" fill="{INK}"/>',
        f'<polygon points="{_n(x1)},{_n(y)} {_n(x1 - 10)},{_n(y - 4)} {_n(x1 - 10)},{_n(y + 4)}" fill="{INK}"/>',
        f'<circle cx="70" cy="{_n(y)}" r="2.4" fill="{INK}"/>',
        f'<circle cx="148" cy="{_n(y)}" r="2.4" fill="{INK}"/>',
    ]
    return _svg(220, 56, "".join(parts))


def _angle_pick(_spec: Mapping[str, Any]) -> str:
    """원본 50쪽 03: L · 만나지 않는 두 선 · 각 · 곡선."""
    parts: list[str] = []
    # L
    parts += [
        f'<polyline points="16,70 16,30 56,30" fill="none" stroke="{INK}" stroke-width="1.6"/>',
    ]
    # 두 선 (각 아님)
    parts += [
        f'<line x1="78" y1="28" x2="98" y2="70" stroke="{INK}" stroke-width="1.6"/>',
        f'<line x1="108" y1="70" x2="128" y2="28" stroke="{INK}" stroke-width="1.6"/>',
    ]
    # >
    parts += [
        f'<polyline points="150,28 178,50 150,72" fill="none" stroke="{INK}" stroke-width="1.6"/>',
    ]
    # 곡선
    parts.append(
        f'<path d="M200 70 Q214 20 228 70" fill="none" stroke="{INK}" stroke-width="1.6"/>'
    )
    return _svg(244, 88, "".join(parts))


def _time_add(spec: Mapping[str, Any]) -> str:
    start, add = spec["start"], spec["add"]
    if not isinstance(start, Mapping) or not isinstance(add, Mapping):
        raise ValueError("start 와 add 는 객체여야 합니다")

    def cell(v: Any, blank: bool) -> str:
        return "" if blank or v is None else str(v)

    rows = [
        (cell(start.get("h"), False), cell(start.get("m"), False), cell(start.get("s"), False), False),
        (cell(add.get("h"), False), cell(add.get("m"), False), cell(add.get("s"), False), False),
        ("", "", "", True),
    ]
    units = ["시", "분", "초"]
    cw, rh, pad = 48.0, 22.0, 12.0
    parts = [_text(pad + cw * i + cw / 2, 10, u, size=11, weight="600") for i, u in enumerate(units)]
    y0 = 18.0
    for r, (a, b, c, blank) in enumerate(rows):
        y = y0 + r * rh
        vals = [a, b, c]
        if r == 1:
            parts.append(_text(pad - 2, y + rh / 2, "+", size=14, anchor="end"))
        for i, v in enumerate(vals):
            x = pad + i * cw
            if blank:
                parts.append(_rect(x + 6, y + 2, cw - 12, rh - 4, rx=2, sw=1.1))
            else:
                parts.append(_text(x + cw / 2, y + rh / 2, v, size=13))
        if r == 1:
            parts.append(
                f'<line x1="{_n(pad)}" y1="{_n(y + rh)}" x2="{_n(pad + 3 * cw)}" '
                f'y2="{_n(y + rh)}" stroke="{INK}" stroke-width="1.3"/>'
            )
    return _svg(pad * 2 + 3 * cw, y0 + 3 * rh + 8, "".join(parts))


def _grid_xy(c: float, r: float, pad: float, cell: float) -> tuple[float, float]:
    return pad + c * cell, pad + r * cell


def _pair_cr(value: Any, path: str) -> tuple[float, float]:
    if not isinstance(value, list) or len(value) != 2:
        raise ValueError(f"{path} 는 [열, 행] 이어야 합니다")
    if isinstance(value[0], bool) or isinstance(value[1], bool):
        raise ValueError(f"{path} 좌표는 수여야 합니다")
    if not isinstance(value[0], (int, float)) or not isinstance(value[1], (int, float)):
        raise ValueError(f"{path} 좌표는 수여야 합니다")
    return float(value[0]), float(value[1])


def _point_grid(spec: Mapping[str, Any]) -> str:
    cols, rows = int(spec["cols"]), int(spec["rows"])
    if cols < 1 or cols > 10 or rows < 1 or rows > 10:
        raise ValueError("cols·rows 는 1 이상 10 이하여야 합니다")
    dots = spec["dots"]
    if not isinstance(dots, list) or not dots:
        raise ValueError("dots 는 비어 있지 않은 배열이어야 합니다")
    cell, pad = 22.0, 18.0
    parts: list[str] = []
    for i in range(cols + 1):
        x0, y0 = _grid_xy(i, 0, pad, cell)
        x1, y1 = _grid_xy(i, rows, pad, cell)
        parts.append(
            f'<line x1="{_n(x0)}" y1="{_n(y0)}" x2="{_n(x1)}" y2="{_n(y1)}" '
            f'stroke="{GRID}" stroke-width="{_n(GRID_SW)}" stroke-dasharray="4 3"/>'
        )
    for j in range(rows + 1):
        x0, y0 = _grid_xy(0, j, pad, cell)
        x1, y1 = _grid_xy(cols, j, pad, cell)
        parts.append(
            f'<line x1="{_n(x0)}" y1="{_n(y0)}" x2="{_n(x1)}" y2="{_n(y1)}" '
            f'stroke="{GRID}" stroke-width="{_n(GRID_SW)}" stroke-dasharray="4 3"/>'
        )
    for i, line in enumerate(spec.get("lines") or []):
        if not isinstance(line, list) or len(line) != 2:
            raise ValueError("lines 항목은 두 점이어야 합니다")
        c0, r0 = _pair_cr(line[0], f"lines[{i}][0]")
        c1, r1 = _pair_cr(line[1], f"lines[{i}][1]")
        x0, y0 = _grid_xy(c0, r0, pad, cell)
        x1, y1 = _grid_xy(c1, r1, pad, cell)
        parts.append(
            f'<line x1="{_n(x0)}" y1="{_n(y0)}" x2="{_n(x1)}" y2="{_n(y1)}" '
            f'stroke="{INK}" stroke-width="1.6"/>'
        )
    square = spec.get("square")
    if square is not None:
        if not isinstance(square, Mapping):
            raise ValueError("square 는 객체여야 합니다")
        sc, sr = float(square["c"]), float(square["r"])
        dx, dy = float(square["dx"]), float(square["dy"])
        sx = -1.0 if dx < 0 else 1.0
        sy = -1.0 if dy < 0 else 1.0
        x, y = _grid_xy(sc, sr, pad, cell)
        s = 7.0
        parts.append(
            f'<polyline points="{_n(x + s * sx)},{_n(y)} {_n(x + s * sx)},{_n(y + s * sy)} '
            f'{_n(x)},{_n(y + s * sy)}" fill="none" stroke="{INK}" stroke-width="1.2"/>'
        )
    side_off = {
        "up": (0.0, -10.0),
        "down": (0.0, 11.0),
        "left": (-11.0, 0.0),
        "right": (11.0, 0.0),
    }
    for i, dot in enumerate(dots):
        if not isinstance(dot, Mapping):
            raise ValueError("dots 항목은 객체여야 합니다")
        c, r = float(dot["c"]), float(dot["r"])
        label = str(dot["label"])
        x, y = _grid_xy(c, r, pad, cell)
        parts.append(f'<circle cx="{_n(x)}" cy="{_n(y)}" r="2.5" fill="{INK}"/>')
        side = str(dot.get("side") or "up")
        if side not in side_off:
            raise ValueError(f"dots[{i}].side 는 up·down·left·right 여야 합니다")
        ox, oy = side_off[side]
        # 🔴 이름 13 (2026-12-17 교재 칸 판) — 11 이었다. 교재는 라벨 대문자 2.46mm 로 그림 폭을 거꾸로 정하므로 10칸(256)이면
        #    83.8mm 로 칸 글 폭 81 을 넘어 초3 1-2-2 · 1-2-3 · 1-2-5 가 교재 고르기에서 빠졌다. 13 은 초등 그림 라벨의 대표 크기다
        #    (`figurePrintSize.FIGURE_SVG_DEFAULT_LABEL_UNITS`) — 70.9mm.
        parts.append(_text(x + ox, y + oy, label, size=13, weight="700"))
    return _svg(pad * 2 + cols * cell, pad * 2 + rows * cell, "".join(parts))


def _divide_triangle(spec: Mapping[str, Any]) -> str:
    n = spec["n"]
    if isinstance(n, bool) or not isinstance(n, (int, float)) or int(n) != n:
        raise ValueError("n 은 정수여야 합니다")
    n = int(n)
    if n < 2 or n > 12:
        raise ValueError("n 은 2 이상 12 이하여야 합니다")
    bw, bh = 36.0, 22.0
    parts = [
        _rect(8, 48, bw, bh, rx=6, fill="#f4ead8", sw=1.1, stroke="#c4a574"),
        _text(8 + bw / 2, 48 + bh / 2, n, size=14),
        _arrow_right(8 + bw, 56, 59),
    ]
    ax, ay = 72.0, 18.0
    bx, by = 72.0, 110.0
    cx, cy = 168.0, 110.0
    parts.append(
        f'<polygon points="{_n(ax)},{_n(ay)} {_n(bx)},{_n(by)} {_n(cx)},{_n(cy)}" '
        f'fill="#c5d6c2" stroke="{INK}" stroke-width="1.5"/>'
    )
    mx, my = ax, (ay + by) / 2
    px, py = ax + 48.0, my
    qx, qy = px, by
    parts.append(
        f'<line x1="{_n(mx)}" y1="{_n(my)}" x2="{_n(px)}" y2="{_n(py)}" '
        f'stroke="{INK}" stroke-width="1.15" stroke-dasharray="5 4"/>'
    )
    parts.append(
        f'<line x1="{_n(px)}" y1="{_n(py)}" x2="{_n(qx)}" y2="{_n(qy)}" '
        f'stroke="{INK}" stroke-width="1.15" stroke-dasharray="5 4"/>'
    )
    return _svg(180, 124, "".join(parts))


def _frac_filled(filled: Any, n: int) -> set[int]:
    if isinstance(filled, bool) or (
        not isinstance(filled, (int, float, list))
    ):
        raise ValueError("filled 는 개수 또는 조각 번호 배열이어야 합니다")
    if isinstance(filled, (int, float)):
        if int(filled) != filled:
            raise ValueError("filled 개수는 정수여야 합니다")
        count = int(filled)
        if count < 0 or count > n:
            raise ValueError("filled 개수는 0 이상 n 이하여야 합니다")
        return set(range(count))
    out: set[int] = set()
    for item in filled:
        if isinstance(item, bool) or not isinstance(item, (int, float)) or int(item) != item:
            raise ValueError("filled 조각 번호는 정수여야 합니다")
        idx = int(item)
        if idx < 0 or idx >= n:
            raise ValueError("filled 조각 번호는 0 이상 n 미만이어야 합니다")
        out.add(idx)
    return out


def _frac_pie(spec: Mapping[str, Any]) -> str:
    n = spec["n"]
    if isinstance(n, bool) or not isinstance(n, (int, float)) or int(n) != n:
        raise ValueError("n 은 정수여야 합니다")
    n = int(n)
    if n < 2 or n > 16:
        raise ValueError("n 은 2 이상 16 이하여야 합니다")
    filled = _frac_filled(spec["filled"], n)
    start = float(spec.get("start", -90))
    r, pad = 48.0, 8.0
    cx = cy = pad + r
    step = 360.0 / n
    # 칠하지 않은 조각은 흰색 — 옅은 베이지였을 때 «색칠하지 않은 부분» 도 칠한 것처럼 보였다(2026-10-20 교차 검수 2회차).
    leftover, eaten = str(spec.get("fill") or "#e2b48a"), "#ffffff"
    parts: list[str] = []
    for i in range(n):
        a0 = math.radians(start + i * step)
        a1 = math.radians(start + (i + 1) * step)
        x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
        x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
        fill = leftover if i in filled else eaten
        parts.append(
            f'<path d="M{_n(cx)} {_n(cy)} L{_n(x0)} {_n(y0)} '
            f'A{_n(r)} {_n(r)} 0 0 1 {_n(x1)} {_n(y1)} Z" '
            f'fill="{fill}" stroke="none"/>'
        )
    for i in range(n):
        ang = math.radians(start + i * step)
        x1, y1 = cx + r * math.cos(ang), cy + r * math.sin(ang)
        parts.append(
            f'<line x1="{_n(cx)}" y1="{_n(cy)}" x2="{_n(x1)}" y2="{_n(y1)}" '
            f'stroke="{INK}" stroke-width="1.05" stroke-dasharray="5 4"/>'
        )
    parts.append(
        f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(r)}" fill="none" '
        f'stroke="{INK}" stroke-width="1.5"/>'
    )
    size = pad * 2 + r * 2
    return _svg(size, size, "".join(parts))


def _tri_row(spec: Mapping[str, Any]) -> str:
    n = spec["n"]
    if isinstance(n, bool) or not isinstance(n, (int, float)) or int(n) != n:
        raise ValueError("n 은 정수여야 합니다")
    n = int(n)
    if n < 2 or n > 8:
        raise ValueError("n 은 2 이상 8 이하여야 합니다")
    filled = _frac_filled(spec["filled"], n)
    w, h, pad = 32.0, 46.0, 8.0
    lo_y, hi_y = pad + h, pad
    fill_on, fill_off = str(spec.get("fill") or "#d7c2e4"), PAPER
    parts: list[str] = []
    for i in range(n):
        x0 = pad + i * w
        x1 = x0 + w
        xm = (x0 + x1) / 2
        if i % 2 == 0:
            pts = f"{_n(x0)},{_n(lo_y)} {_n(xm)},{_n(hi_y)} {_n(x1)},{_n(lo_y)}"
        else:
            pts = f"{_n(x0)},{_n(hi_y)} {_n(xm)},{_n(lo_y)} {_n(x1)},{_n(hi_y)}"
        fill = fill_on if i in filled else fill_off
        parts.append(
            f'<polygon points="{pts}" fill="{fill}" stroke="{INK}" stroke-width="1.2"/>'
        )
    return _svg(pad * 2 + n * w, pad * 2 + h, "".join(parts))


def _trap_four(spec: Mapping[str, Any]) -> str:
    """이등변사다리꼴 = 합동인 직각삼각형 넷.

    두 대각선으로 나누면 위·아래 삼각형 넓이가 달라 분수에 못 쓴다.
    원본(큐브 3-1 145쪽): 아랫변 3칸·윗변 1칸, 칸 한 변이 높이.
    0 왼쪽 · 1 가운데 위 · 2 가운데 아래 · 3 오른쪽.
    """
    filled = _frac_filled(spec["filled"], 4)
    u, pad = 36.0, 8.0
    y_top, y_bot = pad, pad + u
    bl = (pad, y_bot)
    b1 = (pad + u, y_bot)
    b2 = (pad + 2 * u, y_bot)
    br = (pad + 3 * u, y_bot)
    tl = (pad + u, y_top)
    tr = (pad + 2 * u, y_top)
    tris = ((bl, b1, tl), (tl, b1, tr), (b1, b2, tr), (tr, b2, br))
    fill_on = str(spec.get("fill") or "#d7c2e4")
    parts: list[str] = []

    def _pts(tri: tuple[tuple[float, float], ...]) -> str:
        return " ".join(f"{_n(x)},{_n(y)}" for x, y in tri)

    for i, tri in enumerate(tris):
        fill = fill_on if i in filled else PAPER
        parts.append(f'<polygon points="{_pts(tri)}" fill="{fill}"/>')
    parts.append(
        f'<polygon points="{_pts((bl, tl, tr, br))}" fill="none" '
        f'stroke="{INK}" stroke-width="1.3"/>'
    )
    for a, b in ((tl, b1), (tr, b2), (b1, tr)):
        parts.append(_dashed_polyline([a, b], "4 3", sw=1.15))
    return _svg(pad * 2 + 3 * u, pad * 2 + u, "".join(parts))


# 정n각형 — **② `markedShape` 전용**이다. ⑧ `namedShapes`(고르기)에는 **넣지 않는다.**
#
# 🔴 이유는 취향이 아니라 **실측**이다 (2026-08-23, `measure-shape-distance.py --all`,
#    슬롯 44). 정n각형을 ⑧ 목록에 넣으면 **7쌍이 문턱(6px) 아래**로 떨어진다:
#
#      heptagon ↔ octagon   2.18px      ← 바닥
#      heptagon ↔ hexagon   2.89px
#      hexagon  ↔ octagon   2.95px
#      heptagon ↔ pentagon  4.12px
#      hexagon  ↔ pentagon  4.20px
#      octagon  ↔ pentagon  4.20px
#      diamond  ↔ hexagon   5.72px      ← 기존 도형까지 같이 좁아진다
#
#    변 수만 다르고 윤곽이 **원에 수렴**하니 「이 중에서 고르시오」가 성립하지 않는다.
#    ⑧ 만 두면 바닥은 `para↔rect` 7.92px(여유 +1.92px)로 지금 그대로다.
#    반면 성질 문항(「정팔각형의 한 변이 4 cm 이면 둘레는?」)은 **도형이 하나뿐**이라
#    잴 쌍이 없다. 초4 2-6 발문 전수(씨앗 200)가 전부 그 부류였다.
#
# ⚠️ 「그럼 목록이 두 벌 아닌가」 — 아니다. `_MARKED_KINDS` 가 `_SHAPE_KINDS` 를
#    **포함**하므로 ⑧ 에 도형을 더하면 ② 는 자동으로 따라온다. 한 방향 의존이다.
_NGON_SIDES: dict[str, int] = {
    "pentagon": 5,
    "hexagon": 6,
    "heptagon": 7,
    "octagon": 8,
    "nonagon": 9,
}
_NGON_KINDS = frozenset(_NGON_SIDES)
_SHAPE_KINDS = frozenset(
    {
        "square",
        "rect",
        "rightTri",
        "isoTri",
        "wideTri",
        "eqTri",
        "diamond",
        "tallDiamond",
        "trap",
        "para",
        "irregQuad",
    }
)
# Exact non-example shapes for the three repaired choice families (2026-10-18).
# They are opt-in namedShapes values, outside the shared markedShape vocabulary.
# Existing eqTri/rightTri/wideTri/irregQuad coordinates and meanings remain unchanged.
_CHOICE_REPAIR_POINTS: dict[str, tuple[tuple[float, float], ...]] = {
    # Shortest pairwise length gap >35%; smallest angle gap >16 degrees.
    "choiceScaleneTri": ((0.0, 0.0), (1.0, 1.0), (0.0, 0.7)),
    "choiceRightScaleneTri": ((0.0, 1.0), (0.0, 0.2), (1.0, 1.0)),
    "choiceNonparallelQuad": ((0.0, 0.0), (1.0, 0.2), (0.8, 1.0), (0.15, 0.65)),
    # Replaces only quad244Pick's old irregQuad slot: both deviations >21 degrees.
    "choiceSkewQuad": ((0.1, 0.0), (1.0, 0.35), (0.55, 1.0), (0.0, 0.5)),
}
_NAMED_SHAPE_KINDS = _SHAPE_KINDS | frozenset(_CHOICE_REPAIR_POINTS)
# **모든 변이 정의상 같은** 도형 — `sides` 를 줘도 비율이 이미 맞다.
# 실측(슬롯 100)으로 정했다: square 100×4 · diamond 71×4 · tallDiamond 55×4 ·
# 정n각형 n개가 전부 같다. 「한 변이 5 cm 인 마름모의 네 변의 합은?」이 이 자리다.
# ⚠️ 목록을 손으로 적지 않고 **좌표에서 확인**할 수도 있지만, 그러면 렌더할 때마다
#    재게 된다. 대신 시험이 「이 목록의 도형은 정말 변이 다 같은가」를 잰다.
_EQUILATERAL = frozenset({"square", "diamond", "tallDiamond"}) | _NGON_KINDS
_MARKED_KINDS = _SHAPE_KINDS | _NGON_KINDS
# 도형 항목의 허용 키. 오타(`mark`)가 조용히 무시되면 「옵션을 껐는데 왜 그대로냐」가 된다.
_SHAPE_ITEM_KEYS = frozenset({"shape", "label", "marks"})
# 이등변삼각형 밑변 (슬롯 한 변 대비). 정삼각형과 **윤곽으로** 갈려야 한다 — 09 §4-19.
ISO_TRI_BASE = 0.58
# 서로 다른 kind 의 윤곽이 이보다 가까우면 「이 중에서 고르시오」가 성립하지 않는다.
# 실측 바닥은 para↔rect 7.92px 이고 결함이던 eqTri↔isoTri 는 3.93px 이었다.
SHAPE_MIN_DISTANCE = 6.0


def _poly_pts(pts: list[tuple[float, float]], sw: float = 1.5) -> str:
    s = " ".join(f"{_n(x)},{_n(y)}" for x, y in pts)
    return f'<polygon points="{s}" fill="none" stroke="{INK}" stroke-width="{_n(sw)}"/>'


def _tick_at(a: tuple[float, float], b: tuple[float, float], length: float = 3.4) -> str:
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    dx, dy = b[0] - a[0], b[1] - a[1]
    hyp = math.hypot(dx, dy) or 1.0
    nx, ny = (-dy / hyp) * length, (dx / hyp) * length
    return (
        f'<line x1="{_n(mx - nx)}" y1="{_n(my - ny)}" x2="{_n(mx + nx)}" y2="{_n(my + ny)}" '
        f'stroke="{INK}" stroke-width="1.2"/>'
    )


def _right_mark(
    corner: tuple[float, float],
    p: tuple[float, float],
    q: tuple[float, float],
    size: float = 7.0,
) -> str:
    def unit(dst: tuple[float, float]) -> tuple[float, float]:
        dx, dy = dst[0] - corner[0], dst[1] - corner[1]
        hyp = math.hypot(dx, dy) or 1.0
        return dx / hyp * size, dy / hyp * size

    ux, uy = unit(p)
    vx, vy = unit(q)
    a = (corner[0] + ux, corner[1] + uy)
    c = (corner[0] + vx, corner[1] + vy)
    b = (corner[0] + ux + vx, corner[1] + uy + vy)
    return (
        f'<polyline points="{_n(a[0])},{_n(a[1])} {_n(b[0])},{_n(b[1])} {_n(c[0])},{_n(c[1])}" '
        f'fill="none" stroke="{INK}" stroke-width="1.15"/>'
    )


def _ngon_points(n: int, ox: float, oy: float, s: float) -> list[tuple[float, float]]:
    """정n각형 — 슬롯에 내접. 꼭짓점 하나를 **맨 위**에 둔다(교과서 배치).

    변 길이·내각이 모두 같은 것은 「정n각형」의 정의라 **좌표에서 자동으로 참**이다 —
    시험이 그것을 재서 확인한다(지어낸 좌표를 넣으면 빨개진다).
    """
    cx, cy, r = ox + s / 2, oy + s / 2, s / 2
    return [
        (
            cx + r * math.sin(2 * math.pi * i / n),
            cy - r * math.cos(2 * math.pi * i / n),
        )
        for i in range(n)
    ]


def _shape_points(kind: str, ox: float, oy: float, s: float) -> list[tuple[float, float]]:
    """도형의 **꼭짓점**을 그리는 순서대로.

    🔴 **`namedShapes`(고르기)와 `markedShape`(성질)가 이 하나를 쓴다.** 모양 목록이
    두 벌이 되면 한쪽만 늘어나도 아무도 모른다 — 오늘 `allow_unknown` 이 정확히 그
    모양이었다(막대에만 있고 꺾은선에는 없었다, CLAUDE.md 2026-08-18).

    ⚠️ `square`·`rect` 는 지면에 여전히 `<rect>` 로 나간다(아래 `_draw_named_shape`).
    여기서 점을 내는 것은 **재기 위해서**이지 그리는 방식을 바꾸려는 게 아니다.
    """
    if kind in _CHOICE_REPAIR_POINTS:
        return [(ox + s * x, oy + s * y) for x, y in _CHOICE_REPAIR_POINTS[kind]]
    if kind in _NGON_SIDES:
        return _ngon_points(_NGON_SIDES[kind], ox, oy, s)
    if kind == "square":
        return [(ox, oy), (ox + s, oy), (ox + s, oy + s), (ox, oy + s)]
    if kind == "rect":
        x0, w = ox + s * 0.18, s * 0.64
        return [(x0, oy), (x0 + w, oy), (x0 + w, oy + s), (x0, oy + s)]
    if kind == "rightTri":
        return [(ox, oy + s), (ox, oy), (ox + s, oy + s)]
    if kind == "isoTri":
        # 밑변을 좁힌다. 밑변 s·높이 s 이면 정삼각형(밑변 s·높이 0.866s)과 윤곽 거리가
        # **3.93px** 뿐이라 tick 없이는 둘을 못 가른다 — 등변 표시를 옵트인으로 돌린
        # 순간(원장님 결함 ⑤) 세 세션이 같은 자리에서 막혔다. 0.58s 로 좁히면 9.45px 가
        # 되어 나머지 짝들(최소 7.92px) 사이에 묻힌다. 변 길이 비 1.12 → 1.80 (09 §4-19).
        half = s * ISO_TRI_BASE / 2
        return [(ox + s / 2 - half, oy + s), (ox + s / 2, oy), (ox + s / 2 + half, oy + s)]
    if kind == "wideTri":
        return [(ox, oy + s), (ox + s / 2, oy + s * 0.42), (ox + s, oy + s)]
    if kind == "eqTri":
        h = s * math.sqrt(3) / 2
        y0 = oy + (s - h) / 2
        return [(ox, y0 + h), (ox + s / 2, y0), (ox + s, y0 + h)]
    if kind == "diamond":
        return [(ox + s / 2, oy), (ox + s, oy + s / 2), (ox + s / 2, oy + s), (ox, oy + s / 2)]
    if kind == "tallDiamond":
        return [
            (ox + s / 2, oy),
            (ox + s * 0.72, oy + s / 2),
            (ox + s / 2, oy + s),
            (ox + s * 0.28, oy + s / 2),
        ]
    if kind == "trap":
        return [
            (ox + s * 0.2, oy + s * 0.12),
            (ox + s * 0.8, oy + s * 0.12),
            (ox + s, oy + s),
            (ox, oy + s),
        ]
    if kind == "para":
        return [
            (ox + s * 0.28, oy),
            (ox + s, oy),
            (ox + s * 0.72, oy + s),
            (ox, oy + s),
        ]
    return [
        (ox + s * 0.08, oy + s * 0.22),
        (ox + s * 0.92, oy),
        (ox + s, oy + s * 0.62),
        (ox + s * 0.18, oy + s),
    ]


def _draw_named_shape(kind: str, ox: float, oy: float, s: float, marks: bool = False) -> str:
    """`marks` 는 **등변 tick·직각 기호**를 그릴지다. 기본은 끈 쪽이다.

    「세 변의 길이가 모두 같은 삼각형의 기호를 쓰시오」인데 가에 tick 이 찍혀 있으면
    문제가 성립하지 않는다(원장님 2026-08-22). 그림이 묻는 것을 답해 주면 안 되므로
    안전한 쪽을 기본값으로 두고, 성질을 **주고** 푸는 문항만 켠다. 도형 자체는 여전히
    정확한 정삼각형·직각삼각형이라 재면 알 수 있다.
    """
    pts = _shape_points(kind, ox, oy, s)
    if kind in ("square", "rect"):
        # 지면은 그대로 `<rect>` 다 — 점으로 가른 것은 재기 위해서다.
        x0 = min(p[0] for p in pts)
        y0 = min(p[1] for p in pts)
        return _rect(x0, y0, max(p[0] for p in pts) - x0, max(p[1] for p in pts) - y0, sw=1.5)
    if kind in ("rightTri", "choiceRightScaleneTri"):
        mark = _right_mark(pts[0], pts[1], pts[2]) if marks else ""
        return _poly_pts(pts) + mark
    if kind == "eqTri":
        ticks = "".join(_tick_at(pts[i], pts[(i + 1) % 3]) for i in range(3)) if marks else ""
        return _poly_pts(pts) + ticks
    return _poly_pts(pts)


def _named_shapes(spec: Mapping[str, Any]) -> str:
    """도형 여러 개. 라벨은 항상 각 도형 아래 같은 높이.

    FigureSpec `labels` 는 점 옆에 붙어 y 가 제각각이다 — 쓰지 않는다 (09 §4-7).
    """
    items = spec["items"]
    if not isinstance(items, list) or not items:
        raise ValueError("items 는 비어 있지 않은 배열이어야 합니다")
    if len(items) > 12:
        raise ValueError("items 는 12개 이하여야 합니다")
    slot, size, gap, pad, lab = 58.0, 44.0, 10.0, 8.0, 16.0
    cols = min(3, len(items))
    rows = (len(items) + cols - 1) // cols
    parts: list[str] = []
    for i, item in enumerate(items):
        if not isinstance(item, Mapping):
            raise ValueError("namedShapes items 는 객체여야 합니다")
        extra = set(item) - _SHAPE_ITEM_KEYS
        if extra:
            raise ValueError(f"허용되지 않은 도형 키: {', '.join(sorted(str(k) for k in extra))}")
        kind = str(item.get("shape", ""))
        if kind not in _NAMED_SHAPE_KINDS:
            raise ValueError(f"모르는 도형입니다: {kind}")
        marks = item.get("marks", False)
        if not isinstance(marks, bool):
            raise ValueError("marks 는 참·거짓이어야 합니다")
        label = str(item.get("label", ""))
        col, row = i % cols, i // cols
        ox = pad + col * (slot + gap)
        oy = pad + row * (slot + lab + gap)
        parts.append(_draw_named_shape(kind, ox + (slot - size) / 2, oy, size, marks))
        if label:
            parts.append(_text(ox + slot / 2, oy + size + 12, label, size=13, weight="700"))
    width = pad * 2 + cols * slot + (cols - 1) * gap
    height = pad * 2 + rows * (slot + lab) + (rows - 1) * gap
    return _svg(width, height, "".join(parts))


def _side_index(v: Any, name: str, n: int) -> int:
    """변·꼭짓점 번호. 범위를 벗어나면 **던진다** — 조용히 감싸면 엉뚱한 변에 표시된다."""
    if isinstance(v, bool) or not isinstance(v, int):
        raise ValueError(f"{name} 의 번호는 정수여야 합니다: {v!r}")
    if not 0 <= v < n:
        raise ValueError(f"{name} 의 번호가 범위를 벗어났습니다: {v} (0~{n - 1})")
    return v


# 같은 무리의 변에 찍는 tick 개수. 무리가 둘이면 ‖ 와 ‖‖ 로 갈린다 — 개수가 곧 「무리」다.
_EQUAL_TICKS = (1, 2, 3)


_NUM_IN_LABEL = re.compile(r"[-+]?\d+(?:\.\d+)?")


def _side_nums(labels: list[Any]) -> list[float | None]:
    r"""라벨에서 **수**를 뽑는다. 「7 cm」→ 7 · 「$4\,\mathrm{cm}$」→ 4 · 수가 없으면 None.

    라벨은 지면에 적히는 글자이고 여기서 필요한 것은 **비율**이라 수만 본다.
    수가 없는 라벨(「가」 같은)은 비율에 안 쓴다 — 그건 배반할 값이 없다.
    """
    out: list[float | None] = []
    for v in labels:
        m = None if v is None else _NUM_IN_LABEL.search(str(v))
        out.append(float(m.group()) if m else None)
    return out


def _angle_nums(labels: list[Any]) -> list[float | None]:
    return _side_nums(labels)


def _fit(pts: list[tuple[float, float]], pad: float, size: float) -> list[tuple[float, float]]:
    """슬롯에 맞춰 키우고 가운데로. **비는 안 바뀐다** — 절대 크기는 원래 안 지킨다."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    w = max(xs) - min(xs) or 1.0
    h = max(ys) - min(ys) or 1.0
    k = size / max(w, h)
    ox = pad + (size - w * k) / 2 - min(xs) * k
    oy = pad + (size - h * k) / 2 - min(ys) * k
    return [(x * k + ox, y * k + oy) for x, y in pts]


def _triangle_points(
    sides: list[float | None], angles: list[float | None], pad: float, size: float
) -> list[tuple[float, float]] | None:
    """적힌 값대로 삼각형을 잡는다. 값이 없으면 `None`(부르는 쪽이 관례 도형을 쓴다).

    변 `i` 는 꼭짓점 `i`→`i+1`, 각 `i` 는 꼭짓점 `i` 다.
    """
    known_s = [v for v in sides if v is not None]
    known_a = [v for v in angles if v is not None]
    if not known_s and not known_a:
        return None

    # 🔴 **모순·불가능만 던진다.**
    if len(known_a) == 3 and abs(sum(known_a) - 180.0) > 0.5:
        raise ValueError(
            f"세 각의 합이 {sum(known_a):g}° 입니다 — 삼각형은 180° 여야 합니다"
        )
    if len(known_s) == 3:
        a, b, c = known_s
        if a + b <= c or b + c <= a or c + a <= b:
            raise ValueError(
                f"세 변 {a:g}·{b:g}·{c:g} 로는 삼각형이 만들어지지 않습니다 "
                f"(두 변의 합이 나머지 한 변보다 커야 합니다)"
            )
        # SSS — s0 를 밑변으로 놓고 셋째 꼭짓점을 푼다.
        s0, s1, s2 = sides[0], sides[1], sides[2]
        x = (s2 * s2 + s0 * s0 - s1 * s1) / (2 * s0)
        y = math.sqrt(max(s2 * s2 - x * x, 1e-9))
        return _fit([(0.0, 0.0), (s0, 0.0), (x, -y)], pad, size)

    if len(known_a) >= 2:
        # AA — 세 각이 정해지면 모양이 정해진다(크기는 자유). 사인법칙으로 변을 낸다.
        aa = list(angles)
        miss = [i for i, v in enumerate(aa) if v is None]
        if len(miss) == 1:
            aa[miss[0]] = 180.0 - sum(v for v in aa if v is not None)
        if any(v is None or v <= 0 for v in aa):
            return None
        if abs(sum(aa) - 180.0) > 0.5:
            raise ValueError(
                f"세 각의 합이 {sum(aa):g}° 입니다 — 삼각형은 180° 여야 합니다"
            )
        # 변 i(=꼭짓점 i→i+1)는 그 둘이 아닌 **나머지 꼭짓점**의 각과 마주 본다.
        s = [math.sin(math.radians(aa[(i + 2) % 3])) for i in range(3)]
        x = (s[2] * s[2] + s[0] * s[0] - s[1] * s[1]) / (2 * s[0])
        y = math.sqrt(max(s[2] * s[2] - x * x, 1e-9))
        return _fit([(0.0, 0.0), (s[0], 0.0), (x, -y)], pad, size)

    if len(known_s) == 2:
        # 적힌 둘의 비만 지키면 된다 — 셋째는 관례값(지금 도형의 비를 쓴다).
        i0 = sides.index(known_s[0])
        i1 = len(sides) - 1 - sides[::-1].index(known_s[1])
        base = [1.0, 1.0, ISO_TRI_BASE]
        base[i0], base[i1] = known_s[0], known_s[1]
        third = [i for i in range(3) if i not in (i0, i1)][0]
        # 남은 변은 두 변 사이 어딘가 — 삼각부등식을 만족하는 값으로 둔다.
        base[third] = (base[i0] + base[i1]) * 0.62
        s0, s1, s2 = base
        x = (s2 * s2 + s0 * s0 - s1 * s1) / (2 * s0)
        y = math.sqrt(max(s2 * s2 - x * x, 1e-9))
        return _fit([(0.0, 0.0), (s0, 0.0), (x, -y)], pad, size)
    return None


# 평행사변형의 관례 각 — 「이웃한 두 변이 4·6」처럼 **각이 안 적힌** 판에서 쓴다.
# ⚠️ 너무 납작하면 지면에서 「이게 정말 4:6인가」가 안 읽힌다(리드 지적). 시험이 잠근다.
PARA_DEFAULT_DEG = 65.0


def _para_points(
    sides: list[float | None],
    angles: list[float | None],
    pad: float,
    size: float,
    right: bool = False,
) -> list[tuple[float, float]] | None:
    """평행사변형·직사각형 — 이웃한 두 변의 비와 한 각을 반영한다. 둘 다 없으면 `None`.

    `right` 면 각을 **늘 90°** 로 둔다(직사각형은 각이 자유롭지 않다). 그래서 `rect` 는
    적힌 각이 90° 가 아니면 **모순**이다 — 조용히 90° 로 그리지 않고 던진다.
    """
    known_s = [v for v in sides if v is not None]
    known_a = [v for v in angles if v is not None]
    if not known_s and not known_a:
        return None
    if right and known_a and abs(known_a[0] - 90.0) > 0.5:
        raise ValueError(
            f"직사각형의 각은 90° 인데 {known_a[0]:g}° 가 적혔습니다"
        )
    if known_a and (known_a[0] <= 0 or known_a[0] >= 180):
        raise ValueError(f"각 {known_a[0]:g}° 로는 평행사변형이 만들어지지 않습니다")
    a = known_s[0] if known_s else 1.4
    b = known_s[1] if len(known_s) > 1 else 1.0
    deg = 90.0 if right else (known_a[0] if known_a else PARA_DEFAULT_DEG)
    t = math.radians(deg)
    return _fit(
        [
            (0.0, 0.0),
            (a, 0.0),
            (a + b * math.cos(t), -b * math.sin(t)),
            (b * math.cos(t), -b * math.sin(t)),
        ],
        pad,
        size,
    )


def _marked_shape(spec: Mapping[str, Any]) -> str:
    """도형 **하나** 위에 각도·변 길이·등변 tick·직각 기호를 얹는다.

    `namedShapes`(고르기)와 나누는 축은 「**도형이 몇 개인가**」가 아니라
    「**무엇을 지키는 불변식인가**」다. 고르기는 도형 쌍이 윤곽으로 갈려야 하고
    (`SHAPE_MIN_DISTANCE`, 09 §4-19), 성질 문항은 도형이 하나라 잴 쌍이 없다.
    한 kind 에 두 규칙이 살면 가드 절반이 늘 헛돈다.

    모양은 `_shape_points` 하나에서 온다 — 목록을 두 벌로 만들지 않는다.
    치수는 전부 `_length_mark`(=`measured()`) 다 (09 §4-16).
    """
    # ⚠️ 키 검사를 여기서 **다시 하지 않는다.** `validate_elementary` 가 `KIND_FIELDS`·
    #    `OPTIONAL` 로 이미 거른다("검증은 한 벌뿐이다"). 여기 목록을 하나 더 두면
    #    필드를 늘릴 때 **한쪽만 늘어나고** 아무도 모른다 — 변이 시험이 그것을 잡았다
    #    (「모르는 키 검사 끄기」가 초록이었다 = 그 검사는 아무것도 안 지켰다).
    kind = str(spec.get("shape", ""))
    # `areaPoly` 는 마름모를 `rhombus` 라 부르고 도형 목록은 `diamond` 라 부른다 —
    # **이름이 두 벌**이라 학년 세션이 헷갈린다(elem-g4 가 `rhombus` 로 넣어 막혔다).
    # 여기서 받아 준다. 이름을 통일하는 것이 옳지만 그건 `areaPoly` 까지 걸린 별건이다.
    kind = {"rhombus": "diamond"}.get(kind, kind)
    if kind not in _MARKED_KINDS:
        raise ValueError(f"모르는 도형입니다: {kind}")

    # 바깥 치수 라벨의 halo 상자까지 담는다. 30px 에서는 기울어진 변의 긴 라벨이
    # `measured()` 의 법선 방향 push 뒤 viewBox 가장자리에 닿았다.
    # 폭 184px 는 figureSvgFrame 의 같은 mid 등급(161~320)을 유지한다.
    pad, size = 40.0, 104.0
    pts = _shape_points(kind, pad, pad, size)
    n = len(pts)

    def _seq(name: str, limit: int) -> list[Any]:
        raw = spec.get(name)
        if raw is None:
            return [None] * limit
        if not isinstance(raw, list):
            raise ValueError(f"{name} 은 배열이어야 합니다")
        if len(raw) > limit:
            raise ValueError(f"{name} 이 꼭짓점 수({limit})보다 깁니다")
        return list(raw) + [None] * (limit - len(raw))

    sides = _seq("sides", n)
    angles = _seq("angles", n)

    # ── 적힌 값을 그림에 반영한다 (2026-08-23 비율 수리) ──────────────────────
    #
    # **적힌 값은 반드시 그림에 반영한다. 안 적힌 것은 관례값으로 둔다.
    #  적힌 값들이 서로 모순이거나 기하적으로 불가능할 때만 던진다.**
    #
    # 종전에는 `sides`·`angles` 를 **라벨로만** 얹고 도형은 고정이었다 — 「5,5,9」의
    # 밑변을 제일 짧게 그렸다. **값은 맞고 그림이 그 값을 배반**했고, 09 §4-21 과 같은
    # 부류라 스스로 신고하지 않았다(elem-g4 가 배선하며 렌더해 보고 찾았다).
    #
    # ⚠️ 「모양이 유일하게 안 정해지면 던진다」로 잡았다가 **되물렀다.** 실제 발문은
    #    변만 주거나 각만 준다(초4 2-4-5) — 안 적힌 것까지 문제 삼으면 그 갈래를
    #    통째로 막는다. 안 적힌 것은 배반할 것이 없으므로 관례값으로 둔다.
    nums = _side_nums(sides)
    angs = _angle_nums(angles)
    if n == 3:
        pts = _triangle_points(nums, angs, pad, size) or pts
    elif kind in ("para", "rect"):
        # 이웃한 두 변의 비 + 한 각. `rect` 는 각이 늘 90° 라 변만 본다.
        pts = _para_points(nums, angs, pad, size, right=(kind == "rect")) or pts
    elif kind in _EQUILATERAL:
        # 🔴 **이미 모든 변이 같은 도형** — `sides` 를 줘도 비율이 이미 맞다(실측).
        #    「한 변이 5 cm 인 마름모의 네 변의 합은?」류가 이 자리다. 던질 이유가 없다.
        #    다만 **서로 다른 값**을 적었으면 그건 모순이라 던진다.
        vals = [v for v in nums if v is not None]
        if len(set(vals)) > 1:
            raise ValueError(
                f"«{kind}» 는 모든 변이 같은 도형인데 서로 다른 값이 적혔습니다: "
                f"{' · '.join(f'{v:g}' for v in sorted(set(vals)))}"
            )
    elif any(v is not None for v in nums) or any(v is not None for v in angs):
        # 아직 비율을 못 맞추는 도형 — 조용히 배반하느니 던진다.
        raise ValueError(
            f"«{kind}» 는 아직 sides·angles 를 그림에 반영하지 못합니다 — "
            f"값을 빼고 모양·표시만 쓰거나 그 수를 발문에 적으십시오"
        )
    # 납작한 도형(밑변이 긴 이등변삼각형 · 낮은 평행사변형)은 정사각 틀의 위아래가 비었다 — 시험지 칸이
    # 쓸데없이 길어졌다(2026-10-20 교차 검수). 꼭짓점을 위 여백에 붙이고 틀 높이를 도형 높이에 맞춘다.
    # 너비는 그대로라 그림 크기 등급(figureSvgFrame)은 안 바뀐다. 라벨이 넘치면 `_svg` 가 다시 넓힌다.
    top = min(p[1] for p in pts)
    shape_h = max(p[1] for p in pts) - top
    pts = [(x, y - top + pad) for x, y in pts]
    frame_h = pad * 2 + max(shape_h, size * 0.25)
    # 바깥 라벨(변 길이 · 각)이 하나도 없으면 위아래 40px 은 빈 여백뿐이다 — 「정사각형의 대칭축은 몇 개」의
    # 빈 정사각형이 칸을 크게 차지했다(2026-10-20 3차 교차 검수). 너비는 그대로 둔다(크기 등급 유지).
    if all(v is None for v in sides) and all(v is None for v in angles):
        lean = 10.0
        pts = [(x, y - pad + lean) for x, y in pts]
        frame_h = lean * 2 + max(shape_h, size * 0.25)

    cxr = sum(p[0] for p in pts) / n
    cyr = sum(p[1] for p in pts) / n

    parts: list[str] = []
    if kind in ("square", "rect"):
        x0 = min(p[0] for p in pts)
        y0 = min(p[1] for p in pts)
        parts.append(
            _rect(x0, y0, max(p[0] for p in pts) - x0, max(p[1] for p in pts) - y0, sw=1.5)
        )
    else:
        parts.append(_poly_pts(pts))

    # 등변 tick — 무리마다 개수를 달리해 «어느 변끼리 같은가»가 보이게 한다.
    equal = spec.get("equal")
    if equal is not None:
        if not isinstance(equal, list):
            raise ValueError("equal 은 배열이어야 합니다")
        for g, group in enumerate(equal):
            if not isinstance(group, list) or len(group) < 2:
                raise ValueError("equal 의 각 무리는 변 번호 2개 이상이어야 합니다")
            count = _EQUAL_TICKS[min(g, len(_EQUAL_TICKS) - 1)]
            for si in group:
                i = _side_index(si, "equal", n)
                a, b = pts[i], pts[(i + 1) % n]
                for k in range(count):
                    # 여러 개면 중점 둘레로 살짝 벌린다.
                    parts.append(_tick_span(a, b, 0.5 + (k - (count - 1) / 2) * 0.055))

    # 대각선 — **이웃하지 않은** 꼭짓점만 잇는다. 그은 개수가 발문의 답과 같아야 하므로
    # 「n(n-3)/2」가 좌표에서 **자동으로** 나오게 둔다(손으로 세지 않는다).
    # 값을 묻는 문항(「팔각형에 그을 수 있는 대각선은 몇 개?」)이 이 그림을 쓴다.
    if spec.get("diagonals"):
        if spec["diagonals"] is not True:
            raise ValueError("diagonals 는 참·거짓이어야 합니다")
        if n < 4:
            raise ValueError("삼각형에는 대각선이 없습니다")
        for i in range(n):
            for j in range(i + 2, n):
                if i == 0 and j == n - 1:
                    continue  # 이웃(첫 점과 끝 점)
                parts.append(_seg(pts[i], pts[j], sw=1.0, dash="4 3"))

    # 직각 기호 — **작은 정사각형**이다. 엔진 A 는 이 자리를 호로 그린다(09 §2.1 주).
    right = spec.get("right")
    if right is not None:
        if not isinstance(right, list):
            raise ValueError("right 는 배열이어야 합니다")
        for ri in right:
            i = _side_index(ri, "right", n)
            parts.append(_right_mark(pts[i], pts[(i - 1) % n], pts[(i + 1) % n]))

    # 변 길이 — `measured()`. 도형 **바깥**으로 벌린다.
    cx = sum(p[0] for p in pts) / n
    cy = sum(p[1] for p in pts) / n
    for i, label in enumerate(sides):
        if label is None:
            continue
        a, b = pts[i], pts[(i + 1) % n]
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        # 무게중심 반대쪽이 바깥이다 — `measured` 의 off 부호로 정한다.
        nx, ny = -(b[1] - a[1]), b[0] - a[0]
        outward = (mx - cx) * nx + (my - cy) * ny
        parts.append(
            _length_mark(a[0], a[1], b[0], b[1], str(label), off=11.0 if outward > 0 else -11.0)
        )

    # 각 — 꼭짓점에서 **안쪽**으로 들여 적는다.
    for i, label in enumerate(angles):
        if label is None:
            continue
        px, py = pts[i]
        dx, dy = cx - px, cy - py
        hyp = math.hypot(dx, dy) or 1.0
        parts.append(_text(px + dx / hyp * 22, py + dy / hyp * 22 + 4, str(label), size=12))

    return _svg(pad * 2 + size, frame_h, "".join(parts))


def _seg(
    a: tuple[float, float],
    b: tuple[float, float],
    *,
    sw: float = 1.2,
    dash: str | None = None,
) -> str:
    """두 점을 잇는 선 하나. `elementary.py` 에는 범용 선 함수가 없어 kind 마다
    `<line>` 을 손으로 조립하고 있었다 — 대각선처럼 **여러 개**를 긋는 자리에는 둔다."""
    d = f' stroke-dasharray="{_esc(dash)}"' if dash else ""
    return (
        f'<line x1="{_n(a[0])}" y1="{_n(a[1])}" x2="{_n(b[0])}" y2="{_n(b[1])}" '
        f'stroke="{INK}" stroke-width="{_n(sw)}"{d}/>'
    )


def _tick_span(
    a: tuple[float, float], b: tuple[float, float], t: float, length: float = 3.4
) -> str:
    """변 `a→b` 의 위치 `t` 에 수직 tick 하나. `_tick_at` 의 t 를 옮길 수 있는 판."""
    mx, my = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
    dx, dy = b[0] - a[0], b[1] - a[1]
    hyp = math.hypot(dx, dy) or 1.0
    nx, ny = (-dy / hyp) * length, (dx / hyp) * length
    return (
        f'<line x1="{_n(mx - nx)}" y1="{_n(my - ny)}" x2="{_n(mx + nx)}" y2="{_n(my + ny)}" '
        f'stroke="{INK}" stroke-width="1.2"/>'
    )


# 평행 표시(겹화살표)의 크기 — 두 직선에 **같은 개수**를 찍어 「이 둘이 평행」을 말한다.
_PARA_MARK = 5.0


def _para_mark(mx: float, my: float, dx: float, dy: float, k: int) -> str:
    """평행 표시 — 진행 방향으로 벌어진 「>」 를 `k` 개. 두 직선에 **같은 수**를 찍는다."""
    out: list[str] = []
    for i in range(k):
        ox = mx + (i - (k - 1) / 2) * _PARA_MARK * 1.3 * dx
        oy = my + (i - (k - 1) / 2) * _PARA_MARK * 1.3 * dy
        # 「>」 = 뒤로 벌어진 두 선분. 화살촉을 채우지 않는다(직각 기호와 헷갈리지 않게).
        nx, ny = -dy, dx
        out.append(
            f'<polyline points="{_n(ox - _PARA_MARK * dx + nx * _PARA_MARK * 0.7)},'
            f'{_n(oy - _PARA_MARK * dy + ny * _PARA_MARK * 0.7)} {_n(ox)},{_n(oy)} '
            f'{_n(ox - _PARA_MARK * dx - nx * _PARA_MARK * 0.7)},'
            f'{_n(oy - _PARA_MARK * dy - ny * _PARA_MARK * 0.7)}" '
            f'fill="none" stroke="{INK}" stroke-width="1.15"/>'
        )
    return "".join(out)


def _line_relation(spec: Mapping[str, Any]) -> str:
    """두 직선의 관계 — **수직**·**평행**(+ 평행선 사이 거리). 초4 2-4-1·2·3.

    ## 왜 `parallel` 뿐인가 (2026-08-24)

    처음에 `perpendicular`·`bothPerpendicular` 도 만들었다가 **지웠다.** 초4 2-4-1·2 의
    발문을 다시 보니 **묻는 것이 곧 그림이 보여 주는 것**이었다:

    | 발문 | 답 | 그림이 그리면 |
    |---|---|---|
    | 「수선은 몇 도를 이루며 만나는가」 | 90° | 직각 기호가 **답을 말한다** |
    | 「두 직선이 직각일 때 서로 무엇인가」 | 수직 | 〃 |
    | 「한 직선에 수직인 두 직선은 어떤 관계인가」 | 평행 | 평행하게 그리면 **답을 말한다** |

    D-66 ⑺ 의 그 자리다. 게다가 그 두 갈래는 **스펙 값을 하나도 안 받아**(좌표가 전부
    상수) 씨앗이 달라도 그림이 한 픽셀도 안 바뀐다(R9-b). 그리고 g4 가 2-4-1·2 를
    **글로 된 사다리**(꺾인 횟수의 홀짝)로 세우기로 해 **부를 갈래도 없다.**

    → 값을 싣고 답을 안 보이는 쓰임이 생기면 그때 되살린다. 「직사각형에서 한 변에
      수직인 변은 몇 개」류는 **도형 위**라 `markedShape`(②) 쪽이지 여기가 아니다.

    🔴 **「표시가 있다」가 아니라 「정말 그러한가」가 불변식이다.** 수직은 두 방향 벡터의
    내적이 0, 평행은 외적이 0 — 시험이 그린 좌표에서 그것을 잰다. 표시는 그 사실을
    **보여 주는** 것이지 그것을 대신하지 않는다.

    ⚠️ 엔진 A(FigureSpec v2)로 그리면 **직각이 호**가 된다(09 §2.1 주). 초등 교과서의
       직각은 **작은 정사각형**이라 여기서 `_right_mark` 로 그린다.
    """
    rel = str(spec.get("relation", ""))
    if rel != "parallel":
        raise ValueError(
            f"모르는 관계입니다: {rel} — 지금은 parallel 뿐입니다"
        )
    labels = spec.get("labels")
    if labels is not None and (not isinstance(labels, list) or len(labels) != 2):
        raise ValueError("labels 는 직선 이름 2개여야 합니다")
    dist = spec.get("distance")

    pad, w, h = 26.0, 150.0, 110.0
    parts: list[str] = []
    y0 = pad + h * 0.3
    y1 = pad + h * 0.72
    parts.append(_seg((pad, y0), (pad + w, y0), sw=1.4))
    parts.append(_seg((pad, y1), (pad + w, y1), sw=1.4))
    npp = _side_index(spec.get("perpCount", 0), "perpCount", 9)
    # 평행 표시 — **두 직선에 같은 개수**. 그것이 「이 둘이 평행」을 말한다.
    # Four/five perpendiculars approach the historical 0.62 arrow position.
    # Reserve the left margin for both parallel marks in those dense diagrams.
    mark_x = pad + w * (0.06 if npp >= 4 else 0.62)
    k = _side_index(spec.get("marks", 1), "marks", 4) or 1
    parts.append(_para_mark(mark_x, y0, 1.0, 0.0, k))
    parts.append(_para_mark(mark_x, y1, 1.0, 0.0, k))
    # 수선 여러 개 — 「수선을 5개 그었습니다. 길이는 서로 어떠한가?」(초4 2-4-3).
    # **길이가 같다는 것이 답**이므로 정말 같게 그린다(세로선이라 자동으로 같다).
    #
    # ⚠️ **이 「같게 그린다」는 «만드는 쪽» 규칙이다 — «붙이는 쪽»에서는 부호가 뒤집힌다.**
    #    여기서는 「그림이 답과 어긋나면 안 된다」가 맞다. 그런데 답이 **「모두 같다」**인
    #    발문(초4 2-4-3, 실측 50/200)에 이 그림을 붙이면 **학생이 보고 쓴다** — 그림이
    #    답을 말한다(09 §2.2 규칙 ②). 같은 문장이 층이 바뀌면 결함이 된다.
    #    그 발문에는 **붙이지 않는다**(2026-08-24). 붙일 수 있는 것은
    #    「수선을 그었더니 $10$ cm, 거리는?」쪽이고 그때도 **치수는 안 적는다**
    #    (답이 준 값과 같아서 적으면 곧 답이다).
    for i in range(npp):
        x = pad + w * (0.18 + 0.64 * (i / max(npp - 1, 1)))
        parts.append(_seg((x, y0), (x, y1), sw=1.05))
        parts.append(_right_mark((x, y0), (pad + w, y0), (x, y1), size=5.0))
    if dist is not None:
        # 평행선 사이 거리는 **수선으로만** 잰다 — 비스듬한 선분이 아니다.
        mx = pad + w * 0.3
        parts.append(_length_mark(mx, y0, mx, y1, str(dist), off=-11.0))
    name_at = [(pad, y0), (pad, y1)]  # **서로 다른** 두 직선의 왼끝

    if labels:
        # 🔴 **갈래마다 «두 직선의 대표점»이 다르다.** 조건 하나로 뒤집으면 틀린다 —
        #    실제로 `parallel` 은 한 직선의 양 끝에, `bothPerpendicular` 은 세로선 하나와
        #    밑선에 이름이 붙어 있었다(리드가 좌표로 잡았다). 「직선 가와 나는 평행하다」와
        #    **정면으로 어긋나는** 그림이었고, 기하 축(내적·외적)은 그것을 못 본다.
        #    그래서 이름 자리는 **갈래마다 `name_at` 으로 따로 정한다** — 네 끝점을 한
        #    목록에 쌓아 두고 「앞 둘」을 쓰는 식으로 하면, 갈래가 늘 때 그 순서가 조용히
        #    어긋난다(그렇게 짰다가 틀렸다. 지금은 쓰지 않는 `ends` 를 지웠다).
        for (lx, ly), t in zip(name_at, labels):
            parts.append(_text(lx, ly - 8, str(t), size=12))
    return _svg(pad * 2 + w, pad * 2 + h, "".join(parts))


def _num_or(v: Any, default: float) -> float:
    """수면 그 값, 없으면 기본값. 문자열이면 수를 뽑는다(「5 cm」→ 5)."""
    if v is None:
        return default
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    got = _side_nums([v])[0]
    if got is None:
        raise ValueError(f"수를 읽지 못했습니다: {v!r}")
    return got


def _tiling(spec: Mapping[str, Any]) -> str:
    """조각과 목표 도형을 **나란히** 놓는다 — 초4 2-6-4 「모양 만들기와 채우기」.

    ## 🔴 채운 모습을 그리지 않는다 — 그러면 **답이 샌다**

    발문 셋이 전부 「조각이 **몇 개** 필요한가」다(씨앗 200 전수). 조각을 다 그리면
    **세면 답이 나온다**(D-66 ⑺) — ③ 에서 `perpendicular` 을 지운 것과 같은 자리다.

    그래서 **조각 하나와 목표 하나만** 나란히 놓고, **크기 비**를 발문의 값대로 그린다.
    「한 변 5 조각으로 한 변 10 을 채우려면」이면 1:2 로 그려지고, 학생은 그 비에서
    넓이비 4 를 구한다. **그림은 견줄 것을 주지 답을 주지 않는다.**

    ⚠️ 「정육각형을 정삼각형 몇 개로」는 크기가 아니라 **배치**라 이 그림이 답을 못
       준다 — 해롭지도 않다(조각과 목표가 무엇인지는 보여 준다). 배치를 보여 주는
       그림은 곧 답이므로 만들지 않는다.
    """
    piece = str(spec.get("piece", ""))
    target = str(spec.get("target", ""))
    for k in (piece, target):
        if k not in _MARKED_KINDS:
            raise ValueError(f"모르는 도형입니다: {k}")
    ps = _num_or(spec.get("pieceSide"), 1.0)
    ts = _num_or(spec.get("targetSide"), 2.0)
    if ps <= 0 or ts <= 0:
        raise ValueError("pieceSide·targetSide 는 0보다 커야 합니다")
    if ps > ts:
        raise ValueError(
            f"조각({ps:g})이 목표({ts:g})보다 큽니다 — 채울 수 없습니다"
        )

    pad, big, gap = 22.0, 86.0, 26.0
    small = big * ps / ts  # **크기 비가 발문의 값과 같다** — 시험이 이것을 잰다
    parts: list[str] = []
    py = pad + (big - small) / 2
    parts.append(_poly_pts(_shape_points(piece, pad, py, small)))
    parts.append(_poly_pts(_shape_points(target, pad + small + gap, pad, big)))
    if spec.get("labels") is not False:
        parts.append(_text(pad + small / 2, pad + big + 14, "조각", size=12))
        parts.append(_text(pad + small + gap + big / 2, pad + big + 14, "만들 모양", size=12))
    return _svg(pad * 2 + small + gap + big, pad * 2 + big + 18, "".join(parts))


def _circle_parts(spec: Mapping[str, Any]) -> str:
    """원과 그 부분 — 중심 · 반지름 · 지름. 초3 2-3.

    ## 🔴 **용어를 적지 않는다** — 2-3-1 이 그 용어를 묻는다

    발문 셋이 「원의 중심과 원 위의 한 점을 이은 선분을 **무엇이라고 하는지**」다.
    그림에 「반지름」이라 적으면 **그것이 곧 답**이다(D-66 ⑺). 그래서 용어 라벨은
    **아예 안 그린다** — 옵션으로도 두지 않는다. 「끄면 되지」로 두면 켠 채 나간다.

    ## 🔴 **주어진 값만 적는다** — 묻는 값은 부르는 쪽이 안 넘긴다

    2-3-2 는 「지름 10 인 원의 **반지름**은?」이고 2-3-3 은 「컴퍼스를 8 벌려 그렸다,
    **지름**은?」이다. 둘 다 적으면 답이 지면에 있다. 엔진은 **받은 것만** 그리고,
    무엇을 넘길지는 갈래가 정한다 — 다만 **둘 다 값을 주면 던진다**(그 조합은
    「구하라」 문항이 될 수 없다).

    그린 것이 값을 배반하지 않게 **지름 = 반지름 × 2 를 좌표에서** 지킨다.
    """
    r_lab = spec.get("radius")
    d_lab = spec.get("diameter")
    if r_lab is not None and d_lab is not None:
        raise ValueError(
            "radius 와 diameter 를 **둘 다** 적으면 그림이 답을 말합니다 — "
            "주어진 쪽만 넘기십시오"
        )
    pad, rad = 26.0, 62.0
    cx, cy = pad + rad, pad + rad
    parts: list[str] = [
        f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(rad)}" '
        f'fill="none" stroke="{INK}" stroke-width="1.5"/>'
    ]
    # 중심점 — 「무엇에서 잰 길이인가」가 보이려면 점이 있어야 한다(09 §4-16).
    if spec.get("center", True):
        parts.append(
            f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="2.2" fill="{INK}"/>'
        )
    # `show` — **치수 없이 선분만** 그린다. 2-3-1 이 「이 선분을 무엇이라 하는지」를
    # 묻는데, 그 선분이 지면에 없으면 그림이 아무 말도 안 한다. 답은 **낱말**이라
    # 선분을 그려도 새지 않는다 — 오히려 안 그리는 쪽이 문항을 약하게 만든다.
    #
    # 🔴 **여기서 「그린다」와 「적는다」가 갈라진다.** 그전에는 둘이 묶여 있어서
    #    「용어를 안 그린다」가 **공짜로** 지켜졌다. 푸는 순간 그것을 지킬 사람이
    #    새로 필요하다 — `show` 만 준 그림에 `<text>` 가 하나라도 있으면 안 된다.
    #    시험이 그 축을 따로 문다(리드 지적, 2026-08-24).
    show = spec.get("show")
    if show is not None and show not in ("radius", "diameter"):
        raise ValueError('show 는 "radius" 또는 "diameter" 여야 합니다')
    if show == "radius" and r_lab is not None:
        raise ValueError("show 와 radius 를 같이 주지 마십시오 — radius 가 이미 선분을 그립니다")
    if show == "diameter" and d_lab is not None:
        raise ValueError("show 와 diameter 를 같이 주지 마십시오 — diameter 가 이미 선분을 그립니다")

    if r_lab is not None or show == "radius":
        # 반지름 — 중심에서 원 위 한 점까지. 비스듬히 그어 지름과 눈으로 갈리게.
        ang = math.radians(-35.0)
        ex, ey = cx + rad * math.cos(ang), cy + rad * math.sin(ang)
        parts.append(_seg((cx, cy), (ex, ey), sw=1.3))
        if r_lab is not None:
            parts.append(_length_mark(cx, cy, ex, ey, str(r_lab), off=-10.0))
    if d_lab is not None or show == "diameter":
        # 지름 — **중심을 지나는** 현. 좌표가 대칭이라 그 성질이 자동으로 참이다.
        parts.append(_seg((cx - rad, cy), (cx + rad, cy), sw=1.3))
        if d_lab is not None:
            parts.append(_length_mark(cx - rad, cy, cx + rad, cy, str(d_lab), off=12.0))
    return _svg(pad * 2 + rad * 2, pad * 2 + rad * 2, "".join(parts))


_VESSEL_SIZES = {"beaker": (76, 82), "cup": (46, 54), "pile": (46, 23)}
# The same paints used in conceptFigureSvgStyle.test.ts, ordered by concentration.
_LIGHT_SHADES = {"light": "#f6f6f6", "medium": "#ddd", "dark": "#c8c8c8"}
_VESSEL_FONT = 16.8
_VESSEL_PAD = 12
_VESSEL_LABEL_GAP = 7
_VESSEL_RUN_GAP = 4
_VESSEL_SPOUT = 6
_VESSEL_MAX_WIDTH = 480
_VESSEL_LABEL_KEYS = {"shape", "size", "topLabel", "labels"}


def _vessel_in_range(value: Any, lo: float, hi: float) -> bool:
    return type(value) in (int, float) and lo <= value <= hi


def _vessel_label(value: Any) -> bool:
    return (isinstance(value, str) and len(value) <= 200
            and bool(value.strip()) and "\n" not in value and "\r" not in value)


def _validate_tiered_cylinder_graph(spec: Mapping[str, Any]) -> None:
    tiers = _tape_list(spec["tiers"], "tiers", 2, 2)
    for i, tier in enumerate(tiers):
        _tape_object(tier, f"tiers[{i}]", {"diameter", "height"}, set())
        for key in ("diameter", "height"):
            if not _vessel_in_range(tier[key], 0.1, 300):
                raise ValueError(f"tiers[{i}].{key} 는 0.1~300 사이여야 합니다")
    if tiers[1]["diameter"] >= tiers[0]["diameter"]:
        raise ValueError("위 원기둥의 diameter 는 아래 원기둥보다 작아야 합니다")
    unit = spec.get("unit", "")
    if not isinstance(unit, str) or len(unit) > 8 or any(not c.isalpha() for c in unit):
        raise ValueError("unit 에 cm 같은 길이 단위를 쓰십시오")
    graph = spec["graph"]
    if not isinstance(graph, Mapping) or graph.get("version") != "graph-1":
        raise ValueError("graph 에 graph-1 스펙을 넣으십시오")
    if not _vessel_in_range(graph.get("width", 340), 240, 340):
        raise ValueError("graph.width 는 240~340 이어야 합니다")


def _graph_svg_parts(svg: str) -> tuple[float, float, str]:
    root, body = svg.removesuffix("</svg>").split(">", 1)
    _, _, width, height = map(float, dict(_ATTR_RE.findall(root))["viewBox"].split())
    return width, height, body


def _validate_graph_row(spec: Mapping[str, Any]) -> None:
    for i, panel in enumerate(_tape_list(spec["panels"], "panels", 2, 3)):
        path = f"panels[{i}]"
        _tape_object(panel, path, {"title", "graph"}, set())
        if not _vessel_label(panel["title"]):
            raise ValueError(f"{path}.title 에 한 줄 제목을 넣으십시오")
        graph = panel["graph"]
        if not isinstance(graph, Mapping) or graph.get("version") != "graph-1":
            raise ValueError(f"{path}.graph 에 graph-1 스펙을 넣으십시오")
        if "width" in graph or "height" in graph:
            raise ValueError(f"{path}.graph 에서 width·height 를 빼십시오. 칸의 크기는 graphRow 가 정합니다")
    if "panelHeight" in spec and not _vessel_in_range(spec["panelHeight"], 144, 240):
        raise ValueError("panelHeight 는 144~240 사이여야 합니다")


def _graph_row(spec: Mapping[str, Any]) -> str:
    """Two or three independent graph-1 plots in a horizontal row.

    panels: [{title, graph}, ...]. graph is a graph-1 spec with its own ranges,
    axes, grid and labels. Omit nested width and height. Plots fill equal-width
    panels in a 480-unit frame. panelHeight optionally sets the plot viewport
    height (144–240); by default each viewport is square. dx, dy and size are
    measured in the individual panel's drawing units.
    """
    from graph_scene import render_graph

    width, pad, gap, top = 480, 8, 8, 24
    panels = spec["panels"]
    panel_width = (width - pad * 2 - gap * (len(panels) - 1)) / len(panels)
    height = spec.get("panelHeight", panel_width)
    parts = []
    for i, panel in enumerate(panels):
        left = pad + i * (panel_width + gap)
        title = panel["title"]
        if _label_w_max(title, 14) > panel_width:
            raise ValueError(f"panels[{i}].title 이 칸 너비를 넘습니다")
        try:
            _, _, body = _graph_svg_parts(render_graph(panel["graph"], frame=(panel_width, height, 24)))
        except ValueError as exc:
            raise ValueError(f"panels[{i}].graph: {exc}") from exc
        parts.append(_text(left + panel_width / 2, 13, title, size=14))
        parts.append(f'<g transform="translate({_n(left)} {top})">{body}</g>')
    return _svg_raw(width, top + height + pad, "".join(parts))


def _validate_ball_bag(spec: Mapping[str, Any]) -> None:
    for key in ("whiteCount", "blackCount"):
        if type(spec[key]) is not int or not 0 <= spec[key] <= 24:
            raise ValueError(f"{key} 는 0~24 사이의 정수여야 합니다")
    if not 1 <= spec["whiteCount"] + spec["blackCount"] <= 24:
        raise ValueError("whiteCount 와 blackCount 의 합은 1~24여야 합니다")
    if "width" in spec and not _vessel_in_range(spec["width"], 160, 360):
        raise ValueError("width 는 160~360 사이여야 합니다")


def _ball_bag(spec: Mapping[str, Any]) -> str:
    """A tied bag with equal, separated white and black balls. No text.

    whiteCount and blackCount are nonnegative integers with a sum of 1–24.
    width is optional (160–360, default 240). Both textbook surfaces preserve
    the light and dark fills. The engine positions every ball completely inside the bag.
    """
    width = spec.get("width", 240)
    scale = width / 240
    # Keep the layout in normalized coordinates and scale the entire bag together.
    outline = ("M 91 51 C 74 64 40 83 35 120 C 26 157 45 185 77 198 "
               "C 100 207 140 207 163 198 C 195 185 214 157 205 120 "
               "C 200 83 166 64 149 51 Z")
    mouth = "M 91 51 Q 85 38 77 28 Q 101 17 121 26 Q 141 18 163 26 Q 155 40 149 51"
    tie = ("M 91 51 Q 120 58 149 51 M 98 47 Q 120 51 142 47 "
           "M 121 50 C 105 46 103 34 113 38 Q 120 42 121 50 "
           "C 139 46 140 34 130 38 Q 123 42 121 50 M 120 53 Q 112 63 108 65 "
           "M 122 54 Q 126 64 134 66")
    parts = [f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{sw}"/>'
             for d, sw in ((outline, 1.8), (mouth, 1.6), (tie, 1.3))]
    black = spec["blackCount"]
    count = black + spec["whiteCount"]
    columns = math.ceil(math.sqrt(count))
    rows = math.ceil(count / columns)
    r = min(16, 120 / (2.42 * columns), 74 / (2.42 * rows))
    step = 2.42 * r
    index = 0
    for row in range(rows):
        in_row = (count - index) // (rows - row)
        cy = 133 + (row - (rows - 1) / 2) * step
        offset = -3 if row % 2 else 3
        for col in range(in_row):
            cx = 120 + offset + (col - (in_row - 1) / 2) * step
            color_index = index + (col + row) % in_row
            before = (color_index * black + count // 2) // count
            after = ((color_index + 1) * black + count // 2) // count
            fill, tone = (INK, "ball-dark") if after > before else (PAPER, "ball-light")
            parts.append(_circle(cx, cy, r, fill, tone=tone))
        index += in_row
    # Width changes the physical size in the textbook; keeping one viewBox preserves the geometry.
    body = "".join(parts)
    if scale != 1:
        body = f'<g transform="scale({scale:.8f})">{body}</g>'
    return _svg_raw(width, 212 * scale, body)


def _tiered_cylinder_graph(spec: Mapping[str, Any]) -> str:
    """An open two-tier cylinder at left and an independent graph-1 plot at right.

    tiers: two {diameter,height} objects, bottom then top, with the bottom wider.
    Both tiers share one scale. Height dimension labels are generated from the numbers
    and optional unit (such as "cm"). The open rim, shoulder and walls have no fill.
    graph: a complete graph-1 spec with its own axis ranges and labels.
    Its width can be 240–340 (default 340).
    """
    from elem_advanced import ROUND_RATIO
    from graph_scene import render_graph

    graph = render_graph({"width": 340, **spec["graph"]})
    graph_width, height, body = _graph_svg_parts(graph)
    panel = 140
    cx = 86
    lower, upper = spec["tiers"]
    full_height = lower["height"] + upper["height"]
    scale = min(84 / lower["diameter"],
                (height - 56) / (full_height + (lower["diameter"] + upper["diameter"]) * ROUND_RATIO / 2))
    lower_rx, upper_rx = [tier["diameter"] * scale / 2 for tier in (lower, upper)]
    lower_ry, upper_ry = lower_rx * ROUND_RATIO, upper_rx * ROUND_RATIO
    base = (height + (full_height * scale) + upper_ry - lower_ry) / 2
    shoulder = base - lower["height"] * scale
    mouth = shoulder - upper["height"] * scale
    if min(upper_rx, lower_rx - upper_rx) < 1.5 or min(base - shoulder, shoulder - mouth) < 8:
        raise ValueError("원기둥 두 단의 모서리를 구분할 수 있도록 diameter·height 비율을 확인하십시오")

    def path(start, end, sweep):
        return (f'<path d="M {_n(start[0])} {_n(start[1])} A {_n(lower_rx)} {_n(lower_ry)} '
                f'0 0 {sweep} {_n(end[0])} {_n(end[1])}" fill="none" stroke="{INK}" stroke-width="1.2"/>')

    left, right = cx - lower_rx, cx + lower_rx
    upper_left, upper_right = cx - upper_rx, cx + upper_rx
    rim_cut = shoulder - lower_ry * math.sqrt(1 - (upper_rx / lower_rx) ** 2)
    parts = [
        path((left, base), (right, base), 0),
        path((left, shoulder), (right, shoulder), 0),
        path((left, shoulder), (upper_left, rim_cut), 1),
        path((upper_right, rim_cut), (right, shoulder), 1),
        f'<ellipse cx="{_n(cx)}" cy="{_n(mouth)}" rx="{_n(upper_rx)}" ry="{_n(upper_ry)}" '
        f'fill="none" stroke="{INK}" stroke-width="1.2"/>',
    ]
    for rx, top, bottom, tier in ((lower_rx, shoulder, base, lower), (upper_rx, mouth, shoulder, upper)):
        for x in (cx - rx, cx + rx):
            parts.append(_seg((x, top), (x, bottom)))
        label = f'{_n(tier["height"])} {spec.get("unit", "")}'.rstrip()
        parts.append(_length_mark(left, top, left, bottom, label, off=13, fs=12))
    parts.append(f'<g transform="translate({panel} 0)">{body}</g>')
    return _svg_raw(panel + graph_width, height, "".join(parts))


def _vessel_runs(line: str | list[str]) -> list[str]:
    return [line] if isinstance(line, str) else line


def _validate_label_metrics(spec: Mapping[str, Any]) -> None:
    metrics = spec.get("label_metrics", {})
    if not isinstance(metrics, Mapping) or any(
        not isinstance(box, list) or len(box) != 3 or not all(_vessel_in_range(v, -10, 200) for v in box) or box[0] < 0
        for box in metrics.values()
    ):
        raise ValueError("label_metrics 의 각 항목을 유한한 [너비, 위 높이, 아래 높이] 배열로 고치십시오")


def _measured_label(label: str, fs: float, metrics: Mapping[str, list[float]]) -> tuple[float, float, float]:
    if label in metrics:
        width, ascent, descent = metrics[label]
        return fs * width, fs * max(0, ascent), fs * max(0, descent)
    return _label_w_max(label, fs), 0.85 * fs, 0.25 * fs


def _validate_balance(spec: Mapping[str, Any]) -> None:
    for side in ("left", "right"):
        items = spec[side]
        if not isinstance(items, list) or len(items) > 8:
            raise ValueError(f"{side} 에 접시 위 물체를 최대 여덟 개 배열로 넣으십시오")
        for i, item in enumerate(items):
            if (not isinstance(item, Mapping) or item.get("shape") not in ("box", "weight")
                    or set(item) - {"shape", "label"}):
                raise ValueError(f"{side}[{i}] 에 shape: box 또는 weight 와 선택 키 label 을 넣으십시오")
            if "label" in item and not _vessel_label(item["label"]):
                raise ValueError(f"{side}[{i}].label 에 물체 라벨을 한 줄 문자열로 넣으십시오")
    if spec.get("tilt") not in (None, "left", "right") or not isinstance(spec.get("caption", ""), str):
        raise ValueError("tilt 는 내려간 접시 쪽 left · right, caption 은 글입니다")
    beside = spec.get("beside", [])
    if not isinstance(beside, list) or len(beside) > 2:
        raise ValueError("beside 는 옆에 둘 저울 1~2대입니다")
    for k, pn in enumerate(beside):
        if not isinstance(pn, Mapping) or set(pn) - {"left", "right", "tilt", "caption"} or {"left", "right"} - set(pn):
            raise ValueError(f"beside[{k}] 는 {{left, right, tilt?, caption?}} 입니다")
        if any("label" in it for it in list(pn["left"]) + list(pn["right"]) if isinstance(it, Mapping)):
            raise ValueError(f"beside[{k}] 의 물체에는 라벨을 달지 않습니다(서버가 재지 않는다 — 라벨은 첫 저울에)")
        _validate_balance({"left": pn["left"], "right": pn["right"], "tilt": pn.get("tilt"), "caption": pn.get("caption", "")})
    _validate_label_metrics(spec)


def _balance(spec: Mapping[str, Any]) -> str:
    """A level tabletop balance with two pans of equal width and height.

    left and right: arrays (up to 8 objects each) of {shape:"box"|"weight", label?}.
    Weight shapes and sizes are identical across both pans. Box dimensions are
    likewise shared by all boxes. Labels do not set a mass or tilt the beam.
    """
    if BALANCE_PANEL_KEYS & set(spec):
        return _balance_panels(spec)
    w, body = _balance_body((spec["left"], spec["right"]), spec.get("label_metrics", {}))
    return _svg_raw(w, 123, body)


def _balance_body(sides: tuple, metrics: Mapping[str, Any], tilt: str | None = None) -> tuple[float, str]:
    """저울 한 대 — (폭, 마크업). tilt 가 없으면 옛 바이트 그대로."""
    fs, pad, gap = 13, 10, 3
    widths = {"weight": 30.0, "box": 39.0}
    for item in sides[0] + sides[1]:
        if "label" in item:
            shape = item["shape"]
            width, _, _ = _measured_label(item["label"], fs, metrics)
            widths[shape] = max(width + 6, widths[shape])
    widths["box"] = max(widths["box"], widths["weight"] + 6)
    packed = [sum(widths[item["shape"]] for item in items) + gap * max(0, len(items) - 1) for items in sides]
    pan_w = max(40, max(packed) + 10)
    center_gap = 17
    w = 2 * (pad + pan_w) + center_gap
    if w > 480:
        raise ValueError("저울이 지면 폭 480 을 넘습니다. 한 접시에 놓인 물체 수와 라벨 길이를 확인하십시오")
    pan_y, beam_y = 59, 83
    pan_lefts = (pad, pad + pan_w + center_gap)
    centers = [x + pan_w / 2 for x in pan_lefts]
    cx = w / 2
    # tilt: 내려간 접시 쪽(엔진 5차 2026-12-09, 초3 2-5-4 — 빈 접시인데 기운 저울). 막대가 받침 꼭지를 축으로 돈다.
    shift = [(0.0, 0.0), (0.0, 0.0)]
    if tilt:
        ang = math.radians(11)
        down = 0 if tilt == "left" else 1
        for k in (0, 1):
            dx = centers[k] - cx
            sign = 1 if k == down else -1
            shift[k] = (cx + dx * math.cos(ang) - centers[k], sign * abs(dx) * math.sin(ang))
    ends = [(centers[k] + shift[k][0], beam_y + shift[k][1]) for k in (0, 1)]
    parts = [_seg(ends[0], ends[1], sw=2.8)]
    parts.append(f'<path d="M {_n(cx - 22)} 113 L {_n(cx)} {beam_y} L {_n(cx + 22)} 113 Z" '
                 f'fill="none" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>')
    for side, (items, x, center, used) in enumerate(zip(sides, pan_lefts, centers, packed)):
        if tilt:
            sub = []
            _balance_pan(sub, side, items, x, center, used, pan_w, pan_y, widths, gap, fs, metrics)
            dx, dy = shift[side]
            sub.insert(0, _seg((center, pan_y + 5), (center, beam_y), sw=2.1))
            parts.append(_shift_body("".join(sub), dx, dy))
            continue
        parts.append(_seg((center, pan_y + 5), (center, beam_y), sw=2.1))
        parts.append(_rect(x, pan_y, pan_w, 5, rx=2, fill="none", sw=1.4))
        x = center - used / 2
        for i, item in enumerate(items):
            shape = item["shape"]
            width = widths[shape]
            if shape == "box":
                parts.append(_rect(x, pan_y - 38, width, 38, fill="none", sw=1.3))
            else:
                top, right = pan_y - 27, x + width
                d = (f'M {_n(x + 3)} {top} L {_n(x)} {pan_y} H {_n(right)} '
                     f'L {_n(right - 3)} {top} Z')
                parts.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="1.3" data-region="weight-{side}-{i}"/>')
                parts.append(_rect(x + width / 2 - 3.5, top - 4, 7, 4, rx=2, fill="none", sw=1.1))
            if "label" in item:
                _, ascent, descent = _measured_label(item["label"], fs, metrics)
                y = pan_y - (19 if shape == "box" else 13.5) + (ascent - descent) / 2
                parts.append(_text(x + width / 2, y, item["label"], size=fs, weight="400", baseline="alphabetic"))
            x += width + gap
    return w, "".join(parts)


def _balance_pan(parts, side, items, x, center, used, pan_w, pan_y, widths, gap, fs, metrics) -> None:
    """기운 저울의 접시 하나(옛 줄과 같은 그리기 — 옮기기는 부른 쪽이)."""
    parts.append(_rect(x, pan_y, pan_w, 5, rx=2, fill="none", sw=1.4))
    x = center - used / 2
    for i, item in enumerate(items):
        shape = item["shape"]
        width = widths[shape]
        if shape == "box":
            parts.append(_rect(x, pan_y - 38, width, 38, fill="none", sw=1.3))
        else:
            top, right = pan_y - 27, x + width
            parts.append(f'<path d="M {_n(x + 3)} {top} L {_n(x)} {pan_y} L {_n(right)} {pan_y} '
                         f'L {_n(right - 3)} {top} Z" fill="none" stroke="{INK}" stroke-width="1.3"/>')
            parts.append(_rect(x + width / 2 - 3.5, top - 4, 7, 4, rx=2, fill="none", sw=1.1))
        if "label" in item:
            _, ascent, descent = _measured_label(item["label"], fs, metrics)
            y = pan_y - (19 if shape == "box" else 13.5) + (ascent - descent) / 2
            parts.append(_text(x + width / 2, y, item["label"], size=fs, weight="400", baseline="alphabetic"))
        x += width + gap


BALANCE_PANEL_KEYS = frozenset({"tilt", "caption", "beside"})


def _balance_panels(spec: Mapping[str, Any]) -> str:
    """저울 1~3대를 나란히 — 대마다 tilt(내려간 쪽 left|right) · caption(받침 아래 글)."""
    panels = [{"left": spec["left"], "right": spec["right"], "tilt": spec.get("tilt"), "caption": spec.get("caption")}]
    panels += [dict(p) for p in spec.get("beside", [])]
    metrics = spec.get("label_metrics", {})
    out, x, h = [], 0.0, 123.0
    for k, pn in enumerate(panels):
        w, body = _balance_body((pn["left"], pn["right"]), metrics, pn.get("tilt"))
        if k:
            x += 24
        out.append(_shift_body(body, x, 0))
        if pn.get("caption"):
            out.append(_text(x + w / 2, 131, pn["caption"], size=12, weight="400"))
            h = 142.0
        x += w
    if x > 480:
        raise ValueError("저울들이 지면 폭 480 을 넘습니다")
    return _svg(x, h, "".join(out))





def _validate_vessel_row(spec: Mapping[str, Any]) -> None:
    items = spec["items"]
    if not isinstance(items, list) or not 1 <= len(items) <= 5:
        raise ValueError("items 에 그릇 또는 더미를 1~5개 배열로 넣으십시오")
    if _round_vessel_row(items):
        if not all(isinstance(item, Mapping) and item.get("shape") in ("cylinder", "invertedCone") for item in items):
            raise ValueError("Use either round vessels or the original beaker, cup or pile layout.")
        return
    if "connector" in spec or "rimGuide" in spec:
        raise ValueError("connector and rimGuide apply to round vessels.")
    for index, item in enumerate(items):
        path = f"items[{index}]"
        if not isinstance(item, Mapping):
            raise ValueError(f"{path} 에 shape 와 그릇 설정을 객체로 넣으십시오")
        shape = item.get("shape")
        if not isinstance(shape, str) or shape not in _VESSEL_SIZES:
            raise ValueError(f"{path}.shape 를 beaker, cup, pile 중 하나로 쓰십시오")
        extra = set(item) - _VESSEL_LABEL_KEYS - {"level", "shade", "ticks"}
        if extra:
            raise ValueError(f"{path} 에서 지원하지 않는 키 {', '.join(sorted(map(str, extra)))} 를 빼십시오")
        # 선택 키 ticks: false — 비커의 기본 4등분 눈금을 뺀다(2026-12-09 · 눈금은 장면이 따로 그릴 때).
        if "ticks" in item and (shape != "beaker" or not isinstance(item["ticks"], bool)):
            raise ValueError(f"{path}.ticks 는 beaker 에만 true/false 로 씁니다")
        if shape == "pile" and ("level" in item or "shade" in item):
            raise ValueError(f"{path} 의 pile 에서는 level 과 shade 를 빼십시오")
        if "size" in item:
            size = item["size"]
            if (not isinstance(size, list) or len(size) != 2
                    or not _vessel_in_range(size[0], 20, 160) or not _vessel_in_range(size[1], 12, 160)):
                raise ValueError(f"{path}.size 에 [너비, 높이] 를 넣으십시오. 너비는 20~160, 높이는 12~160 입니다")
        if not _vessel_in_range(item.get("level", 0), 0, 1):
            raise ValueError(f"{path}.level 에 수위 비율 0~1 을 넣으십시오")
        shade = item.get("shade", "clear")
        if not isinstance(shade, str) or (shade != "clear" and shade not in _LIGHT_SHADES):
            raise ValueError(f"{path}.shade 를 clear, light, medium, dark 중 하나로 쓰십시오")
        if "topLabel" in item and not _vessel_label(item["topLabel"]):
            raise ValueError(f"{path}.topLabel 에 1~200자의 한 줄 문자열을 넣으십시오")
        lines = item.get("labels", [])
        if not isinstance(lines, list) or len(lines) > 4:
            raise ValueError(f"{path}.labels 에 아래 라벨을 최대 네 줄의 배열로 넣으십시오")
        for row, line in enumerate(lines):
            runs = _vessel_runs(line)
            line_path = f"{path}.labels[{row}]"
            if not isinstance(runs, list) or not 1 <= len(runs) <= 4 or not all(map(_vessel_label, runs)):
                raise ValueError(f"{line_path} 에 한 줄 문자열 또는 문자열 1~4개의 배열을 넣으십시오")
            for run in runs:
                text = run.strip()
                if "$" in text and not (text[0] == text[-1] == "$" and text.count("$") == 2):
                    raise ValueError(f"{line_path} 의 글과 $수식$ 을 배열에서 별도 문자열로 나누십시오")
    if "symbols" in spec:
        symbols = spec["symbols"]
        count = len(items) - 1
        if not isinstance(symbols, list) or len(symbols) != count:
            raise ValueError(f"symbols 에 그릇 사이 수({count})만큼 기호를 넣으십시오. 빈 사이는 빈 문자열을 쓰십시오")
        if any(symbol != "" and not _vessel_label(symbol) for symbol in symbols):
            raise ValueError("symbols 의 각 기호를 한 줄 문자열로 쓰십시오")
    _validate_label_metrics(spec)


def _vessel_pile(cx: float, floor: float, w: float, h: float) -> str:
    left, right = cx - w / 2, cx + w / 2
    d = (f'M {_n(left)} {_n(floor)} '
         f'Q {_n(left + w * 0.12)} {_n(floor - h * 0.14)} {_n(left + w * 0.27)} {_n(floor - h * 0.55)} '
         f'Q {_n(cx)} {_n(floor - h * 1.45)} {_n(right - w * 0.20)} {_n(floor - h * 0.48)} '
         f'Q {_n(right - w * 0.07)} {_n(floor - h * 0.10)} {_n(right)} {_n(floor)} Z')
    grains = "".join(
        f'<circle cx="{_n(left + w * x)}" cy="{_n(floor - h * y)}" r="1.1" fill="{INK}"/>'
        for x, y in ((0.29, 0.20), (0.44, 0.42), (0.56, 0.63), (0.59, 0.23), (0.73, 0.33))
    )
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="1.5"/>{grains}'


def _vessel_body(item: Mapping[str, Any], index: int, cx: float, floor: float, w: float, h: float) -> str:
    shape = item["shape"]
    if shape == "pile":
        return _vessel_pile(cx, floor, w, h)
    rim = floor - h
    left, right = cx - w / 2, cx + w / 2
    inset = w * 0.15 if shape == "cup" else 0
    parts = []
    level = item.get("level", 0)
    if level > 0:
        surface = floor - h * level
        edge = inset * (1 - level)
        a, b = left + edge, right - edge
        paint = _LIGHT_SHADES.get(item.get("shade"), "none")
        d = (f'M {_n(a)} {_n(surface)} H {_n(b)} L {_n(right - inset)} {_n(floor)} '
             f'H {_n(left + inset)} Z')
        parts.append(f'<path d="{d}" fill="{paint}" stroke="none" data-region="liquid-{index}"/>')
        parts.append(_seg((a, surface), (b, surface)))
    lip = f'M {_n(left - _VESSEL_SPOUT)} {_n(rim - 3)} L' if shape == "beaker" else "M"
    outline = (f'{lip} {_n(left)} {_n(rim)} L {_n(left + inset)} {_n(floor)} '
               f'H {_n(right - inset)} L {_n(right)} {_n(rim)}')
    parts.append(f'<path d="{outline}" fill="none" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round"/>')
    if shape == "beaker" and item.get("ticks", True):
        for tick in (0.25, 0.50, 0.75):
            if abs(h * (tick - level)) < 3:
                continue
            y = floor - h * tick
            parts.append(_seg((left, y), (left + w * 0.12, y), sw=0.8))
    return "".join(parts)


def _round_vessel_row(items):
    return any(isinstance(item, Mapping) and item.get("shape") in ("cylinder", "invertedCone") for item in items)


def _vessel_row(spec: Mapping[str, Any]) -> str:
    r"""Vessels or loose ingredients on a shared baseline, without inferring amounts.

    items (1–5): {shape:"beaker"|"cup"|"pile", size?:[width,height], level?:0..1,
    shade?:"clear"|"light"|"medium"|"dark", topLabel?:string, labels?:line[]}.
    Size is in SVG units. Level is a fraction of the vessel height from bottom to rim;
    0 is empty. Liquid shade is independent of level. Omit level and shade for a pile.
    Each line below an item is a string or an array of up to four runs on one baseline,
    such as ["Salt", "$99\\,\\mathrm{g}$"]. Use separate runs for prose and LaTeX.
    symbols is an optional string array with one entry per gap, e.g. ["+", "→"];
    a blank entry leaves its gap empty. The server supplies label_metrics automatically.

    For round vessels, give all items {shape:"cylinder"|"invertedCone",r,h,level?}.
    Cylinder options include sphere (radius of the submerged ball), overflow:true (spout
    and receiving cup), comparisonSphere (a dashed adjacent circle matching the cylinder),
    and divisions (2–8 equal height intervals). levelAtDivision selects an interior division
    instead of level and links the waterline to the selected tick. connector:"pour" draws a curved arrow;
    connector:"arrow" draws a straight arrow. rimGuide uses matching vessel heights.
    """
    items = spec["items"]
    if _round_vessel_row(items):
        from elem_solids import round_vessels
        return round_vessels(spec)
    symbols = spec.get("symbols", [""] * (len(items) - 1))
    metrics = spec.get("label_metrics", {})

    def measure(label: str) -> tuple[float, float, float]:
        return _measured_label(label, _VESSEL_FONT, metrics)

    def line_width(runs: list[str]) -> float:
        return sum(measure(run)[0] for run in runs) + _VESSEL_RUN_GAP * (len(runs) - 1)

    def write_line(cx: float, y: float, runs: list[str]) -> str:
        x = cx - line_width(runs) / 2
        parts = []
        for run in runs:
            parts.append(_text(x, y, run, size=_VESSEL_FONT, anchor="start", weight="400", baseline="alphabetic"))
            x += measure(run)[0] + _VESSEL_RUN_GAP
        return "".join(parts)

    sizes = [item.get("size", _VESSEL_SIZES[item["shape"]]) for item in items]
    labels = [[_vessel_runs(line) for line in item.get("labels", [])] for item in items]
    tops = [item.get("topLabel", "") for item in items]
    top_boxes = [measure(top) if top else (0, 0, 0) for top in tops]
    symbol_boxes = [measure(symbol) if symbol else (0, 0, 0) for symbol in symbols]
    widths = [max(w + 2 * _VESSEL_SPOUT, top_box[0], *(line_width(line) for line in lines))
              for (w, _), top_box, lines in zip(sizes, top_boxes, labels)]
    gaps = [max(38, w + 20) if symbol else 14 for symbol, (w, _, _) in zip(symbols, symbol_boxes)]
    width = 2 * _VESSEL_PAD + sum(widths) + sum(gaps)
    if width > _VESSEL_MAX_WIDTH:
        raise ValueError(f"비커 배열이 지면 폭 {_VESSEL_MAX_WIDTH} 를 넘습니다. size 의 너비나 그림 배열을 확인하십시오")

    symbol_offset = 0.4 * max(h for _, h in sizes)
    top_space = max(h + (a + d + _VESSEL_LABEL_GAP if top else 0)
                    for (_, h), top, (_, a, d) in zip(sizes, tops, top_boxes))
    symbol_half_height = max(((a + d) / 2 for _, a, d in symbol_boxes), default=0)
    floor = _VESSEL_PAD + max(top_space, symbol_offset + symbol_half_height)
    row_ys = []
    cursor = floor
    for row in range(max(map(len, labels))):
        boxes = [measure(run) for lines in labels if row < len(lines) for run in lines[row]]
        y = cursor + _VESSEL_LABEL_GAP + max(box[1] for box in boxes)
        row_ys.append(y)
        cursor = y + max(box[2] for box in boxes)

    parts = []
    x = _VESSEL_PAD
    symbol_y = floor - symbol_offset
    for index, (item, (w, h), slot, lines, top) in enumerate(zip(items, sizes, widths, labels, tops)):
        cx = x + slot / 2
        parts.append(_vessel_body(item, index, cx, floor, w, h))
        if top:
            parts.append(write_line(cx, floor - h - _VESSEL_LABEL_GAP - top_boxes[index][2], [top]))
        for y, runs in zip(row_ys, lines):
            parts.append(write_line(cx, y, runs))
        x += slot
        if index < len(symbols):
            symbol = symbols[index]
            if symbol:
                _, ascent, descent = symbol_boxes[index]
                y = symbol_y + (ascent - descent) / 2
                parts.append(write_line(x + gaps[index] / 2, y, [symbol]))
                cursor = max(cursor, y + descent)
            x += gaps[index]
    # The layout already reserves the measured ink boxes. _svg would remeasure the TeX source.
    return _svg_raw(width, cursor + _VESSEL_PAD, "".join(parts))


def _tape_list(value: Any, path: str, lo: int, hi: int) -> list:
    if not isinstance(value, list) or not lo <= len(value) <= hi:
        raise ValueError(f"{path} 에 {lo}~{hi}개를 배열로 넣으십시오")
    return value


def _tape_object(value: Any, path: str, required: set[str], optional: set[str]) -> None:
    if not isinstance(value, Mapping) or not required <= set(value) <= required | optional:
        allowed = sorted(required | optional)
        extra = set(value) - set(allowed) if isinstance(value, Mapping) else set()
        detail = f" (허용되지 않은 키: {', '.join(sorted(map(str, extra)))})" if extra else ""
        raise ValueError(f"{path} 에 {', '.join(allowed)} 키를 가진 객체를 넣으십시오 (필수: {', '.join(sorted(required))}){detail}")


def _tape_lines(value: str | list) -> list[list[str]]:
    return [[value]] if isinstance(value, str) else [_vessel_runs(line) for line in value]


def _validate_tape_label(value: Any, path: str) -> None:
    if not isinstance(value, (str, list)):
        raise ValueError(f"{path} 에 문자열 또는 줄마다 문자열을 넣은 배열을 쓰십시오")
    lines = _tape_list(_tape_lines(value), path, 1, 4)
    for line in lines:
        if not isinstance(line, list) or not 1 <= len(line) <= 4 or not all(map(_vessel_label, line)):
            raise ValueError(f"{path} 에 줄마다 문자열 1~4개를 넣으십시오. 글과 수식은 별도 문자열을 쓰십시오")


def _validate_tape_shade(value: Any, path: str) -> None:
    if not isinstance(value, str) or value not in _LIGHT_SHADES:
        raise ValueError(f"{path} 에 light, medium, dark 중 하나를 쓰십시오")


def _validate_tape_range(mark: Mapping[str, Any], total: float, path: str) -> None:
    start, end = mark["from"], mark["to"]
    if not (_vessel_in_range(start, 0, total) and _vessel_in_range(end, 0, total) and start < end):
        raise ValueError(f"{path} 의 from·to 를 0~{total:g} 범위에서 작은 값부터 넣으십시오")


def _validate_tape_rows(spec: Mapping[str, Any]) -> None:
    rows = _tape_list(spec["rows"], "rows", 1, 5)
    if "width" in spec:
        w = spec["width"]
        if isinstance(w, bool) or not isinstance(w, (int, float)) or not 240 <= w <= TABLE_WIDE_VIEWBOX_MAX:
            raise ValueError("width 는 240~480 사이 수(원고 size: 240 · 340 · 480)여야 합니다")
    if "cellHeight" in spec:
        h = spec["cellHeight"]
        if isinstance(h, bool) or not isinstance(h, (int, float)) or not 26 <= h <= 80:
            raise ValueError("cellHeight 는 26~80 사이 수(띠 높이, 지면 단위)여야 합니다")
    totals = []
    for r, row in enumerate(rows):
        path = f"rows[{r}]"
        _tape_object(row, path, {"cells"}, {"label", "shades", "endLabel", "bold", "line"})
        # 엔진 6차 B7(2026-12-09, 초6 1-4-3 f2): line:true — 이 줄은 칸이 아니라 같은 길이의 수직선(양 끝 눈금).
        if not isinstance(row.get("line", False), bool):
            raise ValueError(f"{path}.line 은 true 또는 false 로 쓰십시오")
        if row.get("line") and ({"label", "shades", "endLabel", "bold"} & set(row) or any(
                set(c) - {"length"} for c in row["cells"] if isinstance(c, Mapping))):
            raise ValueError(f"{path}.line 줄의 칸에는 length 만 씁니다(글은 notes 로)")
        for key in ("label", "endLabel"):
            if key in row:
                _validate_tape_label(row[key], f"{path}.{key}")
        # 칸은 60개까지 — 통막대와 등분 막대를 한 줄에 늘어놓으면(11÷6 은 막대 11개 · 칸 36개) 10칸으로는 모자랐다.
        cells = _tape_list(row["cells"], f"{path}.cells", 1, TAPE_MAX_CELLS)
        total = 0
        for i, cell in enumerate(cells):
            spot = f"{path}.cells[{i}]"
            _tape_object(cell, spot, {"length"},
                         {"label", "shade", "dashed", "gap", "above", "below", "divide", "dots", "outline", "hatch",
                          "stack", "stackLabel"})
            length = cell["length"]
            if not _vessel_in_range(length, 0, 1e9) or length == 0:
                raise ValueError(f"{spot}.length 에 0보다 크고 10억 이하인 길이를 넣으십시오")
            total += length
            for key in ("label", "above", "below"):
                if key in cell:
                    _validate_tape_label(cell[key], f"{spot}.{key}")
            if "shade" in cell:
                _validate_tape_shade(cell["shade"], f"{spot}.shade")
            if not isinstance(cell.get("dashed", False), bool):
                raise ValueError(f"{spot}.dashed 는 true 또는 false 로 쓰십시오")
            if "divide" in cell and (type(cell["divide"]) is not int or not 2 <= cell["divide"] <= 20):
                raise ValueError(f"{spot}.divide 는 칸 안을 점선으로 나눌 수 2~20 이어야 합니다")
            if "dots" in cell and (type(cell["dots"]) is not int or not 1 <= cell["dots"] <= 20 or "label" in cell):
                raise ValueError(f"{spot}.dots 는 칸 안 동그라미 수 1~20 이고 label 과 함께 쓰지 않습니다")
            if not isinstance(cell.get("outline", True), bool):
                raise ValueError(f"{spot}.outline 은 true 또는 false 로 쓰십시오")
            if "stack" in cell and (type(cell["stack"]) is not int or not 2 <= cell["stack"] <= 30
                                    or {"label", "dots", "divide", "hatch"} & set(cell)):
                raise ValueError(f"{spot}.stack 은 칸 안에 쌓을 막대 수 2~30 이고 label · dots · divide · hatch 와 함께 쓰지 않습니다")
            if "stackLabel" in cell and ("stack" not in cell or not _vessel_label(cell["stackLabel"])):
                raise ValueError(f"{spot}.stackLabel 은 stack 칸의 맨 위 막대 안 글입니다")
            if not isinstance(cell.get("hatch", False), bool):
                raise ValueError(f"{spot}.hatch 는 true 또는 false 로 쓰십시오")
            if "gap" in cell:
                g = cell["gap"]
                if i == 0 or isinstance(g, bool) or not isinstance(g, (int, float)) or not 2 <= g <= 40:
                    raise ValueError(f"{spot}.gap 은 둘째 칸부터, 앞 칸과 띄울 지면 단위 2~40 을 쓰십시오")
        totals.append(total)
        for i, at in enumerate(_tape_list(row.get("bold", []), f"{path}.bold", 0, 30)):
            if not _vessel_in_range(at, 0, total) or at in (0, total):
                raise ValueError(f"{path}.bold[{i}] 는 띠 안쪽 길이 자리(0과 {total:g} 사이)여야 합니다")
        for i, shade in enumerate(_tape_list(row.get("shades", []), f"{path}.shades", 0, 10)):
            spot = f"{path}.shades[{i}]"
            _tape_object(shade, spot, {"from", "to", "shade"}, set())
            _validate_tape_range(shade, total, spot)
            _validate_tape_shade(shade["shade"], f"{spot}.shade")

    spans: dict[tuple[int, str], list[tuple[float, float]]] = {}
    for i, brace in enumerate(_tape_list(spec.get("braces", []), "braces", 0, 20)):
        path = f"braces[{i}]"
        # label 은 고를 수 있다 — 묶음만 보이고 길이(몫)는 적지 않는 그림(초6 1-1-2 f1).
        _tape_object(brace, path, {"row", "side", "from", "to"}, {"label", "level"})
        r, side = brace["row"], brace["side"]
        if type(r) is not int or not 0 <= r < len(rows) or side not in ("above", "below"):
            raise ValueError(f"{path} 에 행 번호 0~{len(rows) - 1} 과 side: above 또는 below 를 넣으십시오")
        _validate_tape_range(brace, totals[r], path)
        # level(엔진 6차 덤 B, 2026-12-09 — 초6 2-2-1 · 2-2-5): 같은 쪽 괄호를 띠에서 먼 단으로(0 이 띠 곁).
        level = brace.get("level", 0)
        if type(level) is not int or not 0 <= level <= 2:
            raise ValueError(f"{path}.level 은 띠에서 먼 단 0~2 입니다")
        here = spans.setdefault((r, side, level), [])
        if any(brace["from"] < b and a < brace["to"] for a, b in here):
            raise ValueError(f"{path}: 같은 행 같은 쪽의 중괄호는 범위가 겹치지 않게, 한 자리에 한 개만 넣으십시오")
        here.append((brace["from"], brace["to"]))
        if "label" in brace:
            _validate_tape_label(brace["label"], f"{path}.label")

    for i, note in enumerate(_tape_list(spec.get("notes", []), "notes", 0, 12)):
        path = f"notes[{i}]"
        _tape_object(note, path, {"row", "side", "from", "to", "label"}, set())
        r, side = note["row"], note["side"]
        if type(r) is not int or not 0 <= r < len(rows) or side not in ("above", "below"):
            raise ValueError(f"{path} 에 행 번호 0~{len(rows) - 1} 과 side: above 또는 below 를 넣으십시오")
        start, end = note["from"], note["to"]
        if not (_vessel_in_range(start, 0, totals[r]) and _vessel_in_range(end, 0, totals[r]) and start <= end):
            raise ValueError(f"{path} 의 from·to 를 0~{totals[r]:g} 범위에서 작은 값부터 넣으십시오")
        _validate_tape_label(note["label"], f"{path}.label")

    for i, link in enumerate(_tape_list(spec.get("links", []), "links", 0, 12)):
        path = f"links[{i}]"
        _tape_object(link, path, {"from", "to"}, {"arrow", "solid"})
        ends = []
        for key in ("from", "to"):
            end = link[key]
            _tape_object(end, f"{path}.{key}", {"row", "cell"}, {"edge"})
            r, c = end["row"], end["cell"]
            if type(r) is not int or not 0 <= r < len(rows) or type(c) is not int \
                    or not 0 <= c < len(rows[r]["cells"]) or end.get("edge", "mid") not in ("start", "mid", "end"):
                raise ValueError(f"{path}.{key} 는 {{row, cell, edge: start|mid|end}} — 있는 행 · 칸이어야 합니다")
            ends.append(r)
        if ends[0] == ends[1]:
            raise ValueError(f"{path} 는 서로 다른 두 행을 잇습니다")
        for key in ("arrow", "solid"):
            if not isinstance(link.get(key, False), bool):
                raise ValueError(f"{path}.{key} 는 true 또는 false 입니다")

    for i, guide in enumerate(_tape_list(spec.get("guides", []), "guides", 0, 12)):
        path = f"guides[{i}]"
        _tape_object(guide, path, {"at", "fromRow", "toRow"}, set())
        start, end = guide["fromRow"], guide["toRow"]
        if type(start) is not int or type(end) is not int or not 0 <= start < end < len(rows):
            raise ValueError(f"{path} 의 fromRow·toRow 를 행 0~{len(rows) - 1} 사이에서 작은 번호부터 쓰십시오")
        if not _vessel_in_range(guide["at"], 0, min(totals[start:end + 1])):
            raise ValueError(f"{path}.at 에 연결할 모든 띠의 길이 범위 안의 수를 넣으십시오")
    _validate_label_metrics(spec)


TAPE_MAX_CELLS = 60


def _tape_brace(x0: float, x1: float, y: float, sign: int) -> str:
    mid = (x0 + x1) / 2
    bend = min(8, (x1 - x0) / 5)
    shelf, tip = y + sign * 5, y + sign * 11
    d = (f'M {_n(x0)} {_n(y)} Q {_n(x0)} {_n(shelf)} {_n(x0 + bend)} {_n(shelf)} '
         f'H {_n(mid - bend)} Q {_n(mid)} {_n(shelf)} {_n(mid)} {_n(tip)} '
         f'Q {_n(mid)} {_n(shelf)} {_n(mid + bend)} {_n(shelf)} '
         f'H {_n(x1 - bend)} Q {_n(x1)} {_n(shelf)} {_n(x1)} {_n(y)}')
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="1.2" stroke-linejoin="round"/>'


def _tape_label_layout(
    value: Any, metrics: Mapping[str, list[float]], fs: float = 13,
) -> tuple[float, float, list]:
    if value is None:
        return 0, 0, []
    line_gap, run_gap = 3, 3
    lines = []
    y = widest = 0.0
    for runs in _tape_lines(value):
        boxes = [_measured_label(run, fs, metrics) for run in runs]
        advances = [box[0] + run_gap for box in boxes]
        span = sum(advances) - run_gap
        y += max(box[1] for box in boxes)
        lines.append((span, y, runs, advances))
        y += max(box[2] for box in boxes) + line_gap
        widest = max(widest, span)
    return widest, y - line_gap, lines


def _tape_text_block(
    cx: float, top: float, block: tuple[float, float, list], fs: float = 13, *,
    left: bool = False, weight: str = "400", muted: bool = False, center_runs: bool = False,
) -> list[str]:
    """center_runs — 한 덩이짜리 줄은 어림 폭 대신 가운데 기준으로 놓는다(한글 줄이 왼쪽으로 치우치지 않게)."""
    parts = []
    for span, y, runs, advances in block[2]:
        if center_runs and not left and len(runs) == 1:
            parts.append(_text(cx, top + y, runs[0], size=fs, anchor="middle",
                               weight=weight, baseline="alphabetic", muted=muted))
            continue
        x = cx if left else cx - span / 2
        for run, advance in zip(runs, advances):
            parts.append(_text(x, top + y, run, size=fs, anchor="start",
                               weight=weight, baseline="alphabetic", muted=muted))
            x += advance
    return parts


def _tape_rows(spec: Mapping[str, Any]) -> str:
    """Several tape bars with the same left edge and scale (rows 1–5).

    rows: [{label?, endLabel?, cells:[{length, label?, shade?, dashed?, gap?, above?, below?}], shades?:[{from,to,shade}]}].
    Cells are contiguous unless a cell has gap (drawing units 2–40 before it) — whole bars and a
    divided bar can stand apart on one line with one scale (up to 60 cells). label sits inside the
    cell; above/below sit outside it. endLabel sits right of the row. shades overlays a range
    measured from the row's left edge (gaps are not lengths).
    braces: [{row, side:"above"|"below", from, to, label?, level?}] in the same length units — several per
    side if they do not overlap; label may be left out. level 0–2 (default 0, next to the bar) stacks
    overlapping braces farther out: braces overlap only across different levels. notes: [{row, side, from, to, label}] put
    a label over a range (from = to for one point) without a brace.
    guides: [{at,fromRow,toRow}] mark a length in the gaps between rows. Rows are zero-based.
    width: 240–480 (default 480) — match the manuscript size.
    Labels are strings or arrays of lines. A line can be an array of text/math runs.
    shade is light, medium or dark. The server supplies label_metrics for typeset labels.
    """
    rows = spec["rows"]
    pad, width = 10, spec.get("width", 480)
    metrics = spec.get("label_metrics", {})

    def layout(value: Any) -> tuple[float, float, list]:
        return _tape_label_layout(value, metrics)

    sides = [layout(row.get("label")) for row in rows]
    ends = [layout(row.get("endLabel")) for row in rows]
    cell_blocks = [[layout(cell.get("label")) for cell in row["cells"]] for row in rows]
    brace_list = [(b, layout(b.get("label"))) for b in spec.get("braces", [])]
    braces = {(b["row"], b["side"]): (b, blk) for b, blk in brace_list}
    height = max(spec.get("cellHeight", 26),
                 10 + max(block[1] for block in sides + ends + [b for line in cell_blocks for b in line]))
    # 칸 `stack` — 칸 안에 가는 막대 n장을 쌓고 칸 둘레를 둥근 묶음으로(엔진 5차 (F)). 그 줄만 키를 키운다.
    # 막대 안에 글(`stackLabel`)이 있으면 그 그림의 막대를 모두 글 높이로(묶음끼리 막대 굵기가 같게).
    STACK_BAR = 13.0 if any("stackLabel" in c for row in rows for c in row["cells"]) else 7.0
    STACK_GAP, STACK_PAD = 3.0, 5.0
    hts = [12.0 if row.get("line") else max([height] + [cell["stack"] * STACK_BAR + (cell["stack"] - 1) * STACK_GAP + 2 * STACK_PAD
                            for cell in row["cells"] if "stack" in cell]) for row in rows]
    gutter = max(block[0] for block in sides)
    end_gutter = max(block[0] for block in ends)
    left = pad + (gutter + 8 if gutter else 0)
    right = pad + (end_gutter + 8 if end_gutter else 0)
    gaps = [[cell.get("gap", 0) for cell in row["cells"]] for row in rows]
    totals = [sum(cell["length"] for cell in row["cells"]) for row in rows]
    if any(any(g) for g in gaps) or end_gutter:
        scale = min((width - left - right - sum(g)) / t for g, t in zip(gaps, totals))
    else:
        scale = (width - left - pad) / max(totals)
    if scale <= 0:
        raise ValueError("띠 왼쪽 라벨이 지면을 넘습니다. 행 라벨을 여러 줄로 나누십시오")

    def xpos(r: int, at: float, end: bool = False) -> float:
        """길이 at 의 지면 x. 칸 앞 띄움은 그 칸이 at 에서 «시작»하면 at 뒤로 친다(end 면 앞)."""
        base = left + at * scale
        off, start = 0.0, 0.0
        for cell, g in zip(rows[r]["cells"], gaps[r]):
            if g and (start < at or (start == at and not end)):
                off += g
            start += cell["length"]
        return base + off if off else base

    # 띠 바깥 라벨(칸의 above/below · notes)과 중괄호의 자리 — 행 · 쪽마다 따로 잰다.
    outside: dict[tuple[int, str], list[tuple[float, float, tuple]]] = {}
    for r, row in enumerate(rows):
        x = left
        for cell, g in zip(row["cells"], gaps[r]):
            x += g
            span = cell["length"] * scale
            for side in ("above", "below"):
                if side in cell:
                    outside.setdefault((r, side), []).append((x, x + span, layout(cell[side])))
            x += span
    for note in spec.get("notes", []):
        r = note["row"]
        x0, x1 = xpos(r, note["from"]), xpos(r, note["to"], end=True)
        outside.setdefault((r, note["side"]), []).append((min(x0, x1), max(x0, x1), layout(note["label"])))

    def brace_spans(r: int, side: str) -> list[tuple[float, float]]:
        spans = []
        for b, blk in brace_list:
            if b["row"] == r and b["side"] == side:
                x0, x1 = xpos(r, b["from"]), xpos(r, b["to"], end=True)
                cx = (x0 + x1) / 2
                spans.append((min(x0, cx - blk[0] / 2), max(x1, cx + blk[0] / 2)))
        return spans

    def level_room(r: int, side: str, level: int) -> float:
        here = [blk for b, blk in brace_list if b["row"] == r and b["side"] == side and b.get("level", 0) == level]
        if not here:
            return 0
        return 19 + max(blk[1] for blk in here) if any(blk[2] for blk in here) else 16

    def brace_room(r: int, side: str) -> float:
        return sum(level_room(r, side, level) for level in range(3))

    # 바깥 라벨은 띠 바로 곁에 둔다. 같은 쪽 중괄호와 가로로 겹치는 것만 중괄호 너머로 민다.
    for key, items in outside.items():
        spans = brace_spans(*key)
        placed = []
        for x0, x1, block in items:
            cx = (x0 + x1) / 2
            lo, hi = cx - block[0] / 2 - 3, cx + block[0] / 2 + 3
            push = brace_room(*key) if any(lo < b and a < hi for a, b in spans) else 0.0
            placed.append((x0, x1, block, push))
        outside[key] = placed
    room = {}
    for r in range(len(rows)):
        for side in ("above", "below"):
            items = outside.get((r, side), [])
            room[r, side] = max([brace_room(r, side)] + [item[3] + 6 + item[2][1] for item in items])

    # 행 사이를 잇는 선(links)이 지나는 틈은 화살표가 읽히게 넓힌다.
    linked = {min(l["from"]["row"], l["to"]["row"]) + k for l in spec.get("links", [])
              for k in range(abs(l["from"]["row"] - l["to"]["row"]))}
    tops, y = [], pad
    for i in range(len(rows)):
        y += room[i, "above"]
        tops.append(y)
        y += hts[i]
        y += room[i, "below"]
        y += (34 if i in linked else 18) if i + 1 < len(rows) else pad

    parts = []
    cell_x: dict[int, list[tuple[float, float]]] = {}
    for guide in spec.get("guides", []):
        for r in range(guide["fromRow"], guide["toRow"]):
            x = xpos(r, guide["at"], end=True)
            parts.append(_seg((x, tops[r] + hts[r]), (x, tops[r + 1]), sw=0.9, dash="3 3"))

    for r, (row, top) in enumerate(zip(rows, tops)):
        height = hts[r]
        x = left
        if row.get("line"):
            x1 = xpos(r, totals[r], end=True)
            mid = top + height / 2
            parts.append(_seg((left, mid), (x1, mid), sw=1.4))
            # 칸 경계마다 눈금(칸이 하나면 양 끝만) — 초6 2-2-5 f1 의 0 ~ 9 눈금.
            at, ticks = 0.0, [left]
            for cell in row["cells"]:
                at += cell["length"]
                ticks.append(xpos(r, at, end=True))
            parts.extend(_seg((px, mid - 5), (px, mid + 5), sw=1.2) for px in ticks)
            continue
        borders = []
        labels = _tape_text_block(pad + gutter / 2, top + (height - sides[r][1]) / 2, sides[r])
        for i, (cell, block) in enumerate(zip(row["cells"], cell_blocks[r])):
            x += gaps[r][i]
            span = cell["length"] * scale
            if span < 1 or (block[0] and block[0] > span - 4):
                raise ValueError(f"rows[{r}].cells[{i}] 칸이 좁습니다. 값을 유지하고 라벨을 여러 줄로 나누거나 길이 범위를 확인하십시오")
            if "stack" in cell:
                n = cell["stack"]
                bw = span - 2 * STACK_PAD
                y0 = top + (height - (n * STACK_BAR + (n - 1) * STACK_GAP)) / 2
                for k in range(n):
                    borders.append(_rect(x + STACK_PAD, y0 + k * (STACK_BAR + STACK_GAP), bw, STACK_BAR, sw=0.9,
                                         fill=_LIGHT_SHADES[cell["shade"]] if "shade" in cell else PAPER))
                borders.append(_rect(x + 1, top, span - 2, height, rx=6, fill="none", sw=1.1))
                if "stackLabel" in cell:
                    labels.append(_text(x + span / 2, y0 + STACK_BAR / 2 + 0.5, str(cell["stackLabel"]), size=11,
                                        weight="400"))
                x += span
                continue
            if "shade" in cell:
                parts.append(_rect(x, top, span, height, fill=_LIGHT_SHADES[cell["shade"]], stroke="none", sw=0))
            if cell.get("hatch"):
                # 표 · 다각형과 같은 옅은 빗금 — 지면은 `--tb-figure-hatch` 로 바꾼다.
                d = _diagonal_hatch(x + 0.5, top + 0.5, span - 1, height - 1, 4.5)
                parts.append(f'<path d="{d}" fill="none" stroke="#999999" stroke-width="0.8" data-figure-tone="hatch"/>')
            cell_x.setdefault(r, []).append((x, x + span))
            if cell.get("outline", True):
                borders.append(_rect(x, top, span, height, fill="none", sw=1.2,
                                     dash="4 3" if cell.get("dashed") else None))
            if "divide" in cell:
                # 칸 안의 금만 점선 — 칸의 바깥선과 큰 칸 경계는 실선 그대로(조각선: 치수 점선과 구별).
                for k in range(1, cell["divide"]):
                    dx = x + span * k / cell["divide"]
                    borders.append(_dashed_polyline([(dx, top), (dx, top + height)], "3 2.4", sw=0.9))
            if "dots" in cell:
                n, pitch = cell["dots"], 12.0
                lines = math.ceil(n / 5)
                if min(n, 5) * pitch > span or lines * pitch > height:
                    raise ValueError(f"rows[{r}].cells[{i}] 칸이 동그라미 {n}개에 좁습니다. length 나 cellHeight 를 늘리십시오")
                y0 = top + height / 2 - (lines - 1) * pitch / 2
                for k in range(n):
                    row_n = min(5, n - (k // 5) * 5)
                    cx = x + span / 2 + ((k % 5) - (row_n - 1) / 2) * pitch
                    labels.append(f'<circle cx="{_n(cx)}" cy="{_n(y0 + (k // 5) * pitch)}" r="4" '
                                  f'fill="{PAPER}" stroke="{INK}" stroke-width="1.1"/>')
            labels.extend(_tape_text_block(x + span / 2, top + (height - block[1]) / 2, block))
            x += span
        if ends[r][2]:
            labels.extend(_tape_text_block(x + 8, top + (height - ends[r][1]) / 2, ends[r], left=True))
        for shade in row.get("shades", []):
            x0, x1 = xpos(r, shade["from"]), xpos(r, shade["to"], end=True)
            if x1 - x0 < 1:
                raise ValueError(f"rows[{r}].shades 범위가 너무 좁습니다. from·to 를 확인하십시오")
            parts.append(_rect(x0, top, x1 - x0, height, fill=_LIGHT_SHADES[shade["shade"]], stroke="none", sw=0))
        for at in row.get("bold", []):
            bx = xpos(r, at, end=True)
            borders.append(_seg((bx, top), (bx, top + height), sw=2.6))
        parts.extend(borders)
        parts.extend(labels)

    for link in spec.get("links", []):
        pts = []
        for key in ("from", "to"):
            end = link[key]
            x0, x1 = cell_x[end["row"]][end["cell"]]
            pts.append(({"start": x0, "mid": (x0 + x1) / 2, "end": x1}[end.get("edge", "mid")], end["row"]))
        (xa, ra), (xb, rb) = pts
        ya = tops[ra] + hts[ra] if ra < rb else tops[ra]
        yb = tops[rb] if ra < rb else tops[rb] + hts[rb]
        ya, yb = ya + (2 if ra < rb else -2), yb - (2 if ra < rb else -2)
        if link.get("arrow"):
            dx, dy = xb - xa, yb - ya
            ln = math.hypot(dx, dy)
            ux, uy = dx / ln, dy / ln
            tip_x, tip_y = xb, yb
            xb, yb = xb - ux * 7, yb - uy * 7
            parts.append(f'<polygon points="{_n(tip_x)},{_n(tip_y)} {_n(xb - uy * 3.6)},{_n(yb + ux * 3.6)} '
                         f'{_n(xb + uy * 3.6)},{_n(yb - ux * 3.6)}" fill="{INK}"/>')
        if link.get("solid"):
            parts.append(_seg((xa, ya), (xb, yb), sw=1.2))
        else:
            parts.append(_dashed_polyline([(xa, ya), (xb, yb)], "3.5 2.5", sw=1.0))

    for (r, side), items in outside.items():
        sign = -1 if side == "above" else 1
        edge = tops[r] if side == "above" else tops[r] + hts[r]
        for x0, x1, block, push in items:
            # 칸보다 넓은 라벨(«1/7 kg» 이 7등분 칸 위)은 칸 가운데에 두되 지면 밖으로는 안 나간다.
            cx = min(max((x0 + x1) / 2, pad + block[0] / 2), width - pad - block[0] / 2)
            label_top = edge - push - 4 - block[1] if side == "above" else edge + push + 4
            parts.extend(_tape_text_block(cx, label_top, block))

    for brace, block in brace_list:
        r, side = brace["row"], brace["side"]
        x0, x1 = xpos(r, brace["from"]), xpos(r, brace["to"], end=True)
        cx = (x0 + x1) / 2
        if x1 - x0 < 3 or not pad <= cx - block[0] / 2 <= cx + block[0] / 2 <= width - pad:
            raise ValueError(f"braces 의 {r}행 {side} 라벨이나 범위가 지면을 넘습니다. 라벨의 줄 수와 범위를 확인하십시오")
        sign = -1 if side == "above" else 1
        edge = tops[r] if side == "above" else tops[r] + hts[r]
        edge += sign * sum(level_room(r, side, k) for k in range(brace.get("level", 0)))
        parts.append(_tape_brace(x0, x1, edge + sign * 3, sign))
        if block[2]:
            label_top = edge - 18 - block[1] if side == "above" else edge + 18
            parts.extend(_tape_text_block(cx, label_top, block))
    return _svg_raw(width, y, "".join(parts))


def _validate_segment_line(spec: Mapping[str, Any]) -> None:
    _validate_label_metrics(spec)
    for key in ("startLabel", "endLabel", "braceLabel"):
        if key in spec:
            _validate_tape_label(spec[key], key)
    for i, segment in enumerate(_tape_list(spec["segments"], "segments", 1, 10)):
        path = f"segments[{i}]"
        _tape_object(segment, path, {"length"}, {"above", "below"})
        if not _vessel_in_range(segment["length"], 0.000001, 1_000_000):
            raise ValueError(f"{path}.length 는 0.000001~1000000 사이의 길이여야 합니다")
        for side in ("above", "below"):
            if side in segment:
                _validate_tape_label(segment[side], f"{path}.{side}")


def _segment_line(spec: Mapping[str, Any]) -> str:
    """One horizontal segment with vertical ticks at its endpoints and divisions.

    segments: 1–10 {length, above?, below?} objects in left-to-right order. The positive
    lengths set relative widths and are never printed. Optional startLabel and endLabel sit
    outside the endpoints. Optional braceLabel draws a brace below the entire segment.
    Labels use tapeRows strings or arrays of lines, with each line either a string or a
    list of text/math runs. The server supplies label_metrics.
    """
    width, pad, label_gap, tick = 480, 10, 8, 5
    metrics = spec.get("label_metrics", {})
    segments = spec["segments"]
    start, end, brace = [_tape_label_layout(spec.get(key), metrics)
                         for key in ("startLabel", "endLabel", "braceLabel")]
    above = [_tape_label_layout(segment.get("above"), metrics) for segment in segments]
    below = [_tape_label_layout(segment.get("below"), metrics) for segment in segments]

    left = pad + (start[0] + label_gap if start[2] else 0)
    right = width - pad - (end[0] + label_gap if end[2] else 0)
    if right <= left:
        raise ValueError("startLabel·endLabel 이 선분 자리를 넘습니다. 끝점 라벨을 여러 줄로 나누십시오")
    scale = (right - left) / sum(segment["length"] for segment in segments)
    y = pad + max(tick, start[1] / 2, end[1] / 2, max(block[1] for block in above) + label_gap)
    bottom = y + max(tick, start[1] / 2, end[1] / 2, label_gap + max(block[1] for block in below))

    parts = [_seg((left, y), (right, y))]
    x = left
    for i, (segment, top_label, bottom_label) in enumerate(zip(segments, above, below)):
        span = segment["length"] * scale
        if span < 3 or max(top_label[0], bottom_label[0]) > span - 4:
            raise ValueError(f"segments[{i}] 구간이나 라벨이 지면에 맞지 않습니다. 길이 비율과 라벨의 줄 수를 확인하십시오")
        parts.append(_seg((x, y - tick), (x, y + tick)))
        cx = x + span / 2
        parts.extend(_tape_text_block(cx, y - label_gap - top_label[1], top_label))
        parts.extend(_tape_text_block(cx, y + label_gap, bottom_label))
        x += span
    parts.append(_seg((right, y - tick), (right, y + tick)))
    parts.extend(_tape_text_block(pad + start[0] / 2, y - start[1] / 2, start))
    parts.extend(_tape_text_block(width - pad - end[0] / 2, y - end[1] / 2, end))
    if brace[2]:
        cx = (left + right) / 2
        if brace[0] > 2 * min(cx - pad, width - pad - cx):
            raise ValueError("braceLabel 이 지면을 넘습니다. 라벨을 여러 줄로 나누십시오")
        parts.append(_tape_brace(left, right, bottom + 4, 1))
        parts.extend(_tape_text_block(cx, bottom + 19, brace))
        bottom += 19 + brace[1]
    return _svg_raw(width, bottom + pad, "".join(parts))


_RENDER = {
    "numberCards": _number_cards,
    "circleParts": _circle_parts,
    "tiling": _tiling,
    "lineRelation": _line_relation,
    "markedShape": _marked_shape,
    "placeValue": _place_value,
    "base10": _base10,
    "opBox": _op_box,
    "sumBox": _sum_box,
    "opTree": _op_tree,
    "boxChain": _box_chain,
    "columnOp": _column_op,
    "longDivision": _long_division,
    "numberLine": _number_line,
    "clocks": _clocks,
    "table": _table,
    "tableStack": _table_stack,
    "vesselRow": _vessel_row,
    "ballBag": _ball_bag,
    "graphRow": _graph_row,
    "tieredCylinderGraph": _tiered_cylinder_graph,
    "balance": _balance,
    "tape": _tape,
    "tapeRows": _tape_rows,
    "segmentLine": _segment_line,
    "dotGrid": _dot_grid,
    "boxedList": _boxed_list,
    "pills": _pills,
    "geoLine": _geo_line,
    "anglePick": _angle_pick,
    "timeAdd": _time_add,
    "pointGrid": _point_grid,
    "divideTriangle": _divide_triangle,
    "fracPie": _frac_pie,
    "triRow": _tri_row,
    "trapFour": _trap_four,
    "namedShapes": _named_shapes,
}

# 후반 학년 kind. 이 파일 아래에서 import 해야 _svg 등이 이미 있다.
from elem_advanced import ADV_FIELDS, ADV_OPTIONAL, ADV_RENDER  # noqa: E402

KIND_FIELDS.update(ADV_FIELDS)
OPTIONAL.update(ADV_OPTIONAL)
_RENDER.update(ADV_RENDER)

# 실물 에셋 합성 kind (assetScene) — 규격·검증은 figure_assets.py 한 곳에.
from figure_assets import ASSET_FIELDS, ASSET_OPTIONAL, ASSET_RENDER  # noqa: E402

KIND_FIELDS.update(ASSET_FIELDS)
OPTIONAL.update(ASSET_OPTIONAL)
_RENDER.update(ASSET_RENDER)

# 영어 시험 도표 — 묶음 막대 · 여러 계열 꺾은선 (2026-12-08, 원장님 «필요한건 당겨써야지»).
# 새 엔진이 아니라 elem-1 kind 둘이다. 규격·검증은 elem_charts.py 한 곳에.
from elem_charts import CHART_FIELDS, CHART_OPTIONAL, CHART_RENDER  # noqa: E402

KIND_FIELDS.update(CHART_FIELDS)
OPTIONAL.update(CHART_OPTIONAL)
_RENDER.update(CHART_RENDER)
