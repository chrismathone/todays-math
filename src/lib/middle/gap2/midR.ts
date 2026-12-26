/**
 * 중학 보강 4차 — 중1-1 <보기> 판정형 (midR).
 *
 * | 번호 | 소단원 | 줄기 |
 * | M1-172 | 정비례 관계 y=ax의 그래프 | 두 정비례 그래프가 지나는 사분면(과 y축에 가까운 쪽) → 두 상수의 부호 · 크기 → <보기> 판정 |
 * | M1-166 | 수의 대소관계 | 곱 · 대소 · 절댓값 조건으로 두 수의 부호를 정한 뒤 역수 · 합 · 거듭제곱의 크기를 <보기> 로 판정 |
 *
 * <보기> 의 오답 조합 넷은 문장 하나를 이름 붙은 실수로 잘못 판단한 조합과, 두 실수를 함께 한 조합을 섞는다
 * (한 문장 실수만 쓰면 정답이 «나머지 넷과 모두 한 문장 차이인 가운데 보기»로 드러난다 — r13 검토 MID13a).
 * 가운데 보기 · 쓸모없는 문장 · 다수결이 정답을 남기지 않게 고르고(fiveLeaks), 정답 번호는 줄마다 정한다.
 * 문장의 참 · 거짓과 «실수했을 때의 판단»은 조건에 맞는 a, b 를 여럿 넣어 생성기가 직접 정하고,
 * 하나로 정해지지 않거나 실수가 판단을 바꾸지 않으면 던진다.
 * 중1-1 이라 부등식 · 연립방정식은 쓰지 않는다 — 크기는 «보다 크다 · 작다» 로 쓴다.
 */
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { numFinal } from "../m1Stat";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named } from "./midKit";
import { midGapEntry } from "./shared";

const JAMO = ["ㄱ", "ㄴ", "ㄷ", "ㄹ"] as const;
const maskOf = (bits: readonly boolean[]) =>
  bits.reduce((m, b, i) => (b ? m | (1 << i) : m), 0);
const namesOf = (m: number) => JAMO.filter((_, i) => (m >> i) & 1).join(", ");
const sizeOf = (m: number) => JAMO.filter((_, i) => (m >> i) & 1).length;
/** 보기 다섯을 고른 문장 수 → 사전 차례(ㄱ, ㄴ → ㄱ, ㄷ → ㄴ, ㄷ …)로 늘어놓는다(midP 와 같은 차례) */
const orderFive = (masks: readonly number[]) => {
  const seq = (m: number) =>
    JAMO.map((_, i) => ((m >> i) & 1 ? i : -1)).filter((i) => i >= 0);
  return [...masks].sort((p, q) => {
    const [a, b] = [seq(p), seq(q)];
    if (a.length !== b.length) return a.length - b.length;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
    return 0;
  });
};
const bitCount = (m: number) => sizeOf(m);

/**
 * 보기 다섯이 «풀지 않고 고르는 길»을 남기지 않는가(r13 검토 MID13a).
 * - 가운데: 나머지 넷과 한 문장 차이인 수가 가장 많은 보기가 정답 하나뿐이면 안 된다.
 * - 쓸모없는 문장: 어느 문장이 다섯 보기에 모두 들거나 모두 빠지면 안 된다.
 * - 다수결: 문장마다 셋 이상의 보기에 들면 고른다고 할 때 그 조합이 정답이면 `vote` 가 참.
 */
export function fiveLeaks(five: readonly number[], T: number) {
  const near = five.map(
    (a) => five.filter((b) => b !== a && bitCount(a ^ b) === 1).length,
  );
  const top = five.filter((_, i) => near[i] === Math.max(...near));
  const centre = top.length === 1 && top[0] === T;
  const idle = JAMO.some((_, j) => {
    const n = five.filter((m) => (m >> j) & 1).length;
    return n === 0 || n === 5;
  });
  const voted = maskOf(
    JAMO.map((_, j) => five.filter((m) => (m >> j) & 1).length >= 3),
  );
  return { centre, idle, vote: voted === T };
}

export type Pair = readonly [number, number];
/** 문장 하나 — 참 · 실수했을 때의 판단 · 실수의 이름 · 풀이 */
export type Stmt = {
  text: string;
  truth: (a: number, b: number) => boolean;
  slip: (a: number, b: number) => boolean;
  slipName: string;
  /** 조건에 맞는 a, b 하나로 판단을 적는다(부호 · 크기만 쓴다) */
  why: (a: number, b: number) => string;
};
const sgnWord = (v: number) => (v > 0 ? "양수" : "음수");

