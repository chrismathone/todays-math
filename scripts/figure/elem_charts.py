# -*- coding: utf-8 -*-
"""영어 시험 도표 — 묶음 막대(`groupedBarChart`) · 여러 계열 꺾은선(`multiLineChart`). (2026-12-08)

원장님이 영어 시험지의 도표 문항으로 «문제 추출»을 시험해 보시고 물으셨다 —
«수학의 도형 엔진을 빌려오면 충분히 도표같은건 그려낼수 있을텐데 왜 그러지않았지?»
→ «어 그래 필요한건 당겨써야지. 따로 만들필요 전혀 없지».

그래서 **새 엔진이 아니라 elem-1 의 kind 둘**이다. 부르는 길(`render_spec.py` → `render_elementary`
→ `sanitize_svg`)도, 축 사다리(`_axis_top`)·눈금(`_tick_values`)·글자 자(`_label_w_max`)·폭 박기
(`_fixed_width_svg`)도 수학 그래프와 **같은 코드**를 부른다. 여기 있는 것은 수학 그래프에 없던
넷뿐이다 — ⑴ 한 항목에 계열 여럿 ⑵ 흑백에서 갈리는 채움(빈칸·회색·검정·빗금·점)과 표지
⑶ 범례 ⑷ 긴 영어 낱말의 줄바꿈.

⚠️ **수학 kind 를 건드리지 않는다.** 계열 하나 `barChart`·`lineChart` 는 바이트까지 그대로다.
   축 사다리에 `max_ticks` 를 «부르는 쪽이 고르는 상한»으로 넓혔을 뿐 기본값은 9 그대로다.

⚠️ **이 파일은 `elementary` 를 거쳐 들여온다**(맨 아래 등록). 먼저 import 하면 순환 import 로 죽는다.

## 지면 폭을 360 에 박는다

viewBox 폭 하나가 지면 등급을 가른다(09 §4-24 ㉠ · §4-25). 내용에 따라 떠다니면 같은 kind 인데
그림마다 글자 크기가 뒤집힌다. 영어 시험 도표는 항목 이름이 길고 계열이 여럿이라 240 으로는 값 표시가
막대 폭을 넘는다 — 그래서 넓은 등급 하나에 박는다(수학 지면 등급으로는 `wide`, 70mm).
넘치면 넓히지 않고 **던진다**(조용한 잘림보다 시끄러운 실패).

## 지어내지 않는다

못 읽은 값은 `null` 이다. 막대 자리에 «?» 를 남기고(꺾은선은 그 점에서 끊긴다) 숫자를 만들지 않는다
— «그럴듯한 숫자가 □ 보다 나쁘다»(20번 교훈 2026-08-19). 재작도 경로는 그 자리를 경고로도 알린다
(`chartGapWarnings`).
"""
from __future__ import annotations

import math
import re
from typing import Any, Mapping

from elementary import FIT_PAD, INK, PAPER, _label_w_max, _n, _rect, _text
from elem_advanced import (
    _axis_top,
    _fixed_width_svg,
    _int,
    _line,
    _num,
    _orient,
    _polyline,
    _stat_decimals,
    _stat_fmt,
    _tick_values,
)

# ── 치수 (그림 단위) ─────────────────────────────────────────────────────────
CHART_W = 360.0
# 0 을 포함한 값 축 눈금 줄 수 상한. 원본의 0~100 을 10 씩(11줄)을 옮겨야 한다 — 수학 그래프의
# 9 를 넓힌 것이 아니라 **이 kind 가 부를 때만** 넘긴다(`_axis_top(max_ticks=)`).
MAX_TICKS = 11
PLOT_H = 150.0
FONT = 12.0            # 눈금 숫자 · 항목 이름 · 범례 · 축 제목
FONT_STEPS = (12.0, 11.0, 10.0)   # 항목 이름이 안 들어가면 이 차례로 줄인다(모두 같은 크기)
# 세로 배치(묶음 막대 · 꺾은선)의 항목 이름 — 접어도 안 되면 조금 더 줄인다(값 표시의 마지막 단과 같은 9).
CAT_STEPS = (12.0, 11.0, 10.0, 9.0)
CAT_GAP = 4.0          # 이웃한 항목 이름 사이의 최소 틈(종전 «칸 폭 - 4» 의 4)
# 엔진이 거절할 때 재작도 모델에 되먹이는 말 — **방향을 바꾸라고 하지 않는다**(원장님 신고 2026-12-08:
# «세로막대그래프인데 가로막대그래프를 만들어버렷네?» — 종전 문구 «orient 를 horizontal 로 쓰십시오»를
# 고침 고리가 모델에 그대로 넘겼다). 이름은 인쇄된 그대로다(지시문: never translate, abbreviate).
KEEP_ORIENT = (
    "원본의 막대 방향을 그대로 따르십시오(이름이 길거나 값이 촘촘하다고 orient 를 바꾸지 않습니다). "
    "이름은 인쇄된 그대로 두고, 그래도 그릴 수 없으면 spec 을 null 로 해 원본 그림을 남기십시오"
)
TITLE_STEPS = (13.0, 12.0)
VALUE_STEPS = (11.0, 10.5, 10.0, 9.5, 9.0)
LINE_PITCH = 1.25      # 줄 간격 ÷ 글자 크기
HALF_H = 0.56          # `dominant-baseline="middle"` 글자의 반 높이 ÷ 글자 크기(`_text_bboxes` 와 같은 값)
MAX_LINES = 3
MAX_CATEGORIES = 10
MAX_SERIES = 4
TICK_GAP = 7.0         # 눈금 숫자와 축 사이(수학 그래프 `_plot_axes` 와 같다)
GROUP_FRAC = 0.8       # 한 항목 칸에서 막대 묶음이 차지하는 몫 — 나머지는 묶음 사이 틈(값 표시가 비켜 앉는 자리)
BAR_MAX_W = 32.0
BAR_MIN_H = 11.0       # 가로 막대의 최소 두께 — 범례 견본(9)보다 두껍게
BAR_SW = 1.0
GRID_DASH = "3 3"      # 수학 그래프 보조선과 같은 무늬 · 굵기
GRID_SW = 0.4
GRAY = "#b4b4b4"
HATCH_GAP = 3.6        # 빗금 사이(수직 거리)
HATCH_SW = 0.6
DOT_GAP = 4.2
DOT_R = 0.75
SWATCH_W, SWATCH_H = 14.0, 9.0
LEGEND_GAP = 4.0       # 견본과 이름 사이
LEGEND_PITCH = 14.0    # 범례 항목 사이
LINE_SW = 1.4
MARK_R = 3.0
MARK_HALF = 3.8        # 표지가 차지하는 반 칸 — 값 표시가 피하는 상자
CLEAR = 0.6            # 상자끼리 떨어져야 하는 최소 틈

