/** 중2-2. 경우의 수에서 기하의 성질까지. */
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
  options: { hard?: boolean; short?: boolean; basic?: boolean } = {},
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
      distractors: options.short ? [] : wrongs4(answer, named),
      solution: solution.join("\n"),
      difficulty: options.hard ? "심화하" : options.basic ? "기본" : "응용",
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
      undefined,
      { short: true, basic: r.answer === 9 },
    ),
);

type Road = {
  first: XY;
  second: XY;
  gate?: XY;
  closed?: boolean;
  task: string;
  lines: string[];
  answer: number;
  mistakes: [string, number][];
};
function roadDiagram({ first, second, gate, closed }: Road) {
  const [w, h] = first;
  const pts: Record<string, XY> = {
    A: [0, 0],
    C: first,
    B: [w + second[0], h + second[1]],
  };
  if (gate) pts.D = gate;
  function vertex(x: number, y: number) {
    const id =
      Object.keys(pts).find((k) => pts[k]![0] === x && pts[k]![1] === y) ??
      `p${x}_${y}`;
    pts[id] = [x, y];
    return id;
  }
  const segs: [string, string, { stroke_width: number }][] = [];
  function block(u: number, v: number, [width, height]: XY) {
    for (let x = u; x <= u + width; x++)
      for (let y = v; y <= v + height; y++) {
        const k = vertex(x, y);
        if (x < u + width)
          segs.push([k, vertex(x + 1, y), { stroke_width: 1.2 }]);
        if (y < v + height && !(closed && x === w + 1 && y === h))
          segs.push([k, vertex(x, y + 1), { stroke_width: 1.2 }]);
      }
  }
  block(0, 0, first);
  block(w, h, second);
  const image = fig({
    pts,
    segs,
    names: gate ? "ABCD" : "ABC",
    sides: { A: 225, B: 45, C: 135, D: 135 },
    size: 222,
  });
  const points = image.points as Record<
    string,
    { x: number; y: number; dot?: boolean }
  >;
  for (const k of Object.keys(image.labels as object)) points[k]!.dot = true;
  return image;
}
export const ROAD_CATALOG = fixedCatalog<Road>(
  [
    {
      first: [2, 2],
      second: [2, 1],
      task: "",
      answer: 306,
      lines: [
        "$A$에서 $B$로 가는 최단 경로는 반드시 $C$를 지난다.",
        "방향을 정할 두 차례를 순서대로 고르면 $4\\times3$가지이다. 고르는 순서만 바뀌면 같은 길이므로 $2$로 나눈다.",
        "$A$에서 $C$까지 네 번 중 오른쪽으로 가는 두 번을 정하면 되므로 $4\\times3\\div2=6$가지이다.",
        "$C$에서 $B$까지는 위로 가는 한 번을 정하므로 $3$가지이다.",
        "갈 때는 $6\\times3=18$가지이고 돌아올 때는 갔던 길 그대로인 한 가지를 뺀 $17$가지이다.",
        "따라서 $18\\times17=306$가지이다.",
      ],
      mistakes: [
        ["같은 길도 허용함", 324],
        ["두 구역이 모두 달라야 한다고 생각함", 180],
        ["두 구역의 가짓수를 더한 뒤 왕복을 셈", 72],
        ["가는 길과 오는 길의 역할을 구분하지 않음", 153],
      ],
    },
    {
      first: [3, 2],
      second: [1, 1],
      gate: [1, 1],
      task: "갈 때에는 반드시 $D$를 거치며 돌아올 때에는 $D$를 거쳐도 되고 거치지 않아도 된다.",
      answer: 228,
      lines: [
        "갈 때 $A$에서 $D$까지는 $2$가지, $D$에서 $C$까지는 세 번 중 위로 가는 차례를 고르므로 $3$가지이다.",
        "$C$에서 $B$까지는 $2$가지여서 가는 길은 $2\\times3\\times2=12$가지이다.",
        "다섯 번 중 아래로 가는 두 번을 차례로 고르면 $5\\times4$가지이다. 고르는 순서만 바뀐 경우는 같으므로 $2$로 나눈다.",
        "돌아올 때 $B$에서 $C$까지는 $2$가지, $C$에서 $A$까지는 다섯 번 중 아래로 가는 두 번을 고르므로 $5\\times4\\div2=10$가지이다.",
        "그중 간 길과 같은 것을 빼면 $2\\times10-1=19$가지이다.",
        "따라서 모두 $12\\times19=228$가지이다.",
      ],
      mistakes: [
        ["돌아올 때도 D를 반드시 지나게 함", 132],
        ["돌아올 때 D를 지나지 못하게 함", 96],
        ["갈 때 D를 지나는 조건을 무시함", 380],
        ["전체 경로가 같아도 된다고 봄", 240],
      ],
    },
    {
      first: [2, 2],
      second: [2, 2],
      closed: true,
      task: "그림에 선이 없는 곳으로는 다닐 수 없다.",
      answer: 552,
      lines: [
        "방향을 정할 두 차례를 순서대로 고르면 $4\\times3$가지이다. 고르는 순서만 바뀌면 같은 길이므로 $2$로 나눈다.",
        "$A$에서 $C$까지는 네 번 중 오른쪽으로 가는 두 번을 고르면 되므로 $4\\times3\\div2=6$가지이다.",
        "$C$에서 $B$까지 모든 격자 길이 있다면 마찬가지로 $6$가지이다.",
        "그중 $C$에서 오른쪽으로 한 칸 간 뒤 바로 위로 한 칸 가는 길은 끊겼다. 나머지 두 칸을 가는 순서는 두 가지이므로 $6-2=4$가지를 쓸 수 있다.",
        "편도는 $6\\times4=24$가지이고 돌아올 때는 $24-1=23$가지이다.",
        "따라서 $24\\times23=552$가지이다.",
      ],
      mistakes: [
        ["막힌 구간을 한 경로로만 셈", 870],
        ["빈 곳도 길로 봄", 1260],
        ["정확히 같은 길을 허용함", 576],
        ["두 구역에서 각각 같은 길을 빼고 곱함", 360],
      ],
    },
    {
      first: [1, 2],
      second: [3, 1],
      task: "$A$와 $C$ 사이, $C$와 $B$ 사이 두 구간 중 정확히 한 구간에서만 갈 때와 돌아올 때의 경로가 같아야 한다.",
      answer: 60,
      lines: [
        "$A$에서 $C$까지는 오른쪽으로 가는 한 번을 고르므로 $3$가지, $C$에서 $B$까지는 위로 가는 한 번을 고르므로 $4$가지이다.",
        "따라서 가는 길은 $3\\times4=12$가지이다.",
        "$A$와 $C$ 사이의 경로가 같으면 $C$와 $B$ 사이에서 $4-1=3$가지 중 하나를 골라 돌아온다.",
        "$C$와 $B$ 사이의 경로가 같으면 $A$와 $C$ 사이에서 $3-1=2$가지 중 하나를 고른다.",
        "따라서 모두 $12\\times(3+2)=60$가지이다.",
      ],
      mistakes: [
        ["두 구간이 모두 달라도 된다고 봄", 132],
        ["두 구간이 모두 달라야 한다고 봄", 72],
        ["처음 구간만 같은 경우만 셈", 36],
        ["나중 구간만 같은 경우만 셈", 24],
      ],
    },
  ],
  (r) =>
    numeric(
      [r.first, r.second, r.task].join("|"),
      "왕복",
      r.answer,
      `그림의 가로와 세로 길은 한 칸의 길이가 모두 같다. 이 길을 따라 $A$에서 $B$까지 최단 경로로 갔다가 최단 경로로 돌아온다. ${r.task ? r.task + " " : ""}${r.answer === 60 ? "" : "갈 때와 돌아올 때 일부 길은 겹쳐도 되지만 경로 전체가 같아서는 안 된다. "}왕복하는 방법의 수를 구하시오.`,
      r.lines,
      r.mistakes.map(([name, v]) => ({ name, v })),
      roadDiagram(r),
      { short: r.answer === 306 || r.answer === 552 },
    ),
);