/** 문장 넷의 <보기> 한 문항 — 참 · 거짓과 실수의 조합을 값으로 정한다 */
export function judgeFrom(o: {
  key: string;
  tag: string;
  head: string;
  /** 물음 뒤에 붙는 말 — «(단, …)» */
  tail?: string;
  facts: string;
  pairs: readonly Pair[];
  stmts: readonly Stmt[];
  core: string;
  /** 정답 번호(1 ~ 5) — 줄마다 정한다 */
  at: number;
  /**
   * 다수결 조합이 정답인 보기 다섯을 먼저 고른다(r14 검토 — «다수결은 답이 아니다»가 실마리가 되지 않게
   * 유형 안에 조금 섞는다). 주지 않으면 r13 과 같이 다수결이 정답이 아닌 것을 먼저 고른다.
   */
  vote?: boolean;
}): Built {
  if (o.stmts.length !== 4) throw new Error("문장 넷");
  if (o.pairs.length < 4) throw new Error("넣어 볼 값이 모자란다");
  const decide = (f: (a: number, b: number) => boolean, what: string) => {
    const got = new Set(o.pairs.map(([a, b]) => f(a, b)));
    if (got.size !== 1)
      throw new Error(`${what} 의 참 · 거짓이 하나로 정해지지 않는다`);
    return [...got][0]!;
  };
  const truth = o.stmts.map((s, i) => decide(s.truth, JAMO[i]!));
  const slips = o.stmts.map((s, i) => decide(s.slip, `${JAMO[i]} 의 실수`));
  const T = maskOf(truth);
  if (sizeOf(T) < 1)
    throw new Error(`옳은 것이 하나에서 넷이 아니다 ${namesOf(T)}`);
  const flips = slips.map((m, i) =>
    maskOf(truth.map((v, j) => (j === i ? m : v))),
  );
  flips.forEach((f, i) => {
    if (f === T) throw new Error(`${JAMO[i]} 의 실수가 판단을 안 바꾼다`);
  });
  const names = o.stmts.map((s) => s.slipName);
  if (new Set(names).size !== 4)
    throw new Error(`실수의 이름이 겹친다 ${names}`);
  const coreAt = names.indexOf(o.core);
  if (coreAt < 0) throw new Error("핵심 실수의 문장이 없다");
  if (o.at < 1 || o.at > 5) throw new Error("정답 번호는 1 ~ 5");
  // 오답 후보 — 문장 하나를 실수한 조합 넷과, 두 실수를 함께 한 조합 여섯
  const cands: Named[] = [
    ...flips.map((v, i) => ({ name: names[i]!, v })),
    ...[0, 1, 2, 3].flatMap((i) =>
      [0, 1, 2, 3]
        .filter((j) => j > i)
        .map((j) => ({
          name: `${names[i]} · ${names[j]}`,
          v: T ^ (1 << i) ^ (1 << j),
        })),
    ),
  ].filter((c) => c.v !== 0 && c.v !== T);
  // 넷을 고르는 차례 — 한 문장 둘 · 두 문장 둘을 먼저, 다수결이 정답이 아닌 것을 먼저
  const picks: { w: Named[]; five: number[]; vote: boolean; mix: number }[] =
    [];
  const n = cands.length;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++)
        for (let d = c + 1; d < n; d++) {
          const w = [cands[a]!, cands[b]!, cands[c]!, cands[d]!];
          if (new Set(w.map((x) => x.v)).size !== 4) continue;
          if (!w.some((x) => x.name === o.core)) continue;
          const singles = w.filter((x) => bitCount(x.v ^ T) === 1).length;
          if (singles === 0 || singles === 4) continue;
          const five = orderFive([T, ...w.map((x) => x.v)]);
          if (five.indexOf(T) !== o.at - 1) continue;
          const leak = fiveLeaks(five, T);
          if (leak.centre || leak.idle) continue;
          picks.push({ w, five, vote: leak.vote, mix: Math.abs(singles - 2) });
        }
  const want = o.vote === true;
  picks.sort(
    (p, q) =>
      Number(p.vote !== want) - Number(q.vote !== want) || p.mix - q.mix,
  );
  if (o.vote !== undefined && picks[0] && picks[0].vote !== o.vote)
    throw new Error(
      `다수결이 ${o.vote ? "정답인" : "정답이 아닌"} 보기 다섯을 못 고른다`,
    );
  const best = picks[0];
  if (!best)
    throw new Error(
      `정답을 ${o.at}번에 두는 보기 다섯을 못 고른다 (${namesOf(T)})`,
    );
  const five = best.five;
  const at = o.at - 1;
  const named: Named[] = best.w;
  const [a0, b0] = o.pairs[0]!;
  return {
    key: o.key,
    distinct: [`같은 짜임|${o.key}`],
    tag: o.tag,
    answer: T,
    named,
    core: [o.core],
    body: {
      content: [
        `${o.head} 다음 <보기>에서 옳은 것만을 있는 대로 고른 것은?${o.tail ?? ""}`,
        "<보기>",
        ...o.stmts.map((s, i) => `${JAMO[i]}. ${s.text}`),
        ...five.map((m, i) => `${CHOICE_MARKS[i]} ${namesOf(m)}`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      distractors: [],
      solution: [
        o.facts,
        ...o.stmts.map(
          (s, i) =>
            `${JAMO[i]}. ${s.why(a0!, b0!)} 따라서 ${truth[i] ? "옳다" : "옳지 않다"}.`,
        ),
        `따라서 옳은 것은 ${namesOf(T)}이고, 답은 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { T, at: at + 1, vote: Number(best.vote) },
    },
  };
}

// ───────────────────────── M1-172 두 정비례 그래프의 사분면 → <보기> ─────────────────────────

const quad = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;

const ST = {
  /** 점 (a, b) 는 제k사분면 — 실수: 두 좌표를 바꿔 읽음 */
  pt: (k: number): Stmt => ({
    text: `점 $(a,\\,b)$는 제$${k}$사분면 위에 있다.`,
    truth: (a, b) => quad(a, b) === k,
    slip: (a, b) => quad(b, a) === k,
    slipName: "점의 두 좌표를 바꿔 읽음",
    why: (a, b) =>
      `$a$는 ${sgnWord(a)}, $b$는 ${sgnWord(b)}이므로 점 $(a,\\,b)$는 제$${quad(a, b)}$사분면 위에 있다.`,
  }),
  /** ax+b=0 의 해의 부호 — 실수: 이항할 때 부호를 안 바꿔 x=b/a */
  root: (pos: boolean): Stmt => ({
    text: `$x$에 대한 일차방정식 $ax+b=0$의 해는 ${pos ? "양수" : "음수"}이다.`,
    truth: (a, b) => -b / a > 0 === pos,
    slip: (a, b) => b / a > 0 === pos,
    slipName: "이항할 때 부호를 바꾸지 않음",
    why: (a, b) =>
      `$ax+b=0$에서 $ax=-b$이므로 $x=-\\dfrac{b}{a}$이다. $\\dfrac{b}{a}$는 ${sgnWord(b / a)}이므로 해는 ${sgnWord(-b / a)}이다.`,
  }),
  /** 점 (ab, b−a) 는 제k사분면 — 실수: b−a 를 a−b 로 */
  pt2: (k: number): Stmt => ({
    text: `점 $(ab,\\,b-a)$는 제$${k}$사분면 위에 있다.`,
    truth: (a, b) => quad(a * b, b - a) === k,
    slip: (a, b) => quad(a * b, a - b) === k,
    slipName: "$b-a$의 부호를 $a-b$의 부호로 봄",
    why: (a, b) =>
      `$a$와 $b$의 부호가 다르므로 $ab$는 음수이다. $b$는 ${sgnWord(b)}, $a$는 ${sgnWord(a)}이므로 $b-a$는 ${b > a ? "양수에서 음수를 뺀 것이어서 양수" : "음수에서 양수를 뺀 것이어서 음수"}이다. 그러므로 점 $(ab,\\,b-a)$는 제$${quad(a * b, b - a)}$사분면 위에 있다.`,
  }),
  /** 점 (a−b, ab) 는 제k사분면 — 실수: 절댓값만 견줘 a−b 의 부호를 정함 */
  pt3: (k: number): Stmt => ({
    text: `점 $(a-b,\\,ab)$는 제$${k}$사분면 위에 있다.`,
    truth: (a, b) => quad(a - b, a * b) === k,
    slip: (a, b) => quad(Math.abs(a) - Math.abs(b), a * b) === k,
    slipName: "점의 $x$좌표 $a-b$의 부호를 절댓값의 크기로 정함",
    why: (a, b) =>
      `$a$와 $b$가 모두 음수이므로 $ab$는 양수이다. $a$가 $b$보다 ${a > b ? "크므로" : "작으므로"} $a-b$는 ${sgnWord(a - b)}이다. 그러므로 점 $(a-b,\\,ab)$는 제$${quad(a - b, a * b)}$사분면 위에 있다.`,
  }),
  /** y=(a−b)x 가 지나는 사분면 — 실수: 절댓값만 견줌 */
  diff: (odd: boolean): Stmt => ({
    text: `정비례 관계 $y=(a-b)x$의 그래프는 제$${odd ? 1 : 2}$사분면과 제$${odd ? 3 : 4}$사분면을 지난다.`,
    truth: (a, b) => a - b > 0 === odd,
    slip: (a, b) => Math.abs(a) - Math.abs(b) > 0 === odd,
    slipName: "그래프의 상수 $a-b$의 부호를 절댓값의 크기로 정함",
    why: (a, b) =>
      `$a-b$는 ${sgnWord(a - b)}이므로 $y=(a-b)x$의 그래프는 제$${a > b ? 1 : 2}$사분면과 제$${a > b ? 3 : 4}$사분면을 지난다.`,
  }),
  /** y=abx 는 x 가 증가하면 y 가 증가(감소) — 실수: 곱의 부호를 거꾸로 */
  prod: (inc: boolean, same: boolean): Stmt => ({
    text: `정비례 관계 $y=abx$의 그래프는 $x$의 값이 증가하면 $y$의 값은 ${inc ? "증가" : "감소"}한다.`,
    truth: (a, b) => a * b > 0 === inc,
    slip: (a, b) => a * b < 0 === inc,
    slipName: same
      ? "음수끼리의 곱을 음수로 봄"
      : "부호가 다른 두 수의 곱을 양수로 봄",
    why: (a, b) =>
      `$ab$는 ${sgnWord(a * b)}이므로 $y=abx$의 그래프는 $x$의 값이 증가하면 $y$의 값은 ${a * b > 0 ? "증가" : "감소"}한다.`,
  }),
};

type PropRow = {
  /** opp — 두 그래프가 서로 다른 사분면 · same — 두 그래프가 모두 제2 · 4사분면, closer 가 y축에 더 가깝다 */
  form: "opp" | "same";
  /** opp: a 의 부호 · same: y축에 더 가까운 쪽 */
  aNeg?: boolean;
  closer?: "a" | "b";
  /** prod 문장은 (증가인가) 로 적는다 — 꼴에 따라 실수의 이름이 다르다 */
  stmts: readonly (Stmt | { prod: boolean })[];
  /** 정답 번호 1 ~ 5 */
  at: number;
};

const SAMPLES = [0.5, 1, 1.5, 2, 3, 4, 5];

function propFrom(row: PropRow): Built {
  const same = row.form === "same";
  const pairs: Pair[] = [];
  for (const x of SAMPLES)
    for (const y of SAMPLES) {
      if (same) {
        // 둘 다 음수 · y축에 가까운 쪽이 절댓값이 크다
        if (x === y) continue;
        const [a, b] = [-x, -y];
        if ((row.closer === "a") !== Math.abs(a) > Math.abs(b)) continue;
        pairs.push([a, b]);
      } else {
        pairs.push(row.aNeg ? [-x, y] : [x, -y]);
      }
    }
  const stmts = row.stmts.map((s) => ("prod" in s ? ST.prod(s.prod, same) : s));
  const other = row.closer === "a" ? "b" : "a";
  const head = same
    ? `두 정비례 관계 $y=ax$, $y=bx$의 그래프가 모두 제$2$사분면과 제$4$사분면을 지나고, $y=${row.closer}x$의 그래프가 $y=${other}x$의 그래프보다 $y$축에 더 가깝다.`
    : `정비례 관계 $y=ax$의 그래프는 제$${row.aNeg ? 2 : 1}$사분면과 제$${row.aNeg ? 4 : 3}$사분면을 지나고, $y=bx$의 그래프는 제$${row.aNeg ? 1 : 2}$사분면과 제$${row.aNeg ? 3 : 4}$사분면을 지난다.`;
  const [a0, b0] = pairs[0]!;
  const facts = same
    ? `두 그래프가 모두 제$2$사분면과 제$4$사분면을 지나므로 $a$, $b$는 모두 음수이다. $y$축에 더 가까운 그래프의 상수가 절댓값이 더 크므로 $${row.closer}$의 절댓값이 더 크고, 음수끼리는 절댓값이 큰 쪽이 작으므로 $${row.closer}$가 $${other}$보다 작다.`
    : `제$1$사분면과 제$3$사분면을 지나면 상수가 양수, 제$2$사분면과 제$4$사분면을 지나면 음수이므로 $a$는 ${sgnWord(a0!)}, $b$는 ${sgnWord(b0!)}이다.`;
  const key = `prop|${row.form}|${row.aNeg ?? row.closer}|${stmts.map((s) => s.text).join("|")}`;
  return judgeFrom({
    key,
    tag: row.form,
    head,
    tail: " (단, $a$, $b$는 상수이다.)",
    facts,
    pairs,
    stmts,
    core: "이항할 때 부호를 바꾸지 않음",
    at: row.at,
  });
}

/**
 * 정답 조합은 줄마다 다르고 크기는 하나 · 둘 · 셋을 섞는다. 번호는 ① ⑤ ② ③ ④ ⑤(r-search 탐색 · r13 검토 MID13a).
 * ㄷ ① · ㄴㄹ ⑤ · ㄱㄴㄷ ② · ㄱㄹ ③ · ㄹ ④ · ㄱㄴㄹ ⑤
 */
const PROP_ROWS: readonly PropRow[] = [
  {
    form: "opp",
    aNeg: true,
    stmts: [ST.pt2(3), ST.root(false), { prod: false }, ST.pt(4)],
    at: 1,
  },
  {
    form: "opp",
    aNeg: false,
    stmts: [ST.pt(2), ST.root(true), ST.pt2(2), { prod: false }],
    at: 5,
  },
  {
    form: "opp",
    aNeg: true,
    stmts: [ST.root(true), ST.pt2(2), { prod: false }, ST.pt(4)],
    at: 2,
  },
  {
    form: "same",
    closer: "b",
    stmts: [ST.pt3(1), ST.root(true), ST.diff(false), { prod: true }],
    at: 3,
  },
  {
    form: "same",
    closer: "a",
    stmts: [ST.root(true), ST.diff(true), { prod: false }, ST.pt3(2)],
    at: 4,
  },
  {
    form: "same",
    closer: "b",
    stmts: [ST.pt3(1), ST.root(false), ST.diff(false), { prod: true }],
    at: 5,
  },
];
export const PROP_CATALOG = fixedCatalog(PROP_ROWS, propFrom);

// ───────────────────────── M1-166 조건으로 부호를 정한 뒤 크기 판정 → <보기> ─────────────────────────

const abs = Math.abs;
const sgn = (v: number) => (v > 0 ? 1 : -1);
const bigger = (gt: boolean) => (gt ? "크다" : "작다");
const R1A = "\\dfrac{1}{a}";
const R1B = "\\dfrac{1}{b}";

/** «$P$의 값은 $Q$의 값보다 크다(작다).» — 실수는 P, Q 를 잘못 읽은 값으로 견준다 */
function cmp(o: {
  P: string;
  Q: string;
  gt: boolean;
  p: (a: number, b: number) => number;
  q: (a: number, b: number) => number;
  slipName: string;
  sp?: (a: number, b: number) => number;
  sq?: (a: number, b: number) => number;
  why: (a: number, b: number) => string;
  /** Q 를 «$Q$의 값» 대신 글로 적을 때 */
  qText?: string;
}): Stmt {
  const rel = (x: number, y: number) => (o.gt ? x > y : x < y);
  return {
    text: `$${o.P}$의 값은 ${o.qText ?? `$${o.Q}$의 값`}보다 ${bigger(o.gt)}.`,
    truth: (a, b) => rel(o.p(a, b), o.q(a, b)),
    slip: (a, b) => rel((o.sp ?? o.p)(a, b), (o.sq ?? o.q)(a, b)),
    slipName: o.slipName,
    why: o.why,
  };
}
/** «$P$의 값은 양수(음수)이다.» */
function sign(o: {
  P: string;
  pos: boolean;
  p: (a: number, b: number) => number;
  slipName: string;
  sp: (a: number, b: number) => number;
  why: (a: number, b: number) => string;
}): Stmt {
  return {
    text: `$${o.P}$의 값은 ${o.pos ? "양수" : "음수"}이다.`,
    truth: (a, b) => o.p(a, b) > 0 === o.pos,
    slip: (a, b) => o.sp(a, b) > 0 === o.pos,
    slipName: o.slipName,
    why: o.why,
  };
}

/** 이 값이 둘 가운데 어느 쪽인지 — 풀이에 적는 이름 */
const whoBig = (a: number, b: number) => (abs(a) > abs(b) ? "a" : "b");

const NS = {
  /** 부호가 다른 두 수의 역수 — 핵심 실수: 역수를 취하면 대소가 늘 뒤집힌다 */
  recipOpp: (gt: boolean): Stmt =>
    cmp({
      P: R1A,
      Q: R1B,
      gt,
      p: (a) => 1 / a,
      q: (_a, b) => 1 / b,
      slipName: "부호가 다른 두 수도 역수를 취하면 대소가 뒤집힌다고 봄",
      sp: (a) => -a,
      sq: (_a, b) => -b,
      why: (a, b) =>
        `역수는 부호가 그대로이므로 $${R1A}$은 ${sgnWord(a)}, $${R1B}$은 ${sgnWord(b)}이다. 그러므로 $${a > 0 ? R1A : R1B}$의 값이 더 크다.`,
    }),
  /** 부호가 같은 두 수의 역수 — 실수: 역수를 취해도 대소가 그대로 */
  recipSame: (gt: boolean): Stmt =>
    cmp({
      P: R1A,
      Q: R1B,
      gt,
      p: (a) => 1 / a,
      q: (_a, b) => 1 / b,
      slipName: "부호가 같은 두 수의 역수도 대소가 그대로라고 봄",
      sp: (a) => a,
      sq: (_a, b) => b,
      why: (a, b) =>
        `$a$와 $b$의 부호가 같고 $${whoBig(a, b)}$의 절댓값이 더 크므로 $${whoBig(a, b) === "a" ? R1A : R1B}$의 절댓값이 더 작다. 두 역수가 모두 ${sgnWord(a)}이므로 $${R1A}$의 값은 $${R1B}$의 값보다 ${bigger(1 / a > 1 / b)}.`,
    }),
  /** 부호가 다른 두 수의 합 — 실수: 큰 수의 부호를 따른다 */
  sumOpp: (pos: boolean): Stmt =>
    sign({
      P: "a+b",
      pos,
      p: (a, b) => a + b,
      slipName: "부호가 다른 두 수의 합을 큰 수의 부호로 봄",
      sp: (a, b) => Math.max(a, b),
      why: (a, b) =>
        `부호가 다른 두 수의 합은 절댓값이 큰 수의 부호를 따른다. 절댓값이 더 큰 $${whoBig(a, b)}$가 ${sgnWord(abs(a) > abs(b) ? a : b)}이므로 $a+b$는 ${sgnWord(a + b)}이다.`,
    }),
  /** 부호가 다른 두 수의 차 — 실수: 절댓값끼리 뺀다 */
  diffOpp: (pos: boolean): Stmt =>
    sign({
      P: "a-b",
      pos,
      p: (a, b) => a - b,
      slipName: "$a-b$를 두 수의 절댓값의 차로 봄",
      sp: (a, b) => abs(a) - abs(b),
      why: (a, b) =>
        `$a-b=a+(-b)$이고 $a$와 $-b$가 모두 ${sgnWord(a)}이므로 $a-b$는 ${sgnWord(a - b)}이다.`,
    }),
  /** 제곱의 크기 — 실수: 음수의 제곱을 음수로 */
  sqOpp: (gt: boolean): Stmt =>
    cmp({
      P: "a^{2}",
      Q: "b^{2}",
      gt,
      p: (a) => a * a,
      q: (_a, b) => b * b,
      slipName: "음수의 제곱을 음수로 봄",
      sp: (a) => sgn(a) * a * a,
      sq: (_a, b) => sgn(b) * b * b,
      why: (a, b) =>
        `제곱한 값은 모두 양수이고, 절댓값이 큰 수의 제곱이 더 크다. $${whoBig(a, b)}$의 절댓값이 더 크므로 $a^{2}$의 값은 $b^{2}$의 값보다 ${bigger(a * a > b * b)}.`,
    }),
  /** −b 와 a — 실수: −b 를 늘 음수로 */
  negB: (gt: boolean): Stmt =>
    cmp({
      P: "-b",
      Q: "a",
      gt,
      p: (_a, b) => -b,
      q: (a) => a,
      slipName: "$-b$를 늘 음수로 봄",
      sp: (_a, b) => -abs(b),
      why: (a, b) =>
        `$b$가 ${sgnWord(b)}이므로 $-b$는 ${sgnWord(-b)}이고, $-b$의 절댓값은 $b$의 절댓값과 같다. ${
          sgn(-b) === sgn(a)
            ? `$-b$와 $a$가 모두 ${sgnWord(a)}이므로 절댓값을 견주면 $-b$의 값이 $a$의 값보다 ${bigger(-b > a)}.`
            : `$-b$는 ${sgnWord(-b)}, $a$는 ${sgnWord(a)}이므로 $-b$의 값이 $a$의 값보다 ${bigger(-b > a)}.`
        }`,
    }),
  /** |a| < 1 인 수의 제곱과 절댓값 — 핵심 실수: 제곱하면 커진다 */
  sqSmall: (gt: boolean): Stmt =>
    cmp({
      P: "a^{2}",
      Q: "",
      qText: "$a$의 절댓값",
      gt,
      p: (a) => a * a,
      q: (a) => abs(a),
      slipName: "절댓값이 1보다 작은 수를 제곱하면 커진다고 봄",
      sp: (a) => 2 * abs(a),
      why: (a) =>
        `$a$의 절댓값이 $1$보다 작으므로 $a^{2}$은 $a$의 절댓값에 $1$보다 작은 수를 곱한 것이다. 그러므로 $a^{2}$의 값은 $a$의 절댓값보다 ${bigger(a * a > abs(a))}.`,
    }),
  /** |a| < 1 인 수의 역수의 절댓값 — 실수: 역수도 절댓값이 1보다 작다 */
  recipAbs: (gt: boolean): Stmt => ({
    text: `$${R1A}$의 절댓값은 $1$보다 ${bigger(gt)}.`,
    truth: (a) => (gt ? abs(1 / a) > 1 : abs(1 / a) < 1),
    slip: (a) => (gt ? abs(a) > 1 : abs(a) < 1),
    slipName: "절댓값이 1보다 작은 수의 역수도 절댓값이 1보다 작다고 봄",
    why: () =>
      `$a$의 절댓값이 $1$보다 작으므로 그 역수 $${R1A}$의 절댓값은 $1$보다 크다.`,
  }),
  /** |b| > 1 인 음수의 세제곱 — 실수: 세제곱하면 커진다 */
  cubeNeg: (gt: boolean): Stmt =>
    cmp({
      P: "b^{3}",
      Q: "b",
      gt,
      p: (_a, b) => b ** 3,
      q: (_a, b) => b,
      slipName: "음수를 세제곱하면 커진다고 봄",
      sp: (_a, b) => abs(b) ** 3,
      why: (_a, b) =>
        `$b$의 절댓값이 $1$보다 크므로 $b^{3}$의 절댓값은 $b$의 절댓값보다 크다. $b^{3}$과 $b$가 모두 ${sgnWord(b)}이므로 $b^{3}$의 값은 $b$의 값보다 ${bigger(b ** 3 > b)}.`,
    }),
  /** 같은 부호 두 수의 크기 — 실수: 음수끼리 절댓값이 큰 쪽을 큰 수로 */
  abNeg: (gt: boolean): Stmt =>
    cmp({
      P: "a",
      Q: "b",
      gt,
      p: (a) => a,
      q: (_a, b) => b,
      slipName: "음수끼리 견줄 때 절댓값이 큰 쪽을 큰 수로 봄",
      sp: (a) => abs(a),
      sq: (_a, b) => abs(b),
      why: (a, b) =>
        `두 수가 모두 음수이면 절댓값이 큰 쪽이 더 작다. $b$의 절댓값이 더 크므로 $a$의 값은 $b$의 값보다 ${bigger(a > b)}.`,
    }),
  /** |a| < 1 인 수로 나눈 값 — 실수: 나누면 작아진다 */
  divSmall: (gt: boolean): Stmt =>
    cmp({
      P: "\\dfrac{b}{a}",
      Q: "b",
      gt,
      p: (a, b) => b / a,
      q: (_a, b) => b,
      slipName: "절댓값이 1보다 작은 수로 나누면 작아진다고 봄",
      sp: (a, b) => b * abs(a),
      why: (a, b) =>
        `$a$의 절댓값이 $1$보다 작으므로 $\\dfrac{b}{a}$의 절댓값은 $b$의 절댓값보다 크다. 두 값이 모두 ${sgnWord(b)}이므로 $\\dfrac{b}{a}$의 값은 $b$의 값보다 ${bigger(b / a > b)}.`,
    }),
};

type OrdRow = {
  /** pair — 부호가 다른 두 수(048) · range — 부호가 같고 a 의 절댓값은 1보다 작고 b 는 1보다 큼(064) */
  form: "pair" | "range";
  /** pair: a 가 b 보다 큰가 · range: 두 수가 양수인가 */
  up: boolean;
  /** pair: a 의 절댓값이 b 의 절댓값보다 큰가 */
  aBig?: boolean;
  stmts: readonly Stmt[];
  /** 정답 번호 1 ~ 5 */
  at: number;
};

const SMALL = [0.2, 0.25, 0.4, 0.5, 0.75, 0.8];
const LARGE = [1.25, 1.5, 2, 3, 4, 5];

function ordFrom(row: OrdRow): Built {
  const pairs: Pair[] = [];
  if (row.form === "pair") {
    const ab = [...SMALL, ...LARGE];
    for (const x of ab)
      for (const y of ab) {
        if (x === y || x > y !== row.aBig) continue;
        pairs.push(row.up ? [x, -y] : [-x, y]);
      }
  } else {
    const s = row.up ? 1 : -1;
    for (const x of SMALL) for (const y of LARGE) pairs.push([s * x, s * y]);
  }
  const [a0, b0] = pairs[0]!;
  const head =
    row.form === "pair"
      ? `두 수 $a$, $b$에 대하여 $a$와 $b$의 곱은 음수이고, $a$는 $b$보다 ${row.up ? "크다" : "작다"}. 또 $a$의 절댓값은 $b$의 절댓값보다 ${row.aBig ? "크다" : "작다"}.`
      : `두 수 $a$, $b$에 대하여 $a$와 $b$의 곱은 양수이고 합은 ${row.up ? "양수" : "음수"}이다. 또 $a$의 절댓값은 $1$보다 작고, $b$의 절댓값은 $1$보다 크다.`;
  const facts =
    row.form === "pair"
      ? `$a$와 $b$의 곱이 음수이므로 두 수의 부호가 다르고, $a$가 $b$보다 ${row.up ? "크므로" : "작으므로"} $a$는 ${sgnWord(a0!)}, $b$는 ${sgnWord(b0!)}이다.`
      : `$a$와 $b$의 곱이 양수이므로 두 수의 부호가 같고, 합이 ${row.up ? "양수" : "음수"}이므로 $a$, $b$는 모두 ${sgnWord(a0!)}이다.`;
  const key = `ord|${row.form}|${row.up}|${row.aBig ?? "-"}|${row.stmts.map((s) => s.text).join("|")}`;
  return judgeFrom({
    key,
    tag: row.form,
    head,
    facts,
    pairs,
    stmts: row.stmts,
    core:
      row.form === "pair"
        ? "부호가 다른 두 수도 역수를 취하면 대소가 뒤집힌다고 봄"
        : "절댓값이 1보다 작은 수를 제곱하면 커진다고 봄",
    at: row.at,
  });
}

/**
 * 정답 조합은 줄마다 다르고 크기는 하나 · 둘 · 셋을 섞는다. 번호는 ① ⑤ ② ③ ④ ⑤(r-search 탐색 · r13 검토 MID13a).
 * pair 는 «a 가 크고 절댓값이 작다» 또는 «a 가 작고 절댓값이 크다» 만 쓴다 — 나머지 둘은
 * 합 · 차 · −b 의 실수가 판단을 바꾸지 않아 문장 넷이 서지 않는다.
 */
const ORD_ROWS: readonly OrdRow[] = [
  {
    form: "pair",
    up: true,
    aBig: false,
    stmts: [
      NS.diffOpp(true),
      NS.recipOpp(false),
      NS.sumOpp(true),
      NS.sqOpp(true),
    ],
    at: 1,
  },
  {
    form: "pair",
    up: false,
    aBig: true,
    stmts: [
      NS.sumOpp(true),
      NS.recipOpp(false),
      NS.diffOpp(true),
      NS.sqOpp(true),
    ],
    at: 5,
  },
  {
    form: "pair",
    up: true,
    aBig: false,
    stmts: [
      NS.recipOpp(true),
      NS.diffOpp(true),
      NS.sqOpp(false),
      NS.sumOpp(true),
    ],
    at: 2,
  },
  {
    form: "range",
    up: false,
    stmts: [
      NS.recipAbs(false),
      NS.recipSame(true),
      NS.cubeNeg(false),
      NS.sqSmall(false),
    ],
    at: 3,
  },
  {
    form: "range",
    up: false,
    stmts: [
      NS.recipAbs(false),
      NS.sqSmall(true),
      NS.cubeNeg(true),
      NS.recipSame(false),
    ],
    at: 4,
  },
  {
    form: "range",
    up: true,
    stmts: [
      NS.recipSame(true),
      NS.divSmall(false),
      NS.sqSmall(false),
      NS.recipAbs(true),
    ],
    at: 5,
  },
];
export const ORD_CATALOG = fixedCatalog(ORD_ROWS, ordFrom);

// ───────────────────────── M1-171 최대공약수 · 최소공배수 기호의 <보기> ─────────────────────────

const gcd2 = (x: number, y: number): number => (y ? gcd2(y, x % y) : x);
const lcm2 = (x: number, y: number) => (x / gcd2(x, y)) * y;
const G = (x: string, y: string) => `\\langle ${x},\\,${y}\\rangle`;
const Lc = (x: string, y: string) => `[${x},\\,${y}]`;
/** 1 부터 40 까지 모든 자연수의 짝에서 성립하는가 */
const always = (f: (a: number, b: number) => boolean) => {
  for (let a = 1; a <= 40; a++)
    for (let b = 1; b <= 40; b++) if (!f(a, b)) return false;
  return true;
};
/** 일반 성질 — 참이면 늘 성립 · 실수는 그 판단을 뒤집는다 */
function law(
  text: string,
  f: (a: number, b: number) => boolean,
  slipName: string,
  why: string,
): Stmt {
  const t = always(f);
  return { text, truth: () => t, slip: () => !t, slipName, why: () => why };
}

const LAW = {
  mult: law(
    `$a$가 $b$의 배수이면 $${G("a", "b")}=b$이다.`,
    (a, b) => a % b !== 0 || gcd2(a, b) === b,
    "배수와 약수를 바꿔 최대공약수를 큰 수로 봄",
    `$a$가 $b$의 배수이면 $b$는 $a$와 $b$의 공약수이고, $b$의 약수 가운데 가장 큰 것은 $b$이므로 $${G("a", "b")}=b$이다.`,
  ),
  prod: law(
    `$${G("a", "b")}\\times${Lc("a", "b")}=a\\times b$이다.`,
    (a, b) => gcd2(a, b) * lcm2(a, b) === a * b,
    "두 수가 서로소일 때만 성립한다고 봄",
    `최대공약수를 $g$라 하고 $a=g\\times p$, $b=g\\times q$($p$, $q$는 서로소)로 나타내면 $${Lc("a", "b")}=g\\times p\\times q$이므로 두 값의 곱은 $g\\times g\\times p\\times q=a\\times b$이다.`,
  ),
  lcmProd: law(
    `$${Lc("a", "b")}=a\\times b$이다.`,
    (a, b) => lcm2(a, b) === a * b,
    "최소공배수를 늘 두 수의 곱으로 봄",
    `예를 들어 $a=4$, $b=6$이면 $${Lc("4", "6")}=12$이고 $4\\times6=24$이므로 늘 성립하지는 않는다.`,
  ),
  coprime: law(
    `$${G("a", "b")}=1$이면 $${Lc("a", "b")}=a\\times b$이다.`,
    (a, b) => gcd2(a, b) !== 1 || lcm2(a, b) === a * b,
    "두 수가 모두 소수일 때만 성립한다고 봄",
    `$a$와 $b$가 서로소이면 공통인 소인수가 없으므로 최소공배수는 두 수의 곱 $a\\times b$이다.`,
  ),
  dbl: law(
    `$${G("2a", "2b")}=2\\times${G("a", "b")}$이다.`,
    (a, b) => gcd2(2 * a, 2 * b) === 2 * gcd2(a, b),
    "두 수에 $2$를 곱하면 최대공약수는 $4$배가 된다고 봄",
    `$a=g\\times p$, $b=g\\times q$($p$, $q$는 서로소)이면 $2a=2g\\times p$, $2b=2g\\times q$이므로 $${G("2a", "2b")}=2g$이다.`,
  ),
  dblL: law(
    `$${Lc("2a", "2b")}=4\\times${Lc("a", "b")}$이다.`,
    (a, b) => lcm2(2 * a, 2 * b) === 4 * lcm2(a, b),
    "두 수에 곱한 $2$를 최소공배수에 두 번 곱함",
    `예를 들어 $a=2$, $b=3$이면 $${Lc("4", "6")}=12$이고 $4\\times${Lc("2", "3")}=24$이므로 늘 성립하지는 않는다.`,
  ),
  next: law(
    `$${G("a", "a+1")}=1$이다.`,
    (a) => gcd2(a, a + 1) === 1,
    "연속하는 두 자연수도 공약수 $2$를 가질 수 있다고 봄",
    `$a$와 $a+1$의 공약수는 두 수의 차 $1$도 나누어야 하므로 $1$뿐이다.`,
  ),
  sum: law(
    `$a+b$는 $${G("a", "b")}$의 배수이다.`,
    (a, b) => (a + b) % gcd2(a, b) === 0,
    "두 수의 합은 최대공약수로 나누어떨어지지 않을 수 있다고 봄",
    `$a$와 $b$가 모두 $${G("a", "b")}$의 배수이므로 그 합 $a+b$도 $${G("a", "b")}$의 배수이다.`,
  ),
  plus: law(
    `$${G("a", "b")}+${Lc("a", "b")}=a+b$이다.`,
    (a, b) => gcd2(a, b) + lcm2(a, b) === a + b,
    "곱에서 성립하는 관계가 합에서도 성립한다고 봄",
    `예를 들어 $a=2$, $b=3$이면 $${G("2", "3")}+${Lc("2", "3")}=1+6=7$이고 $2+3=5$이므로 늘 성립하지는 않는다.`,
  ),
};

/** 수를 넣은 계산 — 바른 값 v · 실수한 값 w. 참이면 v 를, 거짓이면 w 를 적는다 */
function calc(
  tex: string,
  v: number,
  w: number,
  ok: boolean,
  slipName: string,
  work: string,
): Stmt {
  if (v === w) throw new Error(`실수한 값이 바른 값과 같다 ${tex}`);
  const n = ok ? v : w;
  return {
    text: `$${tex}=${n}$이다.`,
    truth: () => ok,
    slip: () => !ok,
    slipName,
    why: () =>
      ok
        ? `$${work}$이다.`
        : `$${work}$이고 $${n}$${numFinal(n) ? "이" : "가"} 아니다.`,
  };
}
const CALC = {
  /** ⟨[x, y], z⟩ — 실수: 안쪽을 최대공약수로 */
  gl: (x: number, y: number, z: number, ok: boolean) => {
    const l = lcm2(x, y);
    return calc(
      G(Lc(`${x}`, `${y}`), `${z}`),
      gcd2(l, z),
      gcd2(gcd2(x, y), z),
      ok,
      "안쪽의 최소공배수를 최대공약수로 계산함",
      `${G(Lc(`${x}`, `${y}`), `${z}`)}=${G(`${l}`, `${z}`)}=${gcd2(l, z)}`,
    );
  },
  /** [⟨x, y⟩, z] — 실수: 안쪽을 최소공배수로 */
  lg: (x: number, y: number, z: number, ok: boolean) => {
    const g = gcd2(x, y);
    return calc(
      Lc(G(`${x}`, `${y}`), `${z}`),
      lcm2(g, z),
      lcm2(lcm2(x, y), z),
      ok,
      "안쪽의 최대공약수를 최소공배수로 계산함",
      `${Lc(G(`${x}`, `${y}`), `${z}`)}=${Lc(`${g}`, `${z}`)}=${lcm2(g, z)}`,
    );
  },
  /** [x, y] ÷ ⟨x, y⟩ — 핵심 실수: 최소공배수를 두 수의 곱으로 */
  ratio: (x: number, y: number, ok: boolean) => {
    const g = gcd2(x, y);
    const l = lcm2(x, y);
    return calc(
      `${Lc(`${x}`, `${y}`)}\\div${G(`${x}`, `${y}`)}`,
      l / g,
      (x * y) / g,
      ok,
      "최소공배수를 두 수의 곱으로 봄",
      `${Lc(`${x}`, `${y}`)}\\div${G(`${x}`, `${y}`)}=${l}\\div${g}=${l / g}`,
    );
  },
  /** ⟨x, y⟩ — 실수: 공통인 소인수의 지수를 큰 것으로 */
  gmax: (x: number, y: number, ok: boolean) => {
    let w = 1;
    const exp = (n: number, p: number) => {
      let e = 0;
      for (let t = n; t % p === 0; t /= p) e += 1;
      return e;
    };
    const PS = [2, 3, 5, 7];
    const fac = (n: number) => {
      let rest = n;
      const parts = PS.filter((p) => exp(n, p) > 0).map((p) => {
        rest /= p ** exp(n, p);
        return exp(n, p) === 1 ? `${p}` : `${p}^{${exp(n, p)}}`;
      });
      if (rest !== 1) throw new Error(`7 보다 큰 소인수 ${n}`);
      return parts.join("\\times");
    };
    const common: string[] = [];
    for (const p of PS) {
      const [ex, ey] = [exp(x, p), exp(y, p)];
      if (ex && ey) {
        w *= p ** Math.max(ex, ey);
        const e = Math.min(ex, ey);
        common.push(e === 1 ? `${p}` : `${p}^{${e}}`);
      }
    }
    return calc(
      G(`${x}`, `${y}`),
      gcd2(x, y),
      w,
      ok,
      "최대공약수에서 공통인 소인수의 지수를 큰 것으로 택함",
      `${x}=${fac(x)}$, $${y}=${fac(y)}$이므로 공통인 소인수의 지수가 작은 것을 택하면 $${G(`${x}`, `${y}`)}=${common.join("\\times")}=${gcd2(x, y)}`,
    );
  },
};

type SymRow = {
  form: "law" | "calc";
  stmts: readonly Stmt[];
  /** 정답 번호 1 ~ 5 */
  at: number;
};

function symFrom(row: SymRow): Built {
  const law = row.form === "law";
  const pairs: Pair[] = [
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 1],
  ];
  const key = `sym|${row.form}|${row.stmts.map((s) => s.text).join("|")}`;
  return judgeFrom({
    key,
    tag: row.form,
    head: law
      ? `두 자연수 $a$, $b$의 최대공약수를 $${G("a", "b")}$, 최소공배수를 $${Lc("a", "b")}$로 나타내자.`
      : `두 자연수 $x$, $y$의 최대공약수를 $${G("x", "y")}$, 최소공배수를 $${Lc("x", "y")}$로 나타내자.`,
    facts: law
      ? "늘 성립하는 것은 까닭을 따지고, 성립하지 않는 것은 맞지 않는 예를 하나 찾는다."
      : "괄호 안부터 차례로 계산한다.",
    pairs,
    stmts: row.stmts,
    core: law
      ? "최소공배수를 늘 두 수의 곱으로 봄"
      : "최소공배수를 두 수의 곱으로 봄",
    at: row.at,
  });
}

/**
 * 정답 조합은 줄마다 다르고 크기는 하나 · 둘 · 셋을 섞는다(r-search 탐색 · r13 검토 MID13a).
 * law 꼴은 문장 아홉 가운데 넷이라 ⑤ 에 두는 조합이 없다 — ① ④ ② · calc 는 ⑤ ③ ⑤.
 */
const SYM_ROWS: readonly SymRow[] = [
  { form: "law", stmts: [LAW.coprime, LAW.lcmProd, LAW.dblL, LAW.plus], at: 1 },
  { form: "law", stmts: [LAW.lcmProd, LAW.plus, LAW.mult, LAW.prod], at: 4 },
  { form: "law", stmts: [LAW.next, LAW.coprime, LAW.lcmProd, LAW.dbl], at: 2 },
  {
    form: "calc",
    stmts: [
      CALC.ratio(9, 12, true),
      CALC.gl(4, 6, 18, false),
      CALC.lg(12, 30, 4, false),
      CALC.gmax(24, 36, true),
    ],
    at: 5,
  },
  {
    form: "calc",
    stmts: [
      CALC.ratio(8, 20, false),
      CALC.gmax(20, 50, false),
      CALC.lg(8, 20, 6, false),
      CALC.gl(9, 12, 16, true),
    ],
    at: 3,
  },
  {
    form: "calc",
    stmts: [
      CALC.ratio(12, 18, true),
      CALC.lg(12, 30, 4, false),
      CALC.gmax(18, 48, true),
      CALC.gl(4, 6, 18, true),
    ],
    at: 5,
  },
];
export const SYM_CATALOG = fixedCatalog(SYM_ROWS, symFrom);

/** 시험용 */
export const MID_R_TEST = {
  propFrom,
  ordFrom,
  symFrom,
  judgeFrom,
  fiveLeaks,
  ST,
  NS,
  LAW,
  CALC,
};

export const GAP2_MID_R: TypeEntry[] = [
  midGapEntry(
    "중1",
    "정비례 관계 y=ax의 그래프",
    "M1-172",
    "두 정비례 그래프의 사분면으로 두 상수 판단",
    PROP_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "유리수의 나눗셈",
    "M1-166",
    "조건으로 두 수의 부호를 정한 뒤 크기 판단",
    ORD_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "최대공약수와 최소공배수의 활용",
    "M1-171",
    "최대공약수 · 최소공배수 기호로 쓴 문장 판단",
    SYM_CATALOG.pick,
  ),
];
