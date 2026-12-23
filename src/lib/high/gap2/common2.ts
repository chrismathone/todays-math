/**
 * 고등 보강 2차 — 공통수학 둘째 묶음 19유형(이차방정식 · 명제 · 다항식 · 원 · 무리함수 · 복소수).
 *
 * 답은 공식으로 내고, 시험(`gap2Common2.test.ts`)은 발문 글자에서 수를 다시 읽어 근의 공식 ·
 * 격자 · 전수 열거로 검산한다. 그림이 필요한 유형은 없다.
 */
import type { Rng } from "../../elementary/types";
import { type Maker, type Statement, oneOf } from "../../middle/chooseShared";
import { type GapBody, gapEntry } from "../gap/shared";
import { fairBox } from "./common1";
import { eun, ga, gwa } from "../josa";
import {
  type Q,
  gcd,
  q,
  qAdd,
  qDiv,
  qMul,
  qNeg,
  qSub,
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
} from "../pick";
import { type Poly, linTex, mul, paren, polyTex } from "../poly";
import type { HighTypeEntry } from "../types";

const C1 = "공통수학1";
const C2 = "공통수학2";

/** 두 근을 부르는 말 — 발문 · 해설이 같이 쓴다. */
const AB = "$\\alpha$, $\\beta$";
const isSquare = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n));
/** 뺄셈 뒤에 음수가 오면 괄호를 친다. */
const minus = (n: number) => `-${paren(n)}`;

// ───────────────────────────── 003 두 근의 대칭식 ─────────────────────────────

function symmetricOfRoots(rng: Rng): GapBody {
  const recip = rng() < 0.5;
  return attempt(() => {
    const a = pickOne(rng, [1, 1, 2, 3]);
    const b = nz(rng, -9, 9);
    const c = nz(rng, -6, 6);
    if (gcd(gcd(a, b), c) !== 1 || isSquare(b * b - 4 * a * c)) return null;
    const s = q(-b, a);
    const p = q(c, a);
    const two = q(2);
    const value = recip ? qDiv(s, p) : qSub(qMul(s, s), qMul(two, p));
    if (value.n === 0) return null;
    const ask = recip
      ? "\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}"
      : "\\alpha^{2}+\\beta^{2}";
    const answer = qTex(value);
    const wrong = recip
      ? [qNeg(value), qDiv(p, s), qNeg(qDiv(p, s)), s, p, qNeg(s)]
      : [
          qAdd(qMul(s, s), qMul(two, p)),
          qSub(qMul(s, s), p),
          qMul(s, s),
          qAdd(qMul(s, s), p),
          qSub(s, qMul(two, p)),
        ];
    const distractors = pickDistractors(rng, answer, wrong.map(qTex));
    if (!distractors) return null;
    /** 곱하거나 나눌 때는 음수만, 제곱할 때(`all`)는 분수도 괄호로 묶는다. */
    const par = (v: Q, all = false) =>
      v.d === 1
        ? paren(v.n)
        : v.n < 0 || all
          ? `\\left(${qTex(v)}\\right)`
          : qTex(v);
    return {
      content: `이차방정식 $${polyTex([c, b, a])}=0$의 두 근을 ${AB}라 할 때, $${ask}$의 값을 구하시오.`,
      answer: $(answer),
      distractors,
      solution: [
        `근과 계수의 관계에서 $\\alpha+\\beta=${qTex(s)}$, $\\alpha\\beta=${qTex(p)}$`,
        ...(recip
          ? [
              `통분하면 $${ask}=\\dfrac{\\alpha+\\beta}{\\alpha\\beta}$이므로 합을 곱으로 나눈다.`,
              `따라서 $${ask}=${qTex(s)}\\div${par(p)}=${answer}$`,
            ]
          : [
              `$(\\alpha+\\beta)^{2}=\\alpha^{2}+2\\alpha\\beta+\\beta^{2}$이므로 $${ask}=(\\alpha+\\beta)^{2}-2\\alpha\\beta$`,
              `따라서 $${ask}=${par(s, true)}^{2}-2\\times${par(p)}=${answer}$`,
            ]),
      ].join("\n"),
      difficulty: a === 1 ? "기본" : "응용",
      facts: { a, b, c, recip: Number(recip) },
    };
  });
}

// ───────────────────────────── 037 허근을 가질 정수 조건 ─────────────────────────────

function imaginaryBound(rng: Rng): GapBody {
  return attempt(() => {
    const inside = rng() < 0.6; // 미지수가 일차항에도 든다
    const v = pickOne(rng, inside ? ["k", "m"] : ["a", "k"]);
    let eq: string;
    let quarter: string;
    let w: number; // D/4 = w·k - n
    let n: number;
    if (inside) {
      const m = randInt(rng, -3, 3);
      const u = nz(rng, -5, 7);
      const c = nz(rng, -9, 12);
      w = 2 * m - u;
      n = c - m * m;
      const half = polyTex([m, 1], v);
      const last = polyTex([c, u, 1], v);
      const sign = rng() < 0.5 ? "-" : "+";
      eq = `x^{2}${sign}2${m === 0 ? half : `(${half})`}x+${last}`;
      quarter = `${m === 0 ? `${v}^{2}` : `(${half})^{2}`}-(${last})`;
    } else {
      const h = nz(rng, -5, 5);
      const t = pickOne(rng, [-3, -2, 2, 3]);
      const c = nz(rng, -9, 9);
      w = -t;
      n = c - h * h;
      const last = polyTex([c, t], v);
      eq = `${linTex([
        [1, "x^{2}"],
        [2 * h, "x"],
      ])}${t > 0 ? "+" : ""}${last}`;
      quarter = `${paren(h)}^{2}-(${last})`;
    }
    if (w === 0 || Math.abs(w) > 6 || n === 0) return null;
    const edge = q(n, w);
    const max = w > 0;
    const value = max ? Math.ceil(n / w) - 1 : Math.floor(n / w) + 1;
    if (Math.abs(value) > 15) return null;
    const range = `${v}${max ? "<" : ">"}${qTex(edge)}`;
    const word = max ? "최댓값" : "최솟값";
    return {
      content: `$x$에 대한 이차방정식 $${eq}=0$이 서로 다른 두 허근을 갖도록 하는 정수 $${v}$의 ${word}을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        "서로 다른 두 허근을 가지려면 판별식 $D$가 $D<0$이어야 한다.",
        `$\\dfrac{D}{4}=${quarter}=${polyTex([-n, w], v)}<0$`,
        `부등식을 풀면 $${range}$`,
        `따라서 정수 $${v}$의 ${word}은 $${value}$이다.`,
      ].join("\n"),
      difficulty: inside ? "응용" : "기본",
      facts: { w, n, value },
    };
  });
}

// ───────────────────────────── 055 합과 곱을 근으로 ─────────────────────────────

function equationFromSumProduct(rng: Rng): GapBody {
  return attempt(() => {
    const a = pickOne(rng, [1, 2, 2, 3]);
    const b = nz(rng, -7, 7);
    const c = nz(rng, -6, 6);
    if (gcd(gcd(a, b), c) !== 1 || b * b === 4 * a * c) return null;
    const s = q(-b, a);
    const p = q(c, a);
    const t = qAdd(s, p);
    const u = qMul(s, p);
    if (t.n === 0 || s.n * p.d === p.n * s.d) return null;
    const lead = pickOne(rng, [1, 2, 3, 4, 9]);
    /** 합 `x`, 곱 `y` 인 이차방정식(최고차항의 계수 `lead`) — 계수가 정수가 아니면 `null`. */
    const eq = (x: Q, y: Q): string | null => {
      const B = qMul(q(-lead), x);
      const C = qMul(q(lead), y);
      return B.d === 1 && C.d === 1 ? `${polyTex([C.n, B.n, lead])}=0` : null;
    };
    const answer = eq(t, u);
    if (answer === null || (lead > 1 && a === 1 && lead > 3)) return null;
    const wrong = [
      eq(qNeg(t), u),
      eq(t, qNeg(u)),
      eq(qNeg(t), qNeg(u)),
      eq(qSub(p, s), qNeg(u)),
      eq(qSub(s, p), qNeg(u)),
      eq(u, t),
      eq(s, p),
    ].filter((x) => x !== null);
    const distractors = pickDistractors(rng, answer, wrong);
    if (!distractors) return null;
    const sumT = `${qTex(s)}+${p.n < 0 ? `\\left(${qTex(p)}\\right)` : qTex(p)}`;
    const mulT = `${qTex(s)}\\times${p.n < 0 ? `\\left(${qTex(p)}\\right)` : qTex(p)}`;
    const monic = `x^{2}${t.n > 0 ? "-" : "+"}${t.d === 1 && Math.abs(t.n) === 1 ? "" : qTex(q(Math.abs(t.n), t.d))}x${u.n > 0 ? "+" : ""}${qTex(u)}`;
    return {
      content: `이차방정식 $${polyTex([c, b, a])}=0$의 두 근을 ${AB}라 할 때, $\\alpha+\\beta$, $\\alpha\\beta$를 두 근으로 하고 $x^{2}$의 계수가 $${lead}$인 이차방정식을 구하시오.`,
      answer: $(answer),
      distractors,
      solution: [
        `근과 계수의 관계에서 $\\alpha+\\beta=${qTex(s)}$, $\\alpha\\beta=${qTex(p)}$`,
        `새 이차방정식의 두 근은 $${qTex(s)}$, $${qTex(p)}$이므로 두 근의 합은 $${sumT}=${qTex(t)}$`,
        `두 근의 곱은 $${mulT}=${qTex(u)}$`,
        lead === 1
          ? `$x^{2}$의 계수가 $1$이므로 구하는 이차방정식은 $${answer}$`
          : `$x^{2}$의 계수가 $${lead}$이므로 $${lead}\\left(${monic}\\right)=0$, 즉 $${answer}$`,
      ].join("\n"),
      difficulty: a === 1 && lead === 1 ? "기본" : "응용",
      facts: { a, b, c, lead },
    };
  });
}

// ───────────────────────────── 065 한 허근으로 계수 ─────────────────────────────

function coefFromComplexRoot(rng: Rng): GapBody {
  return attempt(() => {
    const lead = pickOne(rng, [1, 1, 2, 3]);
    const u = nz(rng, -4, 4);
    const radical = rng() < 0.3;
    const w = radical ? pickOne(rng, [2, 3, 5]) : randInt(rng, 1, 4) ** 2;
    const sign = rng() < 0.5 ? 1 : -1;
    const root = surdTex(surd(u, sign, -w));
    const other = surdTex(surd(u, -sign, -w));
    const p = u * u + w;
    const a = -2 * lead * u;
    const b = lead * p;
    const [ask, value] = pickOne(rng, [
      ["a+b", a + b],
      ["b-a", b - a],
      ["ab", a * b],
    ] as const);
    if (Math.abs(value) > 150) return null;
    const over = (t: string) => (lead === 1 ? t : `\\dfrac{${t}}{${lead}}`);
    return {
      content: `이차방정식 $${coefPrefix(lead)}x^{2}+ax+b=0$의 한 근이 $${root}$일 때, 실수 $a$, $b$에 대하여 $${ask}$의 값을 구하시오. (단, $i=\\sqrt{-1}$)`,
      answer: numAnswer(value),
      solution: [
        `계수가 모두 실수이므로 $${root}$${ga(root)} 근이면 켤레복소수 $${other}$도 근이다.`,
        `두 근의 합은 $${2 * u}$이므로 $-${over("a")}=${2 * u}$에서 $a=${a}$`,
        `두 근의 곱은 $${paren(u)}^{2}+${w}=${p}$이므로 ${lead === 1 ? "" : `$${over("b")}=${p}$에서 `}$b=${b}$`,
        `따라서 $${ask}=${value}$`,
      ].join("\n"),
      difficulty: lead === 1 && !radical ? "기본" : "응용",
      facts: { lead, u, w, a, b },
    };
  });
}

// ───────────────────────────── 073 문자의 값에 관계없이 중근 ─────────────────────────────

function alwaysDouble(rng: Rng): GapBody {
  return attempt(() => {
    const v = pickOne(rng, ["m", "k"]);
    const p = pickOne(rng, [1, 1, 2, 3]);
    const al = pickOne(rng, [1, 1, -1]);
    const tau = pickOne(rng, [1, 1, -1]);
    const a = nz(rng, -5, 5);
    const b = tau * a * a;
    const c = 2 * p * al * a;
    const outer = rng() < 0.5 ? "+" : "-";
    const half = linTex([
      [p, v],
      [al, "a"],
    ]);
    const last = linTex([
      [p * p, `${v}^{2}`],
      [c, v],
      [tau, "b"],
    ]);
    const [ask, value] = pickOne(rng, [
      ["a+b", a + b],
      ["b-a", b - a],
      ["ab", a * b],
    ] as const);
    const co = linTex([[2 * p * al, "a"]], -c);
    const rest = linTex([
      [1, "a^{2}"],
      [-tau, "b"],
    ]);
    return {
      content: `$x$에 대한 이차방정식 $x^{2}${outer}2(${half})x+${last}=0$이 실수 $${v}$의 값에 관계없이 항상 중근을 가질 때, 상수 $a$, $b$에 대하여 $${ask}$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        `중근을 가지려면 판별식 $D$가 $D=0$이어야 하므로 $\\dfrac{D}{4}=(${half})^{2}-(${last})=0$`,
        `$${v}$에 대하여 정리하면 $(${co})${v}+${rest}=0$`,
        `이 등식이 $${v}$의 값에 관계없이 성립하므로 $${co}=0$, $${rest}=0$`,
        `따라서 $a=${a}$, $b=${b}$이므로 $${ask}=${value}$`,
      ].join("\n"),
      difficulty: p === 1 ? "응용" : "심화하",
      facts: { p, a, b, c },
    };
  });
}

