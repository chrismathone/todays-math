/**
 * 고등 보강 — 공통수학 A묶음 16유형. 답은 공식으로 내고, 시험(`highGapCommonA.test.ts`)은
 * 발문 글자와 그림에서 다시 읽어 전수 열거·수치 계산으로 검산한다.
 *
 * 그림이 있는 셋(024 영역 색칠 · 032 격자점 삼각형 · 033 그래프의 상수)은 그림의 치수가 곧 자료다 —
 * 이웃 관계와 점의 배열을 해설과 그림이 같은 배열에서 가져간다.
 */
import type { Rng } from "../../elementary/types";
import { type Maker, oneOf } from "../../middle/chooseShared";
import { cTex, fact, nCr, nPr, pTex, sumTex, timesTex } from "../h1Perm";
import { eul, ga, gwa, ira } from "../josa";
import {
  type Q,
  gcd,
  q,
  qAdd,
  qMul,
  qNeg,
  qTex,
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
  plusConst,
  randInt,
  withSign,
} from "../pick";
import { evalAt, linTex, paren, polyTex } from "../poly";
import type { HighTypeEntry } from "../types";
import { type GapBody, gapEntry } from "./shared";

const C1 = "공통수학1";
const C2 = "공통수학2";

const shuffled = <T>(rng: Rng, xs: readonly T[]): T[] =>
  distinctInts(rng, 0, xs.length - 1, xs.length).map((i) => xs[i]!);

// ───────────────────────────── 006 유리함수의 평행이동 ─────────────────────────────

/** `k/(x-p)+r` 의 두 꼴. */
function rational(k: number, p: number, r: number) {
  const den = polyTex([-p, 1]);
  return {
    c0: k - r * p,
    den,
    std: `${k < 0 ? "-" : ""}\\dfrac{${Math.abs(k)}}{${den}}${plusConst(r)}`,
  };
}

