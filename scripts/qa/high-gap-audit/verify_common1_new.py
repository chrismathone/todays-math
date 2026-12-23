"""대체 유형 다섯(H1-901 ~ H1-905) — 발문만 읽어 전수로 세고, 해설의 수 등식을 다시 셈한다. 엔진 코드를 읽지 않는다.

    python3 -I scripts/qa/high-gap-audit/verify_common1_new.py <rows.json> <출력 json>

해설은 가운데 자리로 나누거나 점마다 더한다. 여기서는 세 자리 수를 모두 적어 보고, 이동은 한 걸음씩 전부 따라간다.
"""
import json, re, sys
from itertools import product

def h901(q):
    head, _, tail = q.partition('중에서 중복'); ds = [int(x) for x in re.findall(r'\$(\d)\$', head)]
    m = re.search(r'숫자의 (차|합|곱)[이가] 모두 \$(\d+)\$ (이상|이하)인', tail); f = {'차': lambda a, b: abs(a - b), '합': lambda a, b: a + b, '곱': lambda a, b: a * b}[m[1]]; k = int(m[2])
    ok = lambda a, b: f(a, b) >= k if m[3] == '이상' else f(a, b) <= k
    return sum(ok(a, b) and ok(b, c) for a, b, c in product(ds, repeat=3))

def h902(q):
    steps = []
    for l in re.findall(r'^\([가-다]\) (.*)$', q, re.M):
        r, u = re.search(r'오른쪽으로 \$(\d)\$', l), re.search(r'위쪽으로 \$(\d)\$', l); steps.append((int(r[1]) if r else 0, int(u[1]) if u else 0))
    assert len(steps) == 3
    last = q.split('출발하여')[1]; pts = [(int(a), int(b)) for a, b in re.findall(r'\$\((\d+),~(\d+)\)\$', last)]; goal = pts[-1]
    shut = pts[0] if '지나지 않고' in last else None; must = pts[0] if re.search(r'[을를] 지나 점', last) else None
    assert (len(pts) == 2) == bool(shut or must)
    def go(p, seen):
        if p == shut or p[0] > goal[0] or p[1] > goal[1]: return 0
        seen = seen or p == must
        return int(seen or must is None) if p == goal else sum(go((p[0] + a, p[1] + b), seen) for a, b in steps)
    return go((0, 0), False)

def near(x):
    n = round(x)
    if abs(x - n) > 1e-6: raise ValueError(f'정수가 아니다 {x}')
    return n
def zeros(f, lo, hi, n=20000):
    """부호가 바뀌는 자리를 모두 찾아 이분한다."""
    out, xs = [], [lo + (hi - lo) * i / n for i in range(n + 1)]
    for a, b in zip(xs, xs[1:]):
        if f(a) == 0: out.append(a); continue
        if f(a) * f(b) >= 0: continue
        for _ in range(80):
            m = (a + b) / 2; a, b = (a, m) if f(a) * f(m) <= 0 else (m, b)
        out.append(a)
    return out

def h903(q):
    # 해설은 완전제곱식으로 묶는다. 여기서는 b=s-a 를 넣고 a 를 수로 찾아 묻는 식에 그대로 넣는다.
    s, sg, V = re.search(r'\$a\+b=(-?\d+)\$, \$\(a\^\{2\}([+-])1\)\(b\^\{2\}[+-]1\)=(-?\d+)\$', q).groups(); s, V, e = int(s), int(V), int(sg + '1')
    assert '부호가 서로 다른 두 실수' in q; k = int(re.search(r'\$a\^\{(\d)\}\+b\^\{\1\}\$의 값', q)[1])
    ans = {near(a ** k + (s - a) ** k) for a in zeros(lambda a: (a * a + e) * ((s - a) ** 2 + e) - V, -30.0137, 30.0211) if a * (s - a) < 0}
    assert len(ans) == 1, ans; return ans.pop()

