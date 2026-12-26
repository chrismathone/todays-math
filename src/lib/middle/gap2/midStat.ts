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

// 021. 중앙값과 위쪽 절반의 중앙값 중 어느 쪽이 두 수의 평균인지가 네 번 모두 다르다.
type Missing = {
  kind: "두 수";
  data: (string | number)[];
  summary: number[];
  condition: string;
  a: number;
  b: number;
  steps: string[];
};
const MISSING: Missing[] = [
  {
    kind: "두 수",
    data: [21, "b", 7, 39, "a", 13, 3, 32],
    summary: [3, 10, 18, 29, 39],
    condition: "a<21<b",
    a: 15,
    b: 26,
    steps: [
      "조건에 따라 앞의 네 수는 $3,7,13,a$이고 뒤의 네 수는 $21,32,39,b$이다.",
      "다섯째 수는 $21$이므로 넷째 수는 $18\\times2-21=15$이다. 따라서 $a=15$이다.",
      "위쪽 네 수 중 가운데 두 수의 합은 $29\\times2=58$이다. $21+32=53$, $32+39=71$이므로 가운데 두 수는 $32$와 $b$이다.",
      "따라서 $b=58-32=26$이다.",
    ],
  },
  {
    kind: "두 수",
    data: ["a", 37, 11, 49, 28, "b", 7, 21, 13],
    summary: [7, 12, 25, 40, 49],
    condition: "a<b",
    a: 25,
    b: 43,
    steps: [
      "다섯째 수 $25$가 주어진 수에 없다. $b=25$라면 $25$보다 작은 수가 $5$개가 되어 모순이다. 따라서 $a=25$이다.",
      "위쪽 네 수는 $28,37,49,b$이다. 제$3$사분위수가 $40$이므로 $b$는 $37$보다 커야 한다.",
      "최댓값이 $49$이므로 $\\dfrac{37+b}{2}=40$에서 $b=80-37=43$이다.",
    ],
  },
  {
    kind: "두 수",
    data: [47, 23, "a", 13, 26, 62, 31, "b", 14, 65],
    summary: [13, 23, 38, 56, 65],
    condition: "31<a<b",
    a: 45,
    b: 56,
    steps: [
      "다섯째 수는 $31$이므로 여섯째 수는 $38\\times2-31=45$이다.",
      "$31$보다 큰 수 중 가장 작은 수가 $45$이고 $a<b$이므로 $a=45$이다.",
      "위쪽 다섯 수의 중앙값인 여덟째 수 $56$은 남은 미지수 $b$의 값이다.",
    ],
  },
  {
    kind: "두 수",
    data: [41, "a+9", 15, 35, 63, 22, "2b", 24, 12, 57, 18],
    summary: [12, 18, 29, 50, 63],
    condition: "a+9<2b",
    a: 20,
    b: 25,
    steps: [
      "여섯째 수는 $29$, 위쪽 다섯 수의 중앙값인 아홉째 수는 $50$이다.",
      "두 수 모두 주어진 수에 없고 $a+9<2b$이므로 $a+9=29$, $2b=50$이다.",
      "따라서 $a=29-9=20$, $b=50\\div2=25$이다.",
    ],
  },
];
function unknowns({
  kind,
  data,
  summary,
  condition,
  a,
  b,
  steps,
}: Missing): Built {
  const n = data.length;
  const [, q1, med, q3, max] = summary;
  const half = Math.floor(n / 2);
  const excluded =
    n % 2 ? `가운데 수를 제외하고 양쪽 $${half}$개씩` : `앞뒤 $${half}$개씩`;
  const question = `다음은 서로 다른 자연수 $${n}$개를 순서 없이 나열한 것이다.\n$${data.join(",")}$\n이 자료의 상자그림이 다음과 같을 때, $a+b$의 값을 구하시오. (단, $a$, $b$는 자연수이고 $${condition}$이다.)`;
  return numeric(
    [kind, n, condition].join("|"),
    kind,
    a + b,
    question,
    [
      `자료를 작은 수부터 나열할 때 중앙값은 ${n % 2 ? `$${half + 1}$번째 수` : `$${half}$번째와 $${half + 1}$번째 수의 평균`}이다.`,
      `${excluded} 나누면 아래쪽의 중앙값이 제$1$사분위수, 위쪽의 중앙값이 제$3$사분위수이다.`,
      `상자그림에서 중앙값은 $${med}$, 제$3$사분위수는 $${q3}$이다.`,
      ...steps,
      `따라서 $a+b=${a}+${b}=${a + b}$이다.`,
    ],
    [
      { name: "중앙값과 제3사분위수를 그대로 더함", v: med + q3 },
      { name: "첫째 수만 구하고 제3사분위수를 더함", v: a + q3 },
      { name: "둘째 수만 구하고 중앙값을 더함", v: med + b },
      { name: "상자의 양 끝을 더함", v: q1 + q3 },
    ],
    {
      version: "elem-1",
      kind: "boxPlot",
      values: summary,
      axisMin: Math.floor(summary[0] / 10) * 10,
      axisMax: Math.ceil(max / 10) * 10,
      axisStep: 1,
      axisLabelStep: 5,
      maxWidth: 300,
    },
  );
}

