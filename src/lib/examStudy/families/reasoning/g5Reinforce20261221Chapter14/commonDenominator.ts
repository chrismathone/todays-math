import {
  divides,
  divisors,
  f,
  family,
  gcd,
  lcm,
  list,
  math,
  only,
  pair,
  range,
  requireCondition,
  result,
  scaled,
  tex,
} from "./shared";

function firstCommonMultiple(a: number, b: number, common: number) {
  const larger = Math.max(a, b);
  const smaller = Math.min(a, b);
  const multiples = range(1, common / larger).map((k) => k * larger);
  return `${math(larger)}의 배수 ${list(multiples)}에서 ${math(smaller)}로 처음 나누어떨어지는 수는 ${math(common)}이다.`;
}

const preserveGrid = family({
  key: "preserve-grid",
  lesson: 3,
  level: 0,
  title: "이전 눈금을 모두 살리는 새 칸막이",
  insight:
    "새 위치뿐 아니라 모든 기존 칸 경계를 보존할 때 기존 전체 칸 수도 새로운 분모의 약수가 되어야 한다.",
  prerequisites: ["e5-1-4-1-c1", "e5-1-2-5-c2"],
  prompt: tex`한 판을 같은 크기의 $@$칸으로 나누어 처음부터 전체의 $\frac{@}{@}$과 $\frac{@}{@}$에 표시했다. 이제 $\frac{@}{@}$의 위치에도 표시한다. 새로운 칸들은 모두 크기가 같고 처음의 모든 칸 경계도 새 경계로 남겨야 한다. 가장 적은 새 칸 수와 주어진 세 분수를 그 칸 수로 통분한 결과를 차례로 쓰고 풀이를 설명하시오.`,
  editions: [
    [12, 1, 3, 1, 4, 1, 8],
    [30, 2, 5, 1, 3, 1, 4],
    [18, 1, 6, 2, 9, 3, 10],
    [35, 3, 7, 1, 5, 1, 6],
  ],
  solve([base, a, b, c, d, e, g]) {
    requireCondition(divides(base, b) && divides(base, d) && gcd(e, g) === 1);
    const common = lcm(base, g);
    const counts = range(1, common / base).map((k) => base * k);
    const printed = [
      f(scaled(a, b, common), common),
      f(scaled(c, d, common), common),
      f(scaled(e, g, common), common),
    ].join(", ");
    const answer = `${math(common)}칸, ${printed}`;
    return result(
      answer,
      [
        math(base),
        `처음의 모든 칸 경계를 남겨 두려면 처음의 각 칸을 같은 개수의 새 칸으로 나눈다. 그래서 새 전체 칸 수는 ${math(base)}의 배수여야 한다.`,
        "처음 칸을 더 잘게 나눈다는 점은 알지만 새 전체 칸에 적용하지 않는다.",
        `첫 경계까지의 ${f(1, base)}가 새 칸 몇 개에 해당해야 한다고 설명한다.`,
        "원래 표시한 두 점만 남으면 된다고 본다.",
      ],
      [
        math(common),
        `새 위치 ${f(e, g)}에도 경계가 있으려면 새 전체 칸 수는 ${math(g)}의 배수여야 한다. ${math(base)}의 배수 ${list(counts)} 중 처음으로 ${math(g)}의 배수인 것은 ${math(common)}이다.`,
        "두 수의 공배수를 찾지만 최소임을 확인하지 않는다.",
        "더 큰 분모의 배수를 차례로 써서 처음 만나는 공배수를 찾는다.",
        "기존 칸 수와 새 표시의 분모를 더한다.",
      ],
      [
        printed,
        `세 분모를 ${math(common)}으로 만들기 위한 배수는 차례로 ${list([common / b, common / d, common / g])}이다. 각 분자에도 같은 수를 곱해서 ${printed}를 얻는다.`,
        "분모는 바르게 통일하지만 일부 분자만 바르게 바꾼다.",
        "새 칸 수를 각 분모로 나누어 한 조각에 대응하는 새 칸 수를 센다.",
        "세 분자에 모두 같은 수를 곱한다.",
      ],
    );
  },
});

