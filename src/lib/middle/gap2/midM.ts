/**
 * 중학 보강 4차 3차 — 중1-2 «없음» 셋 M1-121 · M1-122 · M1-123 (처분표 msg_77fdf69550b4 · 총괄 조건 msg_56a2d3ac17f0).
 *
 * 🔴 줄마다 수를 적은 **고정 목록** — 줄의 차례가 적재기가 모으는 차례다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다. 넷이 안 되면 단답형만.
 * 🔴 중1 이 배우지 않은 도구(닮음 · 피타고라스 정리 · 제곱근 · 부등식의 풀이 · 연립방정식)를 해설에 쓰지 않는다.
 *    별 모양의 넓이는 «합동인 정삼각형의 개수»로만 센다.
 * 🔴 상황 · 수치는 우리가 지었다 — 기출 · 문제집의 문장과 수를 옮기지 않는다.
 *
 * | 유형 | 소단원 | 쓰는 도구 |
 * |---|---|---|
 * | M1-121 | 도수분포표 | 표 읽기 · 경우 나누기 · 비례배분 |
 * | M1-122 | 다각형 | 정다각형의 성질 · 합동인 정삼각형으로 나누기 |
 * | M1-123 | 정다면체 | 정육면체의 꼭짓점 · 모서리 · 면의 개수 |
 */
import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, wrongs4 } from "./midKit";
import { midGapEntry } from "./shared";

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
type XY = readonly [number, number];

// ───────────────────────────── M1-121 도수분포표 — 세 번의 점수의 합 ─────────────────────────────

/**
 * 한 번에 1 · 2 · 3 점 가운데 하나를 받는 시험을 세 번 — 점수의 합의 표에서 합이 3 · 9 인 칸이 가려져 있다.
 * 점수가 모두 같은 학생 수 `S`, 모두 다른 학생 수 `k`, 가린 두 칸의 비 `p:q` 로 가린 칸 하나를 구한다.
 * 합이 6 인 학생은 «1, 2, 3» 이거나 «2, 2, 2» — 모두 다른 학생은 다 여기에 든다.
 */
