/**
 * HC20207 M1 — A={p, q, a²}, B={q, b+e, a+d} 에서 A∩B={q, t} 와 A△B={p, u} 가 함께 주어질 때 정수 a, b 와 a+b 를
 * 구하는 과정(심화하 서술형 · 묶음 L — 검토 HC20207a 나-7 로 심화중에서 내림). t=s², d=u+s.
 * A∩B 에서 t 는 A 의 원소이므로 a²=t, a=±s. a=s 이면 a+d=u+2s 라 B 에 u 가 들 자리가 없다 — A∩B 만 맞추고
 * A△B 에 되넣으면 버려진다. a=−s 이면 a+d=u 이고, A∩B 의 t 가 B 에 들려면 b+e=t 다.
 *
 * H4 와 다른 판단: 조건이 둘이라 한 조건(A∩B)으로 후보를 구하고 다른 조건(A△B)으로 걸러 낸다.
 * 남는 꼴은 하나다(음의 근만 남음 — 양의 근이 남으면 «양수 근만»으로도 정답이 된다). 그래서 판단이 같은 다섯에서 멈춘다.
 * 기준마다의 흔한 오류(양수 근만 · 한 조건만 되넣음 · b+e=t 를 b=t+e 로 옮김)는 끝까지 이어 정답과 다른 수다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { SUBSET } from "./pre";
import { norm, rosterTex, sym } from "./sets";

/** [s, u, e, p, q] */
type A = [number, number, number, number, number];
const SQUARE = new Set([0, 1, 4, 9, 16, 25, 36, 49, 64, 81, 100]);
export function partsM1(s: number, u: number, e: number) {
  const t = s * s;
  const d = u + s;
  const w = s + d;
  const b = t - e;
  const value = -s + b;
  return {
    t,
    d,
    w,
    b,
    value,
    errors: {
      // 기준 1: 양수 근만 — a=s 와 A∩B 로 구한 b
      root: s + b,
      // 기준 2: 한 조건(A∩B)만 되넣어 두 순서쌍을 다 남김 — 두 값의 합
      oneCond: s + b + value,
      // 기준 3: b+e=t 를 b=t+e 로 옮김
      move: -s + t + e,
    },
  };
}
/** 발문의 아홉 수에서 정수 a, b 를 하나씩 넣어 본 a+b — 순서쌍이 하나일 때만 */
export function solveM1([p, q, q2, e, d, i1, i2, s1, s2]: readonly number[]) {
  const cap = norm([i1, i2]).join();
  const sd = norm([s1, s2]).join();
  const found: number[] = [];
  // b+e 가 발문의 어느 수와도 다르면 그 값은 모두 같은 꼴이다 — 대표 하나(1000)로 본다. 그것이 맞으면 b 가 끝없이 많다.
  const FAR = 1000;
  // a² 은 A 의 원소라 A∩B 나 A△B 의 원소이거나 p, q 다 — 발문의 수인 a 만 본다
  const given = new Set([p, q, q2, i1, i2, s1, s2]);
  for (let a = -40; a <= 40; a += 1) {
    if (!given.has(a * a)) continue;
    for (const x of new Set([p, q, q2, i1, i2, s1, s2, a * a, a + d, FAR])) {
      const A = norm([p, q, a * a]);
      const B = norm([q2, x, a + d]);
      if (A.length < 3 || B.length < 3) continue;
      if (A.filter((y) => B.includes(y)).join() !== cap) continue;
      if (sym(A, B).join() !== sd) continue;
      need(x !== FAR, "b 가 끝없이 많다");
      found.push(a + x - e);
    }
  }
  need(found.length === 1, "순서쌍이 하나가 아니다");
  return found[0]!;
}
const slotsOf = (s: number, u: number, e: number, p: number, q: number) => {
  const m = partsM1(s, u, e);
  return [p, q, q, e, m.d, ...norm([q, m.t]), ...norm([p, u])];
};