function shiftRational(rng: Rng): GapBody {
  return attempt(() => {
    const k = nz(rng, -7, 7);
    const [p1, p2] = distinctInts(rng, -5, 5, 2, { nonzero: true });
    const [r1, r2] = distinctInts(rng, -5, 5, 2, { nonzero: true });
    const f = rational(k, p1!, r1!);
    const g = rational(k, p2!, r2!);
    if (f.c0 === 0 || g.c0 === 0) return null;
    const a = p2! - p1!;
    const b = r2! - r1!;
    const hidden = rng() < 0.4;
    const fT = `y=\\dfrac{${polyTex([f.c0, r1!])}}{${f.den}}`;
    const gT = `y=\\dfrac{${hidden ? `${linTex([[r2!, "x"]])}+c` : polyTex([g.c0, r2!])}}{${g.den}}`;
    const [ask, value] = hidden
      ? (["a+b+c", a + b + g.c0] as const)
      : pickOne(rng, [
          ["a+b", a + b],
          ["ab", a * b],
          ["a-b", a - b],
        ] as const);
    const inner = hidden
      ? [
          `평행이동해도 분자에 남는 상수는 변하지 않으므로 $y=${g.std}=\\dfrac{${polyTex([g.c0, r2!])}}{${g.den}}$에서 $c=${g.c0}$`,
        ]
      : [`$${gT}=${g.std}$이므로 점근선은 $x=${p2}$, $y=${r2}$`];
    const lines = [
      `$${fT}=${f.std}$이므로 점근선은 $x=${p1}$, $y=${r1}$`,
      ...(hidden
        ? [
            `$${gT}$의 그래프의 점근선은 분모가 $0$이 되는 $x=${p2}$${gwa(String(p2))} 일차항의 계수의 비 $y=${r2}$`,
          ]
        : inner),
      `점근선도 함께 평행이동하므로 $a=${p2}-${paren(p1!)}=${a}$, $b=${r2}-${paren(r1!)}=${b}$`,
      ...(hidden ? inner : []),
      `따라서 $${ask}=${value}$`,
    ];
    return {
      content: `함수 $${fT}$의 그래프를 $x$축의 방향으로 $a$만큼, $y$축의 방향으로 $b$만큼 평행이동하면 함수 $${gT}$의 그래프와 일치한다. 상수 ${hidden ? "$a$, $b$, $c$" : "$a$, $b$"}에 대하여 $${ask}$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: lines.join("\n"),
      difficulty: hidden ? "심화하" : "응용",
      facts: { k, a, b, hidden: Number(hidden) },
    };
  });
}

// ───────────────────────────── 011 순열과 조합의 합 ─────────────────────────────

function permPlusComb(rng: Rng): GapBody {
  const n = randInt(rng, 4, 8);
  const r = randInt(rng, 2, n >= 7 ? 2 : 3);
  const m = randInt(rng, 4, 9);
  const s = randInt(rng, 2, m - 2);
  const P = nPr(n, r);
  const C = nCr(m, s);
  const pFirst = rng() < 0.6;
  const parts = [pTex(n, r), cTex(m, s)];
  const vals = [P, C];
  if (!pFirst) {
    parts.reverse();
    vals.reverse();
  }
  const t = Math.min(s, m - s);
  const down = (a: number, b: number) =>
    timesTex(Array.from({ length: b }, (_, i) => a - i));
  return {
    content: `$${parts.join("+")}$의 값을 구하시오.`,
    answer: numAnswer(P + C),
    solution: [
      `서로 다른 $${n}$개에서 $${r}$개를 택하는 순열의 수는 $${pTex(n, r)}=${down(n, r)}=${P}$`,
      `서로 다른 $${m}$개에서 $${s}$개를 택하는 조합의 수는 $${cTex(m, s)}${t === s ? "" : `=${cTex(m, t)}`}=\\dfrac{${down(m, t)}}{${down(t, t - 1)}}=${C}$`,
      `따라서 $${parts.join("+")}=${vals.join("+")}=${P + C}$`,
    ].join("\n"),
    difficulty: "기본",
    facts: { n, r, m, s },
  };
}

// ───────────────────────────── 013 여집합이 든 연산 ─────────────────────────────

function complementSets(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 2);
  const pool = distinctInts(rng, 1, 12, 9);
  const nOnlyA = 2;
  const nBoth = randInt(rng, 2, 3);
  const nOnlyB = 2;
  const nOut = randInt(rng, 1, 2);
  let at = 0;
  const cut = (n: number) => pool.slice(at, (at += n));
  // X 는 구하는 집합, Y 는 나머지 하나
  const onlyX = cut(nOnlyA);
  const both = cut(nBoth);
  const onlyY = cut(nOnlyB);
  const out = cut(nOut);
  const [X, Y] = rng() < 0.5 ? ["A", "B"] : ["B", "A"];
  const set = (...xs: number[][]) =>
    `\\{${xs
      .flat()
      .sort((a, b) => a - b)
      .join(", ")}\\}`;
  const pair = (op: string, x: string, y: string) =>
    X === "A" ? `${x}${op}${y}` : `${y}${op}${x}`;
  const cap = "\\cap ";
  const cup = "\\cup ";
  const Xc = `${X}^{C}`;
  const Yc = `${Y}^{C}`;
  const total = [...onlyX, ...both].reduce((a, b) => a + b, 0);
  let given: string[];
  let steps: string[];
  if (mode === 0) {
    // X^C∪Y 는 X-Y 의 여집합
    const e1 = pair(cup, Xc, Y);
    const e2 =
      rng() < 0.5 ? `(${pair(cap, X, Y)})^{C}` : `${pair(cup, Xc, Yc)}`;
    given = [
      `${e1}=${set(both, onlyY, out)}`,
      `${e2}=${set(onlyX, onlyY, out)}`,
    ];
    steps = [
      `$${e1}$의 여집합은 $${pair(cap, X, Yc)}$, 즉 $${X}-${Y}$이다.`,
      `$${X}-${Y}$의 원소는 $${e2}$에는 속하고 $${e1}$에는 속하지 않으므로 $${X}-${Y}=${set(onlyX)}$`,
      `$A\\cap B$의 원소는 $${e1}$에는 속하고 $${e2}$에는 속하지 않으므로 $A\\cap B=${set(both)}$`,
    ];
  } else if (mode === 1) {
    // X∪Y 와 X∪Y^C : 교집합이 X
    const e1 = `A\\cup B`;
    const e2 = pair(cup, X, Yc);
    given = [
      `${e1}=${set(onlyX, both, onlyY)}`,
      `${e2}=${set(onlyX, both, out)}`,
    ];
    steps = [
      `$${e2}$의 여집합은 $${pair(cap, Xc, Y)}$, 즉 $${Y}-${X}$이다.`,
      `$${Y}-${X}$의 원소는 $${e1}$에는 속하고 $${e2}$에는 속하지 않으므로 $${Y}-${X}=${set(onlyY)}$`,
      `$A\\cup B$에서 $${Y}-${X}$의 원소를 빼면 집합 $${X}$만 남는다.`,
    ];
  } else {
    // (X∪Y)^C 와 X^C∩Y, 전체집합을 준다
    const e1 = "(A\\cup B)^{C}";
    const e2 = pair(cap, Xc, Y);
    given = [
      `U=${set(onlyX, both, onlyY, out)}`,
      `${e1}=${set(out)}`,
      `${e2}=${set(onlyY)}`,
    ];
    steps = [
      `$U$에서 $${e1}$의 원소를 빼면 $A\\cup B=${set(onlyX, both, onlyY)}$`,
      `$${e2}=${Y}-${X}$이므로 $A\\cup B$에서 이 원소를 빼면 집합 $${X}$만 남는다.`,
    ];
  }
  const head =
    mode === 2
      ? `전체집합 $${given[0]}$의 두 부분집합 $A$, $B$가`
      : "전체집합 $U$의 두 부분집합 $A$, $B$가";
  const shown = (mode === 2 ? given.slice(1) : given).map((g) => $(g));
  const members = [...onlyX, ...both].sort((a, b) => a - b);
  return {
    content: `${head} ${shown.join(", ")}을 만족시킬 때, 집합 $${X}$의 모든 원소의 합을 구하시오.`,
    answer: numAnswer(total),
    solution: [
      ...steps,
      `$${X}=${set(members)}$이므로 모든 원소의 합은 $${sumTex(members)}=${total}$`,
    ].join("\n"),
    difficulty: mode === 0 ? "심화하" : "응용",
    facts: { mode, total },
  };
}

// ───────────────────────────── 014 무리함수의 성질 ─────────────────────────────

const rootTex = (s: 1 | -1, a: number, b: number, c: number): string =>
  `y=${s < 0 ? "-" : ""}\\sqrt{${polyTex([b, a])}}${plusConst(c)}`;

/** `y=√(ax+b)+c` 의 그래프가 지나는 사분면. */
function quadrantsOf(a: number, b: number, c: number): Set<number> {
  const h = -b / a;
  const out = new Set<number>();
  const at0 = b >= 0 ? Math.sqrt(b) + c : null; // y절편
  for (const right of [true, false]) {
    const opens = a > 0 === right; // 이쪽으로 끝없이 뻗는다
    const startsHere = right ? h > 0 : h < 0;
    if (!opens && !startsHere) continue;
    // 이쪽 반평면에서 y 가 놓이는 열린 구간 (lo, hi)
    const lo = startsHere ? c : at0!;
    const hi = opens ? Infinity : at0!;
    if (hi > 0) out.add(right ? 1 : 2);
    if (lo < 0) out.add(right ? 4 : 3);
  }
  return out;
}

function rootProperties(rng: Rng): GapBody {
  const { a, b, c, x0, y0 } = attempt(() => {
    const a = pickOne(rng, [-3, -2, -1, 1, 2, 3]);
    const b = nz(rng, -6, 9);
    const c = nz(rng, -4, 3);
    const root = randInt(rng, 1, 4);
    const x0 = (root * root - b) / a;
    const y0 = root + c;
    if (!Number.isInteger(x0) || Math.abs(x0) > 9 || x0 === y0) return null;
    if (x0 === 0 || y0 === 0) return null;
    // (x0, y0) 가 역함수의 그래프에도 있으면 «거짓» 글이 참이 된다
    if (a * y0 + b >= 0 && Math.sqrt(a * y0 + b) + c === x0) return null;
    // 원점을 지나면 사분면 판단이 군더더기가 된다
    if (b > 0 && Math.sqrt(b) + c === 0) return null;
    return { a, b, c, x0, y0 };
  });
  const h = q(-b, a);
  const visited = quadrantsOf(a, b, c);
  const rel = a > 0 ? "\\ge" : "\\le";
  const other = a > 0 ? "\\le" : "\\ge";
  const f = rootTex(1, a, b, c);
  const inside = polyTex([b, a]);
  const pick = (
    ok: boolean,
    yes: string,
    no: readonly string[],
    why: string,
  ) => ({
    t: ok ? yes : pickOne(rng, no),
    ok,
    why,
  });
  const quadList = [1, 2, 3, 4]
    .filter((i) => visited.has(i))
    .map((i) => `제$${i}$사분면`)
    .join(", ");
  const makers: Maker[] = [
    (_, ok) => {
      const say = (r: string, v: Q) =>
        `정의역은 $\\{x\\mid x${r} ${qTex(v)}\\}$이다.`;
      return pick(
        ok,
        say(rel, h),
        [say(other, h), say(rel, qNeg(h))],
        `$${inside}\\ge 0$에서 정의역은 $\\{x\\mid x${rel} ${qTex(h)}\\}$이다.`,
      );
    },
    (_, ok) => {
      const say = (r: string, v: number) =>
        `치역은 $\\{y\\mid y${r} ${v}\\}$이다.`;
      return pick(
        ok,
        say("\\ge", c),
        [say("\\le", c), say("\\ge", -c)],
        `$\\sqrt{${inside}}\\ge 0$이므로 치역은 $\\{y\\mid y\\ge ${c}\\}$이다.`,
      );
    },
    (r, ok) => {
      const from = [1, 2, 3, 4].filter((i) => visited.has(i) !== ok);
      if (from.length === 0) return null;
      const i = pickOne(r, from);
      return {
        t: `그래프는 제$${i}$사분면을 지나지 않는다.`,
        ok,
        why: `그래프는 점 $(${qTex(h)}, ${c})$에서 시작하여 ${a > 0 ? "오른쪽" : "왼쪽"} 위로 뻗고, 지나는 사분면은 ${quadList}이다.`,
      };
    },
    (_, ok) => {
      const say = (t: string) =>
        `그래프는 함수 $${t}$의 그래프와 $y$축에 대하여 대칭이다.`;
      return pick(
        ok,
        say(rootTex(1, -a, b, c)),
        [say(rootTex(1, a, -b, c)), say(rootTex(-1, a, b, -c))],
        `$x$ 대신 $-x$를 대입하면 $y$축에 대하여 대칭인 그래프의 식은 $${rootTex(1, -a, b, c)}$이다.`,
      );
    },
    (_, ok) => {
      const say = (t: string) =>
        `그래프는 함수 $${t}$의 그래프와 $x$축에 대하여 대칭이다.`;
      return pick(
        ok,
        say(rootTex(-1, a, b, -c)),
        [say(rootTex(-1, a, b, c)), say(rootTex(1, -a, b, c))],
        `$y$ 대신 $-y$를 대입하면 $x$축에 대하여 대칭인 그래프의 식은 $${rootTex(-1, a, b, -c)}$이다.`,
      );
    },
    (_, ok) =>
      pick(
        ok,
        `역함수의 그래프는 점 $(${y0}, ${x0})$${eul(String(x0))} 지난다.`,
        [`역함수의 그래프는 점 $(${x0}, ${y0})$${eul(String(y0))} 지난다.`],
        `$x=${x0}$일 때 $y=${y0}$이므로 역함수의 그래프는 점 $(${y0}, ${x0})$${eul(String(x0))} 지난다.`,
      ),
    (_, ok) => {
      const meets = c < 0;
      const say = (m: boolean) =>
        m ? "그래프는 $x$축과 만난다." : "그래프는 $x$축과 만나지 않는다.";
      return {
        t: say(meets === ok),
        ok,
        why: meets
          ? `$\\sqrt{${inside}}=${-c}$${ga(String(-c))} 되는 $x$의 값이 있으므로 $x$축과 만난다.`
          : `$y\\ge ${c}$이므로 $x$축과 만나지 않는다.`,
      };
    },
  ];
  const want = rng() < 0.35;
  return {
    ...oneOf(
      rng,
      `함수 $${f}$에 대한 설명으로 ${want ? "옳은" : "옳지 않은"} 것은?`,
      makers,
      want,
      { a, b, c },
    ),
    difficulty: "응용",
  };
}

// ───────────────────────────── 016 산술평균과 기하평균 ─────────────────────────────

function amGmProduct(rng: Rng): GapBody {
  return attempt(() => {
    const useSurd = rng() < 0.35;
    const [x, y] = pickOne(rng, [
      ["x", "y"],
      ["a", "b"],
    ] as const);
    const plain = rng() < 0.45;
    const a = plain ? 1 : randInt(rng, 1, 4);
    const b = plain ? 1 : randInt(rng, 1, 4);
    if (!plain && (a === b || gcd(a, b) > 1)) return null;
    const p = randInt(rng, 1, 9);
    const r = randInt(rng, 1, 9);
    if (gcd(p, r) > 1) return null;
    const root = surd(0, 2, a * b * p * r);
    if ((root.b !== 0) !== useSurd) return null;
    const k = a * p + b * r;
    const min = surd(k, 2, a * b * p * r);
    if (p === 1 && r === 1 && plain) return null;
    const expr = `(${linTex([
      [a, x],
      [b, y],
    ])})\\left(\\dfrac{${p}}{${x}}+\\dfrac{${r}}{${y}}\\right)`;
    const u = `\\dfrac{${coefPrefix(a * r)}${x}}{${y}}`;
    const v = `\\dfrac{${coefPrefix(b * p)}${y}}{${x}}`;
    const body = surdTex(min);
    // 두 식에 따로 산술·기하평균을 쓴 값, 상수항을 빠뜨린 값, 2를 빠뜨린 값 …
    const wrong = [
      surd(0, 4, a * b * p * r),
      root,
      surd(k, 1, a * b * p * r),
      surd(k, 4, a * b * p * r),
      surd(k, -2, a * b * p * r),
      surd(k, 0, 1),
    ].map(surdTex);
    const distractors = useSurd ? pickDistractors(rng, body, wrong) : undefined;
    if (distractors === null) return null;
    return {
      content: `$${x}>0$, $${y}>0$일 때, $${expr}$의 최솟값을 구하시오.`,
      answer: $(body),
      ...(distractors ? { distractors } : {}),
      solution: [
        `전개하면 $${expr}=${k}+${u}+${v}$`,
        `$${x}>0$, $${y}>0$에서 $${u}>0$, $${v}>0$이므로 산술평균과 기하평균의 관계에 의하여`,
        `$${u}+${v}\\ge 2\\sqrt{${u}\\times ${v}}=2\\sqrt{${a * b * p * r}}${surdTex(root) === `2\\sqrt{${a * b * p * r}}` ? "" : `=${surdTex(root)}`}$`,
        `등호는 $${u}=${v}$, 즉 $${coefPrefix(a * r)}${x}^{2}=${coefPrefix(b * p)}${y}^{2}$일 때 성립한다.`,
        useSurd
          ? `따라서 최솟값은 $${body}$이다.`
          : `따라서 최솟값은 $${k}+${surdTex(root)}=${body}$이다.`,
      ].join("\n"),
      difficulty: plain && !useSurd ? "응용" : "심화하",
      facts: { a, b, p, r },
    };
  });
}

// ───────────────────────────── 021 삼각형의 모양 ─────────────────────────────

type Pt = readonly [number, number];
const sq = (A: Pt, B: Pt) => (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2;

function triangleShape(rng: Rng): GapBody {
  return attempt(() => {
    const kind = pickOne(rng, ["right", "isosceles", "both"] as const);
    const V: Pt = [randInt(rng, -4, 4), randInt(rng, -4, 4)];
    const u: Pt = [nz(rng, -6, 6), nz(rng, -6, 6)];
    const len = sq(u, [0, 0]);
    let w: Pt;
    if (kind === "isosceles") {
      const ring: Pt[] = [];
      for (let i = -8; i <= 8; i += 1)
        for (let j = -8; j <= 8; j += 1)
          if (
            i * i + j * j === len &&
            u[0] * j - u[1] * i !== 0 &&
            u[0] * i + u[1] * j !== 0
          )
            ring.push([i, j]);
      if (ring.length === 0) return null;
      w = pickOne(rng, ring);
    } else {
      const g = gcd(u[0], u[1]);
      const m = nz(rng, -4, 4);
      w = [(-u[1] / g) * m, (u[0] / g) * m];
      if ((Math.abs(m) === g) !== (kind === "both")) return null;
    }
    const verts: Pt[] = [
      V,
      [V[0] + u[0], V[1] + u[1]],
      [V[0] + w[0], V[1] + w[1]],
    ];
    if (verts.some((p) => p.some((v) => v === 0 || Math.abs(v) > 8)))
      return null;
    // 축과 평행한 변이 있으면 좌표만 보고 모양이 보인다
    if ([0, 1].some((c) => new Set(verts.map((p) => p[c])).size < 3))
      return null;
    const order = distinctInts(rng, 0, 2, 3);
    const P = order.map((i) => verts[i]!);
    const apex = order.indexOf(0); // 특별한 꼭짓점의 이름
    const L = ["A", "B", "C"] as const;
    const side = (i: number, j: number) =>
      `\\overline{${[L[i]!, L[j]!].sort().join("")}}`;
    const near = (v: number) => [0, 1, 2].filter((i) => i !== v);
    const isoText = (v: number, suffix: string) => {
      const [i, j] = near(v);
      return `$${side(v, i!)}=${side(v, j!)}$인 ${suffix}`;
    };
    const suffix = kind === "both" ? "직각이등변삼각형" : "직각삼각형";
    const right = [0, 1, 2].map((v) => ({
      t: `$\\angle ${L[v]}=90^{\\circ}$인 ${suffix}`,
      ok: kind !== "isosceles" && v === apex,
    }));
    const iso = [0, 1, 2].map((v) => ({
      t: isoText(v, kind === "both" ? "둔각삼각형" : "이등변삼각형"),
      ok: kind === "isosceles" && v === apex,
    }));
    const pool = [{ t: "정삼각형", ok: false }, ...right, ...iso];
    const correct = pool.findIndex((x) => x.ok);
    const rest = shuffled(
      rng,
      pool.map((_, i) => i).filter((i) => i !== correct),
    ).slice(0, 4);
    const five = [correct, ...rest].sort((i, j) => i - j).map((i) => pool[i]!);
    const at = five.findIndex((x) => x.ok);
    const marks = ["①", "②", "③", "④", "⑤"];
    const [d01, d12, d20] = [
      sq(P[0]!, P[1]!),
      sq(P[1]!, P[2]!),
      sq(P[2]!, P[0]!),
    ];
    const d = (i: number, j: number) => sq(P[i]!, P[j]!);
    const work = (i: number, j: number) =>
      `$${side(i, j)}^{2}=${[0, 1]
        .map((c) => {
          const [s, e] =
            i < j ? [P[i]![c]!, P[j]![c]!] : [P[j]![c]!, P[i]![c]!];
          return `(${e}-${paren(s)})^{2}`;
        })
        .join("+")}=${d(i, j)}$`;
    const [i, j] = near(apex) as [number, number];
    const isoEq = `${side(apex, i)}=${side(apex, j)}`;
    const pyth = `${side(apex, i)}^{2}+${side(apex, j)}^{2}=${side(i, j)}^{2}`;
    const last =
      kind === "right"
        ? `$${pyth}$이므로 $\\angle ${L[apex]}=90^{\\circ}$인 직각삼각형이다.`
        : kind === "isosceles"
          ? `$${isoEq}$이고 가장 긴 변의 제곱이 나머지 두 변의 제곱의 합과 다르므로 $${isoEq}$인 이등변삼각형이다.`
          : `$${isoEq}$이고 $${pyth}$이므로 $\\angle ${L[apex]}=90^{\\circ}$인 직각이등변삼각형이다.`;
    const pt = (v: number) => `${L[v]}(${P[v]![0]}, ${P[v]![1]})`;
    return {
      content: [
        `세 점 $${pt(0)}$, $${pt(1)}$, $${pt(2)}$${eul(String(P[2]![1]))} 꼭짓점으로 하는 삼각형 $ABC$는 어떤 삼각형인가?`,
        ...five.map((x, n) => `${marks[n]} ${x.t}`),
      ].join("\n"),
      answer: marks[at]!,
      solution: [work(0, 1), work(1, 2), work(0, 2), last].join("\n"),
      difficulty: "응용",
      facts: { at: at + 1, d01, d12, d20 },
    };
  });
}

// ───────────────────────────── 022 항등식의 계수의 합 ─────────────────────────────

function coefficientSums(rng: Rng): GapBody {
  return attempt(() => {
    const quad = rng() < 0.7;
    const n = quad ? randInt(rng, 3, 5) : randInt(rng, 5, 7);
    const base = quad
      ? [nz(rng, -3, 3), nz(rng, -3, 3), randInt(rng, 1, 3)]
      : [nz(rng, -3, 3), randInt(rng, 1, 3)];
    const s1 = evalAt(base, 1);
    const s2 = evalAt(base, -1);
    const max = n >= 6 ? 2 : 3;
    if (Math.abs(s1) > max || Math.abs(s2) > max) return null;
    if (s1 === 0 && s2 === 0) return null;
    // 두 대입값의 절댓값이 같으면 한쪽 합이 0 이 된다
    if (Math.abs(s1) === Math.abs(s2)) return null;
    if (Math.abs(base[0]!) === 1 && !quad && base[1] === 1) return null;
    const deg = (base.length - 1) * n;
    const [v1, v2] = [s1 ** n, s2 ** n];
    const a0 = base[0]! ** n;
    const odd = (v1 - v2) / 2;
    const even = (v1 + v2) / 2;
    const kind = pickOne(rng, ["odd", "even", "even0", "odd0"] as const);
    const idx = Array.from({ length: deg + 1 }, (_, i) => i).filter((i) =>
      kind === "odd"
        ? i % 2 === 1
        : kind === "odd0"
          ? i % 2 === 1 || i === 0
          : i % 2 === 0 && (kind === "even" || i > 0),
    );
    const value =
      kind === "odd"
        ? odd
        : kind === "odd0"
          ? odd + a0
          : kind === "even"
            ? even
            : even - a0;
    if (Math.abs(value) > 700) return null;
    const list = idx.map((i) => `a_{${i}}`).join("+");
    const lhs = `(${polyTex(base)})^{${n}}`;
    const both = kind.startsWith("odd") ? "빼면" : "더하면";
    const oddList = Array.from({ length: deg + 1 }, (_, i) => i)
      .filter((i) => i % 2 === (kind.startsWith("odd") ? 1 : 0))
      .map((i) => `a_{${i}}`)
      .join("+");
    const half = kind.startsWith("odd") ? odd : even;
    const alt = `a_{0}-a_{1}+a_{2}-\\cdots${deg % 2 === 0 ? "+" : "-"}a_{${deg}}`;
    return {
      content: `등식 $${lhs}=a_{0}+a_{1}x+a_{2}x^{2}+\\cdots+a_{${deg}}x^{${deg}}$이 $x$에 대한 항등식일 때, $${list}$의 값을 구하시오. (단, $a_{0}$, $a_{1}$, $a_{2}$, $\\cdots$, $a_{${deg}}$${ga(`a_{${deg}}`) === "가" ? "는" : "은"} 상수이다.)`,
      answer: numAnswer(value),
      solution: [
        `$x=1$을 대입하면 $a_{0}+a_{1}+a_{2}+\\cdots+a_{${deg}}=${paren(s1)}^{${n}}=${v1}$ $\\cdots$ ㉠`,
        `$x=-1$을 대입하면 $${alt}=${paren(s2)}^{${n}}=${v2}$ $\\cdots$ ㉡`,
        `㉠, ㉡을 변끼리 ${both} $2(${oddList})=${kind.startsWith("odd") ? v1 - v2 : v1 + v2}$이므로 $${oddList}=${half}$`,
        ...(kind.endsWith("0")
          ? [
              `$x=0$을 대입하면 $a_{0}=${paren(base[0]!)}^{${n}}=${a0}$`,
              `따라서 $${list}=${half}${kind === "odd0" ? "+" : "-"}${paren(a0)}=${value}$`,
            ]
          : []),
      ].join("\n"),
      difficulty: kind.endsWith("0") ? "심화중" : "심화하",
      facts: { n, s1, s2, a0 },
    };
  });
}

// ───────────────────────────── 024 영역 색칠 ─────────────────────────────

type Rect = readonly [x: number, y: number, w: number, h: number];
/** 다섯 영역 — 네 영역이 한 점에서 만나는 배열은 «이웃»이 모호해 넣지 않는다. */
const TILINGS: readonly (readonly Rect[])[] = [
  // 가운데 하나를 넷이 바람개비처럼 두른다
  [
    [2, 2, 2, 2],
    [0, 0, 4, 2],
    [4, 0, 2, 4],
    [2, 4, 4, 2],
    [0, 2, 2, 4],
  ],
  [
    [0, 0, 3, 2],
    [3, 0, 3, 2],
    [0, 2, 2, 2],
    [2, 2, 2, 2],
    [4, 2, 2, 2],
  ],
  [
    [0, 0, 2, 6],
    [2, 0, 4, 2],
    [2, 2, 4, 2],
    [2, 4, 4, 2],
    [0, 6, 6, 2],
  ],
  [
    [0, 0, 6, 2],
    [0, 2, 3, 2],
    [3, 2, 3, 2],
    [0, 4, 2, 2],
    [2, 4, 4, 2],
  ],
  [
    [0, 0, 6, 2],
    [0, 2, 3, 2],
    [3, 2, 3, 2],
    [0, 4, 6, 2],
    [0, 6, 6, 2],
  ],
  [
    [0, 0, 2, 6],
    [2, 0, 2, 6],
    [4, 0, 2, 6],
    [6, 0, 3, 3],
    [6, 3, 3, 3],
  ],
];
const REGION = ["A", "B", "C", "D", "E"] as const;

/** 변의 일부를 함께 가지면 이웃이다. */
function touching(a: Rect, b: Rect): boolean {
  const ox = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
  const oy = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
  return (ox === 0 && oy > 0) || (oy === 0 && ox > 0);
}

function tilingSpec(rects: readonly Rect[]): Record<string, unknown> {
  const U = 34;
  const points: Record<string, unknown> = {};
  const segments: Record<string, unknown> = {};
  const labels: Record<string, unknown> = {};
  const node = (x: number, y: number) => {
    const name = `n${x}_${y}`;
    points[name] = [x * U, y * U];
    return name;
  };
  // 겹치는 변은 한 번만 — 단위 조각을 모아 곧은 토막으로 잇는다
  const unit = new Set<string>();
  for (const [x, y, w, h] of rects) {
    for (let i = 0; i < w; i += 1) {
      unit.add(`h,${y},${x + i}`);
      unit.add(`h,${y + h},${x + i}`);
    }
    for (let i = 0; i < h; i += 1) {
      unit.add(`v,${x},${y + i}`);
      unit.add(`v,${x + w},${y + i}`);
    }
  }
  for (const key of unit) {
    const [dir, line, start] = key.split(",") as [string, string, string];
    const [l, s] = [Number(line), Number(start)];
    if (unit.has(`${dir},${l},${s - 1}`)) continue;
    let e = s + 1;
    while (unit.has(`${dir},${l},${e}`)) e += 1;
    segments[`${dir}${l}_${s}`] = {
      points: dir === "h" ? [node(s, l), node(e, l)] : [node(l, s), node(l, e)],
    };
  }
  rects.forEach(([x, y, w, h], i) => {
    const name = REGION[i]!;
    points[name] = [(x + w / 2) * U, (y + h / 2) * U];
    labels[name] = { text: name, position: "N", dx: 0, dy: 0 };
  });
  return { version: 2, points, segments, labels };
}

/** 가운데 원과 그것을 두른 고리의 네 조각. `at` 은 이름의 차례(0 이 가운데). */
function wheelSpec(
  at: readonly number[],
  turn: number,
): Record<string, unknown> {
  const [r, R, c] = [38, 96, 100];
  const xy = (rad: number, deg: number): [number, number] => [
    c + rad * Math.cos((deg * Math.PI) / 180),
    c + rad * Math.sin((deg * Math.PI) / 180),
  ];
  const points: Record<string, unknown> = {};
  const segments: Record<string, unknown> = {};
  const labels: Record<string, unknown> = {};
  for (let i = 0; i < 4; i += 1) {
    points[`s${i}`] = xy(r, turn + 90 * i);
    points[`e${i}`] = xy(R, turn + 90 * i);
    segments[`k${i}`] = { points: [`s${i}`, `e${i}`] };
  }
  at.forEach((slot, i) => {
    const name = REGION[i]!;
    points[name] = slot === 0 ? [c, c] : xy((r + R) / 2, turn + 90 * slot - 45);
    labels[name] = { text: name, position: "N", dx: 0, dy: 0 };
  });
  // 원의 중심은 가운데 영역의 이름이 앉은 점이다(같은 자리에 점 둘을 두면 라벨이 거절된다)
  const center = REGION[at.indexOf(0)]!;
  return {
    version: 2,
    points,
    circles: {
      inner: { center, radius: r },
      outer: { center, radius: R },
    },
    segments,
    labels,
  };
}

function colorRegions(rng: Rng): GapBody {
  const t = randInt(rng, 0, TILINGS.length);
  const near: boolean[][] = [];
  let figureSpec: Record<string, unknown>;
  if (t === TILINGS.length) {
    const at = distinctInts(rng, 0, 4, 5);
    for (const a of at)
      near.push(
        at.map((b) => a !== b && (a * b === 0 || Math.abs(a - b) % 2 === 1)),
      );
    figureSpec = wheelSpec(at, pickOne(rng, [0, 45]));
  } else {
    const src = TILINGS[t]!;
    const W = Math.max(...src.map((r) => r[0] + r[2]));
    const H = Math.max(...src.map((r) => r[1] + r[3]));
    const [fx, fy, tr] = [rng() < 0.5, rng() < 0.5, rng() < 0.5];
    const rects = shuffled(rng, src).map(([x, y, w, h]): Rect => {
      const X = fx ? W - x - w : x;
      const Y = fy ? H - y - h : y;
      return tr ? [Y, X, h, w] : [X, Y, w, h];
    });
    for (const a of rects) near.push(rects.map((b) => touching(a, b)));
    figureSpec = tilingSpec(rects);
  }
  const pairs: [number, number][] = [];
  for (let i = 0; i < 5; i += 1)
    for (let j = i + 1; j < 5; j += 1) if (!near[i]![j]!) pairs.push([i, j]);
  const doubles: string[] = [];
  pairs.forEach(([i, j], n) =>
    pairs.slice(n + 1).forEach(([k, l]) => {
      if (new Set([i, j, k, l]).size === 4)
        doubles.push(
          `($${REGION[i]}$, $${REGION[j]}$)·($${REGION[k]}$, $${REGION[l]}$)`,
        );
    }),
  );
  // 서로 이웃하지 않는 세 영역 — 지금 배열들에는 없다. 새 배열을 더할 때의 안전판이다.
  if (
    pairs.some(([i, j]) =>
      [0, 1, 2, 3, 4].some(
        (k) => k !== i && k !== j && !near[i]![k]! && !near[j]![k]!,
      ),
    )
  )
    throw new Error(
      "세 영역이 같은 색이 될 수 있는 배열은 해설이 다루지 않습니다",
    );
  const ways: Record<number, number> = {
    3: doubles.length,
    4: pairs.length,
    5: 1,
  };
  const mode = randInt(rng, 0, 2);
  const n =
    mode === 0 ? randInt(rng, 5, 7) : mode === 1 ? randInt(rng, 4, 6) : 5;
  const used = mode === 0 ? [4] : mode === 1 ? [3, 4] : [3, 4, 5];
  const parts = used.map((k) => ways[k]! * nPr(n, k));
  const total = parts.reduce((a, b) => a + b, 0);
  const pairText = pairs
    .map(([i, j]) => `$${REGION[i]}$와 $${REGION[j]}$`)
    .join(", ");
  const mult = (k: number) => (k === 1 ? "" : `${k}\\times `);
  const lineOf: Record<number, string> = {
    3: `$3$가지 색을 쓰려면 같은 색인 쌍이 둘이어야 하므로 ${doubles.join(", ")}의 $${ways[3]}$가지이고, 칠하는 방법의 수는 $${mult(ways[3]!)}${pTex(n, 3)}=${ways[3]! * nPr(n, 3)}$`,
    4: `$4$가지 색을 쓰려면 한 쌍만 같은 색이어야 하므로 칠하는 방법의 수는 $${mult(ways[4]!)}${pTex(n, 4)}=${ways[4]! * nPr(n, 4)}$`,
    5: `$5$가지 색을 모두 쓰는 방법의 수는 $5!=${fact(5)}$`,
  };
  const ask =
    mode === 0
      ? `$${n}$가지 색 중에서 $4$가지 색만 사용하여 칠하는 방법의 수를`
      : mode === 1
        ? "$3$가지 색 또는 $4$가지 색을 사용하여 칠하는 방법의 수를"
        : "칠하는 방법의 수를";
  return {
    content: `그림과 같이 나누어진 다섯 개의 영역 $A$, $B$, $C$, $D$, $E$를 서로 다른 $${n}$가지 색${mode === 2 ? "의 전부 또는 일부를" : "을"} 이용하여 칠하려고 한다. 같은 색을 여러 번 사용해도 좋으나 이웃한 영역은 서로 다른 색으로 칠할 때, ${ask} 구하시오.`,
    answer: numAnswer(total),
    solution: [
      `이웃하지 않아 같은 색을 칠할 수 있는 두 영역은 ${pairText}의 $${pairs.length}$쌍이고, 어느 세 영역도 같은 색을 칠할 수 없으므로 적어도 $3$가지 색이 필요하다.`,
      ...used.map((k) => lineOf[k]!),
      ...(mode === 0
        ? []
        : [`따라서 구하는 방법의 수는 $${sumTex(parts)}=${total}$`]),
    ].join("\n"),
    difficulty: mode === 0 ? "심화하" : "심화중",
    facts: { n, mode, total },
    figureSpec,
  };
}

// ───────────────────────────── 025 허근의 거듭제곱의 합 ─────────────────────────────

const W = "\\omega";
const wPow = (k: number): string =>
  k === 0 ? "1" : k === 1 ? W : `${W}^{${k}}`;
/** 허근의 뜻 한 줄 — `ω³=±1` 과 이차식. */
const omegaLine = (sg: 1 | -1): string =>
  `$x^{3}${plusConst(-sg)}=(x${plusConst(-sg)})(x^{2}${sg > 0 ? "+" : "-"}x+1)=0$이므로 $${W}^{3}=${sg}$, $${W}^{2}${sg > 0 ? "+" : "-"}${W}+1=0$`;
const omegaGiven = (rng: Rng, sg: 1 | -1): string =>
  `${pickOne(rng, [
    `삼차방정식 $x^{3}=${sg}$`,
    `삼차방정식 $x^{3}${plusConst(-sg)}=0$`,
    `이차방정식 $x^{2}${sg > 0 ? "+" : "-"}x+1=0$`,
  ])}의 한 허근을 $${W}$라 할 때,`;

function omegaSum(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 3);
  const m = randInt(rng, 8, 60);
  if (mode === 3) {
    const L = pickOne(rng, [30, 50, 60, 80, 100, 120, 150, 200]);
    const zero = rng() < 0.5;
    const count = zero ? Math.floor((L + 1) / 3) : Math.floor(L / 3);
    const eq = `1+${W}+${W}^{2}+\\cdots+${W}^{n}=${zero ? 0 : 1}`;
    return {
      content: `${omegaGiven(rng, 1)} $${eq}$${eul(eq)} 만족시키는 $${L}$ 이하의 자연수 $n$의 개수를 구하시오.`,
      answer: numAnswer(count),
      solution: [
        omegaLine(1),
        `$${W}^{3}=1$이므로 연속한 세 거듭제곱의 합은 항상 $0$이고, $k$가 자연수일 때 왼쪽의 합은`,
        `$n=3k$이면 $${W}^{3k}=1$, $n=3k-1$이면 $0$, $n=3k-2$이면 $1+${W}$이다.`,
        zero
          ? `합이 $0$이 되는 것은 $n=3k-1\\le ${L}$일 때이므로 $k\\le ${qTex(q(L + 1, 3))}$에서 $n$의 개수는 $${count}$이다.`
          : `합이 $1$이 되는 것은 $n=3k\\le ${L}$일 때이므로 $k\\le ${qTex(q(L, 3))}$에서 $n$의 개수는 $${count}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { mode, L, count },
    };
  }
  if (mode === 2) {
    // 1-ω+ω²-ω³+… , ω³=-1
    const from0 = rng() < 0.5;
    const N = 3 * m + (from0 ? 0 : 2);
    const lastSign = N % 2 === 0 ? "+" : "-";
    const head = from0 ? `1-${W}+${W}^{2}` : `-${W}+${W}^{2}-${W}^{3}`;
    const expr = `${head}-\\cdots${lastSign}${wPow(N)}`.replace(
      "^{3}-\\cdots",
      "^{3}+\\cdots",
    );
    const value = from0 ? 1 : -1;
    return {
      content: `${omegaGiven(rng, -1)} $${expr}$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        omegaLine(-1),
        `세 항씩 묶으면 $1-${W}+${W}^{2}=0$, $-${W}^{3}+${W}^{4}-${W}^{5}=-${W}^{3}(1-${W}+${W}^{2})=0$, $\\cdots$이다.`,
        from0
          ? `항이 모두 $${N + 1}$개이고 $${N + 1}=3\\times ${m}+1$이므로 앞에서부터 세 항씩 묶으면 마지막 항만 남는다.`
          : `앞에 $1$을 더하면 항이 $${N + 1}$개이고 $${N + 1}=3\\times ${m + 1}$이므로 세 항씩 모두 묶여 합이 $0$이다.`,
        from0
          ? `따라서 $${lastSign === "-" ? "-" : ""}${wPow(N)}=${lastSign === "-" ? "-" : ""}(${W}^{3})^{${m}}=${lastSign === "-" ? "-" : ""}(-1)^{${m}}=1$`
          : "따라서 구하는 값은 더한 $1$을 뺀 $-1$이다.",
      ].join("\n"),
      difficulty: "심화하",
      facts: { mode, N },
    };
  }
  if (mode === 1) {
    const from0 = rng() < 0.5;
    const s = from0 ? 0 : 2;
    const N = 3 * m + (from0 ? 1 : 2);
    const v = from0 ? 1 : -1;
    const [ask, value] = pickOne(rng, [
      ["a+b", 2 * v],
      ["2a+b", 3 * v],
      ["a+3b", 4 * v],
      ["a-3b", -2 * v],
    ] as const);
    const expr = `${[s, s + 1, s + 2].map(wPow).join("+")}+\\cdots+${wPow(N)}`;
    return {
      content: `${omegaGiven(rng, 1)} $${expr}=a${W}+b$이다. 실수 $a$, $b$에 대하여 $${ask}$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        omegaLine(1),
        `$1+${W}+${W}^{2}=0$, $${W}^{3}+${W}^{4}+${W}^{5}=${W}^{3}(1+${W}+${W}^{2})=0$, $\\cdots$이므로 연속한 세 항의 합은 $0$이다.`,
        from0
          ? `항이 모두 $${N + 1}$개이고 $${N + 1}=3\\times ${m}+2$이므로 마지막 두 항만 남아 $${wPow(N - 1)}+${wPow(N)}=1+${W}$`
          : `항이 모두 $${N - 1}$개이고 $${N - 1}=3\\times ${m}+1$이므로 마지막 한 항만 남아 $${wPow(N)}=${W}^{2}=-${W}-1$`,
        `$a$, $b$는 실수이고 $${W}$는 허수이므로 $a=${v}$, $b=${v}$`,
        `따라서 $${ask}=${value}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { mode, N },
    };
  }
  const from0 = rng() < 0.5;
  const N = 3 * m + (from0 ? 0 : 2);
  const s = from0 ? 0 : 1;
  const expr = `${[s, s + 1, s + 2].map(wPow).join("+")}+\\cdots+${wPow(N)}`;
  const count = from0 ? N + 1 : N;
  return {
    content: `${omegaGiven(rng, 1)} $${expr}$의 값을 구하시오.`,
    answer: numAnswer(from0 ? 1 : -1),
    solution: [
      omegaLine(1),
      `연속한 세 항의 합은 $${W}^{k}(1+${W}+${W}^{2})=0$이므로 세 항씩 묶으면 사라진다.`,
      from0
        ? `항이 모두 $${count}$개이고 $${count}=3\\times ${m}+1$이므로 마지막 한 항만 남는다.`
        : `항이 모두 $${count}$개이고 $${count}=3\\times ${m}+2$이므로 마지막 두 항만 남는다.`,
      from0
        ? `따라서 구하는 값은 $${wPow(N)}=(${W}^{3})^{${m}}=1$`
        : `따라서 구하는 값은 $${wPow(N - 1)}+${wPow(N)}=${W}+${W}^{2}=-1$`,
    ].join("\n"),
    difficulty: "응용",
    facts: { mode, N },
  };
}

// ───────────────────────────── 027 주사위와 홀짝 ─────────────────────────────

/** `odd` 는 홀수가 되는 홀짝의 짝(27가지씩)의 수, `lines` 는 그 까닭. */
const DICE_FORMS: readonly { tex: string; odd: number; lines: string[] }[] = [
  {
    tex: "ab+c",
    odd: 4,
    lines: [
      "$ab$가 홀수, $c$가 짝수인 경우: $a$, $b$가 모두 홀수이므로 $3\\times 3\\times 3=27$",
      "$ab$가 짝수, $c$가 홀수인 경우: $a$, $b$ 중 적어도 하나가 짝수이므로 $(6\\times 6-3\\times 3)\\times 3=81$",
    ],
  },
  {
    tex: "a+bc",
    odd: 4,
    lines: [
      "$a$가 짝수, $bc$가 홀수인 경우: $b$, $c$가 모두 홀수이므로 $3\\times 3\\times 3=27$",
      "$a$가 홀수, $bc$가 짝수인 경우: $b$, $c$ 중 적어도 하나가 짝수이므로 $3\\times (6\\times 6-3\\times 3)=81$",
    ],
  },
  {
    tex: "a(b+c)",
    odd: 2,
    lines: [
      "$a$와 $b+c$가 모두 홀수이어야 한다.",
      "$b+c$가 홀수이려면 $b$, $c$ 중 하나만 홀수이므로 $3\\times 3+3\\times 3=18$, $a$가 홀수인 경우는 $3$이므로 $3\\times 18=54$",
    ],
  },
  {
    tex: "ab+bc",
    odd: 2,
    lines: [
      "$ab+bc=b(a+c)$이므로 $b$와 $a+c$가 모두 홀수이어야 한다.",
      "$a+c$가 홀수이려면 $a$, $c$ 중 하나만 홀수이므로 $3\\times 3+3\\times 3=18$, $b$가 홀수인 경우는 $3$이므로 $3\\times 18=54$",
    ],
  },
  {
    tex: "abc+a",
    odd: 3,
    lines: [
      "$abc+a=a(bc+1)$이므로 $a$는 홀수, $bc$는 짝수이어야 한다.",
      "$bc$가 짝수인 경우는 $6\\times 6-3\\times 3=27$, $a$가 홀수인 경우는 $3$이므로 $3\\times 27=81$",
    ],
  },
  {
    tex: "ab+bc+ca",
    odd: 4,
    lines: [
      "$a$, $b$, $c$가 모두 홀수인 경우: 홀수 셋의 합이므로 홀수이고 $3\\times 3\\times 3=27$",
      "$a$, $b$, $c$ 중 둘만 홀수인 경우: 곱 하나만 홀수이므로 홀수이고 $3\\times (3\\times 3\\times 3)=81$",
      "홀수가 하나 이하이면 세 곱이 모두 짝수이므로 짝수이다.",
    ],
  },
  {
    tex: "(a+b)(b+c)",
    odd: 2,
    lines: [
      "$a+b$와 $b+c$가 모두 홀수이어야 하므로 $a$와 $b$, $b$와 $c$의 홀짝이 각각 달라야 한다.",
      "$b$가 홀수이고 $a$, $c$가 짝수인 경우와 $b$가 짝수이고 $a$, $c$가 홀수인 경우이므로 $27+27=54$",
    ],
  },
  {
    tex: "abc+a+b",
    odd: 5,
    lines: [
      "$abc$가 홀수인 경우: $a$, $b$, $c$가 모두 홀수이고 이때 $a+b$가 짝수이므로 식의 값은 항상 홀수이다. 그 경우의 수는 $3\\times 3\\times 3=27$",
      "$abc$가 짝수인 경우: $a+b$가 홀수이어야 하므로 $a$, $b$ 중 하나만 홀수이고 $c$는 어떤 수이어도 된다. 그 경우의 수는 $(3\\times 3+3\\times 3)\\times 6=108$",
    ],
  },
  {
    tex: "abc+a+b+c",
    odd: 3,
    lines: [
      "$a$, $b$, $c$가 모두 홀수이면 홀수 넷의 합이므로 짝수이다.",
      "적어도 하나가 짝수이면 $abc$가 짝수이므로 $a+b+c$가 홀수이어야 하고, 이는 셋 중 하나만 홀수인 경우이므로 $3\\times (3\\times 3\\times 3)=81$",
    ],
  },
  {
    tex: "a^{2}+b+c",
    odd: 4,
    lines: [
      "$a^{2}$과 $a$의 홀짝이 같으므로 $a$, $b$, $c$ 중 홀수가 하나 또는 셋이어야 한다.",
      "홀수가 하나인 경우는 $3\\times (3\\times 3\\times 3)=81$, 셋인 경우는 $3\\times 3\\times 3=27$",
    ],
  },
];

function diceParity(rng: Rng): GapBody {
  const f = pickOne(rng, DICE_FORMS);
  const odd = rng() < 0.65;
  const v = 27 * f.odd;
  const setting = pickOne(rng, [
    "서로 다른 주사위 $3$개를 동시에 던져서 나오는 눈의 수를 각각 $a$, $b$, $c$라 할 때,",
    "한 개의 주사위를 세 번 던져서 나오는 눈의 수를 차례로 $a$, $b$, $c$라 할 때,",
  ]);
  return {
    content: `${setting} $${f.tex}$의 값이 ${odd ? "홀수" : "짝수"}가 되는 경우의 수를 구하시오.`,
    answer: numAnswer(odd ? v : 216 - v),
    solution: [
      `주사위 하나에서 홀수인 눈과 짝수인 눈은 각각 $3$가지이다.${odd ? "" : " 먼저 식의 값이 홀수가 되는 경우를 센다."}`,
      ...f.lines,
      odd
        ? `따라서 구하는 경우의 수는 $${v}$이다.`
        : `홀수가 되는 경우의 수가 $${v}$이므로 짝수가 되는 경우의 수는 $6\\times 6\\times 6-${v}=${216 - v}$`,
    ].join("\n"),
    difficulty: f.odd === 5 || f.tex === "ab+bc+ca" ? "심화하" : "응용",
    facts: { odd: Number(odd), v },
  };
}

// ───────────────────────────── 029 허근이 분모에 든 식 ─────────────────────────────

function omegaFractions(rng: Rng): GapBody {
  const squared = rng() < 0.4; // 분자가 ω^{2n}
  const c = squared ? 1 : pickOne(rng, [1, 1, 2, 3, 4]);
  return attempt(() => {
    const count = squared ? randInt(rng, 2, 5) : randInt(rng, 2, 6);
    const start = randInt(rng, 7, 40);
    const ns = Array.from({ length: count }, (_, i) => start + i);
    const kinds = [0, 1, 2].map((r) => ns.filter((n) => n % 3 === r).length);
    // 분자가 상수면 ω, ω² 꼴 분수가 짝을 이루어야 실수가 된다
    if (!squared && kinds[1] !== kinds[2]) return null;
    if (kinds[1]! + kinds[2]! === 0) return null;
    const frac = (n: number) =>
      `\\dfrac{${squared ? wPow(2 * n) : c}}{1+${wPow(n)}}`;
    const value = squared
      ? qAdd(q(kinds[0]!, 2), q(-(kinds[1]! + kinds[2]!)))
      : qMul(q(c), qAdd(q(kinds[0]!, 2), q(kinds[1]!)));
    if (value.n === 0) return null;
    const expr =
      count > 4
        ? `${frac(ns[0]!)}+${frac(ns[1]!)}+\\cdots+${frac(ns[count - 1]!)}`
        : ns.map(frac).join("+");
    const lines = squared
      ? [
          `$n$이 $3$의 배수이면 $${W}^{n}=1$, $${W}^{2n}=1$이므로 $\\dfrac{${W}^{2n}}{1+${W}^{n}}=\\dfrac{1}{2}$`,
          `$n$이 $3$의 배수가 아니면 $1+${W}^{n}+${W}^{2n}=0$에서 $1+${W}^{n}=-${W}^{2n}$이므로 $\\dfrac{${W}^{2n}}{1+${W}^{n}}=-1$`,
        ]
      : [
          `$n$이 $3$의 배수이면 $${W}^{n}=1$이므로 $\\dfrac{${c}}{1+${W}^{n}}=${qTex(q(c, 2))}$`,
          `$n$을 $3$으로 나눈 나머지가 $1$이면 $\\dfrac{${c}}{1+${W}}=\\dfrac{${c}}{-${W}^{2}}=-${coefPrefix(c)}${W}$, 나머지가 $2$이면 $\\dfrac{${c}}{1+${W}^{2}}=\\dfrac{${c}}{-${W}}=-${coefPrefix(c)}${W}^{2}$이고, 이 둘의 합은 $-${coefPrefix(c)}(${W}+${W}^{2})=${c}$`,
        ];
    const tail = squared
      ? `지수 $n$은 $${ns[0]}$부터 $${ns[count - 1]}$까지이고 $3$의 배수가 $${kinds[0]}$개, 아닌 것이 $${count - kinds[0]!}$개이므로 구하는 값은 $${kinds[0] ? `${kinds[0]}\\times \\dfrac{1}{2}+` : ""}${count - kinds[0]!}\\times (-1)=${qTex(value)}$`
      : `지수 $n$은 $${ns[0]}$부터 $${ns[count - 1]}$까지이고 $3$의 배수가 $${kinds[0]}$개, 나머지가 $1$인 것과 $2$인 것이 $${kinds[1]}$개씩이므로 구하는 값은 $${kinds[0] ? `${kinds[0]}\\times ${qTex(q(c, 2))}+` : ""}${kinds[1]}\\times ${c}=${qTex(value)}$`;
    return {
      content: `${omegaGiven(rng, 1)} $${expr}$의 값을 구하시오.`,
      answer: $(qTex(value)),
      solution: [omegaLine(1), ...lines, tail].join("\n"),
      difficulty: count > 4 || squared ? "심화하" : "응용",
      facts: { start, count, c, squared: Number(squared) },
    };
  });
}

// ───────────────────────────── 030 배수의 집합 ─────────────────────────────

const lcm = (a: number, b: number) => (a * b) / gcd(a, b);

function multiplesSets(rng: Rng): GapBody {
  return attempt(() => {
    const N = pickOne(rng, [60, 80, 100, 120, 150, 180, 200, 240, 300]);
    const [a, b, c] = distinctInts(rng, 2, 10, 3) as [number, number, number];
    const ks = [a, b, c];
    if (b > c) return null;
    if (ks.some((x) => ks.some((y) => x !== y && y % x === 0))) return null;
    const cnt = (k: number) => Math.floor(N / k);
    const mode = randInt(rng, 0, 2);
    const S = (k: number) => `A_{${k}}`;
    const all = lcm(lcm(a, b), c);
    // 세 수의 공배수가 하나도 없으면 겹치는 원소를 빼는 걸음이 사라진다
    if (all > N) return null;
    if (mode < 2) {
      const [ab, ac] = [lcm(a, b), lcm(a, c)];
      if (ab === ac || cnt(ab) < 2 || cnt(ac) < 2) return null;
      if (ab % ac === 0 || ac % ab === 0) return null;
      const value = cnt(ab) + cnt(ac) - cnt(all);
      const expr = mode
        ? `(${S(b)}\\cup ${S(c)})\\cap ${S(a)}`
        : `${S(a)}\\cap (${S(b)}\\cup ${S(c)})`;
      return {
        content: `$${N}$ 이하의 자연수 중에서 자연수 $k$의 배수의 집합을 $A_{k}$라 할 때, $n(${expr})$의 값을 구하시오.`,
        answer: numAnswer(value),
        solution: [
          `분배법칙에 의하여 $${expr}=(${S(a)}\\cap ${S(b)})\\cup (${S(a)}\\cap ${S(c)})$`,
          `두 수의 공배수는 최소공배수의 배수이므로 $${S(a)}\\cap ${S(b)}=${S(ab)}$, $${S(a)}\\cap ${S(c)}=${S(ac)}$이고 $${S(ab)}\\cap ${S(ac)}=${S(all)}$`,
          `$n(${S(ab)})=${cnt(ab)}$, $n(${S(ac)})=${cnt(ac)}$, $n(${S(all)})=${cnt(all)}$`,
          `따라서 $n(${S(ab)}\\cup ${S(ac)})=${cnt(ab)}+${cnt(ac)}-${cnt(all)}=${value}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { N, a, b, c, mode },
      };
    }
    const bc = lcm(b, c);
    if (cnt(bc) < 2 || bc % a === 0) return null;
    const value = cnt(a) + cnt(bc) - cnt(all);
    const expr = `(${S(a)}\\cup ${S(b)})\\cap (${S(a)}\\cup ${S(c)})`;
    return {
      content: `$${N}$ 이하의 자연수 중에서 자연수 $k$의 배수의 집합을 $A_{k}$라 할 때, $n(${expr})$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        `분배법칙에 의하여 $${expr}=${S(a)}\\cup (${S(b)}\\cap ${S(c)})$`,
        `두 수의 공배수는 최소공배수의 배수이므로 $${S(b)}\\cap ${S(c)}=${S(bc)}$이고 $${S(a)}\\cap ${S(bc)}=${S(all)}$`,
        `$n(${S(a)})=${cnt(a)}$, $n(${S(bc)})=${cnt(bc)}$, $n(${S(all)})=${cnt(all)}$`,
        `따라서 $n(${S(a)}\\cup ${S(bc)})=${cnt(a)}+${cnt(bc)}-${cnt(all)}=${value}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { N, a, b, c, mode },
    };
  });
}