function marked(input: Parameters<typeof fig>[0], dots = input.names) {
  const spec = fig(input);
  const points = spec.points as Record<
    string,
    { x: number; y: number; dot?: boolean }
  >;
  for (const k of dots) points[k]!.dot = true;
  return spec;
}

type KiteRow = {
  side: number;
  leg: number;
  rise: number;
  goal: "안쪽" | "바깥" | "차";
};
export const KITE_CATALOG = fixedCatalog<KiteRow>(
  [
    { side: 30, leg: 15, rise: 24, goal: "안쪽" },
    { side: 10, leg: 20, rise: 8, goal: "바깥" },
    { side: 100, leg: 75, rise: 96, goal: "차" },
  ],
  ({ side: u, leg: v, rise: h, goal }) => {
    const exterior = goal === "바깥",
      combined = goal === "차";
    const x = (u * (u * u - v * v)) / (u * u + v * v);
    const y = (v * x) / u;
    const image = marked({
      pts: { A: [0, 0], B: [u, 0], C: [u, v], D: [x, h], E: [x, 0], P: [x, y] },
      segs: exterior
        ? ["AB", "BC", "CD", "DA", "AC", "PA", "AE", "DP"]
        : ["AB", "BC", "CD", "DA", "AC", "DE"],
      names: "ABCDEP",
      sides: {
        A: exterior ? 315 : 225,
        B: 315,
        C: exterior ? 0 : 45,
        D: 135,
        E: exterior ? 180 : 270,
        P: exterior ? 270 : 315,
      },
      rights: [
        ["A", "B", "C"],
        ["A", "D", "C"],
        ["D", "E", exterior ? "A" : "B"],
      ],
      ...(exterior ? { minW: 332 } : {}),
      size: 216,
    });
    const statement =
      "사각형 $ABCD$에서 $\\angle ABC=\\angle ADC=90^\\circ$이고 $AC$는 $\\angle BAD$의 이등분선이다.";
    const meet = exterior
      ? "점 $D$에서 $BA$의 연장선 위에 내린 수선의 발을 $E$라 하자. $DE$의 연장선과 $CA$의 연장선이 만나는 점을 $P$라 하자."
      : "점 $D$에서 변 $AB$에 내린 수선의 발을 $E$라 하고 $DE$와 $AC$의 교점을 $P$라 하자.";
    const data = combined
      ? `사각형의 둘레가 $${2 * (u + v)}$이고 $${ol("AB")}=${u}$, $${ol("DE")}=${h}$이다.`
      : `$${ol("BC")}=${v}$, $${ol("DE")}=${h}$이다.`;
    const result = exterior ? v - h : combined ? 2 * v - h : h - v;
    const lines = [
      "두 직각삼각형 $ABC$와 $ADC$는 빗변 $AC$가 공통이고 $\\angle BAC=\\angle DAC$이므로 합동이다.",
      `따라서 $${ol("AB")}=${ol("AD")}$, $${ol("BC")}=${ol("DC")}$이고 $\\angle BCA=\\angle DCA$이다.`,
      "$DE$와 $BC$는 모두 직선 $AB$에 수직이므로 서로 평행하다.",
      "따라서 엇각의 크기가 같아 $\\angle DPC=\\angle BCA$이다. 또 $P$는 $C$에서 $A$를 향하는 반직선 위에 있으므로 $\\angle DCP=\\angle DCA$이다.",
      `그러므로 $\\angle DPC=\\angle DCP$이고 $${ol("DP")}=${ol("DC")}=${ol("BC")}$이다.`,
    ];
    if (combined)
      lines.push(
        `둘레가 $${2 * (u + v)}$이므로 $${ol("BC")}=${2 * (u + v)}\\div2-${u}=${v}$이다.`,
        `$P$는 $D,E$ 사이에 있으므로 $${ol("PE")}=${h}-${v}=${h - v}$이다.`,
        `따라서 $${ol("DP")}-${ol("PE")}=${v}-${h - v}=${result}$이다.`,
      );
    else
      lines.push(
        exterior
          ? `$E$는 $D,P$ 사이에 있으므로 $${ol("PE")}=${v}-${h}=${result}$이다.`
          : `$P$는 $D,E$ 사이에 있으므로 $${ol("PE")}=${h}-${v}=${result}$이다.`,
      );
    return numeric(
      goal,
      "수선과 대각선",
      result,
      `${statement} ${meet} ${data} ${combined ? `$${ol("DP")}-${ol("PE")}$의 값을` : "선분 $PE$의 길이를"} 구하시오.`,
      lines,
      combined
        ? [
            { name: "두 길이를 더함", v: h },
            { name: "두 길이 중 작은 값만 구함", v: h - v },
            { name: "두 길이 중 큰 값만 구함", v: v },
            { name: "수선의 절반을 답함", v: h / 2 },
          ]
        : [
            { name: "두 길이를 더함", v: v + h },
            { name: "이등변삼각형의 한 변으로 답함", v },
            { name: "수선의 중점으로 봄", v: h / 2 },
          ],
      image,
      { hard: combined },
    );
  },
);

