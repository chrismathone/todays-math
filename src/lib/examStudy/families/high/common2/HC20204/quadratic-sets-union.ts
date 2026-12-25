/**
 * HC20204 M2 — A={x | x²+ax+k=0}, B={x | x²+bx+c=0} 에서 A∪B={p, q, r}, A∩B={p} 일 때 a+b+c 서술(심화중 서술형 · 묶음 Q).
 *
 * 판단 셋: ① 이차방정식의 해의 집합은 원소가 둘 이하라, p 를 가진 A 와 B 는 q, r 가운데 하나씩을 가진다(둘 다 가지면
 * 원소가 셋, 어느 쪽에도 없으면 합집합에서 빠진다). ② 주어진 상수항 k 와 두 근의 곱으로 A 에 드는 것을 정한다.
 * ③ 두 근으로 a, 그리고 B 의 b, c 를 구한다.
 *
 * 채점 줄 넷: 원소가 하나씩 → k 로 A 를 정함 → a → b, c 와 합. 줄마다 흔한 오류와 그 오류대로 끝까지 푼 값을
 * 적는다 — 모두 정답과 다르다(`test`).
 *
 * 재검토 HC20204a(결정 2): 두 집합의 조건에 «x 는 실수»를 넣었다(허수인 근을 원소로 보지 않게).
 *
 * 재검토 HC20204a(결정 13 · 붙임 2 의 8): 공통인 원소를 A 의 방정식에 넣어 a 를 구하고 A 를 정한 뒤 남은 원소를 B 에 넣는
 * 풀이를 기준 1 · 2 의 허용 풀이로 더했다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, roster, signed, span, wrapNeg } from "./sets";

const KEY = "quadratic-sets-union";
/** [p, x, y] — A={p, x}, B={p, y}. 발문의 A∪B 는 {p, x, y} 를 작은 차례로 */
type Args = [p: number, x: number, y: number];
const coeffs = (p: number, x: number, y: number) => ({
  k: p * x,
  a: -(p + x),
  b: -(p + y),
  c: p * y,
});
const total = (...v: Args) => {
  const { a, b, c } = coeffs(...v);
  return a + b + c;
};
export function errorsM2(...v: Args) {
  const [p, x, y] = v;
  const { a, b, c } = coeffs(...v);
  return {
    // 기준 2: A 에 드는 근을 거꾸로 정함(y 를 A 에)
    swap: -(p + y) + -(p + x) + p * x,
    // 기준 3: 근과 계수의 관계에서 부호를 틀려 a=p+x
    sign: p + x + b + c,
    // 기준 4: c 를 두 근의 합으로 놓음
    sumc: a + b + (p + y),
    // 기준 1: B 가 q, r 를 모두 가진다고 보고 B={x, y} 로 둠
    both: a + -(x + y) + x * y,
  };
}
const said = (v: number) => `$a+b+c=${v}$`;
/** 원소나열(작은 차례) — $ 없이 */
const st = (xs: readonly number[]) => roster([...xs].sort((m, n) => m - n));

function check(slots: readonly string[]) {
  const [k, e1, e2, e3, pp] = slots.map(int) as number[];
  const U = [e1!, e2!, e3!];
  need(new Set(U).size === 3 && U.includes(pp!));
  // 다른 길: 합집합의 원소로 만들 수 있는 두 원소 집합 A, B 를 모두 짝지어 보고, 교집합이 {p} 이고
  // A 의 두 근의 곱이 k 인 짝만 남긴다. 계수는 전개해서 구한다.
  const pairs = [
    [U[0]!, U[1]!],
    [U[0]!, U[2]!],
    [U[1]!, U[2]!],
  ];
  const found: { a: number; b: number; c: number }[] = [];
  for (const A of pairs)
    for (const B of pairs) {
      const I = A.filter((z) => B.includes(z));
      const all = new Set([...A, ...B]);
      if (
        I.length === 1 &&
        I[0] === pp &&
        all.size === 3 &&
        A[0]! * A[1]! === k
      )
        found.push({
          a: -(A[0]! + A[1]!),
          b: -(B[0]! + B[1]!),
          c: B[0]! * B[1]!,
        });
    }
  need(found.length === 1, "A, B 가 하나로 정해지지 않습니다.");
  const { a, b, c } = found[0]!;
  return res(
    said(a + b + c),
    [pp!],
    [k!],
    [eq("a", a)],
    [eq("b", b), eq("c", c), a + b + c],
  );
}

