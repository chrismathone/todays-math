/** 10-3 y를 정했을 때 x에 관한 일차방정식이 풀리지 않는 조건. */
import { need, res, eq } from "../../check";
import { spec, type Wrong } from "../../spec";
import { linear, par, plusText, readLinear, shape } from "./kit";
type Args = [both: number, p: number, q: number, c: number, b: number];
const CASES: Args[] = [
  [0, 3, -2, 6, 1],
  [1, 2, 4, 4, 1],
  [0, 2, 3, 6, -5],
  [1, -3, -2, 6, 1],
];
const BRANCH = ["치역만 제시", "정의역과 치역을 제시"] as const;
const WHY = [
  "분자와 분모의 일차항의 계수의 비에 음의 부호를 붙여 치역에서 빠지는 값으로 보았다.",
  "분모의 일차항의 계수를 곱하지 않고 치역에서 빠지는 값을 그대로 분자의 일차항의 계수로 썼다.",
  "분모의 일차항의 계수를 분자의 일차항의 계수로 나누어 치역에서 빠지는 값으로 보았다.",
  "치역에서 빠지는 값을 $x=1$일 때의 함숫값으로 보았다.",
  "분모의 상수항을 그대로 $m$의 값으로 보고 일차항의 계수의 비를 구했다.",
  "치역에서 빠지는 값을 분자와 분모의 일차항의 계수의 비에 음의 부호를 붙인 값으로 보아 $a$의 부호만 바꾸었다.",
];
const code = (both: number, i: number, c: number) =>
  both && i === 3 ? 4 : both && c === 4 && i === 0 ? 5 : i;
