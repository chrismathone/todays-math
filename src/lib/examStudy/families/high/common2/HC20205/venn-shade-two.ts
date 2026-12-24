/**
 * HC20205 A1 — 네모 안 두 원의 빗금 친 부분을 나타내는 집합(응용 객관식 · 묶음 V · 그림). 보기는 여집합 · 차집합으로 쓴
 * 식이고, 식마다 벤다이어그램의 어느 칸인지 읽어 빗금과 견준다.
 *
 * 빗금 갈래 넷: A 에만 · 두 원 밖 · A 의 바깥 · A∩B 의 바깥. 설계의 «A 에만과 바깥»은 «B 의 바깥»과 같은 칸이라
 * «A∩B 의 바깥»으로 바꿨다. «B 에만» · «B 의 바깥»은 A 와 B 의 이름을 바꾼 그림(거울)이라 같은 문항으로 뺐다.
 * 드모르간으로만 같아지는 식(Aᶜ∩Bᶜ · Aᶜ∪Bᶜ)은 보기에 두지 않는다. 같은 문항: 빗금 칸이 같은 것 — 갈래마다 한 문항.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";
import { type Cell, cellWords, regionOf } from "./region";

type A = [number];
/** [빗금 칸, 정답 식, 오답 [식, 까닭] 넷 — 첫째는 A 와 B 를 바꾸거나 ∪ · ∩ 를 바꾼 것(묶음의 바탕만 한 풀이가 고른다)] */
const PLAN: readonly [
  string,
  string,
  readonly (readonly [string, string])[],
][] = [
  [
    "a",
    "A\\cap B^{C}",
    [
      ["B\\cap A^{C}", "$A$와 $B$를 바꾸어 읽었다."],
      ["A\\cap B", "$B^{C}$를 $B$로 보았다."],
      ["B^{C}", "$B$의 바깥 전체로 읽어 두 원의 바깥 부분까지 넣었다."],
      ["U-A", "빗금 친 부분을 $A$의 바깥으로 보았다."],
    ],
  ],
  [
    "o",
    "U-(A\\cup B)",
    [
      ["U-(A\\cap B)", "$\\cup$ 기호와 $\\cap$ 기호를 바꾸어 읽었다."],
      ["A^{C}", "$B$에만 있는 부분까지 넣었다."],
      ["B^{C}", "$A$에만 있는 부분까지 넣었다."],
      ["A\\cup B", "$U$에서 빼지 않고 $A\\cup B$를 그대로 썼다."],
    ],
  ],
  [
    "bo",
    "A^{C}",
    [
      ["B^{C}", "$A$와 $B$를 바꾸어 읽었다."],
      ["B-A", "두 원의 바깥 부분을 빠뜨렸다."],
      ["(A\\cup B)^{C}", "$B$에만 있는 부분을 빠뜨렸다."],
      ["U-(A-B)", "$A$에만 있는 부분만 뺐다."],
    ],
  ],
  [
    "abo",
    "(A\\cap B)^{C}",
    [
      ["(A\\cup B)^{C}", "$\\cup$ 기호와 $\\cap$ 기호를 바꾸어 읽었다."],
      ["A\\cap B", "빗금 치지 않은 부분을 읽었다."],
      ["A^{C}", "$A$에만 있는 부분을 빠뜨렸다."],
      ["B^{C}", "$B$에만 있는 부분을 빠뜨렸다."],
    ],
  ],
];
const BRANCH = ["A 에만", "두 원 밖", "A 의 바깥", "A∩B 의 바깥"];
const SHADE: Record<Cell, string[]> = {
  a: ["A"],
  c: ["A", "B"],
  b: ["B"],
  o: [],
};
const CELL_OF: Record<string, Cell> = { A: "a", "A,B": "c", B: "b", "": "o" };
const m = (t: string) => `$${t}$`;

