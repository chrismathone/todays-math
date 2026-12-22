/**
 * 중2 도형 보강 2차(2026-12-22) — 기출에 자주 나오는데 자체 문항이 «비슷»에 그치던 스무 유형.
 *
 * 정답(핵심 수치)을 먼저 뽑고 발문을 거꾸로 세운다. 그림은 전부 **발문의 값 그대로의 좌표**로
 * 그린다 — 시험이 그림의 좌표에서 각과 길이를 다시 재어 답을 검산한다.
 * 발문이 값을 다 말하는 유형은 그림의 치수가 자리를 못 잡아 빠져도 잃는 것이 없다.
 * 값이 그림에만 있는 유형은 셋이다: M2-019 · M2-022(변 · 각) · M2-055.
 */
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { withDims } from "../figureDims";
import { attempt } from "../m1Shared";
import type { TypeEntry } from "../types";
import { midGapEntry, type MidGapBody } from "./shared";

const RAD = Math.PI / 180;

type XY = readonly [number, number];
type Fig = Record<string, unknown>;

// ── 좌표 ─────────────────────────────────────────────────────

const lerp = (p: XY, q: XY, t: number): XY => [
  p[0] + (q[0] - p[0]) * t,
  p[1] + (q[1] - p[1]) * t,
];
const mid = (p: XY, q: XY): XY => lerp(p, q, 0.5);
const polar = (r: number, deg: number, o: XY = [0, 0]): XY => [
  o[0] + r * Math.cos(deg * RAD),
  o[1] + r * Math.sin(deg * RAD),
];
/** 점 `p` 에서 직선 `ab` 에 내린 수선의 발. */
function foot(p: XY, a: XY, b: XY): XY {
  const d: XY = [b[0] - a[0], b[1] - a[1]];
  const t =
    ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2);
  return lerp(a, b, t);
}
/** 두 직선 `ab` · `cd` 의 교점. */
function meet(a: XY, b: XY, c: XY, d: XY): XY {
  const u: XY = [b[0] - a[0], b[1] - a[1]];
  const v: XY = [d[0] - c[0], d[1] - c[1]];
  const t =
    ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]);
  return lerp(a, b, t);
}
/** 밑변 `base` 의 왼쪽 · 오른쪽 끝에서 거리가 `left` · `right` 인 위쪽 점. */
function apex(base: number, left: number, right: number): XY {
  const x = (base ** 2 + left ** 2 - right ** 2) / (2 * base);
  return [x, Math.sqrt(left ** 2 - x ** 2)];
}
/** 밑변 `base` 의 왼쪽 · 오른쪽 끝각이 `l` · `r` 인 위쪽 점. */
const apexByAngles = (base: number, l: number, r: number): XY =>
  polar((base * Math.sin(r * RAD)) / Math.sin((l + r) * RAD), l);

function circumcenter(a: XY, b: XY, c: XY): XY {
  const m = mid(a, b);
  const n = mid(b, c);
  return meet(m, [m[0] - (b[1] - a[1]), m[1] + (b[0] - a[0])], n, [
    n[0] - (c[1] - b[1]),
    n[1] + (c[0] - b[0]),
  ]);
}
function incenter(a: XY, b: XY, c: XY): XY {
  const p = Math.hypot(b[0] - c[0], b[1] - c[1]);
  const q = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const r = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const s = p + q + r;
  return [
    (p * a[0] + q * b[0] + r * c[0]) / s,
    (p * a[1] + q * b[1] + r * c[1]) / s,
  ];
}

// ── 그림 ─────────────────────────────────────────────────────

type FigOptions = {
  /** 이름을 적지 않는 점. */
  hide?: string;
  /** 치수가 많은 그림은 크게 그려 치수선 자리를 낸다(1 이 보통). */
  size?: number;
  /** 이름을 놓을 쪽 또는 점에서 떨어진 자리 `[dx, dy]`(아래가 +). 없으면 엔진이 고른다. */
  place?: Record<string, "E" | "W" | XY>;
  /** 점으로 찍는 자리(외심 · 내심 · 무게중심). */
  dots?: string;
  /** 길이가 같은 선분의 눈금. */
  ticks?: Record<string, number>;
  parallel?: Record<string, number>;
  dashed?: readonly string[];
  /** `"BAC": "34°"` — 가운데 글자가 꼭짓점. 글이 비면 표시만 한다. */
  angles?: Record<string, string>;
  /** 호의 수로 같은 각을 나타낸다. */
  arcs?: Record<string, number>;
  right?: readonly string[];
  dims?: Record<string, string>;
  /** 중심 이름 · 원 위의 한 점 이름. */
  circle?: readonly [string, string];
};

/** 수학 좌표(위가 +)를 그림 상자에 같은 배율로 옮긴다. `segs` 는 두 점 이름을 띄어 적는다. */
function draw(
  pts: Record<string, XY>,
  segs: string,
  options: FigOptions = {},
): Fig {
  const xs = Object.values(pts).map((p) => p[0]);
  const ys = Object.values(pts).map((p) => p[1]);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const s = Math.min(200 / (x1 - x0), 165 / (y1 - y0)) * (options.size ?? 1);
  // 선분 위의 점이 반올림으로 선분에서 벗어나면 엔진이 각 표시를 거절한다 — 여섯 자리까지 둔다.
  const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
  const at = (p: XY): XY => [
    r6(18 + (p[0] - x0) * s),
    r6(18 + (y1 - p[1]) * s),
  ];

  const points: Fig = {};
  const labels: Fig = {};
  for (const [name, p] of Object.entries(pts)) {
    const [x, y] = at(p);
    points[name] = options.dots?.includes(name) ? { x, y, dot: true } : [x, y];
    if (options.hide?.includes(name)) continue;
    const to = options.place?.[name];
    if (to === undefined) labels[name] = name;
    else if (typeof to === "string")
      labels[name] = { text: name, position: to };
    else labels[name] = { text: name, dx: to[0], dy: to[1] };
  }
  const segments: Fig = {};
  for (const name of segs.split(" ")) {
    const seg: Fig = { points: name.split("") };
    const tick = options.ticks?.[name];
    const arrow = options.parallel?.[name];
    if (tick) seg.ticks = tick;
    if (arrow) seg.parallel = arrow;
    if (options.dashed?.includes(name)) seg.dash = "4 3";
    segments[name] = seg;
  }
  const angles: Fig = {};
  const angle = (name: string, extra: Fig) => {
    const [p, v, q] = name.split("");
    angles[`ang${name}`] = { vertex: v, points: [p, q], ...extra };
  };
  for (const [name, label] of Object.entries(options.angles ?? {}))
    angle(name, { label, radius: 13 });
  for (const [name, arcs] of Object.entries(options.arcs ?? {}))
    angle(name, { arcs });
  for (const name of options.right ?? []) angle(name, { right: true });

  const spec: Fig = { version: 2, points, segments, labels };
  if (Object.keys(angles).length > 0) spec.angles = angles;
  // 각의 크기 글자는 호 바깥에 — 엔진이 호 · 선 · 다른 글자를 모두 비켜 자리를 고른다.
  if (options.angles)
    spec.style = { clear_angle_labels: true, angle_label_distance: 24 };
  if (options.circle) {
    const [o, t] = options.circle;
    const [a, b] = [pts[o], pts[t]];
    if (!a || !b) throw new Error(`원의 점이 없다: ${o}${t}`);
    spec.circles = {
      incircle: {
        center: o,
        radius: r6(Math.hypot(a[0] - b[0], a[1] - b[1]) * s),
      },
    };
  }
  return options.dims ? withDims(spec, options.dims) : spec;
}

// ── 글 ───────────────────────────────────────────────────────

const deg = (n: number) => `${n}^\\circ`;
const cm = (v: number | string) => `$${v}\\,\\mathrm{cm}$`;
const cm2 = (v: number | string) => `$${v}\\,\\mathrm{cm}^2$`;
const bar = (s: string) => `\\overline{${s}}`;
const len = (s: string, v: number | string) =>
  `$${bar(s)}=${v}\\,\\mathrm{cm}$`;
const ang = (s: string, v: number) => `$\\angle ${s}=${deg(v)}$`;
const tri = (s: string) => `\\triangle ${s}`;
const lines = (...rows: string[]) => rows.join("\n");

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
/** 기약분수 — 나누어떨어지면 정수로 적는다. */
function frac(n: number, d: number): string {
  const g = gcd(n, d);
  return d === g ? `${n / g}` : `\\dfrac{${n / g}}{${d / g}}`;
}
const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
const coin = (rng: Rng) => rng() < 0.5;

const entry = (
  section: string,
  id: string,
  title: string,
  make: (rng: Rng) => MidGapBody,
) => midGapEntry("중2", section, id, title, make);

// ── M2-006 외심에서 꼭지각과 중심각으로 각 구하기 ───────────────

const circumAngle = entry(
  "삼각형의 외심",
  "M2-006",
  "외심에서 꼭지각과 중심각으로 각 구하기",
  (rng): MidGapBody => {
    if (coin(rng)) {
      // 외심이 삼각형의 안 — ∠ABO 와 ∠BOC 를 주고 ∠ACO.
      const [a, x] = attempt(200, () => {
        const p = intBetween(rng, 18, 40);
        const q = intBetween(rng, 18, 40);
        const sum = p + q;
        return p !== q && sum >= 46 && sum <= 72 ? ([p, q] as const) : null;
      });
      const w = 2 * (a + x);
      const pts: Record<string, XY> = {
        A: polar(1, 90 + a - x),
        B: polar(1, 270 - a - x),
        C: polar(1, 270 + a + x),
        O: [0, 0],
      };
      return {
        difficulty: "응용",
        content: `그림에서 점 $O$는 $${tri("ABC")}$의 외심이다. ${ang("ABO", a)}, ${ang("BOC", w)}일 때, $\\angle ACO$의 크기를 구하시오.`,
        answer: `$${deg(x)}$`,
        solution: lines(
          `점 $O$가 외심이므로 $${bar("OA")}=${bar("OB")}=${bar("OC")}$이다.`,
          `$${tri("OAB")}$는 이등변삼각형이므로 $\\angle OAB=\\angle OBA=${deg(a)}$이다.`,
          `중심각 $\\angle BOC$의 크기는 $\\angle BAC$의 크기의 $2$배이므로 $\\angle BAC=\\dfrac{1}{2}\\times${deg(w)}=${deg(a + x)}$이다.`,
          `$\\angle OAC=\\angle BAC-\\angle OAB=${deg(a + x)}-${deg(a)}=${deg(x)}$이다.`,
          `$${tri("OCA")}$도 이등변삼각형이므로 $\\angle ACO=\\angle OAC=${deg(x)}$이다.`,
        ),
        facts: { mode: 0, a, w, x },
        figureSpec: draw(pts, "AB BC CA OA OB OC", {
          dots: "O",
          angles: { ABO: `${a}°`, BOC: `${w}°` },
        }),
      };
    }
    // 외심이 삼각형의 밖 — ∠OAB 와 ∠AOC 를 주고 ∠OCB.
    const [u, v] = attempt(200, () => {
      const p = intBetween(rng, 52, 74);
      const q = intBetween(rng, 52, 74);
      const sum = p + q;
      return Math.abs(p - q) >= 3 && sum >= 112 && sum <= 136
        ? ([p, q] as const)
        : null;
    });
    const aob = 180 - 2 * u;
    const boc = 180 - 2 * v;
    const pts: Record<string, XY> = {
      A: polar(1, 90 + (aob + boc) / 2),
      B: polar(1, 90 + (boc - aob) / 2),
      C: polar(1, 90 - (aob + boc) / 2),
      O: [0, 0],
    };
    return {
      difficulty: "심화하",
      content: `그림에서 점 $O$는 $\\angle B$가 둔각인 $${tri("ABC")}$의 외심이다. ${ang("OAB", u)}, ${ang("AOC", aob + boc)}일 때, $\\angle OCB$의 크기를 구하시오.`,
      answer: `$${deg(v)}$`,
      solution: lines(
        `점 $O$가 외심이므로 $${bar("OA")}=${bar("OB")}=${bar("OC")}$이다.`,
        `$${tri("OAB")}$에서 $\\angle OBA=\\angle OAB=${deg(u)}$이므로 $\\angle AOB=${deg(180)}-2\\times${deg(u)}=${deg(aob)}$이다.`,
        `$\\angle BOC=\\angle AOC-\\angle AOB=${deg(aob + boc)}-${deg(aob)}=${deg(boc)}$이다.`,
        `$${tri("OBC")}$는 $${bar("OB")}=${bar("OC")}$인 이등변삼각형이므로 $\\angle OCB=\\dfrac{1}{2}\\times(${deg(180)}-${deg(boc)})=${deg(v)}$이다.`,
      ),
      facts: { mode: 1, u, w: aob + boc, x: v },
      figureSpec: draw(pts, "AB BC CA OA OB OC", {
        dots: "O",
        // 선분 AC 가 이 각을 가른다 — 값을 적으면 ∠OAC 의 값으로 읽힌다(값은 발문에 있다).
        arcs: { OAB: 1 },
      }),
    };
  },
);

// ── M2-009 길이가 같은 선분이 이어진 도형의 각 ──────────────────

