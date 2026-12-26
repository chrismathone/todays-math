/** 12-7 제곱근의 합과 차를 정할 때 원래의 대소 관계를 확인한다. */
import { need, res } from "../../check";
import { spec, type Marked } from "../../spec";
import { linear, readLinear, ratio } from "../HC20311/kit";
const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.";

type Args = [form: number, u: number, v: number, t: number];
const CASES: Args[] = [
  [0, 3, 7, 2],
  [1, 10, 2, 0],
  [2, 3, 9, 0],
];
const BRANCH = [
  "문자의 부호로 차를 정함",
  "차에서 합을 찾아 비를 구함",
  "역수의 합에서 곱을 복원",
] as const;
const pair = (u: number, v: number) => ({
  sum: u + v,
  diff: u - v,
  prod: u * v,
  total: u * u + v * v,
});
function solve(f: number, u: number, v: number) {
  const { sum: S, diff: D, prod: P, total: N } = pair(u, v);
  const answer = f === 1 ? u / v : D;
  const slips = [
    f === 1
      ? [
          v / u,
          (u * u) / (v * v),
          D,
          S,
          (D + Math.sqrt(N + 2 * (N - D * D))) /
            (Math.sqrt(N + 2 * (N - D * D)) - D),
        ]
      : [-D, D * D, S, Math.sqrt(Math.abs(N - 4 * P))],
    [-D, D * D, Math.abs(D), S, Math.sqrt(S * S - 2 * P)],
    [
      -D,
      D * D,
      S,
      -Math.sqrt(S * S - 2 * P),
      -Math.sqrt(S * S - (4 * S * S) / P),
    ],
  ][f]!;
  return { S, D, P, N, answer, slips };
}
function bad(...g: Args) {
  const [f, u, v, t] = g,
    { N, S, answer, slips } = solve(f, u, v);
  if (
    u <= 0 ||
    v <= 0 ||
    (f === 1 ? u <= v : u >= v) ||
    !Number.isInteger(answer)
  )
    return "두 근호의 대소";
  if (f === 0 && (t <= 0 || N % 2 || !Number.isInteger((u * u - N / 2) / t)))
    return "두 근호의 합";
  if (!S || slips.some((z) => Math.abs(z - answer) < 1e-7))
    return "부호와 제곱 실수";
  return false;
}
const print = (v: number) => `$${v}$`;
const end = "의 값을 구하는 과정을 서술하시오.";
export const radicalPair = spec<Args>({
  key: "radical-pair",
  format: "서술형",
  difficulty: "심화하",
  title: "제곱근의 합과 차의 부호로 정하는 값",
  ability: "reasoning",
  plan: "두 근호를 각각 한 문자로 놓고 제곱 전의 부호에 따라 필요한 값을 고른다.",
  why: "제곱으로 얻은 합이나 차의 크기와 원래의 대소 관계를 함께 고려한다.",
  concepts: [2, 4],
  pre: [],
  bundle: "부호와 변형",
  prompt: [
    "음수 $x$에 대하여 $\\sqrt{@}+\\sqrt{@}=@$일 때, $\\sqrt{@}-\\sqrt{@}$" +
      end,
    "두 양수 $a$, $b$가 $a+b=@$, $\\sqrt{a}-\\sqrt{b}=@$를 만족시킬 때, $\\dfrac{\\sqrt{a}}{\\sqrt{b}}$" +
      end,
    "$0<a<b$이고 $\\sqrt{a}+\\sqrt{b}=@$, $\\dfrac{1}{\\sqrt{a}}+\\dfrac{1}{\\sqrt{b}}=\\dfrac{@}{@}$일 때, $\\sqrt{a}-\\sqrt{b}$" +
      end,
  ],
  args: [],
  more: {
    domain:
      "두 제곱근의 값은 서로 다른 양의 정수이다. 차 또는 비가 하나로 결정된다.",
    when: "부호를 잘못 읽거나 제곱한 값을 그대로 쓰면 다른 결과가 된다.",
    branch: BRANCH.join(" / "),
    load: "곱의 복원 · 제곱의 전개 · 합이나 차의 부호",
    count: 3,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, u, v) => [`h2f12:pair:${Math.max(u, v) / Math.min(u, v)}`],
    drop: (...g) => print(solve(g[0], g[1], g[2]).slips[0]!),
    audit(...g): false | string {
      const r = radicalPair.make(...g),
        w = byText(r.slots.map(String), g[0]);
      return (
        (w.answer !== r.answer ||
          solve(g[0], g[1], g[2]).slips.includes(
            Number(String(w.answer).slice(1, -1)),
          )) &&
        "부호와 비의 검산"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("두 제곱근의 관계");
    const [f, u, v, t] = g,
      { S, D, P, N, answer } = solve(f, u, v),
      a = linear(t, N / 2),
      b = linear(-t, N / 2);
    const slots = f === 0 ? [a, b, S, a, b] : f === 1 ? [N, D] : [S, 4, 9];
    const m1: Marked = [
      [
        `$A^{2}+B^{2}=(${a})+(${b})=${N}$이고 $A+B=${S}$이다.`,
        `$A-B=${D}$를 제곱하면 $${D * D}=${N}-2AB$이므로 $AB=${P}$이다.`,
        `$AB>0$이고 $\\dfrac{A+B}{AB}=\\dfrac{4}{9}$이므로 $AB=${P}$이다.`,
      ][f]!,
      "두 식을 연결했으나 합이나 곱을 구하는 셈에 실수가 있다.",
      "곱을 먼저 구하거나 제곱한 식끼리 직접 더해도 된다.",
      f === 0
        ? "두 일차항을 같은 부호로 보았다."
        : f === 1
          ? "차를 제곱하면서 가운데 항에서 두 배를 빠뜨렸다."
          : "역수의 합을 합의 역수로 바꿨다.",
      undefined,
      { evidence: "두 조건의 결합" },
    ];
    const m2: Marked = [
      f === 1
        ? `$(A+B)^{2}=${N}+2\\times ${P}=${S * S}$이다. $A+B>0$이므로 $A+B=${S}$이다.`
        : f === 0
          ? `$(A-B)^{2}=2(A^{2}+B^{2})-(A+B)^{2}=2\\times ${N}-${S}^{2}=${D * D}$이다.`
          : `$(A-B)^{2}=(A+B)^{2}-4AB=${S}^{2}-4\\times ${P}=${D * D}$이다.`,
      "제곱의 관계를 옳게 썼으나 정리 중에 계산을 틀렸다.",
      "두 수를 근으로 하는 이차방정식으로 풀어도 된다." + carry,
      f === 1
        ? "양수의 합을 음수로 정했다."
        : "합의 제곱에서 곱의 두 배만 뺐다.",
      undefined,
      { evidence: "남은 합 또는 차의 제곱" },
    ];
    const m3: Marked = [
      f === 1
        ? `$A+B=${S}$와 $A-B=${D}$를 함께 풀면 $A=${u}$, $B=${v}$이다. 따라서 $\\dfrac{A}{B}=${answer}$이다.`
        : (f
            ? `$a<b$이므로 $A<B$이다.`
            : `$x<0$에서 $${a}<${b}$이므로 $A<B$이다.`) +
          ` 따라서 $A-B=${D}$이다.`,
      f === 1
        ? "한 값만 구했거나 비를 거꾸로 썼다."
        : "차의 절댓값은 맞으나 부호의 이유가 빠졌다.",
      (f === 1
        ? "합에 차를 더한 값과 합에서 차를 뺀 값의 비를 써도 된다."
        : "두 근호를 따로 구한 뒤 차를 구해도 된다.") + carry,
      f === 1
        ? `비를 거꾸로 쓰면 $${ratio(String(v), String(u))}$이다.`
        : `차를 항상 양수로 보아 $${-D}$로 썼다.`,
      undefined,
      { evidence: f === 1 ? "두 양수와 비" : "크기 순서에 따른 부호" },
    ];
    return {
      branch: BRANCH[f]!,
      form: f,
      slots,
      answer: print(answer),
      answerError: "제곱해서 얻은 값을 답으로 썼다. " + conclusion,
      steps: [
        f
          ? "$A=\\sqrt{a}$, $B=\\sqrt{b}$로 놓으면 $A>0$, $B>0$이다."
          : `$A=\\sqrt{${a}}$, $B=\\sqrt{${b}}$로 놓으면 $A$, $B$는 음이 아니다.`,
        m1,
        m2,
        m3,
        `따라서 구하는 값은 $${answer}$이다.`,
      ],
    };
  },
  check: byText,
});
function byText(s: readonly string[], f: number) {
  if (!f) {
    const [a, b] = readLinear(s[0]!),
      [c, d] = readLinear(s[1]!),
      sum = Number(s[2]);
    need(
      s[0] === s[3] && s[1] === s[4] && a > c && a === -c && b === d,
      "두 식의 순서",
    );
    const product = (sum * sum - b - d) / 2;
    const roots = [1, -1].map(
      (w) => (sum + w * Math.sqrt(sum * sum - 4 * product)) / 2,
    );
    need(roots.every((v) => v >= 0) && roots[1]! < roots[0]!, "음수 입력");
    return res(
      print(roots[1]! - roots[0]!),
      [b + d, sum],
      [(roots[1]! - roots[0]!) ** 2],
      [roots[1]! - roots[0]!],
    );
  }
  if (f === 1) {
    const [n, z] = s.map(Number);
    const u = (z + Math.sqrt(2 * n - z * z)) / 2,
      v = u - z;
    need(v > 0 && u > 0, "양수 확인");
    return res(print(u / v), [u * v], [(u + v) ** 2], [u, v]);
  }
  const [tot, p, q] = s.map(Number),
    D = tot * tot - (4 * tot * q) / p;
  need(D > 0 && p > 0 && q > 0, "서로 다른 양의 두 수");
  return res(print(-Math.sqrt(D)), [(tot * q) / p], [D], [-Math.sqrt(D)]);
}
