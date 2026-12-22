"""공통수학1 기출 보강 2차 30유형 — 학생이 보는 발문 · 보기만 읽어 정답을 다시 구한다.

    python3 -I scripts/qa/high-gap-audit/verify_common1_gap2.py <rows.json> <출력 json>

1차 검산기(verify_common1.py)의 식 셈을 빌려 쓴다. 엔진 코드도 metadata.parameters 도 읽지 않는다.
rows.json 에서 이 30유형의 행만 본다. 모르는 꼴은 짐작하지 않고 «검산 못 함»으로 남긴다.
"""
import json, os, re, sys, math
from fractions import Fraction as F
from itertools import combinations, permutations, product

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verify_common1 import Alg, Poly, X, MARKS, C, P, tex, one, solution_chains

ASK = r'\$([^$]*)\$의 값을 구하시오'
def ev(s, **env): return tex(s, {k: F(v) if isinstance(v, int) else v for k, v in env.items()})
def greek(s): return s.replace('\\alpha', 'A').replace('\\beta', 'B')
def poly(s, **env): return ev(s, x=X, **env)
def coef(p, n): c = (p if isinstance(p, Poly) else Poly([p])).c; return (c + [F(0)] * n)[:n]
def sides(s): l, r = s.split('='); return l, r
def disc(p): c, b, a = coef(p, 3); assert a != 0, '이차식이 아니다'; return b * b - 4 * a * c
def only(xs, what='답'):
    xs = list(xs)
    if len(xs) != 1: raise ValueError(f'{what}이 {len(xs)}개')
    return xs[0]
def linear(rows):
    """[계수…, 우변] 을 푼다."""
    A = [list(map(F, r)) for r in rows]; n = len(A)
    for i in range(n):
        p = next(k for k in range(i, n) if A[k][i] != 0); A[i], A[p] = A[p], A[i]; A[i] = [v / A[i][i] for v in A[i]]
        for k in range(n):
            if k != i: A[k] = [x - A[k][i] * y for x, y in zip(A[k], A[i])]
    return [r[n] for r in A]
def roots(p):
    """정수근을 겹수까지 떼어 내고 남은 식을 준다."""
    c, out = p.c[:], []
    for r in range(-60, 61):
        while len(c) > 1 and Poly(c).at(r) == 0:
            q = [F(0)] * (len(c) - 1); acc = F(0)
            for i in range(len(c) - 1, 0, -1): acc = c[i] + acc * r; q[i - 1] = acc
            c = q; out.append(r)
    return out, Poly(c)
def field(s, p): return Alg([0, 1], [p, -s, 1]), Alg([s, -1], [p, -s, 1])
def rat(v):
    if isinstance(v, Alg):
        if any(v.c[1:]): raise ValueError('유리수가 아니다')
        return v.c[0]
    return F(v)

def h002(q):
    # «f(4)=11» 은 «x-4 로 나눈 나머지가 11» 과 같은 말이다.
    q = re.sub(r'\$f\((\d+)\)=(-?\d+)\$이다', r'$x-\1$로 나누었을 때의 나머지는 $\2$이다', q)
    sq, r1, d2, r2 = one(r'\$\((x[+-]\d+)\)\^\{2\}\$으로 나누었을 때의 나머지는 \$([^$]*)\$이고, \$([^$]*)\$으?로 나누었을 때의 나머지는 \$(-?\d+)\$', q).groups()
    if f'$({sq})^{{2}}({d2})$' not in q: raise ValueError('제수')
    p, s = -coef(poly(sq), 1)[0], -coef(poly(d2), 1)[0]; b, a = coef(poly(r1), 2)
    v = linear([[p * p, p, 1, a * p + b], [2 * p, 1, 0, a], [s * s, s, 1, int(r2)]]); at = int(one(r'\$R\((-?\d+)\)\$의 값', q))
    return v[0] * at * at + v[1] * at + v[2]
def h003(q):
    c, b, a = coef(poly(sides(one(r'이차방정식 \$([^$]*)\$', q))[0]), 3); A, B = field(-b / a, c / a)
    return rat(ev(greek(one(ASK, q)), A=A, B=B))
