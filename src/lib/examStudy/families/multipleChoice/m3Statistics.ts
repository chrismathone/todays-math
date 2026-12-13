import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M3_STATISTICS_MCQ = [
  nativeNumericChoice({
    key: "merged-groups-variance",
    title: "평균이 서로 다른 두 자료의 합친 분산",
    grade: "중3",
    section: "대푯값과 산포도",
    difficulty: "심화중",
    basis:
      "두 자료를 합친 평균을 먼저 구하고, 그 평균을 기준으로 편차의 제곱 평균을 다시 구한다.",
    make(rng) {
      const a = intBetween(rng, 13, 34);
      const d = intBetween(rng, 6, 13);
      const v = intBetween(rng, 2, 7);
      const answer = 2 * v + d * d;
      return {
        parameters: { a, difference: 2 * d, v },
        stem: `실수인 관측값이 각각 $10$개씩 있는 두 자료가 있다. 가 자료의 평균은 $${a}$, 분산은 $${v}$이고 나 자료의 평균은 $${a + 2 * d}$, 분산은 $${3 * v}$이다. 두 자료의 관측값 $20$개를 한 자료로 합쳤을 때 분산은?`,
        answer,
        distractors: [2 * v, 4 * v, d * d, 2 * v + 4 * d * d],
        solution: `두 자료의 개수가 같으므로 합친 평균은 $${a + d}$이다. 가 자료의 원래 편차에서 $${d}$를 빼고, 나 자료의 원래 편차에 $${d}$를 더하면 합친 평균을 기준으로 한 편차가 된다. 각각을 제곱해 평균을 내면 원래 편차의 평균이 $0$이라 편차에 비례하는 항은 사라지고, 기존 분산에 $${d}^2$만 더해진다. 두 자료의 개수가 같으므로 합친 분산은 $\\dfrac{${v}+${3 * v}}2+${d}^2=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, v, b, w] = readNumbers(
        stem,
        /가 자료의 평균은 \$(\d+)\$, 분산은 \$(\d+)\$이고 나 자료의 평균은 \$(\d+)\$, 분산은 \$(\d+)\$/,
      );
      // The first and second moment of the union do not depend on the
      // individual observations within groups of equal size.
      return (v + a ** 2 + w + b ** 2) / 2 - ((a + b) / 2) ** 2;
    },
  }),
  nativeNumericChoice({
    key: "quartiles-after-adding-extremes",
    title: "양 끝에 자료를 추가한 뒤 사분위범위 비교",
    grade: "중3",
    section: "상자그림",
    difficulty: "심화중",
    basis:
      "추가되는 두 자료 때문에 사분위수의 순서가 바뀌는 것을 추적하여 가운데 절반의 범위를 재계산한다.",
    make(rng) {
      const first = intBetween(rng, 12, 27);
      const values = [first];
      for (let i = 1; i < 7; i++)
        values.push(values[i - 1] + 2 * intBetween(rng, 1, 4));
      const [a, b, , , , f, g] = values;
      const low = a - intBetween(rng, 2, 8);
      const high = g + intBetween(rng, 2, 8);
      const q1 = (a + b) / 2;
      const q3 = (f + g) / 2;
      return {
        parameters: { values, low, high },
        stem: `작은 값부터 나열한 자료가 $${values.join(", ")}$이다. 여기에 $${low}$와 $${high}$를 더했다. 전체 자료의 중앙값을 제외한 아래쪽 절반과 위쪽 절반의 중앙값을 각각 제1사분위수와 제3사분위수로 정할 때, 새 자료의 사분위범위는?`,
        answer: q3 - q1,
        distractors: [f - b, g - a, high - low, q3 - b],
        solution: `새 자료에서도 전체 중앙값은 원래의 가운데 값 $${values[3]}$이다. 그 아래 네 값의 가운데 두 수가 $${a}$와 $${b}$이므로 제1사분위수는 두 수의 평균인 $${q1}$이다. 위 네 값의 가운데 두 수는 $${f}$와 $${g}$이므로 제3사분위수는 $${q3}$이다. 따라서 사분위범위는 $${q3}-${q1}=${q3 - q1}$이다.`,
      };
    },
    solve(stem) {
      const captured = stem.match(
        /자료가 \$([\d, ]+)\$이다\. 여기에 \$(\d+)\$와 \$(\d+)\$/,
      );
      if (!captured) return NaN;
      const list = [
        ...captured[1].split(", ").map(Number),
        Number(captured[2]),
        Number(captured[3]),
      ].sort((a, b) => a - b);
      if (list.length !== 9) return NaN;
      return (list[6] - list[1] + list[7] - list[2]) / 2;
    },
  }),
  nativeNumericChoice({
    key: "scatter-increasing-pairs",
    title: "산점도에 점 하나를 더할 때 함께 증가하는 짝",
    grade: "중3",
    section: "산점도와 상관관계",
    difficulty: "심화상",
    basis:
      "추가하는 점 좌우에서 함께 증가한다는 조건을 다르게 적용하고, 끊어진 세 범위와 경계를 판별한다.",
    make(rng) {
      const d = intBetween(rng, 3, 18);
      const a = intBetween(rng, 1, 9);
      const points = [
        [1, a + 2 * d],
        [2, a + 5 * d],
        [4, a + 3 * d],
        [5, a + 6 * d],
        [6, a + d],
      ];
      return {
        parameters: { points, low: a + 1, high: a + 7 * d },
        stem: `산점도에 점 $${points.map(([x, y]) => "(" + x + "," + y + ")").join(", ")}$가 표시되어 있다. 정수 $t$에 대하여 점 $(3,t)$를 추가한다. 기존 점과 새 점을 짝지어, 두 점 중 가로좌표가 큰 점의 세로좌표도 클 때에만 함께 증가하는 짝으로 센다. 함께 증가하는 짝이 정확히 $3$개가 되는 $${a + 1}\\leq t\\leq ${a + 7 * d}$인 정수 $t$는 몇 개인가?`,
        answer: 3 * (d - 1),
        distractors: [2 * (d - 1), 3 * d, d - 1, 6 * (d - 1)],
        solution: `새 점의 왼쪽 두 점은 $t$가 각각의 높이 $${a + 2 * d}$ 또는 $${a + 5 * d}$보다 높을 때에만 함께 증가하는 짝을 이룬다. 오른쪽 세 점은 $t$가 각각 $${a + d}$, $${a + 3 * d}$, $${a + 6 * d}$보다 낮을 때에만 그러한 짝을 이룬다. 높이 순서대로 경계를 확인하면 짝이 $3$개인 범위는 $${a}<t<${a + d}$, $${a + 2 * d}<t<${a + 3 * d}$, $${a + 5 * d}<t<${a + 6 * d}$이다. 경계에서 두 높이가 같은 짝은 세지 않으므로 각 범위에 정수 $${d - 1}$개가 있어 모두 $${3 * (d - 1)}$개이다.`,
      };
    },
    solve(stem) {
      const printed = stem.match(/산점도에 점 \$([\d(), ]+)\$가 표시/);
      if (!printed) return NaN;
      const points = [...printed[1].matchAll(/\((\d+),(\d+)\)/g)].map(
        ([, x, y]) => [Number(x), Number(y)],
      );
      const [x0, lower, upper] = readNumbers(
        stem,
        /점 \$\((\d+),t\)\$를 추가한다.*\$(\d+)\\leq t\\leq (\d+)\$/,
      );
      let answer = 0;
      for (let y0 = lower; y0 <= upper; y0++)
        if (points.filter(([x, y]) => (x - x0) * (y - y0) > 0).length === 3)
          answer++;
      return answer;
    },
  }),
];
