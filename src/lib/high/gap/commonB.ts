/**
 * 고등 보강 유형 — 공통수학1 · 공통수학2 묶음 B (16유형).
 *
 * 답은 교과서 풀이대로 셈하고, 시험(`highGapCommonB.test.ts`)은 발문 글자에서 수를 다시 읽어
 * 전수 열거 · 대입으로 따로 낸다. 경우가 둘 이상인 유형(039 · 041)은 답을 모두 묻는다.
 */
import type { Rng } from "../../elementary/types";
import { box, type Maker } from "../../middle/chooseShared";
import { cTex, fact, nCr, nPr, pTex, timesTex } from "../h1Perm";
import { eul, eun, ga, gwa, ira, ro } from "../josa";
import {
  gcd,
  type Q,
  q,
  qAdd,
  qMul,
  qTex,
  type Surd,
  surd,
  surdTex,
} from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  numAnswer,
  nz,
  pickDistractors,
  pickOne,
  randInt,
} from "../pick";
import {
  evalAt,
  factorParen,
  factorTex,
  fromRoots,
  linTex,
  paren,
  polyTex,
} from "../poly";
import type { HighTypeEntry } from "../types";
import { type GapBody, gapEntry } from "./shared";

const C1 = "공통수학1";
const C2 = "공통수학2";

const setTex = (xs: readonly number[]): string => `\\{${xs.join(", ")}\\}`;
const list = (xs: readonly number[]): string =>
  xs.map((x) => `$${x}$`).join(", ");
const lines = (...xs: string[]): string => xs.join("\n");
/** `(x-3)^{2}` · `x^{2}` */
const sq = (r: number, v: string): string => `${factorParen(r, v)}^{2}`;
const circleTex = (h: number, k: number, r2: number): string =>
  `${sq(h, "x")}+${sq(k, "y")}=${r2}`;

// ───────────────────────────── H1-039 ─────────────────────────────

function bijectiveLinear(rng: Rng): GapBody {
  return attempt(() => {
    const mode = randInt(rng, 0, 2);
    const p = randInt(rng, -4, 3);
    const w = randInt(rng, mode === 2 ? 3 : 2, 5);
    const a = randInt(rng, 2, 4);
    const lo = randInt(rng, -7, 3);
    const e = p + w;
    const hi = lo + a * w;
    const b1 = lo - a * p;
    const b2 = hi + a * p;
    // 정의역이 원점에 대칭이면 두 경우의 b 가 같아 나누는 뜻이 옅어진다.
    if (hi > 15 || p + e === 0 || b1 === 0 || b2 === 0) return null;
    const pair = (x: number, y: number) => `(${x}, ${y})`;
    const nums = (...xs: number[]) => [...xs].sort((x, y) => x - y).join(", ");
    let ask: string;
    let answer: string;
    let wrong: string[];
    let last: string;
    let k = 0;
    if (mode === 0) {
      ask = "상수 $a$, $b$의 순서쌍 $(a, b)$를 모두 구하시오.";
      answer = `${pair(a, b1)}, ${pair(-a, b2)}`;
      wrong = [
        pair(a, b1),
        pair(-a, b2),
        `${pair(a, b2)}, ${pair(-a, b1)}`,
        `${pair(a, b1)}, ${pair(-a, -b1)}`,
        `${pair(a, -b1)}, ${pair(-a, -b2)}`,
      ].filter((s) => s !== answer);
      last = `따라서 구하는 순서쌍은 $${answer}$이다.`;
    } else {
      if (mode === 2) k = randInt(rng, p + 1, e - 1);
      const [v1, v2] =
        mode === 1 ? [a * b1, -a * b2] : [a * k + b1, -a * k + b2];
      if (v1 === v2 || v1 === 0 || v2 === 0 || v1 === -v2) return null;
      const what = mode === 1 ? "ab" : `f(${k})`;
      ask =
        mode === 1
          ? "상수 $a$, $b$에 대하여 $ab$의 값을 모두 구하시오."
          : `$f(${k})$의 값을 모두 구하시오. (단, $a$, $b$는 상수이다.)`;
      answer = nums(v1, v2);
      wrong = [`${v1}`, `${v2}`, nums(v1, -v2), nums(-v1, v2), nums(-v1, -v2)];
      last = `따라서 $${what}$의 값은 $a=${a}$일 때 $${v1}$, $a=${-a}$일 때 $${v2}$이다.`;
    }
    const distractors = pickDistractors(rng, answer, wrong);
    if (!distractors) return null;
    const at = (x: number) =>
      linTex([
        [x, "a"],
        [1, "b"],
      ]);
    return {
      content: `두 집합 $X=\\{x\\mid ${p}\\le x\\le ${e}\\}$, $Y=\\{y\\mid ${lo}\\le y\\le ${hi}\\}$에 대하여 $X$에서 $Y$로의 함수 $f(x)=ax+b$가 일대일대응일 때, ${ask}`,
      answer: $(answer),
      distractors,
      solution: lines(
        "일대일대응이려면 치역이 $Y$ 전체여야 하고, $a=0$이면 상수함수이므로 $a\\ne 0$이다.",
        `(i) $a>0$일 때, $f(${p})=${lo}$, $f(${e})=${hi}$이므로 $${at(p)}=${lo}$, $${at(e)}=${hi}$`,
        `두 식을 연립하여 풀면 $a=${a}$, $b=${b1}$`,
        `(ii) $a<0$일 때, $f(${p})=${hi}$, $f(${e})=${lo}$이므로 $${at(p)}=${hi}$, $${at(e)}=${lo}$`,
        `두 식을 연립하여 풀면 $a=${-a}$, $b=${b2}$`,
        last,
      ),
      difficulty: "응용",
      facts: { mode, p, e, lo, hi, a, k },
    };
  });
}

// ───────────────────────────── H1-041 ─────────────────────────────

type Line = readonly [number, number, number];

/** `Ax+By+C=0` 을 서로소 · 첫 계수 양수로. */
function normLine(A: number, B: number, C: number): Line {
  const g = gcd(gcd(A, B), C) * (A < 0 || (A === 0 && B < 0) ? -1 : 1);
  return [A / g + 0, B / g + 0, C / g + 0];
}

function lineTex([A, B, C]: Line): string {
  if (B === 0 && A === 1) return `x=${-C + 0}`;
  if (A === 0 && B === 1) return `y=${-C + 0}`;
  return `${linTex(
    [
      [A, "x"],
      [B, "y"],
    ],
    C,
  )}=0`;
}

function tangentsFromPoint(rng: Rng): GapBody {
  return attempt(() => {
    const mode = pickOne(rng, [0, 0, 1, 2]);
    const h = nz(rng, -4, 4);
    const k = nz(rng, -4, 4);
    const r2 =
      mode === 2 ? pickOne(rng, [1, 2, 4, 5, 8, 10]) : pickOne(rng, [1, 4, 9]);
    const r = Math.sqrt(r2);
    const s = pickOne(rng, [1, -1]);
    // P = 중심 + (u, v). u=±r 이면 x축에 수직, v=±r 이면 y축에 수직인 접선이 하나 있다.
    const u = mode === 0 ? s * r : nz(rng, -7, 7);
    const v = mode === 1 ? s * r : nz(rng, -7, 7);
    if (u * u + v * v <= r2) return null;
    if (mode !== 0 && u * u === r2) return null;
    if (mode !== 1 && v * v === r2) return null;
    const px = h + u;
    const py = k + v;
    if (Math.abs(px) > 8 || Math.abs(py) > 8 || (px === 0 && py === 0))
      return null;

    // (u²−r²)m² − 2uv·m + (v²−r²) = 0
    const A = u * u - r2;
    const B = -2 * u * v;
    const C = v * v - r2;
    const slopes: Q[] = [];
    if (mode === 0) slopes.push(q(-C, B));
    else {
      const root = Math.sqrt(r2 * (u * u + v * v - r2));
      if (!Number.isInteger(root)) return null;
      slopes.push(q(u * v - root, A), q(u * v + root, A));
    }
    if (slopes.some((m) => Math.abs(m.n) > 12 || m.d > 12)) return null;
    const through = (m: Q): Line => normLine(m.n, -m.d, m.d * py - m.n * px);
    const vert: Line = [1, 0, -px + 0];
    const horiz: Line = [0, 1, -py + 0];
    const flip = (m: Q): Q => q(-m.n, m.d);
    const inv = (m: Q): Q => q(m.d, m.n);
    const join = (xs: readonly Line[]) =>
      xs
        .map(lineTex)
        .sort((a, b) => a.length - b.length || (a < b ? -1 : 1))
        .join(", ");
    let truth: Line[];
    let wrong: Line[][];
    if (mode === 2) {
      const [m1, m2] = slopes as [Q, Q];
      truth = [through(m1), through(m2)];
      wrong = [
        [through(flip(m1)), through(flip(m2))],
        [through(inv(m1)), through(inv(m2))],
        [through(m1), through(flip(m2))],
        [through(flip(m1)), through(m2)],
        [through(m1), vert],
      ];
    } else {
      const m = slopes.find((x) => x.n !== 0)!;
      const [ax, other] = mode === 0 ? [vert, horiz] : [horiz, vert];
      truth = [ax, through(m)];
      wrong = [
        [other, through(m)],
        [ax, through(flip(m))],
        [ax, through(inv(m))],
        [other, through(flip(m))],
      ];
    }
    const answer = join(truth);
    const distractors = pickDistractors(
      rng,
      answer,
      wrong.filter((w) => new Set(w.map(lineTex)).size === 2).map(join),
    );
    if (!distractors) return null;

    const general = rng() < 0.35;
    const circle = general
      ? `x^{2}+y^{2}${linTex([[-2 * h, "x"]]).replace(/^(?!-)/, "+")}${linTex([[-2 * k, "y"]], h * h + k * k - r2).replace(/^(?!-)/, "+")}=0`
      : circleTex(h, k, r2);
    const rTex = surdTex(surd(0, 1, r2));
    const g = gcd(gcd(A, B), C);
    const eqTex = `${polyTex(
      [C / g, B / g, A / g].map(
        (x) => x * (A / g < 0 || (A === 0 && B < 0) ? -1 : 1),
      ),
      "m",
    )}=0`;
    const mTex =
      slopes.length === 1
        ? `$m=${qTex(slopes[0]!)}$`
        : slopes.map((m) => `$m=${qTex(m)}$`).join(" 또는 ");
    return {
      content: `점 $(${px}, ${py})$에서 원 $${circle}$에 그은 접선의 방정식을 모두 구하시오.`,
      answer: $(answer),
      distractors,
      solution: lines(
        ...(general
          ? [
              `원의 방정식을 고치면 $${circleTex(h, k, r2)}$이므로 중심은 $(${h}, ${k})$, 반지름의 길이는 $${rTex}$이다.`,
            ]
          : []),
        `점 $(${px}, ${py})$${eul(String(py))} 지나고 기울기가 $m$인 직선은 $${factorTex(py, "y")}=m${factorParen(px)}$, 즉 $${linTex(
          [
            [1, "mx"],
            [-1, "y"],
            [-px, "m"],
          ],
          py,
        )}=0$`,
        `원의 중심 $(${h}, ${k})$${gwa(String(k))} 이 직선 사이의 거리가 반지름의 길이 $${rTex}$${gwa(rTex)} 같으므로 $\\dfrac{|${polyTex([v, -u], "m")}|}{\\sqrt{m^{2}+1}}=${rTex}$`,
        `양변을 제곱하여 정리하면 $${eqTex}$이므로 ${mTex}`,
        ...(mode === 0
          ? [
              `기울기로 나타낼 수 없는 직선 $x=${px}$도 중심까지의 거리가 $${rTex}$이므로 접선이다.`,
            ]
          : []),
        `따라서 접선의 방정식은 ${truth.map((l) => `$${lineTex(l)}$`).join(", ")}이다.`,
      ),
      difficulty: mode === 2 ? "응용" : "심화하",
      facts: { mode, h, k, r2, px, py },
    };
  });
}

