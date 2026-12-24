/**
 * HC20203 B2 — 세 수의 양의 약수(양의 배수)의 집합 사이의 포함관계(기본 객관식). 약수의 집합은 수가 나누어떨어지는
 * 쪽이 작고, 배수의 집합은 거꾸로 큰 수의 배수가 작다. 다섯 보기는 X⊂Y⊂Z 꼴의 차례이고, 오답은 저마다 어느 두 집합의
 * 포함관계를 거꾸로 본 것이다.
 *
 * 같은 문항: 세 수에 같은 수를 곱한 것, 집합의 이름만 바꾼 것 — 열쇠는 «꼴 · 이웃한 두 수의 비».
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DIVISORS } from "./pre";
import { divisors, rosterTex } from "./sets";

/** [꼴(0 약수 · 1 배수), 가장 작은 수, 비 r1, 비 r2, 이름의 차례(작은 수부터 받는 이름 «BCA» 꼴)] */
type A = [number, number, number, number, string];
const KIND = ["양의 약수", "양의 배수"];
/** 작은 집합부터의 이름 */
function chainOf(kind: number, names: string): string[] {
  // names[0] 은 가장 작은 수, names[2] 는 가장 큰 수의 집합. 약수이면 작은 수의 집합이 작다.
  return kind === 0 ? [...names] : [...names].reverse();
}
const tex = (xs: readonly string[]) => `$${xs.join("\\subset ")}$`;
function perms(xs: string[]): string[][] {
  return xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms(xs.filter((_, j) => j !== i)).map((p) => [x, ...p]));
}
function wrongB2(kind: number, names: string): Wrong[] {
  const right = chainOf(kind, names);
  const pos = (p: string[], x: string) => p.indexOf(x);
  const out: [number, Wrong][] = [];
  for (const p of perms(right)) {
    const bad: [string, string][] = [];
    for (let i = 0; i < 3; i += 1)
      for (let j = i + 1; j < 3; j += 1)
        if (pos(p, right[i]) > pos(p, right[j])) bad.push([right[i], right[j]]);
    if (!bad.length) continue;
    const why =
      bad.length === 3
        ? kind === 1
          ? "배수의 집합도 약수의 집합처럼 수가 클수록 크다고 보아 포함관계를 모두 거꾸로 읽었다."
          : "수가 클수록 약수의 집합이 작다고 보아 포함관계를 모두 거꾸로 읽었다."
        : `${bad.map(([x, y]) => `$${x}\\subset ${y}$를 $${y}\\subset ${x}$`).join(", ")}로 거꾸로 보았다.`;
    out.push([bad.length, [tex(p), why]]);
  }
  // 하나만 거꾸로 본 둘, 모두 거꾸로 본 하나, 둘을 거꾸로 본 것 하나
  out.sort((x, y) => (x[0] === 3 ? 1.5 : x[0]) - (y[0] === 3 ? 1.5 : y[0]));
  return out.slice(0, 4).map(([, w]) => w);
}
const PLAN: readonly A[] = [
  [0, 2, 2, 3, "BCA"],
  [1, 3, 2, 2, "ACB"],
  [0, 3, 3, 2, "CAB"],
  [1, 2, 3, 2, "BAC"],
  [0, 4, 2, 2, "CBA"],
  [1, 2, 2, 5, "CAB"],
  [0, 2, 5, 2, "ACB"],
  [1, 4, 3, 2, "BCA"],
  [0, 3, 2, 2, "BAC"],
  [1, 3, 3, 2, "ABC"],
  [0, 2, 3, 3, "ABC"],
  [1, 2, 2, 2, "CBA"],
];

