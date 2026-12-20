import {
  f,
  family,
  fractionList,
  lcm,
  list,
  math,
  only,
  pair,
  range,
  requireCondition,
  result,
  scaled,
  simplify,
  tex,
} from "./shared";

const shortestDeficit = family({
  key: "shortest-deficit",
  lesson: 4,
  level: 0,
  title: "완성까지 남은 부분으로 비교하는 세 기록",
  insight:
    "완성 표시의 크기를 남은 부분으로 바꾸면 작고 큰 관계가 반대로 대응한다.",
  prerequisites: ["e3-1-6-1-c2", "e5-1-4-3-c1"],
  prompt: tex`가, 나, 다는 같은 넓이의 작품을 칠하고 있다. 칠한 부분은 전체의 $\frac{@}{@}$, $\frac{@}{@}$, $\frac{@}{@}$이다. 전체를 통분하여 직접 비교하는 대신, 아직 칠하지 않은 부분을 각각 나타내고 비교한다. 누가 가장 많이 칠했는지 풀이를 설명하시오.`,
  editions: [
    [7, 8, 8, 9, 10, 12],
    [13, 15, 11, 12, 7, 9],
    [14, 15, 10, 12, 13, 18],
    [8, 9, 9, 12, 14, 15],
  ],
  solve([a, b, c, d, e, g]) {
    const fractions = [
      [a, b],
      [c, d],
      [e, g],
    ] as const;
    const common = lcm(lcm(b, d), g);
    const missing = fractions.map(([n, d]) => d - n);
    const plain = missing.map((n, i) => f(n, fractions[i][1])).join(", ");
    const nums = missing.map((n, i) => scaled(n, fractions[i][1], common));
    const least = Math.min(...nums);
    const index = only(range(0, 2).filter((i) => nums[i] === least));
    const label = ["가", "나", "다"][index];
    const [top, bottom] = fractions[index];
    const answer = `${label}, ${f(top, bottom)}`;
    return result(
      answer,
      [
        plain,
        `각 분모는 같은 넓이의 작품 하나를 나눈 칸 수이다. 전체에서 칠한 칸을 빼면 가, 나, 다의 남은 부분은 ${plain}이다.`,
        "한두 작품에서 칠하지 않은 부분을 구한다.",
        "같은 분모로 전체를 나타내고 칠한 부분을 뺀다.",
        "칠하지 않은 부분의 분자를 찾을 때 분자는 그대로 두고 분모만 바꾼다.",
      ],
      [
        list(nums),
        `남은 부분을 ${math(common)}으로 통분한다. 가, 나, 다 순서로 분모와 분자에 ${list([common / b, common / d, common / g])}를 곱하면 분자는 ${list(nums)}이다. 같은 크기 조각 중 가장 작은 수 ${math(least)}가 남은 작품은 ${label}이다.`,
        "남은 부분을 통분하지만 가장 작은 수를 고르지 않는다.",
        "남은 부분끼리 짝지어 같은 분모로 비교해 가장 작은 쪽을 찾는다.",
        "남은 부분의 분모가 크다는 이유만으로 더 적게 남았다고 본다.",
      ],
      [
        answer,
        `작품의 넓이가 같아 남은 쪽이 작을수록 칠한 쪽이 크다. 따라서 가장 많이 칠한 기록은 ${answer}이다.`,
        "남은 부분의 크기는 비교하지만 칠한 부분에 연결하지 않는다.",
        "남은 분자 각각을 공통분모에서 빼 칠한 부분을 비교한다.",
        "가장 많이 남은 작품을 가장 많이 칠했다고 결론짓는다.",
      ],
    );
  },
});

