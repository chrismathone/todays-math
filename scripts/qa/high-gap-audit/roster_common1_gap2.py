"""공통수학1 기출 보강 2차 30유형(590행)의 판정 명부와, 1차 250행을 합친 840행 재집계.

    python3 -I scripts/qa/high-gap-audit/roster_common1_gap2.py <rows.json> <replay.json> <verify-gap2.json> <origin.json> <1차 전수-판정.json> <출력 폴더>

1차 판정은 읽기만 한다. 판정의 뜻은 roster_common1.py 와 같고, 사유가 «개념»뿐인 행은 «개념만»으로 따로 센다.
DB 에 붙지 않고 아무것도 승인하지 않는다.
"""
import csv, hashlib, json, os, re, sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
CONCEPT = {c['id']: c for c in json.load(open(os.path.join(HERE, 'concepts_common1.json'), encoding='utf-8'))['concepts']}
S = lambda *xs: [f'10공수1-{x}' for x in xs]
# 유형: (차시 코드, 성취기준, 능력 영역 제안, 능력 근거, 핵심 개념, 보조 · 선수 개념)
T = {
 'H1-002': ('HC10109', S('01-02'), 'problem_solving', '제곱식으로 나눈 나머지를 이용해 삼차식으로 나눈 나머지의 꼴을 세우고 남은 상수를 함숫값으로 정한다', ['h1-01-10-c3'], ['h1-01-10-c1']),
 'H1-003': ('HC10209', S('02-03'), 'calculation', '대칭식을 두 근의 합과 곱으로 고쳐 셈한다', ['h1-02-09-c1'], []),
 'H1-007': ('HC10104', S('01-01'), 'calculation', '세제곱의 합에서 두 수의 곱을 구해 다른 대칭식의 값을 셈한다', ['h1-01-04-c2', 'h1-01-04-c1'], []),
 'H1-008': ('HC10302', S('03-02', '03-01'), 'problem_solving', '배수 조건을 끝자리의 조건으로 바꾸고 0이 드는 경우를 나누어 센다', ['h1-03-02-c2'], ['h1-03-01-c1']),
 'H1-009': ('HC10225', S('02-10'), 'problem_solving', '절댓값 안이 0이 되는 두 수로 구간을 셋으로 나누어 풀고 해를 합친다', ['h1-02-25-c1'], []),
 'H1-012': ('HC10101', S('01-01'), 'calculation', '두 다항식의 실수배를 동류항끼리 더하고 뺀다', ['h1-01-01-c2'], ['h1-01-01-c1']),
 'H1-015': ('HC10220', S('02-08'), 'problem_solving', '이차식을 두 일차식의 곱으로 고쳐 경우마다 연립하고 해를 견준다', ['h1-02-20-c1'], []),
 'H1-018': ('HC10303', S('03-03', '03-02'), 'calculation', '순열과 조합의 수를 n의 식으로 고쳐 이차방정식을 푼다', ['h1-03-03-c1'], []),
 'H1-019': ('HC10301', S('03-01'), 'understanding', '소인수의 지수를 택하는 일로 약수를 세는 곱의 법칙을 쓴다', ['h1-03-01-c2'], []),
 'H1-023': ('HC10301', S('03-01'), 'understanding', '합이 되는 값마다 겹치지 않게 나누어 합의 법칙으로 센다', ['h1-03-01-c1'], []),
 'H1-026': ('HC10205', S('02-01'), 'calculation', '음수의 제곱근을 i로 고쳐 곱하고 나눈다', ['h1-02-05-c1'], []),
 'H1-028': ('HC10213', S('02-06'), 'problem_solving', '둘레의 길이를 한 변수의 이차식으로 나타내고 범위 안에서 최댓값을 구한다', ['h1-02-13-c1'], []),
 'H1-036': ('HC10214', S('02-07', '02-03'), 'problem_solving', '사차식을 인수분해해 허근을 주는 이차방정식을 골라내고 대칭식의 값을 구한다', ['h1-02-14-c1'], ['h1-02-09-c1', 'h1-02-08-c1']),
 'H1-037': ('HC10208', S('02-02'), 'calculation', '허근을 갖는 조건을 판별식의 부호로 옮겨 정수의 범위를 정한다', ['h1-02-08-c1'], []),
 'H1-043': ('HC10212', S('02-06'), 'understanding', '꼭짓점이 범위에 드는지 가려 함숫값을 견준다', ['h1-02-12-c1'], []),
 'H1-044': ('HC10212', S('02-06', '02-04'), 'reasoning', '범위에서의 최댓값이나 최솟값이 어디에서 생기는지로 최고차항의 계수의 부호를 가린다', ['h1-02-12-c1'], []),
 'H1-047': ('HC10113', S('01-03', '01-02'), 'calculation', '인수정리로 일차식 인수를 찾고 남은 이차식을 구한다', ['h1-01-13-c1'], ['h1-01-10-c2']),
 'H1-048': ('HC10402', S('04-02'), 'calculation', '행렬의 식을 정리하고 같은 자리의 성분끼리 셈한다', ['h1-04-02-c1', 'h1-04-02-c3'], []),
 'H1-054': ('HC10107', S('01-02'), 'understanding', '항등식에 알맞은 수를 넣어 묻는 값을 바로 구한다', ['h1-01-07-c2'], ['h1-01-07-c1']),
 'H1-055': ('HC10210', S('02-03'), 'calculation', '두 근의 합과 곱을 새 두 근으로 하여 이차방정식을 세운다', ['h1-02-10-c1'], ['h1-02-09-c1']),
 'H1-065': ('HC10209', S('02-03', '02-01'), 'understanding', '켤레복소수도 근임을 써서 두 근의 합과 곱에서 계수를 구한다', ['h1-02-09-c1'], ['h1-02-03-c1']),
 'H1-070': ('HC10211', S('02-04', '02-05'), 'calculation', '한 점에서 만나는 조건을 판별식이 0인 조건으로 옮긴다', ['h1-02-11-c1'], ['h1-02-08-c1']),
 'H1-072': ('HC10217', S('02-07', '02-01'), 'problem_solving', '켤레근과 남은 한 실근으로 삼차방정식의 계수를 정한다', [], ['h1-02-03-c1']),
 'H1-073': ('HC10208', S('02-02', '01-02'), 'reasoning', '모든 k에 대하여 판별식이 0이라는 조건을 k에 대한 항등식으로 읽는다', ['h1-02-08-c1'], ['h1-01-07-c1']),
 'H1-078': ('HC10211', S('02-04', '02-05'), 'calculation', '두 점에서 만나는 조건을 판별식의 부호로 옮긴다', ['h1-02-11-c1'], ['h1-02-08-c1']),
 'H1-083': ('HC10102', S('01-01'), 'calculation', '전개식 전체를 구하지 않고 그 차수가 나오는 곱만 골라 더한다', ['h1-01-02-c2'], []),
 'H1-086': ('HC10112', S('01-03'), 'problem_solving', '합이 같은 두 상수끼리 짝지어 공통부분을 만들고 완전제곱식이 되는 상수를 정한다', ['h1-01-12-c1'], []),
 'H1-088': ('HC10211', S('02-05'), 'problem_solving', '두 식을 연립한 이차방정식이 실근을 갖지 않을 조건에서 자연수의 개수를 센다', ['h1-02-11-c2'], ['h1-02-08-c1']),
 'H1-089': ('HC10220', S('02-08'), 'problem_solving', '이차식을 두 일차식의 곱으로 고쳐 경우마다 연립하고 해를 견준다', ['h1-02-20-c1'], []),
 'H1-090': ('HC10208', S('02-02'), 'understanding', '식을 정리해 방정식마다 판별식의 부호를 가린다', ['h1-02-08-c1'], []),
}
DOMAIN = lambda lesson: json.load(open(os.path.join(HERE, 'concepts_common1.json'), encoding='utf-8'))['domains'][lesson[:5]]
stem = lambda r: r['content'].split('\n①')[0]

