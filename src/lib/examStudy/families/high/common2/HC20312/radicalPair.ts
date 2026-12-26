/** 12-7 제곱근의 합과 차를 정할 때 원래의 대소 관계를 확인한다. */
import { need, res, E } from "../../check";
import { spec, type Marked } from "../../spec";
import { linear, readLinear } from "../HC20311/kit";
const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.";

type Args = [form: number, n: number, m: number];
const CASES: Args[] = [
  [0, 31, 10],
  [1, 96, 8],
  [2, 12, 28],
];
const BRANCH = [
  "문자의 부호로 차를 정함",
  "차에서 합을 찾아 비를 구함",
  "역수의 합에서 곱을 복원",
] as const;
function radical(x: number) {
  need(Number.isSafeInteger(x) && x > 0, "제곱근의 양의 정수 조건");
  for (let r = Math.floor(Math.sqrt(x)); r > 0; r--) {
    if (x % (r * r) !== 0) continue;
    const t = x / r / r;
    return (r === 1 ? "" : String(r)) + (t === 1 ? "" : `\\sqrt{${t}}`);
  }
  throw Error("양의 제곱");
}
function solve(f: number, n: number, m: number) {
  const prod = f === 0 ? (m * m - 2 * n) / 2 : f === 1 ? (n - m * m) / 2 : m;
  const diff = f === 0 ? 4 * n - m * m : f === 1 ? m * m : n * n - 4 * m;
  const sum = f === 0 ? m * m : f === 1 ? 2 * n - m * m : n * n;
  const answer =
    f === 1
      ? `${n / (2 * prod)}+${radical((sum * m * m) / (4 * prod * prod))}`
      : `-${radical(diff)}`;
  const slips =
    f === 1
      ? [
          `${n / (2 * prod)}-${radical((sum * m * m) / (4 * prod * prod))}`,
          String(n - 2 * prod),
          String(prod),
        ]
      : [
          radical(diff),
          String(diff),
          radical(sum),
          "-" + radical(sum - 2 * prod),
        ];
  return { prod, diff, sum, answer, slips };
}
function bad(...g: Args) {
  const [f, n, m] = g;
  if (n < 2 || m < 1 || (f === 1 && n <= m * m) || (f === 2 && n * n <= 4 * m))
    return "두 수의 크기";
  if (!f && (4 * n <= m * m || 2 * n >= m * m || (m * m - 2 * n) % 2))
    return "합의 조건";
  const { prod, diff, sum, answer, slips } = solve(...g);
  if (diff <= 0 || sum <= diff || prod <= 0 || slips.includes(answer))
    return "양수의 합과 차";
  if (f === 1 && (n % (2 * prod) || (sum * m * m) % (4 * prod * prod)))
    return "비의 두 항";
  if (f === 2 && n * 7 !== 3 * m) return "역수의 합";
  return false;
}
const print = (t: string) => `$${t}$`;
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
      "두 제곱근은 서로 다른 양수이며 둘 다 정수일 수 없다. 차 또는 비가 하나로 정해진다.",
    when: "부호를 잘못 읽거나 제곱한 값을 그대로 쓰면 다른 결과가 된다.",
    branch: BRANCH.join(" / "),
    load: "곱의 복원 · 제곱의 전개 · 합이나 차의 부호",
    count: 3,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),

    same: (...g) => [`h2f12:ratio:${solve(...g).sum / solve(...g).prod}`],
    drop: (...g) => print(solve(...g).slips[0]!),
    audit(...g): false | string {
      const r = radicalPair.make(...g),
        v = byText(r.slots.map(String), g[0]);
      return (
        (v.answer !== r.answer ||
          solve(...g).slips.some((z) => print(z) === v.answer)) &&
        "합과 차의 부호를 검산한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("제곱근의 관계");
    const [f, n, m] = g,
      { sum, diff, answer, prod } = solve(...g),
      a = linear(2, n),
      b = linear(-2, n);
    const slots = !f ? [a, b, m, a, b] : f === 1 ? [n, m] : [n, 3, 7];
    const m1: Marked = [
      [
        `$A^{2}+B^{2}=(${a})+(${b})=${2 * n}$이고 $A+B=${m}$이다.`,
        `$A-B=${m}$을 제곱하면 $${diff}=${n}-2AB$이므로 $AB=${prod}$이다.`,
        `$AB>0$이고 $\\dfrac{A+B}{AB}=\\dfrac{3}{7}$이므로 $AB=${n}\\times\\dfrac{7}{3}=${prod}$이다.`,
      ][f]!,
      "두 식을 연결했으나 정리하는 계산에 실수가 있다.",
      f === 1
        ? "곱을 따로 구하지 않고 $A=B+8$을 대입해도 된다."
        : "곱을 먼저 구하거나 두 식을 직접 제곱해도 된다.",
      [
        "두 일차항의 부호를 모두 양으로 보아 $A^{2}+B^{2}=4x+62$로 놓았다.",
        "가운데 항에서 두 배를 빠뜨려 $AB=32$로 썼다.",
        "역수의 합을 $\\dfrac{1}{12}$로 보아 $\\dfrac{3}{7}$과 맞지 않게 되었다.",
      ][f]!,
      undefined,
      { evidence: "두 조건의 결합" },
    ];
    const m2: Marked = [
      [
        `$(A-B)^{2}=2(A^{2}+B^{2})-(A+B)^{2}=2\\times ${2 * n}-${m}^{2}=${diff}$이다.`,
        `$(A+B)^{2}=${n}+2\\times ${prod}=${sum}$이다. $A+B>0$이므로 $A+B=${radical(sum)}$이다.`,
        `$(A-B)^{2}=(A+B)^{2}-4AB=${n}^{2}-4\\times ${prod}=${diff}$이다.`,
      ][f]!,
      "제곱의 관계나 방정식은 맞지만 정리하는 데 실수가 있다.",
      (f === 1
        ? "$A=B+8$을 넣어 $B^{2}+8B-16=0$을 세우고 양수인 근을 골라도 만점이다."
        : "두 수를 근으로 하는 이차방정식을 풀어도 된다.") + carry,
      [
        "합의 제곱에서 곱의 두 배만 빼서 차의 제곱을 $62$로 썼다.",
        "합이 양수라는 조건을 빠뜨려 $-8\\sqrt{2}$를 택했다.",
        "두 배만 빼서 차의 제곱을 $88$로 썼다.",
      ][f]!,
      undefined,
      { evidence: f === 1 ? "양수인 합 또는 이차방정식의 양근" : "차의 제곱" },
    ];
    const root2 = "\\sqrt{2}";
    const m3: Marked = [
      f === 1
        ? `합과 차에서 $A=4${root2}+4$, $B=4${root2}-4$이다. $\\dfrac{A}{B}=\\dfrac{${root2}+1}{${root2}-1}=(${root2}+1)^{2}=${answer}$이다.`
        : (f
            ? "$a<b$이므로 $A<B$이다."
            : `$x<0$에서 $${a}<${b}$이므로 $A<B$이다.`) +
          ` 따라서 $A-B=-\\sqrt{${diff}}=${answer}$이다.`,
      f === 1
        ? "두 값 중 하나만 찾거나 비를 거꾸로 썼다."
        : "차의 절댓값만 구하거나 부호를 택한 근거가 빠졌다.",
      (f === 1
        ? "각 값을 따로 구하지 않고 합과 차로 비를 구해도 된다."
        : "두 근호의 값을 따로 구해서 비교해도 된다.") + carry,
      f === 1
        ? "비를 거꾸로 쓰면 $3-2\\sqrt{2}$이다."
        : `차를 양수로 보아 $${radical(diff)}$로 썼다.`,
      undefined,
      { evidence: f === 1 ? "두 양수의 비와 유리화" : "크기 순서와 부호" },
    ];
    return {
      branch: BRANCH[f]!,
      form: f,
      slots,
      answer: print(answer),
      answerError:
        (f === 1
          ? "기준 $3$에서 비를 뒤집은 오류를 감점하고 그 값을 결론에 옮겼으면 결론은 만점이다. "
          : "제곱한 값을 답으로 썼다. ") + conclusion,
      steps: [
        f
          ? "$A=\\sqrt{a}$, $B=\\sqrt{b}$로 놓으면 $A>0$, $B>0$이다."
          : `$A=\\sqrt{${a}}$, $B=\\sqrt{${b}}$로 놓으면 $A$와 $B$는 음이 아니다.`,
        [
          `두 수의 합 $${m}$에서 차의 크기를 알아낸다.`,
          `$A^{2}+B^{2}=${n}$이다. 먼저 $AB$를 구한다.`,
          `$A+B=${n}$이므로 역수의 합에서 곱을 구한다.`,
        ][f]!,
        m1,
        m2,
        m3,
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
      s[0] === s[3] && s[1] === s[4] && a > 0 && a === -c && b === d,
      "두 식의 순서",
    );
    const prod = (sum * sum - b - d) / 2,
      sq = sum * sum - 4 * prod;
    need(sq > 0 && prod > 0, "작은 쪽");
    return res(
      print(`-${radical(sq)}`),
      [b + d, sum],
      [sq],
      [E(`-\\sqrt{${sq}}`)],
    );
  }
  if (f === 1) {
    const [n, d] = s.map(Number),
      p = (n! - d! * d!) / 2,
      S2 = n! + 2 * p;
    need(p > 0 && S2 > 0, "두 양수");
    const z = `\\dfrac{(\\sqrt{${S2}}+${d})^{2}}{${4 * p}}`;
    return res(
      print(`${n! / (2 * p)}+${radical((d! * d! * S2) / (4 * p * p))}`),
      [p],
      [S2],
      [E(z)],
    );
  }
  const [sum, p, q] = s.map(Number),
    z = (sum! * q!) / p!,
    sq = sum! * sum! - 4 * z;
  need(z > 0 && sq > 0 && sum! > 0, "양의 서로 다른 두 수");
  return res(print(`-${radical(sq)}`), [z], [sq], [E(`-\\sqrt{${sq}}`)]);
}