FILLS = ("white", "gray", "black", "hatch", "dots")
DEFAULT_FILLS = ("white", "hatch", "black", "dots")
SINGLE_FILL = "gray"
MARKERS = (
    "circle", "circleOpen", "triangle", "triangleOpen",
    "square", "squareOpen", "diamond", "diamondOpen",
)
DEFAULT_MARKERS = ("circle", "circleOpen", "triangle", "squareOpen")
LINE_DASH: dict[str, str | None] = {"solid": None, "dashed": "5 3", "dotted": "1.5 2.5"}
DEFAULT_LINES = ("solid", "dashed", "dotted", "solid")   # 셋까지는 선만으로도 갈린다

_BAR_SERIES_KEYS = frozenset({"name", "values", "fill"})
_LINE_SERIES_KEYS = frozenset({"name", "values", "marker", "line"})

Box = tuple[float, float, float, float]


# ── 읽기 ────────────────────────────────────────────────────────────────────
_OPEN_QUOTE = re.compile(r"(^|[\s(\[{“])'")
_WORD_HYPHEN = re.compile(r"(?<=[A-Za-z0-9])-(?=[A-Za-z0-9])")


def _is_typeset(text: str) -> bool:
    """MathJax 가 조판하는 글인가 — 한글 · 한자가 한 글자라도 있으면 브라우저 글꼴이 그린다.

    `mathjaxLabel.ts` 의 `CJK_RE` 와 같은 범위다(한글 자모 · 가나 · 한자 · 한글 음절).
    """
    return not any(
        0x1100 <= o <= 0x11FF or 0x3040 <= o <= 0x30FF or 0x3130 <= o <= 0x318F
        or 0x3400 <= o <= 0x4DBF or 0x4E00 <= o <= 0x9FFF or 0xAC00 <= o <= 0xD7AF
        for o in map(ord, text)
    )


def _words(value: Any, name: str, max_len: int = 80) -> str:
    """사람이 읽는 글 한 줄. 빈칸은 하나로 모은다(줄바꿈은 엔진이 한다).

    영어 글월 부호를 **조판이 글로 읽는 글자**로 바꾼다(`mathjaxLabel.ts` 의 `PROSE_MARKS`):
      · ASCII 따옴표 `'` → `’`(낱말 앞이면 `‘`). ASCII 는 `data-mj` 에 못 실려(`mj_attr`) 그 라벨만
        조판 없이 다른 글꼴로 나간다.
      · 낱말 · 숫자 사이의 하이픈 `-` → `‐`(U+2010). 수식 모드의 `-` 는 앞뒤 여백을 얻은 빼기라
        «Ages 8 − 10» · «E − books» 가 된다. 한글이 든 글은 조판되지 않으므로 그대로 둔다.
    원본의 글자를 바꾸는 것이 아니라 **같은 글자의 인쇄 모양**을 고르는 것이다.
    """
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{name} 는 비어 있지 않은 글이어야 합니다")
    text = " ".join(value.split())
    text = _OPEN_QUOTE.sub("\\1‘", text).replace("'", "’")
    if _is_typeset(text):
        text = _WORD_HYPHEN.sub("‐", text)
    if len(text) > max_len:
        raise ValueError(f"{name} 가 {max_len}자를 넘습니다 — 설명은 발문에 두십시오")
    return text


def _opt_words(spec: Mapping[str, Any], key: str) -> str:
    raw = spec.get(key, "")
    return "" if raw == "" else _words(raw, key)


def _categories(spec: Mapping[str, Any]) -> list[str]:
    raw = spec["categories"]
    if not isinstance(raw, list) or not 1 <= len(raw) <= MAX_CATEGORIES:
        raise ValueError(f"categories 는 항목 이름 1~{MAX_CATEGORIES}개여야 합니다")
    return [_words(c, f"categories[{i}]") for i, c in enumerate(raw)]


def _series(
    spec: Mapping[str, Any], n: int, keys: frozenset[str]
) -> list[dict[str, Any]]:
    raw = spec["series"]
    if not isinstance(raw, list) or not 1 <= len(raw) <= MAX_SERIES:
        raise ValueError(f"series 는 계열 1~{MAX_SERIES}개여야 합니다")
    out: list[dict[str, Any]] = []
    for i, item in enumerate(raw):
        where = f"series[{i}]"
        if not isinstance(item, Mapping):
            raise ValueError(f"{where} 는 객체여야 합니다")
        extra = set(item) - keys
        if extra:
            raise ValueError(
                f"{where} 에 허용되지 않은 키: {', '.join(sorted(str(k) for k in extra))}"
            )
        vals = item.get("values")
        if not isinstance(vals, list) or len(vals) != n:
            raise ValueError(f"{where}.values 는 categories 수({n})와 같은 길이여야 합니다")
        values = [
            None if v is None else _num(v, f"{where}.values[{j}]", 0, 1_000_000)
            for j, v in enumerate(vals)
        ]
        if all(v is None for v in values):
            raise ValueError(
                f"{where} 의 값이 하나도 없습니다 — 못 읽은 값만 null 로 두십시오"
            )
        if "name" in item or len(raw) >= 2:
            if "name" not in item:
                raise ValueError(f"계열이 둘 이상이면 {where}.name(범례 이름)이 있어야 합니다")
            name = _words(item["name"], f"{where}.name", 60)
        else:
            name = ""
        out.append({"name": name, "values": values, "raw": item})
    names = [s["name"] for s in out if s["name"]]
    if len(set(names)) != len(names):
        raise ValueError("같은 name 의 계열이 둘입니다 — 범례로 갈리지 않습니다")
    return out


def _bool(spec: Mapping[str, Any], key: str, default: bool) -> bool:
    raw = spec.get(key, default)
    if not isinstance(raw, bool):
        raise ValueError(f"{key} 는 true 또는 false 여야 합니다")
    return raw


