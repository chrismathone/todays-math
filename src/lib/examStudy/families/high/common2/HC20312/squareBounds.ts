/** 12-6 스무 배 한 수를 사이에 두고 이웃한 두 제곱수에 견준다. */
import { need, res, E, poly } from "../../check";
import { spec, type Marked } from "../../spec";
import { linear, readLinear } from "../HC20311/kit";
const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.";

type Args = [
  form: number,
  a: number,
  b: number,
  c: number,
  d: number,
  r: number,
  s: number,
];
const CASES: Args[] = [
  [0, 23, 30, 3, 4, 1, 0],
  [1, 31, 32, 7, 8, 3, 1],
];
const BRANCH = ["오른쪽에 제곱수 포함", "오른쪽에서 제곱수 제외"] as const;
const pair = (a: number, b: number) => `$${a}$, $${b}$`;
function solve(
  f: number,
  a: number,
  b: number,
  c: number,
  d: number,
  r: number,
  s: number,
) {
  const u = a * a + (f ? -1 : 1),
    v = b * b + (f ? -1 : 1),
    left = (c * c - s) / r,
    right = (d * d - s) / r - f;
  const slips = [
    pair(left + 1, right),
    pair(left, right + (f ? 1 : -1)),
    pair(left + 1, right - 1 + f),
    pair(c, d),
    pair(c * c, d * d - f),
  ];
  return { u, v, left, right, slips };
}
function bad(...g: Args) {
  const [f, a, b, c, d, r, s] = g,
    { u, v, left, right, slips } = solve(...g);
  if (
    ![left, right].every(Number.isInteger) ||
    left >= right ||
    d <= c ||
    r < 1 ||
    c < 1
  )
    return "경계";
  const L = Math.sqrt(u),
    R = Math.sqrt(v),
    y = f ? L - a + c : c + a - L,
    z = R - b + d;
  if (
    Math.ceil((y * y - s) / r) !== left ||
    Math.floor((z * z - s) / r) !== right
  )
    return "제곱수 비교";
  if (slips.slice(0, f ? 5 : 4).includes(pair(left, right))) return "끝의 정수";
  return false;
}
const root = (a: number | string) => `\\sqrt{${a}}`;
const cmp = (z: number, t: number) => `$${t}^{2}<${400 * z}<${t + 1}^{2}$`;
const ask =
  "를 만족하는 정수 $x$의 최솟값과 최댓값을 차례로 구하시오. 근호 안의 수와 제곱수를 비교하는 과정을 서술하시오.";