// 047, 092. 밑각의 이등분선과 꼭지각의 이등분선을 구별한다.
const rad = (deg: number) => (deg * Math.PI) / 180;
const tanD = (deg: number) => Math.tan(rad(deg));
const angle = (a: string) => `\\angle ${a}`;
const degrees = (n: number | string) => `${n}^\\circ`;
function degreeTask(...args: Parameters<typeof numeric>): Built {
  const item = numeric(...args);
  const unit = (s: string) => s.slice(0, -1) + "^\\circ$";
  return {
    ...item,
    body: {
      ...item.body,
      answer: unit(item.body.answer),
      distractors: (item.body.distractors ?? []).map(unit),
    },
  };
}

function baseBisector() {
  const t = tanD(72),
    s = tanD(36),
    x = (t - s) / (t + s),
    p = s * (1 + x);
  const image = marked({
    pts: {
      A: [0, t],
      B: [-1, 0],
      C: [1, 0],
      P: [x, p],
      D: [1 + Math.hypot(1 - x, p), 0],
    },
    segs: ["AB", "BC", "CD", "CA", "BP", "PD"],
    names: "ABCPD",
    sides: { A: 90, B: 225, C: 270, P: 45, D: 315 },
    size: 209,
  });
  return degreeTask(
    "밑각",
    "밑각",
    36,
    "삼각형 $ABC$에서 $\\overline{AB}=\\overline{AC}$이다. $\\angle ABC$의 이등분선이 $AC$와 만나는 점을 $P$라 하고, $BC$를 $C$ 쪽으로 연장하여 점 $D$를 잡는다. $\\overline{CP}=\\overline{CD}$, $\\overline{AP}=\\overline{PD}$일 때 $\\angle BAC$의 크기를 구하시오.",
    [
      "$\\angle ABP=\\angle PBC=x$라 하면 두 밑각 $\\angle ABC,\\angle ACB$의 크기는 각각 $2x$이다.",
      "$\\angle PCD$는 $\\angle ACB$의 이웃한 각이므로 $180^\\circ-2x$이다.",
      "$\\overline{CP}=\\overline{CD}$이므로 $\\angle CPD=\\angle CDP=x$이다.",
      "따라서 $\\angle BPD=180^\\circ-x-x=180^\\circ-2x$이다.",
      "$\\angle BPC=\\angle BPD-\\angle CPD=180^\\circ-3x$이므로 $\\angle APB=3x$이다.",
      "$\\overline{AP}=\\overline{PD}$이고 $\\angle PBD=\\angle PDB$이므로 $\\overline{AP}=\\overline{PB}$이다.",
      "따라서 $\\angle BAP=\\angle ABP=x$이고 $x+x+3x=180^\\circ$에서 $x=36^\\circ$이다.",
    ],
    [
      { name: "삼각형 ABP의 P각에서 각 CPD를 빼지 않음", v: 45 },
      { name: "밑각을 답함", v: 72 },
      { name: "밑각과 꼭지각을 같은 크기로 둠", v: 60 },
      { name: "삼각형 APB에서 P각을 구해 답함", v: 108 },
    ],
    image,
    { hard: true },
  );
}
type OuterRow = {
  base: number;
  half: number;
  d: number;
  query: "교점" | "축" | "꼭지각";
};
function outerBisector({ base: b, half: t, d, query }: OuterRow) {
  const m = tanD(b),
    k = tanD(t);
  const ex = (m - d * k) / (m - k),
    fx = (d * k - m) / (m + k);
  const image = marked({
    pts: {
      A: [0, m],
      B: [-1, 0],
      C: [1, 0],
      D: [d, 0],
      P: [0, d * tanD(2 * t)],
      E: [ex, k * (d - ex)],
      ...(query === "꼭지각" ? {} : { F: [fx, k * (d - fx)] as XY }),
      H: [0, 0],
    },
    segs: [
      "AB",
      "BC",
      "CD",
      "CA",
      "AH",
      "DP",
      query === "꼭지각" ? "DE" : "DF",
    ],
    names: query === "꼭지각" ? "ABCDEPH" : "ABCDPEFH",
    sides: {
      A: 90,
      B: 225,
      C: 315,
      D: 315,
      P: query === "축" ? 225 : 180,
      E: 225,
      F: 180,
      H: 270,
    },
    size: 243,
  });
  const alpha = 90 + 2 * t,
    f = b + t,
    e = b - t,
    apex = 180 - 2 * b;
  const data =
    query === "축"
      ? `$\\angle AFD=${degrees(f)}$, $\\angle CED=${degrees(e)}$`
      : `$\\angle APD=${degrees(alpha)}$, $\\angle CED=${degrees(e)}$`;
  const ask = query === "축" ? "APD" : query === "교점" ? "AFD" : "BAC";
  const lines = [
    "이등변삼각형의 꼭지각의 이등분선은 밑변에 수직이므로 $\\angle PHD=90^\\circ$이다.",
  ];
  if (query === "축")
    lines.push(
      "삼각형 $BFD$의 외각이므로 $\\angle AFD=\\angle ABC+\\angle BDF$이다.",
      "삼각형 $CED$의 외각이므로 $\\angle ACB=\\angle CED+\\angle CDE$이다.",
      `두 밑각이 같고 $\\angle BDF=\\angle CDE$이므로 $2\\times\\angle CDE=${degrees(f)}-${degrees(e)}=${degrees(2 * t)}$이다.`,
      `$DF$가 각을 이등분하므로 $\\angle PDH=${degrees(2 * t)}$이다.`,
      `삼각형 $PHD$의 외각이므로 $\\angle APD=90^\\circ+${degrees(2 * t)}=${degrees(alpha)}$이다.`,
    );
  else
    lines.push(
      `삼각형 $PHD$에서 외각의 성질로 $\\angle PDH=${degrees(alpha)}-90^\\circ=${degrees(2 * t)}$이다.`,
      `$DE$가 이 각을 이등분하므로 $\\angle CDE=${degrees(t)}$이다.`,
      `삼각형 $CED$의 외각이므로 $\\angle ACB=${degrees(e)}+${degrees(t)}=${degrees(b)}$이다.`,
      `밑각의 크기가 같아 $\\angle ABC=${degrees(b)}$이다.`,
      query === "교점"
        ? `삼각형 $BFD$의 외각이므로 $\\angle AFD=${degrees(b)}+${degrees(t)}=${degrees(f)}$이다.`
        : `삼각형 $ABC$에서 $\\angle BAC=180^\\circ-2\\times${degrees(b)}=${degrees(apex)}$이다.`,
    );
  const answers = { 교점: f, 축: alpha, 꼭지각: apex };
  const misses: Record<string, [string, number][]> = {
    교점: [
      ["각을 한 번만 더함", b],
      ["반각을 더하지 않고 뺌", e],
      ["이등분하기 전 각을 두 번 더함", e + 4 * t],
      ["F의 이웃한 각으로 답함", 180 - f],
    ],
    축: [
      ["두 각의 차를 다시 두 배 함", 90 + 4 * t],
      ["밑변과 이등분선의 각만 더함", 90 + t],
      ["직각에서 두 각의 차를 뺌", 90 - 2 * t],
      ["두 각의 평균에 직각을 더함", 90 + b],
    ],
    꼭지각: [
      ["반각을 빼서 밑각을 구함", 180 - 2 * (e - t)],
      ["반각을 빠뜨림", 180 - 2 * e],
      ["각을 이등분하지 않음", 180 - 2 * (e + 2 * t)],
      ["꼭지각의 절반으로 답함", apex / 2],
    ],
  };
  return degreeTask(
    query,
    "꼭지각",
    answers[query],
    `$${ol("AB")}=${ol("AC")}$인 삼각형 $ABC$에서 $\\angle BAC$의 이등분선이 밑변 $BC$와 만나는 점을 $H$라 하자. 선분 $AH$ 위에 양 끝점과 다른 점 $P$를 잡고 $BC$를 $C$ 쪽으로 연장하여 점 $D$를 잡았다. $\\angle PDC$의 ${query === "꼭지각" ? "이등분선이 변 $AC$와 만나는 점을 $E$라 하자." : "이등분선이 $AC$, $AB$와 만나는 점을 각각 $E,F$라 하자."} ${data}일 때 $${angle(ask)}$의 크기를 구하시오.`,
    lines,
    misses[query].map(([name, v]) => ({ name, v })),
    image,
    { hard: true },
  );
}
export const BISECT_CATALOG = fixedCatalog<OuterRow | null>(
  [
    null,
    { base: 64, half: 16, d: 1.85, query: "교점" },
    { base: 63, half: 19, d: 1.9, query: "축" },
    { base: 69, half: 18, d: 2.1, query: "꼭지각" },
  ],
  (r) => (r ? outerBisector(r) : baseBisector()),
);