// ───────────────────────────── H1-045 ─────────────────────────────

function cubicByDivisibility(rng: Rng): GapBody {
  return attempt(() => {
    const chain = rng() < 0.5;
    const lead = randInt(rng, 1, 3);
    const step = randInt(rng, 1, 4);
    const p = randInt(rng, -4, 3);
    const o = chain ? p + step : nz(rng, -4, 4);
    if (o === p || (!chain && Math.abs(o - p) === step)) return null;
    if ((lead * (step + p + o)) % 2 !== 0) return null;
    const c2 = (-3 * lead * (step + p + o)) / 2;
    const c1 = 3 * lead * p * o - step * c2 - lead * step * step;
    const s = randInt(rng, -3, 4);
    const t = randInt(rng, -3, 6);
    const zeros = [p, p + step, o, o + step];
    if (s === t || zeros.includes(s) || zeros.includes(t)) return null;
    const c0 = randInt(rng, -9, 9);
    const f = [c0, c1, c2, lead];
    const R = evalAt(f, s);
    const ans = evalAt(f, t);
    if (R === 0 || R === ans || Math.abs(R) > 60 || Math.abs(ans) > 150)
      return null;
    const [r1, r2] = [p, o].sort(
      (x, y) => Math.abs(x) - Math.abs(y) || y - x,
    ) as [number, number];
    const div = `${factorParen(r1)}${factorParen(r2)}`;
    const diff = `f(x+${step})-f(x)`;
    const steps: string[] = [
      `조건 (나)에서 $${diff}$에 $x=${p}$, $x=${o}$${eul(String(o))} 대입하면 $0$이므로 $f(${p + step})=f(${p})$, $f(${o + step})=f(${o})$`,
    ];
    if (chain) {
      const [z1, z2, z3] = [p, p + step, p + 2 * step] as [
        number,
        number,
        number,
      ];
      const cubic = `${coefPrefix(lead)}${factorTexOrder([z1, z2, z3])}`;
      const K = evalAt(f, p);
      const part = lead * (s - z1) * (s - z2) * (s - z3);
      const partT = lead * (t - z1) * (t - z2) * (t - z3);
      steps.push(
        `즉 $f(${z1})=f(${z2})=f(${z3})$이므로 이 값을 $k$라 하면 $f(x)-k$는 $${factorTex(z1)}$, $${factorTex(z2)}$, $${factorTex(z3)}$${ro(factorTex(z3))} 나누어떨어진다.`,
        `최고차항의 계수가 $${lead}$이므로 $f(x)=${cubic}+k$`,
        `조건 (가)에서 $f(${s})=${R}$이므로 $${part}+k=${R}$, 즉 $k=${K}$`,
        `따라서 $f(${t})=${partT}${K < 0 ? K : `+${K}`}=${ans}$`,
      );
      if (K === 0) return null;
    } else {
      const eqOf = (x: number) => {
        const y = x + step;
        return `${linTex([
          [x + y, "a"],
          [1, "b"],
        ])}=${-lead * (x * x + x * y + y * y) + 0}`;
      };
      steps.push(
        `$f(x)=${coefPrefix(lead)}x^{3}+ax^{2}+bx+c$${ira("c")} 하고 두 식을 정리하면 $${eqOf(p)}$, $${eqOf(o)}$`,
        `두 식을 연립하여 풀면 $a=${c2}$, $b=${c1}$`,
        `조건 (가)에서 $f(${s})=${R}$이므로 $${R - c0}+c=${R}$, 즉 $c=${c0}$`,
        `따라서 $f(x)=${polyTex(f)}$이므로 $f(${t})=${ans}$`,
      );
    }
    return {
      content: lines(
        `최고차항의 계수가 $${lead}$인 삼차다항식 $f(x)$가 다음 조건을 만족시킬 때, $f(${t})$의 값을 구하시오.`,
        `(가) $f(x)$를 $${factorTex(s)}$${ro(factorTex(s))} 나누었을 때의 나머지는 $${R}$이다.`,
        `(나) $${diff}$는 $${div}$${ro(div)} 나누어떨어진다.`,
      ),
      answer: numAnswer(ans),
      solution: lines(...steps),
      difficulty: chain ? "심화중" : "심화하",
      facts: { lead, step, p, o, s, R, t },
    };
  });
}

/** 인수의 곱 — `x` 는 맨 앞에. */
function factorTexOrder(roots: readonly number[]): string {
  return [...roots]
    .sort((a, b) => Number(b === 0) - Number(a === 0))
    .map((r) => factorParen(r))
    .join("");
}

// ───────────────────────────── H1-046 ─────────────────────────────

const W = "\\omega";
const WB = "\\overline{\\omega}";
const wPow = (r: number) => ["1", W, `${W}^{2}`][r % 3]!;

function eqMaker(
  make: (rng: Rng) => {
    l: string;
    v: string;
    bad: readonly string[];
    why: string;
  },
): Maker {
  return (rng, ok) => {
    const { l, v, bad, why } = make(rng);
    return { t: `$${l}=${ok ? v : pickOne(rng, bad)}$`, ok, why };
  };
}

