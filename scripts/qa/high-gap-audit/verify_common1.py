"""공통수학1 기출 보강 13유형 — 학생이 보는 발문 · 그림 · 보기만 읽어 정답을 다시 구한다.

    python3 -I scripts/qa/high-gap-audit/verify_common1.py <rows.json> <출력 json>

엔진 코드도 metadata.parameters 도 읽지 않는다. 표준 라이브러리만 쓰고 모든 셈은 정확한 수(유리수 · 원분체)로 한다.
유형마다 «해설과 다른 길»이다: 색칠 · 주사위 · 점은 전수 세기, 허근은 Q(ω) 셈, 부등식은 a 를 훑기.
답을 바꾼 가짜 행을 전부 거절하는지도 같이 잰다(--mutate 없이 늘 돈다).
"""
import json, re, sys, math
from fractions import Fraction as F
from itertools import product, combinations

MARKS = '①②③④⑤'


class Alg:
    """Q[t]/(m) 의 원소 — m 은 최고차항 1, 낮은 차수부터."""
    def __init__(s, c, m): s.m = m; s.c = list(map(F, c)) + [F(0)] * (len(m) - 1 - len(c))
    def _w(s, o): return o if isinstance(o, Alg) else Alg([o], s.m)
    def __add__(s, o): o = s._w(o); return Alg([a + b for a, b in zip(s.c, o.c)], s.m)
    __radd__ = __add__
    def __neg__(s): return Alg([-a for a in s.c], s.m)
    def __sub__(s, o): return s + (-s._w(o))
    def __rsub__(s, o): return s._w(o) - s
    def __mul__(s, o):
        o = s._w(o); n = len(s.m) - 1; r = [F(0)] * (2 * n - 1)
        for i, a in enumerate(s.c):
            for j, b in enumerate(o.c): r[i + j] += a * b
        for k in range(2 * n - 2, n - 1, -1):
            for j in range(n): r[k - n + j] -= r[k] * s.m[j]
            r[k] = F(0)
        return Alg(r[:n], s.m)
    __rmul__ = __mul__
    def inv(s):
        n = len(s.c); cols = [(s * Alg([0] * j + [1], s.m)).c for j in range(n)]
        A = [[cols[j][i] for j in range(n)] + [F(i == 0)] for i in range(n)]
        for i in range(n):
            p = next(r for r in range(i, n) if A[r][i] != 0); A[i], A[p] = A[p], A[i]
            A[i] = [v / A[i][i] for v in A[i]]
            for r in range(n):
                if r != i: A[r] = [x - A[r][i] * y for x, y in zip(A[r], A[i])]
        return Alg([A[i][n] for i in range(n)], s.m)
    def __truediv__(s, o): return s * s._w(o).inv()
    def __rtruediv__(s, o): return s._w(o) * s.inv()
    def __pow__(s, k):
        r, b = Alg([1], s.m), s
        while k: r, b, k = (r * b if k & 1 else r), b * b, k >> 1
        return r
    def __eq__(s, o): return s.c == s._w(o).c
    def __hash__(s): return hash(tuple(s.c))


TOK = re.compile(r'\\(?:dfrac|frac|times|omega|overline|sqrt|left|right|,)|[A-Za-z]|\d+|[-+()^{}=!]|\s+')