// ───────────────────────────── 032 격자점 삼각형 ─────────────────────────────

/** 줄마다 [왼쪽 끝, 점의 수]. 삼각 배열은 왼쪽 끝이 반 칸씩 어긋난다. */
type Rows = readonly (readonly [number, number])[];
const grid = (r: number, c: number): Rows =>
  Array.from({ length: r }, () => [0, c] as const);
const ARRAYS: readonly { rows: Rows; tri?: true }[] = [
  ...[
    [2, 4],
    [2, 5],
    [2, 6],
    [3, 3],
    [3, 4],
    [3, 5],
    [4, 4],
  ].map(([r, c]) => ({ rows: grid(r!, c!) })),
  // 모서리나 끝이 빠진 배열
  {
    rows: [
      [0, 3],
      [0, 4],
      [0, 4],
    ],
  },
  {
    rows: [
      [1, 2],
      [0, 4],
      [0, 4],
    ],
  },
  {
    rows: [
      [1, 2],
      [0, 4],
      [1, 2],
    ],
  },
  {
    rows: [
      [1, 3],
      [0, 5],
      [1, 3],
    ],
  },
  {
    rows: [
      [0, 2],
      [0, 4],
      [0, 4],
    ],
  },
  {
    rows: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
    ],
  },
  {
    rows: [
      [1, 2],
      [0, 4],
      [0, 4],
      [1, 2],
    ],
  },
  {
    rows: [
      [0, 2],
      [0, 3],
      [0, 4],
    ],
  },
  // 정삼각형 모양으로 어긋난 배열
  {
    rows: [
      [1.5, 1],
      [1, 2],
      [0.5, 3],
      [0, 4],
    ],
    tri: true,
  },
  {
    rows: [
      [1, 2],
      [0.5, 3],
      [0, 4],
    ],
    tri: true,
  },
  {
    rows: [
      [1, 3],
      [0.5, 4],
      [0, 5],
    ],
    tri: true,
  },
  {
    rows: [
      [0.5, 3],
      [0, 4],
      [0.5, 3],
    ],
    tri: true,
  },
  {
    rows: [
      [0.5, 2],
      [0, 3],
      [0.5, 2],
    ],
    tri: true,
  },
  {
    rows: [
      [0.5, 3],
      [0, 4],
    ],
    tri: true,
  },
];

