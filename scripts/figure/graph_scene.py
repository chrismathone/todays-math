"""Annotated textbook graphs: deterministic curves plus finite segments and labels.

The upstream curveGraph accepts only whole lines and integer marks. This adapter
adds the finite segments/polygons used by inscribed-shape exam questions.

Ported from Mathgen scripts/figure/graph_scene.py (2026-09-14). Rendering uses
the existing identical core; local additions reject unknown/malformed fields
instead of silently drawing a partial spec.
"""
import math
import re

HANGUL = re.compile('[%s-%s%s-%s%s-%s]' % tuple(map(chr, (0x1100, 0x11FF, 0x3130, 0x318F, 0xAC00, 0xD7AF))))

CONTRACT = {
    'version': 'graph-1',
    'coordinates': 'Mathematical x right, y UP. Explicit xRange/yRange, each [min,max]. No eval/code.',
    'nativeSampling': 'Native curves use deterministic screen-space subdivision, probing quarter/mid/three-quarter chord errors at 0.15 pixels. Maximum 400 segments per curve and 48 segments per band boundary; exceeding the sampling budget or numeric resolution fails instead of dropping samples or drawing a coarse substitute. These are render approximations of analytic equations, not numerical integration or proof of answers.',
    'fields': {
        'xRange': 'required [min,max]', 'yRange': 'required [min,max]',
        'width': 'optional 240..640 default 520', 'height': 'optional 200..640 default 460',
        'axes': 'optional boolean default true; arrows + x,y labels only, NO automatic ticks or O label',
        'marginRight': 'optional 0..240 pixels added to the right of the canvas for labels beside the plot; the plot scale is unchanged',
        'curves': 'list of {coefficients:[a,b,c,...],domain:[xmin,xmax]} for polynomial a*x^n+b*x^(n-1)+...; OR {type:"inverse",k:number,xShift?:0,yShift?:0,domain:[xmin,xmax]}; OR {type:"exponential"|"logarithm",base:number,domain:[xmin,xmax],amplitude?:1,xScale?:1,xShift?:0,yShift?:0}. OR {type:"radical",domain:[xmin,xmax],amplitude?:1,xScale?:1,xShift?:0,yShift?:0}. Inverse: y=k/(x-xShift)+yShift, shifts default to zero; branches never connect across xShift. Radical: y=amplitude*sqrt(xScale*(x-xShift))+yShift, takes no base, xScale and amplitude nonzero. Require xScale*(x-xShift) >= 0 throughout, with zero allowed at either endpoint. Exponential: y=amplitude*base^(xScale*(x-xShift))+yShift. Logarithm: y=amplitude*log_base(xScale*(x-xShift))+yShift. Exponential and logarithm base must be positive and not 1; amplitude and xScale nonzero; every number finite with absolute value <=10000. Native exp/log/radical domain is required, strictly increasing, wholly inside xRange, wholly valid (log argument >0, radical argument >=0), and its entire curve must fit yRange; choose visible endpoints explicitly, never cross an asymptote. No automatic clipping, expressions, eval, sampled point substitute or silent omission. Optional dashed:boolean and tone:"gray" (printed mid-gray #777777) for all curve types.',
        'horizontalBands': 'list of {leftCurve:integer,rightCurve:integer,yRange:[ymin,ymax],fill?:"#eeeeee"}. Indexes reference two distinct exponential entries in curves, zero-based, in left-to-right order at every height. The engine analytically inverts their equations and fills the exact curve-bounded horizontal band, with horizontal end edges; no rectangle/polygon approximation supplied by the caller. Both heights must be inside graph yRange and both curve domains must cover the full band. Invalid, crossing, offscreen, degenerate or unsupported boundaries fail. Maximum 100 bands; deterministic bounded sampling is rendering only.',
        'segments': 'list of {from:[x,y],to:[x,y],dashed?:boolean,arrow?:boolean,strokeWidth?:0.8–5 screen units default 1.7,tone?:"gray"}; finite visible segments only. tone "gray" draws the line in the printed mid-gray (#777777) — for a reference line set apart from the black ones.',
        'polygons': 'list of {points:[[x,y],...],fill?:"#eeeeee",dashed?:boolean,hatch?:"up"|"down"}. Hatch is pale and clipped to the polygon. Up rises left to right, down falls; keep hatched vertices inside the graph ranges.',
        'circles': 'list of {center:[x,y],radius:number,dashed?:boolean,arc?:[startDeg,endDeg],tone?:"gray",strokeWidth?:0.8–5}; a geometric circle in DATA units (stretches to an ellipse when x/y scales differ) — never use it for printed dots; use points. arc draws only the part from startDeg counter-clockwise to endDeg (degrees in data space, 0 = +x, 90 = +y; e.g. [0,90] is the first-quadrant quarter circle); the span must be between 0 and 360 exclusive. tone "gray" is the printed mid-gray.',
        'points': 'list of {at:[x,y],radius?:pixels 1..6 default 3,open?:boolean,stone?:boolean}; small printed dots at graph points (vertices, endpoints, intersections) in fixed screen pixels, filled black or open (white inside). stone: dark #333333 fill with ink rim that stays dark on the chalkboard (black go stones); not with open',
        'labels': 'list of {at:[x,y],text:string,dx?:pixels,dy?:pixels,size?:pixels,anchor?:"start"|"middle"|"end",muted?:boolean}; only printed labels; math can use $...$ LaTeX and is typeset as vector glyphs. Korean text cannot be typeset: write a label containing Korean as plain text without $ (e.g. "x(초)"). muted lightens secondary labels such as quadrant names in both textbook styles.',
        'axisBreaks': 'list of {at:[x,y],axis?:"x"|"y",size?:pixels 10..24 default 14}; the printed wavy ∿ axis-break mark (물결선) ON an axis line where the axis skips values (e.g. between O and the first tick of a scatter plot whose data start far from 0). at = centre of the mark placed ON that axis line (same y as the x-axis line, same x as the y-axis line); axis = which axis it cuts, default "x"; size = its length along the axis in fixed screen pixels. The engine draws a smooth wave and blanks the axis line under it — never imitate it with short segments or curves',
        'grid': 'optional {xStep?,yStep?}. Draws pale solid vertical lines at multiples of xStep and horizontal lines at multiples of yStep in graph units, behind all ink. Supply at least one positive step; at most 60 lines per axis. Zero is skipped for the axes. Use dashed segments for reading guides.',
        'axisBraces': 'optional list of at most one {from,to,label}. Draws a brace below the x-axis through y=0 from x=from to x=to (both inside xRange, from < to). Leave space for the brace above the label.',
        'braces': 'list of up to 8 {from:[x,y],to:[x,y],side:"above"|"below"|"left"|"right",offset?:pixels 2..60 default 6,label?:string}. A curly brace along a horizontal (above/below) or vertical (left/right) span in graph units, drawn offset pixels outside the span, with its label beyond the tip. Several braces may sit on one side at different offsets (e.g. part braces at 6, the whole at 30). Use for area models and part-whole spans; axisBraces stays for the one brace under the x-axis.',
        'rightAngles': 'list of {vertex:[x,y],points:[[x1,y1],[x2,y2]],size?:pixels 3..12 default 6}. The points indicate the two perpendicular rays from vertex in graph units. The mark follows their displayed directions and fits within the two sides. Give all three points inside the graph ranges.',
        'leaders': 'list of up to 20 {from:[x,y],to:[x,y],fromOffset?:[dx,dy],toOffset?:[dx,dy],bend?:-1..1 default 0.25,head?:"end"|"start"|"both" default "end"}. A thin curved pointer arrow (the same shape as FigureSpec v2 leaders) from a label to the thing it names — e.g. from the label 2 to an asymptote, or from y=f(x) to its curve. Ends are graph points plus optional screen-pixel offsets (start beside the label, not on it). bend bows the curve by that fraction of its length, positive to the right of the travel direction on screen.',
        'angleArcs': 'list of up to 20 {vertex:[x,y],from:[x,y],to:[x,y],radius?:pixels 6..120 default 18,dir?:"ccw"|"cw" default "ccw",head?:"end"|"start"|"both"}. A thin angle arc at vertex turning from the ray toward from to the ray toward to (ccw = counter-clockwise on the page). head puts a rotation arrowhead (same head as leaders) on that end — an angle of rotation such as α from the x-axis to OP. Without head it is a plain angle mark (θ between two lines). Put the Greek letter with labels.',
    },
    'example': {'version':'graph-1','xRange':[-4,4],'yRange':[-2,11],
        'curves':[{'coefficients':[-1,0,9],'domain':[-3.4,3.4]}],
        'segments':[{'from':[-2,5],'to':[2,5]}],
        'labels':[{'at':[0,9],'text':'9','dx':-16,'dy':-3}, {'at':[-3,0],'text':'−3','dy':22},
            {'at':[3,0],'text':'3','dy':22},{'at':[0,0],'text':'O','dx':-16,'dy':22},
            {'at':[1.5,9],'text':'y = 9 − x²','dx':22,'dy':-8}]},
    'nativeExamples': [
        {'version':'graph-1', 'xRange':[-3,3], 'yRange':[-1,17],
         'curves':[{'type':'exponential','base':0.25,'domain':[-2,2]}]},
        {'version':'graph-1', 'xRange':[-3,5], 'yRange':[-4,7],
         'curves':[{'type':'logarithm','base':2,'xScale':8,'xShift':-2,'domain':[-1.99,4]}]},
        {'version':'graph-1', 'xRange':[-4.5,4], 'yRange':[-1,11],
         'curves':[{'type':'exponential','base':2,'xShift':-3,'domain':[-4,0.3]},
                   {'type':'exponential','base':2,'domain':[-1,3.3]}],
         'horizontalBands':[{'leftCurve':0,'rightCurve':1,'yRange':[1,8],'fill':'#eeeeee'}]},
    ],
}

