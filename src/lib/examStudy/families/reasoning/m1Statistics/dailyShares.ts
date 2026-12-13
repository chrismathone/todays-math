import { z } from "zod";
import { list, mark, read } from "../m1Medium/shared";
import { advanced } from "../m1Bridge/advanced";
import { fraction, gcd } from "../middle/shared";
import { range, requireList } from "../g5Depth/common";
import type { ReasoningCase } from "../types";

// Morning and afternoon sizes at 가, total at 나, then the four displayed
// relative frequencies in row order and how the two daily shares compare.
const givens: readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  "큰" | "작은",
][] = [
  [40, 20, 54, 0.3, 0.9, 0.25, 0.7, "큰"],
  [8, 40, 24, 0.25, 0.7, 0.5, 0.75, "작은"],
  [32, 8, 60, 0.5, 0.25, 0.6, 0.3, "작은"],
  [15, 40, 50, 0.8, 0.25, 0.7, 0.2, "큰"],
  [20, 40, 48, 0.4, 0.8, 0.5, 0.9, "작은"],
  [20, 45, 39, 0.9, 0.6, 0.8, 0.5, "큰"],
  [10, 40, 36, 0.2, 0.8, 0.5, 0.9, "작은"],
  [15, 12, 58, 0.4, 0.75, 0.25, 0.7, "큰"],
  [50, 30, 32, 0.4, 0.1, 0.5, 0.2, "작은"],
  [20, 10, 45, 0.3, 0.8, 0.2, 0.7, "큰"],
  [10, 50, 52, 0.6, 0.3, 0.5, 0.1, "큰"],
  [30, 50, 55, 0.3, 0.8, 0.4, 0.9, "작은"],
];

