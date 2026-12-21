import {
  divides,
  divisors,
  f,
  family,
  gcd,
  list,
  math,
  only,
  pair,
  range,
  requireCondition,
  result,
  tex,
} from "./shared";

const twoColors = family({
  key: "two-color-reductions",
  lesson: 2,
  level: 0,
  title: "두 색의 기록을 함께 간단하게 바꾸기",
  insight:
    "전체에서 한 색을 뺀 나머지에도 같은 공약수가 성립함을 보이고 두 기약분수를 함께 만든다.",
  prerequisites: ["e3-1-6-1-c2", "e5-1-2-3-c2"],
  prompt: tex`기록 상자에 초록 표지와 보라 표지가 합해 $@$장 들어 있고 초록 표지는 $@$장이다. 초록 부분을 한 번에 기약분수로 나타낼 때 나눈 수를 보라 부분에도 쓰려고 한다. 두 부분을 각각 기약분수로 나타내고, 왜 같은 수로 각각 한 번에 약분할 수 있는지 설명하시오.`,
  editions: [
    [42, 18],
    [52, 32],
    [63, 28],
    [60, 22],
  ],
  solve([all, green]) {
    const purple = all - green;
    const greenDivisors = divisors(green);
    const common = greenDivisors.filter((d) => divides(all, d));
    const max = common.at(-1)!;
    const answer = `초록 ${f(green / max, all / max)}, 보라 ${f(purple / max, all / max)}`;
    return result(
      answer,
      [
        math(purple),
        `보라 표지는 전체 ${math(all)}장에서 초록 표지 ${math(green)}장을 뺀 ${math(purple)}장이다. 두 부분을 전체에 대한 분수로 쓰면 각각 ${f(green, all)}와 ${f(purple, all)}이다.`,
        "보라 표지의 수를 구하지만 두 분수를 세우지 않는다.",
        "전체 칸을 함께 쓰는 두 부분의 개수를 따로 표시한다.",
        "보라 부분의 분모에 보라 표지 수를 쓴다.",
      ],
      [
        math(max),
        `초록 표지 수의 약수 ${list(greenDivisors)} 중 전체도 나누어떨어지게 하는 수는 ${list(common)}이다. 따라서 초록 부분은 최대공약수 ${math(max)}로 나눈다.`,
        "공약수를 구하지만 가장 큰 수를 고르지 않는다.",
        "두 수를 공약수로 끝까지 나누고 사용한 수를 곱한다.",
        "공약수 대신 전체의 가장 큰 약수를 사용한다.",
      ],
      [
        answer,
        `전체와 초록 수를 함께 나누는 수는 그 차인 보라 수도 나눈다. 전체와 보라 수를 함께 나누는 수도 그 차인 초록 수를 나눈다. 따라서 두 부분의 최대공약수는 똑같이 ${math(max)}이고, 분모와 분자를 이 수로 나누면 ${answer}가 된다.`,
        "두 기약분수는 구하지만 공약수 목록이 같은 이유를 설명하지 않는다.",
        "전체와 보라 수의 공약수도 적어 초록 쪽 목록과 비교한다.",
        "두 분모가 같다는 이유만으로 두 최대공약수가 같다고 단정한다.",
      ],
    );
  },
});

