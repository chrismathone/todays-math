/**
 * HC20201 응용 벤 — 두 원의 벤다이어그램에서 A 의 모든 원소의 합과 B 의 모든 원소의 합을 더한다(응용 단답 · 그림 ·
 * 묶음 V). 두 집합을 모두 읽어야 답이 나오고, 겹친 칸의 원소는 두 합에 모두 들어간다(재검토 13 — A1 은 한 원만 읽는
 * 기본). 흔한 잘못: 겹친 칸을 한 번만 셈(그림의 원소 전부의 합) · 겹친 칸을 빠뜨림 · 한 집합만 읽음 — 모두 다른 값이다.
 * 발문에는 칸의 원소가 없다 — 그림에서만 풀린다. 검산은 `graph.venn`으로 그림의 칸을 거꾸로 읽는다.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec } from "../../spec";
import { venn } from "../../venn";
import { span, sum } from "../sets/core";
import { sumTex } from "../sets/fmt";

/** [A 에만, 겹친 칸, B 에만] 의 원소 수 */
type A = [number, number, number];
const NAMES = ["A", "B"];
/** 칸마다의 원소 — 2 ~ 15 를 칸의 수로 정해지는 차례로 섞어 나누어 준다(A1 과 다른 차례). */
export function cellsVS(p: number, q: number, r: number) {
  let seed = 5 + 13 * p + 29 * q + 7 * r;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const order = span(2, 15)
    .map((v) => [next(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
  const pick = (from: number, n: number) =>
    order.slice(from, from + n).sort((s, t) => s - t);
  return { onlyA: pick(0, p), both: pick(p, q), onlyB: pick(p + q, r) };
}
/** 정답과 흔한 잘못마다의 값 */
export function valuesVS(p: number, q: number, r: number) {
  const { onlyA, both, onlyB } = cellsVS(p, q, r);
  const [a, b, c] = [sum(onlyA), sum(both), sum(onlyB)];
  return {
    total: a + 2 * b + c,
    /** 겹친 칸을 한 번만 셈 */
    once: a + b + c,
    /** 겹친 칸을 빠뜨림 */
    noBoth: a + c,
    /** 한 집합만 읽음 */
    oneSet: Math.max(a, c) + b,
  };
}

export const vennSumBoth = spec<A>({
  key: "venn-sum-both",
  format: "단답형",
  difficulty: "응용",
  title: "벤다이어그램에서 두 집합의 원소의 합 구하기",
  ability: "reasoning",
  plan: "두 집합의 원을 하나씩 읽어 원소를 모으고, 두 원이 겹친 칸의 원소는 두 집합에 모두 넣어 합을 구한다.",
  why: "두 집합을 모두 읽어야 하고, 겹친 칸의 원소가 두 집합 모두의 원소라 두 합에 모두 들어감을 판단해야 한다.",
  concepts: [5, 3],
  pre: [],
  bundle: "V",
  figure: { only: "두 원의 각 칸에 적힌 원소" },
  prompt: [
    "그림과 같이 두 집합 $A$, $B$를 벤다이어그램으로 나타내었다. 집합 $A$의 모든 원소의 합과 집합 $B$의 모든 원소의 합을 더한 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "A 에만 · 겹친 칸 · B 에만 의 원소는 각각 1 ~ 3 개, 모두 7 개 이하, 원소는 2 ~ 15",
    when: "흔한 잘못(겹친 칸을 한 번만 · 겹친 칸을 빠뜨림 · 한 집합만)의 값이 정답과 다르다.",
    // 겹친 칸에 두 자리 수 셋은 그림에 들어가지 않는다(벤 그림이 거절) — 갈래는 둘
    branch: "겹친 칸의 원소 1개 / 2개",
    load: "원소 일곱 개 이하",
    each: () => {
      const out: A[] = [];
      for (const q of [1, 2, 3])
        for (const p of [1, 2, 3])
          for (const r of [1, 2, 3]) if (p + q + r <= 7) out.push([p, q, r]);
      return out;
    },
    test: (p, q, r) => {
      const { total, ...wrong } = valuesVS(p, q, r);
      return Object.values(wrong).includes(total) && "잘못의 값이 정답과 같음";
    },
    count: 10,
    // A, B 를 맞바꾸면 같은 문항(묻는 것이 두 합의 합이라 대칭) — 칸마다의 원소 수로 본다(원소 이름만 다른 그림은 같다)
    twin: (p, q, r) => `${Math.min(p, r)},${q},${Math.max(p, r)}`,
    same: (p, q, r) => [`vennsum:${Math.min(p, r)},${q},${Math.max(p, r)}`],
    // 묶음 V 에 더하는 판단은 «겹친 칸은 두 집합에 모두 든다» — 빼면 그림의 원소 전부의 합
    drop: (p, q, r) => `$${valuesVS(p, q, r).once}$`,
  },
  make(p, q, r) {
    const { onlyA, both, onlyB } = cellsVS(p, q, r);
    const { total } = valuesVS(p, q, r);
    const [inA, inB] = [
      [...onlyA, ...both].sort((s, t) => s - t),
      [...both, ...onlyB].sort((s, t) => s - t),
    ];
    const [sA, sB] = [sum(inA), sum(inB)];
    const words = (xs: readonly number[]) => xs.map((v) => `$${v}$`).join(", ");
    return {
      branch: `겹친 칸의 원소 ${q}개`,
      slots: [],
      answer: `$${total}$`,
      steps: [
        `두 원이 겹친 칸의 원소 ${words(both)}는 두 집합 $A$, $B$ 모두의 원소이다.`,
        `집합 $A$의 원소는 ${words(inA)}이므로 그 합은 $${sumTex(inA)}=${sA}$이다.`,
        `집합 $B$의 원소는 ${words(inB)}이므로 그 합은 $${sumTex(inB)}=${sB}$이다.`,
        `따라서 구하는 값은 $${sA}+${sB}=${total}$이다.`,
      ],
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
  check(_slots, _form, _choices, graph) {
    const read = graph.venn;
    need(
      !!read && read.sets.join() === "A,B" && read.layout === "meet",
      "두 원이 만나는 벤 그림이 아니다",
    );
    const cell = (k: string) => (read!.cells[k] ?? []).map(Number);
    const [onlyA, both, onlyB] = [cell("A"), cell("A,B"), cell("B")];
    need(
      [...onlyA, ...both, ...onlyB].every(Number.isInteger) && both.length > 0,
    );
    const [sA, sB] = [sum([...onlyA, ...both]), sum([...both, ...onlyB])];
    return withGraph(res(sA + sB, [sA], [sB], [sA + sB]), {
      venn: {
        sets: read!.sets,
        cells: Object.entries(read!.cells).map(([k, items]) => ({
          in: k ? k.split(",") : [],
          items,
        })),
      },
    });
  },
});
