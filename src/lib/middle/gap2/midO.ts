/**
 * 중학 보강 4차 3차 — 중1-2 그림이 있는 여섯 (midO).
 *
 * | 번호 | 소단원 | 줄기 |
 * | M1-125 | 도수분포다각형 | 한 반의 위 · 아래 몇 % 가 드는 계급 → 다른 반에서 그 계급 이상 · 이하의 비율 |
 * | M1-130 | 원과 부채꼴 | 지름의 연장선 위 점에서 반지름과 같은 현 → 중심각 세 배 / 두 중심각을 일차식으로 준 비례식 |
 * | M1-133 | 다각형의 내각과 외각 | 별 모양 다각형과 바깥 다각형의 내각의 합 · 뾰족한 꼭짓점의 각 |
 * | M1-141 | 각 | 평각 위에서 일정하게 커지는 각 · 가운데 각을 낀 두 비 |
 * | M1-145 | 점, 선, 면 | 이웃한 두 선분의 중점 사이 거리 · 한 직선 위 네 점 |
 * | M1-147 | 줄기와 잎 그림 | 줄기와 잎이 뒤바뀐 그림을 되돌려 위에서 몇 % · 몇 번째 |
 *
 * 그림의 값은 발문이 말하고 그림은 자리와 차례만 맞춘다. 도수는 눈금 위 정수다.
 * 닮음 · 피타고라스 정리 · 연립방정식 · 부등식은 쓰지 않는다(3차 총괄 조건).
 */
import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, near, wrongs4 } from "./midKit";
import { midGapEntry } from "./shared";

const r2 = (v: number) => Math.round(v * 100) / 100;
const nonNeg = (xs: readonly Named[]) => xs.filter((x) => x.v >= 0);
/** 숫자를 읽은 끝 글자에 받침이 있나 — 영 일 이 삼 사 오 육 칠 팔 구 (십 · 백 · 천은 받침) */
const NUM_FINAL = [
  true,
  true,
  false,
  true,
  false,
  false,
  true,
  true,
  true,
  false,
];
const numJo = (n: number, withF: string, without: string) =>
  NUM_FINAL[Math.abs(Math.round(n)) % 10] ? withF : without;
/** 한글 낱말 끝 글자의 받침으로 조사를 고른다 */
const jo = (word: string, withF: string, without: string) => {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return `${word}${c >= 0 && c < 11172 && c % 28 !== 0 ? withF : without}`;
};
const deg = (v: number | string) => `${v}^{\\circ}`;
/** 문자 앞 계수 — 1 은 적지 않는다 */
const co = (n: number) => (n === 1 ? "" : n === -1 ? "-" : `${n}`);
const seg = (a: string) => `\\overline{${a}}`;

/**
 * fix-mid9a — 줄마다 붙이는 표지. `short` 는 단답형만(그림을 눈대중해 보기를 지우면 하나만 남는 문항),
 * `basic` 은 난도 «기본».
 */
type Flags = { short?: boolean; basic?: boolean };
function flagged<R>(from: (row: R) => Built) {
  return (row: R & Flags): Built => {
    const b = from(row);
    return {
      ...b,
      body: {
        ...b.body,
        ...(row.short ? { distractors: [] } : {}),
        ...(row.basic ? { difficulty: "기본" as const } : {}),
      },
    };
  };
}
/** 한자어 수 — 다각형의 이름(십각형 · 십이각형 …) */
const KOR_NUM = (n: number): string => {
  const one = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
  if (n < 10) return one[n]!;
  const t = Math.floor(n / 10);
  return `${t === 1 ? "" : one[t]}십${one[n % 10]}`;
};
const cm = (v: number | string) => `$${v}\\,\\mathrm{cm}$`;

// ───────────────────────── M1-145 점, 선, 면 ─────────────────────────

type SegRow =
  /**
   * ask MN — AC · AB 를 주고 MN(= AC 의 절반 — AB 는 쓰이지 않는다, 한 줄만 둔다)
   * ask AN · MC — AC · AB 를 주고 BC 를 거쳐 / ask BC — MN · AB 를 주고(AC 는 주지 않는다)
   */
  | { tag: "mn"; L: number; a: number; ask: "MN" | "AN" | "MC" | "BC" }
  | { tag: "ratio"; p: number; q: number; m: number }
  | { tag: "four"; k: number; L: number; ask: "AC" | "AB" | "BD" };

/** 한 직선 위의 점 — `at` 는 왼쪽 끝에서 잰 비율(0 ~ 1) */
export function lineFigure(
  at: Record<string, number>,
): Record<string, unknown> {
  const points: Record<string, [number, number]> = {};
  const labels: Record<string, unknown> = {};
  const segments: Record<string, unknown> = {};
  const names = Object.keys(at);
  for (const n of names) {
    const x = r2(24 + 192 * at[n]!);
    points[n] = [x, 60];
    // 점의 자리를 짧은 눈금으로 — 글자만 떠 있으면 어디가 점인지 안 보인다
    points[`${n}u`] = [x, 54];
    points[`${n}d`] = [x, 66];
    segments[`t${n}`] = [`${n}u`, `${n}d`];
    labels[n] = { text: n, position: "N" };
  }
  const first = names.reduce((a, b) => (at[a]! <= at[b]! ? a : b));
  const last = names.reduce((a, b) => (at[a]! >= at[b]! ? a : b));
  segments.line = [first, last];
  return { version: 2, points, segments, labels };
}

