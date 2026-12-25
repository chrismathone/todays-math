/**
 * 중학 보강 4차 3차 — 중1-2 그림 없는 유형 아홉
 * M1-127 · M1-132 · M1-134 · M1-135 · M1-136 · M1-138 · M1-140 · M1-142 · M1-146
 * (처분표 msg_77fdf69550b4 · 총괄 조건 msg_56a2d3ac17f0).
 *
 * 🔴 줄마다 수를 적은 **고정 목록** — 줄의 차례가 적재기가 모으는 차례다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다. 넷이 안 되면 단답형만.
 * 🔴 중1 이 배우지 않은 도구(닮음 · 피타고라스 정리 · 제곱근 · 일차부등식의 풀이 · 연립방정식)를 쓰지 않는다.
 *    «몇 개 이상»은 «딱 그만큼이 되는 때»를 나눗셈 · 방정식으로 구하고 앞뒤의 자연수를 견준다.
 * 🔴 상황 · 수치는 우리가 지었다 — 기출 · 문제집의 문장과 수를 옮기지 않는다.
 *
 * | 유형 | 소단원 | 쓰는 도구 |
 * |---|---|---|
 * | M1-127 | 구의 겉넓이와 부피 | 구의 부피 · 비 |
 * | M1-132 | 기둥의 겉넓이와 부피 | 기둥의 겉넓이 · 나눗셈 |
 * | M1-134 | 다각형 | 평각 · 대각선의 개수 · 내각의 합 |
 * | M1-135 | 대푯값 | 평균 · 중앙값 |
 * | M1-136 | 구의 겉넓이와 부피 | 구의 부피 · 공간을 나누는 평면 |
 * | M1-138 | 다면체 | 면 · 꼭짓점의 개수 |
 * | M1-140 | 회전체 | 단면의 모양 |
 * | M1-142 | 일차방정식의 활용(비율, 시계, 규칙) | 일차방정식 |
 * | M1-146 | 두 직선의 위치 관계 | 평행 · 교점의 개수 |
 */
import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, near, wrongs4 } from "./midKit";
import { midGapEntry } from "./shared";

const pair = (n: number) => (n * (n - 1)) / 2;
/** 낱말의 마지막 글자에 받침이 있는가 */
const final = (word: string) => {
  const ch = word.charCodeAt(word.length - 1);
  return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 !== 0;
};
/** 낱말 뒤 조사 — 받침이 있으면 앞의 것 */
const jo = (word: string, withF: string, without: string) =>
  `${word}${final(word) ? withF : without}`;
const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
/** 0 이상인 실수만 — 개수 · 넓이 · 거리는 음수가 될 수 없다 */
const nonNeg = (xs: readonly Named[]) => xs.filter((x) => x.v >= 0);

// ───────────────────────────── M1-127 구 — 크기와 값이 다른 두 공 모양 ─────────────────────────────

