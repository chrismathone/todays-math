/**
 * HC20201 H3 — 세 원의 벤다이어그램에서 원소마다 속한 집합을 모두 세어 묻는 원소의 합을 구한다(심화하 객관식 · 그림 ·
 * 묶음 V). 묻는 것 셋: 집합 C 의 모든 원소 · 두 집합 이상에 속하는 원소 · 한 집합에만 속하는 원소.
 * 가운데 칸(세 원이 모두 겹친 칸)의 원소는 세 집합 모두의 원소다 — 흔한 잘못은 가운데 칸을 빠뜨리거나, 한 집합에만
 * 속한다고 보거나, 두 원이 겹친 칸 하나를 빠뜨리는 것이다. 발문에는 칸의 원소가 없다 — 그림에서만 풀린다.
 * 칸마다 원소는 하나 또는 없음(세 원의 칸은 좁다), 가운데 칸에는 늘 하나.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";
import { span, sum } from "../sets/core";

/** [묻는 것(0 C · 1 두 집합 이상 · 2 한 집합에만), 칸의 있고 없음(A · B · C · AB · AC · BC 차례의 비트)] */
type A = [number, number];
const NAMES = ["A", "B", "C"];
const CELLS = [
  ["A"],
  ["B"],
  ["C"],
  ["A", "B"],
  ["A", "C"],
  ["B", "C"],
] as const;
const key = (xs: readonly string[]) => [...xs].sort().join(",");
/** 칸마다의 원소(칸 열쇠 → 수) — 칸의 있고 없음으로 정해지는 차례로 1 ~ 9 를 섞어 나누어 준다 */
export function cellsH3(mask: number): Map<string, number> {
  let seed = 3 + 37 * mask;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  // 세 원의 칸은 좁아 두 자리 수가 들지 않는 칸이 있다 — 한 자리 수만 쓴다
  const order = span(1, 9)
    .map((v) => [next(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
  const out = new Map<string, number>();
  let i = 0;
  CELLS.forEach((c, b) => {
    if (mask & (1 << b)) out.set(key(c), order[i++]!);
  });
  out.set("A,B,C", order[i]!);
  return out;
}
const ALL = ["A", "B", "C", "A,B", "A,C", "B,C", "A,B,C"];
/** 묻는 것마다 더하는 칸 */
export const WANT: readonly (readonly string[])[] = [
  ["C", "A,C", "B,C", "A,B,C"],
  ["A,B", "A,C", "B,C", "A,B,C"],
  ["A", "B", "C"],
];
/**
 * 흔한 잘못: [더한 칸(같은 칸을 여러 번 더하면 여러 번 적는다), 설명, 설명이 이름을 댄 칸 — 비어 있으면 그 잘못이 아니다].
 * 값은 칸 목록에서 계산한다 — 설명과 값이 따로 놀지 않게.
 */
const SLIPS: readonly (readonly [
  readonly string[],
  string,
  readonly string[],
])[][] = [
  [
    [["C", "A,C", "B,C"], "가운데 칸을 빠뜨렸다.", ["A,B,C"]],
    [
      ["C", "A,B,C"],
      "$C$에만 속하는 칸과 가운데 칸만 읽고, 두 원이 겹친 칸을 빠뜨렸다.",
      ["A,C", "B,C"],
    ],
    [["C", "A,C", "A,B,C"], "$B$, $C$ 두 원만 겹친 칸을 빠뜨렸다.", ["B,C"]],
    [["C", "B,C", "A,B,C"], "$A$, $C$ 두 원만 겹친 칸을 빠뜨렸다.", ["A,C"]],
    [ALL, "그림의 원소를 모두 더했다.", []],
    [["C"], "$C$에만 속하는 칸만 읽었다.", ["C"]],
    [
      ["C", "A,C", "B,C", "A,B,C", "A,B"],
      "가운데 칸 위의 $A$, $B$ 두 원만 겹친 칸도 $C$의 원 안으로 보았다.",
      ["A,B"],
    ],
    [["A", "B", "A,B"], "$C$의 원 밖의 칸을 더했다.", ["A", "B", "A,B"]],
  ],
  [
    [
      ["A,B", "A,C", "B,C"],
      "가운데 칸은 세 집합의 원소라 «두 집합 이상»이 아니라고 보아 뺐다.",
      ["A,B,C"],
    ],
    [["A,B,C"], "세 집합에 모두 속하는 가운데 칸만 더했다.", ["A,B,C"]],
    [
      ["A,B", "A,C", "B,C", "A,B,C", "A,B,C", "A,B,C"],
      "가운데 칸의 원소를 속한 집합의 수만큼 세 번 더했다.",
      ["A,B,C"],
    ],
    [["A", "B", "C"], "한 집합에만 속하는 원소를 더했다.", ["A", "B", "C"]],
    [ALL, "그림의 원소를 모두 더했다.", []],
  ],
  [
    [
      ["A", "B", "C", "A,B,C"],
      "가운데 칸의 원소도 한 집합에만 속한다고 보아 함께 더했다.",
      ["A,B,C"],
    ],
    [
      ["A,B", "A,C", "B,C", "A,B,C"],
      "두 집합 이상에 속하는 원소를 더했다.",
      ["A,B", "A,C", "B,C"],
    ],
    [
      ["A", "B", "C", "A,B", "A,C", "B,C"],
      "가운데 칸만 빼고 모두 더했다.",
      ["A,B", "A,C", "B,C"],
    ],
    [ALL, "그림의 원소를 모두 더했다.", []],
  ],
];
const add = (m: Map<string, number>, ks: readonly string[]) =>
  sum(ks.map((k) => m.get(k) ?? 0));
/** 칸의 원소로 묻는 것의 정답과 흔한 잘못(이름 댄 칸이 비면 빼고, 값이 정답이나 앞의 잘못과 같으면 뺀다) */
export function choicesH3(ask: number, mask: number) {
  const m = cellsH3(mask);
  const right = add(m, WANT[ask]!);
  const seen = new Set([right]);
  const wrongs: [number, string][] = SLIPS[ask]!.filter(
    ([, , named]) => !named.length || named.some((k) => m.has(k)),
  )
    .map(([ks, why]): [number, string] => [add(m, ks), why])
    .filter(([w]) => !seen.has(w) && !!seen.add(w));
  return { right, wrongs, cells: m };
}
/** 정답이 크기 차례로 놓일 자리를 조건마다 고르게 — 잘못 넷을 골라 자리를 정한다(H1 과 같은 꾀) */
function pickFour(ask: number, mask: number): [number, string][] {
  const { right, wrongs } = choicesH3(ask, mask);
  const target = (mask * 3 + ask) % 5;
  const sets: [number, string][][] = [];
  const go = (from: number, got: [number, string][]) => {
    if (got.length === 4) return void sets.push(got);
    for (let i = from; i < wrongs.length; i += 1)
      go(i + 1, [...got, wrongs[i]]);
  };
  go(0, []);
  const rank = (s: [number, string][]) => s.filter(([w]) => w < right).length;
  return sets.reduce((best, s) =>
    Math.abs(rank(s) - target) < Math.abs(rank(best) - target) ? s : best,
  );
}
/** 묻는 것을 바꾸지 않는 이름 맞바꿈으로 같은 칸 모양을 하나로 — C 를 묻는 것은 A · B 만 맞바꾼다 */
function canon(ask: number, mask: number): string {
  const perms =
    ask === 0
      ? [
          [0, 1, 2],
          [1, 0, 2],
        ]
      : [
          [0, 1, 2],
          [0, 2, 1],
          [1, 0, 2],
          [1, 2, 0],
          [2, 0, 1],
          [2, 1, 0],
        ];
  const forms = perms.map((p) =>
    CELLS.map((c, b) =>
      (mask >> b) & 1 ? key(c.map((n) => NAMES[p[NAMES.indexOf(n)]!]!)) : "",
    )
      .filter(Boolean)
      .sort()
      .join("|"),
  );
  return `${ask}:${forms.sort()[0]}`;
}
const PROMPTS = [
  "그림과 같이 세 집합 $A$, $B$, $C$를 벤다이어그램으로 나타내었을 때, 집합 $C$의 모든 원소의 합은?",
  "그림과 같이 세 집합 $A$, $B$, $C$를 벤다이어그램으로 나타내었을 때, 세 집합 가운데 두 집합 이상에 속하는 모든 원소의 합은?",
  "그림과 같이 세 집합 $A$, $B$, $C$를 벤다이어그램으로 나타내었을 때, 세 집합 가운데 한 집합에만 속하는 모든 원소의 합은?",
];

/**
 * 같은 문항 열쇠 — «두 집합 이상»과 «한 집합에만»은 같은 그림에서 서로 뒤집은 물음이라(둘의 합이 그림 전체의 합)
 * 묻는 것을 지우고 칸 모양만 본다(심화 검토 9 — 127 · 129).
 */
export function twinH3(ask: number, mask: number): string {
  return ask === 0 ? canon(0, mask) : `12:${canon(1, mask).slice(2)}`;
}
/**
 * 묻는 것으로 유형을 가른다(심화 검토 12) — 집합 C 의 합은 원 안의 수를 더하는 판단 하나라 응용,
 * 두 집합 이상 · 한 집합에만은 가운데 칸을 가르는 판단이 더해져 심화하.
 */
const build = (
  asks: readonly number[],
  o: {
    key: string;
    difficulty: "응용" | "심화하";
    title: string;
    bundle?: string;
    branch: string;
    count: number;
  },
) =>
  spec<A>({
    key: o.key,
    format: "객관식",
    difficulty: o.difficulty,
    title: o.title,
    ability: "reasoning",
    plan: "칸마다 그 원소가 어느 원들 안에 있는지 모두 센다. 가운데 칸은 세 원 안에, 두 원이 겹친 칸은 두 원 안에 있다.",
    why: "칸마다 원소가 속한 집합을 모두 세어야 하고, 특히 가운데 칸의 원소가 세 집합 모두의 원소임을 묻는 것에 맞게 판단해야 한다.",
    concepts: [5, 2],
    pre: [],
    ...(o.bundle ? { bundle: o.bundle } : {}),
    figure: { only: "세 원의 각 칸에 적힌 원소" },
    prompt: PROMPTS,
    args: [],
    more: {
      domain:
        "칸 일곱 가운데 가운데 칸에는 늘 원소 하나, 나머지 여섯 칸은 원소 하나 또는 없음. 원소는 1 ~ 9 의 서로 다른 수",
      when: "흔한 잘못(가운데 칸을 빠뜨림 · 한 집합으로 봄 · 겹친 칸을 빠뜨림 · 모두 더함)이 넷 이상 서로 다르고 정답과 다르다. 묻는 것에 드는 칸이 둘 이상 비어 있지 않다.",
      branch: o.branch,
      load: "원소 일곱 이하",
      each: () => {
        const out: A[] = [];
        for (let mask = 63; mask >= 0; mask -= 1)
          for (const ask of asks) out.push([ask, mask]);
        return out;
      },
      test: (ask, mask) => {
        const bits = (bs: number[]) => bs.filter((b) => (mask >> b) & 1).length;
        return (
          (choicesH3(ask, mask).wrongs.length < 4 && "오답이 넷보다 적음") ||
          (ask === 0 && bits([2, 4, 5]) < 2 && "C 의 칸이 적음") ||
          (ask === 1 && bits([3, 4, 5]) < 2 && "두 원이 겹친 칸이 적음") ||
          (ask === 2 && bits([0, 1, 2]) < 2 && "한 집합에만 속하는 칸이 적음")
        );
      },
      // 고른 보기의 잘못마다: 그림에 놓인 칸(그 칸의 수)만으로 설명대로 다시 더하면 보기의 값이고 정답과 다르다
      audit: (ask, mask) => {
        const m = cellsH3(mask);
        const right = add(m, WANT[ask]!);
        const four = pickFour(ask, mask);
        if (four.length !== 4 || new Set(four.map(([w]) => w)).size !== 4)
          return "잘못이 넷이 아님";
        for (const [w, why] of four) {
          const slip = SLIPS[ask]!.find(([, t]) => t === why);
          if (!slip || add(m, slip[0]) !== w)
            return `설명대로 다시 더한 값이 보기와 다름: ${why}`;
          if (w === right) return `잘못이 정답과 같음: ${why}`;
          if (slip[2].length && !slip[2].some((k) => m.has(k)))
            return `설명의 칸이 비었음: ${why}`;
        }
        return false;
      },
      count: o.count,
      twin: (ask, mask) => twinH3(ask, mask),
      same: (ask, mask) => [`venn3:${twinH3(ask, mask)}`],
      // 묶음 V 에 더하는 판단은 «가운데 칸은 세 집합 모두의 원소» — 빼면 가운데 칸을 빠뜨리거나(C · 두 집합 이상) 한
      // 집합으로 본다(한 집합에만)
      drop: (ask, mask) =>
        `$${choicesH3(ask, mask).right + (ask === 2 ? 1 : -1) * cellsH3(mask).get("A,B,C")!}$`,
    },
    make(ask, mask) {
      const { right, cells } = choicesH3(ask, mask);
      const has = (k: string) => cells.has(k);
      const at = (k: string) => `$${cells.get(k)}$`;
      const names: Record<string, string> = {
        A: "$A$에만 속하는 칸",
        B: "$B$에만 속하는 칸",
        C: "$C$에만 속하는 칸",
        "A,B": "$A$, $B$ 두 원만 겹친 칸",
        "A,C": "$A$, $C$ 두 원만 겹친 칸",
        "B,C": "$B$, $C$ 두 원만 겹친 칸",
        "A,B,C": "세 원이 모두 겹친 가운데 칸",
      };
      const got = WANT[ask]!.filter(has);
      const vals = got.map((k) => cells.get(k)!);
      return {
        branch: ["집합 C", "두 집합 이상", "한 집합에만"][ask]!,
        form: ask,
        slots: [],
        answer: `$${right}$`,
        steps: [
          `세 집합 $A$, $B$, $C$ 모두에 속하는 원소는 세 원이 모두 겹친 가운데 칸의 ${at("A,B,C")}이다.`,
          ask === 0
            ? `집합 $C$의 원 안에는 $C$에만 속하는 칸, $C$와 다른 한 원이 겹친 두 칸, 가운데 칸이 있다.`
            : ask === 1
              ? `두 집합 이상에 속하는 원소는 두 원만 겹친 세 칸과 가운데 칸에 있다.`
              : `한 집합에만 속하는 원소는 다른 원과 겹치지 않는 세 칸에 있다. 가운데 칸은 세 집합에 속하므로 들지 않는다.`,
          `그 칸의 원소는 ${got.map((k) => `${names[k]}의 ${at(k)}`).join(", ")}이다.`,
          `따라서 구하는 합은 $${vals.join("+")}=${right}$이다.`,
        ],
        wrong: pickFour(ask, mask).map(([w, why]): Wrong => [`$${w}$`, why]),
        figure: venn({
          sets: NAMES,
          cells: [...cells].map(([k, x]) => ({
            in: k.split(","),
            items: [String(x)],
          })),
        }),
      };
    },
    check(_slots, form, choices, graph) {
      const read = graph.venn;
      need(
        !!read && read.sets.length === 3 && read.layout === "meet",
        "세 원이 만나는 벤 그림이 아니다",
      );
      const cell = (k: string) => (read!.cells[k] ?? []).map(Number);
      const [nA, nB, nC] = [read!.sets[0]!, read!.sets[1]!, read!.sets[2]!];
      need([nA, nB, nC].join() === "A,B,C");
      const want =
        form === 0
          ? ["C", "A,C", "B,C", "A,B,C"]
          : form === 1
            ? ["A,B", "A,C", "B,C", "A,B,C"]
            : ["A", "B", "C"];
      const vals = want.flatMap(cell);
      need(vals.every(Number.isInteger) && cell("A,B,C").length === 1);
      const t = sum(vals);
      const ok = choices.filter((c) => c.trim() === `$${t}$`);
      need(ok.length === 1, "정답인 보기가 하나가 아니다");
      return withGraph(res(ok[0]!, [...vals]), {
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

const readC = build([0], {
  key: "venn-read-three-c",
  difficulty: "응용",
  title: "세 집합의 벤다이어그램에서 한 집합의 원소를 모두 읽기",
  branch: "집합 C",
  // 갈래가 하나라 쏠림 상한(count 의 절반)이 넷이 되게 둔다
  count: 8,
});
/** 앞 판(88a7ba157)에서 검토를 지난 네 문항 그대로 — 난도 표시만 응용으로 옮겼다 */
export const vennReadThreeC: typeof readC = {
  ...readC,
  more: {
    ...readC.more!,
    each: () => [
      [0, 61],
      [0, 63],
      [0, 59],
      [0, 58],
    ],
  },
};
export const vennReadThree = build([1, 2], {
  key: "venn-read-three",
  difficulty: "심화하",
  title: "세 집합의 벤다이어그램에서 원소가 속한 집합을 모두 세기",
  bundle: "V",
  branch: "두 집합 이상 / 한 집합에만",
  count: 10,
});