const sharedReduction = family({
  key: "shared-reduction",
  lesson: 2,
  level: 0,
  title: "두 기록에 공통으로 쓰는 약분 도장",
  insight:
    "각 분수의 약분 가능 목록을 공통 도장과 개별 도장으로 나누고, 남은 약분 가능성을 구별한다.",
  prerequisites: ["e5-1-2-3-c3"],
  prompt: tex`가에는 $\frac{@}{@}$, 나에는 $\frac{@}{@}$가 적혀 있다. 먼저 두 분수에 공통 도장을 찍는데, 도장에 적힌 자연수 하나로 각 분수의 분모와 분자를 모두 나누어야 한다. 공통 도장에는 가능한 가장 큰 수를 적는다. 그 뒤에도 기약분수가 아닌 기록이 있으면 그 기록만 한 번 더 약분한다. 도장의 수와 한 번 더 약분하는 기록, 마지막 두 기약분수를 설명하시오.`,
  editions: [
    [12, 20, 16, 24],
    [15, 35, 30, 45],
    [18, 30, 24, 48],
    [28, 42, 14, 16],
  ],
  solve([a, b, c, d]) {
    const g1 = gcd(a, b);
    const g2 = gcd(c, d);
    const usable = divisors(g1).filter((k) => divides(g2, k));
    const shared = usable.at(-1)!;
    const next = only(
      [
        ["가", g1 / shared],
        ["나", g2 / shared],
      ].filter(([, n]) => Number(n) > 1),
    )[0];
    const answer = `도장 ${math(shared)}, 다시 약분하는 기록 ${next}, 가 ${f(a / g1, b / g1)}, 나 ${f(c / g2, d / g2)}`;
    return result(
      answer,
      [
        pair(g1, g2),
        `가와 나의 분모와 분자의 공약수는 각각 ${list(divisors(g1))}과 ${list(divisors(g2))}이다. 따라서 각 최대공약수는 차례로 ${pair(g1, g2)}이다.`,
        "한쪽 기록에서만 공약수를 모두 찾는다.",
        "각 기록을 기약분수로 바꾸어 약분한 수의 약수를 찾는다.",
        "분모 두 수의 공약수만 구한다.",
      ],
      [
        math(shared),
        `두 목록에 모두 있는 수는 ${list(usable)}이고 가장 큰 수는 ${math(shared)}이다. 이 도장을 찍은 뒤에는 가가 ${f(a / shared, b / shared)}, 나가 ${f(c / shared, d / shared)}이다.`,
        "공통으로 나눌 수 있는 수를 찾지만 가장 큰 것을 고르지 않는다.",
        "두 최대공약수의 최대공약수를 구한다.",
        "더 큰 쪽 최대공약수를 두 기록에 함께 쓴다.",
      ],
      [
        answer,
        `남은 최대공약수는 가가 ${math(g1 / shared)}, 나가 ${math(g2 / shared)}이다. 이 중 ${math(1)}보다 큰 수가 있는 ${next}만 한 번 더 약분하므로 ${answer}이다.`,
        "다시 약분할 기록은 찾지만 마지막 결과를 모두 쓰지 않는다.",
        "도장 뒤 두 기록의 공약수를 각각 새로 구한다.",
        "공통 도장 뒤 두 기록이 모두 기약분수라고 본다.",
      ],
    );
  },
});

const numeratorRepair = family({
  key: "numerator-repair",
  lesson: 2,
  level: 1,
  title: "기약분수의 분모에 맞추는 가장 작은 수정",
  insight:
    "목표 분모로부터 필요한 약분 수를 뒤집어 알아낸 뒤 배수 후보에서 약분이 너무 많이 되는 수를 제외한다.",
  prerequisites: ["e5-1-2-1-c2", "e5-1-2-3-c2"],
  prompt: tex`분수 $\frac{@}{@}$에서 분자는 원래보다 크게 고치되 분모는 그대로 둔다. 고친 분수는 진분수이고 기약분수로 나타내면 분모가 $@$이어야 한다. 조건을 만족시키면서 분자를 가장 조금 늘렸을 때, 늘린 수와 최종 기약분수를 구하고 풀이를 설명하시오.`,
  editions: [
    [8, 30, 6],
    [11, 48, 8],
    [9, 60, 10],
    [15, 84, 12],
  ],
  solve([start, d, target]) {
    requireCondition(divides(d, target));
    const by = d / target;
    const multiples = range(start + 1, d - 1).filter((n) => divides(n, by));
    const next = multiples.find((n) => gcd(d, n) === by)!;
    requireCondition(next > multiples[0]);
    const tested = multiples.filter((n) => n <= next);
    const final = f(next / by, target);
    const answer = `${math(next - start)} 늘리고, ${final}`;
    return result(
      answer,
      [
        math(by),
        `처음 분모 ${math(d)}에서 기약분수의 분모 ${math(target)}를 얻으려면 ${math(tex`${d}\div ${target}=${by}`)}로 나누어야 한다. 고친 분자도 ${math(by)}의 배수여야 한다.`,
        "목표 분모로부터 나누는 수를 구하려 한다.",
        "목표 분모를 처음 분모까지 몇 배 해야 하는지 찾는다.",
        "고친 분자를 목표 분모의 배수로 제한한다.",
      ],
      [
        list(tested),
        `${math(start)}보다 큰 ${math(by)}의 배수를 작은 것부터 확인하면 ${list(tested)}를 만난다. ${math(by)}로 먼저 나눈 분자는 차례로 ${list(tested.map((n) => n / by))}이고, 새 분모 ${math(target)}와의 최대공약수는 ${list(tested.map((n) => gcd(n / by, target)))}이다. 마지막 후보에서 처음으로 기약분수가 된다.`,
        "분자 후보를 찾지만 더 약분되는 후보를 확인하지 않는다.",
        `분모 ${math(target)}인 기약분수의 분자를 작은 수부터 찾고 원래 분자로 되돌린다.`,
        "첫 배수를 무조건 고른다.",
      ],
      [
        final,
        `따라서 분자는 ${math(next)}로 고쳐 ${math(next - start)} 늘린다. ${f(next, d)}의 분모와 분자를 ${math(by)}로 나누어 ${final}을 얻는다.`,
        "고친 분자를 찾아도 증가량이나 기약분수를 빠뜨린다.",
        "기약분수에서 거꾸로 확인해 원래 분자와의 차를 계산한다.",
        "고친 분자 전체를 증가량으로 쓴다.",
      ],
    );
  },
});

