/** 중3 통계 보강. 표와 그림에도 발문 · 해설을 계산하는 바로 그 자료를 쓴다. */
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, wrongs4 } from "./midKit";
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

// 표준편차 비교. 양쪽 계산을 모두 해야 옳은 보기가 남는다.
function statements(
  key: string,
  tag: string,
  stem: string,
  options: string[],
  index: number,
  mistakes: string[],
  steps: string[],
  fig: Record<string, unknown>,
  difficulty: "기본" | "응용" = "응용",
): Built {
  const named = mistakes.flatMap((name, i) =>
    i === index ? [] : [{ name, v: i + 1 }],
  );
  if (
    options.length !== 5 ||
    new Set(options).size !== 5 ||
    mistakes.length !== 5 ||
    mistakes[index] !== ""
  )
    throw new Error(`잘못 만든 보기 ${key}`);
  return {
    key,
    tag,
    answer: index + 1,
    named,
    core: [named[0]!.name],
    body: {
      content: [stem, ...options.map((o, i) => `${CHOICE_MARKS[i]} ${o}`)].join(
        "\n",
      ),
      answer: CHOICE_MARKS[index]!,
      solution: steps.join("\n"),
      figureSpec: fig,
      difficulty,
      facts: { ans: index + 1 },
    },
  };
}
function compare(id: number): Built {
  const ask =
    "다음 표는 두 자료 (가), (나)의 평균과 편차의 제곱에 관한 정보를 나타낸 것이다. 표준편차를 기준으로 두 자료의 흩어진 정도를 비교하려고 한다.";
  const rows = (
    n: number,
    m: number,
    a: number,
    b: number,
    x?: number,
    y?: number,
  ) =>
    table(
      ["자료", "(가)", "(나)"],
      [
        ["자료의 개수", n, m],
        ["평균", a, b],
        ...(x && y ? [["편차의 제곱의 합", x, y]] : []),
      ],
    );
  const key = "비교|" + id;
  const tag = "비교";
  if (id === 1)
    return statements(
      key,
      tag,
      ask + " 두 자료의 표준편차와 흩어진 정도를 바르게 설명한 것은?",
      [
        "(가)와 (나)의 표준편차가 모두 $4$이며 흩어진 정도가 같다.",
        "(가)의 표준편차는 $4$, (나)의 표준편차는 $16$이므로 (나)가 더 흩어져 있다.",
        "(가)의 표준편차는 $16$, (나)의 표준편차는 $4$이므로 (가)가 더 흩어져 있다.",
        "(가)의 표준편차는 $\\sqrt{96}$, (나)의 표준편차는 $\\sqrt{240}$이므로 (나)가 더 흩어져 있다.",
        "(가)와 (나)의 표준편차가 모두 $16$이며 흩어진 정도가 같다.",
      ],
      0,
      [
        "",
        "(나)의 분산을 표준편차로 읽음",
        "(가)의 분산을 표준편차로 읽음",
        "편차의 제곱의 합을 그대로 제곱근 안에 넣음",
        "두 자료의 분산을 표준편차로 읽음",
      ],
      [
        "분산은 편차의 제곱의 평균이므로 (가)의 분산은 $96\\div 6=16$, (나)의 분산은 $240\\div15=16$이다.",
        "두 자료의 표준편차는 모두 $\\sqrt{16}=4$이다.",
        "따라서 두 자료는 평균이 달라도 표준편차가 같으므로 흩어진 정도가 같다.",
      ],
      rows(6, 15, 25, 47, 96, 240),
      "기본",
    );
  if (id === 3)
    return statements(
      key,
      tag,
      ask + " 표준편차가 더 큰 자료와 두 표준편차의 차를 바르게 나타낸 것은?",
      [
        "두 표준편차가 같고 차는 $0$이다.",
        "(가)가 더 크고 차는 $2$이다.",
        "(나)가 더 크고 차는 $2$이다.",
        "(가)가 더 크고 차는 $20$이다.",
        "(나)가 더 크고 차는 $20$이다.",
      ],
      1,
      [
        "편차의 제곱의 합만 견줌",
        "",
        "자료의 순서를 바꿈",
        "두 분산의 차를 답함",
        "분산의 차를 구하고 순서를 바꿈",
      ],
      [
        "분산은 편차의 제곱의 평균이다. (가)의 분산은 $288\\div8=36$, (나)의 분산은 $288\\div18=16$이다.",
        "따라서 표준편차는 (가)에서 $\\sqrt{36}=6$, (나)에서 $\\sqrt{16}=4$이다.",
        "즉, (가)의 표준편차가 더 크고 그 차는 $6-4=2$이다.",
      ],
      rows(8, 18, 41, 68, 288, 288),
      "기본",
    );
  if (id === 7)
    return statements(
      key,
      tag,
      ask + " 표준편차가 더 작은 자료와 그 표준편차를 바르게 짝 지은 것은?",
      [
        "(가), $36$",
        "(나), $7$",
        "(가), $6$",
        "(나), $49$",
        "(나), $\\sqrt{35}$",
      ],
      2,
      [
        "작은 분산을 그대로 답함",
        "편차의 제곱의 합이 작은 쪽을 고름",
        "",
        "편차의 제곱의 합이 작은 쪽의 분산을 답함",
        "(나)의 편차의 제곱의 합을 (가)의 자료 수로 나눔",
      ],
      [
        "편차의 제곱의 합을 자료의 개수로 나누면 (가)의 분산은 $504\\div14=36$, (나)의 분산은 $490\\div10=49$이다.",
        "표준편차는 (가)에서 $\\sqrt{36}=6$, (나)에서 $\\sqrt{49}=7$이다.",
        "따라서 표준편차가 더 작은 자료는 (가)이고 그 표준편차는 $6$이다.",
      ],
      rows(14, 10, 72, 51, 504, 490),
      "기본",
    );
  return numeric(
    key,
    tag,
    252,
    "다음 표는 두 자료 (가), (나)의 개수를 나타낸 것이다. (가)의 편차의 제곱의 합은 $108$이고 (나)의 편차의 제곱의 합은 $x$이다. (나)의 표준편차가 (가)의 $2$배일 때 $x$의 값을 구하시오.",
    [
      "(가)의 분산은 $108\\div12=9$이므로 표준편차는 $\\sqrt{9}=3$이다.",
      "(나)의 표준편차는 $3\\times2=6$이므로 분산은 $6^2=36$이다.",
      "(나)의 자료가 $7$개이므로 $x=36\\times7=252$이다.",
    ],
    [
      { name: "표준편차의 비를 분산의 비로 쓰고 개수만 곱함", v: 126 },
      { name: "분산까지만 구함", v: 36 },
      { name: "두 자료의 분산을 같게 봄", v: 63 },
      { name: "분산만 두 배로 함", v: 18 },
    ],
    table(["자료", "(가)", "(나)"], [["자료의 개수", 12, 7]]),
  );
}
function pool(id: number): Built {
  const key = "합치기|" + id,
    tag = "합치기";
  const common =
    "다음 표는 두 반 (가), (나)의 학생 수와 시험 점수의 평균, 분산을 나타낸 것이다.";
  const classes = (data: (string | number)[][]) =>
    table(["반", "인원수(명)", "평균(점)", "분산"], data);
  const why =
    "두 반의 평균이 같으므로 전체 평균도 그 값과 같다. 따라서 각 학생의 점수에서 평균을 뺀 편차도 두 반을 합치기 전과 같다.";
  if (id === 2)
    return numeric(
      key,
      tag,
      40,
      common + " 두 반 학생의 점수를 한 자료로 보았을 때 분산을 구하시오.",
      [
        why,
        "편차의 제곱의 합은 (가)에서 $8\\times4=32$, (나)에서 $12\\times64=768$이다.",
        "전체 학생은 $8+12=20$명이므로 전체 분산은 $\\dfrac{32+768}{20}=40$이다.",
      ],
      [
        { name: "분산을 더함", v: 68 },
        {
          name: "(가)의 분산 4를 표준편차로 읽고 다시 제곱해 두 반을 합침",
          v: 44,
        },
        { name: "두 표준편차의 평균을 제곱함", v: 25 },
        { name: "각 반에 다른 반의 인원수를 곱함", v: 28 },
      ],
      classes([
        ["(가)", 8, 70, 4],
        ["(나)", 12, 70, 64],
      ]),
    );
  if (id === 4)
    return numeric(
      key,
      tag,
      100,
      "두 반 (가), (나)의 시험 점수의 평균은 모두 $74$점이다. 두 반을 합친 학생 수는 $24$명이고 (가) 반은 $15$명이다. (가) 반의 분산은 $36$이고 두 반 전체의 분산은 $60$일 때, (나) 반의 분산을 구하시오.",
      [
        why,
        "전체 학생의 편차의 제곱의 합은 $24\\times60=1440$이고, (가) 반에서는 $15\\times36=540$이다.",
        "(나) 반의 학생 수는 $24-15=9$명이고 편차의 제곱의 합은 $1440-540=900$이다.",
        "따라서 (나) 반의 분산은 $900\\div9=100$이다.",
      ],
      [
        { name: "두 반의 인원수를 같게 봄", v: 84 },
        { name: "분산을 바로 뺌", v: 24 },
        { name: "전체 분산에 (가) 반의 분산을 더함", v: 96 },
      ],
    );
  if (id === 5)
    return numeric(
      key,
      tag,
      21,
      "두 반 (가), (나)의 시험 점수의 평균이 같다. 두 반의 학생 수의 합은 $35$명이다. (가) 반의 분산은 $81$, (나) 반의 분산은 $1$이며 두 반 전체의 분산은 $49$이다. (가) 반의 학생 수를 구하시오.",
      [
        why,
        "(가) 반이 $x$명이면 (나) 반은 $(35-x)$명이다.",
        "전체 편차의 제곱의 합을 두 가지로 나타내면 $81x+1\\times(35-x)=35\\times49$이다.",
        "$80x+35=1715$에서 $80x=1680$이므로 $x=21$이다.",
      ],
      [{ name: "(나) 반의 학생 수를 답함", v: 14 }],
    );
  return numeric(
    key,
    tag,
    22,
    common +
      " 두 반 학생 $40$명의 전체 평균은 $65$점이다. 두 반 학생의 시험 점수를 한 자료로 보았을 때 분산을 구하시오.",
    [
      "두 반의 평균이 달라서 전체 평균을 기준으로 편차를 다시 구해야 한다.",
      "(가) 반의 각 점수에서 $62$를 뺀 편차를 $u$라 하면 전체 평균에 대한 편차는 $u-3$이다.",
      "$(u-3)^2=u^2-6u+9$이고 (가) 반에서 편차 $u$의 합은 $0$이다.",
      "열 명의 식을 더하면 $-6u$ 부분의 합은 $0$이고, $9$는 열 번 더한다.",
      "따라서 전체 평균을 기준으로 한 (가) 반의 편차의 제곱의 합은 $10\\times49+10\\times9=580$이다.",
      "(나) 반은 평균이 전체 평균보다 $1$점 높으므로 반 평균에 대한 편차를 $v$라 하면 전체 평균에 대한 편차는 $v+1$이다.",
      "$(v+1)^2=v^2+2v+1$이고 $v$의 합은 $0$이므로 (나) 반의 편차의 제곱의 합은 $30\\times9+30=300$이다.",
      "따라서 전체 분산은 $\\dfrac{580+300}{40}=22$이다.",
    ],
    [
      { name: "평균이 같을 때처럼 원래 편차를 그대로 씀", v: 19 },
      { name: "모두 한 점씩만 어긋난다고 봄", v: 20 },
      {
        name: "평균 차이의 제곱을 반별 인원수와 상관없이 평균하여 더함",
        v: 24,
      },
      { name: "두 반의 분산만 평균함", v: 29 },
    ],
    classes([
      ["(가)", 10, 62, 49],
      ["(나)", 30, 66, 9],
    ]),
  );
}