const people = (ns: number[]) => ns.map((n) => `$${n}$명`).join(", ");
function make([
  am,
  pm,
  size,
  a,
  b,
  c,
  d,
  relation,
]: (typeof givens)[number]): ReasoningCase {
  const rates = [a, b, c, d];
  const [p, q, r, s] = rates.map((t) => Math.round(t * 100));
  const morning = (am * p) / 100,
    afternoon = (pm * q) / 100;
  const whole = am + pm,
    hits = morning + afternoon;
  const bigger = relation === "큰";
  const den1 = 100 / gcd(r, 100),
    den2 = 100 / gcd(s, 100);
  const before = den1 > den2;
  const start = before ? "오전반" : "오후반";
  const other = before ? "오후반" : "오전반";
  const large = Math.max(den1, den2),
    small = Math.min(den1, den2);
  const trials = range(1, Math.floor((size - 1) / large)).map((i) => i * large);
  const choices = trials
    .map((t) => (before ? t : size - t))
    .filter((t) => t % den1 === 0 && (size - t) % den2 === 0)
    .sort((x, y) => x - y);
  const ref = hits * size;
  const answers: number[] = [];
  let tie = 0;
  const work = choices.map((x) => {
    const y = size - x;
    const u = (x * r) / 100,
      v = (y * s) / 100;
    const part = u + v;
    const score = part * whole;
    const ok = bigger ? score > ref : score < ref;
    if (ok) answers.push(x);
    if (score === ref) tie = x;
    return `오전반이 $${x}$명이면 오후반은 $${size}-${x}=${y}$명이다. 두 반의 도수는 $${x}\\times${c}=${u}$명과 $${y}\\times${d}=${v}$명으로 합이 $${u}+${v}=${part}$명이다. $${part}\\times${whole}=${score}${score === ref ? "" : score > ref ? `>${ref}` : `<${ref}`}$이므로 ${score === ref ? "전체 상대도수가 같아 제외한다" : ok ? "조건에 맞는다" : "조건과 반대이다"}.`;
  });
  const answer = people(requireList(answers));
  const contrast = bigger ? "작지만" : "크지만";
  const first = answers[0],
    otherSize = size - first;
  const rate = (x: number) =>
    `$${x / 100}=\\frac{${x}}{100}=${fraction(x, 100)}$`;
  return {
    parameters: { am, pm, size, rates, relation },
    branch: tie
      ? "전체 상대도수가 같은 인원 제외"
      : "두 전체 상대도수의 대소가 곧바로 바뀜",
    figureSpec: {
      version: "elem-1",
      kind: "table",
      headers: ["수영장", "오전반", "오후반"],
      rows: [
        ["가", String(a), String(b)],
        ["나", String(c), String(d)],
      ],
    },
    content: `두 수영장에서 회원의 수영 경력을 조사했다. 표는 같은 계급의 상대도수를 반별로 나타낸 것이다. 모든 회원은 두 반 중 한 반에만 속한다.\n\n가 수영장은 오전반 $${am}$명, 오후반 $${pm}$명이고 나 수영장은 총 $${size}$명이다. 두 반을 합치면 이 계급의 상대도수가 더 ${relation} 곳은 나 수영장이다. 나 수영장의 오전반 인원으로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `오전반끼리 비교하면 $${c}${bigger ? "<" : ">"}${a}$이고 오후반끼리 비교하면 $${d}${bigger ? "<" : ">"}${b}$이다. 나 수영장의 상대도수가 두 반에서 모두 ${contrast} 반별 인원이 다르면 전체의 비교 결과는 바뀔 수 있다. 반별 도수를 더한 뒤 전체 인원으로 나누어야 한다.`,
      `가 수영장에서 이 계급의 도수는 오전반 $${am}\\times${a}=${morning}$명, 오후반 $${pm}\\times${b}=${afternoon}$명이다. 합은 $${morning}+${afternoon}=${hits}$명이고 전체는 $${am}+${pm}=${whole}$명이므로 전체 상대도수는 $\\frac{${hits}}{${whole}}$이다.`,
      `나 수영장의 상대도수는 오전반에서 ${rate(r)}, 오후반에서 ${rate(s)}이다. 각각의 기약분수에 반 인원을 곱한 값이 정수여야 하므로 오전반 인원은 $${den1}$의 배수, 오후반 인원은 $${den2}$의 배수이다.`,
      `두 반 모두 상대도수가 주어졌으므로 빈 반은 없다. $${large}$의 배수 중 $${size}$보다 작은 양의 수는 ${list(trials)}이다. 따라서 ${start} 인원을 이 순서로 정하면 ${other} 인원은 차례로 ${trials.map((t) => `$${size}-${t}=${size - t}$명`).join(", ")}이다.`,
      `이 중 ${other} 인원이 $${small}$의 배수인 경우만 남기면 오전반 인원은 ${people(choices)}이다. 나 수영장의 도수를 $x$명이라 하면 비교할 두 상대도수는 $\\frac{x}{${size}}$와 $\\frac{${hits}}{${whole}}$이다.`,
      `두 분수에 같은 양수 $${size}\\times${whole}=${size * whole}$을 곱해도 대소는 바뀌지 않는다. 첫 분수는 분모 $${size}$와 곱하는 수 $${size}$가 약분되어 $x\\times${whole}$이 된다. 둘째 분수는 분모 $${whole}$과 곱하는 수 $${whole}$이 약분되어 $${hits}\\times${size}=${ref}$이 된다. 앞의 값이 뒤의 값보다 ${bigger ? "커야" : "작아야"} 한다.`,
      ...work,
      `조건에 맞는 경우마다 앞에서 구한 도수만큼을 해당 계급에 넣고 나머지를 다른 계급에 넣을 수 있다. 예를 들어 오전반 $${first}$명과 오후반 $${otherSize}$명일 때 각 반의 상대도수는 $\\frac{${(first * r) / 100}}{${first}}=${c}$와 $\\frac{${(otherSize * s) / 100}}{${otherSize}}=${d}$로 표와 같다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `반별 도수 $${morning}$명과 $${afternoon}$명을 더하여 가 수영장 전체의 상대도수 $\\frac{${hits}}{${whole}}$를 구했다.`,
        `오전반의 도수 $${morning}$명이나 오후반의 도수 $${afternoon}$명을 구했다.`,
        `해당 계급 밖의 인원 $${whole - hits}$명을 구해 전체에서 차지하는 비중을 $1$에서 뺐다.`,
        `분모가 $${am}$과 $${pm}$으로 다른 두 상대도수를 더해 절반으로 나누었다.`,
      ),
      mark(
        `두 반의 도수가 모두 정수여야 하므로 $${size}$명을 나누는 오전반 후보가 ${people(choices)}임을 밝혔다.`,
        `$${c}$를 기약분수로 바꾸어 오전반 인원이 $${den1}$의 배수임을 구했다.`,
        `${other} 인원을 $${small}$명씩 늘리면서 남은 ${start} 인원에 상대도수를 곱해 정수인 경우를 골랐다.`,
        `나 수영장의 반별 상대도수에 전체 $${size}$명을 각각 곱했다.`,
      ),
      mark(
        `모든 후보의 도수를 구해 $${whole}$배한 값을 $${ref}$와 비교하고 ${answer}일 때 반별 자료가 실제로 가능함을 확인했다.`,
        `오전반이 $${first}$명일 때 나 수영장 전체의 상대도수를 구했다.`,
        `두 수영장의 상대도수를 같은 분모 $${size * whole}$로 통분해 분자를 비교하고 두 반의 나머지 인원도 배정했다.`,
        tie
          ? `오전반 $${tie}$명일 때 두 수영장의 상대도수가 같은데도 포함했다.`
          : `나 수영장의 상대도수 $${c}$와 $${d}$만 보고 오전반 $${first}$명일 때도 전체의 대소가 바뀌지 않는다고 했다.`,
      ),
    ],
  };
}