function solve(both: number, p: number, q: number, c: number, b: number) {
  const d = -p * c,
    a = c * q;
  const answer = both ? a + c : a;
  const wrong = both
    ? [c === 4 ? c - a : -answer, q + c, c / q + c, d * (q + 1)]
    : [-a, q, c / q, q * (c + d) - b];
  return { a, d, answer, wrong };
}
function bad(...g: Args) {
  const [both, p, q, c, b] = g;
  const { answer, wrong, d, a } = solve(...g);
  const v = [answer, ...wrong];
  if (
    !c ||
    !q ||
    !b ||
    !p ||
    !d ||
    a * p + b === 0 ||
    c + d === 0 ||
    (both && q === -1)
  )
    return "조건이 부족하거나 약분 가능";
  if (
    v.some((t) => !Number.isInteger(t) || !t || Math.abs(t) > 45) ||
    new Set(v).size < 5
  )
    return "계산 범위와 보기 중복";
  if (
    [p, q, b, c, d].includes(answer) ||
    v.filter((t) => t > 0).length < 2 ||
    v.filter((t) => t < 0).length < 2
  )
    return "정답이 드러남";
  if ([a, c, a - c, b / d, q * d].includes(answer) && both)
    return "중간값과 일치";
  return false;
}
export const givenRange = spec<Args>({
  key: "given-range",
  format: "객관식",
  difficulty: "기본",
  title: "치역에서 빠지는 값으로 계수 정하기",
  ability: "calculation",
  plan: "함수의 식을 일차방정식으로 고쳐 치역에서 빠지는 값에서 일차항의 계수가 사라짐을 이용한다.",
  why: "분모의 근과 치역에서 빠지는 값이 각각 어느 계수에 달려 있는지 판단한다.",
  concepts: [2],
  pre: [],
  bundle: "식과 제외하는 값",
  prompt: [
    "함수 $y=\\dfrac{@}{@}$의 치역이 $\\{y\\mid y\\ne @\\}$일 때, 상수 $a$의 값은?",
    "함수 $y=\\dfrac{@}{@}$의 정의역이 $\\{x\\mid x\\ne @\\}$이고 치역이 $\\{y\\mid y\\ne @\\}$일 때, 두 상수 $a$, $m$에 대하여 $a+m$의 값은?",
  ],
  args: [],
  more: {
    domain:
      "분모의 일차항의 계수는 4 또는 6이고 분모의 근과 치역에서 빠지는 값은 절댓값 4 이하인 정수이다.",
    when: "분모의 근과 계수의 비로 계수가 결정된다. 계수의 부호나 비의 순서를 바꾸거나 분모의 계수를 생략하는 풀이를 거른다.",
    branch: BRANCH.join(" / "),
    load: "실수해가 없는 일차방정식과 계수의 비",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (both, p, q, c, b) => [shape(c * q * p + b, c)],
    drop: (...g) => `$${solve(...g).wrong[1]}$`,
    audit(...g): string | false {
      const row = givenRange.make(...g);
      const values = read(row.slots.map(String), g[0]);
      return (
        row.wrong!.some(
          ([v, w], i) =>
            v !== `$${values.options[i]}$` || w !== WHY[code(g[0], i, g[3])],
        ) && "보기와 오류 재계산이 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("보기와 계수 조건");
    const [both, p, q, c, b] = g;
    const { a, d, answer, wrong } = solve(...g);
    const top = plusText("ax", b),
      bottom = both ? plusText("mx", d) : linear(c, d);
    const wrongs: Wrong[] = wrong.map((v, i) => [
      `$${v}$`,
      WHY[code(both, i, c)]!,
    ]);

    return {
      form: both,
      branch: BRANCH[both]!,
      slots: both ? [top, bottom, p, q] : [top, bottom, q],
      answer: `$${answer}$`,
      wrong: wrongs,
      steps: [
        ...(both
          ? [
              `정의역에서 빠지는 값은 $${p}$이므로 $${p}m${d > 0 ? "+" : ""}${d}=0$에서 $m=${c}$이다.`,
            ]
          : []),
        "치역에서 한 값만 빠지므로 함숫값이 일정하지 않다. 분모의 근에서 분자도 $0$이면 약분한 식이 상수가 된다.",
        `주어진 식을 정리하면 $(${linear(c, 0, "y")}-a)x=${linear(-d, b, "y")}$이다.`,
        `$${linear(c, 0, "y")}-a\\ne 0$이면 해가 하나이다. $x=${p}$이면 원래 분모는 $0$이고 분자는 $0$이 아니므로 이 값은 정리한 식의 해가 될 수 없다. 치역에서 $${q}$만 빠지므로 $${c}\\times ${par(q)}-a=0$에서 $a=${a}$이다.`,
        `이때 $y=${q}$를 대입하면 우변은 $${-d * q + b}$이므로 실제로 해가 없다.` +
          (both ? ` 따라서 $a+m=${answer}$이다.` : ""),
      ],
    };
  },
  check(s, form) {
    const { a, c, rhs } = read(s, form);
    return res(
      form ? a + c : a,
      form ? [eq("a", a), eq("m", c), rhs] : [eq("a", a), rhs],
    );
  },
});
// 인쇄된 값 y에서 (ax+b)-y(cx+d)가 상수가 되는 a를 찾는다.
function read(s: readonly string[], form: number) {
  const top = /^ax([+-]\d+)$/.exec(s[0]!.trim());
  need(!!top, "분자를 읽는다.");
  const b = Number(top![1]);
  const [v, d] = readLinear(s[1]!.replace("m", ""));
  const c = form ? -d / Number(s[2]) : v,
    q = Number(s.at(-1));
  const at = (x: number) => q * (c * x + d) - b;
  const a = at(1) - at(0);
  need(at(0) !== 0 && !!c && !!q, "계수를 하나로 정할 수 없다.");
  const m = form ? c : 0;
  return {
    a,
    c,
    rhs: -at(0),
    options: [
      form && m === 4 ? m - a : -m - a,
      m + q,
      m + c / q,
      form ? d + q * d : at(1),
    ],
  };
}