const reducedGap = family({
  key: "reduced-gap",
  lesson: 2,
  level: 1,
  title: "기약분수로 인쇄할 때 가장 가까운 두 숫자",
  insight:
    "인쇄 조건이 분수값 비교와 다름을 파악하고 약분 후의 분모와 분자 차를 비교한다.",
  prerequisites: ["e5-1-2-3-c2", "e5-1-2-4-c1"],
  prompt: tex`가, 나, 다 기록은 각각 $\frac{@}{@}$, $\frac{@}{@}$, $\frac{@}{@}$이다. 먼저 각각을 기약분수로 고쳐 인쇄한다. 글자 크기는 모두 같고, 인쇄한 기록의 분모와 분자의 차가 가장 작은 기록 하나에 밑줄을 긋는다. 밑줄을 그을 기록의 이름과 기약분수, 분모와 분자의 차를 쓰고, 다른 두 기록과 비교한 과정을 설명하시오.`,
  editions: [
    [3, 9, 12, 18, 30, 42],
    [8, 14, 12, 27, 16, 48],
    [6, 14, 12, 25, 16, 44],
    [10, 24, 15, 36, 14, 35],
  ],
  solve([a, b, c, d, e, g]) {
    const originals = [
      [a, b],
      [c, d],
      [e, g],
    ] as const;
    const commonDivisors = originals.map(([n, d]) =>
      divisors(n).filter((k) => divides(d, k)),
    );
    const largest = commonDivisors.map((row) => row.at(-1)!);
    const reduced = originals.map(
      ([n, d], i) => [n / largest[i], d / largest[i]] as const,
    );
    const gaps = reduced.map(([n, d]) => d - n);
    const min = Math.min(...gaps);
    requireCondition(gaps.filter((x) => x === min).length === 1);
    const ix = gaps.indexOf(min);
    const label = ["가", "나", "다"][ix];
    const printed = reduced.map(([n, d]) => f(n, d));
    const all = printed.join(", ");
    const answer = `${label} ${printed[ix]}, 차 ${math(min)}`;
    return result(
      answer,
      [
        list(largest),
        `세 기록에서 분자의 약수 중 분모도 나누어떨어지게 하는 수를 찾는다. 가, 나, 다의 공약수 목록은 차례로 ${commonDivisors.map((row) => pair(...row)).join(", ")}이다. 각 목록에서 가장 큰 수를 골라 최대공약수 ${list(largest)}를 얻는다.`,
        "일부 기록에서만 최대공약수를 구한다.",
        "각각 공약수로 더 이상 나눌 수 없을 때까지 나눈다.",
        "세 기록에 모두 같은 수로 나누어야 한다고 여긴다.",
      ],
      [
        all,
        `각 최대공약수로 그 기록의 분모와 분자를 나누면 기약분수는 가, 나, 다 순서로 ${all}이다.`,
        "한두 기록의 기약분수만 맞게 쓴다.",
        "분모와 분자를 단계적으로 약분해 동일한 결과를 구한다.",
        "분자만 나누거나 서로 다른 수로 나눈다.",
      ],
      [
        answer,
        `인쇄하고 나서 분모에서 분자를 뺀 값은 ${list(gaps)}이다. 그중 가장 작은 차는 ${math(min)}이므로 밑줄은 ${answer}에 해당하는 기록에 긋는다.`,
        "약분 후 차를 구하지만 다른 기록과 비교하지 않는다.",
        "약분 전의 차를 각 약분 수로 나누어도 인쇄한 두 수의 차를 구할 수 있다.",
        "약분 전 분모와 분자의 차를 그대로 비교한다.",
      ],
    );
  },
});