const recoverColumn = family({
  key: "recover-column",
  lesson: 3,
  level: 0,
  title: "공통분모를 잃어버린 전시 기록",
  insight:
    "통분 뒤 남은 분자에서 확대 배수를 복원하고, 복원한 공통분모를 기준으로 다른 확대 배수를 구한다.",
  prerequisites: ["e5-1-4-1-c1", "e5-1-2-2-c1"],
  prompt: tex`안내판의 가 기록은 $\frac{@}{@}$, 나 기록은 $\frac{@}{@}$이다. 각각의 분모와 분자에 자연수를 곱하여 통분한 기록을 따로 만들었다. 종이가 젖어 공통분모는 지워지고 가의 새 분자 $@$만 남았다. 통분할 때 쓴 공통분모와 나의 새 분자를 구하고 복원 과정을 설명하시오.`,
  editions: [
    [2, 5, 3, 7, 14],
    [3, 8, 5, 12, 27],
    [4, 9, 5, 6, 24],
    [5, 12, 3, 14, 35],
  ],
  solve([a, b, c, d, newA]) {
    const times = newA / a;
    const common = b * times;
    requireCondition(Number.isInteger(times));
    const newB = scaled(c, d, common);
    const answer = `공통분모 ${math(common)}, 나의 분자 ${math(newB)}`;
    return result(
      answer,
      [
        math(tex`${newA}\div ${a}=${times}`),
        `가의 분자가 ${math(a)}에서 ${math(newA)}가 되었으므로 곱한 수는 ${math(tex`${newA}\div ${a}=${times}`)}이다.`,
        "가의 분자에 곱한 수를 찾으려 한다.",
        "원래 분자의 배수를 써서 남은 분자가 몇 번째인지 센다.",
        "원래 분자와 새 분자의 차를 곱한 수로 사용한다.",
      ],
      [
        math(tex`${b}\times ${times}=${common}`),
        `통분 전후 가의 크기는 같아야 하므로 분모 ${math(b)}에도 ${math(times)}를 곱한다. 되찾은 공통분모는 ${math(tex`${b}\times ${times}=${common}`)}이다.`,
        "분모에도 같은 수를 곱해야 함을 설명한다.",
        "가의 분모가 된 수를 구하고 새 분자와 거꾸로 약분하여 확인한다.",
        "분모는 지워졌으므로 최소공배수를 썼다고 단정한다.",
      ],
      [
        f(newB, common),
        `나는 분모 ${math(d)}를 ${math(common)}으로 만들기 위해 ${math(common / d)}를 곱한다. 분자 ${math(c)}에도 이 수를 곱해 ${f(newB, common)}이 되므로 나의 새 분자는 ${math(newB)}이다.`,
        "나에 곱할 수를 구하나 나의 분자를 구하지 않는다.",
        "공통분모에서 나의 원래 분모에 해당하는 묶음 수를 찾아 분자를 센다.",
        "나에도 가와 같은 배수를 적용한다.",
      ],
    );
  },
});

const gridExtension = family({
  key: "grid-extension",
  lesson: 3,
  level: 1,
  title: "새 기록 하나가 바꾸는 최소 공통분모",
  insight:
    "목표 최소 공통분모의 약수를 역으로 열거해 더 작은 공통분모가 생기는 후보를 제외한다.",
  prerequisites: ["e5-1-2-1-c1", "e5-1-2-5-c3"],
  prompt: tex`가와 나의 분모는 각각 $@$와 $@$이다. 분모를 약분하지 않고 통분한다. 다 기록을 함께 통분했더니 세 분수에 쓸 수 있는 가장 작은 공통분모가 $@$이다. 다는 분자가 일인 분수이고 분모가 $@$ 이상 $@$ 이하이다. 다의 분모를 모두 구하고, 가능한 분모를 가린 근거를 설명하시오.`,
  editions: [
    [4, 6, 36, 5, 24],
    [5, 10, 60, 3, 30],
    [6, 8, 72, 7, 40],
    [6, 10, 90, 8, 46],
  ],
  solve([a, b, goal, low, high]) {
    const current = lcm(a, b);
    const options = divisors(goal).filter((n) => n >= low && n <= high);
    const trials = options.map((n) => lcm(n, current));
    const answer = list(options.filter((_, i) => trials[i] === goal));
    requireCondition(answer !== "" && answer !== list(options));
    return result(
      answer,
      [
        math(current),
        `가와 나만 통분할 때 가장 작은 공통분모는 ${math(a)}와 ${math(b)}의 최소공배수 ${math(current)}이다. 두 분수의 공통분모는 모두 그 배수이다.`,
        "가와 나의 공배수 하나를 구한다.",
        "가와 나의 분모로 모두 나누어떨어지는 수를 작은 것부터 찾는다.",
        "두 분모의 최대공약수를 공통분모의 기준으로 삼는다.",
      ],
      [
        list(options),
        `다의 분모도 세 분수의 공통분모 ${math(goal)}를 나누어떨어지게 해야 한다. ${math(goal)}의 약수 중 요구한 범위에 들어가는 수는 ${list(options)}이다.`,
        "목표 공통분모의 약수에서 일부만 뽑는다.",
        "범위의 수들로 목표 공통분모를 차례로 나누어 본다.",
        "목표 수의 배수를 다의 분모 후보로 삼는다.",
      ],
      [
        answer,
        `각 후보와 ${math(current)}의 최소공배수를 같은 순서로 쓰면 ${list(trials)}이다. ${math(goal)}보다 작은 수가 나오면 ${math(goal)}가 가장 작다는 조건과 맞지 않는다. 따라서 가능한 분모는 ${answer}이다.`,
        "목표 공통분모로 통분되는지는 확인하나 최소인지 판별하지 않는다.",
        `각 후보가 ${math(goal)}보다 작은 공통분모를 만드는지 원래 세 분모를 모두 확인한다.`,
        "후보가 목표의 약수이면 조건을 다 만족한다고 본다.",
      ],
    );
  },
});

