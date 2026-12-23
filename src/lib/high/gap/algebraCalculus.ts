/**
 * 고등 보강 유형 — 대수 9유형(`AL-…`). 미적분Ⅰ(`CA-…`)은 `CA-044` 만 여기 있고 13유형은
 * `algebraCalculusB.ts` 에 있다. 배열은 여기서 합친다.
 *
 * 답을 먼저 정하고 발문을 짓는다. 시험(`highGapAlgebraCalculus.test.ts`)은 발문 글자와 그림 좌표에서
 * 수를 다시 읽어 다른 길(모의 적립 · 격자 탐색 · 좌표 계산)로 답을 낸다.
 */
import type { Rng } from "../../elementary/types";
import { box, type Maker, oneOf, topic } from "../../middle/chooseShared";
import { eul, eun, ga, gwa, ira, ro } from "../josa";
import {
  gcd,
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qSub,
  qTex,
  qValue,
  surd,
  surdTex,
} from "../numbers";
import { $, attempt, coefPrefix, pickOne, plusConst, randInt } from "../pick";
import { evalAt, linTex, polyTex } from "../poly";
import type { HighTypeEntry } from "../types";
import {
  DIR,
  distractorsByValue,
  GAP_CALCULUS,
  fracTex,
  intBox,
  lim,
  ORIGIN,
  pieces,
  Plane,
  qAnswer,
  type Valued,
} from "./algebraCalculusB";
import { type GapBody, gapEntry } from "./shared";

const 대수 = "대수";

/** `\dfrac{2\pi}{3}` · `-\pi` · `4\pi` */
function piTex(c: Q): string {
  if (c.n === 0) return "0";
  const sign = c.n < 0 ? "-" : "";
  const top = `${coefPrefix(Math.abs(c.n))}\\pi`;
  return c.d === 1 ? `${sign}${top}` : `${sign}\\dfrac{${top}}{${c.d}}`;
}

// ───────────────────────────── AL-006 매년 초 적립 ─────────────────────────────

/** [연이율 %, 해 수, (1+r)^n 의 근삿값 × 100] — 소수점 아래 둘째 자리 반올림값. */
const COMPOUND: readonly (readonly [number, number, number])[] = [
  [2, 10, 122],
  [2, 15, 135],
  [2, 20, 149],
  [3, 10, 134],
  [3, 15, 156],
  [3, 20, 181],
  [4, 5, 122],
  [4, 10, 148],
  [4, 15, 180],
  [4, 20, 219],
  [5, 5, 128],
  [5, 10, 163],
  [5, 15, 208],
  [5, 20, 265],
  [6, 5, 134],
  [6, 10, 179],
];

const cents = (n: number): string => (n / 100).toFixed(2).replace(/0$/, "");