function latticeTriangles(rng: Rng): GapBody {
  const { rows, tri } = pickOne(rng, ARRAYS);
  const flip = rng() < 0.5;
  // 두 줄로 긴 배열을 세우면 지면에서 너무 길다
  const turn = !tri && !(rows.length === 2 && rows[0]![1] > 4) && rng() < 0.5;
  // 셈은 정수 좌표(가로 반 칸 = 1)로, 그림은 실제 간격으로
  const pts = rows.flatMap(([x0, n], y) =>
    Array.from({ length: n }, (_, i): Pt => {
      const x = 2 * (x0 + i);
      const yy = 2 * (flip ? rows.length - 1 - y : y);
      return turn ? [yy, x] : [x, yy];
    }),
  );
  const lines = new Map<string, number[]>();
  pts.forEach((p, i) =>
    pts.forEach((r, j) => {
      if (j <= i) return;
      const on = pts
        .map((s, k) =>
          (r[0] - p[0]) * (s[1] - p[1]) === (r[1] - p[1]) * (s[0] - p[0])
            ? k
            : -1,
        )
        .filter((k) => k >= 0);
      if (on.length >= 3) lines.set(on.join(","), on);
    }),
  );
  const dirs = [
    ["가로 방향", (a: Pt, b: Pt) => a[1] === b[1]],
    ["세로 방향", (a: Pt, b: Pt) => a[0] === b[0]],
    ["비스듬한 방향", (a: Pt, b: Pt) => a[0] !== b[0] && a[1] !== b[1]],
  ] as const;
  let bad = 0;
  const steps: string[] = [];
  for (const [name, is] of dirs) {
    const sizes = new Map<number, number>();
    for (const on of lines.values())
      if (is(pts[on[0]!]!, pts[on[1]!]!))
        sizes.set(on.length, (sizes.get(on.length) ?? 0) + 1);
    if (sizes.size === 0) continue;
    const sorted = [...sizes].sort((x, y) => y[0] - x[0]);
    const sub = sorted.reduce((s, [m, k]) => s + k * nCr(m, 3), 0);
    bad += sub;
    const expr = sorted
      .map(([m, k]) => `${k === 1 ? "" : `${k}\\times `}${cTex(m, 3)}`)
      .join("+");
    steps.push(
      `${name}: ${sorted.map(([m, k]) => `$${m}$개의 점을 지나는 직선이 $${k}$개`).join(", ")}이므로 $${expr}=${sub}$`,
    );
  }
  const n = pts.length;
  const all = nCr(n, 3);
  const [ux, uy] = tri ? [23, 40] : [21, 21];
  const points = Object.fromEntries(
    pts.map(([x, y], i) => [
      `p${i}`,
      { x: x * ux, y: tri ? (y / 2) * uy : y * uy, dot: true },
    ]),
  );
  return {
    content: `그림과 같이 ${tri ? "이웃한 점끼리의 간격이 모두 같도록" : "가로와 세로의 간격이 같도록"} 놓인 $${n}$개의 점 중에서 세 점을 꼭짓점으로 하는 삼각형의 개수를 구하시오.`,
    answer: numAnswer(all - bad),
    solution: [
      `$${n}$개의 점 중에서 세 점을 택하는 경우의 수는 $${cTex(n, 3)}=${all}$이고, 한 직선 위에 있는 세 점으로는 삼각형을 만들 수 없다.`,
      ...steps,
      `따라서 구하는 삼각형의 개수는 $${all}-${bad}=${all - bad}$`,
    ].join("\n"),
    difficulty: n >= 12 ? "심화중" : "심화하",
    facts: { n, bad },
    figureSpec: { version: 2, points, segments: {}, labels: {} },
  };
}

