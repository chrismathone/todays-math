/**
 * HC20207 A4 — A={k₁, k₂, a²}, B={k₂, a+d, m} 에서 A△B={k₁, m} 일 때 정수 a 의 값(응용 객관식 · 묶음 L).
 * A△B={k₁, m} 이면 k₁∉B, m∉A 이고 나머지 원소는 두 집합에 모두 속한다 → a²∈B. k₂ 는 제곱수가 아니고 a²=m 이면 m∈A 이므로
 * a²=a+d(d=t²−t, 근 t · 1−t). m 은 두 근 가운데 하나(r)의 제곱이라, 되넣으면 a=r 에서 a²=m 이 되어 A△B={k₁} 로 버린다.
 *
 * k₁, k₂ 는 제곱수가 아니다. 같은 문항: t 와 버리는 근이 같은 것(k₁, k₂ 만 다른 것).
 * 오답: 버리는 근(되넣지 않음) · 두 근의 합 · 인수분해의 부호를 틀린 근 · a 대신 a² — 그 설명대로 계산한 값이다.
 */
import { int, need, res } from "../../check";
import { seat } from "../../more";
import { spec } from "../../spec";
import { SUBSET } from "./pre";
import { norm, pickAt, rosterTex, signed, sym } from "./sets";

/** [k₁, k₂, t, 버리는 근(0 은 t · 1 은 1−t)] */
type A = [number, number, number, number];
const SQUARE = new Set([0, 1, 4, 9, 16, 25, 36, 49, 64]);
export function partsA4(k1: number, k2: number, t: number, side: number) {
  const d = t * t - t;
  const roots = [t, 1 - t];
  const r = roots[side];
  const keep = roots[1 - side];
  const m = r * r;
  const A = (a: number) => norm([k1, k2, a * a]);
  const B = (a: number) => norm([k2, a + d, m]);
  return { d, roots, r, keep, m, A, B };
}
/** 발문의 일곱 수 [A 의 둘, B 의 상수 · 더하는 수 · 상수, A△B 의 둘]에서 정수 a 를 하나씩 넣어 본다 — 꼭 하나일 때 그 값 */
export function solveA4([k1, k2, k2b, d, m, e1, e2]: readonly number[]) {
  const hit: number[] = [];
  for (let a = -40; a <= 40; a += 1) {
    const A = norm([k1, k2, a * a]);
    const B = norm([k2b, a + d, m]);
    const s = [
      ...A.filter((x) => !B.includes(x)),
      ...B.filter((x) => !A.includes(x)),
    ].sort((x, y) => x - y);
    if (s.join() === norm([e1, e2]).join()) hit.push(a);
  }
  return hit.length === 1 ? hit[0] : NaN;
}
export function wrongsA4(
  k1: number,
  k2: number,
  t: number,
  side: number,
): [number, string][] {
  const p = partsA4(k1, k2, t, side);
  return [
    [p.r, `구한 값을 되넣어 확인하지 않고 $a=${p.r}$을 골랐다.`],
    // «두 근의 합 1» 은 늘 같은 보기라 절반에만 둔다(검토 HC20207a 가-7) — 나머지 절반은 k₂ 를 a+d 로 본 값
    ...((k1 + k2 + t) % 2 === 0
      ? ([[1, "두 근을 모두 답으로 보아 더했다."]] as [number, string][])
      : []),
    [
      k2 - p.d,
      `$A\\triangle B$에 없는 $${k2}$를 $a+${p.d}$로 보아 $a=${k2 - p.d}$를 얻었다.`,
    ],
    [
      -p.keep,
      `$a^2-a-${p.d}=0$의 인수분해에서 부호를 틀려 $a=${-p.keep}$을 얻었다.`,
    ],
    [p.keep * p.keep, "$a$ 대신 $a^2$의 값을 구했다."],
    [-p.r, `$a^2=${p.m}$으로 보아 $a=${-p.r}$을 얻었다.`],
    [p.keep + p.d, `$a$ 대신 $a+${p.d}$의 값을 구했다.`],
  ];
}
const PROMPT =
  "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 두 집합 $A=\\{@, @, a^2\\}$, $B=\\{@, a+@, @\\}$에 대하여 $A\\triangle B=\\{@, @\\}$일 때, 정수 $a$의 값은?";
const slotsOf = (k1: number, k2: number, t: number, side: number) => {
  const p = partsA4(k1, k2, t, side);
  return [k1, k2, k2, p.d, p.m, ...norm([k1, p.m])];
};