const singleSimplification = family({
  key: "single-simplification",
  lesson: 3,
  level: 1,
  title: "한 기록만 미리 약분할 수 있는 인쇄 규칙",
  insight:
    "한쪽을 약분할 수 있는 두 선택의 최소 공통분모를 비교하고, 더 단순해 보이는 분수만 고르는 오류를 피한다.",
  prerequisites: ["e5-1-4-2-c3", "e5-1-2-5-c2"],
  prompt: tex`가 기록은 $\frac{@}{@}$, 나 기록은 $\frac{@}{@}$이다. 둘 중 하나만 먼저 기약분수로 바꾼 뒤, 두 기록의 분모와 분자에 각각 자연수를 곱해 통분한다. 공통분모가 가장 작아지려면 어느 기록을 먼저 기약분수로 바꾸어야 하는지, 그 공통분모와 통분한 결과를 가, 나 순서대로 쓰고 설명하시오.`,
  editions: [
    [6, 18, 8, 12],
    [9, 15, 10, 24],
    [10, 28, 9, 18],
    [8, 24, 9, 27],
  ],
  solve([a, b, c, d]) {
    const g1 = gcd(a, b);
    const g2 = gcd(c, d);
    const ga = lcm(b / g1, d);
    const na = lcm(b, d / g2);
    requireCondition(ga !== na);
    const useGa = ga < na;
    const best = Math.min(ga, na);
    const n1 = useGa ? scaled(a / g1, b / g1, best) : scaled(a, b, best);
    const n2 = useGa ? scaled(c, d, best) : scaled(c / g2, d / g2, best);
    const label = useGa ? "가" : "나";
    const printed = `${f(n1, best)}, ${f(n2, best)}`;
    const answer = `${label}, 공통분모 ${math(best)}, ${printed}`;
    return result(
      answer,
      [
        math(ga),
        `가를 ${math(g1)}로 약분하면 ${f(a / g1, b / g1)}이고, 나의 분모는 ${math(d)} 그대로이다. ${firstCommonMultiple(b / g1, d, ga)}`,
        "가만 약분한 분모 두 개를 구한다.",
        "나의 분모 배수 중 약분한 가의 분모로 처음 나누어떨어지는 것을 고른다.",
        "가를 약분할 때 나도 함께 약분한다.",
      ],
      [
        math(na),
        `나를 ${math(g2)}로 약분하면 ${f(c / g2, d / g2)}이고, 가의 분모는 ${math(b)} 그대로이다. ${firstCommonMultiple(b, d / g2, na)}`,
        "나만 약분한 분모 두 개를 구한다.",
        "가의 분모 배수 중 약분한 나의 분모로 처음 나누어떨어지는 것을 고른다.",
        "나를 약분했는데도 통분에 나의 원래 분모를 사용한다.",
      ],
      [
        printed,
        `${list([ga, na])} 중 ${math(best)}가 작으므로 ${label}를 먼저 약분한다. 이때 각 분모 ${list(useGa ? [b / g1, d] : [b, d / g2])}에 ${list(useGa ? [best / (b / g1), best / d] : [best / b, best / (d / g2)])}를 차례로 곱해 ${math(best)}로 맞추고 각 분자에도 해당하는 수를 곱한다. 따라서 통분한 기록은 ${printed}이다.`,
        "더 작은 공통분모는 찾지만 분자를 모두 구하지 않는다.",
        "선택한 공통분모를 각 분모로 나눈 몫을 각 분자에 곱한다.",
        "약분 후 두 분모 중 더 작은 하나만 보고 선택한다.",
      ],
    );
  },
});

