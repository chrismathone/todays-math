/** 12-3 첫 근호가 분모일 때와 큰 근호가 분모일 때의 경계를 따로 확인한다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { linear, readLinear } from "../HC20311/kit";

type Args = [form: number, a: number, b: number, n: number, d: number];
const CASES: Args[] = [
  [0, 1, 5, 3, 1],
  [1, 2, -4, 8, 2],
];
const BRANCH = ["바깥 근호가 분모", "안쪽 근호가 분모"] as const;
const pair = (l: number, h: number) => `$${l}$, $${h}$`;
function solve(f: number, a: number, b: number, n: number, d: number) {
  const l = -b / a,
    h = ((n / d) ** 2 - b) / a;
  const u = l + f,
    v = h - 1 + f;
  const wrong = [
    pair(l, h),
    pair(l + 1, h - 1),
    pair(l + 1 - f, h - f),
    pair(u, f ? Math.floor((n / d - b) / a) : Math.ceil((n / d - b) / a) - 1),
    pair(u, (n * n - b) / a - 1 + f),
  ];
  return { l, h, u, v, wrong };
}
function bad(...g: Args) {
  const [f, a, b, n, d] = g,
    { l, h, u, v, wrong } = solve(...g);
  if (!(
    a > 0 &&
    d > 0 &&
    n > d &&
    b &&
    u < v &&
    Number.isInteger(l) &&
    Number.isInteger(h)
  ))
    return "경계";
  if (wrong.slice(0, f ? 5 : 4).includes(pair(u, v)))
    return "안쪽과 바깥쪽의 경계";
  return false;
}
const tail =
  "의 값이 실수가 되도록 하는 정수 $x$의 최솟값과 최댓값을 차례로 구하시오.";
export const nestedDomain = spec<Args>({
  key: "nested-domain",
  format: "단답형",
  difficulty: "응용",
  title: "안쪽과 바깥쪽의 근호에 따른 두 경계",
  ability: "reasoning",
  plan: "안쪽 근호의 범위를 먼저 구하고 바깥쪽에서 허용되는 높이를 정한다.",
  why: "분모가 놓인 자리에 따라 안쪽 값이 0일 때와 바깥쪽 값이 0일 때의 처리가 다르다.",
  concepts: [1],
  pre: [],
  bundle: "실수 조건",
  prompt: [
    "식 $\\dfrac{1}{\\sqrt{@-\\sqrt{@}}}$" + tail,
    "식 $\\sqrt{\\dfrac{@}{\\sqrt{@}}-@}$" + tail,
  ],
  args: [],
  more: {
    domain: "안쪽의 일차식과 바깥쪽의 상수로 정수 경계 두 개가 생긴다.",
    when: "부등식을 제곱하기 전에 안쪽의 0을 허용할지 결정한다. 두 끝의 등호를 잘못 처리한 답은 다르다.",
    branch: BRANCH.join(" / "),
    load: "분모 위치와 제곱 전의 조건",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => [`h2f12:allowed:${solve(...g).h - solve(...g).l}:끝`],
    drop: (...g) => solve(...g).wrong[0]!,
  },
  make(...g) {
    if (bad(...g)) throw Error("근호 경계");
    const [f, a, b, n, d] = g,
      { l, h, u, v } = solve(...g),
      t = linear(a, b),
      root = `\\sqrt{${t}}`,
      cap = n / d;
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: [n, t, ...(f ? [d] : [])],
      answer: pair(u, v),
      steps: [
        f
          ? `분모 $${root}$가 양수여야 하므로 $${t}>0$에서 $x>${l}$이다.`
          : `안쪽 근호에서 $${t}\\ge 0$이어야 하므로 $x\\ge ${l}$이다.`,
        f
          ? `바깥 근호 안이 음수가 아니려면 $${n}\\ge ${d}${root}$이므로 $${root}\\le ${cap}$이다.`
          : `바깥 근호가 분모에 있으므로 $${n}-${root}>0$에서 $${root}<${cap}$이다.`,
        `양변이 음수가 아니므로 제곱하면 $${t}${f ? "\\le " : "<"}${cap * cap}$이다. 두 조건을 합치면 $${l}${f ? "<" : "\\le "}x${f ? "\\le " : "<"}${h}$이다.`,
        `따라서 정수 $x$의 최솟값은 $${u}$이고 최댓값은 $${v}$이다.`,
      ],
    };
  },
  check(s, f) {
    const [a, b] = readLinear(s[1]!),
      n = Number(s[0]);
    const allowed: number[] = [];
    for (let x = -60; x <= 60; x++) {
      const r = Math.sqrt(a * x + b);
      const y = f ? Math.sqrt(n / r - Number(s[2])) : 1 / Math.sqrt(n - r);
      if (Number.isFinite(y)) allowed.push(x);
    }
    need(
      allowed.length > 1 && allowed[0]! > -60 && allowed.at(-1)! < 60,
      "양쪽 경계",
    );
    const low = allowed[0]!,
      high = allowed.at(-1)!;
    need(
      a * (low - f) + b === 0 &&
        a * (high + 1 - f) + b === (n / Number(s[2] ?? 1)) ** 2,
      "두 경계에 넣은 값",
    );
    return res(pair(low, high), [low - f, high + 1 - f, low, high]);
  },
});
