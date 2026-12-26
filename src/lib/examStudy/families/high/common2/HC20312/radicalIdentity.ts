/** 12-8 두 절댓값을 동시에 풀어 주어진 구간에서 등호가 항상 성립하는지 따진다. */
import { need, res, E } from "../../check";
import { spec, type Marked } from "../../spec";

const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.";

type Args = [form: number, l: number, h: number, d: number, c: number];
const CASES: Args[] = [
  [0, -2, 4, 9, 0],
  [1, 0, 3, 5, 10],
];
const BRANCH = [
  "두 식의 부호가 바뀌는 두 값 사이",
  "두 일차식이 모두 음이 아닌 구간",
] as const;
const print = (a: number, b: number) => `$${a}\\le m\\le ${b}$`;
function solve(f: number, l: number, h: number, d: number, c: number) {
  const a = f ? (h + d) / 2 : h - d,
    b = f ? c - h : l,
    answer = print(a, b);
  const slips = [
    print(a + 1, b - 1),
    print(a, b - 1),
    print(a + 1, b),
    print(b, a),
    print(-b, -a),
    f ? print(h - c, b) : print(l - d, h),
  ];
  return { a, b, answer, slips };
}
function bad(...g: Args) {
  const [f, l, h, d, c] = g,
    { a, b, answer, slips } = solve(...g);
  if (
    (f ? !(c > d && h > 0) : !(l < h && d > 0)) ||
    !Number.isInteger(a) ||
    a >= b
  )
    return "양 끝";
  if (slips.includes(answer) || (a === l && b === h)) return "한 점 또는 등호";
  return false;
}
const BR = "인 모든 실수 $x$에 대하여 ";
const ask =
  "가 성립하도록 하는 실수 $m$의 값의 범위를 구하는 과정을 서술하시오.";