type MidFoot = { base: number; given: "밑각" | "수선" | "이등분" };
export const FOOT_CATALOG = fixedCatalog<MidFoot>(
  [
    { base: 29, given: "밑각" },
    { base: 62, given: "수선" },
    { base: 23, given: "이등분" },
  ],
  ({ base: b, given }) => {
    const x = Math.cos(rad(2 * b)),
      h = Math.sin(rad(2 * b)),
      high = b > 45;
    const bisect = given === "이등분",
      P: [number, number] = [x - h * tanD(45 - b), 0];
    const image = marked({
      pts: {
        A: [x, h],
        B: [-1, 0],
        C: [1, 0],
        H: [x, 0],
        O: [0, 0],
        ...(bisect ? { P } : {}),
      },
      segs: ["AB", "AC", "BC", "AH", "AO", ...(bisect ? ["AP"] : [])],
      names: bisect ? "ABCHOP" : "ABCHO",
      sides: { A: 90, B: 225, C: 315, O: 270, H: 270, P: 270 },
      rights: [
        ["B", "A", "C"],
        ["A", "H", "C"],
      ],
      size: 255,
    });
    const delta = Math.abs(90 - 2 * b),
      other = 90 - b;
    const givenAngle =
      given === "밑각"
        ? `$\\angle ABC=${degrees(b)}$`
        : high
          ? `$H$는 $B$와 $O$ 사이에 있고 $\\angle OAH=${degrees(delta)}$`
          : `$\\angle BAC$의 이등분선이 $BC$와 만나는 점을 $P$라 하자. $\\angle OAP=${degrees(45 - b)}$`;
    const title = high ? "ABC" : "OAH";
    const explanation = [
      "직각삼각형의 외심 $O$는 빗변 $BC$의 중점이다.",
      `$${ol("AO")}=${ol("BO")}$이므로 $\\angle BAO=\\angle ABO=\\angle ABC$이다.`,
      "직각삼각형 $ABH$에서 $\\angle BAH=90^\\circ-\\angle ABC$이다.",
    ];
    if (high)
      explanation.push(
        "$H$가 $B$와 $O$ 사이에 있으므로 $\\angle BAH+\\angle HAO=\\angle BAO$이다.",
        `$\\angle ABC=x$라 하면 $90^\\circ-x+${degrees(delta)}=x$이다.`,
        `따라서 $2x=${degrees(2 * b)}$이므로 $x=${degrees(b)}$이다.`,
      );
    else {
      if (bisect)
        explanation.push(
          "직각을 이등분하므로 $\\angle BAP=45^\\circ$이다.",
          `$\\angle BAO=\\angle ABC$, $\\angle BAH=90^\\circ-\\angle ABC$이므로 두 각의 합은 $90^\\circ$이다.`,
          `한 각이 $45^\\circ$보다 $${degrees(45 - b)}$만큼 작으면 다른 각은 그만큼 크다. 따라서 두 각의 크기는 $23^\\circ$와 $67^\\circ$이다.`,
        );
      if (bisect)
        explanation.push(
          `$\\angle OAH=${degrees(90 - b)}-${degrees(b)}=${degrees(delta)}$이다.`,
        );
      else
        explanation.push(
          `따라서 $\\angle BAO=${degrees(b)}$이고 $\\angle BAH=90^\\circ-${degrees(b)}=${degrees(other)}$이다.`,
          `$\\angle OAH=\\angle BAH-\\angle BAO=${degrees(other)}-${degrees(b)}=${degrees(delta)}$이다.`,
        );
    }
    const mistakes: [string, number][] = high
      ? [
          ["더하지 않고 뺀 뒤 반으로 나눔", other],
          ["직각과 주어진 각의 합을 반으로 나누지 않음", 2 * b],
          ["주어진 각을 직각에서 뺌", 90 - delta],
          ["더해야 할 각만 반으로 나눔", 90 - delta / 2],
        ]
      : [
          ["직각의 이등분선과 이루는 각으로 답함", delta / 2],
          ["수선과 변 AB 사이 각으로 답함", other],
          ["중선과 변 AB 사이 각으로 답함", b],
          [bisect ? "∠BAP를 답함" : "직각의 절반을 그대로 답함", 45],
        ];
    return degreeTask(
      given,
      "직각과 외심",
      high ? b : delta,
      `$\\angle BAC=90^\\circ$인 직각삼각형 $ABC$의 외심을 $O$라 하고 점 $A$에서 빗변 $BC$에 내린 수선의 발을 $H$라 하자. ${givenAngle}일 때 $\\angle ${title}$의 크기를 구하시오.`,
      explanation,
      mistakes.map(([name, v]) => ({ name, v })),
      image,
    );
  },
);