const coupledPanels = family({
  key: "coupled-panels",
  lesson: 3,
  level: 2,
  title: "칸 수를 함께 정하는 두 전시판",
  insight:
    "두 공통분모는 서로 다른 공배수 목록에 속한다. 총량을 보존하며 한쪽 배수에서 실제로 가능한 상대 배수를 찾는다.",
  prerequisites: ["e5-1-2-5-c3", "e5-1-4-1-c1"],
  prompt: tex`가 판에는 $\frac{1}{@}$과 $\frac{1}{@}$, 나 판에는 $\frac{1}{@}$과 $\frac{1}{@}$ 위치에 표시한다. 두 판은 각자 같은 크기의 칸으로 나누고, 표시를 각각 칸의 경계에 찍어야 한다. 두 판의 전체 칸 수의 합이 $@$일 때 가, 나의 칸 수와 네 분수를 각각 자기 판의 칸 수로 통분한 결과를 쓰고 가능한 칸 수의 짝을 찾은 과정을 설명하시오.`,
  editions: [
    [4, 6, 5, 8, 112],
    [6, 9, 4, 5, 114],
    [5, 7, 3, 4, 106],
    [6, 10, 7, 4, 146],
  ],
  solve([a, b, c, d, total]) {
    const ga = lcm(a, b);
    const na = lcm(c, d);
    const candidates = range(1, Math.floor((total - na) / ga)).map(
      (k) => k * ga,
    );
    const rest = candidates.map((n) => total - n);
    const index = only(
      range(0, rest.length - 1).filter((i) => divides(rest[i], na)),
    );
    const x = candidates[index];
    const y = rest[index];
    const printed = `가 ${f(x / a, x)}, ${f(x / b, x)}, 나 ${f(y / c, y)}, ${f(y / d, y)}`;
    const outcome = `${pair(x, y)}칸, ${printed}`;
    return result(
      outcome,
      [
        pair(ga, na),
        `각 판의 두 분모의 최소공배수를 구한다. 가에서는 ${firstCommonMultiple(a, b, ga)} 나에서는 ${firstCommonMultiple(c, d, na)} 같은 크기의 칸 경계에 표시하려면 가와 나의 칸 수는 각각 이 수의 배수여야 한다. 기준이 되는 수의 짝은 ${pair(ga, na)}이다.`,
        "두 판 중 한 판의 최소공배수만 구한다.",
        "두 판 각각의 두 분모로 나누어떨어지는 칸 수를 따로 찾는다.",
        "네 분모의 공배수 하나로 두 판을 같은 칸 수로 나눈다.",
      ],
      [
        pair(x, y),
        `나에는 적어도 ${math(na)}칸이 있어야 하므로 가의 칸 수 후보는 ${list(candidates)}이다. 전체 ${math(total)}에서 각각을 빼면 나의 후보는 ${list(rest)}이다. 이 가운데 ${math(na)}의 배수는 ${math(y)} 하나이므로 칸 수의 짝은 ${pair(x, y)}이다.`,
        "가의 배수를 빠짐없이 구하지만 나의 배수 여부를 확인하지 않는다.",
        "나의 가능한 배수를 정하고 남은 칸 수가 가의 배수인지 하나씩 검사한다.",
        "두 판의 최소공배수를 하나씩 골라 총합이 달라도 확정한다.",
      ],
      [
        printed,
        `가에서는 ${list([x / a, x / b])}, 나에서는 ${list([y / c, y / d])}를 각 분모와 분자에 곱한다. 그 결과를 순서대로 쓰면 ${printed}이다.`,
        "옳은 공통분모를 구하고 일부 분자만 바꾼다.",
        "새로운 칸 수에서 처음 분모 하나가 차지하는 칸 수를 센다.",
        "두 판에서 동일한 전체 칸 수를 공통분모로 쓴다.",
      ],
    );
  },
});

