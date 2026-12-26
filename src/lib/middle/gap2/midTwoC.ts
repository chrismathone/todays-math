/** 중2-2. 경우의 수에서 기하의 성질까지. */
import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, wrongs4 } from "./midKit";
import { fig, type XY } from "./midV";
import { midGapEntry } from "./shared";

function numeric(
  key: string,
  tag: string,
  answer: number,
  content: string,
  solution: string[],
  named: Named[],
  figureSpec?: Record<string, unknown>,
): Built {
  return {
    key,
    tag,
    answer,
    named,
    core: [named[0]!.name],
    body: {
      content,
      answer: M(answer),
      distractors: wrongs4(answer, named),
      solution: solution.join("\n"),
      difficulty: "응용",
      facts: { ans: answer },
      ...(figureSpec && { figureSpec }),
    },
  };
}

type OrderRow = {
  condition: string;
  answer: number;
  lines: string[];
  errors: [string, number][];
};
export const ORDER_CATALOG = fixedCatalog<OrderRow>(
  [
    {
      condition: "두 눈의 합이 홀수이고 $a>b$",
      answer: 9,
      lines: [
        "합이 홀수이려면 한쪽은 홀수, 다른 쪽은 짝수여야 한다.",
        "홀수와 짝수가 각각 $3$개이므로 한 쌍을 고르는 방법은 $3\\times3=9$가지이다.",
        "각 쌍에서 큰 수를 $a$로 정하는 방법이 한 가지씩 있으므로 모두 $9$가지이다.",
      ],
      errors: [
        ["홀짝을 고른 뒤 두 순서를 다 셈", 18],
        ["합이 홀수라는 조건을 놓침", 15],
        ["큰 수를 홀수로 한정함", 3],
        ["큰 수를 짝수로 한정함", 6],
      ],
    },
    {
      condition: "두 눈의 합이 짝수이고 $a<b$",
      answer: 6,
      lines: [
        "합이 짝수라면 두 눈은 모두 홀수이거나 모두 짝수이다.",
        "$a<b$이므로 같은 수 두 개는 쓸 수 없다.",
        "두 눈이 홀수이면 $(1,3),(1,5),(3,5)$의 세 가지이고 짝수이면 $(2,4),(2,6),(4,6)$의 세 가지이다.",
        "따라서 $3+3=6$가지이다.",
      ],
      errors: [
        ["같은 눈까지 허용함", 12],
        ["같은 눈을 포함하여 세고 절반으로 나눔", 9],
        ["합이 짝수인 순서쌍을 모두 셈", 18],
        ["합의 조건을 놓침", 15],
      ],
    },
    {
      condition: "두 눈의 합이 홀수이고 $a$가 $b$보다 $3$ 이상 클 때",
      answer: 4,
      lines: [
        "한 눈은 홀수이고 다른 눈은 짝수이므로 큰 수에서 작은 수를 빼면 홀수이다.",
        "$a-b$는 $3$ 이상이고 $6-1=5$ 이하이므로 $3$ 또는 $5$이다.",
        "차가 $3$인 것은 $(4,1),(5,2),(6,3)$이고 차가 $5$인 것은 $(6,1)$이다.",
        "따라서 모두 $3+1=4$가지이다.",
      ],
      errors: [
        ["차가 3인 것만 셈", 3],
        ["차가 4인 경우도 포함함", 6],
        ["차가 홀수인 경우를 모두 셈", 9],
        ["두 눈의 대소를 구별하지 않음", 8],
      ],
    },
    {
      condition: "두 눈의 합이 $7$보다 큰 홀수이고 $a>b$",
      answer: 3,
      lines: [
        "합은 $6+6=12$ 이하이므로 $7$보다 큰 홀수는 $9,11$이다.",
        "합이 $9$이면 $(6,3),(5,4)$, 합이 $11$이면 $(6,5)$이다.",
        "따라서 $2+1=3$가지이다.",
      ],
      errors: [
        ["합이 7일 때까지 셈", 6],
        ["합이 9인 경우만 셈", 2],
        ["합이 11인 경우만 셈", 1],
        ["합의 크기를 보지 않고 홀짝만 봄", 9],
      ],
    },
  ],
  (r) =>
    numeric(
      r.condition,
      "두 눈의 대소",
      r.answer,
      `빨간 주사위와 파란 주사위를 한 번씩 던져 나오는 눈을 각각 $a,b$라 하자. 두 주사위에는 각각 $1$부터 $6$까지의 눈이 있다. ${r.condition}${r.condition.endsWith("때") ? "" : "일 때"} 경우의 수를 구하시오.`,
      r.lines,
      r.errors.map(([name, v]) => ({ name, v })),
    ),
);
export const GAP2_MID_TWO_C: TypeEntry[] = [
  midGapEntry(
    "중2",
    "경우의 수",
    "M2-140",
    "두 눈의 홀짝과 크기 조건을 함께 만족하는 순서쌍 세기",
    ORDER_CATALOG.pick,
  ),
];