export const vennShadeTwo = spec<A>({
  key: "venn-shade-two",
  format: "객관식",
  difficulty: "응용",
  title: "벤다이어그램의 빗금 친 부분을 여집합과 차집합으로 나타내기",
  ability: "understanding",
  plan: "빗금 친 부분이 어느 칸인지 정하고, 보기의 식마다 그 식이 나타내는 칸을 읽어 견준다.",
  why: "A−B 는 A 에만, Aᶜ 는 A 의 바깥이다 — 식이 나타내는 칸을 하나씩 읽어야 빗금과 맞는 식을 고를 수 있다.",
  concepts: [1, 2, 3, 4],
  pre: [],
  bundle: "V",
  figure: { only: "네모 안 두 원과 빗금 친 칸" },
  prompt:
    "그림과 같이 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 벤다이어그램의 빗금 친 부분을 나타내는 집합은?",
  args: [],
  more: {
    domain: "빗금 갈래 넷",
    when: "오답 넷의 칸이 빗금과 다르고 서로도 다르다.",
    branch: BRANCH.join(" / "),
    load: "보기 다섯",
    each: () => PLAN.map((_, i): A => [i]),
    test: (i) => {
      const [shade, answer, wrong] = PLAN[i];
      if (regionOf(answer) !== shade) return "정답 식의 칸이 빗금과 다름";
      const regions = wrong.map(([t]) => regionOf(t));
      if (regions.some((r) => r === null || r === shade))
        return "오답의 칸이 빗금과 같음";
      return new Set(regions).size !== regions.length && "오답끼리 칸이 같음";
    },
    count: 10,
    twin: (i) => PLAN[i][0],
    same: (i) => [`V:shade:${PLAN[i][0]}`],
    // 묶음 V 의 바탕(칸 읽기)만 하고 A · B 또는 ∪ · ∩ 를 바꾸어 읽은 풀이가 고르는 보기
    drop: (i) => m(PLAN[i][2][0][0]),
    // 오답의 까닭대로 칸을 고친 결과가 그 오답의 칸이다 — «바꾸어 읽음»은 A · B 또는 ∪ · ∩ 를 맞바꾼 식의 칸
    audit: (i) => {
      const [shade, answer, wrong] = PLAN[i];
      const swap = wrong[0][0];
      const backs = [
        swap.replace(/\\cup|\\cap/g, (w) =>
          w === "\\cup" ? "\\cap" : "\\cup",
        ),
        swap.replace(/[AB]/g, (w) => (w === "A" ? "B" : "A")),
      ];
      if (!backs.some((t) => regionOf(t) === shade))
        return "바꾸어 읽은 식을 되돌려도 빗금이 아니다";
      return (
        regionOf(answer) === regionOf(swap) &&
        "바꾸어 읽은 식의 칸이 정답과 같다"
      );
    },
  },
  make(i) {
    const [shade, answer, wrong] = PLAN[i];
    const all = [answer, ...wrong.map(([t]) => t)];
    return {
      branch: BRANCH[i],
      slots: [],
      answer: m(answer),
      wrong: wrong.map(([t, why]): Wrong => [m(t), why]),
      steps: [
        `빗금 친 부분은 ${cellWords(shade)}이다.`,
        all
          .slice(1)
          .map((t) => `${m(t)}는 ${cellWords(regionOf(t)!)}이다.`)
          .join(" "),
        `${m(answer)}는 ${cellWords(shade)}이므로 빗금 친 부분과 같다.`,
        `따라서 빗금 친 부분을 나타내는 집합은 ${m(answer)}이다.`,
      ],
      figure: venn({
        universe: "U",
        sets: ["A", "B"],
        layout: "meet",
        shade: [...shade].map((c) => SHADE[c as Cell]),
      }),
    };
  },
  check(_slots, _form, choices, graph) {
    const read = graph.venn;
    need(
      !!read &&
        read.universe === "U" &&
        read.sets.join() === "A,B" &&
        read.layout === "meet",
      "네모 안 두 원이 아니다",
    );
    const cells = new Set(read!.shaded.map((k) => CELL_OF[k]));
    need(cells.size > 0 && ![...cells].includes(undefined as unknown as Cell));
    const key = ["a", "c", "b", "o"]
      .filter((c) => cells.has(c as Cell))
      .join("");
    const ok = choices.filter((ch) => regionOf(ch) === key);
    need(ok.length === 1, "빗금과 같은 보기가 하나가 아니다");
    return withGraph(res(ok[0]), {
      venn: {
        universe: "U",
        sets: read!.sets,
        layout: "meet",
        shade: read!.shaded.map((k) => (k ? k.split(",") : [])),
      },
    });
  },
});