const equalChain = entry(
  "이등변삼각형의 성질",
  "M2-009",
  "길이가 같은 선분이 이어진 도형의 각",
  (rng) => {
    // 주는 각(DAC · BAC · B)과 묻는 각 — 여섯 짝
    const [given, asked] = pick(rng, [
      ["DAC", "B"],
      ["BAC", "B"],
      ["B", "DAC"],
      ["B", "BAC"],
      ["DAC", "BAC"],
      ["BAC", "DAC"],
    ] as const);
    const b = attempt(100, () => {
      const v = intBetween(rng, 12, 26);
      return v === 20 ? null : v;
    });
    const B: XY = [0, 0];
    const E = polar(1, b);
    const D: XY = [2 * E[0], 0];
    const A = polar(4 * E[0] ** 2 - 1, b);
    const C: XY = [2 * A[0] - D[0], 0];
    const dac = 180 - 6 * b;
    const bac = 180 - 4 * b;
    const size = { DAC: dac, BAC: bac, B: b };
    const steps = [
      `$\\angle B=x$라 하면 $${bar("BE")}=${bar("ED")}$이므로 $\\angle EDB=x$이고, 외각의 성질에서 $\\angle AED=x+x=2x$이다.`,
      `$${bar("ED")}=${bar("DA")}$이므로 $\\angle DAE=\\angle AED=2x$이다.`,
      `$${tri("ABD")}$에서 외각의 성질에 의하여 $\\angle ADC=\\angle B+\\angle BAD=x+2x=3x$이다.`,
      `$${bar("DA")}=${bar("AC")}$이므로 $\\angle C=\\angle ADC=3x$이다.`,
    ];
    if (given === "DAC")
      steps.push(
        `$${tri("ADC")}$에서 $3x+3x+${deg(dac)}=${deg(180)}$이므로 $x=${deg(b)}$이다.`,
      );
    if (given === "BAC")
      steps.push(
        `$${tri("ABC")}$에서 $x+3x+${deg(bac)}=${deg(180)}$이므로 $x=${deg(b)}$이다.`,
      );
    if (asked === "DAC")
      steps.push(
        `$${tri("ADC")}$에서 $\\angle DAC=${deg(180)}-6x=${deg(180)}-${deg(6 * b)}=${deg(dac)}$이다.`,
      );
    if (asked === "BAC")
      steps.push(
        `$${tri("ABC")}$에서 $\\angle BAC=${deg(180)}-4x=${deg(180)}-${deg(4 * b)}=${deg(bac)}$이다.`,
      );
    return {
      difficulty: "심화하",
      content: `그림과 같은 $${tri("ABC")}$에서 두 점 $D$, $E$는 각각 $${bar("BC")}$, $${bar("AB")}$ 위의 점이고 $${bar("BE")}=${bar("ED")}=${bar("DA")}=${bar("AC")}$이다. ${ang(given, size[given])}일 때, $\\angle ${asked}$의 크기를 구하시오.`,
      answer: `$${deg(size[asked])}$`,
      solution: lines(...steps),
      facts: { given: size[given], b, dac, bac, x: size[asked] },
      figureSpec: draw({ A, B, C, D, E }, "BC AB AC ED DA BE", {
        ticks: { BE: 1, ED: 1, DA: 1, AC: 1 },
        angles:
          given === "DAC"
            ? { DAC: `${dac}°` }
            : given === "B"
              ? { ABC: `${b}°` }
              : undefined,
      }),
    };
  },
);

// ── M2-013 한 각을 공유하는 닮은 삼각형의 변의 길이 ──────────────

const sharedAngle = entry(
  "삼각형의 닮음 조건",
  "M2-013",
  "한 각을 공유하는 닮은 삼각형의 변의 길이",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    if (mode === 0) {
      // ∠BAC=∠BCD — △ABC∽△CBD, 닮음비 m:n
      const { m, n, k, t } = attempt(500, () => {
        const [p, q] = pick(rng, [
          [3, 2],
          [2, 1],
          [4, 3],
          [5, 3],
          [5, 4],
        ] as const);
        const kk = intBetween(rng, 1, 5);
        const tt = intBetween(rng, 2, 9);
        const ok =
          kk * p * p <= 32 &&
          kk * q * q >= 2 &&
          tt >= kk * (p - q) * 1.35 &&
          tt <= kk * (p + q) * 0.8 &&
          tt !== kk * q &&
          tt !== kk * p;
        return ok ? { m: p, n: q, k: kk, t: tt } : null;
      });
      const [ab, bc, ca, cd] = [k * m * m, k * m * n, m * t, n * t];
      const bd = k * n * n;
      const A: XY = [0, 0];
      const B: XY = [ab, 0];
      const C = apex(ab, ca, bc);
      return {
        difficulty: "심화하",
        content: `그림과 같은 $${tri("ABC")}$에서 점 $D$는 $${bar("AB")}$ 위의 점이고 $\\angle BAC=\\angle BCD$이다. ${len("AC", ca)}, ${len("BC", bc)}, ${len("CD", cd)}일 때, $${bar("AD")}$의 길이를 구하시오.`,
        answer: cm(ab - bd),
        solution: lines(
          `$${tri("ABC")}$와 $${tri("CBD")}$에서 $\\angle B$는 공통이고 $\\angle BAC=\\angle BCD$이므로 $${tri("ABC")}\\sim${tri("CBD")}$ (AA 닮음)이다.`,
          `닮음비는 $${bar("AC")}:${bar("CD")}=${ca}:${cd}=${m}:${n}$이다.`,
          `$${bar("AB")}:${bar("CB")}=${m}:${n}$에서 $${bar("AB")}=${bc}\\times${frac(m, n)}=${ab}\\,(\\mathrm{cm})$이다.`,
          `$${bar("BC")}:${bar("BD")}=${m}:${n}$에서 $${bar("BD")}=${bc}\\times${frac(n, m)}=${bd}\\,(\\mathrm{cm})$이다.`,
          `따라서 $${bar("AD")}=${bar("AB")}-${bar("BD")}=${ab}-${bd}=${ab - bd}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, ab, bc, ca, cd, x: ab - bd },
        figureSpec: draw({ A, B, C, D: lerp(B, A, bd / ab) }, "AB BC CA CD", {
          // 안쪽 선분 CD 의 치수 곡선은 AC 를 가로지른다 — 발문이 말하므로 달지 않는다.
          arcs: { BAC: 1, BCD: 1 },
          dims: { AC: `${ca} cm`, BC: `${bc} cm` },
        }),
      };
    }
    if (mode === 1) {
      // ∠ABC=∠ACD — △ABC∽△ACD, AC²=AD·AB
      const { m, n, k } = attempt(500, () => {
        const [p, q] = pick(rng, [
          [3, 2],
          [2, 1],
          [4, 3],
          [5, 3],
          [5, 4],
          [5, 2],
        ] as const);
        const kk = intBetween(rng, 1, 8);
        return kk * p * p <= 36 && kk * q * q >= 3
          ? { m: p, n: q, k: kk }
          : null;
      });
      const [ab, ac, ad] = [k * m * m, k * m * n, k * n * n];
      const C = polar(ac, intBetween(rng, 52, 68));
      return {
        difficulty: "응용",
        content: `그림과 같은 $${tri("ABC")}$에서 점 $D$는 $${bar("AB")}$ 위의 점이고 $\\angle ABC=\\angle ACD$이다. ${len("AC", ac)}, ${len("AD", ad)}일 때, $${bar("DB")}$의 길이를 구하시오.`,
        answer: cm(ab - ad),
        solution: lines(
          `$${tri("ABC")}$와 $${tri("ACD")}$에서 $\\angle A$는 공통이고 $\\angle ABC=\\angle ACD$이므로 $${tri("ABC")}\\sim${tri("ACD")}$ (AA 닮음)이다.`,
          `닮음비는 $${bar("AC")}:${bar("AD")}=${ac}:${ad}=${m}:${n}$이다.`,
          `$${bar("AB")}:${bar("AC")}=${m}:${n}$에서 $${bar("AB")}=${ac}\\times${frac(m, n)}=${ab}\\,(\\mathrm{cm})$이다.`,
          `따라서 $${bar("DB")}=${bar("AB")}-${bar("AD")}=${ab}-${ad}=${ab - ad}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, ab, ac, ad, x: ab - ad },
        figureSpec: draw(
          { A: [0, 0], B: [ab, 0], C, D: [ad, 0] },
          "AB BC CA CD",
          {
            arcs: { ABC: 1, ACD: 1 },
            dims: { AC: `${ac} cm`, AD: `${ad} cm` },
          },
        ),
      };
    }
    // ∠AED=∠ABC — △ABC∽△AED, AB·AD=AC·AE
    const { p, q, r, ac } = attempt(2000, () => {
      const pp = intBetween(rng, 3, 9);
      const qq = intBetween(rng, 2, 11);
      const rr = intBetween(rng, 3, 10);
      const c = (pp * (pp + qq)) / rr;
      const ok =
        isInt(c) &&
        pp !== rr &&
        c - rr >= 2 &&
        c - rr !== qq &&
        c / (pp + qq) > 0.65 &&
        c / (pp + qq) < 1.5;
      return ok ? { p: pp, q: qq, r: rr, ac: c } : null;
    });
    const tilt = intBetween(rng, 54, 66);
    const A: XY = [0, 0];
    const B = polar(p + q, 270 - tilt / 2);
    const C = polar(ac, 270 + tilt / 2);
    const g = gcd(p + q, r);
    return {
      difficulty: "응용",
      content: `그림과 같은 $${tri("ABC")}$에서 두 점 $D$, $E$는 각각 $${bar("AB")}$, $${bar("AC")}$ 위의 점이고 $\\angle AED=\\angle ABC$이다. ${len("AD", p)}, ${len("DB", q)}, ${len("AE", r)}일 때, $${bar("EC")}$의 길이를 구하시오.`,
      answer: cm(ac - r),
      solution: lines(
        `$${tri("ABC")}$와 $${tri("AED")}$에서 $\\angle A$는 공통이고 $\\angle ABC=\\angle AED$이므로 $${tri("ABC")}\\sim${tri("AED")}$ (AA 닮음)이다.`,
        `$${bar("AB")}=${p}+${q}=${p + q}\\,(\\mathrm{cm})$이므로 닮음비는 $${bar("AB")}:${bar("AE")}=${p + q}:${r}${g > 1 ? `=${(p + q) / g}:${r / g}` : ""}$이다.`,
        `$${bar("AC")}:${bar("AD")}=${(p + q) / g}:${r / g}$에서 $${bar("AC")}=${p}\\times${frac(p + q, r)}=${ac}\\,(\\mathrm{cm})$이다.`,
        `따라서 $${bar("EC")}=${bar("AC")}-${bar("AE")}=${ac}-${r}=${ac - r}\\,(\\mathrm{cm})$이다.`,
      ),
      facts: { mode, p, q, r, x: ac - r },
      figureSpec: draw(
        { A, B, C, D: lerp(A, B, p / (p + q)), E: lerp(A, C, r / ac) },
        "AB BC CA DE",
        {
          arcs: { AED: 1, ABC: 1 },
          dims: { AD: `${p} cm`, DB: `${q} cm`, AE: `${r} cm` },
        },
      ),
    };
  },
);

// ── M2-019 사다리꼴의 평행선에서 두 길이의 합 ────────────────────

const trapezoidSum = entry(
  "평행선 사이의 선분의 길이의 비",
  "M2-019",
  "사다리꼴의 평행선에서 두 길이의 합",
  (rng) => {
    const v = attempt(100000, () => {
      const p = intBetween(rng, 4, 15);
      const q = intBetween(rng, 4, 15);
      const r = intBetween(rng, 4, 16);
      const s = (r * q) / p;
      const a = intBetween(rng, 5, 20);
      const b = a + intBetween(rng, 3, 18);
      const ef = (a * q + b * p) / (p + q);
      if (!isInt(s) || !isInt(ef) || p === q || p === r || s < 4 || s > 18)
        return null;
      // 짧은 선분은 치수 글자가 치수선을 거의 지운다 — 그림에서 넉넉한 길이만 쓴다.
      const scale = Math.min(200 / b, 165 / (p + q));
      if (Math.min(p, q, r, s, a) * scale < 50) return null;
      const [left, right, d] = [p + q, r + s, b - a];
      if (d >= left + right || Math.abs(left - right) >= d) return null;
      const L =
        Math.acos((left ** 2 + d ** 2 - right ** 2) / (2 * left * d)) / RAD;
      const R =
        Math.acos((right ** 2 + d ** 2 - left ** 2) / (2 * right * d)) / RAD;
      const tall = left * Math.sin(L * RAD);
      const ok = L >= 45 && L <= 95 && R >= 45 && R <= 95 && tall > b * 0.55;
      return ok ? { p, q, r, s, a, b, ef, L } : null;
    });
    const { p, q, r, s, a, b, ef, L } = v;
    const wide = coin(rng); // x 가 아랫변인가
    const side = coin(rng); // y 가 FC 인가(아니면 EB)
    const [x, y] = [wide ? b : ef, side ? s : q];
    const B: XY = [0, 0];
    const C: XY = [b, 0];
    const A = polar(p + q, L);
    const D: XY = [A[0] + a, A[1]];
    const g = gcd(p, q);
    const [m, n] = [p / g, q / g];
    const c = (t: number | string) => `${t} cm`;
    return {
      difficulty: "응용",
      content: `그림과 같은 사다리꼴 $ABCD$에서 $${bar("AD")}\\parallel${bar("EF")}\\parallel${bar("BC")}$일 때, $x+y$의 값을 구하시오.`,
      answer: `$${x + y}$`,
      solution: lines(
        `$${bar("AD")}\\parallel${bar("EF")}\\parallel${bar("BC")}$이므로 $${bar("AE")}:${bar("EB")}=${bar("DF")}:${bar("FC")}$이다.`,
        side
          ? `$${p}:${q}=${r}:y$에서 $y=${s}$이다.`
          : `$${p}:y=${r}:${s}$에서 $y=${q}$이다.`,
        `점 $A$를 지나고 $${bar("DC")}$에 평행한 직선이 $${bar("EF")}$, $${bar("BC")}$와 만나는 점을 각각 $G$, $H$라 하면 $${bar("GF")}=${bar("HC")}=${bar("AD")}=${a}\\,(\\mathrm{cm})$이다.`,
        `$${tri("ABH")}$에서 $${bar("EG")}:${bar("BH")}=${bar("AE")}:${bar("AB")}=${m}:${m + n}$이다.`,
        wide
          ? `$${bar("EG")}=${ef}-${a}=${ef - a}\\,(\\mathrm{cm})$이므로 $${bar("BH")}=${b - a}\\,(\\mathrm{cm})$이고, $x=${b - a}+${a}=${b}$이다.`
          : `$${bar("BH")}=${b}-${a}=${b - a}\\,(\\mathrm{cm})$이므로 $${bar("EG")}=${ef - a}\\,(\\mathrm{cm})$이고, $x=${ef - a}+${a}=${ef}$이다.`,
        `따라서 $x+y=${x}+${y}=${x + y}$이다.`,
      ),
      facts: { p, q, r, s, a, b, ef, x, y },
      figureSpec: draw(
        {
          A,
          B,
          C,
          D,
          E: lerp(A, B, p / (p + q)),
          F: lerp(D, C, p / (p + q)),
        },
        "AB BC CD AD EF",
        {
          size: 1.3,
          dims: {
            AD: c(a),
            EF: c(wide ? ef : "x"),
            BC: c(wide ? "x" : b),
            AE: c(p),
            EB: c(side ? q : "y"),
            DF: c(r),
            FC: c(side ? "y" : s),
          },
        },
      ),
    };
  },
);

// ── M2-022 평행사변형의 성질로 두 미지수 구하기 ──────────────────

