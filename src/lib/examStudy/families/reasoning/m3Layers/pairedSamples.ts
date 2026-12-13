import type { ReasoningCase } from "../types";
import { layer, mark, operand, pairs, prompt, samples, signed } from "./shared";

const question = prompt(
  "두 수씩으로 이루어진 자료 가와 나의 표준편차는 각각 $#$, $#$이다. 두 자료를 합친 네 수의 평균은 $#$이고 표준편차는 $#$이다. 같은 값도 각각 센다. 가의 두 수를 작은 것부터 쓴 뒤 나의 두 수도 작은 것부터 이어 쓴다. 가능한 네 수의 나열을 모두 구하고 두 자료에 공통인 수가 있는지 그 이유와 함께 설명하시오.",
);

// The first two entries are the two spreads. The two samples can have
// equal means, share exactly one observation, or have neither property.
const reports = [
  [1, 7, 12, 5],
  [7, 17, 23, 13],
  [7, 23, 31, 17],
  [17, 31, 42, 25],
  [1, 3, 10, 3],
  [3, 11, 22, 9],
  [1, 13, 27, 11],
  [11, 13, 32, 17],
  [1, 5, 16, 7],
  [4, 8, 19, 7],
  [7, 9, 26, 9],
  [4, 12, 20, 9],
] as const;

function conclusion(rows: number[][]) {
  const common = rows[0].slice(0, 2).some((n) => rows[0].slice(2).includes(n));
  return `${pairs(rows)}이고 두 자료에 공통인 수가 ${common ? "있다" : "없다"}.`;
}

