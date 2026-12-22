"""공통수학1 보강 13유형의 후보 명부 — 재현(replay.ts) · 검산(verify_common1.py) 결과에 사람이 읽은 판정을 얹는다.

    python3 -I scripts/qa/high-gap-audit/roster_common1.py <rows.json> <replay.json> <verify.json> <출력 폴더>

판정: 후보 / 보완(고치면 되살릴 수 있음) / 근본(같은 문항이 이미 있어 되살릴 까닭이 없음). 사유가 하나라도 있으면 후보가 아니다.
DB 에 붙지 않고 아무것도 승인하지 않는다.
"""
import csv, hashlib, json, os, re, sys
from collections import Counter, defaultdict

# 유형: (차시 코드, 성취기준, 내용 영역 제안, 능력 영역 제안, 능력 근거, 핵심 개념, 선수 개념). 개념 ID 가 None 이면 등록된 ID 가 없다.
CR, DP = 'change_relation', 'data_possibility'
T = {
 'H1-011': ('HC10303', ['10공수1-03-03', '10공수1-03-02'], DP, 'calculation', '순열의 수와 조합의 수를 정의대로 셈해 더한다', [('조합', 'h1-03-03-c1'), ('순열', None)], []),
 'H1-022': ('HC10107', ['10공수1-01-02'], CR, 'reasoning', '항등식에 1과 -1을 넣은 두 식을 더하거나 빼서 홀수 · 짝수 차수의 계수만 남긴다', [('수치대입법', 'h1-01-07-c2'), ('항등식', 'h1-01-07-c1')], []),
 'H1-024': ('HC10301', ['10공수1-03-01'], DP, 'problem_solving', '쓰는 색의 수를 같은 색을 칠하는 영역의 쌍으로 바꾸어 센다', [('곱의 법칙', 'h1-03-01-c2'), ('합의 법칙', 'h1-03-01-c1')], []),
 'H1-025': ('HC10218', ['10공수1-02-07', '10공수1-02-01'], CR, 'reasoning', '세제곱하면 1 또는 -1이 되는 성질로 이어진 세 항의 합이 0임을 끌어내 남는 항을 정한다', [('허근의 성질', None)], []),
 'H1-027': ('HC10301', ['10공수1-03-01'], DP, 'reasoning', '식의 홀짝을 문자마다의 홀짝 조건으로 바꾸고 겹치지 않는 경우로 나누어 센다', [('곱의 법칙', 'h1-03-01-c2'), ('합의 법칙', 'h1-03-01-c1')], []),
 'H1-029': ('HC10218', ['10공수1-02-07', '10공수1-02-01'], CR, 'reasoning', '지수를 3으로 나눈 나머지로 항을 나누어 분수식을 간단히 한다', [('허근의 성질', None)], []),
 'H1-032': ('HC10303', ['10공수1-03-03'], DP, 'problem_solving', '세 점을 택하는 전체에서 한 직선 위의 세 점을 방향마다 찾아 뺀다', [('조합', 'h1-03-03-c1'), ('조건이 있는 조합의 수', 'h1-03-03-c2')], []),
 'H1-045': ('HC10110', ['10공수1-01-02'], CR, 'problem_solving', '나누어떨어지는 조건을 함숫값이 같다는 조건으로 바꾸고 인수정리로 식을 세워 남은 상수를 정한다', [('인수정리', 'h1-01-10-c2'), ('나머지정리', 'h1-01-10-c1')], []),
 'H1-046': ('HC10218', ['10공수1-02-07', '10공수1-02-01'], CR, 'understanding', '허근과 켤레복소수의 성질로 등식마다 참과 거짓을 가린다', [('허근의 성질', None)], [('켤레복소수의 성질', None)]),
 'H1-056': ('HC10204', ['10공수1-02-01'], CR, 'reasoning', '거듭제곱이 여덟 개마다 되풀이됨을 찾아 남는 항만 더한다', [('거듭제곱의 순환', None)], [('복소수의 나눗셈', None)]),
 'H1-067': ('HC10303', ['10공수1-03-03', '10공수1-03-02', '10공수1-02-03'], DP, 'problem_solving', '근과 계수의 관계로 순열의 수와 조합의 수를 구하고 두 수의 비에서 n, r을 정한다', [('조합', 'h1-03-03-c1'), ('순열', None)], [('이차방정식의 근과 계수의 관계', 'h1-02-09-c1')]),
 'H1-071': ('HC10230', ['10공수1-02-11'], CR, 'reasoning', '정수인 해의 개수에서 거꾸로 경계 a의 범위를 정하고 양 끝값의 포함 여부를 가린다', [('연립이차부등식의 정수인 해', 'h1-02-30-c2'), ('연립이차부등식', 'h1-02-30-c1')], [('이차부등식의 해', 'h1-02-26-c1')]),
 'H1-082': ('HC10104', ['10공수1-01-01'], CR, 'understanding', '물은 분수식을 세 문자의 합 · 두 문자끼리의 곱의 합 · 곱으로 고쳐 쓴다', [('곱셈공식의 변형', None)], []),
}
# 난도 잣대: «고등-10만문항-난도와-다양성-품질기준.md»의 다섯 단계 + D-115 ⑷⑥(순방향으로만 셈해 답이 나오면 심화중이 아니다).
D115 = '개념 통합이나 경우의 완전한 분류 없이 차례로 셈하면 답이 나온다'
# 엔진이 실수에서 나온 오답을 직접 준 유형. 나머지 객관식의 오답은 적재기가 정답에 ±1, ±10, ×2 따위를 해 지은 수다.
# H1-046은 <보기> 조합이라 오답이 곧 참 · 거짓을 잘못 가린 결과다.
MISTAKE_BASED = {'H1-046', 'H1-056', 'H1-071'}
def structure(kind, v, r):
    """수만 바꾼 것을 한 갈래로 묶는 열쇠. 발문의 겉말(던지는 방법 · 방정식 표기)과 형식은 보지 않는다."""
    q, s = r['content'].split('\n①')[0], r['solution']
    if kind == 'H1-022':
        i = [int(x) for x in re.findall(r'a_\{(\d+)\}', re.search(r'할? ?때, \$([^$]*)\$의 값', q)[1])]
        return ('홀' if 1 in i else '짝') + ('+상수항' if 1 in i and 0 in i else '-상수항' if 1 not in i and 0 not in i else '')
    if kind == 'H1-024': return '색 수를 지정' if '색만' in q else '색 수의 합' if '또는 $4$' in q else '전부 또는 일부'
    if kind == 'H1-025': return '개수' if '만족시키는' in q else '교대합' if '-\\omega' in q else 'aω+b' if 'a\\omega+b' in q else '합'
    if kind == 'H1-027': return re.search(r'할 때, \$([^$]*)\$의 값이', q)[1]
    if kind == 'H1-029': return '분자에 거듭제곱' if '{\\omega' in q else '분자가 상수'
    if kind == 'H1-032':
        d = len(re.findall(r'^(?:가로|세로|비스듬한) 방향', s, re.M)); return f'겹치는 방향 {d}'
    if kind == 'H1-045': return '세 함숫값이 같음' if '이 값을 $k$라' in s else '연립'
    if kind == 'H1-046': return '/'.join(sorted(re.sub(r'\d+', '#', x.split('=')[0]) for x in re.findall(r'^[ㄱㄴㄷㄹ]\. (.*)$', q, re.M)))
    if kind == 'H1-056': return ('역수 ' if 'dfrac{1}{z}' in q else '') + '나머지 ' + re.search(r'\\times \d+\+(\d)\$', s)[1]
    if kind == 'H1-067': return 'r=' + re.search(r'즉 \$r=(\d)', s)[1]
    if kind == 'H1-071':
        op = re.search(r'\\\\.*?(\\le|\\ge|<|>) ?0', q.split('cases}')[1])[1]; return op + (' 절댓값' if '|x' in q else '')
    if kind == 'H1-082': return '이웃합 분수' if 'y+z}{x' in q else '두 문자 곱의 역수' if '{xy}' in q else '역수'
    return '한 갈래'

