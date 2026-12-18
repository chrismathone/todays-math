# -*- coding: utf-8 -*-
"""실물 에셋 + 엔진 합성 — `assetScene` kind (elem-1 확장).

RPM 지면의 실물 맥락 그림(기차·터널·가로등·수조 …)은 순수 작도 엔진으로 못
그린다(mid1-stat-figure-feasibility.md ❌ 부류의 이웃). 대신 **에셋(자작 SVG
조각) 을 좌표에 배치하고 그 위에 치수 화살표·선분·라벨을 엔진이 얹는다** —
원본 지면의 「기차/터널 그림 + ↔ 터널의 길이」 구조가 정확히 이 모양이다
(RPM 1-1 p118 유형 UP 22 개념 상자, 실측 2026-08-23).

## 에셋 규격 (scripts/figure/assets/*.svg + manifest.json)

- 루트: `<svg viewBox="0 0 W H">` 하나. `width/height` 속성 금지(배치가 scale 로 정한다).
- 내용: 순수 도형 태그만 — script/style/외부 참조(href·url())/id/텍스트 금지.
  글자가 필요한 자리는 에셋이 아니라 **장면의 label** 로 얹는다(지면 글꼴과 한 벌).
- 선화: stroke 는 잉크색 계열(#222~#555), fill 은 옅은 채움. 지면 인쇄에서 뭉개지지
  않아야 한다(가는 회색 금지 — §4-11 점격자 교훈의 반대 방향).
- PNG 에셋(리드 2026-12-09 — 손 · 얼굴처럼 선화로 어색한 것은 Codex PNG, 배경 투명): manifest 의 file 이
  .png 면 PNG 머리 · 96 KB 이하 · 화소 비율 = viewBox 비율(1%)을 확인하고, 장면 <defs> 에 base64 <image> 한 번 ·
  놓을 때마다 <use href="#asset-…">. 정제기(core/figure_quality.py)의 좁은 예외가 이 꼴만 받는다.
  칠판에서도 그대로 둔다(뒤집으면 얼굴 · 살색이 검게 — 리드 12-09). 옅은 칠이 칠판 위에서 또렷하다.
- manifest.json: {"assets": [{"slug","label","file","viewBox":[w,h],"tags":[...]}]}
  슬러그는 kebab-case 영문. **로더가 manifest 에 없는 파일·규격 위반을 던진다.**

## 스펙

    {"version":"elem-1","kind":"assetScene",
     "items":[{"asset":"train-side","x":40,"y":30,"w":120}],
     "dims":[{"x1":10,"y1":80,"x2":90,"y2":80,"label":"400 m"}],
     "segments":[[10,20,90,20,"dash"]],
     "labels":[{"x":50,"y":10,"text":"터널"}],
     "canvas":[240,120]}

선택 키 ruler(리드 2026-12-09) — {"x","y","unit","max","min"?,"cm"?}: 물건을 대는 눈금 자. 0(min) 눈금 x · 윗변 y ·
1 cm = unit. 장면의 선 · 글로 펴므로 글꼴 · 잉크가 다른 덧그림과 같다. 라벨의 $ 는 라벨 전체를 감쌀 때만 된다.

검증 실패는 전부 **던진다** — 조용한 폴백 금지(브리프 계약).
"""
from __future__ import annotations

import json
import os
import re
from typing import Any, Mapping

ASSET_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
# manifest 는 여러 조각(manifest*.json)을 병합한다 — 병렬 세션이 서로 다른 조각을
# 소유해 같은 파일을 만지지 않게. slug 가 조각끼리 겹치면 던진다.

INK = "#333"
# 덧그림(상자 · 선 · 원 · 글 · 치수) 잉크 — 지면이 currentColor 로 바꾸는 #111111. #333 은 칠판에서 검게 남았다(e3 2-4-1, 2026-12-09).
MARK = "#111111"