// ───────────────────────────── 090 실근 · 허근 고르기 ─────────────────────────────

/** 판별식의 부호가 `want` 인 이차방정식 하나 — 이항해서 적은 것도 섞는다. */
function quadraticOfSign(rng: Rng, want: 1 | 0 | -1) {
  return attempt(() => {
    let a = pickOne(rng, [1, 1, 2, 3]);
    let b = nz(rng, -8, 8);
    let c = rng() < 0.75 ? randInt(rng, 1, 9) : -randInt(rng, 1, 6);
    if (want === 0) {
      const m = pickOne(rng, [1, 2, 3]);
      const n = nz(rng, -5, 5);
      if (gcd(m, n) !== 1) return null;
      [a, b, c] = [m * m, 2 * m * n, n * n];
    }
    const D = b * b - 4 * a * c;
    if (Math.sign(D) !== want || gcd(gcd(a, b), c) !== 1) return null;
    if (Math.abs(D) > 45) return null; // 한눈에 갈리는 식은 뺀다
    const std = `${polyTex([c, b, a])}=0`;
    const form = randInt(rng, 0, 3);
    const eq =
      form === 0
        ? `${polyTex([c, 0, a])}=${polyTex([0, -b])}`
        : form === 1
          ? `${polyTex([0, 0, a])}=${polyTex([-c, -b])}`
          : std;
    const even = b % 2 === 0;
    const h = even ? b / 2 : b;
    const d = even
      ? `\\dfrac{D}{4}=${paren(h)}^{2}-${a}\\times${paren(c)}=${D / 4}`
      : `D=${paren(b)}^{2}-4\\times${a}\\times${paren(c)}=${D}`;
    const verdict =
      want > 0
        ? "서로 다른 두 실근을 갖는다."
        : want === 0
          ? "중근(실근)을 갖는다."
          : "서로 다른 두 허근을 갖는다.";
    const head = eq === std ? "" : `정리하면 $${std}$이고, `;
    const rel = want > 0 ? ">0" : want < 0 ? "<0" : "";
    return { t: $(eq), why: `${head}$${d}${rel}$이므로 ${verdict}` };
  });
}

function realOrImaginary(rng: Rng): GapBody {
  const wantReal = rng() < 0.5;
  const maker =
    (real: readonly (0 | 1)[]): Maker =>
    (r, ok) => ({
      ok,
      ...quadraticOfSign(r, ok === wantReal ? pickOne(r, real) : -1),
    });
  const stem = `${wantReal ? "실근" : "허근"}을 갖는 이차방정식인 것만을 <보기>에서 있는 대로 고른 것은?`;
  // 중근은 «실근»에 든다 — 이것을 가려내야 하는 판이 되도록 중근을 꼭 하나 넣는다.
  return attempt(() => {
    const body = fairBox(
      rng,
      stem,
      [maker([0, 1]), maker([0, 1]), maker([1]), maker([1])],
      4,
      { wantReal: Number(wantReal) },
    );
    if (!body.solution.includes("중근(실근)")) return null;
    return { ...body, difficulty: "응용" };
  });
}

// ───────────────────────────── 020 · 061 진리집합의 포함 관계 ─────────────────────────────

/** 집합 `P`·`Q`·`R` 하나 또는 그 여집합. */
type Lit = { v: number; neg: boolean };
type Imp = readonly [Lit, Lit];

const not = (l: Lit): Lit => ({ v: l.v, neg: !l.neg });
const setOf = (l: Lit) => `${"PQR"[l.v]}${l.neg ? "^{C}" : ""}`;
const condOf = (l: Lit) => `${l.neg ? "\\sim " : ""}${"pqr"[l.v]}`;
const incl = ([a, b]: Imp) => `${setOf(a)}\\subset ${setOf(b)}`;
const arrow = ([a, b]: Imp) => `${condOf(a)}\\to ${condOf(b)}`;
const contra = ([a, b]: Imp): Imp => [not(b), not(a)];
const sameImp = (x: Imp, y: Imp) => incl(x) === incl(y);
/** 벤 다이어그램의 칸 `atom`(비트마다 한 집합)이 `l` 에 드는가. */
const inside = (l: Lit, atom: number) =>
  ((atom >> l.v) & 1) === (l.neg ? 0 : 1);

/** `전제 → 비어 있지 않을 수 있는 칸` 에서 포함 관계가 늘 성립하는가. */
function always(premises: readonly Imp[], [a, b]: Imp): boolean {
  for (let atom = 0; atom < 8; atom += 1) {
    if (premises.some(([x, y]) => inside(x, atom) && !inside(y, atom)))
      continue;
    if (inside(a, atom) && !inside(b, atom)) return false;
  }
  return true;
}