def _value_format(spec: Mapping[str, Any]):
    decimals = None if "decimals" not in spec else _int(spec["decimals"], "decimals", 0, 2)
    suffix = spec.get("valueSuffix", "")
    if not isinstance(suffix, str) or len(suffix) > 4:
        raise ValueError("valueSuffix 는 4자 이하의 글이어야 합니다 (예: \"%\")")

    def fmt(v: float) -> str:
        if decimals is not None:
            text = f"{v:.{decimals}f}"
        else:
            text = str(int(v)) if v == int(v) else _n(v)
        return text + suffix

    return fmt


def _legend_place(spec: Mapping[str, Any]) -> str:
    raw = spec.get("legend", "top")
    if raw not in ("top", "bottom"):
        raise ValueError('legend 는 "top" 또는 "bottom" 이어야 합니다')
    return raw


def _styles(series, key: str, allowed, defaults) -> None:
    """계열마다 채움(또는 표지) — 안 주면 기본 차례. 흑백에서 갈리지 않는 둘은 던진다."""
    for i, s in enumerate(series):
        raw = s["raw"].get(key)
        if raw is None:
            s[key] = SINGLE_FILL if (key == "fill" and len(series) == 1) else defaults[i]
        elif raw not in allowed:
            raise ValueError(
                f"series[{i}].{key} 는 {' · '.join(allowed)} 중 하나여야 합니다"
            )
        else:
            s[key] = raw


def _value_axis(
    spec: Mapping[str, Any], pool: list[float], y_min: float
) -> tuple[list[float], list[str], float, float]:
    """값 축 — 눈금 값 · 눈금 글자 · 아래 끝 · 위 끝.

    축 사다리는 **수학 그래프와 한 벌**(`_axis_top`)이다. 소수는 10^d 배 해서 정수 사다리를
    태운다(`_stat_axis` 와 같은 방법). `yMin` 은 아래 끝을 옮길 뿐 사다리를 바꾸지 않는다.
    """
    data_max = max(pool)
    y_max = _num(spec.get("yMax", data_max), "yMax", 0, 1_000_000)
    y_step = None if "yStep" not in spec else _num(spec["yStep"], "yStep", 0.0001, 1_000_000)
    if y_max <= y_min or data_max <= y_min:
        raise ValueError(
            f"값 축의 위 끝({max(y_max, data_max):g})이 아래 끝({y_min:g})보다 커야 합니다"
        )
    try:
        k = 10 ** _stat_decimals(pool + [y_max, y_min] + ([y_step] if y_step else []))
    except ValueError:
        raise ValueError("값은 소수 2자리까지만 그립니다 — 반올림해 주십시오") from None
    top_i, step_i = _axis_top(
        round((y_max - y_min) * k),
        round((data_max - y_min) * k),
        None if y_step is None else round(y_step * k),
        max_ticks=MAX_TICKS,
    )
    base_i = round(y_min * k)
    ticks_i = [base_i + t for t in _tick_values(top_i, step_i)]
    return [t / k for t in ticks_i], [_stat_fmt(t, k) for t in ticks_i], y_min, y_min + top_i / k


# ── 글자 배치 ────────────────────────────────────────────────────────────────
def _wrap(text: str, size: float, max_w: float, long_words: bool = False) -> list[str] | None:
    """빈칸에서 끊어 `max_w` 안에 넣는다. 낱말 하나가 넘치거나 `MAX_LINES` 를 넘으면 None.

    `long_words` 면 `max_w` 보다 넓은 낱말 하나(«Netherlands»)를 쪼개지 않고 제 줄에 둔다 —
    넘친 폭이 괜찮은지는 부르는 쪽이 이웃과 견줘 정한다(`_category_names`).
    """
    lines: list[str] = []
    cur = ""
    for word in text.split(" "):
        if _label_w_max(word, size) > max_w and not long_words:
            return None
        cand = f"{cur} {word}" if cur else word
        if not cur or _label_w_max(cand, size) <= max_w:
            cur = cand
        else:
            lines.append(cur)
            cur = word
    lines.append(cur)
    return lines if len(lines) <= MAX_LINES else None


def _category_names(
    cats: list[str], left: float, slot: float
) -> tuple[float, list[list[str]]]:
    """세로 배치(묶음 막대 · 꺾은선)의 항목 이름 — 칸 가운데 아래에 **모두 같은 크기**로 선다.

    ⑴ 띄어쓰기에서 접는다(칸 폭 - 틈 안으로, 3줄까지) — «United Kingdom» 은 두 줄.
    ⑵ 접을 수 없는 한 낱말(«Netherlands»)은 칸보다 넓어도 **이웃 이름과 틈이 남으면** 그대로 둔다.
       이웃이 짧으면 그 칸의 남는 자리를 빌린다 — 이웃끼리만 견주면 되고, 둘 다 꽉 차면 종전 규칙과 같다.
    ⑶ 그래도 안 되면 한 단씩 줄인다(`CAT_STEPS`).
    방향을 바꾸지 않는다 — 원장님 신고 2026-12-08(세로 원본이 가로로 나왔다): 종전에는 ⑵ 가 없어
    한 낱말이 칸보다 넓으면 던졌고, 그 문구가 «orient 를 horizontal 로» 를 권했다.
    맨 왼쪽 이름은 값 축의 «0» 글자(축 왼쪽 · 이름 줄과 0.7단위 겹치는 높이)를 넘어가지 않는다.
    """
    centers = [left + slot * (i + 0.5) for i in range(len(cats))]
    for size in CAT_STEPS:
        wrapped = [_wrap(t, size, slot - CAT_GAP, long_words=True) for t in cats]
        if any(w is None for w in wrapped):
            continue
        widths = [max(_label_w_max(ln, size) for ln in ls) for ls in wrapped]  # type: ignore[union-attr]
        if centers[0] - widths[0] / 2 < left - TICK_GAP + CLEAR:
            continue
        if centers[-1] + widths[-1] / 2 > CHART_W - FIT_PAD:
            continue
        if all(
            (widths[i] + widths[i + 1]) / 2 + CAT_GAP <= slot for i in range(len(cats) - 1)
        ):
            return size, wrapped  # type: ignore[return-value]
    worst = max(cats, key=lambda t: max(_label_w_max(w, CAT_STEPS[-1]) for w in t.split(" ")))
    raise ValueError(
        f"항목 이름 «{worst}» 이 {slot:.0f}단위 칸에 안 들어갑니다(띄어쓰기에서 {MAX_LINES}줄로 접고 "
        f"{CAT_STEPS[-1]:g}단위 글자까지 줄여도 이웃 이름과 겹칩니다) — {KEEP_ORIENT}"
    )


