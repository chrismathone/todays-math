/** 10-1 분모를 일차항의 계수로 나눈 뒤 남는 분자와 두 점근선을 함께 찾는다. */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { fracText, linear, minusText, ratio, readLinear, shape } from "./kit";

type Args = [hidden: number, c: number, p: number, a: number, b: number];
const BRANCH = ["분자를 고쳐 쓰기", "남는 분자로 계수 정하기"] as const;
const CASES: Args[] = [
  [0, 1, 2, -3, 11],
  [1, 1, -4, 2, -3],
  [0, 2, -3, 5, 7],
  [1, 2, 5, -3, 3],
  [0, 3, 4, -5, 10],
  [1, 3, -2, 4, -13],
];

function solve(hidden: number, c: number, p: number, a: number, b: number) {
  const k = (a * p + b) / c;
  const last = (x: number, h: number, t: number) =>
    hidden ? h * k - t * x : (b + t * x) / h;
  const slips = [
    [-p, a / c, last(-p, c, a)],
    [p, a, last(p, 1, a)],
    [p, a / c, hidden ? c * k + a * p : (b - a * p) / c],
    [p, a / c, hidden ? c * k : b / c],
    [p, a / c, hidden ? k - a * p : b + a * p],
  ];
  return { k, values: [p, a / c, hidden ? b : k], slips };
}
function bad(...g: Args) {
  const [hidden, c, p, a, b] = g;
  const { k, values, slips } = solve(...g);
  if (!k || !p || !a || !b || c <= 0 || (hidden && !Number.isInteger(k)))
    return "함수의 꼴이나 나머지 조건";
  if (new Set([p, a / c, k, b].map(Math.abs)).size < 4)
    return "서로 다른 자리가 같은 수";
  if (
    slips.some(
      (v, i) =>
        (c > 1 || (i !== 1 && i !== 4)) && v.every((t, j) => t === values[j]),
    )
  )
    return "부호나 계수 오류가 답과 같다";
  return false;
}
const triple = (x: number, y: string, z: string) => `$${x}$, $${y}$, $${z}$`;
export const normalForm = spec<Args>({
  key: "normal-form",
  format: "단답형",
  difficulty: "기본",
  title: "유리함수의 두 점근선과 식의 계수",
  ability: "calculation",
  plan: "분모를 일차항의 계수로 묶고 분자를 분모의 배수와 상수의 합으로 나타낸다.",
  why: "분모의 근과 일차항의 계수의 비를 구하고 남는 상수까지 계산한다.",
  concepts: [1],
  pre: [],
  bundle: "식과 제외하는 값",
  prompt: [
    "유리함수 $y=\\dfrac{@}{@}$의 식을 $y=\\dfrac{k}{x-p}+q$로 나타낼 때, 상수 $p$, $q$, $k$의 값을 차례로 구하시오.",
    "유리함수 $y=\\dfrac{@+b}{@}$의 식을 $y=\\dfrac{@}{x-p}+q$로 나타낼 때, 상수 $p$, $q$, $b$의 값을 차례로 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "분모의 일차항의 계수는 1, 2, 3이고 나머지 계수는 절댓값 15 이하인 정수이다.",
    when: "분모의 근, 수평점근선의 높이, 남는 분자와 처음 분자의 상수항의 절댓값이 서로 다르다.",
    branch: BRANCH.join(" / "),
    load: "일차식의 나눗셈과 분수의 약분",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => [shape(solve(...g).k)],
    drop: (...g) => {
      const [, c, p, a] = g;
      return triple(
        -p,
        fracText(a, c),
        fracText(solve(...g).slips[0]![2]! * c, c),
      );
    },
    audit(...g): string | false {
      const row = normalForm.make(...g);
      const [p, a, c, z] = read(row.slots.map(String), g[0]);
      return (
        (p !== g[2] || a !== g[3] || c !== g[1] || z !== g[4]) &&
        "다시 통분한 식이 발문과 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("식을 확인한다.");
    const [hidden, c, p, a, b] = g;
    const { k } = solve(...g);
    const den = linear(c, -c * p),
      x = minusText("x", p),
      q = fracText(a, c),
      r = fracText(k * c, c);
    const reduced =
      k < 0 && c > 1 && (k * c) % c !== 0
        ? `-\\dfrac{${Math.abs(k * c)}}{${c}(${x})}${a > 0 ? "+" : ""}${q}`
        : `${k < 0 ? "-" : ""}${ratio(fracText(Math.abs(k * c), c), x)}${a > 0 ? "+" : ""}${q}`;
    const relation =
      c > 1 && (k * c) % c !== 0
        ? `따라서 $(${x})(y${a > 0 ? "-" : "+"}${fracText(Math.abs(a), c)})=${r}$이므로 $k=${r}$이다.`
        : `따라서 $k=${r}$이다.`;
    return {
      form: hidden,
      branch: BRANCH[hidden]!,
      slots: hidden ? [linear(a, 0), den, k] : [linear(a, b), den],
      answer: triple(p, q, hidden ? String(b) : r),
      steps: [
        `분모가 $0$이 되는 값은 $x=${p}$이고, 분자와 분모의 일차항의 계수의 비는 $${q}$이다. 따라서 $p=${p}$, $q=${q}$이다.`,
        ...(hidden
          ? [
              `$y=${reduced}$에서 분모를 $${den}$로 하여 통분하면 분자는 $${a}(${x})${c * k > 0 ? "+" : ""}${c * k}=${linear(a, b)}$이다.`,
              `상수항을 비교하면 $b=${b}$이다.`,
            ]
          : [
              `분자를 고쳐 쓰면 $${linear(a, b)}=${a}(${x})${k > 0 ? "+" : ""}${k * c}$이다.`,
              `분모가 $${c === 1 ? x : c + "(" + x + ")"}$이므로 $y=${reduced}$이다. ${relation}`,
            ]),
      ],
    };
  },
  check(s, form) {
    const [p, a, c, b] = read(s, form),
      k = b + a * p;
    return res(triple(p, fracText(a, c), form ? String(b) : fracText(k, c)), [
      eq("p", p),
      eq("q", n(a, c)),
      form ? eq("b", b) : eq("k", n(k, c)),
    ]);
  },
});
// 통분한 식이 원래 식과 같으려면 x=0에서도 분자끼리 일치한다.
function read(s: readonly string[], form: number) {
  const [c, d] = readLinear(s[1]!);
  const [a, v] = readLinear(s[0]!);
  need(!!d && !!c && !!a, "계수를 확인한다.");
  const p = -d / c;
  const b = form ? (d * a) / c + c * Number(s[2]) : v;
  need(b * c !== a * d, "상수함수이다.");
  return [p, a, c, b] as const;
}