const decimal = z.string().regex(/^0\.(?:[1-9]|[1-9]\d)$/);
const table = z.strictObject({
  version: z.literal("elem-1"),
  kind: z.literal("table"),
  headers: z.tuple([
    z.literal("수영장"),
    z.literal("오전반"),
    z.literal("오후반"),
  ]),
  rows: z.tuple([
    z.tuple([z.literal("가"), decimal, decimal]),
    z.tuple([z.literal("나"), decimal, decimal]),
  ]),
});
export const dailyShares = advanced({
  id: "reasoning-m1-statistics-daily-shares",
  section: "상대도수",
  title: "두 수영장의 수영 경력",
  insight:
    "반별 상대도수의 분모와 수영장 전체의 분모를 구별해야 한다. 두 반의 도수가 동시에 정수인 인원 배정을 찾고 합친 뒤의 대소가 달라지는 경우를 입증해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, n, rel] = read(
      content,
      undefined,
      /^두 수영장에서 회원의 수영 경력을 조사했다\. 표는 같은 계급의 상대도수를 반별로 나타낸 것이다\. 모든 회원은 두 반 중 한 반에만 속한다\.\n\n가 수영장은 오전반 \$([1-9]\d?)\$명, 오후반 \$([1-9]\d?)\$명이고 나 수영장은 총 \$([1-9]\d?)\$명이다\. 두 반을 합치면 이 계급의 상대도수가 더 (큰|작은) 곳은 나 수영장이다\. 나 수영장의 오전반 인원으로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const [am, pm, size] = [a, b, n].map(Number);
    const [[, r, s], [, u, v]] = table.parse(figure).rows;
    const [p, q, c, d] = [r, s, u, v].map((t) =>
      Number(t.slice(2).padEnd(2, "0")),
    );
    if ((am * p) % 100 || (pm * q) % 100)
      throw Error("가 수영장의 반별 도수가 정수가 아닙니다.");
    // Enumerate all positive splits and the actual class members, testing
    // the four printed ratios as exact fractions. No reduced-divisor rule.
    const sign = rel === "큰" ? 1 : -1;
    const valid: number[] = [];
    for (let m = 1; m < size; m++) {
      const after = size - m;
      const x = range(0, m).find((i) => 100 * i === c * m);
      const y = range(0, after).find((i) => 100 * i === d * after);
      if (x === undefined || y === undefined) continue;
      const diff = (x + y) * 100 * (am + pm) - (am * p + pm * q) * size;
      if (sign * diff > 0) valid.push(m);
    }
    return people(requireList(valid));
  },
});
