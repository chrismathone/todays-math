/** 중2-2 보강 첫 묶음. 뽑는 순서를 바꾸어도 같은 결과인지 소단원에서 쓰는 곱셈으로 설명한다. */
import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, wrongs4 } from "./midKit";
import { fig, ol, type XY } from "./midV";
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

type PickRow = {
  tag: "순위" | "선출";
  code: string;
  ask: string;
  lines: string[];
  answer: number;
  errors: [string, number][];
};
function selection(r: PickRow): Built {
  const named = r.errors.map(([name, v]) => ({ name, v }));
  return numeric(
    [r.tag, r.code].join("|"),
    r.tag,
    r.answer,
    r.ask,
    r.lines,
    named,
  );
}
const PICKS: PickRow[] = [
  {
    tag: "순위",
    code: "둘째",
    ask: "$1$부터 $11$까지의 자연수가 하나씩 적힌 공 $11$개 중 $4$개를 동시에 꺼낸다. 꺼낸 공에 적힌 수를 작은 수부터 나열할 때 두 번째 수가 $6$인 경우의 수를 구하시오.",
    lines: [
      "$6$이 두 번째이므로 $6$보다 작은 수를 하나, 큰 수를 두 개 뽑아야 한다.",
      "$1$부터 $5$까지 중 하나를 뽑는 방법은 $5$가지이다.",
      "$7$부터 $11$까지 중 두 개를 뽑는 방법은 같은 두 수를 반대 순서로 뽑아도 같으므로 $5\\times4\\div2=10$가지이다.",
      "따라서 구하는 경우의 수는 $5\\times10=50$이다.",
    ],
    answer: 50,
    errors: [
      ["큰 두 수를 뽑은 순서까지 구별함", 5 * 5 * 4],
      ["큰 수 쪽에 6을 다시 넣음", (5 * 6 * 5) / 2],
      ["작은 수 쪽에 6을 다시 넣음", 6 * 10],
      ["작은 수를 최솟값 1로 고정함", 10],
    ],
  },
  {
    tag: "순위",
    code: "가운데",
    ask: "$1$부터 $12$까지의 자연수가 하나씩 쓰인 카드에서 $5$장을 동시에 뽑는다. 적힌 수를 작은 수부터 나열할 때 가운데 수가 $5$인 경우의 수를 구하시오.",
    lines: [
      "가운데 수가 $5$이므로 $5$보다 작은 수와 큰 수를 각각 두 개씩 고른다.",
      "$1$부터 $4$까지 중 두 개를 고르는 방법은 $4\\times3\\div2=6$가지이다.",
      "$6$부터 $12$까지 중 두 개를 고르는 방법은 $7\\times6\\div2=21$가지이다.",
      "두 장은 뽑는 순서가 바뀌어도 같으므로 양쪽에서 각각 $2$로 나누었다.",
      "따라서 구하는 경우의 수는 $6\\times21=126$이다.",
    ],
    answer: 126,
    errors: [
      ["양쪽을 뽑은 뒤 한 번만 2로 나눔", (4 * 3 * 7 * 6) / 2],
      ["5를 작은 쪽 후보에 포함함", 10 * 21],
      ["5를 큰 쪽 후보에 포함함", 6 * 28],
      ["둘째 수가 5라고 읽음", (4 * 7 * 6 * 5) / 6],
    ],
  },
  {
    tag: "순위",
    code: "짝수",
    ask: "$1$부터 $11$까지의 자연수가 하나씩 적힌 공 $11$개 중 $4$개를 동시에 뽑는다. 네 수를 작은 수부터 나열할 때 두 번째 수가 $6$이고 가장 큰 수가 짝수인 경우의 수를 구하시오.",
    lines: [
      "$6$보다 작은 수는 $1$부터 $5$까지 중 하나이므로 $5$가지이다.",
      "$6$보다 큰 두 수 중 큰 수가 짝수이려면 가장 큰 수는 $8$ 또는 $10$이어야 한다.",
      "가장 큰 수가 $8$이면 셋째 수는 $7$뿐이고, $10$이면 셋째 수는 $7,8,9$ 중 하나이다.",
      "따라서 구하는 경우의 수는 $5\\times(1+3)=20$이다.",
    ],
    answer: 20,
    errors: [
      ["큰 두 수 중 하나만 짝수이면 된다고 봄", 5 * 2 * 3],
      ["가장 큰 수를 고정하지 않고 큰 두 수를 모두 셈", 5 * 10],
      ["가장 큰 수를 10으로 고정함", 5 * 3],
      ["가장 큰 수가 홀수인 경우를 셈", 5 * (2 + 4)],
      ["두 큰 수가 모두 짝수라고 봄", 5],
    ],
  },
  {
    tag: "순위",
    code: "두 자리",
    ask: "$1$부터 $13$까지의 자연수가 하나씩 쓰인 쪽지 $13$장 중 $5$장을 동시에 뽑는다. 적힌 수를 작은 수부터 나열할 때 두 번째 수가 $4$이고 네 번째 수가 $8$인 경우의 수를 구하시오.",
    lines: [
      "첫 번째 수는 $1,2,3$ 중 하나이고, 세 번째 수는 $5,6,7$ 중 하나이다.",
      "다섯 번째 수는 $9$부터 $13$까지 중 하나이다.",
      "따라서 구하는 경우의 수는 $3\\times3\\times5=45$이다.",
    ],
    answer: 45,
    errors: [
      ["가운데에도 8이 올 수 있다고 봄", 3 * 4 * 5],
      ["가장 큰 쪽에 8을 포함함", 3 * 3 * 6],
      ["가운데 수를 두 경계의 평균으로 정함", 3 * 5],
      ["자유롭게 정하는 세 자리를 더함", 3 + 3 + 5],
    ],
  },
  {
    tag: "선출",
    code: "한 명 제외",
    ask: "동아리 학생 $9$명 중 한 명은 이미 회장으로 정해졌다. 회장이 아닌 학생 $1$명은 부회장 후보에서 빠졌다. 나머지 중에서 자격이 같은 부회장 $2$명을 뽑는 경우의 수를 구하시오.",
    lines: [
      "부회장 후보는 회장과 빠진 학생을 제외한 $9-2=7$명이다.",
      "두 사람을 차례로 고르면 $7\\times6=42$(가지)이다.",
      "순서만 바꾼 두 경우가 같으므로 구하는 경우의 수는 $42\\div2=21$이다.",
    ],
    answer: 21,
    errors: [
      ["부회장의 자리에 순서를 붙임", 7 * 6],
      ["후보에서 빠진 학생도 넣음", (8 * 7) / 2],
      ["회장과 빠진 학생을 모두 포함함", (9 * 8) / 2],
      ["제외한 학생 대신 한 명을 더 빼고 고름", (6 * 5) / 2],
    ],
  },
  {
    tag: "선출",
    code: "함께 불가",
    ask: "학생 $11$명 중 한 명은 이미 대표로 정해졌다. 대표를 제외한 학생 중에서 자격이 같은 부대표 $2$명을 뽑는다. 대표가 아닌 두 학생 지민과 수아가 함께 부대표로 뽑히는 경우를 제외하면 모두 몇 가지인지 구하시오.",
    lines: [
      "대표를 뺀 $10$명 중 두 명을 뽑으면 순서를 바꾸어 같은 짝을 두 번 세므로 $10\\times9\\div2=45$(가지)이다.",
      "지민과 수아가 함께 뽑히는 경우는 한 가지이다.",
      "따라서 구하는 경우의 수는 $45-1=44$이다.",
    ],
    answer: 44,
    errors: [
      ["지민과 수아가 함께 뽑히는 경우도 셈", 45],
      ["두 사람을 모두 후보에서 뺌", (8 * 7) / 2],
      ["지민과 수아의 순서를 바꾸어 두 번 뺌", 45 - 2],
      ["둘 중 한 사람만 후보에서 뺌", (9 * 8) / 2],
    ],
  },
  {
    tag: "선출",
    code: "학년",
    ask: "동아리의 $1$학년 학생 $5$명과 $2$학년 학생 $5$명 중 $1$학년 학생 한 명이 이미 회장으로 정해졌다. 회장을 제외하고 자격이 같은 운영 위원 $3$명을 뽑을 때, 위원 중에 $1$학년 학생이 적어도 한 명 포함되는 경우의 수를 구하시오.",
    lines: [
      "회장을 뺀 후보는 $1$학년 $4$명, $2$학년 $5$명으로 모두 $9$명이다.",
      "세 사람을 뽑을 때 순서만 다른 경우는 $3\\times2\\times1=6$(가지)이다.",
      "전체에서 세 명을 고르는 경우는 $9\\times8\\times7\\div6=84$(가지)이다.",
      "위원이 모두 $2$학년인 경우는 $5\\times4\\times3\\div6=10$(가지)이다.",
      "따라서 구하는 경우의 수는 $84-10=74$이다.",
    ],
    answer: 74,
    errors: [
      ["회장도 위원 후보에 넣음", (10 * 9 * 8) / 6 - 10],
      ["회장이 1학년이므로 조건을 충족했다고 봄", 84],
      ["1학년을 한 명만 뽑음", 4 * 10],
      ["두 학년을 모두 포함해야 한다고 봄", 84 - 10 - 4],
    ],
  },
  {
    tag: "선출",
    code: "거꾸로",
    ask: "한 모임에서 이미 정해진 대표 한 명을 제외하고 나머지 중 자격이 같은 총무 $2$명을 뽑는 방법이 $36$가지이다. 대표를 포함한 이 모임의 인원수를 구하시오.",
    lines: [
      "두 총무를 뽑는 순서까지 구별하면 $36\\times2=72$(가지)이다.",
      "첫째 사람을 뽑은 뒤에 후보가 한 명 줄어들므로 연속한 두 자연수의 곱이 $72$이다.",
      "$9\\times8=72$이므로 후보는 $9$명이다. 대표까지 포함한 인원수는 $9+1=10$명이다.",
    ],
    answer: 10,
    errors: [
      ["대표를 다시 더하지 않음", 9],
      ["연속한 두 수 중 작은 수를 후보로 보고 바로 답함", 8],
    ],
  },
];
export const PICK_CATALOG = fixedCatalog(PICKS, selection);