type Centers = {
  b: number;
  c: number;
  condition: string;
  reason: string[];
  target: "둔각" | "밑각";
  errors: [string, number][];
};
export const CENTERS_CATALOG = fixedCatalog<Centers>(
  [
    {
      b: 48,
      c: 73,
      condition: "$\\angle ABC=48^\\circ$, $\\angle BCA=73^\\circ$일 때",
      reason: [
        "삼각형 $ABC$에서 $\\angle BAC=180^\\circ-48^\\circ-73^\\circ=59^\\circ$이다.",
      ],
      target: "둔각",
      errors: [
        ["두 밑각의 차를 평각에서 뺌", 155],
        ["큰 밑각을 평각에서 뺌", 107],
        ["작은 밑각에 직각을 더함", 138],
        ["작은 밑각을 평각에서 뺌", 132],
      ],
    },
    {
      b: 54,
      c: 72,
      condition:
        "$OP$와 $OQ$가 이루는 둔각이 $126^\\circ$이고 $\\angle ABC:\\angle BCA=3:4$일 때",
      reason: [
        "따라서 $\\angle BAC=180^\\circ-126^\\circ=54^\\circ$이다.",
        "$\\angle ABC$와 $\\angle BCA$의 합은 $126^\\circ$이므로 $\\angle BCA=126^\\circ\\times\\dfrac{4}{7}=72^\\circ$이다.",
      ],
      target: "밑각",
      errors: [
        ["반대쪽 밑각을 답함", 54],
        ["두 밑각이 같다고 봄", 63],
        ["두 밑각의 차를 묻는 것으로 봄", 18],
        ["둔각의 크기를 그대로 답함", 126],
      ],
    },
    {
      b: 70,
      c: 44,
      condition: "$\\angle OBC=24^\\circ$, $\\angle AOC=140^\\circ$일 때",
      reason: [
        "$OB=OC$이므로 $\\angle OCB=24^\\circ$이고 $\\angle BOC=180^\\circ-2\\times24^\\circ=132^\\circ$이다.",
        "점 $O$ 둘레에서 $\\angle AOB=360^\\circ-140^\\circ-132^\\circ=88^\\circ$이다.",
        "$OA=OB$이므로 $\\angle BAO=(180^\\circ-88^\\circ)\\div2=46^\\circ$이다.",
        "$OA=OC$이므로 $\\angle OAC=(180^\\circ-140^\\circ)\\div2=20^\\circ$이다.",
        "따라서 $\\angle BAC=46^\\circ+20^\\circ=66^\\circ$이다.",
      ],
      target: "둔각",
      errors: [
        ["각 AOC에서 각 OBC의 두 배를 뺌", 92],
        ["각 AOC에서 직각을 뺀 값을 꼭지각으로 봄", 130],
        ["각 BOC에 각 OBC를 더함", 156],
        ["꼭지각의 절반을 직각에 더함", 123],
      ],
    },
  ],
  ({ b, c, condition, reason, target, errors }) => {
    const m = tanD(b),
      n = tanD(c),
      x = n / (n + m),
      h = x * m,
      u = 0.5 / tanD(180 - b - c),
      d = 0.5 + (u * (0.5 - x)) / (h - u),
      p = d / 2,
      q = (d + 1) / 2;
    const image = marked({
      pts: {
        A: [x, h],
        B: [0, 0],
        C: [1, 0],
        D: [d, 0],
        O: [0.5, u],
        P: [p, u + (0.5 - p) / m],
        Q: [q, u + (q - 0.5) / n],
      },
      segs: [
        "AB",
        "AC",
        "BC",
        "AD",
        "OP",
        "OQ",
        ...(b === 70 ? ["OB", "OC"] : []),
      ],
      names: "ABCDOPQ",
      sides: { A: 90, B: 225, C: 315, D: 270, O: 315, P: 135, Q: 45 },
      size: 227,
    });
    const reverse = target === "밑각",
      answer = reverse ? c : b + c;
    const proof = [
      "두 점 $O,P$는 각각 $A,B$에서 같은 거리에 있으므로 $OP$는 변 $AB$의 수직이등분선이다.",
      "$O$와 $Q$도 각각 $A,C$에서 같은 거리에 있으므로 $OQ$는 변 $AC$의 수직이등분선이다.",
      "두 직선과 $AB,AC$의 교점을 각각 $M,N$이라 하면 사각형 $AMON$에서 $\\angle AMO=\\angle ANO=90^\\circ$이다.",
      "따라서 $\\angle MON=180^\\circ-\\angle BAC$이고 삼각형 $ABC$가 예각삼각형이므로 이 각이 둔각이다.",
    ];
    return degreeTask(
      target + b,
      "세 외심",
      answer,
      `예각삼각형 $ABC$의 외심을 $O$라 하자. 반직선 $AO$가 변 $BC$와 만나는 점을 $D$라 하고, 삼각형 $ABD$와 $ACD$의 외심을 각각 $P,Q$라 하자. ${condition} ${reverse ? "$\\angle BCA$의 크기를" : "두 직선 $OP$와 $OQ$가 이루는 둔각의 크기를"} 구하시오.`,
      reverse
        ? [...proof, ...reason]
        : [
            ...reason,
            ...proof.slice(0, 3),
            `사각형의 내각의 합을 이용하면 $\\angle MON=180^\\circ-${degrees(180 - b - c)}=${degrees(answer)}$이고 이 각이 둔각이다.`,
          ],
      errors.map(([name, v]) => ({ name, v })),
      image,
      { hard: true, short: reverse },
    );
  },
);

