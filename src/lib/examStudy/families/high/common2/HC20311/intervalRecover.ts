/** 11-2 한 끝에서 정한 값을 다른 끝에도 적용할 수 있는지 확인한다. */
import { res, need, eq } from "../../check";
import { spec } from "../../spec";
import {
  ratio,
  normal,
  minusText,
  linear,
  plusText,
  readLinear,
  shape,
} from "./kit";
type Args = [
  form: number,
  p: number,
  q: number,
  k: number,
  e: number,
  t: number,
];
const CASES: Args[] = [
  [0, 4, 2, 81, 7, 13],
  [1, 3, 2, -91, 16, 10],
  [0, 2, 5, -88, -6, -2],
  [1, -2, 3, 96, -5, -10],
];
const BRANCH = ["통분한 분자의 상수항", "가로 점근선의 높이"] as const;
const pair = (u: number, v: number) => `$${u}$, $${v}$`;
function solve(
  form: number,
  p: number,
  q: number,
  k: number,
  e: number,
  t: number,
) {
  const known = q + k / (e - p),
    target = q + k / (t - p);
  const tryAt = (left: number, right: number, h: number) => {
    const m = form ? left - k / (e - h) : left * (e - h) - q * e;
    const z = form ? h + k / (right - m) : (m + h * right) / (right - q);
    return [m, z] as const;
  };
  const [a, z] = tryAt(known, target, p);
  const reverse = tryAt(target, known, p);
  const answer = pair(a, z);
  const errors = [
    pair(...reverse),
    pair(...tryAt(known, target, -p)),
    pair(a, k / (target - q)),
    pair(a, p - k / (target - q)),
    form ? pair(known, target) : pair(k, p + a / (target - q)),
    pair(a, e),
  ];
  return { known, target, a, answer, reverse, errors };
}
function bad(...g: Args) {
  const [f, p, q, k, e, t] = g;
  const { a, known, target, reverse, answer, errors } = solve(...g);
  if (
    !p ||
    !q ||
    !k ||
    !a ||
    !Number.isInteger(target) ||
    !Number.isInteger(known) ||
    (e - p) * (t - p) <= 0 ||
    e === t
  )
    return "양 끝의 조건";
  if (
    (f ? e < t : e > t) ||
    !reverse.every(Number.isFinite) ||
    ((f ? e > reverse[1] : e < reverse[1]) && (e - p) * (reverse[1] - p) > 0)
  )
    return "대응의 유일성";
  if (errors.includes(answer) || Math.abs(a) === Math.abs(t))
    return "다른 대응이나 부호 실수";
  return false;
}
function slots(
  form: number,
  p: number,
  q: number,
  k: number,
  e: number,
  t: number,
) {
  const { known, target } = solve(form, p, q, k, e, t);
  const first = form ? String(k) : linear(q, 0) + "+a";
  return [
    first,
    minusText("x", p),
    e,
    Math.min(known, target),
    Math.max(known, target),
  ];
}
const suffix =
  "치역이 $\\{y\\mid @\\le y\\le @\\}$이다. 두 상수 $a$, $t$의 값을 차례로 구하시오.";
export const intervalRecover = spec<Args>({
  key: "interval-recover",
  format: "단답형",
  difficulty: "응용",
  title: "치역에서 계수와 정의역의 한 끝점 구하기",
  ability: "reasoning",
  plan: "알려진 끝의 함숫값이 치역의 어느 끝인지 결정하고 나머지 끝에서 식을 한 번 더 세운다.",
  why: "치역의 한 끝을 선택하여 계수를 구한 뒤 다른 끝이 실제로 대응하는 입력을 구한다.",
  concepts: [1],
  pre: [],
  bundle: "정의역의 제한",
  prompt: [
    "함수 $y=\\dfrac{@}{@}$의 정의역이 $\\{x\\mid @\\le x\\le t\\}$이고 " +
      suffix,
    "함수 $y=\\dfrac{@}{@}+a$의 정의역이 $\\{x\\mid t\\le x\\le @\\}$이고 " +
      suffix,
  ],
  args: [],
  more: {
    domain:
      "분모의 근은 절댓값 4 이하인 정수이고 구간의 양 끝은 절댓값 16 이하의 서로 다른 정수이다.",
    when: "치역 양 끝의 대응을 거꾸로 잡으면 구간의 순서가 성립하지 않거나 구간 안에 점근선이 들어온다.",
    branch: BRANCH.join(" / "),
    load: "두 끝의 대응과 계수",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, p, _q, k, e, t) => [
      shape(k),
      `h2f11:span:${Math.abs((e - p) / (t - p))}`,
    ],
    drop: (...g) => pair(...solve(...g).reverse),
  },
  make(...g) {
    if (bad(...g)) throw Error("구간 조건");
    const [form, p, q, k, e, t] = g;
    const { known, target, a } = solve(...g);
    const x = minusText("x", p);
    const at = form
      ? `${ratio(String(k), String(e - p))}+a`
      : ratio(`${e * q}+a`, String(e - p));
    const end = `${k < 0 ? "-" : ""}${ratio(String(Math.abs(k)), minusText("t", p))}${q > 0 ? "+" : ""}${q}`;
    const reason = form
      ? `${k > 0 ? "분수의 분자가 양수이므로" : "분수의 분자가 음수이므로"} 함숫값은 $x$가 커질수록 ${k > 0 ? "작아진다" : "커진다"}.`
      : `$y=${ratio(plusText("a", p * q), x)}+${q}$이고 모든 함숫값이 $${q}$보다 크다. $${e}$가 정의역에 있고 $${p}$는 들어갈 수 없으므로 구간 전체에서 $${x}${e > p ? ">" : "<"}0$이다. 따라서 $y-${q}>0$에서 $${plusText("a", p * q)}${e > p ? ">" : "<"}0$이므로 $x$가 커질수록 함숫값은 ${k > 0 ? "작아진다" : "커진다"}.`;
    return {
      form,
      branch: BRANCH[form]!,
      slots: slots(...g),
      answer: pair(a, t),
      steps: [
        form
          ? `정의역에 $${p}$이 들어갈 수 없으므로 $${x}$의 부호는 일정하다. ${reason}`
          : reason,
        `$x=${e}$에서 ${known > target ? "최댓값" : "최솟값"}을 가지므로 $${at}=${known}$에서 $a=${a}$이다.`,
        `나머지 끝에서는 $${end}=${target}$이므로 $t=${t}$이다. 두 끝은 모두 $${p}$보다 ${e > p ? "크다" : "작다"}.`,
      ],
    };
  },
  check(s, f) {
    const p = -readLinear(s[1]!)[1],
      e = Number(s[2]),
      lo = Number(s[3]),
      hi = Number(s[4]);
    need(hi > lo && p !== e, "구간");
    const options = [];
    for (const v of [lo, hi]) {
      const a = f
        ? v - Number(s[0]) / (e - p)
        : v * (e - p) - readLinear(s[0]!.replace("+a", ""))[0] * e;
      const q = f ? a : readLinear(s[0]!.replace("+a", ""))[0];
      const b = f ? Number(s[0]) - a * p : a;
      const t = (b + p * (lo + hi - v)) / (lo + hi - v - q);
      if ((f ? t < e : e < t) && (e - p) * (t - p) > 0 && Number.isFinite(t))
        options.push([a, t] as const);
    }
    need(options.length === 1, "두 끝을 정한다.");
    const [a, t] = options[0]!;
    return res(pair(a, t), [eq("a", a)], [eq("t", t)]);
  },
});