# 에셋 내용에서 허용하는 태그만 — 이 밖이 나오면 로더가 던진다.
_ALLOWED_TAGS = frozenset(
    {"g", "rect", "circle", "ellipse", "line", "polygon", "polyline", "path"}
)
_FORBIDDEN_RE = re.compile(
    r"<\s*(script|style|image|foreignObject|use|text)\b|href\s*=|url\s*\(|\bid\s*=",
    re.IGNORECASE,
)

_manifest_cache: dict[str, dict[str, Any]] | None = None
_body_cache: dict[str, tuple[float, float, str]] = {}


def _load_manifest() -> dict[str, dict[str, Any]]:
    global _manifest_cache
    if _manifest_cache is not None:
        return _manifest_cache
    import glob
    files = sorted(glob.glob(os.path.join(ASSET_DIR, "manifest*.json")))
    if not files:
        raise ValueError("에셋 manifest 가 없습니다: scripts/figure/assets/manifest*.json")
    rows: list[dict[str, Any]] = []
    for fp in files:
        with open(fp, encoding="utf-8") as f:
            rows.extend(json.load(f).get("assets", []))
    out: dict[str, dict[str, Any]] = {}
    for row in rows:
        slug = row.get("slug")
        if not isinstance(slug, str) or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
            raise ValueError(f"에셋 slug 가 kebab-case 가 아닙니다: {slug!r}")
        if slug in out:
            raise ValueError(f"에셋 slug 가 겹칩니다: {slug}")
        vb = row.get("viewBox")
        if (
            not isinstance(vb, list)
            or len(vb) != 2
            or not all(isinstance(v, (int, float)) and v > 0 for v in vb)
        ):
            raise ValueError(f"에셋 {slug} 의 viewBox 는 [w,h] 양수여야 합니다")
        out[slug] = row
    _manifest_cache = out
    return out


def _asset_body(slug: str) -> tuple[float, float, str]:
    """에셋 SVG 파일 → (vb_w, vb_h, 내부 마크업). 규격 위반은 던진다."""
    if slug in _body_cache:
        return _body_cache[slug]
    row = _load_manifest().get(slug)
    if row is None:
        raise ValueError(f"manifest 에 없는 에셋입니다: {slug}")
    path = os.path.join(ASSET_DIR, row["file"])
    if not os.path.exists(path):
        raise ValueError(f"에셋 파일이 없습니다: {row['file']}")
    if row["file"].endswith(".png"):
        _body_cache[slug] = _png_body(slug, path, row["viewBox"])
        return _body_cache[slug]
    with open(path, encoding="utf-8") as f:
        svg = f.read()
    if _FORBIDDEN_RE.search(svg):
        raise ValueError(f"에셋 {slug} 에 금지 태그/속성이 있습니다 (script·image·use·text·id·href·url)")
    m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
    if not m:
        raise ValueError(f"에셋 {slug} 루트에 viewBox=\"0 0 W H\" 가 없습니다")
    vb_w, vb_h = float(m.group(1)), float(m.group(2))
    mv = row["viewBox"]
    if abs(vb_w - mv[0]) > 0.01 or abs(vb_h - mv[1]) > 0.01:
        raise ValueError(f"에셋 {slug} 의 viewBox 가 manifest 와 다릅니다: 파일 {vb_w}x{vb_h} vs manifest {mv}")
    inner = re.sub(r"^.*?<svg[^>]*>", "", svg, count=1, flags=re.DOTALL)
    inner = re.sub(r"</svg>\s*$", "", inner)
    for tag in re.findall(r"<\s*([a-zA-Z][a-zA-Z0-9]*)", inner):
        if tag not in _ALLOWED_TAGS:
            raise ValueError(f"에셋 {slug} 에 허용 밖 태그: <{tag}>")
    _body_cache[slug] = (vb_w, vb_h, inner)
    return _body_cache[slug]


# PNG 에셋(리드 2026-12-09 — 손 · 얼굴처럼 선화로 어색한 것은 Codex PNG, 배경 투명).
# 장면 SVG 안에 data: 그림으로 한 번만 싣고(<defs>) 놓을 때마다 <use> 로 부른다 — 지면 SVG 상한 1 MiB.
PNG_MAX_BYTES = 96 * 1024  # 장면 SVG 상한 512 KB(정제기) — PNG 셋까지 싣는다


