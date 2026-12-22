"""대체 유형 둘(H1-901 · H1-902) — 발문만 읽어 전수로 세고, 해설의 수 등식을 다시 셈한다. 엔진 코드를 읽지 않는다.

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

def equalities(s):
    n, bad = 0, []
    for t in re.findall(r'\$([^$]*=[^$]*)\$', s):
        parts = [p.replace('\\times', '*').replace(' ', '') for p in t.split('=')]
        if not all(re.fullmatch(r'[\d+*]+', p) for p in parts): continue
        n += 1
        if len({eval(p) for p in parts}) != 1: bad.append(t)
    return n, bad

rows = json.load(open(sys.argv[1], encoding='utf-8'))['rows']; out, fakes, rejected, eqs = [], 0, 0, 0
for r in rows:
    q = r['content'].split('\n①')[0]; truth = {'H1-901': h901, 'H1-902': h902}[r['familyKey'].split('|')[-1]](q); faults = []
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