function savings(rng: Rng): GapBody {
  return attempt(() => {
    const [r, n, p] = pickOne(rng, COMPOUND);
    const a = randInt(rng, 1, 40) * 10;
    const top = a * (100 + r) * (p - 100);
    if (top % (100 * r) !== 0) return null;
    const S = top / (100 * r);
    const g = `1.0${r}`;
    const i = `0.0${r}`;
    const pw = `${g}^{${n}}`;
    const reverse = rng() < 0.35;
    const setup = `연이율이 $${r}\\%$이고 $1$년마다 복리로 `;
    const given = `(단, $${pw}=${cents(p)}$${ro(cents(p))} 계산한다.)`;
    const sumLine = (c: string | number) =>
      `첫째항이 $${c}\\times ${g}$, 공비가 $${g}$인 등비수열의 첫째항부터 제$${n}$항까지의 합이므로`;
    if (reverse) {
      return {
        content: `${setup}매년 초에 $a$만 원씩 $${n}$년 동안 적립하여 $${n}$년째 말의 적립금의 원리합계가 $${S}$만 원이 되게 하려고 한다. 이때 $a$의 값을 구하시오. ${given}`,
        answer: $(a),
        solution: [
          `매년 초에 적립한 $a$만 원은 $${n}$년째 말에 각각 $a\\times ${g}$, $a\\times ${g}^{2}$, $\\cdots$, $a\\times ${pw}$(만 원)이 된다.`,
          `원리합계는 ${sumLine("a")}`,
          `$\\dfrac{a\\times ${g}\\times (${pw}-1)}{${g}-1}=\\dfrac{a\\times ${g}\\times ${cents(p - 100)}}{${i}}=${S}$`,
          `따라서 $a=${a}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { r, n, p, a, S, reverse: 1 },
      };
    }
    return {
      content: `${setup}매년 초에 $${a}$만 원씩 $${n}$년 동안 적립할 때, $${n}$년째 말의 적립금의 원리합계는 몇 만 원인지 구하시오. ${given}`,
      answer: $(S),
      solution: [
        `매년 초에 적립한 $${a}$만 원은 $${n}$년째 말에 각각 $${a}\\times ${g}$, $${a}\\times ${g}^{2}$, $\\cdots$, $${a}\\times ${pw}$(만 원)이 된다.`,
        `원리합계는 ${sumLine(a)}`,
        `$\\dfrac{${a}\\times ${g}\\times (${pw}-1)}{${g}-1}=\\dfrac{${a}\\times ${g}\\times ${cents(p - 100)}}{${i}}=${S}$`,
        `따라서 원리합계는 $${S}$만 원이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { r, n, p, a, S, reverse: 0 },
    };
  });
}

// ───────────────────────────── AL-011 지수가 이차식 ─────────────────────────────

const BASES: readonly Q[] = [q(2), q(3), q(1, 2), q(1, 3)];
const powQ = (b: Q, n: number): Q =>
  n >= 0 ? q(b.n ** n, b.d ** n) : q(b.d ** -n, b.n ** -n);
const baseTex = (b: Q): string =>
  b.d === 1 ? String(b.n) : `\\left(${qTex(b)}\\right)`;

function quadExponent(rng: Rng): GapBody {
  return attempt(() => {
    const b = pickOne(rng, BASES);
    const s = pickOne(rng, [1, 1, -1]);
    const v = randInt(rng, -2, 4);
    const c = randInt(rng, -6, 6);
    const lo = randInt(rng, -2, 3);
    const hi = lo + randInt(rng, 2, 4);
    if (v === 0 || c === 0) return null;
    const p = [c, -2 * s * v, s];
    const inside = v > lo && v < hi;
    // 꼭짓점이 구간 끝이면 «꼭짓점을 봤는가»를 묻지 못한다.
    if (v === lo || v === hi) return null;
    const [tl, th] = [evalAt(p, lo), evalAt(p, hi)];
    const ends = inside ? [tl, th, evalAt(p, v)] : [tl, th];
    if (inside && tl === th) return null;
    const [m, Mx] = [Math.min(...ends), Math.max(...ends)];
    if (m < -4 || Mx > 5 || m === 0 || Mx === 0) return null;
    const up = qValue(b) > 1;
    const [big, small] = up
      ? [powQ(b, Mx), powQ(b, m)]
      : [powQ(b, m), powQ(b, Mx)];
    const B = baseTex(b);
    const [eBig, eSmall] = up ? [Mx, m] : [m, Mx];
    const ask = randInt(rng, 0, 2);
    const askTex = ["M+m", "Mm", "\\dfrac{M}{m}"][ask]!;
    const ans = [qAdd(big, small), qMul(big, small), qDiv(big, small)][ask]!;
    if (ans.n === ans.d || ans.n > 999 || ans.d > 99) return null;
    const f = polyTex(p);
    const at = (x: number) => `x=${x}`;
    const xm = m === evalAt(p, v) && inside ? v : tl === m ? lo : hi;
    const xM = Mx === evalAt(p, v) && inside ? v : tl === Mx ? lo : hi;
    const show = (n: string, e: number, val: Q) =>
      `$${n}=${e === 1 ? "" : `${B}^{${e}}=`}${qTex(val)}$`;
    const sq = `${coefPrefix(s)}(${polyTex([-v, 1])})^{2}${plusConst(evalAt(p, v))}`;
    const calc = [
      `${qTex(big)}+${qTex(small)}=${qTex(ans)}`,
      `${qTex(big)}\\times ${qTex(small)}=${qTex(ans)}`,
      `${qTex(big)}\\div ${qTex(small)}=${qTex(ans)}`,
    ][ask]!;
    return {
      content: `정의역이 $\\{x\\mid ${lo}\\le x\\le ${hi}\\}$인 함수 $y=${B}^{${f}}$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $${askTex}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `$t=${f}$${ira(f)} 하면 $t=${sq}$`,
        `$${lo}\\le x\\le ${hi}$에서 $t$는 $${at(xM)}$일 때 최댓값 $${Mx}$, $${at(xm)}$일 때 최솟값 $${m}$${eul(String(m))} 가지므로 $${m}\\le t\\le ${Mx}$`,
        `$y=${B}^{t}$은 밑이 $1$보다 ${up ? "크므로 $t$의 값이 증가하면 $y$의 값도 증가" : "작으므로 $t$의 값이 증가하면 $y$의 값은 감소"}한다.`,
        `${show("M", eBig, big)}, ${show("m", eSmall, small)}`,
        `따라서 $${askTex}=${calc}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { bn: b.n, bd: b.d, s, v, c, lo, hi, ask },
    };
  }, 3000);
}

// ───────────────────────────── AL-012 이동한 지수함수 ─────────────────────────────

function movedExponential(rng: Rng): GapBody {
  const a = randInt(rng, 2, 5);
  const [s, t] = pickOne(rng, [
    [1, -1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ] as const);
  const p = pickOne(rng, [-3, -2, -1, 1, 2, 3]);
  const c = pickOne(rng, [-4, -3, -2, 2, 3, 4]);
  const body = `${s < 0 ? "-" : ""}${a}^{${polyTex([-t * p, t])}}`;
  const fx = `y=${body}${plusConst(c)}`;
  const pos = `${a}^{${polyTex([-t * p, t])}}`;
  const make =
    (tr: () => [string, string], fa: () => [string, string]): Maker =>
    (_r, ok) => {
      const [text, why] = ok ? tr() : fa();
      return { t: text, ok, why };
    };
  const range = (v: number, up: boolean) =>
    `\\{y\\mid y${up ? ">" : "<"}${v}\\}`;
  const rangeWhy = `$${pos}>0$이므로 $${body}${plusConst(c)}${s > 0 ? ">" : "<"}${c}$이다. 즉 치역은 $${range(c, s > 0)}$이다.`;
  const axis = s < 0 ? (t < 0 ? "원점" : "$x$축") : "$y$축";
  const move = (ax: string, dx: number, dy: number) =>
    `그래프는 함수 $y=${a}^{x}$의 그래프를 ${ax}에 대하여 대칭이동한 후 $x$축의 방향으로 $${dx}$만큼, $y$축의 방향으로 $${dy}$만큼 평행이동한 것이다.`;
  const flipped = `${s < 0 ? "-" : ""}${a}^{${t < 0 ? "-x" : "x"}}`;
  const moveWhy = `$y=${a}^{x}$의 그래프를 ${axis}에 대하여 대칭이동하면 $y=${flipped}$이고, $x$축의 방향으로 $${p}$만큼, $y$축의 방향으로 $${c}$만큼 평행이동하면 $${fx}$이다.`;
  const grow = s * t > 0;
  const growText = (up: boolean) =>
    `$x$의 값이 증가하면 $y$의 값${up ? "도 증가" : "은 감소"}한다.`;
  const growWhy = `$x$의 값이 증가하면 $${pos}$의 값은 ${t > 0 ? "증가" : "감소"}하므로 $y$의 값은 ${grow ? "증가" : "감소"}한다.`;
  const xs = randInt(rng, 0, 1);
  const px = p + t * xs;
  const py = s * a ** xs + c;
  const pointWhy = `$x=${px}$${ga(String(px)) === "가" ? "를" : "을"} 대입하면 $y=${s < 0 ? "-" : ""}${xs === 0 ? "1" : a}${plusConst(c)}=${py}$이므로 점 $(${px}, ${py})$${eul(String(py))} 지난다.`;
  const wrongY = s * a ** (1 - xs) + c;
  const meets = -c * s > 0;
  const meetWhy = `점근선이 직선 $y=${c}$이고 그래프가 점근선보다 ${s > 0 ? "위쪽" : "아래쪽"}에 있으므로 $x$축과 ${meets ? "한 점에서 만난다" : "만나지 않는다"}.`;
  const makers: Maker[] = [
    make(
      () => [
        "정의역은 실수 전체의 집합이다.",
        "지수에는 모든 실수를 대입할 수 있으므로 정의역은 실수 전체의 집합이다.",
      ],
      () => [
        "정의역은 양의 실수 전체의 집합이다.",
        "지수에는 모든 실수를 대입할 수 있으므로 정의역은 실수 전체의 집합이다.",
      ],
    ),
    make(
      () => [`치역은 $${range(c, s > 0)}$이다.`, rangeWhy],
      () => [
        `치역은 $${pickOne(
          rng,
          [range(c, s < 0), range(p, s > 0)].filter(
            (x) => x !== range(c, s > 0),
          ),
        )}$이다.`,
        rangeWhy,
      ],
    ),
    make(
      () => [
        `그래프의 점근선은 직선 $y=${c}$이다.`,
        `$${pos}$의 값은 $0$에 한없이 가까워지므로 점근선은 직선 $y=${c}$이다.`,
      ],
      () => [
        `그래프의 점근선은 직선 $${pickOne(rng, [`x=${c}`, `y=${-c}`, `x=${p}`])}$이다.`,
        `$${pos}$의 값은 $0$에 한없이 가까워지므로 점근선은 직선 $y=${c}$이다.`,
      ],
    ),
    make(
      () => [growText(grow), growWhy],
      () => [growText(!grow), growWhy],
    ),
    make(
      () => [
        `그래프는 점 $(${px}, ${py})$${eul(String(py))} 지난다.`,
        pointWhy,
      ],
      () => [
        `그래프는 점 $(${px}, ${wrongY})$${eul(String(wrongY))} 지난다.`,
        pointWhy,
      ],
    ),
    make(
      () => [move(axis, p, c), moveWhy],
      () => [
        pickOne(rng, [
          move(axis, -p, c),
          move(axis === "$y$축" ? "$x$축" : "$y$축", p, c),
        ]),
        moveWhy,
      ],
    ),
    make(
      () => [
        `그래프는 $x$축과 ${meets ? "한 점에서 만난다" : "만나지 않는다"}.`,
        meetWhy,
      ],
      () => [
        `그래프는 $x$축과 ${meets ? "만나지 않는다" : "한 점에서 만난다"}.`,
        meetWhy,
      ],
    ),
  ];
  const want = rng() < 0.4;
  return {
    ...oneOf(
      rng,
      `다음 중 함수 $${fx}$에 대한 설명으로 ${want ? "옳은" : "옳지 않은"} 것은?`,
      makers,
      want,
      { a, s, t, p, c },
    ),
    difficulty: "응용",
  };
}

// ───────────────────────────── AL-013 삼각함수의 그래프 ─────────────────────────────

function trigGraph(rng: Rng): GapBody {
  return attempt(() => {
    const kind = pickOne(rng, ["sin", "cos"] as const);
    const sg = pickOne(rng, [1, -1]);
    const a = randInt(rng, 1, 4);
    const d = pickOne(rng, [-3, -2, -1, 1, 2, 3]);
    if (Math.abs(d) === a) return null;
    const b = pickOne(rng, [q(1), q(2), q(3), q(1, 2)]);
    const c = pickOne(rng, [
      q(1, 6),
      q(1, 4),
      q(1, 3),
      q(1, 2),
      q(2, 3),
      q(3, 4),
      q(1),
      q(4, 3),
      q(3, 2),
    ]);
    if (b.n === 1 && b.d === 1 && a === 1) return null;
    // 최대가 되는 자리(π 배) — cos: bx±c=2nπ, sin: bx±c=π/2+2nπ
    const T = qDiv(q(2), b);
    const top = kind === "cos" ? q(0) : q(1, 2);
    let xM = qDiv(sg > 0 ? qSub(top, c) : qAdd(top, c), b);
    while (xM.n <= 0) xM = qAdd(xM, T);
    while (qValue(xM) > qValue(T)) xM = qSub(xM, T);
    const xm = qAdd(xM, qDiv(T, q(2)));
    if (xM.d > 6 || xm.d > 6) return null;
    const rel = qValue(xM) / qValue(T);
    if (rel < 0.15 || rel > 0.8) return null;
    const ask = pickOne(rng, ["abcd", "c(a+b+d)"] as const);
    const factor =
      ask === "abcd" ? qMul(qMul(q(a), b), q(d)) : qAdd(q(a + d), b);
    const ans = qMul(factor, c);
    if (ans.n === 0) return null;
    const alt = (a2: Q, b2: Q, c2: Q, d2: Q): Q =>
      ask === "abcd"
        ? qMul(qMul(a2, b2), qMul(c2, d2))
        : qMul(c2, qAdd(qAdd(a2, b2), d2));
    const A = q(a);
    const D = q(d);
    const cands: Valued[] = [
      alt(q(2 * a), b, c, D),
      alt(A, T, c, D),
      alt(A, b, qSub(q(2), c), D),
      alt(A, b, c, q(d + a)),
      alt(A, b, c, q(-d)),
      alt(A, b, qMul(b, xM), D),
      alt(A, qMul(b, q(2)), c, D),
      qMul(ans, q(2)),
    ]
      .filter((x) => x.n !== 0)
      .map((x) => [piTex(x), qValue(x)] as const);
    const distractors = distractorsByValue(rng, piTex(ans), qValue(ans), cands);
    if (!distractors) return null;

    const w = 40 / qValue(T);
    const ux = Math.min(230 / (qValue(T) * 1.55), w * 4);
    const yTop = Math.max(a + d, 0);
    const yBot = Math.min(d - a, 0);
    const uy = 120 / (yTop - yBot);
    const pl = new Plane();
    const pn = pl.panel("", 0, 0, ux, uy);
    const x0 = -0.12 * qValue(T);
    const x1 = Math.max(qValue(xm) + 0.3 * qValue(T), 1.25 * qValue(T));
    const f = (x: number) => {
      const u = Math.PI * (qValue(b) * x + sg * qValue(c));
      return a * (kind === "cos" ? Math.cos(u) : Math.sin(u)) + d;
    };
    pn.axes([x0 - 14 / ux, x1 + 16 / ux], [yBot - 20 / uy, yTop + 24 / uy]);
    pn.curve("f", f, x0, x1, 72);
    for (const [name, x, y] of [
      ["M", xM, a + d],
      ["m", xm, d - a],
    ] as const) {
      const X = qValue(x);
      pn.segment(`v${name}`, [X, 0], [X, y], {
        dash: "3 3",
        stroke_width: 0.9,
      });
      pn.segment(`h${name}`, [0, y], [X, y], {
        dash: "3 3",
        stroke_width: 0.9,
      });
    }
    const { N, S, E, W, NE, SE } = DIR;
    const wide = (v: Q): readonly [number, number] => [
      8.4 *
        Math.max(String(v.d).length, v.n === 1 ? 1 : String(v.n).length + 1) +
        3,
      v.d === 1 ? 12 : 36,
    ];
    const seated =
      pn.place("yM", [0, a + d], $(a + d), intBox(a + d), [W, E]) &&
      pn.place("ym", [0, d - a], $(d - a), intBox(d - a), [W, E]) &&
      pn.place("O", [0, 0], "O", [12, 12], ORIGIN, 2) &&
      (
        [
          ["M", xM, a + d],
          ["m", xm, d - a],
        ] as const
      ).every(([name, x, y]) =>
        pn.place(
          `x${name}`,
          [qValue(x), 0],
          $(piTex(x)),
          wide(x),
          y > 0 ? [S, NE] : [N, SE],
        ),
      );
    if (!seated) return null;

    const arg = `${coefPrefix(b.n)}${b.d === 1 ? "x" : `\\dfrac{${b.n === 1 ? "x" : `${b.n}x`}}{${b.d}}`}`;
    const bx = b.d === 1 ? arg : `\\dfrac{x}{${b.d}}`;
    const sign = sg > 0 ? "+" : "-";
    const F = `y=a\\${kind}(bx${sign}c)+d`;
    const at = qMul(b, xM);
    const peak = kind === "cos" ? "2n\\pi" : "2n\\pi+\\dfrac{\\pi}{2}";
    return {
      content: `함수 $${F}$의 그래프가 그림과 같을 때, 상수 $a$, $b$, $c$, $d$에 대하여 $${ask}$의 값을 구하시오. (단, $a>0$, $b>0$, $0<c<2\\pi$)`,
      answer: $(piTex(ans)),
      distractors,
      solution: [
        `최댓값이 $${a + d}$, 최솟값이 $${d - a}$이고 $a>0$이므로 $a+d=${a + d}$, $-a+d=${d - a}$에서 $a=${a}$, $d=${d}$`,
        `최대가 되는 점에서 바로 다음 최소가 되는 점까지가 주기의 $\\dfrac{1}{2}$이므로 주기는 $2\\times \\left(${piTex(xm)}-${piTex(xM)}\\right)=${piTex(T)}$`,
        `$b>0$이므로 $\\dfrac{2\\pi}{b}=${piTex(T)}$에서 $b=${qTex(b)}$`,
        `$y=${a === 1 ? "" : a}\\${kind}\\left(${bx}${sign}c\\right)${plusConst(d)}$${eun(String(d))} $x=${piTex(xM)}$에서 최대이므로 $${piTex(at)}${sign}c=${peak}$ ($n$은 정수)`,
        `$0<c<2\\pi$이므로 $c=${piTex(c)}$`,
        `따라서 $${ask}=${piTex(ans)}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: {
        a,
        bn: b.n,
        bd: b.d,
        cn: c.n,
        cd: c.d,
        d,
        sg,
        cos: Number(kind === "cos"),
      },
      figureSpec: pl.spec(),
    };
  });
}

// ───────────────────────────── AL-018 등차수열 합의 최댓값 ─────────────────────────────

function maxArithmeticSum(rng: Rng): GapBody {
  return attempt(() => {
    const mode = randInt(rng, 0, 2);
    const d = -randInt(rng, 2, 7);
    const S = (a: number, n: number) => (n * (2 * a + (n - 1) * d)) / 2;
    const linear = (a: number) => polyTex([a - d, d], "n");
    const tail = (a: number, N: number) => [
      `$a_{n}=${a}+(n-1)\\times (${d})=${linear(a)}>0$에서 $n<${qTex(q(a - d, -d))}$`,
      `즉 첫째항부터 제$${N}$항까지는 양수이고 제$${N + 1}$항부터는 음수이므로 $S_{n}$은 $n=${N}$일 때 최대이다.`,
      `따라서 구하는 최댓값은 $S_{${N}}=\\dfrac{${N}\\times \\{2\\times ${a}+${N - 1}\\times (${d})\\}}{2}=${S(a, N)}$`,
    ];
    if (mode === 2) {
      // S_p = S_r 이고 p+r 이 짝수 — 가운데에서 최대
      const N = randInt(rng, 6, 14);
      const k = randInt(rng, 2, N - 3);
      const [p, r] = [N - k, N + k];
      const a = (-(2 * N - 1) * d) / 2;
      if (!Number.isInteger(a) || p < 2) return null;
      return {
        content: `첫째항이 $${a}$인 등차수열 $\\{a_{n}\\}$의 첫째항부터 제$n$항까지의 합을 $S_{n}$이라 하자. $S_{${p}}=S_{${r}}$일 때, $S_{n}$의 최댓값을 구하시오.`,
        answer: $(S(a, N)),
        solution: [
          `공차를 $d$라 하면 $S_{${p}}=S_{${r}}$에서 $\\dfrac{${p}(${2 * a}+${p - 1}d)}{2}=\\dfrac{${r}(${2 * a}+${r - 1}d)}{2}$`.replace(
            "+1d",
            "+d",
          ),
          `이 식을 정리하면 $d=${d}$`,
          ...tail(a, N),
        ].join("\n"),
        difficulty: "심화하",
        facts: { mode, a, d, N, S: S(a, N) },
      };
    }
    const a = randInt(rng, 20, 70);
    if (a % -d === 0) return null;
    const N = Math.floor(a / -d) + 1;
    if (N < 5 || N > 20) return null;
    if (mode === 0) {
      return {
        content: `첫째항이 $${a}$, 공차가 $${d}$인 등차수열 $\\{a_{n}\\}$의 첫째항부터 제$n$항까지의 합을 $S_{n}$이라 할 때, $S_{n}$의 최댓값을 구하시오.`,
        answer: $(S(a, N)),
        solution: tail(a, N).join("\n"),
        difficulty: "응용",
        facts: { mode, a, d, N, S: S(a, N) },
      };
    }
    const i = randInt(rng, 2, 4);
    const j = i + randInt(rng, 3, 6);
    const at = (n: number) => a + (n - 1) * d;
    if (at(j) === 0) return null;
    return {
      content: `등차수열 $\\{a_{n}\\}$에서 $a_{${i}}=${at(i)}$, $a_{${j}}=${at(j)}$이다. 이 수열의 첫째항부터 제$n$항까지의 합을 $S_{n}$이라 할 때, $S_{n}$의 최댓값을 구하시오.`,
      answer: $(S(a, N)),
      solution: [
        `공차를 $d$라 하면 $a_{${j}}-a_{${i}}=${j - i}d=${at(j) - at(i)}$에서 $d=${d}$이고, $a_{1}=${at(i)}-${i - 1 === 1 ? "" : `${i - 1}\\times `}(${d})=${a}$`,
        ...tail(a, N),
      ].join("\n"),
      difficulty: "응용",
      facts: { mode, a, d, N, S: S(a, N) },
    };
  });
}

// ───────────────────────────── AL-022 밑이 다른 두 로그 ─────────────────────────────

/** `ab`, `a`, `b`, 상수 순의 계수로 쓴 일차 결합. */
type AB = readonly [number, number, number, number];
const abTex = ([m, i, j, k]: AB): string =>
  linTex(
    [
      [m, "ab"],
      [i, "a"],
      [j, "b"],
    ],
    k,
  );

function logInTwoLetters(rng: Rng): GapBody {
  return attempt(() => {
    const [u, v, w] = pickOne(rng, [
      [2, 3, 5],
      [2, 3, 7],
      [3, 2, 5],
      [3, 2, 7],
      [2, 5, 3],
      [2, 5, 7],
      [3, 5, 2],
      [5, 2, 3],
      [5, 3, 2],
      [2, 7, 3],
    ] as const);
    // log_u v = a - e1 , log_v w = b - e2 (진수에 밑을 곱해 두면 1 을 빼야 한다)
    const e1 = randInt(rng, 0, 1);
    const e2 = randInt(rng, 0, 1);
    const A = v * u ** e1;
    const B = w * v ** e2;
    /** u^i v^j w^k 의 밑이 u 인 로그 = i + jα + kαβ */
    const expand = (i: number, j: number, k: number): AB => [
      k,
      j - k * e2,
      -k * e1,
      i - j * e1 + k * e1 * e2,
    ];
    const ex = () =>
      [randInt(rng, 0, 3), randInt(rng, 0, 2), randInt(rng, 0, 2)] as const;
    const [C, D] = [ex(), ex()];
    const val = (e: readonly number[]) => u ** e[0]! * v ** e[1]! * w ** e[2]!;
    const [cv, dv] = [val(C), val(D)];
    if (cv < 5 || dv < 5 || cv > 150 || dv > 150 || cv === dv) return null;
    if (C[0] === 0 || C[1] + C[2] === 0 || D[1] + D[2] === 0) return null;
    if (C[2] + D[2] === 0) return null;
    if (gcd(gcd(C[0], C[1]), C[2]) > 1 || gcd(gcd(D[0], D[1]), D[2]) > 1)
      return null;
    const den = expand(...C);
    const num = expand(...D);
    const lead = (p: AB) => p.find((x) => x !== 0)!;
    if (lead(den) < 0 || lead(num) < 0) return null;
    // 분자 · 분모가 비례하면 답에 문자가 남지 않는다
    if (num.every((x, i) => x * lead(den) === den[i]! * lead(num))) return null;
    const la = Math.log(A) / Math.log(u);
    const lb = Math.log(B) / Math.log(v);
    const ev = (p: AB) => p[0] * la * lb + p[1] * la + p[2] * lb + p[3];
    const frac = (n: AB, d: AB): Valued => [
      `\\dfrac{${abTex(n)}}{${abTex(d)}}`,
      ev(n) / ev(d),
    ];
    const [ans, value] = frac(num, den);
    if (Math.abs(value - Math.log(dv) / Math.log(cv)) > 1e-9)
      throw new Error("로그 전개가 어긋났다");
    const bump = (p: AB, i: number, by: number): AB =>
      p.map((x, n) => (n === i ? x + by : x)) as unknown as AB;
    const cands = [
      frac(den, num),
      frac(bump(num, 3, 1), den),
      frac(num, bump(den, 3, 1)),
      frac(bump(num, 1, 1), den),
      frac(num, bump(den, 1, -1)),
      frac(bump(num, 1, -1), den),
      frac(num, bump(den, 1, 1)),
    ].filter(
      ([t, x]) =>
        Number.isFinite(x) &&
        x > 0 &&
        !/\{(-|0|\d+\})/.test(t.replace("\\dfrac", "")),
    );
    const distractors = distractorsByValue(rng, ans, value, cands);
    if (!distractors) return null;
    const lu = (x: number | string) => `\\log_{${u}} ${x}`;
    const lv = (x: number | string) => `\\log_{${v}} ${x}`;
    const alpha = e1 ? "a-1" : "a";
    const ab = `${e1 ? "(a-1)" : "a"}${e2 ? "(b-1)" : "b"}`;
    const split = (e: readonly number[]) =>
      linTex(
        [
          [e[1]!, lu(v)],
          [e[2]!, lu(w)],
        ],
        0,
      ).replace(/^/, e[0] ? `${e[0]}+` : "");
    return {
      content: `$${lu(A)}=a$, $${lv(B)}=b$일 때, $\\log_{${cv}} ${dv}$${eul(String(dv))} $a$, $b$에 대한 식으로 나타내시오.`,
      answer: $(ans),
      distractors,
      solution: [
        e1
          ? `$${lu(A)}=1+${lu(v)}=a$에서 $${lu(v)}=a-1$`
          : `$${lu(v)}=a$로 밑을 $${u}$${ro(String(u))} 통일한다.`,
        e2
          ? `$${lv(B)}=1+${lv(w)}=b$에서 $${lv(w)}=b-1$이므로 $${lu(w)}=${lu(v)}\\times ${lv(w)}=${ab}$`
          : `$${lu(w)}=${lu(v)}\\times ${lv(w)}=${ab}$`,
        `$\\log_{${cv}} ${dv}=\\dfrac{${lu(dv)}}{${lu(cv)}}=\\dfrac{${split(D)}}{${split(C)}}$`,
        `$${lu(v)}=${alpha}$, $${lu(w)}=${ab}$${eul(ab)} 대입하여 정리하면 $\\log_{${cv}} ${dv}=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { u, v, w, e1, e2, cv, dv },
    };
  });
}

// ───────────────────────────── AL-030 거듭제곱근의 계산 ─────────────────────────────

const ROOT_WORD: Record<number, string> = {
  3: "세제곱근",
  4: "네제곱근",
  5: "다섯제곱근",
  6: "여섯제곱근",
};
const root = (n: number, body: string | number): string =>
  n === 2 ? `\\sqrt{${body}}` : `\\sqrt[${n}]{${body}}`;
const kPow = (k: number, n: number): string =>
  n === 1 ? String(k) : `${k}^{${n}}`;
const isPow = (x: number, n: number): boolean =>
  Math.round(x ** (1 / n)) ** n === x;

const radicalMakers: Maker[] = [
  // ⁿ√(-k)ⁿ
  (rng, ok) => {
    const n = pickOne(rng, [3, 4, 5, 6]);
    const k = randInt(rng, 2, 7);
    const even = n % 2 === 0;
    const right = even ? k : -k;
    const lhs = root(n, `(-${k})^{${n}}`);
    return {
      t: `$${lhs}=${ok ? right : -right}$`,
      ok,
      why: even
        ? `$n$이 짝수일 때 $\\sqrt[n]{a^{n}}=|a|$이므로 $${lhs}=${right}$이다.`
        : `$n$이 홀수일 때 $\\sqrt[n]{a^{n}}=a$이므로 $${lhs}=${right}$이다.`,
    };
  },
  // 음수의 홀수 제곱근
  (rng, ok) => {
    const n = pickOne(rng, [3, 5]);
    const k = randInt(rng, 2, n === 3 ? 6 : 3);
    const lhs = root(n, -(k ** n));
    return {
      t: `$${lhs}=${ok ? -k : k}$`,
      ok,
      why: `$(-${k})^{${n}}=-${k ** n}$이므로 $${lhs}=-${k}$이다.`,
    };
  },
  // 거듭제곱근의 거듭제곱근
  (rng, ok) => {
    const [m, n] = pickOne(rng, [
      [2, 3],
      [3, 2],
      [3, 4],
      [4, 3],
      [3, 3],
    ] as const);
    const k = pickOne(rng, [2, 3, 5]);
    const e = pickOne(rng, [1, 2, 3]);
    const right = k ** e;
    const wrong = k * e === right || e === 1 ? k ** (e + 1) : k * e;
    if (right > 30) return null;
    const lhs = root(m, root(n, `${k}^{${m * n * e}}`));
    return {
      t: `$${lhs}=${ok ? right : wrong}$`,
      ok,
      why: `$${lhs}=${root(m * n, `${k}^{${m * n * e}}`)}=${e === 1 ? "" : `${k}^{${e}}=`}${right}$이다.`,
    };
  },
  // 곱
  (rng, ok) => {
    const n = pickOne(rng, [3, 4]);
    const c = pickOne(rng, n === 3 ? [2, 3, 4, 5, 6] : [2, 3]);
    const N = c ** n;
    const divs = Array.from({ length: N }, (_, i) => i + 1).filter(
      (x) =>
        x > 1 &&
        x < N &&
        N % x === 0 &&
        x < N / x &&
        !isPow(x, n) &&
        !isPow(N / x, n),
    );
    if (divs.length === 0) return null;
    const A = pickOne(rng, divs);
    const lhs = `${root(n, A)}\\times ${root(n, N / A)}`;
    return {
      t: `$${lhs}=${ok ? c : root(2 * n, N)}$`,
      ok,
      why: `$${lhs}=${root(n, `${A}\\times ${N / A}`)}=${root(n, kPow(c, n))}=${c}$이다.`,
    };
  },
  // 몫
  (rng, ok) => {
    const n = pickOne(rng, [3, 4]);
    const c = pickOne(rng, n === 3 ? [2, 3, 4] : [2, 3]);
    const B = pickOne(rng, [2, 3, 5, 6, 7]);
    if (isPow(B, n)) return null;
    const lhs = `\\dfrac{${root(n, B * c ** n)}}{${root(n, B)}}`;
    return {
      t: `$${lhs}=${ok ? c : c ** n}$`,
      ok,
      why: `$${lhs}=\\sqrt[${n}]{\\dfrac{${B * c ** n}}{${B}}}=${root(n, c ** n)}=${c}$이다.`,
    };
  },
  // (ⁿ√a)ᵐ
  (rng, ok) => {
    const m = pickOne(rng, [2, 3, 4]);
    const k = pickOne(rng, [2, 3, 5, 6, 7]);
    const lhs = `\\left(${root(2 * m, k * k)}\\right)^{${m}}`;
    return {
      t: `$${lhs}=${ok ? k : k * k}$`,
      ok,
      why: `$${lhs}=${root(2 * m, `(${k}^{2})^{${m}}`)}=${root(2 * m, `${k}^{${2 * m}}`)}=${k}$이다.`,
    };
  },
  // 지수와 근의 약분
  (rng, ok) => {
    const [n, m, g] = pickOne(rng, [
      [3, 2, 2],
      [4, 3, 2],
      [3, 2, 3],
      [5, 3, 2],
      [5, 2, 2],
    ] as const);
    const k = pickOne(rng, [2, 3, 5, 7]);
    const lhs = root(n * g, `${k}^{${m * g}}`);
    return {
      t: `$${lhs}=${ok ? root(n, `${k}^{${m}}`) : root(m, `${k}^{${n}}`)}$`,
      ok,
      why: `근호의 지수 $${n * g}$${gwa(String(n * g))} 안쪽의 지수 $${m * g}$${eul(String(m * g))} $${g}$${ro(String(g))} 나누면 $${lhs}=${root(n, `${k}^{${m}}`)}$이다.`,
    };
  },
  // 실수인 거듭제곱근의 개수
  (rng, ok) => {
    const n = pickOne(rng, [3, 4, 5, 6]);
    const A = randInt(rng, 2, 9) * pickOne(rng, [1, -1]);
    const count = n % 2 === 1 ? 1 : A > 0 ? 2 : 0;
    const say = (c: number) => ["없다", "한 개이다", "두 개이다"][c]!;
    const shown = ok
      ? count
      : pickOne(
          rng,
          [0, 1, 2].filter((c) => c !== count),
        );
    const x = `x^{${n}}=${A}$`;
    return {
      t: `$${A}$의 ${ROOT_WORD[n]} 중 실수인 것은 ${say(shown)}.`,
      ok,
      why:
        n % 2 === 1
          ? `$n$이 홀수일 때 방정식 $${x}의 실근은 한 개이므로 실수인 것은 한 개이다.`.replace(
              "$n$이 홀수일 때 ",
              `$${n}$${eun(String(n))} 홀수이고 `,
            )
          : `$${n}$${eun(String(n))} 짝수이고 $${A}$${eun(String(A))} ${A > 0 ? "양수" : "음수"}이므로 방정식 $${x}의 실근은 ${say(count)}.`,
    };
  },
];

function radicalChoice(rng: Rng): GapBody {
  const want = rng() < 0.7;
  return {
    ...oneOf(
      rng,
      `다음 중 ${want ? "옳은" : "옳지 않은"} 것은?`,
      radicalMakers,
      want,
    ),
    difficulty: "기본",
  };
}

// ───────────────────────────── AL-040 접하는 두 원과 두 중심을 지나는 원 ─────────────────────────────

/** [O₁O₂, O₂A, O₂B, r₁] — r₁² = L² - pq 가 제곱수, sinθ 가 간단한 근호 */
const TWO_CIRCLES: readonly (readonly [number, number, number, number])[] =
  (() => {
    const out: [number, number, number, number][] = [];
    for (let L = 6; L <= 21; L += 1)
      for (let p = 3; p < 2 * L; p += 1)
        for (let r = p + 1; p + r < 2 * L; r += 1) {
          const r1 = Math.sqrt(L * L - p * r);
          if (!Number.isInteger(r1) || r1 < 3 || L - r1 < 2) continue;
          const ratio = (L - r1) / r1;
          if (ratio < 0.4 || ratio > 2.5) continue;
          const cos = (p + r) / (2 * L);
          if (cos < 0.5 || cos > 0.95) continue;
          const sn = surd(0, 1, 4 * L * L - (p + r) ** 2, 2 * L);
          if (sn.r > 15 || sn.d > 16) continue;
          // 두 현의 길이가 세 배 넘게 차이 나면 점 이름이 앉을 자리가 없다
          if (r - p < 2 || p < 0.25 * L || r > 3 * p) continue;
          out.push([L, p, r, r1]);
        }
    return out;
  })();

function tangentCircles(rng: Rng): GapBody {
  return attempt(() => {
    const [L, p, r, r1] = pickOne(rng, TWO_CIRCLES);
    const r2 = L - r1;
    const k = 4 * L * L - (p + r) ** 2;
    const sinT = surd(0, 1, k, 2 * L);
    const cosT = q(p + r, 2 * L);
    const askRadius = rng() < 0.4;
    // R = r1 / (2 sinθ) = r1·L / √k = r1·L·√k / k
    const R = surd(0, r1 * L, k, k);
    const sinD = surd(0, r2, k, 2 * L * r1);
    const num = (s: ReturnType<typeof surd>) =>
      (s.a + s.b * Math.sqrt(s.r)) / s.d;
    const ans = askRadius ? R : sinD;
    if (ans.d > 60) return null;
    const cands = (
      askRadius
        ? [
            surd(0, 2 * r1 * L, k, k),
            surd(0, r2 * L, k, k),
            surd(0, L * L, k, k),
            surd(0, 2 * r2 * L, k, k),
            surd(0, r1 * L, k, 2 * k),
            surd(r1, 0, 1),
          ]
        : [
            sinT,
            surd(0, r1, k, 2 * L * r2),
            surd(0, r2, k, 2 * L * L),
            surd(0, r1, k, 2 * L * L),
            surd(0, r2, k, L * r1),
            surd(r2 * (p + r), 0, 1, 2 * L * r1),
            surd(r2, 0, 1, r1),
          ]
    )
      .filter((s) => askRadius || num(s) < 1)
      .map((s): Valued => [surdTex(s), num(s)]);
    const distractors = distractorsByValue(rng, surdTex(ans), num(ans), cands);
    if (!distractors) return null;

    // 그림 — O₁ 왼쪽, O₂ 오른쪽
    const th = Math.acos(qValue(cosT));
    const Rv = num(R);
    const u = 250 / Math.max(2 * L, L / 2 + Rv + Math.max(r1, r2));
    const O1 = [0, 0] as const;
    const O2 = [L, 0] as const;
    const A = [L - p * Math.cos(th), p * Math.sin(th)] as const;
    const B = [L - r * Math.cos(th), -r * Math.sin(th)] as const;
    // C₃ 의 중심은 x = L/2 위에 있고 A 까지의 거리가 R
    const cy = [1, -1]
      .map((s) => s * Math.sqrt(Math.max(0, Rv * Rv - (L * L) / 4)))
      .sort(
        (y, z) =>
          Math.abs(Math.hypot(A[0] - L / 2, A[1] - y) - Rv) -
          Math.abs(Math.hypot(A[0] - L / 2, A[1] - z) - Rv),
      )[0]!;
    // D — 중심 (L/2, cy) 에서 O₂ 까지의 현 r₂. 중심이 있는 쪽(넓은 쪽)에 둔다.
    const side = cy >= 0 ? 1 : -1;
    const half = 2 * Math.asin(r2 / (2 * Rv));
    const at = Math.atan2(-cy, L / 2);
    const D = [1, -1]
      .map((s) => [
        L / 2 + Rv * Math.cos(at + s * half),
        cy + Rv * Math.sin(at + s * half),
      ])
      .sort((P, S) => side * (S[1]! - P[1]!))[0]!;
    const pl = new Plane();
    const g = pl.panel("", 0, 0, u, u);
    g.circle("cir1", O1, r1);
    g.circle("cir2", O2, r2);
    g.circle("cir3", [L / 2, cy], Rv);
    const solid = { stroke_width: 1.2 };
    g.dot("O1", O1);
    g.dot("O2", O2);
    // 반지름을 물을 때는 D 가 쓰이지 않는다 — 발문 · 그림에서 같이 뺀다
    g.dot("A", [A[0], A[1]]);
    g.dot("B", [B[0], B[1]]);
    for (const [a, b] of [
      ["O1", "O2"],
      ["O2", "A"],
      ["O2", "B"],
    ] as const)
      g.join(a, b, solid);
    if (!askRadius) {
      g.dot("D", [D[0]!, D[1]!]);
      g.join("O1", "D", solid);
      g.join("O2", "D", solid);
    }
    /** 바깥쪽(원점에서 멀어지는 쪽)부터 둘러보는 여덟 방향 */
    const around = (x: number, y: number) =>
      Object.values(DIR).toSorted(
        (m, n) =>
          (n[0] * x - n[1] * y) / Math.hypot(...n) -
          (m[0] * x - m[1] * y) / Math.hypot(...m),
      );
    const big = [12, 12] as const;
    const cap = [20, 15] as const;
    const mid = [L / 2, cy] as const;
    const out = (P: readonly number[]) =>
      around(P[0]! - mid[0], P[1]! - mid[1]);
    const seated =
      g.place("O1", O1, "$\\mathrm{O}_{1}$", cap, [DIR.W, DIR.NW, DIR.SW], 5) &&
      g.place("O2", O2, "$\\mathrm{O}_{2}$", cap, [DIR.E, DIR.NE, DIR.SE], 5) &&
      g.place("A", A, "$\\mathrm{A}$", big, out(A), 4) &&
      g.place("B", B, "$\\mathrm{B}$", big, out(B), 4) &&
      (askRadius ||
        g.place("D", [D[0]!, D[1]!], "$\\mathrm{D}$", big, out(D), 4)) &&
      (
        [
          ["n1", O1, r1, 2.4],
          ["n2", O2, r2, 0.7],
          ["n3", mid, Rv, side > 0 ? 1.6 : -1.6],
        ] as const
      ).every(([n, C, R0, from], i) =>
        [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8].some((turn) => {
          const [cx, sy] = [Math.cos(from + turn), Math.sin(from + turn)];
          return g.place(
            n,
            [C[0] + R0 * cx, C[1] + R0 * sy],
            `$C_{${i + 1}}$`,
            cap,
            around(cx, sy).slice(0, 3),
            1,
          );
        }),
      );
    if (!seated) return null;

    /** `AO2O1` → `\mathrm{A}\mathrm{O}_{2}\mathrm{O}_{1}` */
    const o = (x: string) =>
      x.replace(
        /([A-Z])(\d?)/g,
        (_m, l: string, d: string) => `\\mathrm{${l}}${d ? `_{${d}}` : ""}`,
      );
    const sg = (x: string) => `\\overline{${o(x)}}`;
    const target = `\\sin(\\angle ${o("DO1O2")})`;
    const sq = (x: number) => `${x}^{2}`;
    return {
      content: [
        `그림과 같이 중심이 각각 $${o("O1")}$, $${o("O2")}$이고 한 점에서 외접하는 두 원 $C_{1}$, $C_{2}$가 있다. 두 점 $${o("O1")}$, $${o("O2")}$를 지나는 원 $C_{3}$이 원 $C_{1}$과 만나는 두 점을 $\\mathrm{A}$, $\\mathrm{B}$라 하${askRadius ? "자." : "고, 원 $C_{2}$와 만나는 두 점 중 하나를 $\\mathrm{D}$라 하자."}`,
        `$${sg("O1O2")}=${L}$, $${sg("O2A")}=${p}$, $${sg("O2B")}=${r}$일 때, ${askRadius ? "원 $C_{3}$의 반지름의 길이를" : `$${target}$의 값을`} 구하시오.`,
      ].join(" "),
      answer: $(surdTex(ans)),
      distractors,
      solution: [
        `$${sg("O1A")}=${sg("O1B")}$이고 원 $C_{3}$에서 길이가 같은 현에 대한 원주각의 크기는 같으므로 $\\angle ${o("AO2O1")}=\\angle ${o("BO2O1")}$이다. 이 각의 크기를 $\\theta$라 하자.`,
        `원 $C_{1}$의 반지름의 길이를 $r$이라 하면 두 삼각형 $${o("AO1O2")}$, $${o("BO1O2")}$에서 코사인법칙에 의하여 $r^{2}=${sq(L)}+${sq(p)}-${2 * L * p}\\cos\\theta$, $r^{2}=${sq(L)}+${sq(r)}-${2 * L * r}\\cos\\theta$`,
        `두 식을 연립하면 $\\cos\\theta=${qTex(cosT)}$, $r=${r1}$이고 $\\sin\\theta=${surdTex(sinT)}$`,
        ...(askRadius
          ? [
              `원 $C_{3}$의 반지름의 길이를 $R$이라 하면 삼각형 $${o("AO1O2")}$에서 사인법칙에 의하여 $\\dfrac{${r1}}{\\sin\\theta}=2R$`,
              `따라서 $R=${surdTex(ans)}$`,
            ]
          : [
              `두 원 $C_{1}$, $C_{2}$가 외접하므로 $${sg("O2D")}=${L}-${r1}=${r2}$`,
              `두 삼각형 $${o("AO1O2")}$, $${o("DO1O2")}$는 모두 원 $C_{3}$에 내접하므로 사인법칙에 의하여 $\\dfrac{${r1}}{\\sin\\theta}=\\dfrac{${r2}}{${target}}$`,
              `따라서 $${target}=\\dfrac{${r2}}{${r1}}\\times ${surdTex(sinT)}=${surdTex(ans)}$`,
            ]),
      ].join("\n"),
      difficulty: "심화중",
      facts: { L, p, r, r1, askRadius: Number(askRadius) },
      figureSpec: pl.spec(),
    };
  });
}

// ───────────────────────────── AL-044 지수의 역수 ─────────────────────────────

const BASE_POOL = [2, 3, 5, 6, 10, 12, 15, 18, 20, 24, 30, 45] as const;

function reciprocalExponents(rng: Rng): GapBody {
  return attempt<GapBody>(() => {
    if (rng() < 0.5) {
      const N = pickOne(rng, [7, 11, 13, 14, 21, 22, 26]);
      const bs = [0, 1, 2].map(() => pickOne(rng, BASE_POOL));
      if (new Set(bs).size < 3) return null;
      const es = [0, 1, 2].map(() => pickOne(rng, [-2, -1, 1, 2, 3]));
      if (es.every((e) => Math.abs(e) === 1) || es[0]! < 0) return null;
      if (es.every((e) => e > 0)) return null;
      const v = bs.reduce<Q>(
        (acc, b, i) => qMul(acc, powQ(q(b), es[i]!)),
        q(1),
      );
      if (v.n > 60 || v.d > 9 || (v.n === 1 && v.d === 1)) return null;
      const xs = ["x", "y", "z"];
      const expo = linTex(
        es.map(
          (e, i) => [Math.sign(e), `\\frac{${Math.abs(e)}}{${xs[i]}}`] as const,
        ),
      );
      const pw = (b: number, e: number) => (e === 1 ? `${b}` : `${b}^{${e}}`);
      const calc = es
        .map(
          (e, i) =>
            `${i === 0 ? "" : e > 0 ? "\\times " : "\\div "}${pw(bs[i]!, Math.abs(e))}`,
        )
        .join("");
      const parts = es
        .map((e, i) => {
          const one = `(${N}^{\\frac{1}{${xs[i]}}})`;
          return `${i === 0 ? "" : e > 0 ? "\\times " : "\\div "}${Math.abs(e) === 1 ? one.slice(1, -1) : `${one}^{${Math.abs(e)}}`}`;
        })
        .join("");
      const E = `${N}^{${expo}}`;
      return {
        content: `세 실수 $x$, $y$, $z$에 대하여 $${bs[0]}^{x}=${bs[1]}^{y}=${bs[2]}^{z}=${N}$일 때, $${E}$의 값을 구하시오.`,
        answer: qAnswer(v),
        solution: [
          `$${bs[0]}^{x}=${N}$에서 $${N}^{\\frac{1}{x}}=${bs[0]}$`,
          `같은 방법으로 $${N}^{\\frac{1}{y}}=${bs[1]}$, $${N}^{\\frac{1}{z}}=${bs[2]}$`,
          `$${E}=${parts}$`,
          `따라서 구하는 값은 $${calc}=${qTex(v)}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { mode: 0, N } as Record<string, number>,
      };
    }
    // A^x=g^i, B^y=g^j, a^z=g^k , i/x+j/y-k/z=t → AB/a=g^t
    const g = pickOne(rng, [2, 3]);
    const [i, j, k] = [
      randInt(rng, 1, 4),
      randInt(rng, 1, 4),
      randInt(rng, 1, 4),
    ];
    if (new Set([i, j, k]).size < 3) return null;
    if (g === 3 && Math.max(i, j, k) > 3) return null;
    const A = pickOne(
      rng,
      [6, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 48, 54, 60],
    );
    const B = pickOne(rng, [
      q(3),
      q(5),
      q(6),
      q(1, 3),
      q(1, 5),
      q(2, 3),
      q(3, 2),
      q(12),
    ]);
    const t = randInt(rng, 1, 3);
    const a = qDiv(qMul(q(A), B), q(g ** t));
    if (a.d !== 1 || a.n < 3 || a.n > 100) return null;
    if (a.n === A || a.n === g || (B.d === 1 && B.n === a.n)) return null;
    const bT = baseTex(B);
    const term = (n: number, v: string) => `\\dfrac{${n}}{${v}}`;
    const cond = `${term(i, "x")}+${term(j, "y")}-${term(k, "z")}=${t}`;
    const lift = (base: string, n: number, v: string) =>
      `${base}=${g}^{\\frac{${n}}{${v}}}`;
    return {
      content: `$${A}^{x}=${g ** i}$, $${bT}^{y}=${g ** j}$, $a^{z}=${g ** k}$${eul(String(g ** k))} 만족시키는 실수 $x$, $y$, $z$에 대하여 $${cond}$${ga(String(t))} 성립할 때, 양수 $a$의 값을 구하시오.`,
      answer: $(a.n),
      solution: [
        `$${[
          [g ** i, i],
          [g ** j, j],
          [g ** k, k],
        ]
          .map(([v, e]) => (e === 1 ? "" : `${v}=${g}^{${e}}`))
          .filter(Boolean)
          .join(
            "$, $",
          )}$이므로 $${lift(String(A), i, "x")}$, $${lift(qTex(B), j, "y")}$, $${lift("a", k, "z")}$`,
        `$${A}\\times ${qTex(B)}\\div a=${g}^{\\frac{${i}}{x}+\\frac{${j}}{y}-\\frac{${k}}{z}}=${kPow(g, t)}$`,
        `$\\dfrac{${qTex(qMul(q(A), B))}}{a}=${g ** t}$이므로 $a=${a.n}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { mode: 1, a: a.n, t },
    };
  });
}

// ───────────────────────────── CA-044 극한의 성질 참거짓 ─────────────────────────────

function limitProperties(rng: Rng): GapBody {
  const c = pickOne(rng, ["a", "a", "1", "2", "3", "0"]);
  const L = (s: string) => `$${lim(c, s)}$`;
  const X = c === "0" ? "x" : `x-${c}`;
  const step = (u: number, v: number) =>
    pieces(String(u), `x<${c}`, String(v), `x\\ge ${c}`);
  const f = "f(x)";
  const g = "g(x)";
  const has = (xs: string[], y: string) =>
    `${xs.map(L).join(xs.length > 1 ? "와 " : "")}의 값이 존재하면 ${L(y)}의 값도 존재한다.`;
  const sum = pickOne(rng, ["+", "-"]);
  const fg = `\\{f(x)${sum}g(x)\\}`;
  const other = pickOne(rng, [f, g]);
  const rest = other === f ? g : f;
  const makers: Maker[] = [
    topic(
      [
        [
          has([other, fg], rest),
          `$${rest}=${rest === g ? (sum === "+" ? "\\{f(x)+g(x)\\}-f(x)" : "f(x)-\\{f(x)-g(x)\\}") : sum === "+" ? "\\{f(x)+g(x)\\}-g(x)" : "\\{f(x)-g(x)\\}+g(x)"}$이므로 극한의 성질에 의하여 극한값이 존재한다.`,
        ],
      ],
      [
        [
          has([fg], f),
          `(반례) $f(x)=${fracTex("1", X)}$, $g(x)=${sum === "+" ? `-${fracTex("1", X)}` : fracTex("1", X)}$이면 $f(x)${sum}g(x)=0$이지만 $${lim(c, f)}$의 값은 존재하지 않는다.`,
        ],
      ],
    ),
    topic(
      [],
      [
        [
          has([other, "f(x)g(x)"], rest),
          `(반례) $${other}=${X}$, $${rest}=${fracTex("1", X)}$이면 $x\\ne ${c}$에서 $f(x)g(x)=1$이지만 $${lim(c, rest)}$의 값은 존재하지 않는다.`,
        ],
      ],
    ),
    topic(
      [
        [
          has([g, fracTex(f, g)], f),
          `$f(x)=${fracTex(f, g)}\\times g(x)$이므로 극한의 성질에 의하여 극한값이 존재한다.`,
        ],
      ],
      [
        [
          has([f, g], fracTex(f, g)),
          `(반례) $f(x)=1$, $g(x)=${X}$이면 $${lim(c, fracTex(f, g))}$의 값은 존재하지 않는다.`,
        ],
        [
          has([f, fracTex(f, g)], g),
          `(반례) $f(x)=${c === "0" ? "x^{2}" : `(${X})^{2}`}$, $g(x)=${X === "x" ? fracTex("1", "x") : fracTex("1", X)}$이면 $x\\ne ${c}$에서 $${fracTex(f, g)}=${c === "0" ? "x^{3}" : `(${X})^{3}`}$이지만 $${lim(c, g)}$의 값은 존재하지 않는다.`,
        ],
      ],
    ),
    topic(
      [
        [
          has([f], pickOne(rng, ["\\{f(x)\\}^{2}", "|f(x)|"])),
          `$${lim(c, f)}=\\alpha$라 하면 $${lim(c, "\\{f(x)\\}^{2}")}=\\alpha^{2}$, $${lim(c, "|f(x)|")}=|\\alpha|$이므로 극한값이 존재한다.`,
        ],
      ],
      [
        [
          has([pickOne(rng, ["\\{f(x)\\}^{2}", "|f(x)|"])], f),
          `(반례) $f(x)=${step(-1, 1)}$이면 $\\{f(x)\\}^{2}=|f(x)|=1$이지만 $${lim(c, f)}$의 값은 존재하지 않는다.`,
        ],
      ],
    ),
    topic(
      [
        [
          has(["\\{f(x)+g(x)\\}", "\\{f(x)-g(x)\\}"], other),
          `$f(x)=\\dfrac{1}{2}[\\{f(x)+g(x)\\}+\\{f(x)-g(x)\\}]$, $g(x)=\\dfrac{1}{2}[\\{f(x)+g(x)\\}-\\{f(x)-g(x)\\}]$이므로 극한의 성질에 의하여 극한값이 존재한다.`,
        ],
      ],
      [
        [
          has(["\\{f(x)+g(x)\\}", "f(x)g(x)"], other),
          `(반례) $f(x)=${step(1, -1)}$, $g(x)=${step(-1, 1)}$이면 $f(x)+g(x)=0$, $f(x)g(x)=-1$이지만 $${lim(c, other)}$의 값은 존재하지 않는다.`,
        ],
      ],
    ),
    topic(
      [
        [
          `모든 실수 $x$에 대하여 $f(x)<g(x)$이고 ${L(f)}, ${L(g)}의 값이 존재하면 $${lim(c, f)}\\le ${lim(c, g)}$이다.`,
          `$f(x)<g(x)$이면 극한값의 대소는 $${lim(c, f)}\\le ${lim(c, g)}$이다. 두 극한값이 같을 수도 있다.`,
        ],
      ],
      [
        [
          `모든 실수 $x$에 대하여 $f(x)<g(x)$이고 ${L(f)}, ${L(g)}의 값이 존재하면 $${lim(c, f)}<${lim(c, g)}$이다.`,
          `(반례) $x\\ne ${c}$일 때 $f(x)=0$, $g(x)=${c === "0" ? "x^{2}" : `(${X})^{2}`}$이고 $f(${c})=0$, $g(${c})=1$이면 $f(x)<g(x)$이지만 두 극한값은 모두 $0$으로 같다.`,
        ],
      ],
    ),
    topic(
      [
        [
          `$${lim(c, f)}=0$이고 ${L(g)}의 값이 존재하면 $${lim(c, "f(x)g(x)")}=0$이다.`,
          `$${lim(c, "f(x)g(x)")}=${lim(c, f)}\\times ${lim(c, g)}=0$이다.`,
        ],
      ],
      [
        [
          `$${lim(c, "f(x)g(x)")}=0$이면 $${lim(c, f)}=0$ 또는 $${lim(c, g)}=0$이다.`,
          `(반례) $f(x)=${step(0, 1)}$, $g(x)=${step(1, 0)}$이면 $f(x)g(x)=0$이지만 두 함수 모두 극한값이 존재하지 않는다.`,
        ],
        [
          `$${lim(c, f)}=0$이면 $${lim(c, "f(x)g(x)")}=0$이다.`,
          `(반례) $f(x)=${X}$, $g(x)=${fracTex("1", X)}$이면 $${lim(c, f)}=0$이지만 $${lim(c, "f(x)g(x)")}=1$이다.`,
        ],
      ],
    ),
  ];
  return {
    ...box(
      rng,
      `두 함수 $f(x)$, $g(x)$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?${c === "a" ? " (단, $a$는 실수이다.)" : ""}`,
      makers,
      4,
    ),
    difficulty: "응용",
  };
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP_ALGEBRA_CALCULUS: HighTypeEntry[] = [
  gapEntry(
    대수,
    "등비수열의 합",
    "AL-006",
    "매년 초 적립금의 원리합계",
    savings,
  ),
  gapEntry(
    대수,
    "지수함수의 최대최소",
    "AL-011",
    "지수가 이차식인 함수의 최대·최소",
    quadExponent,
  ),
  gapEntry(
    대수,
    "지수함수의 뜻과 그래프",
    "AL-012",
    "평행·대칭이동한 지수함수의 성질",
    movedExponential,
  ),
  gapEntry(
    대수,
    "삼각함수의 그래프(3)",
    "AL-013",
    "삼각함수 그래프로 미정계수 구하기",
    trigGraph,
  ),
  gapEntry(
    대수,
    "등차수열의 합",
    "AL-018",
    "등차수열 합의 최댓값",
    maxArithmeticSum,
  ),
  gapEntry(
    대수,
    "로그의 성질(2)",
    "AL-022",
    "밑이 다른 두 로그로 다른 로그 나타내기",
    logInTwoLetters,
  ),
  gapEntry(
    대수,
    "거듭제곱근의 성질과 계산",
    "AL-030",
    "거듭제곱근 계산이 옳은 것 고르기",
    radicalChoice,
  ),
  gapEntry(
    대수,
    "사인법칙과 코사인법칙",
    "AL-040",
    "접하는 두 원과 두 중심을 지나는 원",
    tangentCircles,
  ),
  gapEntry(
    대수,
    "지수법칙의 응용",
    "AL-044",
    "밑이 다른 지수 조건식과 지수의 역수",
    reciprocalExponents,
  ),
  ...GAP_CALCULUS,
  gapEntry(
    "미적분1",
    "함수의 극한값의 계산",
    "CA-044",
    "함수의 극한의 성질 참거짓 판단",
    limitProperties,
  ),
];