const OMEGA: readonly Maker[] = [
  eqMaker((rng) => {
    const n = randInt(rng, 10, 100);
    const r = n % 3;
    const conj = rng() < 0.5;
    const v = r === 0 ? 2 : -1;
    const body = (e: string) =>
      conj ? `${W}^{${e}}+${WB}^{${e}}` : `${W}^{${e}}+\\dfrac{1}{${W}^{${e}}}`;
    return {
      l: body(String(n)),
      v: String(v),
      bad: v === 2 ? ["-1", "1", "0"] : ["2", "1", "0"],
      why:
        `$${n}=3\\times ${(n - r) / 3}${r ? `+${r}` : ""}$이므로 $${W}^{${n}}=${wPow(r)}$이고, ` +
        (conj
          ? `$${WB}^{${n}}=${wPow(2 * r)}$`
          : `$\\dfrac{1}{${W}^{${n}}}=${wPow(2 * r)}$`) +
        `이다. 두 수의 합은 $${v}$이다.`,
    };
  }),
  eqMaker((rng) => {
    const n = 3 * randInt(rng, 4, 33) + pickOne(rng, [0, 2]);
    const v = n % 3 === 2 ? 0 : 1;
    return {
      l: `1+${W}+${W}^{2}+\\cdots+${W}^{${n}}`,
      v: String(v),
      bad: v === 0 ? ["1", "-1"] : ["0", "-1"],
      why:
        `항은 $${n + 1}$개이고 이어진 세 항의 합은 $0$이므로 ` +
        (v === 0
          ? "모두 더하면 $0$이다."
          : `남는 항 $${W}^{${n}}=1$이 합이다.`),
    };
  }),
  eqMaker((rng) => {
    const n = 3 * randInt(rng, 1, 11);
    const two = rng() < 0.5;
    const v = n % 2 === 0 ? 1 : -1;
    return {
      l: `(1+${two ? `${W}^{2}` : W})^{${n}}`,
      v: String(v),
      bad: [String(-v)],
      why: `$1+${two ? `${W}^{2}` : W}=${two ? `-${W}` : `-${W}^{2}`}$이고 $${W}^{3}=1$이므로 $(1+${two ? `${W}^{2}` : W})^{${n}}=(-1)^{${n}}=${v}$이다.`,
    };
  }),
  eqMaker((rng) => {
    const [l, why] = pickOne(rng, [
      [
        `\\dfrac{${W}^{2}}{1+${W}}`,
        `$1+${W}=-${W}^{2}$이므로 식의 값은 $-1$이다.`,
      ],
      [
        `\\dfrac{${W}}{1+${W}^{2}}`,
        `$1+${W}^{2}=-${W}$이므로 식의 값은 $-1$이다.`,
      ],
      [
        `\\dfrac{1+${W}}{${WB}}`,
        `$1+${W}=-${W}^{2}$이고 $${WB}=${W}^{2}$이므로 식의 값은 $-1$이다.`,
      ],
    ] as const);
    return { l, v: "-1", bad: ["1"], why };
  }),
  eqMaker(() => ({
    l: `(${W}-${WB})^{2}`,
    v: "-3",
    bad: ["3", "5"],
    why: `$(${W}-${WB})^{2}=(${W}+${WB})^{2}-4${W}${WB}=1-4=-3$이다.`,
  })),
  eqMaker((rng) =>
    rng() < 0.5
      ? {
          l: WB,
          v: `${W}^{2}`,
          bad: [`-${W}^{2}`, `1+${W}`],
          why: `$${W}+${WB}=-1$이므로 $${WB}=-1-${W}=${W}^{2}$이다.`,
        }
      : {
          l: `${WB}^{2}`,
          v: W,
          bad: [`-${W}`, `1+${W}^{2}`],
          why: `$${WB}=${W}^{2}$이므로 $${WB}^{2}=${W}^{4}=${W}$이다.`,
        },
  ),
  eqMaker((rng) => {
    const a = randInt(rng, 2, 6);
    const plus = rng() < 0.5;
    const s = plus ? "+" : "-";
    const v = plus ? a * a - a + 1 : a * a + a + 1;
    return {
      l: `(${a}${s}${W})(${a}${s}${WB})`,
      v: String(v),
      bad: [String(plus ? a * a + a + 1 : a * a - a + 1), String(a * a + 1)],
      why: `전개하면 $${a * a}${s}${a}(${W}+${WB})+${W}${WB}=${a * a}${plus ? "-" : "+"}${a}+1=${v}$이다.`,
    };
  }),
  eqMaker((rng) => {
    const plus = rng() < 0.5;
    const s = plus ? "+" : "-";
    return {
      l: `\\dfrac{1}{1${s}${W}}+\\dfrac{1}{1${s}${WB}}`,
      v: "1",
      bad: plus ? ["-1", "3"] : ["-1", "3", "\\dfrac{1}{3}"],
      why: `통분하면 분자는 $2${s}(${W}+${WB})=${plus ? 1 : 3}$, 분모는 $1${s}(${W}+${WB})+${W}${WB}=${plus ? 1 : 3}$이므로 식의 값은 $1$이다.`,
    };
  }),
  eqMaker(() => ({
    l: `\\dfrac{1}{${W}}-\\dfrac{1}{${WB}}`,
    v: `${WB}-${W}`,
    bad: [`${W}-${WB}`],
    why: `$${W}${WB}=1$에서 $\\dfrac{1}{${W}}=${WB}$, $\\dfrac{1}{${WB}}=${W}$이므로 식은 $${WB}-${W}$${ga(W)} 된다.`,
  })),
];

function omegaBox(rng: Rng): GapBody {
  const eq = pickOne(rng, ["x^{3}=1", "x^{3}-1=0", "x^{2}+x+1=0"]);
  const cubic = eq.startsWith("x^{3}");
  const b = box(
    rng,
    `${cubic ? "삼차" : "이차"}방정식 $${eq}$의 한 허근을 $${W}$라 할 때, 옳은 것만을 <보기>에서 있는 대로 고른 것은? (단, $${WB}$는 $${W}$의 켤레복소수이다.)`,
    OMEGA,
    4,
  );
  return {
    ...b,
    solution: lines(
      `$${W}^{2}+${W}+1=0$이므로 $${W}^{3}=1$이고, 다른 허근은 $${WB}$이므로 $${W}+${WB}=-1$, $${W}${WB}=1$이다.`,
      b.solution,
    ),
    difficulty: "응용",
  };
}

// ───────────────────────────── H1-056 ─────────────────────────────

/** 여덟 번 곱하면 1 이 되는 수의 실수부 — `a + b·(√2/2)` 의 `[a, b]`. */
const COS8 = [
  [1, 0],
  [0, 1],
  [0, 0],
  [0, -1],
  [-1, 0],
  [0, -1],
  [0, 0],
  [0, 1],
] as const;
const mod8 = (n: number) => ((n % 8) + 8) % 8;

/** `z^{e}+z^{2e}+…` 의 처음 r 항 합 — [실수부, 허수부]. */
function rootSum(e: number, r: number): [Surd, Surd] {
  const s = [0, 0, 0, 0];
  for (let j = 1; j <= r; j += 1) {
    const c = COS8[mod8(e * j)]!;
    const i = COS8[mod8(e * j - 2)]!;
    s[0]! += c[0];
    s[1]! += c[1];
    s[2]! += i[0];
    s[3]! += i[1];
  }
  return [surd(2 * s[0]!, s[1]!, 2, 2), surd(2 * s[2]!, s[3]!, 2, 2)];
}

function cplxTex([re, im]: readonly [Surd, Surd]): string {
  const zero = (s: Surd) => s.a === 0 && s.b === 0;
  if (zero(im)) return surdTex(re);
  // 부호는 두 항이 다 0 이하일 때만 밖으로 뺀다 — `(1-\sqrt{2})i` 를 `-(\sqrt{2}-1)i` 로 쓰지 않는다.
  const neg = im.a <= 0 && im.b <= 0;
  const m = neg ? surd(-im.a, -im.b, 2, im.d) : im;
  const mixed = m.a !== 0 && m.b !== 0;
  const body =
    m.a === 1 && m.b === 0 && m.d === 1
      ? "i"
      : mixed && m.d === 1
        ? `(${m.a < 0 ? `${surdTex(surd(0, m.b, 2))}${m.a}` : surdTex(m)})i`
        : `${surdTex(m)}i`;
  if (zero(re)) return neg ? `-${body}` : body;
  return `${surdTex(re)}${neg ? "-" : "+"}${body}`;
}

const EIGHTH: readonly (readonly [string, number])[] = [
  ["\\dfrac{1+i}{\\sqrt{2}}", 1],
  ["\\dfrac{\\sqrt{2}}{1-i}", 1],
  ["\\dfrac{\\sqrt{2}i}{1+i}", 1],
  ["\\dfrac{-1+i}{\\sqrt{2}}", 3],
  ["\\dfrac{\\sqrt{2}i}{1-i}", 3],
  ["\\dfrac{1-i}{\\sqrt{2}}", 7],
  ["\\dfrac{\\sqrt{2}}{1+i}", 7],
];

function cyclicPowerSum(rng: Rng): GapBody {
  return attempt(() => {
    const [zTex, e0] = pickOne(rng, EIGHTH);
    const recip = rng() < 0.35;
    const e = recip ? mod8(-e0) : e0;
    const r = pickOne(rng, [1, 3, 4, 7]);
    const n = 8 * randInt(rng, 2, rng() < 0.5 ? 12 : 252) + r;
    const answer = cplxTex(rootSum(e, r));
    const one = rootSum(e, 1);
    const distractors = pickDistractors(rng, answer, [
      ...[1, 2, 3, 4, 7, 8].map((j) => cplxTex(rootSum(e, j))),
      cplxTex(rootSum(mod8(-e), r)),
      cplxTex(rootSum(mod8(e + 4), r)),
    ]);
    if (!distractors) return null;
    const sum = recip
      ? `\\dfrac{1}{z}+\\dfrac{1}{z^{2}}+\\dfrac{1}{z^{3}}+\\cdots+\\dfrac{1}{z^{${n}}}`
      : `z+z^{2}+z^{3}+\\cdots+z^{${n}}`;
    const v = recip ? "w" : "z";
    const sqVal = mod8(2 * e) === 2 ? "i" : "-i";
    const head = Array.from({ length: Math.min(r, 4) }, (_, j) =>
      j === 0 ? v : `${v}^{${j + 1}}`,
    ).join("+");
    return {
      content: `$z=${zTex}$일 때, $${sum}$의 값을 구하시오. (단, $i=\\sqrt{-1}$이다.)`,
      answer: $(answer),
      distractors,
      solution: lines(
        recip
          ? `$w=\\dfrac{1}{z}$${ira("\\dfrac{1}{z}")} 하고 간단히 하면 $w=${cplxTex(one)}$`
          : `$z$를 간단히 하면 $z=${cplxTex(one)}$`,
        `$${v}^{2}=${sqVal}$, $${v}^{4}=-1$, $${v}^{8}=1$이므로 $${v}$의 거듭제곱은 $8$개마다 되풀이된다.`,
        `$${v}^{5}=-${v}$, $${v}^{6}=-${v}^{2}$, $${v}^{7}=-${v}^{3}$, $${v}^{8}=-${v}^{4}$이므로 이어진 $8$개의 합은 $0$이다.`,
        `$${n}=8\\times ${(n - r) / 8}+${r}$이므로 구하는 합은 ${r === 1 ? `$${v}^{${n}}=${v}$와 같다.` : `처음 $${r}$개의 합과 같다.`}`,
        r === 7
          ? `따라서 구하는 값은 $0-${v}^{8}=-1$이다.`
          : r === 1
            ? `따라서 구하는 값은 $${v}=${answer}$이다.`
            : `$${v}^{3}=${v}^{2}\\times ${v}=${cplxTex(pointAt(3 * e))}$이므로 구하는 값은 $${head}=${answer}$이다.`,
      ),
      difficulty: "응용",
      facts: { e, r, n, recip: Number(recip) },
    };
  });
}

/** 한 거듭제곱의 값. */
function pointAt(e: number): [Surd, Surd] {
  return rootSum(mod8(e), 1);
}

// ───────────────────────────── H1-059 ─────────────────────────────

