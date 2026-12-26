/**
 * HC20204 T6 — A={x | x²+ax+b=0}, B={x | x²+cx+d=0} 에서 A∪B={p, q}, A∩B≠∅ 일 때 a+b+c+d 의 값이 될 수 있는 모든
 * 값의 합 서술(심화상 서술형 · 묶음 Q중근).
 *
 * 판단 셋이 얽힌다: ① A, B 는 A∪B 의 부분집합이고 이차방정식의 해의 집합이므로 {p}(중근) · {q}(중근) · {p, q} 가운데
 * 하나다 — 해가 하나인 집합을 흔히 빠뜨린다. ② A∪B={p, q} 와 A∩B≠∅ 을 함께 읽어 짝 다섯을 남긴다 — 공통근이 하나인
 * 경우와 두 식이 같은 경우(A=B)가 있고, 같은 식인 경우를 흔히 빠뜨린다. ③ 근과 계수의 관계로 계수를 구하고, 순서만
 * 다른 두 짝의 같은 값은 한 번만 더한다.
 *
 * 설계 6절의 «근 바꿈»은 «두 근의 합 · 곱을 계수에 옮길 때 부호를 바꿈»으로 읽었다 — 합과 곱을 서로 바꾸어 놓는
 * 잘못은 a+b 를 바꾸지 않아 답을 가르지 못한다.
 * 채점 줄 넷: 짝 다섯 → 집합마다 계수의 합 → 경우마다의 값 → 서로 다른 값의 합. 줄마다 흔한 오류와 그 오류대로 끝까지
 * 푼 값을 적는다 — 모두 정답과 다르다(`test`).
 *
 * 재검토 HC20204a(결정 2): 두 집합의 조건에 «x 는 실수»를 넣었다(허수인 근을 원소로 보지 않게).
 *
 * 재검토 HC20204a(붙임 2 의 10): «두 식이 같은 경우를 빠뜨림»은 짝 다섯을 고르는 기준 1 의 실수라 기준 1 로 옮기고, 기준 3 에는
 * 값을 구하는 단계의 실수(두 식이 같을 때 2 배 하지 않음)를 둔다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import {
  loose,
  roster,
  signed,
  span,
  sum,
  sumTex,
  uniq,
  wrapNeg,
} from "./sets";

const KEY = "ops-two-quadratics";
/** [p, q] — p<q, A∪B={p, q} */
type Args = [p: number, q: number];

/** 해의 집합이 {r, s} 인 이차방정식 x²+ax+b=0 의 a+b (근과 계수의 관계) */
const coef = (r: number, s: number, sign = -1) => sign * (r + s) + r * s;
function values(p: number, q: number, sign = -1) {
  const two = coef(p, q, sign);
  const P = coef(p, p, sign);
  const Q = coef(q, q, sign);
  return { two, P, Q, same: 2 * two, withP: P + two, withQ: Q + two };
}
const answerOf = (p: number, q: number) => {
  const v = values(p, q);
  return sum(uniq([v.same, v.withP, v.withQ]));
};
export function errorsT6(p: number, q: number) {
  const v = values(p, q);
  const w = values(p, q, 1);
  return {
    // 기준 1: 해가 하나인 집합(중근)을 생각하지 않아 A=B={p, q} 만 남김
    single: v.same,
    // 기준 2: 두 근의 합을 x 의 계수로 놓아 부호를 바꿈
    sign: sum(uniq([w.same, w.withP, w.withQ])),
    // 기준 1: 같은 식인 경우(A=B)를 빠뜨림 — 짝을 고르는 실수(재검토 HC20204a 붙임 2 의 10)
    same: sum(uniq([v.withP, v.withQ])),
    // 기준 3: 두 식이 같을 때 한 식의 계수의 합만 써서 2 배 하지 않음
    noDouble: sum(uniq([v.two, v.withP, v.withQ])),
    // 기준 4: 순서만 다른 두 짝의 같은 값을 두 번 더함
    twice: v.same + 2 * v.withP + 2 * v.withQ,
  };
}
const said = (v: number) => `$${v}$`;
/** x²+bx+c — 0 인 항은 쓰지 않고 1 · −1 인 계수는 x 만 */
const quad = (b: number, c: number) =>
  `x^2${b === 0 ? "" : b === 1 ? "+x" : b === -1 ? "-x" : `${signed(b)}x`}${c === 0 ? "" : signed(c)}`;
/** 두 값의 합 — 0 인 값은 더하지 않는다 */
const plus = (x: number, y: number) =>
  x === 0 || y === 0 ? `${x + y}` : `${sumTex([x, y])}=${x + y}`;

