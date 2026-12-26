/**
 * 심화중 · 단답형 — 일차함수 f(x)=ax+b 가 fᵐ(x)=Ax+B(m 은 짝수)를 만족시킬 때 가능한 f(k) 의 값 가운데 가장 큰 값(설계 유형 10).
 * 결정적인 판단: ① fᵐ(x)=aᵐx+(aᵐ⁻¹+…+a+1)b 의 규칙을 세운다. ② 계수를 견주면 aᵐ=A 에서 m 이 짝수라 a=r, a=−r 둘이고, 경우마다
 * (aᵐ⁻¹+…+1)b=B 로 b 가 하나씩 정해진다 — f 가 둘이라 f(k) 도 둘이다.
 * 묶음 «거듭 합성»에 더하는 판단: 거듭 합성의 결과에서 거꾸로 f 를 정하고, 부호가 다른 두 경우를 나눈다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): a=r 만 봄 · 상수항을 m·b 로 봄 · 상수항을 b 로 봄.
 * 검산은 정수 a, b 를 넣어 f 를 m 번 합성해 본다(규칙을 쓰지 않는다).
 */
import { coef, E, int, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { linText, steady } from "./kit";

const DEF = "$f^1=f$, $f^{n+1}=f\\circ f^n$ ($n$은 자연수)";
/** 거듭 횟수 m(짝수), a 의 절댓값 r, fᵐ 의 상수항 B, 묻는 x 의 값 k */
type A = [m: number, r: number, B: number, k: number];

const geo = (a: number, m: number) =>
  Array.from({ length: m }, (_, i) => a ** i).reduce((s, v) => s + v, 0);
export function partsIC(...[m, r, B, k]: A) {
  const cases = [r, -r].map((a) => {
    const S = geo(a, m);
    const b = B / S;
    return { a, S, b, v: a * k + b };
  });
  const value = Math.max(...cases.map((c) => c.v));
  const pick = (bs: number[]) =>
    bs.every(Number.isInteger)
      ? Math.max(r * k + bs[0]!, -r * k + bs[1]!)
      : NaN;
  return {
    cases,
    value,
    errors: {
      posOnly: cases[0]!.v,
      times: pick([B / m, B / m]),
      plain: pick([B, B]),
    },
  };
}
const slotsOf = (...[m, r, B, k]: A) => [
  String(m),
  linText(r ** m, B),
  String(k),
];

/** 인쇄된 m, fᵐ, k 로 −12 ~ 12 의 정수 a, b 를 넣어 f 를 m 번 합성해 맞는 것을 모은다 */
function solveSlots(slots: readonly string[]) {
  const m = int(coef(E(slots[0]), "x", 0));
  need(m >= 2 && m <= 6, "횟수");
  const F = E(slots[1]);
  const [A1, B1] = [int(coef(F, "x", 1)), int(coef(F, "x", 0))];
  const k = int(coef(E(slots[2]), "x", 0));
  const vs: number[] = [];
  for (let a = -12; a <= 12; a++)
    for (let b = -60; b <= 60; b++) {
      if (a === 0) continue;
      // fᵐ(0)=상수항, fᵐ(1)−fᵐ(0)=기울기
      let x0 = 0;
      let x1 = 1;
      for (let i = 0; i < m; i++) {
        x0 = a * x0 + b;
        x1 = a * x1 + b;
      }
      if (x0 === B1 && x1 - x0 === A1) vs.push(a * k + b);
    }
  need(vs.length >= 1, "f 가 없다");
  return { v: Math.max(...vs), count: vs.length };
}

export const iterCoef = spec<A>({
  key: "linear-from-iterate",
  format: "단답형",
  difficulty: "심화중",
  title: "거듭 합성의 식으로 정하는 일차함수",
  ability: "reasoning",
  plan: "fᵐ(x)=aᵐx+(aᵐ⁻¹+…+a+1)b 의 규칙을 세워 주어진 식과 계수를 견주고, aᵐ=A 에서 나오는 a 의 두 값마다 b 와 f(k) 를 구한다.",
  why: "짝수 번 거듭하면 a 와 −a 가 같은 aᵐ 을 낸다 — f 는 둘이고, 두 경우 모두 f(k) 를 구해 견주어야 한다.",
  concepts: [3],
  pre: ["h1-01-02-c1"],
  bundle: "거듭 합성",
  prompt: `일차함수 $f(x)=ax+b$ ($a$, $b$는 상수)에 대하여 ${DEF}이라 하자. 모든 실수 $x$에 대하여 $f^{@}(x)=@$일 때, 가능한 $f(@)$의 값 가운데 가장 큰 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "m 은 2 · 4, r 은 2 · 3, B 는 두 경우의 (aᵐ⁻¹+…+1) 로 모두 나누어떨어지는 0 이 아닌 수(절댓값 40 이하), k 는 −3 ~ 3 에서 0 이 아닌 수",
    when: "가장 큰 값이 a=−r 쪽에서 나와 a=r 만 본 값과 다르다. 상수항을 m·b · b 로 본 값이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀌거나 f 가 없다.",
    branch: "두 번 거듭 / 네 번 거듭",
    load: "f(k) 의 절댓값 40 이하",
    each: () => {
      const out: A[] = [];
      for (const m of [2, 4])
        for (const r of [2, 3]) {
          const l = (x: number, y: number) => {
            const g = (p: number, q: number): number => (q ? g(q, p % q) : p);
            return Math.abs(x * y) / g(Math.abs(x), Math.abs(y));
          };
          const step = l(geo(r, m), geo(-r, m));
          for (let B = -Math.floor(40 / step) * step; B <= 40; B += step)
            if (B !== 0)
              for (const k of [-3, -2, -1, 1, 2, 3]) out.push([m, r, B, k]);
        }
      return out;
    },
    test: (...a) => {
      const t = partsIC(...a);
      if (Math.abs(t.value) > 40) return "답이 큼";
      if (t.value === 0) return "답이 0";
      if (!t.cases.every((c) => Number.isInteger(c.b)))
        return "b 가 정수가 아님";
      if (t.cases[0]!.v === t.cases[1]!.v) return "두 f(k) 가 같음";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = slotsOf(...a);
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        const s = solveSlots(slots);
        if (s.v !== t.value || s.count !== 2) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (x) => String(solveSlots(x).v)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // 같은 fᵐ 은 묻는 k 만 바꾼 같은 문항이다.
    same: (m, r, B) => [
      `h2f5:icf:${m}|${r}|${B}`,
      `h2f5:icfs:${m}|${r}|${Math.sign(B)}`,
    ],
    // 묶음 «거듭 합성»이 40 을 넘지 않게(유형 6 · 7 · 8 · 9 가 31) 넷만 낸다.
    count: 4,
    // 묶음에 더하는 판단: 부호가 다른 두 a 를 나눈다. 빼면 a=r 만 본다.
    drop: (...a) => `$${partsIC(...a).errors.posOnly}$`,
  },
  make(...a) {
    const [m, r, B, k] = a;
    const t = partsIC(...a);
    const A = r ** m;
    const powers = (x: string) =>
      Array.from({ length: m - 1 }, (_, i) =>
        m - 1 - i === 1 ? x : `${x}^{${m - 1 - i}}`,
      ).join("+");
    const caseLine = (c: (typeof t.cases)[number]) => {
      const terms = Array.from({ length: m }, (_, i) =>
        String(c.a ** (m - 1 - i)),
      ).join("+");
      return `$a=${c.a}$이면 $(${terms.replace(/\+-/g, "-")})b=${c.S}b=${B}$에서 $b=${c.b}$이므로 $f(x)=${linText(c.a, c.b)}$이고 $f(${k})=${c.v}$이다.`;
    };
    return {
      branch: m === 2 ? "두 번 거듭" : "네 번 거듭",
      slots: slotsOf(...a),
      answer: `$${t.value}$`,
      steps: [
        m === 2
          ? `$f^{2}(x)=a(ax+b)+b=a^{2}x+(a+1)b$이다.`
          : `$f^{2}(x)=a(ax+b)+b=a^{2}x+(a+1)b$이고, 이와 같이 하면 $f^{${m}}(x)=a^{${m}}x+(${powers("a")}+1)b$이다.`,
        `$f^{${m}}(x)=${linText(A, B)}$와 계수를 견주면 $a^{${m}}=${A}$이므로 $a=${r}$ 또는 $a=${-r}$이다.`,
        caseLine(t.cases[0]!),
        caseLine(t.cases[1]!),
        `따라서 가능한 $f(${k})$의 값 가운데 가장 큰 값은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 m, fᵐ, k 로 정수 a, b 를 넣어 f 를 m 번 합성해 본다.
    return res(num(solveSlots(slots.map(String)).v));
  },
});