function segFrom(row: SegRow): Built {
  if (row.tag === "mn") {
    const { L, a, ask } = row;
    const BC = L - a;
    const MB = a / 2;
    const BN = BC / 2;
    const MN = L / 2;
    const vals = { MN, AN: a + BN, MC: MB + BC, BC, MB, BN, AC: L };
    const ans = vals[ask];
    const named: Named[] =
      ask === "MN"
        ? [
            { name: "AB 의 절반만", v: a / 2 },
            { name: "BC 의 절반만", v: BC / 2 },
            { name: "AC 를 그대로", v: L },
            { name: "MB 에 BC 전체를 더함", v: a / 2 + BC },
            { name: "두 선분의 차의 절반", v: Math.abs(2 * a - L) / 2 },
          ]
        : ask === "AN"
          ? [
              { name: "MB 를 구함", v: MB },
              { name: "BN 을 구함", v: BN },
              { name: "MN 을 구함", v: MN },
              { name: "MC 를 구함", v: vals.MC },
            ]
          : ask === "MC"
            ? [
                { name: "MB 를 구함", v: MB },
                { name: "BN 을 구함", v: BN },
                { name: "MN 을 구함", v: MN },
                { name: "AN 을 구함", v: vals.AN },
              ]
            : [
                { name: "BN 을 구함", v: BN },
                { name: "MB 를 구함", v: MB },
                { name: "MC 를 구함", v: vals.MC },
                { name: "MN 을 AC 의 절반으로 보고 AC 를 답함", v: 2 * MN },
              ];
    const core =
      ask === "MN"
        ? "AB 의 절반만"
        : ask === "AN"
          ? "MN 을 구함"
          : ask === "MC"
            ? "MN 을 구함"
            : "BN 을 구함";
    const head = `그림과 같이 세 점 $A$, $B$, $C$가 이 순서로 한 직선 위에 있고, 두 점 $M$, $N$은 각각 $${seg("AB")}$, $${seg("BC")}$의 중점이다.`;
    const given =
      ask === "BC"
        ? `$${seg("MN")}=${MN}\\,\\mathrm{cm}$, $${seg("AB")}=${a}\\,\\mathrm{cm}$일 때`
        : `$${seg("AC")}=${L}\\,\\mathrm{cm}$, $${seg("AB")}=${a}\\,\\mathrm{cm}$일 때`;
    const solution =
      ask === "MN"
        ? [
            `$${seg("MB")}=\\dfrac{1}{2}${seg("AB")}$, $${seg("BN")}=\\dfrac{1}{2}${seg("BC")}$이므로 $${seg("MN")}=${seg("MB")}+${seg("BN")}=\\dfrac{1}{2}(${seg("AB")}+${seg("BC")})=\\dfrac{1}{2}${seg("AC")}$이다.`,
            `따라서 $${seg("MN")}=\\dfrac{1}{2}\\times ${L}=${ans}\\,(\\mathrm{cm})$이다.`,
            `$${seg("AB")}$의 길이를 몰라도 $${seg("MN")}$은 $${seg("AC")}$의 절반으로 정해진다.`,
          ]
        : ask === "AN"
          ? [
              `$${seg("BC")}=${seg("AC")}-${seg("AB")}=${L}-${a}=${BC}\\,(\\mathrm{cm})$이다.`,
              `점 $N$은 $${seg("BC")}$의 중점이므로 $${seg("BN")}=\\dfrac{1}{2}\\times ${BC}=${BN}\\,(\\mathrm{cm})$이다.`,
              `따라서 $${seg("AN")}=${seg("AB")}+${seg("BN")}=${a}+${BN}=${ans}\\,(\\mathrm{cm})$이다.`,
            ]
          : ask === "MC"
            ? [
                `$${seg("BC")}=${seg("AC")}-${seg("AB")}=${L}-${a}=${BC}\\,(\\mathrm{cm})$이다.`,
                `점 $M$은 $${seg("AB")}$의 중점이므로 $${seg("MB")}=\\dfrac{1}{2}\\times ${a}=${MB}\\,(\\mathrm{cm})$이다.`,
                `따라서 $${seg("MC")}=${seg("MB")}+${seg("BC")}=${MB}+${BC}=${ans}\\,(\\mathrm{cm})$이다.`,
              ]
            : [
                `점 $M$은 $${seg("AB")}$의 중점이므로 $${seg("MB")}=\\dfrac{1}{2}\\times ${a}=${MB}\\,(\\mathrm{cm})$이다.`,
                `$${seg("BN")}=${seg("MN")}-${seg("MB")}=${MN}-${MB}=${BN}\\,(\\mathrm{cm})$이다.`,
                `점 $N$은 $${seg("BC")}$의 중점이므로 $${seg("BC")}=2\\times ${BN}=${ans}\\,(\\mathrm{cm})$이다.`,
              ];
    return {
      key: `seg|mn|${L}|${a}|${ask}`,
      // fix-mid9a 가-3 — «AC 의 절반» 은 AB 가 답에 안 쓰여, 그 꼴은 한 줄만
      distinct: ask === "MN" ? ["seg-mn-half"] : [],
      tag: "mn",
      answer: ans,
      named,
      core: [core],
      body: {
        content: `${head} ${given}, $${seg(ask)}$의 길이는 몇 $\\mathrm{cm}$인지 구하시오.`,
        answer: M(ans),
        distractors: wrongs4(ans, named),
        solution: solution.join("\n"),
        difficulty: ask === "MN" ? "기본" : "응용",
        facts: { L, a, ans },
        figureSpec: lineFigure({
          A: 0,
          M: a / L / 2,
          B: a / L,
          N: (a / L + 1) / 2,
          C: 1,
        }),
      },
    };
  }
  if (row.tag === "ratio") {
    const { p, q, m } = row;
    const AC = 2 * m;
    const ans = (AC * p) / (p + q);
    const named: Named[] = [
      { name: "MN 을 AC 로 봄", v: (m * p) / (p + q) },
      { name: "BC 를 구함", v: (AC * q) / (p + q) },
      { name: "AC 를 구함", v: AC },
      { name: "MN 을 그대로", v: m },
    ];
    return {
      key: `seg|ratio|${p}|${q}|${m}`,
      tag: "ratio",
      answer: ans,
      named,
      core: ["MN 을 AC 로 봄"],
      body: {
        content: `그림과 같이 세 점 $A$, $B$, $C$가 이 순서로 한 직선 위에 있고, 두 점 $M$, $N$은 각각 $${seg("AB")}$, $${seg("BC")}$의 중점이다. $${seg("AB")}:${seg("BC")}=${p}:${q}$이고 $${seg("MN")}=${m}\\,\\mathrm{cm}$일 때, $${seg("AB")}$의 길이는 몇 $\\mathrm{cm}$인지 구하시오.`,
        answer: M(ans),
        distractors: wrongs4(ans, named),
        solution: [
          `$${seg("MN")}=${seg("MB")}+${seg("BN")}=\\dfrac{1}{2}${seg("AB")}+\\dfrac{1}{2}${seg("BC")}=\\dfrac{1}{2}${seg("AC")}$이므로 $${seg("AC")}=2\\times ${m}=${AC}\\,(\\mathrm{cm})$이다.`,
          `$${seg("AB")}:${seg("BC")}=${p}:${q}$이므로 $${seg("AB")}=${AC}\\times\\dfrac{${p}}{${p + q}}=${ans}\\,(\\mathrm{cm})$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { p, q, m, ans },
        figureSpec: lineFigure({
          A: 0,
          M: p / (p + q) / 2,
          B: p / (p + q),
          N: (p / (p + q) + 1) / 2,
          C: 1,
        }),
      },
    };
  }
  const { k, L, ask } = row;
  const x = L / (k + 2);
  const len = (u: number) => ({
    AB: k * u,
    AC: (k + 1) * u,
    BD: 2 * u,
    BC: u,
    AD: (k + 2) * u,
  });
  const ans = len(x)[ask];
  const others = (["AB", "AC", "BD", "BC"] as const).filter((s) => s !== ask);
  const named: Named[] = [
    { name: "C 가 BD 의 중점인 것을 빠뜨림", v: len(L / (k + 1))[ask] },
    ...others.map((s) => ({ name: `${s} 를 구함`, v: len(x)[s] })),
  ];
  const wordK = k === 2 ? "두" : k === 3 ? "세" : k === 4 ? "네" : `${k}`;
  return {
    key: `seg|four|${k}|${L}|${ask}`,
    tag: "four",
    answer: ans,
    named,
    core: ["C 가 BD 의 중점인 것을 빠뜨림"],
    body: {
      content: `그림과 같이 네 점 $A$, $B$, $C$, $D$가 이 순서로 한 직선 위에 있다. $${seg("AB")}$의 길이는 $${seg("BC")}$의 길이의 ${wordK} 배이고, 점 $C$는 $${seg("BD")}$의 중점이다. $${seg("AD")}=${L}\\,\\mathrm{cm}$일 때, $${seg(ask)}$의 길이는 몇 $\\mathrm{cm}$인지 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$${seg("BC")}=x\\,\\mathrm{cm}$라 하면 $${seg("AB")}=${k}x\\,\\mathrm{cm}$이고, 점 $C$가 $${seg("BD")}$의 중점이므로 $${seg("CD")}=${seg("BC")}=x\\,\\mathrm{cm}$이다.`,
        `$${seg("AD")}=${seg("AB")}+${seg("BC")}+${seg("CD")}=${k}x+x+x=${k + 2}x$이므로 $${k + 2}x=${L}$, $x=${x}$이다.`,
        ask === "AC"
          ? `$${seg("AC")}=${seg("AB")}+${seg("BC")}=${k}x+x=${k + 1}x$이므로 $${seg("AC")}=${k + 1}\\times ${x}=${ans}\\,(\\mathrm{cm})$이다.`
          : ask === "BD"
            ? `$${seg("BD")}=${seg("BC")}+${seg("CD")}=x+x=2x$이므로 $${seg("BD")}=2\\times ${x}=${ans}\\,(\\mathrm{cm})$이다.`
            : `따라서 $${seg("AB")}=${k}\\times ${x}=${ans}\\,(\\mathrm{cm})$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { k, L, x, ans },
      figureSpec: lineFigure({
        A: 0,
        B: k / (k + 2),
        C: (k + 1) / (k + 2),
        D: 1,
      }),
    },
  };
}

// 검토 번호(MID9a): 46 · 54 · 56 · 49 · 52 · 48 · 50 · 53 · 45 · 51 · 47 · 55 차례
const SEG_ROWS: readonly (SegRow & Flags)[] = [
  { tag: "mn", L: 30, a: 18, ask: "MN", short: true },
  { tag: "mn", L: 24, a: 10, ask: "MC" },
  { tag: "mn", L: 40, a: 26, ask: "BC" },
  { tag: "mn", L: 36, a: 14, ask: "AN" },
  { tag: "ratio", p: 3, q: 2, m: 10 },
  { tag: "ratio", p: 4, q: 1, m: 10 },
  { tag: "ratio", p: 1, q: 3, m: 12, short: true },
  { tag: "ratio", p: 5, q: 3, m: 8 },
  { tag: "four", k: 2, L: 20, ask: "AC" },
  { tag: "four", k: 3, L: 30, ask: "AB" },
  { tag: "four", k: 4, L: 42, ask: "BD" },
  { tag: "four", k: 2, L: 32, ask: "AB" },
];
export const SEG_CATALOG = fixedCatalog(SEG_ROWS, flagged(segFrom));

// ───────────────────────── M1-141 각 ─────────────────────────

const RAY = ["A", "B", "C", "D", "E", "F"];

/** 직선 위 한 점 O 에서 나간 반직선 — 각의 크기를 차례로, 합 180 */
export function raysFigure(angles: readonly number[]): Record<string, unknown> {
  const O: [number, number] = [120, 110];
  const R = 84;
  const pts: Record<string, [number, number]> = { O };
  let dir = 180;
  const rays = RAY.slice(0, angles.length + 1);
  const at = (d: number): [number, number] => [
    r2(O[0] + R * Math.cos((d * Math.PI) / 180)),
    r2(O[1] - R * Math.sin((d * Math.PI) / 180)),
  ];
  pts[rays[0]!] = at(dir);
  angles.forEach((a, i) => {
    dir -= a;
    pts[rays[i + 1]!] = at(dir);
  });
  const segments: Record<string, unknown> = {
    base: [rays[0]!, rays[rays.length - 1]!],
  };
  for (let i = 1; i < rays.length - 1; i += 1)
    segments[`r${i}`] = ["O", rays[i]!];
  const labels: Record<string, string> = { O: "O" };
  for (const r of rays) labels[r] = r;
  return { version: 2, points: pts, segments, labels };
}

type AngRow =
  | { tag: "ap"; n: number; d: number; ask: "x" | "max" }
  | {
      tag: "ratio";
      p: number;
      q: number;
      r: number;
      s: number;
      ask: "AOC" | "BOD";
    };

const angName = (i: number) => `\\angle ${RAY[i]}O${RAY[i + 1]}`;

function angFrom(row: AngRow): Built {
  if (row.tag === "ap") {
    const { n, d, ask } = row;
    const T = (d * n * (n - 1)) / 2;
    const x = (180 - T) / n;
    const max = x + (n - 1) * d;
    const ans = ask === "x" ? x : max;
    const toAsk = (xx: number) => (ask === "x" ? xx : xx + (n - 1) * d);
    const named: Named[] = [
      { name: "늘어난 양을 한 번만 셈", v: toAsk((180 - d) / n) },
      { name: "합을 360 으로", v: toAsk((360 - T) / n) },
      {
        name: "각의 개수를 하나 적게",
        v: toAsk((180 - (d * (n - 1) * (n - 2)) / 2) / (n - 1)),
      },
      {
        name: "각의 개수를 하나 많게",
        v: toAsk((180 - (d * n * (n + 1)) / 2) / (n + 1)),
      },
      // fix-mid9a 나-2 — 모든 각을 x+d 로 둔 실수: 그 생각대로라면 묻는 각도 x+d 다
      {
        name: "늘어난 양을 각마다 d 로 셈",
        v: ask === "x" ? (180 - d * n) / n : (180 - d * n) / n + d,
      },
      ask === "x"
        ? { name: "가장 큰 각을 답함", v: max }
        : { name: "가장 작은 각을 답함", v: x },
    ];
    const list = Array.from({ length: n }, (_, i) => `$${angName(i)}$`).join(
      ", ",
    );
    const last = RAY[n]!;
    const angles = Array.from({ length: n }, (_, i) => x + i * d);
    return {
      key: `ang|ap|${n}|${d}|${ask}`,
      tag: "ap",
      answer: ans,
      named,
      core: ["늘어난 양을 한 번만 셈", "늘어난 양을 각마다 d 로 셈"],
      body: {
        content: `그림에서 세 점 $A$, $O$, $${last}$는 한 직선 위에 있고, ${list}의 크기는 이 차례로 $${deg(d)}$씩 커진다. ${ask === "x" ? `$${angName(0)}=${deg("x")}$일 때, $x$의 값을 구하시오.` : `$${angName(n - 1)}$의 크기는 몇 도인지 구하시오.`}`,
        answer: M(ans),
        distractors: wrongs4(ans, nonNeg(named)),
        solution: [
          `$${angName(0)}=${deg("x")}$라 하면 각의 크기는 차례로 ${angles.map((_, i) => `$${i === 0 ? deg("x") : `${deg("x")}+${deg(i * d)}`}$`).join(", ")}이다.`,
          `세 점 $A$, $O$, $${last}$가 한 직선 위에 있으므로 각의 크기의 합은 평각 $${deg(180)}$이다.`,
          ask === "x"
            ? `$${n}x+${T}=180$이므로 $${n}x=${180 - T}$이다.`
            : `$${n}x+${T}=180$이므로 $${n}x=${180 - T}$, $x=${x}$이다.`,
          ask === "x"
            ? `따라서 $x=${x}$이다.`
            : `따라서 $${angName(n - 1)}=${deg(x)}+${deg((n - 1) * d)}=${deg(max)}$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { n, d, x, ans },
        figureSpec: raysFigure(angles),
      },
    };
  }
  const { p, q, r, s, ask } = row;
  const t = 180 / (p * r + q * r + q * s);
  const [a, b, c] = [p * r * t, q * r * t, q * s * t];
  const ans = ask === "AOC" ? a + b : b + c;
  const t0 = 180 / (p + q + s);
  const [a0, b0, c0] = [p * t0, q * t0, s * t0];
  const named: Named[] = [
    { name: "두 비를 그대로 이어 붙임", v: ask === "AOC" ? a0 + b0 : b0 + c0 },
    { name: "다른 쪽 두 각의 합", v: ask === "AOC" ? b + c : a + b },
    { name: "가운데 각만", v: b },
    { name: "바깥 한 각만", v: ask === "AOC" ? a : c },
    { name: "남은 한 각", v: ask === "AOC" ? c : a },
  ];
  const L = p * r;
  const Mi = q * r;
  const R = q * s;
  return {
    key: `ang|ratio|${p}|${q}|${r}|${s}|${ask}`,
    tag: "ratio",
    answer: ans,
    named,
    core: ["두 비를 그대로 이어 붙임"],
    body: {
      content: `그림에서 세 점 $A$, $O$, $D$는 한 직선 위에 있다. $\\angle AOB:\\angle BOC=${p}:${q}$, $\\angle BOC:\\angle COD=${r}:${s}$일 때, $\\angle ${ask === "AOC" ? "AOC" : "BOD"}$의 크기는 몇 도인지 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `두 비에 함께 있는 $\\angle BOC$를 맞추면 $\\angle AOB:\\angle BOC=${p * r}:${q * r}$, $\\angle BOC:\\angle COD=${q * r}:${q * s}$이므로 $\\angle AOB:\\angle BOC:\\angle COD=${L}:${Mi}:${R}$이다.`,
        `$\\angle AOB=${co(L)}k^{\\circ}$, $\\angle BOC=${co(Mi)}k^{\\circ}$, $\\angle COD=${co(R)}k^{\\circ}$라 하면 세 각의 합은 평각 $${deg(180)}$이므로 $${co(L)}k+${co(Mi)}k+${co(R)}k=180$, $k=${t}$이다.`,
        `그러므로 $\\angle AOB=${deg(a)}$, $\\angle BOC=${deg(b)}$, $\\angle COD=${deg(c)}$이다.`,
        `따라서 $\\angle ${ask}=${deg(ask === "AOC" ? a : b)}+${deg(ask === "AOC" ? b : c)}=${deg(ans)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, q, r, s, a, b, c, ans },
      figureSpec: raysFigure([a, b, c]),
    },
  };
}

// 검토 번호(MID9a): 41 · 34 · 40 · 33 · 37 · 35 · 44 · 38 · 39 · 43 · 36 · 42 차례
const ANG_ROWS: readonly (AngRow & Flags)[] = [
  // 41 — x 를 물으면 «세 각을 모두 x+10» 으로도 x=50 이 나온다 → ∠COD 를 묻는다
  { tag: "ap", n: 3, d: 10, ask: "max", short: true },
  { tag: "ap", n: 4, d: 10, ask: "max" },
  { tag: "ap", n: 5, d: 6, ask: "x" },
  { tag: "ap", n: 3, d: 15, ask: "max", short: true },
  { tag: "ap", n: 4, d: 12, ask: "x" },
  { tag: "ap", n: 5, d: 8, ask: "max" },
  { tag: "ratio", p: 1, q: 2, r: 4, s: 3, ask: "AOC", short: true },
  { tag: "ratio", p: 2, q: 1, r: 2, s: 3, ask: "BOD", short: true },
  { tag: "ratio", p: 2, q: 1, r: 5, s: 3, ask: "AOC", short: true },
  // 43 — 앞의 비가 1:1 이면 거꾸로 보아도 같다 → 3:2, 4:5
  { tag: "ratio", p: 3, q: 2, r: 4, s: 5, ask: "BOD", short: true },
  { tag: "ratio", p: 2, q: 1, r: 4, s: 3, ask: "AOC", short: true },
  { tag: "ratio", p: 1, q: 2, r: 1, s: 3, ask: "BOD" },
];
export const ANG_CATALOG = fixedCatalog(ANG_ROWS, flagged(angFrom));

// ───────────────────────── M1-147 줄기와 잎 그림 ─────────────────────────

type StemTopic = {
  what: string;
  unit: string;
  lo: number;
  hi: number;
  high: string;
  low: string;
};
const STEM_TOPICS: Record<string, StemTopic> = {
  수학: {
    what: "수학 점수",
    unit: "점",
    lo: 41,
    hi: 99,
    high: "높은",
    low: "낮은",
  },
  줄넘기: {
    what: "줄넘기 기록",
    unit: "회",
    lo: 23,
    hi: 98,
    high: "많은",
    low: "적은",
  },
  독서: {
    what: "하루 독서 시간",
    unit: "분",
    lo: 12,
    hi: 87,
    high: "긴",
    low: "짧은",
  },
};

type StemRow = {
  tag: "top" | "kth";
  topic: keyof typeof STEM_TOPICS;
  seed: number;
  /** top: 위에서 몇 % · kth: 위에서 몇 번째 */
  v: number;
};

const N_STEM = 20;

/** 씨앗에서 결정적으로 자료 20개 — 조건을 못 채우면 다음 씨앗으로 */
export function stemData(topic: StemTopic, seed: number): number[] {
  let s = seed >>> 0;
  const next = () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return s / 4294967296;
  };
  return Array.from(
    { length: N_STEM },
    () => topic.lo + Math.floor(next() * (topic.hi - topic.lo + 1)),
  );
}

const swapDigits = (v: number) => (v % 10) * 10 + Math.floor(v / 10);
const desc = (xs: readonly number[]) => [...xs].sort((a, b) => b - a);

function stemStat(
  tag: StemRow["tag"],
  vals: readonly number[],
  k: number,
): number {
  const d = desc(vals);
  return tag === "top" ? d[0]! - d[k - 1]! : d[k - 1]!;
}

function stemFrom(row: StemRow): Built {
  const topic = STEM_TOPICS[row.topic]!;
  // 쓸 수 있는 씨앗을 결정적으로 찾는다 — 경계에 같은 값이 없고, 뒤바뀐 그림으로 읽은 값이 정답과 다르다
  let seed = row.seed;
  let vals: number[] = [];
  const k = row.tag === "top" ? (N_STEM * row.v) / 100 : row.v;
  for (;;) {
    vals = stemData(topic, seed);
    const d = desc(vals);
    const okBoundary = d[k - 1] !== d[k] && (k < 2 || d[k - 2] !== d[k - 1]);
    const ones = new Set(vals.map((v) => v % 10)).size;
    const wrong = stemStat(row.tag, vals.map(swapDigits), k);
    if (okBoundary && ones <= 8 && wrong !== stemStat(row.tag, vals, k)) break;
    seed += 1;
  }
  const ans = stemStat(row.tag, vals, k);
  const d = desc(vals);
  const named: Named[] = [
    {
      name: "뒤바뀐 그림을 그대로 읽음",
      v: stemStat(row.tag, vals.map(swapDigits), k),
    },
    { name: "하나 더 셈", v: stemStat(row.tag, vals, k + 1) },
    { name: "하나 덜 셈", v: stemStat(row.tag, vals, k - 1) },
    row.tag === "top"
      ? { name: "전체의 최댓값과 최솟값의 차", v: d[0]! - d[N_STEM - 1]! }
      : { name: "낮은 쪽에서 센", v: d[N_STEM - k]! },
  ];
  // fix-mid9a — 되돌리지 않은 그림에서 고른 뒤 답만 뒤집은 값 · 명수를 그대로 답한 값
  const picked = desc(vals.map(swapDigits)).slice(0, k).map(swapDigits);
  const late: Named = {
    name: "고른 뒤에 답만 뒤집음",
    v:
      row.tag === "top"
        ? Math.max(...picked) - Math.min(...picked)
        : picked[k - 1]!,
  };
  const heads: Named = { name: "명수를 그대로 답함", v: k };
  for (const g of [late, heads])
    if (g.v === ans)
      throw new Error(`stem: «${g.name}» 으로도 맞는다 ${row.topic} ${row.v}`);
  named.push(late, heads);
  // 잘못 그린 그림 — 줄기는 일의 자리, 잎은 십의 자리
  const stems = [...new Set(vals.map((v) => v % 10))].sort((a, b) => a - b);
  const rows = stems.map((st) => [
    String(st),
    vals
      .filter((v) => v % 10 === st)
      .map((v) => Math.floor(v / 10))
      .sort((a, b) => a - b)
      // fix-mid9a 나-4 — 잎 사이를 숫자 하나 폭만큼 띄운다(«2 7» 이 27 로 읽히지 않게).
      // 수식 안의 간격 «~~» 로 — 글 빈칸(U+2007)은 글로 조판돼 잎 하나인 줄과 글꼴 · 높이가 갈렸다.
      // «\ » 는 «,» 로 바뀌고, «\enspace» · «\quad» 는 엔진이 글자 수로 폭을 재어 지면 폭을 넘었다
      .join("~"),
  ]);
  // 예로 드는 자료 — 정답이나 실수의 값과 같은 수는 피한다(예가 답을 알려 주지 않게)
  const ex = vals.find((v) => v !== ans && !named.some((x) => x.v === v))!;
  const exStem = ex % 10;
  const exLeaf = Math.floor(ex / 10);
  const askLine =
    row.tag === "top"
      ? `${jo(topic.what, "이", "가")} ${topic.high} 쪽에서 $${row.v}\\%$ 안에 드는 학생들의 ${topic.what} 가운데 가장 ${topic.high} 값과 가장 ${topic.low} 값의 차는 몇 ${topic.unit}인지 구하시오.`
      : `${jo(topic.what, "이", "가")} ${topic.high} 쪽에서 $${row.v}$번째인 학생의 ${jo(topic.what, "은", "는")} 몇 ${topic.unit}인지 구하시오.`;
  const sorted = desc(vals);
  return {
    key: `stem|${row.tag}|${row.topic}|${row.v}|${seed}`,
    tag: row.tag,
    answer: ans,
    named,
    core: ["뒤바뀐 그림을 그대로 읽음"],
    body: {
      content: `다음은 어느 반 학생 $${N_STEM}$명의 ${jo(topic.what, "을", "를")} 줄기와 잎 그림으로 나타내려다, 줄기에 일의 자리 숫자를, 잎에 십의 자리 숫자를 잘못 적은 것이다. (이 그림에서 줄기 $${exStem}$, 잎 $${exLeaf}$${numJo(exLeaf, "은", "는")} $${ex}$${topic.unit})\n이 그림을 바르게 읽어 ${askLine}`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        `이 그림에서 줄기가 일의 자리, 잎이 십의 자리이므로 줄기 $a$, 잎 $b$는 $10b+a$를 나타낸다.`,
        `자료를 큰 것부터 늘어놓으면 ${sorted.map((v) => `$${v}$`).join(", ")}이다.`,
        row.tag === "top"
          ? `$${N_STEM}\\times\\dfrac{${row.v}}{100}=${k}$이므로 위에서 $${k}$명의 ${jo(topic.what, "은", "는")} ${sorted
              .slice(0, k)
              .map((v) => `$${v}$`)
              .join(
                ", ",
              )}이고, 그 차는 $${sorted[0]}-${sorted[k - 1]}=${ans}$이다.`
          : `위에서 $${k}$번째 값은 $${ans}$이다.`,
        row.tag === "top"
          ? `따라서 구하는 차는 $${ans}$${topic.unit}이다.`
          : `따라서 구하는 ${jo(topic.what, "은", "는")} $${ans}$${topic.unit}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { k, ans, seed },
      figureSpec: {
        version: "elem-1",
        kind: "table",
        headers: ["줄기", "잎"],
        rows,
        align: ["center", "left"],
        // fix-mid9a — 머리 칸을 칠하지 않아야 줄기와 잎 사이 세로줄이 끝까지 보인다(공용 기본은 그대로)
        headerFill: false,
      },
    },
  };
}

const STEM_ROWS: readonly (StemRow & Flags)[] = [
  { tag: "top", topic: "수학", seed: 11, v: 25 },
  { tag: "top", topic: "줄넘기", seed: 23, v: 20 },
  { tag: "top", topic: "독서", seed: 37, v: 30, short: true },
  { tag: "top", topic: "수학", seed: 41, v: 20 },
  { tag: "top", topic: "줄넘기", seed: 53, v: 35 },
  // 59 — 25% 는 «되돌리지 않고 고른 뒤 답만 뒤집음» 으로도 5 가 나와 30% 로(답 8). 전처럼 단답형만
  { tag: "top", topic: "독서", seed: 67, v: 30, short: true },
  { tag: "kth", topic: "수학", seed: 71, v: 4 },
  { tag: "kth", topic: "줄넘기", seed: 83, v: 5 },
  { tag: "kth", topic: "독서", seed: 97, v: 4 },
  { tag: "kth", topic: "수학", seed: 101, v: 6 },
  { tag: "kth", topic: "줄넘기", seed: 113, v: 4 },
  { tag: "kth", topic: "독서", seed: 127, v: 7 },
];
export const STEM_CATALOG = fixedCatalog(STEM_ROWS, flagged(stemFrom));

// ───────────────────────── M1-133 다각형의 내각과 외각 ─────────────────────────

/** 정 n 개의 뾰족한 꼭짓점을 가진 별 — 뾰족한 꼭짓점의 각이 tip 이 되도록 안쪽 반지름을 맞춘다 */
export function starPoints(
  n: number,
  tip: number,
): { outer: [number, number][]; inner: [number, number][] } {
  const R = 86;
  const pol = (r: number, d: number): [number, number] => [
    r * Math.cos((d * Math.PI) / 180),
    r * Math.sin((d * Math.PI) / 180),
  ];
  const tipAt = (rho: number) => {
    const T = pol(R, 90);
    const a = pol(rho, 90 + 180 / n);
    const b = pol(rho, 90 - 180 / n);
    const u = [a[0] - T[0], a[1] - T[1]];
    const v = [b[0] - T[0], b[1] - T[1]];
    const cos =
      (u[0]! * v[0]! + u[1]! * v[1]!) /
      (Math.hypot(u[0]!, u[1]!) * Math.hypot(v[0]!, v[1]!));
    return (Math.acos(cos) * 180) / Math.PI;
  };
  let lo = 0.01;
  let hi = R * Math.cos(Math.PI / n) - 0.01;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (tipAt(mid) < tip) lo = mid;
    else hi = mid;
  }
  const rho = (lo + hi) / 2;
  const outer = Array.from({ length: n }, (_, i) => pol(R, 90 + (360 * i) / n));
  const inner = Array.from({ length: n }, (_, i) =>
    pol(rho, 90 + 180 / n + (360 * i) / n),
  );
  return { outer, inner };
}

export function starPolyFigure(
  n: number,
  tip: number,
  hull: boolean,
): Record<string, unknown> {
  const { outer, inner } = starPoints(n, tip);
  const points: Record<string, [number, number]> = {};
  const at = ([x, y]: [number, number]): [number, number] => [
    r2(120 + x),
    r2(110 - y),
  ];
  outer.forEach((p, i) => (points[`T${i}`] = at(p)));
  inner.forEach((p, i) => (points[`I${i}`] = at(p)));
  const segments: Record<string, unknown> = {};
  for (let i = 0; i < n; i += 1) {
    segments[`a${i}`] = [`T${i}`, `I${i}`];
    segments[`b${i}`] = [`I${i}`, `T${(i + 1) % n}`];
    if (hull)
      segments[`h${i}`] = {
        points: [`T${i}`, `T${(i + 1) % n}`],
        dashed: "6 4",
      };
  }
  return { version: 2, points, segments };
}

type PolyRow =
  { tag: "diff"; n: number } | { tag: "tip"; n: number; r: number };

function polyFrom(row: PolyRow): Built {
  const { n } = row;
  const star = 180 * (2 * n - 2);
  const hullSum = 180 * (n - 2);
  // fix-mid9a 나-5 — 왜 2n각형으로 셀 수 있는지를 첫 줄 앞에, 이 문항의 수로
  const why = `안쪽으로 들어간 꼭짓점 $${n}$개를 차례로 이으면 별 모양의 다각형은 가운데의 ${KOR_NUM(n)}각형 $1$개와 삼각형 $${n}$개로 나누어진다. 그러므로 내각의 크기의 합은 $${deg(hullSum)}+${deg(180)}\\times ${n}=${deg(star)}$이고, 이는 $${deg(180)}\\times(${2 * n}-2)$와 같다.`;
  const clue = `(단, 안쪽으로 들어간 꼭짓점의 내각은 다각형의 안쪽에서 잰, $${deg(180)}$보다 큰 각이다.)`;
  const big = `${KOR_NUM(2 * n)}각형`;
  if (row.tag === "diff") {
    const ans = star - hullSum;
    const named: Named[] = [
      { name: "별의 내각의 합을 180×2n 으로", v: 360 * n - hullSum },
      { name: "n각형의 내각의 합을 180×n 으로", v: star - 180 * n },
      { name: "차 대신 별의 내각의 합", v: star },
      { name: "별을 n각형으로 봄", v: 0 },
    ];
    return {
      key: `poly|diff|${n}`,
      tag: "diff",
      answer: ans,
      named,
      core: ["별의 내각의 합을 180×2n 으로"],
      body: {
        content: `그림은 뾰족한 꼭짓점이 $${n}$개이고 안쪽으로 들어간 꼭짓점이 $${n}$개인 별 모양의 다각형과, 뾰족한 꼭짓점 $${n}$개를 차례로 이어 만든 ${KOR_NUM(n)}각형(점선)이다. 별 모양의 다각형의 내각의 크기의 합과 ${KOR_NUM(n)}각형의 내각의 크기의 합의 차는 몇 도인지 구하시오. ${clue}`,
        answer: M(ans),
        distractors: wrongs4(ans, nonNeg(named)),
        solution: [
          why,
          `별 모양의 다각형은 꼭짓점이 $${n}+${n}=${2 * n}$개이므로 ${big}이고, 내각의 크기의 합은 $${deg(180)}\\times(${2 * n}-2)=${deg(star)}$이다.`,
          `${KOR_NUM(n)}각형의 내각의 크기의 합은 $${deg(180)}\\times(${n}-2)=${deg(hullSum)}$이다.`,
          `따라서 그 차는 $${deg(star)}-${deg(hullSum)}=${deg(ans)}$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { n, ans },
        figureSpec: starPolyFigure(n, n === 5 ? 36 : 40, true),
      },
    };
  }
  const { r } = row;
  const ans = (star - n * r) / n;
  const named: Named[] = [
    {
      name: "안쪽 꼭짓점의 각을 360 에서 뺀 쪽으로",
      v: (star - n * (360 - r)) / n,
    },
    { name: "별의 내각의 합을 180×2n 으로", v: (360 * n - n * r) / n },
    { name: "꼭짓점 2n 개로 나눔", v: (star - n * r) / (2 * n) },
    { name: "바깥 n각형의 한 내각", v: hullSum / n },
  ];
  return {
    key: `poly|tip|${n}|${r}`,
    tag: "tip",
    answer: ans,
    named,
    core: ["안쪽 꼭짓점의 각을 360 에서 뺀 쪽으로"],
    body: {
      content: `그림은 뾰족한 꼭짓점이 $${n}$개이고 안쪽으로 들어간 꼭짓점이 $${n}$개인 별 모양의 다각형이다. 안쪽으로 들어간 꼭짓점의 내각의 크기는 모두 $${deg(r)}$이고, 뾰족한 꼭짓점의 각의 크기는 모두 같다. 뾰족한 꼭짓점 한 개의 각의 크기는 몇 도인지 구하시오. ${clue}`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        why,
        `별 모양의 다각형은 꼭짓점이 $${2 * n}$개인 ${big}이므로 내각의 크기의 합은 $${deg(180)}\\times(${2 * n}-2)=${deg(star)}$이다.`,
        `안쪽으로 들어간 꼭짓점 $${n}$개의 내각의 합은 $${deg(r)}\\times ${n}=${deg(n * r)}$이므로, 뾰족한 꼭짓점 $${n}$개의 각의 합은 $${deg(star)}-${deg(n * r)}=${deg(star - n * r)}$이다.`,
        `따라서 뾰족한 꼭짓점 한 개의 각의 크기는 $${deg(star - n * r)}\\div ${n}=${deg(ans)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { n, r, ans },
      figureSpec: starPolyFigure(n, ans, false),
    },
  };
}

// 검토 번호(MID9a): 21 · 32 · 28 · 27 · 29 · 26 · 23 · 24 · 31 · 25 · 22 · 30 차례
const POLY_ROWS: readonly (PolyRow & Flags)[] = [
  { tag: "diff", n: 5 },
  { tag: "diff", n: 6 },
  { tag: "diff", n: 7 },
  { tag: "diff", n: 8 },
  { tag: "diff", n: 9 },
  { tag: "diff", n: 10 },
  { tag: "tip", n: 5, r: 252 },
  { tag: "tip", n: 6, r: 240 },
  { tag: "tip", n: 8, r: 270 },
  { tag: "tip", n: 5, r: 228, short: true },
  { tag: "tip", n: 6, r: 250, short: true },
  { tag: "tip", n: 8, r: 255, short: true },
];
export const POLY_CATALOG = fixedCatalog(POLY_ROWS, flagged(polyFrom));

// ───────────────────────── M1-130 원과 부채꼴 ─────────────────────────

/** 지름 AB 의 연장선 위 점 P(A 쪽) 에서 그은 직선이 원과 C(가까운 쪽) · D 에서 만나고 PC = OC */
export function extFigure(x: number): Record<string, unknown> {
  const R = 64;
  const O: [number, number] = [150, 100];
  const rad = (d: number) => (d * Math.PI) / 180;
  const P: [number, number] = [O[0] - 2 * R * Math.cos(rad(x)), O[1]];
  const C: [number, number] = [
    O[0] - R * Math.cos(rad(x)),
    O[1] - R * Math.sin(rad(x)),
  ];
  // D — 직선 PC 위 원과의 다른 교점: 중심각 BOD = 3x
  const D: [number, number] = [
    O[0] + R * Math.cos(rad(3 * x)),
    O[1] - R * Math.sin(rad(3 * x)),
  ];
  const at = (p: [number, number]): [number, number] => [r2(p[0]), r2(p[1])];
  return {
    version: 2,
    points: {
      O: at(O),
      A: at([O[0] - R, O[1]]),
      B: at([O[0] + R, O[1]]),
      P: at(P),
      C: at(C),
      D: at(D),
    },
    segments: {
      PB: ["P", "B"],
      PD: ["P", "D"],
      OC: ["O", "C"],
      OD: ["O", "D"],
    },
    circles: { c: { center: "O", radius: R } },
    labels: {
      O: { text: "O", position: "S" },
      // fix-mid9a 나-6 — A 는 점 바로 옆에, 각이 작으면 C 를 · 크면 D 를 점 쪽으로 당긴다
      A: { text: "A", dx: -11, dy: 16 },
      B: { text: "B", position: "E" },
      P: { text: "P", position: "W" },
      C:
        x <= 15
          ? { text: "C", dx: -7, dy: -11 }
          : { text: "C", position: "NW" },
      D: x >= 24 ? { text: "D", dx: 8, dy: -9 } : { text: "D", position: "NE" },
    },
  };
}

type ArcRow =
  /** ask CD 가 아니면 호 AC ↔ 호 BD 를 오간다(각이 답에 안 쓰여, 나누기 · 곱하기 한 줄씩만) */
  | { tag: "ext"; x: number; given: "AC" | "BD"; len: number; ask?: "CD" }
  | {
      tag: "lin";
      a: number;
      b: number;
      c: number;
      d: number;
      p: number;
      q: number;
      m: number;
    };

/**
 * fix-mid9a 가-2 — 호 CD 를 묻는다(짧은 쪽). ∠COD = 180° − 4x 라 각의 크기가 답을 정한다.
 * 오답: 호 AC · 호 BD 그대로, ∠COD 를 180°−3x · 180°−2x(이등변을 한 번만)로, ∠OCD 를 중심각으로.
 */
function arcCdFrom(row: Extract<ArcRow, { tag: "ext" }>): Built {
  const { x, given, len } = row;
  const ac = given === "AC" ? len : len / 3;
  const bd = 3 * ac;
  const cod = 180 - 4 * x;
  const base = given === "AC" ? x : 3 * x;
  const ans = (len * cod) / base;
  const named: Named[] = [
    { name: "호 AC 를 답함", v: ac },
    { name: "호 BD 를 답함", v: bd },
    { name: "∠COD 를 180°−3x 로", v: (ac * (180 - 3 * x)) / x },
    { name: "이등변을 한 번만 씀", v: (ac * (180 - 2 * x)) / x },
    { name: "∠OCD 를 중심각으로 봄", v: (ac * 2 * x) / x },
  ];
  for (const n of named)
    if (near(n.v, ans))
      throw new Error(`arc cd: «${n.name}» 으로도 맞는다 ${x}`);
  if (!Number.isInteger(ans))
    throw new Error(`arc cd: 답이 정수가 아니다 ${x}`);
  const known = given;
  return {
    key: `arc|cd|${x}|${given}|${len}`,
    tag: "ext",
    answer: ans,
    named,
    core: ["∠COD 를 180°−3x 로", "∠OCD 를 중심각으로 봄"],
    body: {
      content: `그림에서 $${seg("AB")}$는 원 $O$의 지름이고, $${seg("BA")}$의 연장선 위의 점 $P$에서 그은 직선이 원과 두 점 $C$, $D$에서 만난다. $${seg("PC")}=${seg("OC")}$이고 $\\angle APC=${deg(x)}$일 때, 호 $${known}$의 길이가 ${cm(len)}이면 호 $CD$의 길이는 몇 $\\mathrm{cm}$인지 구하시오. (단, 호 $CD$는 짧은 쪽의 호이다.)`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `삼각형 $PCO$에서 $${seg("PC")}=${seg("OC")}$이므로 $\\angle COP=\\angle CPO=${deg(x)}$이다. 곧 $\\angle AOC=${deg(x)}$이다.`,
        `$\\angle OCD$는 삼각형 $PCO$의 한 외각이므로 $\\angle OCD=${deg(x)}+${deg(x)}=${deg(2 * x)}$이고, $${seg("OC")}=${seg("OD")}$이므로 $\\angle ODC=\\angle OCD=${deg(2 * x)}$이다.`,
        `$\\angle BOD$는 삼각형 $POD$의 한 외각이므로 $\\angle BOD=\\angle OPD+\\angle ODP=${deg(x)}+${deg(2 * x)}=${deg(3 * x)}$이다.`,
        `삼각형 $OCD$에서 $\\angle COD=${deg(180)}-(${deg(2 * x)}+${deg(2 * x)})=${deg(cod)}$이다.`,
        `호의 길이는 중심각의 크기에 정비례하고 $\\angle ${given === "AC" ? "AOC" : "BOD"}=${deg(base)}$이므로 호 $CD$의 길이는 $${len}\\times\\dfrac{${cod}}{${base}}=${ans}\\,(\\mathrm{cm})$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { x, len, ans },
      figureSpec: extFigure(x),
    },
  };
}

function arcFrom(row: ArcRow): Built {
  if (row.tag === "ext" && row.ask === "CD") return arcCdFrom(row);
  if (row.tag === "ext") {
    const { x, given, len } = row;
    const ac = given === "AC" ? len : len / 3;
    const ans = given === "AC" ? 3 * len : len / 3;
    const cd = (ac * (180 - 4 * x)) / x;
    const named: Named[] =
      given === "AC"
        ? [
            { name: "∠BOD 를 ∠P 의 2배로", v: 2 * len },
            { name: "두 호가 같다고 봄", v: len },
            { name: "∠BOD 를 ∠P 의 4배로", v: 4 * len },
            { name: "호 CD 를 구함", v: cd },
          ]
        : [
            { name: "∠BOD 를 ∠P 의 2배로", v: len / 2 },
            { name: "두 호가 같다고 봄", v: len },
            { name: "세 배를 거꾸로", v: 3 * len },
            { name: "호 CD 를 구함", v: cd },
          ];
    const known = given === "AC" ? "AC" : "BD";
    const want = given === "AC" ? "BD" : "AC";
    return {
      key: `arc|ext|${x}|${given}|${len}`,
      // fix-mid9a 가-2 — 호 AC ↔ 호 BD 는 각이 몇 도이든 3배라, 방향마다 한 줄만
      distinct: [`arc-ext-dir|${given}`],
      tag: "ext",
      answer: ans,
      named,
      core: ["∠BOD 를 ∠P 의 2배로"],
      body: {
        content: `그림에서 $${seg("AB")}$는 원 $O$의 지름이고, $${seg("BA")}$의 연장선 위의 점 $P$에서 그은 직선이 원과 두 점 $C$, $D$에서 만난다. $${seg("PC")}=${seg("OC")}$이고 $\\angle APC=${deg(x)}$일 때, 호 $${known}$의 길이가 ${cm(len)}이면 호 $${want}$의 길이는 몇 $\\mathrm{cm}$인지 구하시오.`,
        answer: M(ans),
        distractors: wrongs4(ans, named),
        solution: [
          `삼각형 $PCO$에서 $${seg("PC")}=${seg("OC")}$이므로 $\\angle COP=\\angle CPO=${deg(x)}$이다. 곧 $\\angle AOC=${deg(x)}$이다.`,
          `$\\angle OCD$는 삼각형 $PCO$의 한 외각이므로 $\\angle OCD=${deg(x)}+${deg(x)}=${deg(2 * x)}$이고, $${seg("OC")}=${seg("OD")}$이므로 $\\angle ODC=\\angle OCD=${deg(2 * x)}$이다.`,
          `$\\angle BOD$는 삼각형 $POD$의 한 외각이므로 $\\angle BOD=\\angle OPD+\\angle ODP=${deg(x)}+${deg(2 * x)}=${deg(3 * x)}$이다.`,
          `호의 길이는 중심각의 크기에 정비례하고 $\\angle BOD=3\\angle AOC$이므로 호 $BD$의 길이는 호 $AC$의 길이의 $3$배이다.`,
          given === "AC"
            ? `따라서 호 $BD$의 길이는 $${len}\\times 3=${ans}\\,(\\mathrm{cm})$이다.`
            : `따라서 호 $AC$의 길이는 $${len}\\div 3=${ans}\\,(\\mathrm{cm})$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { x, len, ans },
        figureSpec: extFigure(x),
      },
    };
  }
  const { a, b, c, d, p, q, m } = row;
  const x = (p * d - q * b) / (q * a - p * c);
  const ans = x;
  const named: Named[] = [
    { name: "비를 거꾸로 세움", v: (q * d - p * b) / (p * a - q * c) },
    { name: "두 중심각이 같다고 둠", v: (d - b) / (a - c) },
    { name: "x 대신 ∠AOB 를 답함", v: a * x + b },
    { name: "x 대신 ∠COD 를 답함", v: c * x + d },
  ];
  const ex = (u: number, v: number) =>
    `${u === 1 ? "" : u}x${v ? `+${v}` : ""}`;
  // fix-mid9a 나-9 — 상수항이 없으면 괄호를 치지 않는다(«(3x)=2(x+10)» → «3x=2(x+10)»)
  const wrap = (u: number, v: number) => (v ? `(${ex(u, v)})` : ex(u, v));
  const side = (k: number, u: number, v: number) =>
    v ? `${co(k)}(${ex(u, v)})` : ex(k * u, 0);
  const A = a * x + b;
  const C = c * x + d;
  const lead = q * a - p * c;
  return {
    key: `arc|lin|${a}|${b}|${c}|${d}|${p}|${q}|${m}`,
    tag: "lin",
    answer: ans,
    named,
    core: ["비를 거꾸로 세움"],
    body: {
      content: `한 원 $O$에서 $\\angle AOB=(${ex(a, b)})^{\\circ}$, $\\angle COD=(${ex(c, d)})^{\\circ}$이고, 호 $AB$의 길이는 ${cm(p * m)}, 호 $CD$의 길이는 ${cm(q * m)}이다. 이때 $x$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        `한 원에서 호의 길이는 중심각의 크기에 정비례하므로 $${wrap(a, b)}:${wrap(c, d)}=${p * m}:${q * m}=${p}:${q}$이다.`,
        // x 의 계수가 1 이면 «x=…» 를 이 줄에 적지 않는다 — 다음 줄의 «따라서» 와 겹친다
        `$${side(q, a, b)}=${side(p, c, d)}$이므로 $${co(q * a)}x${q * b ? `+${q * b}` : ""}=${co(p * c)}x${p * d ? `+${p * d}` : ""}$${Math.abs(lead) === 1 ? "" : `, $${co(Math.abs(lead))}x=${Math.sign(lead) * (p * d - q * b)}$`}이다.`,
        `따라서 $x=${x}$이고, 이때 $\\angle AOB=${deg(A)}$, $\\angle COD=${deg(C)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, c, d, p, q, x },
    },
  };
}

// 검토 번호(MID9a): 17 · 10 · 15 · 13 · 9 · 18 · 11 · 19 · 20 · 12 · 14 · 16 차례
const ARC_ROWS: readonly ArcRow[] = [
  { tag: "ext", x: 20, given: "AC", len: 4, ask: "CD" },
  { tag: "ext", x: 15, given: "AC", len: 3 },
  { tag: "ext", x: 25, given: "AC", len: 5, ask: "CD" },
  { tag: "ext", x: 24, given: "BD", len: 18, ask: "CD" },
  { tag: "ext", x: 20, given: "BD", len: 15 },
  { tag: "ext", x: 12, given: "BD", len: 12, ask: "CD" },
  { tag: "lin", a: 2, b: 0, c: 1, d: 10, p: 3, q: 2, m: 3 },
  { tag: "lin", a: 3, b: 0, c: 1, d: 10, p: 2, q: 1, m: 4 },
  // 20 — 두 각 (2x+20)° · (x+40)°, 호 10 · 8 → x=40
  { tag: "lin", a: 2, b: 20, c: 1, d: 40, p: 5, q: 4, m: 2 },
  { tag: "lin", a: 2, b: 10, c: 1, d: 20, p: 4, q: 3, m: 3 },
  { tag: "lin", a: 1, b: 25, c: 2, d: 0, p: 4, q: 3, m: 2 },
  { tag: "lin", a: 2, b: 20, c: 4, d: 0, p: 4, q: 3, m: 3 },
];
export const ARC_CATALOG = fixedCatalog(ARC_ROWS, arcFrom);

// ───────────────────────── M1-125 도수분포다각형 ─────────────────────────

type FpTopic = {
  what: string;
  lo: number;
  w: number;
  axis: string;
  /** 값과 단위를 지면 글로 */
  tex: (v: number) => string;
  hi: string;
  low: string;
  /** «이보다 ○○ 긴 계급» 의 주어 — 없으면 what + 조사 */
  subj?: string;
};
const FP_TOPICS: Record<string, FpTopic> = {
  // 값이 세 자리(100)까지 가면 가로축 숫자가 겹쳐 엔진이 거절한다 — 두 자리로 둔다
  몸무게: {
    what: "몸무게",
    lo: 30,
    w: 10,
    axis: "(kg)",
    tex: (v) => `$${v}\\,\\mathrm{kg}$`,
    hi: "무거운",
    low: "가벼운",
  },
  // fix-mid9a 2차 — «던지기 기록(m)» 은 엔진이 m 을 기울여 악력(kg)으로. 계급 · 도수는 그대로
  악력: {
    what: "악력",
    lo: 10,
    w: 5,
    axis: "(kg)",
    tex: (v) => `$${v}\\,\\mathrm{kg}$`,
    hi: "센",
    low: "약한",
  },
  통학: {
    what: "통학 시간",
    lo: 10,
    w: 10,
    axis: "(분)",
    tex: (v) => `$${v}$분`,
    hi: "긴",
    low: "짧은",
  },
  윗몸: {
    what: "윗몸일으키기 횟수",
    subj: "횟수가",
    lo: 10,
    w: 10,
    axis: "(회)",
    tex: (v) => `$${v}$회`,
    hi: "많은",
    low: "적은",
  },
};

type FpRow = {
  tag: "upper" | "lower";
  topic: keyof typeof FP_TOPICS;
  A: readonly number[];
  B: readonly number[];
  p: number;
};

const sum = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0);

/** 위(또는 아래)에서 k 번째 학생이 든 계급의 번호 */
export function classOfRank(
  f: readonly number[],
  k: number,
  from: "upper" | "lower",
): number {
  let acc = 0;
  if (from === "upper") {
    for (let i = f.length - 1; i >= 0; i -= 1) {
      acc += f[i]!;
      if (acc >= k) return i;
    }
  } else {
    for (let i = 0; i < f.length; i += 1) {
      acc += f[i]!;
      if (acc >= k) return i;
    }
  }
  throw new Error("계급이 없다");
}

function fpFrom(row: FpRow): Built {
  const t = FP_TOPICS[row.topic]!;
  const { A, B, p, tag } = row;
  const NA = sum(A);
  const NB = sum(B);
  const k = (NA * p) / 100;
  const ci = classOfRank(A, k, tag);
  const part = (f: readonly number[], from: number, to: number) =>
    sum(f.slice(from, to + 1));
  const side = (f: readonly number[], i: number) =>
    tag === "upper" ? part(f, i, f.length - 1) : part(f, 0, i);
  const cnt = side(B, ci);
  // 100 을 먼저 곱한다 — 14/50×100 이 28.000…004 가 되지 않게
  const ans = (cnt * 100) / NB;
  const shift = tag === "upper" ? 1 : -1;
  const named: Named[] = [
    { name: "A반의 비율을 구함", v: (side(A, ci) * 100) / NA },
    { name: "그 계급을 빼고 셈", v: (side(B, ci + shift) * 100) / NB },
    { name: "한 계급 넓혀 셈", v: (side(B, ci - shift) * 100) / NB },
    { name: "학생 수를 그대로", v: cnt },
  ];
  // fix-mid9a 나-1 — 막아야 할 지름길 둘: B반만 보고 B반의 p% 계급으로 셈 · A반을 반대쪽에서 셈
  const other = tag === "upper" ? "lower" : "upper";
  const ciB = classOfRank(B, Math.ceil((NB * p) / 100), tag);
  const ciOpp = classOfRank(A, k, other);
  const sideOther = (f: readonly number[], i: number) =>
    other === "upper" ? part(f, i, f.length - 1) : part(f, 0, i);
  const guards: Named[] = [
    { name: "B반만 봄", v: (side(B, ciB) * 100) / NB },
    { name: "A반을 반대쪽에서 셈", v: (side(B, ciOpp) * 100) / NB },
    {
      name: "A반을 반대쪽에서 세고 B반도 반대로 더함",
      v: (sideOther(B, ciOpp) * 100) / NB,
    },
  ];
  for (const g of guards)
    if (near(g.v, ans))
      throw new Error(`fp: «${g.name}» 으로도 맞는다 ${A} | ${B}`);
  named.push(...guards);
  if (Math.max(...A, ...B) > 12)
    throw new Error(`fp: 도수가 12 를 넘는다 ${A} | ${B}`);
  // 눈금 — 엔진은 세로축 칸을 1명마다 긋는다(숫자는 2명마다). 도수가 정수이면 모두 눈금 위다
  if ([...A, ...B].some((v) => !Number.isInteger(v) || v < 0))
    throw new Error(`fp: 눈금 위에 있지 않은 도수 ${A} | ${B}`);
  if (A.some((v, i) => v === B[i]))
    throw new Error(`fp: 같은 계급에서 두 반의 도수가 같다 ${A} | ${B}`);
  const band = `${t.tex(t.lo + ci * t.w)} 이상 ${t.tex(t.lo + (ci + 1) * t.w)} 미만`;
  const word = tag === "upper" ? t.hi : t.low;
  // fix-mid9a 나-3 — «이 계급 이상» 대신 무엇이 더 긴지(짧은지)를 낱말로
  const subjWord = `${t.subj ?? jo(t.what, "이", "가")} ${word}`;
  const sideClause = `이 계급에 속하거나 이보다 ${subjWord} 계급`;
  const order =
    tag === "upper"
      ? Array.from({ length: A.length }, (_, j) => A.length - 1 - j)
      : Array.from({ length: A.length }, (_, j) => j);
  const accLine: string[] = [];
  let acc = 0;
  for (const i of order) {
    acc += A[i]!;
    accLine.push(`$${acc}$`);
    if (i === ci) break;
  }
  // fix-mid8a 재검 — p% 가 계급의 끝에서 꼭 잘리면 «가장 … 학생»의 계급이 읽는 이에 따라 갈린다
  if (!Number.isInteger(k) || acc === k)
    throw new Error(`fp: ${k}번째가 계급의 끝에 걸리거나 정수가 아니다 ${A}`);
  if (accLine.length < 2)
    throw new Error(`fp: 첫 계급에서 끝나 누적이 하나뿐이다 ${A}`);
  const used =
    tag === "upper"
      ? Array.from({ length: B.length - ci }, (_, j) => ci + j)
      : Array.from({ length: ci + 1 }, (_, j) => j);
  return {
    key: `fp|${tag}|${row.topic}|${A.join(",")}|${B.join(",")}|${p}`,
    tag,
    answer: ans,
    named,
    core: ["A반의 비율을 구함"],
    body: {
      content: `다음은 A반 학생 $${NA}$명과 B반 학생 $${NB}$명의 ${jo(t.what, "을", "를")} 조사하여 나타낸 도수분포다각형이다. A반에서 ${jo(t.what, "이", "가")} ${word} 쪽에서 $${p}\\%$ 안에 드는 학생 중 ${jo(t.what, "이", "가")} 가장 ${tag === "upper" ? t.low : t.hi} 학생이 속하는 계급을 찾았다. B반에서 ${sideClause}에 속하는 학생은 B반 전체의 몇 $\\%$인지 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, nonNeg(named)),
      solution: [
        `A반에서 ${subjWord} 쪽에서 $${p}\\%$ 안에 드는 학생은 $${NA}\\times\\dfrac{${p}}{100}=${k}$(명)이다.`,
        `A반의 도수를 ${subjWord} 계급부터 차례로 더하면 ${accLine.join(", ")}이므로 ${subjWord} 쪽에서 $${k}$번째 학생은 ${band}인 계급에 속한다.`,
        used.length > 1
          ? `B반에서 ${sideClause}에 속하는 학생은 $${used.map((i) => B[i]).join("+")}=${cnt}$(명)이다.`
          : `B반에서 ${sideClause}에 속하는 학생은 $${cnt}$명이다.`,
        `따라서 B반 전체의 $\\dfrac{${cnt}}{${NB}}\\times 100=${ans}(\\%)$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { NA, NB, p, k, ci, cnt, ans },
      figureSpec: {
        version: "elem-1",
        kind: "freqPolygon",
        classes: Array.from({ length: A.length + 1 }, (_, i) => t.lo + i * t.w),
        values: [...A],
        yLabel: "(명)",
        xLabel: t.axis,
        label: "A반",
        series2: { values: [...B], label: "B반" },
      },
    },
  };
}

// 검토 번호(MID9a): 5 · 6 · 4 · 7 · 2 · 3 · 1 · 8 차례 — 도수는 나-1 표(6 만 그대로)
const FP_ROWS: readonly (FpRow & Flags)[] = [
  {
    tag: "upper",
    topic: "몸무게",
    A: [2, 3, 5, 6, 3, 1],
    B: [1, 2, 3, 7, 5, 2],
    p: 25,
  },
  {
    tag: "upper",
    topic: "악력",
    A: [3, 6, 10, 12, 7, 2],
    B: [2, 5, 8, 6, 3, 1],
    p: 20,
  },
  {
    tag: "upper",
    topic: "통학",
    A: [4, 8, 12, 9, 5, 2],
    B: [2, 6, 9, 11, 12, 10],
    p: 15,
    short: true,
  },
  {
    tag: "upper",
    topic: "윗몸",
    A: [1, 2, 3, 4, 6, 4],
    B: [2, 3, 4, 6, 3, 2],
    p: 30,
  },
  {
    tag: "lower",
    topic: "몸무게",
    A: [2, 4, 6, 4, 3, 1],
    B: [1, 2, 5, 6, 4, 2],
    p: 25,
  },
  {
    tag: "lower",
    topic: "악력",
    A: [3, 6, 9, 12, 8, 2],
    B: [2, 8, 7, 4, 3, 1],
    p: 30,
    short: true,
  },
  {
    tag: "lower",
    topic: "통학",
    A: [5, 9, 11, 8, 5, 2],
    B: [8, 12, 10, 9, 7, 4],
    p: 15,
  },
  {
    tag: "lower",
    topic: "윗몸",
    A: [1, 2, 4, 6, 4, 3],
    B: [2, 3, 5, 7, 2, 1],
    p: 20,
  },
];
export const FP_CATALOG = fixedCatalog(FP_ROWS, flagged(fpFrom));

/** 시험 전용 — 가드가 던지는지를 목록 밖의 줄로 대어 본다(변이 시험) */
export const MID_O_TEST = { fpFrom, stemFrom, arcFrom };

// ───────────────────────── 등록 ─────────────────────────

export const GAP2_MID_O: TypeEntry[] = [
  midGapEntry(
    "중1",
    "도수분포다각형",
    "M1-125",
    "한 반의 위 · 아래 몇 %가 드는 계급과 다른 반의 비율",
    FP_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "원과 부채꼴",
    "M1-130",
    "반지름과 같은 선분이 만드는 중심각 · 일차식으로 준 중심각",
    ARC_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "다각형의 내각과 외각",
    "M1-133",
    "별 모양 다각형의 내각의 합",
    POLY_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "각",
    "M1-141",
    "평각 위에 놓인 각들의 규칙과 비",
    ANG_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "점, 선, 면",
    "M1-145",
    "한 직선 위의 점과 중점 사이의 거리",
    SEG_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "줄기와 잎 그림",
    "M1-147",
    "줄기와 잎이 뒤바뀐 그림을 되돌려 읽기",
    STEM_CATALOG.pick,
  ),
];
