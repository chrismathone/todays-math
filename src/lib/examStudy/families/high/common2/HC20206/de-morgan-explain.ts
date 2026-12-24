/**
 * HC20206 B5 — Aᶜ∪Bᶜ 와 B−A 가 주어질 때 드모르간의 법칙으로 A∩B 를 구하고 B 를 되찾는 과정 서술(기본 서술형 · 묶음 D).
 *
 * 판단 하나: Aᶜ∪Bᶜ=(A∩B)ᶜ 이므로 A∩B 는 주어진 집합의 여집합이다. B 는 서로소인 A∩B 와 B−A 로 나뉘므로 둘을 합친다.
 * A, B 는 따로 주지 않는다. 기준마다의 흔한 오류는 적힌 대로 끝까지 계산하면 정답과 다른 합이 된다(`audit`).
 *
 * 같은 문항: U 의 크기 · A∩B 의 원소의 개수 · B−A 의 원소의 개수가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { readRoster, rosterTex, span, sum, sumTex } from "./alg";

/** [N, A∩B, B−A] */
type Args = [n: number, meet: readonly number[], only: readonly number[]];
const SETS: readonly Args[] = [
  [8, [2, 5], [1, 7]],
  [9, [3, 4, 8], [6]],
  [10, [1, 6, 9], [4, 7]],
  [7, [3, 6], [1, 4, 5]],
  [9, [2, 7], [5, 8]],
  [10, [5, 8], [2, 3, 10]],
  [8, [1, 4, 6], [3, 8]],
  [11, [4, 9, 10], [2, 6]],
  [7, [2, 4, 7], [5]],
  [12, [3, 7, 11], [1, 8]],
  [10, [2, 3, 9], [6]],
  [9, [1, 5, 9], [2, 4]],
  [11, [2, 9], [4]],
  [12, [1, 6, 10], [7]],
  [8, [3, 7], [2]],
];
/** 원소를 낱낱의 수식으로 — 중간값 맞대기가 원소마다 찾는다 */
const listOf = (xs: readonly number[]) => xs.map((v) => `$${v}$`).join(", ");
const given = (n: number, meet: readonly number[]) =>
  span(1, n).filter((v) => !meet.includes(v));
const answerOf = (meet: readonly number[], only: readonly number[]) =>
  sum([...meet, ...only]);
/** 기준마다의 흔한 오류를 끝까지 이어 간 답 */
export function errorsB5(
  n: number,
  meet: readonly number[],
  only: readonly number[],
) {
  return {
    // 기준 1: 여집합을 취하지 않고 Aᶜ∪Bᶜ 를 그대로 A∩B 로 보았다 — B 는 그것과 B−A 의 합집합
    complement: sum([...new Set([...given(n, meet), ...only])]),
    // 기준 2: B−A 를 더하지 않고 A∩B 를 B 로 보았다
    forget: sum(meet),
    // 기준 3: 합 대신 원소의 개수를 답했다
    count: meet.length + only.length,
  };
}