function make([a, b, m, s]: (typeof reports)[number]): ReasoningCase {
  const target = 4 * s * s,
    fixed = 2 * (a * a + b * b);
  const k = Math.sqrt((target - fixed) / 4);
  if (!Number.isInteger(k)) throw Error("합친 자료의 편차를 확인해야 합니다.");
  const ds = k === 0 ? [0] : [-k, k];
  const rows = ds.map((d) => [m + d - a, m + d + a, m - d - b, m - d + b]);
  const repeated = new Set(rows[0]).size < 4;
  const checks = ds.flatMap((d, i) => {
    const row = rows[i],
      left = m + d,
      right = m - d;
    const differences = row.map((x) => x - m);
    const shared = row.find((n, j) => j < 2 && row.slice(2).includes(n));
    return [
      `$x=${d}$이면 두 평균은 $${m}${signed(d)}=${left}$, $${m}-${operand(d)}=${right}$이다. 가의 두 수는 $${left}-${a}=${row[0]}$, $${left}+${a}=${row[1]}$이고 나의 두 수는 $${right}-${b}=${row[2]}$, $${right}+${b}=${row[3]}$이다.`,
      `네 수의 합은 $${row.join("+")}=${4 * m}$이므로 평균은 $${4 * m}\\div 4=${m}$이다. 편차는 $${differences.join(",")}$이고 제곱합은 $${differences.map((v) => v * v).join("+")}=${target}$이다. ${shared === undefined ? "앞의 두 수 중 뒤에서 다시 나오는 수는 없다." : `두 자료에 공통으로 들어 있는 수는 $${shared}$이다.`}`,
    ];
  });
  const answer = conclusion(rows);
  return {
    parameters: { a, b, mean: m, sd: s },
    branch:
      k === 0
        ? "두 평균이 같음"
        : repeated
          ? "한 값이 두 자료에 들어감"
          : "평균도 다르고 겹치는 값도 없음",
    content: question.print(a, b, m, s),
    answer,
    steps: [
      "두 수의 평균은 두 수의 한가운데에 있다. 평균에서 각 수까지의 거리가 $d$이면 두 편차가 $-d,d$이므로 분산은 $(d^2+d^2)\\div 2=d^2$이다. $d\\ge 0$이므로 표준편차는 $d$이다.",
      `자료의 크기가 같으므로 두 평균의 평균은 $${m}$이다. 가의 평균을 $${m}+x$라 두면 나의 평균은 $2\\times ${m}-(${m}+x)=${m}-x$이다. 어느 쪽 평균이 큰지 모르므로 $x$는 음수일 수도 있다.`,
      `전체 평균에서 본 가의 두 편차는 $x-${a},x+${a}$이고 나의 두 편차는 $-x-${b},-x+${b}$이다. 각 자료 안에서 거리가 같은 두 수를 묶으면 제곱할 때 생긴 일차항이 지워진다.`,
      `가의 두 편차의 제곱합은 $(x-${a})^2+(x+${a})^2$이다. 일차항 $-${2 * a}x$와 $${2 * a}x$가 없어져 $2x^2+2\\times ${a}^2=2x^2+${2 * a * a}$이 된다. 나에서도 $${2 * b}x$와 $-${2 * b}x$가 없어져 $2x^2+2\\times ${b}^2=2x^2+${2 * b * b}$이다.`,
      `전체 분산은 $${s}^2=${s * s}$이므로 네 편차의 제곱합은 $4\\times ${s * s}=${target}$이다. $${2 * a * a}+${2 * b * b}=${fixed}$이므로 $4x^2+${fixed}=${target}$이다. 따라서 $x^2=(${target}-${fixed})\\div 4=${k * k}$이다.`,
      k === 0
        ? "제곱이 $0$인 수는 $0$뿐이다. 두 자료의 평균이 같으므로 한 가지 나열만 생긴다."
        : `$${k}^2=(-${k})^2=${k * k}$이므로 $x=-${k}$와 $x=${k}$를 모두 확인해야 한다.`,
      ...checks,
      `각 자료 안에서 평균과의 거리가 각각 $${a}$, $${b}$이므로 두 표준편차가 맞는다. 전체 표준편차도 $\\sqrt{${target}\\div 4}=\\sqrt{${s * s}}=${s}$이다. 따라서 가능한 나열은 ${answer}`,
    ],
    methods: [
      mark(
        `두 자료의 평균을 $${m}+x$, $${m}-x$로 두고 전체 편차 네 개를 구했다.`,
        `가의 두 수의 차가 $${2 * a}$임을 보였다.`,
        `각 자료의 작은 수를 미지수로 두고 두 수의 차 $${2 * a}$, $${2 * b}$와 전체 합을 썼다.`,
        "표준편차를 큰 수와 작은 수의 차로 보았다.",
      ),
      mark(
        `편차의 제곱합 $${target}$에서 $x^2=${k * k}$을 얻었다.`,
        `전체 분산 $${s * s}$에서 편차의 제곱합을 구했다.`,
        `편차의 제곱을 전개해 원래 네 수의 제곱합이 $4(${s}^2+${m}^2)$임을 이용했다.`,
        `두 분산의 평균만으로 전체 분산이 정해진다고 가정했다.`,
      ),
      mark(
        `평균을 정하는 ${ds.length === 1 ? "한 가지" : "두 가지"} 경우의 나열과 공통인 수의 유무를 확인했다.`,
        `$x=${ds[0]}$일 때 네 수를 바르게 구했다.`,
        k === 0
          ? `두 자료에서 같은 평균으로부터 떨어진 거리 $${a}$, $${b}$를 비교했다.`
          : `평균 $${m}$을 기준으로 한 나열의 편차를 모두 반대로 바꾸어 다른 나열을 만들었다.`,
        repeated
          ? "두 자료에 같은 수가 들어갈 수 없다고 보았다."
          : k === 0
            ? "평균이 같으면 공통인 수가 있다고 판단했다."
            : "가의 평균이 더 작은 경우만 인정했다.",
      ),
    ],
  };
}

export const pairedSamples = layer({
  id: "reasoning-m3-layers-paired-samples",
  section: samples,
  difficulty: "심화중",
  title: "두 자료에 적힌 네 수",
  insight:
    "두 수의 표준편차를 자료 안의 간격으로 해석하고 전체의 편차와 구별해야 한다. 두 평균의 순서와 두 자료에 공통인 수의 유무를 따로 확인해야 한다.",
  cases: reports.map(make),
  solve(text, figure) {
    const [a, b, m, s] = question.read(text, figure);
    // Start with the least value of the first pair. The two gaps and the
    // printed total determine all the other entries before using the variance.
    const row = (x: number) => {
      const y = 2 * m - a - b - x;
      return [x, x + 2 * a, y, y + 2 * b];
    };
    const residual = (x: number) =>
      row(x).reduce((sum, v) => sum + v * v, 0) - 4 * (s * s + m * m);
    const c = residual(0),
      linear = (residual(1) - residual(-1)) / 2;
    const leading = residual(1) - linear - c;
    const root = Math.sqrt(linear ** 2 - 4 * leading * c);
    const xs = [
      ...new Set([
        (-linear - root) / (2 * leading),
        (-linear + root) / (2 * leading),
      ]),
    ];
    if (xs.some((x) => residual(x) !== 0))
      throw Error("복원할 수 없는 자료입니다.");
    return conclusion(xs.map(row));
  },
});