function rationalAxisDistance(rng: Rng): GapBody {
  return attempt(() => {
    const p = randInt(rng, 1, 6);
    const c = randInt(rng, 1, 6);
    const k = randInt(rng, 2, 16);
    const combined = rng() < 0.5;
    const rect = rng() < 0.35;
    if (combined && k === p * c) return null;
    const m = rect ? 2 : 1;
    const root = surd(0, 1, k);
    const val = surd(m * (p + c), 2 * m, k);
    const answer = surdTex(val);
    const wrong = [
      surd(0, 2 * m, k),
      surd(m * (p + c), m, k),
      surd(m * p, 2 * m, k),
      surd(m * c, 2 * m, k),
      surd(m * (p + c), 4 * m, k),
      surd(p + c, 2, k),
    ].map(surdTex);
    const distractors = pickDistractors(rng, answer, wrong);
    if (!distractors) return null;
    const fn = combined
      ? `\\dfrac{${polyTex([k - p * c, c])}}{x-${p}}`
      : `\\dfrac{${k}}{x-${p}}+${c}`;
    const rootTex = surdTex(root);
    const minSum = surdTex(surd(p + c, 2, k));
    const ask = rect
      ? "사각형 $OQPR$의 둘레의 길이의 최솟값을 구하시오. (단, $O$는 원점이다.)"
      : "$\\overline{PQ}+\\overline{PR}$의 최솟값을 구하시오.";
    return {
      content: `유리함수 $y=${fn}$ $(x>${p})$의 그래프 위의 점 $P$에서 $x$축, $y$축에 내린 수선의 발을 각각 $Q$, $R$${ira("R")} 할 때, ${ask}`,
      answer: $(answer),
      distractors,
      solution: lines(
        ...(combined
          ? [`함수의 식을 고치면 $y=\\dfrac{${k}}{x-${p}}+${c}$이다.`]
          : []),
        `점 $P$의 $x$좌표를 $t$라 하면 $t>${p}$이고 $\\overline{PR}=t$, $\\overline{PQ}=\\dfrac{${k}}{t-${p}}+${c}$`,
        `$\\overline{PQ}+\\overline{PR}=(t-${p})+\\dfrac{${k}}{t-${p}}+${p + c}$`,
        `$t-${p}>0$이므로 산술평균과 기하평균의 관계에 의하여 $(t-${p})+\\dfrac{${k}}{t-${p}}\\ge 2\\sqrt{${k}}${k !== root.r || root.b === 0 ? `=${surdTex(surd(0, 2, k))}` : ""}$`,
        `등호는 $t-${p}=${rootTex}$일 때 성립하므로 $\\overline{PQ}+\\overline{PR}$의 최솟값은 $${minSum}$이다.`,
        ...(rect
          ? [
              `사각형 $OQPR$은 직사각형이고 둘레의 길이는 $2(\\overline{PQ}+\\overline{PR})$이므로 최솟값은 $${answer}$이다.`,
            ]
          : []),
      ),
      difficulty: rect || combined ? "심화하" : "응용",
      facts: { p, c, k, rect: Number(rect) },
    };
  });
}

// ───────────────────────────── H1-067 ─────────────────────────────

type PermQuad = {
  n: number;
  r: number;
  a: number;
  b: number;
  s: number;
  sg: number;
  x1: number;
  x2: number;
};

/** `a x² − sg·C x + s·b·P = 0` 이 서로 다른 0 아닌 정수근을 갖는 것 전부. */
const PERM_QUADS: readonly PermQuad[] = (() => {
  const out: PermQuad[] = [];
  for (let n = 3; n <= 9; n += 1)
    for (let r = 2; r <= Math.min(4, n - 1); r += 1)
      for (let a = 1; a <= 7; a += 1)
        for (let b = 1; b <= 4; b += 1)
          for (const s of [1, -1])
            for (const sg of [1, -1]) {
              const C = nCr(n, r);
              const P = nPr(n, r);
              if (C % a !== 0 || (b * P) % a !== 0 || gcd(a, b) !== 1) continue;
              const S = (sg * C) / a;
              const D = S * S - (4 * s * b * P) / a;
              const d = Math.sqrt(D);
              if (!(D > 0) || !Number.isInteger(d)) continue;
              const x1 = (S - d) / 2;
              const x2 = (S + d) / 2;
              if (Math.max(Math.abs(x1), Math.abs(x2)) > 15) continue;
              out.push({ n, r, a, b, s, sg, x1, x2 });
            }
  return out;
})();

function permCombQuadratic(rng: Rng): GapBody {
  const { n, r, a, b, s, sg, x1, x2 } = pickOne(rng, PERM_QUADS);
  const C = nCr(n, r);
  const P = nPr(n, r);
  const ct = cTex("n", "r");
  const pt = pTex("n", "r");
  const [ask, ans] = pickOne(rng, [
    ["n+r", n + r],
    ["nr", n * r],
    ["2n+r", 2 * n + r],
  ] as const);
  const over = (body: string, den: number) =>
    den === 1 ? body : `\\dfrac{${body}}{${den}}`;
  const bp = b === 1 ? pt : `${b}\\times ${pt}`;
  const show = b === 1 ? pt : `${b}\\,${pt}`;
  const falling = Array.from({ length: r }, (_, i) =>
    i === 0 ? "n" : `(n-${i})`,
  ).join("");
  return {
    content: `$x$에 대한 이차방정식 $${coefPrefix(a)}x^{2}${sg > 0 ? "-" : "+"}${ct}\\,x${s > 0 ? "+" : "-"}${show}=0$의 두 근이 $${x1}$, $${x2}$일 때, $${ask}$의 값을 구하시오. (단, $n$, $r$${eun("r")} 자연수이다.)`,
    answer: $(ans),
    solution: lines(
      `근과 계수의 관계에서 두 근의 합은 $${sg > 0 ? "" : "-"}${over(ct, a)}=${x1}+${paren(x2)}=${x1 + x2}$이므로 $${ct}=${C}$`,
      `두 근의 곱은 $${s > 0 ? "" : "-"}${over(bp, a)}=${paren(x1)}\\times ${paren(x2)}=${x1 * x2}$이므로 $${pt}=${P}$`,
      `$${pt}=r!\\times ${ct}$이므로 $r!=\\dfrac{${P}}{${C}}=${fact(r)}$, 즉 $r=${r}$`,
      `$${pTex("n", r)}=${falling}=${P}=${timesTex(Array.from({ length: r }, (_, i) => n - i))}$이므로 $n=${n}$`,
      `따라서 $${ask}=${ans}$`,
    ),
    difficulty: "응용",
    facts: { n, r, a, b, s, x1, x2 },
  };
}

// ───────────────────────────── H1-071 ─────────────────────────────

