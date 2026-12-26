/**
 * 심화하 · 단답형 — 원소 하나가 미지수인 집합 X={p, k}에서 X 로의 함수 f(x)=x²+mx+c 가 항등함수 · 상수함수일 때의
 * 두 상수.
 * 결정적인 판단(둘):
 * - 항등함수: ① 원소마다 f(x)=x 이므로 f(p)=p 로 c 를, f(k)=k 로 k 에 대한 이차방정식을 세운다. ② 그 근 가운데 p 는
 *   집합의 원소가 서로 다르다는 데서 버린다.
 * - 상수함수: ① f(p)=f(k)에서 (k−p)(k+p+m)=0 이고 k≠p 이므로 k 가 정해진다. ② 함숫값은 공역 X 의 원소이므로 p 또는
 *   k 의 두 경우로 c 가 둘이다 — 둘 다 더한다.
 * 흔한 오해 «k=p 를 버리지 않음»(항등) · «함숫값이 p 인 경우만 셈»(상수)은 모든 문항에서 다른 답을 낸다(test).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { steady, wrap } from "./kit";

const VALUE = "m2-04-01-c3";
/** «k−3», «k+2» */
const minus = (r: number) => (r < 0 ? `k+${-r}` : `k-${r}`);

const PROMPT = [
  "집합 $X=\\{@, k\\}$에 대하여 $X$에서 $X$로의 함수 $f(x)=x^2+@x+c$가 항등함수일 때, 두 상수 $k$, $c$에 대하여 $k+c$의 값을 구하시오.",
  "집합 $X=\\{@, k\\}$에 대하여 $X$에서 $X$로의 함수 $f(x)=x^2+@x+c$가 상수함수일 때, 상수 $c$의 값이 될 수 있는 모든 수의 합을 구하시오.",
];
/** 주어진 원소 p, 일차항의 계수 m, 꼴(0 항등 · 1 상수) */
type A = [p: number, m: number, form: number];

function solveSlots(slots: readonly string[], form: number) {
  const [p, m] = slots.map(Number);
  need(Number.isInteger(p) && Number.isInteger(m), "정수가 아니다");
  if (form === 0) {
    const c = p - p * p - m * p;
    // f(k)=k: k²+(m−1)k+c=0 의 두 근은 p 와 1−m−p
    const k = 1 - m - p;
    need(k !== p, "남는 근이 없다");
    return { p, m, c, k, other: p, sum: k + c };
  }
  // f(p)=f(k): (k−p)(k+p+m)=0
  const k = -m - p;
  need(k !== p, "원소가 하나뿐이다");
  const c1 = p - p * p - m * p;
  const c2 = k - p * p - m * p;
  return { p, m, c: c1, c2, k, sum: c1 + c2 };
}
const solve = (p: number, m: number, form: number) =>
  solveSlots([String(p), String(m)], form);