/**
 * 보기 하나의 뜻 — 그 식이 비어 있기를 바라는 칸들(`empty`)이다.
 * 전제에서 이미 빈 칸을 뺀 것이 같으면 두 보기는 (전제 아래에서) 같은 말이다.
 * 전제에서 늘 참인 것끼리는 남는 칸이 없으므로 전제를 빼지 않은 채로 견준다.
 */
function meaningOf(
  premises: readonly Imp[],
  empty: (atom: number) => boolean,
): string {
  const all = [0, 1, 2, 3, 4, 5, 6, 7].filter(empty);
  const left = all.filter((atom) =>
    premises.every(([x, y]) => !inside(x, atom) || inside(y, atom)),
  );
  return left.length === 0 ? `참 ${all.join()}` : `거짓 ${left.join()}`;
}

/**
 * 보기의 글 → 뜻. 같은 뜻의 보기가 둘이면(대우 · 다른 적기) 그 판을 버린다.
 * `need` 를 주면 그 뜻의 보기가 꼭 하나 있어야 한다.
 */
type Meanings = Map<string, string>;
function allDifferent<T extends { content: string }>(
  make: (seen: Meanings) => T,
  need?: string,
): T {
  return attempt(() => {
    const seen: Meanings = new Map();
    const body = make(seen);
    const used = body.content.split("\n").flatMap((line) => {
      const t = /^(?:[ㄱ-ㅁ]\.|[①-⑤]) (.+)$/.exec(line)?.[1];
      const meaning = t === undefined ? undefined : seen.get(t);
      return meaning === undefined ? [] : [meaning];
    });
    if (need !== undefined && !used.includes(need)) return null;
    return new Set(used).size === used.length ? body : null;
  }, 3000);
}

/** 두 집합을 알파벳 차례로 적은 연산. */
const joined = (op: string, a: Lit, b: Lit) =>
  a.v < b.v ? `${setOf(a)}${op}${setOf(b)}` : `${setOf(b)}${op}${setOf(a)}`;

/** `a ⊂ b` 를 다르게 적은 여섯 꼴. */
const SHAPES: readonly ((x: Imp) => string)[] = [
  incl,
  ([a, b]) => `${joined("\\cap ", a, b)}=${setOf(a)}`,
  ([a, b]) => `${joined("\\cup ", a, b)}=${setOf(b)}`,
  ([a, b]) => `${joined("\\cap ", a, not(b))}=\\varnothing`,
  ([a, b]) => `${joined("\\cup ", not(a), b)}=U`,
  ([a, b]) => `${setOf(a)}-${setOf(b)}=\\varnothing`,
];

/**
 * 한 꼴의 집합 식 — `known` 은 전제에서 얻은 포함 관계(해설이 가리킬 것),
 * `pair` 를 주면 그 두 집합에 관한 식만 낸다.
 */
function inclusionMaker(
  shape: (x: Imp) => string,
  premises: readonly Imp[],
  known: readonly Imp[],
  pairs: readonly (readonly [number, number])[],
  seen: Meanings,
): Maker {
  return (rng, ok): Statement | null => {
    const [i, j] = pickOne(rng, pairs);
    const all: Imp[] = [];
    for (const [x, y] of [
      [i, j],
      [j, i],
    ] as const)
      for (const n1 of [false, true])
        for (const n2 of [false, true])
          all.push([
            { v: x, neg: n1 },
            { v: y, neg: n2 },
          ]);
    const fit = all.filter((x) => always(premises, x) === ok);
    if (fit.length === 0) return null;
    const imp = pickOne(rng, fit);
    const t = shape(imp);
    seen.set(
      `$${t}$`,
      meaningOf(
        premises,
        (atom) => inside(imp[0], atom) && !inside(imp[1], atom),
      ),
    );
    if (ok) {
      const base = known.find(
        (k) => sameImp(k, imp) || sameImp(k, contra(imp)),
      );
      if (!base) return null;
      const why =
        t === incl(base)
          ? `$${t}$이므로 항상 옳다.`
          : `$${t}$이려면 $${incl(base)}$이면 되므로 항상 옳다.`;
      return { t: `$${t}$`, ok, why };
    }
    const negs = (x: Imp) => Number(x[0].neg) + Number(x[1].neg);
    const plain = negs(contra(imp)) < negs(imp) ? contra(imp) : imp;
    return {
      t: `$${t}$`,
      ok,
      why: `$${t}$이려면 명제 $${arrow(plain)}$${ga(condOf(plain[1]))} 참이어야 하므로 항상 옳은 것은 아니다.`,
    };
  };
}

const lit = (v: number, neg = false): Lit => ({ v, neg });
/** 두 조건의 전제 — `p→q` 를 비롯한 네 관계, 대우로도 적는다. */
const TWO: readonly Imp[] = [
  [lit(0), lit(1)],
  [lit(1), lit(0)],
  [lit(0), lit(1, true)],
  [lit(0, true), lit(1)],
];

function twoSetPremise(rng: Rng) {
  const base = pickOne(rng, TWO);
  const shown = rng() < 0.35 ? contra(base) : base;
  return {
    base,
    stem: `전체집합 $U$에 대하여 두 조건 $p$, $q$의 진리집합을 각각 $P$, $Q$라 하자. 명제 $${arrow(shown)}$${ga(condOf(shown[1]))} 참일 때,`,
    first: sameImp(shown, base)
      ? `명제 $${arrow(base)}$${ga(condOf(base[1]))} 참이므로 $${incl(base)}$이다.`
      : `명제 $${arrow(shown)}$${ga(condOf(shown[1]))} 참이면 그 대우 $${arrow(base)}$도 참이므로 $${incl(base)}$이다.`,
  };
}

/**
 * 두 조건의 전제 `a ⊂ b` 에서 거짓인 보기 `b = a^C`(`P=Q` 또는 `P=Q^C` 로 적는다) —
 * 전제와 뜻이 다른 포함 관계는 셋뿐이라, 넷째 거짓 보기는 이것으로 채운다.
 */
function equalityMaker([a, b]: Imp, seen: Meanings): Maker {
  return (_rng, ok) => {
    if (ok) return null;
    // b = a^C 를 앞 집합이 여집합 기호 없는 꼴로 적는다
    const other = lit(1, a.neg === b.neg);
    const t = `$P=${setOf(other)}$`;
    seen.set(
      t,
      meaningOf(
        [[a, b]],
        (atom) => inside(lit(0), atom) !== inside(other, atom),
      ),
    );
    const [to, back]: Imp[] = [
      [lit(0), other],
      [other, lit(0)],
    ];
    return {
      t,
      ok,
      why: `${t}이려면 두 명제 $${arrow(to!)}$, $${arrow(back!)}$${ga(condOf(back![1]))} 모두 참이어야 하므로 항상 옳은 것은 아니다.`,
    };
  };
}

/** 뜻이 서로 다른 참인 보기가 둘 이상 나오려면 조건이 셋이어야 한다(둘이면 참은 한 뜻뿐이다). */
function truthSetBox(rng: Rng): GapBody {
  const [x, y, z] = distinctInts(rng, 0, 2, 3) as [number, number, number];
  const last = lit(z, rng() < 0.4);
  const one: Imp = [lit(x), lit(y)];
  const two: Imp = [lit(y), last];
  const shown = [one, two].map((i) => (rng() < 0.4 ? contra(i) : i));
  if (rng() < 0.5) shown.reverse();
  const through: Imp = [lit(x), last];
  const known = [one, two, through];
  const outer = [[x, z]] as const;
  const pairs = [
    outer,
    outer,
    outer,
    [[x, y]],
    [[y, z]],
    [
      [x, y],
      [y, z],
    ],
  ] as const;
  const stem = `전체집합 $U$에 대하여 세 조건 $p$, $q$, $r$의 진리집합을 각각 $P$, $Q$, $R$이라 하자. 두 명제 $${arrow(shown[0]!)}$, $${arrow(shown[1]!)}$${ga(condOf(shown[1]![1]))} 모두 참일 때, 항상 옳은 것만을 <보기>에서 있는 대로 고른 것은?`;
  // 두 명제를 이어 써야 나오는 관계 — 이것이 빠지면 명제를 둘 준 까닭이 없다
  const chained = meaningOf(
    [one, two],
    (atom) => inside(through[0], atom) && !inside(through[1], atom),
  );
  const body = allDifferent((seen) => {
    const order = distinctInts(rng, 0, 5, 6);
    const makers = SHAPES.map((s, i) =>
      inclusionMaker(s, [one, two], known, pairs[order[i]!]!, seen),
    );
    return fairBox(rng, stem, makers, 4, { sets: 3 });
  }, chained);
  return {
    ...body,
    solution: `두 명제에서 $${incl(one)}$, $${incl(two)}$이므로 $${incl(through)}$이다.\n${body.solution}`,
    difficulty: "심화하",
  };
}

function truthSetOne(rng: Rng): GapBody {
  const { base, stem, first } = twoSetPremise(rng);
  const body = allDifferent((seen) =>
    oneOf(
      rng,
      `${stem} 다음 중 항상 옳은 것은?`,
      [
        ...SHAPES.map((s) => inclusionMaker(s, [base], [base], [[0, 1]], seen)),
        equalityMaker(base, seen),
      ],
      true,
    ),
  );
  return {
    ...body,
    solution: `${first}\n${body.solution}`,
    difficulty: "기본",
  };
}