const wholeBands = family({
  key: "whole-bands",
  lesson: 4,
  level: 0,
  title: "완성 분량과 남은 조각을 나누어 비교하기",
  insight:
    "자연수 부분이 다른 기록을 먼저 분리한 뒤 같은 자연수 부분 안에서만 다른 분모를 맞춘다.",
  prerequisites: ["e3-2-4-6-c2", "e5-1-4-3-c1"],
  prompt: tex`녹음한 길이를 일정한 단위로 재어 가는 $@\frac{@}{@}$, 나는 $@\frac{@}{@}$, 다는 $@\frac{@}{@}$로 적었다. 세 기록을 짧은 순서대로 쓰시오. 자연수 부분만으로 가려지는 기록과 분수 부분까지 봐야 하는 기록을 나누어 설명하시오.`,
  editions: [
    [2, 3, 5, 1, 5, 6, 2, 5, 8],
    [3, 2, 7, 3, 3, 10, 4, 1, 6],
    [4, 7, 9, 5, 1, 2, 4, 5, 6],
    [3, 7, 11, 3, 5, 8, 2, 3, 4],
  ],
  solve([w, a, b, x, c, d, y, e, g]) {
    const rows = [
      { whole: w, n: a, d: b, label: "가" },
      { whole: x, n: c, d: d, label: "나" },
      { whole: y, n: e, d: g, label: "다" },
    ];
    const same = rows.filter((r, i) =>
      rows.some((s, j) => i !== j && s.whole === r.whole),
    );
    requireCondition(same.length === 2);
    const [first, second] = same;
    const separate = only(rows.filter((r) => r.whole !== first.whole));
    const common = lcm(first.d, second.d);
    const firstN = scaled(first.n, first.d, common);
    const secondN = scaled(second.n, second.d, common);
    requireCondition(firstN !== secondN);
    const ordered = firstN < secondN ? [first, second] : [second, first];
    const order =
      separate.whole < first.whole
        ? [separate, ...ordered]
        : [...ordered, separate];
    const answer = order.map((r) => r.label).join(", ");
    const printed = `${f(firstN, common)}, ${f(secondN, common)}`;
    return result(
      answer,
      [
        separate.label,
        `자연수 부분은 가, 나, 다 순서로 ${list([w, x, y])}이다. ${separate.label}의 자연수 부분만 다르다. 나머지 부분은 모두 한 단위보다 작으므로 ${separate.label}는 다른 두 기록보다 ${separate.whole < first.whole ? "짧다" : "길다"}.`,
        "자연수 부분이 다른 기록을 찾는다.",
        "세 기록을 두 자연수 사이의 구간에 각각 놓아 본다.",
        "자연수 부분이 달라도 분수 부분이 크면 전체가 크다고 본다.",
      ],
      [
        printed,
        `자연수 부분이 같은 ${first.label}와 ${second.label}에서는 분수 부분만 비교한다. 분모를 ${math(common)}으로 맞추려고 각각 ${list([common / first.d, common / second.d])}를 곱하면 분수 부분은 ${printed}이다.`,
        "비교할 두 기록은 찾지만 통분한 분자를 둘 다 구하지 않는다.",
        "가분수로 바꾸어 같은 자연수 부분이 있는 두 기록을 통분한다.",
        "분모가 다른 두 기록의 분자만 바로 비교한다.",
      ],
      [
        answer,
        `같은 분모에서 ${math(Math.min(firstN, secondN))}가 ${math(Math.max(firstN, secondN))}보다 작으므로 ${ordered[0].label}가 ${ordered[1].label}보다 짧다. 자연수 부분이 다른 기록까지 넣으면 짧은 순서는 ${answer}이다.`,
        "같은 자연수 부분의 두 기록만 순서대로 놓는다.",
        "세 기록을 가분수로 바꾸어 모두 통분해 결과를 확인한다.",
        "짧은 순서와 긴 순서를 뒤집어 적는다.",
      ],
    );
  },
});