// 검토표 번호 순서를 보존하려고 처음 표본의 뽑기 차례를 유지한다.
export const SPREAD_CATALOG = fixedCatalog([3, 8, 1, 7, 2, 6, 4, 5], (i) =>
  [1, 3, 7, 8].includes(i) ? compare(i) : pool(i),
);
const oddRule =
  "자료의 개수가 홀수이면 중앙값을 빼고 나눈 양쪽 자료의 중앙값을 각각 제$1$사분위수, 제$3$사분위수로 한다.";
function shortForm(
  key: string,
  tag: string,
  content: string,
  answer: string,
  solution: string[],
  fig: Record<string, unknown>,
  v: number,
  mis: Named,
): Built {
  return {
    key,
    tag,
    answer: v,
    named: [mis],
    core: [mis.name],
    body: {
      content,
      answer: M(answer),
      distractors: [],
      solution: solution.join("\n"),
      figureSpec: fig,
      difficulty: "응용",
      facts: { ans: v },
    },
  };
}
function missing({
  data,
  summary,
  id,
}: {
  data: (string | number)[];
  summary: number[];
  id: number;
}): Built {
  const n = data.length,
    h = Math.floor(n / 2),
    med = summary[2],
    q = summary[3];
  const odd = n % 2 !== 0;
  const question =
    id === 12
      ? "이 자료에서 $39$를 $17$로 바꾸었을 때의 중앙값과 제$3$사분위수를 차례로 구하시오."
      : id === 16
        ? "$b-a$가 될 수 있는 값을 모두 구하시오."
        : "$a+b$의 값을 구하시오.";
  const cond =
    id === 9
      ? "이고 $31<a<b$이다."
      : id === 12
        ? "이고 $a<21<b$이다."
        : "이다.";
  const intro = `다음은 서로 다른 자연수 $${n}$개를 순서 없이 나열한 것이다.\n$${data.join(",")}$\n이 자료를 나타낸 상자그림은 다음과 같다. ${question} (단, $a$, $b$는 자연수${cond}${odd ? " " + oddRule : ""})`;
  const steps = [
    `자료를 작은 수부터 나열하면 중앙값은 ${odd ? `$${h + 1}$번째 수` : `$${h}$번째와 $${h + 1}$번째 수의 평균`}이다.`,
    `${odd ? "가운데 수를 빼고 " : ""}작은 수 $${h}$개와 큰 수 $${h}$개로 나누면 각 부분의 중앙값이 차례로 제$1$사분위수와 제$3$사분위수이다.`,
    `상자그림에서 중앙값은 $${med}$, 제$3$사분위수는 $${q}$이다.`,
  ];
  const fig = {
    version: "elem-1",
    kind: "boxPlot",
    values: summary,
    axisMin: Math.floor(summary[0] / 10) * 10,
    axisMax: Math.ceil(summary[4] / 10) * 10,
    axisStep: 1,
    axisLabelStep: 5,
    maxWidth: 300,
  };
  const key = "두 수|" + id,
    tag = "두 수";
  if (id === 9)
    return numeric(
      key,
      tag,
      101,
      intro,
      [
        ...steps,
        "작은 수 다섯 개 중 가장 큰 수가 $31$이므로 여섯째 수는 $38\\times2-31=45$이다.",
        "$31$보다 큰 수 중 가장 작은 수가 $45$이다. 이미 적힌 $47,62,65$보다 작고 $a<b$이므로 $a=45$이다.",
        "위쪽 다섯 수의 중앙값인 여덟째 수 $56$은 나머지 미지수 $b$의 값이다.",
        "따라서 $a+b=45+56=101$이다.",
      ],
      [
        { name: "중앙값과 제3사분위수를 더함", v: 94 },
        { name: "상자의 양 끝을 더함", v: 79 },
      ],
      fig,
    );
  if (id === 11)
    return numeric(
      key,
      tag,
      45,
      intro,
      [
        ...steps,
        "여섯째 수 $29$와 아홉째 수 $50$은 모두 이미 적힌 수에 없다.",
        "$2b$는 짝수이므로 홀수인 $29$가 될 수 없다. 따라서 $a+9=29$, $2b=50$이다.",
        "$a=29-9=20$, $b=50\\div2=25$이므로 $a+b=20+25=45$이다.",
      ],
      [
        { name: "미지수를 포함한 두 항의 값을 그대로 더함", v: 79 },
        { name: "두 배만 되돌림", v: 54 },
        { name: "9만 뺌", v: 70 },
      ],
      fig,
    );
  if (id === 12)
    return shortForm(
      key,
      tag,
      intro,
      "16,\\;23.5",
      [
        ...steps,
        "다섯째 수가 $21$이므로 넷째 수는 $18\\times2-21=15$이다. 따라서 $a=15$이다.",
        "큰 수 네 개 중 가장 작은 수는 $21$이다. $b>39$이면 가운데 두 수의 합이 $32+39=71$이므로 $29\\times2=58$과 맞지 않는다.",
        "따라서 $b<39$이므로 $32+b=58$에서 $b=26$이다.",
        "$39$를 $17$로 바꾸고 나열하면 $3,7,13,15,17,21,26,32$이다.",
        "중앙값은 $(15+17)\\div2=16$, 제$3$사분위수는 $(21+26)\\div2=23.5$이다.",
      ],
      fig,
      16,
      { name: "값을 바꾸기 전의 중앙값을 답함", v: 18 },
    );
  return shortForm(
    key,
    tag,
    intro,
    "-18,\\;18",
    [
      ...steps,
      "다섯째 수 $25$는 이미 적힌 수에 없으므로 $a$, $b$ 중 하나이다. 다른 하나를 $x$라 하자.",
      "$25$보다 작은 수가 이미 네 개이므로 큰 수 네 개는 $28,37,49,x$이다.",
      "$x\\le37$이면 가운데 두 수가 모두 $37$ 이하이므로 그 평균이 $40$일 수 없다.",
      "최댓값이 $49$이므로 $37<x<49$이다. $(37+x)\\div2=40$에서 $x=43$이다.",
      "$(a,b)=(25,43)$ 또는 $(43,25)$이므로 $b-a$는 $18$ 또는 $-18$이다.",
    ],
    fig,
    -18,
    { name: "두 값의 합을 답함", v: 68 },
  );
}
const RESTORE = [
  {
    id: 12,
    data: [21, "b", 7, 39, "a", 13, 3, 32],
    summary: [3, 10, 18, 29, 39],
  },
  {
    id: 16,
    data: ["a", 37, 11, 49, 28, "b", 7, 21, 13],
    summary: [7, 12, 25, 40, 49],
  },
  {
    id: 9,
    data: [47, 23, "a", 13, 26, 62, 31, "b", 14, 65],
    summary: [13, 23, 38, 56, 65],
  },
  {
    id: 11,
    data: [41, "a+9", 15, 35, 63, 22, "2b", 24, 12, 57, 18],
    summary: [12, 18, 29, 50, 63],
  },
];
const GROUPED = [
  { id: 10, freq: [1, 3, 2, 4, 1, 0] },
  { id: 13, freq: [0, 4, 1, 3, 3, 1] },
  { id: 14, freq: [1, 4, 1, 2, 4, 1] },
  { id: 15, freq: [2, 3, 3, 3, 5, 0] },
];
function grouped({ id, freq }: (typeof GROUPED)[number]): Built {
  const n = freq.reduce((a, b) => a + b, 0);
  const key = "계급|" + id,
    tag = "계급";
  const fig = table(
    ["점수(점)", "도수(명)"],
    freq.map((v, i) => [`${40 + 10 * i} ∼ ${50 + 10 * i}`, v]),
  );
  const stem = `다음 표는 학생 $${n}$명의 시험 점수를 정리한 도수분포표이다.`;
  const rule = ` (단, 각 계급은 왼쪽 값 이상, 오른쪽 값 미만이다.${n % 2 ? " " + oddRule : ""})`;
  if (id === 10)
    return statements(
      key,
      tag,
      stem +
        " 다음 중 이 자료의 상자그림에서 최솟값, 제$1$사분위수, 중앙값, 제$3$사분위수, 최댓값을 차례로 나타낸 것으로 가능한 것은?" +
        rule,
      [
        "44,49,62,76,87",
        "45,58,67,74,90",
        "41,55,70,78,88",
        "43,51,63,69,84",
        "42,57,65,70,86",
      ].map((s) => M(s)),
      4,
      [
        "제1사분위수를 첫 계급에서 고름",
        "빈 계급에서 최댓값을 고름",
        "중앙값을 한 계급 위에서 고름",
        "제3사분위수를 한 계급 아래에서 고름",
        "",
      ],
      [
        "점수를 작은 순서로 나열하면 중앙값은 여섯째 점수이다.",
        "이 점수를 빼고 앞뒤 다섯 개씩 나누면 양쪽의 중앙값인 셋째와 아홉째 점수가 각각 제$1$사분위수, 제$3$사분위수이다.",
        "도수를 차례로 더하면 $1,4,6,10,11,11$이다.",
        "첫째, 셋째, 여섯째, 아홉째, 마지막 점수가 속한 계급의 왼쪽 끝값은 차례로 $40,50,60,70,80$이다.",
        "이 조건에 맞는 보기는 ⑤뿐이다.",
        "예를 들어 점수가 $42,55,57,59,61,65,70,70,70,73,86$이면 표의 도수와 ⑤의 다섯 값을 모두 만족한다.",
      ],
      fig,
      "기본",
    );
  if (id === 13) {
    const pair = (m: number, l: number) =>
      `$${m}$명, $${l}$점 이상 $${l + 10}$점 미만`;
    return statements(
      key,
      tag,
      stem +
        " $70$점 미만인 학생 수와 중앙값이 속하는 계급을 바르게 짝 지은 것은?" +
        rule,
      [pair(5, 70), pair(4, 70), pair(5, 60), pair(8, 60), pair(6, 70)],
      0,
      [
        "",
        "바로 전 계급의 도수만 셈",
        "70점 미만인 마지막 점수의 계급을 고름",
        "70점대까지 합쳐 8명으로 세고 다섯째와 여섯째가 모두 60점대라고 봄",
        "전체 인원의 절반을 70점 미만의 인원으로 봄",
      ],
      [
        "$70$점 미만인 학생 수는 $0+4+1=5$명이다.",
        "자료가 $12$개이므로 중앙값은 점수가 낮은 순서로 여섯째와 일곱째 점수의 평균이다.",
        "$70$점 이상 $80$점 미만인 학생이 $3$명이므로 여섯째부터 여덟째까지가 이 계급에 속한다.",
        "여섯째와 일곱째가 같은 계급에 있으므로 그 평균도 $70$점 이상 $80$점 미만이다.",
      ],
      fig,
      "기본",
    );
  }
  if (id === 14) {
    const base = shortForm(
      key,
      tag,
      stem +
        " 제$1$사분위수가 $50$점일 때, $50$점을 받은 학생 수로 가능한 값을 모두 구하시오." +
        rule,
      "3,4",
      [
        "학생이 열세 명이므로 점수를 작은 순서로 나열하면 일곱째 점수가 중앙값이다.",
        "중앙값을 뺀 아래쪽 여섯 점수의 중앙값이 제$1$사분위수이므로 셋째와 넷째 점수의 평균이 $50$점이다.",
        "첫째 점수만 $50$점 미만이고 둘째부터 다섯째까지는 $50$점 이상 $60$점 미만이다.",
        "셋째와 넷째가 모두 $50$점 이상이고 평균이 $50$점이려면 두 점수가 모두 $50$점이어야 한다.",
        "둘째 점수도 셋째 점수보다 크지 않으므로 $50$점이다. 여기까지 세 명이다.",
        "다섯째는 $51$점일 수도 있고 $50$점일 수도 있다. 따라서 가능한 학생 수는 $3$명, $4$명이다.",
      ],
      fig,
      34,
      { name: "둘째와 셋째만 고정하고 넷째는 50점보다 커도 된다고 봄", v: 23 },
    );
    const mistakes = [
      ...base.named,
      { name: "해당 계급 전체라고 단정함", v: 4 },
      { name: "평균을 구한 두 학생만으로도 가능하다고 봄", v: 234 },
      { name: "다섯째도 50점일 수 있음을 놓침", v: 3 },
    ];
    return {
      ...base,
      named: mistakes,
      body: { ...base.body, distractors: ["2,3", "4", "2,3,4", "3"].map(M) },
    };
  }
  return statements(
    key,
    tag,
    stem + " 이 자료의 중앙값으로 가능한 것은?" + rule,
    [60, 64, 65, 75, 79].map((v) => `$${v}$점`),
    2,
    [
      "여덟째 점수의 계급 하한만 답함",
      "여덟째를 60, 아홉째를 70 미만인 68로 잡아 (60+68)/2=64로 계산함",
      "",
      "두 계급의 오른쪽 끝을 포함함",
      "아홉째만 79로 읽고 여덟째와 평균하지 않음",
    ],
    [
      "자료가 $16$개이므로 중앙값은 점수가 낮은 순서로 여덟째와 아홉째 점수의 평균이다.",
      "$60$점 미만이 $2+3=5$명, $70$점 미만이 $5+3=8$명이다.",
      "여덟째 점수는 $60$점 이상 $70$점 미만, 아홉째 점수는 $70$점 이상 $80$점 미만이다.",
      "따라서 중앙값은 $(60+70)\\div2=65$점 이상, $(70+80)\\div2=75$점 미만이다.",
      "여섯째부터 여덟째까지 $60$점이고 아홉째가 $70$점인 경우가 가능하므로 중앙값은 $65$점이 될 수 있다.",
    ],
    fig,
  );
}
export const BOX_CATALOG = fixedCatalog(
  [...RESTORE.map(missing), ...GROUPED.map(grouped)],
  (z) => z,
);