def h007(q):
    u, v = one(r'두 실수 \$(\w)\$, \$(\w)\$', q).groups(); s, (e, t) = int(one(rf'\${u}\+{v}=(-?\d+)\$', q)), one(rf'\${u}\^\{{(\d)\}}\+{v}\^\{{\d\}}=(-?\d+)\$', q).groups()
    p = only([p for p in (F(n, 6) for n in range(-3000, 3001)) if rat(sum(z ** int(e) for z in field(s, p))) == int(t)], '두 수의 곱')
    if s * s - 4 * p < 0: raise ValueError('두 실수가 없다')
    A, B = field(s, p); return rat(ev(one(ASK, q), **{u: A, v: B}))
def h008(q):
    ds = [int(v) for v in re.findall(r'\$(\d)\$', one(r'개의 숫자 (.*?) 중에서', q))]; k = int(one(r'서로 다른 \$(\d)\$개', q)); m = int(one(r'가운데 \$(\d+)\$의 배수', q))
    if len(ds) != int(one(r'^\$(\d)\$개의 숫자', q)) or {3: '세', 4: '네'}[k] + ' 자리' not in q: raise ValueError('숫자의 수')
    return F(len({n for t in permutations(ds, k) if t[0] for n in [int(''.join(map(str, t)))] if n % m == 0}))
def h009(q):
    l, op, r = re.split(r'(\\le|<)', one(r'부등식 \$([^$]*)\$', q))
    def hold(x):
        a = ev(re.sub(r'\|([^|]*)\|', lambda m: f'({abs(ev(m[1], x=x))})', l), x=x); b = ev(r, x=x); return a <= b if op != '<' else a < b
    xs = [x for x in range(-200, 201) if hold(x)]
    if not xs or max(map(abs, xs)) > 150: raise ValueError('해가 유한하지 않다')
    return F(len(xs))
GRID = [(x, y) for x in range(-2, 3) for y in range(-2, 3)]
def two(s): return tuple(ev(s, x=x, y=y) for x, y in GRID)
def h012(q):
    a, b = one(r'\$A=([^$]*)\$, \$B=([^$]*)\$', q).groups(); e = one(r'대하여 \$([^$]*)\$를 간단히', q)
    return tuple(ev(e, A=ev(a, x=x, y=y), B=ev(b, x=x, y=y)) for x, y in GRID)
def surd(v2, sign=1): return (sign if v2 else 0, F(v2))
def curves(q):
    f, g = one(r'\\begin\{cases\}(.*?)\\\\(.*?)\\end\{cases\}', q).groups(); f, _ = sides(f); g, n = sides(g); n = int(n)
    h = lambda s, x, y: ev(s, x=x, y=y); A, Cc = h(f, 1, 0), h(f, 0, 1); B = h(f, 1, 1) - A - Cc; D = B * B - 4 * A * Cc; w = F(math.isqrt(int(D)))
    if w * w != D: raise ValueError('유리수로 인수분해되지 않는다')
    out = []
    for t in {(-B + w) / (2 * A), (-B - w) / (2 * A)}:
        y2 = F(n) / h(g, t, 1)
        if y2 > 0: out.append((t, y2))
    whole = '두 정수' in q; sq = lambda v: v.denominator == 1 and math.isqrt(int(v)) ** 2 == v
    return [(t, y2) for t, y2 in out if not whole or (sq(y2) and (t * math.isqrt(int(y2))).denominator == 1)]
def h015(q):
    if '$\\alpha+\\beta$의 최댓값' not in q: raise ValueError('묻는 것')
    return surd(max((t + 1) ** 2 * y2 for t, y2 in curves(q)))
def h089(q):
    ask = one(r'대하여 \$([^$]*)\$의 최솟값', q)
    if ask == 'xy': v = min(t * y2 for t, y2 in curves(q)); return surd(v * v, 1 if v > 0 else -1)
    if ask == 'x-y': return surd(max((t - 1) ** 2 * y2 for t, y2 in curves(q)), -1)
    raise ValueError(ask)
def h018(q):
    l, r = sides(one(r'등식 \$([^$]*)\$', q)); hit = []
    for n in range(2, 300):
        f = lambda s: ev(re.sub(r'\{\}_\{([^}]*)\}\\mathrm\{([PC])\}_\{([^}]*)\}', lambda m: f"({(P if m[2] == 'P' else C)(int(ev(m[1], n=n)), int(ev(m[3], n=n)))})", s), n=n)
        if f(l) == f(r): hit.append(F(n))
    return only(hit)