const pairedPlates = family({
  key: "paired-plates",
  lesson: 3,
  level: 2,
  title: "두 인쇄판의 칸 수를 줄이는 카드 배치",
  insight:
    "네 분수를 두 쌍으로 짓는 세 방법을 빠짐없이 구하고 각 짝의 최소공배수 합으로 최적 배치를 고른다.",
  prerequisites: ["e5-1-2-5-c2", "e5-1-4-1-c1"],
  prompt: tex`가, 나, 다, 라 네 카드에 적힌 분수는 차례로 $\frac{1}{@}$, $\frac{1}{@}$, $\frac{1}{@}$, $\frac{1}{@}$이다. 두 인쇄판에 카드를 두 장씩 올려, 같은 판의 두 기록은 약분 없이 자연수를 곱해 통분한다. 두 공통분모의 합을 가장 작게 하려 한다. 어느 카드끼리 같은 판에 놓는지와 두 판의 공통분모를 쓰고 모든 배치를 비교한 과정을 설명하시오.`,
  editions: [
    [4, 6, 5, 8],
    [6, 8, 9, 12],
    [4, 8, 12, 18],
    [6, 7, 14, 15],
  ],
  solve([a, b, c, d]) {
    const mixes = [
      [
        [a, b],
        [c, d],
      ],
      [
        [a, c],
        [b, d],
      ],
      [
        [a, d],
        [b, c],
      ],
    ] as const;
    const pairs = mixes.map(
      ([[a, b], [c, d]]) => [lcm(a, b), lcm(c, d)] as const,
    );
    const labels = ["가와 나, 다와 라", "가와 다, 나와 라", "가와 라, 나와 다"];
    const sums = pairs.map(([x, y]) => x + y);
    const least = Math.min(...sums);
    const ix = only(range(0, 2).filter((i) => sums[i] === least));
    const answer = `${labels[ix]}, 공통분모 ${pair(...pairs[ix])}`;
    return result(
      answer,
      [
        "가와 라, 나와 다",
        "가가 만나는 상대는 나, 다, 라 중 하나이다. 그 상대를 정하면 다른 판에는 남은 두 카드만 올릴 수 있다. 따라서 모든 배치는 가와 나, 다와 라 또는 가와 다, 나와 라 또는 가와 라, 나와 다의 세 가지이다.",
        "배치를 일부 찾지만 가와 짝짓는 기준이 없다.",
        "가가 포함된 판만 정해 서로 다른 배치를 한 번씩 센다.",
        "두 판의 위치만 바꾼 배치를 별도로 센다.",
      ],
      [
        pairs.map((row) => pair(...row)).join(", "),
        `각 짝에서 가장 작은 공통분모는 두 분모의 최소공배수이다. ${mixes.map(([[a, b], [c, d]], i) => `${labels[i]}의 배치를 본다. ${firstCommonMultiple(a, b, pairs[i][0])} ${firstCommonMultiple(c, d, pairs[i][1])}`).join(" ")} 가가 놓인 판부터 두 공통분모를 쓰면 세 배치의 결과는 차례로 ${pairs.map((row) => pair(...row)).join(", ")}이다. 같은 배치에서 더 큰 공통분모를 택하면 합이 커진다.`,
        "일부 배치의 최소공배수만 맞게 구한다.",
        "각 배치의 두 짝에 대해 작은 공배수부터 확인한다.",
        "작은 쪽 분모를 바로 공통분모로 사용한다.",
      ],
      [
        answer,
        `두 판의 공통분모 합은 배치 순서대로 ${list(sums)}이다. 가장 작은 합은 ${math(least)}이므로 배치와 두 판의 공통분모는 ${answer}이다.`,
        "공통분모의 합은 구하지만 최솟값 배치까지 연결하지 않는다.",
        "각 배치의 합을 작은 순서로 놓고 첫 배치를 고른다.",
        "판 하나의 공통분모만 가장 작으면 된다고 판단한다.",
      ],
    );
  },
});

export const commonDenominatorFamilies = [
  preserveGrid,
  recoverColumn,
  gridExtension,
  singleSimplification,
  coupledPanels,
  pairedPlates,
];