/** 값이 `value` 인 일차식 `mx+c` — 글과 풀이에 쓸 두 수. */
function linear(rng: Rng, letter: string, value: number, at: number) {
  return attempt(400, () => {
    const m = intBetween(rng, 2, 4);
    const c = value - m * at;
    if (c === 0 || Math.abs(c) > 9) return null;
    return { m, c, text: `${m}${letter}${c > 0 ? "+" : "-"}${Math.abs(c)}` };
  });
}

const parallelogramXY = entry(
  "평행사변형의 성질",
  "M2-022",
  "평행사변형의 성질로 두 미지수 구하기",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    if (mode === 1) {
      const [b, g] = attempt(400, () => {
        const p = intBetween(rng, 54, 78);
        const q = intBetween(rng, 42, 58); // 더 좁으면 각의 값이 y° 옆으로 밀려난다
        const r = 180 - p - q;
        return r >= 40 && r <= 85 && r !== q && r !== p
          ? ([p, q] as const)
          : null;
      });
      const y = 180 - b - g;
      const A = apexByAngles(1, b, g);
      return {
        difficulty: "기본",
        content: `그림과 같은 평행사변형 $ABCD$에서 $\\angle D=x^\\circ$, $\\angle ACD=y^\\circ$일 때, $x+y$의 값을 구하시오.`,
        answer: `$${b + y}$`,
        solution: lines(
          `평행사변형에서 두 쌍의 대각의 크기는 각각 같으므로 $\\angle D=\\angle B=${deg(b)}$에서 $x=${b}$이다.`,
          `$${tri("ABC")}$에서 $\\angle BAC=${deg(180)}-${deg(b)}-${deg(g)}=${deg(y)}$이다.`,
          `$${bar("AB")}\\parallel${bar("DC")}$이므로 $\\angle ACD=\\angle BAC=${deg(y)}$ (엇각)에서 $y=${y}$이다.`,
          `따라서 $x+y=${b}+${y}=${b + y}$이다.`,
        ),
        facts: { mode, b, g, x: b, y },
        figureSpec: draw(
          { A, B: [0, 0], C: [1, 0], D: [A[0] + 1, A[1]] },
          "AB BC CD DA AC",
          {
            angles: {
              ABC: `${b}°`,
              ACB: `${g}°`,
              CDA: "$x^\\circ$",
              ACD: "$y^\\circ$",
            },
          },
        ),
      };
    }
    // 변(0) 또는 대각선의 부분(2)
    const { p, q, x, y } = attempt(400, () => {
      const pp = intBetween(rng, 6, 13);
      const qq = intBetween(rng, 6, 16);
      const xx = intBetween(rng, 2, 7);
      const yy = intBetween(rng, 2, 7);
      const ratio = qq / pp;
      const ok =
        xx !== yy &&
        (mode === 0
          ? ratio >= 1.2 && ratio <= 1.9
          : ratio >= 1.15 && ratio <= 1.7);
      return ok ? { p: pp, q: qq, x: xx, y: yy } : null;
    });
    const f = linear(rng, "x", p, x);
    const h = linear(rng, "y", q, y);
    const solve = (
      e: { m: number; c: number; text: string },
      letter: string,
      v: number,
      at: number,
    ) =>
      `$${e.text}=${v}$이므로 $${e.m}${letter}=${v - e.c}$, $${letter}=${at}$이다.`;
    const wrap = (t: string) => `(${t}) cm`;
    const tail = `따라서 $x+y=${x}+${y}=${x + y}$이다.`;
    if (mode === 0) {
      const A = polar(p, intBetween(rng, 62, 74));
      return {
        difficulty: "기본",
        content: "그림과 같은 평행사변형 $ABCD$에서 $x+y$의 값을 구하시오.",
        answer: `$${x + y}$`,
        solution: lines(
          "평행사변형에서 두 쌍의 대변의 길이는 각각 같다.",
          `$${bar("AB")}=${bar("DC")}$에서 ${solve(f, "x", p, x)}`,
          `$${bar("AD")}=${bar("BC")}$에서 ${solve(h, "y", q, y)}`,
          tail,
        ),
        facts: { mode, p, q, x, y },
        figureSpec: draw(
          { A, B: [0, 0], C: [q, 0], D: [A[0] + q, A[1]] },
          "AB BC CD DA",
          {
            dims: {
              AB: wrap(f.text),
              DC: `${p} cm`,
              AD: wrap(h.text),
              BC: `${q} cm`,
            },
          },
        ),
      };
    }
    const t = intBetween(rng, 14, 22);
    const w = t + intBetween(rng, 50, 62);
    return {
      difficulty: "기본",
      // 대각선의 네 토막은 치수가 들어갈 자리가 좁아 발문이 값을 말한다.
      content: `그림과 같은 평행사변형 $ABCD$에서 두 대각선의 교점을 $O$라 하자. ${len("OA", `(${f.text})`)}, ${len("OC", p)}, ${len("OB", q)}, ${len("OD", `(${h.text})`)}일 때, $x+y$의 값을 구하시오.`,
      answer: `$${x + y}$`,
      solution: lines(
        "평행사변형에서 두 대각선은 서로를 이등분한다.",
        `$${bar("OA")}=${bar("OC")}$에서 ${solve(f, "x", p, x)}`,
        `$${bar("OB")}=${bar("OD")}$에서 ${solve(h, "y", q, y)}`,
        tail,
      ),
      facts: { mode, p, q, x, y },
      figureSpec: draw(
        {
          A: polar(p, 180 - (w - t)),
          B: polar(q, 180 + t),
          C: polar(p, 360 - (w - t)),
          D: polar(q, t),
          O: [0, 0],
        },
        "AB BC CD DA AC BD",
      ),
    };
  },
);

// ── M2-023 정사각형과 이등변삼각형이 만든 각 ─────────────────────

const squareIsosceles = entry(
  "직사각형, 마름모, 정사각형",
  "M2-023",
  "정사각형과 이등변삼각형이 만든 각",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    const sq: Record<string, XY> = {
      A: [0, 1],
      B: [0, 0],
      C: [1, 0],
      D: [1, 1],
    };
    if (mode === 0) {
      // 점 E 가 정사각형의 안, DC=DE
      const a = attempt(100, () => {
        const v = intBetween(rng, 52, 80);
        return v === 60 ? null : v;
      });
      const cde = 180 - 2 * a;
      const ade = 90 - cde;
      const x = (180 - ade) / 2;
      return {
        difficulty: "심화하",
        content: `그림과 같이 정사각형 $ABCD$의 내부에 $${bar("DC")}=${bar("DE")}$가 되도록 점 $E$를 잡았다. ${ang("DCE", a)}일 때, $\\angle DAE$의 크기를 구하시오.`,
        answer: `$${deg(x)}$`,
        solution: lines(
          `$${tri("DCE")}$는 $${bar("DC")}=${bar("DE")}$인 이등변삼각형이므로 $\\angle CDE=${deg(180)}-2\\times${deg(a)}=${deg(cde)}$이다.`,
          `정사각형의 한 내각은 $${deg(90)}$이므로 $\\angle ADE=${deg(90)}-${deg(cde)}=${deg(ade)}$이다.`,
          `$${bar("DA")}=${bar("DC")}=${bar("DE")}$이므로 $${tri("DAE")}$도 이등변삼각형이다.`,
          `따라서 $\\angle DAE=\\dfrac{1}{2}\\times(${deg(180)}-${deg(ade)})=${deg(x)}$이다.`,
        ),
        facts: { mode, a, x },
        figureSpec: draw(
          { ...sq, E: polar(1, 270 - cde, [1, 1]) },
          "AB BC DC DA DE CE AE",
          { ticks: { DC: 1, DE: 1 }, angles: { DCE: `${a}°` } },
        ),
      };
    }
    if (mode === 1) {
      // 점 E 가 변 AD 의 바깥쪽, AD=AE
      const b = intBetween(rng, 14, 36);
      const dae = 90 - 2 * b;
      const x = 45 + b;
      return {
        difficulty: "심화하",
        content: `그림과 같이 정사각형 $ABCD$의 외부에 $${bar("AD")}=${bar("AE")}$가 되도록 점 $E$를 잡았다. ${ang("ABE", b)}일 때, $\\angle ADE$의 크기를 구하시오.`,
        answer: `$${deg(x)}$`,
        solution: lines(
          `$${bar("AB")}=${bar("AD")}=${bar("AE")}$이므로 $${tri("ABE")}$는 이등변삼각형이고, $\\angle AEB=\\angle ABE=${deg(b)}$이다.`,
          `$\\angle BAE=${deg(180)}-2\\times${deg(b)}=${deg(180 - 2 * b)}$이다.`,
          `$\\angle BAD=${deg(90)}$이므로 $\\angle DAE=${deg(180 - 2 * b)}-${deg(90)}=${deg(dae)}$이다.`,
          `$${tri("ADE")}$는 $${bar("AD")}=${bar("AE")}$인 이등변삼각형이므로 $\\angle ADE=\\dfrac{1}{2}\\times(${deg(180)}-${deg(dae)})=${deg(x)}$이다.`,
        ),
        facts: { mode, b, x },
        figureSpec: draw(
          { ...sq, E: polar(1, dae, [0, 1]) },
          "AB BC DC AD AE BE DE",
          { ticks: { AD: 1, AE: 1 }, angles: { ABE: `${b}°` } },
        ),
      };
    }
    // 점 E 가 변 CD 의 바깥쪽, BC=CE
    const d = attempt(100, () => {
      const v = intBetween(rng, 54, 80);
      return v === 60 ? null : v;
    });
    const dce = 180 - 2 * d;
    const bce = 90 + dce;
    const cbe = d - 45;
    return {
      difficulty: "심화하",
      content: `그림과 같이 정사각형 $ABCD$의 외부에 $${bar("BC")}=${bar("CE")}$가 되도록 점 $E$를 잡았다. ${ang("CDE", d)}일 때, $\\angle ABE$의 크기를 구하시오.`,
      answer: `$${deg(90 - cbe)}$`,
      solution: lines(
        `$${bar("CD")}=${bar("BC")}=${bar("CE")}$이므로 $${tri("CDE")}$는 이등변삼각형이고, $\\angle DCE=${deg(180)}-2\\times${deg(d)}=${deg(dce)}$이다.`,
        `$\\angle BCE=${deg(90)}+${deg(dce)}=${deg(bce)}$이다.`,
        `$${tri("BCE")}$도 이등변삼각형이므로 $\\angle CBE=\\dfrac{1}{2}\\times(${deg(180)}-${deg(bce)})=${deg(cbe)}$이다.`,
        `따라서 $\\angle ABE=${deg(90)}-${deg(cbe)}=${deg(90 - cbe)}$이다.`,
      ),
      facts: { mode, d, x: 90 - cbe },
      figureSpec: draw(
        { ...sq, E: polar(1, 90 - dce, [1, 0]) },
        "AB BC DC AD CE DE BE",
        { ticks: { BC: 1, CE: 1 }, angles: { CDE: `${d}°` } },
      ),
    };
  },
);

// ── M2-028 직각삼각형의 수선과 빗변 중점의 닮음 ──────────────────

/**
 * 짧은 쪽 조각 — 긴 쪽은 그 4배다. AD 가 정수이고, 점 E 의 이름이 들어갈 자리가 남는다
 * (1:9 면 AM 이 빗변에 붙어 이름이 삼각형 밖으로 나간다).
 */
const SHORT_FEET = [2, 3, 4, 5, 6, 7, 8, 9, 12, 15] as const;

const footOnMedian = entry(
  "삼각형의 닮음 조건",
  "M2-028",
  "직각삼각형의 수선과 빗변 중점의 닮음",
  (rng) => {
    const small = pick(rng, SHORT_FEET);
    const [p, q] = coin(rng) ? [small, 4 * small] : [4 * small, small];
    const askAE = coin(rng);
    const ad = 2 * small;
    const sum = p + q; // AM = sum/2
    const dm = Math.abs(q - p); // DM = dm/2
    const x = askAE ? frac(2 * p * q, sum) : frac(ad * dm, sum);
    const am = frac(sum, 2);
    const B: XY = [0, 0];
    const C: XY = [sum, 0];
    const A: XY = [p, ad];
    const D: XY = [p, 0];
    const M: XY = [sum / 2, 0];
    return {
      difficulty: "심화중",
      content: `그림과 같이 $\\angle A=${deg(90)}$인 직각삼각형 $ABC$에서 점 $M$은 $${bar("BC")}$의 중점이다. 점 $A$에서 $${bar("BC")}$에 내린 수선의 발을 $D$, 점 $D$에서 $${bar("AM")}$에 내린 수선의 발을 $E$라 하자. ${len("BD", p)}, ${len("DC", q)}일 때, $${bar(askAE ? "AE" : "DE")}$의 길이를 구하시오.`,
      answer: cm(x),
      solution: lines(
        `$${tri("ABD")}\\sim${tri("CAD")}$ (AA 닮음)이므로 $${bar("AD")}^2=${bar("BD")}\\times${bar("DC")}=${p}\\times${q}=${p * q}$에서 $${bar("AD")}=${ad}\\,(\\mathrm{cm})$이다.`,
        `직각삼각형의 빗변의 중점은 외심이므로 $${bar("AM")}=${bar("BM")}=\\dfrac{1}{2}\\times(${p}+${q})=${am}\\,(\\mathrm{cm})$이다.`,
        `$\\angle DAM$은 공통이고 $\\angle AED=\\angle ADM=${deg(90)}$이므로 $${tri("ADE")}\\sim${tri("AMD")}$ (AA 닮음)이다.`,
        askAE
          ? `$${bar("AE")}:${bar("AD")}=${bar("AD")}:${bar("AM")}$에서 $${bar("AE")}\\times${am}=${ad}^2$이다.`
          : `$${bar("DM")}=${am}-${Math.min(p, q)}=${frac(dm, 2)}\\,(\\mathrm{cm})$이고, $${bar("DE")}:${bar("MD")}=${bar("AD")}:${bar("AM")}$에서 $${bar("DE")}\\times${am}=${ad}\\times${frac(dm, 2)}$이다.`,
        `따라서 $${bar(askAE ? "AE" : "DE")}=${x}\\,(\\mathrm{cm})$이다.`,
      ),
      facts: { p, q, ad, ask: Number(askAE) },
      figureSpec: draw(
        { A, B, C, D, M, E: foot(D, A, M) },
        "AB BC CA AD AM DE",
        { right: ["BAC", "ADB", "DEA"] },
      ),
    };
  },
);