// ───────────────────────────── 051 분수식의 최솟값 ─────────────────────────────

function fractionMinimum(rng: Rng): GapBody {
  return attempt(() => {
    const h = nz(rng, -4, 5);
    const n = randInt(rng, 2, 5); // 최소가 되는 x-h 의 값
    const split = rng() < 0.35; // 일차식과 분수의 합으로 준 꼴
    const m = split ? randInt(rng, 1, 4) : pickOne(rng, [1, 1, 1, 2]);
    const K = m * n * n;
    if (K > 80) return null;
    const den = polyTex([-h, 1]);
    const B = split ? m * h : randInt(rng, -5, 6);
    const num: Poly = [m * h * h - B * h + K, B - 2 * m * h, m];
    if (!split && (num[0] === 0 || num[1] === 0)) return null;
    const expr = split
      ? `${polyTex([0, m])}+\\dfrac{${K}}{${den}}`
      : `\\dfrac{${polyTex(num)}}{${den}}`;
    const x0 = h + n;
    const min = 2 * m * n + B;
    if (x0 === 0 || min === 0) return null;
    const [ask, value] = pickOne(rng, [
      ["a+b", x0 + min],
      ["ab", x0 * min],
      ["b-a", min - x0],
    ] as const);
    const lead = m === 1 ? den : `${m}(${den})`;
    const core = `${lead}+\\dfrac{${K}}{${den}}`;
    return {
      content: `$x>${h}$일 때, $${expr}$${eun(expr)} $x=a$에서 최솟값 $b$를 갖는다. 상수 $a$, $b$에 대하여 $${ask}$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        split
          ? `$${polyTex([0, m])}=${lead}${plusConst(B)}$이므로 주어진 식은 $${core}${plusConst(B)}$`
          : `분자를 $${den}$에 대한 식으로 고치면 $${m === 1 ? "" : m}(${den})^{2}${B === 0 ? "" : `${B > 0 ? "+" : "-"}${Math.abs(B) === 1 ? "" : Math.abs(B)}(${den})`}+${K}$이므로 주어진 식은 $${core}${plusConst(B)}$`,
        `$${den}>0$이므로 산술평균과 기하평균의 관계에 의하여 $${core}\\ge 2\\sqrt{${m === 1 ? K : `${m}\\times ${K}`}}=${2 * m * n}$`,
        `등호는 $${lead}=\\dfrac{${K}}{${den}}$, 즉 $${den}=${n}$일 때 성립하므로 $a=${x0}$`,
        `최솟값은 $b=${2 * m * n}${plusConst(B)}${B === 0 ? "" : `=${min}`}$이므로 $${ask}=${value}$`,
      ].join("\n"),
      difficulty: m === 1 ? "응용" : "심화하",
      facts: { h, n, m, B, split: Number(split) },
    };
  });
}

// ───────────────────────────── 062 · 076 충분조건 · 필요조건 ─────────────────────────────

/**
 * 조건 쌍 하나. `a` 이면 `b` 인 것은 참이고 역은 `cex` 에서 깨진다(`strict`),
 * 서로 같은 뜻(`same`), 양쪽 다 거짓(`none` — `cexA` 는 a 만, `cexB` 는 b 만 참인 값).
 */
type Pair =
  | { rel: "strict"; a: string; b: string; why: string; cex: string }
  | { rel: "same"; a: string; b: string; why: string }
  | { rel: "none"; a: string; b: string; cexA: string; cexB: string };

const strict = (a: string, b: string, why: string, cex: string): Pair => ({
  rel: "strict",
  a,
  b,
  why,
  cex,
});
const same = (a: string, b: string, why: string): Pair => ({
  rel: "same",
  a,
  b,
  why,
});
const none = (a: string, b: string, cexA: string, cexB: string): Pair => ({
  rel: "none",
  a,
  b,
  cexA,
  cexB,
});

const twoRoots = (rng: Rng) =>
  distinctInts(rng, -4, 5, 2, { nonzero: true }).sort((a, b) => a - b) as [
    number,
    number,
  ];
const product = (r: number, s: number) => polyTex(mul([-r, 1], [-s, 1]));

const REAL_PAIRS: readonly ((rng: Rng) => Pair)[] = [
  (rng) => {
    const a = randInt(rng, 2, 3);
    const b = randInt(rng, 2, 4);
    return strict(
      `$x=${a}$이고 $y=${b}$`,
      `$xy=${a * b}$`,
      `$${a}\\times${b}=${a * b}$이다.`,
      `$x=1$, $y=${a * b}$`,
    );
  },
  (rng) => {
    const k = randInt(rng, 2, 6);
    return strict(
      `$x=${k}$`,
      `$x^{2}=${k * k}$`,
      `$${k}^{2}=${k * k}$이다.`,
      `$x=-${k}$`,
    );
  },
  (rng) => {
    const k = randInt(rng, 1, 5);
    return strict(
      `$x>${k}$`,
      `$x^{2}>${k * k}$`,
      `$${k}$보다 큰 수의 제곱은 $${k * k}$보다 크다.`,
      `$x=-${k + 1}$`,
    );
  },
  (rng) =>
    strict(
      "$x=y$",
      rng() < 0.5 ? "$x^{2}=y^{2}$" : "$|x|=|y|$",
      "같은 수는 제곱과 절댓값도 같다.",
      "$x=1$, $y=-1$",
    ),
  () =>
    strict(
      "$x^{2}+y^{2}=0$",
      "$xy=0$",
      "$x^{2}+y^{2}=0$이면 $x=0$, $y=0$이다.",
      "$x=1$, $y=0$",
    ),
  () =>
    strict(
      "$|x|+|y|=0$",
      "$|x+y|=|x-y|$",
      "$|x|+|y|=0$이면 $x=0$, $y=0$이다.",
      "$x=1$, $y=0$",
    ),
  (rng) =>
    rng() < 0.5
      ? strict(
          "$x>0$이고 $y>0$",
          "$xy>0$",
          "두 양수의 곱은 양수이다.",
          "$x=-1$, $y=-1$",
        )
      : strict(
          "$x>0$이고 $y>0$",
          "$x+y>0$",
          "두 양수의 합은 양수이다.",
          "$x=2$, $y=-1$",
        ),
  () =>
    strict(
      "$xy<0$",
      "$x>0$ 또는 $y>0$",
      "곱이 음수이면 두 수 중 하나는 양수이다.",
      "$x=1$, $y=1$",
    ),
  (rng) => {
    const a = randInt(rng, 1, 3);
    const b = randInt(rng, 1, 3);
    return strict(
      `$x>${a}$이고 $y>${b}$`,
      `$x+y>${a + b}$`,
      "두 부등식을 변끼리 더한 것이다.",
      `$x=${a + b + 1}$, $y=0$`,
    );
  },
  (rng) => {
    const [r, s] = twoRoots(rng);
    return strict(
      `$x=${r}$`,
      `$${product(r, s)}=0$`,
      `이차방정식의 해는 $x=${r}$ 또는 $x=${s}$이다.`,
      `$x=${s}$`,
    );
  },
  (rng) => {
    const k = randInt(rng, 2, 6);
    return strict(
      `$|x|<${k}$`,
      `$x<${k}$`,
      `$|x|<${k}$이면 $-${k}<x<${k}$이다.`,
      `$x=-${k + 1}$`,
    );
  },
  (rng) => {
    const [r, s] = twoRoots(rng);
    return strict(
      `$${product(r, s)}\\le 0$`,
      `$x\\le ${s}$`,
      `이차부등식의 해는 $${r}\\le x\\le ${s}$이다.`,
      `$x=${r - 1}$`,
    );
  },
  () =>
    strict(
      "$x\\ge 0$이고 $y\\ge 0$",
      "$|xy|=xy$",
      "$x\\ge 0$, $y\\ge 0$이면 $xy\\ge 0$이다.",
      "$x=-1$, $y=-1$",
    ),
  (rng) =>
    same(
      rng() < 0.5 ? "$x^{2}+y^{2}=0$" : "$|x|+|y|=0$",
      "$x=0$이고 $y=0$",
      "$0$ 이상인 두 수의 합이 $0$이면 두 수가 모두 $0$이다.",
    ),
  (rng) => {
    const [r, s] = twoRoots(rng);
    return same(
      `$${product(r, s)}=0$`,
      `$x=${r}$ 또는 $x=${s}$`,
      "이차방정식과 그 해이다.",
    );
  },
  () => same("$x^{3}=y^{3}$", "$x=y$", "세제곱이 같은 두 실수는 서로 같다."),
  (rng) => {
    const k = nz(rng, -5, 5);
    return same(
      `$x${plusConst(k)}>y${plusConst(k)}$`,
      "$x>y$",
      "부등식의 양변에 같은 수를 더하거나 빼도 부등호의 방향은 그대로이다.",
    );
  },
  (rng) => {
    const k = randInt(rng, 2, 6);
    return same(
      `$|x|=${k}$`,
      `$x^{2}=${k * k}$`,
      `두 조건 모두 $x=${k}$ 또는 $x=-${k}$이다.`,
    );
  },
  () =>
    same("$|x+y|=|x-y|$", "$xy=0$", "양변을 제곱하여 정리하면 $4xy=0$이다."),
  (rng) => {
    const k = randInt(rng, 2, 5);
    return same(
      `$|x|<${k}$`,
      `$x^{2}<${k * k}$`,
      `두 조건 모두 $-${k}<x<${k}$이다.`,
    );
  },
  () => same("$x^{2}-2xy+y^{2}=0$", "$x=y$", "좌변은 $(x-y)^{2}$이다."),
  () => none("$x>y$", "$x^{2}>y^{2}$", "$x=1$, $y=-2$", "$x=-2$, $y=1$"),
  () => none("$x+y>0$", "$xy>0$", "$x=2$, $y=-1$", "$x=-1$, $y=-1$"),
  () => none("$|x|>|y|$", "$x>y$", "$x=-2$, $y=1$", "$x=1$, $y=-2$"),
];

/** 약수 · 배수 — 선택지 하나를 고르는 076 에만 넣는다. 이것이 들면 단서가 «정수»가 된다. */
const NUMBER_PAIRS: readonly ((rng: Rng) => Pair)[] = [
  (rng) => {
    // 끝 수는 둘째 수의 약수이지만 첫째 수의 약수는 아니다.
    const [a, b, only] = pickOne(rng, [
      [4, 12, 6],
      [5, 10, 2],
      [6, 18, 9],
      [8, 24, 3],
      [9, 18, 2],
    ] as const);
    return strict(
      `$x$는 $${a}$의 양의 약수`,
      `$x$는 $${b}$의 양의 약수`,
      `$${b}$${eun(String(b))} $${a}$의 배수이다.`,
      `$x=${only}$`,
    );
  },
  (rng) => {
    const a = randInt(rng, 2, 5);
    const k = randInt(rng, 2, 3);
    return strict(
      `$x$는 $${a * k}$의 배수`,
      `$x$는 $${a}$의 배수`,
      `$${a * k}$${eun(String(a * k))} $${a}$의 배수이다.`,
      `$x=${a}$`,
    );
  },
];

type Want = "enough" | "needed";

function pairMaker(topic: (rng: Rng) => Pair, want: Want): Maker {
  return (rng, ok) => {
    const pair = topic(rng);
    if (ok && pair.rel !== "strict") return null;
    // 참이면 물은 방향으로, 거짓이면 반대 방향으로 놓는다. 나머지는 아무 차례나.
    const forward =
      pair.rel === "strict" ? (want === "enough") === ok : rng() < 0.5;
    const [p, r] = forward ? [pair.a, pair.b] : [pair.b, pair.a];
    let why: string;
    if (pair.rel === "same") {
      why = `${pair.why} 두 조건은 서로 필요충분조건이다.`;
    } else if (pair.rel === "none") {
      const [onlyP, onlyQ] = forward
        ? [pair.cexA, pair.cexB]
        : [pair.cexB, pair.cexA];
      why = `${onlyP}이면 $p$만 참이고 ${onlyQ}이면 $q$만 참이므로 충분조건도 필요조건도 아니다.`;
    } else if (forward) {
      why = `${pair.why} 그러나 ${pair.cex}이면 $q$만 참이므로 충분조건이지만 필요조건은 아니다.`;
    } else {
      why = `${pair.why} 그러나 ${pair.cex}이면 $p$만 참이므로 필요조건이지만 충분조건은 아니다.`;
    }
    return { t: `$p$: ${p}, $q$: ${r}`, ok, why };
  };
}

const WANT_TEXT: Record<Want, string> = {
  enough: "충분조건이지만 필요조건은 아닌",
  needed: "필요조건이지만 충분조건은 아닌",
};

function conditionBox(rng: Rng): GapBody {
  const want: Want = rng() < 0.6 ? "enough" : "needed";
  const body = fairBox(
    rng,
    `조건 $p$가 조건 $q$이기 위한 ${WANT_TEXT[want]} 것만을 <보기>에서 있는 대로 고른 것은?`,
    REAL_PAIRS.map((t) => pairMaker(t, want)),
    4,
    { enough: Number(want === "enough") },
  );
  const who = body.content.includes("y") ? "두 실수 $x$, $y$" : "실수 $x$";
  return {
    ...body,
    content: `${who}에 대하여 ${body.content}`,
    difficulty: "심화하",
  };
}

function conditionOne(rng: Rng): GapBody {
  const want: Want = rng() < 0.5 ? "enough" : "needed";
  // 방향을 거꾸로 아는 학생이 고를 오답(반대 방향만 성립)이 하나는 있어야 한다
  const reversed =
    want === "enough" ? "충분조건은 아니다" : "필요조건은 아니다";
  const body = attempt(() => {
    const made = oneOf(
      rng,
      `다음 중 조건 $p$가 조건 $q$이기 위한 ${WANT_TEXT[want]} 것은?`,
      [...REAL_PAIRS, ...NUMBER_PAIRS].map((t) => pairMaker(t, want)),
      true,
      { enough: Number(want === "enough") },
    );
    return made.solution.includes(reversed) ? made : null;
  });
  // 단서에는 실제로 쓰인 문자만 적고, 약수 · 배수가 있으면 정수로 둔다 —
  // 나머지 조건 쌍의 반례도 모두 정수라 참거짓은 바뀌지 않는다
  const [stem, ...rest] = body.content.split("\n");
  const who = body.content.includes("y") ? "$x$, $y$는" : "$x$는";
  const kind = /약수|배수/.test(body.content) ? "정수" : "실수";
  return {
    ...body,
    content: [`${stem} (단, ${who} ${kind}이다.)`, ...rest].join("\n"),
    difficulty: "응용",
  };
}

// ───────────────────────────── 007 합과 거듭제곱의 합 ─────────────────────────────

function powerSums(rng: Rng): GapBody {
  return attempt(() => {
    const [x, y] = pickOne(rng, [
      ["x", "y"],
      ["a", "b"],
    ] as const);
    const s = pickOne(rng, [-4, -3, -2, 1, 2, 3, 4, 5, 6]);
    const p = nz(rng, -6, 7);
    const D = s * s - 4 * p;
    if (D <= 0 || isSquare(D)) return null; // 두 실수이고, 어림으로 못 찾는다
    const s2 = s * s - 2 * p;
    const s3 = s ** 3 - 3 * p * s;
    const mode = pickOne(rng, ["cube", "cube", "square", "high"] as const);
    const pw = (n: number) => `${x}^{${n}}+${y}^{${n}}`;
    const sum = `${x}+${y}`;
    const xy = `${x}${y}`;
    let given: string;
    let ask: string;
    let value: number;
    let steps: string[];
    const findP = `$(${sum})^{2}=${pw(2)}+2${xy}$에서 $${paren(s)}^{2}=${s2}+2${xy}$, $${xy}=${p}$`;
    const cube = `$${pw(3)}=(${sum})^{3}-3${xy}(${sum})=${paren(s)}^{3}-3\\times${paren(p)}\\times${paren(s)}=${s3}$`;
    if (s2 === 0 || s3 === 0) return null;
    if (mode === "cube") {
      given = `${pw(3)}=${s3}`;
      ask = pw(2);
      value = s2;
      steps = [
        `$(${sum})^{3}=${pw(3)}+3${xy}(${sum})$이므로 $${paren(s)}^{3}=${s3}${linTex([[3 * s, xy]]).replace(/^(?!-)/, "+")}$`,
        `정리하면 $${coefPrefix(3 * s)}${xy}=${3 * s * p}$이므로 $${xy}=${p}$`,
        `따라서 $${ask}=(${sum})^{2}-2${xy}=${paren(s)}^{2}-2\\times${paren(p)}=${s2}$`,
      ];
    } else if (mode === "square") {
      given = `${pw(2)}=${s2}`;
      ask = pw(3);
      value = s3;
      steps = [findP, `따라서 ${cube}`];
    } else {
      given = `${pw(2)}=${s2}`;
      const four = rng() < 0.5;
      ask = pw(four ? 4 : 5);
      value = four ? s2 * s2 - 2 * p * p : s2 * s3 - p * p * s;
      steps = four
        ? [
            findP,
            `$(${pw(2)})^{2}=${pw(4)}+2${x}^{2}${y}^{2}$이므로 $${ask}=(${pw(2)})^{2}-2(${xy})^{2}$`,
            `따라서 $${ask}=${s2}^{2}-2\\times${paren(p)}^{2}=${value}$`,
          ]
        : [
            findP,
            cube,
            `$(${pw(2)})(${pw(3)})=${pw(5)}+${x}^{2}${y}^{2}(${sum})$이므로 $${ask}=(${pw(2)})(${pw(3)})-(${xy})^{2}(${sum})$`,
            `따라서 $${ask}=${s2}\\times${paren(s3)}-${paren(p)}^{2}\\times${paren(s)}=${value}$`,
          ];
    }
    if (Math.abs(value) > 1500) return null;
    return {
      content: `두 실수 $${x}$, $${y}$에 대하여 $${sum}=${s}$, $${given}$일 때, $${ask}$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: steps.join("\n"),
      difficulty: mode === "high" ? "심화하" : "응용",
      facts: { s, p },
    };
  });
}