def structure(k, q, s):
    """수만 바꾼 것을 한 갈래로 묶는다."""
    if k == 'H1-003': return re.search(r'할 때, \$([^$]*)\$의 값', q)[1]
    if k == 'H1-007': return re.sub(r'[a-z]', '#', re.search(r'일 때, \$([^$]*)\$의 값', q)[1]) + (' (차)' if re.search(r'일 때, \$\w[^$]*-', q) else '')
    if k == 'H1-018': return 'P와 C' if q.count('\\mathrm{P}_{2}+') and '_{n}\\mathrm{P}' in q else 'n개와 n+k개의 조합' if len(re.findall(r'_\{n[^}]*\}\\mathrm\{C\}', q)) > 1 else '상수와 한 항' if '_{n}' in q else '한 항'
    if k == 'H1-019': return '공약수' if '공약수' in q else '짝수 · 홀수' if re.search('짝수|홀수', q) else '배수인 약수'
    if k == 'H1-023': return '두 배수 중 하나' if '또는' in q else '한 배수'
    if k == 'H1-028': return '두 포물선' if q.count('이차함수 $y=') > 1 else '한 꼭짓점이 원점' if 'OABC' in q else '축이 y축' if '사분면' in q else '축이 y축이 아님'
    if k == 'H1-036': return re.sub(r'\\\w+', '#', re.search(r'할 때, \$([^$]*)\$의 값', q)[1])
    if k == 'H1-037': return '이차항이 지워짐' if re.search(r'm\^\{2\}', q) else '일차'
    if k == 'H1-043': return '합 · 차' if '최댓값과 최솟값의' in q else '미정 상수'
    if k == 'H1-047': return '미정 계수' if 'ax^{3}' in q else '두 근 찾기'
    if k == 'H1-048': return 'X+Y, X-Y' if 'X-Y' in q else 'X의 방정식' if 'X' in q else '바로 셈'
    if k == 'H1-054': return '두 번 넣기' if len(re.findall(r'양변에 \$x=', s)) > 1 else '한 번 넣기'
    if k == 'H1-070': return 'k의 이차방정식' if '또는' in s else 'k의 일차방정식'
    if k == 'H1-078': return '정수의 최대 · 최소' if '정수' in q else '범위'
    if k == 'H1-083': return '미정 계수' if '상수 $a$' in q else '세 식의 곱' if q.count(')(') > 1 else '두 식의 곱'
    if k == 'H1-088': return '기울기가 미정' if re.search(r'직선 \$y=[^$]*kx', q) else '절편이 미정'
    if k in ('H1-015', 'H1-089'): return '이차식의 인수분해 뒤 해 견주기'  # 두 유형은 묻는 식만 다른 같은 풀이다.
    if k == 'H1-090': return q[:2]
    return '한 갈래'

