/** 14-4 이차함수의 두 영점을 무리함수의 출력과 대조한다. */
import { need, res, E } from "../../check";
import { spec } from "../../spec";
import { ft } from "../HC20105/kit";
import { minusText, linear, plusText, readLinear } from "../HC20311/kit";

type Args = [
  form: number,
  p: number,
  q: number,
  a: number,
  u: number,
  v: number,
];
const CASES: Args[] = [
  [0, -25 / 4, 5, 4, -1, 7],
  [1, -2, -4, 5, -4, 1],
];
const BRANCH = [
  "제곱 전 부호에서 한 값 제외",
  "근호 값이 0인 경우 포함",
] as const;
const list = (xs: number[]) =>
  [...new Set(xs)]
    .sort((a, b) => a - b)
    .map((x) => `$${ft(x)}$`)
    .join(", ");
function solve(
  f: number,
  p: number,
  q: number,
  a: number,
  u: number,
  v: number,
) {
  const target = [u, v],
    roots = target.map((t) => p + (q - t) ** 2 / a),
    ok = roots.filter((_, i) => (f ? target[i]! >= q : target[i]! <= q));
  const slips = [
    target,
    roots.filter((_, i) => (f ? target[i]! < q : target[i]! > q)),
    target.map((t) => p + (q + t) ** 2 / a),
    [p + (q - u) ** 2],
    f ? roots.slice(1) : roots,
  ];
  if (f) slips.push(roots.slice(0, 1));
  return { roots, ok, slips };
}
function bad(...g: Args) {
  const [f, p, q, a, u, v] = g,
    { ok, roots, slips } = solve(...g);
  if (
    !p ||
    !q ||
    a < 2 ||
    u >= v ||
    u * v === 0 ||
    u + v === 0 ||
    (f ? u !== q : !(u < q && q < v))
  )
    return "이차식의 근과 치역";
  if (
    !Number.isInteger(a * p) ||
    !roots.every((x) => Number.isInteger(a * x)) ||
    ok.length !== 1 + f ||
    slips.some((k) => list(k) === list(ok))
  )
    return "치역의 경계";
  if (ok.every((x) => a * (x - u) * (x - v) - a * p === q * q))
    return "합성 순서";
  return false;
}
const prompt =
  "두 함수 $f(x)=@$, $g(x)=@$에 대하여 $(g\\circ f)(x)=g(f(x))$라 하자. $(g\\circ f)(x)=0$을 만족하는 실수 $x$를 모두 구하시오.";
export const preimageChain = spec<Args>({
  key: "preimage-chain",
  format: "단답형",
  difficulty: "응용",
  title: "합성한 함숫값에서 가능한 입력 찾기",
  ability: "reasoning",
  plan: "바깥 이차식의 두 근을 안쪽 식의 치역과 비교한 후 원래의 입력을 구한다.",
  why: "합성의 순서를 따라 두 후보를 얻고 근호의 값이 0인 경우도 확인해야 한다.",
  concepts: [2],
  pre: [],
  bundle: "합성",
  prompt: [prompt, prompt.replace("두 함수", "함수")],
  args: [],
  more: {
    domain:
      "바깥 이차식의 두 근은 서로 다른 정수이고 안쪽의 제곱근은 일차식에 씌운다.",
    when: "바깥쪽의 근을 그대로 쓰거나 부호로 버릴 값을 고르지 않거나 경계에서 0을 배제하면 답이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "입력과 출력 · 제곱 전 부호 · 원래 입력",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, _p, q, a, u, v) => [
      `h2f14:back:${Math.abs((q - u) / (q - v))}:${(u - v) ** 2 / a}`,
    ],
    drop: (...g) => list(solve(...g).slips[0]!),
    audit(...g): false | string {
      const r = preimageChain.make(...g),
        v = independent(r.slots.map(String), g[0]);
      return (
        (r.answer !== v.answer ||
          solve(...g).slips.some((t) => list(t) === v.answer)) &&
        "원래 합성값 확인"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("역상");
    const [f, p, q, a, u, v] = g,
      { ok, roots } = solve(...g);
    const z = linear(a, -a * p),
      rad = `\\sqrt{${z}}`;
    const func = f ? plusText(rad, q) : `${q}-${rad}`;
    const quadratic = (w: string) =>
      `${w}^{2}${u + v < 0 ? "+" : ""}${linear(-u - v, u * v, w)}`;
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: [func, quadratic("x")],
      answer: list(ok),
      steps: [
        `$t=f(x)$로 놓으면 $g(t)=${quadratic("t")}=(${minusText("t", u)})(${minusText("t", v)})$이다. 따라서 $t=${u}$ 또는 $t=${v}$이다.`,
        f
          ? `$${rad}$는 $0$ 이상이므로 $t\\ge ${q}$이다. 두 값 모두 가능하다.`
          : `$${rad}\\ge 0$이므로 $t\\le ${q}$이다. $t=${v}$는 이 범위를 벗어난다.`,
        `$f(x)=${u}$에서 $${rad}=${Math.abs(q - u)}$이므로 $${z}=${(q - u) ** 2}$에서 $x=${ft(roots[0]!)}$이다.`,
        ...(f
          ? [
              `$f(x)=${v}$에서 $${rad}=${v - q}$이므로 $${z}=${(v - q) ** 2}$에서 $x=${ft(roots[1]!)}$이다.`,
            ]
          : []),
        `따라서 구하는 값은 ${list(ok)}이다.`,
      ],
    };
  },
  check: independent,
});
function independent(s: readonly string[], f: number) {
  const [, c, expr, b] = s[0]!.match(
    /^(?:(\d+)-)?\\sqrt\{([^}]+)\}([+-]\d+)?$/,
  )!;
  const [a, d] = readLinear(expr!),
    [m, n] = readLinear(s[1]!.replace(/^x\^\{2\}\+?/, ""));
  const q = Number(c ?? b);
  need(a > 0 && !!q && Boolean(c) !== Boolean(f), "제곱근의 방향");
  const found: number[] = [],
    values: number[] = [];
  // 이차식의 정수근은 상수항의 약수다. 가능한 근호의 값을 차례로 원식에 대입한다.
  for (let t = 0; t <= Math.abs(n) + Math.abs(q); t++) {
    const x = (t * t - d) / a;
    const y = q + (f ? 1 : -1) * Math.sqrt(a * x + d);
    if (y * y + m * y + n === 0) {
      found.push(x);
      values.push(y);
    }
  }
  need(found.length === 1 + f, "두 후보의 원상");
  return res(list(found), [...found.map((x) => E(ft(x))), ...values, q]);
}