def _wrap_all(
    texts: list[str], max_w: float, sizes: tuple[float, ...], what: str, hint: str
) -> tuple[float, list[list[str]]]:
    """모두 **같은 크기**로 넣는다 — 항목마다 글자 크기가 다르면 지면에서 무게가 갈린다."""
    for size in sizes:
        wrapped = [_wrap(t, size, max_w) for t in texts]
        if all(w is not None for w in wrapped):
            return size, wrapped  # type: ignore[return-value]
    worst = max(texts, key=lambda t: max(_label_w_max(w, sizes[-1]) for w in t.split(" ")))
    raise ValueError(
        f"{what} «{worst}» 이 {max_w:.0f}단위 칸에 {MAX_LINES}줄로 안 들어갑니다 — {hint}"
    )


def _block_h(n_lines: int, size: float) -> float:
    return size * 2 * HALF_H + (n_lines - 1) * size * LINE_PITCH


def _tbox(x: float, y: float, text: str, size: float, anchor: str) -> Box:
    w = _label_w_max(text, size)
    x0 = x - w if anchor == "end" else x - w / 2 if anchor == "middle" else x
    return (x0, y - size * HALF_H, x0 + w, y + size * HALF_H)


class _Sheet:
    """그린 것과 **글자 상자**를 같이 적는다 — 겹침 검사가 따로 어림하지 않게."""

    def __init__(self) -> None:
        self.parts: list[str] = []
        self.boxes: list[tuple[Box, str]] = []

    def text(self, x: float, y: float, t: str, size: float, anchor: str = "middle") -> None:
        self.parts.append(_text(x, y, t, size=size, anchor=anchor))
        self.boxes.append((_tbox(x, y, t, size, anchor), t))

    def lines(self, cx: float, top: float, lines: list[str], size: float, anchor: str = "middle") -> None:
        for i, ln in enumerate(lines):
            self.text(cx, top + size * HALF_H + i * size * LINE_PITCH, ln, size, anchor)

    def assert_apart(self) -> None:
        """글자끼리 안 겹친다 — 배치가 지킨 것을 **마지막에 한 번 더** 잰다(조용한 겹침 금지)."""
        for i, (a, ta) in enumerate(self.boxes):
            for b, tb in self.boxes[i + 1:]:
                if _hit(a, b, 0.0):
                    raise ValueError(f"도표 글자가 겹칩니다: «{ta}» × «{tb}»")


def _hit(a: Box, b: Box, pad: float = CLEAR) -> bool:
    return a[0] < b[2] + pad and b[0] < a[2] + pad and a[1] < b[3] + pad and b[1] < a[3] + pad


def _seg_hits(p: tuple[float, float], q: tuple[float, float], b: Box, pad: float = CLEAR) -> bool:
    """선분이 상자를 지나는가(Liang–Barsky)."""
    x0, y0, x1, y1 = b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad
    dx, dy = q[0] - p[0], q[1] - p[1]
    t0, t1 = 0.0, 1.0
    for pk, qk in ((-dx, p[0] - x0), (dx, x1 - p[0]), (-dy, p[1] - y0), (dy, y1 - p[1])):
        if pk == 0:
            if qk < 0:
                return False
            continue
        t = qk / pk
        if pk < 0:
            t0 = max(t0, t)
        else:
            t1 = min(t1, t)
        if t0 > t1:
            return False
    return True


# ── 채움 · 표지 ──────────────────────────────────────────────────────────────
def _hatch(x: float, y: float, w: float, h: float) -> str:
    """오른쪽 위로 오르는 빗금 — 경로 **하나**(막대마다 요소가 수십 개로 늘지 않게).

    `<pattern>` 은 정제기가 막으므로 선을 막대 안으로 직접 자른다. 빗금의 위상은 그림 전체에
    묶어 이웃 막대의 빗금이 한 무늬로 이어진다.
    """
    step = HATCH_GAP * math.sqrt(2.0)
    c = (math.floor((x + y) / step) + 1) * step
    segs: list[str] = []
    while c < x + w + y + h:
        lo, hi = max(x, c - (y + h)), min(x + w, c - y)
        if hi - lo > 0.3:
            segs.append(f"M{_n(lo)} {_n(c - lo)} L{_n(hi)} {_n(c - hi)}")
        c += step
    if not segs:
        return ""
    return (
        f'<path d="{" ".join(segs)}" fill="none" stroke="{INK}" '
        f'stroke-width="{_n(HATCH_SW)}"/>'
    )


def _dots(x: float, y: float, w: float, h: float) -> str:
    """엇갈린 점 — 경로 하나에 작은 동그라미들."""
    r = DOT_R
    dots: list[str] = []
    row = 0
    cy = y + DOT_GAP / 2
    while cy <= y + h - r - 0.4:
        cx = x + DOT_GAP / 2 + (DOT_GAP / 2 if row % 2 else 0.0)
        while cx <= x + w - r - 0.4:
            dots.append(
                f"M{_n(cx - r)} {_n(cy)} A{_n(r)} {_n(r)} 0 1 0 {_n(cx + r)} {_n(cy)} "
                f"A{_n(r)} {_n(r)} 0 1 0 {_n(cx - r)} {_n(cy)} Z"
            )
            cx += DOT_GAP
        cy += DOT_GAP
        row += 1
    if not dots:
        return ""
    return f'<path d="{" ".join(dots)}" fill="{INK}" stroke="none"/>'


def _filled(x: float, y: float, w: float, h: float, fill: str) -> list[str]:
    base = {"white": PAPER, "gray": GRAY, "black": INK, "hatch": PAPER, "dots": PAPER}[fill]
    parts = [_rect(x, y, w, h, fill=base, sw=BAR_SW)]
    if fill == "hatch":
        parts.append(_hatch(x, y, w, h))
    elif fill == "dots":
        parts.append(_dots(x, y, w, h))
    return parts