const reductionMenu = family({
  key: "reduction-menu",
  lesson: 2,
  level: 2,
  title: "한 번 약분해 얻는 서로 다른 기록의 수",
  insight:
    "한 번의 약분 결과 수와 최대공약수의 약수 수를 연결해 최대공약수 후보를 고른 뒤 원래 분자를 제한한다.",
  prerequisites: ["e5-1-2-2-c2", "e5-1-2-3-c3"],
  prompt: tex`분모가 $@$인 진분수가 있다. 분자는 $@$ 이상 $@$ 이하인 자연수이다. 분모와 분자를 같은 자연수로 한 번만 나눈다. 나누는 수는 $1$보다 크고, 나머지 없이 둘 다 나누어지는 수만 쓴다. 이렇게 얻는 기록은 약분한 직후의 분모와 분자를 그대로 적으며 그 기록이 정확히 $@$가지이다. 가능한 원래 분자를 모두 쓰고, 다른 분자가 안 되는 이유를 설명하시오.`,
  editions: [
    [36, 6, 29, 3],
    [64, 9, 53, 4],
    [72, 8, 54, 5],
    [80, 7, 73, 5],
  ],
  solve([d, low, high, count]) {
    const options = divisors(d).filter((k) => divisors(k).length === count + 1);
    const possible = range(low, high).filter((n) =>
      options.some((k) => divides(n, k)),
    );
    const proven = possible.filter((n) => options.includes(gcd(n, d)));
    requireCondition(proven.length > 0 && proven.length < possible.length);
    const answer = list(proven);
    return result(
      answer,
      [
        list(options),
        `나누는 수는 최대공약수의 약수 가운데 ${math(1)}보다 큰 수이다. 나누는 수가 다르면 나온 분모도 달라진다. 따라서 최대공약수는 약수가 ${math(count + 1)}개인 ${math(d)}의 약수여야 한다. ${math(d)}의 약수 ${list(divisors(d))} 중 그 조건을 만족하는 수는 ${list(options)}이다.`,
        "결과 수가 공약수의 개수와 관련된다는 점을 설명한다.",
        "분모의 약수마다 나눌 수 있는 수를 세어 최대공약수 후보를 판별한다.",
        "처음 기록을 약분 결과에 포함한다.",
      ],
      [
        list(possible),
        `분자는 이 최대공약수 후보 중 적어도 하나의 배수여야 한다. ${math(low)} 이상 ${math(high)} 이하에서 해당하는 배수를 모두 모으면 ${list(possible)}이다.`,
        "최대공약수 후보 중 일부의 배수만 찾는다.",
        "분자가 될 구간에 놓인 수를 차례로 보고 최대공약수 후보로 나누어 본다.",
        "분자는 최대공약수 그 자체여야 한다고 여긴다.",
      ],
      [
        answer,
        `분자 후보의 실제 최대공약수를 같은 순서로 쓰면 ${list(possible.map((n) => gcd(n, d)))}이다. 배수 조건을 만족해도 최대공약수가 달라 약분 결과 수가 바뀔 수 있다. 정확한 최대공약수 조건을 만족하는 분자는 ${answer}이다.`,
        "배수 후보에서 일부의 실제 최대공약수만 확인한다.",
        "후보마다 분모와의 공약수를 직접 적고 일보다 큰 공약수의 개수를 센다.",
        "배수 조건만으로 가능한 분자를 전부 확정한다.",
      ],
    );
  },
});