const benchDistance = family({
  key: "bench-distance",
  lesson: 4,
  level: 1,
  title: "목표에 더 가까운 밑줄 표시",
  insight: "목표 양쪽의 길이를 같은 단위의 차로 바꾸어 거리의 크기를 비교한다.",
  prerequisites: ["e5-1-4-3-c1", "e4-2-1-2-c1"],
  prompt: tex`가 표시의 위치는 $\frac{@}{@}$, 목표 위치는 $\frac{@}{@}$, 나 표시의 위치는 $\frac{@}{@}$이다. 세 위치는 같은 단위 구간에서 왼쪽 끝부터 잰 값이다. 목표에 더 가까운 표시의 이름과 그 거리를 기약분수로 구하고, 왜 그 표시가 더 가까운지 설명하시오.`,
  editions: [
    [1, 3, 1, 2, 5, 8],
    [3, 8, 5, 12, 1, 2],
    [5, 12, 1, 2, 2, 3],
    [1, 4, 3, 8, 2, 5],
  ],
  solve([a, b, m, k, c, d]) {
    const common = lcm(lcm(b, k), d);
    const nums = [
      scaled(a, b, common),
      scaled(m, k, common),
      scaled(c, d, common),
    ];
    const left = nums[1] - nums[0];
    const right = nums[2] - nums[1];
    requireCondition(left > 0 && right > 0 && left !== right);
    const label = left < right ? "가" : "나";
    const best = Math.min(left, right);
    const [n, d2] = simplify(best, common);
    const answer = `${label}, ${f(n, d2)}`;
    return result(
      answer,
      [
        fractionList(nums, common),
        `세 분모 ${list([b, k, d])}의 최소공배수인 ${math(common)}을 쓴다. 분모와 분자에 각각 ${list([common / b, common / k, common / d])}를 곱하면 세 위치는 ${fractionList(nums, common)}이다.`,
        "두 위치를 통분하거나 공통분모만 구한다.",
        "가와 목표, 목표와 나를 따로 통분해 차를 구할 준비를 한다.",
        "서로 다른 분모를 둔 채 분자끼리 뺀다.",
      ],
      [
        list([left, right]),
        `목표의 왼쪽에 있는 가까지는 통분한 분자 ${math(nums[1])}에서 ${math(nums[0])}을 빼고, 오른쪽에 있는 나까지는 ${math(nums[2])}에서 ${math(nums[1])}을 뺀다. ${f(1, common)}씩 잰 두 거리의 칸 수는 ${list([left, right])}이다.`,
        "둘 중 한 거리만 맞게 구한다.",
        "왼쪽 끝부터의 칸 수를 써 두 차를 확인한다.",
        "왼쪽 표시의 분자에서 목표의 분자를 빼려 한다.",
      ],
      [
        answer,
        `같은 크기 조각에서 ${math(best)}개가 더 짧으므로 ${label}가 가깝다. 거리 ${f(best, common)}의 분모와 분자를 ${math(best / n)}로 나누어 기약분수로 쓰면 ${f(n, d2)}이다. 답은 ${answer}이다.`,
        "더 가까운 기록은 고르지만 거리의 기약분수를 구하지 않는다.",
        "두 거리를 각각 기약분수로 나타낸 뒤 통분하여 비교한다.",
        "위치가 더 큰 표시가 목표에 더 가깝다고 판단한다.",
      ],
    );
  },
});

const evenWindow = family({
  key: "even-window",
  lesson: 4,
  level: 1,
  title: "두 표지 사이를 지나가는 짝수 카드",
  insight:
    "다른 분모의 두 경계를 같은 단위로 읽고, 분자의 범위와 짝수 조건을 차례로 적용한다.",
  prerequisites: ["e5-1-4-3-c1", "e5-1-2-1-c2"],
  prompt: tex`분모가 $@$인 진분수 카드 중 분자가 짝수인 것만 진열한다. 그중 $\frac{@}{@}$보다 크고 $\frac{@}{@}$보다 작은 카드가 몇 장인지 구하고, 해당하는 카드를 약분하지 않은 채 모두 써서 설명하시오.`,
  editions: [
    [18, 2, 9, 2, 3],
    [20, 3, 10, 7, 10],
    [24, 1, 3, 3, 4],
    [30, 4, 15, 3, 5],
  ],
  solve([d, a, b, c, k]) {
    const common = lcm(lcm(d, b), k);
    const low = scaled(a, b, common);
    const high = scaled(c, k, common);
    const factor = common / d;
    const all = range(1, d - 1).filter(
      (n) => n * factor > low && n * factor < high,
    );
    const evens = all.filter((n) => n % 2 === 0);
    requireCondition(evens.length > 0 && evens.length < all.length);
    const answer = `${math(evens.length)}장, ${fractionList(evens, d)}`;
    return result(
      answer,
      [
        pair(low, high),
        `분모 ${list([d, b, k])}를 ${math(common)}으로 맞춘다. 양 끝의 분자에 각각 ${list([common / b, common / k])}를 곱하면 양 끝의 새 분자는 ${pair(low, high)}이다.`,
        "양 끝 중 하나를 공통분모로 나타낸다.",
        "같은 분모인 카드 분자 범위로 양 끝의 위치를 읽는다.",
        "끝 분수의 분자만 그대로 비교한다.",
      ],
      [
        list(all),
        `카드의 분자에 ${math(factor)}를 곱한 수가 ${math(low)}보다 크고 ${math(high)}보다 작아야 한다. 그 두 값과 같은 경우를 빼고 얻는 원래 분자의 범위는 ${list(all)}이다.`,
        "통분한 분자 경계를 찾지만 원래 분자 범위로 바꾸지 않는다.",
        "분모가 알려진 카드를 하나씩 통분하여 두 끝과 비교한다.",
        "경계와 같은 카드도 넣는다.",
      ],
      [
        answer,
        `이 가운데 ${math(2)}로 나누어떨어지는 원래 분자는 ${list(evens)}이다. 따라서 답은 ${answer}이다.`,
        "짝수 분자를 골라 내지만 개수나 분수 목록을 빠뜨린다.",
        "짝수 분자를 먼저 적고 각각이 경계 사이인지 확인한다.",
        "통분한 새 분자가 짝수인 카드를 고른다.",
      ],
    );
  },
});

