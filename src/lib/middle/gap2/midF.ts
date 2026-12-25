/**
 * 중학 보강 4차 (2026-12-25) — 시험지 · 어려운 문제집에 대어 보아 은행에 없던 다섯 유형.
 * 번호는 111번부터다(`midE` 의 101~104 다음 자리를 비워 둔다).
 *
 * 🔴 «같은 문항»을 막는 열쇠: 발문 · 그림은 **답을 정하는 값(`facts`)만으로** 짓는다.
 *    겉모양(식의 꼴 · 보기 차례 · 그림의 기울기)도 그 값에서 결정적으로 나온다 —
 *    무작위로 두면 값이 같은 두 변형이 글자만 달라 «다른 문항»으로 실린다.
 *
 * 서술형은 여기서 내지 않는다(총괄 결정 2026-12-25) — 객관식과 단답만.
 */
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { q, qMul, qTex, type Q } from "../../high/numbers";
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { dimText } from "../figureDims";
import { attempt } from "../m1Shared";
import { eunNeun, iGa } from "../m2Josa";
import type { TypeEntry } from "../types";
import { add, inv, mul, neg, rad, type Rad, tex } from "./midD";
import { midGapEntry, type MidGapBody } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

/** 값에서 결정적으로 0..n-1 — 보기 자리 · 그림 기울기처럼 «답과 무관한 겉모양»에 쓴다. */
/** `3k` · `k` — 계수 1 은 적지 않는다. */
const kk = (n: number) => (n === 1 ? "k" : `${n}k`);