def h904(q):
    # 해설은 근과 계수의 관계를 쓴다. 여기서는 만나는 점의 x좌표를 근의 공식으로 구해 길이를 잰다.
    gap = lambda a, b, c: (b * b - 4 * a * c) ** .5 / a
    m = re.search(r'\$y=x\^\{2\}([+-]\d*)x([+-]\d+)?\$', q)
    if m:
        b, c, r = int(m[1]) if re.search(r'\d', m[1]) else int(m[1] + '1'), int(m[2] or 0), int(re.search(r'CD\}=(\d)\\overline\{AB\}', q)[1])
        ks = zeros(lambda k: gap(1, b, c - k) - r * gap(1, b, c), 0.00137, 200.0211)
    else:
        L = int(re.search(r'\$y=(\d)x\^\{2\}\+ax\+b\$', q)[1]); p, d = map(int, re.search(r'두 점 사이의 거리가 \$(\d+)\$이고.*거리가 \$(\d+)\$이다', q).groups()); ks = []
        for a in (0, 1, 5, -7):  # a 를 무엇으로 두어도 k 가 같아야 답이 하나로 정해진다
            b = (a * a - (L * p) ** 2) / (4 * L); ks += zeros(lambda k: gap(L, a, b - k) - d, 0.00137, 200.0211)
        assert len(ks) == 4
    ans = {near(k) for k in ks}; assert len(ans) == 1, ans; return ans.pop()

def h905(q):
    # 인수분해하지 않고 n 을 차례로 넣어 소수인지 본다.
    c2, c0 = map(int, re.search(r'\$n\^\{4\}([+-]\d+)n\^\{2\}\+(\d+)\$의 값이 소수', q).groups())
    prime = lambda v: v > 1 and all(v % d for d in range(2, int(v ** .5) + 1))
    hit = [(n, v) for n in range(1, 400) for v in [n ** 4 + c2 * n * n + c0] if prime(v)]
    assert len(hit) == 1 and '$n+p$의 값' in q, hit; return sum(hit[0])

def equalities(s):
    n, bad = 0, []
    for t in re.findall(r'\$([^$]*=[^$]*)\$', s):
        parts = [re.sub(r'\^\{(\d)\}', r'**\1', p.replace('\\times', '*').replace(' ', '')) for p in t.split('=')]
        parts = [p for p in parts if re.fullmatch(r'[\d+*()\-]+', p) and not re.search(r'\d\(|\)\(|\)\d', p)]
        if len(parts) < 2: continue
        n += 1
        if len({eval(p) for p in parts}) != 1: bad.append(t)
    return n, bad

rows = json.load(open(sys.argv[1], encoding='utf-8'))['rows']; out, fakes, rejected, eqs = [], 0, 0, 0
for r in rows:
    q = r['content'].split('\n①')[0]; truth = {'H1-901': h901, 'H1-902': h902, 'H1-903': h903, 'H1-904': h904, 'H1-905': h905}[r['familyKey'].split('|')[-1]](q); faults = []
    ch = dict(re.findall(r'^([①②③④⑤]) \$(-?\d+)\$$', r['content'], re.M))
    val = lambda a: int(ch[a]) if ch else int(a.strip('$'))
    if ch and (len(ch) != 5 or len({int(v) for v in ch.values()}) != 5): faults.append('보기가 다섯이 아니거나 겹친다')
    if val(r['answer']) != truth: faults.append(f'정답이 다르다: 전수 {truth}')
    for w in ([m for m in ch if m != r['answer']] if ch else [f'${truth + 1}$', f'${truth - 1}$']): fakes += 1; rejected += val(w) != truth
    n, bad = equalities(r['solution']); eqs += n
    if bad: faults.append(f'해설 등식 {bad}')
    out.append({'externalId': r['externalId'], 'truth': str(truth), 'solutionEqualities': n, 'faults': faults})
json.dump({'rows': out, 'fakeAnswers': fakes, 'fakeRejected': rejected}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'rows': len(out), 'faulty': [x for x in out if x['faults']], 'fakeAnswers': fakes, 'fakeRejected': rejected, 'solutionEqualities': eqs}, ensure_ascii=False))