const balancedScores = family({
  key: "balanced-scores",
  lesson: 4,
  level: 2,
  title: "낮은 쪽 점수를 높이는 표 배분",
  insight:
    "일정한 분자 합에서 한 분수는 커지고 다른 분수는 작아짐을 이용해 순서가 바뀌는 경계 양쪽만 비교한다.",
  prerequisites: ["e5-1-4-3-c1", "e3-1-6-4-c2"],
  prompt: tex`가 판은 전체 $@$칸, 나 판은 전체 $@$칸이다. 두 판에 합해서 $@$장의 확인 표지를 붙인다. 칸 하나에는 한 장만 붙이고, 각 판에 표지를 적어도 한 장 붙이며 각 판에 빈 칸도 남긴다. 각 판의 점수는 전체 칸 중 표지가 붙은 부분의 분수이다. 두 판 중 낮은 점수를 가능한 한 높게 하려면 각 판에 몇 장을 붙여야 하는지와 그때의 낮은 점수를 풀이와 함께 쓰시오.`,
  editions: [
    [7, 9, 10],
    [8, 11, 14],
    [6, 10, 8],
    [9, 12, 16],
  ],
  solve([a, b, total]) {
    const common = lcm(a, b);
    const trials = range(
      Math.max(1, total - b + 1),
      Math.min(a - 1, total - 1),
    );
    const scores = trials.map((n) => [
      scaled(n, a, common),
      scaled(total - n, b, common),
    ]);
    const edge = scores.findIndex(([x, y]) => x >= y);
    requireCondition(edge > 0);
    const edgeA = trials[edge - 1];
    const edgeB = trials[edge];
    const before = Math.min(...scores[edge - 1]);
    const after = Math.min(...scores[edge]);
    requireCondition(before !== after);
    const ix = before > after ? edge - 1 : edge;
    const ga = trials[ix];
    const na = total - ga;
    const [gaN, naN] = scores[ix];
    const score = gaN <= naN ? f(ga, a) : f(na, b);
    const shown = `가 ${math(ga)}장, 나 ${math(na)}장, 낮은 점수 ${score}`;
    return result(
      shown,
      [
        list([trials[0], trials.at(-1)!]),
        `가에 붙인 수가 정해지면 나에는 ${math(total)}에서 그 수를 뺀 만큼 붙인다. 각 판에 표지와 빈 칸이 모두 있게 하려면 가의 범위는 차례로 적은 두 수 ${list([trials[0], trials.at(-1)!])} 사이이고 양 끝도 된다. 가에 한 장을 더 주면 가의 점수는 커지고 나의 점수는 작아진다.`,
        "가의 표지 수로 나의 표지 수를 정한다.",
        "두 판의 표지 수 짝을 작은 가의 표지 수부터 구한다.",
        "한 판에 모든 표지를 붙여도 된다고 본다.",
      ],
      [
        pair(edgeA, edgeB),
        `공통분모 ${math(common)}으로 맞추면 가의 표지 수에 ${math(common / a)}를, 나의 표지 수에 ${math(common / b)}를 곱해 분자를 얻는다. 가에 붙인 수가 ${math(edgeA)}일 때의 분자 짝은 ${pair(...scores[edge - 1])}, ${math(edgeB)}일 때는 ${pair(...scores[edge])}이다. 따라서 가가 낮은 마지막 경우와 나가 낮거나 같은 첫 경우의 가 표지 수는 ${pair(edgeA, edgeB)}이다.`,
        "경계 짝을 한쪽만 구한다.",
        "가능한 모든 짝의 점수를 통분하고 낮은 쪽을 표시한다.",
        "통분하지 않은 분자 수로 점수의 순서가 바뀌는 곳을 찾는다.",
      ],
      [
        shown,
        `그 경계보다 왼쪽에서는 가가 낮고 가의 수를 줄이면 더 작아진다. 오른쪽에서는 나가 낮고 가의 수를 늘리면 나의 점수는 더 작아진다. 경계 두 경우의 낮은 점수를 통분한 분자로 견주면 ${list([before, after])}이므로 더 큰 쪽을 고른다. 따라서 ${shown}이다.`,
        "경계 둘을 찾지만 두 낮은 점수 중 큰 쪽을 고르지 않는다.",
        "표로 모든 가능한 낮은 점수를 적고 최댓값을 확인한다.",
        "두 판의 점수 중 높은 쪽만 최대화한다.",
      ],
    );
  },
});