/** 반지름 r1 · 값 p1 인 작은 것과 r2 · p2 인 큰 것 */
type BallRow = {
  tag: "ratio" | "price";
  thing: string;
  r1: number;
  p1: number;
  r2: number;
  p2: number;
  /** 길이의 단위 — 없으면 cm */
  unit?: "cm" | "mm";
};
/** 기약분수의 TeX — 분모가 1 이면 정수 */
const fracTex = (a: number, b: number) => {
  const g = gcd(a, b);
  return b / g === 1 ? `${a / g}` : `\\dfrac{${a / g}}{${b / g}}`;
};
function ballFrom({ tag, thing, r1, p1, r2, p2, unit = "cm" }: BallRow): Built {
  const k3 = (r2 / r1) ** 3;
  const k2 = (r2 / r1) ** 2;
  const k1 = r2 / r1;
  const g = gcd(r2, r1);
  const [ra, rb] = [r2 / g, r1 / g];
  /** 반지름의 비 · 그 세제곱 — 기약분수로 */
  const k1Tex = fracTex(ra, rb);
  const k3Tex = fracTex(ra ** 3, rb ** 3);
  const len = (r: number) => `$${r}\\,\\mathrm{${unit}}$`;
  const head = `반지름의 길이가 ${len(r1)}인 공 모양의 ${thing} A는 한 개에 $${p1}$원이고, 반지름의 길이가 ${len(r2)}인 공 모양의 ${thing} B는`;
  if (tag === "ratio") {
    const ans = (k3 * p1) / p2;
    const named: Named[] = [
      { name: "값을 보지 않음", v: k3 },
      { name: "부피 대신 겉넓이", v: (k2 * p1) / p2 },
      { name: "반지름의 비만", v: (k1 * p1) / p2 },
      { name: "값의 비를 거꾸로", v: (k3 * p2) / p1 },
      { name: "겉넓이에 값의 비를 거꾸로", v: (k2 * p2) / p1 },
    ];
    return {
      key: `ball|ratio|${r2 / r1}|${p2 / p1}|${r1}`,
      // 배수를 없앤 열쇠 — 반지름의 비와 값의 비가 같으면 같은 문항이다
      distinct: [`ball|ratio-norm|${ra}/${rb}|${p2 / p1}`],
      tag,
      answer: ans,
      named,
      core: ["값을 보지 않음"],
      body: {
        content: `${head} 한 개에 $${p2}$원이다. 같은 돈으로 B만 살 때의 부피의 합은 A만 살 때의 부피의 합의 몇 배인지 구하시오.`,
        answer: M(ans),
        distractors: wrongs4(ans, named),
        solution: [
          `구의 부피는 $\\dfrac{4}{3}\\pi r^{3}$이므로 B 한 개의 부피는 A 한 개의 부피의 $\\left(\\dfrac{${r2}}{${r1}}\\right)^{3}=${k3}$(배)이다.`,
          `같은 돈으로 살 수 있는 개수는 값에 반비례하므로 B의 개수는 A의 개수의 $\\dfrac{${p1}}{${p2}}$(배)이다.`,
          `따라서 B만 살 때의 부피의 합은 A만 살 때의 $${k3}\\times\\dfrac{${p1}}{${p2}}=${ans}$(배)이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { r1, p1, r2, p2, ans },
      },
    };
  }
  const ans = Math.round(p1 * k3 * 1e6) / 1e6;
  const named: Named[] = [
    { name: "부피 대신 겉넓이", v: p1 * k2 },
    { name: "반지름의 비만", v: p1 * k1 },
    { name: "세제곱 대신 세 배", v: p1 * 3 * k1 },
    { name: "부피 공식의 4/3 을 한쪽만", v: (p1 * k3 * 4) / 3 },
    { name: "A 의 값 그대로", v: p1 },
  ];
  return {
    key: `ball|price|${ra}/${rb}|${p1}`,
    // 배수를 없앤 열쇠 — 반지름의 비가 같으면 값만 늘린 같은 문항이다
    distinct: [`ball|price-norm|${ra}/${rb}`],
    tag,
    answer: ans,
    named,
    core: ["부피 대신 겉넓이"],
    body: {
      content: `반지름의 길이가 ${len(r1)}인 공 모양의 ${thing} A는 한 개에 $${p1}$원이다. 반지름의 길이가 ${len(r2)}인 공 모양의 ${thing} B의 값을 정하는데, 같은 돈으로 A만 살 때와 B만 살 때 부피의 합이 같게 하려고 한다. B 한 개의 값은 몇 원으로 해야 하는지 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `구의 부피는 $\\dfrac{4}{3}\\pi r^{3}$이므로 B 한 개의 부피는 A 한 개의 부피의 $${k1Tex.includes("dfrac") ? `\\left(${k1Tex}\\right)` : k1Tex}^{3}=${k3Tex}$(배)이다.`,
        `같은 돈으로 산 부피의 합이 같으려면 같은 부피의 값이 같아야 하므로 B 한 개의 값은 A 한 개의 값의 $${k3Tex}$배이다.`,
        `따라서 B 한 개의 값은 $${p1}\\times ${k3Tex}=${ans}$(원)이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { r1, p1, r2, p2: ans, ans },
    },
  };
}
// price 꼴의 p2 는 쓰지 않는다(묻는 값)
const BALL_ROWS: readonly BallRow[] = [
  { tag: "ratio", thing: "사탕", r1: 1, p1: 200, r2: 2, p2: 400 },
  { tag: "ratio", thing: "초콜릿", r1: 2, p1: 500, r2: 4, p2: 2000 },
  { tag: "ratio", thing: "젤리", r1: 1, p1: 300, r2: 3, p2: 900 },
  { tag: "ratio", thing: "구슬", r1: 2, p1: 400, r2: 6, p2: 3600, unit: "mm" },
  { tag: "ratio", thing: "초콜릿", r1: 1, p1: 100, r2: 4, p2: 800 },
  { tag: "ratio", thing: "구슬", r1: 2, p1: 250, r2: 8, p2: 4000, unit: "mm" },
  { tag: "price", thing: "사탕", r1: 8, p1: 320, r2: 10, p2: 0, unit: "mm" },
  { tag: "price", thing: "초콜릿", r1: 2, p1: 800, r2: 3, p2: 0 },
  { tag: "price", thing: "젤리", r1: 3, p1: 540, r2: 4, p2: 0 },
  { tag: "price", thing: "사탕", r1: 1, p1: 60, r2: 3, p2: 0 },
  { tag: "price", thing: "초콜릿", r1: 2, p1: 120, r2: 4, p2: 0 },
  { tag: "price", thing: "젤리", r1: 1, p1: 30, r2: 4, p2: 0 },
];
export const BALL_CATALOG = fixedCatalog(BALL_ROWS, ballFrom);

// ───────────────────────────── M1-132 기둥 — 구멍을 뚫어 늘어나는 겉넓이 ─────────────────────────────

type HoleRow = {
  tag: "cube" | "box";
  /** 밑면 가로 · 세로 · 높이(cm) */
  p: number;
  q: number;
  h: number;
  /** 구멍(정사각형)의 한 변(cm) */
  b: number;
  /** 겉넓이가 처음의 (num/den) 배 이상 */
  num: number;
  den: number;
};
function holeFrom({ tag, p, q, h, b, num, den }: HoleRow): Built {
  const S0 = 2 * (p * q + q * h + h * p);
  const d = 4 * b * h - 2 * b * b;
  const need = ((num - den) * S0) / den;
  const exact = need / d;
  const ans = Math.ceil(exact - 1e-9);
  const up = (x: number) => Math.ceil(x - 1e-9);
  const named: Named[] = [
    { name: "몫만 셈", v: Math.floor(exact) },
    { name: "입구 둘을 빼지 않음", v: up(need / (4 * b * h)) },
    { name: "늘어난 양 대신 전체", v: up(((num / den) * S0) / d) },
    { name: "처음 겉넓이만큼 늘어나야 한다고 봄", v: up(S0 / d) },
    { name: "입구를 한 번만 뺌", v: up(need / (4 * b * h - b * b)) },
    { name: "벽을 두 면만", v: up(need / (2 * b * h - 2 * b * b)) },
  ];
  const ratio = den === 1 ? `${num}` : `${(num / den).toString()}`;
  const solid =
    tag === "cube"
      ? `한 모서리의 길이가 $${p}\\,\\mathrm{cm}$인 정육면체`
      : `밑면의 가로, 세로의 길이가 각각 $${p}\\,\\mathrm{cm}$, $${q}\\,\\mathrm{cm}$이고 높이가 $${h}\\,\\mathrm{cm}$인 직육면체`;
  const S0line =
    tag === "cube"
      ? `처음 겉넓이는 $6\\times ${p}\\times ${p}=${S0}\\,(\\mathrm{cm}^{2})$이다.`
      : `처음 겉넓이는 $2\\times(${p}\\times ${q}+${q}\\times ${h}+${h}\\times ${p})=${S0}\\,(\\mathrm{cm}^{2})$이다.`;
  const lines = [
    S0line,
    `구멍 하나를 뚫으면 윗면과 아랫면에서 넓이가 $${b}\\times ${b}=${b * b}\\,(\\mathrm{cm}^{2})$인 정사각형이 하나씩 없어지고, 구멍 안에 넓이가 $${b}\\times ${h}=${b * h}\\,(\\mathrm{cm}^{2})$인 벽이 $4$개 생긴다.`,
    `그러므로 구멍 하나마다 겉넓이는 $4\\times ${b * h}-2\\times ${b * b}=${d}\\,(\\mathrm{cm}^{2})$씩 늘어난다.`,
    `겉넓이가 처음의 $${ratio}$배가 되려면 $${S0}\\times ${ratio}-${S0}=${need}\\,(\\mathrm{cm}^{2})$만큼 늘어나야 한다.`,
  ];
  if (isInt(exact))
    lines.push(
      `$${need}\\div ${d}=${exact}$이므로 구멍을 $${exact}$개 뚫으면 겉넓이가 꼭 처음의 $${ratio}$배가 되고, $${exact - 1}$개를 뚫으면 $${d * (exact - 1)}\\,\\mathrm{cm}^{2}$만 늘어나 모자란다.`,
    );
  else
    lines.push(
      `$${need}\\div ${d}$의 몫은 $${Math.floor(exact)}$이고 나머지가 $${need - d * Math.floor(exact)}$이므로 구멍을 $${Math.floor(exact)}$개 뚫으면 $${d * Math.floor(exact)}\\,\\mathrm{cm}^{2}$만 늘어나 모자라고, $${ans}$개를 뚫으면 $${d * ans}\\,\\mathrm{cm}^{2}$가 늘어나 처음의 $${ratio}$배를 넘는다.`,
    );
  lines.push(`따라서 구멍은 적어도 $${ans}$개 뚫어야 한다.`);
  return {
    key: `hole|${p}|${q}|${h}|${b}|${num}/${den}`,
    // 배수를 없앤 열쇠 — 모든 길이를 같은 배로 늘린 것은 같은 문항이다
    distinct: [
      (() => {
        const g = gcd(gcd(gcd(p, q), h), b);
        return `hole-norm|${p / g}|${q / g}|${h / g}|${b / g}|${num}/${den}`;
      })(),
    ],
    tag,
    answer: ans,
    named,
    // 윗면과 아랫면에서 없어지는 넓이를 빼지 않아도 맞으면 유형의 핵심이 빠진다
    core: ["몫만 셈", "입구 둘을 빼지 않음"],
    body: {
      content: `${solid}의 윗면에서 아랫면까지 한 변의 길이가 $${b}\\,\\mathrm{cm}$인 정사각형 모양의 구멍을 옆면과 평행하게 뚫으려고 한다. 구멍끼리 서로 닿지 않고 옆면에도 닿지 않게 뚫을 때, 겉넓이가 처음 겉넓이의 $${ratio}$배 이상이 되게 하려면 구멍을 적어도 몇 개 뚫어야 하는지 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: lines.join("\n"),
      difficulty: "응용",
      facts: { p, q, h, b, S0, d, need, ans },
    },
  };
}
const HOLE_ROWS: readonly HoleRow[] = [
  // fix-mid8a — 입구 둘을 빼지 않으면 하나 적게 나오는 수(49 · 50 · 51 · 55 · 56 · 60)
  { tag: "cube", p: 9, q: 9, h: 9, b: 1, num: 2, den: 1 },
  { tag: "cube", p: 18, q: 18, h: 18, b: 2, num: 3, den: 2 },
  { tag: "cube", p: 25, q: 25, h: 25, b: 3, num: 2, den: 1 },
  { tag: "cube", p: 15, q: 15, h: 15, b: 2, num: 3, den: 2 },
  { tag: "cube", p: 8, q: 8, h: 8, b: 1, num: 5, den: 4 },
  { tag: "cube", p: 24, q: 24, h: 24, b: 3, num: 2, den: 1 },
  { tag: "box", p: 12, q: 10, h: 6, b: 1, num: 3, den: 2 },
  { tag: "box", p: 20, q: 15, h: 10, b: 2, num: 3, den: 2 },
  { tag: "box", p: 18, q: 12, h: 8, b: 2, num: 5, den: 4 },
  { tag: "box", p: 30, q: 20, h: 12, b: 3, num: 3, den: 2 },
  { tag: "box", p: 24, q: 18, h: 15, b: 2, num: 2, den: 1 },
  { tag: "box", p: 14, q: 10, h: 9, b: 1, num: 3, den: 2 },
];
export const HOLE_CATALOG = fixedCatalog(HOLE_ROWS, holeFrom);

// ───────────────────────────── M1-134 다각형 — 한 점 둘레에 붙인 직각삼각형 ─────────────────────────────

type WheelRow = {
  tag: "diag" | "other" | "sum";
  /** 한 점 O 에 모이는 예각 */
  t: number;
};
function wheelFrom({ tag, t }: WheelRow): Built {
  const n = 360 / t;
  const m = n / 2;
  const diag = (k: number) => (k * (k - 3)) / 2;
  const other = 90 - t;
  const ans = tag === "sum" ? 180 * (m - 2) : diag(m);
  const named: Named[] =
    tag === "sum"
      ? [
          { name: "직각이 모인 곳도 꼭짓점으로", v: 180 * (n - 2) },
          { name: "2 를 빼지 않음", v: 180 * m },
          { name: "외각의 합과 헷갈림", v: 360 },
          { name: "삼각형의 내각을 모두 더함", v: 180 * n },
        ]
      : [
          { name: "직각이 모인 곳도 꼭짓점으로", v: diag(n) },
          { name: "2 로 나누지 않음", v: m * (m - 3) },
          { name: "변까지 셈", v: pair(m) },
          ...(tag === "other" && isInt(180 / other) && 180 / other >= 3
            ? [{ name: "주어진 각을 O 의 각으로", v: diag(180 / other) }]
            : []),
          { name: "한 꼭짓점에서만", v: m - 3 },
          { name: "꼭짓점의 개수를 답함", v: m },
        ];
  const angleText =
    tag === "other"
      ? `한 예각의 크기가 $${other}^{\\circ}$인 합동인 직각삼각형이 여러 개 있다. 다른 예각의 꼭짓점을 모두 한 점 $O$에 모으고`
      : `크기가 $${t}^{\\circ}$인 예각을 가진 합동인 직각삼각형이 여러 개 있다. $${t}^{\\circ}$인 각의 꼭짓점을 모두 한 점 $O$에 모으고`;
  const ask =
    tag === "sum"
      ? "이때 바깥 둘레로 만들어지는 다각형의 내각의 크기의 합은 몇 도인지 구하시오."
      : "이때 바깥 둘레로 만들어지는 다각형의 대각선의 개수를 구하시오.";
  const lines: string[] = [];
  if (tag === "other")
    lines.push(
      `직각삼각형의 두 예각의 합은 $90^{\\circ}$이므로 $O$에 모인 각은 $90^{\\circ}-${other}^{\\circ}=${t}^{\\circ}$이다.`,
    );
  lines.push(
    `한 점 $O$의 둘레는 $360^{\\circ}$이므로 직각삼각형은 $360\\div ${t}=${n}$(개)이다.`,
    `$O$에서 나가는 변은 빗변과 직각을 낀 한 변이고 길이가 서로 다르므로, 이웃한 두 삼각형은 빗변끼리, $O$에서 나가는 직각을 낀 변끼리 번갈아 붙는다. 직각을 낀 변끼리 붙은 곳의 바깥 끝에서는 두 직각이 모여 평각($90^{\\circ}+90^{\\circ}=180^{\\circ}$)을 이루므로 꼭짓점이 아니다.`,
    `빗변끼리 붙은 곳의 바깥 끝에서는 두 예각이 모여 크기가 $${other}^{\\circ}+${other}^{\\circ}=${2 * other}^{\\circ}$인 각을 이루고, 평각이 아니므로 꼭짓점이다.`,
    `그러므로 다각형의 꼭짓점은 빗변끼리 붙은 곳의 바깥 끝뿐이고, 그 개수는 $${n}\\div 2=${m}$이다.`,
    tag === "sum"
      ? `따라서 내각의 크기의 합은 $180^{\\circ}\\times(${m}-2)=${ans}^{\\circ}$이다.`
      : `따라서 대각선의 개수는 $\\dfrac{${m}\\times(${m}-3)}{2}=${ans}$이다.`,
  );
  return {
    key: `wheel|${tag}|${t}`,
    // 예각을 어느 쪽으로 주든 O 의 각이 같고 묻는 것이 같으면 같은 문항이다
    distinct: [`wheel-ask|${tag === "sum" ? "sum" : "diag"}|${t}`],
    tag,
    answer: ans,
    named,
    core:
      tag === "sum"
        ? ["직각이 모인 곳도 꼭짓점으로"]
        : ["직각이 모인 곳도 꼭짓점으로", "꼭짓점의 개수를 답함"],
    body: {
      content: `${angleText}, 이웃한 두 삼각형은 길이가 같은 변끼리 꼭 맞게 붙여 $O$의 둘레를 빈틈없이 채웠다. ${ask}`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: lines.join("\n"),
      difficulty: "응용",
      facts: { t, n, m, ans },
    },
  };
}
const WHEEL_ROWS: readonly WheelRow[] = [
  { tag: "diag", t: 20 },
  { tag: "diag", t: 15 },
  { tag: "diag", t: 6 },
  { tag: "diag", t: 12 },
  { tag: "other", t: 30 },
  { tag: "other", t: 18 },
  { tag: "other", t: 9 },
  { tag: "other", t: 10 },
  { tag: "sum", t: 30 },
  { tag: "sum", t: 20 },
  { tag: "sum", t: 36 },
  { tag: "sum", t: 18 },
];
export const WHEEL_CATALOG = fixedCatalog(WHEEL_ROWS, wheelFrom);

// ───────────────────────────── M1-135 대푯값 — 한 명이 바뀐 뒤의 평균과 처음 자료의 중앙값 ─────────────────────────────

type SwapRow = {
  tag: "odd" | "even";
  what: string;
  unit: string;
  /** 지금 자료(새로 들어온 사람 포함) — 늘어놓은 차례 그대로 */
  now: readonly number[];
  /** 지금 자료에서 새로 들어온 사람의 자리 */
  at: number;
  /** 처음 평균 */
  m1: number;
};
const median = (xs: readonly number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const k = s.length;
  return k % 2 ? s[(k - 1) / 2]! : (s[k / 2 - 1]! + s[k / 2]!) / 2;
};
/** 단위 뒤 «이었다 · 이라» 의 «이» — 점 · 분은 받침, 회 · cm(센티미터)는 받침 없음 */
const UNIT_I: Record<string, string> = { 점: "이", 분: "이", 회: "", cm: "" };
const UNIT_IGA: Record<string, string> = {
  점: "이",
  분: "이",
  회: "가",
  cm: "가",
};
const UNIT_WAS: Record<string, string> = {
  점: "이었다",
  분: "이었다",
  회: "였다",
  cm: "였다",
};
const listTex = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");
function swapFrom({ tag, what, unit, now, at, m1 }: SwapRow): Built {
  const N = now.length;
  const y = now[at]!;
  const sum = now.reduce((a, b) => a + b, 0);
  const m2 = sum / N;
  const x = y - N * (m2 - m1);
  const before = now.map((v, i) => (i === at ? x : v));
  const ans = median(before);
  const middleListed =
    N % 2 ? before[(N - 1) / 2]! : (before[N / 2 - 1]! + before[N / 2]!) / 2;
  const named: Named[] = [
    { name: "지금 자료의 중앙값", v: median(now) },
    {
      name: "떠난 기록을 반대로",
      v: median(now.map((v, i) => (i === at ? y + N * (m2 - m1) : v))),
    },
    {
      name: "평균의 차만큼만 바꿈",
      v: median(now.map((v, i) => (i === at ? y - (m2 - m1) : v))),
    },
    { name: "늘어놓은 차례의 가운데", v: middleListed },
    { name: "처음 평균", v: m1 },
  ];
  const sorted = [...before].sort((a, b) => a - b);
  /** 단위를 붙인 값 — cm 는 수식 안의 \mathrm 으로 */
  const u = (v: number | string) =>
    unit === "cm" ? `$${v}\\,\\mathrm{cm}$` : `$${v}$${unit}`;
  const mid =
    N % 2
      ? `가운데인 $${(N + 1) / 2}$번째 값은 $${ans}$`
      : `가운데인 $${N / 2}$번째와 $${N / 2 + 1}$번째 값의 평균은 $\\dfrac{${sorted[N / 2 - 1]}+${sorted[N / 2]}}{2}=${ans}$`;
  return {
    key: `swap|${now.join(",")}|${at}|${m1}`,
    tag,
    answer: ans,
    named,
    core: ["지금 자료의 중앙값"],
    body: {
      content: `학생 $${N}$명의 ${what}의 평균은 ${u(m1)}${UNIT_WAS[unit]}. 이 가운데 한 학생이 빠지고 ${jo(what, "이", "가")} ${u(y)}인 학생이 새로 들어왔더니 평균이 ${u(m2)}${UNIT_IGA[unit]} 되었다. 지금 $${N}$명의 ${jo(what, "이", "가")} 다음과 같을 때, 처음 $${N}$명의 ${what}의 중앙값은 몇 ${unit === "cm" ? "$\\mathrm{cm}$" : unit}인지 구하시오.\n${listTex(now)}`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `처음 ${what}의 합은 $${N}\\times ${m1}=${N * m1}$, 지금 ${what}의 합은 $${N}\\times ${m2}=${sum}$이다.`,
        `빠진 학생의 ${jo(what, "을", "를")} ${u("x")}${UNIT_I[unit]}라 하면 $${N * m1}-x+${y}=${sum}$이므로 $x=${x}$이다.`,
        `처음 ${jo(what, "을", "를")} 작은 것부터 늘어놓으면 ${listTex(sorted)}이고, ${mid}이다.`,
        `따라서 처음 $${N}$명의 ${what}의 중앙값은 ${u(ans)}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { N, m1, m2, x, y, ans },
    },
  };
}
const SWAP_ROWS: readonly SwapRow[] = [
  // 지금 평균(m2)은 정수 · 평균은 올랐다 · 중앙값 실수 넷이 서로 다르고 정답과 다르다(search135)
  {
    tag: "odd",
    what: "수학 점수",
    unit: "점",
    now: [74, 81, 90, 68, 77, 85, 92],
    at: 1,
    m1: 80,
  },
  {
    tag: "odd",
    what: "줄넘기 기록",
    unit: "회",
    now: [52, 47, 61, 40, 58, 66, 47],
    at: 0,
    m1: 52,
  },
  {
    tag: "odd",
    what: "키",
    unit: "cm",
    now: [158, 163, 150, 171, 155, 149, 167],
    at: 0,
    m1: 158,
  },
  {
    tag: "odd",
    what: "독서 시간",
    unit: "분",
    now: [35, 42, 28, 50, 31, 47, 40],
    at: 6,
    m1: 38,
  },
  {
    tag: "odd",
    what: "영어 점수",
    unit: "점",
    now: [88, 72, 95, 64, 81],
    at: 4,
    m1: 78,
  },
  {
    tag: "odd",
    what: "윗몸일으키기 기록",
    unit: "회",
    now: [33, 41, 27, 45, 39],
    at: 1,
    m1: 34,
  },
  {
    tag: "even",
    what: "수학 점수",
    unit: "점",
    now: [70, 84, 91, 66, 78, 97],
    at: 1,
    m1: 79,
  },
  {
    tag: "even",
    what: "줄넘기 기록",
    unit: "회",
    now: [48, 55, 39, 62, 44, 70],
    at: 0,
    m1: 52,
  },
  {
    tag: "even",
    what: "키",
    unit: "cm",
    now: [152, 160, 147, 168, 157, 175, 150, 163],
    at: 1,
    m1: 158,
  },
  {
    tag: "even",
    what: "독서 시간",
    unit: "분",
    now: [40, 26, 33, 52, 45, 26],
    at: 0,
    m1: 35,
  },
  {
    tag: "even",
    what: "영어 점수",
    unit: "점",
    now: [76, 89, 63, 94, 81, 70, 85, 58],
    at: 0,
    m1: 76,
  },
  {
    tag: "even",
    what: "윗몸일으키기 기록",
    unit: "회",
    now: [30, 44, 36, 51, 28, 39],
    at: 2,
    m1: 36,
  },
];
export const SWAP_CATALOG = fixedCatalog(SWAP_ROWS, swapFrom);

// ───────────────────────────── M1-136 구 — 줄에 묶인 공이 움직이는 공간 ─────────────────────────────

/**
 * 묶은 자리 — 움직일 수 있는 공간은 구의 몇 분의 몇인가(분자 / 8) · 상자가 차지하는 몫(occ / 8).
 * 🔴 fix-mid8a — 상자가 차지하는 몫과 남는 몫이 같은 자리(아래 모서리 1/4 · 1/4, 윗면 1/2 · 1/2)를 «그 자리 하나의 부피»로
 *    묻지 않는다. 몫을 바꾸어 생각해도 맞기 때문이다. 아래 모서리는 «몇 배»의 한쪽으로만 쓴다.
 */
const SPOT = {
  bottomCorner: {
    eighths: 3,
    occ: 1,
    where: "아래쪽 한 꼭짓점",
    why: "바닥 위의 공간은 구의 $\\dfrac{1}{2}$이고, 그 가운데 상자가 차지하는 부분은 꼭짓점에 모인 세 면이 자른 구의 $\\dfrac{1}{8}$이다. 그러므로 움직일 수 있는 공간은 구의 $\\dfrac{1}{2}-\\dfrac{1}{8}=\\dfrac{3}{8}$이다.",
  },
  topCorner: {
    eighths: 7,
    occ: 1,
    where: "위쪽 한 꼭짓점",
    why: "줄의 길이가 상자의 높이보다 길지 않으므로 구가 바닥 아래로 내려가지 않는다. 구 가운데 상자가 차지하는 부분은 꼭짓점에 모인 세 면이 자른 구의 $\\dfrac{1}{8}$뿐이므로 움직일 수 있는 공간은 구의 $1-\\dfrac{1}{8}=\\dfrac{7}{8}$이다.",
  },
  bottomEdge: {
    eighths: 2,
    occ: 2,
    where: "아래쪽 한 모서리의 한가운데",
    why: "바닥 위의 공간은 구의 $\\dfrac{1}{2}$이고, 그 가운데 상자가 차지하는 부분은 모서리에서 만나는 두 면이 자른 구의 $\\dfrac{1}{4}$이다. 그러므로 움직일 수 있는 공간은 구의 $\\dfrac{1}{2}-\\dfrac{1}{4}=\\dfrac{1}{4}$이다.",
  },
  topEdge: {
    eighths: 6,
    occ: 2,
    where: "위쪽 한 모서리의 한가운데",
    why: "줄의 길이가 상자의 높이보다 길지 않으므로 구가 바닥 아래로 내려가지 않는다. 구 가운데 상자가 차지하는 부분은 모서리에서 만나는 두 면이 자른 구의 $\\dfrac{1}{4}$뿐이므로 움직일 수 있는 공간은 구의 $1-\\dfrac{1}{4}=\\dfrac{3}{4}$이다.",
  },
} as const;
type Spot = keyof typeof SPOT;
/**
 * vol — 한 자리의 부피 · diff — 두 자리의 부피의 차 · ratio — 두 자리의 부피의 비 · back — 부피에서 줄의 길이
 */
type RopeRow = {
  tag: "vol" | "two" | "back";
  form: "vol" | "diff" | "ratio" | "back";
  spot: Spot;
  /** diff · ratio 의 둘째 자리(첫째에서 뺄 · 첫째를 나눌 자리) */
  spot2?: Spot;
  L: number;
  box: readonly [number, number, number];
};
/** 오답 — π 의 계수로 — wrongs4 와 같은 규칙에 π 를 붙인다 */
function piWrongs(
  ansK: number,
  list: readonly { name: string; k: number }[],
): string[] {
  const seen = [ansK];
  const out: string[] = [];
  const cap = Math.max(60, 5 * ansK);
  for (const x of list) {
    if (!isInt(x.k) || x.k <= 0 || x.k > cap) continue;
    if (seen.some((s) => near(s, x.k))) continue;
    seen.push(x.k);
    out.push(M(`${x.k}\\pi`));
    if (out.length === 4) return out;
  }
  return [];
}
/** e/8 을 기약분수로 */
const eighth = (e: number) => `\\dfrac{${e / gcd(e, 8)}}{${8 / gcd(e, 8)}}`;
const cmT = (v: number | string) => `${v}\\,\\mathrm{cm}`;
const ROPE_TAIL =
  "공과 줄의 굵기는 생각하지 않고, 공은 상자와 바닥을 뚫고 지나가지 않는다.";
/** 구 안에 드는 상자의 면 — 자리마다 */
const fitOf = (sp: Spot) =>
  sp.endsWith("Corner")
    ? "꼭짓점에 묶으면 구 안에 드는 상자의 면은 그 꼭짓점에 모인 세 면뿐"
    : "모서리의 한가운데에 묶으면 구 안에 드는 상자의 면은 그 모서리에서 만나는 두 면뿐";
function ropeFrom(row: RopeRow): Built {
  const { tag, form, spot, L, box } = row;
  const s = SPOT[spot];
  const s2 = row.spot2 ? SPOT[row.spot2] : null;
  const whole = (4 * L ** 3) / 3;
  const frac = (e: number) => (whole * e) / 8;
  // 줄이 상자의 면을 넘어가지 않아야 «몇 분의 몇»이 맞다 — 높이는 늘, 모서리 자리는 가로 · 세로의 절반도
  const spots = [spot, ...(row.spot2 ? [row.spot2] : [])];
  const edge = spots.some((x) => x.endsWith("Edge"));
  if (box[2] < L || box[0] < L || box[1] < L)
    throw new Error(`줄이 상자보다 길다: ${box} ${L}`);
  if (edge && (box[0] / 2 < L || box[1] / 2 < L))
    throw new Error(`줄이 모서리 절반보다 길다: ${box} ${L}`);
  const boxText = `가로, 세로의 길이가 각각 $${cmT(box[0])}$, $${cmT(box[1])}$이고 높이가 $${cmT(box[2])}$인 직육면체 모양의 상자가 평평한 바닥에 놓여 있다.`;
  const fitLine = (r: string) =>
    `공이 움직일 수 있는 곳은 묶은 점을 중심으로 하고 반지름의 길이가 ${r}인 구 가운데 상자와 바닥 아래를 뺀 부분이다.`;
  const dims = edge
    ? `상자의 가로, 세로, 높이는 모두 $${cmT(L)}$ 이상이고 가로, 세로의 절반도 $${cmT(L)}$ 이상이므로`
    : `상자의 가로, 세로, 높이는 모두 $${cmT(L)}$ 이상이므로`;
  const wholeLine = `반지름의 길이가 $${cmT(L)}$인 구의 부피는 $\\dfrac{4}{3}\\pi\\times ${L}^{3}=${whole}\\pi\\,(\\mathrm{cm}^{3})$이다.`;
  const swapName = "상자가 차지하는 몫과 남는 몫을 바꿈";
  if (form === "diff" || form === "ratio") {
    const t2 = s2!;
    const tie = `줄의 한 끝을 이 상자의 한 곳에 묶고 다른 끝에 작은 공을 매달아, 줄이 팽팽하거나 느슨할 때 공이 상자 밖에서 움직일 수 있는 공간 전체의 부피를 재려고 한다. 줄의 길이는 $${cmT(L)}$이다.`;
    const lines = [
      `${fitLine(`$${cmT(L)}$`)} ${dims} ${spots
        .map((x) => fitOf(x))
        .filter((v, i, a) => a.indexOf(v) === i)
        .join("이고, ")}이다.`,
      `${s.where}에 묶으면 ${s.why}`,
      `${t2.where}에 묶으면 ${t2.why}`,
    ];
    if (form === "diff") {
      const ansK = frac(s.eighths - t2.eighths);
      const ks = [
        { name: swapName, k: frac(s.occ - t2.occ) },
        { name: "앞 자리의 부피만", k: frac(s.eighths) },
        { name: "뒤 자리의 부피만", k: frac(t2.eighths) },
        { name: "두 부피를 더함", k: frac(s.eighths + t2.eighths) },
        { name: "차를 상자가 차지하는 몫으로 봄", k: frac(s.occ) },
        { name: "4/3 을 빠뜨림", k: (L ** 3 * (s.eighths - t2.eighths)) / 8 },
      ];
      return {
        key: `rope|diff|${spot}|${row.spot2}|${L}`,
        distinct: [`rope-norm|diff|${spot}|${row.spot2}`],
        tag,
        answer: ansK * Math.PI,
        named: ks.map((x) => ({ name: x.name, v: x.k * Math.PI })),
        core: [swapName, "앞 자리의 부피만"],
        body: {
          content: `${boxText} ${tie} ${s.where}에 묶을 때의 부피와 ${t2.where}에 묶을 때의 부피의 차는 몇 $\\mathrm{cm}^{3}$인지 구하시오. (단, ${ROPE_TAIL})`,
          answer: M(`${ansK}\\pi`),
          distractors: piWrongs(ansK, ks),
          solution: [
            ...lines,
            wholeLine,
            `따라서 두 부피의 차는 $${whole}\\pi\\times ${eighth(s.eighths)}-${whole}\\pi\\times ${eighth(t2.eighths)}=${frac(s.eighths)}\\pi-${frac(t2.eighths)}\\pi=${ansK}\\pi\\,(\\mathrm{cm}^{3})$이다.`,
          ].join("\n"),
          difficulty: "응용",
          facts: { L, e1: s.eighths, e2: t2.eighths, ans: ansK },
        },
      };
    }
    const ans = s.eighths / t2.eighths;
    const named: Named[] = [
      { name: swapName, v: s.occ / t2.occ },
      { name: "비를 거꾸로", v: t2.eighths / s.eighths },
      {
        name: "아래쪽 자리에서 바닥 아래를 빼지 않음",
        v: s.eighths / (t2.eighths + 4),
      },
    ];
    return {
      key: `rope|ratio|${spot}|${row.spot2}|${L}`,
      distinct: [`rope-norm|ratio|${spot}|${row.spot2}`],
      tag,
      answer: ans,
      named,
      core: [swapName],
      body: {
        content: `${boxText} ${tie} ${s.where}에 묶을 때의 부피는 ${t2.where}에 묶을 때의 부피의 몇 배인지 구하시오. (단, ${ROPE_TAIL})`,
        answer: M(ans),
        distractors: wrongs4(ans, named),
        solution: [
          ...lines,
          `두 경우 모두 반지름의 길이가 $${cmT(L)}$인 같은 구의 일부이므로 몫만 견주면 된다.`,
          `따라서 ${s.where}에 묶을 때의 부피는 ${t2.where}에 묶을 때의 $${eighth(s.eighths)}\\div ${eighth(t2.eighths)}=${ans}$(배)이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { L, e1: s.eighths, e2: t2.eighths, ans },
      },
    };
  }
  if (form === "back") {
    const V = frac(s.eighths);
    // r×r×r 의 계수 — 4/3 × e/8 = e/6
    const cg = gcd(s.eighths, 6);
    const coef =
      6 / cg === 1
        ? s.eighths / cg === 1
          ? ""
          : `${s.eighths / cg}\\times `
        : `\\dfrac{${s.eighths / cg}}{${6 / cg}}\\times `;
    const cube = L ** 3;
    const rOf = (c: number) => Math.cbrt(c);
    const named: Named[] = [
      { name: swapName, v: rOf((6 * V) / s.occ) },
      { name: "4/3 을 빠뜨림", v: rOf((8 * V) / s.eighths) },
      { name: "바닥 위 반쪽만 셈", v: rOf((6 * V) / 4) },
      { name: "부피를 그대로 길이로", v: V },
    ];
    const cond = edge
      ? "줄은 상자의 높이보다 길지 않고, 가로와 세로의 절반보다도 길지 않다."
      : "줄은 상자의 어느 모서리보다 길지 않다.";
    return {
      key: `rope|back|${spot}|${L}`,
      distinct: [`rope-norm|back|${spot}`],
      tag,
      answer: L,
      named,
      core: [swapName],
      body: {
        content: `${boxText} 줄의 한 끝을 이 상자의 ${s.where}에 묶고 다른 끝에 작은 공을 매달았더니, 줄이 팽팽하거나 느슨할 때 공이 상자 밖에서 움직일 수 있는 공간 전체의 부피가 $${V}\\pi\\,\\mathrm{cm}^{3}$였다. 줄의 길이는 몇 $\\mathrm{cm}$인지 구하시오. (단, ${cond} ${ROPE_TAIL})`,
        answer: M(L),
        distractors: wrongs4(L, named),
        solution: [
          `줄의 길이를 $r\\,\\mathrm{cm}$라 하자. ${fitLine(`$r\\,\\mathrm{cm}$`)} ${cond.replace("다.", "으므로")} 구 안에 드는 상자의 면은 ${spot.endsWith("Corner") ? "그 꼭짓점에 모인 세 면뿐이다" : "그 모서리에서 만나는 두 면뿐이다"}.`,
          s.why,
          coef
            ? `그러므로 $\\dfrac{4}{3}\\pi\\times r^{3}\\times ${eighth(s.eighths)}=${V}\\pi$, 즉 $${coef}r\\times r\\times r=${V}$이고 $r\\times r\\times r=${cube}=${L}\\times ${L}\\times ${L}$이다.`
            : `그러므로 $\\dfrac{4}{3}\\pi\\times r^{3}\\times ${eighth(s.eighths)}=${V}\\pi$, 즉 $r\\times r\\times r=${cube}=${L}\\times ${L}\\times ${L}$이다.`,
          `따라서 줄의 길이는 $${cmT(L)}$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { V, e: s.eighths, ans: L },
      },
    };
  }
  const ansK = (whole * s.eighths) / 8;
  const core = "바닥 위 반쪽만 셈";
  const ks: { name: string; k: number }[] = [
    { name: core, k: frac(4) },
    {
      name: "상자를 빼지 않음",
      k: spot.startsWith("bottom") ? frac(4) : whole,
    },
    {
      name: "상자를 구의 1/4 로",
      k: spot.endsWith("Corner")
        ? frac(8 - 2 - (spot === "bottomCorner" ? 4 : 0))
        : -1,
    },
    {
      name: "상자를 구의 1/8 로",
      k: spot.endsWith("Edge")
        ? frac(8 - 1 - (spot === "bottomEdge" ? 4 : 0))
        : -1,
    },
    { name: "4/3 을 빠뜨림", k: (L ** 3 * s.eighths) / 8 },
    { name: "겉넓이 공식으로", k: (4 * L ** 2 * s.eighths) / 8 },
    { name: swapName, k: frac(s.occ) },
  ];
  // 몫이 같아 바꾸어도 맞는 자리는 한 자리의 부피로 묻지 않는다
  if (s.occ === s.eighths)
    throw new Error(`상자의 몫과 남는 몫이 같은 자리: ${spot}`);
  const named: Named[] = ks
    .filter((x) => x.k > 0)
    .map((x) => ({ name: x.name, v: x.k * Math.PI }));
  // 핵심 실수는 정답과 달라야 한다 — 위쪽 자리는 «바닥 위 반쪽만»이 아니라 «상자를 빼지 않음»이 다르다
  const coreName = near(frac(4), ansK) ? "4/3 을 빠뜨림" : core;
  return {
    key: `rope|${spot}|${L}`,
    distinct: [`rope-norm|vol|${spot}`],
    tag,
    answer: ansK * Math.PI,
    named,
    core: [coreName, swapName],
    body: {
      content: `${boxText} 길이가 $${cmT(L)}$인 줄의 한 끝을 이 상자의 ${s.where}에 묶고 다른 끝에 작은 공을 매달았다. 줄이 팽팽하거나 느슨할 때 공이 상자 밖에서 움직일 수 있는 공간 전체의 부피는 몇 $\\mathrm{cm}^{3}$인지 구하시오. (단, ${ROPE_TAIL})`,
      answer: M(`${ansK}\\pi`),
      distractors: piWrongs(ansK, ks),
      solution: [
        `${fitLine(`$${cmT(L)}$`)} ${dims} ${fitOf(spot)}이다.`,
        s.why,
        wholeLine,
        `따라서 구하는 부피는 $${whole}\\pi\\times ${eighth(s.eighths)}=${ansK}\\pi\\,(\\mathrm{cm}^{3})$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { L, eighths: s.eighths, ans: ansK },
    },
  };
}
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
// fix-mid8a — 88 · 89 · 90 · 91 · 92 를 새 물음으로(같은 몫을 줄의 길이만 바꾼 것 넷을 걷음)
const ROPE_ROWS: readonly RopeRow[] = [
  { tag: "back", form: "back", spot: "bottomCorner", L: 6, box: [8, 7, 6] },
  {
    tag: "two",
    form: "diff",
    spot: "topCorner",
    spot2: "bottomCorner",
    L: 6,
    box: [9, 8, 6],
  },
  { tag: "vol", form: "vol", spot: "bottomCorner", L: 12, box: [15, 14, 12] },
  { tag: "vol", form: "vol", spot: "topCorner", L: 12, box: [14, 13, 12] },
  { tag: "back", form: "back", spot: "topEdge", L: 4, box: [10, 9, 5] },
  {
    tag: "two",
    form: "diff",
    spot: "topCorner",
    spot2: "bottomEdge",
    L: 6,
    box: [13, 12, 7],
  },
  {
    tag: "two",
    form: "ratio",
    spot: "topEdge",
    spot2: "bottomEdge",
    L: 6,
    box: [14, 12, 6],
  },
  { tag: "vol", form: "vol", spot: "topEdge", L: 3, box: [8, 6, 4] },
];
export const ROPE_CATALOG = fixedCatalog(ROPE_ROWS, ropeFrom);

// ───────────────────────────── M1-138 다면체 — 면과 꼭짓점의 개수 ─────────────────────────────

type Solid = {
  name: string;
  F: number;
  V: number;
  kind: "pyr" | "prism" | "frus" | "reg";
};
const pyr = (n: number, name: string): Solid => ({
  name: `${name}뿔`,
  F: n + 1,
  V: n + 1,
  kind: "pyr",
});
const prism = (n: number, name: string): Solid => ({
  name: `${name}기둥`,
  F: n + 2,
  V: 2 * n,
  kind: "prism",
});
const frus = (n: number, name: string): Solid => ({
  name: `${name}뿔대`,
  F: n + 2,
  V: 2 * n,
  kind: "frus",
});
const SOLIDS: Record<string, Solid> = {
  삼각뿔: pyr(3, "삼각"),
  사각뿔: pyr(4, "사각"),
  오각뿔: pyr(5, "오각"),
  육각뿔: pyr(6, "육각"),
  칠각뿔: pyr(7, "칠각"),
  삼각기둥: prism(3, "삼각"),
  사각기둥: prism(4, "사각"),
  오각기둥: prism(5, "오각"),
  육각기둥: prism(6, "육각"),
  삼각뿔대: frus(3, "삼각"),
  사각뿔대: frus(4, "사각"),
  오각뿔대: frus(5, "오각"),
  육각뿔대: frus(6, "육각"),
  정사면체: { name: "정사면체", F: 4, V: 4, kind: "reg" },
  정육면체: { name: "정육면체", F: 6, V: 8, kind: "reg" },
  정팔면체: { name: "정팔면체", F: 8, V: 6, kind: "reg" },
  정십이면체: { name: "정십이면체", F: 12, V: 20, kind: "reg" },
  정이십면체: { name: "정이십면체", F: 20, V: 12, kind: "reg" },
};
type FaceRow = { tag: "same" | "more"; list: readonly (keyof typeof SOLIDS)[] };
function faceFrom({ tag, list }: FaceRow): Built {
  const ss = list.map((k) => SOLIDS[k]!);
  const ok = (s: Solid) => (tag === "same" ? s.F === s.V : s.V > s.F);
  const ans = ss.filter(ok).length;
  const count = (f: (s: Solid) => boolean) => ss.filter(f).length;
  const named: Named[] =
    tag === "same"
      ? [
          {
            name: "각뿔대를 각뿔처럼",
            v: ans + count((s) => s.kind === "frus"),
          },
          {
            name: "정사면체를 빠뜨림",
            v: ans - count((s) => s.name === "정사면체"),
          },
          {
            name: "면과 꼭짓점이 바뀐 짝도 같다고",
            v:
              ans +
              count(
                (s) =>
                  s.name === "정팔면체" ||
                  s.name === "정이십면체" ||
                  s.name === "정육면체" ||
                  s.name === "정십이면체",
              ),
          },
          {
            name: "각기둥도 같다고",
            v: ans + count((s) => s.kind === "prism"),
          },
          { name: "같지 않은 것을 셈", v: ss.length - ans },
        ]
      : [
          {
            name: "정팔면체 · 정이십면체를 거꾸로",
            v: count((s) => s.F > s.V),
          },
          { name: "각뿔도 셈", v: ans + count((s) => s.kind === "pyr") },
          { name: "각뿔대를 빠뜨림", v: ans - count((s) => s.kind === "frus") },
          {
            name: "정다면체를 빼놓음",
            v: ans - count((s) => s.kind === "reg" && ok(s)),
          },
          { name: "많지 않은 것을 셈", v: ss.length - ans },
          {
            name: "정십이면체와 정이십면체를 바꿈",
            v:
              ans -
              count((s) => s.name === "정십이면체") +
              count((s) => s.name === "정이십면체"),
          },
        ];
  const ask =
    tag === "same"
      ? "면의 개수와 꼭짓점의 개수가 같은 것"
      : "꼭짓점의 개수가 면의 개수보다 많은 것";
  return {
    key: `face|${tag}|${[...list].sort().join(",")}`,
    tag,
    answer: ans,
    named,
    core:
      tag === "same"
        ? ["각뿔대를 각뿔처럼"]
        : ["각뿔대를 빠뜨림", "정십이면체와 정이십면체를 바꿈"],
    body: {
      content: `다음 입체도형 가운데 ${ask}의 개수를 구하시오.\n${ss.map((s) => s.name).join(", ")}`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        "$n$각뿔의 면은 $n+1$개, 꼭짓점은 $n+1$개이고, $n$각기둥과 $n$각뿔대의 면은 $n+2$개, 꼭짓점은 $2n$개이다.",
        ...ss.map(
          (s) =>
            `${s.name}: 면 $${s.F}$개, 꼭짓점 $${s.V}$개${ok(s) ? " (해당)" : ""}`,
        ),
        `따라서 ${ask}은 $${ans}$개이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { ans, total: ss.length },
    },
  };
}
const FACE_ROWS: readonly FaceRow[] = [
  {
    tag: "same",
    list: ["사각뿔", "삼각기둥", "오각뿔대", "정사면체", "정팔면체", "육각뿔"],
  },
  {
    tag: "same",
    list: [
      "삼각뿔대",
      "오각뿔",
      "정육면체",
      "사각기둥",
      "칠각뿔",
      "정이십면체",
    ],
  },
  {
    tag: "same",
    list: [
      "정사면체",
      "육각기둥",
      "사각뿔대",
      "삼각뿔",
      "정십이면체",
      "오각기둥",
    ],
  },
  {
    tag: "same",
    list: ["육각뿔대", "사각뿔", "정팔면체", "오각뿔", "삼각기둥", "정사면체"],
  },
  {
    tag: "same",
    list: [
      "칠각뿔",
      "사각뿔대",
      "육각기둥",
      "정육면체",
      "삼각뿔대",
      "정사면체",
    ],
  },
  {
    tag: "same",
    list: [
      "삼각뿔",
      "오각기둥",
      "정이십면체",
      "육각뿔",
      "사각뿔대",
      "정십이면체",
    ],
  },
  {
    tag: "more",
    list: [
      "사각뿔",
      "삼각기둥",
      "오각뿔대",
      "정팔면체",
      "정십이면체",
      "육각뿔",
    ],
  },
  {
    tag: "more",
    list: [
      "삼각뿔대",
      "정육면체",
      "오각뿔",
      "정이십면체",
      "사각기둥",
      "정사면체",
    ],
  },
  {
    tag: "more",
    list: [
      "육각기둥",
      "칠각뿔",
      "사각뿔대",
      "정팔면체",
      "삼각뿔",
      "정십이면체",
    ],
  },
  {
    tag: "more",
    list: [
      "정이십면체",
      "오각기둥",
      "육각뿔대",
      "사각뿔",
      "정육면체",
      "삼각뿔대",
    ],
  },
  {
    tag: "more",
    list: [
      "오각뿔",
      "정이십면체",
      "삼각기둥",
      "정팔면체",
      "사각뿔대",
      "육각뿔",
    ],
  },
  {
    tag: "more",
    list: [
      "정십이면체",
      "육각뿔",
      "오각뿔대",
      "정육면체",
      "삼각기둥",
      "칠각뿔",
    ],
  },
];
export const FACE_CATALOG = fixedCatalog(FACE_ROWS, faceFrom);

// ───────────────────────────── M1-140 회전체 — 삼각형 단면 ─────────────────────────────

const CUT: Record<string, { can: boolean; why: string; turn: boolean }> = {
  정육면체: {
    can: true,
    turn: false,
    why: "한 꼭짓점에 모인 세 모서리 위의 점을 하나씩 지나는 평면으로 자르면 삼각형이다.",
  },
  삼각기둥: {
    can: true,
    turn: false,
    why: "밑면에 평행한 평면으로 자르면 삼각형이다.",
  },
  사각뿔: {
    can: true,
    turn: false,
    why: "꼭짓점과 밑면의 한 대각선을 지나는 평면으로 자르면 삼각형이다.",
  },
  오각기둥: {
    can: true,
    turn: false,
    why: "한 꼭짓점에 모인 세 모서리 위의 점을 하나씩 지나는 평면으로 자르면 삼각형이다.",
  },
  정사면체: {
    can: true,
    turn: false,
    why: "한 면에 평행한 평면으로 자르면 삼각형이다.",
  },
  원뿔: {
    can: true,
    turn: true,
    why: "꼭짓점과 회전축을 지나는 평면으로 자르면 이등변삼각형이다.",
  },
  원기둥: {
    can: false,
    turn: true,
    why: "밑면에 수직인 평면으로 자르면 직사각형이고, 그 밖의 평면으로 자르면 원이거나 곡선이 있는 모양이라 삼각형이 나오지 않는다.",
  },
  구: { can: false, turn: true, why: "어느 평면으로 잘라도 원이다." },
  반구: {
    can: false,
    turn: true,
    why: "평면으로 자르면 원, 반원이거나 곡선이 있는 모양이라 삼각형이 나오지 않는다.",
  },
  원뿔대: {
    can: false,
    turn: true,
    why: "두 모선을 지나는 평면으로 자르면 사다리꼴이고, 그 밖의 평면으로 자르면 원이거나 곡선이 있는 모양이라 삼각형이 나오지 않는다.",
  },
};
type CutRow = { tag: "cannot" | "can"; list: readonly (keyof typeof CUT)[] };
function cutFrom({ tag, list }: CutRow): Built {
  const has = (k: string) => (list.includes(k) ? 1 : 0);
  const cannot = list.filter((k) => !CUT[k]!.can).length;
  const can = list.length - cannot;
  const ans = tag === "cannot" ? cannot : can;
  const sgn = tag === "cannot" ? 1 : -1;
  const named: Named[] = [
    { name: "원뿔대를 원뿔처럼", v: ans - sgn * has("원뿔대") },
    { name: "회전체는 모두 안 된다고", v: ans + sgn * has("원뿔") },
    {
      name: "각기둥은 직사각형만 나온다고",
      v: ans + sgn * (has("삼각기둥") + has("오각기둥") + has("정육면체")),
    },
    { name: "반구를 반원에서 삼각형이 나온다고", v: ans - sgn * has("반구") },
    { name: "되는 것과 안 되는 것을 바꿈", v: list.length - ans },
    {
      name: "한 꼭짓점 둘레를 비스듬히 자르는 것을 못 봄",
      v: ans + sgn * (has("오각기둥") + has("정육면체")),
    },
  ];
  const coreName = has("원뿔대")
    ? "원뿔대를 원뿔처럼"
    : "회전체는 모두 안 된다고";
  return {
    key: `cut|${tag}|${[...list].sort().join(",")}`,
    tag,
    answer: ans,
    named,
    // fix-mid8a — 정육면체 · 오각기둥이 없으면 «비스듬히 자른다»는 판단 없이 맞는다
    core: [coreName, "한 꼭짓점 둘레를 비스듬히 자르는 것을 못 봄"],
    body: {
      content: `다음 입체도형 가운데 한 평면으로 잘랐을 때 단면이 삼각형이 ${tag === "cannot" ? "될 수 없는" : "될 수 있는"} 것의 개수를 구하시오.\n${list.join(", ")}`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        ...list.map((k) => `${k}: ${CUT[k]!.why}`),
        `따라서 단면이 삼각형이 ${tag === "cannot" ? "될 수 없는" : "될 수 있는"} 것은 $${ans}$개이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { ans, total: list.length },
    },
  };
}
const CUT_ROWS: readonly CutRow[] = [
  {
    tag: "cannot",
    list: ["정육면체", "원뿔", "원기둥", "반구", "원뿔대", "삼각기둥"],
  },
  {
    tag: "cannot",
    list: ["구", "사각뿔", "원뿔대", "오각기둥", "원뿔", "정사면체"],
  },
  {
    tag: "cannot",
    list: ["원기둥", "정사면체", "반구", "오각기둥", "구", "원뿔"],
  },
  {
    tag: "cannot",
    list: ["원뿔대", "정육면체", "구", "원기둥", "사각뿔", "반구"],
  },
  {
    tag: "cannot",
    list: ["반구", "오각기둥", "원뿔", "사각뿔", "원뿔대", "정육면체"],
  },
  {
    tag: "cannot",
    list: ["오각기둥", "원뿔대", "원기둥", "정사면체", "원뿔", "구"],
  },
  { tag: "can", list: ["원뿔", "원뿔대", "정육면체", "구", "반구", "사각뿔"] },
  {
    tag: "can",
    list: ["삼각기둥", "원기둥", "원뿔", "오각기둥", "원뿔대", "정사면체"],
  },
  {
    tag: "can",
    list: ["반구", "정사면체", "원뿔대", "구", "원뿔", "정육면체"],
  },
  {
    tag: "can",
    list: ["사각뿔", "원기둥", "반구", "원뿔", "정육면체", "오각기둥"],
  },
  {
    tag: "can",
    list: ["원뿔대", "구", "정육면체", "원기둥", "사각뿔", "원뿔"],
  },
  {
    tag: "can",
    list: ["오각기둥", "반구", "원뿔대", "삼각기둥", "원기둥", "정사면체"],
  },
];
export const CUT_CATALOG = fixedCatalog(CUT_ROWS, cutFrom);

// ───────────────────────────── M1-142 시계 — 처음으로 둔각 · 예각이 되는 자연수 분 ─────────────────────────────

/**
 * obtuse — 처음으로 둔각이 되는 때 · deg — 처음으로 `th`° 보다 커지거나(`up`) 작아지는 때.
 * 🔴 fix-mid8a — 시침이 멈춰 있다고 보아도 맞는 수(직각이 꼭 정수 분에 오는 때)는 쓰지 않는다.
 */
type ClockRow = { tag: "obtuse" | "deg"; h: number; th?: number };
/** h 시 정각의 두 바늘이 이루는 작은 쪽 각 */
const start = (h: number) => {
  const a = (30 * h) % 360;
  return a > 180 ? 360 - a : a;
};
/**
 * 시침이 분침보다 앞서 있으면(h ≤ 6) 분침이 따라잡으며 각이 줄고, 앞선 쪽이 분침이면(h ≥ 10 · 12) 각이 는다.
 * 분침이 따라잡은 뒤에는 각이 다시 는다 — 0 ~ 3시는 «따라잡은 뒤»의 각으로 푼다.
 */
function clockFrom({ tag, h, th = 90 }: ClockRow): Built {
  const a0 = start(h);
  // 각 = base + dir · (11/2) t
  const grow = h >= 10 || h <= 3;
  const base = h >= 10 ? a0 : h === 12 ? 0 : grow ? -a0 : a0;
  const dir = grow ? 1 : -1;
  const solveT = (speed: number, b: number) =>
    dir > 0 ? (th - b) / speed : (b - th) / speed;
  const after = (t: number) => Math.floor(t + 1e-9) + 1;
  const tStar = solveT(11 / 2, base);
  const ans = after(tStar);
  const named: Named[] = [
    {
      name: "기준 각이 되는 때를 내림",
      v: isInt(tStar) ? tStar : Math.floor(tStar),
    },
    { name: "시침이 움직이지 않음", v: after(solveT(6, base)) },
    { name: "두 바늘의 빠르기를 더함", v: after(solveT(13 / 2, base)) },
    { name: "처음 각을 빠뜨림", v: after(th / (11 / 2)) },
  ];
  const hourName = h === 12 ? "12" : String(h);
  const late = h === 10 || h === 11;
  const angleExpr = late
    ? `${a0}+\\dfrac{11}{2}t`
    : h === 12
      ? `\\dfrac{11}{2}t`
      : grow
        ? `\\dfrac{11}{2}t-${a0}`
        : `${a0}-\\dfrac{11}{2}t`;
  const why = late
    ? `$${hourName}$시 정각에 두 바늘이 이루는 각은 $${a0}^{\\circ}$이고, 분침이 시침에서 멀어지며 매분 $\\dfrac{11}{2}^{\\circ}$씩 커진다.`
    : h === 12
      ? "$12$시 정각에 두 바늘은 겹쳐 있고, 분침이 앞서 나가며 두 바늘이 이루는 각은 매분 $\\dfrac{11}{2}^{\\circ}$씩 커진다."
      : grow
        ? `$${hourName}$시 정각에 분침은 시침보다 $${a0}^{\\circ}$ 뒤에 있고, 분침이 시침을 따라잡은 뒤에는 두 바늘이 이루는 각이 매분 $\\dfrac{11}{2}^{\\circ}$씩 커진다.`
        : `$${hourName}$시 정각에 두 바늘이 이루는 각은 $${a0}^{\\circ}$이고, 분침이 시침을 따라가며 매분 $\\dfrac{11}{2}^{\\circ}$씩 작아진다.`;
  const eq = `${angleExpr}=${th}`;
  const tFrac = (() => {
    const num = dir > 0 ? 2 * (th - base) : 2 * (base - th);
    const g = gcd(num, 11);
    return isInt(tStar) ? `${tStar}` : `\\dfrac{${num / g}}{${11 / g}}`;
  })();
  const angleAt = (t: number) => base + dir * (11 / 2) * t;
  /** 묻는 때 — 발문의 말 */
  const when =
    tag === "obtuse"
      ? "둔각이 되는 때"
      : `$${th}^{\\circ}$보다 ${dir > 0 ? "커지는" : "작아지는"} 때`;
  const atTh = tag === "obtuse" ? "직각" : `꼭 $${th}^{\\circ}$`;
  const fl = Math.floor(tStar + 1e-9);
  return {
    key: `clock|${h}|${th}`,
    tag,
    answer: ans,
    named,
    // 시침이 멈춰 있다고 보아도 맞으면 유형의 핵심이 빠진다
    core: ["기준 각이 되는 때를 내림", "시침이 움직이지 않음"],
    body: {
      content: `$${hourName}$시 정각부터 $1$분마다 시계를 볼 때, 시침과 분침이 이루는 각이 처음으로 ${when}는 $${hourName}$시 $a$분이다. 자연수 $a$의 값을 구하시오. (단, 두 바늘이 이루는 각은 $180^{\\circ}$ 이하인 쪽으로 잰다.)`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        "분침은 $1$분에 $6^{\\circ}$, 시침은 $1$분에 $\\dfrac{1}{2}^{\\circ}$씩 움직이므로 두 바늘 사이의 각은 $1$분에 $6-\\dfrac{1}{2}=\\dfrac{11}{2}$(도)씩 달라진다.",
        why,
        // fix-mid8b — 정각의 각이 기준 각과 같으면(3시의 직각) «그 각인 때»가 두 곳이다
        !late && h !== 12 && grow && a0 === th
          ? `분침이 시침을 따라잡은 뒤 두 바늘이 이루는 각이 ${atTh}이 되는 때를 $${hourName}$시 $t$분이라 하면 $${eq}$, $t=${tFrac}$이다.`
          : `두 바늘이 이루는 각이 ${atTh}인 때를 $${hourName}$시 $t$분이라 하면 $${eq}$, $t=${tFrac}$이다.`,
        tag === "obtuse"
          ? `그 뒤로 각은 $90^{\\circ}$보다 커져 둔각이 되므로, $${hourName}$시 $${fl}$분에는 ${isInt(tStar) ? "꼭 직각" : `$${angleAt(fl)}^{\\circ}$`}이고 $${hourName}$시 $${ans}$분에는 $${angleAt(ans)}^{\\circ}$이다.`
          : `그 뒤로 각은 $${th}^{\\circ}$보다 ${dir > 0 ? "커지므로" : "작아지므로"}, $${hourName}$시 $${fl}$분에는 ${isInt(tStar) ? `꼭 $${th}^{\\circ}$` : `$${angleAt(fl)}^{\\circ}$`}이고 $${hourName}$시 $${ans}$분에는 $${angleAt(ans)}^{\\circ}$이다.`,
        `따라서 $a=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { h, a0, ans },
    },
  };
}
const CLOCK_ROWS: readonly ClockRow[] = [
  // fix-mid8a — 118 · 120 · 121 · 123 · 124 는 움직일 각이 모두 다르게
  { tag: "obtuse", h: 12 },
  { tag: "obtuse", h: 1 },
  { tag: "obtuse", h: 2 },
  { tag: "deg", h: 10, th: 105 },
  { tag: "deg", h: 11, th: 135 },
  { tag: "obtuse", h: 3 },
  { tag: "deg", h: 5, th: 75 },
  { tag: "deg", h: 6, th: 45 },
];
export const CLOCK_CATALOG = fixedCatalog(CLOCK_ROWS, clockFrom);

// ───────────────────────────── M1-146 두 직선의 위치 관계 — 평행한 묶음과 교점 ─────────────────────────────

type CrossRow =
  | { tag: "groups"; n: number; g: readonly number[] }
  | { tag: "diff"; n: number; g: readonly number[]; g2: readonly number[] };
const crossings = (n: number, g: readonly number[]) =>
  pair(n) - g.reduce((s, a) => s + pair(a), 0);
/** «4개는 서로 평행하고 나머지 3개는 …» · «3개끼리, 3개끼리 각각 서로 평행하다(묶음끼리는 평행하지 않다)» */
const arrange = (n: number, g: readonly number[], subj: "는" | "가" = "는") => {
  const rest = n - g.reduce((s, a) => s + a, 0);
  const parts: string[] = [];
  let before = 0;
  g.forEach((a, i) => {
    if (i === 0) parts.push(`$${a}$개${subj} 서로 평행하고`);
    else
      parts.push(
        `${i === 1 ? ", 다른" : ". 또 다른"} $${a}$개도 서로 평행하지만 앞의 $${before}$개와는 평행하지 않다`,
      );
    before += a;
  });
  if (g.length === 1)
    return rest > 0
      ? `${parts[0]} 나머지 $${rest}$개는 어느 직선과도 평행하지 않다`
      : `$${g[0]}$개${subj} 모두 서로 평행하다`;
  return rest > 0
    ? `${parts.join("")}. 나머지 $${rest}$개는 어느 직선과도 평행하지 않다`
    : parts.join("");
};
function crossFrom(row: CrossRow): Built {
  const { n } = row;
  const g = row.g;
  const I = crossings(n, g);
  if (row.tag === "groups") {
    const ans = I;
    const named: Named[] = [
      { name: "평행한 것을 빼지 않음", v: pair(n) },
      {
        name: "반으로 나누지 않음",
        v: n * (n - 1) - g.reduce((s, a) => s + a * (a - 1), 0),
      },
      { name: "한 묶음만 뺌", v: pair(n) - pair(g[0]!) },
      {
        name: "묶음마다 직선 수만큼 뺌",
        v: pair(n) - g.reduce((s, a) => s + a, 0),
      },
      {
        name: "평행한 묶음을 한 직선처럼",
        v: pair(n - g.reduce((s, a) => s + a, 0) + g.length),
      },
    ];
    return {
      key: `cross|groups|${n}|${g.join(",")}`,
      tag: row.tag,
      answer: ans,
      named,
      // fix-mid8a — 평행한 직선의 수만큼 빼도 맞으면(3개씩) 유형의 핵심이 빠진다
      core: ["평행한 것을 빼지 않음", "묶음마다 직선 수만큼 뺌"],
      body: {
        content: `한 평면 위에 서로 다른 직선 $${n}$개가 있다. 이 가운데 ${arrange(n, g)}. 어느 세 직선도 한 점에서 만나지 않을 때, 교점의 개수를 구하시오.`,
        answer: M(ans),
        distractors: wrongs4(ans, nonNeg(named)),
        solution: [
          `어느 두 직선도 평행하지 않고 어느 세 직선도 한 점에서 만나지 않으면 두 직선마다 교점이 하나씩이므로 교점은 $\\dfrac{${n}\\times ${n - 1}}{2}=${pair(n)}$(개)이다.`,
          ...g.map(
            (a) =>
              `서로 평행한 $${a}$개의 직선에서는 두 직선마다 교점이 생기지 않으므로 $\\dfrac{${a}\\times ${a - 1}}{2}=${pair(a)}$(개)가 빠진다.`,
          ),
          `따라서 교점의 개수는 $${pair(n)}-${g.map(pair).join("-")}=${ans}$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { n, ans },
      },
    };
  }
  const g2 = row.g2;
  const I2 = crossings(n, g2);
  const ans = Math.abs(I - I2);
  const sum = (xs: readonly number[]) => xs.reduce((s, a) => s + a, 0);
  const named: Named[] = [
    { name: "평행한 직선의 개수를 그대로 견줌", v: Math.abs(sum(g) - sum(g2)) },
    { name: "반으로 나누지 않음", v: 2 * ans },
    { name: "첫째 배치의 교점", v: I },
    { name: "둘째 배치의 교점", v: I2 },
    {
      name: "두 배치의 빠지는 수를 더함",
      v:
        g.reduce((s, a) => s + pair(a), 0) +
        g2.reduce((s, a) => s + pair(a), 0),
    },
  ];
  return {
    key: `cross|diff|${n}|${g.join(",")}|${g2.join(",")}`,
    tag: row.tag,
    answer: ans,
    named,
    core: ["평행한 직선의 개수를 그대로 견줌"],
    body: {
      content: `한 평면 위에 서로 다른 직선 $${n}$개를 두 가지로 그었다. 첫째 경우에는 ${arrange(n, g, "가")}. 둘째 경우에는 ${arrange(n, g2, "가")}. 두 경우 모두 어느 세 직선도 한 점에서 만나지 않을 때, 두 경우의 교점의 개수의 차를 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        `어느 두 직선도 평행하지 않으면 교점은 $\\dfrac{${n}\\times ${n - 1}}{2}=${pair(n)}$(개)이고, 서로 평행한 $a$개의 직선이 있으면 $\\dfrac{a(a-1)}{2}$개가 빠진다.`,
        `첫째의 교점은 $${pair(n)}-${g.map(pair).join("-")}=${I}$(개)이다.`,
        `둘째의 교점은 $${pair(n)}-${g2.map(pair).join("-")}=${I2}$(개)이다.`,
        `따라서 교점의 개수의 차는 $${Math.max(I, I2)}-${Math.min(I, I2)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { n, I, I2, ans },
    },
  };
}
const CROSS_ROWS: readonly CrossRow[] = [
  // fix-mid8a — 126 · 130 · 136 은 평행한 직선의 수만큼 빼면 틀리는 수로
  { tag: "groups", n: 8, g: [5] },
  { tag: "groups", n: 9, g: [4, 2] },
  { tag: "groups", n: 10, g: [4, 3] },
  { tag: "groups", n: 7, g: [4] },
  { tag: "groups", n: 10, g: [5, 2] },
  { tag: "groups", n: 9, g: [4, 3, 2] },
  { tag: "diff", n: 8, g: [4], g2: [2, 2] },
  { tag: "diff", n: 9, g: [5], g2: [3, 2] },
  { tag: "diff", n: 10, g: [4, 4], g2: [6] },
  { tag: "diff", n: 7, g: [3], g2: [5] },
  { tag: "diff", n: 10, g: [3, 3, 3], g2: [5, 4] },
  { tag: "diff", n: 8, g: [6], g2: [4, 4] },
];
export const CROSS_CATALOG = fixedCatalog(CROSS_ROWS, crossFrom);

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_MID_N: TypeEntry[] = [
  midGapEntry(
    "중1",
    "구의 겉넓이와 부피",
    "M1-127",
    "반지름과 값이 다른 두 공 모양 — 같은 돈으로 얻는 부피",
    BALL_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "기둥의 겉넓이와 부피",
    "M1-132",
    "구멍을 뚫어 늘어나는 겉넓이와 구멍의 개수",
    HOLE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "다각형",
    "M1-134",
    "한 점 둘레에 붙인 합동인 직각삼각형이 만드는 다각형",
    WHEEL_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "대푯값",
    "M1-135",
    "한 명이 바뀐 뒤의 평균으로 찾는 처음 자료의 중앙값",
    SWAP_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "구의 겉넓이와 부피",
    "M1-136",
    "상자에 묶인 줄 끝의 공이 움직이는 공간의 부피",
    ROPE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "다면체",
    "M1-138",
    "면의 개수와 꼭짓점의 개수를 견주는 다면체",
    FACE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "회전체",
    "M1-140",
    "한 평면으로 잘라 삼각형 단면이 나오는 입체도형",
    CUT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차방정식의 활용(비율, 시계, 규칙)",
    "M1-142",
    "시침과 분침이 처음으로 둔각 · 예각이 되는 자연수 분",
    CLOCK_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "두 직선의 위치 관계",
    "M1-146",
    "평행한 직선의 묶음과 교점의 개수",
    CROSS_CATALOG.pick,
  ),
];
