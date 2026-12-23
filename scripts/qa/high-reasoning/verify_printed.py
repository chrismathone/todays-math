"""고등 원작의 두 번째 검산. 인쇄된 발문과 답 글자만 읽는다.

저장소의 TypeScript 코드, 조건값(parameters), 해설을 쓰지 않는다. 풀이 식을 옮기지 않고
뜻을 그대로 세거나 대입한다. 답의 수를 하나씩 바꾸어 거절되는지도 본다.
  python3 -I scripts/qa/high-reasoning/verify_printed.py <examples.json>
"""

import json
import random
import re
import sys
from fractions import Fraction as F
from itertools import combinations, permutations, product

random.seed(20261222)


def need(ok, why="읽기 오류"):
    if not ok:
        raise ValueError(why)


def number(tex):
    tex = tex.strip()
    m = re.fullmatch(r"(-?)\\dfrac\{(\d+)\}\{(\d+)\}", tex)
    if m:
        return F(int(m[2]), int(m[3])) * (-1 if m[1] else 1)
    return F(tex)


def evaluate(tex, **values):
    """괄호, 거듭제곱, 생략한 곱셈이 있는 식의 값."""
    s = re.sub(r"\\dfrac\{(\d+)\}\{(\d+)\}", r"F(\1,\2)", tex).replace(" ", "")
    s = s.replace("^", "**")
    s = re.sub(r"(?<=[\dxa)])(?=[xa(F])", "*", s)
    need(re.fullmatch(r"[F0-9xa+\-*(),]*", s) and s, f"식 {tex}")
    return F(eval(s, {"__builtins__": {}, "F": F}, values))  # 위에서 글자를 제한했다


def divmod_poly(top, bottom):
    top = top[:]
    while len(top) >= len(bottom):
        c = top[0] / bottom[0]
        for i, b in enumerate(bottom):
            top[i] -= c * b
        top.pop(0)
    return top


def times(a, b):
    out = [F(0)] * (len(a) + len(b) - 1)
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            out[i + j] += x * y
    return out


def at(p, x):
    total = F(0)
    for c in p:
        total = total * x + c
    return total


def rank_solve(rows, rhs):
    m = [r[:] + [v] for r, v in zip(rows, rhs)]
    width, rank = len(rows[0]), 0
    for col in range(width):
        k = next((i for i in range(rank, len(m)) if m[i][col]), None)
        if k is None:
            continue
        m[rank], m[k] = m[k], m[rank]
        m[rank] = [v / m[rank][col] for v in m[rank]]
        for i in range(len(m)):
            if i != rank and m[i][col]:
                m[i] = [a - m[i][col] * b for a, b in zip(m[i], m[rank])]
        rank += 1
    if any(not any(r[:-1]) and r[-1] for r in m):
        return None
    need(rank == width, "해가 하나가 아니다")
    return [m[i][-1] for i in range(width)]


def lifted(q, answer):
    square, r, _, s, _ = re.match(
        r"다항식 \$f\(x\)\$를 \$\((.+?)\)\^2\$으로 나눈 나머지가 \$(.+?)\$이고, \$f\(x\)\$를 \$(.+?)\$(?:으)?로 나눈 나머지가 \$(.+?)\$이다\. 다항식 \$xf\(x\)\$를 \$(.+?)\$",
        q,
    ).groups()
    linear = re.search(r"\$f\(x\)\$를 \$(x[+-]\d+)\$", q)[1]
    d1, d2 = [F(1), evaluate(square, x=F(0))], [F(1), evaluate(linear, x=F(0))]
    double, a, b = times(d1, d1), -d1[1], -d2[1]
    cubic = times(double, d2)
    rest = lambda x: evaluate(r, x=x)
    k = (F(s) - rest(b)) / (b - a) ** 2
    for _ in range(4):
        # 두 조건을 만족하는 서로 다른 f 를 만들어 실제로 나눈다.
        extra = times(cubic, [F(random.randint(-5, 5)) for _ in range(3)])
        base = [k * v for v in double]
        base = [base[0], base[1] + rest(F(1)) - rest(F(0)), base[2] + rest(F(0))]
        f = extra[:-3] + [x + y for x, y in zip(extra[-3:], base)]
        need(at(f, b) == F(s) and all(at(divmod_poly(f, double), F(x)) == rest(F(x)) for x in (0, 1)))
        got = divmod_poly(f + [F(0)], cubic)
        if any(at(got, F(x)) != evaluate(answer.strip("$"), x=F(x)) for x in range(5)):
            return False
    return True