def h019(q):
    div = lambda n: {d for d in range(1, n + 1) if n % d == 0}; m = re.search(r'두 자연수 \$(\d+)\$[와과] \$(\d+)\$의 양의 공약수의 개수', q)
    if m: return F(len(div(int(m[1])) & div(int(m[2]))))
    n, what = one(r'^\$(\d+)\$의 양의 약수 중에서 (.*?)의 개수', q).groups(); k = re.fullmatch(r'\$(\d+)\$의 배수', what)
    ok = {'짝수': lambda d: d % 2 == 0, '홀수': lambda d: d % 2}.get(what) or (lambda d: d % int(k[1]) == 0); return F(sum(1 for d in div(int(n)) if ok(d)))
def h023(q):
    f = [int(v) for v in re.findall(r'부터 \$(\d+)\$까지', q)] or [6]
    if '두 개' in q and len(f) == 1: f *= 2
    ms = [int(v) for v in re.findall(r'\$(\d+)\$의 배수', q)]
    if len(f) != 2: raise ValueError('주사위 둘이 아니다')
    return F(sum(any((a + b) % m == 0 for m in ms) for a, b in product(range(1, f[0] + 1), range(1, f[1] + 1))))
def h026(q):
    s = one(r'^\$(.*?)=a\+bi\$', q); z = [F(0)] * 4; used = ''
    for m in re.finditer(r'([+-]?)(?:\\sqrt\{(-?\d+)\}\\sqrt\{(-?\d+)\}|\\dfrac\{\\sqrt\{(-?\d+)\}\}\{\\sqrt\{(-?\d+)\}\})', s):
        used += m[0]; mul = m[2] is not None; a, b = map(int, (m[2], m[3]) if mul else (m[4], m[5]))
        v2 = F(abs(a)) * abs(b) if mul else F(abs(a), abs(b)); w = F(math.isqrt(v2.numerator), math.isqrt(v2.denominator))
        if w * w != v2: raise ValueError('근호가 남는다')
        z[((a < 0) + (b < 0) if mul else (a < 0) - (b < 0)) % 4] += -w if m[1] == '-' else w
    if used != s: raise ValueError('못 읽은 항')
    return ev(one(r'대하여 \$([^$]*)\$의 값', q), a=z[0] - z[2], b=z[1] - z[3])
def h028(q):
    fs = [poly(s) for s in re.findall(r'이차함수 \$y=([^$]*)\$', q)]; f = fs[0]; c, b, a = coef(f, 3); at = lambda t: f.at(t)
    if len(fs) == 2: g = fs[1]; per = lambda t: 2 * (2 * t + at(t) - g.at(t)); ok = lambda t: t > 0 and at(t) > 0 > g.at(t); assert b == 0 == coef(g, 3)[1]
    elif 'OABC' in q: per = lambda t: 2 * (t + at(t)); ok = lambda t: t > 0 and at(t) > 0
    elif b == 0: per = lambda t: 2 * (2 * t + at(t)); ok = lambda t: t > 0 and at(t) > 0
    else: h = -b / (2 * a); per = lambda t: 2 * (2 * (t - h) + at(t)); ok = lambda t: t > h and at(t) > 0
    p0, p1, p2 = per(F(0)), per(F(1)), per(F(2)); A = (p2 - 2 * p1 + p0) / 2; B = p1 - p0 - A
    if A >= 0 or not ok(-B / (2 * A)): raise ValueError('최댓값을 갖는 자리가 범위 밖이다')
    return per(-B / (2 * A))
def h036(q):
    r, k = roots(poly(sides(one(r'사차방정식 \$([^$]*)\$', q))[0])); c, b, a = coef(k, 3)
    if len(r) != 2 or disc(k) >= 0: raise ValueError('두 허근이 아니다')
    A, B = field(-b / a, c / a); return rat(ev(greek(one(ASK, q)), A=A, B=B))
def letter(q): return one(r'하는 (?:모든 )?(?:정수|실수|양수|자연수) \$([a-z])\$', q)
def extreme(q, ok, lo=-400):
    xs = [n for n in range(lo, 401) if ok(n)]
    if '최솟값' in q: v = xs[0]; fine = v > lo or lo == 1
    elif '최댓값' in q: v = xs[-1]; fine = v < 400
    else: v = len(xs); fine = '개수' in q and xs[-1] < 400
    if not fine: raise ValueError('값이 정해지지 않는다')
    return F(v)