const changedNumerator = family({
  key: "changed-numerator",
  lesson: 2,
  level: 2,
  title: "고치기 전과 뒤의 약분 단서로 분자 복원",
  insight:
    "정확한 최대공약수 조건을 각각의 배수 조건으로 완화해 후보를 줄이고, 두 최대공약수의 정확한 값으로 검증한다.",
  prerequisites: ["e5-1-2-3-c2", "e5-1-2-1-c2"],
  prompt: tex`분모가 $@$인 진분수의 분자에 $@$을 더해 새 진분수를 만들었다. 처음 분수의 분모와 분자의 최대공약수는 $@$이고, 새 분수에서는 $@$이다. 처음 분자는 $@$ 이상 $@$ 이하이다. 처음 분자와 두 분수의 기약분수를 구하고 가능한 다른 분자가 없는 이유를 설명하시오.`,
  editions: [
    [36, 4, 6, 2, 3, 25],
    [40, 6, 4, 10, 3, 32],
    [42, 3, 7, 2, 4, 30],
    [60, 5, 10, 15, 8, 40],
  ],
  solve([d, increment, first, second, low, high]) {
    const before = range(low, high).filter(
      (n) => divides(n, first) && n + increment < d,
    );
    const both = before.filter((n) => divides(n + increment, second));
    const actual = both.map((n) => [gcd(n, d), gcd(n + increment, d)]);
    const chosen = only(
      both.filter((_, i) => actual[i][0] === first && actual[i][1] === second),
    );
    const answer = `처음 분자 ${math(chosen)}, 기약분수는 처음 ${f(chosen / first, d / first)}, 나중 ${f((chosen + increment) / second, d / second)}`;
    return result(
      answer,
      [
        list(before),
        `처음 분자는 ${math(first)}의 배수여야 한다. 주어진 범위에 있으면서 ${math(increment)}을 더해도 ${math(d)}보다 작은 분자는 ${list(before)}이다.`,
        "첫 최대공약수에서 분자가 배수임을 알아낸다.",
        "범위 안의 자연수에 첫 공약수 조건을 적용한다.",
        "처음 분자가 최대공약수와 같다고 단정한다.",
      ],
      [
        list(both),
        `여기에 ${math(increment)}을 더한 값은 순서대로 ${list(before.map((n) => n + increment))}이다. 이 결과가 ${math(second)}의 배수인 처음 분자만 남기면 ${list(both)}이다.`,
        "나중의 분자를 구하지만 나중 공약수 조건을 일부만 확인한다.",
        "나중 분자의 배수를 먼저 쓰고 더한 수를 빼서 처음 후보와 맞춘다.",
        "더하기 전 분자에 나중 최대공약수의 배수 조건을 적용한다.",
      ],
      [
        answer,
        `남은 분자에서 처음과 나중의 최대공약수의 짝을 차례로 쓰면 ${actual.map((row) => pair(...row)).join(", ")}이다. 두 최대공약수가 ${pair(first, second)}인 경우는 ${math(chosen)}뿐이다. 분모와 분자를 각 최대공약수로 나누어 ${answer}를 얻는다.`,
        "올바른 처음 분자를 찾지만 두 기약분수 중 하나를 빠뜨린다.",
        "최대공약수 후보로 나눈 뒤 두 결과가 정말 기약분수인지 각각 확인한다.",
        "나누어떨어진다는 사실만으로 최대공약수를 확정한다.",
      ],
    );
  },
});

export const reductionFamilies = [
  twoColors,
  sharedReduction,
  numeratorRepair,
  reducedGap,
  reductionMenu,
  changedNumerator,
];