def shift(q, answer):
    left, right, v, w = re.search(
        r"\$([^$]+?)P\(x-1\)=([^$]+?)P\(x\)\$를 만족하고 \$P\((-?\d+)\)=(-?\d+)\$", q
    ).groups()
    v, w = int(v), int(w)
    # 6차 이하의 모든 다항식을 미지수로 두고 열 곳에서 등식을 세운다.
    points = [F(x) for x in range(-7, 9)]
    rows = [
        [evaluate(left, x=x) * (x - 1) ** i - evaluate(right, x=x) * x**i for i in range(7)]
        for x in points
    ] + [[F(v) ** i for i in range(7)]]
    found = rank_solve(rows, [F(0)] * len(points) + [F(w)])
    if answer == "조건을 만족하는 다항식은 없다.":
        return found is None
    if found is None:
        return False
    body = re.fullmatch(r"\$P\(x\)=(.+)\$", answer)[1]
    return all(evaluate(body, x=x) == sum(c * x**i for i, c in enumerate(found)) for x in points)


def interval(text, a):
    for part in text.split(" 또는 "):
        s = part.strip("$ ").replace("\\le ", "<=").replace("\\ge ", ">=")
        tokens = re.split(r"(<=|>=|<|>|=)", s)
        values = [a if t == "a" else number(t) for t in tokens[::2]]
        ok = all(
            {"<": x < y, "<=": x <= y, ">": x > y, ">=": x >= y, "=": x == y}[op]
            for x, op, y in zip(values, tokens[1::2], values[1:])
        )
        if ok:
            return True
    return False


def integers(q, answer):
    first, rel, second, k = re.search(
        r"두 부등식 \$(.+?)(>|\\ge )0\$, \$(.+?)<0\$.+정확히 \$(\d+)\$개", q
    ).groups()
    table = {x: evaluate(first, x=F(x)) for x in range(-45, 46)}
    xs = [x for x, v in table.items() if (v > 0 if rel == ">" else v >= 0)]
    for step in range(-4 * 25, 4 * 25 + 1):
        a = F(step, 4)
        count = sum(evaluate(second, x=F(x), a=a) < 0 for x in xs)
        if (count == int(k)) != interval(answer, a):
            return False
    return True


def quartic(q, answer):
    tail = re.search(r"\$x\^4-2ax\^2(.+?)=0\$", q)[1]
    pieces = re.findall(r"((?:\$[^$]+\$(?: 또는 )?)+)이면 \$(\d)\$개", answer)
    edges = {number(e) for e in re.findall(r"(?<![\d}])-?(?:\\dfrac\{\d+\}\{\d+\}|\d+)", answer)}
    edges |= {F(n, 12) for n in range(-12 * 9, 12 * 9 + 1)}
    for a in edges:
        c, disc = evaluate(tail.lstrip("+"), a=a), None
        disc = a * a - c
        # t²-2at+c=0 의 서로 다른 실근을 부호로만 센다.
        if disc < 0:
            n = 0
        elif disc == 0:
            n = 2 if a > 0 else 1 if a == 0 else 0
        elif c < 0:
            n = 2
        elif c == 0:
            n = 3 if a > 0 else 1
        else:
            n = 4 if a > 0 else 0
        claimed = [int(m) for r, m in pieces if interval(r, a)]
        if claimed != [n]:
            return False
    return True


def groups(q, answer):
    boys = int(re.search(r"남학생 \$(\d+)\$명", q)[1])
    sizes = [int(v) for v in re.search(r"각각 \$(\d)\$명, \$(\d)\$명, \$(\d)\$명", q).groups()]
    # 번호 붙은 세 칸에 배정한 뒤 이름이 없으므로 3! 로 나눈다. 여학생이 달라 겹침이 고르다.
    total = 0
    for girls in permutations(range(3)):
        for cells in product(range(3), repeat=boys):
            if cells[0] == cells[1]:
                continue
            people = list(girls) + list(cells)
            total += sorted(people.count(g) for g in range(3)) == sorted(sizes)
    need(total % 6 == 0)
    return answer == f"${total // 6}$"


def gap(q, answer):
    n, d, parity = re.search(r"부터 \$(\d+)\$까지.+차도 \$(\d)\$ 이상이고 세 수의 합이 (짝수|홀수)", q).groups()
    count = sum(
        min(b - a, c - b) >= int(d) and (a + b + c) % 2 == (parity == "홀수")
        for a, b, c in combinations(range(1, int(n) + 1), 3)
    )
    return answer == f"${count}$"


def cells(tex):
    return re.search(r"\\begin\{pmatrix\}(.+?)&(.+?)\\\\(.+?)&(.+?)\\end\{pmatrix\}", tex).groups()


def mm(a, b):
    return (
        a[0] * b[0] + a[1] * b[2],
        a[0] * b[1] + a[1] * b[3],
        a[2] * b[0] + a[3] * b[2],
        a[2] * b[1] + a[3] * b[3],
    )


