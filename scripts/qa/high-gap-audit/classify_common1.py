"""840행의 조치를 한 표로 가르고 회복 뒤의 수를 다시 센다. DB 에 붙지 않는다.

    python3 -I scripts/qa/high-gap-audit/classify_common1.py tier <rows.json> <1차 판정> <2차 판정> <전후-비교.json> <출력 폴더>
    python3 -I scripts/qa/high-gap-audit/classify_common1.py tally <1차 판정> <2차 판정> <회복 폴더> <출력 폴더>
    python3 -I scripts/qa/high-gap-audit/classify_common1.py final <1차 판정> <2차 판정> <회복 폴더> <2차 회복 폴더> <잠금 원장,…> <출력 폴더>

tier 는 글 · 답 · 풀이가 그대로이고 난도만 잘못된 행을 골라 recover_metadata.py 가 읽을 두 파일을 만든다.
tally 는 네 회복 묶음(메타데이터 · 새 판 · 대체 유형 · 난도만)을 모아 행마다의 조치와 산입 수를 낸다.
final 은 2차의 새 판과 대체 유형까지 모아 840행 모두의 조치 · 새 외부ID · 잠금 원장을 잇고, 갈래(독립 구조)와 행을 갈라 센다.
산입은 1차와 같은 규칙이다: 유형과 풀이 갈래가 같은 것은 한 번만 센다. 고치지 않은 행은 재고로 세지 않는다.
"""
import csv, json, os, sys
from collections import Counter