// ───────────────────────────── 012 다항식의 덧셈과 실수배 ─────────────────────────────

const FORM_TERMS = ["x^{2}", "xy", "y^{2}"] as const;
const formTex = (c: readonly number[]) =>
  linTex(c.map((v, i) => [v, FORM_TERMS[i]!] as const));

function polynomialSum(rng: Rng): GapBody {
  return attempt(() => {
    const A = FORM_TERMS.map(() => nz(rng, -5, 5));
    const B = FORM_TERMS.map(() => nz(rng, -5, 5));
    const [m, n] = pickOne(rng, [
      [2, 1],
      [1, 2],
      [1, -2],
      [2, -1],
      [3, 1],
      [3, -2],
      [2, -3],
      [2, 3],
      [-2, 3],
    ] as const);
    const mix = (f: (a: number, b: number, i: number) => number) =>
      formTex(A.map((a, i) => f(a, B[i]!, i)));
    const right = A.map((a, i) => m * a + n * B[i]!);
    if (right.some((v) => v === 0)) return null;
    const answer = formTex(right);
    const sn = Math.sign(n);
    const wrong = [
      mix((a, b) => m * a - n * b), // 부호를 거꾸로
      mix((a, b, i) => (i === 0 ? m * a + n * b : m * a - n * b)), // 첫 항만 부호를 맞춤
      mix((a, b, i) => (i === 0 ? m * a + n * b : a + sn * b)), // 첫 항에만 실수배
      mix((a, b, i) => (i === 2 ? m * a - n * b : m * a + n * b)),
      mix((a, b, i) => (i === 1 ? m * a - n * b : m * a + n * b)),
      mix((a, b) => n * a + m * b), // 두 실수를 바꿈
    ];
    const distractors = pickDistractors(rng, answer, wrong);
    if (!distractors) return null;
    const ask = linTex([
      [m, "A"],
      [n, "B"],
    ]);
    const wrap = (k: number, body: readonly number[], first: boolean) => {
      const sign = k < 0 ? "-" : first ? "" : "+";
      return `${sign}${Math.abs(k) === 1 ? "" : Math.abs(k)}(${formTex(body)})`;
    };
    const part = (k: number, c: readonly number[]) =>
      formTex(c.map((v) => k * v));
    const second = part(n, B);
    const group = FORM_TERMS.map(
      (t, i) => `(${m * A[i]!}${n * B[i]! < 0 ? "" : "+"}${n * B[i]!})${t}`,
    ).join("+");
    return {
      content: `두 다항식 $A=${formTex(A)}$, $B=${formTex(B)}$에 대하여 $${ask}$를 간단히 하시오.`,
      answer: $(answer),
      distractors,
      solution: [
        `$${ask}=${wrap(m, A, true)}${wrap(n, B, false)}$`,
        `괄호를 풀면 $${part(m, A)}${second.startsWith("-") ? "" : "+"}${second}$`,
        `동류항끼리 모으면 $${group}$`,
        `따라서 $${ask}=${answer}$`,
      ].join("\n"),
      difficulty: Math.abs(m) === 1 || Math.abs(n) === 1 ? "기본" : "응용",
      facts: { m, n },
    };
  });
}