def judge(k, r, rep, ver, org, q, st):
    v, d, s, fix, root = rep['variant'], r['difficulty'], r['solution'], [], []
    if rep['replayFaults']: fix.append('재현: ' + ', '.join(rep['replayFaults']))
    if ver['faults']: root.append('검산: ' + ', '.join(ver['faults']))
    fix += ['표기: ' + x for x in rep['notationFaults']]
    if k == 'H1-007' and v == 6: root.append('중복: v3과 두 수의 합 · 세제곱의 합 · 묻는 것 · 답(31)이 같고 문자만 다르다')
    if k == 'H1-086' and v == 6: fix.append('중복: v4와 주어진 다항식이 같고 묻는 값만 다르다. 한 시험지에 함께 두면 서로 답을 알려 준다')
    if k == 'H1-078' and v == 3: fix.append('원작성: 같은 차시 교과서 문항(tb-retry-v1:69b7c72d…)의 식에서 상수항에 -1만 더한 꼴이다')
    if k == 'H1-002': fix.append('범위: 풀이의 핵심인 «이차 이상의 식으로 나눈 나머지»는 나머지와 인수정리(2)(HC10110)의 개념인데 (1)(HC10109)에 놓였다')
    if k == 'H1-072': fix.append('범위: 삼차방정식의 근과 계수의 관계를 공식으로 썼다. 준비표가 «일반 고차 Vieta 강제 금지»로 둔 차시라 인수분해나 항등식으로 푸는 해설이 필요하다')
    why = None
    if k == 'H1-003' and d == '기본': why = '대칭식의 변형과 근과 계수의 관계를 잇는 두 단계라 응용인데, 이차항의 계수가 1이라는 까닭만으로 기본이다'
    if k == 'H1-055' and d == '기본': why = '근과 계수의 관계와 방정식 세우기를 잇는 두 단계라 응용인데, 이차항의 계수가 1이라는 까닭만으로 기본이다'
    if k == 'H1-007' and d == '심화하': why = '심화하 근거가 네제곱의 합을 묻는 것뿐이고 풀이의 갈래는 응용과 같다'
    if k == 'H1-008' and d == '응용': why = '세 자리 수라 셈이 짧을 뿐 경우를 나누는 풀이가 심화하로 둔 네 자리 수와 같다'
    if k == 'H1-009' and d == '심화하': why = '심화하 근거가 절댓값 앞의 계수뿐이고 구간을 셋으로 나누는 풀이는 응용과 같다'
    if k == 'H1-036' and d == '심화하': why = '심화하 근거가 세제곱의 합을 묻는 것뿐이고 풀이는 응용과 같다'
    if k == 'H1-047' and d == '심화하': why = '심화하 근거가 주어진 인수로 미정 계수 하나를 먼저 구하는 것뿐이라 이어진 두 단계의 응용이다'
    if k == 'H1-073' and d == '심화하': why = '심화하 근거가 k의 계수가 1이 아닌 것뿐이고 풀이는 응용과 같다'
    if k == 'H1-028' and d == '심화중': why = '심화중 근거 없음. 개념 통합이나 경우의 완전한 분류 없이 차례로 셈하면 답이 나온다'
    if why: fix.append('난도: ' + why)
    if k == 'H1-019' and v == 2: fix.append('해설: 마지막 줄이 «구하는 개수는 4=4»라 식이 뜻을 잃고, 하나만 택하는데 «곱한 수»라고 적었다')
    if k == 'H1-048': fix.append('해설: 이 차시의 핵심인 성분끼리의 셈을 보이지 않고 결과 행렬만 적었다' + ('. 합에서 성분 0도 빠졌다' if v == 5 else ''))
    if k in ('H1-036', 'H1-047'): fix.append('해설: 일차식 인수를 찾은 근거인 함숫값의 셈과 조립제법으로 나눈 몫의 과정을 결과만 적었다')
    if r['questionType'] == '객관식' and org == '적재기': fix.append('오답: 적재기가 정답의 수를 기계로 바꿔 지은 오답이라 어떤 실수나 오개념에서 나왔는지 근거가 없다')
    miss = [c for c in T[k][4] + T[k][5] if CONCEPT[c]['state'] != 'registered']
    if k == 'H1-018' and '\\mathrm{P}' in q: miss.append('h1-03-02-c1')
    if miss: fix.append('개념: 등록된 개념 ID가 없다 (' + ', '.join(f"{CONCEPT[c]['term']} {c} {'등록 중' if CONCEPT[c]['state'] == 'pending' else '등록 요청'}" for c in miss) + ')')
    return fix, root