def h037(q): k = letter(q); l = sides(one(r'이차방정식 \$([^$]*)\$', q))[0]; return extreme(q, lambda n: disc(poly(l, **{k: n})) < 0)
def inK(q):
    """판별식을 k 의 이차 이하 식으로 — 세 값에서 맞추고 넷째 값으로 확인한다."""
    l = one(r'이차함수 \$y=([^$]*)\$', q); d = lambda n: disc(poly(l, k=n)); a = (d(2) - 2 * d(1) + d(0)) / 2; b = d(1) - d(0) - a
    if a * 25 + b * 5 + d(0) != d(5): raise ValueError('판별식');
    return a, b, d(0), d
def h070(q):
    a, b, c, _ = inK(q)
    if a == 0: rs = {-c / b}
    else: w = F(math.isqrt(int(b * b - 4 * a * c))); assert w * w == b * b - 4 * a * c; rs = {(-b + w) / (2 * a), (-b - w) / (2 * a)}
    if '양수 $k$' in q: return only([r for r in rs if r > 0])
    if '값의 곱' in q: return math.prod(rs)
    return only(rs)
def h078(q):
    a, b, c, d = inK(q)
    if '정수' in q: return extreme(q, lambda n: d(n) > 0)
    if a != 0: raise ValueError('한 토막이 아니다')
    return ('>' if b > 0 else '<', -c / b)
def h043(q):
    lo, hi = map(int, one(r'\$(-?\d+)\\le x\\le (-?\d+)\$', q).groups()); f = poly(one(r'이차함수 \$y=([^$]*)\$', q), k=0); _, b, a = coef(f, 3); h = -b / (2 * a)
    v = [f.at(t) for t in [lo, hi] + ([h] if lo <= h <= hi else [])]; M, m = max(v), min(v)
    if '최댓값과 최솟값의 합' in q and 'k' not in q: return M + m
    if '최댓값과 최솟값의 차' in q: return M - m
    g = re.search(r'최댓값이 \$(-?\d+)\$일 때, 이 범위에서 이 함수의 최솟값', q); return int(g[1]) - M + m
def h044(q):
    r1, r2 = map(int, one(r'두 근은 \$(-?\d+)\$, \$(-?\d+)\$', q).groups()); lo, hi, w, v = one(r'\$(-?\d+)\\le x\\le (-?\d+)\$에서 함수 \$f\(x\)\$의 (최댓값|최솟값)은 \$(-?\d+)\$', q).groups()
    g = lambda t: (F(t) - r1) * (F(t) - r2); h = F(r1 + r2, 2); vs = [g(t) for t in [int(lo), int(hi)] + ([h] if int(lo) <= h <= int(hi) else [])]; pick = max if w == '최댓값' else min
    a = only({F(int(v)) / e for e in vs if e != 0 and pick(F(int(v)) / e * t for t in vs) == int(v)}, '최고차항의 계수'); return a * g(int(one(r'\$f\((-?\d+)\)\$의 값', q)))
def h047(q):
    p, fac = one(r'다항식 \$([^$]*)\$[이가] \$([^$]*)\$로 인수분해', q).groups()
    if 'ax^{3}' in p:
        r = -int(one(r'^\(x([+-]\d+)\)', fac)); u, v = (poly(p, a=n).at(r) for n in (0, 1)); a = -u / (v - u); rs, k = roots(poly(p, a=a)); rs.remove(r)
        b = -only(rs, '남은 일차 인수'); c = coef(k, 3); out = a + b
    else: rs, k = roots(poly(p)); assert len(rs) == 2; c = coef(k, 3); out = -sum(rs)
    if c[2] != 1 or disc(k) >= 0: raise ValueError('이차식이 더 인수분해된다')
    return out + c[1] + c[0]
def h048(q):
    ms = dict(re.findall(r'([AB])=\\begin\{pmatrix\}(.*?)\\end\{pmatrix\}', q)); cell = {k: [[int(v) for v in r.split('&')] for r in m.split('\\\\')] for k, m in ms.items()}
    pairs = [(x, y) for r, s in zip(cell['A'], cell['B']) for x, y in zip(r, s)]; assert [len(r) for r in cell['A']] == [len(r) for r in cell['B']]
    if '$X+Y=A$, $X-Y=B$' in q: return sum(linear([[1, 1, a], [1, -1, b]])[0] for a, b in pairs)
    m = re.search(r'행렬 \$([^$X]*)\$의 모든 성분', q)
    if m: return sum(ev(m[1], A=a, B=b) for a, b in pairs)
    l, r = sides(one(r'대하여 \$([^$]*)\$를 만족시키는 행렬 \$X\$의', q)); out = F(0)
    for a, b in pairs: g = lambda x: ev(l, X=x, A=a, B=b) - ev(r, X=x, A=a, B=b); out += -g(0) / (g(1) - g(0))
    return out
