/** 12-6 두 끝을 바로 이웃한 입력에 대입하여 제곱으로 비교한다. */
import { need, res, E, poly, eq } from "../../check";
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
      expr = linear(r, s);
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
      f
        ? `$31^{2}=961>960$이므로 왼쪽 끝은 $7$보다 작다. $x=16$이면 $3x+1=49$이므로 왼쪽 부등식이 성립한다. $x=15$이면 $(${root(46)}+24)^{2}=622+48${root(46)}<622+48\\times 7=958<960$이므로 성립하지 않는다.`
        : `$23^{2}=529<530$이므로 왼쪽 끝은 $3$보다 작아 $x=9$에서 왼쪽 부등식이 성립한다. $8\\times 26^{2}=5408<77^{2}$이므로 $${root(8)}<\\dfrac{77}{26}$이다. $x=8$이면 $(26-${root(8)})^{2}=684-52${root(8)}>684-52\\times\\dfrac{77}{26}=530$이므로 성립하지 않는다.`,
      "왼쪽 부등식을 만족하는 첫 정수와 그 바로 앞 정수 중 한쪽만 근거를 댔다.",
      "왼쪽 끝과 이웃한 두 제곱근의 대소를 다른 방법으로 보여도 된다." + carry,
      f
        ? "왼쪽 끝을 $7$로 두어 $x=16$을 뺐다."
        : "왼쪽 끝을 $3$으로 두어 $x=9$를 뺐다.",
      undefined,
      { evidence: "왼쪽 부등식과 이웃한 두 정수" },
    ];
    const m3: Marked = [
      (f
        ? `$32^{2}=1024>1023$이므로 오른쪽 끝은 $8$보다 작다. $x=21$이면 $3x+1=64$이므로 오른쪽 부등식이 성립하지 않는다. $x=20$이면 $3x+1=61$이고 $(${root(61)}+24)^{2}=637+48${root(61)}<637+48\\times 8=1021<1023$이므로 성립한다.`
        : `$30^{2}=900<901$이므로 오른쪽 끝은 $4$보다 커서 $x=16$에서 오른쪽 부등식이 성립한다. $x=17$이면 $(${root(17)}+26)^{2}=693+52${root(17)}>693+52\\times 4=901$이므로 성립하지 않는다.`) +
        ` $${root(expr)}$는 $x$가 커질수록 커진다.`,
      "오른쪽 부등식의 마지막 정수와 그다음 정수 중 한쪽만 확인하거나 구간 전체의 근거가 빠졌다.",
      "양 끝의 안팎에 맞는 정수를 먼저 골라 대입해도 된다." + carry,
      f
        ? "오른쪽 끝을 $8$보다 크게 잡아 $x=21$을 넣었다."
        : "오른쪽 끝을 $4$로 잡아 $x=16$을 뺐다.",
      undefined,
      { evidence: "오른쪽 부등식과 범위 전체의 확인" },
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
    [a, eq("x", x), eq("x", x - 1)],
    [poly([k, j]), b, eq("x", y), eq("x", y + 1)],
  );
}