export const TWO_CENTERS_CATALOG = fixedCatalog([30], (b) => {
  const x = Math.cos(rad(2 * b)),
    y = Math.sin(rad(2 * b)),
    z = tanD(b);
  // B의 이등분선 y=(x+1)tan15°와 C의 이등분선 y=(1-x)tan30°의 교점
  const t = tanD(b / 2),
    u = (z - t) / (z + t);
  const image = marked({
    pts: { A: [x, y], B: [-1, 0], C: [1, 0], O: [0, 0], I: [u, (1 - u) * z] },
    segs: ["AB", "AC", "BC", "AO", "AI", "CI", "OI"],
    names: "ABCOI",
    sides: { A: 90, B: 225, C: 315, O: 270, I: 0 },
    size: 256,
  });
  return degreeTask(
    "두 중심",
    "두 중심",
    45,
    "삼각형 $ABC$의 외심 $O$가 변 $BC$ 위에 있다. 삼각형 $ABC$의 내심을 $I$라 하자. $\\angle ABC=30^\\circ$일 때 $\\angle IOC$의 크기를 구하시오.",
    [
      "$\\overline{OA}=\\overline{OB}=\\overline{OC}$이므로 $\\angle BAO=\\angle ABO=30^\\circ$이고 $\\angle OAC=\\angle ACO$이다.",
      "삼각형 $ABC$의 내각의 합에서 $2\\times30^\\circ+2\\times\\angle OAC=180^\\circ$이므로 $\\angle OAC=60^\\circ$이다.",
      "따라서 $\\angle BAC=90^\\circ$이고 삼각형 $OAC$는 정삼각형이다.",
      "$I$는 내심이므로 $\\angle IAC=45^\\circ$이고 $\\angle OCI=\\angle ACI$이다.",
      "삼각형 $OCI$와 삼각형 $ACI$는 $\\overline{OC}=\\overline{AC}$이고 $CI$가 공통이며 끼인각이 같으므로 합동이다.",
      "따라서 대응각의 크기가 같아 $\\angle IOC=\\angle IAC=45^\\circ$이다.",
    ],
    [
      { name: "정삼각형의 한 각으로 답함", v: 60 },
      { name: "C에서 이등분된 각으로 답함", v: 30 },
      { name: "두 선분 AO와 AI 사이 각을 답함", v: 15 },
      { name: "정삼각형의 한 각에 OAI를 더함", v: 75 },
    ],
    image,
    { hard: true },
  );
});