export const unknownElement = spec<A>({
  key: "identity-or-constant-with-unknown-element",
  format: "단답형",
  difficulty: "심화하",
  title: "원소 하나가 미지수인 정의역에서 항등함수 · 상수함수가 되는 두 상수",
  ability: "reasoning",
  plan: "원소마다 f(x)=x(또는 f(p)=f(k))를 세워 k 에 대한 방정식을 풀고, 집합의 원소가 서로 다르다는 것과 공역이 X 라는 것으로 근을 버리거나 경우를 나눈다.",
  why: "항등함수 · 상수함수의 조건은 원소마다의 등식이고, X 의 원소는 서로 달라 k=p 는 버린다. 상수함수의 함숫값은 공역 X 의 원소여야 하므로 p · k 두 경우가 있다.",
  concepts: [4, 5],
  pre: [VALUE],
  bundle: "뜻으로 계수",
  signed: true,
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "p 는 −4 ~ 4 에서 0 이 아닌 정수, m 은 −6 ~ 6 에서 0 · ±1 이 아닌 정수",
    when: "항등: 남는 근 k 가 p 와 다르고 c, k+c 가 0 이 아니다. 상수: k≠p, 두 c 가 0 이 아니고 합이 0 이 아니다. 오해의 답이 정답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "항등함수 / 상수함수",
    load: "c 의 절댓값 20 이하",
    each: function* () {
      const list: A[] = [];
      for (const [p, m, form] of grid(span(-4, 4), span(-6, 6), [0, 1]))
        if (p && Math.abs(m) > 1) list.push([p, m, form]);
      yield* spread(list, "h2-0303-unknown-element");
    },
    test: (p, m, form) => {
      let s;
      try {
        s = solve(p, m, form);
      } catch {
        return "k 가 정해지지 않음";
      }
      const slots = [String(p), String(m)];
      const cs = form === 0 ? [s.c] : [s.c, s.c2!];
      return (
        (cs.some((c) => !c) && "c 가 0") ||
        (cs.some((c) => Math.abs(c) > 20) && "c 가 큼") ||
        (!s.sum && "답이 0") ||
        (!s.k && "k 가 0") ||
        (p + m === 0 && "f(p)−c 가 0") ||
        // 항등: k=p 를 버리지 않으면 k+c 가 p+c 도 된다 — p≠k 이므로 늘 다르다. 상수: 함숫값이 p 인 경우만 세면 c₁ 이다.
        (form === 1 && s.c === s.sum && "한 경우만 세어도 같은 답") ||
        (echoes(`$${s.sum}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => String(solveSlots(t, form).sum)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (p, m, form) => `${p}|${m}|${form}`,
    // 평행이동하면 (p, m) 이 (p+t, m−2t) 로 가고 문항의 짜임은 같다 — 두 원소의 간격 |k−p| 로 견준다.
    same: (p, m, form) => {
      const s = solve(p, m, form);
      return [`h2f3:unknown-el:${form}|${Math.abs(s.k - p)}`];
    },
    count: 6,
    // 묶음 «뜻으로 계수»에 더하는 판단: 근을 버리거나(원소가 서로 다름) 경우를 나눈다(공역 X). 빼면 항등은 버린 근
    // k=p 로 p+c, 상수는 함숫값이 p 인 경우의 c 하나를 낸다.
    drop: (p, m, form) => {
      const s = solve(p, m, form);
      return `$${form === 0 ? p + s.c : s.c}$`;
    },
  },
  make(p, m, form) {
    const s = solve(p, m, form);
    const mx = m < 0 ? `${m}x` : `+${m}x`;
    const pp = wrap(p);
    if (form === 0) {
      const { c, k } = s;
      return {
        branch: "항등함수",
        form,
        slots: [String(p), String(m)],
        answer: `$${k + c}$`,
        steps: [
          `$f$가 항등함수이므로 $f(${p})=${p}$, $f(k)=k$이다.`,
          `$f(${p})=${p}$에서 $${pp}^2${m < 0 ? m : `+${m}`}\\times ${pp}+c=${p}$이므로 $c=${c}$이다. 따라서 $f(x)=x^2${mx}${c < 0 ? c : `+${c}`}$이다.`,
          `$f(k)=k$에서 $k^2${m - 1 === 1 ? "+k" : m - 1 === -1 ? "-k" : m - 1 < 0 ? `${m - 1}k` : `+${m - 1}k`}${c < 0 ? c : `+${c}`}=0$, 곧 $(${minus(p)})(${minus(k)})=0$이므로 $k=${p}$ 또는 $k=${k}$이다.`,
          `집합의 원소는 서로 다르므로 $k\\ne ${p}$이고, $k=${k}$이다.`,
          `따라서 $k+c=${k}${c < 0 ? c : `+${c}`}=${k + c}$이다.`,
        ],
      };
    }
    const { c, c2, k } = s;
    const fp = p * p + m * p;
    return {
      branch: "상수함수",
      form,
      slots: [String(p), String(m)],
      answer: `$${s.sum}$`,
      steps: [
        `$f$가 상수함수이므로 $f(${p})=f(k)$이고, 그 함숫값은 공역 $X$의 원소 $${p}$ 또는 $k$이다.`,
        `$f(${p})=f(k)$에서 $${pp}^2${m < 0 ? m : `+${m}`}\\times ${pp}+c=k^2${mx.replace("x", "k")}+c$이므로 $k^2${mx.replace("x", "k")}${-fp < 0 ? -fp : `+${-fp}`}=0$, 곧 $(${minus(p)})(${minus(k)})=0$이다. 집합의 원소는 서로 다르므로 $k\\ne ${p}$이고 $k=${k}$이다.`,
        `함숫값이 $${p}$이면 $f(${p})=${p}$에서 $${fp}+c=${p}$이므로 $c=${c}$이다.`,
        `함숫값이 $${k}$이면 $f(${p})=${k}$에서 $${fp}+c=${k}$이므로 $c=${c2}$이다.`,
        `따라서 $c$의 값이 될 수 있는 모든 수의 합은 $${c}${c2! < 0 ? c2 : `+${c2}`}=${s.sum}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 p, m 으로 원소마다의 등식을 다시 세우고, k 를 근에서 골라(항등) 또는 두 경우로(상수) 다시 구한다.
    const s = solveSlots(slots.map(String), form);
    const f = (x: number, c: number) => x * x + s.m * x + c;
    if (form === 0) {
      need(f(s.p, s.c) === s.p && f(s.k, s.c) === s.k, "항등이 아니다");
      return res(num(s.sum), [eq("c", num(s.c)), eq("k", num(s.k))]);
    }
    need(f(s.p, s.c) === f(s.k, s.c) && f(s.p, s.c) === s.p, "첫 경우");
    need(f(s.p, s.c2!) === s.k, "둘째 경우");
    return res(num(s.sum), [
      eq("k", num(s.k)),
      eq("c", num(s.c)),
      eq("c", num(s.c2!)),
    ]);
  },
});