def tex(src, env):
    """작은 TeX 식 셈. 모르는 글자가 있으면 ValueError — 짐작하지 않는다."""
    pos, t = 0, []
    while pos < len(src):
        m = TOK.match(src, pos)
        if not m: raise ValueError(f'모르는 토막 {src[pos:pos+12]!r}')
        pos = m.end()
        if m[0].strip() and m[0] not in ('\\left', '\\right', '\\,'): t.append(m[0])
    i = 0
    def peek(): return t[i] if i < len(t) else None
    def eat(x=None):
        nonlocal i
        if i >= len(t) or (x and t[i] != x): raise ValueError(f'{x} 자리에 {peek()}')
        i += 1; return t[i - 1]
    def group(): eat('{'); v = expr(); eat('}'); return v
    def atom():
        k = eat()
        if k == '(' : v = expr(); eat(')')
        elif k == '{': v = expr(); eat('}')
        elif k.isdigit(): v = F(int(k))
        elif k in ('\\dfrac', '\\frac'): a = group(); v = a / group()
        elif k == '\\sqrt': eat('{'); n = eat(); eat('}'); v = env['sqrt' + n]
        elif k == '\\omega': v = env['w']
        elif k == '\\overline': eat('{'); eat('\\omega'); eat('}'); v = env['wbar']
        elif k in env: v = env[k]
        else: raise ValueError(f'모르는 문자 {k}')
        while peek() in ('^', '!'):
            if eat() == '!': v = F(math.factorial(int(v))); continue
            e = group() if peek() == '{' else F(int(eat()))
            v = v ** int(e)
        return v
    def term():
        nonlocal i
        v = atom()
        while peek() is not None and peek() not in ('+', '-', ')', '}', '='):
            if peek() == '\\times': i += 1
            v = v * (-atom() if peek() == '-' and eat() else atom())
        return v
    def expr():
        sign = 1
        if peek() in '+-': sign = -1 if eat() == '-' else 1
        v = term() * sign
        while peek() in ('+', '-'): v = v + term() if eat() == '+' else v - term()
        return v
    v = expr()
    if i != len(t): raise ValueError(f'남은 토막 {t[i:]}')
    return v


