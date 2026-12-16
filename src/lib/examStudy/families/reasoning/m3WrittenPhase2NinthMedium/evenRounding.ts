import { mark, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import type { ReasoningFamily } from "../types";
import { boxFigure, list, readBox, type Five } from "./boxFigure";

function prompt(minimum: number, center: number) {
  return (
    "그림의 가는 서로 다른 정수 점수 $6$개를 나타내고 나는 비교할 상자그림이다. 가의 최솟값은 $" +
    minimum +
    "$점, 중앙값은 $" +
    center +
    "$점이다. 점수를 작은 순서로 놓고 아래쪽 세 값과 위쪽 세 값의 중앙값을 각각 제$1$사분위수와 제$3$사분위수로 정한다. 모든 홀수 점수는 $1$점씩 내리고 짝수 점수는 그대로 두어 환산한다. 환산한 값이 같아져도 기록은 각각 하나씩 센다. 환산한 상자그림의 다섯 수를 작은 쪽 수염 끝부터 읽을 때 가능한 목록을 모두 구하시오. 그중 나와 같은 그림도 가능한지 판단하시오."
  );
}

function answerFor(summaries: Five[], reference: Five) {
  return (
    "환산 후 가능한 다섯 수의 목록은 " +
    summaries.map(list).join(" 또는 ") +
    "이다. " +
    (summaries.some((summary) => list(summary) === list(reference))
      ? "이 중 나와 같은 그림이 가능하다."
      : "나와 같은 그림은 불가능하다.")
  );
}

function down(n: number) {
  return n - (n % 2);
}

function converted(values: Five, center: number): Five {
  const [a, b, , , e] = values;
  return [down(a), down(b), center, down(values[3]), down(e)];
}

function middlePair(x: number, y: number) {
  return "$(" + x + "," + y + ")$";
}

function make(values: Five) {
  const [a, b, m, d, e] = values;
  const first = Math.max(b + 1, 2 * m - d + 1);
  const pairs = range(first, m - 1).map((x) => middlePair(x, 2 * m - x));
  const odd = range(first, m - 1).some((x) => x % 2 === 1);
  const even = range(first, m - 1).some((x) => x % 2 === 0);
  const summaries = [
    ...(odd ? [converted(values, m - 1)] : []),
    ...(even ? [converted(values, m)] : []),
  ];
  const reference = converted(values, m);
  const answer = answerFor(summaries, reference);
  return {
    parameters: { values },
    branch:
      odd && even
        ? "홀수 쌍과 짝수 쌍 모두 가능"
        : odd
          ? "홀수 쌍만 가능"
          : "짝수 쌍만 가능",
    content: prompt(a, m),
    figureSpec: boxFigure(values, reference),
    ...response(
      answer,
      "점수마다 따로 환산하므로 그림에 표시되지 않은 가운데 두 점수도 확인해야 한다.",
      mark(
        "가의 다섯 수는 " +
          list(values) +
          "이고 나의 다섯 수는 " +
          list(reference) +
          "이다. 여섯 점수를 정렬했을 때 첫째, 둘째, 다섯째, 여섯째는 각각 " +
          list([a, b, d, e]) +
          "이다. 셋째와 넷째를 각각 $x,y$라 하면 중앙값이 $" +
          m +
          "$이므로 $x+y=" +
          2 * m +
          "$이고 $" +
          b +
          "<x<y<" +
          d +
          "$이다.",
        "상자의 양 끝이 둘째와 다섯째임을 설명했거나 셋째와 넷째의 합을 바르게 구했다.",
        "여섯 자리의 표를 그려 수염 끝, 상자 끝, 중앙값을 사용해 정해지는 자리를 표시해도 된다.",
        "중앙값이 셋째 자리에 있는 실제 점수라고 보았다.",
      ),
      mark(
        "넷째 점수는 $y=" +
          2 * m +
          "-x$이다. 따라서 셋째 점수는 둘째보다 크고, 넷째 점수가 $" +
          d +
          "$ 미만이 되도록 $" +
          (2 * m - d) +
          "$보다도 커야 한다. $x<y$이므로 $x<" +
          m +
          "$이다. 이 범위의 정수로 만든 $(x,y)$는 " +
          pairs.join(", ") +
          "이다. 각 쌍을 둘째와 다섯째 사이에 넣으면 여섯 점수가 모두 다르고 원래 그림의 다섯 수가 그대로 나온다.",
        "앞에서 얻은 합과 순서 조건으로 가운데 점수의 한쪽 경계를 구했거나 가능한 가운데 쌍 하나를 제시했다.",
        "넷째 점수의 후보를 다섯째 바로 아래에서 내려오며 가능한 셋째 점수를 계산해도 된다.",
        "둘째와 같거나 다섯째와 같은 점수를 후보에 포함했다.",
      ),
      mark(
        "홀수만 바로 아래 짝수로 바꾸면 작은 점수가 큰 점수보다 높아지는 일이 없다. 따라서 환산해도 둘째와 다섯째는 아래쪽과 위쪽 세 값의 중앙값 자리에 놓인다. 첫째, 둘째, 다섯째, 여섯째의 환산 결과는 " +
          list([down(a), down(b), down(d), down(e)]) +
          "이다. 가운데 두 점수의 합은 짝수이므로 두 점수의 홀짝이 같다. " +
          (odd
            ? "홀수인 쌍에서는 두 점수가 각각 $1$씩 내려가 중앙값이 $" +
              (m - 1) +
              "$이다. "
            : "홀수인 쌍은 위 범위에 없다. ") +
          (even
            ? "짝수인 쌍에서는 두 점수가 그대로여서 중앙값이 $" + m + "$이다."
            : "짝수인 쌍은 위 범위에 없다.") +
          " 앞에서 가운데 두 점수의 쌍을 모두 찾았으므로 이 밖의 상자그림은 없다. 나와 환산 후 그림에서 네 고정 자리의 수는 같다. 따라서 나의 중앙값인 $" +
          reference[2] +
          "$점이 환산 후에도 가능할 때 두 그림이 일치한다.",
        "앞에서 구한 점수 쌍 하나를 규칙에 맞게 환산해 중앙값을 구했거나 네 고정 자리의 환산값을 구했다.",
        "가능한 여섯 점수를 모두 환산한 뒤 각 목록을 정렬하여 다섯 수를 다시 구해도 된다.",
        "가운데 두 점수를 먼저 평균 내고 그 중앙값 하나에만 환산 규칙을 적용했다.",
      ),
      answer,
    ),
  };
}

function inspect(content: string, spec: Record<string, unknown> | undefined) {
  const { values, other } = readBox(spec);
  const [a, b, m, d, e] = values;
  requireCondition(!!other && content === prompt(a, m));
  const scores = range(b + 1, d - 1);
  const pairs: string[] = [];
  const summaries = new Map<number, Five>();
  for (const x of scores) {
    for (const y of scores) {
      if (x >= y || x + y !== 2 * m) continue;
      pairs.push(middlePair(x, y));
      const [p, q, r, s, t, u] = [a, b, x, y, d, e]
        .map(down)
        .sort((j, k) => j - k);
      const median = (r + s) / 2;
      summaries.set(median, [p, q, median, t, u]);
    }
  }
  requireCondition(summaries.size > 0);
  return proof(
    answerFor(
      [...summaries.entries()]
        .sort(([x], [y]) => x - y)
        .map(([, summary]) => summary),
      other,
    ),
    [list(values), list(other), "$x+y=" + 2 * m + "$"],
    pairs,
    [list([down(a), down(b), down(d), down(e)])],
  );
}

export const evenRounding: ReasoningFamily = {
  id: "reasoning-m3-medium-box-even-rounding",
  grade: "중3",
  section: "상자그림",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-08-01-c6"],
  title: "짝수 점수로 환산한 뒤 가능한 상자그림",
  insight:
    "환산이 순서를 뒤집지 않아 네 자리는 고정된다. 원래 중앙값을 만드는 가운데 두 점수가 홀수인지 짝수인지에 따라 환산 후 중앙값이 달라진다.",
  cases: (
    [
      [1, 3, 6, 9, 11],
      [2, 6, 8, 10, 12],
      [3, 7, 9, 11, 13],
      [3, 6, 10, 14, 16],
      [4, 8, 11, 14, 16],
      [5, 10, 12, 14, 17],
      [6, 11, 13, 15, 18],
      [6, 9, 14, 18, 20],
    ] as Five[]
  ).map(make),
  solve: (content, spec) => inspect(content, spec).answer,
  methodEvidence: (content, spec) => inspect(content, spec).methods,
};