// 090. 두 값의 평균으로 사분위수를 정하는 경우에는 두 순위가 같은 계급에 있는 자료만 쓴다.
type Freq = { kind: "계급"; freq: number[]; choices: number[][] };
const FREQ: Freq[] = [
  {
    kind: "계급",
    freq: [1, 3, 2, 4, 1, 0],
    choices: [
      [44, 49, 62, 76, 87],
      [42, 57, 65, 70, 86],
      [41, 55, 70, 78, 88],
      [43, 51, 63, 69, 84],
      [45, 58, 67, 74, 90],
    ],
  },
  {
    kind: "계급",
    freq: [0, 4, 1, 3, 3, 1],
    choices: [
      [53, 57, 68, 84, 93],
      [48, 55, 74, 85, 98],
      [52, 60, 78, 82, 99],
      [51, 58, 72, 86, 95],
      [50, 56, 71, 79, 97],
    ],
  },
  {
    kind: "계급",
    freq: [1, 3, 1, 2, 5, 1],
    choices: [
      [45, 50, 73, 82, 90],
      [44, 56, 67, 81, 95],
      [43, 60, 72, 85, 98],
      [47, 54, 75, 79, 92],
      [51, 59, 76, 87, 94],
    ],
  },
  {
    kind: "계급",
    freq: [2, 3, 5, 1, 5, 0],
    choices: [
      [43, 54, 66, 79, 85],
      [47, 57, 70, 82, 86],
      [40, 50, 64, 84, 93],
      [41, 60, 68, 81, 88],
      [46, 53, 67, 80, 89],
    ],
  },
];
function grouped({ kind, freq, choices }: Freq): Built {
  const cumulative: number[] = [];
  let n = 0;
  for (const f of freq) {
    n += f;
    cumulative.push(n);
  }
  const middle = (first: number, size: number) => [
    first + Math.floor((size - 1) / 2),
    first + Math.floor(size / 2),
  ];
  const half = Math.floor(n / 2);
  const ranks = [
    [1, 1],
    middle(1, half),
    middle(1, n),
    middle(n - half + 1, half),
    [n, n],
  ];
  const classes = ranks.map(([a, b]) => {
    const start = cumulative.findIndex((v) => v >= a);
    if (cumulative[start] < b) throw new Error("두 수가 다른 계급에 걸린다");
    return 40 + 10 * start;
  });
  const misses = choices.map((row) =>
    row.findIndex((v, i) => v < classes[i] || v >= classes[i] + 10),
  );
  const at = misses.indexOf(-1);
  const labels = ["최솟값", "제1사분위수", "중앙값", "제3사분위수", "최댓값"];
  const named = misses.flatMap((j, i) =>
    j < 0 ? [] : [{ name: `${labels[j]}의 계급을 잘못 고름`, v: i + 1 }],
  );
  if (at < 0 || new Set(misses).size !== 5)
    throw new Error("상자그림의 보기를 확인한다");
  const fig = table(
    ["점수(점)", "도수(명)"],
    freq.map((f, i) => [`${40 + i * 10} ∼ ${50 + i * 10}`, f]),
  );
  const lines = choices.map(
    (row, i) => `${CHOICE_MARKS[i]} $${row.join(",")}$`,
  );
  const content = [
    `다음 표는 학생 $${n}$명의 시험 점수를 정리한 도수분포표이다. 이 자료의 상자그림에서 최솟값, 제$1$사분위수, 중앙값, 제$3$사분위수, 최댓값을 차례로 나타낸 것으로 가능한 것은? (단, 각 계급은 왼쪽 값 이상, 오른쪽 값 미만이다.)`,
    ...lines,
  ].join("\n");
  const pos = ranks
    .slice(1, 4)
    .map(([a, b]) => (a === b ? `$${a}$번째` : `$${a}$번째와 $${b}$번째`));
  const solution = [
    `낮은 계급부터 도수를 차례로 더하면 $${cumulative.join(",")}$이다.`,
    `점수가 낮은 순서로 나열할 때 중앙값은 ${n % 2 ? "가운데 수" : "가운데 두 수의 평균"}이다.`,
    `${n % 2 ? "가운데 수를 빼고 " : ""}앞뒤 $${half}$개씩 나누어 앞쪽의 중앙값을 제$1$사분위수, 뒤쪽의 중앙값을 제$3$사분위수로 정한다.`,
    `따라서 제$1$사분위수는 ${pos[0]}, 중앙값은 ${pos[1]}, 제$3$사분위수는 ${pos[2]} 점수로 정한다.`,
    `두 점수의 평균을 구할 때에도 두 점수가 같은 계급에 있으면 그 평균도 그 계급에 속한다.`,
    `따라서 다섯 수가 속한 계급의 왼쪽 끝값은 차례로 $${classes.join(",")}$이다.`,
    `이 조건에 맞는 보기는 ${CHOICE_MARKS[at]}뿐이다.`,
  ];
  return {
    key: [kind, ...freq].join("|"),
    tag: kind,
    answer: at + 1,
    named,
    core: [named[0]!.name],
    body: {
      content,
      answer: CHOICE_MARKS[at]!,
      solution: solution.join("\n"),
      figureSpec: fig,
      facts: { ans: at + 1 },
      difficulty: "응용",
    },
  };
}

export const BOX_CATALOG = fixedCatalog<Missing | Freq>(
  [...MISSING, ...FREQ],
  (r) => (r.kind === "계급" ? grouped(r) : unknowns(r)),
);

export const GAP2_MID_STAT: TypeEntry[] = [
  midGapEntry(
    "중3",
    "대푯값과 산포도",
    "M3-174",
    "평균이 다른 두 자료의 산포도 비교와 평균이 같은 두 반의 전체 분산",
    SPREAD_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "상자그림",
    "M3-175",
    "중앙값과 제3사분위수로 두 수 찾기와 도수분포표에 맞는 상자그림 고르기",
    BOX_CATALOG.pick,
  ),
];