export const GAP2_MID_TWO_C: TypeEntry[] = [
  midGapEntry(
    "중2",
    "경우의 수",
    "M2-140",
    "두 눈의 홀짝과 크기 조건을 함께 만족하는 순서쌍 세기",
    ORDER_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "여러 가지 경우의 수",
    "M2-141",
    "한 교점으로 이어진 격자 길에서 갔던 전체 경로와 다른 최단 경로로 돌아오기",
    ROAD_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "직각삼각형의 합동",
    "M2-142",
    "두 직각삼각형의 합동과 수선의 평행으로 대각선과 만나는 점까지의 길이 구하기",
    KITE_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "이등변삼각형의 성질",
    "M2-143",
    "이등변삼각형의 밑각 또는 꼭지각의 이등분선과 밑변 밖의 점이 만드는 각",
    BISECT_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형의 외심",
    "M2-144",
    "직각삼각형의 빗변에 내린 수선과 외심을 이은 선분 사이의 각",
    FOOT_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형의 외심",
    "M2-145",
    "나뉜 두 삼각형의 외심과 원래 외심을 이은 두 직선의 사잇각",
    CENTERS_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형의 내심",
    "M2-146",
    "외심이 한 변 위에 있을 때 정삼각형과 합동으로 내심을 잇는 각 찾기",
    TWO_CENTERS_CATALOG.pick,
  ),
];
