/**
 * HC20207 T2 — A={p, q, a+d}, B={q, a²}, C={p, r} 에서 (A△B)△C={e, r} 일 때 모든 정수 a 의 값의 합을 구하는 과정
 * (심화중 서술형 · 묶음 S — 검토 HC20207a 나-7 로 심화상에서 내림).
 * 얽힘 하나: (A△B)△C 는 홀수 개의 집합에 든 원소의 집합이다 — p 는 A, C 에, q 는 A, B 에 들어 빠지고 r 은 C 에만 들어 남는다.
 * 그래서 e 는 A 의 a+d 이거나 B 의 a² 이다(경우 둘). 얽힘 둘: 구한 a 를 되넣으면 a+d · a² 이 p, q 와 겹쳐 집합이 바뀌므로
 * 세 집합을 다시 세어 확인해야 한다. e=s², d 는 s 나 −s 에 더해 p 나 q 가 되도록 고른다.
 *
 * H4 와 다른 판단: H4 는 두 집합의 △ 에서 한쪽에만 든 원소를 보고, 이 유형은 세 집합에서 «든 집합의 수의 홀짝»으로 상수가
 * 빠지는지를 본다(설계표는 묶음 S · L — 칸이 하나라 첫 판단인 S 에 둔다). 같은 문항: (s, d, 경우 1 이 남는가) 가 같은 것.
 * 기준마다의 흔한 오류(a+d=e 를 a=e+d 로 옮김 · a²=e 에서 양수 근만 · 되넣지 않음)는 끝까지 이어 정답과 다른 수다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { norm, rosterTex, sum, sumTex, sym } from "./sets";

/** 수 뒤의 «은 · 는»(끝자리를 읽는 소리로) */
const topic = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "는" : "은";
/** [s, d, p, q, r] */
type A = [number, number, number, number, number];
const SQUARE = new Set([0, 1, 4, 9, 16, 25, 36, 49, 64, 81, 100]);
const setsT2 = (a: number, d: number, p: number, q: number, r: number) => ({
  A: norm([p, q, a + d]),
  B: norm([q, a * a]),
  C: norm([p, r]),
});
const resultOf = (a: number, d: number, p: number, q: number, r: number) => {
  const t = setsT2(a, d, p, q, r);
  return sym(sym(t.A, t.B), t.C);
};
export function partsT2(s: number, d: number, p: number, q: number, r: number) {
  const e = s * s;
  const want = norm([e, r]);
  const fits = (a: number) => resultOf(a, d, p, q, r).join() === want.join();
  const c1 = e - d;
  const cands = norm([c1, s, -s]);
  const keep = cands.filter(fits);
  const valid = (xs: readonly number[]) => sum(norm(xs).filter(fits));
  return {
    e,
    want,
    c1,
    cands,
    keep,
    value: sum(keep),
    errors: {
      move: valid([e + d, s, -s]),
      root: valid([c1, s]),
      noCheck: sum(cands),
    },
  };
}
/** 발문의 여덟 수 [A 의 p, q, d · B 의 q · C 의 p, r · 결과 둘] 에서 정수 a 를 하나씩 넣어 본 합 */
function hitsT2([p, q, d, q2, p2, r, w1, w2]: readonly number[]) {
  const want = norm([w1!, w2!]).join();
  const hits: number[] = [];
  for (let a = -40; a <= 40; a += 1) {
    const A = norm([p!, q!, a + d!]);
    const B = norm([q2!, a * a]);
    const C = norm([p2!, r!]);
    if (sym(sym(A, B), C).join() === want) hits.push(a);
  }
  return hits;
}
const solveT2 = (v: readonly number[]) => hitsT2(v).reduce((s, a) => s + a, 0);
const slotsOf = (s: number, d: number, p: number, q: number, r: number) => [
  p,
  q,
  d,
  q,
  p,
  r,
  ...norm([s * s, r]),
];