def h054(q):
    l, r = sides(one(r'등식 \$([^$]*)\$', q)); p = poly(l); n = len(p.c); s = -int(one(r'\(x([+-]\d+)\)', r)); names = 'abcde'[:n]
    if re.sub(r'[+](?=[a-e])', ' ', r).split() != [f'{c}(x{-s:+d})' + (f'^{{{n-1-i}}}' if n - 1 - i > 1 else '') if i < n - 1 else c for i, c in enumerate(names)]: raise ValueError('우변의 꼴')
    c, out = p.c[:], []
    while c:  # s 로 거듭 나눈 나머지가 낮은 차수의 계수다
        acc, qn = F(0), []
        for v in reversed(c): acc = acc * s + v; qn.append(acc)
        out.append(qn.pop()); c = qn[::-1]
    return ev(one(ASK, q), **dict(zip(names, reversed(out))))
def h055(q):
    c, b, a = coef(poly(sides(one(r'이차방정식 \$([^$]*)\$의 두 근', q))[0]), 3); s, p, lead = -b / a, c / a, int(one(r'\$x\^\{2\}\$의 계수가 \$(\d+)\$', q))
    return tuple(((X - s) * (X - p) * lead).c)
def plug(q, name):
    """허근을 방정식에 그대로 넣어 실수부 · 허수부 두 식을 푼다."""
    l = sides(one(name + r'방정식 \$([^$]*)\$', q))[0]; m = one(r'한 근이 \$(-?\d+)([+-])(?:\\sqrt\{(\d+)\}|(\d*))i\$', q); u = int(m[1]); v2 = int(m[3]) if m[3] else int(m[4] or 1) ** 2
    z = Alg([0, 1], [u * u + v2, -2 * u, 1]); g = lambda a, b: ev(l, x=z, a=a, b=b).c; o, ga, gb = g(0, 0), g(1, 0), g(0, 1)
    a, b = linear([[ga[i] - o[i], gb[i] - o[i], -o[i]] for i in (0, 1)]); return ev(one(r'대하여 \$([^$]*)\$의 값', q), a=a, b=b)
def h065(q): return plug(q, '이차')
def h072(q): return plug(q, '삼차')
def h073(q):
    l = sides(one(r'이차방정식 \$([^$]*)\$', q))[0]; k = one(r'실수 \$(\w)\$의 값에 관계없이', q); hit = []; d = lambda t, a, b: disc(poly(l, a=a, b=b, **{k: t}))
    for a in (F(n, 2) for n in range(-60, 61)):
        u, v = d(0, a, 0), d(0, a, 1); b = -u / (v - u)
        if all(d(t, a, b) == 0 for t in (1, 2, 7)): hit.append((a, b))
    a, b = only(hit, '(a, b)'); return ev(one(r'대하여 \$([^$]*)\$의 값', q), a=a, b=b)
def h083(q):
    p = one(r'다항식 \$([^$]*)\$의 전개식', q); n = int(one(r'전개식에서 \$x\^\{(\d)\}\$의 계수', q)); at = lambda a: coef(poly(p, a=a), 9)[n]
    m = re.search(r'의 계수가 \$(-?\d+)\$일 때, 상수 \$a\$', q); return (int(m[1]) - at(0)) / (at(1) - at(0)) if m else at(0)
def h086(q):
    c = poly(one(r'다항식 \$([^$]*)\+k\$', q)).c; u = c[3] / 2; v = (c[2] - u * u) / 2
    if len(c) != 5 or c[4] != 1 or 2 * u * v != c[1]: raise ValueError('완전제곱식이 될 수 없다')
    k = v * v - c[0]; f = lambda m: f'({F(m[1]) ** 2 + u * int(m[1]) + v})'; return ev(re.sub(r'f\((-?\d+)\)', f, one(ASK, q)).replace('/', ''), k=k)
def h088(q):
    f, g = one(r'이차함수 \$y=([^$]*)\$의 그래프와 직선 \$y=([^$]*)\$', q).groups(); return extreme(q, lambda n: disc(poly(f) - poly(g, k=n)) < 0, 1)