def main():
    rows, replay, verify, origin, first = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:6]); out = sys.argv[6]; os.makedirs(out, exist_ok=True)
    rep = {x['externalId']: x for x in replay['rows']}; ver = {x['externalId']: x for x in verify['rows']}; old = {x['externalId']: x for x in first['rows']}; res = []
    new = [r for r in rows['rows'] if r['externalId'] not in old]; assert len(new) == 590 and len(old) == 250 and len(rows['rows']) == 840
    now = {r['externalId']: r for r in rows['rows']}
    # 1차 행이 그때 그대로인지 — 재현 지문으로 본다.
    drift = [i for i, x in old.items() if rep[i]['rowDigest'] != x['rowDigest']]; assert not drift, drift[:3]
    for r in new:
        k = r['familyKey'].split('|')[-1]; e = rep[r['externalId']]; q = stem(r); st = structure(k, q, r['solution']); t = T[k]
        fix, root = judge(k, r, e, ver[r['externalId']], origin.get(r['externalId']), q, st)
        res.append({'verdict': '근본' if root else '보완' if fix else '후보', 'conceptOnly': not root and bool(fix) and all(x.startswith('개념') for x in fix), 'externalId': r['externalId'], 'problemId': r['id'], 'type': k, 'typeKey': e['typeKey'],
          'typeLabel': r['metadata']['details'].get('typeLabel'), 'seed': e['seed'], 'variant': e['variant'], 'familyKey': r['familyKey'], 'grade': r['grade'], 'section': r['section'], 'lessonCode': t[0], 'unitId': r['unitId'], 'difficulty': r['difficulty'], 'questionType': r['questionType'],
          'actualFormat': e['format']['actualFormat'], 'formatDigest': e['format']['actualFormatDigest'], 'rowDigest': e['rowDigest'], 'questionGroupKey': r['questionGroupKey'], 'directUseAllowed': r['directUseAllowed'],
          'structure': st, 'achievementStandards': t[1], 'contentDomainProposal': DOMAIN(t[0]), 'abilityDomainProposal': t[2], 'abilityEvidence': t[3],
          'concepts': [{'id': c, 'term': CONCEPT[c]['term'], 'role': role} for role, xs in (('target', t[4]), ('supporting', t[5])) for c in xs], 'partialCredit': '해당 없음(서술형 아님)', 'reasons': root + fix})
    def tally(xs, ok):
        seen = {}
        for x in sorted(xs, key=lambda x: (x['type'], x['variant'], x['questionType'] != '단답형')):
            key = ('H1-015' if x['type'] == 'H1-089' else x['type'], x['structure'])
            if ok(x) and key not in seen: seen[key] = x['externalId']
        return seen
    cand = lambda x: x['verdict'] == '후보'
    rep1 = set(tally(res, cand).values())
    for x in res: x['countable'] = x['externalId'] in rep1
    res.sort(key=lambda x: (x['type'], x['variant'], x['questionType']))
    G = lambda k: (lambda x: x[k])
    base = [('판정', G('verdict')), ('외부ID', G('externalId')), ('문항ID', G('problemId')), ('유형', G('type')), ('유형 이름', G('typeLabel')), ('차시', G('section')), ('차시코드', G('lessonCode')), ('난이도', G('difficulty')), ('형식', G('questionType')), ('풀이 갈래', G('structure'))]
    def table(name, xs, cols):
        with open(os.path.join(out, name), 'w', encoding='utf-8-sig', newline='') as f: w = csv.writer(f); w.writerow([c for c, _ in cols]); w.writerows([[g(x) for _, g in cols] for x in xs])
    good, bad = [x for x in res if cand(x)], [x for x in res if not cand(x)]
    table('후보-명부.csv', good, base + [('산입 대표', lambda x: 'Y' if x['countable'] else ''), ('단원ID', G('unitId')), ('실제 형식', G('actualFormat')), ('형식 지문', G('formatDigest')), ('재현 지문', G('rowDigest'))])
    table('제외-보완-명부.csv', bad, base + [('개념만', lambda x: 'Y' if x['conceptOnly'] else ''), ('조치 제안', lambda x: '신규 출제에서 영구 제외' if x['verdict'] == '근본' else '신규 출제 차단 후 고쳐서 다시 검수'), ('사유', lambda x: ' / '.join(x['reasons']))])
    dump = lambda name, v: json.dump(v, open(os.path.join(out, name), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    keep = ('externalId', 'familyKey', 'unitId', 'difficulty', 'questionType', 'formatDigest', 'rowDigest')
    snap = hashlib.sha256('\n'.join(sorted(x['externalId'] + x['rowDigest'] for x in res)).encode()).hexdigest()
    dump('전수-판정.json', {'capturedAt': rows['capturedAt'], 'snapshotDigest': snap, 'formatRuleVersionOfCode': replay['version'], 'rows': res})
    dump('후보-연결-목록.json', [{k: x[k] for k in keep} for x in good])
    both = list(old.values()) + res; dump('후보-연결-목록-840.json', [{k: x[k] for k in keep} for x in both if cand(x)])
    concept = lambda x: cand(x) or (x['verdict'] == '보완' and all(y.startswith('개념') for y in x['reasons']))
    stems = lambda xs: len({(x['type'], x['variant']) for x in xs}); names = {'1차 250': list(old.values()), '2차 590': res, '전체 840': both}; summ = {}
    for n, xs in names.items():
        c = Counter(x['verdict'] for x in xs); summ[n] = {'후보': c['후보'], '보완': c['보완'], '근본': c['근본'], '후보 발문': stems([x for x in xs if cand(x)]), '산입 권고': len(tally(xs, cand)), '개념만 모자란 보완': sum(concept(x) and not cand(x) for x in xs),
          '개념 등록 뒤 후보': sum(map(concept, xs)), '개념 등록 뒤 산입': len(tally(xs, concept)), '사유별 행(겹침 있음)': Counter(t for x in xs for t in {y.split(':')[0] for y in x['reasons']}), '지금 신규 출제가 열려 있는 후보 아닌 행': sum(now[x['externalId']]['directUseAllowed'] and not cand(x) for x in xs)}
    dump('재집계-840.json', summ); print(json.dumps(summ, ensure_ascii=False, indent=1))
    by = defaultdict(list)
    for x in res: by[x['type']].append(x)
    for k, xs in sorted(by.items()):
        c = Counter(x['verdict'] for x in xs); d = dict(Counter(x['difficulty'] for x in xs)); st = dict(Counter(x['structure'] for x in xs if x['questionType'] == '단답형' or k == 'H1-090'))
        print(f"| {k} | {xs[0]['typeLabel']} | {xs[0]['lessonCode']} | {len(xs)} | {d} | {st} | {c['후보']} | {sum(x['conceptOnly'] for x in xs)} | {c['보완'] - sum(x['conceptOnly'] for x in xs)} | {c['근본']} | {sum(x['countable'] for x in xs)} |")

if __name__ == '__main__': main()