// ── M2-029 직각삼각형의 수선과 빗변 위 선분 ──────────────────────

const legSquare = entry(
  "삼각형의 닮음 조건",
  "M2-029",
  "직각삼각형의 수선과 빗변 위 선분",
  (rng) => {
    const wantRest = coin(rng);
    const left = coin(rng); // 주는 변이 AB 인가(아니면 AC)
    const { s, t, h } = attempt(3000, () => {
      const ss = intBetween(rng, 4, 42);
      const tt = intBetween(rng, 2, 36);
      const hh = (ss * ss) / tt;
      const rest = hh - tt;
      const ok =
        tt < ss &&
        isInt(hh) &&
        rest >= tt * 0.3 &&
        rest <= tt * 4 &&
        rest !== tt &&
        hh <= 64;
      return ok ? { s: ss, t: tt, h: hh } : null;
    });
    const [leg, near, far] = left ? ["AB", "BH", "CH"] : ["AC", "CH", "BH"];
    const tall = Math.sqrt(t * (h - t));
    const at = left ? t : h - t;
    const figureSpec = draw(
      { A: [at, tall], B: [0, 0], C: [h, 0], H: [at, 0] },
      "AB BC CA AH",
      {
        right: ["BAC", "AHB"],
        // BC 의 치수가 있으면 아래에 자리가 없다 — H 를 삼각형 안쪽에 적는다.
        place: wantRest ? {} : { H: [12, -11] },
        dims: wantRest
          ? { [leg]: `${s} cm`, [near]: `${t} cm` }
          : { [leg]: `${s} cm`, BC: `${h} cm` },
      },
    );
    const similar = left
      ? `$${tri("ABC")}$와 $${tri("HBA")}$에서 $\\angle B$는 공통이고 $\\angle BAC=\\angle BHA=${deg(90)}$이므로 $${tri("ABC")}\\sim${tri("HBA")}$ (AA 닮음)이다.`
      : `$${tri("ABC")}$와 $${tri("HAC")}$에서 $\\angle C$는 공통이고 $\\angle BAC=\\angle AHC=${deg(90)}$이므로 $${tri("ABC")}\\sim${tri("HAC")}$ (AA 닮음)이다.`;
    const v = left ? "B" : "C";
    const w = left ? "C" : "B";
    const product = `$${bar(leg)}:${bar(near)}=${bar("BC")}:${bar(leg)}$에서 $${bar(leg)}^2=${bar(near)}\\times${bar("BC")}$이다.`;
    const head = `그림과 같이 $\\angle A=${deg(90)}$인 직각삼각형 $ABC$에서 $${bar("AH")}\\perp${bar("BC")}$이다.`;
    if (wantRest) {
      return {
        difficulty: "응용",
        content: `${head} ${len(leg, s)}, ${len(near, t)}일 때, $${bar(far)}$의 길이를 구하시오.`,
        answer: cm(h - t),
        solution: lines(
          similar,
          product,
          `$${s}^2=${t}\\times${bar("BC")}$이므로 $${bar("BC")}=${h}\\,(\\mathrm{cm})$이다.`,
          `따라서 $${bar(far)}=${bar("BC")}-${bar(near)}=${h}-${t}=${h - t}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode: 0, s, t, h, x: h - t },
        figureSpec,
      };
    }
    return {
      difficulty: "응용",
      content: `${head} ${len(leg, s)}, ${len("BC", h)}일 때, $${bar(far)}$의 길이를 구하시오.`,
      answer: cm(h - t),
      solution: lines(
        similar,
        product,
        `$${s}^2=${bar(near)}\\times${h}$이므로 $${bar(near)}=${t}\\,(\\mathrm{cm})$이다.`,
        `점 $H$는 $${bar(v + w)}$ 위의 점이므로 $${bar(far)}=${h}-${t}=${h - t}\\,(\\mathrm{cm})$이다.`,
      ),
      facts: { mode: 1, s, t, h, x: h - t },
      figureSpec,
    };
  },
);

// ── M2-030 평행사변형에서 각의 이등분선과 연장선 ─────────────────

const bisectorExtension = entry(
  "평행사변형의 성질",
  "M2-030",
  "평행사변형에서 각의 이등분선과 연장선",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    const { a, b } = attempt(300, () => {
      const p = intBetween(rng, 5, 13);
      const q = intBetween(rng, 8, 20);
      return q - p >= 2 && q <= 1.75 * p ? { a: p, b: q } : null;
    });
    const c = b - a;
    const lean = intBetween(rng, 64, 76);
    const A = polar(a, lean);
    const B: XY = [0, 0];
    const C: XY = [b, 0];
    const D: XY = [A[0] + b, A[1]];
    if (mode === 1) {
      // ∠B 의 이등분선 — AD 와 E, CD 의 연장선과 F
      const E: XY = [A[0] + a, A[1]];
      const F = polar(b, lean, C);
      return {
        difficulty: "심화하",
        content: `그림과 같은 평행사변형 $ABCD$에서 $\\angle B$의 이등분선이 $${bar("AD")}$와 만나는 점을 $E$, $${bar("CD")}$의 연장선과 만나는 점을 $F$라 하자. ${len("AB", a)}, ${len("BC", b)}일 때, $${bar("DF")}$의 길이를 구하시오.`,
        answer: cm(c),
        solution: lines(
          `$${bar("AB")}\\parallel${bar("FC")}$이므로 $\\angle CFB=\\angle ABF$ (엇각)이고, $\\angle ABF=\\angle CBF$이므로 $\\angle CFB=\\angle CBF$이다.`,
          `따라서 $${tri("CBF")}$는 $${bar("CF")}=${bar("CB")}=${b}\\,\\mathrm{cm}$인 이등변삼각형이다.`,
          `평행사변형의 대변의 길이는 같으므로 $${bar("CD")}=${bar("AB")}=${a}\\,\\mathrm{cm}$이다.`,
          `$${bar("DF")}=${bar("CF")}-${bar("CD")}=${b}-${a}=${c}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, a, b, x: c },
        figureSpec: draw({ A, B, C, D, E, F }, "AB BC CD DA BF DF", {
          arcs: { ABF: 1, FBC: 1 },
          dims: { AB: `${a} cm`, BC: `${b} cm` },
        }),
      };
    }
    // ∠A 의 이등분선 — BC 와 E, DC 의 연장선과 F
    const figure = (dims: Record<string, string>) =>
      draw(
        { A, B, C, D, E: [a, 0], F: polar(b, 180 + lean, D) },
        "AB BC DC DA AF CF",
        { arcs: { BAF: 1, FAD: 1 }, dims },
      );
    const head = `그림과 같은 평행사변형 $ABCD$에서 $\\angle A$의 이등분선이 $${bar("BC")}$와 만나는 점을 $E$, $${bar("DC")}$의 연장선과 만나는 점을 $F$라 하자.`;
    const isosceles = [
      `$${bar("AB")}\\parallel${bar("DF")}$이므로 $\\angle DFA=\\angle BAF$ (엇각)이고, $\\angle BAF=\\angle DAF$이므로 $\\angle DFA=\\angle DAF$이다.`,
    ];
    if (mode === 0) {
      return {
        difficulty: "심화하",
        content: `${head} ${len("AB", a)}, ${len("AD", b)}일 때, $${bar("CF")}$의 길이를 구하시오.`,
        answer: cm(c),
        solution: lines(
          ...isosceles,
          `따라서 $${tri("DAF")}$는 $${bar("DF")}=${bar("DA")}=${b}\\,\\mathrm{cm}$인 이등변삼각형이다.`,
          `평행사변형의 대변의 길이는 같으므로 $${bar("DC")}=${bar("AB")}=${a}\\,\\mathrm{cm}$이다.`,
          `$${bar("CF")}=${bar("DF")}-${bar("DC")}=${b}-${a}=${c}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, a, b, x: c },
        figureSpec: figure({ AB: `${a} cm`, AD: `${b} cm` }),
      };
    }
    return {
      difficulty: "심화하",
      content: `${head} ${len("AB", a)}, ${len("CF", c)}일 때, 평행사변형 $ABCD$의 둘레의 길이를 구하시오.`,
      answer: cm(2 * (a + b)),
      solution: lines(
        ...isosceles,
        `따라서 $${tri("DAF")}$는 $${bar("DA")}=${bar("DF")}$인 이등변삼각형이다.`,
        `$${bar("DC")}=${bar("AB")}=${a}\\,\\mathrm{cm}$이므로 $${bar("DA")}=${bar("DF")}=${a}+${c}=${b}\\,(\\mathrm{cm})$이다.`,
        `평행사변형 $ABCD$의 둘레의 길이는 $2\\times(${a}+${b})=${2 * (a + b)}\\,(\\mathrm{cm})$이다.`,
      ),
      facts: { mode, a, b, c, x: 2 * (a + b) },
      figureSpec: figure({ AB: `${a} cm`, CF: `${c} cm` }),
    };
  },
);

// ── M2-036 무게중심과 중점연결로 선분 길이 구하기 ────────────────

/** 밑변 가운데가 원점인 삼각형 — 중선 AD 의 길이가 `h`. */
function medianTriangle(rng: Rng, h: number) {
  const half = h * (0.5 + 0.02 * intBetween(rng, 0, 12));
  const A = polar(h, pick(rng, [76, 80, 84, 97, 101, 104]));
  const B: XY = [-half, 0];
  const C: XY = [half, 0];
  const D: XY = [0, 0];
  return { A, B, C, D, G: lerp(A, D, 2 / 3) };
}

const centroidMidline = entry(
  "삼각형의 무게중심",
  "M2-036",
  "무게중심과 중점연결로 선분 길이 구하기",
  (rng) => {
    const mode = intBetween(rng, 0, 3);
    const k = intBetween(rng, 2, 12);
    if (mode < 2) {
      // E, F 는 AC, DC 의 중점 — EF=AD/2
      const h = 6 * k;
      const { A, B, C, D, G } = medianTriangle(rng, h);
      const figureSpec = draw(
        { A, B, C, D, G, E: mid(A, C), F: mid(D, C) },
        "AB BC CA AD EF",
        { dots: "G", place: { G: A[0] > 0 ? "E" : "W" } },
      );
      const head = `그림에서 점 $G$는 $${tri("ABC")}$의 무게중심이고, $${bar("AD")}$는 중선이다. 두 점 $E$, $F$는 각각 $${bar("AC")}$, $${bar("DC")}$의 중점이다.`;
      const link = `$${tri("ADC")}$에서 두 점 $E$, $F$는 각각 $${bar("AC")}$, $${bar("DC")}$의 중점이므로 $${bar("EF")}=\\dfrac{1}{2}${bar("AD")}$이다.`;
      if (mode === 0) {
        return {
          difficulty: "응용",
          content: `${head} ${len("AG", 4 * k)}일 때, $${bar("EF")}$의 길이를 구하시오.`,
          answer: cm(3 * k),
          solution: lines(
            `점 $G$가 무게중심이므로 $${bar("AG")}:${bar("GD")}=2:1$이다.`,
            `$${bar("AD")}=\\dfrac{3}{2}${bar("AG")}=\\dfrac{3}{2}\\times${4 * k}=${h}\\,(\\mathrm{cm})$이다.`,
            link,
            `따라서 $${bar("EF")}=\\dfrac{1}{2}\\times${h}=${3 * k}\\,(\\mathrm{cm})$이다.`,
          ),
          facts: { mode, given: 4 * k, x: 3 * k },
          figureSpec,
        };
      }
      return {
        difficulty: "응용",
        content: `${head} ${len("EF", 3 * k)}일 때, $${bar("GD")}$의 길이를 구하시오.`,
        answer: cm(2 * k),
        solution: lines(
          link,
          `$${bar("AD")}=2${bar("EF")}=2\\times${3 * k}=${h}\\,(\\mathrm{cm})$이다.`,
          `점 $G$가 무게중심이므로 $${bar("AG")}:${bar("GD")}=2:1$이고 $${bar("GD")}=\\dfrac{1}{3}${bar("AD")}$이다.`,
          `따라서 $${bar("GD")}=\\dfrac{1}{3}\\times${h}=${2 * k}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, given: 3 * k, x: 2 * k },
        figureSpec,
      };
    }
    // M, N 은 AB, AC 의 중점, P 는 AD 와 MN 의 교점 — AP=PD, PG=AD/6
    const h = 6 * k;
    const { A, B, C, D, G } = medianTriangle(rng, h);
    const back = mode === 3;
    return {
      difficulty: "심화하",
      content: `그림에서 점 $G$는 $${tri("ABC")}$의 무게중심이고, $${bar("AD")}$는 중선이다. $${bar("AB")}$, $${bar("AC")}$의 중점을 각각 $M$, $N$이라 하고, $${bar("AD")}$와 $${bar("MN")}$의 교점을 $P$라 하자. ${back ? len("PG", k) : len("AG", 4 * k)}일 때, $${bar(back ? "AD" : "PG")}$의 길이를 구하시오.`,
      answer: cm(back ? h : k),
      solution: back
        ? lines(
            `$${tri("ABC")}$에서 $${bar("MN")}\\parallel${bar("BC")}$이므로 $${tri("ABD")}$에서 $${bar("AP")}:${bar("PD")}=${bar("AM")}:${bar("MB")}=1:1$이다.`,
            `따라서 $${bar("AP")}=\\dfrac{1}{2}${bar("AD")}$이다.`,
            `점 $G$가 무게중심이므로 $${bar("AG")}=\\dfrac{2}{3}${bar("AD")}$이다.`,
            `$${bar("PG")}=${bar("AG")}-${bar("AP")}=\\dfrac{2}{3}${bar("AD")}-\\dfrac{1}{2}${bar("AD")}=\\dfrac{1}{6}${bar("AD")}$이다.`,
            `따라서 $${bar("AD")}=6\\times${k}=${h}\\,(\\mathrm{cm})$이다.`,
          )
        : lines(
            `점 $G$가 무게중심이므로 $${bar("AD")}=\\dfrac{3}{2}${bar("AG")}=\\dfrac{3}{2}\\times${4 * k}=${h}\\,(\\mathrm{cm})$이다.`,
            `$${tri("ABC")}$에서 $${bar("MN")}\\parallel${bar("BC")}$이므로 $${tri("ABD")}$에서 $${bar("AP")}:${bar("PD")}=${bar("AM")}:${bar("MB")}=1:1$이다.`,
            `$${bar("AP")}=\\dfrac{1}{2}\\times${h}=${3 * k}\\,(\\mathrm{cm})$이다.`,
            `따라서 $${bar("PG")}=${bar("AG")}-${bar("AP")}=${4 * k}-${3 * k}=${k}\\,(\\mathrm{cm})$이다.`,
          ),
      facts: { mode, given: back ? k : 4 * k, x: back ? h : k },
      figureSpec: draw(
        {
          A,
          B,
          C,
          D,
          G,
          M: mid(A, B),
          N: mid(A, C),
          P: mid(A, D),
        },
        "AB BC CA AD MN",
        // G 와 P 는 가깝다 — 이름을 AD 의 서로 다른 쪽, 제 점 바로 곁에 둔다.
        {
          dots: "G",
          place:
            A[0] > 0 ? { P: [-11, -12], G: "E" } : { P: [11, -12], G: "W" },
        },
      ),
    };
  },
);