function integerSolutionCount(rng: Rng): GapBody {
  return attempt(() => {
    const m = randInt(rng, -5, 5);
    const w = randInt(rng, 4, 8);
    const n = m + w;
    const closed = rng() < 0.6;
    const abs = w % 2 === 0 && rng() < 0.4;
    const ints: number[] = [];
    for (let x = closed ? m : m + 1; x <= (closed ? n : n - 1); x += 1)
      ints.push(x);
    const dir = pickOne(rng, [1, -1]);
    // 고정된 끝 c 에서 a 쪽으로 가는 차례
    const es = dir > 0 ? ints : [...ints].reverse();
    const between = rng() < 0.55;
    const eqOk = rng() < 0.5;
    const c = es[0]! + dir * randInt(rng, -2, between ? 1 : -1);
    if (c === 0 && rng() < 0.7) return null;
    const beyond = (x: number, y: number) => (x - y) * dir > 0;

    let inT: number; // 들어가야 하는 끝 정수
    let outT: number; // 빠져야 하는 정수
    let K: number;
    let chosen: number[];
    let why: string;
    let sol2: string;
    if (between) {
      const usable = es.filter((x) => beyond(x, c) || (eqOk && x === c));
      const other = es.filter((x) => beyond(c, x) || (eqOk && x === c)).length;
      if (usable.length < 4) return null;
      K = randInt(rng, 2, usable.length - 1);
      if (other >= K) return null;
      inT = usable[K - 1]!;
      outT = usable[K]!;
      chosen = usable.slice(0, K);
      const cmp = dir > 0 ? "\\le" : "\\ge";
      why =
        other === 0
          ? `$a${cmp} ${c}$이면 두 부등식을 함께 만족시키는 정수가 없으므로 $a${dir > 0 ? ">" : "<"}${c}$`
          : `$a${cmp} ${c}$이면 두 부등식을 함께 만족시키는 정수는 많아야 $${other}$개이므로 $a${dir > 0 ? ">" : "<"}${c}$`;
      const le = eqOk ? "\\le " : "<";
      sol2 = dir > 0 ? `$${c}${le}x${le}a$` : `$a${le}x${le}${c}$`;
    } else {
      if (es.length < 4) return null;
      K = randInt(rng, 2, es.length - 1);
      const N = es.length;
      outT = es[N - K - 1]!;
      inT = es[N - K]!;
      chosen = es.slice(N - K);
      why = `$a${dir > 0 ? "\\le" : "\\ge"} ${c}$이면 첫째 부등식의 정수인 해 $${N}$개가 모두 해가 되므로 $a${dir > 0 ? ">" : "<"}${c}$`;
      const lt = eqOk ? "\\le " : "<";
      const gt = eqOk ? "\\ge " : ">";
      sol2 =
        dir > 0 ? `$x${lt}${c}$ 또는 $x${gt}a$` : `$x${lt}a$ 또는 $x${gt}${c}$`;
    }
    // 끝값: 사이(between)는 등호가 있으면 a=inT 가 되고, 바깥은 등호가 있으면 a=inT 가 된다.
    const inIncl = eqOk;
    const outIncl = !eqOk;
    const lo = Math.min(inT, outT);
    const hi = Math.max(inT, outT);
    const range = (l: number, li: boolean, h: number, hi2: boolean) =>
      `${l}${li ? "\\le " : "<"}a${hi2 ? "\\le " : "<"}${h}`;
    const li = lo === inT ? inIncl : outIncl;
    const hiI = hi === inT ? inIncl : outIncl;
    const answer = range(lo, li, hi, hiI);
    const distractors = pickDistractors(rng, answer, [
      range(lo, !li, hi, !hiI),
      range(lo, true, hi, true),
      range(lo, false, hi, false),
      range(lo - 1, li, hi - 1, hiI),
      range(lo + 1, li, hi + 1, hiI),
    ]);
    if (!distractors) return null;

    const rel1 = closed ? "\\le " : "<";
    const first = abs
      ? `|${factorTex((m + n) / 2)}|${rel1}${w / 2}`
      : `${polyTex(fromRoots([m, n]))}${rel1}0`;
    const rel2 = between ? (eqOk ? "\\le " : "<") : eqOk ? "\\ge " : ">";
    const mid = c === 0 ? "-ax" : `-(a${c > 0 ? `+${c}` : c})x`;
    const tail =
      c === 0 ? "" : c > 0 ? `+${coefPrefix(c)}a` : `${coefPrefix(c)}a`;
    const second = `x^{2}${mid}${tail}${rel2}0`;
    const sorted = [...chosen].sort((x, y) => x - y);
    const inNote = inIncl
      ? `$a=${inT}$이면 $x=${inT}$${ga(String(inT))} 해에 들어가므로 알맞고, $a=${outT}$이면 $x=${outT}$도 해가 되므로 알맞지 않다.`
      : `$a=${inT}$이면 $x=${inT}$${ga(String(inT))} 해에서 빠지므로 알맞지 않고, $a=${outT}$이면 $x=${outT}$${eun(String(outT))} 해가 아니므로 알맞다.`;
    return {
      content: `$x$에 대한 연립부등식 $\\begin{cases}${first}\\\\${second}\\end{cases}$의 해 가운데 정수인 것이 $${K}$개일 때, 실수 $a$의 값의 범위를 구하시오.`,
      answer: $(answer),
      distractors,
      solution: lines(
        abs
          ? `$${first}$에서 $${m}${rel1}x${rel1}${n}$`
          : `$${first}$에서 $${factorTexOrder([m, n])}${rel1}0$이므로 $${m}${rel1}x${rel1}${n}$`,
        `둘째 부등식에서 $${factorParen(c)}(x-a)${rel2}0$이고, ${why}`,
        `이때 둘째 부등식의 해는 ${sol2}이고, 정수인 해가 $${K}$개이려면 그 정수는 ${list(sorted)}이어야 한다.`.replace(
          /\$(-?\d+)\$이어야/,
          (_all, d: string) => `$${d}$${ga(d) === "가" ? "여야" : "이어야"}`,
        ),
        inNote,
        `따라서 구하는 범위는 $${answer}$이다.`,
      ),
      difficulty: "심화하",
      facts: { m, n, c, K, between: Number(between), eqOk: Number(eqOk) },
    };
  });
}

// ───────────────────────────── H1-074 ─────────────────────────────

function multipleProductSubsets(rng: Rng): GapBody {
  return attempt(() => {
    const size = randInt(rng, 5, 7);
    const run = rng() < 0.5;
    const start = randInt(rng, 2, 9);
    const A = run
      ? Array.from({ length: size }, (_, i) => start + i)
      : distinctInts(rng, 2, 15, size).sort((x, y) => x - y);
    const [p, r] = pickOne(rng, [
      [2, 3],
      [2, 5],
      [3, 5],
      [2, 7],
    ] as const);
    const k = randInt(rng, 2, 3);
    const noP = A.filter((x) => x % p !== 0);
    const noR = A.filter((x) => x % r !== 0);
    const none = noP.filter((x) => x % r !== 0);
    if (noP.length === size || noR.length === size) return null;
    if (noP.length < k || noR.length < k) return null;
    const low = (s: number) => Array.from({ length: k }, (_, i) => nCr(s, i));
    const count = (s: number) =>
      s < k ? 0 : 2 ** s - low(s).reduce((x, y) => x + y, 0);
    const show = (s: number) =>
      s < k ? "0" : `2^{${s}}-(${low(s).join("+")})=${count(s)}`;
    const T = count(size);
    const [cp, cr, cn] = [noP, noR, none].map((x) => count(x.length)) as [
      number,
      number,
      number,
    ];
    const ans = T - cp - cr + cn;
    if (ans < 8) return null;
    const noneText =
      none.length === 0
        ? "둘 다 아닌 원소는 없으므로 겹치는 부분집합은 $0$개이다."
        : `둘 다 아닌 경우는 집합 $${setTex(none)}$의 부분집합이므로 ` +
          (none.length < k
            ? `원소가 $${k}$개 이상인 것은 $0$개이다.`
            : `$${show(none.length)}$(개)`);
    return {
      content: lines(
        `집합 $A=${setTex(A)}$의 부분집합 가운데 다음 조건을 만족시키는 집합 $X$의 개수를 구하시오.`,
        `(가) $n(X)\\ge ${k}$`,
        `(나) 집합 $X$의 모든 원소의 곱은 $${p * r}$의 배수이다.`,
      ),
      answer: numAnswer(ans),
      solution: lines(
        `집합 $A$의 부분집합 가운데 원소가 $${k}$개 이상인 것은 $${show(size)}$(개)`,
        `$${p * r}=${p}\\times ${r}$이므로 원소의 곱이 $${p}$의 배수가 아니거나 $${r}$의 배수가 아닌 것을 뺀다.`,
        `$${p}$의 배수가 아닌 경우는 집합 $${setTex(noP)}$의 부분집합이므로 $${show(noP.length)}$(개)`,
        `$${r}$의 배수가 아닌 경우는 집합 $${setTex(noR)}$의 부분집합이므로 $${show(noR.length)}$(개)`,
        noneText,
        `따라서 구하는 개수는 $${T}-(${cp}+${cr}${cn ? `-${cn}` : ""})=${ans}$`,
      ),
      difficulty: "심화하",
      facts: { size, k, p, r },
    };
  });
}

// ───────────────────────────── H1-075 ─────────────────────────────