function check(slots: readonly string[]) {
  const [p, q] = slots.map(int) as [number, number];
  need(p !== q);
  // 다른 길: A∪B 의 부분집합 가운데 이차방정식의 해의 집합이 될 수 있는 것(중근이면 원소 하나)을 모두 짝지어,
  // 합집합 · 교집합의 조건을 집합으로 따진다. a+b 는 f(1)=1+a+b=(1−r)(1−s) 로 구한다.
  const sets: number[][] = [[p], [q], [p, q]];
  const f1 = (xs: number[]) => (1 - xs[0]!) * (1 - (xs[1] ?? xs[0]!)) - 1;
  const got = new Set<number>();
  let pairs = 0;
  for (const A of sets)
    for (const B of sets) {
      const all = new Set([...A, ...B]);
      const meet = A.filter((x) => B.includes(x));
      if (all.size === 2 && meet.length > 0) {
        pairs++;
        got.add(f1(A) + f1(B));
      }
    }
  need(pairs === 5 && got.size === 3, "짝이나 값의 수가 다릅니다.");
  const v = values(p, q);
  const total = sum([...got]);
  return res(
    said(total),
    [pairs],
    [v.two, v.P, v.Q],
    [v.same, v.withP, v.withQ],
    [total],
  );
}

export const opsTwoQuadratics = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "합집합과 교집합으로 정하는 두 이차방정식의 경우",
  ability: "reasoning",
  plan: "A, B 가 될 수 있는 해의 집합을 중근까지 들어 합집합 · 교집합의 조건으로 짝을 모두 고르고, 근과 계수의 관계로 계수를 구한다.",
  why: "해가 하나인 집합(중근)과 두 식이 같은 경우를 함께 따져야 짝이 빠지지 않고, 순서만 다른 짝의 같은 값을 한 번만 세어야 한다.",
  concepts: [1, 2, 8],
  pre: ["h1-02-09-c1"],
  // 설계 6절: 묶음 Q 가 넷으로 차 있다 — 이 유형은 «해가 하나인 집합과 같은 식»이 더해져 따로 센다.
  bundle: "Q중근",
  signed: true,
  prompt:
    "두 집합 $A=\\{x\\mid x^2+ax+b=0,\\ x\\text{는 실수}\\}$, $B=\\{x\\mid x^2+cx+d=0,\\ x\\text{는 실수}\\}$에 대하여 $A\\cup B=\\{@, @\\}$, $A\\cap B\\ne\\varnothing$일 때, $a+b+c+d$의 값이 될 수 있는 모든 값의 합을 구하는 과정을 서술하시오. (단, $a$, $b$, $c$, $d$는 실수이다.)",
  args: [],
  more: {
    domain: "p < q 는 −6 ~ 8 의 0 이 아닌 정수",
    when: "경우마다의 값 셋이 서로 다르고, 줄마다의 오류를 끝까지 이어 간 값이 모두 정답과 다르다.",
    branch: "두 원소의 부호가 같다 / 다르다",
    load: "짝 다섯, 값 셋",
    each: () => {
      const out: Args[] = [];
      const R = span(-6, 8).filter((z) => z !== 0);
      for (const p of R)
        for (const q of R.filter((z) => z > p)) out.push([p, q]);
      return spread(out, KEY);
    },
    test: (p, q) => {
      const v = values(p, q);
      if (new Set([v.same, v.withP, v.withQ]).size < 3)
        return "경우마다의 값이 겹친다";
      const right = answerOf(p, q);
      for (const [name, x] of Object.entries(errorsT6(p, q)))
        if (x === right) return `오류 «${name}»대로 풀어도 같은 값`;
      if (new Set(Object.values(errorsT6(p, q))).size < 4)
        return "오류끼리 값이 같다";
      if ([v.same, v.withP, v.withQ, right].some((x) => Math.abs(x) > 80))
        return "값이 크다";
      return loose(build(p, q), (s) => check(s));
    },
    count: 10,
    twin: (p, q) => canon(p, q),
    // 두 원소의 부호를 모두 바꾸면 판단이 같다.
    same: (p, q) => [`Qsame:${canon(p, q)}`],
    // 이 유형이 더하는 판단 «같은 식인 경우» — 빼면 공통근이 하나인 경우의 값만
    drop: (p, q) => said(errorsT6(p, q).same),
    audit: (p, q) => {
      try {
        if (
          check(build(p, q).slots!.map(String)).answer !== said(answerOf(p, q))
        )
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

function canon(p: number, q: number): string {
  const a = `${p},${q}`;
  const b = `${-q},${-p}`;
  return a < b ? a : b;
}

function build(p: number, q: number): HighCase {
  const v = values(p, q);
  const e = errorsT6(p, q);
  const answer = answerOf(p, q);
  const pq = roster([p, q]);
  const sp = roster([p]);
  const sq = roster([q]);
  const s2 = -(p + q);
  return {
    branch: p * q > 0 ? "두 원소의 부호가 같다" : "두 원소의 부호가 다르다",
    slots: [p, q],
    answer: said(answer),
    // 긴 까닭은 채점 줄 밖에 둔다 — 채점표가 채점 줄을 한 번 더 싣는다(풀이 높이 228.6mm, 조정자 지시).
    steps: [
      `이차방정식의 해는 둘 이하이고 $A$, $B$의 원소는 모두 $A\\cup B$의 원소이므로, $A$, $B$는 각각 $${sp}$, $${sq}$, $${pq}$ 가운데 하나이다(원소가 하나이면 중근이다). 이 가운데 한 집합이 $${sp}$, 다른 집합이 $${sq}$이면 $A\\cap B=\\varnothing$이고, 두 집합이 모두 $${sp}$이거나 모두 $${sq}$이면 $A\\cup B\\ne ${pq}$이다.`,
      [
        `따라서 $(A, B)$는 $A=B=${pq}$인 것 하나와, 한 집합이 $${sp}$ 또는 $${sq}$이고 다른 집합이 $${pq}$인 것 넷으로 모두 $5$가지이다.`,
        "중근인 경우를 들었으나 짝을 모두 고르지 못했거나, $A\\cap B\\ne\\varnothing$으로 빼는 짝의 까닭을 밝히지 않았다.",
        "벤다이어그램에 두 원소를 넣어 $A$, $B$가 가질 수 있는 원소를 나누어 보여도 된다.",
        `해가 하나인 집합(중근)을 생각하지 않아 $A=B=${pq}$만 남겼거나(이어 풀면 ${said(e.single)}), 두 식이 같은 경우($A=B$)를 빠뜨렸다(이어 풀면 ${said(e.same)}).`,
        undefined,
        { evidence: "중근인 경우를 포함한 $(A, B)$의 짝 $5$가지" },
      ],
      `근과 계수의 관계에서 해의 집합이 $${pq}$, $${sp}$, $${sq}$인 이차방정식은 차례로 $${quad(s2, p * q)}=0$, $${quad(-2 * p, p * p)}=0$, $${quad(-2 * q, q * q)}=0$이다.`,
      [
        `따라서 $x$의 계수와 상수항의 합은 해의 집합이 $${pq}$이면 $${v.two}$, $${sp}$이면 $${v.P}$, $${sq}$이면 $${v.Q}$이다.`,
        "세 방정식을 세웠으나 계수의 합을 구하는 계산이 틀렸다.",
        `$(x${signed(-p)})(x${signed(-q)})$, $(x${signed(-p)})^2$, $(x${signed(-q)})^2$을 전개해 계수를 구해도 된다.`,
        `두 근의 합을 $x$의 계수로 놓아 부호를 바꾸었다(이어 풀면 ${said(e.sign)}).`,
        undefined,
        { evidence: `계수의 합 $${v.two}$, $${v.P}$, $${v.Q}$` },
      ],
      [
        `$a+b+c+d$의 값은 두 식이 같으면 $${wrapNeg(v.two)}\\times 2=${v.same}$, $${p}$가 중근인 두 짝이면 $${plus(v.P, v.two)}$, $${q}$가 중근인 두 짝이면 $${plus(v.Q, v.two)}$이다.`,
        "경우를 나누었으나 경우마다의 값을 구하는 계산이 틀렸다.",
        "짝 다섯마다 두 방정식의 계수를 모두 적어 더해도 된다.",
        `두 식이 같을 때 한 식의 계수의 합 $${v.two}$만 쓰고 $2$배 하지 않았다(이어 풀면 ${said(e.noDouble)}).`,
        undefined,
        { evidence: `$${v.same}$, $${v.withP}$, $${v.withQ}$` },
      ],
      [
        `서로 다른 값 셋을 더하면 $${sumTex([v.same, v.withP, v.withQ])}=${answer}$이다.`,
        "값 셋을 구했으나 더하는 계산이 틀렸다.",
        "짝 다섯의 값을 모두 적고 같은 값을 지운 뒤 더해도 된다.",
        `순서만 다른 두 짝의 같은 값을 두 번 더했다(이어 풀면 ${said(e.twice)}).`,
        undefined,
        { points: 1, evidence: `서로 다른 값의 합 $${answer}$` },
      ],
      `따라서 구하는 합은 $${answer}$이다.`,
    ],
    answerError:
      "중근인 경우나 두 식이 같은 경우를 빠뜨렸거나, 순서만 다른 짝의 값을 두 번 더했다.",
  };
}