CONTRACT['fields']['curves'] += (
    ' Optional strokeWidth is 0.8–5 screen units (default 2) for any curve.'
    ' Sine uses {type:"sine",period,amplitude,phase?:0,yShift?:0,domain}.'
    ' y=yShift+amplitude*sin(2πx/period+phase in radians), with phase supplied in degrees'
    ' at x=0. Period and amplitude are positive. Supply visible endpoints inside xRange,'
    ' and the whole curve must fit yRange. At most 80 interior quarter-period divisions.'
)

# 엔진이 받는 칸 — **정본**. 모델에게 가는 설명(CONTRACT['fields'])은 사람이 쓴 글이라 따로 논다.
# build_catalog.py 가 둘을 견줘, 여기 있는데 설명에 없는 칸이 있으면 카탈로그를 안 만든다(설명서에만 없는 기능).
FIELDS = {
    'curves': {'coefficients', 'domain', 'type', 'k', 'dashed', 'base', 'amplitude', 'xScale', 'xShift', 'yShift',
               'period', 'phase', 'strokeWidth', 'tone'},
    'horizontalBands': {'leftCurve', 'rightCurve', 'yRange', 'fill'},
    'segments': {'from', 'to', 'dashed', 'arrow', 'strokeWidth', 'tone'},
    'polygons': {'points', 'fill', 'dashed', 'hatch'},
    'circles': {'center', 'radius', 'dashed', 'arc', 'tone', 'strokeWidth'},
    'points': {'at', 'radius', 'open', 'stone'},
    'labels': {'at', 'text', 'dx', 'dy', 'size', 'anchor', 'muted'},
    'axisBreaks': {'at', 'axis', 'size'},
    'axisBraces': {'from', 'to', 'label'},
    'braces': {'from', 'to', 'side', 'label', 'offset'},
    'rightAngles': {'vertex', 'points', 'size'},
    'leaders': {'from', 'to', 'fromOffset', 'toOffset', 'bend', 'head'},
    'angleArcs': {'vertex', 'from', 'to', 'radius', 'dir', 'head'},
    'grid': {'xStep', 'yStep'},
}