function absRationalCrossings(rng: Rng): GapBody {
  return attempt(() => {
    const p = randInt(rng, 1, 6);
    const al = randInt(rng, 1, 4); // |a| — 가로 점근선의 높이
    const j = randInt(rng, 1, 4); // |k|/p
    const same = rng() < 0.45; // a 와 k 의 부호가 같은가
    if (same && j === al) return null;
    const sg = pickOne(rng, [1, -1]);
    const a = sg * al;
    const k = (same ? sg : -sg) * j * p;
    const b = k - a * p;
    if (b === 0) return null;
    const f0 = Math.abs(same ? al - j : al + j);
    const N = randInt(rng, Math.max(4, f0, al), 7);
    if (N <= Math.max(f0, al) && rng() < 0.8) return null;

    const leftZero = same && j < al; // 왼쪽 가지가 x축과 만난다
    const rightZero = !same; // 오른쪽 가지가 x축과 만난다
    const left = (t: number) =>
      leftZero ? (t <= f0 ? 2 : 1) : t >= f0 ? 1 : 0;
    const right = (t: number) =>
      rightZero ? (t < al ? 2 : 1) : t > al ? 1 : 0;
    const gs = Array.from({ length: N }, (_, i) => left(i + 1) + right(i + 1));
    const ans = gs.reduce((x, y) => x + y, 0);
    const zero = qTex(q(-b, a));
    const leftText = leftZero
      ? `$0\\le x<${p}$에서 $y=f(x)$의 그래프는 점 $(0, ${f0})$에서 내려와 $x=${zero}$에서 $x$축과 만난 뒤 한없이 올라간다.`
      : `$0\\le x<${p}$에서 $y=f(x)$의 그래프는 점 $(0, ${f0})$에서 시작하여 한없이 올라간다.`;
    const rightText = rightZero
      ? `$x>${p}$에서는 한없이 높은 곳에서 내려와 $x=${zero}$에서 $x$축과 만난 뒤, 직선 $y=${al}$에 아래쪽에서 가까워진다.`
      : `$x>${p}$에서는 한없이 높은 곳에서 내려와 직선 $y=${al}$에 위쪽에서 가까워진다.`;
    const sumTex = Array.from({ length: N }, (_, i) => `g(${i + 1})`);
    return {
      content: `정의역이 $\\{x\\mid x\\ge 0,\\ x\\ne ${p}\\}$인 함수 $f(x)=\\left|\\dfrac{${polyTex([b, a])}}{x-${p}}\\right|$에 대하여 함수 $y=f(x)$의 그래프와 직선 $y=t$의 교점의 개수를 $g(t)$라 할 때, $${sumTex.join("+")}$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: lines(
        `$\\dfrac{${polyTex([b, a])}}{x-${p}}=${k < 0 ? "-" : ""}\\dfrac{${Math.abs(k)}}{x-${p}}${a > 0 ? "+" : ""}${a}$이고 $f(0)=${f0}$이다.`,
        leftText,
        rightText,
        `직선 $y=t$를 $t=1$부터 $t=${N}$까지 그어 교점을 세면 ${gs.map((g, i) => `$g(${i + 1})=${g}$`).join(", ")}`,
        `따라서 구하는 값은 $${gs.join("+")}=${ans}$`,
      ),
      difficulty: "심화중",
      facts: { p, a, b, N },
    };
  });
}

// ───────────────────────────── H1-077 ─────────────────────────────

type Lit = { v: number; neg: boolean };
type Imp = readonly [Lit, Lit];

const litTex = (l: Lit): string => `${l.neg ? "\\sim " : ""}${"pqr"[l.v]}`;
const not = (l: Lit): Lit => ({ v: l.v, neg: !l.neg });

/** `가정 ⇒ 결론` 을 말로 — 대우로 바꾸거나 필요조건으로 돌려 말하기도 한다. */
function sayImp(rng: Rng, [x, y]: Imp): { text: string; from: Lit; to: Lit } {
  const [from, to] = rng() < 0.5 ? [x, y] : [not(y), not(x)];
  const [F, T] = [litTex(from), litTex(to)];
  const text =
    rng() < 0.5
      ? `$${F}$${eun(F)} $${T}$이기 위한 충분조건`
      : `$${T}$${eun(T)} $${F}$이기 위한 필요조건`;
  return { text, from, to };
}

function sayIff(rng: Rng, [x, y]: Imp): { text: string; from: Lit; to: Lit } {
  const [s, t] = rng() < 0.5 ? [x, y] : [y, x];
  const [from, to] = rng() < 0.5 ? [s, t] : [not(s), not(t)];
  const [F, T] = [litTex(from), litTex(to)];
  return { text: `$${F}$${eun(F)} $${T}$이기 위한 필요충분조건`, from, to };
}

function conditionChain(rng: Rng): GapBody {
  return attempt(() => {
    const [A, B, C] = distinctInts(rng, 0, 2, 3).map((v) => ({
      v,
      neg: rng() < 0.4,
    })) as [Lit, Lit, Lit];
    const iff = pickOne(rng, [0, 0, 1, 2]); // 필요충분인 고리
    const ab: Imp = [A, B];
    const bc: Imp = [B, C];
    const prem1 = iff === 1 ? sayIff(rng, ab) : sayImp(rng, ab);
    const prem2 = iff === 2 ? sayIff(rng, bc) : sayImp(rng, bc);
    const given = new Set([prem1.text, prem2.text]);
    if (![...given].some((t) => t.includes("sim"))) return null;
    const flip = ([x, y]: Imp): Imp => [y, x];
    const pairs: { imp: Imp; both: boolean }[] = [
      { imp: ab, both: iff === 1 },
      { imp: bc, both: iff === 2 },
      { imp: [A, C], both: false },
    ];
    const arrow = (x: Lit, y: Lit) => `${litTex(x)}\\Rightarrow ${litTex(y)}`;
    const makers: Maker[] = pairs.flatMap(({ imp, both }) => {
      const one =
        (dir: Imp, holds: boolean): Maker =>
        (g, ok) => {
          if (ok !== holds) return null;
          const s = sayImp(g, dir);
          if (given.has(s.text)) return null;
          return {
            t: `${s.text}이다.`,
            ok,
            why: ok
              ? `$${arrow(s.from, s.to)}$이므로 옳다.`
              : `$${arrow(s.to, s.from)}$이지만 $${arrow(s.from, s.to)}$인지는 알 수 없으므로 항상 옳은 것은 아니다.`,
          };
        };
      const two: Maker = (g, ok) => {
        if (ok !== both) return null;
        const s = sayIff(g, imp);
        if (given.has(s.text)) return null;
        const [x, y] = imp;
        return {
          t: `${s.text}이다.`,
          ok,
          why: ok
            ? `$${litTex(s.from)}\\Leftrightarrow ${litTex(s.to)}$이므로 옳다.`
            : `$${arrow(x, y)}$이지만 $${arrow(y, x)}$인지는 알 수 없으므로 항상 옳은 것은 아니다.`,
        };
      };
      return [one(imp, true), one(flip(imp), both), two];
    });
    const b = box(
      rng,
      `세 조건 $p$, $q$, $r$에 대하여 ${prem1.text}이고, ${prem2.text}일 때, 항상 옳은 것만을 <보기>에서 있는 대로 고른 것은?`,
      makers,
      4,
    );
    const link = (on: boolean) => (on ? "\\Leftrightarrow" : "\\Rightarrow");
    const chain = (x: Lit, l1: string, y: Lit, l2: string, z: Lit) =>
      `$${litTex(x)}${l1} ${litTex(y)}${l2} ${litTex(z)}$`;
    return {
      ...b,
      solution: lines(
        `주어진 조건을 이어 쓰면 ${chain(A, link(iff === 1), B, link(iff === 2), C)}이고, 대우는 ${chain(not(C), link(iff === 2), not(B), link(iff === 1), not(A))}이다.`,
        b.solution,
      ),
      difficulty: "응용",
    };
  });
}

// ───────────────────────────── H1-079 ─────────────────────────────

function periodicFunction(rng: Rng): GapBody {
  return attempt(() => {
    const kind = pickOne(rng, [3, 4, 4, 5, 6]);
    const size = kind;
    const m = kind === 6 ? 3 : kind; // f^m = I
    const o = distinctInts(rng, 1, size, size);
    const cycles = kind === 6 ? [o.slice(0, 3), o.slice(3)] : [o];
    const f = new Map<number, number>();
    for (const c of cycles)
      c.forEach((x, i) => f.set(x, c[(i + 1) % c.length]!));
    const g = new Map([...f].map(([x, y]) => [y, x]));
    // 이만큼이면 f 가 하나로 정해진다(시험이 함수를 전부 늘어놓고 확인한다).
    const keys = (
      kind === 3
        ? [o[0]!]
        : kind === 4
          ? [o[0]!, o[1]!]
          : kind === 5
            ? [o[0]!, o[1]!, o[3]!]
            : [o[0]!, o[1]!, o[3]!]
    ).sort((x, y) => x - y);
    const [s, t] = distinctInts(rng, 10, 40, 2) as [number, number];
    if (s % m === 0 || t % m === 0) return null;
    const [u, v] = distinctInts(rng, 1, size, 2) as [number, number];
    const it = (h: Map<number, number>, n: number, x: number) => {
      let y = x;
      for (let i = 0; i < n; i += 1) y = h.get(y)!;
      return y;
    };
    const [gu, gv] = [it(g, s, u), it(g, t, v)];
    const ans = gu + gv;
    const X = Array.from({ length: size }, (_, i) => i + 1);
    const known = keys.map((x) => `f(${x})=${f.get(x)}`);
    const gPow = (n: number) => (n === 1 ? "g" : `g^{${n}}`);
    const cyc = (c: readonly number[], h: string) =>
      `$${[...c, c[0]!].join(`\\${h} `)}$`;
    const reason =
      kind === 6
        ? `$f(${o[2]})=f^{3}(${o[0]})=${o[0]}$이고, $f(${o[4]})=${o[3]}$이면 $f^{3}(${o[3]})=${o[4]}$${ga(String(o[4]))} 되어 $f^{3}=I$에 맞지 않으므로 $f(${o[4]})=${o[5]}$, $f(${o[5]})=${o[3]}$`
        : kind === 3
          ? `$f(${o[1]})=${o[0]}$이면 $f^{3}(${o[0]})=${o[1]}$${ga(String(o[1]))} 되어 $f^{3}=I$에 맞지 않으므로 $f(${o[1]})=${o[2]}$, $f(${o[2]})=${o[0]}$`
          : kind === 4
            ? `$f(${o[2]})=${o[0]}$이면 $f^{3}(${o[0]})=${o[0]}$${ga(String(o[0]))} 되어 $f^{4}=I$에 맞지 않으므로 $f(${o[2]})=${o[3]}$, $f(${o[3]})=${o[0]}$`
            : `$f(${o[2]})=${o[0]}$이면 $f^{5}(${o[0]})=${o[2]}$${ga(String(o[2]))} 되어 $f^{5}=I$에 맞지 않으므로 $f(${o[2]})=${o[3]}$, $f(${o[4]})=${o[0]}$`;
    const small = (n: number, x: number, val: number, big: number) =>
      `$g^{${big}}(${x})=${gPow(n)}(${x})=${val}$`;
    return {
      content: `함수 $f$에 대하여 $f^{2}(x)=f(f(x))$, $f^{3}(x)=f(f^{2}(x))$, $\\cdots$로 정의하자. 집합 $X=${setTex(X)}$에 대하여 함수 $f:X\\to X$가 ${known.map((x) => `$${x}$`).join(", ")}, $f^{${m}}=I$를 만족시킨다. 함수 $f$의 역함수를 $g$라 할 때, $g^{${s}}(${u})+g^{${t}}(${v})$의 값을 구하시오. (단, $I$는 항등함수이다.)`,
      answer: numAnswer(ans),
      solution: lines(
        `$f^{${m}}=I$이므로 $f$는 일대일대응이다.`,
        reason,
        `즉 $f$는 ${cycles.map((c) => cyc(c, "to")).join(", ")}의 차례로 대응시키고, $g$는 이를 거꾸로 대응시킨다.`,
        `$g^{${m}}=I$이고 $${s}=${m}\\times ${Math.floor(s / m)}+${s % m}$, $${t}=${m}\\times ${Math.floor(t / m)}+${t % m}$이므로 ${small(s % m, u, gu, s)}, ${small(t % m, v, gv, t)}`,
        `따라서 구하는 값은 $${gu}+${gv}=${ans}$`,
      ),
      difficulty: kind === 3 ? "응용" : "심화하",
      facts: { kind, m, s, t, u, v },
    };
  });
}

// ───────────────────────────── H1-082 ─────────────────────────────

function reciprocalSum(rng: Rng): GapBody {
  return attempt(() => {
    const e1 = nz(rng, -5, 6);
    const e2 = nz(rng, -12, 11);
    const e3 = nz(rng, -12, 12);
    // 서로 다른 세 실수가 실제로 있어야 한다(삼차방정식의 판별식).
    const D =
      e1 * e1 * e2 * e2 -
      4 * e2 ** 3 -
      4 * e1 ** 3 * e3 +
      18 * e1 * e2 * e3 -
      27 * e3 * e3;
    if (D <= 0) return null;
    const p2 = e1 * e1 - 2 * e2;
    const p3 = e1 ** 3 - 3 * e1 * e2 + 3 * e3;
    if (p2 > 45 || Math.abs(p3) > 120 || p3 === 0) return null;
    const mode = randInt(rng, 0, 2);
    const inv = q(e2, e3);
    const val =
      mode === 0 ? inv : mode === 1 ? q(e1, e3) : qAdd(qMul(q(e1), inv), q(-3));
    if (val.n === 0) return null;
    const ask = [
      "\\dfrac{1}{x}+\\dfrac{1}{y}+\\dfrac{1}{z}",
      "\\dfrac{1}{xy}+\\dfrac{1}{yz}+\\dfrac{1}{zx}",
      "\\dfrac{y+z}{x}+\\dfrac{z+x}{y}+\\dfrac{x+y}{z}",
    ][mode]!;
    const by = (c: number) => (c === 1 ? "" : `${paren(c)}\\times `);
    const last =
      mode === 0
        ? [`따라서 $${ask}=\\dfrac{xy+yz+zx}{xyz}=${qTex(val)}$`]
        : mode === 1
          ? [`따라서 $${ask}=\\dfrac{x+y+z}{xyz}=${qTex(val)}$`]
          : [
              `$\\dfrac{y+z}{x}=\\dfrac{x+y+z}{x}-1$이고 나머지 두 항도 같으므로 주어진 식은 $(x+y+z)\\left(\\dfrac{1}{x}+\\dfrac{1}{y}+\\dfrac{1}{z}\\right)-3$`,
              `$\\dfrac{1}{x}+\\dfrac{1}{y}+\\dfrac{1}{z}=\\dfrac{xy+yz+zx}{xyz}=${qTex(inv)}$이므로 구하는 값은 $${by(e1)}${e1 === 1 || inv.n > 0 ? qTex(inv) : `\\left(${qTex(inv)}\\right)`}-3=${qTex(val)}$`,
            ];
    return {
      content: `세 실수 $x$, $y$, $z$에 대하여 $x+y+z=${e1}$, $x^{2}+y^{2}+z^{2}=${p2}$, $x^{3}+y^{3}+z^{3}=${p3}$일 때, $${ask}$의 값을 구하시오.`,
      answer: $(qTex(val)),
      solution: lines(
        `$(x+y+z)^{2}=x^{2}+y^{2}+z^{2}+2(xy+yz+zx)$에서 $${e1 * e1}=${p2}+2(xy+yz+zx)$이므로 $xy+yz+zx=${e2}$`,
        "$x^{3}+y^{3}+z^{3}-3xyz=(x+y+z)(x^{2}+y^{2}+z^{2}-xy-yz-zx)$이므로",
        `$${p3}-3xyz=${by(e1)}${e1 === 1 ? p2 - e2 : `(${p2}${e2 > 0 ? "-" : "+"}${Math.abs(e2)})`}$, 즉 $xyz=${e3}$`,
        ...last,
      ),
      difficulty: mode === 2 ? "심화하" : "응용",
      facts: { e1, p2, p3, mode },
    };
  });
}

// ───────────────────────────── H1-084 ─────────────────────────────

function orderedInjections(rng: Rng): GapBody {
  return attempt(() => {
    const m = randInt(rng, 4, 5);
    const n = randInt(rng, m, 7);
    const mode = randInt(rng, 0, 3);
    const X = Array.from({ length: m }, (_, i) => i + 1);
    const step = pickOne(rng, [1, 2, 3]);
    const from = randInt(rng, 1, 6);
    const Y =
      rng() < 0.6
        ? Array.from({ length: n }, (_, i) => from + step * i)
        : distinctInts(rng, 1, 15, n).sort((x, y) => x - y);
    const [a, b, c, d] = distinctInts(rng, 1, m, 4) as [
      number,
      number,
      number,
      number,
    ];
    let cond: string;
    let ways: number;
    const factors: string[] = [];
    const steps: string[] = [];
    let used: number;
    if (mode === 0) {
      cond = `$f(${a})<f(${b})$`;
      used = 2;
      ways = nCr(n, 2);
      factors.push(cTex(n, 2));
      steps.push(
        `$Y$의 원소 $2$개를 고르면 $f(${a})$, $f(${b})$의 값은 크기에 따라 하나로 정해지므로 $${cTex(n, 2)}=${ways}$(가지)`,
      );
    } else if (mode === 1) {
      cond = `$f(${a})<f(${b})<f(${c})$`;
      used = 3;
      ways = nCr(n, 3);
      factors.push(cTex(n, 3));
      steps.push(
        `$Y$의 원소 $3$개를 고르면 $f(${a})$, $f(${b})$, $f(${c})$의 값은 크기에 따라 하나로 정해지므로 $${cTex(n, 3)}=${ways}$(가지)`,
      );
    } else if (mode === 2) {
      cond = `$f(${a})<f(${b})$, $f(${a})<f(${c})$`;
      used = 3;
      ways = nCr(n, 3) * 2;
      factors.push(cTex(n, 3), "2");
      steps.push(
        `$Y$의 원소 $3$개를 고르면 가장 작은 수가 $f(${a})$의 값이고, 나머지 두 수를 $f(${b})$, $f(${c})$의 값으로 정하는 방법은 $2$가지이므로 $${cTex(n, 3)}\\times 2=${ways}$(가지)`,
      );
    } else {
      cond = `$f(${a})<f(${b})$, $f(${c})<f(${d})$`;
      used = 4;
      ways = nCr(n, 2) * nCr(n - 2, 2);
      factors.push(cTex(n, 2), cTex(n - 2, 2));
      steps.push(
        `$f(${a})$, $f(${b})$의 값을 정하는 방법은 $${cTex(n, 2)}$가지, 남은 원소에서 $f(${c})$, $f(${d})$의 값을 정하는 방법은 $${cTex(n - 2, 2)}$가지이므로 $${cTex(n, 2)}\\times ${cTex(n - 2, 2)}=${ways}$(가지)`,
      );
    }
    const rest = m - used;
    const restWays = rest === 0 ? 1 : nPr(n - used, rest);
    const ans = ways * restWays;
    if (ans > 1300) return null;
    if (rest > 0) {
      steps.push(
        rest === 1
          ? n - used === 1
            ? `$X$의 남은 원소에는 $Y$의 남은 원소를 대응시키면 되므로 $1$(가지)`
            : `$X$의 남은 원소에는 $Y$의 남은 원소 $${n - used}$개 가운데 하나를 대응시키므로 $${restWays}$(가지)`
          : `$X$의 남은 원소 $${rest}$개에는 $Y$의 남은 원소 $${n - used}$개 가운데 서로 다른 것을 대응시키므로 $${pTex(n - used, rest)}=${restWays}$(가지)`,
        `따라서 구하는 함수의 개수는 $${ways}\\times ${restWays}=${ans}$`,
      );
    } else {
      steps.push(
        `$X$의 원소가 모두 정해졌으므로 구하는 함수의 개수는 $${ans}$이다.`,
      );
    }
    const inj = pickOne(rng, [
      "$f(x_{1})=f(x_{2})$이면 $x_{1}=x_{2}$이다.",
      "$x_{1}\\ne x_{2}$이면 $f(x_{1})\\ne f(x_{2})$이다.",
    ]);
    return {
      content: lines(
        `두 집합 $X=${setTex(X)}$, $Y=${setTex(Y)}$에 대하여 다음 조건을 만족시키는 함수 $f:X\\to Y$의 개수를 구하시오.`,
        `(가) ${cond}`,
        `(나) 집합 $X$의 임의의 두 원소 $x_{1}$, $x_{2}$에 대하여 ${inj}`,
      ),
      answer: numAnswer(ans),
      solution: lines(
        "조건 (나)에서 $f$는 일대일함수이므로 함숫값은 모두 다르다.",
        ...steps,
      ),
      difficulty: mode < 2 ? "응용" : "심화하",
      facts: { m, n, mode },
    };
  });
}

// ───────────────────────────── H1-085 ─────────────────────────────

function innerTriangleCentroid(rng: Rng): GapBody {
  return attempt(() => {
    const pts = Array.from({ length: 3 }, () => [
      nz(rng, -8, 9),
      nz(rng, -8, 9),
    ]) as [number, number][];
    const [A, B, C] = pts as [
      [number, number],
      [number, number],
      [number, number],
    ];
    const area2 = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(area2) < 12) return null;
    const [m, n] = pickOne(rng, [
      [2, 1],
      [1, 2],
      [3, 1],
      [1, 3],
      [3, 2],
      [2, 3],
    ] as const);
    const sx = A[0] + B[0] + C[0];
    const sy = A[1] + B[1] + C[1];
    const back = rng() < 0.45;
    const pt = (name: string, [x, y]: readonly [number, number]) =>
      `$${name}(${x}, ${y})$`;
    const sums = (i: 0 | 1) => [A, B, C].map((P) => paren(P[i])).join("+");
    const coord = (v: string) =>
      `\\dfrac{${n}${v}_{1}+${m}${v}_{2}}{${m + n}}`.replace(
        /(?<!\d)1([a-z])/g,
        "$1",
      );
    const key = [
      `$A(x_{1}, y_{1})$, $B(x_{2}, y_{2})$, $C(x_{3}, y_{3})$이라 하면 점 $D$의 $x$좌표는 $${coord("x")}$이고, 점 $E$, $F$도 같은 꼴이다.`,
      `세 점 $D$, $E$, $F$의 $x$좌표의 합은 $\\dfrac{(${n}+${m})(x_{1}+x_{2}+x_{3})}{${m + n}}=x_{1}+x_{2}+x_{3}$이고, $y$좌표도 마찬가지이다.`,
      "즉 삼각형 $DEF$의 무게중심은 삼각형 $ABC$의 무게중심과 같다.",
    ];
    const split = `세 변 $AB$, $BC$, $CA$를 $${m}:${n}$${ro(String(n))} 내분하는 점을 각각 $D$, $E$, $F$라 하자.`;
    if (back) {
      if (sx % 3 !== 0 || sy % 3 !== 0) return null;
      const G = [sx / 3, sy / 3] as const;
      const ans = C[0] + C[1];
      if (ans === 0) return null;
      return {
        content: `두 점 ${pt("A", A)}, ${pt("B", B)}${gwa(String(B[1]))} 점 $C(a, b)$를 꼭짓점으로 하는 삼각형 $ABC$에서 ${split} 삼각형 $DEF$의 무게중심의 좌표가 $(${G[0]}, ${G[1]})$일 때, $a+b$의 값을 구하시오.`,
        answer: numAnswer(ans),
        solution: lines(
          ...key,
          `$\\dfrac{${paren(A[0])}+${paren(B[0])}+a}{3}=${G[0]}$, $\\dfrac{${paren(A[1])}+${paren(B[1])}+b}{3}=${G[1]}$에서 $a=${C[0]}$, $b=${C[1]}$`,
          `따라서 $a+b=${ans}$`,
        ),
        difficulty: "응용",
        facts: { m, n, back: 1 },
      };
    }
    const val = q(sx + sy, 3);
    if (val.n === 0) return null;
    return {
      content: `세 점 ${pt("A", A)}, ${pt("B", B)}, ${pt("C", C)}${eul(String(C[1]))} 꼭짓점으로 하는 삼각형 $ABC$에서 ${split} 삼각형 $DEF$의 무게중심의 좌표가 $(a, b)$일 때, $a+b$의 값을 구하시오.`,
      answer: $(qTex(val)),
      solution: lines(
        ...key,
        `$a=\\dfrac{${sums(0)}}{3}=${qTex(q(sx, 3))}$, $b=\\dfrac{${sums(1)}}{3}=${qTex(q(sy, 3))}$`,
        `따라서 $a+b=${qTex(val)}$`,
      ),
      difficulty: "응용",
      facts: { m, n, back: 0 },
    };
  });
}

// ───────────────────────────── H1-087 ─────────────────────────────

function equilateralOnLine(rng: Rng): GapBody {
  return attempt(() => {
    const origin = rng() < 0.4;
    const h = origin ? 0 : randInt(rng, -4, 4);
    const k = origin ? 0 : randInt(rng, -4, 4);
    const i = randInt(rng, 1, 3);
    const j = randInt(rng, i + 1, i + 4);
    const side = pickOne(rng, [1, -1]);
    const diag = rng() < 0.55;
    // 거리와 반지름의 길이는 둘 다 √2 의 배수(기울기 ±1)이거나 둘 다 정수(3:4:5)다.
    const unit2 = diag ? 2 : 1;
    let line: string;
    let coef: Line;
    if (diag) {
      const s = pickOne(rng, [1, -1]);
      const c = side * 2 * j - s * h + k; // |s·h − k + c| = 2j
      if (c === 0) return null;
      line = `y=${s > 0 ? "" : "-"}x${c > 0 ? "+" : ""}${c}`;
      coef = [s, -1, c];
    } else {
      const [A, B] = pickOne(rng, [
        [3, 4],
        [3, -4],
        [4, 3],
        [4, -3],
      ] as const);
      const c = side * 5 * j - A * h - B * k;
      if (c === 0) return null;
      line = lineTex([A, B, c]);
      coef = [A, B, c];
    }
    const area = (x: number) => surd(0, unit2 * x * x, 3, 3);
    const len = (x: number) => surdTex(surd(0, x, unit2));
    const mode = randInt(rng, 0, 2);
    const [big, small] = [area(j + i), area(j - i)];
    const prod = q(unit2 * unit2 * (j * j - i * i) ** 2, 3);
    const quarter = (x: number) => surdTex(surd(0, unit2 * x * x, 3, 4));
    const H = mode === 0 ? j + i : j - i;
    const answer = mode === 2 ? qTex(prod) : surdTex(mode === 0 ? big : small);
    let distractors: string[] | null = null;
    if (mode !== 2) {
      distractors = pickDistractors(rng, answer, [
        surdTex(mode === 0 ? small : big),
        quarter(H),
        surdTex(area(j)),
        surdTex(surd(0, unit2 * H * H, 3, 1)),
        surdTex(surd(0, unit2 * H * H, 3, 2)),
      ]);
      if (!distractors) return null;
    }
    const [A, B, c] = coef;
    const inner = `${paren(A * h + B * k)}${c > 0 ? "+" : ""}${c}`;
    const distTex = `\\dfrac{|${inner.replace(/^\((-\d+)\)/, "$1").replace(/^0\+?/, "")}|}{${diag ? "\\sqrt{2}" : 5}}=${len(j)}`;
    const askText = [
      "넓이의 최댓값",
      "넓이의 최솟값",
      "넓이의 최댓값과 최솟값의 곱",
    ][mode]!;
    return {
      content: `원 $${circleTex(h, k, unit2 * i * i)}$ 위를 움직이는 점 $A$와 직선 $${line}$ 위를 움직이는 서로 다른 두 점 $B$, $C$를 꼭짓점으로 하는 정삼각형 $ABC$가 있다. 삼각형 $ABC$의 ${askText}을 구하시오.`,
      answer: $(answer),
      ...(distractors ? { distractors } : {}),
      solution: lines(
        `원의 중심 $(${h}, ${k})$${gwa(String(k))} 직선 사이의 거리는 $${distTex}$이고 반지름의 길이는 $${len(i)}$이다.`,
        "정삼각형 $ABC$의 높이는 점 $A$와 직선 사이의 거리와 같다.",
        `따라서 높이의 최댓값은 $${len(j)}+${len(i)}=${len(j + i)}$, 최솟값은 $${len(j)}-${len(i)}=${len(j - i)}$이다.`,
        "정삼각형의 높이가 $h$이면 한 변의 길이는 $\\dfrac{2\\sqrt{3}}{3}h$이므로 넓이는 $\\dfrac{\\sqrt{3}}{3}h^{2}$이다.",
        mode === 2
          ? `넓이의 최댓값은 $${surdTex(big)}$, 최솟값은 $${surdTex(small)}$이므로 구하는 곱은 $${answer}$이다.`
          : `따라서 구하는 ${askText}은 $\\dfrac{\\sqrt{3}}{3}\\times ${diag ? `(${len(H)})` : H}^{2}=${answer}$이다.`,
      ),
      difficulty: mode === 2 ? "심화중" : "심화하",
      facts: { h, k, i, j, mode, diag: Number(diag) },
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP_COMMON_B: HighTypeEntry[] = [
  gapEntry(
    C2,
    "여러 가지 함수(1)",
    "H1-039",
    "구간에서 일차함수가 일대일대응일 조건",
    bijectiveLinear,
  ),
  gapEntry(
    C2,
    "원의 접선의 방정식(2)",
    "H1-041",
    "원 밖의 점에서 그은 접선의 방정식",
    tangentsFromPoint,
  ),
  gapEntry(
    C1,
    "나머지와 인수정리(2)",
    "H1-045",
    "나머지와 나누어떨어짐 조건으로 삼차식 정하기",
    cubicByDivisibility,
  ),
  gapEntry(
    C1,
    "허근의 성질 x³=1,x³=-1",
    "H1-046",
    "세제곱해서 1인 허근의 성질 고르기",
    omegaBox,
  ),
  gapEntry(
    C1,
    "i의 거듭제곱",
    "H1-056",
    "거듭제곱이 순환하는 복소수의 합",
    cyclicPowerSum,
  ),
  gapEntry(
    C2,
    "유리함수(2)",
    "H1-059",
    "유리함수 위의 점에서 두 축까지 거리 합의 최솟값",
    rationalAxisDistance,
  ),
  gapEntry(
    C1,
    "조합",
    "H1-067",
    "순열·조합이 계수인 이차방정식",
    permCombQuadratic,
  ),
  gapEntry(
    C1,
    "연립이차부등식",
    "H1-071",
    "정수해 개수가 정해진 연립이차부등식",
    integerSolutionCount,
  ),
  gapEntry(
    C2,
    "집합 사이의 포함관계",
    "H1-074",
    "원소 곱의 배수 조건을 만족하는 부분집합 수",
    multipleProductSubsets,
  ),
  gapEntry(
    C2,
    "유리함수(2)",
    "H1-075",
    "절댓값 유리함수와 가로 직선의 교점 개수",
    absRationalCrossings,
  ),
  gapEntry(
    C2,
    "충분조건과 필요조건",
    "H1-077",
    "여러 조건 사이의 충분·필요 관계 추론",
    conditionChain,
  ),
  gapEntry(
    C2,
    "역함수(1)",
    "H1-079",
    "거듭 합성하면 항등함수가 되는 함수와 역함수",
    periodicFunction,
  ),
  gapEntry(
    C1,
    "곱셈공식의 변형",
    "H1-082",
    "곱셈공식의 변형으로 식의 값 구하기",
    reciprocalSum,
  ),
  gapEntry(
    C2,
    "여러 가지 함수(2)",
    "H1-084",
    "대소 조건을 만족하는 일대일함수의 개수",
    orderedInjections,
  ),
  gapEntry(
    C2,
    "삼각형의 무게중심",
    "H1-085",
    "세 변의 내분점이 만드는 삼각형의 무게중심",
    innerTriangleCentroid,
  ),
  gapEntry(
    C2,
    "원과 직선의 위치 관계",
    "H1-087",
    "원 위의 점과 직선이 만드는 정삼각형 넓이",
    equilateralOnLine,
  ),
];
