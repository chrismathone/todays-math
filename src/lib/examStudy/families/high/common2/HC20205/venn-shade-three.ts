/**
 * HC20205 H6 — 네모 안 세 원의 빗금 친 부분을 나타내는 집합(심화하 객관식 · 묶음 V · 그림). 보기는 −, ᶜ, ∩, ∪ 로 쓴 식이고,
 * 식마다 여덟 칸 가운데 어느 칸인지 읽어 빗금과 견준다.
 *
 * 판단 둘 이상(심화하): 식 안에서 ∩ · ∪ 로 먼저 묶인 칸을 정하고(괄호 안), 그다음 차집합 · 여집합으로 빼거나 뒤집는다 —
 * 칸 여덟을 두 단계로 읽어야 하고, 오답은 그 가운데 한 단계를 바꾼 식이다.
 * 빗금 갈래 여덟은 A, B, C 의 이름을 바꾸어 같아지는 것(거울)을 하나로 친 서로 다른 꼴이다. 드모르간으로만 같아지는 식은
 * 두지 않고, 보기 다섯의 칸은 서로 다르다. 같은 문항: 빗금 칸이 같은 것.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";
import { cellWords3, regionOf3 } from "./region";

type A = [number];
/** [빗금 칸, 정답 식, 오답 [식, 까닭] 넷 — 첫째는 ∪ · ∩ 를 바꾸거나 두 집합을 맞바꾼 것] */
const PLAN: readonly [
  string,
  string,
  readonly (readonly [string, string])[],
][] = [
  [
    "1",
    "A-(B\\cup C)",
    [
      ["A-(B\\cap C)", "$\\cup$ 기호와 $\\cap$ 기호를 바꾸어 읽었다."],
      ["A-B", "$C$를 빼지 않았다."],
      ["(B\\cup C)-A", "빼는 쪽과 빼이는 쪽을 바꾸었다."],
      ["(A-B)\\cup C", "$C$를 빼지 않고 더했다."],
    ],
  ],
  [
    "3",
    "(A\\cap B)-C",
    [
      ["(A\\cup B)-C", "$\\cap$ 기호와 $\\cup$ 기호를 바꾸어 읽었다."],
      ["A\\cap B", "$C$를 빼지 않았다."],
      ["C-(A\\cap B)", "빼는 쪽과 빼이는 쪽을 바꾸었다."],
      ["A\\cap B\\cap C", "$C$를 빼는 대신 $C$와의 교집합을 구했다."],
    ],
  ],
  [
    "0",
    "(A\\cup B\\cup C)^{C}",
    [
      ["(A\\cap B\\cap C)^{C}", "$\\cup$ 기호와 $\\cap$ 기호를 바꾸어 읽었다."],
      ["(A\\cup B)^{C}", "$C$를 빠뜨려 $C$에만 있는 부분까지 넣었다."],
      ["A^{C}", "$A$의 바깥만 보았다."],
      ["A\\cup B\\cup C", "여집합을 구하지 않았다."],
    ],
  ],
  [
    "1,2,3",
    "(A\\cup B)-C",
    [
      ["(A\\cap B)-C", "$\\cup$ 기호와 $\\cap$ 기호를 바꾸어 읽었다."],
      ["C-(A\\cup B)", "빼는 쪽과 빼이는 쪽을 바꾸었다."],
      ["A\\cup B", "$C$를 빼지 않았다."],
      ["(A\\cup B)\\cap C", "$C$를 빼는 대신 $C$와의 교집합을 구했다."],
    ],
  ],
  [
    "1,3",
    "A\\cap C^{C}",
    [
      ["C\\cap A^{C}", "$A$와 $C$를 바꾸어 읽었다."],
      ["A\\cap C", "$C^{C}$를 $C$로 보았다."],
      ["A-B", "$C$ 대신 $B$를 뺐다."],
      ["C^{C}", "$A$의 바깥까지 넣었다."],
    ],
  ],
  [
    "4,5,6",
    "C-(A\\cap B)",
    [
      ["C-(A\\cup B)", "$\\cap$ 기호와 $\\cup$ 기호를 바꾸어 읽었다."],
      ["(A\\cap B)-C", "빼는 쪽과 빼이는 쪽을 바꾸었다."],
      ["C", "$A\\cap B$를 빼지 않았다."],
      ["(A\\cap B)^{C}", "$C$의 바깥까지 넣었다."],
    ],
  ],
  [
    "0,4",
    "U-(A\\cup B)",
    [
      ["U-(A\\cap B)", "$\\cup$ 기호와 $\\cap$ 기호를 바꾸어 읽었다."],
      ["C-(A\\cup B)", "세 원의 바깥을 빠뜨렸다."],
      ["(A\\cup B\\cup C)^{C}", "$C$에만 있는 부분을 빠뜨렸다."],
      ["A\\cup B", "$U$에서 빼지 않았다."],
    ],
  ],
  [
    "1,3,5",
    "A-(B\\cap C)",
    [
      ["A-(B\\cup C)", "$\\cap$ 기호와 $\\cup$ 기호를 바꾸어 읽었다."],
      ["(B\\cap C)-A", "빼는 쪽과 빼이는 쪽을 바꾸었다."],
      ["A", "$B\\cap C$를 빼지 않았다."],
      ["A\\cap B\\cap C", "$B\\cap C$를 빼는 대신 교집합을 구했다."],
    ],
  ],
];
const NAMES = ["A", "B", "C"];
/** 칸 번호 → 그 칸이 드는 집합의 이름들 */
const namesOf = (m: number) => NAMES.filter((_, i) => m & (1 << i));
const maskOf = (key: string) =>
  key ? key.split(",").reduce((s, n) => s | (1 << NAMES.indexOf(n)), 0) : 0;