# 축 생략 물결(∿) — 원장님 2026-09-21 «물결 기호는 넣어». 산점도처럼 자료가 0 에서 멀리 시작하면 교과서는
# 원점과 첫 눈금 사이 축에 물결을 넣는다. 종전에는 칸이 없어 짧은 선분 둘로 「∧」 를 흉내 냈다.
# 모양은 모두 **물결 길이(size, 화면 픽셀)에 비례**한다 — 그래프 눈금과 무관한 표식이라 `points` 반지름처럼 픽셀이다.
BREAK_SIZE = 14    # 기본 길이(픽셀) — 원장님 산점도(440×400)에서 12·14·16 을 견줘 물결 높이(8.4)가 눈금 숫자 높이와 맞는 14
BREAK_AMP = 0.3    # 마루·골 높이 / 길이
BREAK_EASE = 0.5   # 끝과 가운데의 조절점 거리 / 반길이 — 축에서 평평하게 떠나 매끄럽게 이어진다
BREAK_STUB = 0.25  # 양 끝 곧은 꼬리 / 길이 — 흰 채움의 닫는 줄을 축 띠 밑으로 민다(아래 주석)
BREAK_MIN = 10     # 이보다 작으면 마루가 낮아 닫는 줄이 1.7 축 띠를 못 덮는다 — 크기 6 은 0.43px 틈(계산).
                   # 10~24 에서 틈 0.004px 이하. 10 보다 작은 물결은 획 굵기에 묻혀 ∿ 로 읽히지도 않는다


def _cubic_head(p0, p1, p2, p3, t):
    """삼차 베지에를 t 에서 잘라 **앞 조각**의 네 점(드 카스텔조)."""
    def lerp(a, b):
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    a, b = lerp(p0, p1), lerp(p1, p2)
    d = lerp(a, b)
    return p0, a, d, lerp(d, lerp(b, lerp(p2, p3)))


def axis_break_path(cx, cy, axis, size, width):
    """축 생략 물결 — **흰 채움 + 검은 획의 `<path>` 한 요소**. (cx, cy) 는 물결 가운데(화면 좌표).

    물결은 축에서 평평하게 떠나 한쪽으로 마루, 가운데서 축을 건너 반대쪽으로 골, 다시 축으로 평평하게 돌아온다(∿).
    삼차 베지에 둘로 긋는다 — 이음매마다 접선이 이어져 꺾인 데가 없다.

    그 자리의 축 선은 **같은 요소의 흰 채움**이 가린다. 흰 바탕을 따로 깔면 편집기가 보이지 않는 요소를 하나 더
    센다(v2 바탕 rect 가 «사각형 1번»이던 2026-09-19 함정) — 물결만 지우면 축에 까닭 모를 틈이 남는다.
    채움은 획을 긋지 않는 **암묵의 닫는 줄**로 영역을 만든다(열린 하위 경로는 끝→시작으로 닫혀 칠해진다):
    - 앞 하위 경로: 왼쪽 꼬리 → 마루 → 가운데 → 골 바닥. 닫는 줄(골 바닥 → 꼬리 끝)이 축 띠 **밑**을 지나
      마루와 함께 왼쪽 반의 축 띠를 감싼다. 꼬리가 짧으면 닫는 줄이 물결 끝에서 띠를 스쳐 틈이 남는다.
    - 뒤 하위 경로: 그것을 가운데 기준 180° 돌린 것(오른쪽 반). 돈 것이라 감는 방향이 같아 겹쳐도 비지 않는다.
    꼬리는 축 위에 겹쳐 그어져(굵기가 축과 같다) 보이지 않고, 축 밖에 놓이면 「—∿—」 로 선다.
    """
    h = size / 2
    lift = 9 * BREAK_AMP * size / 4          # 조절점 높이 — 곡선 꼭대기가 정확히 BREAK_AMP·size 가 된다
    ease = BREAK_EASE * h
    stub = BREAK_STUB * size
    ux, uy = (1.0, 0.0) if axis == 'x' else (0.0, -1.0)   # 축 방향(화면)
    nx, ny = uy, -ux                                      # 마루 쪽 — x축이면 위, y축이면 왼쪽
    rise = ((-h, 0), (-h + ease, 0), (-ease, lift), (0, 0))
    fall = _cubic_head((0, 0), (ease, -lift), (h - ease, 0), (h, 0), 1 / 3)   # 가운데 → 골 바닥

    def half(sign):
        xy = [f'{cx + sign * (s * ux + v * nx):.2f} {cy + sign * (s * uy + v * ny):.2f}'
              for s, v in ((-h - stub, 0), *rise, *fall[1:])]
        return f'M {xy[0]} L {xy[1]} C {xy[2]} {xy[3]} {xy[4]} C {xy[5]} {xy[6]} {xy[7]}'

    return (f'<path d="{half(1)} {half(-1)}" fill="#fff" stroke="#000" '
            f'stroke-width="{width:g}" stroke-linejoin="round"/>')


def _grid_positions(lo, hi, step):
    if type(step) not in (int, float) or not 0.000001 <= step <= 10000:
        raise ValueError('grid steps must be positive finite numbers in 0.000001..10000.')
    first = math.ceil(lo / step - 1e-9)
    last = math.floor(hi / step + 1e-9)
    count = last - first + 1 - int(first <= 0 <= last)
    if count > 60:
        raise ValueError('grid may draw at most 60 lines per axis.')
    return [index * step for index in range(first, last + 1) if index]


def _graph_grid(grid, screen, x_range, y_range):
    from elementary import GRID, GRID_SW

    if not isinstance(grid, dict) or not grid or set(grid) - FIELDS['grid']:
        raise ValueError('grid requires xStep and/or yStep.')
    xlo, xhi = x_range
    ylo, yhi = y_range
    lines = []
    for step, limits, ends in (
        ('xStep', x_range, lambda value: ([value, ylo], [value, yhi])),
        ('yStep', y_range, lambda value: ([xlo, value], [xhi, value])),
    ):
        if step not in grid:
            continue
        for value in _grid_positions(*limits, grid[step]):
            start, end = map(screen, ends(value))
            lines.append(f'<line x1="{start[0]:.3f}" y1="{start[1]:.3f}" x2="{end[0]:.3f}" y2="{end[1]:.3f}" '
                         f'stroke="{GRID}" stroke-width="{GRID_SW:g}" stroke-opacity="0.56"/>')
    return lines


#: 선 · 곡선 · 원의 회색(엔진 9차 2026-12-19) — v2 `_STROKE_TONES["gray"]` 와 같은 값.
GRAY_TONE = '#777777'


def _tone(obj, what):
    """`tone` 칸 → 잉크 색. 없으면 None(예전 검정 그대로 — 바이트 불변)."""
    if 'tone' not in obj:
        return None
    if obj['tone'] != 'gray':
        raise ValueError(f'{what}.tone 은 "gray" 만 받습니다.')
    return GRAY_TONE