export const quadraticSetsUnion = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "합집합과 교집합으로 두 이차방정식 정하기",
  ability: "reasoning",
  plan: "두 집합이 p 와 나머지 두 원소 가운데 하나씩을 가짐을 밝히고, 상수항으로 A 의 원소를 정한 뒤 계수를 구한다.",
  why: "이차방정식의 해가 둘 이하라는 것과 합집합 · 교집합의 조건을 함께 써서 각 집합의 원소를 가르고, 주어진 상수항으로 어느 쪽인지 정해야 한다.",
  concepts: [6, 8],
  pre: ["h1-02-09-c1"],
  bundle: "Q",
  signed: true,
  prompt:
    "두 집합 $A=\\{x\\mid x^2+ax+@=0,\\ x\\text{는 실수}\\}$, $B=\\{x\\mid x^2+bx+c=0,\\ x\\text{는 실수}\\}$에 대하여 $A\\cup B=\\{@, @, @\\}$, $A\\cap B=\\{@\\}$일 때, $a+b+c$의 값을 구하는 과정을 서술하시오. (단, $a$, $b$, $c$는 상수이다.)",
  args: [],
  more: {
    domain: "p, x, y 는 −6 ~ 6 의 0 이 아닌 서로 다른 정수",
    when: "p·y 가 k=p·x 와 다르다(상수항으로 A 가 정해진다). 줄마다의 오류를 끝까지 이어 간 값이 모두 정답과 다르다.",
    branch: "A 의 다른 원소가 더 작다 / 더 크다",
    load: "근 셋, 계수 셋",
    each: () => {
      const out: Args[] = [];
      const R = span(-6, 6).filter((z) => z !== 0);
      for (const p of R)
        for (const x of R.filter((z) => z !== p))
          for (const y of R.filter((z) => z !== p && z !== x))
            out.push([p, x, y]);
      return spread(out, KEY);
    },
    test: (...v) => {
      const right = total(...v);
      if (Object.values(errorsM2(...v)).includes(right))
        return "오류대로 풀어도 같은 값";
      const { k } = coeffs(...v);
      if (Math.abs(k) === 1) return "상수항이 ±1 이다";
      return loose(build(...v), (s) => check(s));
    },
    count: 10,
    twin: (...v) => v.join(","),
    // x 를 −x 로 바꾸면(근의 부호를 모두 바꿈) 문항의 판단이 같다.
    same: (p, x, y) => {
      const key = (q: number[]) => q.join(",");
      return [`Qunion:${[key([p, x, y]), key([-p, -x, -y])].sort()[0]}`];
    },
    // 묶음 Q 에 더하는 판단 «상수항으로 A 의 원소를 정함» — 빼면(거꾸로 정하면) 나오는 값
    drop: (...v) => said(errorsM2(...v).swap),
    audit: (...v) => {
      try {
        if (check(build(...v).slots!.map(String)).answer !== said(total(...v)))
          return "짝을 모두 본 값이 다르다";
      } catch {
        return "짝을 모두 볼 수 없다";
      }
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

function build(...v: Args): HighCase {
  const [p, x, y] = v;
  const { k, a, b, c } = coeffs(...v);
  const U = [p, x, y].sort((m, n) => m - n);
  const sum = a + b + c;
  const e = errorsM2(...v);
  const others = [x, y].sort((m, n) => m - n);
  return {
    branch: x < y ? "A 의 다른 원소가 더 작다" : "A 의 다른 원소가 더 크다",
    slots: [k, ...U, p],
    answer: said(sum),
    steps: [
      [
        `$A\\cap B=\\{${p}\\}$이므로 $${p}$는 $A$, $B$에 모두 속한다. $${others[0]}$, $${others[1]}$는 $A\\cap B$에 없으므로 어느 것도 두 집합에 함께 속하지 않고, $A\\cup B$에 있으므로 $A$, $B$ 가운데 한 집합에 속한다. 이차방정식의 해는 둘 이하이므로 $A$와 $B$는 $${others[0]}$, $${others[1]}$ 가운데 하나씩을 원소로 가진다.`,
        `$A$와 $B$가 $${p}$를 원소로 가진다고 했으나, 나머지 두 수가 하나씩 나뉘는 까닭을 밝히지 않았다.`,
        `벤다이어그램에 원소를 넣어 두 집합이 하나씩 나누어 가짐을 보여도 된다. $A$를 먼저 구한 뒤, $${x}$는 $A\\cap B$에 없어 $B$에 속하지 않고 $${y}$는 $A$에 없어 $B$에 속함을 보여도 된다.`,
        `$B$가 $${others[0]}$, $${others[1]}$를 모두 가진다고 보았다(이어 풀면 ${said(e.both)}).`,
        undefined,
        {
          evidence: `$A$, $B$가 $${others[0]}$, $${others[1]}$ 가운데 하나씩을 가짐`,
        },
      ],
      [
        `$A$의 두 원소의 곱은 상수항 $${k}$와 같다. $${p}\\times ${wrapNeg(x)}=${k}$, $${p}\\times ${wrapNeg(y)}=${p * y}$이므로 $A=${st([p, x])}$, $B=${st([p, y])}$이다.`,
        `$A$의 원소를 $${p}$, $${x}$로 정했으나 그 까닭(두 근의 곱)을 밝히지 않았다.`,
        `$x=${y}$를 $x^2+ax${signed(k)}=0$에 넣어 얻은 $a$로 다른 근을 구해 $${p}$가 근이 아님을 보여도 된다. $x=${p}$를 넣어 $a=${a}$를 구하고 $x^2${a === 0 ? "" : a === 1 ? "+x" : a === -1 ? "-x" : `${signed(a)}x`}${signed(k)}=0$을 풀어 $A$의 원소 $${p}$, $${x}$를 얻어도 된다.`,
        `$A$의 원소를 거꾸로 $${p}$, $${y}$로 정했다(이어 풀면 ${said(e.swap)}).`,
        undefined,
        { evidence: `$${p}\\times ${wrapNeg(x)}=${k}$와 $A=${st([p, x])}$` },
      ],
      [
        `$A$의 두 원소의 합이 $-a$이므로 $-a=${p}${signed(x)}=${p + x}$, 곧 $a=${a}$이다.`,
        "근과 계수의 관계를 세웠으나 계산이 틀렸다.",
        `$x=${p}$를 대입해 $a$를 구해도 된다.`,
        `두 근의 합을 $a$로 놓아 $a=${p + x}$로 구했다(이어 풀면 ${said(e.sign)}).`,
        undefined,
        { evidence: `$a=${a}$` },
      ],
      [
        `$B$의 두 원소의 합이 $-b$, 곱이 $c$이므로 $b=${b}$, $c=${c}$이다. 따라서 $a+b+c=${a}${signed(b)}${signed(c)}=${sum}$이다.`,
        "$b$, $c$를 구했으나 더하는 계산이 틀렸다.",
        `$(x${signed(-p)})(x${signed(-y)})$를 전개해 $b$, $c$를 구해도 된다.`,
        `$c$를 두 근의 합으로 놓아 $c=${p + y}$로 구했다(이어 풀면 ${said(e.sumc)}).`,
        undefined,
        { points: 1, evidence: `$b=${b}$, $c=${c}$와 $a+b+c=${sum}$` },
      ],
      `따라서 $a+b+c=${sum}$이다.`,
    ],
    answerError:
      "상수항으로 $A$의 원소를 정하지 않았거나 근과 계수의 관계의 부호를 틀렸다.",
  };
}
