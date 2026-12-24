/**
 * HC20203 H4 — n(A)=3 이고 A={p, a+r, s}=B={b, p, a²+ua+w} 일 때 가능한 모든 a+b 의 값의 합을 서술한다(심화하
 * 서술형 · 묶음 L). b 와 a²+ua+w 가 a+r 와 s 에 어떻게 대응하는지 두 경우로 나누고, 후보를 되넣어 A 의 원소가
 * 셋인지 본다(a+r=p 가 되는 후보를 버린다).
 *
 * B4 와 가른다: B4 는 짝이 하나로 정해지지만 여기서는 대응이 둘이고 되넣기가 든다.
 * 같은 문항: a 를 평행이동한 것 · 버리는 후보만 다른 것 — 열쇠는 후보끼리의 간격과 어느 경우의 후보인지.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 합이 된다(`audit`).
 */
import { E, int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { signed, sum, sumTex } from "./sets";

/** [p, r, s, α1, α2] — 경우 (ⅰ) a²+ua+w=s 의 두 근이 α1<α2 */
type A = [number, number, number, number, number];
const sq = (v: number) => {
  const k = Math.round(Math.sqrt(v));
  return v > 0 && k * k === v ? k : undefined;
};
/** a²+ua+c (계수 1 은 숨기고 0 인 항은 뺀다) */
export const poly = (u: number, c: number) =>
  `a^2${u === 0 ? "" : u === 1 ? "+a" : u === -1 ? "-a" : `${signed(u)}a`}${c === 0 ? "" : signed(c)}`;
const fac = (z: number) => (z === 0 ? "a" : `(a${signed(-z)})`);
export function solveH4(p: number, r: number, s: number, a1: number, a2: number) {
  const u = -(a1 + a2);
  const w = s + a1 * a2;
  // (ⅱ) a²+ua+w=a+r → a²+(u−1)a+(w−r)=0
  const d = sq((u - 1) ** 2 - 4 * (w - r));
  if (d === undefined || (u - 1 + d) % 2) return undefined;
  const one = [a1, a2];
  const two = [(1 - u - d) / 2, (1 - u + d) / 2];
  const pairs = [
    ...one.map((a) => ({ a, b: a + r, from: 1 })),
    ...two.map((a) => ({ a, b: s, from: 2 })),
  ];
  const ok = pairs.filter(({ a }) => a + r !== p && a + r !== s);
  const bad = pairs.filter((x) => !ok.includes(x));
  return { u, w, one, two, pairs, ok, bad };
}
/** 후보를 가장 작은 것에서 잰 간격과 경우 — a 를 평행이동한 것 · 버리는 후보만 다른 것은 같다 */
function shapeH4(p: number, r: number, s: number, a1: number, a2: number) {
  const h = solveH4(p, r, s, a1, a2)!;
  const lo = Math.min(...h.pairs.map(({ a }) => a));
  return h.pairs.map(({ a, from }) => `${a - lo}${from}`).join(",");
}
/** 두 일차식의 곱 — «a» 를 앞에 둔다(«a(a+1)») */
const prod = (x: number, y: number) => (y === 0 ? `${fac(y)}${fac(x)}` : `${fac(x)}${fac(y)}`);
const total = (xs: readonly { a: number; b: number }[]) => sum(xs.map(({ a, b }) => a + b));
export function errorsH4(p: number, r: number, s: number, a1: number, a2: number) {
  const h = solveH4(p, r, s, a1, a2)!;
  const keep = (xs: typeof h.pairs) => total(xs.filter((x) => h.ok.includes(x)));
  return {
    // 기준 1: 경우 (ⅱ)를 빠뜨림
    cases: keep(h.pairs.filter((x) => x.from === 1)),
    // 기준 2: 경우마다 근을 작은 것 하나씩만 구함
    root: keep([h.pairs[0], h.pairs[2]]),
    // 기준 3: n(A)=3 을 보지 않아 후보를 버리지 않음
    back: total(h.pairs),
    // 기준 4: a 의 값만 더함
    total: sum(h.ok.map(({ a }) => a)),
  };
}

export const equalSetsCases = spec<A>({
  key: "equal-sets-cases",
  format: "서술형",
  difficulty: "심화하",
  title: "서로 같은 두 집합 — 원소의 대응이 둘인 경우",
  ability: "reasoning",
  plan: "B 의 두 원소 b, a²+ua+w 가 A 의 a+r, s 와 짝지어지는 두 경우로 나누어 풀고, 후보마다 A 의 원소가 셋인지 되넣어 본다.",
  why: "원소의 대응을 두 경우로 빠짐없이 나누고, 경우마다 이차방정식을 푼 뒤 n(A)=3 으로 후보를 버리는 판단이 이어진다.",
  concepts: [3, 8],
  pre: [],
  bundle: "L",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, a+@, @\\}$, $B=\\{b, @, a^2+@a+@\\}$에 대하여 $n(A)=3$이고 $A=B$이다. 이를 만족시키는 두 실수 $a$, $b$의 모든 순서쌍 $(a, b)$에 대하여 $a+b$의 값을 모두 더한 값을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain: "경우 (ⅰ)의 두 근 −3 ~ 4, s 는 −2 ~ 6, r 은 0 이 아닌 −3 ~ 3, p 는 −3 ~ 6",
    when: "두 경우의 근이 모두 정수이고 네 후보가 서로 다르다. a+r=p 가 되는 후보가 하나뿐(a+r=s 인 후보는 없다). a²+ua+w 의 일차항 · 상수항이 0 이 아니다. 흔한 오류마다 합이 정답과 다르다.",
    branch: "버리는 후보가 경우 (ⅰ) / 경우 (ⅱ)",
    load: "이차방정식 둘",
    each: () => {
      const out: A[] = [];
      for (let a1 = -3; a1 <= 4; a1 += 1)
        for (let a2 = a1 + 1; a2 <= 4; a2 += 1)
          for (const s of [-2, 1, 3, 5, 6])
            for (const r of [1, -1, 2, -2, 3])
              for (const p of [-3, 0, 2, 4, 6]) out.push([p, r, s, a1, a2]);
      return out;
    },
    test: (p, r, s, a1, a2) => {
      if (p === s) return "수가 맞지 않음";
      const h = solveH4(p, r, s, a1, a2);
      if (!h) return "근이 정수가 아님";
      if (!h.u || !h.w) return "계수가 0";
      if (new Set(h.pairs.map(({ a }) => a)).size !== 4) return "후보가 겹침";
      if (h.bad.length !== 1 || h.bad[0].a + r !== p) return "버리는 후보가 하나가 아님";
      const right = total(h.ok);
      if (Math.abs(right) > 40 || right === 0) return "합이 크거나 0";
      // «a+b 의 값의 합»은 서로 다른 값을 더한다 — 순서쌍마다 더한 것과 갈리지 않게 값이 겹치는 것은 쓰지 않는다
      if (new Set(h.ok.map(({ a, b }) => a + b)).size !== h.ok.length) return "a+b 의 값이 겹침";
      return Object.entries(errorsH4(p, r, s, a1, a2)).find(([, v]) => v === right)?.[0] ?? false;
    },
    count: 10,
    // 이차식과 후보가 같고 버리는 후보만 다른 것은 같은 문항이다(재검토 4) — 열쇠에 버리는 자리를 넣지 않는다
    twin: (p, r, s, a1, a2) => shapeH4(p, r, s, a1, a2),
    same: (p, r, s, a1, a2) => [`L:eqcases:${shapeH4(p, r, s, a1, a2)}`],
    // 되넣지 않은 합
    drop: (p, r, s, a1, a2) => total(solveH4(p, r, s, a1, a2)!.pairs),
    audit: (p, r, s, a1, a2) => {
      const right = total(solveH4(p, r, s, a1, a2)!.ok);
      for (const [name, v] of Object.entries(errorsH4(p, r, s, a1, a2)))
        if (v === right) return `오류 «${name}»의 합이 정답과 같다`;
      return false;
    },
  },
  make(p, r, s, a1, a2) {
    const h = solveH4(p, r, s, a1, a2)!;
    const e = errorsH4(p, r, s, a1, a2);
    const v = total(h.ok);
    const [x] = h.bad;
    const q = poly(h.u, h.w);
    const ar = `a${signed(r)}`;
    const pairTex = (y: { a: number; b: number }) => `(${y.a}, ${y.b})`;
    return {
      branch: x.from === 1 ? "버리는 후보가 경우 (ⅰ)" : "버리는 후보가 경우 (ⅱ)",
      slots: [p, r, s, p, h.u, h.w],
      answer: `$${v}$`,
      steps: [
        [
          `$${p}$는 두 집합에 함께 있으므로, $n(A)=3$이고 $A=B$이면 $B$의 나머지 원소 $b$, $${q}$는 $A$의 나머지 원소 $${ar}$, $${s}$와 하나씩 같다. 따라서 (ⅰ) $${q}=${s}$, $b=${ar}$ 또는 (ⅱ) $${q}=${ar}$, $b=${s}$이다.`,
          "두 경우로 나누었으나 한 경우의 대응을 잘못 세웠다.",
          `$b$가 $${ar}$인 경우와 $${s}$인 경우로 나누어도 된다.`,
          `(ⅱ)의 경우를 빠뜨렸다(답 $${e.cases}$).`,
          undefined,
          { points: 2, evidence: `(ⅰ) $b=${ar}$, (ⅱ) $b=${s}$의 두 경우` },
        ],
        [
          `(ⅰ) $${poly(h.u, h.w - s)}=0$에서 $${prod(a1, a2)}=0$이므로 $a=${a1}$ 또는 $a=${a2}$이다. (ⅱ) $${poly(h.u - 1, h.w - r)}=0$에서 $${prod(h.two[0], h.two[1])}=0$이므로 $a=${h.two[0]}$ 또는 $a=${h.two[1]}$이다.`,
          "두 경우의 방정식을 세웠으나 근을 하나 빠뜨렸다.",
          "근의 공식으로 풀어도 된다.",
          `경우마다 작은 근 하나씩만 구했다(답 $${e.root}$).`,
          undefined,
          { points: 2, evidence: `후보 $a=${h.pairs.map(({ a }) => a).join(", ")}$` },
        ],
        [
          `$a=${x.a}$이면 $${ar}=${x.a}${signed(r)}=${x.a + r}$이 되어 $A=\\{${[p, s].sort((m, n) => m - n).join(", ")}\\}$이므로 $n(A)=3$이 아니다. 이 값은 버린다. 나머지 후보에서는 $A$의 원소가 셋이고, 순서쌍 $(a, b)$는 ${h.ok.map((y) => `$${pairTex(y)}$`).join(", ")}이다.`,
          "후보를 되넣어 보았으나 버릴 후보를 잘못 골랐다.",
          "후보마다 두 집합을 원소나열법으로 나타내 견주어도 된다.",
          `$n(A)=3$인지 보지 않아 후보를 버리지 않았다(답 $${e.back}$).`,
          undefined,
          { points: 3, evidence: `$a=${x.a}$이면 $n(A)=3$이 아님` },
        ],
        [
          `구하는 합은 $${sumTex(h.ok.map(({ a, b }) => a + b))}=${v}$이다.`,
          "",
          "순서쌍마다 $a+b$를 구해 차례로 더해도 된다.",
          `$a$의 값만 더했다(답 $${e.total}$).`,
          undefined,
          { points: 1, evidence: `$${sumTex(h.ok.map(({ a, b }) => a + b))}=${v}$` },
        ],
        `따라서 구하는 합은 $${v}$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, r, s, p2, u, w] = slots.map(int);
    need(p === p2 && p !== s);
    // 두 대응의 이차방정식이 실근을 가지면 정수인지 판별식으로 보고, 정수 a 를 모두 넣어 본다
    for (const disc of [u * u - 4 * (w - s), (u - 1) ** 2 - 4 * (w - r)])
      if (disc >= 0) need(Number.isInteger(Math.sqrt(disc)), "정수가 아닌 근");
    const q = (a: number) => a * a + u * a + w;
    const found: { a: number; b: number }[] = [];
    const cand: number[] = [];
    for (const a of range(-40, 40))
      for (const b of [a + r, s]) {
        if (q(a) === s || q(a) === a + r) if (!cand.includes(a)) cand.push(a);
        const A = new Set([p, a + r, s]);
        const B = new Set([b, p, q(a)]);
        if (A.size === 3 && B.size === 3 && [...A].every((v) => B.has(v)) && !found.some((f) => f.a === a && f.b === b))
          found.push({ a, b });
      }
    need(found.length >= 1);
    const t = found.reduce((m, { a, b }) => m + a + b, 0);
    const dropped = cand.filter((a) => !found.some((f) => f.a === a));
    return res(t, [E(`a+(${r})`), s], [...cand], dropped.map((a) => a + r), [t]);
  },
});
