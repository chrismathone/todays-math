/**
 * HC20202 A1 — A = {x ∣ (a−p)x ≤ q (또는 ≥ q), x 는 자연수} 가 유한집합이 되는 자연수 a 의 개수(심화하 객관식).
 *
 * 계수 a−p 의 부호 셋(양수 · 0 · 음수)으로 나누어 A 를 정한다. 계수가 0 이면 0·x 와 q 의 대소만 보고 A 는
 * 자연수 전체(무한)이거나 공집합(유한)이다. 갈래는 부등호의 방향 둘 × q 의 부호 둘 — 어느 쪽에서 a=p 와 a<p 가
 * 유한인지가 갈린다. 오답은 저마다 한 오류(계수 0 인 경우를 거꾸로 판단 · 음수로 나눌 때 부등호를 그대로 둠 ·
 * 공집합을 유한집합에서 뺌 · 앞의 두 오류를 함께)를 a 마다 끝까지 적용해 센 값이다(`count`).
 *
 * 재검토 HC20202a(겹침 4 · 결정 6 · 19 · 붙임 1 60~69): a 를 옮긴 같은 부등식(옛 64 · 65 · 67 · 68)을 빼고, 계수가 0 일 때
 * 0·x 가 거짓이 되어 공집합이 되는 꼴(≤ 이고 q 가 음수 — 우변과 a 의 상한을 바꾸어 답이 서로 다르게)을 넣어, a = p 를
 * 빠뜨려도 맞는 문항이 열 가운데 다섯을 넘지 않게 했다. ≥ 이고 q 가 양수인 꼴(예: (a−7)x ≥ 3)은 답이 늘 p 라 발문의 수와
 * 같아 공용 고르기가 거른다. 겹침 열쇠는 방향 · q 의 부호 · 답이다.
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { LINEAR_AXB, LINEAR_INEQ } from "./pre";

type Kind = "empty" | "finite" | "infinite";
/** 오류: zero 계수 0 인 경우를 거꾸로 · neg 음수로 나누며 부등호를 그대로 · empty 공집합을 뺌 */
export type ErrB = { zero?: boolean; neg?: boolean; empty?: boolean };
const W = 400;
/** a 에 대한 A 의 꼴. 학생의 오류를 적용해 «그 학생이 보는 A»를 정한다(직접 자연수를 대어 본다). */
export function kindA1(
  dir: number,
  p: number,
  q: number,
  a: number,
  e: ErrB = {},
): Kind {
  const c = a - p;
  const holds = (x: number) => {
    if (c === 0) {
      const truth = dir === 0 ? 0 <= q : 0 >= q;
      return e.zero ? !truth : truth;
    }
    // 음수로 나누면서 부등호를 그대로 둔 학생: x ≤ q/c (또는 x ≥ q/c) 를 푼다
    if (c < 0 && e.neg) return dir === 0 ? x <= q / c : x >= q / c;
    return dir === 0 ? c * x <= q : c * x >= q;
  };
  const [n1, n2] = [
    range(1, W).filter(holds).length,
    range(1, 2 * W).filter(holds).length,
  ];
  return n1 !== n2 ? "infinite" : n1 === 0 ? "empty" : "finite";
}
/** 자연수 a 의 범위: 첫 꼴은 N 이하, 둘째 꼴은 자연수 전체(a > p 는 모두 무한이라 p + 1 까지만 보면 된다) */
const aRange = (dir: number, p: number, N: number) =>
  range(1, dir === 0 ? N : p + 1);
export function countA1(
  dir: number,
  p: number,
  q: number,
  N: number,
  e: ErrB = {},
) {
  return aRange(dir, p, N).filter((a) => {
    const k = kindA1(dir, p, q, a, e);
    return k === "finite" || (k === "empty" && !e.empty);
  }).length;
}
const ERRS: readonly [ErrB, (p: number, q: number, dir: number) => string][] = [
  [
    { zero: true },
    (p, q, dir) =>
      `$a=${p}$일 때 $0\\times x${dir === 0 ? "\\le" : "\\ge"} ${q}$의 참 거짓을 거꾸로 판단하여 ${
        (dir === 0 ? 0 <= q : 0 >= q) ? "해가 없다고" : "모든 자연수가 해라고"
      } 보았다.`,
  ],
  [
    { neg: true },
    (p) =>
      `$a<${p}$일 때 음수 $a-${p}$로 양변을 나누면서 부등호의 방향을 바꾸지 않았다.`,
  ],
  [
    { empty: true },
    () => "공집합은 원소가 없어 유한집합이 아니라고 보아 뺐다.",
  ],
  [
    { zero: true, neg: true },
    (p) =>
      `$a=${p}$인 경우의 참 거짓을 거꾸로 판단하고, $a<${p}$일 때 부등호의 방향도 바꾸지 않았다.`,
  ],
];
export function wrongsA1(
  dir: number,
  p: number,
  q: number,
  N: number,
): Wrong[] {
  return ERRS.map(([e, why]): Wrong => [
    `$${countA1(dir, p, q, N, e)}$`,
    why(p, q, dir),
  ]);
}