def _marker(kind: str, x: float, y: float) -> str:
    fill = PAPER if kind.endswith("Open") else INK
    shape = kind[:-4] if kind.endswith("Open") else kind
    if shape == "circle":
        return (
            f'<circle cx="{_n(x)}" cy="{_n(y)}" r="{_n(MARK_R)}" fill="{fill}" '
            f'stroke="{INK}" stroke-width="1.1"/>'
        )
    if shape == "triangle":
        pts = [(x, y - 3.7), (x + 3.5, y + 2.4), (x - 3.5, y + 2.4)]
    elif shape == "square":
        pts = [(x - 2.9, y - 2.9), (x + 2.9, y - 2.9), (x + 2.9, y + 2.9), (x - 2.9, y + 2.9)]
    else:  # diamond
        pts = [(x, y - 3.8), (x + 3.3, y), (x, y + 3.8), (x - 3.3, y)]
    s = " ".join(f"{_n(px)},{_n(py)}" for px, py in pts)
    return f'<polygon points="{s}" fill="{fill}" stroke="{INK}" stroke-width="1.1"/>'


# ── 머리(제목 · 범례 · 값 축 제목) ───────────────────────────────────────────
def _legend(sheet: _Sheet, top: float, series, line_kind: bool) -> float:
    """범례 — 견본 + 이름을 가운데 맞춰 줄지어 놓는다. 넘치면 다음 줄. 높이를 돌려준다."""
    usable = CHART_W - 2 * FIT_PAD - 4
    items = [(s, SWATCH_W + LEGEND_GAP + _label_w_max(s["name"], FONT)) for s in series]
    for s, w in items:
        if w > usable:
            raise ValueError(f"범례 이름 «{s['name']}» 이 도표 폭보다 넓습니다 — 줄이십시오")
    rows: list[list[tuple[dict, float]]] = [[]]
    used = 0.0
    for s, w in items:
        need = w if not rows[-1] else used + LEGEND_PITCH + w
        if rows[-1] and need > usable:
            rows.append([])
            need = w
        rows[-1].append((s, w))
        used = need
    pitch = FONT * LINE_PITCH
    for r, row in enumerate(rows):
        total = sum(w for _, w in row) + LEGEND_PITCH * (len(row) - 1)
        x = CHART_W / 2 - total / 2
        cy = top + FONT * HALF_H + r * pitch
        for s, w in row:
            if line_kind:
                sheet.parts.append(
                    _polyline([(x, cy), (x + SWATCH_W, cy)], sw=LINE_SW, dash=LINE_DASH[s["line"]])
                )
                sheet.parts.append(_marker(s["marker"], x + SWATCH_W / 2, cy))
            else:
                sheet.parts.extend(_filled(x, cy - SWATCH_H / 2, SWATCH_W, SWATCH_H, s["fill"]))
            sheet.text(x + SWATCH_W + LEGEND_GAP, cy, s["name"], FONT, "start")
            x += w + LEGEND_PITCH
    return _block_h(len(rows), FONT)


def _header(sheet: _Sheet, spec: Mapping[str, Any], series, line_kind: bool) -> float:
    """제목과 (위) 범례를 그리고 다음 자리의 y 를 돌려준다."""
    y = FIT_PAD
    title = _opt_words(spec, "title")
    if title:
        size, (lines,) = _wrap_all(
            [title], CHART_W - 2 * FIT_PAD - 4, TITLE_STEPS, "제목", "제목을 줄이십시오"
        )
        sheet.lines(CHART_W / 2, y, lines, size)
        y += _block_h(len(lines), size) + 6
    if len(series) >= 2 and _legend_place(spec) == "top":
        y += _legend(sheet, y, series, line_kind) + 6
    return y


def _footer_legend(sheet: _Sheet, spec, series, y: float, line_kind: bool) -> float:
    if len(series) >= 2 and _legend_place(spec) == "bottom":
        y += 6
        y += _legend(sheet, y, series, line_kind)
    return y


def _unit_label(sheet: _Sheet, left: float, y: float, text: str) -> float:
    """값 축 제목 — 값 축 위, 눈금 숫자 열의 오른쪽 끝에 맞춘다. 길면 왼쪽 끝에서 시작한다."""
    if not text:
        return y
    if _label_w_max(text, FONT) > CHART_W - 2 * FIT_PAD:
        raise ValueError(f"yLabel «{text}» 이 도표 폭보다 넓습니다 — 줄이십시오")
    x = max(left - TICK_GAP, FIT_PAD + _label_w_max(text, FONT))
    sheet.text(x, y + FONT * HALF_H, text, FONT, "end")
    return y + _block_h(1, FONT) + 4


def _headroom(pool: list[float], lo: float, hi: float, need: float) -> float:
    """값 축 맨 위 줄 위에 비워 둘 높이 — 가장 큰 값 위에 놓일 것(값 표시 · 표지)이 줄 위로 넘는 만큼만.

    늘 한 줄을 비워 두면 값이 축 끝에 안 닿는 도표에서 단위(«(%)»)가 맨 위 눈금과 멀리 떨어진다.
    """
    gap = PLOT_H * (hi - max(pool)) / (hi - lo)
    return max(0.0, need - gap) + 4.0


def _value_ticks_left(sheet: _Sheet, left: float, right: float, ticks, labels, py, grid: bool) -> None:
    """세로 값 축 — 수학 그래프(`_plot_axes`)와 같은 획: 눈금 4 · 보조선 점선 0.4."""
    for i, (v, lab) in enumerate(zip(ticks, labels)):
        y = py(v)
        if i > 0 and grid:
            sheet.parts.append(_line((left, y), (right, y), sw=GRID_SW, dash=GRID_DASH))
        sheet.parts.append(_line((left - 4, y), (left, y), sw=0.9))
        sheet.text(left - TICK_GAP, y, lab, FONT, "end")


def _finish(sheet: _Sheet, height: float) -> str:
    sheet.assert_apart()
    return _fixed_width_svg(
        CHART_W, height, "".join(p for p in sheet.parts if p), "도표",
        "글을 줄이거나 항목·계열 수를 줄이십시오",
    )