// ── M2-040 직각삼각형의 수선과 넓이·변의 길이 ────────────────────

const altitudeArea = entry(
  "피타고라스 정리의 활용",
  "M2-040",
  "직각삼각형의 수선과 넓이·변의 길이",
  (rng) => {
    const useLeg = intBetween(rng, 0, 2) === 0;
    const near = coin(rng) ? "AH" : "CH";
    const [leg, far] = near === "AH" ? ["AB", "CH"] : ["BC", "AH"];
    let p: number; // 주어진 조각
    let h: number; // 수선
    if (useLeg) {
      const [u, v, ks] = pick(rng, [
        [3, 4, [1, 2, 3, 4, 5, 6]],
        [4, 3, [1, 2, 3, 4, 6, 8]],
      ] as const);
      const k = pick(rng, ks);
      [p, h] = [u * k, v * k];
    } else {
      [p, h] = attempt(2000, () => {
        const a = intBetween(rng, 2, 32);
        const b = intBetween(rng, 4, 24);
        const q = (b * b) / a;
        return isInt(q) && a !== b && q / a <= 5 && a / q <= 5 && q <= 36
          ? ([a, b] as const)
          : null;
      });
    }
    const q = (h * h) / p;
    const other = frac(h * h, p);
    const hyp = frac(p * p + h * h, p);
    const area = frac((p * p + h * h) * h, 2 * p);
    const c = Math.round(Math.sqrt(p * p + h * h));
    const at = near === "AH" ? p : q;
    const similar = `$${tri("ABH")}\\sim${tri("BCH")}$ (AA 닮음)이므로 $${bar("BH")}^2=${bar("AH")}\\times${bar("CH")}$이다.`;
    return {
      difficulty: useLeg ? "심화하" : "응용",
      content: `그림과 같이 $\\angle B=${deg(90)}$인 직각삼각형 $ABC$에서 $${bar("AC")}\\perp${bar("BH")}$이다. ${useLeg ? len(leg, c) : len("BH", h)}, ${len(near, p)}일 때, $${tri("ABC")}$의 넓이를 구하시오.`,
      answer: cm2(area),
      solution: lines(
        ...(useLeg
          ? [
              `직각삼각형 $${near === "AH" ? "ABH" : "BCH"}$에서 $${bar("BH")}^2=${c}^2-${p}^2=${h * h}$이므로 $${bar("BH")}=${h}\\,(\\mathrm{cm})$이다.`,
            ]
          : []),
        similar,
        `$${h}^2=${p}\\times${bar(far)}$에서 $${bar(far)}=${other}\\,(\\mathrm{cm})$이다.`,
        `빗변의 길이는 $${bar("AC")}=${p}+${other}=${hyp}\\,(\\mathrm{cm})$이다.`,
        `따라서 $${tri("ABC")}=\\dfrac{1}{2}\\times${hyp}\\times${h}=${area}\\,(\\mathrm{cm}^2)$이다.`,
      ),
      facts: { mode: Number(useLeg), p, h },
      figureSpec: draw(
        { A: [0, 0], B: [at, h], C: [p + q, 0], H: [at, 0] },
        "AB BC CA BH",
        {
          right: ["ABC", "BHA"],
          dims: {
            [near]: `${p} cm`,
            ...(useLeg ? { [leg]: `${c} cm` } : {}),
          },
        },
      ),
    };
  },
);

// ── M2-048 이등변삼각형의 외심과 내심이 이루는 각 ────────────────

const isoscelesCenters = entry(
  "삼각형의 내심",
  "M2-048",
  "이등변삼각형의 외심과 내심이 이루는 각",
  (rng) => {
    const mode = intBetween(rng, 0, 4);
    const apexA = pick(rng, [28, 32, 36, 40, 44, 48, 52, 68, 72, 76, 80]);
    const t = apexA / 2;
    const base = 90 - t;
    const half = base / 2;
    const d = Math.abs(t - half);
    const sharp = apexA < 60;
    const A = apexByAngles(1, base, base);
    const B: XY = [0, 0];
    const C: XY = [1, 0];
    const pts: Record<string, XY> = {
      A,
      B,
      C,
      O: circumcenter(A, B, C),
      I: incenter(A, B, C),
    };
    const figure = (angles: Record<string, string>) =>
      draw(pts, "AB BC CA BO BI", {
        dots: "OI",
        ticks: { AB: 1, CA: 1 },
        angles,
      });
    const head = `그림과 같이 $${bar("AB")}=${bar("AC")}$인 이등변삼각형 $ABC$에서 두 점 $O$, $I$는 각각 $${tri("ABC")}$의 외심과 내심이다.`;
    // ∠OBI = ∠ABI-∠ABO (꼭지각이 60°보다 작을 때) 또는 그 반대
    const diff = sharp
      ? `$\\angle OBI=\\angle ABI-\\angle OBA=${deg(half)}-${deg(t)}=${deg(d)}$이다.`
      : `$\\angle OBI=\\angle OBA-\\angle ABI=${deg(t)}-${deg(half)}=${deg(d)}$이다.`;
    if (mode === 0) {
      return {
        difficulty: "심화중",
        content: `${head} ${ang("OBA", t)}일 때, $\\angle OBI$의 크기를 구하시오.`,
        answer: `$${deg(d)}$`,
        solution: lines(
          `$${bar("OA")}=${bar("OB")}$이므로 $\\angle OAB=\\angle OBA=${deg(t)}$이다.`,
          `이등변삼각형의 외심은 꼭지각의 이등분선 위에 있으므로 $\\angle A=2\\times${deg(t)}=${deg(apexA)}$이다.`,
          `$\\angle ABC=\\dfrac{1}{2}\\times(${deg(180)}-${deg(apexA)})=${deg(base)}$이다.`,
          `점 $I$가 내심이므로 $\\angle ABI=\\dfrac{1}{2}\\times${deg(base)}=${deg(half)}$이다.`,
          `따라서 ${diff}`,
        ),
        facts: { mode, given: t, x: d },
        figureSpec: figure({}),
      };
    }
    if (mode === 1) {
      return {
        difficulty: "심화중",
        content: `${head} ${ang("A", apexA)}일 때, $\\angle OBI$의 크기를 구하시오.`,
        answer: `$${deg(d)}$`,
        solution: lines(
          `$\\angle ABC=\\dfrac{1}{2}\\times(${deg(180)}-${deg(apexA)})=${deg(base)}$이다.`,
          `점 $I$가 내심이므로 $\\angle ABI=\\dfrac{1}{2}\\times${deg(base)}=${deg(half)}$이다.`,
          `이등변삼각형의 외심은 꼭지각의 이등분선 위에 있으므로 $\\angle OAB=\\dfrac{1}{2}\\times${deg(apexA)}=${deg(t)}$이다.`,
          `$${bar("OA")}=${bar("OB")}$이므로 $\\angle OBA=\\angle OAB=${deg(t)}$이다.`,
          `따라서 ${diff}`,
        ),
        facts: { mode, given: apexA, x: d },
        figureSpec: figure({ BAC: `${apexA}°` }),
      };
    }
    if (mode === 3) {
      return {
        difficulty: "심화중",
        content: `${head} ${ang("IBC", half)}일 때, $\\angle OBI$의 크기를 구하시오.`,
        answer: `$${deg(d)}$`,
        solution: lines(
          `점 $I$가 내심이므로 $\\angle ABI=\\angle IBC=${deg(half)}$이고 $\\angle ABC=2\\times${deg(half)}=${deg(base)}$이다.`,
          `$${bar("AB")}=${bar("AC")}$이므로 $\\angle A=${deg(180)}-2\\times${deg(base)}=${deg(apexA)}$이다.`,
          `이등변삼각형의 외심은 꼭지각의 이등분선 위에 있으므로 $\\angle OAB=\\dfrac{1}{2}\\times${deg(apexA)}=${deg(t)}$이다.`,
          `$${bar("OA")}=${bar("OB")}$이므로 $\\angle OBA=\\angle OAB=${deg(t)}$이다.`,
          `따라서 ${diff}`,
        ),
        facts: { mode, given: half, x: d },
        figureSpec: figure({}),
      };
    }
    if (mode === 4) {
      const obc = 90 - apexA;
      return {
        difficulty: "심화중",
        content: `${head} ${ang("OBC", obc)}일 때, $\\angle OBI$의 크기를 구하시오.`,
        answer: `$${deg(d)}$`,
        solution: lines(
          `$${bar("OB")}=${bar("OC")}$이므로 $\\angle OCB=\\angle OBC=${deg(obc)}$이고 $\\angle BOC=${deg(180)}-2\\times${deg(obc)}=${deg(2 * apexA)}$이다.`,
          `점 $O$가 외심이므로 $\\angle A=\\dfrac{1}{2}\\angle BOC=${deg(apexA)}$이다.`,
          `$\\angle ABC=\\dfrac{1}{2}\\times(${deg(180)}-${deg(apexA)})=${deg(base)}$이고 점 $I$가 내심이므로 $\\angle IBC=\\dfrac{1}{2}\\times${deg(base)}=${deg(half)}$이다.`,
          sharp
            ? `따라서 $\\angle OBI=\\angle OBC-\\angle IBC=${deg(obc)}-${deg(half)}=${deg(d)}$이다.`
            : `따라서 $\\angle OBI=\\angle IBC-\\angle OBC=${deg(half)}-${deg(obc)}=${deg(d)}$이다.`,
        ),
        facts: { mode, given: obc, x: d },
        figureSpec: figure({}),
      };
    }
    // ∠OBI 에서 ∠A 를 되찾는다 — ∠A=a 라 하면 ∠OBA=a/2, ∠ABI=45°-a/4
    const lhs = sharp
      ? `\\left(${deg(45)}-\\dfrac{1}{4}a\\right)-\\dfrac{1}{2}a=${deg(d)}`
      : `\\dfrac{1}{2}a-\\left(${deg(45)}-\\dfrac{1}{4}a\\right)=${deg(d)}`;
    return {
      difficulty: "심화상",
      content: `${head} $\\angle A${sharp ? "<" : ">"}${deg(60)}$이고 ${ang("OBI", d)}일 때, $\\angle A$의 크기를 구하시오.`,
      answer: `$${deg(apexA)}$`,
      solution: lines(
        `$\\angle A=a$라 하면 이등변삼각형의 외심은 꼭지각의 이등분선 위에 있고 $${bar("OA")}=${bar("OB")}$이므로 $\\angle OBA=\\angle OAB=\\dfrac{1}{2}a$이다.`,
        `$\\angle ABC=\\dfrac{1}{2}(${deg(180)}-a)$이고 점 $I$가 내심이므로 $\\angle ABI=\\dfrac{1}{4}(${deg(180)}-a)=${deg(45)}-\\dfrac{1}{4}a$이다.`,
        `$a${sharp ? "<" : ">"}${deg(60)}$이면 $\\angle OBA${sharp ? "<" : ">"}\\angle ABI$이므로 $${lhs}$이다.`,
        sharp
          ? `$\\dfrac{3}{4}a=${deg(45 - d)}$이므로 $\\angle A=${deg(apexA)}$이다.`
          : `$\\dfrac{3}{4}a=${deg(45 + d)}$이므로 $\\angle A=${deg(apexA)}$이다.`,
      ),
      facts: { mode, given: d, x: apexA },
      figureSpec: figure({}),
    };
  },
);

// ── M2-055 닮은 삼각형 그림에서 변의 길이 구하기 ─────────────────

/** 세 변 — 어느 두 변도 같지 않고 세 각이 고르다. */
function scalene(rng: Rng, lo: number, hi: number) {
  return attempt(2000, () => {
    const a = intBetween(rng, lo, hi);
    const b = intBetween(rng, lo, hi);
    const c = intBetween(rng, lo, hi);
    const cos = (p: number, q: number, r: number) =>
      (q * q + r * r - p * p) / (2 * q * r);
    const cs = [cos(a, b, c), cos(b, c, a), cos(c, a, b)];
    const distinct = new Set([a, b, c]).size === 3;
    return distinct && cs.every((v) => v > 0.05 && v < 0.82)
      ? { a, b, c }
      : null;
  });
}