// ───────────────────────────── 083 특정 항의 계수 ─────────────────────────────

const xPow = (k: number) => (k === 1 ? "x" : `x^{${k}}`);
const deg = (i: number) =>
  i === 0 ? "상수항" : i === 1 ? "$x$의 계수" : `$x^{${i}}$의 계수`;

/** 두 다항식의 곱에서 `x^k` 의 계수가 나오는 곱들. */
function contributions(f: Poly, g: Poly, k: number) {
  return f.flatMap((a, i) => {
    const b = g[k - i];
    return a === 0 || b === undefined || b === 0 ? [] : [[a, b, i] as const];
  });
}

function targetCoefficient(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const mode = randInt(rng, 0, 2);
    if (mode === 0) {
      const a = nz(rng, -5, 5);
      const b = nz(rng, -5, 5);
      const g = [nz(rng, -6, 6), nz(rng, -5, 5), pickOne(rng, [1, 1, 2, 3])];
      if (a === b || a + b === 0) return null;
      const f = mul([a, 1], [b, 1]);
      const k = randInt(rng, 1, 3);
      const list = contributions(f, g, k);
      if (list.length < 2) return null;
      const value = list.reduce((s, [x, y]) => s + x * y, 0);
      return {
        content: `다항식 $(${polyTex([a, 1])})(${polyTex([b, 1])})(${polyTex(g)})$의 전개식에서 $${xPow(k)}$의 계수를 구하시오.`,
        answer: numAnswer(value),
        solution: [
          `앞의 두 일차식을 먼저 곱하면 $(${polyTex(f)})(${polyTex(g)})$`,
          `두 식에서 하나씩 곱하여 $${xPow(k)}$${ga(xPow(k))} 되는 항만 고른다.`,
          `계수끼리의 곱은 $${list.map(([x, y]) => `${paren(x)}\\times${paren(y)}`).join("$, $")}$이다.`,
          `따라서 $${xPow(k)}$의 계수는 $${list.map(([x, y], i) => (i === 0 ? String(x * y) : plusConst(x * y))).join("")}=${value}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { mode, value },
      };
    }
    if (mode === 1) {
      const f = [
        nz(rng, -5, 5),
        nz(rng, -4, 4),
        nz(rng, -4, 4),
        pickOne(rng, [1, 1, 2]),
      ];
      const g = [nz(rng, -5, 5), nz(rng, -4, 4), pickOne(rng, [1, 2, 3])];
      const k = randInt(rng, 2, 3);
      const list = contributions(f, g, k);
      const value = list.reduce((s, [x, y]) => s + x * y, 0);
      return {
        content: `다항식 $(${polyTex(f)})(${polyTex(g)})$의 전개식에서 $${xPow(k)}$의 계수를 구하시오.`,
        answer: numAnswer(value),
        solution: [
          `두 식에서 하나씩 곱하여 $${xPow(k)}$${ga(xPow(k))} 되는 항만 고른다.`,
          ...list.map(
            ([x, y, i]) =>
              `앞 식의 ${deg(i)}, 뒤 식의 ${deg(k - i)}: $${paren(x)}\\times${paren(y)}=${x * y}$`,
          ),
          `따라서 $${xPow(k)}$의 계수는 $${list.map(([x, y], i) => (i === 0 ? String(x * y) : plusConst(x * y))).join("")}=${value}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { mode, value },
      };
    }
    const f = [nz(rng, -7, 7), nz(rng, -4, 4), randInt(rng, 1, 3)];
    const g = [nz(rng, -6, 6), nz(rng, -4, 4), randInt(rng, 1, 3)];
    const [a, f1, f2] = f as [number, number, number];
    const [g0, g1, g2] = g as [number, number, number];
    const total = f2 * g0 + f1 * g1 + a * g2;
    const known = f2 * g0 + f1 * g1;
    if (known === 0 || total === 0) return null;
    return {
      content: `다항식 $(${polyTex([0, f1, f2])}+a)(${polyTex(g)})$의 전개식에서 $x^{2}$의 계수가 $${total}$일 때, 상수 $a$의 값을 구하시오.`,
      answer: numAnswer(a),
      solution: [
        "두 식에서 하나씩 곱하여 $x^{2}$이 되는 항만 고른다.",
        `$x^{2}$의 계수는 $${paren(f2)}\\times${paren(g0)}+${paren(f1)}\\times${paren(g1)}+${g2 === 1 ? "a" : `a\\times${g2}`}=${linTex([[g2, "a"]], known)}$`,
        `$${linTex([[g2, "a"]], known)}=${total}$에서 $a=${a}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { mode, a },
    };
  });
}

// ───────────────────────────── 042 원과 직선이 만날 정수의 개수 ─────────────────────────────

/** `(x-a)^{2}` · 원점이면 `x^{2}` */
const squareOf = (v: string, a: number) =>
  a === 0 ? `${v}^{2}` : `(${v}${plusConst(-a)})^{2}`;

function circleLineCount(rng: Rng): GapBody {
  return attempt(() => {
    const touch = rng() < 0.5; // 접하는 경우도 «만난다»
    const shifted = rng() < 0.45;
    const a = shifted ? nz(rng, -4, 4) : 0;
    const b = shifted ? nz(rng, -4, 4) : 0;
    const R = pickOne(rng, [1, 4, 9, 16, 2, 5, 10]);
    const general = rng() < 0.4;
    const [p, s] = general
      ? pickOne(rng, [
          [3, 4],
          [4, 3],
          [3, -4],
          [4, -3],
          [1, 1],
          [1, 2],
          [2, -3],
        ] as const)
      : ([pickOne(rng, [-3, -2, -1, 1, 2, 3]), -1] as const);
    const N = p * p + s * s;
    const M = R * N;
    if (M > 260 || M < 4) return null;
    const shift = p * a + s * b;
    let top = 0;
    while (touch ? (top + 1) ** 2 <= M : (top + 1) ** 2 < M) top += 1;
    const count = 2 * top + 1;
    const line = general
      ? `${linTex([
          [p, "x"],
          [s, "y"],
        ])}+k=0`
      : `y=${polyTex([0, p])}+k`;
    const circle = `${squareOf("x", a)}+${squareOf("y", b)}=${R}`;
    const radius = surdTex(surd(0, 1, R));
    const inner = linTex([[1, "k"]], shift);
    const rel = touch ? "\\le" : "<";
    const root = isSquare(N) ? String(Math.sqrt(N)) : `\\sqrt{${N}}`;
    const bound = isSquare(M) ? String(Math.sqrt(M)) : `\\sqrt{${M}}`;
    const range = `-${bound}${rel} ${inner}${rel} ${bound}`;
    return {
      content: `원 $${circle}$${gwa(String(R))} 직선 $${line}$${ga(line)} ${touch ? "만나도록" : "서로 다른 두 점에서 만나도록"} 하는 정수 $k$의 개수를 구하시오.`,
      answer: numAnswer(count),
      solution: [
        `원의 중심 $(${a}, ${b})$${gwa(`(${a}, ${b})`)} 직선 사이의 거리는 $\\dfrac{|${inner}|}{${root}}$이고, 원의 반지름의 길이는 $${radius}$이다.`,
        touch
          ? "원과 직선이 만나려면 이 거리가 반지름의 길이보다 작거나 같아야 한다."
          : "서로 다른 두 점에서 만나려면 이 거리가 반지름의 길이보다 작아야 한다.",
        `$\\dfrac{|${inner}|}{${root}}${rel} ${radius}$에서 $${range}$`,
        ...(isSquare(M)
          ? []
          : [
              `$${top}^{2}<${M}<${top + 1}^{2}$이므로 $${top}<${bound}<${top + 1}$`,
            ]),
        `따라서 정수 $${inner}$의 값은 $-${top}$부터 $${top}$까지이고, 정수 $k$의 개수는 $2\\times${top}+1=${count}$`,
      ].join("\n"),
      difficulty: shifted ? "심화하" : "응용",
      facts: { a, b, R, p, s, count },
    };
  });
}

// ───────────────────────────── 052 일반형 원의 중심과 반지름 ─────────────────────────────

function generalCircle(rng: Rng): GapBody {
  return attempt(() => {
    const a = nz(rng, -6, 6);
    const b = nz(rng, -6, 6);
    const r = randInt(rng, 1, 7);
    const lead = pickOne(rng, [1, 1, 1, 2]);
    const c = a * a + b * b - r * r;
    if (Math.abs(c) > 50) return null;
    const general = (k: number) =>
      linTex(
        [
          [k, "x^{2}"],
          [k, "y^{2}"],
          [-2 * a * k, "x"],
          [-2 * b * k, "y"],
        ],
        c * k,
      );
    const [ask, value] = pickOne(rng, [
      ["a+b+r", a + b + r],
      ["a+b+r", a + b + r],
      ["ab+r", a * b + r],
      ["a-b+r", a - b + r],
    ] as const);
    const eq = `${general(lead)}=0`;
    return {
      content: `원 $${eq}$의 중심의 좌표가 $(a, b)$이고 반지름의 길이가 $r$일 때, $${ask}$의 값을 구하시오. (단, $a$, $b$, $r$은 상수이다.)`,
      answer: numAnswer(value),
      solution: [
        ...(lead === 1 ? [] : [`양변을 $${lead}$로 나누면 $${general(1)}=0$`]),
        `$x$, $y$에 대하여 각각 완전제곱식으로 고치면 $${squareOf("x", a)}+${squareOf("y", b)}=${a * a}+${b * b}${plusConst(-c)}=${r * r}$`,
        `중심의 좌표는 $(${a}, ${b})$이고 반지름의 길이는 $${r}$이므로 $a=${a}$, $b=${b}$, $r=${r}$`,
        `따라서 $${ask}=${value}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { a, b, r, lead },
    };
  });
}