def _place_values(
    cands_by_label: list[tuple[str, list[tuple[float, float, str]], Box | None]],
    obstacles: list[Box],
    segments: list[tuple[tuple[float, float], tuple[float, float]]],
    frame: Box,
    sizes: tuple[float, ...],
    hint: str,
) -> tuple[float, list[tuple[float, float, str, str]]]:
    """값 표시 자리 — 후보 자리를 차례로 대 보고 **아무것도 안 밟는** 첫 자리를 쓴다.

    `cands_by_label` 은 (글, [(x, y, 닻)…], 제 몸 상자) — 제 몸(자기 막대)은 피할 것에서 뺀다.
    한 크기에서 하나라도 못 놓으면 전부를 한 단 작은 크기로 다시 놓는다(크기가 섞이지 않게).
    끝까지 못 놓으면 던진다 — 겹친 숫자는 지면에서 읽히지 않는다.
    """
    for size in sizes:
        placed: list[tuple[float, float, str, str]] = []
        boxes: list[Box] = []
        ok = True
        for text, cands, own in cands_by_label:
            spot = None
            for cx, cy, anchor in cands:
                b = _tbox(cx, cy, text, size, anchor)
                if b[0] < frame[0] or b[2] > frame[2] or b[1] < frame[1] or b[3] > frame[3]:
                    continue
                if any(_hit(b, o) for o in obstacles if o is not own):
                    continue
                if any(_hit(b, o) for o in boxes):
                    continue
                if any(_seg_hits(p, q, b) for p, q in segments):
                    continue
                spot = (cx, cy, text, anchor)
                boxes.append(b)
                break
            if spot is None:
                ok = False
                break
            placed.append(spot)
        if ok:
            return size, placed
    raise ValueError(f"값 표시가 서로 겹칩니다 — {hint}")


# ── 묶음 막대 ────────────────────────────────────────────────────────────────
# 아래 docstring 은 재작도 AI 가 읽는 **계약**이다(`build_catalog.py` 가 그대로 싣는다) — 그래서 영어다.
def _grouped_bar_chart(spec: Mapping[str, Any]) -> str:
    """Grouped bar chart for exam chart items (도표), e.g. English-exam charts. Text may be English or Korean.
    categories: 1..10 printed category names in printed order (left→right; top→bottom when horizontal). Copy verbatim, never translate.
    series: 1..4 of {name, values, fill?}. name = legend text exactly as printed (required with 2+ series).
    values: one number per category (>= 0, up to 2 decimals) read from the figure; null = cannot be read
    (draws "?", NEVER invent a number). Within each category the bars stand in series order.
    fill: "white" | "gray" | "black" | "hatch" (diagonal lines) | "dots" — match each legend swatch.
    Default white, hatch, black, dots (one series: gray). Two series may not share a fill.
    orient: "vertical" (default) | "horizontal" (bars grow right; category names on the left).
    orient copies the ORIGINAL bar direction - never change it to make text fit or to pass validation:
    long category names under vertical bars wrap at spaces and shrink by themselves.
    title; yLabel = value-axis title or unit (e.g. "(%)", "Percentage (%)"); xLabel = category-axis title.
    yMax / yStep = printed value-axis top and tick step (at most 11 tick lines including 0; axis starts at 0).
    valueLabels: true only when numbers are printed at the bars; decimals (0..2) = printed decimal places;
    valueSuffix e.g. "%" only when printed after every number. legend: "top" (default) | "bottom".
    grid: dashed gridlines, default true. Long names wrap onto up to 3 lines. Width is fixed (360).
    """
    cats = _categories(spec)
    series = _series(spec, len(cats), _BAR_SERIES_KEYS)
    _styles(series, "fill", FILLS, DEFAULT_FILLS)
    fills = [s["fill"] for s in series]
    if len(set(fills)) != len(fills):
        raise ValueError("두 계열의 채움(fill)이 같습니다 — 흑백 지면에서 범례가 갈리지 않습니다")
    pool = [v for s in series for v in s["values"] if v is not None]
    ticks, tick_labels, lo, hi = _value_axis(spec, pool, 0.0)
    show_values = _bool(spec, "valueLabels", False)
    grid = _bool(spec, "grid", True)
    fmt = _value_format(spec)
    y_label, x_label = _opt_words(spec, "yLabel"), _opt_words(spec, "xLabel")
    _legend_place(spec)
    if _orient(spec):
        return _grouped_bar_h(spec, cats, series, ticks, tick_labels, lo, hi,
                              show_values, grid, fmt, y_label, x_label)

    sheet = _Sheet()
    tick_w = max(_label_w_max(t, FONT) for t in tick_labels)
    left = FIT_PAD + tick_w + TICK_GAP
    right = CHART_W - FIT_PAD - 4
    plot_w = right - left
    n, ns = len(cats), len(series)
    slot = plot_w / n
    cat_size, cat_lines = _category_names(cats, left, slot)

    y = _header(sheet, spec, series, False)
    y = _unit_label(sheet, left, y, y_label)
    top = y + _headroom(pool, lo, hi, (VALUE_STEPS[0] * 2 * HALF_H + 2) if show_values else 0.0)
    bottom = top + PLOT_H

    def py(v: float) -> float:
        return bottom - PLOT_H * (v - lo) / (hi - lo)

    _value_ticks_left(sheet, left, right, ticks, tick_labels, py, grid)
    group_w = min(slot * GROUP_FRAC, BAR_MAX_W * ns)
    bw = group_w / ns
    bars: list[tuple[Box, str, float, float, bool]] = []   # 몸 상자 · 값 글 · 가운데 x · 윗변 y · 묶음 오른쪽 반인가
    for i in range(n):
        gx = left + slot * i + (slot - group_w) / 2
        for j, s in enumerate(series):
            x, v = gx + j * bw, s["values"][i]
            if v is None:
                sheet.text(x + bw / 2, bottom - FONT * HALF_H - 2, "?", FONT)
                continue
            h = PLOT_H * (v - lo) / (hi - lo)
            if h > 0.01:
                sheet.parts.extend(_filled(x, bottom - h, bw, h, s["fill"]))
            bars.append(((x, bottom - h, x + bw, bottom), fmt(v), x + bw / 2, bottom - h,
                         x + bw / 2 > gx + group_w / 2))
    sheet.parts.append(_line((left, top), (left, bottom)))
    sheet.parts.append(_line((left, bottom), (right, bottom)))

    if show_values:
        obstacles = [b for b, *_ in bars] + [bx for bx, _ in sheet.boxes]
        # 크기마다 후보 y 를 다시 잡는다 — 글자가 작아지면 막대에 더 붙는다.
        size, placed = _place_values_sized(bars, obstacles, (0, 0, CHART_W, bottom),
                                           "값이 너무 촘촘합니다. 원본의 막대 방향은 그대로 두고"
                                           "(값이 촘촘하다고 orient 를 바꾸지 않습니다) valueLabels 를 끄고 "
                                           "값을 경고에 적으십시오")
        for cx, cy, text, anchor in placed:
            sheet.text(cx, cy, text, size, anchor)

    block = max(_block_h(len(ls), cat_size) for ls in cat_lines)
    for i, ls in enumerate(cat_lines):
        sheet.lines(left + slot * (i + 0.5), bottom + 6, ls, cat_size)
    y = bottom + 6 + block
    if x_label:
        sheet.text((left + right) / 2, y + 4 + FONT * HALF_H, x_label, FONT)
        y += 4 + _block_h(1, FONT)
    y = _footer_legend(sheet, spec, series, y, False)
    return _finish(sheet, y + FIT_PAD)