const findSimilar = entry(
  "삼각형의 닮음 조건",
  "M2-055",
  "닮은 삼각형 그림에서 변의 길이 구하기",
  (rng) => {
    const mode = intBetween(rng, 0, 3);
    const c = (t: number | string) => `${t} cm`;
    if (mode === 0) {
      // 공통각 A, AB:AE=AC:AD — △ABC∽△AED
      const { side, m, n, g } = attempt(3000, () => {
        const s = scalene(rng, 6, 20);
        const scale = Math.min(200 / s.a, 165 / apex(s.a, s.c, s.b)[1]) * 1.25;
        const [nn, mm] = pick(rng, [
          [1, 2],
          [2, 3],
          [3, 5],
        ] as const);
        const [ad, ae, de] = [
          (s.b * nn) / mm,
          (s.c * nn) / mm,
          (s.a * nn) / mm,
        ];
        const ok =
          [ad, ae, de].every(isInt) &&
          // 짧은 토막에는 치수와 점 이름이 함께 들어갈 자리가 없다.
          Math.min(ad, ae) * scale >= 68 &&
          Math.min(s.c - ad, s.b - ae) * scale >= 40 &&
          Math.abs(s.b - s.c) >= 2;
        return ok ? { side: s, m: mm, n: nn, g: { ad, ae, de } } : null;
      });
      const { a, b, c: ab } = side;
      const A = apex(a, ab, b);
      const B: XY = [0, 0];
      const C: XY = [a, 0];
      return {
        difficulty: "응용",
        content: `그림에서 ${len("AB", ab)}, ${len("AC", b)}일 때, $x$의 값을 구하시오.`,
        answer: `$${a}$`,
        solution: lines(
          `$${tri("ABC")}$와 $${tri("AED")}$에서 $\\angle A$는 공통이고, $${bar("AB")}:${bar("AE")}=${ab}:${g.ae}=${m}:${n}$, $${bar("AC")}:${bar("AD")}=${b}:${g.ad}=${m}:${n}$이다.`,
          `따라서 $${tri("ABC")}\\sim${tri("AED")}$ (SAS 닮음)이다.`,
          `$${bar("BC")}:${bar("ED")}=${m}:${n}$에서 $x:${g.de}=${m}:${n}$이므로 $x=${a}$이다.`,
        ),
        facts: { mode, x: a },
        figureSpec: draw(
          { A, B, C, D: lerp(A, B, g.ad / ab), E: lerp(A, C, g.ae / b) },
          "AB BC CA DE",
          {
            size: 1.25,
            place: { D: "W", E: "E" },
            dims: {
              // AB · AC 는 발문이 말한다 — 두 변에 치수를 둘씩 달면 D · E 가 앉을 자리가 없다.
              AD: c(g.ad),
              AE: c(g.ae),
              DE: c(g.de),
              BC: c("x"),
            },
          },
        ),
      };
    }
    if (mode === 1) {
      // 공통각 C, AC²=CD·CB — △ABC∽△DAC
      const v = attempt(3000, () => {
        const [m, n] = pick(rng, [
          [2, 1],
          [3, 2],
          [4, 3],
          [5, 3],
        ] as const);
        const k = intBetween(rng, 1, 5);
        const t = intBetween(rng, 2, 8);
        const [cb, ca, cd] = [k * m * m, k * m * n, k * n * n];
        const [ab, ad] = [m * t, n * t];
        const ok =
          cb <= 32 &&
          cd >= 3 &&
          cb - cd >= 3 &&
          ab > (cb - ca) * 1.3 &&
          ab < (cb + ca) * 0.82 &&
          ab !== cb &&
          ab !== ca &&
          ad !== cd;
        return ok ? { m, n, cb, ca, cd, ab, ad } : null;
      });
      return {
        difficulty: "응용",
        // 안쪽 선분 AD 는 치수가 들어갈 자리가 좁아 발문이 값을 말한다.
        content: `그림에서 ${len("AD", v.ad)}일 때, $x$의 값을 구하시오.`,
        answer: `$${v.ab}$`,
        solution: lines(
          `$${bar("BC")}=${v.cb - v.cd}+${v.cd}=${v.cb}\\,(\\mathrm{cm})$이다.`,
          `$${tri("ABC")}$와 $${tri("DAC")}$에서 $\\angle C$는 공통이고, $${bar("BC")}:${bar("AC")}=${v.cb}:${v.ca}=${v.m}:${v.n}$, $${bar("AC")}:${bar("DC")}=${v.ca}:${v.cd}=${v.m}:${v.n}$이다.`,
          `따라서 $${tri("ABC")}\\sim${tri("DAC")}$ (SAS 닮음)이다.`,
          `$${bar("AB")}:${bar("DA")}=${v.m}:${v.n}$에서 $x:${v.ad}=${v.m}:${v.n}$이므로 $x=${v.ab}$이다.`,
        ),
        facts: { mode, x: v.ab },
        figureSpec: draw(
          {
            A: apex(v.cb, v.ab, v.ca),
            B: [0, 0],
            C: [v.cb, 0],
            D: [v.cb - v.cd, 0],
          },
          "AB BC CA AD",
          {
            dims: {
              AB: c("x"),
              AC: c(v.ca),
              BD: c(v.cb - v.cd),
              DC: c(v.cd),
            },
          },
        ),
      };
    }
    if (mode === 2) {
      // 맞꼭지각 — OA:OD=OB:OC, △OAB∽△ODC
      const v = attempt(3000, () => {
        const s = scalene(rng, 4, 14);
        const [m, n] = pick(rng, [
          [2, 3],
          [3, 4],
          [3, 2],
          [4, 3],
          [2, 1],
        ] as const);
        const [od, oc, dc] = [(s.b * n) / m, (s.c * n) / m, (s.a * n) / m];
        return [od, oc, dc].every(isInt) && Math.abs(s.b - s.c) >= 2
          ? { ab: s.a, oa: s.b, ob: s.c, od, oc, dc, m, n }
          : null;
      });
      // O 를 원점에 두고 A·C, B·D 가 각각 한 직선 위에 있다.
      const w =
        Math.acos((v.oa ** 2 + v.ob ** 2 - v.ab ** 2) / (2 * v.oa * v.ob)) /
        RAD;
      return {
        difficulty: "응용",
        // 교점에 모인 네 토막은 치수끼리 부딪쳐 빠질 수 있다 — 발문이 값을 말한다.
        content: `그림에서 점 $O$는 $${bar("AC")}$와 $${bar("BD")}$의 교점이다. ${len("OA", v.oa)}, ${len("OB", v.ob)}, ${len("OC", v.oc)}, ${len("OD", v.od)}일 때, $x$의 값을 구하시오.`,
        answer: `$${v.dc}$`,
        solution: lines(
          `$${tri("OAB")}$와 $${tri("ODC")}$에서 $\\angle AOB=\\angle DOC$ (맞꼭지각)이다.`,
          `$${bar("OA")}:${bar("OD")}=${v.oa}:${v.od}=${v.m}:${v.n}$, $${bar("OB")}:${bar("OC")}=${v.ob}:${v.oc}=${v.m}:${v.n}$이다.`,
          `따라서 $${tri("OAB")}\\sim${tri("ODC")}$ (SAS 닮음)이다.`,
          `$${bar("AB")}:${bar("DC")}=${v.m}:${v.n}$에서 $${v.ab}:x=${v.m}:${v.n}$이므로 $x=${v.dc}$이다.`,
        ),
        facts: { mode, x: v.dc },
        figureSpec: draw(
          {
            A: polar(v.oa, 180 - w / 2),
            B: polar(v.ob, 180 + w / 2),
            C: polar(v.oc, -w / 2),
            D: polar(v.od, w / 2),
            O: [0, 0],
          },
          "AC BD AB CD",
          {
            dims: {
              AB: c(v.ab),
              CD: c("x"),
            },
          },
        ),
      };
    }
    // 두 각 — ∠ABC=∠AED, 공통각 A. AB:AE=BC:ED
    const v = attempt(3000, () => {
      const s = scalene(rng, 6, 18);
      const [m, n] = pick(rng, [
        [2, 1],
        [3, 2],
        [5, 3],
        [4, 3],
      ] as const);
      const [ae, ad, de] = [(s.c * n) / m, (s.b * n) / m, (s.a * n) / m];
      const ok =
        [ae, de].every(isInt) &&
        ad < s.c * 0.85 &&
        ae < s.b * 0.85 &&
        Math.abs(s.b - s.c) >= 2;
      return ok ? { bc: s.a, ac: s.b, ab: s.c, ae, ad, de, m, n } : null;
    });
    const A = apex(v.bc, v.ab, v.ac);
    const B: XY = [0, 0];
    const C: XY = [v.bc, 0];
    return {
      difficulty: "응용",
      content:
        "그림에서 $\\angle ABC=\\angle AED$이고 $\\overline{AB}=x\\,\\mathrm{cm}$일 때, $x$의 값을 구하시오.",
      answer: `$${v.ab}$`,
      solution: lines(
        `$${tri("ABC")}$와 $${tri("AED")}$에서 $\\angle A$는 공통이고 $\\angle ABC=\\angle AED$이다.`,
        `따라서 $${tri("ABC")}\\sim${tri("AED")}$ (AA 닮음)이다.`,
        `닮음비는 $${bar("BC")}:${bar("ED")}=${v.bc}:${v.de}=${v.m}:${v.n}$이다.`,
        `$${bar("AB")}:${bar("AE")}=${v.m}:${v.n}$에서 $x:${v.ae}=${v.m}:${v.n}$이므로 $x=${v.ab}$이다.`,
      ),
      facts: { mode, x: v.ab },
      figureSpec: draw(
        { A, B, C, D: lerp(A, B, v.ad / v.ab), E: lerp(A, C, v.ae / v.ac) },
        "AB BC CA DE",
        {
          size: 1.25,
          place: { D: "W", E: "E" },
          arcs: { ABC: 1, AED: 1 },
          // AB=x 는 발문이 말한다 — 긴 치수선을 빼야 D 가 제 점 곁에 앉는다.
          dims: { AE: c(v.ae), DE: c(v.de), BC: c(v.bc) },
        },
      ),
    };
  },
);

// ── M2-060 · M2-071 내접원 ───────────────────────────────────

/** 꼭짓점 A, B, C 에서 접점까지의 길이가 `p` · `q` · `r` 인 삼각형과 내접원. */
function incircle(p: number, q: number, r: number, segs = "AB BC CA"): Fig {
  const B: XY = [0, 0];
  const C: XY = [q + r, 0];
  const A = apex(q + r, p + q, p + r);
  return draw(
    {
      A,
      B,
      C,
      I: incenter(A, B, C),
      D: lerp(A, B, p / (p + q)),
      E: [q, 0],
      F: lerp(A, C, p / (p + r)),
    },
    segs,
    { dots: "I", circle: ["I", "E"] },
  );
}

/** 접점까지의 세 길이 — 서로 다르고 직각삼각형이 아니며 너무 납작하지 않다. */
function tangentLengths(rng: Rng, lo: number, hi: number) {
  return attempt(2000, () => {
    const p = intBetween(rng, lo, hi);
    const q = intBetween(rng, lo, hi);
    const r = intBetween(rng, lo, hi);
    const [x, y, z] = [p + q, q + r, r + p].sort((a, b) => a - b);
    if (x === undefined || y === undefined || z === undefined) return null;
    return new Set([p, q, r]).size === 3 && x * x + y * y !== z * z
      ? { p, q, r }
      : null;
  });
}

/** 세 변과 내접원의 반지름 — 넓이가 정수인 삼각형 [AB, BC, CA, r]. */
const HERON = [
  [13, 14, 15, 4],
  [17, 25, 26, 6],
  [25, 28, 17, 6],
  [20, 42, 34, 7],
  [26, 30, 28, 8],
  [13, 15, 14, 4],
  [26, 25, 17, 6],
  [28, 30, 26, 8],
  [34, 42, 20, 7],
] as const;

const incirclePerimeter = entry(
  "삼각형의 내심",
  "M2-060",
  "내심을 이용한 둘레와 넓이",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    const head = `그림에서 점 $I$는 $${tri("ABC")}$의 내심이고, 세 점 $D$, $E$, $F$는 각각 내접원과 $${bar("AB")}$, $${bar("BC")}$, $${bar("CA")}$의 접점이다.`;
    const equal = `내심에서 세 변까지의 거리가 같아 $${tri("IAD")}\\equiv${tri("IAF")}$, $${tri("IBD")}\\equiv${tri("IBE")}$, $${tri("ICE")}\\equiv${tri("ICF")}$이므로 $${bar("AD")}=${bar("AF")}$, $${bar("BD")}=${bar("BE")}$, $${bar("CE")}=${bar("CF")}$이다.`;
    if (mode === 0) {
      const { p, q, r } = tangentLengths(rng, 3, 10);
      const halfStep = rng() < 0.4 ? 0.5 : 0;
      const z = r + halfStep;
      const sum = p + q + z;
      return {
        difficulty: "응용",
        content: `${head} ${len("AF", p)}, ${len("BD", q)}, ${len("CE", z)}일 때, $${tri("ABC")}$의 둘레의 길이를 구하시오.`,
        answer: cm(2 * sum),
        solution: lines(
          equal,
          `$${bar("AD")}=${p}\\,\\mathrm{cm}$, $${bar("BE")}=${q}\\,\\mathrm{cm}$, $${bar("CF")}=${z}\\,\\mathrm{cm}$이다.`,
          `둘레에는 세 길이가 각각 두 번씩 들어 있다.`,
          `따라서 $${tri("ABC")}$의 둘레의 길이는 $2\\times(${p}+${q}+${z})=${2 * sum}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, p, q, z, x: 2 * sum },
        figureSpec: incircle(p, q, z),
      };
    }
    if (mode === 1) {
      const { p, q, r } = tangentLengths(rng, 3, 11);
      return {
        difficulty: "심화하",
        content: `${head} ${len("AB", p + q)}, ${len("CE", r)}일 때, $${tri("ABC")}$의 둘레의 길이를 구하시오.`,
        answer: cm(2 * (p + q + r)),
        solution: lines(
          equal,
          `$${bar("BE")}+${bar("AF")}=${bar("BD")}+${bar("AD")}=${bar("AB")}=${p + q}\\,(\\mathrm{cm})$이다.`,
          `$${bar("CF")}=${bar("CE")}=${r}\\,(\\mathrm{cm})$이다.`,
          `따라서 $${tri("ABC")}$의 둘레의 길이는 $2\\times(${p + q}+${r})=${2 * (p + q + r)}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, p, q, r, x: 2 * (p + q + r) },
        figureSpec: incircle(p, q, r),
      };
    }
    const [ab, bc, ca, r] = pick(rng, HERON);
    const s = (ab + bc + ca) / 2;
    const [p, q, z] = [s - bc, s - ca, s - ab];
    return {
      difficulty: "심화하",
      content: `${head} ${len("AF", p)}, ${len("BD", q)}, ${len("CE", z)}이고 내접원의 반지름의 길이가 ${cm(r)}일 때, $${tri("ABC")}$의 넓이를 구하시오.`,
      answer: cm2(s * r),
      solution: lines(
        equal,
        `$${tri("ABC")}$의 둘레의 길이는 $2\\times(${p}+${q}+${z})=${2 * s}\\,(\\mathrm{cm})$이다.`,
        `$${tri("ABC")}=${tri("IAB")}+${tri("IBC")}+${tri("ICA")}$이고 세 삼각형의 높이는 모두 내접원의 반지름의 길이와 같다.`,
        `따라서 $${tri("ABC")}=\\dfrac{1}{2}\\times${r}\\times${2 * s}=${s * r}\\,(\\mathrm{cm}^2)$이다.`,
      ),
      facts: { mode, p, q, z, r, x: s * r },
      figureSpec: incircle(p, q, z),
    };
  },
);