function hashOf(nums: readonly number[], n: number): number {
  let h = 0x811c9dc5;
  for (const v of nums) {
    h ^= Math.round(v * 1000) | 0;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % n;
}

const val = (x: Rad): number =>
  [...x].reduce((s, [n, k]) => s + (k.n / k.d) * Math.sqrt(n), 0);
const deg = (n: number) => `${n}^\\circ`;
const coin = (rng: Rng) => rng() < 0.5;
const CM = "\\,\\mathrm{cm}";
const ol = (s: string) => `\\overline{${s}}`;

type Wrong = { t: string; v: number };

/** 값이 서로 다른 오답 넷 — 앞에 둔 것(풀이에서 나오는 실수)부터 쓴다. */
function fourWrongs(ans: number, list: readonly Wrong[]): string[] | null {
  const seen = [ans];
  const out: string[] = [];
  for (const w of list) {
    if (!Number.isFinite(w.v) || w.v <= 0) continue;
    if (seen.some((s) => Math.abs(s - w.v) < 1e-9)) continue;
    seen.push(w.v);
    out.push(M(w.t));
    if (out.length === 4) return out;
  }
  return null;
}

// ───────────────────────────── 그림(FigureSpec v2) ─────────────────────────────

type XY = readonly [number, number];
/** 굵게 반올림하면 «점이 선분 위에 있다»는 엔진의 검사에 걸린다. */
const r4 = (v: number) => Math.round(v * 1e6) / 1e6;
const RAD = Math.PI / 180;
const polar = (c: XY, r: number, d: number): XY => [
  c[0] + r * Math.cos(d * RAD),
  c[1] + r * Math.sin(d * RAD),
];
/** 수학 좌표(위가 +) → 그림 좌표(아래가 +), 왼쪽 위 여백 20. */
function placer(all: readonly XY[], size: number) {
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const s = size / Math.max(maxX - minX, maxY - minY);
  return {
    s,
    at: ([x, y]: XY) => [r4(20 + (x - minX) * s), r4(20 + (maxY - y) * s)],
  };
}
const COMPASS = ["E", "NE", "N", "NW", "W", "SW", "S", "SE"] as const;
/** 수학 각도에 가장 가까운 여덟 방향. */
const compass = (d: number) =>
  COMPASS[((Math.round(d / 45) % 8) + 8) % 8] ?? "N";

// ───────────────────────────── M2-111 유한소수로 나타낼 수 없는 해 ─────────────────────────────

const DENOMS = [6, 12, 14, 15, 18, 24, 28, 30, 35, 36, 42, 45] as const;
/** 2 와 5 를 뺀 몫 — 이것이 분자를 나누어야 유한소수가 된다. */
function oddPart(n: number): number {
  let m = n;
  while (m % 2 === 0) m /= 2;
  while (m % 5 === 0) m /= 5;
  return m;
}
/** `12` → `2^{2}\times 3` */
function factorTex(n: number): string {
  const out: string[] = [];
  let m = n;
  for (let p = 2; p <= m; p += 1) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e += 1;
    }
    if (e) out.push(e === 1 ? `${p}` : `${p}^{${e}}`);
  }
  return out.join("\\times ");
}
const term = (c: number, v: string) =>
  c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`;
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/**
 * `ax+b=cx+qk+d` → `x=(qk+s)/D`. 겉모양(a, b, c, d)은 (D, q, s)에서 결정적으로 나온다.
 *
 * 🔴 정수가 되는 k 가 있으면 버린다 — «정수를 유한소수로 나타낼 수 있나»는 갈리는 말이다.
 *    그러면 남는 k 는 «정수가 아닌 유한소수»와 «순환소수» 둘로만 갈린다.
 */
function finiteSetup(D: number, qk: number, s: number) {
  const c = 1 + ((qk + s) % 4);
  const a = D + c;
  const b = 1 + ((D + qk) % 7);
  const d = b + s;
  return {
    eq: `${term(a, "x")}+${b}=${term(c, "x")}+${term(qk, "k")}+${d}`,
    a,
    b,
    c,
    d,
  };
}

function finiteDecimal(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const D = pick(rng, DENOMS);
    const qk = intBetween(rng, 1, 9);
    const s = intBetween(rng, 1, 9);
    const odd = oddPart(D);
    const form = pick(rng, [0, 0, 1, 2, 2, 3]);
    const ks = form === 3 ? range(10, 99) : range(1, 9);
    if (ks.some((k) => (qk * k + s) % D === 0)) return null;
    const fin = ks.filter((k) => (qk * k + s) % odd === 0);
    const rest = ks.filter((k) => !fin.includes(k));
    if (form !== 3 && (fin.length < 1 || fin.length > 4)) return null;
    if (form === 3 && fin.length < 3) return null;
    const { eq, a, b, c, d } = finiteSetup(D, qk, s);
    const k1 = form === 3 ? "두 자리의 자연수" : "한 자리의 자연수";
    const lead = `$x$에 대한 일차방정식 $${eq}$의 해를 유한소수로 나타낼 수 없을 때,`;
    const head = [
      `$${eq}$에서 $${term(a - c, "x")}=${term(qk, "k")}+${s}$이므로 $x=\\dfrac{${term(qk, "k")}+${s}}{${D}}$`,
      `$${D}=${factorTex(D)}$이므로 약분한 뒤 분모의 소인수가 $2$나 $5$뿐이려면 $${term(qk, "k")}+${s}$${iGa(s)} $${odd}$의 배수여야 한다.`,
    ];
    void b;
    void d;
    // 실수 ⑴ k 가 분모의 홀수 몫의 배수인 것을 뺀다(분자 대신 k 를 본다).
    const kMultiple = ks.filter((k) => k % odd !== 0);
    const facts = { D, q: qk, s, form };
    if (form === 0 || form === 1) {
      const isSum = form === 0;
      const ansV = isSum ? sum(rest) : rest.length;
      const wrongs: Wrong[] = isSum
        ? [
            { t: `${sum(ks)}`, v: sum(ks) }, // 약분을 안 보고 모두 순환소수로 본 값
            { t: `${sum(fin)}`, v: sum(fin) }, // 유한소수가 되는 k 를 더한 값
            { t: `${sum(kMultiple)}`, v: sum(kMultiple) }, // 분자 대신 k 를 본 값
            { t: `${sum(rest) - rest[0]!}`, v: sum(rest) - rest[0]! }, // 하나를 빠뜨린 값
            { t: `${sum(rest) + fin[0]!}`, v: sum(rest) + fin[0]! },
          ]
        : [
            { t: "9", v: 9 },
            { t: `${fin.length}`, v: fin.length },
            { t: `${kMultiple.length}`, v: kMultiple.length },
            { t: `${rest.length - 1}`, v: rest.length - 1 },
            { t: `${rest.length + 1}`, v: rest.length + 1 },
          ];
      // 실수의 값이 정답과 같아지는 판은 쓰지 않는다 — 실수가 실수로 안 드러난다.
      if (wrongs.slice(0, 3).some((w) => w.v === ansV)) return null;
      const distractors = fourWrongs(ansV, wrongs);
      if (!distractors) return null;
      return {
        content: `${lead} ${k1} $k$의 값${isSum ? "의 합" : "의 개수"}을 구하시오.`,
        answer: M(ansV),
        distractors,
        solution: [
          ...head,
          `$k=${fin.join(",\\,")}$일 때 $x$는 유한소수로 나타낼 수 있다.`,
          `따라서 $k=${rest.join(",\\,")}$이므로 구하는 ${isSum ? "합" : "개수"}은 $${ansV}$이다.`,
        ].join("\n"),
        difficulty: isSum ? "심화중" : "심화하",
        facts,
      };
    }
    if (form === 2) {
      // 유한소수가 되는 k 하나와 그렇지 않은 k 넷 — 작은 수부터, 정답 자리는 값에서 정한다.
      const at = hashOf([D, qk, s], 5);
      const okAt = fin.filter(
        (k) =>
          rest.filter((r) => r < k).length >= at &&
          rest.filter((r) => r > k).length >= 4 - at,
      );
      if (okAt.length === 0) return null;
      const bad = okAt[hashOf([D, s, qk], okAt.length)]!;
      const below = at === 0 ? [] : rest.filter((r) => r < bad).slice(-at);
      const above = rest.filter((r) => r > bad).slice(0, 4 - at);
      const five = [...below, bad, ...above];
      if (five.length !== 5) return null;
      return {
        content: [
          `${lead} 다음 중 한 자리의 자연수 $k$의 값이 될 수 없는 것은?`,
          ...five.map((v, i) => `${CHOICE_MARKS[i]} ${M(v)}`),
        ].join("\n"),
        answer: CHOICE_MARKS[at]!,
        solution: [
          ...head,
          `$k=${bad}$이면 $${term(qk, "k")}+${s}=${qk * bad + s}$${iGa(qk * bad + s)} $${odd}$의 배수이므로 $x=\\dfrac{${qk * bad + s}}{${D}}=${qTex(q(qk * bad + s, D))}$${eunNeun(q(qk * bad + s, D).n)} 유한소수로 나타낼 수 있다.`,
          `나머지 수는 $${term(qk, "k")}+${s}$${iGa(s)} $${odd}$의 배수가 아니다.`,
          `따라서 $k$의 값이 될 수 없는 것은 ${CHOICE_MARKS[at]} $${bad}$이다.`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { ...facts, bad },
      };
    }
    // form 3 — 두 자리의 자연수: 나머지로 세어야 한다.
    const r = fin[0]! % odd;
    const ansV = rest.length;
    const wrongs: Wrong[] = [
      { t: "90", v: 90 }, // 약분을 안 본 값
      { t: `${fin.length}`, v: fin.length }, // 유한소수가 되는 k 의 개수
      { t: `${kMultiple.length}`, v: kMultiple.length }, // 분자 대신 k 를 본 값
      { t: `${ansV - 1}`, v: ansV - 1 }, // 끝 수를 하나 놓친 값
      { t: `${ansV + 1}`, v: ansV + 1 },
    ];
    if (wrongs.slice(0, 3).some((w) => w.v === ansV)) return null;
    const distractors = fourWrongs(ansV, wrongs);
    if (!distractors) return null;
    return {
      content: `${lead} ${k1} $k$의 값의 개수를 구하시오.`,
      answer: M(ansV),
      distractors,
      solution: [
        ...head,
        `$${term(qk, "k")}+${s}$${iGa(s)} $${odd}$의 배수가 되는 $k$는 $${odd}$로 나눈 나머지가 $${r}$인 수이다.`,
        `두 자리의 자연수 중 그런 수는 $${fin[0]}$, $${fin[1] ?? fin[0]}$, $\\cdots$, $${fin.at(-1)}$의 $${fin.length}$개이다.`,
        `따라서 구하는 개수는 $90-${fin.length}=${ansV}$이다.`,
      ].join("\n"),
      difficulty: "심화중",
      facts,
    };
  });
}

// ───────────────────────────── M3-111 내심과 외접원이 자르는 호 ─────────────────────────────

// ∠A 가 둔각이면 삼각형이 납작해 각의 글자가 원 밖으로 나가 P 와 붙는다(그림을 그려 본 결과) — 90° 까지만.
const ARC_ANGLES = [30, 36, 40, 45, 50, 54, 60, 66, 70, 72, 80, 84, 90];
const RADII = [3, 4, 5, 6, 8, 9, 10, 12];

/** 원 · 삼각형 · 두 직선 · 강조한 두 호. B, C 는 값에서 결정적으로(답과 무관). */
function arcFigure(A: number, B: number, showA = true) {
  const C = 180 - A - B;
  const O: XY = [0, 0];
  const at = (d: number) => polar(O, 1, d);
  const thB = 270 - A;
  const thC = 270 + A;
  const thA = 270 + A + 2 * B;
  const pA = at(thA);
  const pB = at(thB);
  const pC = at(thC);
  const pP = at(thA + C);
  const pQ = at(thC + B);
  const len = (u: XY, v: XY) => Math.hypot(u[0] - v[0], u[1] - v[1]);
  const [a, b, c] = [len(pB, pC), len(pC, pA), len(pA, pB)];
  const pI: XY = [
    (a * pA[0] + b * pB[0] + c * pC[0]) / (a + b + c),
    (a * pA[1] + b * pB[1] + c * pC[1]) / (a + b + c),
  ];
  const { s, at: to } = placer([at(0), at(90), at(180), at(270)], 200);
  const pts: Record<string, XY> = {
    O,
    A: pA,
    B: pB,
    C: pC,
    P: pP,
    Q: pQ,
    I: pI,
    m1: at(thA + C / 2),
    m2: at(thC + B / 2),
  };
  const points = Object.fromEntries(
    Object.entries(pts).map(([k, p]) => {
      const [x, y] = to(p);
      return [k, k === "O" || k === "I" ? { x, y, dot: true } : [x, y]];
    }),
  );
  const out = (d: number) => compass(d);
  return {
    version: 2,
    points,
    circles: { c: { center: "O", radius: r4(s) } },
    segments: {
      s_AB: ["A", "B"],
      s_BC: ["B", "C"],
      s_CA: ["C", "A"],
      s_BQ: ["B", "Q"],
      s_CP: ["C", "P"],
    },
    arcs: {
      arcPA: { from: "P", through: "m1", to: "A", stroke_width: 3.4 },
      arcCQ: { from: "C", through: "m2", to: "Q", stroke_width: 3.4 },
    },
    ...(showA && {
      angles: {
        aA: { vertex: "A", points: ["B", "C"], label: `${A}°`, radius: 20 },
      },
    }),
    labels: {
      A: { text: "A", position: out(thA) },
      B: { text: "B", position: out(thB) },
      C: { text: "C", position: out(thC) },
      P: { text: "P", position: out(thA + C) },
      Q: { text: "Q", position: out(thC + B) },
      I: { text: "I", position: "S" },
      // 두 이등분선이 중심 가까이 지나는 그림이 있어 자리는 엔진이 고른다.
      O: { text: "O", position: "auto" },
    },
  };
}

function incenterArcs(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const A = pick(rng, ARC_ANGLES);
    const form = pick(rng, [0, 0, 1, 2]);
    // 둘레에 대한 비를 묻는 판은 반지름을 쓰지 않는다 — ∠A 가 같으면 같은 문항이 되게 그림도 ∠A 로만 정한다.
    const R = form === 1 ? RADII[hashOf([A], RADII.length)]! : pick(rng, RADII);
    const half = (180 - A) / 2;
    // B 는 답과 무관 — 값에서 정하고, 두 각이 같아 보이지 않게 벌린다.
    const shift = 9 + hashOf([A, R, form], 6);
    const B = Math.round(half + (hashOf([R, A], 2) ? shift : -shift));
    const C = 180 - A - B;
    if (B < 22 || C < 22) return null;
    const coef = q(R * (180 - A), 180);
    const arcTex = (k: Q) =>
      k.n === k.d ? "\\pi" : `${qTex(k)}\\pi`.replace("\\dfrac", "\\dfrac");
    const stem = `그림과 같이 반지름의 길이가 $${R}${CM}$인 원 $O$에 내접하는 $\\triangle ABC$에서 $\\angle A=${deg(A)}$이다. $\\triangle ABC$의 내심을 $I$라 하고, 두 직선 $BI$, $CI$가 원 $O$와 만나는 점 중 $B$, $C$가 아닌 점을 각각 $Q$, $P$라 하자.`;
    const arcs =
      "점 $C$를 포함하지 않는 호 $PA$와 점 $B$를 포함하지 않는 호 $CQ$";
    const base = [
      `$\\angle PCA=\\dfrac{1}{2}\\angle C$, $\\angle CBQ=\\dfrac{1}{2}\\angle B$이므로 호 $PA$, 호 $CQ$에 대한 원주각의 크기의 합은`,
      `$\\dfrac{1}{2}(\\angle B+\\angle C)=\\dfrac{1}{2}\\times(180^\\circ-${deg(A)})=${deg(half)}$`,
      `따라서 두 호에 대한 중심각의 크기의 합은 $${deg(180 - A)}$이다.`,
    ];
    const figureSpec = arcFigure(A, B);
    const facts = { A, R, form };
    if (form === 0) {
      const ans = coef;
      const v = (k: Q) => k.n / k.d;
      const mk = (k: Q) => ({ t: `${arcTex(k)}${CM}`, v: v(k) });
      const wrongs: Wrong[] = [
        mk(qMul(coef, q(1, 2))), // 원주각을 중심각으로 본 값
        mk(qMul(coef, q(2))), // 지름을 반지름으로 본 값
        mk(q(R * A, 180)), // 각 A 에 대한 호로 본 값
        mk(q(R * (180 + A), 180)), // 반대쪽 큰 호로 본 값
        mk(qMul(coef, q(3, 2))),
      ];
      const distractors = fourWrongs(v(ans), wrongs);
      if (!distractors) return null;
      return {
        content: `${stem} ${arcs}의 길이의 합을 구하시오.`,
        answer: M(`${arcTex(ans)}${CM}`),
        distractors,
        solution: [
          ...base,
          `구하는 길이의 합은 $2\\pi\\times ${R}\\times\\dfrac{${180 - A}}{360}=${arcTex(ans)}${CM}$`,
        ].join("\n"),
        difficulty: "심화중",
        facts,
        figureSpec,
      };
    }
    if (form === 1) {
      // 원의 둘레에 대한 비 — 반지름은 쓰지 않는다.
      const ratio = q(180 - A, 360);
      const v = ratio.n / ratio.d;
      const wrongs: Wrong[] = [
        { t: qTex(q(180 - A, 720)), v: (180 - A) / 720 }, // 원주각 그대로
        { t: qTex(q(A, 360)), v: A / 360 }, // 각 A 쪽
        { t: qTex(q(180 - A, 180)), v: (180 - A) / 180 },
        { t: qTex(q(A, 180)), v: A / 180 },
        { t: qTex(q(180 + A, 720)), v: (180 + A) / 720 },
      ];
      const distractors = fourWrongs(v, wrongs);
      if (!distractors) return null;
      return {
        content: `${stem.replace(`반지름의 길이가 $${R}${CM}$인 `, "")} ${arcs}의 길이의 합은 원 $O$의 둘레의 길이의 몇 배인지 구하시오.`,
        answer: M(qTex(ratio)),
        distractors,
        solution: [
          ...base,
          `따라서 $\\dfrac{${180 - A}}{360}=${qTex(ratio)}$(배)이다.`,
        ].join("\n"),
        difficulty: "심화중",
        facts: { A, R: 0, form },
        figureSpec,
      };
    }
    // form 2 — 호의 길이의 합에서 거꾸로 ∠A
    const total = `${arcTex(coef)}${CM}`;
    const wrongs: Wrong[] = [
      { t: deg(180 - A), v: 180 - A }, // 중심각을 답으로 쓴 값
      { t: deg(Math.abs(180 - 2 * (180 - A))), v: Math.abs(A * 2 - 180) }, // 원주각을 중심각으로 본 값
      { t: deg(half), v: half },
      { t: deg(A + 10), v: A + 10 },
      { t: deg(A - 10), v: A - 10 },
    ].filter((w) => w.v > 0 && w.v < 180);
    const distractors = fourWrongs(A, wrongs);
    if (!distractors) return null;
    return {
      content: `${stem.replace(`에서 $\\angle A=${deg(A)}$이다.`, `가 있다.`)} ${arcs}의 길이의 합이 $${total}$일 때, $\\angle A$의 크기를 구하시오.`,
      answer: M(deg(A)),
      distractors,
      solution: [
        `$\\angle PCA=\\dfrac{1}{2}\\angle C$, $\\angle CBQ=\\dfrac{1}{2}\\angle B$이므로 두 호에 대한 원주각의 크기의 합은 $\\dfrac{1}{2}(180^\\circ-\\angle A)$이고, 중심각의 크기의 합은 $180^\\circ-\\angle A$이다.`,
        `$2\\pi\\times ${R}\\times\\dfrac{180-\\angle A}{360}=${arcTex(coef)}$에서 $180^\\circ-\\angle A=${deg(180 - A)}$`,
        `따라서 $\\angle A=${deg(A)}$이다.`,
      ].join("\n"),
      difficulty: "심화중",
      facts,
      // ∠A 가 답이라 그림에 크기를 적지 않는다.
      figureSpec: arcFigure(A, B, false),
    };
  });
}

// ───────────────────────────── M3-112 한 꼭짓점을 공유하는 삼각형들의 내접원 ─────────────────────────────

/** 접선의 길이 t(점 A) · x1..x(n+1) 로 삼각형을 펼친다. 부채꼴이 너무 벌어지면 `null`. */
function fanFigure(t: number, xs: readonly number[]) {
  const n = xs.length - 1; // 삼각형 수
  const names = ["A", "B", "C", "D", "E", "F"].slice(0, n + 2);
  const rays = xs.map((x) => t + x); // AB, AC, AD, …
  const outer = xs.slice(0, n).map((x, i) => x + xs[i + 1]!); // BC, CD, …
  const angs = outer.map((o, i) => {
    const [p, r] = [rays[i]!, rays[i + 1]!];
    return Math.acos((p * p + r * r - o * o) / (2 * p * r)) / RAD;
  });
  const total = sum(angs);
  if (angs.some((a) => a < 16) || total > 172 || total < (n === 2 ? 50 : 80))
    return null;
  const A: XY = [0, 0];
  let th = 90 + total / 2;
  const P: XY[] = [A];
  const dirs: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    P.push(polar(A, rays[i]!, th));
    dirs.push(th);
    if (i < n) th -= angs[i]!;
  }
  const inc = (u: XY, v: XY, w: XY): [XY, number] => {
    const L = (p: XY, r: XY) => Math.hypot(p[0] - r[0], p[1] - r[1]);
    const [a, b, c] = [L(v, w), L(w, u), L(u, v)];
    const per = a + b + c;
    const area =
      Math.abs((v[0] - u[0]) * (w[1] - u[1]) - (w[0] - u[0]) * (v[1] - u[1])) /
      2;
    return [
      [
        (a * u[0] + b * v[0] + c * w[0]) / per,
        (a * u[1] + b * v[1] + c * w[1]) / per,
      ],
      (2 * area) / per,
    ];
  };
  const circles = Array.from({ length: n }, (_, i) =>
    inc(A, P[i + 1]!, P[i + 2]!),
  );
  const { s, at } = placer(P, 230);
  const points: Record<string, unknown> = {};
  names.forEach((k, i) => (points[k] = at(P[i]!)));
  circles.forEach(([c], i) => (points[`J${i + 1}`] = at(c)));
  const segments: Record<string, unknown> = {};
  for (let i = 1; i < names.length; i += 1) {
    segments[`s_A${names[i]}`] = ["A", names[i]];
    if (i + 1 < names.length)
      segments[`s_${names[i]}${names[i + 1]}`] = [names[i], names[i + 1]];
  }
  return {
    version: 2,
    points,
    circles: Object.fromEntries(
      circles.map(([, r], i) => [
        `c${i + 1}`,
        { center: `J${i + 1}`, radius: r4(r * s) },
      ]),
    ),
    segments,
    labels: Object.fromEntries(
      names.map((k, i) => [
        k,
        { text: k, position: i === 0 ? "S" : compass(dirs[i - 1]!) },
      ]),
    ),
  };
}

function chainedIncircles(rng: Rng): MidGapBody {
  return attempt(600, () => {
    const form = pick(rng, [0, 0, 1, 2, 2, 3]);
    const n = form === 1 ? 2 : 4; // 삼각형의 수 — 셋이면 답이 정해지지 않는다
    const t0 = intBetween(rng, 3, 8);
    const xs0 = Array.from({ length: n + 1 }, () => intBetween(rng, 2, 7));
    // 바깥 변(AB, BC, CD, …)이 같으면 같은 문항이다 — 그림도 그 변에서만 정한다.
    // 접선의 길이 a 는 하나 남는 자유도라, 될 수 있는 a 가운데 가운데 것부터 그려 본다.
    const outer0 = [
      t0 + xs0[0]!,
      ...xs0.slice(0, n).map((x, i) => x + xs0[i + 1]!),
    ];
    const split = (a: number) => {
      const xs = [outer0[0]! - a];
      for (let i = 1; i <= n; i += 1) xs.push(outer0[i]! - xs[i - 1]!);
      return xs.every((x) => x > 0) ? xs : null;
    };
    const can = range(1, outer0[0]! - 1).filter((a) => split(a));
    const mid = (can[0]! + can.at(-1)!) / 2;
    can.sort((u, v) => Math.abs(u - mid) - Math.abs(v - mid) || u - v);
    let t = 0;
    let xs: number[] = [];
    let fig: ReturnType<typeof fanFigure> = null;
    for (const a of can) {
      const got = fanFigure(a, split(a)!);
      if (got) {
        [t, xs, fig] = [a, split(a)!, got];
        break;
      }
    }
    if (!fig) return null;
    const N = ["A", "B", "C", "D", "E", "F"].slice(0, n + 2);
    const last = N.at(-1)!;
    const sides = xs.slice(0, n).map((x, i) => x + xs[i + 1]!); // BC, CD, …
    const AB = t + xs[0]!;
    const far = t + xs[n]!; // A 와 마지막 점
    const chain = [AB, ...sides]; // AB, BC, CD, …
    const signs = chain.map((_, i) => (i % 2 === 0 ? "+" : "-"));
    const names = [
      `A${N[1]}`,
      ...N.slice(1, -1).map((p, i) => `${p}${N[i + 2]}`),
    ];
    const triangles = N.slice(1, -1)
      .map((p, i) => `$A${p}${N[i + 2]}$`)
      .join(", ");
    const lead =
      n === 2
        ? `그림과 같이 꼭짓점 $A$를 공유하는 두 삼각형 ${triangles}의 내접원이 서로 외접한다.`
        : `그림과 같이 꼭짓점 $A$를 공유하는 네 삼각형 ${triangles}의 내접원이 있고, 이웃한 두 삼각형의 내접원은 서로 외접한다.`;
    const facts = {
      n,
      form,
      ...Object.fromEntries(outer0.map((x, i) => [`s${i}`, x])),
    };
    const why = [
      `이웃한 두 내접원은 공통인 변 위의 한 점에서 그 변에 접하므로, 점 $A$에서 각 내접원에 그은 접선의 길이는 모두 같다.`,
      `이 길이를 $a$, 나머지 꼭짓점에서 그은 접선의 길이를 차례로 $b_1$, $b_2$, $\\cdots$라 하면 $${ol(`A${N[1]}`)}=a+b_1$, $${ol(`${N[1]}${N[2]}`)}=b_1+b_2$, $\\cdots$, $${ol(`A${last}`)}=a+b_{${n + 1}}$`,
      `번갈아 더하고 빼면 $(a+b_1)-(b_1+b_2)+\\cdots+(b_{${n}}+b_{${n + 1}})=a+b_{${n + 1}}$이므로 $${ol(`A${last}`)}=${chain.map((_, i) => `${i ? signs[i] : ""}${ol(names[i]!)}`).join("")}$`,
    ];
    const alt = chain.map((v, i) => `${i ? signs[i] : ""}${v}`).join("");
    if (form === 3) {
      // 거꾸로 — 가운데 변 하나를 묻는다(네 삼각형).
      const hide = 3; // DE
      const known = names
        .map((nm, i) => [nm, chain[i]!] as const)
        .filter((_, i) => i !== hide);
      const ans = chain[hide]!;
      const [ab, bc, cd, , ef] = chain as [
        number,
        number,
        number,
        number,
        number,
      ];
      const vs = [
        far - ab + bc - cd + ef, // 부호를 거꾸로 붙여 옮긴 값
        ab + cd + ef - bc - far + 2 * bc, // BC 의 부호를 잘못 둔 값
        far, // 끝변과 같다고 본 값
        ans + 2,
        ans - 2,
        ans + 1,
      ];
      const distractors = fourWrongs(
        ans,
        vs.map((v) => ({ t: `${v}${CM}`, v })),
      );
      if (!distractors) return null;
      return {
        content: `${lead} ${known.map(([nm, v]) => `$${ol(nm)}=${v}${CM}$`).join(", ")}, $${ol(`A${last}`)}=${far}${CM}$일 때, $${ol(names[hide]!)}$의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          ...why,
          `$${far}=${chain.map((v, i) => (i === hide ? `${i ? signs[i] : ""}${ol(names[i]!)}` : `${i ? signs[i] : ""}${v}`)).join("")}$이므로 $${ol(names[hide]!)}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: "심화상",
        facts,
        figureSpec: fig,
      };
    }
    const given = names
      .map((nm, i) => `$${ol(nm)}=${chain[i]}${CM}$`)
      .join(", ");
    if (form === 2) {
      // 둘레 — 네 삼각형이 만드는 육각형
      const ans = sum(chain) + far;
      const wrongs: Wrong[] = [
        { t: `${sum(chain) + AB}${CM}`, v: sum(chain) + AB }, // 끝변을 첫 변과 같다고 본 값
        { t: `${sum(chain)}${CM}`, v: sum(chain) }, // 끝변을 빠뜨린 값
        { t: `${ans + 2}${CM}`, v: ans + 2 },
        { t: `${ans - 2}${CM}`, v: ans - 2 },
        { t: `${ans + 4}${CM}`, v: ans + 4 },
      ];
      const distractors = fourWrongs(ans, wrongs);
      if (!distractors) return null;
      return {
        content: `${lead} ${given}일 때, 육각형 $ABCDEF$의 둘레의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          ...why,
          `따라서 $${ol(`A${last}`)}=${alt}=${far}${CM}$`,
          `육각형의 둘레의 길이는 $${sum(chain)}+${far}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: "심화상",
        facts,
        figureSpec: fig,
      };
    }
    const ans = far;
    const wrongs: Wrong[] = [
      // 부호를 반대로 둔 값, 모두 더한 값의 반, 첫 변과 같다고 본 값
      { t: `${AB}`, v: AB }, // 끝변이 첫 변과 같다고 본 값
      { t: `${chain.at(-1)}`, v: chain.at(-1)! }, // 바로 앞 변과 같다고 본 값
      { t: `${sum(chain) / 2}`, v: sum(chain) / 2 },
      { t: `${ans + 2}`, v: ans + 2 },
      { t: `${ans - 2}`, v: ans - 2 },
      { t: `${ans + 1}`, v: ans + 1 },
    ];
    if (wrongs.slice(0, 2).some((w) => w.v === ans)) return null;
    const distractors = fourWrongs(
      ans,
      wrongs
        .filter((w) => Number.isInteger(w.v))
        .map((w) => ({ ...w, t: `${w.v}${CM}` })),
    );
    if (!distractors) return null;
    return {
      content: `${lead} ${given}일 때, $${ol(`A${last}`)}$의 길이를 구하시오.`,
      answer: M(`${ans}${CM}`),
      distractors,
      solution: [...why, `따라서 $${ol(`A${last}`)}=${alt}=${ans}${CM}$`].join(
        "\n",
      ),
      difficulty: n === 2 ? "심화하" : "심화중",
      facts,
      figureSpec: fig,
    };
  });
}

// ───────────────────────────── M3-113 두 예각의 사인의 비 ─────────────────────────────

const PLAIN_PAIRS: readonly (readonly [number, number])[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [2, 5],
  [3, 5],
  [1, 4],
  [3, 7],
  [2, 7],
  [4, 5],
  [5, 6],
  [4, 7],
  [5, 7],
];
const PYTH: readonly (readonly [number, number, number])[] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];
type TrigForm = {
  t: string;
  /** sinA, cosA, tanA, sinB, cosB, tanB 로 값 */
  of: (v: Record<string, Rad>) => Rad;
};
const TRIG_FORMS: readonly TrigForm[] = [
  { t: "\\tan A+\\cos B", of: (v) => add(v.tA!, v.cB!) },
  { t: "\\sin A\\times\\tan B", of: (v) => mul(v.sA!, v.tB!) },
  { t: "\\cos A\\div\\tan A", of: (v) => mul(v.cA!, inv(v.tA!)) },
  {
    t: "\\dfrac{\\sin A+\\cos A}{\\sin B}",
    of: (v) => mul(add(v.sA!, v.cA!), inv(v.sB!)),
  },
  { t: "\\tan A-\\tan B", of: (v) => add(v.tA!, neg(v.tB!)) },
];
/** BC : AC = m : n 일 때 여섯 값. 빗변은 √(m²+n²). */
function trigOf(m: number, n: number) {
  const h = rad(1, m * m + n * n);
  const ih = inv(h);
  return {
    sA: mul(rad(m), ih),
    cA: mul(rad(n), ih),
    tA: rad(q(m, n)),
    sB: mul(rad(n), ih),
    cB: mul(rad(m), ih),
    tB: rad(q(n, m)),
  };
}

function sineRatio(rng: Rng): MidGapBody {
  return attempt(400, (): MidGapBody | null => {
    const form = pick(rng, [0, 1, 2, 3, 4, 5, 6, 6]);
    const stemHead = (m: number, n: number) =>
      `$\\angle C=90^\\circ$인 직각삼각형 $ABC$에서 $\\sin A:\\sin B=${m}:${n}$일 때,`;
    const why = (m: number, n: number) =>
      `$\\sin A=\\dfrac{${ol("BC")}}{${ol("AB")}}$, $\\sin B=\\dfrac{${ol("AC")}}{${ol("AB")}}$이므로 $${ol("BC")}:${ol("AC")}=${m}:${n}$`;
    if (form <= 4) {
      // 빗변이 식에 남는 꼴(0 · 2)은 빗변이 자연수인 짝만 — 근호가 겹친 분수는 묻는 것이 아니다.
      const [m, n] =
        form === 0 || form === 2 || (form === 1 && coin(rng))
          ? (pick(rng, PYTH).slice(0, 2) as [number, number])
          : pick(rng, PLAIN_PAIRS);
      const [mm, nn] = hashOf([m, n, form], 2) ? [m, n] : [n, m];
      const f = TRIG_FORMS[form]!;
      const ans = f.of(trigOf(mm, nn));
      const swapped = f.of(trigOf(nn, mm)); // 비를 AC:BC 로 거꾸로 놓은 값
      if (Math.abs(val(ans) - val(swapped)) < 1e-9 || val(ans) <= 0)
        return null;
      const h2 = mm * mm + nn * nn;
      const wrongRads = [
        swapped,
        // 빗변을 m+n 으로 본 값
        f.of({
          sA: rad(q(mm, mm + nn)),
          cA: rad(q(nn, mm + nn)),
          tA: rad(q(mm, nn)),
          sB: rad(q(nn, mm + nn)),
          cB: rad(q(mm, mm + nn)),
          tB: rad(q(nn, mm)),
        }),
        mul(ans, rad(2)),
        mul(ans, rad(q(1, 2))),
        add(ans, rad(1)),
      ];
      const distractors = fourWrongs(
        val(ans),
        wrongRads.map((w) => ({ t: tex(w), v: val(w) })),
      );
      if (!distractors) return null;
      return {
        content: `${stemHead(mm, nn)} $${f.t}$의 값을 구하시오.`,
        answer: M(tex(ans)),
        distractors,
        solution: [
          why(mm, nn),
          `$${ol("BC")}=${kk(mm)}$, $${ol("AC")}=${kk(nn)}\\,(k>0)$이라 하면 $${ol("AB")}=\\sqrt{(${kk(mm)})^{2}+(${kk(nn)})^{2}}=${h2 === 1 ? "" : tex(rad(1, h2))}k$`,
          `$\\sin A=${tex(trigOf(mm, nn).sA)}$, $\\cos A=${tex(trigOf(mm, nn).cA)}$, $\\tan A=${tex(trigOf(mm, nn).tA)}$`,
          `$\\sin B=${tex(trigOf(mm, nn).sB)}$, $\\cos B=${tex(trigOf(mm, nn).cB)}$, $\\tan B=${tex(trigOf(mm, nn).tB)}$`,
          `따라서 $${f.t}=${tex(ans)}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { m: mm, n: nn, form },
      };
    }
    if (form === 5) {
      // 둘레가 주어질 때 BC — 빗변이 자연수인 비
      const [a0, b0, c0] = pick(rng, PYTH);
      const [m, n] = hashOf([a0, b0], 2) ? [a0, b0] : [b0, a0];
      const k = intBetween(rng, 1, 4);
      const per = k * (a0 + b0 + c0);
      const ans = m * k;
      const wrongs: Wrong[] = [
        { t: `${n * k}${CM}`, v: n * k }, // 비를 거꾸로 놓은 값
        { t: `${c0 * k}${CM}`, v: c0 * k }, // 빗변
        { t: `${(per * m) / (m + n)}${CM}`, v: (per * m) / (m + n) }, // 둘레를 두 변만으로 나눈 값
        { t: `${ans + k}${CM}`, v: ans + k },
        { t: `${ans * 2}${CM}`, v: ans * 2 },
      ].filter((w) => Number.isInteger(w.v));
      const distractors = fourWrongs(ans, wrongs);
      if (!distractors) return null;
      return {
        content: `${stemHead(m, n)} $\\triangle ABC$의 둘레의 길이가 $${per}${CM}$이다. $${ol("BC")}$의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          why(m, n),
          `$${ol("BC")}=${kk(m)}$, $${ol("AC")}=${kk(n)}\\,(k>0)$이라 하면 $${ol("AB")}=\\sqrt{(${kk(m)})^{2}+(${kk(n)})^{2}}=${kk(c0)}$`,
          `둘레의 길이는 $${a0 + b0 + c0}k=${per}$이므로 $k=${k}$`,
          `따라서 $${ol("BC")}=${m}\\times ${k}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { m, n, form, k },
      };
    }
    // form 6 — 넓이가 주어질 때 AC
    const [m, n] = pick(rng, PLAIN_PAIRS);
    const [mm, nn] = hashOf([m, n, 6], 2) ? [m, n] : [n, m];
    const k = intBetween(rng, 1, 4);
    const area = (mm * nn * k * k) / 2;
    if (!Number.isInteger(area)) return null;
    const ans = nn * k;
    const wrongs: Wrong[] = [
      { t: `${mm * k}${CM}`, v: mm * k }, // 비를 거꾸로 놓은 값
      { t: `${nn * k * 2}${CM}`, v: nn * k * 2 }, // 넓이에서 1/2 을 빠뜨린 쪽
      { t: `${nn * k * k}${CM}`, v: nn * k * k },
      { t: `${ans + nn}${CM}`, v: ans + nn },
      { t: `${ans + 1}${CM}`, v: ans + 1 },
    ];
    const distractors = fourWrongs(ans, wrongs);
    if (!distractors) return null;
    return {
      content: `${stemHead(mm, nn)} $\\triangle ABC$의 넓이가 $${area}\\,\\mathrm{cm}^{2}$이다. $${ol("AC")}$의 길이를 구하시오.`,
      answer: M(`${ans}${CM}`),
      distractors,
      solution: [
        why(mm, nn),
        `$${ol("BC")}=${kk(mm)}$, $${ol("AC")}=${kk(nn)}\\,(k>0)$이라 하면 넓이는 $\\dfrac{1}{2}\\times ${kk(mm)}\\times ${kk(nn)}=${area}$`,
        `$k^{2}=${k * k}$이므로 $k=${k}$`,
        `따라서 $${ol("AC")}=${nn}\\times ${k}=${ans}${CM}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { m: mm, n: nn, form, k },
    };
  });
}

// ───────────────────────────── M3-114 평행사변형의 대각선이 이루는 각의 삼각비 ─────────────────────────────

type Diag = "BD" | "AC";
type TFn = "cos" | "sin" | "tan";
/** 각 A 의 크기, 변(AB 는 `a`, 45° 꼴은 a=c√2 의 c), AD=b, 대각선, 묻는 각 이름 */
function parallelogram(rng: Rng): MidGapBody {
  return attempt(600, () => {
    const A = pick(rng, [60, 120, 60, 120, 45, 135]);
    const diag: Diag = pick(rng, ["BD", "BD", "AC"]);
    const f: TFn = pick(rng, ["cos", "sin", "tan"]);
    const b = intBetween(rng, 3, 10);
    const special = A === 45 || A === 135;
    const c = intBetween(rng, 2, 8); // 60°꼴은 AB, 45°꼴은 AB=c√2
    if (!special && c === b) return null;
    if (diag === "AC") {
      // 대각선 AC 가 ∠A 의 이등분선 가까이 지나면 각의 글자가 놓일 자리가 없다(그림을 그려 본 결과
      // 치수가 빠졌다) — 두 쪽으로 나뉜 각이 20° 이상 차이 나는 짝만 쓴다.
      const ab = special ? c * Math.SQRT2 : c;
      const t = (A * Math.PI) / 180;
      const dac =
        (Math.atan2(ab * Math.sin(t), b + ab * Math.cos(t)) * 180) / Math.PI;
      if (Math.abs(dac - A / 2) < 20) return null;
    }
    const cosA = A === 60 ? 0.5 : A === 120 ? -0.5 : A === 45 ? 1 : -1; // 45°꼴은 a·cosA = ±c
    // 수선의 발까지: 60°꼴 AH = c/2, 45°꼴 AH = c. 높이: 60°꼴 c√3/2, 45°꼴 c.
    const foot = special ? q(c) : q(c, 2);
    const height: Rad = special ? rad(c) : rad(q(c, 2), 3);
    const sign = cosA > 0 ? 1 : -1;
    // BD 쪽 각은 L = b − a·cosA, AC 쪽 각은 L = b + a·cosA
    const L =
      diag === "BD"
        ? q(b * foot.d - sign * foot.n, foot.d)
        : q(b * foot.d + sign * foot.n, foot.d);
    if (L.n <= 0) return null; // 둔각 · 직각은 중학교 범위 밖
    const LL = rad(L);
    const d2 = add(mul(LL, LL), mul(height, height));
    const d2v = val(d2);
    if (Math.abs(d2v - Math.round(d2v)) > 1e-9) return null;
    const dLen = rad(1, Math.round(d2v));
    // 대각선이 자연수인 판을 더 자주 쓴다
    if (!dLen.has(1) && hashOf([A, b, c, diag === "BD" ? 1 : 0], 3) !== 0)
      return null;
    const of = (fn: TFn, l: Rad, h: Rad, d: Rad): Rad =>
      fn === "cos"
        ? mul(l, inv(d))
        : fn === "sin"
          ? mul(h, inv(d))
          : mul(h, inv(l));
    const ans = of(f, LL, height, dLen);
    // 오답 — 수선의 발을 반대쪽에 둔 값 · 사인과 코사인을 바꾼 값 · 두 변을 바꾼 값
    const Lother =
      diag === "BD"
        ? q(b * foot.d + sign * foot.n, foot.d)
        : q(b * foot.d - sign * foot.n, foot.d);
    const wrongRads: Rad[] = [];
    if (Lother.n > 0) {
      const lo = rad(Lother);
      const dd = val(add(mul(lo, lo), mul(height, height)));
      wrongRads.push(of(f, lo, height, rad(1, Math.round(dd))));
    }
    wrongRads.push(
      of(
        f === "cos" ? "sin" : f === "sin" ? "cos" : "tan",
        f === "tan" ? height : LL,
        f === "tan" ? LL : height,
        dLen,
      ),
    );
    if (f === "tan") wrongRads.push(mul(LL, inv(height)));
    wrongRads.push(
      of(f, rad(b), height, dLen),
      mul(ans, rad(2)),
      mul(ans, rad(q(1, 2))),
    );
    const distractors = fourWrongs(
      val(ans),
      wrongRads
        .filter((w) => w.size > 0)
        .map((w) => ({ t: tex(w), v: val(w) })),
    );
    if (!distractors) return null;
    const ABtex = special ? `${c === 1 ? "" : c}\\sqrt{2}` : `${c}`;
    const angName =
      diag === "BD"
        ? pick(rng, ["\\angle ADB", "\\angle DBC"])
        : pick(rng, ["\\angle CAD", "\\angle ACB"]);
    const alt =
      angName === "\\angle DBC"
        ? "\\angle ADB"
        : angName === "\\angle ACB"
          ? "\\angle CAD"
          : null;
    // 수선의 발 H 를 직선 AD 위에 내린다(대각선 BD 면 B 에서, AC 면 C 에서).
    const from = diag === "BD" ? "B" : "C";
    const Lname = diag === "BD" ? "HD" : "AH";
    const acute = A < 90;
    const hName = diag === "BD" ? "BH" : "CH";
    const ratio =
      f === "tan"
        ? `\\dfrac{${ol(hName)}}{${ol(Lname)}}`
        : `\\dfrac{${f === "cos" ? ol(Lname) : ol(hName)}}{${ol(diag)}}`;
    const solution = [
      `점 $${from}$에서 직선 $AD$에 내린 수선의 발을 $H$라 하자.`,
      diag === "BD"
        ? `$\\triangle ABH$에서 $\\angle BAH=${deg(acute ? A : 180 - A)}$이므로 $${ol("AH")}=${qTex(foot)}$, $${ol(hName)}=${tex(height)}$`
        : `$\\triangle CDH$에서 $\\angle CDH=${deg(acute ? A : 180 - A)}$이므로 $${ol("DH")}=${qTex(foot)}$, $${ol(hName)}=${tex(height)}$`,
      `$${ol(Lname)}=${b}${(diag === "BD") === acute ? "-" : "+"}${qTex(foot)}=${qTex(L)}$`,
      ...(f === "tan"
        ? []
        : [
            `$${ol(diag)}=\\sqrt{${ol(Lname)}^{2}+${ol(hName)}^{2}}=${tex(dLen)}$`,
          ]),
      ...(alt
        ? [`$${ol("AD")}\\parallel ${ol("BC")}$이므로 $x=${alt}$ (엇각)`]
        : []),
      `따라서 $\\${f} x=${ratio}=${tex(ans)}$`,
    ];
    const content = `그림과 같은 평행사변형 $ABCD$에서 $${ol("AB")}=${ABtex}${CM}$, $${ol("AD")}=${b}${CM}$, $\\angle A=${deg(A)}$이다. $${angName}=x$라 할 때, $\\${f} x$의 값을 구하시오.`;
    return {
      content,
      ...{ answer: M(tex(ans)), distractors },
      solution: solution.join("\n"),
      difficulty: "심화중",
      facts: {
        A,
        c,
        b,
        diag: diag === "BD" ? 0 : 1,
        f: ["cos", "sin", "tan"].indexOf(f),
        alt: alt ? 1 : 0,
      },
      figureSpec: parallelogramFigure(
        A,
        special ? c * Math.SQRT2 : c,
        b,
        diag,
        ABtex,
      ),
    };
  });
}

function parallelogramFigure(
  A: number,
  a: number,
  b: number,
  diag: Diag,
  abTex: string,
) {
  const pA: XY = [0, 0];
  const pB = polar(pA, a, A);
  const pD: XY = [b, 0];
  const pC: XY = [pB[0] + b, pB[1]];
  const { at } = placer([pA, pB, pC, pD], 220);
  const label = (t: string) => dimText(t);
  return {
    version: 2,
    points: { A: at(pA), B: at(pB), C: at(pC), D: at(pD) },
    segments: {
      s_AB: ["A", "B"],
      s_BC: ["B", "C"],
      s_CD: ["C", "D"],
      s_DA: ["D", "A"],
      [`s_${diag}`]: [diag[0], diag[1]],
    },
    angles: {
      aA: {
        vertex: "A",
        points: ["D", "B"],
        label: `${A}°`,
        radius: 14,
        label_distance: A === 45 ? 44 : 30,
      }, // 45° 쐐기는 좁아 글자를 더 안쪽으로
    },
    dimensions: {
      dAB: {
        points: ["A", "B"],
        label: label(abTex),
        side: "out",
        bow: 0.14,
        stroke: "dot",
      },
      // 각 A 의 글자가 아래로 나앉는 그림(좁은 쐐기 · 대각선 AC)에서도 치수가 빠지지 않게 글자를 D 쪽으로.
      dAD: {
        points: ["A", "D"],
        label: label(String(b)),
        side: "out",
        bow: 0.12,
        stroke: "dot",
        label_at: diag === "AC" ? 0.78 : 0.62,
      },
    },
    labels: {
      A: { text: "A", position: "SW" },
      B: { text: "B", position: A < 90 ? "NW" : "NW" },
      C: { text: "C", position: "NE" },
      D: { text: "D", position: "SE" },
    },
  };
}

export const GAP2_MID_F: TypeEntry[] = [
  midGapEntry(
    "중2",
    "유리수와 소수",
    "M2-111",
    "일차방정식의 해를 유한소수로 나타낼 수 없을 조건",
    finiteDecimal,
  ),
  midGapEntry(
    "중3",
    "원주각의 활용",
    "M3-111",
    "내심과 두 각의 이등분선이 외접원에서 자르는 호",
    incenterArcs,
  ),
  midGapEntry(
    "중3",
    "원의 접선",
    "M3-112",
    "한 꼭짓점을 공유하며 이어진 삼각형들의 내접원",
    chainedIncircles,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-113",
    "두 예각의 사인의 비와 삼각비의 값",
    sineRatio,
  ),
  midGapEntry(
    "중3",
    "삼각비의 활용",
    "M3-114",
    "평행사변형의 대각선이 이루는 각의 삼각비",
    parallelogram,
  ),
];