const rankedNumerators = family({
  key: "ranked-numerators",
  lesson: 4,
  level: 2,
  title: "세 판의 순서를 만드는 숫자 카드",
  insight:
    "가운데 분수의 범위를 먼저 이용해 역할을 제한하고 양쪽 순서와 숫자 중복 금지를 결합해 경우를 센다.",
  prerequisites: ["e5-1-4-3-c1", "e3-1-6-4-c2"],
  prompt: tex`가, 나, 다의 분모는 차례로 $@$, $@$, $@$이다. 숫자 카드 $@$, $@$, $@$, $@$ 중 서로 다른 세 장으로 분자를 하나씩 정한다. 세 분수는 모두 진분수이고 가보다 나가 크며 나보다 다가 크다. 나의 분수는 $\frac{@}{@}$보다 크고 $\frac{@}{@}$보다 작다. 가능한 (가, 나, 다)의 분자 짝을 모두 구하고 풀이를 설명하시오.`,
  editions: [
    [6, 8, 7, 1, 2, 3, 4, 1, 3, 3, 5],
    [7, 10, 6, 2, 3, 4, 5, 1, 4, 1, 2],
    [8, 7, 9, 1, 2, 3, 5, 1, 4, 2, 3],
    [9, 12, 8, 2, 4, 5, 6, 1, 4, 1, 2],
  ],
  solve([a, b, c, w, x, y, z, lo, ld, hi, hd]) {
    const cards = [w, x, y, z];
    const bound = lcm(lcm(b, ld), hd);
    const lower = scaled(lo, ld, bound);
    const upper = scaled(hi, hd, bound);
    const mids = cards.filter(
      (n) =>
        n < b && scaled(n, b, bound) > lower && scaled(n, b, bound) < upper,
    );
    const same = lcm(lcm(a, b), c);
    const groups = mids.map((n) => {
      const middle = scaled(n, b, same);
      const left = cards.filter(
        (k) => k !== n && k < a && scaled(k, a, same) < middle,
      );
      const right = cards.filter(
        (k) => k !== n && k < c && scaled(k, c, same) > middle,
      );
      return {
        n,
        left,
        right,
        rows: left.flatMap((l) =>
          right.filter((r) => r !== l).map((r) => pair(l, n, r)),
        ),
      };
    });
    const answer = groups.flatMap((g) => g.rows).join(", ");
    requireCondition(answer !== "" && mids.length < cards.length);
    return result(
      answer,
      [
        list(mids),
        `나와 두 경계를 ${math(bound)}로 통분하면 경계의 분자는 ${list([lower, upper])}이다. 숫자 카드를 나의 분자로 썼을 때 통분한 분자는 ${list(cards.map((n) => scaled(n, b, bound)))}이다. 두 경계 사이에 있고 진분수를 만드는 분자는 ${list(mids)}이다.`,
        "나의 분자 후보를 일부 찾는다.",
        "후보를 하나씩 나의 분수에 넣어 두 경계와 비교한다.",
        "가나 다에도 나의 범위를 그대로 적용한다.",
      ],
      [
        math(same),
        `세 분모를 ${math(same)}으로 맞추면 가, 나, 다의 각 분자에 ${list([same / a, same / b, same / c])}를 곱한다. 이때 가의 새 분자가 나보다 작고 다의 새 분자가 나보다 커야 한다. 진분수를 만들면서 이미 나에 쓴 카드를 뺀 후보는 ${groups.map(({ n, left, right }) => `나가 ${math(n)}일 때 가는 ${left.length ? list(left) : "없음"}, 다는 ${right.length ? list(right) : "없음"}`).join(", ")}이다.`,
        "한 가지 가운데 분자에 대해서만 양쪽 후보를 정한다.",
        "한쪽씩 따로 통분해 나보다 작은 가와 나보다 큰 다를 찾는다.",
        "새 분모만 맞추고 분자를 곱하지 않는다.",
      ],
      [
        answer,
        `각 가운데 카드에 대해 양쪽 후보를 짝지으며 같은 카드가 가와 다에 함께 쓰이는 경우를 뺀다. 이 조건까지 만족하는 분자의 짝은 ${answer}이다.`,
        "가능한 짝을 일부 쓰거나 카드 중복을 한 번 놓친다.",
        "서로 다른 카드 세 장의 순서 있는 짝을 모두 적고 분수 비교로 거른다.",
        "가와 다에 같은 카드를 두 번 사용한다.",
      ],
    );
  },
});

export const orderingFamilies = [
  shortestDeficit,
  wholeBands,
  benchDistance,
  evenWindow,
  balancedScores,
  rankedNumerators,
];