export const squareBounds = spec<Args>({
  key: "square-bounds",
  format: "서술형",
  difficulty: "응용",
  title: "두 무리수 사이에 놓이는 제곱근과 정수 입력",
  ability: "reasoning",
  plan: "한 끝을 유리화한 뒤 두 끝을 제곱수와 비교하여 정수 입력의 범위를 정한다.",
  why: "근호의 값이 정수의 어느 쪽에 있는지 확인한 후 그 근호의 제곱에 대한 정수 범위를 구한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "부호와 변형",
  prompt: [
    "$@-\\dfrac{1}{\\sqrt{@}-@}<\\sqrt{@}<\\sqrt{@}-@$",
    "$\\sqrt{@}-@<\\sqrt{@}<\\dfrac{1}{@-\\sqrt{@}}-@$",
  ].map((t) => t + ask),
  args: [],
  more: {
    domain:
      "각 경계와 가장 가까운 정수의 차는 절댓값이 이십분의 일보다 작다. 가운데 근호 안은 정수이다.",
    when: "정수와 같은 것으로 읽거나 한 경계에서 부등호를 반대로 보면 양 끝이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "유리화 · 연속한 제곱수 · 정수 입력",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, a, b) => [`h2f12:bounds:${b - a}`],
    drop: (...g) => solve(...g).slips[0]!,
    audit(...g): false | string {
      const r = squareBounds.make(...g),
        v = byText(r.slots.map(String), g[0]);
      return (
        (v.answer !== r.answer ||
          solve(...g)
            .slips.slice(0, g[0] ? 5 : 4)
            .includes(String(v.answer))) &&
        "정수 조건을 확인한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("경계의 제곱");
    const [f, a, b, c, d, r, s] = g,
      { u, v, left, right } = solve(...g),
      expr = linear(r, s),
      l = 20 * a - f,
      h = 20 * b - f;
    const m1: Marked = [
      f
        ? `$${b}^{2}-${v}=1$이므로 분모를 유리화하면 $\\dfrac{1}{${b}-${root(v)}}=${b}+${root(v)}$이다. 오른쪽 끝은 $${root(v)}-${b - d}$이다.`
        : `$${u}-${a}^{2}=1$이므로 분모를 유리화하면 $\\dfrac{1}{${root(u)}-${a}}=${root(u)}+${a}$이다. 왼쪽 끝은 $${a + c}-${root(u)}$이다.`,
      "곱할 식은 옳으나 유리화한 식의 정리에 실수가 있다.",
      "분수의 분모부터 좁혀 끝의 위치를 정해도 된다.",
      "두 항 사이의 부호를 그대로 두고 곱했다.",
      undefined,
      { evidence: "분수가 있는 경계의 정리" },
    ];
    const m2: Marked = [
      `${cmp(u, l)}, ${cmp(v, h)}이므로 $${l}<20${root(u)}<${l + 1}$, $${h}<20${root(v)}<${h + 1}$이다. 따라서 $${20 * c - 1}<20${root(expr)}<${20 * d + 1 - 2 * f}$이다.`,
      "한쪽 경계에만 비교의 근거가 있거나 비교한 뒤 부호가 틀렸다.",
      "더 가까운 유리수의 제곱을 정확하게 비교해도 된다." + carry,
      "근호의 값을 가장 가까운 정수와 같다고 썼다.",
      undefined,
      { evidence: "양변이 양수인 두 경계의 비교" },
    ];
    const m3: Marked = [
      `가운데 수는 양수이다. $${20 * c - 1}^{2}=${(20 * c - 1) ** 2}>${400 * (c * c - 1)}$, $${20 * d + 1 - 2 * f}^{2}=${(20 * d + 1 - 2 * f) ** 2}<${400 * (d * d + 1 - f)}$이므로 $${c * c}\\le ${expr}\\le ${d * d - f}$가 필요하다. 왼쪽 끝은 $${c}$보다 작고 오른쪽 끝은 $${d}$보다 ${f ? "작지만 $" + (d - 1) + "$보다 크다" : "크다"}. 따라서 $${root(expr)}\\ge ${c}$이면 왼쪽 부등식이 성립하고 $${root(expr)}${f ? "<" : "\\le "}${d}$이면 오른쪽 부등식도 성립하므로 충분하다.`,
      "범위만 구하고 그 안의 값이 모두 되는 이유를 쓰지 않았다.",
      "가능한 첫 값과 마지막 값, 그 바로 바깥의 값을 비교해도 된다." + carry,
      `왼쪽 끝을 $${c}$로 보고 $${expr}=${c * c}$을 버렸다.`,
      undefined,
      { evidence: "정수 범위의 필요충분성" },
    ];
    return {
      branch: BRANCH[f]!,
      form: f,
      slots: f
        ? [u, a - c, expr, b, v, 2 * b - d]
        : [2 * a + c, u, a, expr, v, b - d],
      answer: pair(left, right),
      answerError: "정수의 순서를 바꿨다. " + conclusion,
      steps: [
        "왼쪽 끝과 오른쪽 끝을 각각 정리한다.",
        m1,
        m2,
        m3,
        `따라서 $${left}\\le x\\le ${right}$이므로 최솟값은 $${left}$이고 최댓값은 $${right}$이다.`,
      ],
    };
  },
  check: byText,
});
function byText(t: readonly string[], f: number) {
  const [k, j] = readLinear(t[f ? 2 : 3]!),
    [A, B, P, , D, Q] = t.map(Number);
  const a = f ? A! : B!,
    b = D!;
  const low = f ? Math.sqrt(a) - B! : A! - 1 / (Math.sqrt(a) - P!);
  const high = f ? 1 / (Number(t[3]) - Math.sqrt(b)) - Q! : Math.sqrt(b) - Q!;
  const inputs: number[] = [];
  for (let x = -300; x <= 300; x++) {
    const y = Math.sqrt(k * x + j);
    if (low < y && y < high) inputs.push(x);
  }
  need(
    inputs.length > 2 && inputs[0]! > -300 && inputs.at(-1)! < 300,
    "정수 양 끝",
  );
  const x = inputs[0]!,
    y = inputs.at(-1)!;
  return res(
    pair(x, y),
    [E(f ? `${Number(t[3])}+\\sqrt{${b}}` : `\\sqrt{${a}}+${P}`)],
    [a * 400, b * 400],
    [poly([k, j]), Math.floor(low ** 2) + 1, Math.ceil(high ** 2) - 1],
  );
}