def judge(kind, v, r, rep, ver, st):
    fix, root = [], []
    if rep['replayFaults']: fix.append('재현: ' + ', '.join(rep['replayFaults']))
    if ver['faults']: root.append('검산: ' + ', '.join(ver['faults']))
    fix += ['표기: ' + x for x in rep['notationFaults']]
    d = r['difficulty']
    if kind == 'H1-024':
        fix.append('범위: 경우의 수 차시(HC10301)인데 해설이 다음 차시에서 배우는 순열 기호 · 계승으로 센다')
        if v == 8: root.append('중복: v4와 발문 · 답이 같고, 그림도 이웃 관계가 이름만 바뀐 같은 꼴이다')
        if v == 1: root.append('원작성: 교과서 문항 tb-5460a4dcd6cd1f56-0-8과 이웃 관계 · 색의 수(5) · 묻는 것 · 답(420)이 같다')
        if d == '심화중': fix.append('난도: 심화중 근거 없음 — ' + D115)
    if kind == 'H1-027':
        if v == 5: root.append('중복: v4와 식 · 묻는 것 · 답 · 해설이 같고 주사위를 던지는 말만 다르다')
        if v in (4, 5): root.append('원작성: 교과서 문항 tb-84c71ebf726ca4f0-0-5와 식 · 묻는 것 · 답(81)이 같다')
        if v == 1: fix.append('원작성: 교과서 문항 tb-84c71ebf726ca4f0-0-5의 식을 그대로 두고 홀수를 짝수로만 바꾼 것이다')
        if v in (1, 4, 5): fix.append('난도: 경우를 둘로 나누는 풀이의 깊이가 심화하로 둔 ab+bc+ca와 같은데 응용이다')
    if kind == 'H1-022': fix.append('난도: ' + (f'심화중 근거 없음 — {D115}' if d == '심화중' else '심화하 근거 없음') + '. 1과 -1을 넣어 더하거나 빼는 정해진 두 단계라 응용에 해당한다')
    if kind == 'H1-029' and d == '심화하': fix.append('난도: 심화하 근거가 항의 개수(다섯 이상) 또는 분자의 모양뿐이고 풀이는 응용과 같다')
    if kind == 'H1-032':
        if d == '심화중': fix.append('난도: 심화중 근거가 점의 개수(12개 이상)뿐이다. ' + D115)
        elif st == '겹치는 방향 1': fix.append('난도: 한 방향만 빼면 끝나는데 여러 방향을 찾는 문항과 같은 심화하다')
    if kind == 'H1-045' and st == '연립':
        fix.append('해설: 두 함숫값 조건을 a, b의 식으로 정리하는 셈과 연립 풀이를 결과만 적었다')
    if r['questionType'] == '객관식' and kind not in MISTAKE_BASED: fix.append('오답: 적재기가 정답의 수를 기계로 바꿔 지은 오답이라 어떤 실수나 오개념에서 나왔는지 근거가 없다')
    miss = [n for n, i in T[kind][5] + T[kind][6] if i is None]
    if miss: fix.append('개념: 등록된 개념 ID가 없다 (' + ', '.join(miss) + ')')
    return fix, root

