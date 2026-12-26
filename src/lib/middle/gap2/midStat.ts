/** 중3 통계 보강. 표와 그림에도 발문 · 해설을 계산하는 바로 그 자료를 쓴다. */
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { iGa } from "../m2Josa";
import type { TypeEntry } from "../types";
import {
  type Built,
  fixedCatalog,
  hashOf,
  type Named,
  wrongs4,
} from "./midKit";
import { midGapEntry } from "./shared";

function table(headers: string[], values: (string | number)[][]) {
  return {
    version: "elem-1",
    kind: "table",
    headers,
    rows: values.map((r) => r.map(String)),
    align: headers.map(() => "center"),
    headerFill: false,
  };
}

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

type Compare = {
  kind: "비교";
  n: number;
  m: number;
  a: number;
  b: number;
  sd: number;
  sum: boolean;
};
type Combine = {
  kind: "합치기";
  n: number;
  m: number;
  mean: number;
  x: number;
  y: number;
  both: boolean;
};

function compare({ kind, n, m, a, b, sd, sum }: Compare): Built {
  const v = sd ** 2;
  const header = sum ? "편차의 제곱의 합" : "편차의 제곱의 평균";
  const fig = table(
    ["자료", "(가)", "(나)"],
    [
      ["자료의 개수", n, m],
      ["평균", a, b],
      [header, sum ? n * v : v, sum ? m * v : v],
    ],
  );
  const large = a > b ? "(가)" : "(나)";
  const small = a > b ? "(나)" : "(가)";
  const right = `두 자료의 표준편차는 모두 $${sd}$${iGa(sd)}고 산포도가 같다.`;
  const mistakes = [
    {
      name: "분산을 표준편차로 읽음",
      line: `두 자료의 표준편차는 모두 $${v}$${iGa(v)}고 산포도가 같다.`,
    },
    {
      name: "평균이 큰 쪽이 더 흩어졌다고 봄",
      line: `평균이 더 큰 ${large}의 표준편차가 더 크다.`,
    },
    {
      name: "평균이 작은 쪽이 더 흩어졌다고 봄",
      line: `평균이 더 작은 ${small}의 산포도가 더 크다.`,
    },
    {
      name: sum
        ? "제곱합의 평균 대신 제곱합의 제곱근을 구함"
        : "편차의 제곱의 평균을 자료의 개수로 다시 나눔",
      line: `(가)의 표준편차는 $\\sqrt{${sum ? n * v : `\\dfrac{${v}}{${n}}`}}$이다.`,
    },
  ];
  const at = hashOf([a, b, n, m], 5);
  const lines = mistakes.map((t) => t.line);
  lines.splice(at, 0, right);
  const solution = [
    sum
      ? `분산은 편차의 제곱의 평균이므로 (가)의 분산은 $${n * v}\\div ${n}=${v}$, (나)의 분산은 $${m * v}\\div ${m}=${v}$이다.`
      : `편차의 제곱의 평균이 분산이므로 두 자료의 분산은 모두 $${v}$이다.`,
    `표준편차는 분산의 양의 제곱근이므로 두 자료의 표준편차는 모두 $\\sqrt{${v}}=${sd}$이다.`,
    `따라서 두 자료는 평균이 달라도 표준편차가 같으므로 산포도가 같다.`,
  ];
  return {
    key: [kind, n, m, a, b, sd].join("|"),
    tag: kind,
    answer: at + 1,
    named: mistakes.map(({ name, line }) => ({
      name,
      v: lines.indexOf(line) + 1,
    })),
    core: [mistakes[0]!.name],
    body: {
      content: [
        `다음 표는 두 자료 (가), (나)에 대한 것이다. 표준편차와 산포도에 대한 설명으로 옳은 것은?`,
        ...lines.map((s, i) => `${CHOICE_MARKS[i]} ${s}`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: solution.join("\n"),
      facts: { ans: at + 1 },
      difficulty: "기본",
      figureSpec: fig,
    },
  };
}

function combine({ kind, n, m, mean, x, y, both }: Combine): Built {
  const total = n + m;
  const v = (n * x + m * y) / total;
  const add = both ? mean : 0;
  const ask = both ? "평균과 분산의 합" : "분산";
  return numeric(
    [kind, n, m, mean, x, y].join("|"),
    kind,
    v + add,
    `다음 표는 두 반 (가), (나)의 학생 수와 시험 점수의 평균, 분산을 나타낸 것이다. 두 반을 합쳤을 때 시험 점수의 ${ask}을 구하시오.`,
    [
      `두 반의 평균이 모두 $${mean}$점이므로 전체 평균도 $${mean}$점이다.`,
      "따라서 각 점수의 편차는 두 반을 합쳐도 달라지지 않는다.",
      `편차의 제곱의 합은 (가)에서 $${n}\\times ${x}=${n * x}$, (나)에서 $${m}\\times ${y}=${m * y}$이다.`,
      `전체 학생은 $${n}+${m}=${total}$명이므로 전체 분산은 $\\dfrac{${n * x}+${m * y}}{${total}}=${v}$이다.`,
      ...(both ? [`따라서 구하는 합은 $${mean}+${v}=${mean + v}$이다.`] : []),
    ],
    [
      { name: "인원수를 무시하고 분산을 평균함", v: add + (x + y) / 2 },
      { name: "인원수를 뒤바꾸어 곱함", v: add + (m * x + n * y) / total },
      {
        name: "두 표준편차의 평균을 제곱함",
        v: add + ((Math.sqrt(x) + Math.sqrt(y)) / 2) ** 2,
      },
      { name: "분산을 그대로 더함", v: add + x + y },
    ],
    table(
      ["반", "인원수(명)", "평균(점)", "분산"],
      [
        ["(가)", n, mean, x],
        ["(나)", m, mean, y],
      ],
    ),
  );
}

const SPREAD_ROWS: (Compare | Combine)[] = [
  { kind: "비교", n: 8, m: 13, a: 41, b: 68, sd: 5, sum: false },
  { kind: "비교", n: 12, m: 7, a: 59, b: 27, sd: 3, sum: false },
  { kind: "비교", n: 6, m: 15, a: 25, b: 47, sd: 4, sum: true },
  { kind: "비교", n: 14, m: 10, a: 72, b: 51, sd: 7, sum: true },
  { kind: "합치기", n: 8, m: 12, mean: 70, x: 4, y: 64, both: true },
  { kind: "합치기", n: 10, m: 30, mean: 65, x: 49, y: 9, both: false },
  { kind: "합치기", n: 15, m: 9, mean: 74, x: 36, y: 100, both: true },
  { kind: "합치기", n: 21, m: 14, mean: 82, x: 81, y: 1, both: false },
];
export const SPREAD_CATALOG = fixedCatalog(SPREAD_ROWS, (r) =>
  r.kind === "비교" ? compare(r) : combine(r),
);

export const GAP2_MID_STAT: TypeEntry[] = [
  midGapEntry(
    "중3",
    "대푯값과 산포도",
    "M3-174",
    "평균이 다른 두 자료의 산포도 비교와 평균이 같은 두 반의 전체 분산",
    SPREAD_CATALOG.pick,
  ),
];