// ───────────────────────────── 060 제한된 범위의 무리함수 ─────────────────────────────

function rootOnInterval(rng: Rng): GapBody {
  return attempt(() => {
    const m = pickOne(rng, [-3, -2, -1, 1, 2, 3]);
    const sg = pickOne(rng, [1, 1, -1]);
    const lo = randInt(rng, -5, 2);
    const hi = lo + randInt(rng, 2, 8);
    const atHi = rng() < 0.5; // 알려 준 극값이 오른쪽 끝에서 난다
    const xk = atHi ? hi : lo;
    const xo = atHi ? lo : hi;
    const u = randInt(rng, 1, 5);
    const w = u * u + m * (xo - xk);
    const outer = rng() < 0.35; // 미지수가 근호 밖에 있다
    const c = outer ? nz(rng, -6, 6) : rng() < 0.3 ? 0 : nz(rng, -5, 5);
    if (w < 1 || (!isSquare(w) && (c !== 0 || outer))) return null;
    const inner = u * u - m * xk;
    if (inner === 0 || Math.abs(inner) > 25) return null;
    const v = pickOne(rng, ["a", "k"]);
    const sign = sg < 0 ? "-" : "";
    const f = outer
      ? `${sign}\\sqrt{${polyTex([inner, m])}}+${v}`
      : `${sign}\\sqrt{${polyTex([0, m])}+${v}}${plusConst(c)}`;
    const known = sg * u + c;
    const knownIsMin = sg * u < sg * Math.sqrt(w);
    const answerS = surd(c, sg, w);
    if (answerS.b === 0 && answerS.a === 0) return null;
    const answer = surdTex(answerS);
    let distractors: string[] | undefined;
    if (answerS.b !== 0) {
      const near = [w - 1, w + 1, w - 2, w + 2, w + Math.abs(m), u * u + w]
        .filter((t) => t > 0 && (knownIsMin === sg > 0 ? t > u * u : t < u * u))
        .map((t) => surdTex(surd(0, sg, t)));
      const picked = pickDistractors(rng, answer, near);
      if (!picked) return null;
      distractors = picked;
    }
    const [w1, w2] = knownIsMin ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
    const up = m * sg > 0;
    const put = (at: number) =>
      outer
        ? `${sign}\\sqrt{${inner + m * at}}+${v}`
        : `${sign}\\sqrt{${linTex([[1, v]], m * at)}}${plusConst(c)}`;
    const rootAt = isSquare(w)
      ? `${sign}${Math.sqrt(w)}`
      : surdTex(surd(0, sg, w));
    return {
      content: `정의역이 $\\{x\\mid ${lo}\\le x\\le ${hi}\\}$인 함수 $y=${f}$의 ${w1}이 $${known}$일 때, 이 함수의 ${w2}을 구하시오. (단, $${v}$는 상수이다.)`,
      answer: $(answer),
      ...(distractors ? { distractors } : {}),
      solution: [
        `$x$의 값이 커질 때 $y$의 값은 ${up ? "커지므로" : "작아지므로"} $x=${xk}$에서 ${w1}, $x=${xo}$에서 ${w2}을 갖는다.`,
        outer
          ? `$x=${xk}$에서 $${put(xk)}=${known}$이므로 $${v}=${known}${minus(sg * u)}=${c}$`
          : `$x=${xk}$에서 $${put(xk)}=${known}$이므로 ${sg > 0 && c === 0 ? "" : `$\\sqrt{${linTex([[1, v]], m * xk)}}=${u}$, `}$${v}=${inner}$`,
        `따라서 $x=${xo}$에서의 ${w2}은 $${sign}\\sqrt{${w}}${plusConst(c)}${c === 0 && !isSquare(w) && rootAt === `${sign}\\sqrt{${w}}` ? "" : `=${answer}`}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { m, sg, lo, hi, u, w, c, outer: Number(outer) },
    };
  });
}

// ───────────────────────────── 068 역함수와 두 점에서 만날 조건 ─────────────────────────────

function inverseTwoPoints(rng: Rng): GapBody {
  return attempt(() => {
    const m = pickOne(rng, [1, 1, 2, 3, 4]);
    const inner = rng() < 0.4; // k 가 근호 안에 있다
    const d = nz(rng, -5, 6);
    const hi = inner ? q(-m * d) : q(d);
    const lo = qSub(hi, inner ? q(m * m, 4) : q(m, 4));
    if (Math.abs(hi.n) > 15) return null;
    const f = inner
      ? `\\sqrt{${polyTex([0, m])}+k}${plusConst(d)}`
      : `\\sqrt{${polyTex([-m * d, m])}}+k`;
    const L = qTex(lo);
    const H = qTex(hi);
    const answer = `${L}<k\\le ${H}`;
    const beyond = qTex(qAdd(hi, qSub(hi, lo)));
    const distractors = pickDistractors(rng, answer, [
      `${L}<k<${H}`, // 끝점에서 두 근이 나오는 것을 놓침
      `${L}\\le k\\le ${H}`, // 접하는 경우를 넣음
      `${L}\\le k<${H}`,
      `k>${L}`, // 판별식만 봄
      `${H}\\le k<${beyond}`, // 부호를 거꾸로
    ]);
    if (!distractors) return null;
    // 근호를 t 로 놓으면 t≥0 이고 t²-mt+C=0
    const [sub, equation, C] = inner
      ? [
          `x${plusConst(-d)}`,
          `t^{2}=${m === 1 ? `t${plusConst(d)}` : `${m}(t${plusConst(d)})`}+k`,
          linTex([[-1, "k"]], -m * d),
        ]
      : [
          "x-k",
          `t^{2}=${m === 1 ? `t+k${plusConst(-d)}` : `${m}(t+k${plusConst(-d)})`}`,
          linTex([[-m, "k"]], m * d),
        ];
    const mt = m === 1 ? "t" : `${m}t`;
    return {
      content: `함수 $f(x)=${f}$의 그래프와 그 역함수 $y=f^{-1}(x)$의 그래프가 서로 다른 두 점에서 만나도록 하는 실수 $k$의 값의 범위를 구하시오.`,
      answer: $(answer),
      distractors,
      solution: [
        "$f(x)$는 $x$의 값이 커지면 함숫값도 커지는 함수이므로 역함수의 그래프와는 직선 $y=x$ 위에서 만난다.",
        `$f(x)=x$에서 근호 부분을 $t=${sub}$ $(t\\ge 0)$이라 하고 양변을 제곱하면 $${equation}$`,
        `정리하면 $t^{2}-${mt}${C.startsWith("-") ? "" : "+"}${C}=0$이고, 이 이차방정식이 $0$ 이상인 서로 다른 두 실근을 가져야 한다.`,
        `판별식이 양수이므로 $${m * m}-4(${C})>0$에서 $k>${L}$`,
        `두 근의 합 $${m}$${eun(String(m))} 양수이고, 두 근의 곱이 $0$ 이상이므로 $${C}\\ge 0$에서 $k\\le ${H}$`,
        `따라서 $${answer}$`,
      ].join("\n"),
      difficulty: m === 1 && !inner ? "심화하" : "심화중",
      facts: { m, d, inner: Number(inner) },
    };
  });
}

// ───────────────────────────── 026 음수의 제곱근 ─────────────────────────────

type RootTerm = { tex: string; re: number; im: number; step: string };

const R = (n: number) => `\\sqrt{${n}}`;
const imTex = (n: number) => `${coefPrefix(n)}i`;

const ROOT_TERMS: Record<string, (rng: Rng) => RootTerm> = {
  // √(-a)√(-b) = -√(ab)
  negNeg: (rng) => {
    const [a, b, g] = rootPair(rng);
    const tex = `${R(-a)}${R(-b)}`;
    return {
      tex,
      re: -g,
      im: 0,
      step: `${tex}=${R(a)}i\\times${R(b)}i=${R(a * b)}i^{2}=-${g}`,
    };
  },
  posNeg: (rng) => {
    const [a, b, g] = rootPair(rng);
    const tex = `${R(a)}${R(-b)}`;
    return {
      tex,
      re: 0,
      im: g,
      step: `${tex}=${R(a)}\\times${R(b)}i=${R(a * b)}i=${g}i`,
    };
  },
  // √a/√(-b) = -√(a/b)i
  overNeg: (rng) => {
    const [a, b, t] = rootQuotient(rng);
    const tex = `\\dfrac{${R(a)}}{${R(-b)}}`;
    return {
      tex,
      re: 0,
      im: -t,
      step: `${tex}=\\dfrac{${R(a)}}{${R(b)}i}=\\dfrac{${t}}{i}=-${t}i`,
    };
  },
  bothNeg: (rng) => {
    const [a, b, t] = rootQuotient(rng);
    const tex = `\\dfrac{${R(-a)}}{${R(-b)}}`;
    return {
      tex,
      re: t,
      im: 0,
      step: `${tex}=\\dfrac{${R(a)}i}{${R(b)}i}=${t}`,
    };
  },
  topNeg: (rng) => {
    const [a, b, t] = rootQuotient(rng);
    const tex = `\\dfrac{${R(-a)}}{${R(b)}}`;
    return {
      tex,
      re: 0,
      im: t,
      step: `${tex}=\\dfrac{${R(a)}i}{${R(b)}}=${t}i`,
    };
  },
};

/** 곱이 제곱수 `g²` 인 두 수. */
function rootPair(rng: Rng): [number, number, number] {
  return attempt(() => {
    const m = pickOne(rng, [2, 3, 5, 6]);
    const u = randInt(rng, 1, 3);
    const v = randInt(rng, 1, 3);
    if (m * u * v > 18 || (u === v && u > 1)) return null;
    return [m * u * u, m * v * v, m * u * v];
  });
}

/** 몫이 제곱수 `t²` 인 두 수. */
function rootQuotient(rng: Rng): [number, number, number] {
  return attempt(() => {
    const m = pickOne(rng, [2, 3, 5, 6, 7]);
    const t = randInt(rng, 2, 5);
    return m * t * t > 125 ? null : [m * t * t, m, t];
  });
}

function negativeRoots(rng: Rng): GapBody {
  return attempt(() => {
    // 부호가 바뀌는 두 자리(음수끼리의 곱, 분모만 음수인 몫)는 늘 넣는다.
    const kinds = [
      "negNeg",
      "overNeg",
      pickOne(rng, ["posNeg", "bothNeg", "topNeg"]),
    ];
    const order = distinctInts(rng, 0, 2, 3);
    const terms = order.map((i) => ROOT_TERMS[kinds[i]!]!(rng));
    const signs = [1, pickOne(rng, [1, 1, -1]), pickOne(rng, [1, 1, -1])];
    const re = terms.reduce((s, t, i) => s + signs[i]! * t.re, 0);
    const im = terms.reduce((s, t, i) => s + signs[i]! * t.im, 0);
    if (re === 0 || im === 0) return null;
    const expr = terms
      .map((t, i) => `${i === 0 ? "" : signs[i]! > 0 ? "+" : "-"}${t.tex}`)
      .join("");
    const [ask, value] = pickOne(rng, [
      ["a+b", re + im],
      ["a+b", re + im],
      ["a-b", re - im],
    ] as const);
    const total = `${re}${im > 0 ? "+" : ""}${imTex(im)}`;
    return {
      content: `$${expr}=a+bi$일 때, 실수 $a$, $b$에 대하여 $${ask}$의 값을 구하시오. (단, $i=\\sqrt{-1}$)`,
      answer: numAnswer(value),
      solution: [
        "$n>0$일 때 $\\sqrt{-n}=\\sqrt{n}i$이므로 음수의 제곱근을 $i$로 나타낸 다음 계산한다.",
        ...terms.map((t) => `$${t.step}$`),
        `따라서 주어진 식은 $${total}$이므로 $a=${re}$, $b=${im}$이고 $${ask}=${value}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { re, im },
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

const ROOTS = "이차방정식의 근과 계수의 관계";
const DISC = "이차방정식의 판별식";

export const GAP2_COMMON_2: HighTypeEntry[] = [
  gapEntry(C1, ROOTS, "H1-003", "두 근의 대칭식의 값 구하기", symmetricOfRoots),
  gapEntry(
    C1,
    "곱셈공식의 변형",
    "H1-007",
    "합과 거듭제곱의 합으로 식의 값 구하기",
    powerSums,
  ),
  gapEntry(
    C1,
    "다항식의 덧셈과 뺄셈",
    "H1-012",
    "두 다항식의 덧셈과 실수배",
    polynomialSum,
  ),
  gapEntry(
    C2,
    "명제 p→q",
    "H1-020",
    "참인 명제와 진리집합의 포함 관계",
    truthSetBox,
  ),
  gapEntry(
    C1,
    "음수의 제곱근",
    "H1-026",
    "음수의 제곱근의 곱셈과 나눗셈",
    negativeRoots,
  ),
  gapEntry(
    C1,
    DISC,
    "H1-037",
    "서로 다른 두 허근을 가질 정수 조건",
    imaginaryBound,
  ),
  gapEntry(
    C2,
    "원과 직선의 위치 관계",
    "H1-042",
    "원과 직선이 만나도록 하는 정수의 개수",
    circleLineCount,
  ),
  gapEntry(
    C2,
    "산술기하평균, 코시-슈바르츠의 부등식",
    "H1-051",
    "분수식을 변형해 최솟값과 그때의 값 구하기",
    fractionMinimum,
  ),
  gapEntry(
    C2,
    "원의 방정식",
    "H1-052",
    "일반형 원의 중심과 반지름 구하기",
    generalCircle,
  ),
  gapEntry(
    C1,
    "이차방정식의 식 구하기",
    "H1-055",
    "두 근의 합과 곱을 근으로 하는 이차방정식",
    equationFromSumProduct,
  ),
  gapEntry(
    C2,
    "무리함수(2)",
    "H1-060",
    "제한된 범위에서 무리함수의 최대·최소",
    rootOnInterval,
  ),
  gapEntry(
    C2,
    "명제 p→q",
    "H1-061",
    "참인 명제와 진리집합의 포함 관계",
    truthSetOne,
  ),
  gapEntry(
    C2,
    "충분조건과 필요조건",
    "H1-062",
    "충분조건·필요조건 판별(보기 고르기)",
    conditionBox,
  ),
  gapEntry(
    C1,
    ROOTS,
    "H1-065",
    "한 허근으로 이차방정식의 계수 구하기",
    coefFromComplexRoot,
  ),
  gapEntry(
    C2,
    "무리함수(2)",
    "H1-068",
    "무리함수와 역함수가 두 점에서 만날 조건",
    inverseTwoPoints,
  ),
  gapEntry(
    C1,
    DISC,
    "H1-073",
    "문자의 값에 관계없이 중근을 가질 조건",
    alwaysDouble,
  ),
  gapEntry(
    C2,
    "충분조건과 필요조건",
    "H1-076",
    "충분·필요조건이 되는 조건 쌍 고르기",
    conditionOne,
  ),
  gapEntry(
    C1,
    "다항식의 곱셈",
    "H1-083",
    "다항식 전개식에서 특정 항의 계수",
    targetCoefficient,
  ),
  gapEntry(
    C1,
    DISC,
    "H1-090",
    "실근·허근을 갖는 이차방정식 고르기",
    realOrImaginary,
  ),
];
