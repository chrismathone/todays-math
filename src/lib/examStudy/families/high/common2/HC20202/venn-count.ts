/**
 * HC20202 A2 — 두 원의 벤다이어그램에서 n(A) 와 n(B) 를 읽어 n(A)+n(B) 또는 n(A)−n(B) 를 구한다(기본 객관식 · 그림).
 * 원소는 10 ~ 28 의 두 자리 수다. 겹친 칸의 원소는 두 집합에 모두 들어 두 개수에 모두 센다 — 차에서는 지워지지만,
 * 겹친 칸을 한 집합에만 넣는 잘못은 차를 바꾼다. 이 차시에서 묶음 V 의 유형은 이것 하나라 묶음을 두지 않는다.
 *
 * 오답은 저마다 한 잘못(겹친 칸을 한 번만 셈 · 겹친 칸을 빠뜨림 · 겹친 칸을 한 집합에만 넣음 · 차례를 바꾸어 뺌)을
 * 끝까지 따라간 값이다(`valuesA2`). 발문에는 칸의 원소가 없다 — 그림에서만 풀린다. 검산은 `graph.venn` 으로 그림의
 * 칸을 거꾸로 읽고, 해설에 칸마다의 원소가 적혀 있어야 한다(원소의 수를 바꾼 그림을 가른다).
 *
 * 재검토 HC20202a(결정 8 · 19 · 붙임 1 70~77 · 73 · 75 · 77): 차는 겹친 칸을 아예 빠뜨려도 맞아, 옛 74 · 76 을 합으로 바꾸고
 * 겹친 칸의 원소가 둘인 그림으로 했다. 합의 오답에 «겹친 칸의 원소를 세 번 셈»(정답보다 큰 값)을 넣고 «n(A) 만 구했다»는
 * 오답이 모자랄 때만 쓴다 — 정답이 늘 가장 큰 보기가 되지 않는다. 그림을 읽어 세는 것뿐이라 난도는 기본이다.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";
import { span } from "../sets/core";

/** [A 에만, 겹친 칸, B 에만 의 원소 수, 묻는 것(0 합 · 1 차)] */
type A = [number, number, number, number];
const NAMES = ["A", "B"];
/** 칸마다의 원소 — 1 ~ 19 를 칸의 수로 정해지는 차례로 섞어 나누어 준다(HC20201 의 벤과 다른 차례). */
export function cellsA2(p: number, q: number, r: number) {
  let seed = 11 + 19 * p + 23 * q + 3 * r;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  // 원소는 두 자리 수 — 해설의 개수(한 자리)와 겹치지 않아, 원소 하나를 바꾼 그림을 해설로 가를 수 있다
  const order = span(10, 28)
    .map((v) => [next(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
  const pick = (from: number, n: number) =>
    order.slice(from, from + n).sort((s, t) => s - t);
  return { onlyA: pick(0, p), both: pick(p, q), onlyB: pick(p + q, r) };
}
/** 정답과 잘못마다의 값(끝까지 따라간 것) */
export function valuesA2(p: number, q: number, r: number, ask: number) {
  const [nA, nB] = [p + q, q + r];
  const f = (a: number, b: number) => (ask === 0 ? a + b : a - b);
  // 합에서 «겹친 칸을 한 집합에만»과 «한 번만 셈»은 같은 값(p+q+r)이라 한 줄로 둔다
  const wrongs: [number, string][] =
    ask === 0
      ? [
          [
            p + q + r,
            "겹친 칸의 원소를 한 집합에만 넣어 그림의 원소 전체의 개수를 구했다",
          ],
          [p + r, "겹친 칸의 원소를 두 집합 어디에도 넣지 않았다"],
          [
            p + r + 3 * q,
            "겹친 칸의 원소를 두 집합에 넣은 뒤 그림의 원소 전체에서 한 번 더 세었다",
          ],
          [nB, "$n(B)$만 구했다"],
          [nA, "$n(A)$만 구했다"],
        ]
      : [
          [f(p + q, r), "겹친 칸의 원소를 $A$에만 넣어 $n(B)$를 셌다"],
          [f(p, q + r), "겹친 칸의 원소를 $B$에만 넣어 $n(A)$를 셌다"],
          [nB - nA, "차례를 바꾸어 $n(B)-n(A)$를 구했다"],
          [nA + nB, "빼지 않고 $n(A)+n(B)$를 구했다"],
        ];
  return { right: f(nA, nB), wrongs };
}
function choose(p: number, q: number, r: number, ask: number) {
  const { right, wrongs } = valuesA2(p, q, r, ask);
  const seen = new Set([right]);
  return {
    right,
    wrong: wrongs
      .filter(([v]) => !seen.has(v) && !!seen.add(v))
      .slice(0, 4)
      .map(([v, why]): Wrong => [`$${v}$`, `${why}.`]),
  };
}

export const vennCount = spec<A>({
  key: "venn-count",
  format: "객관식",
  difficulty: "기본",
  title: "벤다이어그램에서 두 집합의 원소의 개수 읽기",
  ability: "understanding",
  plan: "두 집합의 원을 하나씩 읽어 원소의 개수를 세고, 두 원이 겹친 칸의 원소는 두 집합 모두에서 센다.",
  why: "두 집합의 원소의 개수를 모두 읽어야 하고, 겹친 칸의 원소가 두 집합 모두의 원소라 두 개수에 모두 들어감을 판단해야 한다.",
  concepts: [3],
  pre: [],
  figure: { only: "두 원의 각 칸에 적힌 원소" },
  prompt: [
    "그림과 같이 두 집합 $A$, $B$를 벤다이어그램으로 나타내었을 때, $n(A)+n(B)$의 값은?",
    "그림과 같이 두 집합 $A$, $B$를 벤다이어그램으로 나타내었을 때, $n(A)-n(B)$의 값은?",
  ],
  args: [],
  more: {
    domain:
      "A 에만 · 겹친 칸 · B 에만 의 원소는 각각 1 ~ 4 개, 모두 8 개 이하, 원소는 10 ~ 28",
    when: "잘못마다의 값 가운데 서로 다르고 정답과 다른 것이 넷이다. 차를 물을 때는 n(A) 와 n(B) 가 다르다.",
    branch: "두 개수의 합 / 두 개수의 차",
    load: "원소 여덟 개 이하",
    // 옛 70 ~ 77 의 칸 수(74 · 76 은 합을 묻고 겹친 칸의 원소가 둘인 그림으로 바꾸었다). 겹친 칸에 두 자리 수 셋은
    // 그림에 들어가지 않는다(벤 그림이 거절) — 겹친 칸은 하나 또는 둘
    each: (): A[] => [
      [3, 1, 2, 1],
      [1, 1, 4, 1],
      [4, 1, 2, 1],
      [2, 1, 3, 0],
      [2, 2, 1, 0],
      [2, 1, 4, 0],
      [1, 2, 3, 0],
      [3, 1, 4, 0],
    ],
    test: (p, q, r, ask) =>
      (ask === 1 && p === r && "두 개수가 같음") ||
      (choose(p, q, r, ask).wrong.length < 4 && "오답이 넷보다 적음"),
    count: 10,
    // 합은 A, B 를 맞바꾸어도 같은 문항 · 차는 맞바꾸면 부호가 바뀐 같은 문항 — 칸의 수의 묶음이 열쇠
    twin: (p, q, r, ask) => `${ask},${Math.min(p, r)},${q},${Math.max(p, r)}`,
    same: (p, q, r) => [`venncount:${p},${q},${r}`],
    audit: (p, q, r, ask) => {
      const { onlyA, both, onlyB } = cellsA2(p, q, r);
      const { right } = choose(p, q, r, ask);
      // 정답은 원을 하나씩 읽어 센 값이다
      const [nA, nB] = [onlyA.length + both.length, both.length + onlyB.length];
      return (
        right !== (ask === 0 ? nA + nB : nA - nB) &&
        "정답이 두 원의 개수로 센 값이 아니다"
      );
    },
  },
  make(p, q, r, ask) {
    const { onlyA, both, onlyB } = cellsA2(p, q, r);
    const { right, wrong } = choose(p, q, r, ask);
    const [inA, inB] = [
      [...onlyA, ...both].sort((s, t) => s - t),
      [...both, ...onlyB].sort((s, t) => s - t),
    ];
    const words = (xs: readonly number[]) => xs.map((v) => `$${v}$`).join(", ");
    return {
      branch: ask === 0 ? "두 개수의 합" : "두 개수의 차",
      form: ask,
      slots: [],
      answer: `$${right}$`,
      steps: [
        `두 원이 겹친 칸의 원소 ${words(both)}는 두 집합 $A$, $B$ 모두의 원소이다.`,
        `집합 $A$의 원소는 ${words(inA)}이므로 $n(A)=${inA.length}$이다.`,
        `집합 $B$의 원소는 ${words(inB)}이므로 $n(B)=${inB.length}$이다.`,
        `따라서 구하는 값은 $${inA.length}${ask === 0 ? "+" : "-"}${inB.length}=${right}$이다.`,
      ],
      wrong,
      figure: venn({
        sets: NAMES,
        cells: [
          { in: ["A"], items: onlyA.map(String) },
          { in: ["A", "B"], items: both.map(String) },
          { in: ["B"], items: onlyB.map(String) },
        ],
      }),
    };
  },
  check(_slots, form, _choices, graph) {
    const read = graph.venn;
    need(
      !!read && read.sets.join() === "A,B" && read.layout === "meet",
      "두 원이 만나는 벤 그림이 아니다",
    );
    const cell = (k: string) => (read!.cells[k] ?? []).map(Number);
    const [onlyA, both, onlyB] = [cell("A"), cell("A,B"), cell("B")];
    const all = [...onlyA, ...both, ...onlyB];
    need(all.every(Number.isInteger) && both.length > 0);
    // 같은 원소가 두 칸에 적힌 그림은 집합의 그림이 아니다
    need(new Set(all).size === all.length, "같은 원소가 두 번 적혔다");
    const [nA, nB] = [onlyA.length + both.length, both.length + onlyB.length];
    const answer = form === 0 ? nA + nB : nA - nB;
    return withGraph(
      res(answer, [...both], [...onlyA, ...onlyB], [nA], [nB], [answer]),
      {
        venn: {
          sets: read!.sets,
          cells: Object.entries(read!.cells).map(([k, items]) => ({
            in: k ? k.split(",") : [],
            items,
          })),
        },
      },
    );
  },
});