/** [부등호의 방향(0 ≤ · 1 ≥), p, q, N] — 둘째 꼴은 N 을 쓰지 않는다(0) */
type A = [number, number, number, number];
const rel = (dir: number) => (dir === 0 ? "\\le" : "\\ge");
const NAME: Record<Kind, string> = {
  empty: "공집합",
  finite: "유한집합",
  infinite: "무한집합",
};

export const finiteByCoefficient = spec<A>({
  key: "finite-by-coefficient",
  format: "객관식",
  difficulty: "심화하",
  title: "계수에 문자가 있는 일차부등식의 해의 집합이 유한집합이 되는 조건",
  ability: "reasoning",
  plan: "계수 a−p 가 양수 · 0 · 음수인 경우로 나누어 부등식을 풀고, 경우마다 자연수인 해의 집합이 유한인지 본다.",
  why: "계수의 부호 셋으로 경우를 나누고, 음수로 나눌 때 부등호의 방향과 계수가 0 일 때의 참 거짓을 따로 판단한다.",
  idle: {
    slots: [1],
    why: "A 가 유한집합인지는 q 의 부호와 계수 a−p 의 부호로만 정해지고, q 의 크기는 a>p 일 때 A 가 공집합인지만 가른다(공집합도 유한집합이다). 이 점을 알아보는 것이 문항의 목표이다.",
  },
  concepts: [1, 2, 3],
  pre: [LINEAR_INEQ, LINEAR_AXB],
  signed: true,
  prompt: [
    "집합 $A=\\{x\\mid (a-@)x\\le @,\\ x\\text{는 자연수}\\}$에 대하여 $A$가 유한집합이 되도록 하는 $@$ 이하의 자연수 $a$의 개수는?",
    "집합 $A=\\{x\\mid (a-@)x\\ge @,\\ x\\text{는 자연수}\\}$에 대하여 $A$가 유한집합이 되도록 하는 자연수 $a$의 개수는?",
  ],
  args: [],
  more: {
    domain: "p 는 3 ~ 7 · q 는 ±2 ~ ±5 · 첫 꼴의 N 은 10 ~ 16",
    when: "오류 넷의 개수가 서로 다르고 정답과 다르다. 첫 꼴은 공집합이 되는 a 가 범위 안에 있다.",
    branch:
      "≤ 이고 q 가 양수 / ≤ 이고 q 가 음수 / ≥ 이고 q 가 양수 / ≥ 이고 q 가 음수",
    load: "경우 셋",
    // 옛 60 · 61 · 62 · 63 · 66 · 69 를 그대로 두고, 계수가 0 일 때 공집합이 되는 꼴 넷을 더한다
    each: (): A[] => [
      [0, 5, 2, 16],
      [0, 5, -2, 12],
      [1, 6, -2, 0],
      [0, 6, 3, 15],
      [1, 4, -2, 0],
      [1, 5, -2, 0],
      [0, 3, -4, 13],
      [0, 6, -3, 10],
      [0, 4, -5, 13],
      [0, 7, -2, 15],
    ],
    test: (dir, p, q, N) => {
      const right = countA1(dir, p, q, N);
      const ws = wrongsA1(dir, p, q, N).map(([v]) => v);
      if (new Set([...ws, `$${right}$`]).size !== 5)
        return "오류의 개수가 겹친다";
      if (
        dir === 0 &&
        !aRange(dir, p, N).some((a) => kindA1(dir, p, q, a) === "empty")
      )
        return "공집합이 되는 a 가 없음";
      return right < 2 && "정답이 너무 작음";
    },
    count: 10,
    // a 를 옮기거나 |q| 만 바꾼 같은 부등식은 갈래(방향 · q 의 부호)와 답이 같다
    twin: (dir, p, q, N) => `${dir},${Math.sign(q)},${countA1(dir, p, q, N)}`,
    audit: (dir, p, q, N) => {
      // 오답의 값은 그 오류를 a 마다 적용해 센 수 — 이 감사가 경우를 손으로 다시 센다
      const as = aRange(dir, p, N);
      const pos = (a: number) => a > p;
      const finiteRight = (a: number) => {
        if (a === p) return dir === 0 ? q < 0 : q > 0;
        // ≤: a>p 는 유한(x ≤ q/c) · a<p 는 x ≥ q/c 라 무한 / ≥: 반대
        return dir === 0 ? pos(a) : !pos(a);
      };
      if (countA1(dir, p, q, N) !== as.filter(finiteRight).length)
        return "경우로 센 개수가 다르다";
      return false;
    },
  },
  make(dir, p, q, N) {
    const as = aRange(dir, p, N);
    const right = countA1(dir, p, q, N);
    const zeroTrue = dir === 0 ? 0 <= q : 0 >= q;
    const kPos = kindA1(dir, p, q, p + 1);
    const kNeg = kindA1(dir, p, q, p - 1);
    const empties = as.filter((a) => kindA1(dir, p, q, a) === "empty");
    const Q = Math.abs(q);
    // a>p 이면 q/(a−p), a<p 이면 q/(a−p) = −q/(p−a) — 분모가 양수인 꼴로 쓴다
    const fp = q > 0 ? `\\dfrac{${Q}}{a-${p}}` : `-\\dfrac{${Q}}{a-${p}}`;
    const fn = q > 0 ? `-\\dfrac{${Q}}{${p}-a}` : `\\dfrac{${Q}}{${p}-a}`;
    const posLine =
      dir === 0
        ? q > 0
          ? `$x\\le ${fp}$이므로 $A$는 원소가 유한개이다. $a-${p}>${Q}$이면 $${fp}<1$이라 $A$는 공집합이고, 공집합도 유한집합이다.`
          : `$x\\le ${fp}<0$이므로 $A$는 공집합이고, 공집합은 유한집합이다.`
        : q > 0
          ? `$x\\ge ${fp}$이므로 $A$는 원소가 끝없이 많은 무한집합이다.`
          : `$x\\ge ${fp}$이고 우변이 음수이므로 모든 자연수가 해이다. 따라서 $A$는 무한집합이다.`;
    const negLine =
      dir === 0
        ? q > 0
          ? `양변을 음수 $a-${p}$로 나누면 $x\\ge ${fn}$이고 우변이 음수이므로 모든 자연수가 해이다. 따라서 $A$는 무한집합이다.`
          : `양변을 음수 $a-${p}$로 나누면 $x\\ge ${fn}$이므로 $A$는 무한집합이다.`
        : q > 0
          ? `양변을 음수 $a-${p}$로 나누면 $x\\le ${fn}<0$이므로 $A$는 공집합이고, 공집합은 유한집합이다.`
          : `양변을 음수 $a-${p}$로 나누면 $x\\le ${fn}$이므로 $A$는 원소가 유한개이다. $${p}-a>${Q}$이면 $${fn}<1$이라 $A$는 공집합이고, 공집합도 유한집합이다.`;
    const finiteAs = as.filter((a) => {
      const k = kindA1(dir, p, q, a);
      return k !== "infinite";
    });
    return {
      branch: `${dir === 0 ? "≤" : "≥"} 이고 q 가 ${q > 0 ? "양수" : "음수"}`,
      form: dir,
      slots: dir === 0 ? [p, q, N] : [p, q],
      answer: `$${right}$`,
      steps: [
        `계수 $a-${p}$의 부호로 경우를 나눈다.`,
        `(i) $a>${p}$일 때, ${posLine}`,
        `(ii) $a=${p}$일 때, $0\\times x${rel(dir)} ${q}$는 ${zeroTrue ? "모든 자연수 $x$에 대하여 참이므로 $A$는 자연수 전체의 집합으로 무한집합이다." : "어떤 $x$에 대해서도 거짓이므로 $A$는 공집합이고, 공집합은 유한집합이다."}`,
        `(iii) $a<${p}$일 때, ${negLine}`,
        `따라서 $A$가 유한집합인 것은 ${[
          kPos !== "infinite" ? `$a>${p}$` : "",
          zeroTrue ? "" : `$a=${p}$`,
          kNeg !== "infinite" ? `$a<${p}$` : "",
        ]
          .filter(Boolean)
          .join(
            ", ",
          )}인 경우이고, ${dir === 0 ? `$${N}$ 이하의 ` : ""}자연수 $a$는 $${finiteAs.join(", ")}$의 $${right}$개이다.${
          !empties.length
            ? ""
            : empties.length === finiteAs.length
              ? ` 이때 $A$는 모두 ${NAME.empty}이다.`
              : ` 이 가운데 $a=${empties.join(", ")}$일 때는 $A$가 ${NAME.empty}이다.`
        }`,
      ],
      wrong: wrongsA1(dir, p, q, N),
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const [p, q] = [v[0]!, v[1]!];
    const N = form === 0 ? v[2]! : 0;
    need(p >= 2 && q !== 0 && (form === 1 || N > p));
    const as = range(1, form === 0 ? N : p + 1);
    // 자연수 x 를 직접 대어 본다 — 창을 넓혀도 해가 늘면 무한
    const finite = as.filter((a) => {
      const ok = (x: number) =>
        form === 0 ? (a - p) * x <= q : (a - p) * x >= q;
      return (
        range(1, 300).filter(ok).length === range(1, 600).filter(ok).length
      );
    });
    need(finite.length >= 1);
    // 수 q 의 크기는 공집합이 되는 a 를 가른다(해설에 적힌다) · N 은 a 의 범위
    return res(finite.length, [p], [q], ...(form === 0 ? [[N]] : []), [
      finite.length,
    ]);
  },
});
