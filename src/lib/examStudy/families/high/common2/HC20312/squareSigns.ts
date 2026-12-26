/** 12-2 두 근호 안의 제곱을 각각 절댓값으로 읽는다. */
import { need, res, poly } from "../../check";
import { spec, type Wrong } from "../../spec";
import { linear, readLinear } from "../HC20311/kit";

type Args = [
  form: number,
  l: number,
  h: number,
  a: number,
  b: number,
  c: number,
  d: number,
];
const CASES: Args[] = [
  [0, 0, -2, 1, -3, -2, -4],
  [1, -2, 3, -3, -6, 2, -6],
];
const BRANCH = ["두 일차식의 부호가 다름", "두 일차식이 모두 음수"] as const;
const wrap = (s: string) => `$${s}$`;
const square = (s: string) => `\\sqrt{(${s})^{2}}`;
const reasons = [
  "첫째 근호에서 제곱을 없앨 때 음수인 식을 그대로 썼다.",
  "둘째 근호에서 일차식의 부호를 반대로 정했다.",
  "두 근호에서 일차식의 부호를 모두 반대로 정했다.",
  "둘째 일차식을 뺄 때 일차항의 부호만 바꾸었다.",
];
function calc(
  _f: number,
  _l: number,
  _h: number,
  a: number,
  b: number,
  c: number,
  d: number,
) {
  const choice = (u: number, v: number) =>
    wrap(linear(u * a + v * c, u * b + v * d));
  return {
    answer: choice(-1, -1),
    wrong: [
      choice(1, -1),
      choice(-1, 1),
      choice(1, 1),
      wrap(linear(-a - c, -b + d)),
    ],
  };
}
function bad(...g: Args) {
  const [f, l, h, a, b, c, d] = g;
  if (
    !a ||
    !b ||
    !c ||
    !d ||
    (f && (l >= h || a * l + b !== 0 || c * h + d !== 0))
  )
    return "구간";
  if (
    f ? a >= 0 || c <= 0 : a <= 0 || c >= 0 || c * h + d !== 0 || a * h + b >= 0
  )
    return "두 식의 부호";
  const { answer, wrong } = calc(...g);
  const choices = [answer, ...wrong];
  if (new Set(choices).size !== 5 || choices.some((t) => !t.includes("x")))
    return "보기 겹침";
  return false;
}
const tail = "일 때, $@$을 간단히 한 것은?";
export const squareSigns = spec<Args>({
  key: "square-signs",
  format: "객관식",
  difficulty: "기본",
  title: "제곱근을 절댓값으로 바꾸고 두 항의 부호 정하기",
  ability: "calculation",
  plan: "입력 범위에서 각 일차식의 부호를 정한 뒤 근호를 없앤다.",
  why: "제곱근의 부호와 두 근호 사이의 부호를 따로 읽어야 한다.",
  concepts: [2],
  pre: [],
  bundle: "부호와 변형",
  prompt: ["$x<@$" + tail, "$@<x<@$" + tail].map((s, f) =>
    s.replace(
      " $@$을",
      () => ` $\\sqrt{(@)^{2}}${f ? "+" : "-"}\\sqrt{(@)^{2}}$을`,
    ),
  ),
  args: [],
  more: {
    domain:
      "일차식 두 개의 제곱과 한쪽으로 무한하거나 양쪽이 열린 구간을 준다.",
    when: "한 근호에서 부호를 틀리거나 괄호를 잘못 풀었을 때 서로 다른 네 식을 얻는다.",
    branch: BRANCH.join(" / "),
    load: "일차식 두 개의 부호와 괄호",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, _l, _h, a, _b, c) => [`h2f12:sign:${f}:${Math.abs(a / c)}`],
    drop: (...g) => calc(...g).wrong[0]!,
    audit(...g): false | string {
      const [f, l, h, a, b, c, d] = g,
        row = squareSigns.make(...g);
      for (let i = 0; i < row.wrong!.length; i++) {
        const [raw, why] = row.wrong![i]!,
          [r, s] = readLinear(String(raw).slice(1, -1));
        for (const x of [h - 1, f ? l + 1 : h - 4]) {
          const u = a * x + b,
            v = c * x + d;
          const val = [u - v, -u + v, u + v, -u - c * x + d][i];
          if (
            why !== reasons[i] ||
            val !== r * x + s ||
            val === Math.abs(u) + (f ? 1 : -1) * Math.abs(v)
          )
            return "오류별 대입이 다르다.";
        }
      }
      return false;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("부호가 정해지지 않음");
    const [f, l, h, a, b, c, d] = g,
      A = linear(a, b),
      B = linear(c, d),
      { answer, wrong } = calc(...g);
    const wrongs: Wrong[] = wrong.map((w, i) => [w, reasons[i]!]);
    return {
      branch: BRANCH[f]!,
      form: f,
      slots: [...(f ? [l, h] : [h]), A, B],
      answer,
      wrong: wrongs,
      steps: [
        `$${A}<0$, $${B}${f ? "<" : ">"}0$이다.`,
        `$\\sqrt{z^{2}}=|z|$이므로 $${square(A)}=${linear(-a, -b)}$, $${square(B)}=${linear(f ? -c : c, f ? -d : d)}$이다.`,
        `따라서 주어진 식은 $${linear(-a, -b)}${f ? "+" : "-"}(${linear(f ? -c : c, f ? -d : d)})=${answer.slice(1, -1)}$이다.`,
      ],
    };
  },
  check(s, f) {
    const [a, b] = readLinear(s.at(-2)!),
      [c, d] = readLinear(s.at(-1)!);
    const end = Number(s[f]);
    need(
      c * end + d === 0 && (f === 0 || a * Number(s[0]) + b === 0),
      "끝에서 0이 되는 식을 읽는다.",
    );
    const x = end - 1,
      y = x - 1;
    const at = (t: number) =>
      Math.sqrt((a * t + b) ** 2) + (f ? 1 : -1) * Math.sqrt((c * t + d) ** 2);
    const A = at(x) - at(y),
      B = at(x) - A * x;
    need(
      (f ? Number(s[0]) < y : true) &&
        a * x + b < 0 &&
        (f ? c * x + d < 0 : c * x + d > 0),
      "입력",
    );
    return res(poly([A, B]), [poly([-a, -b]), poly([f ? -c : c, f ? -d : d])]);
  },
});
