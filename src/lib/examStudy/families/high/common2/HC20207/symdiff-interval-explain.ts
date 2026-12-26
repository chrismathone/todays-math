/**
 * HC20207 M6 — A={x | x²+px+q<0}, B={x | a≤x≤b} 에서 A△B 가 두 구간으로 주어질 때 a+b+p+q 를 구하는 과정
 * (심화중 서술형 · 묶음 I).
 * A 는 끝을 포함하지 않는 구간 α<x<β, B 는 끝을 포함하는 구간이다. 그래서 A△B 의 두 구간 가운데 끝이 포함된 것은 B 에만 드는
 * 부분, 끝이 포함되지 않은 것은 A 에만 드는 부분이다 — 끝마다 어느 집합의 끝인지가 정해진다.
 * 꼴 둘: 0 B 가 왼쪽(a<α<b<β) — A△B={c₁≤x≤c₂ 또는 c₃<x<c₄}, a=c₁ · α=c₂ · b=c₃ · β=c₄
 *       1 A 가 왼쪽(α<a<β<b) — A△B={c₁<x<c₂ 또는 c₃≤x≤c₄}, α=c₁ · a=c₂ · β=c₃ · b=c₄
 * α, β 는 x²+px+q=0 의 두 근이라 p=−(α+β), q=αβ(앞 학기 이차부등식).
 *
 * 같은 문항: 꼴과 네 끝의 간격이 같은 것(모두 같은 수만큼 옮긴 것). A5 와 다른 판단: A5 는 반직선 하나의 끝을 정하고, 이 유형은
 * 두 구간의 끝마다 포함 여부로 어느 집합의 끝인지 가른다.
 * 기준마다의 흔한 오류(끝이 포함된 두 수를 B 의 두 끝으로 봄 · a 와 α 를 맞바꿈 · p 의 부호)는 끝까지 이어 정답과 다른 수다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { QUAD_INEQ } from "./pre";
import { signed } from "./sets";

/** [꼴, c₁, c₂, c₃, c₄] */
type A = [number, number, number, number, number];
const ends = (form: number, c: readonly number[]) => {
  const [c1, c2, c3, c4] = c;
  return form === 0
    ? { a: c1!, al: c2!, b: c3!, be: c4! }
    : { al: c1!, a: c2!, be: c3!, b: c4! };
};
const par = (v: number) => (v < 0 ? `(${v})` : `${v}`);
const total = (a: number, b: number, al: number, be: number) =>
  a + b - (al + be) + al * be;
export function partsM6(
  form: number,
  c1: number,
  c2: number,
  c3: number,
  c4: number,
) {
  const e = ends(form, [c1, c2, c3, c4]);
  const value = total(e.a, e.b, e.al, e.be);
  // 끝이 포함된 두 수를 B 의 두 끝으로 봄
  const closed = form === 0 ? [c1, c2] : [c3, c4];
  const open = form === 0 ? [c3, c4] : [c1, c2];
  return {
    ...e,
    value,
    errors: {
      closedB: total(closed[0]!, closed[1]!, open[0]!, open[1]!),
      swap: total(e.al, e.b, e.a, e.be),
      sign: e.a + e.b + (e.al + e.be) + e.al * e.be,
    },
  };
}
/** 주어진 두 구간(꼴)에 든 x 인가 */
const given = (form: number, c: readonly number[], x: number) =>
  form === 0
    ? (c[0]! <= x && x <= c[1]!) || (c[2]! < x && x < c[3]!)
    : (c[0]! < x && x < c[1]!) || (c[2]! <= x && x <= c[3]!);
/** 네 수를 a, b, α, β 에 나누는 모든 방법 가운데 A△B 가 주어진 것과 같은 것의 a+b+p+q — 하나일 때만 */
export function solveM6(form: number, c: readonly number[]) {
  const pts = [...c].sort((x, y) => x - y);
  const probe = [
    pts[0]! - 1,
    ...pts.flatMap((v, i) => [v, i < 3 ? (v + pts[i + 1]!) / 2 : v + 1]),
  ];
  const found = new Set<number>();
  for (const a of c)
    for (const b of c)
      for (const al of c)
        for (const be of c) {
          if (new Set([a, b, al, be]).size !== 4 || a >= b || al >= be)
            continue;
          // A∩B≠∅ — 두 집합에 모두 드는 점이 있다
          if (!probe.some((x) => al < x && x < be && a <= x && x <= b))
            continue;
          const ok = probe.every((x) => {
            const inA = al < x && x < be;
            const inB = a <= x && x <= b;
            return (inA !== inB) === given(form, c, x);
          });
          if (ok) found.add(total(a, b, al, be));
        }
  need(found.size === 1, "답이 하나가 아니다");
  return [...found][0]!;
}
const SET = [
  "\\{x\\mid @\\le x\\le @\\text{ 또는 }@<x<@\\}",
  "\\{x\\mid @<x<@\\text{ 또는 }@\\le x\\le @\\}",
];
const PROMPT = SET.map(
  (s) =>
    `두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 두 집합 $A=\\{x\\mid x^2+px+q<0\\}$, $B=\\{x\\mid a\\le x\\le b\\}$에 대하여 $A\\cap B\\neq\\varnothing$이고 $A\\triangle B=${s}$일 때, 상수 $a$, $b$, $p$, $q$에 대하여 $a+b+p+q$의 값을 구하는 과정을 서술하시오.`,
);