export const symdiffTwoConditions = spec<A>({
  key: "symdiff-two-conditions",
  format: "서술형",
  difficulty: "심화하",
  title: "교집합과 대칭차집합이 함께 주어질 때 문자 둘",
  ability: "reasoning",
  plan: "A∩B 로 a² 의 값을 정해 a 의 후보를 구하고, 후보마다 B 의 원소를 맞추어 b 를 구한 뒤 A△B 에 되넣어 맞지 않는 후보를 버린다.",
  why: "조건이 둘이면 한 조건으로 구한 후보가 다른 조건을 어길 수 있다 — 두 조건에 모두 되넣어야 한다.",
  concepts: [6],
  pre: [SUBSET],
  bundle: "L",
  prompt:
    "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 두 집합 $A=\\{@, @, a^2\\}$, $B=\\{@, b+@, a+@\\}$에 대하여 $A\\cap B=\\{@, @\\}$, $A\\triangle B=\\{@, @\\}$일 때, 정수 $a$, $b$에 대하여 $a+b$의 값을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain: "s 는 2 ~ 4(t=s²), u 는 2 ~ 16, p · q 는 2 ~ 12, e 는 1 ~ 7",
    when: "p · q · t · u · u+2s 가 서로 다르다 · 순서쌍이 하나다 · 기준마다의 오류가 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "음의 근만 남음",
    load: "후보 둘",
    each: () => {
      const out: A[] = [];
      for (let s = 2; s <= 4; s += 1)
        for (let u = 2; u <= 16; u += 1)
          for (let e = 1; e <= 7; e += 1)
            for (let p = 2; p <= 14; p += 1)
              for (let q = 2; q <= 14; q += 1) out.push([s, u, e, p, q]);
      const h = ([s, u, e, p, q]: A) =>
        (s * 7 + u * 11 + e * 13 + p * 5 + q * 3) % 41;
      // s 마다 따로 늘어놓고 번갈아 꺼낸다(한 s 로 몰리지 않게)
      const lanes = [2, 3, 4].map((s) =>
        out.filter((x) => x[0] === s).sort((x, y) => h(x) - h(y)),
      );
      return lanes[0]!.flatMap((_, i) =>
        lanes.map((l) => l[i]).filter((x): x is A => !!x),
      );
    },
    test: (s, u, e, p, q) => {
      const m = partsM1(s, u, e);
      if (new Set([p, q, m.t, u, m.w]).size < 5) return "원소가 겹침";
      if (SQUARE.has(p) || SQUARE.has(q)) return "제곱수";
      if (m.b === 0 || m.value === 0) return "0";
      if (Object.values(m.errors).includes(m.value))
        return "오류가 정답과 같음";
      const nine = slotsOf(s, u, e, p, q);
      let v: number;
      try {
        v = solveM1(nine);
      } catch {
        return "순서쌍";
      }
      if (v !== m.value) return "검산과 다름";
      const same = nine.some((_, i) => {
        try {
          return solveM1(nine.map((x, j) => (i === j ? x + 1 : x))) === m.value;
        } catch {
          return false;
        }
      });
      return same && "수 하나를 바꾸어도 같음";
    },
    // 갈래가 하나라 고르는 쪽이 절반(다섯)에서 멈춘다
    count: 10,
    twin: (s, _u, e) => `${s}:${e}`,
    // 답을 정하는 값(a² · a 에 더한 수 · 버릴 값 · 남는 값)이 같으면 같은 문항이다(검토 HC20207a 나-4 · 209 · 211 · 212)
    same: (s, u, e) => [`M1:${s}:${e}`, `M1u:${s}:${partsM1(s, u, e).d}`],
    // 묶음 L 의 바탕(후보 구하기)만 하고 A△B 에 되넣지 않은 답
    drop: (s, u, e) => `$${partsM1(s, u, e).errors.oneCond}$`,
    audit: (s, u, e) => {
      const m = partsM1(s, u, e);
      for (const [name, v] of Object.entries(m.errors))
        if (v === m.value) return `오류 «${name}»의 수가 정답과 같다`;
      // B 를 먼저 정한 풀이가 버리는 a(a+d=t 의 근)의 제곱이 t 이면 그 풀이의 까닭이 서지 않는다
      if ((m.t - m.d) ** 2 === m.t)
        return "B 를 먼저 정한 풀이에서 버릴 값이 서지 않는다";
      return false;
    },
  },
  make(s, u, e, p, q) {
    const m = partsM1(s, u, e);
    const E = m.errors;
    const A = norm([p, q, m.t]);
    const Bs = norm([q, m.t, m.w]);
    const Bn = norm([q, m.t, u]);
    return {
      branch: "음의 근만 남음",
      slots: slotsOf(s, u, e, p, q),
      answer: `$${m.value}$`,
      steps: [
        `$A\\cap B=${rosterTex(norm([q, m.t]))}$이므로 $${m.t}$은 $A$의 원소이고, $A$의 원소 가운데 $${p}$, $${q}$가 아닌 것은 $a^2$이다.`,
        [
          `$a^2=${m.t}$이므로 $a=${s}$ 또는 $a=${-s}$이다.`,
          "",
          `$B=${rosterTex(Bn)}$임을 먼저 보이고 $a+${m.d}$가 $${m.t}$ 또는 $${u}$임을 보여도 된다.`,
          `$a=${s}$만 구했다(답 $${E.root}$).`,
          undefined,
          { points: 1, evidence: `$a=${s}$, $a=${-s}$` },
        ],
        [
          `$a=${s}$이면 $a+${m.d}=${m.w}$이다. $${m.t}$이 $B$에 들려면 $b+${e}=${m.t}$이다. 이때 $B=${rosterTex(Bs)}$, $A\\triangle B=${rosterTex(sym(A, Bs))}$이므로 $a=${s}$는 버린다.`,
          `$a=${s}$일 때 $B$는 구했으나 $A\\triangle B$와 견주지 않았다.`,
          `$B$를 먼저 정했으면 $a+${m.d}=${m.t}$에서 $a=${m.t - m.d}$를 얻고 $a^2=${(m.t - m.d) ** 2}$이 $A\\cap B$에 맞지 않아 버려도 된다.`,
          `$A\\cap B$만 확인하고 $a=${s}$도 남겼다(답 $${E.oneCond}$).`,
          undefined,
          { points: 2, evidence: `$a+${m.d}=${m.w}$와 버린 까닭` },
        ],
        [
          `$a=${-s}$이면 $a+${m.d}=${u}$이다. $${m.t}$이 $B$에 들려면 $b+${e}=${m.t}$, 곧 $b=${m.b}$이다. 이때 $A=${rosterTex(A)}$, $B=${rosterTex(Bn)}$이므로 $A\\cap B=${rosterTex(norm([q, m.t]))}$, $A\\triangle B=${rosterTex(norm([p, u]))}$이다.`,
          "두 조건 가운데 하나만 되넣어 확인했다.",
          "$B$를 먼저 정했으면 $B$의 원소와 견주어도 된다.",
          `$b=${m.t}+${e}$로 옮겼다(답 $${E.move}$).`,
          undefined,
          { points: 2, evidence: `$b=${m.b}$와 두 조건의 확인` },
        ],
        `따라서 $a=${-s}$, $b=${m.b}$이고 $a+b=${m.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 9);
    const [p, q, , , d, i1, i2] = v;
    // A∩B 에서 상수가 아닌 원소가 a² 의 값이다
    const t = [i1, i2].find((x) => x !== p && x !== q);
    need(t !== undefined);
    const s = Math.round(Math.sqrt(t!));
    need(s * s === t);
    return res(solveM1(v), [s], [s + d], [solveM1(v) + s]);
  },
});