// ───────────────────────────── 033 그래프를 보고 상수 찾기 ─────────────────────────────

function rootGraph(rng: Rng): GapBody {
  return attempt(() => {
    const s = rng() < 0.6 ? 1 : -1;
    const a = nz(rng, -4, 4);
    const h = nz(rng, -5, 5);
    const k = nz(rng, -3, 3);
    const dy = randInt(rng, 1, 3);
    const dx = (dy * dy) / a;
    if (!Number.isInteger(dx) || Math.abs(dx) < 1 || Math.abs(dx) > 6)
      return null;
    const [x1, y1] = [h + dx, k + s * dy];
    if (Math.abs(x1) > 6 || Math.abs(y1) > 5) return null;
    if (x1 === 0 && y1 === 0) return null;
    const b = -a * h;
    const value = a + b + k;
    if (value === 0) return null;
    const form = `y=${s < 0 ? "-" : ""}\\sqrt{ax+b}+c`;
    // ── 그림
    const U = 30;
    const end = dy + 0.45;
    const xEnd = h + (end * end) / a;
    const yEnd = k + s * end;
    const L = Math.min(0, h, xEnd) - 1.2;
    const R = Math.max(0, h, xEnd) + 1.2;
    const B = Math.min(0, k, yEnd) - 1;
    const T = Math.max(0, k, yEnd) + 1;
    const at = (x: number, y: number): [number, number] => [
      (x - L) * U,
      (T - y) * U,
    ];
    const points: Record<string, unknown> = {
      xl: at(L, 0),
      xr: at(R, 0),
      yb: at(0, B),
      yt: at(0, T),
      O: at(0, 0),
    };
    const segments: Record<string, unknown> = {
      xAxis: { points: ["xl", "xr"], arrows: "end", stroke_width: 1.1 },
      yAxis: { points: ["yb", "yt"], arrows: "end", stroke_width: 1.1 },
    };
    const labels: Record<string, unknown> = {
      xr: { text: "$x$", position: "S" },
      yt: { text: "$y$", position: "W" },
    };
    const STEPS = 28;
    for (let i = 0; i <= STEPS; i += 1) {
      const t = (end * i) / STEPS;
      points[`g${i}`] = at(h + (t * t) / a, k + s * t);
      if (i > 0)
        segments[`c${i}`] = {
          points: [`g${i - 1}`, `g${i}`],
          stroke_width: 2.2,
        };
    }
    // 축과 만나는 점의 눈금은 곡선이 지나지 않는 위쪽으로 비켜 앉힌다
    const aside = s * a > 0 ? "NW" : "NE";
    const mark = (name: string, x: number, y: number) => {
      const [px, py] = at(x, y);
      points[name] = { x: px, y: py, dot: true };
      if (x !== 0) {
        points[`${name}x`] = at(x, 0);
        labels[`${name}x`] = {
          text: $(x),
          position: y === 0 ? aside : y > 0 ? "S" : "N",
        };
        if (y !== 0)
          segments[`${name}v`] = {
            points: [name, `${name}x`],
            dash: "4 3",
            stroke_width: 0.9,
          };
      }
      if (y !== 0) {
        points[`${name}y`] = at(0, y);
        labels[`${name}y`] = {
          text: $(y),
          position: x === 0 ? aside : x > 0 ? "W" : "E",
        };
        if (x !== 0)
          segments[`${name}h`] = {
            points: [name, `${name}y`],
            dash: "4 3",
            stroke_width: 0.9,
          };
      }
    };
    mark("S", h, k);
    mark("P", x1, y1);
    // 원점의 이름은 곡선과 -1 · 1 눈금을 피해 앉힌다 — 앉을 데가 없으면 다시 뽑는다
    const seat = (
      [
        ["SW", -1, -1],
        ["SE", 1, -1],
        ["NW", -1, 1],
        ["NE", 1, 1],
      ] as const
    ).find(([, sx, sy]) => {
      const clear = Array.from({ length: STEPS + 1 }, (_, i) => {
        const t = (end * i) / STEPS;
        return Math.hypot(h + (t * t) / a - 0.45 * sx, k + s * t - 0.45 * sy);
      }).every((d) => d > 0.6);
      const crowded = (["S", "P"] as const).some((n) => {
        const [x, y] = n === "S" ? [h, k] : [x1, y1];
        const onX = labels[`${n}x`] as { position: string } | undefined;
        const onY = labels[`${n}y`] as { position: string } | undefined;
        return (
          (onX && x === sx && onX.position.includes(sy < 0 ? "S" : "N")) ||
          (onY && y === sy && onY.position.includes(sx < 0 ? "W" : "E"))
        );
      });
      return clear && !crowded;
    });
    if (!seat) return null;
    labels.O = { text: "O", position: seat[0] };
    const lin = `a(x${plusConst(-h)})`;
    return {
      content: `함수 $${form}$의 그래프가 그림과 같을 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        `그래프가 시작하는 점이 $(${h}, ${k})$이므로 함수의 식을 $y=${s < 0 ? "-" : ""}\\sqrt{${lin}}${plusConst(k)}$${ira(String(k))} 할 수 있다.`,
        `그래프가 점 $(${x1}, ${y1})$${eul(String(y1))} 지나므로 $${y1}=${s < 0 ? "-" : ""}\\sqrt{${coefPrefix(dx)}a}${plusConst(k)}$에서 $\\sqrt{${coefPrefix(dx)}a}=${dy}$`,
        `양변을 제곱하면 $${coefPrefix(dx)}a=${dy * dy}$이므로 $a=${a}$`,
        `$${coefPrefix(a)}(x${plusConst(-h)})=${polyTex([b, a])}$이므로 $b=${b}$, $c=${k}$`,
        `따라서 $a+b+c=${a}${withSign(String(b))}${withSign(String(k))}=${value}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, k, s },
      figureSpec: { version: 2, points, segments, labels },
    };
  });
}