type Point = [number, number];
const SCORES: { id: number; points: Point[] }[] = [
  {
    id: 21,
    points: [
      [7, 5],
      [6, 3],
      [4, 1],
      [1, 9],
      [7, 2],
      [9, 9],
      [2, 2],
      [2, 8],
      [6, 6],
    ],
  },
  {
    id: 17,
    points: [
      [8, 2],
      [6, 3],
      [5, 9],
      [1, 3],
      [1, 6],
      [7, 1],
      [9, 7],
      [5, 1],
      [5, 6],
      [3, 1],
    ],
  },
  {
    id: 22,
    points: [
      [5, 5],
      [6, 7],
      [7, 1],
      [1, 5],
      [9, 2],
      [2, 8],
      [4, 4],
      [1, 1],
      [3, 3],
      [3, 1],
    ],
  },
  {
    id: 23,
    points: [
      [1, 3],
      [2, 7],
      [1, 4],
      [5, 7],
      [2, 2],
      [2, 5],
      [3, 5],
      [1, 8],
      [5, 2],
      [6, 9],
      [8, 3],
      [1, 2],
      [4, 4],
      [8, 2],
    ],
  },
  {
    id: 24,
    points: [
      [9, 6],
      [8, 1],
      [1, 5],
      [5, 1],
      [2, 9],
      [7, 6],
      [9, 8],
      [4, 1],
      [6, 4],
      [6, 7],
    ],
  },
  {
    id: 18,
    points: [
      [3, 6],
      [4, 2],
      [1, 5],
      [4, 8],
      [5, 6],
      [4, 6],
      [6, 8],
      [6, 1],
      [9, 2],
      [2, 6],
      [1, 6],
    ],
  },
  {
    id: 20,
    points: [
      [8, 2],
      [2, 9],
      [8, 5],
      [7, 5],
      [6, 1],
      [3, 8],
      [9, 5],
      [4, 9],
      [7, 2],
      [8, 3],
      [2, 3],
      [1, 3],
      [5, 6],
    ],
  },
  {
    id: 19,
    points: [
      [6, 1],
      [1, 3],
      [3, 5],
      [5, 4],
      [2, 3],
      [9, 4],
      [4, 5],
      [7, 6],
      [2, 8],
      [8, 2],
      [1, 9],
      [2, 9],
      [7, 8],
      [6, 7],
      [4, 8],
    ],
  },
];
const total = ([x, y]: Point) => x + y;
const coords = (ps: Point[]) => ps.map((p) => `$(${p.join(",")})$`).join(", ");
function dots({ id, points }: { id: number; points: Point[] }): Built {
  const fig = {
    version: "elem-1",
    kind: "scatterPlot",
    points,
    xMin: 0,
    xMax: 9,
    xStep: 1,
    yMin: 0,
    yMax: 9,
    yStep: 1,
    xLabel: "수학",
    yLabel: "과학",
  };
  const n = points.length;
  const stem = `다음 산점도에서 한 점은 학생 한 명의 수학 점수와 과학 점수를 나타낸다. 학생은 모두 $${n}$명이다.`;
  const key = "산점도|" + id;
  const tag = [17, 21, 22, 23].includes(id) ? "상위" : "조건";
  const combine = "각 학생의 수학 점수와 과학 점수를 더해 합계 점수를 구한다.";
  const sorted = [...points].sort((a, b) => total(b) - total(a));
  const sums = sorted.map(total);
  const listed = `각 점의 가로와 세로 눈금을 더해 합계 점수를 큰 순서로 나열하면 $${sums.join(",")}$이다.`;
  if (id === 17) {
    const answer = sums.slice(0, 4).reduce((a, b) => a + b, 0) / 4;
    return numeric(
      key,
      tag,
      answer,
      `${stem} ${combine} 합계 점수가 높은 학생 $4$명의 합계 점수의 평균을 구하시오.`,
      [
        listed,
        `상위 $4$명에 해당하는 점은 ${coords(sorted.slice(0, 4))}이다.`,
        `따라서 네 명의 합계 점수의 평균은 $\\dfrac{${sums.slice(0, 4).join("+")}}4=${answer}$점이다.`,
      ],
      [
        { name: "수학 점수가 높은 순서로 고름", v: 11 },
        { name: "과학 점수가 높은 순서로 고름", v: 12 },
        { name: "학생 전체의 합계 점수를 평균함", v: 9 },
        { name: "전체의 최고 합계와 최저 합계만 평균함", v: 10 },
      ],
      fig,
    );
  }
  if (id === 21) {
    const team = sorted.filter((p) => total(p) >= 12);
    return statements(
      key,
      tag,
      `${stem} ${combine} 합계 점수가 $12$점 이상인 학생들의 수학 점수의 평균은?`,
      ["6", "\\dfrac{20}{3}", "7", "\\dfrac{22}{3}", "8"].map(
        (v) => `$${v}$점`,
      ),
      3,
      [
        "뽑힌 학생의 가장 낮은 수학 점수를 답함",
        "과학 점수의 평균을 구함",
        "수학 점수의 중앙값을 구함",
        "",
        "수학 점수가 높은 두 학생만 골라 평균함",
      ],
      [
        "각 점의 가로와 세로 눈금을 더해 합계 점수를 구한다.",
        `합계가 $12$점 이상인 점은 ${coords(team)}이고 합계는 차례로 $${team.map(total).join(",")}$이다.`,
        `세 학생의 수학 점수는 각각 $${team.map((p) => p[0]).join(",")}$점이므로 구하는 평균은 $\\dfrac{${team.map((p) => p[0]).join("+")}}{3}=\\dfrac{22}{3}$점이다.`,
      ],
      fig,
    );
  }
  if (id === 22)
    return numeric(
      key,
      tag,
      7,
      "다음 산점도에는 학생 $11$명 중 한 명을 제외한 $10$명의 수학 점수와 과학 점수가 표시되어 있다. 한 점은 한 학생을 나타낸다. 나머지 한 학생의 수학 점수는 $9$점이고 과학 점수는 $b$점이다. 수학 점수와 과학 점수를 더한 합계 점수가 높은 $5$명의 합계 점수의 평균은 $12$점이다. $b$의 값을 구하시오.",
      [
        listed,
        "그림의 상위 다섯 명은 합계가 $13+11+10+10+8=52$점이다. 상위 다섯 명의 합이 $12\\times5=60$점이 되려면 그림에서 빠진 학생이 들어야 한다.",
        "따라서 나머지 네 명은 그림에서 합계 점수가 가장 높은 네 명이다.",
        "따라서 $13+11+10+10+9+b=60$에서 $b=60-44-9=7$이다.",
        "이 학생의 합계는 $9+7=16$점으로 그림에 나온 가장 큰 합계보다 크므로 상위 $5$명에 든다.",
      ],
      [
        { name: "합계 10점인 한 명 대신 8점인 한 명을 넣음", v: 9 },
        { name: "11점인 점의 합을 10점으로 잘못 읽음", v: 8 },
        { name: "13점인 점의 세로 눈금을 한 칸 높게 읽음", v: 6 },
        { name: "두 점의 합을 각각 1점씩 크게 읽음", v: 5 },
      ],
      fig,
    );
  if (id === 23)
    return numeric(
      key,
      tag,
      6,
      `${stem} ${combine} 합계 점수가 높은 순서로 몇 명을 뽑았더니 이들의 합계 점수의 평균이 $11$점이었다. 뽑은 학생 수를 구하시오.`,
      [
        listed,
        "합계 점수가 $11$점 이상인 세 명의 합계 점수는 $15,12,11$점이므로 이들의 평균은 $11$점보다 높다.",
        "처음부터 여섯째까지 합계 점수를 더하면 $15+12+11+10+9+9=66$점이므로 평균은 $66\\div6=11$점이다.",
        "첫 점수가 둘째보다 커서 한 사람씩 더 뽑을 때마다 더하는 점수는 앞선 학생들의 평균보다 낮다. 따라서 평균이 $11$점이 되는 경우는 이때뿐이다.",
        "따라서 뽑은 학생 수는 $6$명이다.",
      ],
      [
        { name: "합계가 기준 이상인 학생만 셈", v: 3 },
        { name: "합계가 11점인 점 다음 한 점까지만 넣음", v: 4 },
        {
          name: "다섯째까지의 평균 11.4를 일의 자리로 반올림하여 처음 11이 된 곳에서 멈춤",
          v: 5,
        },
        { name: "처음으로 평균이 기준보다 낮아진 자리까지 포함함", v: 7 },
      ],
      fig,
    );
  const math = id === 20 || id === 24;
  const cut = math ? 10 : 8;
  const gap = id === 18 || id === 20 ? 3 : 2;
  const first = math ? "수학" : "과학",
    other = math ? "과학" : "수학";
  const direction = `${first} 점수가 ${other} 점수보다 $${gap}$점 이상 높`;
  const gapOK = ([x, y]: Point) => (math ? x - y : y - x) >= gap;
  const sumOK = (p: Point) => total(p) >= cut;
  const high = points.filter(gapOK);
  const enough = points.filter(sumOK);
  const team = high.filter((p) => (id === 19 ? !sumOK(p) : sumOK(p)));
  const steps = [
    `${first} 점수에서 ${other} 점수를 뺀 값이 $${gap}$ 이상인 점은 ${coords(high)}이다.`,
    `두 과목의 평균이 $${cut / 2}$점 ${id === 19 ? "미만" : "이상"}이려면 합이 $${cut / 2}\\times2=${cut}$점 ${id === 19 ? "미만" : "이상"}이어야 한다.`,
    `앞에서 고른 점의 두 점수의 합은 차례로 $${high.map(total).join(",")}$이다.`,
    `이 중 합이 $${cut}$점 ${id === 19 ? "미만" : "이상"}인 점은 ${coords(team)}이다.`,
  ];
  if (id === 18)
    return numeric(
      key,
      tag,
      team.length,
      `${stem} ${direction}고 두 과목의 평균이 $4$점 이상인 학생은 몇 명인지 구하시오.`,
      [...steps, "따라서 구하는 학생은 $3$명이다."],
      [
        {
          name: "점수 차가 3점인 학생을 뺌",
          v: team.filter(([x, y]) => y - x > 3).length,
        },
        { name: "평균 조건을 빠뜨림", v: high.length },
        {
          name: "높은 과목을 구별하지 않음",
          v: enough.filter(([x, y]) => Math.abs(y - x) >= gap).length,
        },
        {
          name: "평균과 점수 차의 두 경계를 모두 뺌",
          v: team.filter(([x, y]) => y - x > 3 && x + y > 8).length,
        },
      ],
      fig,
    );
  if (id === 19)
    return numeric(
      key,
      tag,
      team.length,
      `${stem} ${direction}은 학생 중 두 과목의 평균이 $4$점 미만인 학생은 몇 명인지 구하시오.`,
      [...steps, "따라서 구하는 학생은 $1$명이다."],
      [
        { name: "평균이 4점 이상인 쪽을 셈", v: high.length - team.length },
        { name: "평균의 조건을 빠뜨림", v: high.length },
        { name: "평균이 4점 미만인 학생을 모두 셈", v: n - enough.length },
        {
          name: "어느 과목이 높은지 빼고 두 점수의 차만 봄",
          v: points.filter(([x, y]) => Math.abs(x - y) >= gap && x + y < cut)
            .length,
        },
      ],
      fig,
    );
  if (id === 20)
    return statements(
      key,
      tag,
      `${stem} ${direction}은 학생들 중에서 두 과목의 평균이 $5$점 이상인 학생의 비율은?`,
      [
        "\\dfrac{4}{13}",
        "\\dfrac{1}{3}",
        "\\dfrac{1}{2}",
        "\\dfrac{2}{3}",
        "\\dfrac{3}{5}",
      ].map((s) => M(s)),
      3,
      [
        "전체 학생을 분모로 둠",
        "평균이 5점 미만인 학생의 비율을 구함",
        "평균이 5점인 학생을 포함하지 않음",
        "",
        "두 점수의 차가 3인 학생을 빼고 계산함",
      ],
      [
        steps[0],
        `따라서 점수 차의 조건을 만족하는 학생은 $${high.length}$명이다.`,
        ...steps.slice(1),
        `두 조건을 모두 만족하는 학생이 $${team.length}$명이므로 구하는 비율은 $\\dfrac{${team.length}}{${high.length}}=\\dfrac{2}{3}$이다.`,
      ],
      fig,
    );
  return numeric(
    key,
    tag,
    team.reduce((s, [x]) => s + x, 0) / team.length,
    `${stem} 두 과목의 평균이 $5$점 이상인 학생 중 ${direction}은 학생들의 수학 점수의 평균을 구하시오.`,
    [
      "두 과목의 평균이 $5$점 이상이려면 합계 점수가 $10$점 이상이어야 한다.",
      `그러한 점은 ${coords(enough)}이다.`,
      `이 가운데 수학 점수에서 과학 점수를 뺀 값이 $2$ 이상인 점은 ${coords(team)}이다.`,
      `따라서 수학 점수의 평균은 $\\dfrac{9+6}{2}=7.5$점이다.`,
    ],
    [
      { name: "조건을 만족하는 두 학생의 과학 점수만 평균함", v: 5 },
      { name: "두 학생의 두 과목 점수를 모두 평균함", v: 6.25 },
      { name: "과학 점수와의 차를 평균함", v: 2.5 },
    ],
    fig,
  );
}
export const DOTS_CATALOG = fixedCatalog(SCORES, dots);

export const GAP2_MID_STAT: TypeEntry[] = [
  midGapEntry(
    "중3",
    "대푯값과 산포도",
    "M3-174",
    "표준편차를 기준으로 한 산포도 비교와 두 반의 전체 분산",
    SPREAD_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "상자그림",
    "M3-175",
    "중앙값과 제3사분위수로 두 수 찾기와 도수분포표에 맞는 상자그림 고르기",
    BOX_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "산점도와 상관관계",
    "M3-176",
    "산점도에서 두 과목의 합계와 점수 차, 평균을 이용한 자료 해석",
    DOTS_CATALOG.pick,
  ),
];