def add(a, b, k=1):
    return tuple(x + k * y for x, y in zip(a, b))


def square(q, answer):
    first, second = re.findall(r"\\begin\{pmatrix\}.+?\\end\{pmatrix\}", q)
    A = tuple(int(v) for v in cells(first))
    _, u, _, v = cells(second)
    good = []
    for x, y in product(range(-40, 41), repeat=2):
        B = (x, int(u), y, int(v))
        S = add(A, B)
        if mm(S, S) == add(add(mm(A, A), mm(A, B), 2), mm(B, B)):
            good.append((x, y, mm(S, add(A, B, -1))))
    # 정수 격자 밖의 해가 없음은 네 성분의 일차식을 연립하여 본다.
    def diff(x, y):
        B = (F(x), F(int(u)), F(y), F(int(v)))
        S = add(A, B)
        return add(mm(S, S), add(add(mm(A, A), mm(A, B), 2), mm(B, B)), -1)

    o, dx, dy = diff(0, 0), diff(1, 0), diff(0, 1)
    found = rank_solve([[p - r, s - r] for r, p, s in zip(o, dx, dy)], [-r for r in o])
    if answer == "조건을 만족하는 실수 $x$, $y$는 없다.":
        return not good and found is None
    x, y = (int(v) for v in re.match(r"\$x=(-?\d+)\$, \$y=(-?\d+)\$", answer).groups())
    claimed = tuple(int(v) for v in cells(answer))
    return found == [x, y] and good == [(x, y, claimed)]


def commuting(q, answer):
    P = tuple(F(v) for v in cells(q))
    m, n = re.search(r"\$A\^2([+-]\d*)A([+-]\d*)E=O\$", q).groups()
    m, n = (F(v + "1" if v in "+-" else v) for v in (m, n))
    unit = (F(1), F(0), F(0), F(1))
    ok = lambda A: mm(A, P) == mm(P, A) and not any(
        add(add(mm(A, A), A, m), unit, n)
    )
    listed = []
    for tex in re.findall(r"\$([^$]+)\$", answer.split("는 ", 1)[1].split("의 $")[0]):
        if "pmatrix" in tex:
            listed.append(tuple(number(c) for c in cells(tex)))
        else:
            k = tex[:-1]
            listed.append(tuple(v * F({"": "1", "-": "-1"}.get(k, k)) for v in unit))
    count = int(re.search(r"\$(\d+)\$개", answer)[1])
    if len(set(listed)) != count or len(listed) != count or not all(map(ok, listed)):
        return False
    # 네 성분을 모두 정수의 절반으로 바꾸어 본다. 교환 조건을 먼저 물어 빠르게 거른다.
    grid = [F(i, 2) for i in range(-20, 21)]
    seen = set()
    for a, b in product(grid, repeat=2):
        c = b * P[2] / P[1]
        for d in (a, a + F(1, 2), a - 1):
            A = (a, b, c, d)
            if ok(A):
                seen.add(A)
    return seen == set(listed)


CHECKS = {
    "polynomial-lifted-remainder": lifted,
    "polynomial-shift-identity": shift,
    "inequality-two-sided-integers": integers,
    "equation-quartic-root-census": quartic,
    "counting-anchored-groups": groups,
    "counting-gap-parity": gap,
    "matrix-square-expansion": square,
    "matrix-commuting-quadratic": commuting,
}


def mutate(answer):
    for m in re.finditer(r"\d+", answer):
        yield answer[: m.start()] + str(int(m[0]) + 1) + answer[m.end() :]
    if "\\le " in answer:
        yield answer.replace("\\le ", "<", 1)


def main():
    failures = []
    for family in json.load(open(sys.argv[1], encoding="utf-8")):
        name = family["id"].removeprefix("reasoning-h1-")
        check, tampered = CHECKS[name], 0
        for item in family["items"]:
            if not check(item["content"], item["answer"]):
                failures.append((name, item["variant"], item["answer"]))
        # 답 바꾸기는 시간이 드는 유형이 있어 갈래마다 한 문항에서 본다.
        branches = {i["branch"]: i for i in family["items"]}
        for item in branches.values():
            for wrong in mutate(item["answer"]):
                tampered += 1
                try:
                    passed = check(item["content"], wrong)
                except (ValueError, TypeError):
                    passed = False
                if passed:
                    failures.append((name, item["variant"], "변조 통과 " + wrong))
        print(f"{name}: 조건 {len(family['items'])}개 검산, 바꾼 답 {tampered}개 시험")
    for f in failures:
        print("실패", *f)
    print("결과", "실패 %d" % len(failures) if failures else "모두 일치")
    sys.exit(bool(failures))


main()