const tangentPiece = entry(
  "삼각형의 내심",
  "M2-071",
  "내접원 접점까지의 길이 구하기",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    const { p, q, r } = tangentLengths(rng, 2, 10);
    const [ab, bc, ca] = [p + q, q + r, r + p];
    const head = `그림에서 원 $I$는 $${tri("ABC")}$의 내접원이고, 세 점 $D$, $E$, $F$는 각각 $${bar("AB")}$, $${bar("BC")}$, $${bar("CA")}$의 접점이다.`;
    const figureSpec = incircle(p, q, r);
    if (mode === 0) {
      const ask = pick(rng, ["AD", "BE", "CF"] as const);
      const x = ask === "AD" ? p : ask === "BE" ? q : r;
      const [one, two, rest] =
        ask === "AD"
          ? [ab, ca, bc]
          : ask === "BE"
            ? [ab, bc, ca]
            : [ca, bc, ab];
      const left =
        ask === "AD"
          ? ["BE", "CE"]
          : ask === "BE"
            ? ["AF", "CF"]
            : ["AD", "BD"];
      const side = ask === "AD" ? "BC" : ask === "BE" ? "CA" : "AB";
      return {
        difficulty: "심화하",
        content: `${head} ${len("AB", ab)}, ${len("BC", bc)}, ${len("CA", ca)}일 때, $${bar(ask)}$의 길이를 구하시오.`,
        answer: cm(x),
        solution: lines(
          `한 꼭짓점에서 내접원의 두 접점까지의 길이는 같으므로 $${bar("AD")}=${bar("AF")}$, $${bar("BD")}=${bar("BE")}$, $${bar("CE")}=${bar("CF")}$이다.`,
          `$${bar(ask)}=x\\,\\mathrm{cm}$라 하면 나머지 두 접점까지의 길이는 $(${one}-x)\\,\\mathrm{cm}$, $(${two}-x)\\,\\mathrm{cm}$이다.`,
          `$${bar(side)}=${left.map(bar).join("+")}$이므로 $(${one}-x)+(${two}-x)=${rest}$이다.`,
          `$2x=${one + two - rest}$에서 $x=${x}$이므로 $${bar(ask)}=${x}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, ab, bc, ca, x },
        figureSpec,
      };
    }
    if (mode === 1) {
      return {
        difficulty: "응용",
        content: `${head} ${len("BC", bc)}, ${len("CA", ca)}, ${len("CE", r)}일 때, $${bar("AB")}$의 길이를 구하시오.`,
        answer: cm(ab),
        solution: lines(
          `한 꼭짓점에서 내접원의 두 접점까지의 길이는 같다.`,
          `$${bar("BD")}=${bar("BE")}=${bc}-${r}=${q}\\,(\\mathrm{cm})$이다.`,
          `$${bar("CF")}=${bar("CE")}=${r}\\,(\\mathrm{cm})$이므로 $${bar("AD")}=${bar("AF")}=${ca}-${r}=${p}\\,(\\mathrm{cm})$이다.`,
          `따라서 $${bar("AB")}=${bar("AD")}+${bar("BD")}=${p}+${q}=${ab}\\,(\\mathrm{cm})$이다.`,
        ),
        facts: { mode, bc, ca, r, x: ab },
        figureSpec,
      };
    }
    const whole = 2 * (p + q + r);
    return {
      difficulty: "심화하",
      content: `${head} $${tri("ABC")}$의 둘레의 길이가 ${cm(whole)}이고 ${len("AD", p)}일 때, $${bar("BC")}$의 길이를 구하시오.`,
      answer: cm(bc),
      solution: lines(
        `한 꼭짓점에서 내접원의 두 접점까지의 길이는 같으므로 $${bar("AF")}=${bar("AD")}=${p}\\,(\\mathrm{cm})$이다.`,
        `$${bar("BD")}=${bar("BE")}$, $${bar("CF")}=${bar("CE")}$이므로 $${bar("BD")}+${bar("CF")}=${bar("BE")}+${bar("CE")}=${bar("BC")}$이다.`,
        `둘레의 길이는 $2${bar("AD")}+2${bar("BC")}$이므로 $2\\times${p}+2${bar("BC")}=${whole}$이다.`,
        `따라서 $${bar("BC")}=\\dfrac{1}{2}\\times(${whole}-${2 * p})=${bc}\\,(\\mathrm{cm})$이다.`,
      ),
      facts: { mode, whole, p, x: bc },
      figureSpec,
    };
  },
);

// ── M2-061 외심·내심 연장선이 만드는 각 ──────────────────────────

const centerLines = entry(
  "삼각형의 내심",
  "M2-061",
  "외심·내심 연장선이 만드는 각",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    // p=∠BAD, q=∠EAC
    const { p, q } = attempt(400, () => {
      const u = intBetween(rng, 16, 30);
      const v = u + intBetween(rng, 9, 16);
      return 2 * v <= 86 && 90 - 2 * v + u >= 28 ? { p: u, q: v } : null;
    });
    const C0 = 90 - p;
    const B0 = 180 - 2 * q - C0;
    const ade = 90 + 2 * p - 2 * q;
    const B: XY = [0, 0];
    const C: XY = [1, 0];
    const A = apexByAngles(1, B0, C0);
    const O = circumcenter(A, B, C);
    const I = incenter(A, B, C);
    const figureSpec = draw(
      { A, B, C, O, I, D: meet(A, O, B, C), E: meet(A, I, B, C) },
      "AB BC CA AD AE",
      { dots: "OI" },
    );
    const head = `그림에서 두 점 $O$, $I$는 각각 $${tri("ABC")}$의 외심과 내심이고, 두 점 $D$, $E$는 각각 $${bar("AO")}$, $${bar("AI")}$의 연장선과 $${bar("BC")}$의 교점이다.`;
    const outer = `$${bar("OB")}$를 그으면 $${tri("OAB")}$는 이등변삼각형이므로 $\\angle AOB=${deg(180)}-2\\times${deg(p)}=${deg(180 - 2 * p)}$이다.`;
    const atC = `$\\angle C=\\dfrac{1}{2}\\angle AOB=${deg(C0)}$이다.`;
    if (mode === 2) {
      return {
        difficulty: "심화상",
        content: `${head} ${ang("BAD", p)}, ${ang("ADE", ade)}일 때, $\\angle EAC$의 크기를 구하시오.`,
        answer: `$${deg(q)}$`,
        solution: lines(
          outer,
          atC,
          `$${tri("ADC")}$에서 $\\angle DAC=${deg(180)}-${deg(ade)}-${deg(C0)}=${deg(2 * q - p)}$이다.`,
          `$\\angle BAC=\\angle BAD+\\angle DAC=${deg(p)}+${deg(2 * q - p)}=${deg(2 * q)}$이다.`,
          `점 $I$가 내심이므로 $\\angle EAC=\\dfrac{1}{2}\\times${deg(2 * q)}=${deg(q)}$이다.`,
        ),
        facts: { mode, p, ade, x: q },
        figureSpec,
      };
    }
    const dae = q - p;
    const inner = `점 $I$가 내심이므로 $\\angle BAE=\\angle EAC=${deg(q)}$이고, $\\angle DAE=${deg(q)}-${deg(p)}=${deg(dae)}$이다.`;
    return {
      difficulty: "심화중",
      content: `${head} ${ang("BAD", p)}, ${ang("EAC", q)}일 때, $\\angle ${mode === 0 ? "ADE" : "AED"}$의 크기를 구하시오.`,
      answer: `$${deg(mode === 0 ? ade : 180 - ade - dae)}$`,
      solution:
        mode === 0
          ? lines(
              inner,
              outer,
              atC,
              `$\\angle DAC=\\angle DAE+\\angle EAC=${deg(dae)}+${deg(q)}=${deg(dae + q)}$이다.`,
              `$${tri("ADC")}$에서 $\\angle ADE=${deg(180)}-${deg(dae + q)}-${deg(C0)}=${deg(ade)}$이다.`,
            )
          : lines(
              `점 $I$가 내심이므로 $\\angle BAC=2\\times${deg(q)}=${deg(2 * q)}$이다.`,
              outer,
              atC,
              `$\\angle AED$는 $${tri("AEC")}$의 한 외각이므로 $\\angle AED=\\angle EAC+\\angle C$이다.`,
              `따라서 $\\angle AED=${deg(q)}+${deg(C0)}=${deg(q + C0)}$이다.`,
            ),
      facts: { mode, p, q, x: mode === 0 ? ade : q + C0 },
      figureSpec,
    };
  },
);

// ── M2-063 평행사변형에서 각의 크기 구하기 ───────────────────────

const diagonalAngle = entry(
  "평행사변형의 성질",
  "M2-063",
  "평행사변형에서 각의 크기 구하기",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 2);
    // a=∠OCB, b=∠OBC
    const { a, b } = attempt(400, () => {
      const u = intBetween(rng, 34, 66);
      const v = intBetween(rng, 20, 36);
      return u - v >= 6 && u + v >= 62 && u + v <= 98 && u + v !== 90
        ? { a: u, b: v }
        : null;
    });
    const w = a + b;
    const B: XY = [0, 0];
    const C: XY = [1, 0];
    const O = apexByAngles(1, b, a);
    const pts: Record<string, XY> = {
      A: [2 * O[0] - 1, 2 * O[1]],
      B,
      C,
      D: [2 * O[0], 2 * O[1]],
      O,
    };
    // ∠BCO · ∠COD 의 값은 둘레가 좁아 옆 각의 값으로 읽힌다 — 호로만 나타낸다(값은 발문에 있다).
    const figure = (marks: Pick<FigOptions, "angles" | "arcs">) =>
      draw(pts, "AB BC CD DA AC BD", marks);
    const head =
      "그림과 같은 평행사변형 $ABCD$에서 두 대각선의 교점을 $O$라 하자.";
    const move = `$${bar("AD")}\\parallel${bar("BC")}$이므로 `;
    if (mode === 0) {
      return {
        difficulty: "응용",
        content: `${head} ${ang("BCO", a)}, ${ang("ADO", b)}일 때, $\\angle BOC$의 크기를 구하시오.`,
        answer: `$${deg(180 - w)}$`,
        solution: lines(
          `${move}$\\angle OBC=\\angle ADO=${deg(b)}$ (엇각)이다.`,
          `$${tri("OBC")}$의 두 각의 크기가 $${deg(b)}$, $${deg(a)}$이다.`,
          `따라서 $\\angle BOC=${deg(180)}-${deg(b)}-${deg(a)}=${deg(180 - w)}$이다.`,
        ),
        facts: { mode, a, b, x: 180 - w },
        figureSpec: figure({ arcs: { BCO: 1, ADO: 2 } }),
      };
    }
    if (mode === 1) {
      return {
        difficulty: "응용",
        content: `${head} ${ang("DAO", a)}, ${ang("OBC", b)}일 때, $\\angle AOB$의 크기를 구하시오.`,
        answer: `$${deg(w)}$`,
        solution: lines(
          `${move}$\\angle OCB=\\angle DAO=${deg(a)}$ (엇각)이다.`,
          `$\\angle AOB$는 $${tri("OBC")}$의 한 외각이다.`,
          `따라서 $\\angle AOB=\\angle OBC+\\angle OCB=${deg(b)}+${deg(a)}=${deg(w)}$이다.`,
        ),
        facts: { mode, a, b, x: w },
        figureSpec: figure({ angles: { DAO: `${a}°`, OBC: `${b}°` } }),
      };
    }
    return {
      difficulty: "응용",
      content: `${head} ${ang("COD", w)}, ${ang("ADO", b)}일 때, $\\angle BCO$의 크기를 구하시오.`,
      answer: `$${deg(a)}$`,
      solution: lines(
        `${move}$\\angle OBC=\\angle ADO=${deg(b)}$ (엇각)이다.`,
        `$\\angle COD$는 $${tri("OBC")}$의 한 외각이므로 $\\angle COD=\\angle OBC+\\angle BCO$이다.`,
        `$${deg(w)}=${deg(b)}+\\angle BCO$이므로 $\\angle BCO=${deg(a)}$이다.`,
      ),
      facts: { mode, w, b, x: a },
      figureSpec: figure({ arcs: { COD: 1, ADO: 2 } }),
    };
  },
);

// ── M2-073 평행사변형 변의 중점과 수선이 만드는 각 ───────────────

const midpointFoot = entry(
  "평행사변형의 성질",
  "M2-073",
  "평행사변형 변의 중점과 수선이 만드는 각",
  (rng): MidGapBody => {
    const mode = intBetween(rng, 0, 3);
    if (mode < 3) {
      // E 는 CD 의 중점, H 는 A 에서 BE 에 내린 수선의 발. BE 와 AD 의 연장선이 F 에서 만난다.
      const f = intBetween(rng, 19, 37);
      const A: XY = [0, 0];
      const D: XY = [1, 0];
      const F: XY = [2, 0];
      // 직사각형으로 보이지 않게 옆변을 기울인다.
      const B = attempt(200, () => {
        const reach =
          2 * Math.cos(f * RAD) * (1.14 + 0.02 * intBetween(rng, 0, 14));
        const p = polar(reach, 180 + f, F);
        return Math.abs(p[0]) >= 0.18 ? p : null;
      });
      const C: XY = [B[0] + 1, B[1]];
      const E = mid(C, D);
      const H = foot(A, B, E);
      const congruent = `$${bar("AD")}$와 $${bar("BE")}$의 연장선의 교점을 $F$라 하면 $${bar("DE")}=${bar("CE")}$, $\\angle DEF=\\angle CEB$ (맞꼭지각), $\\angle FDE=\\angle BCE$ (엇각)이므로 $${tri("DEF")}\\equiv${tri("CEB")}$ (ASA 합동)이다.`;
      const circle = `$${bar("DF")}=${bar("CB")}=${bar("AD")}$이므로 점 $D$는 직각삼각형 $AHF$의 빗변의 중점이고, $${bar("DH")}=${bar("DA")}=${bar("DF")}$이다.`;
      const head = `그림과 같은 평행사변형 $ABCD$에서 $${bar("CD")}$의 중점을 $E$, 점 $A$에서 $${bar("BE")}$에 내린 수선의 발을 $H$라 하자.`;
      const figureSpec = draw({ A, B, C, D, E, H }, "AB BC CD DA BE AH DH", {
        right: ["AHE"],
        angles:
          mode === 0
            ? { DAH: `${90 - f}°` }
            : mode === 1
              ? { HDA: `${2 * f}°` }
              : { EBC: `${f}°` },
      });
      if (mode === 0) {
        return {
          difficulty: "심화중",
          content: `${head} ${ang("DAH", 90 - f)}일 때, $\\angle DHE$의 크기를 구하시오.`,
          answer: `$${deg(f)}$`,
          solution: lines(
            congruent,
            circle,
            `$${tri("DAH")}$는 이등변삼각형이므로 $\\angle DHA=\\angle DAH=${deg(90 - f)}$이다.`,
            `$\\angle AHE=${deg(90)}$이므로 $\\angle DHE=${deg(90)}-${deg(90 - f)}=${deg(f)}$이다.`,
          ),
          facts: { mode, f, x: f },
          figureSpec,
        };
      }
      if (mode === 1) {
        return {
          difficulty: "심화중",
          content: `${head} ${ang("ADH", 2 * f)}일 때, $\\angle EBC$의 크기를 구하시오.`,
          answer: `$${deg(f)}$`,
          solution: lines(
            congruent,
            circle,
            `$${tri("DHF")}$는 이등변삼각형이고 $\\angle ADH$는 그 외각이므로 $\\angle DFH=\\dfrac{1}{2}\\times${deg(2 * f)}=${deg(f)}$이다.`,
            `$${bar("AF")}\\parallel${bar("BC")}$이므로 $\\angle EBC=\\angle DFH=${deg(f)}$ (엇각)이다.`,
          ),
          facts: { mode, f, x: f },
          figureSpec,
        };
      }
      return {
        difficulty: "심화중",
        content: `${head} ${ang("EBC", f)}일 때, $\\angle ADH$의 크기를 구하시오.`,
        answer: `$${deg(2 * f)}$`,
        solution: lines(
          congruent,
          circle,
          `$${bar("AF")}\\parallel${bar("BC")}$이므로 $\\angle DFH=\\angle EBC=${deg(f)}$ (엇각)이다.`,
          `$${tri("DHF")}$는 이등변삼각형이고 $\\angle ADH$는 그 외각이므로 $\\angle ADH=2\\times${deg(f)}=${deg(2 * f)}$이다.`,
        ),
        facts: { mode, f, x: 2 * f },
        figureSpec,
      };
    }
    // E 는 AD 의 중점, H 는 B 에서 CE 에 내린 수선의 발. BA 와 CE 의 연장선이 F 에서 만난다.
    const c = intBetween(rng, 14, 32);
    // 먼저 F 를 원점에 두고 그린 뒤 BC 가 가로가 되게 돌린다. 직사각형으로 보이는 것은 거른다.
    const B0 = polar(2, 0);
    const C0 = attempt(200, () => {
      const reach =
        2 * Math.cos(c * RAD) * (1.12 + 0.02 * intBetween(rng, 0, 12));
      const p = polar(reach, c);
      const lean = (2 - p[0]) / Math.hypot(2 - p[0], p[1]);
      return Math.abs(lean) >= 0.18 ? p : null;
    });
    const turn = -Math.atan2(C0[1] - B0[1], C0[0] - B0[0]) / RAD;
    const flat = (p: XY): XY =>
      polar(Math.hypot(p[0], p[1]), Math.atan2(p[1], p[0]) / RAD + turn);
    const [f1, b1, c1] = [flat([0, 0]), flat(B0), flat(C0)];
    const a1 = mid(f1, b1);
    const e1 = mid(f1, c1);
    const d1: XY = [a1[0] + c1[0] - b1[0], a1[1]];
    return {
      difficulty: "심화중",
      content: `그림과 같은 평행사변형 $ABCD$에서 $${bar("AD")}$의 중점을 $E$, 점 $B$에서 $${bar("CE")}$에 내린 수선의 발을 $H$라 하자. ${ang("ECD", c)}일 때, $\\angle BAH$의 크기를 구하시오.`,
      answer: `$${deg(2 * c)}$`,
      solution: lines(
        `$${bar("BA")}$와 $${bar("CE")}$의 연장선의 교점을 $F$라 하면 $${bar("AE")}=${bar("DE")}$, $\\angle AEF=\\angle DEC$ (맞꼭지각), $\\angle FAE=\\angle CDE$ (엇각)이므로 $${tri("AEF")}\\equiv${tri("DEC")}$ (ASA 합동)이다.`,
        `$${bar("AF")}=${bar("DC")}=${bar("AB")}$이므로 점 $A$는 직각삼각형 $BHF$의 빗변의 중점이고, $${bar("AH")}=${bar("AF")}=${bar("AB")}$이다.`,
        `$${bar("BF")}\\parallel${bar("DC")}$이므로 $\\angle AFH=\\angle ECD=${deg(c)}$ (엇각)이다.`,
        `$${tri("AHF")}$는 이등변삼각형이고 $\\angle BAH$는 그 외각이므로 $\\angle BAH=2\\times${deg(c)}=${deg(2 * c)}$이다.`,
      ),
      facts: { mode, c, x: 2 * c },
      figureSpec: draw(
        { A: a1, B: b1, C: c1, D: d1, E: e1, H: foot(b1, c1, e1) },
        "AB BC CD DA CE BH AH",
        // ∠ECD 의 값은 H 의 직각 표시와 겹쳐 발문에만 둔다.
        { right: ["BHC"] },
      ),
    };
  },
);

// ── M2-074 무게중심과 작은 삼각형으로 넓이 구하기 ────────────────

const centroidArea = entry(
  "삼각형의 무게중심",
  "M2-074",
  "무게중심과 작은 삼각형으로 넓이 구하기",
  (rng) => {
    const mode = intBetween(rng, 0, 3);
    const s = intBetween(rng, 2, 12);
    const { A, B, C, G } = medianTriangle(rng, 10);
    const inner = mode < 3; // 작은 삼각형이 GDE 인가(아니면 ADE)
    const figureSpec = draw(
      { A, B, C, D: mid(A, B), E: mid(A, C), G },
      "AB BC CA BE CD DE",
    );
    const head = `그림에서 점 $G$는 $${tri("ABC")}$의 두 중선 $${bar("BE")}$, $${bar("CD")}$의 교점이다.`;
    const toBE = [
      `점 $G$는 무게중심이므로 $${bar("CG")}:${bar("GD")}=2:1$이고, $${tri("GEC")}=2${tri("GDE")}=2\\times${s}=${2 * s}\\,(\\mathrm{cm}^2)$이다.`,
      `$${bar("BG")}:${bar("GE")}=2:1$이므로 $${tri("GBC")}=2${tri("GEC")}=2\\times${2 * s}=${4 * s}\\,(\\mathrm{cm}^2)$이다.`,
    ];
    if (mode === 0) {
      return {
        difficulty: "응용",
        content: `${head} $${tri("GDE")}$의 넓이가 ${cm2(s)}일 때, $${tri("ABC")}$의 넓이를 구하시오.`,
        answer: cm2(12 * s),
        solution: lines(
          ...toBE,
          `점 $G$가 무게중심이므로 $${tri("GAB")}=${tri("GBC")}=${tri("GCA")}$이다.`,
          `따라서 $${tri("ABC")}=3${tri("GBC")}=3\\times${4 * s}=${12 * s}\\,(\\mathrm{cm}^2)$이다.`,
        ),
        facts: { mode, given: s, x: 12 * s },
        figureSpec,
      };
    }
    if (mode === 1) {
      return {
        difficulty: "응용",
        content: `${head} $${tri("GDE")}$의 넓이가 ${cm2(s)}일 때, 사각형 $ADGE$의 넓이를 구하시오.`,
        answer: cm2(4 * s),
        solution: lines(
          ...toBE,
          `중선에 의하여 나누어진 두 삼각형의 넓이는 같으므로 $${tri("ABE")}=${tri("DBC")}$이다.`,
          `두 삼각형에서 공통인 $${tri("DBG")}$를 빼면 사각형 $ADGE$의 넓이는 $${tri("GBC")}$의 넓이와 같다.`,
          `따라서 사각형 $ADGE$의 넓이는 $${4 * s}\\,\\mathrm{cm}^2$이다.`,
        ),
        facts: { mode, given: s, x: 4 * s },
        figureSpec,
      };
    }
    if (inner) {
      return {
        difficulty: "응용",
        content: `${head} $${tri("ABC")}$의 넓이가 ${cm2(12 * s)}일 때, $${tri("GDE")}$의 넓이를 구하시오.`,
        answer: cm2(s),
        solution: lines(
          `점 $G$가 무게중심이므로 $${tri("GBC")}=\\dfrac{1}{3}${tri("ABC")}=\\dfrac{1}{3}\\times${12 * s}=${4 * s}\\,(\\mathrm{cm}^2)$이다.`,
          `$${bar("BG")}:${bar("GE")}=2:1$이므로 $${tri("GEC")}=\\dfrac{1}{2}${tri("GBC")}=${2 * s}\\,(\\mathrm{cm}^2)$이다.`,
          `$${bar("CG")}:${bar("GD")}=2:1$이므로 $${tri("GDE")}=\\dfrac{1}{2}${tri("GEC")}=${s}\\,(\\mathrm{cm}^2)$이다.`,
        ),
        facts: { mode, given: 12 * s, x: s },
        figureSpec,
      };
    }
    return {
      difficulty: "심화하",
      content: `${head} $${tri("ADE")}$의 넓이가 ${cm2(3 * s)}일 때, $${tri("GBC")}$의 넓이를 구하시오.`,
      answer: cm2(4 * s),
      solution: lines(
        `두 점 $D$, $E$는 각각 $${bar("AB")}$, $${bar("AC")}$의 중점이므로 $${tri("ADE")}\\sim${tri("ABC")}$이고 닮음비는 $1:2$이다.`,
        `넓이의 비는 $1^2:2^2=1:4$이므로 $${tri("ABC")}=4\\times${3 * s}=${12 * s}\\,(\\mathrm{cm}^2)$이다.`,
        `점 $G$가 무게중심이므로 $${tri("GBC")}=\\dfrac{1}{3}${tri("ABC")}=\\dfrac{1}{3}\\times${12 * s}=${4 * s}\\,(\\mathrm{cm}^2)$이다.`,
      ),
      facts: { mode, given: 3 * s, x: 4 * s },
      figureSpec,
    };
  },
);

// ── M2-080 정삼각형 접기와 닮음 ──────────────────────────────────

/** (BD, BE, DE) — 끼인각이 60°인 세 정수 변. 정삼각형의 한 변은 BD+DE 다. */
const FOLDS = [
  [8, 5, 7],
  [8, 3, 7],
  [5, 8, 7],
  [3, 8, 7],
  [15, 7, 13],
  [15, 8, 13],
  [8, 15, 13],
] as const;

const foldEquilateral = entry(
  "삼각형의 닮음 조건",
  "M2-080",
  "정삼각형 접기와 닮음",
  (rng) => {
    const [p0, u0, q0] = pick(rng, FOLDS);
    const k = pick(rng, p0 + q0 <= 15 ? [1, 3] : [1, 2]);
    const [p, u, q] = [p0 * k, u0 * k, q0 * k];
    const side = p + q;
    const ec = side - u;
    const askAF = coin(rng);
    const giveSide = coin(rng);
    const x = askAF ? frac(q * ec, p) : frac(u * ec, p);
    const B: XY = [0, 0];
    const C: XY = [side, 0];
    const A = polar(side, 60);
    const D = polar(p, 60);
    const E: XY = [u, 0];
    const F = lerp(C, A, (u * ec) / p / side);
    const given = giveSide
      ? `한 변의 길이가 ${cm(side)}인 정삼각형 $ABC$를`
      : "정삼각형 $ABC$를";
    const giveDE = giveSide
      ? `${len("BD", p)}, ${len("BE", u)}`
      : `${len("BD", p)}, ${len("BE", u)}, ${len("DE", q)}`;
    return {
      difficulty: "심화중",
      content: `그림과 같이 ${given} $${bar("DF")}$를 접는 선으로 하여 꼭짓점 $A$가 $${bar("BC")}$ 위의 점 $E$에 오도록 접었다. ${giveDE}일 때, $${bar(askAF ? "AF" : "CF")}$의 길이를 구하시오.`,
      answer: cm(x),
      solution: lines(
        giveSide
          ? `접은 변의 길이는 같으므로 $${bar("DE")}=${bar("DA")}=${side}-${p}=${q}\\,(\\mathrm{cm})$이고, $${bar("EC")}=${side}-${u}=${ec}\\,(\\mathrm{cm})$이다.`
          : `접은 변의 길이는 같으므로 $${bar("AD")}=${bar("DE")}=${q}\\,\\mathrm{cm}$이고, $${bar("BC")}=${bar("AB")}=${p}+${q}=${side}\\,(\\mathrm{cm})$에서 $${bar("EC")}=${side}-${u}=${ec}\\,(\\mathrm{cm})$이다.`,
        `$\\angle DEF=\\angle A=${deg(60)}$이므로 $\\angle BED+\\angle CEF=${deg(120)}$이고, $\\angle B=${deg(60)}$이므로 $\\angle BED+\\angle BDE=${deg(120)}$이다.`,
        `$\\angle BDE=\\angle CEF$, $\\angle B=\\angle C=${deg(60)}$이므로 $${tri("BDE")}\\sim${tri("CEF")}$ (AA 닮음)이다.`,
        askAF
          ? `$${bar("DE")}:${bar("EF")}=${bar("BD")}:${bar("CE")}$에서 $${q}:${bar("EF")}=${p}:${ec}$이므로 $${bar("EF")}=${x}\\,(\\mathrm{cm})$이다.`
          : `$${bar("BE")}:${bar("CF")}=${bar("BD")}:${bar("CE")}$에서 $${u}:${bar("CF")}=${p}:${ec}$이다.`,
        askAF
          ? `따라서 $${bar("AF")}=${bar("EF")}=${x}\\,(\\mathrm{cm})$이다.`
          : `따라서 $${bar("CF")}=${x}\\,(\\mathrm{cm})$이다.`,
      ),
      facts: { p, u, q, side, ask: Number(askAF) },
      figureSpec: draw({ A, B, C, D, E, F }, "BC DB FC AD AF DF DE EF", {
        dashed: ["AD", "AF"],
      }),
    };
  },
);

export const GAP2_MID_B: TypeEntry[] = [
  circumAngle,
  equalChain,
  sharedAngle,
  trapezoidSum,
  parallelogramXY,
  squareIsosceles,
  footOnMedian,
  legSquare,
  bisectorExtension,
  centroidMidline,
  altitudeArea,
  isoscelesCenters,
  findSimilar,
  incirclePerimeter,
  centerLines,
  diagonalAngle,
  tangentPiece,
  midpointFoot,
  centroidArea,
  foldEquilateral,
];
