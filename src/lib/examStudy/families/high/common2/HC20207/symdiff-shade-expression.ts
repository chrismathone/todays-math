/**
 * HC20207 B6 — 네모 안 두 원의 빗금 친 부분을 나타내는 집합을 △ 가 든 식에서 고른다(기본 객관식 · 묶음 E · 그림).
 * 보기의 식마다 칸(A 에만 · 두 집합에 모두 · B 에만 · 두 원 밖)을 읽어 빗금과 견준다. 대칭차는 «어느 한쪽에만 든 칸»으로 읽는다.
 *
 * 빗금 갈래 다섯: A△B · (A△B)ᶜ · A△B 와 두 원 밖 · A 에만 · 두 집합에 모두. «B 에만»은 A 와 B 의 이름을 바꾼 그림이라 뺐다.
 * 첫째 오답은 정답 식의 △ 를 흔한 실수대로 읽은 식이다(∪ 로 · A−B 로 — `audit`). 보기 다섯의 칸은 서로 다르다.
 * 같은 문항: 빗금 칸이 같은 것 — 갈래마다 한 문항.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";
import { type Cell, CELLS, cellWords, regionOf } from "./region";

type A = [number];
/** [빗금 칸, 정답 식, 첫째 오답이 △ 를 읽은 꼴, 오답 [식, 까닭] 넷] */
const PLAN: readonly [
  string,
  string,
  "cup" | "minus",
  readonly (readonly [string, string])[],
][] = [
  [
    "ab",
    "(A\\cup B)\\triangle(A\\cap B)",
    "cup",
    [
      [
        "(A\\cup B)\\cup(A\\cap B)",
        "$\\triangle$를 합집합으로 보아 두 집합에 모두 있는 부분까지 넣었다.",
      ],
      ["A-B", "한쪽 차집합만 보아 $B$에만 있는 부분을 빠뜨렸다."],
      [
        "(A\\cup B)\\triangle A",
        "$A\\cap B$ 대신 $A$와의 대칭차집합을 구해 $B$에만 있는 부분만 남겼다.",
      ],
      ["(A\\cap B)^{C}", "두 원의 바깥 부분까지 넣었다."],
    ],
  ],
  [
    "co",
    "(A\\triangle B)^{C}",
    "cup",
    [
      [
        "(A\\cup B)^{C}",
        "$\\triangle$를 합집합으로 보아 두 집합에 모두 있는 부분을 빠뜨렸다.",
      ],
      ["A\\triangle B", "여집합을 빠뜨려 빗금 치지 않은 부분을 읽었다."],
      ["A\\cap B", "두 원의 바깥 부분을 빠뜨렸다."],
      [
        "(A-B)^{C}",
        "$A\\triangle B$ 대신 $A-B$만 보아 $B$에만 있는 부분까지 넣었다.",
      ],
    ],
  ],
  [
    "abo",
    "(A\\triangle B)\\cup(A\\cup B)^{C}",
    "cup",
    [
      [
        "(A\\cup B)\\cup(A\\cup B)^{C}",
        "$\\triangle$를 합집합으로 보아 두 집합에 모두 있는 부분까지 넣었다.",
      ],
      ["A\\triangle B", "두 원의 바깥 부분을 빠뜨렸다."],
      [
        "(A\\triangle B)^{C}",
        "$A\\triangle B$의 바깥을 읽어 두 집합에 모두 있는 부분을 넣고 한쪽에만 있는 부분을 뺐다.",
      ],
      [
        "(A-B)\\cup(A\\cup B)^{C}",
        "$A\\triangle B$ 대신 $A-B$만 보아 $B$에만 있는 부분을 빠뜨렸다.",
      ],
    ],
  ],
  [
    "a",
    "(A\\triangle B)\\cap A",
    "cup",
    [
      [
        "(A\\cup B)\\cap A",
        "$\\triangle$를 합집합으로 보아 두 집합에 모두 있는 부분까지 넣었다.",
      ],
      ["(A\\triangle B)\\cup A", "$\\cap$ 기호를 $\\cup$ 기호로 읽었다."],
      ["(A\\triangle B)\\cap B", "$A$와 $B$를 바꾸어 읽었다."],
      [
        "A\\triangle B",
        "$A$와의 교집합을 빠뜨려 $B$에만 있는 부분까지 넣었다.",
      ],
    ],
  ],
  [
    "c",
    "(A\\cup B)-(A\\triangle B)",
    "minus",
    [
      [
        "(A\\cup B)-(A-B)",
        "$A\\triangle B$ 대신 $A-B$만 보아 $B$에만 있는 부분을 남겼다.",
      ],
      [
        "(A\\cup B)\\cap(A\\triangle B)",
        "차집합을 교집합으로 읽어 빼야 할 부분을 남겼다.",
      ],
      [
        "U-(A\\triangle B)",
        "$A\\cup B$ 대신 $U$에서 빼어 두 원의 바깥 부분까지 넣었다.",
      ],
      ["(A\\cup B)-B", "$A\\triangle B$ 대신 $B$를 빼었다."],
    ],
  ],
];
const BRANCH = [
  "한쪽에만",
  "한쪽에만의 바깥",
  "한쪽에만과 두 원 밖",
  "A 에만",
  "두 집합에 모두",
];
const SHADE: Record<Cell, string[]> = {
  a: ["A"],
  c: ["A", "B"],
  b: ["B"],
  o: [],
};
const CELL_OF: Record<string, Cell> = { A: "a", "A,B": "c", B: "b", "": "o" };
const m = (t: string) => `$${t}$`;
/** 특수한 경우(A=∅ · B=∅)에 남는 칸 — A=B · A∩B=∅ 는 빗금 «두 집합에 모두»를 지워 그림과 맞지 않아 뺐다 */
const CASES = ["bo", "ao"];
const within = (key: string, keep: string) =>
  CELLS.filter((c) => key.includes(c) && keep.includes(c)).join("");