export const threeSymdiffLetters = spec<A>({
  key: "three-symdiff-letters",
  format: "서술형",
  difficulty: "심화중",
  title: "세 집합의 대칭차집합에서 문자 원소 정하기",
  ability: "reasoning",
  plan: "(A△B)△C 를 홀수 개의 집합에 든 원소로 읽어 상수 가운데 빠지는 것과 남는 것을 가르고, e 가 a+d 인지 a² 인지로 경우를 나누어 a 의 후보를 구한 뒤 되넣어 확인한다.",
  why: "△ 를 두 번 하면 두 번 든 원소는 빠지고 한 번 든 원소만 남는다 — 되넣으면 문자 원소가 상수와 겹쳐 든 집합의 수가 바뀔 수 있다.",
  concepts: [6, 7],
  pre: [],
  bundle: "S",
  prompt:
    "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 세 집합 $A=\\{@, @, a+@\\}$, $B=\\{@, a^2\\}$, $C=\\{@, @\\}$에 대하여 $(A\\triangle B)\\triangle C=\\{@, @\\}$일 때, 모든 정수 $a$의 값의 합을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "s 는 2 ~ 5(e=s²), p · q · r 는 2 ~ 20, d 는 ±s 에 더해 p 나 q 가 되는 1 이상의 수",
    when: "p · q · r · e 가 서로 다르다 · 후보 셋이 서로 다르고 버리는 값과 남는 값이 있다 · 기준마다의 오류가 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch:
      "경우 1 의 값이 남음 / 버림(버리는 쪽은 오류가 정답과 같아 걸러진다)",
    load: "후보 셋",
    each: () => {
      const out: A[] = [];
      for (let s = 2; s <= 5; s += 1)
        for (let p = 2; p <= 20; p += 1)
          for (let q = 2; q <= 20; q += 1)
            for (let r = 2; r <= 20; r += 1)
              for (const target of [p, q])
                for (const sg of [1, -1]) {
                  const d = target - sg * s;
                  if (d >= 1) out.push([s, d, p, q, r]);
                }
      const h = ([s, d, p, q, r]: A) =>
        ((s * 31 + d * 17 + p * 13 + q * 7 + r * 3 + 5) * 2654435761) % 1000003;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (s, d, p, q, r) => {
      const t = partsT2(s, d, p, q, r);
      if (new Set([p, q, r, t.e]).size < 4) return "원소가 겹침";
      if (SQUARE.has(p) || SQUARE.has(r)) return "제곱수";
      if (t.cands.length < 3) return "후보가 겹침";
      if (!t.keep.length || t.keep.length === t.cands.length)
        return "남는 값 · 버리는 값";
      if (t.value === 0) return "합이 0";
      if (Object.values(t.errors).includes(t.value))
        return "오류가 정답과 같음";
      const eight = slotsOf(s, d, p, q, r);
      if (solveT2(eight) !== t.value) return "검산과 다름";
      if (
        eight.some(
          (_, i) =>
            solveT2(eight.map((x, j) => (i === j ? x + 1 : x))) === t.value,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (s, d, p, q, r) => `${s}:${d}:${partsT2(s, d, p, q, r).keep.join()}`,
    same: (s, d, p, q, r) => {
      const t = partsT2(s, d, p, q, r);
      // symdiff-letters-cases 와 나누어 쓰는 열쇠(검토 HC20207a 나-4 · 162 와 242)
      return [
        `T2:${s}:${d}:${t.keep.includes(t.c1) ? 1 : 0}`,
        `HL:${s}:${d}:${t.keep.join()}`,
      ];
    },
    // 묶음 S 의 바탕(홀짝으로 읽기)만 하고 되넣지 않은 답
    drop: (s, d, p, q, r) => `$${partsT2(s, d, p, q, r).errors.noCheck}$`,
    audit: (s, d, p, q, r) => {
      const t = partsT2(s, d, p, q, r);
      for (const [name, v] of Object.entries(t.errors))
        if (v === t.value) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(s, d, p, q, r) {
    const t = partsT2(s, d, p, q, r);
    const E = t.errors;
    const show = (a: number) => {
      const x = setsT2(a, d, p, q, r);
      const got = resultOf(a, d, p, q, r);
      return `$a=${a}$이면 $A=${rosterTex(x.A)}$, $B=${rosterTex(x.B)}$이므로 $(A\\triangle B)\\triangle C=${rosterTex(got)}$${t.keep.includes(a) ? "이다." : `이고, 이는 주어진 집합과 다르므로 $a=${a}$${topic(a)} 버린다.`}`;
    };
    return {
      branch: t.keep.includes(t.c1)
        ? "경우 1 의 값이 남음"
        : "경우 1 의 값을 버림",
      slots: slotsOf(s, d, p, q, r),
      answer: `$${t.value}$`,
      steps: [
        [
          `$(A\\triangle B)\\triangle C$는 홀수 개의 집합에 든 원소의 집합이다. $${p}$는 $A$, $C$에, $${q}$는 $A$, $B$에 들어 빠지고, $${r}$은 $C$에만 들어 남는다. 따라서 $${t.e}$는 $A$의 원소 $a+${d}$이거나 $B$의 원소 $a^2$이다.`,
          "상수 가운데 빠지는 것은 맞게 골랐으나 까닭을 쓰지 않았다.",
          "$A\\triangle B$를 먼저 구한 뒤 $C$와의 대칭차집합을 구해도 된다.",
          "$A\\triangle B$만 구하고 $C$와의 연산을 빠뜨려 조건을 만족시키는 $a$가 없다고 했다.",
          undefined,
          { points: 2, evidence: "든 집합의 수의 홀짝과 빠지는 상수" },
        ],
        [
          `$a+${d}=${t.e}$이면 $a=${t.c1}$이다.`,
          "",
          "두 경우를 나누지 않고 후보를 모두 넣어 보아도 된다.",
          `$a=${t.e}+${d}$로 옮겼다(답 $${E.move}$).`,
          undefined,
          { points: 1, evidence: `$a=${t.c1}$` },
        ],
        [
          `$a^2=${t.e}$이면 $a=${s}$ 또는 $a=${-s}$이다.`,
          "",
          "두 경우를 나누지 않고 후보를 모두 넣어 보아도 된다.",
          `$a=${s}$만 구했다(답 $${E.root}$).`,
          undefined,
          { points: 1, evidence: `$a=${s}$, $a=${-s}$` },
        ],
        [
          `${t.cands.map(show).join(" ")} 남는 $a$의 값은 ${t.keep.map((a) => `$${a}$`).join(", ")}이다.`,
          "되넣어 보았으나 한 값의 $(A\\triangle B)\\triangle C$를 잘못 구했다.",
          "후보마다 원소가 든 집합의 수만 세어도 된다.",
          `구한 값을 되넣어 확인하지 않고 모두 더했다(답 $${E.noCheck}$).`,
          undefined,
          { points: 2, evidence: "후보마다 되넣은 세 집합과 버린 값" },
        ],
        `따라서 구하는 값은 $${sumTex(t.keep)}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 8);
    const [p, q, d, , , r, w1, w2] = v;
    // 결과에서 C 에만 든 상수가 아닌 원소가 e 이고, 그 제곱근을 따로 읽는다
    const e = [w1, w2].find((x) => x !== r && x !== p && x !== q);
    need(e !== undefined);
    const s = Math.round(Math.sqrt(e!));
    // 되넣어 남는 값 가운데 가장 작은 것 — 기준 4 의 «따라서 a 의 값은 …»에 있다
    return res(solveT2(v), [r!], [e! - d!], [s], [Math.min(...hitsT2(v))]);
  },
});