def _toned(svg, color):
    """엔진 부품이 낸 한 요소의 선 색을 바꾼다(검정 `#000` · `#111`)."""
    if color is None:
        return svg
    for black in (' stroke="#000"', ' stroke="#111"'):
        if black in svg:
            return svg.replace(black, f' stroke="{color}"', 1)
    raise ValueError('tone 을 걸 선 색이 없습니다.')


def _circle_arc(circle, screen, rx, ry):
    """`circles[].arc` — [시작각, 끝각](데이터 공간 · 반시계 · 도)의 호를 SVG 타원 호로."""
    arc = circle['arc']
    if (not isinstance(arc, list) or len(arc) != 2
            or any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in arc)):
        raise ValueError('circles.arc 는 [시작각, 끝각](도) 입니다.')
    start, end = float(arc[0]), float(arc[1])
    span = end - start
    if not 0 < span < 360:
        raise ValueError('circles.arc 는 시작각에서 반시계로 0~360도 사이(끝 제외)만 받습니다 — 온 원은 arc 를 빼세요.')
    cx, cy = circle['center']
    r = circle['radius']
    a = screen([cx + r * math.cos(math.radians(start)), cy + r * math.sin(math.radians(start))])
    b = screen([cx + r * math.cos(math.radians(end)), cy + r * math.sin(math.radians(end))])
    large = 1 if span > 180 else 0
    # 화면 y 가 아래로 자라므로 데이터의 반시계 = 화면의 반시계 = sweep 0.
    return (f'M {a[0]:.3f} {a[1]:.3f} A {rx:.3f} {ry:.3f} 0 {large} 0 {b[0]:.3f} {b[1]:.3f}')


def _curve_style(curve):
    width = curve.get('strokeWidth', 2)
    if type(width) not in (int, float) or not 0.8 <= width <= 5:
        raise ValueError('curve.strokeWidth must be 0.8–5 screen units.')
    return width


def _polygon_hatch(points, direction):
    from elementary import _diagonal_offsets

    sign = 1 if direction == 'up' else -1
    projected = [(x, x + sign * y) for x, y in points]
    edges = list(zip(projected, projected[1:] + projected[:1]))
    offsets = [t for _, t in projected]
    segments = []
    for level in _diagonal_offsets(min(offsets), max(offsets), 5.5):
        hits = []
        for (x1, t1), (x2, t2) in edges:
            if min(t1, t2) <= level < max(t1, t2):
                x = x1 + (x2 - x1) * (level - t1) / (t2 - t1)
                hits.append((x, 1 if t2 > t1 else -1))
        # Match the SVG polygon's nonzero winding, including concave outlines.
        winding = start = 0
        for x, change in sorted(hits):
            if not winding:
                start = x
            winding += change
            if not winding and x - start > 0.3:
                segments.append(f'M{start:.3f} {sign * (level - start):.3f} L{x:.3f} {sign * (level - x):.3f}')
    # Keep each path within the SVG sanitizer's attribute length limit.
    for first in range(0, len(segments), 32):
        d = ' '.join(segments[first:first + 32])
        yield f'<path d="{d}" fill="none" stroke="#cccccc" stroke-width="0.9" data-figure-tone="hatch"/>'


def _graph_right_angle(mark, point, screen, inside):
    from elementary import _right_mark

    vertex = mark.get('vertex')
    rays = mark.get('points')
    if not isinstance(rays, list) or len(rays) != 2 or not all(map(inside, [vertex, *rays])):
        raise ValueError('rightAngles requires vertex and two points inside the graph ranges.')
    size = mark.get('size', 6)
    if type(size) not in (int, float) or not 3 <= size <= 12:
        raise ValueError('rightAngles.size must be 3–12 screen pixels.')
    vx, vy = point(vertex)
    (ax, ay), (bx, by) = [(x - vx, y - vy) for x, y in map(point, rays)]
    limit = math.hypot(ax, ay) * math.hypot(bx, by)
    if not limit or abs(ax * bx + ay * by) > 1e-8 * limit:
        raise ValueError('rightAngles.points must define two nonzero perpendicular rays.')
    corner, a, b = map(screen, [vertex, *rays])
    size = min(size, 0.6 * math.dist(corner, a), 0.6 * math.dist(corner, b))
    if size < 2:
        raise ValueError('rightAngles needs enough room for a visible mark.')
    return _right_mark(corner, a, b, size=size)


# 지시 화살표 · 각 호(2026-12-19, 스캔 다시 그리기 8차) — v2 `leaders` 와 같은 꼴(촉 길이:반폭 = 3:1).
# graph-1 의 선은 v2 보다 화면 단위가 작게 찍혀(축 촉 8px) 촉 길이도 축 촉과 같은 8 로 둔다.
MARK_WIDTH = 1.0
MARK_HEAD_LENGTH = 8.0
MARK_HEAD_HALF = MARK_HEAD_LENGTH / 3.0


def _offset(value, what):
    if value is None:
        return 0.0, 0.0
    if (not isinstance(value, list) or len(value) != 2
            or any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v)
                   or abs(v) > 300 for v in value)):
        raise ValueError(f'{what} 는 [dx,dy] 픽셀(±300)입니다.')
    return float(value[0]), float(value[1])


def _mark_path(stem, heads):
    (sx, sy), (cx, cy), (ex, ey) = stem
    out = [f'<path d="M {sx:.3f} {sy:.3f} Q {cx:.3f} {cy:.3f} {ex:.3f} {ey:.3f}" fill="none" '
           f'stroke="#111" stroke-width="{MARK_WIDTH:g}"/>']
    for head in heads:
        pts = ' '.join(f'{x:.3f},{y:.3f}' for x, y in head)
        out.append(f'<polygon points="{pts}" fill="#111"/>')
    return out


