/** 12-5 두 근호의 곱셈에서 남는 일차항을 확인한다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { linear, readLinear } from "../HC20311/kit";

type Args = [
  form: number,
  a: number,
  b: number,
  c: number,
  d: number,
  u: number,
  n: number,
];
const CASES: Args[] = [
  [0, 1, 4, 4, 3, 2, 26],
  [1, 5, 7, 2, 19, 1, 15],
];
const BRANCH = ["유리화한 분모가 상수", "유리화한 분모가 일차식"] as const;
const pair = (a: number, b: number) => `$${a}$, $${b}$`;
function solve(
  f: number,
  a: number,
  b: number,
  c: number,
  d: number,
  u: number,
  n: number,
) {
  const slope = u * u * a - c,
    bias = u * u * b - d;
  const scale = n / (f ? slope : bias),
    hole = -bias / slope;
  const answer = f ? pair(hole, scale) : pair(scale * u, -scale);
  const errors = f
    ? [
        pair(-hole, scale),
        pair(hole, n),
        pair(hole, -scale),
        pair(0, scale),
        pair(hole, 1 / scale),
      ]
    : [
        pair(scale * u, scale),
        pair(scale, -scale),
        pair(-scale * u, scale),
        pair((n * u) / (u * b - d), -n / (u * b - d)),
      ];
  return { slope, bias, scale, hole, answer, errors };
}
function bad(...g: Args) {
  const [f, a, b, c, d, u, n] = g,
    r = solve(...g);
  if (
    Math.min(a, b, c, d, u, n) <= 0 ||
    a * d === b * c ||
    !Number.isInteger(r.scale)
  )
    return "두 근호의 조건";
  if (
    f
      ? !Number.isInteger(r.hole) || r.hole <= 0 || u !== 1
      : r.slope !== 0 || u === 1
  )
    return "유리화한 분모";
  if (r.errors.includes(r.answer)) return "인수의 계수나 빠지는 입력";
  return false;
}
export const conjugateTerms = spec<Args>({
  key: "conjugate-terms",
  format: "단답형",
  difficulty: "응용",
  title: "두 근호를 유리화했을 때 남는 인수",
  ability: "reasoning",
  plan: "두 항 사이의 부호를 바꾸어 곱하고 남은 항의 계수를 비교한다.",
  why: "유리화한 분모가 상수로 남는지와 원래 분모가 0이 되는 값을 구별해야 한다.",
  concepts: [3],
  pre: [],
  bundle: "부호와 변형",
  prompt: [
    "$x\\ge 0$인 모든 실수 $x$에 대하여 $\\dfrac{@}{@\\sqrt{@}+\\sqrt{@}}=a\\sqrt{@}+b\\sqrt{@}$일 때, 상수 $a$, $b$의 값을 차례로 구하시오.",
    "$x\\ge 0$에서 식 $\\dfrac{@}{\\sqrt{@}-\\sqrt{@}}$이 정의되지 않는 $x$의 값을 $p$라 하자. $x\\ge 0$이고 $x\\ne p$일 때 주어진 식이 $\\dfrac{k}{x-p}(\\sqrt{@}+\\sqrt{@})$과 항상 같다. $p$, $k$의 값을 차례로 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "두 근호 안의 일차식은 음이 아닌 모든 입력에서 양수이고 서로 비례하지 않는다.",
    when: "분모의 제곱 차에서 앞의 계수를 한 번만 곱하거나 두 항의 순서를 바꾸면 답이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "두 일차식의 차와 분모의 제외값",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, a, b, c, d) => [`h2f12:coeff:${(a * d) / (b * c)}`],
    drop: (...g) => solve(...g).errors[0]!,
  },
  make(...g) {
    if (bad(...g)) throw Error("유리화 계수");
    const [f, a, b, c, d, u, n] = g,
      { slope, bias, scale, hole, answer } = solve(...g);
    const A = linear(a, b),
      B = linear(c, d),
      U = `\\sqrt{${A}}`,
      V = `\\sqrt{${B}}`;
    const diff = `${u > 1 ? u * u : ""}(${A})-(${B})=${linear(slope, bias)}`;
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: [n, ...(f ? [] : [u]), A, B, A, B],
      answer,
      steps: f
        ? [
            `두 근호 안은 양수이다. 분모가 $0$이 될 조건은 $${A}=${B}$이므로 $p=${hole}$이다.`,
            `$x\\ne ${hole}$일 때 분자와 분모에 $${U}+${V}$를 곱한다. 분모는 $${diff}=${slope}(x-${hole})$이다.`,
            `두 근호의 합은 양수이므로 $k=${n}\\div ${slope}=${scale}$이다. 따라서 구하는 값은 ${answer}이다.`,
          ]
        : [
            `$x\\ge 0$에서 $${diff}$이므로 $${u}${U}-${V}$는 $0$이 아니다.`,
            `분자와 분모에 $${u}${U}-${V}$를 곱하면 주어진 식은 $${scale * u}${U}-${scale}${V}$이다.`,
            `$x=0$, $x=1$에서 첫째 근호를 둘째 근호로 나눈 값의 제곱은 각각 $\\dfrac{${b}}{${d}}$, $\\dfrac{${a + b}}{${c + d}}$로 다르므로 계수는 한 쌍으로 정해진다. 따라서 $a=${scale * u}$, $b=${-scale}$이다.`,
          ],
    };
  },
  check(s, f) {
    const n = Number(s[0]),
      u = f ? 1 : Number(s[1]),
      [A, B, C, D] = s.slice(-4);
    need(A === C && B === D, "같은 근호");
    const [a, b] = readLinear(A!),
      [c, d] = readLinear(B!);
    need(a * d !== b * c && Math.min(a, b, c, d) > 0, "두 근호의 비");
    const at = (x: number) => u * u * (a * x + b) - (c * x + d);
    if (!f) {
      need(at(0) === at(1) && at(0) !== 0, "상수 분모");
      const w = n / at(1);
      return res(pair(u * w, -w), [at(0), u * w, -w]);
    }
    const p = (d - b) / (a - c),
      x = p + 1;
    need(p >= 0 && at(p) === 0 && at(x) !== 0, "분모의 근");
    const k = n / at(x);
    return res(pair(p, k), [p, k]);
  },
});