export const inclusionChain = spec<A>({
  key: "inclusion-chain",
  format: "객관식",
  difficulty: "기본",
  title: "세 집합 사이의 포함관계",
  ability: "understanding",
  plan: "세 집합을 원소나열법으로 나타내거나 나누어떨어지는 관계로 견주어, 한 집합의 원소가 모두 다른 집합에 드는지 본다.",
  why: "약수 · 배수의 집합을 나열해 두 집합씩 원소가 모두 드는지 판단한다.",
  concepts: [1],
  pre: [DIVISORS],
  prompt: KIND.map(
    (k) =>
      `세 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 ${k}}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 ${k}}\\}$, $C=\\{x\\mid x\\text{는 }@\\text{의 ${k}}\\}$ 사이의 포함관계로 옳은 것은?`,
  ),
  args: [],
  more: {
    domain: "가장 작은 수 2 ~ 4, 이웃한 두 수의 비 2 · 3 · 5, 세 집합의 이름의 차례",
    when: "가장 큰 수가 60 이하. 세 수의 차례와 이름의 차례가 같지 않다(이름 차례로 읽어도 답이 되지 않게).",
    branch: "약수의 집합 / 배수의 집합",
    load: "약수 열두 개 이하",
    each: () => PLAN,
    test: (kind, a, r1, r2, names) => {
      if (a * r1 * r2 > 60) return "수가 큼";
      // 어느 한 수를 1 늘려도 같은 관계가 남으면 그 수는 답에 닿지 않는다
      const vals = [a, a * r1, a * r1 * r2];
      for (let i = 0; i < 3; i += 1) {
        const w = vals.map((v, j) => (i === j ? v + 1 : v));
        if (w[1] % w[0] === 0 && w[2] % w[1] === 0) return "한 수를 바꾸어도 같은 관계";
      }
      // 이름의 차례(A⊂B⊂C)가 정답이면 읽지 않고 고를 수 있다
      return chainOf(kind, names).join("") === "ABC" && "이름 차례가 정답";
    },
    count: 10,
    twin: (kind, _a, r1, r2) => `${kind}:${r1}:${r2}`,
    same: (kind, _a, r1, r2) => [`chain:${kind}:${r1}:${r2}`],
    audit: (kind, _a, _r1, _r2, names) =>
      wrongB2(kind, names).length < 4 && "오답이 모자람",
  },
  make(kind, a, r1, r2, names) {
    const vals = [a, a * r1, a * r1 * r2];
    const by: Record<string, number> = {};
    [...names].forEach((nm, i) => (by[nm] = vals[i]));
    const right = chainOf(kind, names);
    const show = (nm: string) =>
      kind === 0
        ? `$${nm}=${rosterTex(divisors(by[nm]))}$`
        : `$${nm}=\\{${by[nm]}, ${2 * by[nm]}, ${3 * by[nm]}, \\cdots\\}$`;
    return {
      branch: kind ? "배수의 집합" : "약수의 집합",
      form: kind,
      slots: [by.A, by.B, by.C],
      answer: tex(right),
      wrong: wrongB2(kind, names),
      steps: [
        `${["A", "B", "C"].map(show).join(", ")}이다.`,
        kind === 0
          ? `$${vals[0]}$는 $${vals[1]}$의 약수이고 $${vals[1]}$는 $${vals[2]}$의 약수이므로, 작은 수의 약수는 모두 큰 수의 약수이다.`
          : `$${vals[2]}$는 $${vals[1]}$의 배수이고 $${vals[1]}$는 $${vals[0]}$의 배수이므로, 큰 수의 배수는 모두 작은 수의 배수이다.`,
        `따라서 $${right[0]}\\subset ${right[1]}$, $${right[1]}\\subset ${right[2]}$이고, 옳은 것은 ${tex(right)}이다.`,
      ],
    };
  },
  check(slots, form, choices) {
    const v = slots.map(int);
    need(v.every((x) => x > 1));
    // 원소를 직접 만들어 견준다(배수는 1000 이하)
    const els = (x: number) =>
      form === 0 ? range(1, x).filter((d) => x % d === 0) : range(1, 1000).filter((m) => m % x === 0);
    const sets: Record<string, number[]> = { A: els(v[0]), B: els(v[1]), C: els(v[2]) };
    const sub = (x: string, y: string) => sets[x].every((e) => sets[y].includes(e));
    const ok = choices.filter((ch) => {
      const m = /^\$([ABC])\\subset ([ABC])\\subset ([ABC])\$$/.exec(ch.trim());
      need(!!m, "보기를 읽을 수 없습니다.");
      return sub(m![1], m![2]) && sub(m![2], m![3]);
    });
    need(ok.length === 1);
    return res(ok[0]);
  },
});