def split_terms(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch in '+-' and depth == 0 and cur.strip(): out.append(cur); cur = ''
        cur += ch
        depth += (ch in '({') - (ch in ')}')
    return [x.strip().lstrip('+').strip() for x in out + [cur]]

def series(s, var):
    """`A+B+\\cdots+Z` 를 항 전부로 편다. 지수가 등차가 아니거나 부호 규칙이 안 맞으면 멈춘다."""
    if '\\cdots' not in s: return split_terms(s)
    esc = re.escape(var)
    def norm(x):
        neg = x.startswith('-'); x = x.lstrip('-').strip()
        if x == '1': x = var + '^{0}'
        x = re.sub(esc + r'(?!\^)', lambda _: var + '^{1}', x)
        return neg, re.sub(r'\^\{\d+\}', '^{#}', x), [int(v) for v in re.findall(r'\^\{(\d+)\}', x)]
    head, last = s.split('\\cdots')
    terms = [norm(x) for x in split_terms(head.rstrip().rstrip('+-'))]
    tail = last.strip(); end = norm(tail.lstrip('+').strip())
    if len(terms) < 2: raise ValueError('줄임표 앞 항이 모자라다')
    step = [b - a for a, b in zip(terms[0][2], terms[1][2])]
    flip = terms[0][0] != terms[1][0]
    n = (end[2][0] - terms[0][2][0]) // step[0]
    out = []
    for k in range(n + 1):
        neg, sk, e = terms[0][0] ^ (flip and k % 2 == 1), terms[0][1], [a + k * d for a, d in zip(terms[0][2], step)]
        for idx, seen in [*enumerate(terms), (n, end)]:
            if idx == k and seen != (neg, sk, e): raise ValueError(f'규칙이 안 맞는 항 {seen}')
        it = iter(e); out.append(('-' if neg else '') + re.sub('#', lambda _: str(next(it)), sk))
    return out

def total(s, var, env):
    r = F(0)
    for x in series(s, var): r = r + tex(x, env)
    return r

def one(p, s):
    m = re.search(p, s)
    if not m: raise ValueError(f'발문에서 못 찾음: {p}')
    return m if m.re.groups != 1 else m[1]

ASK = r'\$([^$]*)\$의 값을 구하시오'
P = lambda n, r: math.perm(n, r)
C = lambda n, r: math.comb(n, r)

def pc(s): return re.sub(r'\{\}_\{(\d+)\}\\mathrm\{([PC])\}_\{(\d+)\}', lambda m: str((P if m[2] == 'P' else C)(int(m[1]), int(m[3]))), s)
def pmul(a, b):
    r = [F(0)] * (len(a) + len(b) - 1)
    for i, x in enumerate(a):
        for j, y in enumerate(b): r[i + j] += x * y
    return r
class Poly:
    """x 에 대한 다항식 — tex() 가 그대로 셈한다."""
    def __init__(s, c): s.c = [F(v) for v in c]
    def _w(s, o): return o if isinstance(o, Poly) else Poly([o])
    def __add__(s, o):
        o = s._w(o); n = max(len(s.c), len(o.c)); z = lambda c: c + [F(0)] * (n - len(c))
        return Poly([a + b for a, b in zip(z(s.c), z(o.c))])
    __radd__ = __add__
    def __mul__(s, o): return Poly(pmul(s.c, s._w(o).c))
    __rmul__ = __mul__
    def __neg__(s): return s * -1
    def __sub__(s, o): return s + (-s._w(o))
    def __rsub__(s, o): return s._w(o) - s
    def __pow__(s, k):
        r = Poly([1])
        for _ in range(k): r = r * s
        return r
    def at(s, x): return sum(c * F(x) ** i for i, c in enumerate(s.c))
X = Poly([0, 1])

def omegas(q):
    """발문의 방정식에서 허근 둘 다 — 어느 쪽을 골라도 답이 같아야 문제가 선다."""
    eq = one(r'차방정식 \$([^$]*)\$의 한 허근', q); l, r = eq.split('=')
    p = tex(l, {'x': X}) - tex(r, {'x': X}); c = p.c
    if len(c) == 4:
        root = next(x for x in (1, -1) if p.at(x) == 0)
        b2 = c[3]; b1 = c[2] + b2 * root; b0 = c[1] + b1 * root; c = [b0, b1, b2]
    if len(c) != 3 or c[2] != 1 or c[1] ** 2 - 4 * c[0] >= 0: raise ValueError('허근이 없다')
    w = Alg([0, 1], c); wb = -c[1] - w
    return [{'w': w, 'wbar': wb}, {'w': wb, 'wbar': w}]
def same(vals):
    if any(v != vals[0] for v in vals): raise ValueError('허근을 어느 쪽으로 고르느냐에 답이 달라진다')
    return vals[0]
def rational(v):
    if isinstance(v, Alg):
        if any(v.c[1:]): raise ValueError('유리수가 아니다')
        return v.c[0]
    return F(v)

def h011(q, svg): return tex(pc(one(ASK, q)), {})
def h022(q, svg):
    l, r = one(r'등식 \$([^$]*)\$', q).split('='); p = tex(l, {'x': X}).c
    if int(re.findall(r'a_\{(\d+)\}x\^', r)[-1]) != len(p) - 1: raise ValueError('차수가 다르다')
    idx = [int(v) for v in re.findall(r'a_\{(\d+)\}', one(ASK, q))]
    if re.sub(r'a_\{\d+\}|\+', '', one(ASK, q)): raise ValueError('합이 아니다')
    return sum(p[i] for i in idx)

def attrs(tag): return {k: v for k, v in re.findall(r'([\w-]+)="([^"]*)"', tag)}
def regions(svg):
    """그림을 화소로 칠해 영역 · 이웃을 읽는다. 한 점에서만 만나는 두 영역은 이웃이 아니다."""
    S = 2; box = attrs(re.search(r'<svg[^>]*>', svg)[0])['viewBox'].split(); W, H = (int(float(v) * S) + 2 for v in box[2:])
    wall = bytearray(W * H)
    labels = [attrs(t) for t in re.findall(r'<g data-label=[^>]*>', svg)]
    body = re.sub(r'<g data-label=.*?</g></g></g></g></g>|<path data-c[^>]*>', '', svg, flags=re.S)
    segs = []
    for name, tag in re.findall(r'<(circle|line|rect|polygon|polyline|ellipse|path)\b([^>]*)>', body):
        a = attrs(tag); g = lambda k: float(a[k]) * S
        if a.get('stroke') in (None, 'none'): continue
        if name == 'line': segs.append((g('x1'), g('y1'), g('x2'), g('y2')))
        elif name == 'circle':
            pts = [(g('cx') + g('r') * math.cos(k * math.pi / 180), g('cy') + g('r') * math.sin(k * math.pi / 180)) for k in range(361)]
            segs += [(*p, *n) for p, n in zip(pts, pts[1:])]
        elif name == 'rect':
            x, y, w, h = g('x'), g('y'), g('width'), g('height'); c = [(x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y)]
            segs += [(*p, *n) for p, n in zip(c, c[1:])]
        elif name in ('polygon', 'polyline'):
            v = [float(z) * S for z in re.findall(r'-?[\d.]+', a['points'])]; c = list(zip(v[::2], v[1::2])) + ([(v[0], v[1])] if name == 'polygon' else [])
            segs += [(*p, *n) for p, n in zip(c, c[1:])]
        else: raise ValueError(f'못 읽는 도형 {name}')
    for x1, y1, x2, y2 in segs:
        n = int(max(abs(x2 - x1), abs(y2 - y1)) * 2) + 1
        for k in range(n + 1):
            x, y = x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    a, b = int(x) + dx, int(y) + dy
                    if 0 <= a < W and 0 <= b < H: wall[b * W + a] = 1
    owner = [0] * (W * H); size = {}
    def flood(s, tag):
        st, n = [s], 0; owner[s] = tag
        while st:
            c = st.pop(); n += 1; x = c % W
            for d in ([c - 1] if x else []) + ([c + 1] if x < W - 1 else []) + [c - W, c + W]:
                if 0 <= d < W * H and not wall[d] and not owner[d]: owner[d] = tag; st.append(d)
        size[tag] = n
    names = {}
    for l in labels:
        s = int(float(l['data-py']) * S) * W + int(float(l['data-px']) * S)
        if wall[s] or owner[s]: raise ValueError(f"{l['data-label']} 라벨이 금 위거나 다른 영역과 한 칸이다")
        names[l['data-label']] = len(names) + 1; flood(s, len(names))
    extra = 0
    for s in range(W * H):
        if not wall[s] and not owner[s]: flood(s, 90 + extra); extra += 1
    inner = [t for t in size if t >= 90 and size[t] > 30 and not any(owner[c] == t for c in (0, W - 1, W * (H - 1), W * H - 1))]
    if inner: raise ValueError('이름 없는 안쪽 영역이 있다')
    front = [c for c in range(W * H) if owner[c]]
    while front:
        nxt = []
        for c in front:
            for d in (c - 1, c + 1, c - W, c + W):
                if 0 <= d < W * H and not owner[d]: owner[d] = owner[c]; nxt.append(d)
        front = nxt
    touch = {}
    for c in range(W * H - W):
        for d in (c + 1, c + W):
            a, b = sorted((owner[c], owner[d]))
            if a != b and b <= len(names): touch[a, b] = touch.get((a, b), 0) + 1
    inv = {v: k for k, v in names.items()}
    unsure = [v for v in touch.values() if 6 < v < 20]
    if unsure: raise ValueError(f'맞닿은 길이가 애매하다 {unsure}')
    return sorted(names), {(inv[a], inv[b]) for (a, b), v in touch.items() if v >= 20}
def h024(q, svg):
    names, adj = regions(svg)
    if names != re.findall(r'\$([A-E])\$', q.split('를 서로')[0]): raise ValueError('영역 이름이 다르다')
    n = int(one(r'서로 다른 \$(\d+)\$가지 색', q)); by = {}
    for col in product(range(n), repeat=len(names)):
        c = dict(zip(names, col))
        if all(c[a] != c[b] for a, b in adj): by[len(set(col))] = by.get(len(set(col)), 0) + 1
    if '전부 또는 일부' in q: return F(sum(by.values()))
    m = re.search(r'\$(\d)\$가지 색 또는 \$(\d)\$가지 색을 사용', q)
    ks = [int(m[1]), int(m[2])] if m else [int(one(r'중에서 \$(\d)\$가지 색만 사용', q))]
    return F(sum(by.get(k, 0) for k in ks))
def h025(q, svg):
    out = []
    for env in omegas(q):
        m = re.search(r'\$([^$]*)=1?0?\$을 만족시키는 \$(\d+)\$ 이하의 자연수', q)
        if m:
            goal = int(one(r'\^\{n\}=(\d)\$', q)); acc = F(1); k = 0
            if '1+\\omega+\\omega^{2}+\\cdots+\\omega^{n}' not in m[0]: raise ValueError('합의 꼴')
            for n in range(1, int(m[2]) + 1): acc = acc + env['w'] ** n; k += acc == goal
            out.append(F(k)); continue
        m = re.search(r'\$([^$]*)=a\\omega\+b\$', q)
        if m:
            v = total(m[1], '\\omega', env); b = v - 0
            # v = a·w + b 를 a, b 유리수로 푼다
            w = env['w']; a = v.c[1] / w.c[1]; b = rational(v - a * w)
            out.append(tex(one(r'대하여 \$([^$]*)\$의 값', q), {'a': a, 'b': b}))
        else: out.append(rational(total(one(ASK, q), '\\omega', env)))
    return same(out)
def h027(q, svg):
    e = one(r'할 때, \$([^$]*)\$의 값이', q); want = one(r'의 값이 (홀수|짝수)가', q) == '홀수'
    return F(sum((tex(e, dict(a=F(a), b=F(b), c=F(c))) % 2 == 1) == want for a, b, c in product(range(1, 7), repeat=3)))
def h029(q, svg): return same([rational(total(one(ASK, q), '\\omega', e)) for e in omegas(q)])
def h032(q, svg):
    pts = [(F(a['cx']), F(a['cy'])) for a in map(attrs, re.findall(r'<circle[^>]*>', svg))]
    if len(pts) != int(one(r'놓인 \$(\d+)\$개의 점', q)): raise ValueError('점의 수가 다르다')
    d2 = lambda p, r: float((p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2)
    near = [min(d2(p, r) for r in pts if r != p) for p in pts]
    if max(near) - min(near) > 0.1: raise ValueError('간격이 고르지 않다')
    g = math.sqrt(min(near)); tri = 0
    for a, b, c in combinations(pts, 3):
        s = abs(float((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]))) / g ** 2
        if 0.01 < s < 0.4: raise ValueError('한 직선인지 애매하다')
        tri += s >= 0.4
    return F(tri)
def h045(q, svg):
    lead = int(one(r'최고차항의 계수가 \$(\d+)\$인 삼차', q)); at = int(one(r'\$f\((-?\d+)\)\$의 값', q))
    m = one(r'\$f\(x\)\$를 \$([^$]*)\$으?로 나누었을 때의 나머지는 \$(-?\d+)\$', q); d = tex(m[1], {'x': X}).c
    m2 = one(r'\$f\(x\+(\d+)\)-f\(x\)\$는 \$([^$]*)\$으?로 나누어', q); h = int(m2[1]); g = tex(m2[2], {'x': X})
    zs = [z for z in range(-60, 61) if g.at(z) == 0]
    if len(g.c) != 3 or len(zs) != 2: raise ValueError('제수')
    row = lambda x: [F(x) ** 2, F(x), F(1)]
    A = [[u - v for u, v in zip(row(z + h), row(z))] + [-lead * (F(z + h) ** 3 - F(z) ** 3)] for z in zs]
    r = -d[0] / d[1]; A.append(row(r) + [int(m[2]) - lead * r ** 3])
    for i in range(3):
        p = next(k for k in range(i, 3) if A[k][i] != 0); A[i], A[p] = A[p], A[i]; A[i] = [v / A[i][i] for v in A[i]]
        for k in range(3):
            if k != i: A[k] = [x - A[k][i] * y for x, y in zip(A[k], A[i])]
    return lead * F(at) ** 3 + sum(a[3] * v for a, v in zip(A, row(at)))
def h046(q, svg):
    items = re.findall(r'^([ㄱㄴㄷㄹ])\. \$(.*)\$$', q, re.M)
    if [k for k, _ in items] != list('ㄱㄴㄷㄹ'): raise ValueError('<보기>')
    got = []
    for env in omegas(q):
        t = set()
        for k, e in items:
            l, r = e.split('='); v = total(l, '\\omega', env) if '\\cdots' in l else tex(l, env)
            if v - tex(r, env) == 0 * env['w']: t.add(k)
        got.append(frozenset(t))
    return same(got)
Z = Alg([0, 1], [1, 0, 0, 0, 1]); GAUSS = {'i': Z ** 2, 'sqrt2': Z - Z ** 3}
def h056(q, svg):
    z = tex(one(r'\$z=([^$]*)\$일 때', q), GAUSS); return total(one(ASK, q), 'z', {'z': z})
def h067(q, svg):
    eq = one(r'이차방정식 \$([^$]*)=0\$', q); r1, r2 = map(int, one(r'두 근이 \$(-?\d+)\$, \$(-?\d+)\$', q).groups())
    ask = one(ASK, q); hit = []
    for n in range(1, 80):
        for r in range(1, n + 1):
            e = eq.replace('{}_{n}\\mathrm{C}_{r}', f'({C(n, r)})').replace('{}_{n}\\mathrm{P}_{r}', f'({P(n, r)})'); p = tex(e, {'x': X})
            if p.at(r1) == 0 == p.at(r2): hit.append(tex(ask, {'n': F(n), 'r': F(r)}))
    if len(hit) != 1: raise ValueError(f'(n, r)이 {len(hit)}쌍')
    return hit[0]
def h071(q, svg):
    f, g = one(r'\\begin\{cases\}(.*?)\\\\(.*?)\\end\{cases\}', q).groups(); k = int(one(r'정수인 것이 \$(\d+)\$개', q))
    def holds(s, x, a):
        l, op, r = re.split(r'(\\le|\\ge|<|>)(?![a-z])', s); l = re.sub(r'\|([^|]*)\|', r'(\1)', l) if '|' not in l else l
        m = re.fullmatch(r'\|(.*)\|', l); v = tex(m[1] if m else l, {'x': F(x), 'a': a}); v = abs(v) if m else v; r = tex(r.strip(), {})
        return {'\\le': v <= r, '\\ge': v >= r, '<': v < r, '>': v > r}[op]
    base = [x for x in range(-60, 61) if holds(f, x, F(0))]
    if not base or base[0] < -50 or base[-1] > 50: raise ValueError('첫 부등식이 유한하지 않다')
    # 경계는 정수에서만 바뀐다 — 정수와 그 사이를 다 본다.
    grid = [F(n, 2) for n in range(-120, 121)]; ok = [a for a in grid if sum(holds(g, x, a) for x in base) == k]
    if not ok or grid.index(ok[-1]) - grid.index(ok[0]) + 1 != len(ok): raise ValueError('범위가 한 토막이 아니다')
    lo, hi = ok[0], ok[-1]
    return (math.floor(lo), lo.denominator == 1, math.ceil(hi), hi.denominator == 1)
def interval(s):
    m = re.fullmatch(r'(-?\d+)(<|\\le) ?a(<|\\le) ?(-?\d+)', s); return (int(m[1]), m[2] != '<', int(m[4]), m[3] != '<')
def h082(q, svg):
    e1, p2, p3 = (F(one(re.escape(k) + r'=(-?\d+)\$', q)) for k in ('$x+y+z', '$x^{2}+y^{2}+z^{2}', '$x^{3}+y^{3}+z^{3}'))
    e2 = (e1 ** 2 - p2) / 2; e3 = (p3 - e1 ** 3 + 3 * e1 * e2) / 3
    if e1 ** 2 * e2 ** 2 - 4 * e2 ** 3 - 4 * e1 ** 3 * e3 + 18 * e1 * e2 * e3 - 27 * e3 ** 2 < 0: raise ValueError('세 실수가 없다')
    if e3 == 0: raise ValueError('분모가 0')
    # 물은 식은 대칭식 셋뿐이다. 통분한 분자를 기본대칭식으로 적었다 — 모르는 꼴이면 KeyError 로 멈춘다.
    s = re.sub(r'\s', '', one(ASK, q)); f = r'\dfrac'
    forms = {f'{f}{{1}}{{x}}+{f}{{1}}{{y}}+{f}{{1}}{{z}}': e2 / e3, f'{f}{{1}}{{xy}}+{f}{{1}}{{yz}}+{f}{{1}}{{zx}}': e1 / e3,
             f'{f}{{y+z}}{{x}}+{f}{{z+x}}{{y}}+{f}{{x+y}}{{z}}': (e1 * e2 - 3 * e3) / e3}
    return forms[s]

SOLVE = {'H1-011': h011, 'H1-022': h022, 'H1-024': h024, 'H1-025': h025, 'H1-027': h027, 'H1-029': h029, 'H1-032': h032,
         'H1-045': h045, 'H1-046': h046, 'H1-056': h056, 'H1-067': h067, 'H1-071': h071, 'H1-082': h082}

def value(kind, s):
    s = s.strip()
    if kind == 'H1-046': return frozenset(re.findall('[ㄱㄴㄷㄹ]', s))
    m = re.fullmatch(r'\$([^$]*)\$', s)
    if not m: raise ValueError(f'답 꼴 {s!r}')
    if kind == 'H1-071': return interval(m[1])
    v = tex(m[1], GAUSS); return v if kind != 'H1-056' or isinstance(v, Alg) else Alg([v], [1, 0, 0, 0, 1])

def judge(kind, truth, r, answer):
    """이 답이 맞으면 '' — 아니면 까닭."""
    if r['questionType'] != '객관식': return '' if value(kind, answer) == truth else '정답이 다르다'
    ch = [(l[0], value(kind, l[1:])) for l in r['content'].split('\n') if l[:1] in MARKS]
    if ''.join(k for k, _ in ch) != MARKS: return '보기 다섯이 아니다'
    vals = [v for _, v in ch]
    if any(a == b for a, b in combinations(vals, 2)): return '값이 같은 보기가 있다'
    hit = [k for k, v in ch if v == truth]
    return '' if hit == [answer.strip()] else f'맞는 보기 {hit}'

NUM_ENV = {'H1-025', 'H1-029', 'H1-046', 'H1-056'}
def solution_chains(kind, r, q):
    """해설 속 «수로만 된» 등식을 다시 셈한다. (본 수, 틀린 것) — 글자가 남은 식은 세지 않고 넘긴다."""
    envs = [GAUSS] if kind == 'H1-056' else omegas(q) if kind in NUM_ENV else [{}]
    seen, bad = 0, []
    for span in re.findall(r'\$([^$]*)\$', r['solution']):
        parts = pc(span).split('=')
        if len(parts) < 2: continue
        for env in envs:
            env = {k: v for k, v in env.items() if not (kind == 'H1-056' and k not in ('i', 'sqrt2'))}
            vals = []
            for p in parts:
                try: vals.append(tex(p, env))
                except (ValueError, KeyError): vals.append(None)
            for a, b in zip(vals, vals[1:]):
                if a is None or b is None: continue
                seen += 1
                if a != b and span not in bad: bad.append(span)
    return seen, bad

def main():
    rows = json.load(open(sys.argv[1], encoding='utf-8'))['rows']; out, short = [], {}
    truths = {}  # 단답형 · 객관식은 발문이 같다
    fakes = rejected = seen_total = 0
    for r in rows:
        kind = r['familyKey'].split('|')[-1]; stem = r['content'].split('\n①')[0]; e = {'externalId': r['externalId'], 'id': r['id'], 'faults': []}
        try:
            key = (kind, stem, r['figureSvg'])
            if key not in truths: truths[key] = SOLVE[kind](stem, r['figureSvg'])
            truth = truths[key]; why = judge(kind, truth, r, r['answer'])
            if why: e['faults'].append(why)
            e['truth'] = str(sorted(truth) if isinstance(truth, frozenset) else truth.c if isinstance(truth, Alg) else truth)
            short.setdefault((kind, r['externalId'].split('|')[-2]), []).append((stem, r['solution'], r['figureSvg'], r['difficulty']))
            wrong = [m for m in MARKS if m != r['answer']] if r['questionType'] == '객관식' else (
                ['$-99<a\\le -98$'] + ['$' + r['answer'].strip('$').translate(str.maketrans({'<': '\0'})).replace('\\le ', '<').replace('\\le', '<').replace('\0', '\\le ') + '$'] if kind == 'H1-071'
                else [f"${r['answer'].strip('$')}+1$", f"${r['answer'].strip('$')}-1$"])
            for w in wrong:
                fakes += 1; rejected += judge(kind, truth, r, w) != ''
                if judge(kind, truth, r, w) == '': e['faults'].append(f'가짜 답을 못 거름 {w}')
            n, bad = solution_chains(kind, r, stem); seen_total += n; e['solutionEqualities'] = n
            if bad: e['faults'].append(f'해설 등식 {bad}')
        except Exception as x: e['faults'].append(f'검산 못 함: {type(x).__name__} {x}')
        out.append(e)
    pairs = [k for k, v in short.items() if len(set(v)) != 1]
    json.dump({'rows': out, 'pairMismatch': pairs, 'fakeAnswers': fakes, 'fakeRejected': rejected}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    bad = [e for e in out if e['faults']]
    print(json.dumps({'rows': len(out), 'faulty': len(bad), 'pairMismatch': pairs, 'fakeAnswers': fakes, 'fakeRejected': rejected, 'solutionEqualities': seen_total}, ensure_ascii=False))
    for e in bad[:40]: print(e['externalId'], e['faults'])

if __name__ == '__main__': main()
