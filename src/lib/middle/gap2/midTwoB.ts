/** 중2-2 보강 첫 묶음. 뽑는 순서를 바꾸어도 같은 결과인지 소단원에서 쓰는 곱셈으로 설명한다. */
import { M } from "../chooseShared";
import { fracTex } from "../m2Top5e";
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
  difficulty: "응용" | "심화하" = "응용",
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
      difficulty,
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
    ask: "$1$부터 $12$까지의 자연수가 하나씩 적힌 공 $12$개 중 $4$개를 동시에 뽑는다. 네 수를 작은 수부터 나열할 때 두 번째 수가 $6$이고 가장 큰 수가 짝수인 경우의 수를 구하시오.",
    lines: [
      "$6$보다 작은 수는 $1$부터 $5$까지 중 하나이므로 $5$가지이다.",
      "$6$보다 큰 두 수 중 가장 큰 수는 $8,10,12$ 중 하나이다.",
      "가장 큰 수가 $8$이면 셋째 수는 $7$뿐이다. $10$이면 $7,8,9$, $12$이면 $7,8,9,10,11$ 중 하나이다.",
      "따라서 구하는 경우의 수는 $5\\times(1+3+5)=45$이다.",
    ],
    answer: 45,
    errors: [
      ["셋째 수의 짝홀만 검사함", 5 * (4 + 2)],
      ["짝수 조건을 생략함", 5 * 15],
      ["큰 두 수가 모두 짝수여야 한다고 봄", 5 * 3],
      ["큰 두 수 중 적어도 하나가 짝수이면 된다고 봄", 5 * (15 - 3)],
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
type Ratio = readonly [number, number];
type ProbabilityRow = {
  hard?: boolean;
  tag: string;
  code: string;
  intro: string;
  ask: string;
  fraction: Ratio;
  steps: string[];
  errors: [string, Ratio][];
  fig?: Record<string, unknown>;
};
function probability(r: ProbabilityRow): Built {
  const [a, b] = r.fraction,
    ans = a / b;
  const seen = new Set([ans]);
  const named = r.errors.map(([name, [x, y]]) => ({ name, v: x / y }));
  const ds: string[] = [];
  for (const [, [x, y]] of r.errors) {
    if (x <= 0 || y <= x || seen.has(x / y)) continue;
    ds.push(M(fracTex(x, y)));
    seen.add(x / y);
    if (ds.length === 4) break;
  }
  const tex = fracTex(a, b);
  const raw = `\\dfrac{${a}}{${b}}`;
  const end = `따라서 구하는 확률은 $${raw === tex ? tex : `${raw}=${tex}`}$이다.`;
  return {
    key: r.code,
    tag: r.tag,
    answer: ans,
    named,
    core: [named[0]!.name],
    body: {
      content: `${r.intro} ${r.ask} 확률을 구하시오.`,
      answer: M(tex),
      solution: [...r.steps, end].join("\n"),
      facts: { ans: Math.round(ans * 1e6) / 1e6 },
      difficulty: r.hard ? "심화하" : "응용",
      distractors: ds.length === 4 ? ds : [],
      ...(r.fig && { figureSpec: r.fig }),
    },
  };
}

// 006. 정해진 기간 안에서만 지내며 시작일을 각각 고른다.
type CalendarRow = {
  n: number;
  lengths: [number, number, number];
  case: "하루 이상" | "딱 하루" | "서로 다름" | "겹치지 않음";
  steps: string[];
  hits: number;
  errors: [string, number][];
};
function trips({ n, lengths, case: cond, steps, hits, errors }: CalendarRow) {
  const days = lengths.map((t) => n + 1 - t);
  const all = days.reduce((acc, a) => acc * a, 1);
  return probability({
    tag: "여행",
    hard: cond === "딱 하루" || cond === "겹치지 않음",
    code: [cond, n, ...lengths].join("|"),
    intro: `세 가족 (가), (나), (다)가 $1$일부터 $${n}$일까지의 기간 안에서 각각 $${lengths[0]}$일, $${lengths[1]}$일, $${lengths[2]}$일 동안 연달아 여행한다. 각 가족은 여행을 마칠 수 있는 시작일 중 하루를 고른다. 어느 시작일이나 뽑힐 가능성이 같고 세 가족의 선택은 서로 영향을 주지 않는다.`,
    ask:
      cond === "서로 다름"
        ? "(가)와 (나)의 여행 시작일이 서로 다르면서 세 가족이 모두 여행하는 날이 있을"
        : cond === "겹치지 않음"
          ? "어느 두 가족의 여행 날짜도 겹치지 않을"
          : `세 가족이 모두 여행하는 날이 ${cond === "딱 하루" ? "딱 하루일" : "하루 이상일"}`,
    fraction: [hits, all],
    steps: [
      `시작일은 (가), (나), (다)에서 각각 $${days.join(",")}$가지이므로 전체 경우의 수는 $${days.join("\\times")}=${all}$이다.`,
      ...steps,
    ],
    errors: errors.map(([name, x]) => [name, [x, all]]),
  });
}
export const TRIP_CATALOG = fixedCatalog<CalendarRow>(
  [
    {
      case: "하루 이상",
      n: 5,
      lengths: [2, 2, 2],
      hits: 22,
      steps: [
        "세 가족이 모두 여행하는 날이 있으려면 가장 늦은 시작일과 가장 이른 시작일의 차가 $1$ 이하여야 한다.",
        "시작일이 모두 같으면 $4$가지이다.",
        "시작일이 이웃한 두 날에 걸치면 두 날을 고르는 방법은 $3$가지이다.",
        "각 가족이 이 중 하나를 고르는 $2\\times2\\times2$가지에서 같은 날만 고른 두 경우를 빼면 $6$가지이다.",
        "따라서 조건에 맞는 경우의 수는 $4+3\\times6=22$이다.",
      ],
      errors: [
        ["모두 같은 날에 출발하는 경우를 빠뜨림", 18],
        ["이웃한 두 날을 정한 뒤 모두 같은 날을 골라도 허용함", 24],
        ["공통인 날이 이틀일 때 두 번 셈", 26],
        ["모두 같은 날에 출발해야 한다고 봄", 4],
      ],
    },
    {
      case: "딱 하루",
      n: 6,
      lengths: [2, 3, 4],
      hits: 22,
      steps: [
        "(가)의 첫날만 겹치려면 (나), (다)가 모두 그날 여행 중이고 둘 중 적어도 하나의 마지막 날이 그날이어야 한다.",
        "(가)가 $1$일이나 $2$일에 출발하면 (나), (다) 어느 쪽도 그날 여행을 마칠 수 없다. (가)가 $3$일에 출발하면 (나)는 $1$일에, (다)는 $1,2,3$일 중 하루에 출발하므로 $3$가지이다.",
        "(가)가 $4$일에 시작하면 그날을 포함하는 (나), (다)의 시작일은 각각 세 가지씩이다.",
        "여기서 두 가족 모두 다음 날까지 여행하는 경우를 빼면 $3\\times3-2\\times2=5$가지이다.",
        "(가)가 $5$일에 시작하면 (나), (다)는 각각 $3,4$일과 $2,3$일 중에 시작한다. 둘 다 $6$일까지 여행하는 한 경우를 빼면 $2\\times2-1=3$가지이다.",
        "따라서 첫날만 겹치는 경우는 $3+5+3=11$가지이다. 날짜의 순서를 거꾸로 보면 마지막 날만 겹치는 경우도 $11$가지이다. 그러므로 모두 $11+11=22$가지이다.",
      ],
      errors: [
        ["공통 날짜가 둘인 경우도 셈", 38],
        ["공통 날짜가 이틀인 경우만 셈", 16],
        ["(가)의 첫날만 겹친 경우를 셈", 11],
        [
          "두 가족이 동시에 여행을 끝내거나 동시에 시작하는 경우를 두 번 뺌",
          18,
        ],
      ],
    },
    {
      case: "서로 다름",
      n: 7,
      lengths: [2, 2, 3],
      hits: 26,
      steps: [
        "(가)와 (나)의 시작일이 다르고 두 일정이 겹치려면 시작일이 하루 차이여야 한다.",
        "두 가족이 함께 여행하는 날은 $2$일부터 $6$일까지이고, 어느 가족이 먼저 떠나는지에 따라 각각 $2$가지이다.",
        "(다)의 여행은 연속한 사흘이다. $2$일부터 $6$일까지 각 날짜를 포함하는 (다)의 시작일은 차례로 $2,3,3,3,2$가지이다.",
        "따라서 조건에 맞는 경우의 수는 $2\\times(2+3+3+3+2)=26$이다.",
      ],
      errors: [
        ["두 여행의 시작 순서를 고정함", 13],
        ["두 일정이 같아도 허용함", 44],
        ["양 끝날에도 세 가지 선택이 있다고 봄", 30],
        ["(다)의 일정을 조사하지 않음", 50],
      ],
    },
    {
      case: "겹치지 않음",
      n: 9,
      lengths: [2, 2, 3],
      hits: 60,
      steps: [
        "세 가족의 여행 일수의 합은 $2+2+3=7$일이므로 겹치지 않으면 이틀이 빈다.",
        "세 가족이 여행하는 순서는 $3\\times2\\times1=6$가지이다.",
        "비는 날을 넣을 곳은 첫 여행 전, 여행과 여행 사이 두 곳, 마지막 여행 뒤의 네 곳이다.",
        "빈 이틀을 한 곳에 붙여 넣으면 $4$가지이다. 두 곳에 하루씩 넣으면 두 곳을 고르는 순서만 바뀐 것은 같으므로 $4\\times3\\div2=6$가지이다.",
        "그러므로 모두 $6\\times(4+6)=60$가지이다.",
      ],
      errors: [
        ["두 곳을 고를 때 순서를 구별하고 붙여 넣는 경우는 빠뜨림", 72],
        ["빈 이틀을 다른 두 곳에 넣을 때만 셈", 36],
        ["빈 이틀을 한 곳에 붙여 넣을 때만 셈", 24],
        ["두 곳을 고를 때 순서를 구별하고 한 곳에 넣는 경우까지 더함", 96],
      ],
    },
  ],
  trips,
);

type CardRow = {
  h: number;
  cards: number[];
  condition: string;
  cases: string[];
  hits: number;
  errors: [string, number][];
};
function digits({ h, cards, condition, cases, hits, errors }: CardRow) {
  const n = cards.length,
    all = n * (n - 1);
  return probability({
    tag: "숫자 카드",
    code: [h, ...cards].join("|"),
    intro: `카드 $${n}$장에 ${cards.map(M).join(", ")} 중 한 수씩 서로 다르게 적었다. 이 중 두 장을 한 장씩 뽑는다. 뽑은 카드는 되돌려 놓지 않으며 매번 남은 각 카드가 뽑힐 확률은 같다. 백의 자리에 숫자 $${h}$ 하나를 쓰고 뽑은 두 수를 순서대로 십의 자리와 일의 자리에 써서 세 자리 수를 만든다.`,
    ask: condition,
    fraction: [hits, all],
    steps: [
      `두 장을 순서대로 뽑는 경우는 $${n}\\times${n - 1}=${all}$가지이다.`,
      "$6$의 배수는 일의 숫자가 짝수이고 각 자리 숫자의 합이 $3$의 배수이다.",
      ...cases,
    ],
    errors: errors.map(([name, v]) => [name, [v, all]]),
  });
}
export const DIGITS_CATALOG = fixedCatalog<CardRow>(
  [
    {
      h: 5,
      cards: [0, 1, 2, 3, 6, 8],
      condition: "만든 수가 $6$의 배수일",
      hits: 4,
      cases: [
        "일의 숫자가 $0,2,6,8$일 때 십의 숫자는 각각 $1,8,1,2$가 될 수 있다.",
        "예를 들어 일의 숫자가 $2$이면 십의 숫자에 $5+2$를 더해 $3$의 배수가 되어야 한다. $2$는 이미 썼으므로 $8$만 가능하다.",
        "따라서 $510,582,516,528$의 $4$가지이다.",
      ],
      errors: [
        ["백의 숫자를 합에서 빠뜨림", 6],
        ["자리 숫자의 합만 확인함", 8],
        ["일의 숫자가 0인 경우를 뺌", 3],
        ["짝수인지 여부만 확인함", 20],
      ],
    },
    {
      h: 3,
      cards: [1, 2, 4, 6, 7, 8],
      condition:
        "이 수의 십의 자리와 일의 자리를 맞바꾼다. 바꾸기 전과 후의 수가 모두 $6$의 배수일",
      hits: 4,
      cases: [
        "두 수가 모두 짝수이려면 두 카드의 숫자가 모두 짝수여야 한다. 순서를 바꾸어도 각 자리 숫자의 합은 같다.",
        "짝수 $2,4,6,8$ 중 서로 다른 두 수를 더해 $3$의 배수가 되는 짝은 $2,4$와 $4,8$이다.",
        "따라서 가능한 수는 $324,342,348,384$의 네 개이다.",
      ],
      errors: [
        ["바꾸기 전의 수만 확인함", 8],
        ["두 짝수를 순서 없이 고름", 6],
        ["뽑은 두 수의 순서를 무시함", 2],
        ["두 카드가 모두 짝수이면 된다고 봄", 12],
      ],
    },
    {
      h: 4,
      cards: [0, 2, 3, 5, 7, 8, 9],
      condition: "만든 수가 $6$의 배수이면서 십의 숫자가 일의 숫자보다 클",
      hits: 6,
      cases: [
        "일의 숫자가 $0$이면 십의 숫자가 $2,5,8$인 세 가지이다.",
        "일의 숫자가 $2$이면 십의 숫자는 $2$보다 큰 $3$의 배수이므로 $3,9$이다.",
        "일의 숫자가 $8$이면 십의 숫자는 $9$만 가능하다. 따라서 모두 $3+2+1=6$가지이다.",
      ],
      errors: [
        ["두 숫자의 크기를 비교하지 않음", 9],
        ["일의 숫자가 0인 경우를 뺌", 3],
        ["십의 숫자까지 짝수로 제한함", 2],
        ["십의 숫자가 더 큰 짝수를 모두 셈", 12],
      ],
    },
    {
      h: 8,
      cards: [0, 2, 3, 4, 5, 7],
      condition: "만든 수가 $6$의 배수이지만 $12$의 배수는 아닐",
      hits: 2,
      cases: [
        "일의 숫자가 $0$이면 $840,870$이고, $2$이면 $852$이며, $4$이면 $804,834$이다.",
        "그중 $840=12\\times70$, $852=12\\times71$, $804=12\\times67$은 뺀다.",
        "$870$과 $834$는 각각 $12$로 나눈 나머지가 $6$이므로 조건에 맞는 수는 $2$개이다.",
      ],
      errors: [
        ["12의 배수까지 셈", 5],
        ["12의 배수만 셈", 3],
        ["일의 숫자가 0인 수를 모두 뺌", 1],
        ["십의 숫자가 0인 수만 12의 배수로 봄", 4],
      ],
    },
  ],
  digits,
);

type Queue = {
  n: number;
  rule: string;
  answer: number;
  lines: string[];
  errors: [string, number][];
};
export const PAIR_CATALOG = fixedCatalog<Queue>(
  [
    {
      n: 7,
      rule: "",
      answer: 2880,
      lines: [
        "세 사람 중 붙어 설 두 사람을 정하는 방법은 $3$가지이고 두 사람의 순서는 $2$가지이다.",
        "이 둘을 한 묶음으로 보면 $6$개를 한 줄에 놓으므로 $3\\times2\\times(6\\times5\\times4\\times3\\times2\\times1)=4320$가지이다.",
        "세 사람이 연달아 서면 이웃한 쌍이 두 쌍이어서 위에서 두 번 세었다.",
        "셋을 한 묶음으로 놓는 경우는 $(3\\times2\\times1)\\times(5\\times4\\times3\\times2\\times1)=720$가지이다.",
        "두 번 센 것을 모두 빼면 $4320-2\\times720=2880$이다.",
      ],
      errors: [
        ["세 사람이 연달아 선 경우를 한 번만 뺌", 3600],
        ["세 사람이 연달아 선 경우를 허용함", 4320],
        ["붙어 선 두 사람의 순서를 고정함", 1440],
        ["붙어 설 두 사람을 미리 정함", 960],
      ],
    },
    {
      n: 6,
      rule: "가가 맨 앞에 선다.",
      answer: 72,
      lines: [
        "가와 다른 한 명이 붙으면 두 번째 자리는 나 또는 다이다. 나머지 한 명은 세 번째 자리를 피해야 한다.",
        "따라서 $2\\times3\\times(3\\times2\\times1)=36$가지이다.",
        "나와 다가 붙으면 가와 떨어져야 하므로 붙어 설 자리는 $(3,4),(4,5),(5,6)$의 세 가지이다.",
        "두 사람의 순서와 나머지 사람들의 순서를 고려하면 $3\\times2\\times(3\\times2\\times1)=36$가지이다.",
        "따라서 모두 $36+36=72$가지이다.",
      ],
      errors: [
        ["가와 이웃하는 한 쌍만 셈", 36],
        ["세 사람이 연달아 선 경우를 두 번 센 채로 둠", 96],
        ["세 사람이 연달아 선 경우를 한 번만 뺌", 84],
        ["나와 다의 순서만 고정함", 54],
      ],
    },
    {
      n: 7,
      rule: "가는 앞에서 네 번째에 선다.",
      answer: 384,
      lines: [
        "가와 다른 한 명이 붙으면 가 옆에 설 사람과 자리를 고르는 방법이 $2\\times2$가지이다.",
        "가령 나가 세 번째이면 다는 첫 번째, 여섯 번째, 일곱 번째 중 하나에 선다. 나가 다섯 번째일 때도 자리의 수는 같다.",
        "따라서 세 사람의 자리는 $2\\times2\\times3=12$가지이다.",
        "나와 다만 붙으면 첫째와 둘째 자리 또는 여섯째와 일곱째 자리에 순서를 바꾸어 설 수 있으므로 $2\\times2=4$가지이다.",
        "남은 네 사람을 세우면 모두 $(12+4)\\times(4\\times3\\times2\\times1)=384$가지이다.",
      ],
      errors: [
        ["가와 이웃할 때만 셈", 288],
        ["세 사람이 연달아 서는 경우도 포함함", 528],
        ["나와 다만 붙는 경우만 셈", 96],
        ["세 명이 연달아 서도 가가 가운데인 경우만 제외함", 480],
      ],
    },
    {
      n: 7,
      rule: "라는 앞에서 네 번째에 선다.",
      answer: 432,
      lines: [
        "라의 앞과 뒤에 세 자리씩 있다. 가, 나, 다가 한쪽에 몰리면 두 쌍이 이웃하므로 두 명과 한 명으로 나뉜다.",
        "두 명이 설 쪽과 두 명을 정하는 방법은 $2\\times3$가지이다.",
        "선택한 쪽에서 붙은 두 자리는 두 가지, 그 둘의 순서도 두 가지이다.",
        "다른 쪽의 한 명이 설 자리는 세 가지이고 남은 세 사람의 순서는 $3\\times2\\times1$가지이다.",
        "따라서 $2\\times3\\times2\\times2\\times3\\times6=432$가지이다.",
      ],
      errors: [
        ["나뉘기만 하면 붙는다고 생각함", 648],
        ["붙는 두 사람이 앞쪽에만 있다고 봄", 216],
        ["세 명이 한쪽에 몰린 경우도 셈", 504],
        ["붙어 설 한 쌍을 가와 나로만 생각함", 144],
      ],
    },
  ],
  (r) =>
    numeric(
      r.rule || "자유",
      "이웃",
      r.answer,
      `서로 다른 $${r.n}$명이 한 줄로 선다. ${r.rule ? r.rule + " " : ""}이들 중 가, 나, 다 사이에 서로 이웃한 쌍이 정확히 한 쌍인 경우의 수를 구하시오.`,
      r.lines,
      r.errors.map(([name, v]) => ({ name, v })),
      undefined,
      r.n === 7 && !r.rule.includes("라는") ? "심화하" : "응용",
    ),
);

type Attempts = {
  a: Ratio;
  both: Ratio;
  ask: string;
  fraction: Ratio;
  calculation: string[];
  errors: [string, Ratio][];
};
export const MISS_CATALOG = fixedCatalog<Attempts>(
  [
    {
      a: [3, 8],
      both: [1, 4],
      ask: "서현이가 표적을 맞힐",
      fraction: [3, 5],
      calculation: [
        "따라서 서현이가 맞힐 확률은 $1-\\dfrac{2}{5}=\\dfrac{3}{5}$이다.",
      ],
      errors: [
        ["지우가 맞힐 확률로 나눈 뒤 1에서 뺌", [1, 3]],
        ["서현이의 실패 확률로 답함", [2, 5]],
        ["지우의 실패 확률에서 두 사람의 실패 확률을 뺌", [3, 8]],
        ["한 명이라도 맞힐 확률을 답함", [3, 4]],
      ],
    },
    {
      a: [2, 5],
      both: [9, 40],
      ask: "두 사람이 모두 표적을 맞힐",
      fraction: [1, 4],
      calculation: [
        "서현이가 맞힐 확률은 $1-\\dfrac{3}{8}=\\dfrac{5}{8}$이다.",
        "두 사람 모두 맞히려면 각각 맞힐 확률을 곱하므로 $\\dfrac{2}{5}\\times\\dfrac{5}{8}=\\dfrac{1}{4}$이다.",
      ],
      errors: [
        ["서현이의 실패 확률을 지우의 성공 확률에 곱함", [3, 20]],
        [
          "지우의 성공 확률에 두 사람 중 한 명 이상 성공할 확률을 곱함",
          [31, 100],
        ],
        ["서현이의 실패 확률을 답함", [3, 8]],
        ["둘 다 맞히는 경우와 둘 다 빗나가는 경우를 같다고 봄", [9, 40]],
      ],
    },
    {
      a: [1, 4],
      both: [2, 5],
      ask: "두 사람 중 한 명만 표적을 맞힐",
      fraction: [29, 60],
      calculation: [
        "서현이가 맞힐 확률은 $1-\\dfrac{8}{15}=\\dfrac{7}{15}$이다.",
        "지우만 맞히거나 서현이만 맞혀야 한다. 이 두 경우는 동시에 일어날 수 없다.",
        "그러므로 $\\dfrac{1}{4}\\times\\dfrac{8}{15}+\\dfrac{3}{4}\\times\\dfrac{7}{15}=\\dfrac{2}{15}+\\dfrac{7}{20}=\\dfrac{29}{60}$이다.",
      ],
      errors: [
        ["둘 다 맞히거나 둘 다 맞히지 못할 확률을 구함", [31, 60]],
        ["서현이만 성공하는 경우만 셈", [7, 20]],
        ["적어도 한 명이 맞히면 된다고 봄", [3, 5]],
        ["서현이의 성공 확률을 답함", [7, 15]],
      ],
    },
    {
      a: [5, 8],
      both: [1, 6],
      ask: "이와 같은 조건에서 서현이가 다시 혼자 두 번 던져 한 번 이상 표적을 맞힐",
      fraction: [65, 81],
      calculation: [
        "서현이가 다시 두 번 던져 모두 빗나갈 확률은 $\\dfrac{4}{9}\\times\\dfrac{4}{9}=\\dfrac{16}{81}$이다.",
        "한 번 이상 맞힐 확률은 $1-\\dfrac{16}{81}=\\dfrac{65}{81}$이다.",
      ],
      errors: [
        ["두 번 다 맞혀야 한다고 생각함", [25, 81]],
        ["두 번 다 실패할 확률로 답함", [16, 81]],
        ["정확히 한 번만 맞히는 경우만 셈", [40, 81]],
        ["한 번만 던질 때로 답함", [5, 9]],
      ],
    },
  ],
  (r) => {
    const [x, y] = r.a,
      [m, n] = r.both;
    const fail = fracTex(y - x, y),
      joint = fracTex(m, n);
    return probability({
      tag: "성공",
      code: r.ask,
      intro: `지우와 서현이가 표적을 향해 공을 한 번씩 던진다. ${r.ask.includes("다시") ? "매번 던진 결과는 서로 영향을 주지 않고, 각자 표적을 맞힐 확률은 매번 같다." : "두 사람의 결과는 서로 영향을 주지 않는다."} 지우가 표적을 맞힐 확률은 $${fracTex(x, y)}$이고 두 사람 모두 표적을 맞히지 못할 확률은 $${joint}$이다.`,
      ask: r.ask,
      fraction: r.fraction,
      steps: [
        `지우가 맞히지 못할 확률은 $1-${fracTex(x, y)}=${fail}$이다.`,
        `두 사람이 모두 맞히지 못할 확률은 각자 맞히지 못할 확률의 곱이다.`,
        `따라서 서현이가 맞히지 못할 확률은 $${joint}\\div${fail}=${fracTex(m * y, n * (y - x))}$이다.`,
        ...r.calculation,
      ],
      errors: r.errors,
    });
  },
);

type FiniteRow = {
  start: number;
  end: number;
  d: number;
  e: number;
  question: string;
  steps: string[];
  answer: number;
  errors: [string, number][];
};
export const DECIMAL_CATALOG = fixedCatalog<FiniteRow>(
  [
    {
      start: 1,
      end: 95,
      d: 96,
      e: 140,
      question: "적어도 하나를 유한소수로 나타낼 수 있게 하는",
      answer: 40,
      steps: [
        "$96=2^5\\times3$, $140=2^2\\times5\\times7$이므로 각각 $3$의 배수, $7$의 배수여야 한다.",
        "$95$ 이하의 $3$의 배수는 $31$개, $7$의 배수는 $13$개이다.",
        "공통인 $21$의 배수 $21,42,63,84$는 두 번 세었으므로 한 번 뺀다.",
        "따라서 $31+13-4=40$개이다.",
      ],
      errors: [
        ["공통인 배수를 중복해 셈", 44],
        ["한쪽만 가능한 경우를 셈", 36],
        ["공통인 배수만 셈", 4],
        ["더 작은 분모 쪽만 셈", 31],
      ],
    },
    {
      start: 13,
      end: 63,
      d: 90,
      e: 132,
      question: "적어도 하나를 유한소수로 나타낼 수 있게 하는",
      answer: 7,
      steps: [
        "$90=2\\times3^2\\times5$, $132=2^2\\times3\\times11$이므로 각각 $9$의 배수, $33$의 배수여야 한다.",
        "$9$의 배수는 $18,27,36,45,54,63$의 여섯 개이고 $33$의 배수는 $33$ 하나이다.",
        "가장 작은 공통의 배수가 $99$이므로 이 범위에서는 겹치지 않는다. 따라서 모두 $6+1=7$개이다.",
      ],
      errors: [
        ["범위 아래의 9까지 포함함", 8],
        ["3의 제곱 중 하나만 약분함", 17],
        ["끝값 63을 제외함", 6],
        ["둘째 분수에서 11만 약분하면 된다고 봄", 10],
      ],
    },
    {
      start: 10,
      end: 78,
      d: 120,
      e: 140,
      question: "딱 하나만 유한소수로 나타낼 수 있게 하는",
      answer: 27,
      steps: [
        "$120=2^3\\times3\\times5$, $140=2^2\\times5\\times7$이므로 각각 $3$의 배수, $7$의 배수여야 한다.",
        "$3$의 배수는 $12$부터 $78$까지 $26-3=23$개이고 $7$의 배수는 $14$부터 $77$까지 $11-1=10$개이다.",
        "$21,42,63$은 두 분수 모두 유한소수로 나타낼 수 있어 양쪽에서 모두 빼야 한다.",
        "따라서 $(23-3)+(10-3)=27$개이다.",
      ],
      errors: [
        ["공통인 배수를 한 번만 뺌", 30],
        ["공통인 배수를 빼지 않음", 33],
        ["첫째 쪽만 되는 경우만 셈", 20],
        ["둘 다 안 되는 경우를 셈", 39],
      ],
    },
    {
      start: 33,
      end: 171,
      d: 264,
      e: 225,
      question: "어느 것도 유한소수로 나타낼 수 없게 하는",
      answer: 119,
      steps: [
        "$264=2^3\\times3\\times11$, $225=3^2\\times5^2$이므로 각각 $33$의 배수, $9$의 배수여야 한다.",
        "$33$의 배수는 $33$부터 $165$까지 $5$개이고 $9$의 배수는 $36$부터 $171$까지 $19-3=16$개이다.",
        "$33$과 $9$의 공통인 배수는 $99$ 하나이므로 적어도 하나가 가능한 경우는 $5+16-1=20$가지이다.",
        "따라서 전체에서 빼면 $(171-33+1)-20=119$개이다.",
      ],
      errors: [
        ["두 번 뺀 공통 배수를 다시 더하지 않음", 118],
        ["33의 배수를 셀 때 첫 값 33을 빼고 셈", 120],
        ["9의 배수만 제외함", 123],
        ["33의 배수만 제외함", 134],
      ],
    },
  ],
  (r) =>
    numeric(
      [r.d, r.e, r.start, r.end].join("|"),
      "유한소수",
      r.answer,
      `$${r.start}\\le n\\le ${r.end}$인 자연수 $n$에 대하여 두 분수 $\\dfrac{n}{${r.d}}$, $\\dfrac{n}{${r.e}}$ 중 ${r.question} $n$의 개수를 구하시오.`,
      [
        "기약분수의 분모에 $2$와 $5$ 이외의 소인수가 남지 않아야 유한소수로 나타낼 수 있다.",
        ...r.steps,
      ],
      r.errors.map(([name, v]) => ({ name, v })),
    ),
);

// 077. 가로축 쪽 삼각형으로 보고, 세로축을 밑변으로 쓰는 경우에만 두 좌표를 바꿔 그린다.
type DiceRow = {
  vertical: boolean;
  left: number;
  right: number;
  slope: number;
  zone: "안" | "안과 변" | "밖";
  hits: number;
  steps: string[];
  errors: [string, number][];
};
function diceDiagram({ vertical, left, right, slope }: DiceRow) {
  const pt = (x: number, y: number): XY => (vertical ? [y, x] : [x, y]);
  const peak = (right + left * slope) / (1 + slope),
    height = right - peak;
  const xEnd = right + 1.2,
    yEnd = height + 2;
  const axis = { arrows: "end", stroke_width: 1 };
  const graph = fig({
    pts: {
      O: [0, 0],
      L: [-0.65, 0],
      D: [0, -0.65],
      x: [vertical ? yEnd : xEnd, 0],
      y: [0, vertical ? xEnd : yEnd],
      A: pt(left, 0),
      B: pt(right, 0),
      P: pt(peak, height),
      E: pt(left - 0.55 / slope, -0.55),
      F: pt(peak + 1 / slope, height + 1),
      G: pt(right + 0.55, -0.55),
      H: pt(peak - 1, height + 1),
    },
    segs: [["L", "x", axis], ["D", "y", axis], "EF", "GH"],
    names: `Oxy${left ? "A" : ""}BP`,
    sides: {
      O: 225,
      x: 270,
      y: 180,
      A: vertical ? 180 : 270,
      B: vertical ? 180 : 270,
      P: vertical || slope === 2 ? 0 : 90,
    },
    minW: 302,
    size: 216,
  });
  const points = graph.points as Record<
    string,
    { x: number; y: number; dot?: boolean }
  >;
  for (const vertex of [left ? "A" : "O", "P", "B"]) points[vertex]!.dot = true;
  return graph;
}
export const DICE_CATALOG = fixedCatalog<DiceRow>(
  [
    {
      vertical: false,
      left: 1,
      right: 9,
      slope: 1,
      zone: "안",
      hits: 8,
      steps: [
        "삼각형 안에서는 점이 $x$축보다 위에 있고 두 직선보다 아래에 있다.",
        "$a=1,2$이면 $b$가 $a-1$보다 작을 수 없다.",
        "$a=3$이면 $b=1$, $a=4$이면 $b=1,2$, $a=5$이면 $b=1,2,3$이다.",
        "$a=6$일 때는 $b$가 $9-6=3$보다 작아야 하므로 $1,2$가 된다.",
        "따라서 $1+2+3+2=8$가지이다.",
      ],
      errors: [
        ["두 직선 위에서 변에 놓인 점까지 셈", 13],
        ["오른쪽 변을 포함함", 10],
        ["첫째 직선 쪽 변만 포함함", 12],
        ["가로 눈이 6인 경우를 빠뜨림", 6],
      ],
    },
    {
      vertical: true,
      left: 0,
      right: 8,
      slope: 1,
      zone: "안과 변",
      hits: 15,
      steps: [
        "삼각형 안과 변에서는 $a$가 $b$보다 크지 않고 $8-b$보다도 크지 않다.",
        "$b=1,2,3,4$일 때 $a$는 $1$부터 각각 $1,2,3,4$까지 가능하다.",
        "$b=5,6$일 때에는 $8-b$까지 가능하므로 각각 $3,2$가지이다.",
        "따라서 $1+2+3+4+3+2=15$가지이다.",
      ],
      errors: [
        ["변 위의 점을 모두 뺌", 9],
        ["대각선 위만 뺌", 11],
        ["내려가는 직선 위만 뺌", 12],
        ["세로 눈이 6인 경우를 빼먹음", 13],
      ],
    },
    {
      vertical: false,
      left: 0,
      right: 7,
      slope: 2,
      zone: "안",
      hits: 10,
      steps: [
        "두 직선 모두보다 아래에 있어야 한다. 두 직선의 높이는 $2a=7-a$인 $a=\\dfrac{7}{3}$에서 같아진다.",
        "$a=1,2$이면 $b$는 $2a$보다 작아야 하므로 각각 $1,3$가지이다.",
        "$a=3,4,5,6$이면 $b$는 $7-a$보다 작아야 하므로 각각 $3,2,1,0$가지이다.",
        "따라서 $1+3+3+2+1=10$가지이다.",
      ],
      errors: [
        ["올라가는 변만 포함함", 12],
        ["내려가는 변만 포함함", 14],
        ["두 변을 모두 포함함", 16],
        ["서로 같은 두 눈이 나온 경우를 제외함", 7],
      ],
    },
    {
      vertical: true,
      left: 2,
      right: 10,
      slope: 1,
      zone: "밖",
      hits: 26,
      steps: [
        "삼각형의 내부 또는 변 위에 있는 경우를 먼저 센다. 이때 $b$는 $a+2$ 이상이고 $10-a$ 이하이다.",
        "$b=1,2$이면 가능한 $a$가 없다.",
        "$b=3,4,5,6$일 때에는 $a$가 $1$부터 각각 $1,2,3,4$까지 가능하다.",
        "따라서 삼각형 안과 변에 놓이는 경우는 $1+2+3+4=10$가지이다.",
        "나머지는 $36-10=26$가지이다.",
      ],
      errors: [
        ["변 위를 바깥에 포함함", 30],
        ["두 변 위의 공통 꼭짓점을 두 번 뺌", 25],
        ["삼각형 내부와 변 위만 셈", 10],
        ["삼각형 바깥이면서 두 눈이 같은 경우를 빼고 셈", 20],
      ],
    },
  ],
  (r) => {
    const axis = r.vertical ? "y" : "x";
    const eq1 = r.vertical
      ? r.left
        ? "y=x+2"
        : "y=x"
      : r.slope === 2
        ? "y=2x"
        : r.left
          ? "y=x-1"
          : "y=x";
    const eq2 = `y=-x+${r.right}`,
      base = r.left ? "ABP" : "OBP";
    const task =
      r.zone === "안"
        ? "내부에 있을"
        : r.zone === "밖"
          ? "외부에 있을"
          : "내부 또는 변 위에 있을";
    return probability({
      tag: "두 주사위",
      code: [axis, eq1, eq2, r.zone].join("|"),
      fraction: [r.hits, 36],
      intro: `그림과 같이 삼각형 $${base}$의 세 변은 각각 두 직선 $${eq1}$, $${eq2}$ 및 $${axis}$축 위에 있다. 서로 다른 두 주사위를 한 번씩 던져 나온 눈을 차례로 $a,b$라 하자. 두 주사위는 각각 $1$부터 $6$까지의 눈이 같은 정도로 나오고 서로 영향을 주지 않는다.`,
      ask: `점 $(a,b)$가 이 삼각형의 ${task}`,
      steps: [
        "두 주사위의 눈의 순서쌍은 모두 $6\\times6=36$가지이다.",
        ...r.steps,
      ],
      errors: r.errors.map(([name, n]) => [name, [n, 36]]),
      fig: diceDiagram(r),
    });
  },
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
  midGapEntry(
    "중2",
    "확률의 뜻과 성질",
    "M2-134",
    "세 가족이 고른 연속한 여행 날짜가 겹칠 확률",
    TRIP_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "확률의 뜻과 성질",
    "M2-135",
    "두 장을 차례로 뽑아 백의 자리가 정해진 세 자리 수가 배수가 될 확률",
    DIGITS_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "여러 가지 경우의 수",
    "M2-136",
    "지정한 세 사람 중 정확히 한 쌍만 이웃하는 줄의 수",
    PAIR_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "확률의 계산",
    "M2-137",
    "둘 다 실패할 확률로 한 사람의 성공 확률을 거꾸로 구해 이용하기",
    MISS_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "여러 가지 경우의 수",
    "M2-138",
    "두 분수에서 유한소수 조건을 만족하는 분자의 개수",
    DECIMAL_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "확률의 뜻과 성질",
    "M2-139",
    "두 주사위의 눈을 나타내는 점과 두 직선 및 좌표축이 만든 삼각형",
    DICE_CATALOG.pick,
  ),
];