// ───────────────────────────── 034 삼각형을 이루지 않는 세 직선 ─────────────────────────────

function noTriangle(rng: Rng): GapBody {
  return attempt(() => {
    const [p, r] = [nz(rng, -4, 4), randInt(rng, -4, 4)];
    const line = () => {
      const A = randInt(rng, 1, 4);
      const B = nz(rng, -4, 4);
      return { A, B, C: -(A * p + B * r) };
    };
    const l1 = line();
    const l2 = line();
    if (l1.C === 0 || l2.C === 0) return null;
    if ([l1, l2].some((l) => gcd(gcd(l.A, l.B), l.C) > 1)) return null;
    if (l1.A * l2.B === l2.A * l1.B) return null;
    const c = nz(rng, -7, 7);
    const vals = [q(l1.A, l1.B), q(l2.A, l2.B), q(-(r + c), p)];
    if (vals.some((v) => v.n === 0)) return null;
    if (new Set(vals.map(qTex)).size < 3) return null;
    const product = rng() < 0.5;
    const value = vals.reduce(product ? qMul : qAdd);
    if (value.n === 0 || value.d > 12 || Math.abs(value.n) > 40) return null;
    const eq = (l: { A: number; B: number; C: number }) =>
      `${linTex(
        [
          [l.A, "x"],
          [l.B, "y"],
        ],
        l.C,
      )}=0`;
    const l3 = `ax+y${plusConst(c)}=0`;
    const par = (l: { A: number; B: number }, v: Q) =>
      `기울기가 같으므로 $-a=${qTex(q(-l.A, l.B))}$에서 $a=${qTex(v)}$`;
    const sub = `${p === 1 ? "a" : p === -1 ? "-a" : `${p}a`}${plusConst(r)}${plusConst(c)}=0`;
    return {
      content: `세 직선 $${eq(l1)}$, $${eq(l2)}$, $${l3}$이 삼각형을 이루지 않도록 하는 모든 상수 $a$의 값의 ${product ? "곱" : "합"}을 구하시오.`,
      answer: $(qTex(value)),
      solution: [
        "앞의 두 직선은 평행하지 않으므로, 세 직선이 삼각형을 이루지 않는 것은 셋째 직선이 어느 한 직선과 평행하거나 세 직선이 한 점에서 만날 때이다.",
        `직선 $${eq(l1)}$과 평행할 때: ${par(l1, vals[0]!)}`,
        `직선 $${eq(l2)}$과 평행할 때: ${par(l2, vals[1]!)}`,
        `한 점에서 만날 때: 앞의 두 직선의 교점 $(${p}, ${r})$${eul(String(r))} 지나므로 $${sub}$에서 $a=${qTex(vals[2]!)}$`,
        `따라서 구하는 ${product ? "곱" : "합"}은 $${qTex(value)}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, r, c, product: Number(product) },
    };
  });
}

// ───────────────────────────── 035 두 축을 거치는 최단 거리 ─────────────────────────────

function bentPath(rng: Rng): GapBody {
  return attempt(() => {
    // 먼저 y축, 다음 x축을 거치는 꼴로 짓고 좌우·축을 뒤집는다
    const [p, r, s, t] = [1, 2, 3, 4].map(() => randInt(rng, 1, 8)) as [
      number,
      number,
      number,
      number,
    ];
    // 대칭점을 이은 선분이 두 축을 문제의 차례대로 지나야 한다
    if (r * s <= t * p) return null;
    if (p === s || r === t || p === r || s === t) return null;
    const min = surd(0, 1, (p + s) ** 2 + (r + t) ** 2);
    if (min.b !== 0 && min.b === 1 && min.r > 130) return null;
    const swap = rng() < 0.4; // 먼저 x축
    const left = rng() < 0.4 ? -1 : 1;
    const put = (x: number, y: number): Pt =>
      swap ? [left * y, x] : [left * x, y];
    const A = put(p, r);
    const B = put(s, t);
    const [ax1, ax2] = swap ? ["x", "y"] : ["y", "x"];
    const A2: Pt = swap ? [A[0], -A[1]] : [-A[0], A[1]];
    const B2: Pt = swap ? [-B[0], B[1]] : [B[0], -B[1]];
    const [P, Q_] = pickOne(rng, [
      ["P", "Q"],
      ["C", "D"],
    ] as const);
    const seg = (u: string, v: string) => `\\overline{${u}${v}}`;
    const sum = `${seg("A", P)}+${seg(P, Q_)}+${seg(Q_, "B")}`;
    const sum2 = `${seg("A'", P)}+${seg(P, Q_)}+${seg(Q_, "B'")}`;
    const body = surdTex(min);
    const wrong = [
      surd(0, 1, (p - s) ** 2 + (r - t) ** 2),
      surd(0, 1, (p + s) ** 2 + (r - t) ** 2),
      surd(0, 1, (p - s) ** 2 + (r + t) ** 2),
      surd(p + s + r + t, 0, 1),
      surd(0, 1, (p + s) ** 2 + r * r + t * t),
    ].map(surdTex);
    const distractors =
      min.b === 0 ? undefined : pickDistractors(rng, body, wrong);
    if (distractors === null) return null;
    const pt = (name: string, v: Pt) => `${name}(${v[0]}, ${v[1]})`;
    const B2t = pt("B'", B2);
    const root = (p + s) ** 2 + (r + t) ** 2;
    return {
      content: `좌표평면 위의 두 점 $${pt("A", A)}$, $${pt("B", B)}$${gwa(String(B[1]))} $${ax1}$축 위의 점 $${P}$, $${ax2}$축 위의 점 $${Q_}$에 대하여 $${sum}$의 최솟값을 구하시오.`,
      answer: $(body),
      ...(distractors ? { distractors } : {}),
      solution: [
        `점 $A$를 $${ax1}$축에 대하여 대칭이동한 점을 $${pt("A'", A2)}$, 점 $B$를 $${ax2}$축에 대하여 대칭이동한 점을 $${B2t}$${ira(String(B2[1]))} 하자.`,
        `$${seg("A", P)}=${seg("A'", P)}$, $${seg(Q_, "B")}=${seg(Q_, "B'")}$이므로 $${sum}=${sum2}\\ge ${seg("A'", "B'")}$`,
        `등호는 두 점 $${P}$, $${Q_}$가 선분 $A'B'$ 위에 있을 때 성립한다.`,
        `따라서 최솟값은 $${seg("A'", "B'")}=\\sqrt{(${B2[0]}-${paren(A2[0])})^{2}+(${B2[1]}-${paren(A2[1])})^{2}}${body === `\\sqrt{${root}}` ? "" : `=\\sqrt{${root}}`}=${body}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, r, s, t },
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP_COMMON_A: HighTypeEntry[] = [
  gapEntry(
    C2,
    "유리함수(1)",
    "H1-006",
    "유리함수의 그래프의 평행이동",
    shiftRational,
  ),
  gapEntry(C1, "조합", "H1-011", "순열의 수와 조합의 수의 합", permPlusComb),
  gapEntry(
    C2,
    "여집합과 차집합",
    "H1-013",
    "여집합이 든 연산 결과로 집합 찾기",
    complementSets,
  ),
  gapEntry(
    C2,
    "무리함수(2)",
    "H1-014",
    "무리함수의 그래프의 성질 판별",
    rootProperties,
  ),
  gapEntry(
    C2,
    "산술기하평균, 코시-슈바르츠의 부등식",
    "H1-016",
    "두 문자 식의 곱을 전개해 최솟값 구하기",
    amGmProduct,
  ),
  gapEntry(
    C2,
    "두 점 사이의 거리(1)",
    "H1-021",
    "세 점으로 삼각형의 모양 판별",
    triangleShape,
  ),
  gapEntry(
    C1,
    "항등식",
    "H1-022",
    "항등식에서 홀수·짝수 차수 계수의 합",
    coefficientSums,
  ),
  gapEntry(
    C1,
    "경우의 수",
    "H1-024",
    "이웃한 영역을 다른 색으로 칠하는 경우의 수",
    colorRegions,
  ),
  gapEntry(
    C1,
    "허근의 성질 x³=1,x³=-1",
    "H1-025",
    "세제곱해서 1인 허근의 거듭제곱의 합",
    omegaSum,
  ),
  gapEntry(
    C1,
    "경우의 수",
    "H1-027",
    "주사위의 눈으로 만든 식의 홀짝",
    diceParity,
  ),
  gapEntry(
    C1,
    "허근의 성질 x³=1,x³=-1",
    "H1-029",
    "허근의 거듭제곱이 분모에 든 분수식의 합",
    omegaFractions,
  ),
  gapEntry(
    C2,
    "배수의 집합의 연산, 대칭차집합",
    "H1-030",
    "배수의 집합의 연산과 원소의 개수",
    multiplesSets,
  ),
  gapEntry(
    C1,
    "조합",
    "H1-032",
    "격자점으로 만드는 삼각형의 개수",
    latticeTriangles,
  ),
  gapEntry(
    C2,
    "무리함수(1)",
    "H1-033",
    "그래프를 보고 무리함수의 식의 상수 찾기",
    rootGraph,
  ),
  gapEntry(
    C2,
    "두 직선의 위치관계",
    "H1-034",
    "세 직선이 삼각형을 이루지 않을 조건",
    noTriangle,
  ),
  gapEntry(
    C2,
    "대칭이동",
    "H1-035",
    "두 축을 거치는 꺾인 길이의 최솟값",
    bentPath,
  ),
];