const root = (s: string) => `\\sqrt{(${s})^{2}}`;
export const radicalIdentity = spec<Args>({
  key: "radical-identity",
  format: "서술형",
  difficulty: "심화하",
  title: "두 제곱근의 합이 구간 전체에서 주어진 식과 같을 조건",
  ability: "reasoning",
  plan: "두 근호를 절댓값으로 바꾸고 두 식의 부호로 등호가 성립할 범위를 설명한다.",
  why: "두 절댓값을 동시에 풀 수 있는 구간을 구하고 주어진 구간 전체를 포함할 조건과 경계를 판단한다.",
  concepts: [2, 4],
  pre: [],
  bundle: "실수 조건",
  prompt: [
    "$@\\le x\\le @$" +
      BR +
      "$" +
      root("x-m") +
      "+" +
      root("x-m-@") +
      "=@$" +
      ask,
    "$x\\le @$" +
      BR +
      "$" +
      root("2m-@-x") +
      "+" +
      root("@-m-x") +
      "=m+@-2x$" +
      ask,
  ],
  args: [],
  more: {
    domain:
      "한 구간은 유한하고 다른 구간은 왼쪽으로 끝없이 이어진다. 근호 안의 두 제곱식은 일차식의 제곱이다.",
    when: "근호를 벗길 때 절댓값을 쓰지 않고 더하거나 한 점에서만 확인하면 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "절댓값 두 개 · 등호 · 모든 입력",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, l, h, d, c) => [`h2f12:abs:${f}:${d}:${f ? c : h - l}`],
    drop: (...g) => solve(...g).slips[0]!,
    audit(...g): false | string {
      const r = radicalIdentity.make(...g),
        v = independent(r.slots.map(String), g[0]);
      return (
        (v.answer !== r.answer ||
          solve(...g).slips.includes(String(v.answer))) &&
        "두 부호를 대입한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("절댓값의 경계");
    const [f, l, h, d, c] = g,
      { a, b, answer } = solve(...g);
    const u = f ? `2m-${d}-x` : "x-m",
      v = f ? `${c}-m-x` : `x-m-${d}`;
    const m1: Marked = [
      f
        ? `주어진 등식은 $|${u}|+|${v}|=m+${c - d}-2x$이다. 절댓값 안의 두 식을 더하면 우변이다.`
        : `등식은 $|${u}|+|${v}|=${d}$이다. $|${v}|=|m+${d}-x|$이고 $(x-m)+(m+${d}-x)=${d}$이다.`,
      "두 근호 중 하나만 절댓값으로 쓰거나 두 식을 더하는 데 오류가 있다.",
      "두 일차식의 부호에 따라 구간을 나누어도 된다.",
      "제곱과 근호를 바로 지워 부호 조건을 놓쳤다.",
      undefined,
      { evidence: "절댓값과 두 식의 합" },
    ];
    const m2: Marked = [
      `$|A|\\ge A$에서 등호는 $A\\ge 0$일 때만 성립한다. 두 항 중 하나라도 음수이면 절댓값을 더한 쪽이 더 크므로 두 식이 모두 음이 아닌 것이 필요충분하다. ${f ? `즉 $x\\le 2m-${d}$이고 $x\\le ${c}-m$이다.` : `즉 $m\\le x\\le m+${d}$이다.`}`,
      "두 부호 중 하나만 확인하거나 등호가 되는 이유를 빠뜨렸다.",
      "절댓값을 구간별로 풀어 등식이 깨지는 곳을 찾아도 된다." + carry,
      "두 항의 부호가 달라도 서로 상쇄된다고 보았다.",
      undefined,
      { evidence: "등호가 성립하는 위치와 양방향 근거" },
    ];
    const m3: Marked = [
      f
        ? `모든 $x\\le ${h}$에서 성립하려면 $${h}\\le 2m-${d}$, $${h}\\le ${c}-m$이어야 한다. 이때 $x$가 작아지면 $${u}$와 $${v}$가 모두 커지므로 더 작은 $x$에서도 성립한다.`
        : `$${l}\\le x\\le ${h}$를 만족하는 모든 $x$가 이 범위에 속할 조건은 $m\\le ${l}$이고 $m+${d}\\ge ${h}$인 것이다.`,
      "경계 하나만 확인하거나 경계에서 등호를 뺐다.",
      "한 단계에서 부호와 구간의 포함을 함께 보였어도 만점이다." + carry,
      f
        ? "가장 큰 입력 대신 임의의 작은 입력 한 개만 확인했다."
        : "어떤 한 점에서 등호가 성립하기만 하면 된다고 보았다.",
      undefined,
      { evidence: "구간 전체를 포함하는 두 조건" },
    ];
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: f ? [h, d, c, c - d] : [l, h, d, d],
      answer,
      answerError: "양 끝의 포함 여부를 거꾸로 썼다. " + conclusion,
      steps: [
        "$\\sqrt{z^{2}}=|z|$를 이용한다.",
        m1,
        m2,
        m3,
        `두 조건을 함께 풀면 $${a}\\le m\\le ${b}$이다.`,
      ],
    };
  },
  check: independent,
});
function independent(s: readonly string[], f: number) {
  const [a, b, c, d] = s.map(Number);
  const ok: number[] = [];
  need(f ? c! - b! === d : c === d, "두 상수 조건");
  for (let i = -160; i <= 160; i++) {
    const m = i / 4;
    const inputs = f ? [a!, a! - 1, a! - 40] : [a!, (a! + b!) / 2, b!];
    if (
      inputs.every((x) => {
        const u = f ? 2 * m - b! - x : x - m,
          v = f ? c! - m - x : x - m - c!;
        return Math.sqrt(u * u) + Math.sqrt(v * v) === (f ? m + d! - 2 * x : d);
      })
    )
      ok.push(m);
  }
  need(ok.length > 2 && ok[0]! > -40 && ok.at(-1)! < 40, "두 경계");
  return res(
    print(ok[0]!, ok.at(-1)!),
    [f ? E(`m+${d}-2x`) : d!],
    [0],
    f ? [a!] : [a!, b!],
  );
}