type ScoreRow = {
  tag: "three" | "one";
  p: number;
  q: number;
  /** 가린 두 칸의 합 A+B = (p+q)·m */
  m: number;
  /** 합이 6 인 칸 */
  f6: number;
  /** 점수가 모두 다른 학생 */
  k: number;
  /** 합이 4 · 5 · 7 · 8 인 칸 */
  rest: readonly [number, number, number, number];
};
function scoreFrom(row: ScoreRow): Built {
  const { tag, p, q, m, f6, k, rest } = row;
  const d = p + q;
  const A = p * m;
  const B = q * m;
  const same2 = f6 - k;
  const S = A + B + same2;
  const ask = tag === "three" ? B : A;
  const other = tag === "three" ? A : B;
  const r = tag === "three" ? q : p;
  const part = (sum: number) => (sum * r) / d;
  const named: Named[] = [
    { name: "모두 다른 학생을 빼지 않음", v: part(S - f6) },
    { name: "합이 6 인 학생을 빠뜨림", v: part(S) },
    { name: "모두 다른 학생 수를 S 에서 뺌", v: part(S - k) },
    { name: "비를 거꾸로", v: other },
    { name: "가린 두 칸의 합", v: A + B },
    { name: "세 번 모두 2점인 학생 수를 답함", v: same2 },
  ];
  const score = tag === "three" ? 3 : 1;
  const cell = tag === "three" ? "B" : "A";
  const rows: string[][] = [
    ["3", "A"],
    ["4", String(rest[0])],
    ["5", String(rest[1])],
    ["6", String(f6)],
    ["7", String(rest[2])],
    ["8", String(rest[3])],
    ["9", "B"],
  ];
  const g = [A, B, f6, k].reduce(gcd);
  const [ra, ro] = tag === "three" ? [q, p] : [p, q];
  return {
    key: `score|${p}:${q}|${A}|${B}|${f6}|${k}`,
    // 배수 · 맞바꿈을 없앤 열쇠 — 묻는 칸과 다른 칸의 비, 합 6 · 모두 다름 · 모두 같음을 같은 배로 줄인 것
    distinct: [`score-norm|${ra}:${ro}|${f6 / g}|${k / g}|${S / g}`],
    tag,
    answer: ask,
    named,
    // fix-mid8a — 세 번 모두 2점인 학생을 빼지 않거나, 그 수 대신 «모두 다른» 수를 빼도 맞으면 안 된다
    core: [
      "모두 다른 학생을 빼지 않음",
      "합이 6 인 학생을 빠뜨림",
      "모두 다른 학생 수를 S 에서 뺌",
    ],
    body: {
      content: [
        "어느 반 학생들이 쪽지 시험을 세 번 보았다. 쪽지 시험은 한 번에 $1$점, $2$점, $3$점 가운데 하나를 받는다.",
        "다음은 학생마다 세 번의 점수의 합을 조사하여 나타낸 도수분포표이다.",
        `세 번의 점수가 모두 다른 학생은 $${k}$명, 세 번의 점수가 모두 같은 학생은 $${S}$명이고 $A:B=${p}:${q}$일 때, 세 번 모두 $${score}$점을 받은 학생은 몇 명인지 구하시오.`,
      ].join(" "),
      answer: M(ask),
      distractors: wrongs4(ask, named),
      figureSpec: {
        version: "elem-1",
        kind: "table",
        headers: ["점수의 합(점)", "학생 수(명)"],
        rows,
        // fix-mid9a(r8) — 머리 칸을 칠하지 않아야 두 칸 사이 세로줄이 끝까지 보인다
        headerFill: false,
      },
      solution: [
        "한 번의 점수는 $1$점, $2$점, $3$점 가운데 하나이므로 점수의 합이 $3$점인 학생은 세 번 모두 $1$점, $9$점인 학생은 세 번 모두 $3$점을 받았다.",
        "점수의 합이 $6$점이 되는 경우는 $1$점, $2$점, $3$점을 한 번씩 받거나 세 번 모두 $2$점을 받는 것뿐이다.",
        `점수가 모두 다른 학생은 합이 $1+2+3=6$(점)이므로 $${k}$명은 모두 합이 $6$점인 $${f6}$명에 들어 있고, 세 번 모두 $2$점을 받은 학생은 $${f6}-${k}=${same2}$(명)이다.`,
        `세 번의 점수가 모두 같은 학생은 합이 $3$점 또는 $9$점이거나 세 번 모두 $2$점을 받은 학생이므로 $A+B+${same2}=${S}$, 즉 $A+B=${A + B}$이다.`,
        `$A:B=${p}:${q}$이므로 $${cell}=${A + B}\\times\\dfrac{${r}}{${d}}=${ask}$이다.`,
        `따라서 세 번 모두 $${score}$점을 받은 학생은 $${ask}$명이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, q, A, B, f6, k, S, ask },
    },
  };
}

// fix-mid8a — 5 · 8 · 9 · 10 · 11 은 «세 번 모두 2점»과 «모두 다름»의 수가 다르게(검토 나-1)
const SCORE_ROWS: readonly ScoreRow[] = [
  { tag: "three", p: 1, q: 2, m: 3, f6: 9, k: 3, rest: [4, 6, 5, 3] },
  { tag: "three", p: 1, q: 3, m: 2, f6: 9, k: 4, rest: [3, 5, 6, 2] },
  { tag: "three", p: 2, q: 3, m: 2, f6: 12, k: 5, rest: [2, 4, 7, 3] },
  { tag: "three", p: 3, q: 1, m: 3, f6: 12, k: 4, rest: [3, 5, 4, 2] },
  { tag: "three", p: 3, q: 2, m: 2, f6: 15, k: 5, rest: [5, 3, 4, 2] },
  { tag: "three", p: 2, q: 1, m: 4, f6: 9, k: 3, rest: [2, 6, 5, 4] },
  { tag: "one", p: 2, q: 1, m: 3, f6: 9, k: 6, rest: [4, 3, 6, 5] },
  { tag: "one", p: 3, q: 1, m: 2, f6: 12, k: 4, rest: [3, 4, 5, 6] },
  { tag: "one", p: 1, q: 2, m: 4, f6: 8, k: 3, rest: [5, 4, 3, 2] },
  { tag: "one", p: 5, q: 2, m: 2, f6: 10, k: 7, rest: [2, 3, 6, 4] },
  { tag: "one", p: 2, q: 3, m: 3, f6: 15, k: 10, rest: [3, 2, 4, 5] },
  { tag: "one", p: 1, q: 3, m: 3, f6: 10, k: 4, rest: [4, 5, 2, 3] },
];
export const SCORE_CATALOG = fixedCatalog(SCORE_ROWS, scoreFrom);

// ───────────────────────────── M1-122 다각형 — 정육각형 안의 별 ─────────────────────────────

/**
 * 별의 꼭짓점 삼각형 하나를 1 로 센 넓이(합동인 정삼각형의 개수).
 * outer — 바깥 정육각형 ABCDEF · rest — 별에서 정삼각형 ACE 를 뺀 부분(꼭짓점 B · D · F 의 셋) · diff — «별이 ACE 보다 넓은 만큼»(주는 값으로만)
 * 🔴 fix-mid8a — «주는 도형 → 묻는 도형»이 같은 줄은 넓이만 배로 바꾼 같은 문항이다(distinct 열쇠가 막는다).
 */
const COUNT = {
  tip: 1,
  hex: 6,
  tri: 9,
  star: 12,
  outer: 18,
  rest: 3,
  diff: 3,
} as const;
type Region = keyof typeof COUNT;
type Given = "tip" | "hex" | "tri" | "star" | "diff";
type Asked = "hex" | "tri" | "star" | "outer" | "rest";
const NAME: Record<Asked, string> = {
  hex: "가운데 정육각형",
  tri: "정삼각형 $ACE$",
  star: "별 모양 전체",
  outer: "정육각형 $ABCDEF$",
  rest: "별 모양에서 정삼각형 $ACE$를 뺀 부분",
};
/** 실수 — 물은 넓이를 다른 개수로 센 것 */
const SLIPS: Record<Asked, readonly [string, number][]> = {
  hex: [
    ["가운데를 정삼각형 셋으로", 3],
    ["별 전체", 12],
    ["정삼각형 ACE", 9],
    ["큰 정삼각형에서 꼭짓점 하나만 뺌", 8],
    ["바깥 정육각형", 18],
  ],
  star: [
    ["두 큰 정삼각형을 더함", 18],
    ["꼭짓점 삼각형만", 6],
    ["큰 정삼각형 하나", 9],
    ["가운데를 삼각형 하나로", 7],
    ["조각 하나만 더함", 10],
  ],
  tri: [
    ["가운데를 정삼각형 셋으로", 6],
    ["별 전체", 12],
    ["꼭짓점 삼각형 셋만", 3],
    ["바깥 정육각형", 18],
    ["가운데를 삼각형 하나로", 4],
  ],
  outer: [
    ["별 모양 전체로 봄", 12],
    ["바깥 삼각형을 두 배로", 24],
    ["바깥 삼각형을 셋만 더함", 15],
    ["정삼각형 ACE 로 봄", 9],
    ["바깥 삼각형을 하나만 더함", 13],
    ["가운데 정육각형으로 봄", 6],
  ],
  rest: [
    ["별 전체", 12],
    ["정삼각형 ACE", 9],
    ["꼭짓점 삼각형 여섯", 6],
    ["꼭짓점 삼각형 하나", 1],
  ],
};
const CORE: Record<Asked, string> = {
  hex: "가운데를 정삼각형 셋으로",
  star: "두 큰 정삼각형을 더함",
  tri: "가운데를 정삼각형 셋으로",
  outer: "별 모양 전체로 봄",
  rest: "꼭짓점 삼각형 여섯",
};
type StarRow = {
  /** 주는 도형 */
  tag: Given;
  /** 주어진 넓이(cm²) */
  g: number;
  ask: Asked;
};
/** 정육각형의 꼭짓점(위에서 시작해 시곗바늘 반대 방향) · 가운데 정육각형의 꼭짓점 — 외접원의 반지름 1 */
const HEX: XY[] = Array.from({ length: 6 }, (_, i) => {
  const t = ((90 + 60 * i) * Math.PI) / 180;
  return [Math.cos(t), Math.sin(t)] as const;
});
const INNER: XY[] = Array.from({ length: 6 }, (_, j) => {
  const t = (60 * j * Math.PI) / 180;
  return [Math.cos(t) / Math.sqrt(3), Math.sin(t) / Math.sqrt(3)] as const;
});
const LETTERS = ["A", "B", "C", "D", "E", "F"] as const;
const UNIT = 78;

/** 색칠할 곳의 둘레 — 주는 도형 그대로(diff 는 색칠하지 않는다) */
const RING: Record<Exclude<Given, "diff">, readonly string[]> = {
  tip: ["A", "Q2", "Q1"],
  hex: ["Q0", "Q1", "Q2", "Q3", "Q4", "Q5"],
  tri: ["A", "C", "E"],
  star: ["A", "Q2", "B", "Q3", "C", "Q4", "D", "Q5", "E", "Q0", "F", "Q1"],
};
/** FigureSpec v2 — 정육각형 · 두 정삼각형 · 색칠한 곳(주는 도형) */
export function starFigure(shade: Given): Record<string, unknown> {
  const points: Record<string, unknown> = {};
  const at = ([x, y]: XY): [number, number] => [r4(x * UNIT), r4(-y * UNIT)];
  HEX.forEach((p, i) => (points[LETTERS[i]!] = at(p)));
  INNER.forEach((p, j) => (points[`Q${j}`] = at(p)));
  const segments: Record<string, unknown> = {};
  for (let i = 0; i < 6; i += 1) {
    const a = LETTERS[i]!;
    const b = LETTERS[(i + 1) % 6]!;
    segments[a + b] = { points: [a, b] };
    const c = LETTERS[(i + 2) % 6]!;
    segments[a + c] = { points: [a, c] };
  }
  // 꼭짓점 A(위)의 삼각형은 가운데 정육각형의 꼭짓점 Q1(60°) · Q2(120°) 과 A 로 둘러싸인다
  const labels: Record<string, unknown> = {};
  const POS = ["N", "NW", "SW", "S", "SE", "NE"];
  LETTERS.forEach((l, i) => (labels[l] = { text: l, position: POS[i] }));
  if (shade === "diff") return { version: 2, points, segments, labels };
  const ring = RING[shade];
  return {
    version: 2,
    points,
    segments,
    regions: {
      shade: {
        boundary: ring.map((p, i) => ({
          seg: [p, ring[(i + 1) % ring.length]],
        })),
        fill: "#e8eef8",
      },
    },
    labels,
  };
}

function starFrom({ tag, g, ask }: StarRow): Built {
  const base = COUNT[tag];
  const t = g / base;
  const ans = t * COUNT[ask];
  const named: Named[] = SLIPS[ask].map(([name, c]) => ({ name, v: t * c }));
  if (tag === "diff")
    named.unshift({ name: "차를 조각 하나로 봄", v: g * COUNT[ask] });
  const cm2 = `\\,\\mathrm{cm}^{2}`;
  const given: Record<Given, string> = {
    tip: `색칠한 삼각형의 넓이가 $${g}${cm2}$일 때`,
    hex: `색칠한 정육각형의 넓이가 $${g}${cm2}$일 때`,
    tri: `색칠한 정삼각형 $ACE$의 넓이가 $${g}${cm2}$일 때`,
    star: `색칠한 별 모양의 넓이가 $${g}${cm2}$일 때`,
    diff: `별 모양의 넓이가 정삼각형 $ACE$의 넓이보다 $${g}${cm2}$ 넓을 때`,
  };
  const unitLine: Record<Given, string> = {
    tip: `색칠한 삼각형의 넓이가 $${g}${cm2}$이므로 합동인 정삼각형 하나의 넓이는 $${g}${cm2}$이다.`,
    hex: `가운데 정육각형은 합동인 정삼각형 $6$개로 이루어지므로 정삼각형 하나의 넓이는 $${g}\\div 6=${t}\\,(\\mathrm{cm}^{2})$이다.`,
    tri: `정삼각형 $ACE$는 꼭짓점 $A$, $C$, $E$에 있는 작은 정삼각형 $3$개와 가운데 정육각형(정삼각형 $6$개)으로 이루어지므로 합동인 정삼각형 $9$개이고, 정삼각형 하나의 넓이는 $${g}\\div 9=${t}\\,(\\mathrm{cm}^{2})$이다.`,
    star: `별 모양은 꼭짓점에 있는 작은 정삼각형 $6$개와 가운데 정육각형(정삼각형 $6$개)으로 이루어지므로 합동인 정삼각형 $12$개이고, 정삼각형 하나의 넓이는 $${g}\\div 12=${t}\\,(\\mathrm{cm}^{2})$이다.`,
    diff: `별 모양에서 정삼각형 $ACE$를 빼면 꼭짓점 $B$, $D$, $F$에 있는 작은 정삼각형 $3$개가 남으므로 정삼각형 하나의 넓이는 $${g}\\div 3=${t}\\,(\\mathrm{cm}^{2})$이다.`,
  };
  const askLine: Record<Asked, string> = {
    hex: `가운데 정육각형은 합동인 정삼각형 $6$개이므로 넓이는 $${t}\\times 6=${ans}\\,(\\mathrm{cm}^{2})$이다.`,
    tri: `정삼각형 $ACE$는 꼭짓점 $A$, $C$, $E$에 있는 작은 정삼각형 $3$개와 가운데 정육각형(정삼각형 $6$개)으로 이루어지므로 합동인 정삼각형 $9$개이고, 넓이는 $${t}\\times 9=${ans}\\,(\\mathrm{cm}^{2})$이다.`,
    star: `별 모양은 꼭짓점에 있는 작은 정삼각형 $6$개와 가운데 정육각형(정삼각형 $6$개)으로 이루어지므로 합동인 정삼각형 $12$개이고, 넓이는 $${t}\\times 12=${ans}\\,(\\mathrm{cm}^{2})$이다.`,
    outer: `삼각형 $ABP$와 작은 정삼각형은 밑변이 $\\overline{BF}$ 위에 있고 길이가 같으며($\\overline{BP}=\\overline{AP}$) 높이가 같으므로 넓이가 같다. 이런 삼각형이 정육각형 $ABCDEF$의 변마다 하나씩 여섯 개이므로, 정육각형 $ABCDEF$는 별 모양(정삼각형 $12$개)과 이 삼각형 $6$개로 이루어지고 넓이는 $${t}\\times 18=${ans}\\,(\\mathrm{cm}^{2})$이다.`,
    rest: `별 모양에서 정삼각형 $ACE$를 빼면 꼭짓점 $B$, $D$, $F$에 있는 작은 정삼각형 $3$개가 남으므로 넓이는 $${t}\\times 3=${ans}\\,(\\mathrm{cm}^{2})$이다.`,
  };
  return {
    key: `star|${tag}|${ask}|${g}`,
    distinct: [`star-pair|${tag}|${ask}`],
    tag,
    answer: ans,
    named,
    core: [tag === "diff" ? "차를 조각 하나로 봄" : CORE[ask]],
    body: {
      content: `다음 그림은 정육각형 $ABCDEF$의 꼭짓점을 하나씩 건너뛰어 이은 두 정삼각형 $ACE$, $BDF$를 그린 것이다. 두 정삼각형이 겹쳐 별 모양이 생기고, 그 가운데에 정육각형이 생긴다. ${given[tag]}, ${NAME[ask]}의 넓이는 몇 $\\mathrm{cm}^{2}$인지 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      figureSpec: starFigure(tag),
      solution: [
        "정육각형의 한 내각의 크기는 $120^{\\circ}$이고 $\\overline{AB}=\\overline{BC}=\\overline{AF}$이므로, 이등변삼각형 $ABC$, $ABF$에서 $\\angle BAC=\\angle ABF=(180^{\\circ}-120^{\\circ})\\div 2=30^{\\circ}$이다. $\\overline{AC}$와 $\\overline{BF}$가 만나는 점을 $P$라 하면 삼각형 $ABP$의 외각인 $\\angle APF=30^{\\circ}+30^{\\circ}=60^{\\circ}$이다. $\\overline{AE}$와 $\\overline{BF}$가 만나는 곳의 각도 마찬가지로 $60^{\\circ}$이므로 꼭짓점 $A$에 있는 작은 삼각형은 정삼각형이고, 다른 꼭짓점의 작은 삼각형도 마찬가지이다.",
        "꼭짓점에 있는 작은 정삼각형 여섯은 모두 가운데 정육각형의 변을 한 변으로 하므로 서로 합동이다.",
        "가운데 정육각형은 한가운데의 점과 여섯 꼭짓점을 이으면 그 변을 한 변으로 하는 정삼각형 $6$개로 나뉘고, 이 정삼각형도 꼭짓점의 작은 정삼각형과 합동이다.",
        unitLine[tag],
        askLine[ask],
      ].join("\n"),
      difficulty: "응용",
      facts: { g, base, count: COUNT[ask], ans },
    },
  };
}

// fix-mid8a — 17 · 18 · 20 ~ 24 를 «주는 도형 → 묻는 도형»이 모두 다르게(검토 가-2)
const STAR_ROWS: readonly StarRow[] = [
  { tag: "tip", g: 5, ask: "hex" },
  { tag: "tip", g: 7, ask: "star" },
  { tag: "tip", g: 4, ask: "outer" },
  { tag: "tip", g: 8, ask: "rest" },
  { tag: "tri", g: 27, ask: "star" },
  { tag: "tip", g: 6, ask: "tri" },
  { tag: "hex", g: 24, ask: "outer" },
  { tag: "tri", g: 54, ask: "outer" },
  { tag: "star", g: 108, ask: "outer" },
  { tag: "diff", g: 6, ask: "outer" },
  { tag: "hex", g: 30, ask: "star" },
  { tag: "hex", g: 48, ask: "tri" },
];
export const STAR_CATALOG = fixedCatalog(STAR_ROWS, starFrom);

// ───────────────────────────── M1-123 정다면체 — 겉면을 칠한 정육면체 ─────────────────────────────

type Ask = "1-3" | "1-2" | "0";
type CubeRow = {
  tag: "n" | "rev";
  /** 한 모서리에 놓인 작은 정육면체의 개수 */
  n: number;
  ask: Ask;
};
const counts = (n: number) => ({
  c3: 8,
  c2: 12 * (n - 2),
  c1: 6 * (n - 2) ** 2,
  c0: (n - 2) ** 3,
});
function askOf(ask: Ask, c: ReturnType<typeof counts>): number {
  return ask === "1-3" ? c.c1 - c.c3 : ask === "1-2" ? c.c1 - c.c2 : c.c0;
}
/** 안쪽 길이 `t`(= n−2 자리)를 잘못 셌을 때의 값 */
const askWithInner = (ask: Ask, t: number) =>
  askOf(ask, { c3: 8, c2: 12 * t, c1: 6 * t * t, c0: t ** 3 });

function cubeFrom({ tag, n, ask }: CubeRow): Built {
  const c = counts(n);
  const ans = askOf(ask, c);
  const named: Named[] = [];
  if (tag === "rev")
    named.push({ name: "n−2 를 n 으로", v: askWithInner(ask, c.c2 / 12 - 2) });
  named.push(
    { name: "모서리 끝을 빼지 않음", v: askWithInner(ask, n) },
    { name: "한쪽 끝만 뺌", v: askWithInner(ask, n - 1) },
  );
  if (ask === "1-3")
    named.push(
      { name: "차 대신 합", v: c.c1 + c.c3 },
      { name: "두 면과 헷갈림", v: c.c2 - c.c3 },
      { name: "칠해지지 않은 것과 헷갈림", v: c.c0 - c.c3 },
    );
  else if (ask === "1-2")
    named.push(
      { name: "차 대신 합", v: c.c1 + c.c2 },
      { name: "세 면과 헷갈림", v: c.c1 - c.c3 },
      // fix-mid8b — 한 면만 칠해진 수와 안 칠해진 수가 같으면(n=8) 그 차 0 은 실수에서 안 나온다
      c.c1 === c.c0
        ? { name: "모서리에 꼭짓점을 넣음", v: c.c1 - 12 * n }
        : { name: "칠해지지 않은 것과 헷갈림", v: c.c1 - c.c0 },
    );
  else
    named.push(
      { name: "꼭짓점 조각을 빼지 않음", v: n ** 3 - c.c1 - c.c2 },
      { name: "한 면만 칠해진 것만 뺌", v: n ** 3 - c.c1 },
      { name: "겉면의 칸을 모두 뺌", v: n ** 3 - 6 * n * n },
    );
  // fix-mid8a — 답이 한 종류의 개수 그대로면 묻는 것을 읽지 않고도 맞는다
  const kinds: Named[] = [
    { name: "세 면이 칠해진 개수를 답함", v: c.c3 },
    { name: "두 면만 칠해진 개수를 답함", v: c.c2 },
    { name: "한 면만 칠해진 개수를 답함", v: c.c1 },
  ];
  named.push(...kinds);
  const core = tag === "rev" ? "n−2 를 n 으로" : "모서리 끝을 빼지 않음";
  const head = `크기가 같은 작은 정육면체를 빈틈없이 쌓아 한 모서리에 작은 정육면체가 $${n}$개씩 놓인 큰 정육면체를 만들고, 큰 정육면체의 겉면 전체에 색을 칠한 뒤 다시 작은 정육면체로 나누었다.`;
  const headRev = `크기가 같은 작은 정육면체를 빈틈없이 쌓아 큰 정육면체를 만들고, 큰 정육면체의 겉면 전체에 색을 칠한 뒤 다시 작은 정육면체로 나누었더니 두 면만 칠해진 작은 정육면체가 $${c.c2}$개였다.`;
  const q: Record<Ask, string> = {
    "1-3":
      "한 면만 칠해진 작은 정육면체의 개수와 세 면이 칠해진 작은 정육면체의 개수의 차를 구하시오.",
    "1-2":
      "한 면만 칠해진 작은 정육면체의 개수와 두 면만 칠해진 작은 정육면체의 개수의 차를 구하시오.",
    "0": "어느 면도 칠해지지 않은 작은 정육면체의 개수를 구하시오.",
  };
  const t = n - 2;
  const lines: string[] = [];
  if (tag === "rev")
    lines.push(
      `두 면만 칠해진 작은 정육면체는 큰 정육면체의 모서리 $12$개에 놓이고, 모서리마다 양 끝의 꼭짓점 자리를 뺀 것이다. $${c.c2}\\div 12=${t}$이므로 한 모서리에 놓인 작은 정육면체는 $${t}+2=${n}$(개)이다.`,
    );
  if (ask !== "0") {
    lines.push(
      "세 면이 칠해진 작은 정육면체는 큰 정육면체의 꼭짓점에 놓이므로 $8$개이다.",
    );
    if (tag === "n" || ask === "1-2")
      lines.push(
        `두 면만 칠해진 작은 정육면체는 모서리 $12$개에 양 끝을 뺀 $${n}-2=${t}$(개)씩 놓이므로 $12\\times ${t}=${c.c2}$(개)이다.`,
      );
    lines.push(
      `한 면만 칠해진 작은 정육면체는 면 $6$개에 가장자리를 뺀 $${t}\\times ${t}=${t * t}$(개)씩 놓이므로 $6\\times ${t * t}=${c.c1}$(개)이다.`,
    );
    lines.push(
      ask === "1-3"
        ? `따라서 구하는 차는 $${c.c1}-8=${ans}$이다.`
        : `따라서 구하는 차는 $${c.c1}-${c.c2}=${ans}$이다.`,
    );
  } else {
    lines.push(
      `어느 면도 칠해지지 않은 작은 정육면체는 겉면에 닿지 않는 안쪽에 있고, 안쪽은 한 모서리에 $${n}-2=${t}$(개)씩 놓인 정육면체이다.`,
      `따라서 구하는 개수는 $${t}\\times ${t}\\times ${t}=${ans}$이다.`,
    );
  }
  return {
    key: `cube|${n}|${ask}`,
    tag,
    answer: ans,
    named,
    core: [core, ...kinds.map((x) => x.name)],
    body: {
      content: `${tag === "n" ? head : headRev} ${q[ask]}`,
      answer: M(ans),
      // 개수와 차는 음수가 될 수 없다 — 음수로 끝난 실수는 보기에 쓰지 않는다
      distractors: wrongs4(
        ans,
        named.filter((x) => x.v >= 0),
      ),
      solution: lines.join("\n"),
      // 한 모서리의 개수를 주고 안쪽만 묻는 것은 한 단계 — 기본(fix-mid8a 33 · 36)
      difficulty: tag === "n" && ask === "0" ? "기본" : "응용",
      facts: { n, ans, c1: c.c1, c2: c.c2, c0: c.c0 },
    },
  };
}

const CUBE_ROWS: readonly CubeRow[] = [
  { tag: "n", n: 5, ask: "1-3" },
  { tag: "n", n: 5, ask: "1-2" },
  { tag: "n", n: 6, ask: "0" },
  { tag: "n", n: 7, ask: "1-3" },
  { tag: "n", n: 8, ask: "1-2" },
  { tag: "n", n: 7, ask: "0" },
  { tag: "rev", n: 6, ask: "1-3" },
  { tag: "rev", n: 7, ask: "1-2" },
  // n=8 이면 안쪽(6×6×6)이 한 면만 칠해진 개수(6×6×6)와 같다 — 29 를 9 로
  { tag: "rev", n: 9, ask: "0" },
  { tag: "rev", n: 9, ask: "1-2" },
  { tag: "rev", n: 5, ask: "0" },
  { tag: "rev", n: 8, ask: "1-3" },
];
export const CUBE_CATALOG = fixedCatalog(CUBE_ROWS, cubeFrom);

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_MID_M: TypeEntry[] = [
  midGapEntry(
    "중1",
    "도수분포표",
    "M1-121",
    "세 번 본 시험의 점수의 합과 모두 같은 점수 · 모두 다른 점수",
    SCORE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "다각형",
    "M1-122",
    "정육각형 안의 별과 합동인 정삼각형으로 구하는 넓이",
    STAR_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "정다면체",
    "M1-123",
    "겉면을 칠한 정육면체를 나눈 조각의 개수",
    CUBE_CATALOG.pick,
  ),
];
