/**
 * HC20201 T3 — «x∈A 이면 1/(1−x)∈A» 의 순환 둘: 주어진 두 원소가 다른 순환이다(심화중 서술형 · 묶음 C).
 * 규칙을 세 번 쓰면 제자리다: x → 1/(1−x) → (x−1)/x → x. 그래서 원소 하나가 속하면 그 순환의 세 수가 모두
 * 속한다(1/(1−x)=x 인 실수는 없어 세 수는 서로 다르다). 둘째 원소가 첫째의 순환에 없으니 A 는 여섯 원소.
 * 같은 순환의 문항은 뺐다(검토 6). 합성함수는 뒤 단원이라 쓰지 않는다.
 * 줄마다의 흔한 오류(규칙을 한 번만 씀 · 되돌아온 수를 새로 셈 — 두 순환에 똑같이 · 다른 순환인데 하나로 봄 ·
 * 둘째 순환의 부호 · 합 대신 곱)를 끝까지 이어 간 값이 정답과 다르다(`audit`).
 */
import { n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { gcd } from "../sets/core";
import { ratTex } from "../sets/fmt";

/** [첫째 수의 분자, 분모, 둘째 수의 분자, 분모] */
type A = [number, number, number, number];
type R = readonly [number, number];
const norm = ([a, b]: R): R => {
  if (b < 0) [a, b] = [-a, -b];
  const g = gcd(Math.abs(a), b) || 1;
  return [a / g, b / g];
};
const add = (x: R, y: R) => norm([x[0] * y[1] + y[0] * x[1], x[1] * y[1]]);
const mul = (x: R, y: R) => norm([x[0] * y[0], x[1] * y[1]]);
const eqR = (x: R, y: R) => x[0] === y[0] && x[1] === y[1];
const tex = (x: R) => ratTex(x[0], x[1]);
/** f(x)=1/(1−x) */
export const fT3 = ([a, b]: R): R => norm([b, b - a]);
export const cycleT3 = (x: R): R[] => [norm(x), fT3(x), fT3(fT3(x))];
const sumR = (xs: readonly R[]) => xs.reduce((u, v) => add(u, v), [0, 1] as R);
const prodR = (xs: readonly R[]) => xs.reduce((u, v) => mul(u, v), [1, 1] as R);
const inR = (xs: readonly R[], x: R) => xs.some((y) => eqR(y, x));
/** 정답과 줄마다의 오류를 끝까지 이어 간 값 */
export function valuesT3(...x: A) {
  const p = norm([x[0], x[1]]);
  const q = norm([x[2], x[3]]);
  const cp = cycleT3(p);
  const same = inR(cp, q);
  const cq = cycleT3(q);
  const all = same ? cp : [...cp, ...cq];
  const total = sumR(all);
  const neg = (v: R) => mul([-1, 1], v);
  // 같은 실수는 두 순환에 똑같이 쓴다(검토 6 — 한쪽에만 쓴 값은 흔한 오류의 답이 아니다)
  const errors = {
    /** 규칙을 한 번만 씀 — p, f(p), q, f(q) 만 */
    stop: add(add(total, neg(cp[2]!)), neg(cq[2]!)),
    /** 되돌아온 처음 수를 새 원소로 한 번 더 셈 — 두 순환 모두 */
    backAgain: add(add(total, p), q),
    oneCycle: add(sumR(cp), q),
    /** 둘째 순환에서 규칙을 두 번 쓴 값의 부호를 틀림 */
    sign: add(total, mul([-2, 1], cq[2]!)),
    product: prodR(all),
  };
  return { p, q, cp, cq, same, all, total, errors };
}
/** 1/x · 1−x 로 옮겨도 같은 문항이다(순환이 순환으로 옮겨 간다) — 두 수를 함께 옮긴 것 가운데 가장 작은 열쇠 */
const MAPS: ((x: R) => R)[] = [
  (x) => x,
  (x) => norm([x[1] - x[0], x[1]]),
  (x) => norm([x[1], x[0]]),
  (x) => fT3(x),
  (x) => fT3(fT3(x)),
  (x) => norm([x[0], x[0] - x[1]]),
];
const rep = (x: R) =>
  cycleT3(x)
    .map((v) => v[0] / v[1])
    .sort((u, v) => u - v)[0]!;
export function twinT3(...x: A) {
  const p = norm([x[0], x[1]]);
  const q = norm([x[2], x[3]]);
  return MAPS.map((g) =>
    [rep(g(p)), rep(g(q))].sort((u, v) => u - v).join(","),
  ).sort()[0]!;
}

export const closureCyclesProof = spec<A>({
  key: "closure-cycles-proof",
  format: "서술형",
  difficulty: "심화중",
  title: "규칙 1/(1−x) 로 닫힌 집합 — 두 원소의 순환 둘",
  ability: "reasoning",
  plan: "첫째 원소에 규칙을 세 번 써서 제자리로 돌아오는 순환을 구하고, 둘째 원소가 그 순환에 없음을 보인 뒤 둘째 순환을 더한다.",
  why: "규칙을 되풀이해 순환이 닫히는 것을 보이고, 둘째 원소가 앞의 순환에 없는지 판단해 새 순환을 더해야 한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "C",
  signed: true,
  prompt:
    "실수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $@\\in A$\n(나) $x\\in A$이면 $\\dfrac{1}{1-x}\\in A$이다. (단, $x\\ne 0$, $x\\ne 1$)\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "첫째 수는 2, 3, 둘째 수는 다른 순환의 정수",
    when: "두 수가 다른 순환이라 A 는 여섯 원소. 줄마다의 오류(같은 실수를 두 순환에 똑같이 씀)가 서로 다르고 정답과 다르다.",
    branch: "다른 순환",
    load: "원소 여섯",
    // 같은 순환의 문항은 뺐다(검토 6 — 둘째 수가 쓸모없고 HC20201 닫힌 집합 문항과 겹친다).
    // p 와 1−p 의 순환 둘은 합이 늘 3 이라 발문의 수와 겹친다 — 뺐다
    each: () => [
      [2, 1, 3, 1],
      [2, 1, 4, 1],
      [3, 1, 4, 1],
      [2, 1, -4, 1],
      [3, 1, 5, 1],
    ],
    test: (...x) => valuesT3(...x).same && "같은 순환",
    audit: (...x) => {
      const { total, errors } = valuesT3(...x);
      const vs = Object.values(errors).map((v) => `${v}`);
      return (
        (vs.includes(`${total}`) && "오류의 값이 정답과 같음") ||
        (new Set(vs).size !== vs.length && "오류의 값이 서로 같음")
      );
    },
    count: 10,
    twin: (...x) => twinT3(...x),
    same: (...x) => [`cycles:${twinT3(...x)}`],
    // 묶음 C 에 더하는 판단은 «둘째 수가 첫째의 순환에 있는가» — 빼면 둘째 수를 앞 순환에 든 수로 보아 그 수만 더한다
    drop: (...x) => `$${tex(valuesT3(...x).errors.oneCycle)}$`,
  },
  make(...x) {
    const { p, q, cp, cq, all, total, errors: e } = valuesT3(...x);
    const [p1, p2] = [cp[1]!, cp[2]!];
    const [q1, q2] = [cq[1]!, cq[2]!];
    const f = (v: R) =>
      `\\dfrac{1}{1-${v[0] < 0 ? `\\left(${tex(v)}\\right)` : tex(v)}}`;
    const list = (xs: readonly R[]) => xs.map((v) => `$${tex(v)}$`).join(", ");
    const letter = `$x$에서 시작하면 규칙을 쓸 때마다 $\\dfrac{1}{1-x}$, $\\dfrac{x-1}{x}$를 거쳐 $x$로 되돌아옴을 문자로 보여도 된다`;
    const rows: [string, string, string, string][] = [
      [
        `$${tex(p)}\\in A$이므로 $${f(p)}=${tex(p1)}$, $${f(p1)}=${tex(p2)}$에서 $${tex(p1)}\\in A$, $${tex(p2)}\\in A$이다.`,
        `$${tex(p)}$에 규칙을 되풀이해 썼으나 값의 계산이 틀렸다.`,
        `${letter}. 둘째 수 $${tex(q)}$에서 시작해도 된다.`,
        `규칙을 한 번만 써서 $${tex(p)}$, $${tex(p1)}$, $${tex(q)}$, $${tex(q1)}$만 원소로 보았다(답 $${tex(e.stop)}$).`,
      ],
      [
        `$${f(p2)}=${tex(p)}$로 처음 수로 되돌아오므로 $${tex(p)}$에서 생기는 원소는 ${list(cp)}의 세 개이다.`,
        `순환을 구했으나 되돌아옴의 확인이 없거나 틀렸다.`,
        `${letter}.`,
        `되돌아온 처음 수를 새 원소로 보아 $${tex(p)}$와 $${tex(q)}$를 한 번씩 더 셌다(답 $${tex(e.backAgain)}$).`,
      ],
      [
        `주어진 $${tex(q)}$는 ${list(cp)} 가운데 어느 것도 아니므로 새 순환을 만든다.`,
        `$${tex(q)}$가 앞의 순환에 없음을 보았으나 그 판단의 근거가 없거나 틀렸다.`,
        `$${tex(q)}$의 순환을 먼저 구해 앞의 순환과 겹치는 수가 없음을 보여도 된다.`,
        `$${tex(q)}$를 앞의 순환에 든 수로 보아 $${tex(q)}$만 더했다(답 $${tex(e.oneCycle)}$).`,
      ],
      [
        `$${f(q)}=${tex(q1)}$, $${f(q1)}=${tex(q2)}$이고 다시 $${tex(q)}$로 돌아오므로 원소는 ${list(all)}의 여섯 개이다.`,
        `둘째 순환을 구했으나 값의 계산이 틀렸다.`,
        `$${tex(q)}$에 규칙을 두 번 쓴 값은 $\\dfrac{x-1}{x}$에 $x=${tex(q)}$를 넣어 구해도 된다.`,
        `$${tex(q1)}$에 규칙을 쓴 값의 부호를 틀려 $${tex(mul([-1, 1], q2))}$로 보았다(답 $${tex(e.sign)}$).`,
      ],
      [
        `구하는 합은 $${tex(sumR(cp))}+${sumR(cq)[0] < 0 ? `\\left(${tex(sumR(cq))}\\right)` : tex(sumR(cq))}=${tex(total)}$이다.`,
        `두 순환의 합을 세웠으나 계산이 틀렸다.`,
        `여섯 수를 통분하여 한 번에 더해도 된다.`,
        `원소의 합 대신 곱을 구했다(답 $${tex(e.product)}$).`,
      ],
    ];
    return {
      branch: "다른 순환",
      slots: [tex(p), tex(q)],
      answer: `$${tex(total)}$`,
      steps: rows as [string, string, string, string][],
    };
  },
  check(slots) {
    const read = (s: unknown): R => {
      const t = String(s).replace(/\s/g, "");
      const m = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
      if (m) return norm([(m[1] ? -1 : 1) * Number(m[2]), Number(m[3])]);
      need(/^-?\d+$/.test(t), "주어진 수를 읽지 못했다");
      return [Number(t), 1];
    };
    const [p, q] = [read(slots[0]), read(slots[1])];
    // 규칙을 닫힐 때까지 되풀이한다
    const set: R[] = [p];
    if (!inR(set, q)) set.push(q);
    for (let grew = true; grew;) {
      grew = false;
      for (const v of [...set]) {
        need(v[0] !== 0 && v[0] !== v[1], "0 또는 1 이 원소가 된다");
        const w = fT3(v);
        if (!inR(set, w)) {
          set.push(w);
          grew = true;
        }
      }
    }
    need(set.length === 3 || set.length === 6);
    const total = sumR(set);
    const c = cycleT3(p);
    const nq = cycleT3(q);
    const r = (v: R) => num(v[0], v[1]);
    return res(
      r(total),
      [r(c[1]!), r(c[2]!)],
      [r(p)],
      [r(q)],
      set.length === 3 ? c.map(r) : [r(nq[1]!), r(nq[2]!)],
      set.length === 3 ? [r(total)] : [r(total)],
    );
  },
});
