"""1단계 회복 — 문항은 그대로 두고 메타데이터만 채우면 되는 행의 값을 만든다. DB 에 붙지 않는다.

    python3 -I scripts/qa/high-gap-audit/recover_metadata.py <rows.json> <전수-판정.json[,둘째]> <검산.json[,둘째]> <출력 폴더>

라벨만 붙이지 않는다. 개념마다 «그 개념이 실제로 쓰인 풀이 줄»을 행마다 찾아 그대로 싣고, 못 찾으면 그 행은 회복시키지 않는다.
규칙이 헐거우면 라벨과 다를 바 없으므로, 그 개념을 쓰지 않는 유형의 풀이 전부에 대어 하나도 걸리지 않아야 한다(반대쪽 시험).
"""
import csv, hashlib, json, os, re, sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__)); BOOK = json.load(open(os.path.join(HERE, 'concepts_common1.json'), encoding='utf-8'))
CONCEPT = {c['id']: c for c in BOOK['concepts']}; AREA = {'1': '다항식', '2': '방정식과 부등식', '3': '경우의 수', '4': '행렬'}
P_, C_ = r'\\mathrm\{P\}_\{', r'\\mathrm\{C\}_\{'
# 개념: (풀이 줄에서 찾는 꼴, 그 개념을 쓰는 유형 전부). 둘째 칸에 없는 유형에서 걸리면 규칙이 헐거운 것이다.
RULE = {
 'h1-01-01-c2': (r'^\$-?\d*A[+-]\d*B=.*\)\$$', {'H1-012'}),
 'h1-01-01-c1': (r'동류항', {'H1-012'}),
 'h1-01-02-c2': (r'하나씩 곱하여 \$x(?:\^\{\d\})?\$[이가] 되는 항만', {'H1-083'}),
 'h1-01-04-c1': (r'\w\^\{2\}\+\w\^\{2\}[+=].*2\w\w|\^\{4\}=\(\w\^\{2\}\+', {'H1-007', 'H1-903'}),
 'h1-01-04-c2': (r'\^\{3\}\+\w\^\{3\}=\(\w\+\w\)\^\{3\}|\(\w\+\w\)\^\{3\}=\w\^\{3\}', {'H1-007', 'H1-903'}),
 'h1-01-04-c4': (r'\(x\+y\+z\)\^\{2\}=x\^\{2\}\+y\^\{2\}\+z\^\{2\}\+2\(xy\+yz\+zx\)', {'H1-082'}),
 'h1-01-07-c1': (r'항등식은 \$x\$에 어떤 값을|값에 관계없이 성립하므로|\$x=-?1\$[을를] 대입하면 \$a|에 대한 항등식이고', {'H1-054', 'H1-073', 'H1-022', 'H1-072'}),
 'h1-01-07-c2': (r'양변에 \$x=.*(?:계수의 합|a\+b\+c|c=)|\$x=-?1\$[을를] 대입하면 \$a', {'H1-054', 'H1-022'}),
 'h1-01-10-c1': (r'나머지정리|나머지가 같으므로', {'H1-045', 'H1-002'}),
 'h1-01-10-c2': (r'인수정리|f\(x\)-k\$는 .*나누어떨어진다', {'H1-045', 'H1-047'}),
 'h1-01-10-c3': (r'나눈 나머지도 \$.*이다', {'H1-002'}),
 'h1-01-12-c2': (r'=\(n\^\{2\}\+\d+\)\^\{2\}-\(\d+n\)\^\{2\}\$', {'H1-905'}),
 'h1-01-13-c1': (r'^\$P\(x\)=\(x.*이므로', {'H1-047'}),
 'h1-01-12-c1': (r'=X\$라 하면', {'H1-086'}),
 'h1-02-01-c1': (r'실수이므로 허수부분에서', {'H1-072'}),
 'h1-02-02-c1': (r'간단히 하면 \$[zw]=', {'H1-056'}),
 'h1-02-03-c1': (r'다른 (?:허근|한 근)은 \$|켤레', {'H1-046', 'H1-065', 'H1-072'}),
 'h1-02-04-c1': (r'의 거듭제곱은 \$8\$개마다 되풀이된다', {'H1-056'}),
 'h1-02-05-c1': (r'\\sqrt\{\d+\}i(?:\\times\\sqrt|\})|\\sqrt\{\d+\}i\^\{2\}', {'H1-026'}),
 'h1-02-08-c1': (r'판별식|\\dfrac\{D\}\{4\}', {'H1-036', 'H1-037', 'H1-070', 'H1-073', 'H1-078', 'H1-088', 'H1-090'}),
 'h1-02-09-c1': (r'근과 계수의 관계에서|^두 근의 합은 .*이므로', {'H1-003', 'H1-036', 'H1-055', 'H1-065', 'H1-067', 'H1-072', 'H1-904'}),
 'h1-02-10-c1': (r'새 이차방정식의 두 근은', {'H1-055'}),
 'h1-02-11-c1': (r'그래프가 \$x\$축과 (?:한 점에서 만나|접하|서로 다른 두 점에서 만나|만나는 두 점의 \$x\$좌표)', {'H1-070', 'H1-078', 'H1-904'}),
 'h1-02-11-c2': (r'만나지 않(?:으려면|으므로|는 것)|실근을 갖지 않|직선 \$y=k\$와 만나는 두 점의 \$x\$좌표', {'H1-088', 'H1-904'}),
 'h1-02-12-c1': (r'꼭짓점의 \$x\$좌표|그래프의 축은 직선 .*볼록하므로 이 범위에서', {'H1-043', 'H1-044'}),
 'h1-02-13-c1': (r'둘레의 길이의 최댓값은', {'H1-028'}),
 'h1-02-14-c1': (r'따라서 주어진 방정식은 \$\(x.*=0\$', {'H1-036'}),
 'h1-02-15-c3': (r'나눈 몫은 \$x\$의 계수가', {'H1-072'}),
 'h1-02-18-c1': (r'x\^\{3\}[-+]1=\(x[-+]1\)|\\omega\^\{2\}[-+]\\omega\+1=0\$이므로 \$\\omega\^\{3\}=', {'H1-025', 'H1-029', 'H1-046'}),
 'h1-02-20-c1': (r'좌변을 인수분해하면 \$\(x.*이므로 \$x=-?\d*y\$ 또는', {'H1-015', 'H1-089'}),
 'h1-02-25-c1': (r'\$x<-?\d+\$(?:이면|일 때)|\\le x<', {'H1-009'}),
 'h1-02-26-c1': (r'\(x[^$]*\)\(x[^$]*\) ?(?:\\le|\\ge|<|>) ?0\$이므로', {'H1-071'}),
 'h1-02-30-c1': (r'두 부등식을 함께|두 해의 공통|공통부분|둘째 부등식의 해는', {'H1-071'}),
 'h1-02-30-c2': (r'정수인 해가', {'H1-071'}),
 'h1-03-01-c1': (r'합의 법칙|동시에 일어나지 않|\d\\times 3\+3\\times|모두 홀수인 경우:|하나인 경우는 .*셋인 경우는', {'H1-023', 'H1-027', 'H1-008', 'H1-024', 'H1-019', 'H1-901', 'H1-902'}),
 'h1-03-01-c2': (r'곱의 법칙|(?:홀수|짝수|하나)인 경우(?:는|:).*\\times ?\d|이려면 .*\\times 3|택하는 방법', {'H1-019', 'H1-027', 'H1-024', 'H1-008', 'H1-023', 'H1-901', 'H1-902'}),
 'h1-03-02-c1': (r'순열의 수는 \$|' + P_ + r'[\dr]\}=(?:\d+\\times|r!|n\(n)|^\$n\(n-1\)[+-]\d', {'H1-011', 'H1-067', 'H1-018'}),
 'h1-03-02-c2': (r'끝(?:자리|의 두 자리|의 세 자리)|각 자리의 수의 합', {'H1-008'}),
 'h1-03-03-c1': (r'조합의 수는 \$|' + C_ + r'[\dr]\}=|\\dfrac\{n\(n-1\)\}\{2\}|택하는 (?:경우의 수|방법의 수)는', {'H1-011', 'H1-067', 'H1-018', 'H1-032'}),
 'h1-03-03-c2': (r'한 직선 위에 있는|삼각형이 되지 않', {'H1-032'}),
 'h1-04-02-c1': (r'\d[AB]', {'H1-048', 'H1-012'}),
 'h1-04-02-c3': (r'같은 자리의 성분끼리', {'H1-048'}),
}
# 행마다 발문을 보고 정하는 개념 — 유형이 같아도 쓰지 않는 행이 있다.
ONLY = {
 ('H1-056', 'h1-02-02-c1'): lambda q, s: '}{1-i}' in q or '}{1+i}' in q or 'dfrac{1}{z}' in q,
 ('H1-046', 'h1-02-03-c1'): lambda q, s: any('overline' in l for l in s.split('\n')[1:]),
 ('H1-007', 'h1-01-04-c2'): lambda q, s: '^{3}' in q,
 ('H1-903', 'h1-01-04-c2'): lambda q, s: '^{3}' in q,
 ('H1-018', 'h1-03-02-c1'): lambda q, s: '\\mathrm{P}' in q,
}
EXTRA = {'H1-018': [('h1-03-02-c1', 'supporting')]}
BASIS = {
 ('H1-903', '심화하'): '두 식의 곱을 두 수의 곱의 완전제곱식으로 다시 묶는 변형을 스스로 찾고 부호의 조건으로 두 값 가운데 하나를 가린다',
 ('H1-904', '심화하'): '선분의 길이를 두 근의 차로 옮기는 식을 두 직선에 대해 각각 세우고 그 둘을 견주어 직선을 정한다',
 ('H1-905', '심화하'): '더하고 빼는 항을 스스로 정해 제곱의 차를 만들고 소수의 뜻에서 한 인수가 1임을 끌어낸 뒤 두 해를 다시 가린다',
 ('H1-002', '심화하'): '제곱식으로 나눈 나머지에서 전체의 나머지의 꼴을 스스로 세우고 남은 상수를 다른 나머지로 정한다',
 ('H1-036', '응용'): '일차식 인수를 두 번 찾아 이차방정식을 남기고 그 근과 계수의 관계로 대칭식의 값을 구하는 단계를 잇는다',
 ('H1-047', '응용'): '일차식 인수를 두 번 찾아 이차식까지 나누거나 주어진 인수로 미정 계수를 먼저 정하는 단계를 잇는다',
 ('H1-048', '기본'): '실수배한 두 행렬을 같은 자리의 성분끼리 한 번에 셈한다',
 ('H1-048', '응용'): '행렬의 등식을 구하는 행렬에 대해 정리한 뒤 실수배와 성분끼리의 셈을 잇는다',
 ('H1-072', '응용'): '허근에서 이차식을 만들고 삼차식을 나눈 나머지가 0임을 보여 계수를 견주는 단계를 잇는다',
 ('H1-901', '응용'): '두 조건에 함께 걸리는 가운데 자리로 경우를 나눈 뒤 곱의 법칙과 합의 법칙을 잇는다',
 ('H1-902', '심화하'): '이동을 하나하나 세지 않고 바로 앞의 점까지의 수를 더하는 방법으로 바꾸어 표를 채워야 한다',
 ('H1-022', '응용'): '두 수를 넣은 식을 더하거나 빼서 묻는 차수의 계수만 남기는 두 단계를 잇는다',
 ('H1-024', '심화하'): '같은 색을 칠할 수 있는 영역의 쌍을 그림에서 찾고 쓰는 색의 수마다 경우를 나누어 센다',
 ('H1-032', '응용'): '한 방향에서만 한 직선 위에 놓이는 세 점을 세어 전체에서 뺀다',
 ('H1-045', '심화하'): '함숫값의 차를 미정계수의 이차식으로 옮기고 계수를 견주어 식을 세운 뒤 나머지로 상수를 정한다',
 ('H1-011', '기본'): '순열의 수와 조합의 수의 뜻을 한 번씩 그대로 쓴다',
 ('H1-025', '응용'): '세제곱의 값을 구한 뒤 세 항씩 묶어 남는 항을 정하는 두 단계를 잇는다',
 ('H1-025', '심화하'): '남는 항을 정한 뒤 실수부분을 견주거나 지수의 조건으로 되돌리거나 부호가 번갈아 드는 묶음을 새로 정해야 한다',
 ('H1-029', '응용'): '세제곱의 값으로 지수를 세 갈래로 줄이고 갈래마다 분수식을 간단히 해 더한다',
 ('H1-046', '응용'): '두 허근의 합과 곱, 세제곱의 값을 식마다 골라 쓴다',
 ('H1-056', '응용'): '수를 간단히 해 되풀이되는 개수를 찾고 남는 항만 더하는 두 단계를 잇는다',
 ('H1-067', '응용'): '근과 계수의 관계로 두 수를 구한 뒤 순열과 조합의 관계로 r과 n을 차례로 정한다',
 ('H1-082', '응용'): '두 문자끼리의 곱의 합과 세 문자의 곱을 구한 뒤 묻는 분수식을 그 값으로 고친다',
 ('H1-082', '심화하'): '묻는 분수식을 역수의 합으로 고치는 변형을 스스로 찾아야 앞에서 구한 값을 쓸 수 있다',
 ('H1-027', '심화하'): '식이 홀수가 되는 조건을 문자마다의 홀짝으로 옮기고 서로 겹치지 않는 경우를 빠짐없이 나눈다',
 ('H1-027', '응용'): '식이 홀수가 되는 조건을 문자마다의 홀짝으로 옮긴 뒤 곱의 법칙과 합의 법칙을 잇는다',
 ('H1-032', '심화하'): '여러 방향에서 한 직선 위에 놓이는 세 점을 빠짐없이 찾아 전체에서 뺀다',
 ('H1-045', '심화중'): '나누어떨어지는 세 조건을 함숫값이 같다는 한 조건으로 합치고 인수정리로 식을 거꾸로 세운다',
 ('H1-071', '심화하'): '정수인 해의 개수에서 거꾸로 경계의 범위를 정하고 양 끝값의 포함 여부를 따로 가린다',
 ('H1-071', '심화중'): '해가 두 구간으로 갈리는 경우를 나누고 정수인 해의 개수에서 경계의 범위를 거꾸로 정한다',
 ('H1-003', '응용'): '대칭식을 두 근의 합과 곱의 식으로 고친 뒤 근과 계수의 관계로 값을 넣는 두 단계를 잇는다',
 ('H1-007', '응용'): '주어진 거듭제곱의 합에서 두 수의 곱을 거꾸로 구한 뒤 다른 대칭식의 값을 구한다',
 ('H1-008', '심화하'): '배수 조건을 자리의 조건으로 바꾸고 0이 맨 앞에 올 수 없는 조건과 겹쳐 경우를 나눈다',
 ('H1-009', '응용'): '경계가 되는 두 수로 구간을 나누어 푼 해를 합쳐 정수의 개수를 센다',
 ('H1-012', '기본'): '두 다항식의 합이나 차를 동류항끼리 한 번에 셈한다',
 ('H1-012', '응용'): '실수배한 두 다항식을 괄호를 풀어 동류항끼리 다시 모은다',
 ('H1-015', '응용'): '인수분해한 두 일차식마다 다른 식과 연립한 뒤 네 해를 견준다',
 ('H1-018', '기본'): '순열이나 조합의 수를 하나 셈하고 남은 조합의 수를 n의 이차방정식으로 옮긴다',
 ('H1-018', '응용'): '순열과 조합의 수를 모두 n의 식으로 고쳐 이차방정식을 세우고 n의 조건으로 해를 가린다',
 ('H1-019', '응용'): '소인수분해한 지수의 조건으로 바꾸어 곱의 법칙으로 센다',
 ('H1-023', '기본'): '조건에 맞는 합마다 경우를 세어 합의 법칙으로 더한다',
 ('H1-023', '응용'): '두 조건 가운데 하나를 만족시키는 합을 겹치지 않게 모은 뒤 합의 법칙으로 더한다',
 ('H1-026', '응용'): '근호 안의 부호에 따라 항마다 i로 고쳐 셈한 뒤 실수부분과 허수부분을 견준다',
 ('H1-028', '심화하'): '그림에서 두 변의 길이를 한 변수로 나타내고 변수의 범위 안에서 이차식의 최댓값을 구한다',
 ('H1-037', '기본'): '판별식이 음수라는 조건 하나를 일차부등식으로 푼다',
 ('H1-037', '응용'): '판별식에서 문자의 이차항이 지워지는 것을 확인하고 부등식을 풀어 정수를 고른다',
 ('H1-043', '기본'): '꼭짓점이 범위에 드는지 보고 세 함숫값을 견준다',
 ('H1-043', '응용'): '정해지지 않은 상수를 최댓값에서 구하거나 꼭짓점과 양 끝의 함숫값을 함께 견준다',
 ('H1-044', '심화하'): '범위 안의 부호와 축의 위치로 최고차항의 계수의 부호를 가린 뒤 최댓값이나 최솟값이 생기는 자리를 정한다',
 ('H1-054', '기본'): '묻는 합이 바로 나오는 수를 한 번 넣는다',
 ('H1-054', '응용'): '묻는 합이 나오는 수를 스스로 정해 높은 차수의 식에 넣거나 두 수를 넣어 견준다',
 ('H1-055', '응용'): '처음 방정식의 근과 계수의 관계로 새 두 근을 정하고 그 합과 곱으로 방정식을 다시 세운다',
 ('H1-065', '기본'): '켤레복소수도 근임을 써서 두 근의 합과 곱을 구한다',
 ('H1-065', '응용'): '켤레복소수도 근임을 쓰고 이차항의 계수로 나눈 합과 곱에서 두 상수를 정한다',
 ('H1-070', '기본'): '판별식이 0인 조건 하나를 일차방정식으로 푼다',
 ('H1-070', '응용'): '판별식이 0인 조건에서 얻은 이차방정식을 풀고 문자의 조건으로 해를 가린다',
 ('H1-073', '응용'): '중근 조건을 판별식으로 옮긴 뒤 문자에 대한 항등식으로 읽어 두 상수를 정한다',
 ('H1-078', '기본'): '판별식이 양수인 조건 하나를 부등식으로 푼다',
 ('H1-078', '응용'): '판별식이 양수인 조건을 풀고 이차항의 계수나 정수의 조건을 함께 따진다',
 ('H1-083', '기본'): '그 차수가 나오는 곱만 골라 한 번에 더한다',
 ('H1-083', '응용'): '세 식 가운데 둘을 먼저 정리하거나 정해지지 않은 계수를 거꾸로 구한다',
 ('H1-086', '심화하'): '짝을 스스로 정해 공통부분을 만들고 완전제곱식이 되는 조건에서 상수를 거꾸로 정한다',
 ('H1-088', '응용'): '두 식을 연립한 이차방정식의 판별식을 풀고 자연수의 조건으로 개수를 센다',
 ('H1-088', '심화하'): '기울기가 정해지지 않아 판별식이 문자의 이차부등식이 되고 그 해에서 자연수를 센다',
 ('H1-089', '응용'): '인수분해한 두 일차식마다 다른 식과 연립한 뒤 나온 값을 견준다',
 ('H1-090', '응용'): '네 방정식을 정리해 판별식의 부호를 하나씩 가린다',
}
sha = lambda v: hashlib.sha256(json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
stem = lambda r: r['content'].split('\n①')[0]

def main():
    rows = {r['externalId']: r for r in json.load(open(sys.argv[1], encoding='utf-8'))['rows']}
    judged = {x['externalId']: x for p in sys.argv[2].split(',') for x in json.load(open(p, encoding='utf-8'))['rows']}
    ver = {x['externalId']: x for p in sys.argv[3].split(',') for x in json.load(open(p, encoding='utf-8'))['rows']}; out = sys.argv[4]; os.makedirs(out, exist_ok=True)
    kind = lambda i: i.split('|')[2]
    # 반대쪽 시험 — 개념을 쓰지 않는 유형의 풀이에 규칙이 걸리면 멈춘다.
    loose = Counter()
    for c, (rx, users) in RULE.items():
        if users is None: continue
        for i, r in rows.items():
            if kind(i) not in users and re.search(rx, r['solution'], re.M): loose[c, kind(i)] += 1
    done, held = [], []
    for i, x in sorted(judged.items(), key=lambda kv: (kv[1]['type'], kv[1]['variant'], kv[1]['questionType'])):
        if not (x['verdict'] == '후보' or (x['verdict'] == '보완' and all(y.startswith('개념') for y in x['reasons']))): continue
        r = rows[i]; q, s, k = stem(r), r['solution'], x['type']; links, ev, why, missing = [], [], [], []
        for c in [(c['id'], c['role']) for c in x['concepts'] if c['id']] + [(NAMED[c['term']], c['role']) for c in x['concepts'] if not c['id']] + EXTRA.get(k, []):
            cid, role = c
            if cid in (l['id'] for l in links): continue
            if (k, cid) in ONLY and not ONLY[k, cid](q, s): continue
            rx = r'=r!' if (k, cid) == ('H1-067', 'h1-03-03-c1') else RULE[cid][0] if cid in RULE else None  # 067은 표기가 아니라 두 수의 관계를 쓴 줄을 싣는다
            line = next((l for l in s.split('\n') if re.search(rx, l)), None) if rx else None
            if any(c == cid for c, _ in loose) or cid not in RULE: why.append(f'{cid} 규칙이 헐겁거나 없다')
            elif line is None: missing.append(cid)  # 풀이에 없는 개념은 잇지 않는다. 핵심 개념이 하나도 안 남으면 아래에서 멈춘다.
            else: links.append({'id': cid, 'role': role}); ev.append({'concept': cid, 'term': CONCEPT[cid]['term'], 'solutionLine': line})
        if not any(l['role'] == 'target' for l in links): why.append('핵심 개념의 근거가 없다')
        if (k, x['difficulty']) not in BASIS: why.append('난도 근거 문장이 없다')
        if ver[i]['faults']: why.append('독립 검산 실패')
        if why: held.append({'externalId': i, 'type': k, 'why': why}); continue
        d = r['metadata']['details']; lesson = x['lessonCode']
        after = {'schemaVersion': r['metadata']['schema_version'], 'contentDomain': BOOK['domains'][lesson[:5]], 'abilityDomain': x['abilityDomainProposal'], 'typeKey': r['metadata']['type_key'], 'provenance': 'engine',
          'details': {**d, 'conceptLinks': links, 'achievementStandards': x['achievementStandards'], 'courseArea': AREA[lesson[4]], 'solutionStrategy': x['abilityEvidence'], 'abilityEvidence': x['abilityEvidence'], 'solutionBranch': x['structure'], 'difficultyBasis': [BASIS[k, x['difficulty']]],
            'verification': d['verification'] + ['independent-solution: 발문만 읽는 별도 계산']}}
        need = sorted({CONCEPT[l['id']]['state'] for l in links} - {'registered'})
        done.append({'externalId': i, 'problemId': r['id'], 'type': k, 'questionType': x['questionType'], 'difficulty': x['difficulty'], 'before': {'verdict': x['verdict'], 'reasons': x['reasons'], 'directUseAllowed': r['directUseAllowed'], 'metadataDigest': sha(r['metadata']), 'rowDigest': x['rowDigest']},
          'after': {'verdict': '후보' if not need else '후보(개념 등록 뒤)', 'waitsFor': [l['id'] for l in links if CONCEPT[l['id']]['state'] != 'registered'], 'actualFormat': x['actualFormat'], 'actualFormatDigest': x['formatDigest'], 'metadata': after}, 'conceptEvidence': ev, 'notLinked': missing, 'independentAnswer': ver[i].get('truth')})
    json.dump({'loose': [f'{c} {k} {n}' for (c, k), n in loose.items()], 'rows': done, 'held': held}, open(os.path.join(out, '메타데이터-회복.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(out, '메타데이터-회복.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(['외부ID', '문항ID', '유형', '형식', '난이도', '회복 전', '회복 뒤', '연결 개념', '기다리는 개념 ID', '쓰인 풀이 줄'])
        for x in done: w.writerow([x['externalId'], x['problemId'], x['type'], x['questionType'], x['difficulty'], x['before']['verdict'], x['after']['verdict'], ', '.join(f"{CONCEPT[l['id']]['term']}({l['role']})" for l in x['after']['metadata']['details']['conceptLinks']), ', '.join(x['after']['waitsFor']), ' / '.join(e['solutionLine'] for e in x['conceptEvidence'])])
    print(json.dumps({'회복': len(done), '회복 전 판정': Counter(x['before']['verdict'] for x in done), '유형': Counter(x['type'] for x in done), '보류': len(held), '헐거운 규칙': [f'{c} {k} {n}' for (c, k), n in loose.items()]}, ensure_ascii=False, indent=1))
    for x in held[:60]: print(x['externalId'][27:], x['why'])

NAMED = {'순열': 'h1-03-02-c1', '허근의 성질': 'h1-02-18-c1', '켤레복소수의 성질': 'h1-02-03-c1', '거듭제곱의 순환': 'h1-02-04-c1', '복소수의 나눗셈': 'h1-02-02-c1', '곱셈공식의 변형': 'h1-01-04-c4'}
if __name__ == '__main__': main()
