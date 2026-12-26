/**
 * HC20207 H4 — A={p, q, a+d}, B={q, a², r} 에서 A△B={p, e, r} 일 때 모든 정수 a 의 값의 합을 구하는 과정(심화하 서술형 · 묶음 L).
 * p 는 A 에만, r 은 B 에만, q 는 둘 다에 든다. 그래서 A△B 의 e 는 A 의 a+d 이거나 B 의 a² 이다 — 경우 둘.
 * 경우 1 e=a+d → a=e−d. 경우 2 e=a² → a=±s(e=s²). 구한 값을 되넣어 A△B 가 {p, e, r} 인지 확인하고 아닌 값을 버린다.
 *
 * A4 와 다른 판단: A4 는 a² 이 B 에 드는 식 하나로 정해지고, 이 유형은 «A△B 의 원소가 어느 집합의 원소인가»로 경우가 갈린다.
 * 남는 꼴은 하나뿐이다 — 경우 1 의 값을 버리면 경우 1 을 빠뜨려도, 양의 근이 남으면 «양수 근만»으로도 정답이 되어 거른다.
 * 그래서 판단이 같은 다섯에서 멈춘다(수만 바꾼 문항으로 채우지 않는다). 같은 문항: (s, 부호, d)가 같은 것 — p · q · r 만 다른 것.
 * 기준마다의 흔한 오류(e=a+d 를 a=e+d 로 옮김 · a²=e 에서 양수 근만 · 되넣지 않음)는 끝까지 이어 정답과 다른 수다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { SUBSET } from "./pre";
import { norm, rosterTex, sum, sumTex, sym } from "./sets";

/** 수 뒤의 «은 · 는»(끝자리를 읽는 소리로) */
const topic = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "는" : "은";
/** [s, 남는 부호(1 · −1), q, p, r] — e=s², d=q−σs */
type A = [number, number, number, number, number];
const SQUARE = new Set([0, 1, 4, 9, 16, 25, 36, 49, 64, 81, 100]);
/** 정수 a 를 넣어 A△B 가 주어진 집합인가 */
const fits = (
  a: number,
  p: number,
  q: number,
  d: number,
  r: number,
  want: readonly number[],
) => sym(norm([p, q, a + d]), norm([q, a * a, r])).join() === norm(want).join();
export function partsH4(
  s: number,
  sg: number,
  q: number,
  p: number,
  r: number,
) {
  const e = s * s;
  const d = q - sg * s;
  const want = norm([p, e, r]);
  const c1 = e - d;
  const cands = norm([c1, s, -s]);
  const keep = cands.filter((a) => fits(a, p, q, d, r, want));
  const valid = (xs: readonly number[]) =>
    sum(norm(xs).filter((a) => fits(a, p, q, d, r, want)));
  return {
    e,
    d,
    want,
    c1,
    cands,
    keep,
    drop: cands.filter((a) => !keep.includes(a)),
    value: sum(keep),
    errors: {
      // 기준 1: e=a+d 를 a=e+d 로 옮김
      move: valid([e + d, s, -s]),
      // 기준 2: a²=e 에서 양수 근만
      root: valid([c1, s]),
      // 기준 3: 되넣지 않음
      noCheck: sum(cands),
      // 경우 2 를 빠뜨림 · 경우 1 을 빠뜨림
      only1: valid([c1]),
      only2: valid([s, -s]),
    },
  };
}
/** 발문의 여덟 수 [A 의 p, q, d · B 의 q, r · A△B 의 셋]에서 정수 a 를 하나씩 넣어 본 합 */
function hitsH4([p, q, d, q2, r, ...w]: readonly number[]) {
  const hits: number[] = [];
  for (let a = -40; a <= 40; a += 1) {
    const A = norm([p, q, a + d]);
    const B = norm([q2, a * a, r]);
    const s = [
      ...A.filter((x) => !B.includes(x)),
      ...B.filter((x) => !A.includes(x)),
    ].sort((x, y) => x - y);
    if (s.join() === norm(w).join()) hits.push(a);
  }
  return hits;
}
const solveH4 = (v: readonly number[]) => hitsH4(v).reduce((s, a) => s + a, 0);
const slotsOf = (s: number, sg: number, q: number, p: number, r: number) => {
  const t = partsH4(s, sg, q, p, r);
  return [p, q, t.d, q, r, ...t.want];
};
const PROMPT =
  "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 두 집합 $A=\\{@, @, a+@\\}$, $B=\\{@, a^2, @\\}$에 대하여 $A\\triangle B=\\{@, @, @\\}$일 때, 모든 정수 $a$의 값의 합을 구하는 과정을 서술하시오.";