load = lambda p: json.load(open(p, encoding='utf-8'))['rows']
def dump(path, rows, **more):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump({**more, 'rows': rows}, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
words = lambda x: {r.split(':')[0] for r in x['reasons']}
# 2차에서 난도만 틀린 유형의 바른 난도 — 판정 사유에 적은 풀이의 단계로 정했다.
TIER2 = {'H1-003': '응용', 'H1-007': '응용', 'H1-008': '심화하', 'H1-009': '응용', 'H1-028': '심화하', 'H1-055': '응용', 'H1-073': '응용'}

def tier(rows_file, first, second, compare, out):
    rows = {r['externalId']: r for r in load(rows_file)}; to = {c['oldExternalId']: c['difficulty']['after'] for c in load(compare) if c['result'] == '난도만'}
    made, judged = [], []
    for x in load(first) + load(second):
        i = x['externalId']; want = to.get(i)
        if want is None and x['type'] in TIER2 and x['verdict'] == '보완' and words(x) - {'개념'} == {'난도'}: want = TIER2[x['type']]
        if want is None: continue
        if want == x['difficulty']: raise SystemExit(f'{i}: 바꿀 난도가 지금과 같다')
        r = rows[i]; m = r['metadata']; d = m['details']
        made.append({**r, 'difficulty': want, 'metadata': {**m, 'details': {**d, 'verification': [f'declared-tier: {want}' if v.startswith('declared-tier') else v for v in d['verification']]}}})
        judged.append({**x, 'difficulty': want, 'difficultyBefore': x['difficulty'], 'reasons': ['개념: 난도를 고친 메타데이터를 아직 잇지 않았다']})
    dump(os.path.join(out, '난도만-행.json'), made); dump(os.path.join(out, '난도만-판정.json'), judged)
    print(json.dumps({'난도만': len(made), '유형': Counter((x['type'] + ' ' + x['difficultyBefore'] + '→' + x['difficulty']) for x in judged)}, ensure_ascii=False, indent=1))

def tally(first, second, rec, out):
    batches = {'메타': ['회복-1단계-메타데이터/1차분', '회복-1단계-메타데이터/2차분'], '새 판': ['회복-2단계-새판'], '대체': ['회복-3단계-대체유형'], '난도만': ['회복-4단계-난도만']}
    got = {k: {r['externalId']: r for f in v for r in load(os.path.join(rec, f, '메타데이터-회복.json'))} for k, v in batches.items()}
    compare = load(os.path.join(rec, '회복-2단계-새판/전후-비교.json')); swap = {c['oldExternalId']: c for c in compare}; table, ready = [], []
    for part, xs in (('1차', load(first)), ('2차', load(second))):
        for x in xs:
            i, w = x['externalId'], words(x) - {'개념'}; c = swap.get(i, {}); new = c.get('externalId', '')
            if x['verdict'] == '근본' or '원작성' in w or '중복' in w: act = '대체'
            elif i in got['메타']: act = '그대로(메타데이터 채움)'
            elif i in got['난도만']: act = '난도만 고침'
            elif new in got['새 판']: act = '새 판 있음'
            elif c.get('result') == '새 판 없음': act = '대체'
            elif x['type'] == 'H1-002': act = '차시 옮김 검토' + (' + 새 판 필요' if '오답' in w else '')
            else: act = '새 판 필요: ' + ' · '.join(sorted(w))
            table.append({'묶음': part, **{k: x[k] for k in ('externalId', 'problemId', 'type', 'typeLabel', 'lessonCode', 'questionType', 'verdict')}, '조치': act, '새 외부ID': new if act == '새 판 있음' else '', '사유': ' / '.join(x['reasons'])})
            src = {'그대로(메타데이터 채움)': ('메타', i), '난도만 고침': ('난도만', i), '새 판 있음': ('새 판', new)}.get(act)
            if src: ready.append((part, x['type'], x['structure'], x['variant'], got[src[0]][src[1]]))
    ready += [('대체', r['type'], r['after']['metadata']['details']['solutionBranch'], r['after']['metadata']['details']['generation']['variant'], r) for r in got['대체'].values()]
    key = lambda t: ('H1-015' if t[1] == 'H1-089' else t[1], t[2])  # 두 유형은 풀이가 한 갈래다(2차 판정)
    now = [t for t in ready if not t[4]['after']['waitsFor']]
    count = lambda ts: {'행': len(ts), '발문': len({(t[1], t[3], t[0] == '대체') for t in ts}), '산입 권고': len({key(t) for t in ts})}
    summary = {'조치별 행': {p: Counter(r['조치'] for r in table if r['묶음'] == p) for p in ('1차', '2차')}, '회복 묶음별 행': {k: len(v) for k, v in got.items()}, '지금 쓸 수 있는 개념 ID 만으로': count(now), '제안한 개념을 등록한 뒤': count(ready),
      '기다리는 개념': Counter(c for t in ready for c in t[4]['after']['waitsFor'])}
    with open(os.path.join(out, '조치-분류-840.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(table[0])); w.writeheader(); w.writerows(table)
    with open(os.path.join(out, '교체-명부.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(['옛 외부ID', '옛 문항ID', '결과', '새 외부ID', '옛 재현 지문', '새 재현 지문', '난도 전', '난도 뒤', '풀이 바뀜', '까닭'])
        for c in compare: w.writerow([c['oldExternalId'], c['oldProblemId'], c['result'], c.get('externalId', ''), c.get('oldRowDigest', ''), c.get('rowDigest', ''), c.get('difficulty', {}).get('before', ''), c.get('difficulty', {}).get('after', ''), c.get('solutionChanged', ''), c.get('why') or ' / '.join(c['reasons'])])
    json.dump(summary, open(os.path.join(out, '회복-재집계.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(json.dumps(summary, ensure_ascii=False, indent=1))

# 대체 유형이 대신하는 옛 유형. 1차의 11행(H1-024 · 027 · 067)은 H1-901 · 902 가 함께 대신한다.
STANDS_IN = {'H1-007': 'H1-903', 'H1-078': 'H1-904', 'H1-086': 'H1-905'}

def final(first, second, rec, rec2, ledgers, out):
    states = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'concepts_common1.json'), encoding='utf-8'))
    concepts = states if isinstance(states, list) else next(v for v in states.values() if isinstance(v, list))
    branch_only = {c['id'] for c in concepts if c.get('registeredIn')}; proposed = {c['id'] for c in concepts if c['state'] != 'registered'}
    folders = {'메타': [f'{rec}/회복-1단계-메타데이터/1차분', f'{rec}/회복-1단계-메타데이터/2차분'], '난도만': [f'{rec}/회복-4단계-난도만'], '1차 새 판': [f'{rec}/회복-2단계-새판'], '2차 새 판': [f'{rec2}/새-판'], '1차 대체': [f'{rec}/회복-3단계-대체유형'], '2차 대체': [f'{rec2}/대체']}
    got = {k: {r['externalId']: r for f in v for r in load(f'{f}/메타데이터-회복.json')} for k, v in folders.items()}
    swap = {c['oldExternalId']: c for f in (f'{rec}/회복-2단계-새판', f'{rec2}/새-판') for c in load(f'{f}/전후-비교.json') if c['result'] == '새 판'}
    lock = {r['externalId']: (os.path.basename(f), r['problemId']) for f in ledgers.split(',') for r in load(f)}
    table, stock = [], []
    for part, xs in (('1차', load(first)), ('2차', load(second))):
        for x in xs:
            i = x['externalId']; w = words(x) - {'개념'}; c = swap.get(i, {}); new = c.get('externalId', ''); stand = ''
            if x['verdict'] == '근본' or w & {'원작성', '중복'}: act, src = '대체 유형이 대신', None
            elif i in got['메타']: act, src = '그대로(메타데이터 채움)', ('메타', i)
            elif i in got['난도만']: act, src = '난도만 고침', ('난도만', i)
            elif new in got[f'{part} 새 판']: act, src = '새 판' + (' · 차시 옮김' if c.get('section') and c['section']['before'] != c['section']['after'] else ''), (f'{part} 새 판', new)
            elif part == '1차': act, src = '대체 유형이 대신', None
            else: raise SystemExit(f'{i}: 조치가 없다')
            if src is None: new, stand = '', STANDS_IN[x['type']] if part == '2차' else 'H1-901 · H1-902'
            if act.startswith('새 판') or src is None:
                if i not in lock: raise SystemExit(f'{i}: 새 판이 있는데 옛 행이 잠겨 있지 않다')
            else: new = ''
            if i in lock and lock[i][1] != x['problemId']: raise SystemExit(f'{i}: 원장의 문항 ID 가 다르다')
            table.append({'묶음': part, '옛 외부ID': i, '옛 문항ID': x['problemId'], '유형': x['type'], '유형 이름': x['typeLabel'], '형식': x['questionType'], '차시코드': x['lessonCode'], '조치': act, '새 외부ID': new, '대신하는 유형': stand, '잠금 원장': lock.get(i, ('',))[0], '옛 재현 지문': c.get('oldRowDigest', ''), '새 재현 지문': c.get('rowDigest', '') if new else '', '사유': ' / '.join(x['reasons'])})
            if src: stock.append((src[0], x['type'], x['structure'], x['variant'], got[src[0]][src[1]]))
    for k in ('1차 대체', '2차 대체'):
        for r in got[k].values():
            d = r['after']['metadata']['details']; stock.append((k, r['type'], d['solutionBranch'], d['generation']['variant'], r))
    if len({t[4]['externalId'] for t in stock}) != len(stock): raise SystemExit('외부ID 가 겹친다')
    if set(lock) - {r['옛 외부ID'] for r in table}: raise SystemExit('명부에 없는 잠금이 있다')
    links = lambda t: {l['id'] for l in t[4]['after']['metadata']['details']['conceptLinks']}
    level = lambda t: 2 if links(t) & proposed else 1 if links(t) & branch_only else 0
    key = lambda t: ('H1-015' if t[1] == 'H1-089' else t[1], t[2])  # 두 유형은 풀이가 한 갈래다(2차 판정)
    count = lambda ts: {'행(객관식 · 단답형 따로)': len(ts), '발문(수만 다른 것 포함)': len({(t[1], t[3], t[0].endswith('대체')) for t in ts}), '독립 구조(산입 권고)': len({key(t) for t in ts})}
    summary = {'옛 행 조치': {p: dict(Counter(r['조치'] for r in table if r['묶음'] == p)) for p in ('1차', '2차')}, '옛 행 잠금': dict(Counter(r['잠금 원장'] or '잠그지 않음' for r in table)), '회복 묶음별 행': {k: len(v) for k, v in got.items()},
      '고쳤는데 옛 행도 잠긴 것(같은 외부ID)': dict(Counter(r['조치'] for r in table if r['잠금 원장'] and not r['새 외부ID'] and not r['대신하는 유형'])),
      'main 에 있는 개념만으로(고등 등록부가 main 에 없다)': count([]), '파일럿 가지의 처음 개념만으로': count([t for t in stock if level(t) == 0]), '파일럿 가지에 뒤에 더한 18개까지': count([t for t in stock if level(t) <= 1]), '새로 제안한 개념 셋까지': count(stock), '제안한 개념을 기다리는 행': dict(Counter(c for t in stock for c in links(t) & proposed))}
    os.makedirs(out, exist_ok=True)
    def sheet(name, rows):
        with open(os.path.join(out, name), 'w', encoding='utf-8-sig', newline='') as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    sheet('조치-교체-잠금-명부-840.csv', table); seen, roster = set(), []
    for t in sorted(stock, key=lambda t: (t[1], t[2], t[3], t[4]['questionType'])):
        m = t[4]['after']['metadata']; roster.append({'외부ID': t[4]['externalId'], '묶음': t[0], '유형': t[1], '풀이 갈래': t[2], '형식': t[4]['questionType'], '난도': t[4]['difficulty'], '산입 대표': '' if key(t) in seen else '대표', '개념': ' · '.join(sorted(links(t))), '개념 등록': ['파일럿 처음', '파일럿 추가 18', '제안'][level(t)], '실제 형식': t[4]['after']['actualFormat'], '형식 지문': t[4]['after']['actualFormatDigest'], '내용 영역': m['contentDomain'], '행동 영역': m['abilityDomain']}); seen.add(key(t))
    sheet('재고-후보-명부.csv', roster)
    json.dump(summary, open(os.path.join(out, '재집계.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(json.dumps(summary, ensure_ascii=False, indent=1))

if __name__ == '__main__': {'tier': tier, 'tally': tally, 'final': final}[sys.argv[1]](*sys.argv[2:])