export const symdiffIntervalExplain = spec<A>({
  key: "symdiff-interval-explain",
  format: "서술형",
  difficulty: "심화중",
  title: "대칭차집합의 두 구간에서 끝마다 어느 집합의 끝인지 가르기",
  ability: "reasoning",
  plan: "A 는 끝을 포함하지 않고 B 는 끝을 포함함을 써서 A△B 의 두 구간 가운데 어느 것이 B 에만 · A 에만 드는 부분인지 정하고, 네 끝을 a, b, α, β 에 맞춘 뒤 근과 계수의 관계로 p, q 를 구한다.",
  why: "A△B 의 끝이 포함되는지는 그 끝이 어느 집합의 끝인지에 따라 다르다 — 수의 크기만으로는 네 끝을 두 집합에 나눌 수 없다.",
  concepts: [6],
  pre: [QUAD_INEQ],
  bundle: "I",
  prompt: PROMPT,
  args: [],
  more: {
    domain: "c₁ < c₂ < c₃ < c₄ 는 −5 ~ 9 의 정수(넓이 9 이하)",
    when: "p · q 가 0 이 아니다 · 답이 하나다 · 기준마다의 오류가 정답과 다르다 · 끝 하나를 1 옮기면 값이 달라진다.",
    branch: "B 가 왼쪽 / A 가 왼쪽",
    load: "끝 넷",
    each: () => {
      const out: A[] = [];
      for (const f of [0, 1])
        for (let c1 = -5; c1 <= 9; c1 += 1)
          for (let c2 = c1 + 1; c2 <= 9; c2 += 1)
            for (let c3 = c2 + 1; c3 <= 9; c3 += 1)
              for (let c4 = c3 + 1; c4 <= 9; c4 += 1)
                if (c4 - c1 <= 9) out.push([f, c1, c2, c3, c4]);
      const h = ([f, c1, c2, c3, c4]: A) =>
        ((f * 31 + c1 * 17 + c2 * 13 + c3 * 7 + c4 * 3 + 500) * 2654435761) %
        1000003;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (form, c1, c2, c3, c4) => {
      const t = partsM6(form, c1, c2, c3, c4);
      const p = -(t.al + t.be);
      const q = t.al * t.be;
      if (p === 0 || q === 0) return "p · q 가 0";
      if (Object.values(t.errors).includes(t.value))
        return "오류가 정답과 같음";
      const c = [c1, c2, c3, c4];
      if (solveM6(form, c) !== t.value) return "검산과 다름";
      for (let i = 0; i < 4; i += 1)
        for (const d of [1, -1]) {
          const moved = c.map((x, j) => (i === j ? x + d : x));
          if (
            new Set(moved).size < 4 ||
            moved.some((x, j) => j && x <= moved[j - 1]!)
          )
            continue;
          if (
            partsM6(form, moved[0]!, moved[1]!, moved[2]!, moved[3]!).value ===
            t.value
          )
            return "끝 하나를 옮겨도 같음";
        }
      return false;
    },
    count: 10,
    twin: (form, c1, c2, c3, c4) => `${form}:${c2 - c1}:${c3 - c2}:${c4 - c3}`,
    same: (form, c1, c2, c3, c4) => [
      `M6:${form}:${c2 - c1}:${c3 - c2}:${c4 - c3}`,
    ],
    // 묶음 I 의 바탕(구간을 끝으로 읽기)만 하고 끝의 포함으로 가르지 않아 끝이 포함된 두 수를 B 로 본 답
    drop: (form, c1, c2, c3, c4) =>
      `$${partsM6(form, c1, c2, c3, c4).errors.closedB}$`,
    audit: (form, c1, c2, c3, c4) => {
      const t = partsM6(form, c1, c2, c3, c4);
      for (const [name, v] of Object.entries(t.errors))
        if (v === t.value) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(form, c1, c2, c3, c4) {
    const t = partsM6(form, c1, c2, c3, c4);
    const E = t.errors;
    const p = -(t.al + t.be);
    const q = t.al * t.be;
    const [Bpart, Apart] =
      form === 0
        ? [`$${c1}\\le x\\le ${c2}$`, `$${c3}<x<${c4}$`]
        : [`$${c3}\\le x\\le ${c4}$`, `$${c1}<x<${c2}$`];
    const match =
      form === 0
        ? `$B$에만 드는 부분이 왼쪽에 있으므로 $B$는 $${c1}$에서 시작하고 $A$는 $${c2}$에서 시작한다. $A$에만 드는 부분이 $${c3}$에서 시작하므로 $B$는 $${c3}$에서 끝나고, $A$는 $${c4}$에서 끝난다. 따라서 $a=${c1}$, $b=${c3}$이고 $A=\\{x\\mid ${c2}<x<${c4}\\}$이다.`
        : `$A$에만 드는 부분이 왼쪽에 있으므로 $A$는 $${c1}$에서 시작하고 $B$는 $${c2}$에서 시작한다. $B$에만 드는 부분이 $${c3}$에서 시작하므로 $A$는 $${c3}$에서 끝나고, $B$는 $${c4}$에서 끝난다. 따라서 $a=${c2}$, $b=${c4}$이고 $A=\\{x\\mid ${c1}<x<${c3}\\}$이다.`;
    return {
      branch: form === 0 ? "B 가 왼쪽" : "A 가 왼쪽",
      form,
      slots: [c1, c2, c3, c4],
      answer: `$${t.value}$`,
      steps: [
        "$A\\triangle B$는 $A$, $B$ 가운데 한 집합에만 드는 원소의 집합이다.",
        [
          `$A$는 이차부등식의 해이므로 끝을 포함하지 않는 구간이고, $B$는 끝을 포함하는 구간이다. $A\\triangle B$에서 끝이 포함된 ${Bpart}는 $B$에만 드는 부분이고, 끝이 포함되지 않은 ${Apart}는 $A$에만 드는 부분이다. $A\\cap B\\neq\\varnothing$이므로 두 구간 사이의 부분은 두 집합에 모두 든다.`,
          "두 구간이 어느 집합에만 드는 부분인지는 맞게 정했으나 까닭을 쓰지 않았다.",
          "네 수를 $a$, $b$와 $A$의 두 끝에 나누는 경우를 모두 따지거나, 수직선에 두 집합을 나타내어 겹치는 부분과 한쪽에만 드는 부분을 보여도 된다.",
          `$A\\cap B\\neq\\varnothing$을 쓰지 않고 끝이 포함된 두 수를 $B$의 두 끝으로 보았다(답 $${E.closedB}$).`,
          undefined,
          { points: 2, evidence: "끝의 포함과 두 구간이 드는 집합" },
        ],
        [
          match,
          "네 끝 가운데 둘 또는 셋만 맞게 정했다.",
          "경우를 따졌으면 맞는 경우 하나를 골라도 되고, 수직선에 두 집합을 나타내어 겹치는 부분과 한쪽에만 드는 부분을 보여도 된다.",
          `$a$와 $A$의 왼쪽 끝을 맞바꾸었다(답 $${E.swap}$).`,
          undefined,
          { points: 2, evidence: `$a=${t.a}$, $b=${t.b}$와 $A$의 두 끝` },
        ],
        [
          `$${t.al}$, $${t.be}$는 이차방정식 $x^2+px+q=0$의 두 근이므로 $p=-(${t.al}${signed(t.be)})=${p}$, $q=${par(t.al)}\\times${par(t.be)}=${q}$이다.`,
          "",
          "$A$의 두 끝으로 $(x-\\alpha)(x-\\beta)<0$을 전개해 견주어도 된다.",
          `$p$를 두 근의 합으로 보았다(답 $${E.sign}$).`,
          undefined,
          { points: 1, evidence: `$p=${p}$, $q=${q}$` },
        ],
        `따라서 $a+b+p+q=${t.a}${signed(t.b)}${signed(p)}${signed(q)}=${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const c = slots.map(int);
    need(c.length === 4 && c.every((x, i) => !i || x > c[i - 1]!));
    const v = solveM6(form, c);
    // 끝의 포함으로 가른 B 의 두 끝 · A 의 두 끝을 따로 읽는다
    const [a, b] = form === 0 ? [c[0]!, c[2]!] : [c[1]!, c[3]!];
    const [al, be] = form === 0 ? [c[1]!, c[3]!] : [c[0]!, c[2]!];
    return res(v, [a], [b], [al * be]);
  },
});