def _graph_angle_arc(mark, screen):
    from core.figure_scene import arrow_head
    vx, vy = screen(mark.get('vertex'))
    angles = []
    for key in ('from', 'to'):
        px, py = screen(mark.get(key))
        if math.hypot(px - vx, py - vy) < 1e-6:
            raise ValueError(f'angleArcs.{key} 는 꼭짓점과 다른 점이어야 합니다.')
        angles.append(math.degrees(math.atan2(-(py - vy), px - vx)))
    r = mark.get('radius', 18)
    if isinstance(r, bool) or not isinstance(r, (int, float)) or not 6 <= r <= 120:
        raise ValueError('angleArcs.radius 는 6~120 픽셀입니다.')
    direction = mark.get('dir', 'ccw')
    if direction not in ('ccw', 'cw'):
        raise ValueError('angleArcs.dir 는 "ccw" 또는 "cw" 입니다.')
    arrow = mark.get('head')
    if arrow not in (None, 'start', 'end', 'both'):
        raise ValueError('angleArcs.head 는 "start" · "end" · "both" 입니다.')
    a0, a1 = angles
    sweep = (a1 - a0) % 360.0 if direction == 'ccw' else -((a0 - a1) % 360.0)
    if abs(sweep) < 1e-6:
        raise ValueError('angleArcs 의 두 반직선이 겹칩니다.')

    def at(deg):
        t = math.radians(deg)
        return vx + r * math.cos(t), vy - r * math.sin(t)

    # 촉의 밑동은 꼭짓점에서 촉 길이만큼 떨어진 호 위 자리(현 길이) — 줄기는 거기서 끝난다.
    step = math.degrees(2.0 * math.asin(min(1.0, MARK_HEAD_LENGTH / (2.0 * r))))
    sign = 1.0 if sweep > 0 else -1.0
    lo, hi = a0, a0 + sweep
    heads = []
    if arrow in ('start', 'both'):
        heads.append(arrow_head(at(lo), at(lo + sign * step), MARK_HEAD_HALF))
        lo += sign * step
    if arrow in ('end', 'both'):
        heads.append(arrow_head(at(hi), at(hi - sign * step), MARK_HEAD_HALF))
        hi -= sign * step
    if (hi - lo) * sign <= 0:
        raise ValueError('angleArcs 가 촉보다 짧습니다 — radius 를 키우세요.')
    (x0, y0), (x1, y1) = at(lo), at(hi)
    large = 1 if abs(hi - lo) > 180 else 0
    flag = 0 if sweep > 0 else 1   # 화면에서 반시계(수학의 +) = SVG sweep-flag 0
    out = [f'<path d="M {x0:.3f} {y0:.3f} A {r:g} {r:g} 0 {large} {flag} {x1:.3f} {y1:.3f}" '
           f'fill="none" stroke="#111" stroke-width="{MARK_WIDTH:g}"/>']
    for head in heads:
        pts = ' '.join(f'{x:.3f},{y:.3f}' for x, y in head)
        out.append(f'<polygon points="{pts}" fill="#111"/>')
    return out