export const deMorganExplain = spec<Args>({
  key: "de-morgan-explain",
  format: "서술형",
  difficulty: "기본",
  title: "드모르간의 법칙으로 A∩B 를 구해 집합 B 의 원소의 합 구하기",
  ability: "reasoning",
  plan: "드모르간의 법칙으로 Aᶜ∪Bᶜ=(A∩B)ᶜ 이므로 A∩B 를 구하고, B 는 서로소인 A∩B 와 B−A 의 합집합임을 써서 B 를 구한다.",
  why: "A, B 가 직접 주어지지 않았으므로 드모르간의 법칙으로 주어진 집합을 A∩B 의 여집합으로 읽고, B 를 A∩B 와 B−A 로 나누어 되찾아야 한다.",
  concepts: [3, 4, 7],
  pre: [],
  bundle: "D",
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $A^{C}\\cup B^{C}=@$, $B-A=@$일 때, 집합 $B$의 모든 원소의 합을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "U 는 7 ~ 12 이하의 자연수, A∩B 의 원소 둘 · 셋, B−A 의 원소 하나 ~ 셋(A∩B 와 서로소)",
    when: "기준마다의 흔한 오류의 답이 정답과 다르다.",
    branch: "B−A 의 원소가 하나 / 둘 이상",
    load: "원소나열은 열하나 이하",
    each: () => SETS.map((s) => [...s] as Args),
    test: (n, meet, only) => {
      if ([...meet, ...only].some((v) => v < 1 || v > n)) return "원소가 U 밖";
      if (meet.some((v) => only.includes(v))) return "A∩B 와 B−A 가 겹침";
      const right = answerOf(meet, only);
      for (const [name, v] of Object.entries(errorsB5(n, meet, only)))
        if (v === right) return `오류 «${name}»의 답이 정답과 같다`;
      return false;
    },
    count: 10,
    twin: (n, meet, only) => `dme:${n}:${meet.length}:${only.length}`,
    same: (n, meet, only) => [`dme:${n}:${meet.length}:${only.length}`],
    // 묶음 D 의 바탕(드모르간으로 바꾸기)을 빼고 주어진 집합을 그대로 A∩B 로 읽은 풀이
    drop: (n, meet, only) => errorsB5(n, meet, only).complement,
    audit: (n, meet, only) => {
      const right = answerOf(meet, only);
      for (const [name, v] of Object.entries(errorsB5(n, meet, only)))
        if (v === right) return `오류 «${name}»의 답이 정답과 같다`;
      return false;
    },
  },
  make(n, meet, only) {
    const g = given(n, meet);
    const b = [...meet, ...only].sort((x, y) => x - y);
    const v = answerOf(meet, only);
    const e = errorsB5(n, meet, only);
    return {
      branch:
        only.length === 1 ? "B−A 의 원소가 하나" : "B−A 의 원소가 둘 이상",
      slots: [n, rosterTex(g), rosterTex(only)],
      answer: `$${v}$`,
      steps: [
        "$A$, $B$가 직접 주어지지 않았으므로 주어진 두 집합으로 $A\\cap B$와 $B-A$를 구해 $B$를 만든다.",
        [
          `드모르간의 법칙에 의하여 $A^{C}\\cup B^{C}=(A\\cap B)^{C}$이므로 $A\\cap B$의 원소는 $U$의 원소 가운데 $A^{C}\\cup B^{C}$에 들지 않는 ${listOf(meet)}이다.`,
          "드모르간의 법칙으로 $A^{C}\\cup B^{C}=(A\\cap B)^{C}$를 썼으나 $U$에서 빼는 원소를 잘못 골랐다.",
          "$U$의 원소마다 $A^{C}\\cup B^{C}$에 드는지 보아 들지 않는 원소를 모아도 된다. $(A^{C}\\cup B^{C})-(B-A)=B^{C}$을 먼저 구하고 $U$에서 그 원소를 빼어 $B$를 구한 풀이도 이 기준의 점수를 준다.",
          `여집합을 취하지 않고 $A^{C}\\cup B^{C}$를 그대로 $A\\cap B$로 보았다(답 $${e.complement}$).`,
          undefined,
          {
            points: 2,
            evidence: `$A^{C}\\cup B^{C}=(A\\cap B)^{C}$, $A\\cap B=${rosterTex(meet)}$`,
          },
        ],
        [
          `$B$의 원소는 $A$에 들거나 들지 않으므로 $B=(A\\cap B)\\cup (B-A)$이고, $B$의 원소는 ${listOf(b)}이다.`,
          "$B=(A\\cap B)\\cup (B-A)$를 썼으나 원소를 모을 때 하나를 빠뜨리거나 더 넣었다.",
          "벤다이어그램에 $A\\cap B$와 $B-A$를 적어 $B$의 원소를 모아도 된다. $(A^{C}\\cup B^{C})-(B-A)=B^{C}$이므로 $U$에서 그 원소를 빼어 $B$를 구한 풀이도 이 기준의 점수를 준다.",
          `$B-A$를 더하지 않고 $A\\cap B$를 $B$로 보았다(답 $${e.forget}$).`,
          undefined,
          { points: 2, evidence: `$B=(A\\cap B)\\cup (B-A)=${rosterTex(b)}$` },
        ],
        [
          `집합 $B$의 모든 원소의 합은 $${sumTex(b)}=${v}$이다.`,
          "",
          "$A\\cap B$의 원소의 합과 $B-A$의 원소의 합을 따로 구해 더해도 된다.",
          `합 대신 원소의 개수를 답했다(답 $${e.count}$).`,
          undefined,
          { points: 1, evidence: `$${sumTex(b)}=${v}$` },
        ],
        `따라서 구하는 합은 $${v}$이다.`,
      ],
    };
  },
  check([n, g, o]) {
    const N = int(n!);
    const G = readRoster(String(g));
    const O = readRoster(String(o));
    need(
      [...G, ...O].every((v) => v >= 1 && v <= N),
      "원소가 U 밖에 있습니다.",
    );
    // 다른 길: U 의 원소마다 «A^C∪B^C 에 들지 않으면 A∩B 에 든다», «B−A 에 들면 B 에 든다»로 B 의 원소를 가린다.
    const meet = span(1, N).filter((v) => !G.includes(v));
    need(
      meet.length > 0 && O.every((v) => !meet.includes(v)),
      "B−A 가 A∩B 와 겹칩니다.",
    );
    const b = span(1, N).filter((v) => meet.includes(v) || O.includes(v));
    return res(sum(b), meet, b, [sum(b)]);
  },
});