const m = (t: string) => `$${t}$`;

export const vennShadeThree = spec<A>({
  key: "venn-shade-three",
  format: "객관식",
  difficulty: "응용",
  title: "세 집합의 벤다이어그램의 빗금 친 부분을 식으로 나타내기",
  ability: "understanding",
  plan: "빗금 친 칸을 정하고, 보기의 식마다 괄호 안을 먼저 칸으로 읽은 뒤 차집합 · 여집합을 써서 나타내는 칸을 구해 견준다.",
  why: "세 집합의 식은 괄호 안의 ∩ · ∪ 로 칸을 먼저 묶고 차집합 · 여집합으로 빼거나 뒤집는다 — 두 단계를 차례로 읽어야 한다.",
  concepts: [2, 3, 4],
  pre: [],
  bundle: "V",
  figure: { only: "네모 안 세 원과 빗금 친 칸" },
  prompt:
    "그림과 같이 전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 벤다이어그램의 빗금 친 부분을 나타내는 집합은?",
  args: [],
  more: {
    domain: "빗금 갈래 여덟",
    when: "보기 다섯의 칸이 서로 다르고 정답만 빗금과 같다.",
    branch: "칸 하나 / 칸 둘 이상",
    load: "보기 다섯",
    each: () => PLAN.map((_, i): A => [i]),
    test: (i) => {
      const [shade, answer, wrong] = PLAN[i];
      if (regionOf3(answer) !== shade) return "정답 식의 칸이 빗금과 다름";
      const regions = wrong.map(([t]) => regionOf3(t));
      if (regions.some((r) => r === null || r === shade))
        return "오답의 칸이 빗금과 같음";
      return new Set(regions).size !== regions.length && "오답끼리 칸이 같음";
    },
    count: 10,
    twin: (i) => PLAN[i][0],
    same: (i) => [`V:shade3:${PLAN[i][0]}`],
    // 묶음 V 의 바탕(칸 읽기)만 하고 ∪ · ∩ 또는 두 집합을 바꾸어 읽은 풀이가 고르는 보기
    drop: (i) => m(PLAN[i][2][0][0]),
    audit: (i) => {
      const [shade, , wrong] = PLAN[i];
      const swap = wrong[0][0];
      const backs = [
        swap.replace(/\\cup|\\cap/g, (w) =>
          w === "\\cup" ? "\\cap" : "\\cup",
        ),
        // 여집합 표시 «^{C}» 의 C 는 집합 C 가 아니다 — 가려 두고 바꾼다
        swap
          .replace(/\^\{C\}/g, "^#")
          .replace(/[AC]/g, (w) => (w === "A" ? "C" : "A"))
          .replace(/\^#/g, "^{C}"),
      ];
      return (
        !backs.some((t) => regionOf3(t) === shade) &&
        "바꾸어 읽은 식을 되돌려도 빗금이 아니다"
      );
    },
  },
  make(i) {
    const [shade, answer, wrong] = PLAN[i];
    const masks = shade.split(",").map(Number);
    return {
      branch: masks.length === 1 ? "칸 하나" : "칸 둘 이상",
      slots: [],
      answer: m(answer),
      wrong: wrong.map(([t, why]): Wrong => [m(t), why]),
      steps: [
        `빗금 친 부분은 ${cellWords3(shade)}이다.`,
        wrong
          .map(([t]) => `${m(t)}는 ${cellWords3(regionOf3(t)!)}이다.`)
          .join(" "),
        `${m(answer)}는 ${cellWords3(shade)}이므로 빗금 친 부분과 같다.`,
        `따라서 빗금 친 부분을 나타내는 집합은 ${m(answer)}이다.`,
      ],
      figure: venn({ universe: "U", sets: NAMES, shade: masks.map(namesOf) }),
    };
  },
  check(_slots, _form, choices, graph) {
    const read = graph.venn;
    need(
      !!read && read.universe === "U" && read.sets.join() === "A,B,C",
      "네모 안 세 원이 아니다",
    );
    const key = read!.shaded
      .map(maskOf)
      .sort((a, b) => a - b)
      .join(",");
    need(key.length > 0);
    const ok = choices.filter((ch) => regionOf3(ch) === key);
    need(ok.length === 1, "빗금과 같은 보기가 하나가 아니다");
    return withGraph(res(ok[0]), {
      venn: {
        universe: "U",
        sets: read!.sets,
        shade: read!.shaded.map((k) => (k ? k.split(",") : [])),
      },
    });
  },
});