/** 첫째 오답이 정답 식의 △ 를 그 꼴대로 읽은 식인가 */
const misread = (answer: string, how: "cup" | "minus") =>
  how === "cup"
    ? answer.replace("\\triangle", "\\cup")
    : answer.replace("A\\triangle B", "A-B");

export const symdiffShadeExpression = spec<A>({
  key: "symdiff-shade-expression",
  format: "객관식",
  difficulty: "기본",
  title: "벤다이어그램의 빗금 친 부분을 대칭차집합으로 나타내기",
  ability: "understanding",
  plan: "빗금 친 부분이 어느 칸인지 정하고, 보기의 식마다 △ 를 «어느 한쪽에만 든 칸»으로 읽어 나타내는 칸을 견준다.",
  why: "A△B 는 A 와 B 가운데 한쪽에만 든 칸이다 — 합집합으로 보거나 한쪽 차집합만 보면 칸 하나가 어긋난다.",
  concepts: [6, 7],
  pre: [],
  bundle: "E",
  figure: { only: "네모 안 두 원과 빗금 친 칸" },
  prompt:
    "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 다음 그림은 전체집합 $U$의 두 부분집합 $A$, $B$를 나타낸 벤다이어그램이다. 빗금 친 부분을 나타내는 집합은?",
  args: [],
  more: {
    domain: "빗금 갈래 다섯",
    when: "보기 다섯의 칸이 서로 다르다. 특수한 경우(A=∅ · B=∅)로 골라도 정답과 같은 칸의 보기가 둘 이상 남는다.",
    branch: BRANCH.join(" / "),
    load: "보기 다섯",
    each: () => PLAN.map((_, i): A => [i]),
    test: (i) => {
      const [shade, answer, , wrong] = PLAN[i];
      if (regionOf(answer) !== shade) return "정답 식의 칸이 빗금과 다름";
      const regions = wrong.map(([t]) => regionOf(t));
      if (regions.some((r) => r === null || r === shade))
        return "오답의 칸이 빗금과 같음";
      if (new Set(regions).size !== regions.length) return "오답끼리 칸이 같음";
      for (const keep of CASES)
        if (
          regions.filter((r) => within(r!, keep) === within(shade, keep))
            .length < 1
        )
          return `특수한 경우 ${keep} 로 정답 하나만 남음`;
      return false;
    },
    count: 10,
    twin: (i) => PLAN[i][0],
    same: (i) => [`E:shade:${PLAN[i][0]}`],
    // 묶음 E 의 바탕(칸 읽기)만 하고 △ 를 흔한 실수대로 읽은 풀이가 고르는 보기
    drop: (i) => m(PLAN[i][3][0][0]),
    audit: (i) => {
      const [, answer, how, wrong] = PLAN[i];
      if (misread(answer, how) !== wrong[0][0])
        return "첫째 오답이 정답 식의 △ 를 잘못 읽은 식이 아니다";
      return (
        regionOf(wrong[0][0]) === regionOf(answer) &&
        "잘못 읽은 식의 칸이 정답과 같다"
      );
    },
  },
  make(i) {
    const [shade, answer, , wrong] = PLAN[i];
    const all = [answer, ...wrong.map(([t]) => t)];
    return {
      branch: BRANCH[i],
      slots: [],
      answer: m(answer),
      wrong: wrong.map(([t, why]): Wrong => [m(t), why]),
      steps: [
        `빗금 친 부분은 ${cellWords(shade)}이다.`,
        "$A\\triangle B$는 $A$와 $B$ 가운데 어느 한쪽에만 있는 부분, 곧 $A$에만 있는 부분과 $B$에만 있는 부분이다.",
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
    const key = CELLS.filter((c) => cells.has(c)).join("");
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
