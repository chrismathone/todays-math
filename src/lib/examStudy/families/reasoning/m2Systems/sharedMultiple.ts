import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  factor,
  gcd,
  linear,
  mark,
  ratio,
  read,
  requireData,
  row,
  solving,
} from "./common";

const records = [
  [1, -4, -2, 4, -1, 7, 1, 1],
  [3, 6, 33, 1, -4, -13, 1, 1],
  [6, -4, 16, 4, -6, 4, 1, 1],
  [3, -5, -10, 5, 1, 30, 1, 3],
  [5, -4, -2, 4, 4, 20, 1, 2],
  [2, -5, 1, 4, 5, 17, 2, 1],
  [5, 5, 40, 3, -1, 8, 1, 3],
  [4, 4, 28, 4, -1, 18, 2, 3],
  [3, 5, 31, 4, -4, -12, 1, 3],
  [5, -3, 6, 1, 5, 18, 3, 1],
  [4, 4, 20, 5, -3, 17, 3, 1],
  [5, -2, 17, 1, 6, 29, 3, 2],
] as const;
const instruction =
  "각 시행에서 첫 식의 양변에 $0$이 아닌 정수 $u$, 둘째 식의 양변에 $0$이 아닌 정수 $v$를 곱하여 더한다";
const limit =
  "두 시행의 $u$, $v$는 달라도 되며, 식을 미리 약분하거나 더한 뒤에 나누지 않는다";
const ask =
  "가능한 가장 작은 자연수 $t$를 구하고, 그때 얻은 두 식으로 원래 해 $(x,y)$를 구하여 최소인 이유와 함께 설명하시오";
const answerText = (t: number, x: number | string, y: number | string) =>
  `$t=${t}$, $(x,y)=(${x},${y})$`;
const combination = (a: number, u: number, b: number, v: number) =>
  `${a}\\times ${factor(u)}+${factor(b)}\\times ${factor(v)}`;