def _place_values_sized(bars, obstacles, frame, hint):
    """세로 막대의 값 표시 — 크기마다 «막대 윗변 바로 위» 자리를 다시 잡아 `_place_values` 에 넘긴다.

    자리는 셋을 차례로 — 막대 가운데 · 묶음 바깥쪽 모서리에 맞춤 · 안쪽 모서리에 맞춤.
    «25.0%» 처럼 막대보다 넓은 값이 **더 큰 이웃 막대의 옆구리**를 밟을 때, 묶음 사이 틈으로 비켜 앉는다
    (글의 한쪽 끝은 늘 제 막대의 모서리에 있어 어느 막대의 값인지 갈린다).
    """
    last: ValueError | None = None
    for size in VALUE_STEPS:
        sized = []
        for body, text, cx, ty, right_half in bars:
            cy = ty - 2 - size * HALF_H
            outer = (body[0] + CLEAR + 0.05, cy, "start") if right_half else (body[2] - CLEAR - 0.05, cy, "end")
            inner = (body[2] - CLEAR - 0.05, cy, "end") if right_half else (body[0] + CLEAR + 0.05, cy, "start")
            sized.append((text, [(cx, cy, "middle"), outer, inner], body))
        try:
            return _place_values(sized, obstacles, [], frame, (size,), hint)
        except ValueError as exc:
            last = exc
    raise last  # type: ignore[misc]


def _grouped_bar_h(spec, cats, series, ticks, tick_labels, lo, hi, show_values, grid, fmt,
                   y_label, x_label) -> str:
    """가로 묶음 막대 — 항목 이름이 왼쪽, 값 축이 아래. 값 표시는 막대 끝 오른쪽."""
    sheet = _Sheet()
    n, ns = len(cats), len(series)
    cat_size, cat_lines = _wrap_all(
        cats, CHART_W * 0.34, FONT_STEPS, "항목 이름", KEEP_ORIENT
    )
    name_w = max(_label_w_max(ln, cat_size) for ls in cat_lines for ln in ls)
    left = FIT_PAD + name_w + TICK_GAP
    val_size = VALUE_STEPS[0]
    tail = (max(_label_w_max(fmt(v), val_size) for s in series for v in s["values"] if v is not None) + 4
            if show_values else 0.0)
    last_half = _label_w_max(tick_labels[-1], FONT) / 2
    right = CHART_W - FIT_PAD - max(tail, last_half + 1, 4)
    plot_w = right - left
    widest = max(_label_w_max(t, FONT) for t in tick_labels)
    if len(ticks) > 1 and plot_w / (len(ticks) - 1) < widest + 3:
        raise ValueError(
            f"값 축 {plot_w:.0f}단위에 눈금 {len(ticks)}개를 그리면 숫자가 겹칩니다 — yStep 을 키우십시오"
        )
    bh = max(BAR_MIN_H, val_size * 2 * HALF_H + 1 if show_values else BAR_MIN_H)
    cat_block = max(_block_h(len(ls), cat_size) for ls in cat_lines)
    slot = max(ns * bh / GROUP_FRAC, cat_block + 6)

    y = _header(sheet, spec, series, False)
    if x_label:
        sheet.text(FIT_PAD, y + FONT * HALF_H, x_label, FONT, "start")
        y += _block_h(1, FONT) + 4
    top = y + 4
    bottom = top + slot * n

    def px(v: float) -> float:
        return left + plot_w * (v - lo) / (hi - lo)

    for i, (v, lab) in enumerate(zip(ticks, tick_labels)):
        x = px(v)
        if i > 0 and grid:
            sheet.parts.append(_line((x, top), (x, bottom), sw=GRID_SW, dash=GRID_DASH))
        sheet.parts.append(_line((x, bottom), (x, bottom + 4), sw=0.9))
        sheet.text(x, bottom + 6 + FONT * HALF_H, lab, FONT)
    group_h = ns * bh
    for i in range(n):
        gy = top + slot * i + (slot - group_h) / 2
        sheet.lines(left - TICK_GAP, top + slot * (i + 0.5) - _block_h(len(cat_lines[i]), cat_size) / 2,
                    cat_lines[i], cat_size, "end")
        for j, s in enumerate(series):
            yy, v = gy + j * bh, s["values"][i]
            if v is None:
                sheet.text(left + 4, yy + bh / 2, "?", val_size, "start")
                continue
            w = px(v) - left
            if w > 0.01:
                sheet.parts.extend(_filled(left, yy, w, bh, s["fill"]))
            if show_values:
                sheet.text(left + w + 3, yy + bh / 2, fmt(v), val_size, "start")
    sheet.parts.append(_line((left, top), (left, bottom)))
    sheet.parts.append(_line((left, bottom), (right, bottom)))
    y = bottom + 6 + _block_h(1, FONT)
    if y_label:
        sheet.text((left + right) / 2, y + 4 + FONT * HALF_H, y_label, FONT)
        y += 4 + _block_h(1, FONT)
    y = _footer_legend(sheet, spec, series, y, False)
    return _finish(sheet, y + FIT_PAD)