def h090(q):
    want = one(r'^(실근|허근)을 갖는', q); it = re.findall(r'^([ㄱㄴㄷㄹ])\. \$([^$]*)\$$', q, re.M)
    if [k for k, _ in it] != list('ㄱㄴㄷㄹ'): raise ValueError('<보기>')
    return frozenset(k for k, e in it for l, r in [sides(e)] if (disc(poly(l) - poly(r)) < 0) == (want == '허근'))

SOLVE = {f'H1-{n[1:]}': f for n, f in list(globals().items()) if re.fullmatch(r'h\d{3}', n)}

def value(kind, s):
    s = s.strip()
    if kind == 'H1-090': return frozenset(re.findall('[ㄱㄴㄷㄹ]', s))
    s = one(r'^\$([^$]*)\$$', s)
    if kind == 'H1-012': return two(s)
    if kind == 'H1-055': l, r = sides(s); assert r == '0'; return tuple(poly(l).c)
    if kind in ('H1-015', 'H1-089'):
        m = re.fullmatch(r'(-?)(\d*)(?:\\sqrt\{(\d+)\})?', s); v = F(int(m[2] or 1)) ** 2 * int(m[3] or 1); return surd(v, -1 if m[1] else 1)
    m = re.fullmatch(r'k(<|>|\\le ?|\\ge ?)(.*)', s)
    return (m[1].strip(), ev(m[2])) if m else ev(s)
def judge(kind, truth, r, answer):
    if r['questionType'] != '객관식': return '' if value(kind, answer) == truth else '정답이 다르다'
    ch = [(l[0], value(kind, l[1:])) for l in r['content'].split('\n') if l[:1] in MARKS and l]
    if ''.join(k for k, _ in ch) != MARKS: return '보기 다섯이 아니다'
    if any(a == b for (_, a), (_, b) in combinations(ch, 2)): return '값이 같은 보기가 있다'
    hit = [k for k, v in ch if v == truth]; return '' if hit == [answer.strip()] else f'맞는 보기 {hit}'
def fakes(kind, r):
    if r['questionType'] == '객관식': return [m for m in MARKS if m != r['answer']]
    s = r['answer'].strip('$')
    if kind == 'H1-055': return [f"${s.replace('=0', '+1=0')}$", '$x^{2}=0$']
    if kind in ('H1-015', 'H1-089'): return ['$' + (s[1:] if s[0] == '-' else '-' + s) + '$', '$1$']
    if kind == 'H1-078' and s[0] == 'k': return ['$' + s.translate(str.maketrans('<>', '><')) + '$', '$' + s.replace('<', '\\le ').replace('>', '\\ge ') + '$']
    return [f'${s}+1$', f'${s}-1$']

def main():
    rows = [r for r in json.load(open(sys.argv[1], encoding='utf-8'))['rows'] if r['familyKey'].split('|')[-1] in SOLVE]
    out, pair, truths, made, rejected, seen = [], {}, {}, 0, 0, 0
    for r in rows:
        kind = r['familyKey'].split('|')[-1]; q = r['content'].split('\n①')[0]; e = {'externalId': r['externalId'], 'id': r['id'], 'faults': []}; out.append(e)
        try:
            if (kind, q) not in truths: truths[kind, q] = SOLVE[kind](q)
            t = truths[kind, q]; why = judge(kind, t, r, r['answer']); e['truth'] = str(sorted(t) if isinstance(t, frozenset) else t)[:200]
            if why: e['faults'].append(why)
            for w in fakes(kind, r):
                made += 1; bad = judge(kind, t, r, w) == ''; rejected += not bad
                if bad: e['faults'].append(f'가짜 답을 못 거름 {w}')
            n, bad = solution_chains(kind, r, q); seen += n; e['solutionEqualities'] = n
            if bad: e['faults'].append(f'해설 등식 {bad}')
            pair.setdefault((kind, r['externalId'].split('|')[-2]), []).append((q, r['solution'], r['figureSvg'], r['difficulty']))
        except Exception as x: e['faults'].append(f'검산 못 함: {type(x).__name__} {x}')
    odd = [k for k, v in pair.items() if len(set(v)) != 1]; bad = [e for e in out if e['faults']]
    summary = {'rows': len(out), 'faulty': len(bad), 'pairMismatch': odd, 'fakeAnswers': made, 'fakeRejected': rejected, 'solutionEqualities': seen}
    json.dump({**summary, 'rows': out}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(json.dumps(summary, ensure_ascii=False))
    for e in bad[:40]: print(e['externalId'], e['faults'])

if __name__ == '__main__': main()