export const symdiffLetter = spec<A>({
  key: "symdiff-letter",
  format: "객관식",
  difficulty: "응용",
  title: "대칭차집합이 주어질 때 문자의 값",
  ability: "reasoning",
  plan: "A△B 에 들지 않는 원소는 두 집합에 모두 속함을 써서 a 의 식을 세우고, 구한 값을 되넣어 A△B 가 주어진 집합과 같은지 확인한다.",
  why: "A△B 에 없는 A 의 원소는 B 에도 속한다. 구한 값을 되넣으면 두 집합이 바뀌어 A△B 가 달라질 수 있다.",
  concepts: [6],
  pre: [SUBSET],
  bundle: "L",
  prompt: PROMPT,
  args: [],
  more: {
    domain: "k₁, k₂ 는 2 ~ 15 의 제곱수가 아닌 서로 다른 수, t 2 ~ 6",
    when: "정수 a 가 꼭 하나 · 발문의 수 하나를 1 키우면 답이 달라진다 · 오답 넷이 서로 다르고 정답과 다르다 · 되넣지 않은 값이 보기에 든다.",
    branch: "버리는 근이 양수 / 음수",
    load: "후보 둘",
    each: () => {
      const out: A[] = [];
      for (let k1 = 2; k1 <= 15; k1 += 1)
        for (let k2 = 2; k2 <= 15; k2 += 1)
          for (let t = 2; t <= 6; t += 1)
            for (const s of [0, 1]) out.push([k1, k2, t, s]);
      const h = ([k1, k2, t, s]: A) => (k1 * 7 + k2 * 11 + t * 5 + s * 3) % 19;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (k1, k2, t, side) => {
      if (SQUARE.has(k1) || SQUARE.has(k2) || k1 === k2) return "제곱수";
      const p = partsA4(k1, k2, t, side);
      const six = slotsOf(k1, k2, t, side);
      if (solveA4(six) !== p.keep) return "답이 꼭 하나가 아님";
      if (
        six.some(
          (_, i) =>
            solveA4(six.map((x, j) => (i === j ? x + 1 : x))) === p.keep,
        )
      )
        return "수 하나를 바꾸어도 같음";
      const shown = pickAt(
        wrongsA4(k1, k2, t, side),
        p.keep,
        seat([k1, k2, t, side]),
      );
      if (shown.length < 4) return "오답이 모자람";
      if (!shown.some(([x]) => x === p.r))
        return "되넣지 않은 값이 보기에 없음";
      return false;
    },
    count: 10,
    twin: (_k1, _k2, t, side) => `${t}:${side}`,
    same: (_k1, _k2, t, side) => [`A4:${t}:${side}`],
    // 묶음 L 의 바탕(식을 세워 근 구하기)만 하고 되넣어 버리지 않은 답
    drop: (k1, k2, t, side) => `$${partsA4(k1, k2, t, side).r}$`,
    audit: (k1, k2, t, side) => {
      const p = partsA4(k1, k2, t, side);
      return (
        wrongsA4(k1, k2, t, side).some(([x]) => x === p.keep) &&
        "오답이 정답과 같다"
      );
    },
  },
  make(k1, k2, t, side) {
    const p = partsA4(k1, k2, t, side);
    const show = (a: number) => {
      const s = sym(p.A(a), p.B(a));
      return a === p.keep
        ? `$a=${a}$이면 $A=${rosterTex(p.A(a))}$, $B=${rosterTex(p.B(a))}$이므로 $A\\triangle B=${rosterTex(s)}$이다.`
        : `$a=${a}$이면 $a^2=${p.m}$이므로 $A=${rosterTex(p.A(a))}$, $B=${rosterTex(p.B(a))}$이고 $A\\triangle B=${rosterTex(s)}$이므로 $A\\triangle B\\neq ${rosterTex(norm([k1, p.m]))}$이다.`;
    };
    return {
      branch: p.r > 0 ? "버리는 근이 양수" : "버리는 근이 음수",
      slots: slotsOf(k1, k2, t, side),
      answer: `$${p.keep}$`,
      wrong: pickAt(wrongsA4(k1, k2, t, side), p.keep, seat([k1, k2, t, side])),
      steps: [
        `$A\\triangle B=${rosterTex(norm([k1, p.m]))}$이므로 $${k1}\\notin B$, $${p.m}\\notin A$이고, $A$의 나머지 원소 $${k2}$, $a^2$은 $B$에도 속한다.`,
        `$a$는 정수이고 $${k2}$는 제곱수가 아니므로 $a^2\\ne ${k2}$이고, $a^2=${p.m}$이면 $${p.m}\\in A$가 되므로 $a^2=a+${p.d}$이다.`,
        `$(a${signed(-t)})(a${signed(t - 1)})=0$이므로 $a=${t}$ 또는 $a=${1 - t}$이다.`,
        `${show(p.roots[0])} ${show(p.roots[1])}`,
        `따라서 $a=${p.keep}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 7);
    const a = solveA4(v);
    need(Number.isFinite(a));
    return res(a);
  },
});