# ── 여러 계열 꺾은선 ─────────────────────────────────────────────────────────
def _multi_line_chart(spec: Mapping[str, Any]) -> str:
    """Line chart with 1..4 series for exam chart items (도표), e.g. English-exam charts. Text may be English or Korean.
    categories: 1..10 printed x-axis category names (e.g. years) in order; copy verbatim, never translate.
    series: 1..4 of {name, values, marker?, line?}. name = legend text exactly as printed (required with 2+ series).
    values: one number per category (>= 0, up to 2 decimals) read from the figure; null = cannot be read
    (the line breaks there; NEVER invent a number).
    marker: circle | circleOpen | triangle | triangleOpen | square | squareOpen | diamond | diamondOpen
    (filled = black, Open = white inside); line: "solid" | "dashed" | "dotted". Match the original legend;
    default markers circle, circleOpen, triangle, squareOpen and lines solid, dashed, dotted, solid.
    No two series may share the same marker+line.
    title; yLabel = value-axis title or unit (e.g. "(%)"); xLabel = x-axis title.
    yMin = printed bottom of the value axis (default 0; must not exceed any value); yMax / yStep = printed
    top and tick step (at most 11 tick lines). valueLabels: true only when numbers are printed at the points;
    decimals (0..2); valueSuffix e.g. "%". legend: "top" (default) | "bottom". grid: default true.
    Points sit at the centre of each category slot. Width is fixed (360).
    """
    cats = _categories(spec)
    series = _series(spec, len(cats), _LINE_SERIES_KEYS)
    _styles(series, "marker", MARKERS, DEFAULT_MARKERS)
    _styles(series, "line", tuple(LINE_DASH), DEFAULT_LINES)
    looks = [(s["marker"], s["line"]) for s in series]
    if len(set(looks)) != len(looks):
        raise ValueError("두 계열의 표지(marker)와 선(line)이 같습니다 — 흑백 지면에서 범례가 갈리지 않습니다")
    pool = [v for s in series for v in s["values"] if v is not None]
    y_min = _num(spec.get("yMin", 0), "yMin", 0, 1_000_000)
    if y_min > min(pool):
        raise ValueError(f"yMin {y_min:g} 이 값 {min(pool):g} 보다 큽니다 — 점이 축 아래로 나갑니다")
    ticks, tick_labels, lo, hi = _value_axis(spec, pool, y_min)
    show_values = _bool(spec, "valueLabels", False)
    grid = _bool(spec, "grid", True)
    fmt = _value_format(spec)
    y_label, x_label = _opt_words(spec, "yLabel"), _opt_words(spec, "xLabel")
    _legend_place(spec)

    sheet = _Sheet()
    tick_w = max(_label_w_max(t, FONT) for t in tick_labels)
    left = FIT_PAD + tick_w + TICK_GAP
    right = CHART_W - FIT_PAD - 4
    plot_w = right - left
    n = len(cats)
    slot = plot_w / n
    cat_size, cat_lines = _category_names(cats, left, slot)
    y = _header(sheet, spec, series, True)
    y = _unit_label(sheet, left, y, y_label)
    top = y + _headroom(
        pool, lo, hi, MARK_HALF + ((1.5 + VALUE_STEPS[0] * 2 * HALF_H) if show_values else 0.0)
    )
    bottom = top + PLOT_H

    def py(v: float) -> float:
        return bottom - PLOT_H * (v - lo) / (hi - lo)

    _value_ticks_left(sheet, left, right, ticks, tick_labels, py, grid)
    sheet.parts.append(_line((left, top), (left, bottom)))
    sheet.parts.append(_line((left, bottom), (right, bottom)))
    xs = [left + slot * (i + 0.5) for i in range(n)]
    for x in xs:
        sheet.parts.append(_line((x, bottom), (x, bottom + 4), sw=0.9))

    segments: list[tuple[tuple[float, float], tuple[float, float]]] = []
    points: list[tuple[float, float, dict, float]] = []
    for s in series:
        run: list[tuple[float, float]] = []
        for i, v in enumerate(s["values"] + [None]):
            if v is None:
                if len(run) >= 2:
                    sheet.parts.append(_polyline(run, sw=LINE_SW, dash=LINE_DASH[s["line"]]))
                    segments.extend(zip(run, run[1:]))
                run = []
                continue
            run.append((xs[i], py(v)))
            points.append((xs[i], py(v), s, v))
    for x, yy, s, _ in points:
        sheet.parts.append(_marker(s["marker"], x, yy))

    if show_values:
        marks = [(x - MARK_HALF, yy - MARK_HALF, x + MARK_HALF, yy + MARK_HALF) for x, yy, _, _ in points]
        obstacles = marks + [bx for bx, _ in sheet.boxes]
        frame = (0.0, 0.0, CHART_W, bottom)
        axis_segs = [((left, top - 40), (left, bottom)), ((left, bottom), (right, bottom))]
        # 같은 항목에서는 위에 있는 점부터 — 위 점은 위로, 아래 점은 아래로 비키기 쉽다.
        order = sorted(range(len(points)), key=lambda k: (points[k][0], points[k][1]))
        last: ValueError | None = None
        for size in VALUE_STEPS:
            d = MARK_HALF + 1.5 + size * HALF_H
            cands = []
            for k in order:
                x, yy, s, v = points[k]
                text = fmt(v)
                cands.append((text, [
                    (x, yy - d, "middle"), (x, yy + d, "middle"),
                    (x + MARK_HALF + 2, yy - size * HALF_H - 1, "start"),
                    (x - MARK_HALF - 2, yy - size * HALF_H - 1, "end"),
                    (x + MARK_HALF + 2, yy + size * HALF_H + 1, "start"),
                    (x - MARK_HALF - 2, yy + size * HALF_H + 1, "end"),
                ], None))
            try:
                size_used, placed = _place_values(
                    cands, obstacles, segments + axis_segs, frame, (size,),
                    "점이 너무 촘촘합니다. valueLabels 를 끄고 값을 경고에 적으십시오",
                )
            except ValueError as exc:
                last = exc
                continue
            for cx, cy, text, anchor in placed:
                sheet.text(cx, cy, text, size_used, anchor)
            break
        else:
            raise last  # type: ignore[misc]

    block = max(_block_h(len(ls), cat_size) for ls in cat_lines)
    for x, ls in zip(xs, cat_lines):
        sheet.lines(x, bottom + 6, ls, cat_size)
    y = bottom + 6 + block
    if x_label:
        sheet.text((left + right) / 2, y + 4 + FONT * HALF_H, x_label, FONT)
        y += 4 + _block_h(1, FONT)
    y = _footer_legend(sheet, spec, series, y, True)
    return _finish(sheet, y + FIT_PAD)


_COMMON_OPTIONAL = frozenset({
    "title", "yLabel", "xLabel", "yMax", "yStep",
    "valueLabels", "decimals", "valueSuffix", "legend", "grid",
})
CHART_FIELDS: dict[str, frozenset[str]] = {
    "groupedBarChart": frozenset({"categories", "series"}),
    "multiLineChart": frozenset({"categories", "series"}),
}
CHART_OPTIONAL: dict[str, frozenset[str]] = {
    "groupedBarChart": _COMMON_OPTIONAL | {"orient"},
    "multiLineChart": _COMMON_OPTIONAL | {"yMin"},
}
CHART_RENDER = {
    "groupedBarChart": _grouped_bar_chart,
    "multiLineChart": _multi_line_chart,
}