export const symdiffLettersCases = spec<A>({
  key: "symdiff-letters-cases",
  format: "서술형",
  difficulty: "심화하",
  title: "대칭차집합의 원소가 어느 집합의 원소인지로 경우 나누기",
  ability: "reasoning",
  plan: "A△B 의 원소 가운데 상수가 아닌 것이 A 의 a+d 인지 B 의 a² 인지로 경우를 나누어 a 의 후보를 구하고, 되넣어 A△B 가 주어진 집합과 같은지 확인한다.",
  why: "A△B 에 든 원소는 A, B 가운데 한쪽에만 든다 — 어느 쪽 원소인지로 경우가 갈리고, 되넣으면 두 집합이 바뀌어 A△B 가 달라질 수 있다.",
  concepts: [6],
  pre: [SUBSET],
  bundle: "L",
  prompt: [PROMPT, PROMPT],
  args: [],
  more: {
    domain:
      "s 는 2 ~ 5, q 는 2 ~ 30, d=q∓s 는 1 이상, p 는 2 ~ 20, r 은 경우 1 의 값의 제곱이거나 2 ~ 20",
    when: "p · q · r · s² 이 서로 다르다 · 후보 셋이 서로 다르고 버리는 값이 있다 · 남는 값이 하나 이상 · 기준마다의 오류가 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "경우 1 의 값과 음의 근이 남음",
    load: "후보 셋",
    each: () => {
      const out: A[] = [];
      for (let s = 2; s <= 5; s += 1)
        for (const sg of [1, -1])
          for (let q = 2; q <= 30; q += 1)
            for (let p = 2; p <= 20; p += 1) {
              const c1 = s * s - (q - sg * s);
              const rs = new Set([c1 * c1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13]);
              for (const r of rs) if (r <= 100) out.push([s, sg, q, p, r]);
            }
      const h = ([s, sg, q, p, r]: A) =>
        (s * 7 + sg * 5 + q * 11 + p * 13 + r * 3 + 400) % 37;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (s, sg, q, p, r) => {
      const t = partsH4(s, sg, q, p, r);
      if (t.d < 1) return "d";
      if (new Set([p, q, r, t.e]).size < 4) return "원소가 겹침";
      if (SQUARE.has(p) || SQUARE.has(q)) return "제곱수";
      if (t.cands.length < 3) return "후보가 겹침";
      if (!t.keep.length || !t.drop.length) return "남는 값 · 버리는 값";
      if (t.value === 0) return "합이 0";
      for (const [name, v] of Object.entries(t.errors))
        if (v === t.value) return name;
      const six = slotsOf(s, sg, q, p, r);
      if (solveH4(six) !== t.value) return "검산과 다름";
      if (
        six.some(
          (_, i) =>
            solveH4(six.map((x, j) => (i === j ? x + 1 : x))) === t.value,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    // 갈래가 하나라 고르는 쪽이 절반(다섯)에서 멈춘다
    count: 10,
    twin: (s, sg, q, p, r) => {
      const t = partsH4(s, sg, q, p, r);
      return `${s}:${sg}:${t.d}:${t.keep.includes(t.c1) ? 1 : 0}`;
    },
    same: (s, sg, q, p, r) => {
      const t = partsH4(s, sg, q, p, r);
      // 답을 정하는 값(e 의 제곱근 · 더한 수 · 남는 값)이 같으면 T2 와도 같은 문항이다(검토 HC20207a 나-4 · 162 와 242)
      return [
        `H4:${s}:${sg}:${t.d}:${t.keep.includes(t.c1) ? 1 : 0}`,
        `HL:${s}:${t.d}:${t.keep.join()}`,
      ];
    },
    // 묶음 L 의 바탕(후보 구하기)만 하고 되넣지 않은 답
    drop: (s, sg, q, p, r) => `$${partsH4(s, sg, q, p, r).errors.noCheck}$`,
    audit: (s, sg, q, p, r) => {
      const t = partsH4(s, sg, q, p, r);
      for (const [name, v] of Object.entries(t.errors))
        if (v === t.value) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(s, sg, q, p, r) {
    const t = partsH4(s, sg, q, p, r);
    const e = t.errors;
    const A = (a: number) => norm([p, q, a + t.d]);
    const B = (a: number) => norm([q, a * a, r]);
    const show = (a: number) => {
      const x = sym(A(a), B(a));
      return `$a=${a}$이면 $A=${rosterTex(A(a))}$, $B=${rosterTex(B(a))}$이므로 $A\\triangle B=${rosterTex(x)}$${t.keep.includes(a) ? "이다." : `이고, 이는 주어진 집합과 다르므로 $a=${a}$${topic(a)} 버린다.`}`;
    };
    return {
      branch: "경우 1 의 값과 음의 근이 남음",
      form: 0,
      slots: slotsOf(s, sg, q, p, r),
      answer: `$${t.value}$`,
      steps: [
        `$${p}$은 $A$에만, $${r}$은 $B$에만, $${q}$는 두 집합에 모두 든다. 따라서 $A\\triangle B$의 원소 $${t.e}$는 $A$의 원소 $a+${t.d}$이거나 $B$의 원소 $a^2$이다.`,
        [
          `$a+${t.d}=${t.e}$이면 $a=${t.c1}$이다.`,
          "",
          "두 경우를 나누지 않고 후보를 모두 넣어 보아도 된다.",
          `$a=${t.e}+${t.d}$로 옮겼다(답 $${e.move}$).`,
          undefined,
          { points: 1, evidence: `$a=${t.c1}$` },
        ],
        [
          `$a^2=${t.e}$이면 $a=${s}$ 또는 $a=${-s}$이다.`,
          "",
          "두 경우를 나누지 않고 후보를 모두 넣어 보아도 된다.",
          `$a=${s}$만 구했다(답 $${e.root}$).`,
          undefined,
          { points: 1, evidence: `$a=${s}$, $a=${-s}$` },
        ],
        [
          `${t.cands.map(show).join(" ")} 남는 $a$의 값은 ${t.keep.map((a) => `$${a}$`).join(", ")}이다.`,
          "되넣어 보았으나 한 값의 $A\\triangle B$를 잘못 구했다.",
          "$A\\triangle B$에 들지 않아야 하는 원소가 두 집합에 모두 드는지만 따져도 된다.",
          `구한 값을 되넣어 확인하지 않고 모두 더했다(답 $${e.noCheck}$).`,
          undefined,
          { points: 3, evidence: "후보마다 되넣은 $A$, $B$와 버린 값" },
        ],
        `따라서 구하는 값은 $${sumTex(t.keep)}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 8);
    const [p, q, d, q2, r, ...w] = v;
    // A△B 에서 상수가 아닌 원소(A 의 p, B 의 r, 둘 다의 q 가 아닌 것)와 그 제곱근을 따로 읽는다
    const e = w.find((x) => x !== p && x !== r && x !== q && x !== q2);
    need(e !== undefined);
    const s = Math.round(Math.sqrt(e!));
    // 되넣어 남는 값 가운데 가장 작은 것 — 기준 3 의 «따라서 a 의 값은 …»에 있다
    return res(solveH4(v), [e! - d], [s], [Math.min(...hitsH4(v))]);
  },
});