function make([
  a,
  b,
  m,
  c,
  d,
  n,
  p,
  q,
]: (typeof records)[number]): ReasoningCase {
  const target = (z: number) => `t(${linear(p, z)})`;
  function build(z: number) {
    const l = p * b - z * a,
      r = p * d - z * c;
    const g = gcd(Math.abs(l), Math.abs(r));
    // Pick the sign producing a positive multiple of the target.
    const sign = Math.sign(a * r - c * l);
    const u = (sign * r) / g,
      v = (-sign * l) / g;
    const t = (a * u + c * v) / p,
      w = m * u + n * v;
    const equation = `${coefficient(l)}u${r > 0 ? "+" : ""}${coefficient(r)}v=0`;
    return {
      t,
      w,
      u,
      v,
      steps: [
        `좌변이 $${target(z)}$이면 $x$의 계수는 $${coefficient(p)}t$, $y$의 계수는 $${coefficient(z)}t$이다. $y$의 계수에 $${p}$를 곱한 값에서 $x$의 계수에 $${z}$를 곱한 값을 빼면 $${equation}$이다.`,
        `이 식을 최대공약수 $${g}$로 나누어 이항하면 $${coefficient(l / g)}u=${coefficient(-r / g)}v$이다. 양쪽 계수의 절댓값이 서로소이므로 $u$는 $${Math.abs(u)}$의 배수이다. $u=${coefficient(u)}s$로 놓으면 $v=${coefficient(v)}s$이고 $s$는 $0$이 아닌 정수이다.`,
        `$s=1$에서 두 계수는 $${combination(a, u, c, v)}=${p * t}$, $${combination(b, u, d, v)}=${z * t}$이고 우변은 $${combination(m, u, n, v)}=${w}$이다.`,
        `일반적으로 두 계수와 우변이 모두 $s$배가 되므로 $t=${t}s$이다. 따라서 $${target(z)}$를 만들 수 있는 $t$는 $${t}$의 양의 배수 전부이다.`,
      ],
    };
  }
  const plus = build(q),
    minus = build(-q);
  const g = gcd(plus.t, minus.t),
    t = (plus.t / g) * minus.t;
  const f = t / plus.t,
    e = t / minus.t;
  const h = f * plus.w,
    k = e * minus.w;
  const x = (h + k) / (2 * p * t),
    y = (h - k) / (2 * q * t);
  const answer = answerText(t, x, y);
  const evidence = (label: string, z: number, v: ReturnType<typeof build>) =>
    mark(
      `${label} 목표에서 $t$를 없애고 $(u,v)$가 $(${v.u},${v.v})$의 정수배임을 보여 $t$가 $${v.t}$의 양의 배수임을 보였다.`,
      `$(${v.u},${v.v})$로 $${v.t}(${linear(p, z)})$를 한 번 만들었다.`,
      `두 계수에서 $u$ 또는 $v$를 먼저 소거하고 두 곱수가 모두 정수가 되는 $t$가 $${v.t}$의 배수임을 밝혔다.`,
      `$t=${v.t}$가 가능하다는 계산만으로 더 작은 양의 값이 불가능하다고 결론 내렸다.`,
    );
  return {
    parameters: { a, b, m, c, d, n, p, q },
    branch:
      f === 1
        ? "첫 목표의 최소 배수"
        : e === 1
          ? "둘째 목표의 최소 배수"
          : "두 최소 배수보다 큰 공배수",
    content: `연립방정식의 두 식은 차례로 $${row(a, b, m)}$, $${row(c, d, n)}$이다. ${instruction}. ${limit}. 같은 $t$를 써서 첫 시행의 좌변은 $${target(q)}$, 둘째 시행의 좌변은 $${target(-q)}$가 되게 한다. ${ask}.`,
    answer,
    steps: [
      `두 식을 정수배하여 더한 좌변에서 $x$, $y$의 계수는 차례로 $${coefficient(a)}u+${coefficient(c)}v$, $${coefficient(b)}u${d > 0 ? "+" : ""}${coefficient(d)}v$이다. 우변은 $${coefficient(m)}u${n > 0 ? "+" : ""}${coefficient(n)}v$이다.`,
      ...plus.steps,
      ...minus.steps,
      `같은 $t$를 써야 하므로 두 수 $${plus.t}$, $${minus.t}$의 최소공배수가 답이다. 최대공약수가 $${g}$이므로 $${plus.t}\\div ${g}\\times ${minus.t}=${t}$이다.`,
      `첫 시행에서는 $s=${f}$, 둘째 시행에서는 $s=${e}$로 잡으면 실제로 $${row(t * p, t * q, h)}$, $${row(t * p, -t * q, k)}$를 얻는다.`,
      `더하면 $x=(${h}+${factor(k)})\\div ${2 * p * t}=${x}$이고 첫 식에서 둘째 식을 빼면 $y=(${h}-${factor(k)})\\div ${2 * q * t}=${y}$이다.`,
      `원래 두 식에 넣으면 $${combination(a, x, b, y)}=${m}$, $${combination(c, x, d, y)}=${n}$이다. 모든 원래 해가 두 시행의 결과를 만족하므로 이 해가 유일하다.`,
      `따라서 구한 결과는 ${answer}이다.`,
    ],
    methods: [
      evidence("첫", q, plus),
      evidence("둘째", -q, minus),
      mark(
        `최소공배수 $${t}$보다 작은 공통값을 배제하고 각각 $${f}$배와 $${e}$배로 두 목표를 실현했다.`,
        `$${plus.t}$와 $${minus.t}$의 공배수가 필요함을 밝혔다.`,
        `각각의 양의 배수를 작은 것부터 써서 처음 겹치는 $${t}$를 찾고 그때의 두 정수배를 제시했다.`,
        `작은 쪽의 최솟값 $${Math.min(plus.t, minus.t)}$을 두 시행에 모두 쓸 수 있다고 보았다.`,
      ),
      mark(
        `우변 $${h}$와 $${k}$까지 구하여 가감법으로 $(${x},${y})$를 찾고 원래 두 식에 대입했다.`,
        `두 시행의 우변에서 합 $${h + k}$을 구해 $x=${x}$를 얻었다.`,
        `$${row(t * p, t * q, h)}$에서 한 미지수를 정리하고 다른 시행의 식에 대입한 뒤 원식에서 검산했다.`,
        `두 시행의 식을 더한 뒤 $x$의 계수 $${2 * t * p}$ 대신 $${t * p}$로 $${h + k}$을 나누었다.`,
      ),
    ],
  };
}
export const sharedMultiple = advanced({
  id: "reasoning-m2-systems-shared-multiple",
  section: solving,
  title: "정수배로 두 식을 만드는 가장 작은 공통 배수",
  insight:
    "목표식에서 요구하는 계수의 비로 가감법의 곱수를 제한하고, 가능한 모든 배수를 구해야 한 번에 두 조건을 만족하는 최솟값을 보일 수 있다.",
  cases: records.map(make),
  solve(content, figure) {
    const [[A, B, M, C, D, N], , , [P, Q]] = read(
      content,
      figure,
      /연립방정식의 두 식은 차례로 \$([2-9]?)x([+-][2-9]?)y=(-?[1-9]\d?)\$, \$([2-9]?)x([+-][2-9]?)y=(-?[1-9]\d?)\$이다/,
      instruction,
      limit,
      /같은 \$t\$를 써서 첫 시행의 좌변은 \$t\(([2-9]?)x\+([2-9]?)y\)\$, 둘째 시행의 좌변은 \$t\(\1x-\2y\)\$가 되게 한다/,
      ask,
    );
    const signedUnit = (s: string) => Number(s.length === 1 ? s + "1" : s);
    const [a, b, m, c, d, n, p, q] = [
      A || 1,
      signedUnit(B),
      M,
      C || 1,
      signedUnit(D),
      N,
      P || 1,
      Q || 1,
    ].map(Number);
    const scale = a * d - b * c;
    requireData(scale !== 0);
    const x = ratio(d * m - b * n, scale),
      y = ratio(a * n - c * m, scale);
    // For each trial scale solve the two coefficient equations directly.
    for (let t = 1; t <= Math.abs(scale); t++) {
      if (
        [q, -q].every((z) => {
          const u = (t * (p * d - c * z)) / scale,
            v = (t * (a * z - b * p)) / scale;
          return (
            u !== 0 && v !== 0 && Number.isInteger(u) && Number.isInteger(v)
          );
        })
      )
        return answerText(t, x, y);
    }
    throw Error("두 목표를 모두 만들 수 없습니다.");
  },
});