def main():
    rows, replay, verify = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:4]); out = sys.argv[4]
    rep = {x['externalId']: x for x in replay['rows']}; ver = {x['externalId']: x for x in verify['rows']}; res = []
    # 손으로 적은 «중복» 판정을 자료가 받쳐 주는지 본다.
    get = lambda k, v: next(r for r in rows['rows'] if f'|{k}|' in r['externalId'] and f'|v{v}|단답형' in r['externalId'])
    a, b = get('H1-024', 4), get('H1-024', 8); assert (a['content'], a['answer']) == (b['content'], b['answer'])
    a, b = get('H1-027', 4), get('H1-027', 5); assert a['solution'] == b['solution'] and a['answer'] == b['answer']
    other = {o['externalId']: o['answer'] for o in rows['others']}
    assert get('H1-027', 4)['answer'] == other['tb-84c71ebf726ca4f0-0-5'] == '$81$' and get('H1-024', 1)['answer'] == '$420$'
    for r in rows['rows']:
        kind, v = r['familyKey'].split('|')[-1], rep[r['externalId']]['variant']; t = T[kind]; st = structure(kind, v, r); e = rep[r['externalId']]
        fix, root = judge(kind, v, r, e, ver[r['externalId']], st)
        concepts = [{'id': i, 'term': n, 'role': role} for role, xs in (('target', t[5]), ('prerequisite', t[6])) for n, i in xs]
        res.append({'verdict': '근본' if root else '보완' if fix else '후보', 'externalId': r['externalId'], 'problemId': r['id'], 'type': kind, 'typeKey': e['typeKey'],
          'typeLabel': r['metadata']['details'].get('typeLabel'), 'seed': e['seed'], 'variant': v, 'familyKey': r['familyKey'], 'grade': r['grade'], 'section': r['section'], 'lessonCode': t[0], 'unitId': r['unitId'],
          'difficulty': r['difficulty'], 'questionType': r['questionType'], 'actualFormat': e['format']['actualFormat'], 'formatDigest': e['format']['actualFormatDigest'], 'rowDigest': e['rowDigest'], 'questionGroupKey': r['questionGroupKey'],
          'structure': st, 'achievementStandards': t[1], 'contentDomainProposal': t[2], 'abilityDomainProposal': t[3], 'abilityEvidence': t[4], 'concepts': concepts,
          'partialCredit': '해당 없음(서술형 아님)', 'reasons': root + fix})
    # 산입 권고: 후보 안에서 갈래마다 발문 하나. 단답형 · 객관식은 같은 발문이라 한 번만 센다.
    seen = set()
    for x in sorted(res, key=lambda x: (x['type'], x['variant'], x['questionType'] != '단답형')):
        k = (x['type'], x['structure']); x['countable'] = x['verdict'] == '후보' and k not in seen
        if x['countable']: seen.add(k)
    res.sort(key=lambda x: (x['type'], x['variant'], x['questionType']))
    os.makedirs(out, exist_ok=True)
    def table(name, xs, cols):
        with open(os.path.join(out, name), 'w', encoding='utf-8-sig', newline='') as f:
            w = csv.writer(f); w.writerow([c for c, _ in cols]); w.writerows([[g(x) for _, g in cols] for x in xs])
    G = lambda k: (lambda x: x[k])
    base = [('판정', G('verdict')), ('외부ID', G('externalId')), ('문항ID', G('problemId')), ('유형', G('type')), ('유형 이름', G('typeLabel')), ('차시', G('section')), ('차시코드', G('lessonCode')), ('난이도', G('difficulty')), ('형식', G('questionType')), ('풀이 갈래', G('structure'))]
    good, bad = [x for x in res if x['verdict'] == '후보'], [x for x in res if x['verdict'] != '후보']
    table('후보-명부.csv', good, base + [('산입 대표', lambda x: 'Y' if x['countable'] else ''), ('단원ID', G('unitId')), ('실제 형식', G('actualFormat')), ('형식 지문', G('formatDigest')), ('재현 지문', G('rowDigest'))])
    table('제외-보완-명부.csv', bad, base + [('조치 제안', lambda x: '신규 출제에서 영구 제외' if x['verdict'] == '근본' else '신규 출제 차단 후 고쳐서 다시 검수'), ('사유', lambda x: ' / '.join(x['reasons']))])
    snap = hashlib.sha256('\n'.join(sorted(x['externalId'] + x['rowDigest'] for x in res)).encode()).hexdigest()
    with open(os.path.join(out, '전수-판정.json'), 'w', encoding='utf-8') as f: json.dump({'capturedAt': rows['capturedAt'], 'snapshotDigest': snap, 'formatRuleVersionOfCode': replay['version'], 'formatVersionsInDb': rows['formatVersions'], 'rows': res}, f, ensure_ascii=False, indent=1)
    with open(os.path.join(out, '후보-연결-목록.json'), 'w', encoding='utf-8') as f:
        json.dump([{k: x[k] for k in ('externalId', 'familyKey', 'unitId', 'difficulty', 'questionType', 'formatDigest', 'rowDigest')} for x in good], f, ensure_ascii=False, indent=1)
    stems = lambda xs: len({(x['type'], x['variant']) for x in xs}); summ = {'판정': Counter(x['verdict'] for x in res), '후보 발문': stems(good), '산입 대표 발문': sum(x['countable'] for x in res), '스냅숏': snap}
    tag = Counter(); 
    for x in bad:
        for k in {y.split(':')[0] for y in x['reasons']}: tag[k] += 1
    summ['사유별 행(겹침 있음)'] = tag; print(json.dumps(summ, ensure_ascii=False, indent=1))
    by = defaultdict(list)
    for x in res: by[x['type']].append(x)
    for k, xs in sorted(by.items()):
        c = Counter(x['verdict'] for x in xs); d = Counter(x['difficulty'] for x in xs); g = Counter(x['difficulty'] for x in xs if x['verdict'] == '후보')
        print(f"| {k} | {xs[0]['typeLabel']} | {xs[0]['lessonCode']} {xs[0]['section']} | {len(xs)} | {dict(d)} | {len({x['structure'] for x in xs})} | {c['후보']} {dict(g) if g else ''} | {c['보완']} | {c['근본']} | {sum(x['countable'] for x in xs)} |")

if __name__ == '__main__': main()