def render_graph(spec, *, frame=None):
    from engine_path import ensure_on_path
    ensure_on_path()  # 시험·판정기가 render_graph 를 바로 불러도 `core` 를 찾게 (engine_path.py 머리말)
    from core.figure_svg import line as engine_line, curve_path, txt
    from graph_native import NativeCurve, NATIVE_TYPES, SineCurve, band_boundaries, sample_screen
    fields = FIELDS
    if not isinstance(spec, dict) or spec.get('version') != 'graph-1':
        raise ValueError('graph-1 도형 스펙이 필요합니다.')
    if set(spec) - {'version', 'xRange', 'yRange', 'width', 'height', 'axes', 'marginRight', *fields}:
        raise ValueError('지원하지 않는 그래프 필드가 있습니다.')
    if 'axes' in spec and not isinstance(spec['axes'], bool):
        raise ValueError('axes는 참/거짓이어야 합니다.')
    def num(v):
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or abs(v) > 10000:
            raise ValueError('그래프 좌표는 유한한 수여야 합니다.')
        return float(v)
    def point(value):
        if not isinstance(value, list) or len(value) != 2: raise ValueError('그래프 점은 [x,y]여야 합니다.')
        return num(value[0]), num(value[1])
    xlo, xhi = point(spec.get('xRange')); ylo, yhi = point(spec.get('yRange'))
    if xhi <= xlo or yhi <= ylo: raise ValueError('그래프 좌표 범위가 올바르지 않습니다.')
    if frame is None:
        w = min(640, max(240, num(spec.get('width', 520))))
        h = min(640, max(200, num(spec.get('height', 460))))
        pad = 48
    else:
        w, h, pad = frame
    pad_bottom = max(64, pad) if spec.get('axisBraces') else pad
    def screen(p):
        x,y = point(p)
        return (pad+(x-xlo)/(xhi-xlo)*(w-2*pad), h-pad_bottom-(y-ylo)/(yhi-ylo)*(h-pad-pad_bottom))
    def inside(p):
        x, y = point(p)
        return xlo <= x <= xhi and ylo <= y <= yhi
    def xy(p): return ' '.join(f'{v:.3f}' for v in screen(p))
    def style(obj): return ' stroke-dasharray="6 4"' if obj.get('dashed') else ''
    def items(key):
        value=spec.get(key,[])
        if not isinstance(value,list) or len(value)>100 or any(not isinstance(i,dict) for i in value): raise ValueError(f'{key}는 최대 100개의 객체 목록이어야 합니다.')
        for item in value:
            if set(item) - fields[key]: raise ValueError(f'{key}에 지원하지 않는 필드가 있습니다.')
            for flag in ('dashed', 'arrow', 'open', 'muted', 'stone'):
                if flag in item and not isinstance(item[flag], bool): raise ValueError(f'{flag}는 참/거짓이어야 합니다.')
        return value
    # marginRight(엔진 5차 (J) 2026-12-09, 초4 1-4): 모눈 오른쪽 밖 글 자리(픽셀) — 칸 크기는 그대로, 바탕만 넓힌다.
    margin = spec.get('marginRight', 0)
    if isinstance(margin, bool) or not isinstance(margin, (int, float)) or not 0 <= margin <= 240 \
            or (margin and frame is not None):
        raise ValueError('marginRight 는 0~240 픽셀입니다(홀로 선 그래프만).')
    vw = w + margin
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw:g} {h:g}" width="{vw:g}" height="{h:g}">']
    if 'grid' in spec:
        out.extend(_graph_grid(spec['grid'], screen, (xlo, xhi), (ylo, yhi)))
    def line(a,b,obj=None,sw=1.7):
        obj=obj or {}; x1,y1=screen(a);x2,y2=screen(b)
        out.append(engine_line((x1,y1),(x2,y2),w=sw,dash='6 4' if obj.get('dashed') else None))
        if obj.get('arrow'):
            length=math.hypot(x2-x1,y2-y1)
            if length>0:
                ux=(x2-x1)/length;uy=(y2-y1)/length
                points=f'{x2:.3f},{y2:.3f} {x2-8*ux+3*uy:.3f},{y2-8*uy-3*ux:.3f} {x2-8*ux-3*uy:.3f},{y2-8*uy+3*ux:.3f}'
                out.append(f'<polygon points="{points}" fill="#111"/>')
    curves = items('curves')
    widths = [_curve_style(curve) for curve in curves]
    native = []
    for curve in curves:
        kind = curve.get('type')
        analytic = None
        if kind in (*NATIVE_TYPES, 'sine'):
            cls = SineCurve if kind == 'sine' else NativeCurve
            analytic = cls.parse({k: v for k, v in curve.items() if k not in ('strokeWidth', 'tone')},
                                 (xlo, xhi), (ylo, yhi))
        native.append(analytic)

    def sampled_path(points, fill='none', dashed=False, close=False, dash_offset=0, sw=2, color='#111'):
        # Short paths stay below the sanitizer's attribute limit. Unlike the
        # legacy curve_path helper, these never discard intermediate samples.
        d = 'M ' + ' L '.join(f'{x:.3f} {y:.3f}' for x, y in points) + (' Z' if close else '')
        stroke = 'none' if close else color
        dash = f' stroke-dasharray="6 4" stroke-dashoffset="{-dash_offset:.3f}"' if dashed else ''
        out.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw:g}"{dash}/>')

    # Fill before axes/curves/labels, as one path (tiles leave antialias seams).
    # Horizontal edges are the only added strokes; referenced curves draw sides.
    band_edges = []
    for band in items('horizontalBands'):
        left, right, (blo, bhi), fill = band_boundaries(band, native, (ylo, yhi))
        samples = sample_screen(lambda y: (screen([left.inverse(y), y]), screen([right.inverse(y), y])),
                                blo, bhi, max_segments=48)
        left_points = [pair[0] for pair in samples]
        right_points = [pair[1] for pair in samples]
        sampled_path(left_points + right_points[::-1], fill, close=True)
        band_edges.extend(([left.inverse(y), y], [right.inverse(y), y]) for y in (blo, bhi))
    if spec.get('axes',True):
        if ylo<=0<=yhi: line([xlo,0],[xhi,0],{'arrow':True},1.4)
        if xlo<=0<=xhi: line([0,ylo],[0,yhi],{'arrow':True},1.4)
    for polygon in items('polygons'):
        points=polygon.get('points',[])
        if not isinstance(points,list) or not 3<=len(points)<=100: raise ValueError('다각형은 3~100개 점이 필요합니다.')
        fill=polygon.get('fill','none')
        if fill!='none' and (not isinstance(fill,str) or len(fill)!=7 or not fill.startswith('#') or any(c not in '0123456789abcdefABCDEF' for c in fill[1:])): raise ValueError('채우기 색은 #RRGGBB여야 합니다.')
        out.append(f'<polygon points="{" ".join(xy(p) for p in points)}" fill="{fill}" stroke="#111" stroke-width="1.7"{style(polygon)}/>')
        if 'hatch' in polygon:
            direction = polygon['hatch']
            if direction not in ('up', 'down') or not all(map(inside, points)):
                raise ValueError('polygons.hatch requires up or down and vertices inside the graph ranges.')
            out.extend(_polygon_hatch(list(map(screen, points)), direction))
    for a, b in band_edges:
        line(a, b)
    for curve, analytic, width in zip(curves, native, widths):
        if analytic is not None:
            function = lambda x: (screen([x, analytic.value(x)]),)
            if isinstance(analytic, SineCurve):
                samples = [function(analytic.limits[0])]
                for a, b in zip(analytic.limits, analytic.limits[1:]):
                    samples.extend(sample_screen(function, a, b, max_segments=401 - len(samples))[1:])
                    if len(samples) > 401:
                        raise ValueError('sine curve exceeds the bounded sampling budget.')
            elif analytic.kind == 'radical':
                # 매개변수는 근호의 값이다. 제곱근이 0인 끝에서도 세로 접선까지 이어 그린다.
                lo, hi = analytic.domain
                start, end = (math.sqrt(analytic.x_scale * (x - analytic.x_shift))
                              for x in (lo, hi))

                def radical_at(t):
                    if t == 0:
                        return function(lo)
                    if t == 1:
                        return function(hi)
                    root = start + (end - start) * t
                    x = analytic.x_shift + root * root / analytic.x_scale
                    return (screen([x, analytic.y_shift + analytic.amplitude * root]),)

                samples = sample_screen(radical_at, 0, 1)
            else:
                samples = sample_screen(function, *analytic.domain)
            points = [sample[0] for sample in samples]
            dash_offset = 0
            for start in range(0, len(points) - 1, 64):
                chunk = points[start:start+65]
                sampled_path(chunk, dashed=curve.get('dashed', False), dash_offset=dash_offset, sw=width,
                             color=_tone(curve, 'curves') or '#111')
                dash_offset += sum(math.hypot(b[0]-a[0], b[1]-a[1]) for a, b in zip(chunk, chunk[1:]))
            continue
        allowed = ({'type', 'k', 'xShift', 'yShift', 'domain', 'dashed', 'strokeWidth', 'tone'} if curve.get('type') == 'inverse'
                   else {'type', 'coefficients', 'domain', 'dashed', 'strokeWidth', 'tone'})
        if set(curve) - allowed:
            raise ValueError('곡선 종류와 맞지 않는 필드가 있습니다.')
        lo,hi=point(curve.get('domain',[xlo,xhi]));lo=max(lo,xlo);hi=min(hi,xhi)
        if hi <= lo: raise ValueError('곡선 구간은 그래프 범위 안의 증가하는 구간이어야 합니다.')
        coeff=curve.get('coefficients')
        if curve.get('type') not in (None, 'polynomial', 'inverse'):
            raise ValueError('지원하지 않는 곡선 종류입니다.')
        if (curve.get('type') == 'inverse' and coeff is not None) or (curve.get('type') != 'inverse' and 'k' in curve):
            raise ValueError('다항식과 반비례 곡선 필드를 섞을 수 없습니다.')
        if curve.get('type')=='inverse':
            k=num(curve.get('k'))
            x_shift = num(curve.get('xShift', 0))
            y_shift = num(curve.get('yShift', 0))

            def fn(x):
                dx = x - x_shift
                return k / dx + y_shift if abs(dx) > 1e-8 else math.nan
        else:
            if not isinstance(coeff,list) or not 1<=len(coeff)<=8: raise ValueError('다항식 계수 목록이 필요합니다.')
            coeff=[num(c) for c in coeff]
            def fn(x):
                value=0
                for c in coeff: value=value*x+c
                return value
        runs=[];points=[]
        for i in range(401):
            x=lo+(hi-lo)*i/400;y=fn(x)
            if curve.get('type') == 'inverse' and i > 0 and x > x_shift and lo+(hi-lo)*(i-1)/400 < x_shift:
                if len(points)>1:runs.append(points)
                points=[]
            if not math.isfinite(y) or not ylo<=y<=yhi:
                if len(points)>1:runs.append(points)
                points=[];continue
            points.append(screen([x,y]))
        if len(points)>1:runs.append(points)
        for points in runs:out.append(_toned(curve_path(points,w=width,dash='6 4' if curve.get('dashed') else None),_tone(curve,'curves')))
    for segment in items('segments'):
        # strokeWidth(엔진 5차 (J) 2026-12-09, 초4 1-4): 깃대 · 접는 굵은 점선 — 없으면 옛 1.7 그대로.
        sw = segment.get('strokeWidth', 1.7)
        if isinstance(sw, bool) or not isinstance(sw, (int, float)) or not 0.8 <= sw <= 5:
            raise ValueError('segment.strokeWidth must be 0.8–5 screen units.')
        color = _tone(segment, 'segments')
        before = len(out)
        line(segment.get('from'),segment.get('to'),segment,sw=sw)
        if color is not None:
            out[before] = _toned(out[before], color)
            for i in range(before + 1, len(out)):
                out[i] = out[i].replace('fill="#111"', f'fill="{color}"', 1)
    for circle in items('circles'):
        cx,cy=screen(circle.get('center'));r=num(circle.get('radius'))
        if r<=0:raise ValueError('원의 반지름은 양수여야 합니다.')
        rx=r/(xhi-xlo)*(w-2*pad);ry=r/(yhi-ylo)*(h-2*pad)
        color=_tone(circle,'circles') or '#111'
        csw=circle.get('strokeWidth',1.7)
        if isinstance(csw,bool) or not isinstance(csw,(int,float)) or not 0.8<=csw<=5:
            raise ValueError('circles.strokeWidth 는 0.8~5 입니다.')
        if 'arc' in circle:
            d=_circle_arc({'arc':circle['arc'],'center':point(circle.get('center')),'radius':r},screen,rx,ry)
            out.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{csw:g}"{style(circle)}/>')
        else:
            out.append(f'<ellipse cx="{cx:.3f}" cy="{cy:.3f}" rx="{rx:.3f}" ry="{ry:.3f}" fill="none" stroke="{color}" stroke-width="{csw:g}"{style(circle)}/>')
    # 축 생략 물결 — 선(축·선분·곡선) **뒤**라 그 자리의 축을 가리고, 점·글자 **앞**이라 그것들은 안 가린다.
    # 굵기는 밑의 축과 같게 — 자동 축(0 위, 1.4) 이면 1.4, 아니면 선분 축(1.7). 다르면 이음매에 턱이 진다.
    for mark in items('axisBreaks'):
        at=mark.get('at')
        try:
            if not isinstance(at,list) or len(at)!=2: raise ValueError
            bx,by=point(at)
        except ValueError:
            raise ValueError('물결의 자리(at)는 유한한 [x,y]여야 합니다.') from None
        axis=mark.get('axis','x')
        if axis not in ('x','y'):raise ValueError('물결이 끊는 축(axis)은 "x" 또는 "y"여야 합니다.')
        size=mark.get('size',BREAK_SIZE)
        if isinstance(size,bool) or not isinstance(size,(int,float)) or not BREAK_MIN<=size<=24:
            raise ValueError(f'물결의 크기(size)는 {BREAK_MIN}~24 픽셀이어야 합니다.')
        on_auto=spec.get('axes',True) and (by==0 and ylo<=0<=yhi if axis=='x' else bx==0 and xlo<=0<=xhi)
        out.append(axis_break_path(*screen(at),axis,float(size),1.4 if on_auto else 1.7))
    for mark in items('rightAngles'):
        out.append(_graph_right_angle(mark, point, screen, inside))
    arcs = items('angleArcs')
    if len(arcs) > 20: raise ValueError('angleArcs 는 20개까지입니다.')
    for mark in arcs:
        out.extend(_graph_angle_arc(mark, screen))
    leaders = items('leaders')
    if len(leaders) > 20: raise ValueError('leaders 는 20개까지입니다.')
    if leaders:
        from core.figure_scene import leader_curve
    for index, leader in enumerate(leaders):
        (fx, fy), (tx, ty) = screen(leader.get('from')), screen(leader.get('to'))
        fdx, fdy = _offset(leader.get('fromOffset'), 'leaders.fromOffset')
        tdx, tdy = _offset(leader.get('toOffset'), 'leaders.toOffset')
        bend = leader.get('bend', 0.25)
        if isinstance(bend, bool) or not isinstance(bend, (int, float)) or not -1 <= bend <= 1:
            raise ValueError('leaders.bend 는 -1~1 입니다.')
        head = leader.get('head', 'end')
        if head not in ('start', 'end', 'both'):
            raise ValueError('leaders.head 는 "start" · "end" · "both" 입니다.')
        stem, heads = leader_curve((fx + fdx, fy + fdy), (tx + tdx, ty + tdy), float(bend), head,
                                   what=f'leaders[{index}]', head_length=MARK_HEAD_LENGTH,
                                   head_half=MARK_HEAD_HALF)
        out.extend(_mark_path(stem, heads))
    # 꺾인점·끝점의 인쇄된 점 — 반지름은 화면 픽셀이다. 2026-09-18 운영: 이 칸이 없어 모델이 circles(데이터
    # 단위)로 점을 흉내 냈고, x 0~180·y 0~4 그래프에서 세로로 긴 타원이 섰다(다른 모델은 점을 빼먹었다).
    for dot in items('points'):
        px,py=screen(dot.get('at'));r=num(dot.get('radius',3))
        if not 1<=r<=6:raise ValueError('점의 반지름은 1~6 픽셀이어야 합니다.')
        # stone(2026-12-09, 초6 1-4-3 바둑돌): 속 #333333 · 테 잉크 — 잉크 #111 은 칠판에서 분필이 돼 «흰 돌»로 읽혔다.
        if dot.get('stone') and dot.get('open'):raise ValueError('stone 과 open 은 함께 쓸 수 없습니다.')
        fill,stroke=('#fff',' stroke="#111" stroke-width="1.4"') if dot.get('open') else \
            ('#333333',' stroke="#111" stroke-width="1.4"') if dot.get('stone') else ('#111','')
        out.append(f'<circle cx="{px:.3f}" cy="{py:.3f}" r="{r:g}" fill="{fill}"{stroke}/>')
    braces = items('axisBraces')
    if len(braces) > 1:
        raise ValueError('axisBraces supports one brace.')
    for brace in braces:
        from elementary import _label_w_max, _tape_brace

        start, end = num(brace.get('from')), num(brace.get('to'))
        label = brace.get('label')
        if not xlo <= start < end <= xhi or not ylo <= 0 <= yhi:
            raise ValueError('axisBraces must fit xRange along the x-axis.')
        if not isinstance(label, str) or not label.strip() or len(label) > 100 or '\n' in label or '\r' in label:
            raise ValueError('axisBraces.label must be one line of up to 100 characters.')
        left, y = screen([start, 0])
        right, _ = screen([end, 0])
        if right - left < 8 or _label_w_max(label, 13) > right - left:
            raise ValueError('axisBraces is too narrow for the label.')
        out.append(_tape_brace(left, right, y + 23, 1))
        out.append(txt((left + right) / 2, y + 49, label, fs=13))
    labels=items('labels')
    # 엔진 6차 덤 B(2026-12-09, 초5 2-2-4 · 2-4-5 넓이 모형): 가로 · 세로 중괄호 여럿. 글은 라벨 길로 낸다.
    gbraces = items('braces')
    if len(gbraces) > 8: raise ValueError('braces 는 8개까지입니다.')
    for brace in gbraces:
        (ax, ay), (bx, by) = point(brace.get('from')), point(brace.get('to'))
        side = brace.get('side')
        horizontal = side in ('above', 'below')
        if side not in ('above', 'below', 'left', 'right') or (ay != by if horizontal else ax != bx) \
                or (ax == bx and ay == by):
            raise ValueError('braces 는 가로(above · below) 또는 세로(left · right) 구간이고 두 끝이 달라야 합니다.')
        off = num(brace.get('offset', 6))
        if not 2 <= off <= 60: raise ValueError('braces.offset 은 2~60 픽셀입니다.')
        (sx0, sy0), (sx1, sy1) = screen([ax, ay]), screen([bx, by])
        sign = 1 if side in ('below', 'right') else -1
        if horizontal:
            x0, x1 = sorted((sx0, sx1)); y = sy0 + sign * off
            mid, bend = (x0 + x1) / 2, min(8, (x1 - x0) / 5)
            shelf, tip = y + sign * 5, y + sign * 11
            d = (f'M {x0:.3f} {y:.3f} Q {x0:.3f} {shelf:.3f} {x0 + bend:.3f} {shelf:.3f} H {mid - bend:.3f} '
                 f'Q {mid:.3f} {shelf:.3f} {mid:.3f} {tip:.3f} Q {mid:.3f} {shelf:.3f} {mid + bend:.3f} {shelf:.3f} '
                 f'H {x1 - bend:.3f} Q {x1:.3f} {shelf:.3f} {x1:.3f} {y:.3f}')
            lab = {'dx': 0, 'dy': sign * (off + 11) + (13 if sign > 0 else -9)}
        else:
            y0, y1 = sorted((sy0, sy1)); x = sx0 + sign * off
            mid, bend = (y0 + y1) / 2, min(8, (y1 - y0) / 5)
            shelf, tip = x + sign * 5, x + sign * 11
            d = (f'M {x:.3f} {y0:.3f} Q {shelf:.3f} {y0:.3f} {shelf:.3f} {y0 + bend:.3f} V {mid - bend:.3f} '
                 f'Q {shelf:.3f} {mid:.3f} {tip:.3f} {mid:.3f} Q {shelf:.3f} {mid:.3f} {shelf:.3f} {mid + bend:.3f} '
                 f'V {y1 - bend:.3f} Q {shelf:.3f} {y1:.3f} {x:.3f} {y1:.3f}')
            lab = {'dx': sign * (off + 15), 'dy': 4, 'anchor': 'start' if sign > 0 else 'end'}
        out.append(f'<path d="{d}" fill="none" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>')
        text = brace.get('label')
        if text is not None:
            if not isinstance(text, str) or not text.strip(): raise ValueError('braces.label 은 한 줄 글입니다.')
            labels = labels + [{'at': [(ax + bx) / 2, (ay + by) / 2], 'text': text, 'size': 15, **lab}]
    if spec.get('axes',True):
        if frame is None:
            if ylo<=0<=yhi: labels=labels+[{'at':[xhi,0],'text':'x','dx':4,'dy':23}]
            if xlo<=0<=xhi: labels=labels+[{'at':[0,yhi],'text':'y','dx':-13,'dy':-8}]
        else:
            if ylo<=0<=yhi: labels=labels+[{'at':[xhi,0],'text':'x','dx':8,'dy':4,'size':12}]
            if xlo<=0<=xhi: labels=labels+[{'at':[0,yhi],'text':'y','dy':-6,'size':12}]
    for label in labels:
        x,y=screen(label.get('at'));x+=num(label.get('dx',0));y+=num(label.get('dy',0));size=min(48,max(10,num(label.get('size',20))))
        text=label.get('text','')
        if not isinstance(text,str) or len(text)>100:raise ValueError('그래프 라벨은 100자 이하여야 합니다.')
        # 한글은 TeX 글꼴에 글리프가 없어 조판을 건너뛰고 원문 <text> 로 나간다 — `$x$(초)` 의 `$` 까지(2026-09-18 운영).
        if HANGUL.search(text):text=re.sub(r'\$([^$]*)\$',r'\1',text)
        anchor=label.get('anchor','middle')
        if anchor not in ('start','middle','end'):raise ValueError('라벨 정렬 값이 올바르지 않습니다.')
        ink = txt(x,y,text,fs=size,anc=anchor)
        if label.get('muted'):
            from elementary import MUTED_TEXT_PAINT
            ink = ink.replace('<text ', f'<text {MUTED_TEXT_PAINT} ', 1)
        out.append(ink)
    return ''.join(out)+'</svg>'
