/**
 * HC20204 B4 — 벤다이어그램에서 A∪B 의 모든 원소의 합(기본 단답형 · 그림 · 묶음 V).
 *
 * 판단 하나: 합집합은 적어도 한 집합에 속하는 원소이고, 두 원이 겹친 칸의 원소는 한 번만 센다. 발문에는 원소가
 * 없다 — 그림의 칸에서만 풀린다. 검산은 `graph.venn`으로 그림의 칸을 거꾸로 읽는다.
 *
 * 흔한 잘못: 겹친 칸을 두 번 더함(A 의 합 + B 의 합) · 겹친 칸만 더함 · 한 원만 더함 — 모두 정답과 다르다(`test`).
 * 같은 문항: 칸마다의 원소 수가 같으면(원소의 이름만 다르면) 같은 문항이다. A, B 를 맞바꾼 것도 같다.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type HighCase } from "../../spec";
import { venn } from "../../venn";
import { span, sum, sumTex, words } from "./sets";

/** [A 에만, 겹친 칸, B 에만]의 원소 수 */
type Args = [p: number, q: number, r: number];
/** 칸마다의 원소 — 3 ~ 19 를 칸의 수로 정해지는 차례로 섞어 나누어 준다 */
export function cellsB4(p: number, q: number, r: number) {
  let seed = 11 + 17 * p + 31 * q + 5 * r;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const order = span(3, 19)
    .map((v) => [next(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
  const pick = (from: number, n: number) =>
    order.slice(from, from + n).sort((s, t) => s - t);
  // 겹친 칸에 원소가 셋이면 한 자리 수만 들어간다.
  const small = order.filter((v) => v < 10);
  const both = q === 3 ? small.slice(0, 3).sort((s, t) => s - t) : pick(0, q);
  const rest = order.filter((v) => !both.includes(v));
  return {
    onlyA: rest.slice(0, p).sort((s, t) => s - t),
    both,
    onlyB: rest.slice(p, p + r).sort((s, t) => s - t),
  };
}
export function valuesB4(p: number, q: number, r: number) {
  const { onlyA, both, onlyB } = cellsB4(p, q, r);
  const [a, b, c] = [sum(onlyA), sum(both), sum(onlyB)];
  return {
    total: a + b + c,
    /** 겹친 칸을 두 번 더함 */
    twice: a + 2 * b + c,
    /** 겹친 칸만 */
    middle: b,
    /** 한 원만 */
    one: Math.max(a, c) + b,
  };
}

export const vennUnionSum = spec<Args>({
  key: "venn-union-sum",
  format: "단답형",
  difficulty: "기본",
  title: "벤다이어그램에서 합집합의 원소의 합",
  ability: "calculation",
  plan: "두 원 가운데 적어도 한 원 안에 적힌 원소를 모두 모으고, 두 원이 겹친 칸의 원소는 한 번만 더한다.",
  why: "벤다이어그램의 칸을 읽어 합집합의 원소를 모으고, 겹친 칸의 원소를 한 번만 센다.",
  concepts: [1],
  pre: [],
  bundle: "V",
  figure: { only: "두 원의 각 칸에 적힌 원소" },
  prompt:
    "그림과 같이 두 집합 $A$, $B$를 벤다이어그램으로 나타내었다. 집합 $A\\cup B$의 모든 원소의 합을 구하시오.",
  args: [],
  more: {
    domain: "A 에만 · 겹친 칸 · B 에만의 원소는 각각 1 ~ 3 개, 모두 7 개 이하, 원소는 3 ~ 19",
    when: "흔한 잘못(겹친 칸을 두 번 · 겹친 칸만 · 한 원만)의 합이 정답과 다르다.",
    branch: "겹친 칸의 원소 1개 / 2개 / 3개",
    load: "원소 일곱 개 이하",
    each: () => {
      const out: Args[] = [];
      for (const q of [1, 2, 3])
        for (const p of [1, 2, 3])
          for (const r of [1, 2, 3]) if (p <= r && p + q + r <= 7) out.push([p, q, r]);
      return out;
    },
    test: (p, q, r) => {
      const { total, ...wrong } = valuesB4(p, q, r);
      return Object.values(wrong).includes(total) && "잘못의 합이 정답과 같다";
    },
    count: 10,
    // 칸마다의 원소 수가 같으면 같은 문항이다(원소 이름만 다름). A, B 를 맞바꾼 것은 `each`에서 p ≤ r 로 지웠다.
    same: (p, q, r) => [`vennUnion:${p},${q},${r}`],
    // 묶음 V 에 더하는 판단 «겹친 칸은 한 번만» — 빼면 A 의 합과 B 의 합을 더한 값
    drop: (p, q, r) => `$${valuesB4(p, q, r).twice}$`,
  },
  make: build,
  check(_slots, _form, _choices, graph) {
    const read = graph.venn;
    need(
      !!read && read.sets.join() === "A,B" && read.layout === "meet",
      "두 원이 만나는 벤 그림이 아니다",
    );
    const cell = (k: string) => (read!.cells[k] ?? []).map(Number);
    const [onlyA, both, onlyB] = [cell("A"), cell("A,B"), cell("B")];
    const all = [...onlyA, ...both, ...onlyB];
    need(all.every(Number.isInteger) && both.length > 0 && new Set(all).size === all.length);
    const total = all.reduce((s, v) => s + v, 0);
    return withGraph(res(total, [total]), {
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

function build(p: number, q: number, r: number): HighCase {
  const { onlyA, both, onlyB } = cellsB4(p, q, r);
  const all = [...onlyA, ...both, ...onlyB].sort((s, t) => s - t);
  const total = sum(all);
  return {
    branch: `겹친 칸의 원소 ${q}개`,
    slots: [],
    answer: `$${total}$`,
    steps: [
      `집합 $A\\cup B$의 원소는 두 원 가운데 적어도 한 원 안에 적힌 원소 ${words(all)}이다.`,
      `두 원이 겹친 칸의 원소 ${words(both)}는 두 집합에 모두 속하지만 $A\\cup B$의 원소로는 한 번만 센다.`,
      `따라서 구하는 합은 $${sumTex(all)}=${total}$이다.`,
    ],
    figure: venn({
      sets: ["A", "B"],
      cells: [
        { in: ["A"], items: onlyA.map(String) },
        { in: ["A", "B"], items: both.map(String) },
        { in: ["B"], items: onlyB.map(String) },
      ],
    }),
  };
}