// 085. 넓이를 계산할 때 AD는 풀이에서만 긋는다.
type HeightRow = {
  shape: "합" | "나머지" | "차" | "넓이";
  slope: number;
  left: number;
  right: number;
  side?: number;
};
type Drawing = { points: Record<string, Record<string, unknown>> };
function heightFigure({ left, right, slope, shape }: HeightRow) {
  // BC를 1로 놓았을 때 두 수선의 비가 BD : DC가 되는 자리.
  const x = left / (left + right);
  const t = 1 / (1 + slope * slope);
  const pts: Record<string, XY> = {
    A: [0.5, slope / 2],
    B: [0, 0],
    C: [1, 0],
    D: [x, 0],
    E: [t * x, slope * t * x],
    F: [1 - t * (1 - x), slope * t * (1 - x)],
  };
  const show = shape !== "넓이";
  if (show) pts.H = [t, slope * t];
  const spec = fig({
    pts,
    segs: ["AB", "BC", "CA", "DE", "DF", ...(show ? ["CH"] : [])],
    names: show ? "ABCDEFH" : "ABCDEF",
    sides: { A: 90, B: 225, C: 315, D: 270, E: 145, F: 35, H: 140 },
    rights: [
      ["B", "E", "D"],
      ["D", "F", "C"],
      ...(show ? [["C", "H", "B"] as const] : []),
    ],
    size: 235,
  }) as Drawing;
  for (const p of Object.values(spec.points)) p.dot = true;
  return spec;
}
function heights(r: HeightRow) {
  const { shape, left, right, side } = r;
  const h = left + right;
  const a = ol("AB"),
    c = ol("AC"),
    d = ol("DE"),
    f = ol("DF"),
    height = ol("CH");
  const head = `다음 그림과 같이 $${a}=${c}$인 이등변삼각형 $ABC$의 밑변 $BC$ 위에 양 끝점과 다른 점 $D$가 있다. 점 $D$에서 두 변 $AB$, $AC$에 내린 수선의 발을 각각 $E$, $F$라 하자.`;
  const leg = ` 점 $C$에서 변 $AB$에 내린 수선의 발을 $H$라 하자.`;
  const area = `꼭짓점 $A$와 점 $D$를 이으면 삼각형 $ABC$의 넓이는 삼각형 $ABD$와 삼각형 $ACD$의 넓이의 합이다.`;
  const sum = `$${a}=${c}$이므로 삼각형 $ABC$의 넓이는 $\\dfrac{1}{2}\\times ${a}\\times(${d}+${f})$이다.`;
  const compare = `변 $AB$를 밑변으로 보면 넓이는 $\\dfrac{1}{2}\\times ${a}\\times ${height}$이므로 $${height}=${d}+${f}$이다.`;
  const key = `${shape}|${left}|${right}|${r.slope}`;
  const image = heightFigure(r);
  if (shape === "합")
    return numeric(
      key,
      "높이",
      h,
      `${head}${leg} $${d}=${left}$, $${f}=${right}$일 때, 선분 $CH$의 길이를 구하시오.`,
      [
        area,
        `두 작은 삼각형의 넓이는 각각 $\\dfrac{1}{2}\\times ${a}\\times ${d}$, $\\dfrac{1}{2}\\times ${c}\\times ${f}$이다.`,
        sum,
        compare,
        `따라서 $${height}=${left}+${right}=${h}$이다.`,
      ],
      [
        { name: "두 수선의 길이의 평균을 구함", v: h / 2 },
        { name: "긴 수선의 두 배를 답함", v: right * 2 },
      ],
      image,
    );
  if (shape === "나머지")
    return numeric(
      key,
      "높이",
      right,
      `${head}${leg} $${height}=${h}$, $${d}=${left}$일 때, 선분 $DF$의 길이를 구하시오.`,
      [
        area,
        `삼각형 $ABD$와 삼각형 $ACD$에서 밑변을 각각 $AB$, $AC$로 잡으면 높이는 각각 $${d}$, $${f}$이다.`,
        sum,
        compare,
        `따라서 $${f}=${h}-${left}=${right}$이다.`,
      ],
      [
        { name: "밑변의 중점으로 보고 높이를 반으로 나눔", v: h / 2 },
        { name: "주어진 수선을 두 배 함", v: left * 2 },
        { name: "높이에서 주어진 수선의 반을 뺌", v: h - left / 2 },
        { name: "높이에서 주어진 수선을 두 번 뺌", v: h - 2 * left },
      ],
      image,
    );
  if (shape === "차")
    return numeric(
      key,
      "높이",
      left,
      `${head}${leg} $${height}=${h}$이고 $${f}$가 $${d}$보다 $${right - left}$만큼 길다. 선분 $DE$의 길이를 구하시오.`,
      [
        area,
        `작은 두 삼각형의 밑변을 $AB$, $AC$로 잡으면 높이는 차례로 $${d}$, $${f}$이다.`,
        sum,
        compare,
        `$${d}=x$라 하면 $${f}=x+${right - left}$이다.`,
        `따라서 $x+(x+${right - left})=${h}$에서 $2x=${2 * left}$이므로 $x=${left}$이다.`,
      ],
      [
        { name: "높이에서 차를 뺀 뒤 둘로 나누지 않음", v: 2 * left },
        { name: "차를 더한 뒤 반으로 나눔", v: right },
        { name: "차를 무시하고 높이를 반으로 나눔", v: h / 2 },
      ],
      image,
    );
  const s = side!;
  const S = (h * s) / 2;
  return numeric(
    key,
    "높이",
    s,
    `${head} $${d}=${left}$, $${f}=${right}$이고 삼각형 $ABC$의 넓이가 $${S}$일 때, 변 $AB$의 길이를 구하시오.`,
    [
      area,
      `작은 두 삼각형의 밑변을 $AB$, $AC$로 잡으면 높이는 차례로 $${d}$, $${f}$이다.`,
      sum,
      `따라서 $\\dfrac{1}{2}\\times ${a}\\times(${left}+${right})=${S}$이므로 $${a}=${2 * S}\\div ${h}=${s}$이다.`,
    ],
    [
      { name: "삼각형의 넓이에서 2로 나누는 것을 빠뜨림", v: s / 2 },
      { name: "짧은 수선만 높이로 씀", v: (2 * S) / left },
      { name: "긴 수선만 높이로 씀", v: (2 * S) / right },
      { name: "두 수선의 길이의 평균을 높이로 씀", v: 2 * s },
    ],
    image,
  );
}
export const HEIGHTS_CATALOG = fixedCatalog<HeightRow>(
  [
    { shape: "합", slope: 4 / 3, left: 4, right: 9 },
    { shape: "나머지", slope: 1.6, left: 8, right: 14 },
    { shape: "차", slope: 1.5, left: 9, right: 17 },
    { shape: "넓이", slope: 2, left: 8, right: 12, side: 25 },
  ],
  heights,
);
export const GAP2_MID_TWO_B: TypeEntry[] = [
  midGapEntry(
    "중2",
    "여러 가지 경우의 수",
    "M2-132",
    "뽑은 수의 순위가 정해진 경우와 대표가 정해졌을 때 부대표 고르기",
    PICK_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "이등변삼각형의 성질",
    "M2-133",
    "밑변 위 한 점에서 두 등변까지의 거리와 삼각형의 높이",
    HEIGHTS_CATALOG.pick,
  ),
];