def _png_body(slug: str, path: str, view_box: list) -> tuple[float, float, str]:
    import base64
    import struct

    with open(path, "rb") as f:
        data = f.read()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise ValueError(f"에셋 {slug} 는 PNG 가 아닙니다")
    if len(data) > PNG_MAX_BYTES:
        raise ValueError(f"에셋 {slug} PNG 가 {len(data) // 1024} KB 입니다 — {PNG_MAX_BYTES // 1024} KB 이하로")
    pw, ph = struct.unpack(">II", data[16:24])
    vb_w, vb_h = float(view_box[0]), float(view_box[1])
    if abs(pw / ph - vb_w / vb_h) > 0.01 * (vb_w / vb_h):
        raise ValueError(f"에셋 {slug} PNG 비율 {pw}x{ph} 이 manifest viewBox {view_box} 와 다릅니다")
    ref = f"asset-{slug}"
    image = (f'<image width="{_n(vb_w)}" height="{_n(vb_h)}" id="{ref}" preserveAspectRatio="none" '
             f'href="data:image/png;base64,{base64.b64encode(data).decode()}"/>')
    return (vb_w, vb_h, f"\0png:{ref}\0{image}")


def list_assets() -> list[dict[str, Any]]:
    return list(_load_manifest().values())


def _n(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return s if s else "0"


def _num(v: Any, what: str) -> float:
    if not isinstance(v, (int, float)):
        raise ValueError(f"{what} 는 수여야 합니다")
    return float(v)


def _dim_arrow(x1: float, y1: float, x2: float, y2: float, label: str, size: float) -> str:
    """원본 지면의 «↔ 길이» 치수 — 양끝 화살촉 + 가운데 라벨."""
    import math

    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    if L < 8:
        raise ValueError("치수 화살표가 너무 짧습니다 (8 미만)")
    ux, uy = dx / L, dy / L
    px, py = -uy, ux
    a = 4.5
    parts = [
        f'<line x1="{_n(x1)}" y1="{_n(y1)}" x2="{_n(x2)}" y2="{_n(y2)}" stroke="{MARK}" stroke-width="1.1"/>'
    ]
    for (bx, by), s in (((x1, y1), 1), ((x2, y2), -1)):
        tipx, tipy = bx, by
        b1x = bx + s * ux * a + px * a * 0.6
        b1y = by + s * uy * a + py * a * 0.6
        b2x = bx + s * ux * a - px * a * 0.6
        b2y = by + s * uy * a - py * a * 0.6
        parts.append(
            f'<polygon points="{_n(tipx)},{_n(tipy)} {_n(b1x)},{_n(b1y)} {_n(b2x)},{_n(b2y)}" fill="{MARK}"/>'
        )
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    if label:
        parts.append(
            f'<text x="{_n(mx)}" y="{_n(my - 4)}" font-size="{_n(size)}" text-anchor="middle" fill="{MARK}">{label}</text>'
        )
    return "".join(parts)


_WHOLE_MATH_RE = re.compile(r"\$[^$]+\$")
_RULER_KEYS = frozenset({"x", "y", "unit", "max", "min", "cm"})
RULER_H = 30  # 자 몸 높이


def _ruler_parts(ruler: Any, cw: float) -> tuple[list, list]:
    """선택 키 ruler → 장면의 선 · 글(리드 2026-12-09 — 크레파스 · 열쇠 · 못 · 컴퍼스가 같은 자를 쓴다).

    {x, y, unit, max, min?=0, cm?=true}: 윗변 y · min 눈금 x · 1 cm = unit. 큰 눈금 min..max, 사이 작은 눈금
    10칸(5 mm 는 조금 길게) · 숫자는 큰 눈금 아래 · «cm» 은 자 오른쪽 끝. 장면의 선 · 글로 펴서
    글꼴 · 잉크가 다른 덧그림과 같다."""
    if not isinstance(ruler, Mapping) or set(ruler) - _RULER_KEYS or not {"x", "y", "unit", "max"} <= set(ruler):
        raise ValueError("ruler 는 {x, y, unit, max, min?, cm?} 입니다")
    x0, y0 = _num(ruler["x"], "ruler.x"), _num(ruler["y"], "ruler.y")
    u = _num(ruler["unit"], "ruler.unit")
    lo, hi = ruler.get("min", 0), ruler["max"]
    if not (isinstance(lo, int) and isinstance(hi, int) and 0 <= lo < hi <= 30):
        raise ValueError("ruler.min · max 는 0 ≤ min < max ≤ 30 인 정수입니다")
    if not 8 <= u <= 80:
        raise ValueError("ruler.unit(1 cm 의 폭)은 8~80 입니다")
    left, right = x0 - 6, x0 + (hi - lo) * u + (30 if ruler.get("cm", True) else 12)
    if left < 0 or right > cw:
        raise ValueError(f"ruler 가 canvas 밖으로 나갑니다({_n(left)}~{_n(right)} / {_n(cw)})")
    segs: list = [[left, y0, right, y0], [left, y0 + RULER_H, right, y0 + RULER_H],
                  [left, y0, left, y0 + RULER_H], [right, y0, right, y0 + RULER_H]]
    labs: list = []
    for c in range(hi - lo + 1):
        for m in range(10 if c < hi - lo else 1):
            x = round(x0 + c * u + m * u / 10, 3)
            segs.append([x, y0, x, y0 + (11 if m == 0 else 7 if m == 5 else 4)])
        labs.append({"x": x0 + c * u, "y": y0 + 24, "text": str(lo + c), "size": 10})
    if ruler.get("cm", True):
        labs.append({"x": right - 2, "y": y0 + 24, "text": "cm", "size": 9, "anchor": "end"})
    return segs, labs


_INSET_KEYS = frozenset({"x", "y", "w", "spec"})
_SVG_RE = re.compile(r'<svg viewBox="0 0 ([\d.]+) ([\d.]+)" xmlns="http://www.w3.org/2000/svg">(.*)</svg>', re.S)


def _inset_part(inset: Any, cw: float, ch: float) -> str:
    """선택 키 inset {x, y, w, spec} — elem-1 그림 하나를 장면 안 자리(x..x+w)에 가운데로 넣는다(리드 2026-12-09).

    배율 1 고정: 넣은 그림의 글자 크기가 따로 그린 그림과 같다. 자리가 모자라면 줄이지 않고 던진다.
    좌표는 엔진의 `_shift_body` 로 직접 옮긴다(정제기가 transform 을 막는 그림이 있다). 장면 안에 장면은 안 된다."""
    from elementary import _shift_body, render_elementary  # 순환 import 를 피해 여기서

    if not isinstance(inset, Mapping) or set(inset) != _INSET_KEYS:
        raise ValueError("inset 은 {x, y, w, spec} 입니다")
    sub = inset["spec"]
    if not isinstance(sub, Mapping) or sub.get("kind") == "assetScene":
        raise ValueError("inset.spec 은 assetScene 이 아닌 elem-1 그림입니다")
    x, y, w = _num(inset["x"], "inset.x"), _num(inset["y"], "inset.y"), _num(inset["w"], "inset.w")
    m = _SVG_RE.fullmatch(render_elementary(sub))
    if not m:
        raise ValueError("inset.spec 의 그림을 읽지 못했습니다")
    iw, ih, body = float(m.group(1)), float(m.group(2)), m.group(3)
    if iw > w + 1e-6:
        raise ValueError(f"inset 자리 폭 {_n(w)} 이 그림 폭 {_n(iw)} 보다 좁습니다(줄이지 않는다 — 자리를 넓힐 것)")
    if x < 0 or y < 0 or x + w > cw + 1e-6 or y + ih > ch + 1e-6:
        raise ValueError(f"inset 이 canvas 밖으로 나갑니다({_n(x)},{_n(y)} {_n(w)}x{_n(ih)} / {_n(cw)}x{_n(ch)})")
    return _shift_body(body, x + (w - iw) / 2, y)


def render_asset_scene(spec: Mapping[str, Any]) -> str:
    items = spec.get("items")
    # 그릴 것(inset · boxes · segments · circles · dims · ruler)이 있으면 items 는 비어도 된다 —
    # 엔진 그림 여럿을 한 장면에 · 직사각형 분할만(2026-12-09). 라벨만 있는 장면은 안 된다.
    drawn = any(spec.get(k) for k in ("inset", "boxes", "segments", "circles", "dims", "ruler"))
    if not isinstance(items, list) or (not items and not drawn):
        raise ValueError("items 는 비어 있지 않은 배열이어야 합니다(inset · boxes · segments 같은 그릴 것이 있을 때만 [] 가능)")
    canvas = spec.get("canvas", [240, 140])
    if not isinstance(canvas, list) or len(canvas) != 2:
        raise ValueError("canvas 는 [w,h] 여야 합니다")
    cw, ch = _num(canvas[0], "canvas[0]"), _num(canvas[1], "canvas[1]")
    if not (40 <= cw <= 480 and 30 <= ch <= 360):
        raise ValueError("canvas 는 40~480 x 30~360 안이어야 합니다")
    if "ruler" in spec:  # 자는 선 · 글로 편다 — 자 몸은 에셋 아래(덧그림 선이 먼저 깔린다)
        rs, rl = _ruler_parts(spec["ruler"], cw)
        spec = {**spec, "segments": rs + list(spec.get("segments") or []), "labels": list(spec.get("labels") or []) + rl}

    parts: list[str] = []
    defs: dict[str, str] = {}
    # inset — 넣은 elem-1 그림은 에셋 **아래**(접시저울 위 호박처럼 에셋이 그 위에 얹힌다).
    if "inset" in spec:
        insets = spec["inset"]
        if isinstance(insets, list):  # 1~3개 배열(수 모형 줄 + «바꾸기» 칸 둘 — 2026-12-09)
            if not 1 <= len(insets) <= 3:
                raise ValueError("inset 배열은 1~3개입니다")
        else:
            insets = [insets]
        parts.extend(_inset_part(one, cw, ch) for one in insets)
    # 엔진 5차(2026-12-09, 초3 2-3 · 2-4) — 묶음 상자는 에셋 **아래**에 깐다(바탕 채움이 에셋을 덮지 않게).
    for b, box in enumerate(spec.get("boxes") or []):
        if not isinstance(box, Mapping) or set(box) - {"x", "y", "w", "h", "rx", "dash", "fill"}:
            raise ValueError(f"boxes[{b}] 는 {{x, y, w, h, rx?, dash?, fill?}} 입니다")
        fill = box.get("fill", "none")
        if fill not in _BOX_FILLS:
            raise ValueError(f"boxes[{b}].fill 은 none · light · medium 입니다")
        w, h = _num(box.get("w"), "w"), _num(box.get("h"), "h")
        rx = _num(box.get("rx", 6), "rx")
        if w <= 0 or h <= 0 or not 0 <= rx <= min(w, h) / 2:
            raise ValueError(f"boxes[{b}] 의 w · h 는 양수, rx 는 0 ~ 짧은 변의 반입니다")
        dash = ' stroke-dasharray="4 3"' if box.get("dash", True) else ""
        parts.append(f'<rect x="{_n(_num(box.get("x"), "x"))}" y="{_n(_num(box.get("y"), "y"))}" '
                     f'width="{_n(w)}" height="{_n(h)}" rx="{_n(rx)}" fill="{_BOX_FILLS[fill]}" '
                     f'stroke="{MARK}" stroke-width="1.1"{dash}/>')
    for i, it in enumerate(items):
        if not isinstance(it, Mapping):
            raise ValueError(f"items[{i}] 는 객체여야 합니다")
        vb_w, vb_h, body = _asset_body(str(it.get("asset")))
        x = _num(it.get("x"), f"items[{i}].x")
        y = _num(it.get("y"), f"items[{i}].y")
        w = _num(it.get("w"), f"items[{i}].w")
        if w <= 0:
            raise ValueError(f"items[{i}].w 는 양수여야 합니다")
        s = w / vb_w
        flip = bool(it.get("flip"))
        tf = f"translate({_n(x)},{_n(y)}) scale({_n(s)})"
        if flip:
            tf += f" translate({_n(vb_w)},0) scale(-1,1)"
        op = ""
        if "opacity" in it:
            o = _num(it["opacity"], f"items[{i}].opacity")
            if not 0.15 <= o <= 1:
                raise ValueError(f"items[{i}].opacity 는 0.15~1 입니다(흐리게 깔기)")
            op = f' opacity="{_n(o)}"'
        if body.startswith("\0png:"):
            ref, image = body[5:].split("\0", 1)
            defs.setdefault(ref, image)
            body = f'<use href="#{ref}"/>'
        parts.append(f'<g transform="{tf}"{op}>{body}</g>')

    for j, seg in enumerate(spec.get("segments") or []):
        if not isinstance(seg, list) or len(seg) not in (4, 5):
            raise ValueError(f"segments[{j}] 는 [x1,y1,x2,y2(,\"dash\")] 여야 합니다")
        if len(seg) == 5 and seg[4] not in ("dash", "bold"):
            raise ValueError(f"segments[{j}] 의 다섯째는 \"dash\" 또는 \"bold\" 입니다")
        dash = ' stroke-dasharray="5 4"' if len(seg) == 5 and seg[4] == "dash" else ""
        sw = "2.4" if len(seg) == 5 and seg[4] == "bold" else "1.1"
        parts.append(
            f'<line x1="{_n(_num(seg[0], "x1"))}" y1="{_n(_num(seg[1], "y1"))}" '
            f'x2="{_n(_num(seg[2], "x2"))}" y2="{_n(_num(seg[3], "y2"))}" '
            f'stroke="{MARK}" stroke-width="{sw}"{dash}/>'
        )
    # 원 · 타원(엔진 5차) — 에셋 위에 얹는다. center 면 중심 점.
    for c, cir in enumerate(spec.get("circles") or []):
        if not isinstance(cir, Mapping) or set(cir) - {"cx", "cy", "r", "rx", "ry", "dash", "center"}:
            raise ValueError(f"circles[{c}] 는 {{cx, cy, r 또는 rx·ry, dash?, center?}} 입니다")
        cx_, cy_ = _num(cir.get("cx"), "cx"), _num(cir.get("cy"), "cy")
        if "r" in cir:
            if "rx" in cir or "ry" in cir:
                raise ValueError(f"circles[{c}] 는 r(원) 또는 rx·ry(타원) 하나입니다")
            rx_ = ry_ = _num(cir["r"], "r")
        else:
            rx_, ry_ = _num(cir.get("rx"), "rx"), _num(cir.get("ry"), "ry")
        if rx_ <= 0 or ry_ <= 0:
            raise ValueError(f"circles[{c}] 의 반지름은 양수입니다")
        dash = ' stroke-dasharray="5 4"' if cir.get("dash") else ""
        parts.append(f'<ellipse cx="{_n(cx_)}" cy="{_n(cy_)}" rx="{_n(rx_)}" ry="{_n(ry_)}" fill="none" '
                     f'stroke="{MARK}" stroke-width="1.3"{dash}/>')
        if cir.get("center"):
            parts.append(f'<circle cx="{_n(cx_)}" cy="{_n(cy_)}" r="2.2" fill="{MARK}"/>')

    for k, d in enumerate(spec.get("dims") or []):
        if not isinstance(d, Mapping):
            raise ValueError(f"dims[{k}] 는 객체여야 합니다")
        size = _num(d.get("size", 11), f"dims[{k}].size")
        if not 9 <= size <= 18:
            raise ValueError(f"dims[{k}].size 는 9~18 입니다")
        parts.append(
            _dim_arrow(
                _num(d.get("x1"), "x1"),
                _num(d.get("y1"), "y1"),
                _num(d.get("x2"), "x2"),
                _num(d.get("y2"), "y2"),
                str(d.get("label", "")),
                size,
            )
        )

    base_fs = spec.get("fontSize", 11)
    for m, lab in enumerate(spec.get("labels") or []):
        if not isinstance(lab, Mapping) or "text" not in lab:
            raise ValueError(f"labels[{m}] 는 {{x,y,text}} 여야 합니다")
        # 지면 조판은 라벨 «전체»가 $…$ 일 때만 수식으로 읽는다 — 글 속에 섞인 $ 는 TeX 원문이 찍힌다(e3 1-5-3 f2).
        t_ = str(lab["text"])
        if "$" in t_ and not _WHOLE_MATH_RE.fullmatch(t_):
            raise ValueError(f"labels[{m}].text 의 $ 는 라벨 전체를 감쌀 때만 됩니다(«{t_}» — 글로 쓰거나 전체를 수식으로)")
        fs = _num(lab.get("size", base_fs), f"labels[{m}].size")
        if not 9 <= fs <= 18:
            raise ValueError(f"labels[{m}].size · fontSize 는 9~18 입니다(다른 elem-1 그림은 13)")
        anchor = lab.get("anchor", "middle")
        if anchor not in ("start", "middle", "end"):
            raise ValueError(f"labels[{m}].anchor 는 start · middle · end 입니다")
        # halo: 글 둘레에 종이색 테 — 지나가는 선(바퀴살)을 글자 자리에서 끊는다(반구 «ㅇ» 와 같은 방식).
        if not isinstance(lab.get("halo", False), bool):
            raise ValueError(f"labels[{m}].halo 는 true 또는 false 입니다")
        halo = ('paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" '
                if lab.get("halo") else "")
        text = (f'<text {halo}x="{_n(_num(lab.get("x"), "x"))}" y="{_n(_num(lab.get("y"), "y"))}" '
                f'font-size="{_n(fs)}" text-anchor="{anchor}" fill="{MARK}">{lab["text"]}</text>')
        if "rotate" in lab:
            # 선과 나란한 길이 글(엔진 5차 2026-12-09, 초3 2-3-2 — 굵은 반지름 옆 «25 cm»). 글 자리를 축으로 돈다.
            a = _num(lab["rotate"], f"labels[{m}].rotate")
            if not -90 <= a <= 90:
                raise ValueError(f"labels[{m}].rotate 는 -90~90 도입니다(글이 뒤집히지 않게)")
            text = (f'<g transform="rotate({_n(a)} {_n(_num(lab.get("x"), "x"))} {_n(_num(lab.get("y"), "y"))})">'
                    f'{text}</g>')
        parts.append(text)

    return (
        f'<svg viewBox="0 0 {_n(cw)} {_n(ch)}" xmlns="http://www.w3.org/2000/svg">'
        + (f'<defs>{"".join(defs.values())}</defs>' if defs else "")
        + f'<rect width="{_n(cw)}" height="{_n(ch)}" fill="#fff"/>' + "".join(parts) + "</svg>"
    )


_BOX_FILLS = {"none": "none", "light": "#f6f6f6", "medium": "#dddddd"}


ASSET_FIELDS: dict[str, frozenset[str]] = {
    "assetScene": frozenset({"items"}),
}
ASSET_OPTIONAL: dict[str, frozenset[str]] = {
    # 엔진 5차(2026-12-09): 묶음 상자 · 원/타원 · 라벨 글자 크기(수식 $…$ 는 add_mj_marks 가 조판에 싣는다).
    "assetScene": frozenset({"canvas", "dims", "segments", "labels", "boxes", "circles", "fontSize", "ruler", "inset"}),
}
ASSET_RENDER = {
    "assetScene": render_asset_scene,
}
