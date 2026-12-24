/**
 * HC10224 연립일차부등식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다. 이차부등식
 * (HC10226)의 결과는 쓰지 않는다. 검산은 `check.ts`만 쓴다(발문의 글을 다시 읽어 풀고, 문자의 값은 넣어 보아 센다).
 */
import { n, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec } from "../../spec";
import { inside, integers, solve } from "./check";
import { F, fdiv, lin, rs, t, type Frac, type Rel } from "./kit";
import { range, sample, sturdyAll } from "./xkit";

const SYSTEM = "h1-02-23-c4";
const CHAIN = "h1-02-23-c5";
const NATURAL = "m2-02-03-c1";
const COUNT = "m2-02-03-c5";
const LETTER = "m2-02-03-c4";

/** 더하는 상수의 글(0이면 비움) */
const tail = (v: number) => (v === 0 ? "" : v > 0 ? `+${v}` : `${v}`);
/** 정수 first부터 last까지의 개수를 세는 식의 글(0에서 빼는 꼴은 쓰지 않는다) */
const countOf = (first: number, last: number) =>
  first === 0
    ? `${last}+1`
    : last === 0
      ? `${-first}+1`
      : `${last}-${first < 0 ? `(${first})` : first}+1`;
const fv = (f: Frac) => f.n / f.d;
/** 끝이 둘인 구간에 든 정수의 처음과 끝 */
function intsOf(lo: Frac, loIn: boolean, hi: Frac, hiIn: boolean) {
  let first = Math.ceil(fv(lo));
  if (lo.d === 1 && !loIn) first += 1;
  let last = Math.floor(fv(hi));
  if (hi.d === 1 && !hiIn) last -= 1;
  return { first, last, count: Math.max(0, last - first + 1) };
}
const le = (inside: boolean): Rel => (inside ? "\\le" : "<");

/* ── 심화하 단답형: 두 부등식 가운데 하나만 만족시키는 정수 ───────────────── */

/** lo (r1) kx+c (r2) hi 꼴 */
type Chain2 = readonly [
  lo: number,
  in1: boolean,
  k: number,
  c: number,
  in2: boolean,
  hi: number,
];
function chainOf([lo, in1, k, c, in2, hi]: Chain2) {
  const text = `${lo}${rs(le(in1))}${lin(k, c)}${rs(le(in2))}${hi}`;
  const [a, b] = [lo - c, hi - c];
  const shifted = `${a}${rs(le(in1))}${k === 1 ? "x" : k === -1 ? "-x" : `${k}x`}${rs(le(in2))}${b}`;
  // 각 변을 k로 나눈다. 음수이면 방향이 바뀌어 양 끝이 맞바뀐다.
  const [L, U, LIn, UIn] =
    k > 0
      ? [fdiv(F(a), F(k)), fdiv(F(b), F(k)), in1, in2]
      : [fdiv(F(b), F(k)), fdiv(F(a), F(k)), in2, in1];
  const x = `${t(L)}${rs(le(LIn))}x${rs(le(UIn))}${t(U)}`;
  const moves: string[] = [];
  if (c)
    moves.push(
      c > 0
        ? `각 변에서 $${c}$를 빼면 $${shifted}$`
        : `각 변에 $${-c}$를 더하면 $${shifted}$`,
    );
  if (k !== 1)
    moves.push(
      k > 0
        ? `각 변을 $${k}$로 나누면 $${x}$`
        : `각 변을 음수 $${k}$로 나누면 부등호의 방향이 바뀌어 $${x}$`,
    );
  const how = moves.length ? `${moves.join("이고, ")}이다` : `해는 $${x}$이다`;
  return { text, x, L, U, LIn, UIn, how, ...intsOf(L, LIn, U, UIn) };
}
function onlyOne(one: Chain2, two: Chain2) {
  const p = chainOf(one);
  const r = chainOf(two);
  const first = Math.max(p.first, r.first);
  const last = Math.min(p.last, r.last);
  const both = Math.max(0, last - first + 1);
  return { p, r, first, last, both, answer: p.count + r.count - 2 * both };
}
const C2 = (
  lo: number,
  in1: boolean,
  k: number,
  c: number,
  in2: boolean,
  hi: number,
) => [lo, in1, k, c, in2, hi] as Chain2;

const onlyOneInteger = spec({
  key: "only-one-of-two-integers",
  format: "단답형",
  difficulty: "응용", // 2026-12-24 검토 81 ~ 84: 조건 해석이 하나이고 경우 나누기가 없어 응용으로 내린다.
  title: "두 부등식 가운데 하나만 만족시키는 정수의 개수",
  ability: "problem_solving",
  plan: "두 부등식을 각각 풀어 정수를 세고, 둘을 모두 만족시키는 정수를 빼서 한쪽만 만족시키는 정수를 센다.",
  why: "두 해의 공통부분을 찾아 그 정수를 양쪽에서 한 번씩 빼야 하고, 끝점이 정수일 때 등호를 따로 따져야 한다.",
  concepts: [4],
  pre: [CHAIN, SYSTEM, COUNT],
  prompt:
    "두 부등식 $@$, $@$ 가운데 하나만 만족시키는 정수 $x$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "lo (<, ≤) kx+c (<, ≤) hi 두 개(k는 ±1~3, c는 ±6 이하, 폭 3~16)",
    when: "두 해의 정수가 각각 2~9개이고, 함께 만족시키는 정수가 1개 이상이며, 한쪽만 만족시키는 정수가 2개 이상이다.",
    branch: "두 해가 일부만 겹침 / 한 해가 다른 해를 포함",
    load: "끝점의 분모 3 이하, 절댓값 12 이하",
    each: () =>
      sample(
        6000,
        41,
        range(-12, 8),
        [true, false],
        [1, 2, 3, -1, -2, -3],
        range(-6, 6),
        [true, false],
        range(3, 16),
        range(-12, 8),
        [true, false],
        [1, 2, 3, -1, -2, -3],
        range(-6, 6),
        [true, false],
        range(3, 16),
      ).map(
        ([l1, a1, k1, c1, b1, w1, l2, a2, k2, c2, b2, w2]) =>
          [
            C2(l1, a1, k1, c1, b1, l1 + w1),
            C2(l2, a2, k2, c2, b2, l2 + w2),
          ] as [Chain2, Chain2],
      ),
    test: (one, two) => {
      const z = onlyOne(one, two);
      if (
        [z.p, z.r].some((s) => Math.abs(fv(s.L)) > 12 || Math.abs(fv(s.U)) > 12)
      )
        return "끝점";
      if ([z.p, z.r].some((s) => s.count < 2 || s.count > 9)) return "개수";
      // 끝점이 정수인 곳이 하나는 있어야 등호를 따지는 문항이 된다.
      if (![z.p, z.r].some((s) => s.L.d === 1 || s.U.d === 1))
        return "정수 끝 없음";
      if (one[3] === 0 && two[3] === 0) return "상수항";
      return (z.both < 1 || z.answer < 2) && "겹침";
    },
    // 답이 기대는 것: 두 해의 정수의 개수와 함께 만족시키는 정수의 개수, 포함인지
    twin: (one, two) => {
      const z = onlyOne(one, two);
      return `${[z.p.count, z.r.count].sort().join(",")}|${z.both}`;
    },
    // 상수만 달라 판단이 같은 문항은 다섯까지. 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(one: Chain2, two: Chain2) {
    const z = onlyOne(one, two);
    const { p, r } = z;
    need(z.both >= 1 && z.answer >= 2, "겹침");
    const holds =
      p.first >= r.first && p.last <= r.last
        ? "p"
        : r.first >= p.first && r.last <= p.last
          ? "r"
          : "";
    const onlyP = p.count - z.both;
    const onlyR = r.count - z.both;
    const sum =
      holds === "p"
        ? `첫째 부등식의 정수는 모두 둘째 부등식도 만족시키므로, 하나만 만족시키는 정수는 둘째 부등식만 만족시키는 $${r.count}-${z.both}=${z.answer}$개이다.`
        : holds === "r"
          ? `둘째 부등식의 정수는 모두 첫째 부등식도 만족시키므로, 하나만 만족시키는 정수는 첫째 부등식만 만족시키는 $${p.count}-${z.both}=${z.answer}$개이다.`
          : `하나만 만족시키는 정수는 첫째 부등식만 만족시키는 $${p.count}-${z.both}=${onlyP}$개와 둘째 부등식만 만족시키는 $${r.count}-${z.both}=${onlyR}$개이므로 모두 $${onlyP}+${onlyR}=${z.answer}$개이다.`;
    const list = (s: typeof p) =>
      `$${s.first}$부터 $${s.last}$까지 $${countOf(s.first, s.last)}=${s.count}$개`;
    return {
      branch: holds ? "한 해가 다른 해를 포함" : "두 해가 일부만 겹침",
      slots: [p.text, r.text],
      answer: `$${z.answer}$`,
      steps: [
        `첫째 부등식 $${p.text}$에서 ${p.how}.`,
        `둘째 부등식 $${r.text}$에서 ${r.how}.`,
        `끝점이 정수일 때는 등호가 있는 쪽만 그 정수를 해에 넣으므로, 첫째 부등식을 만족시키는 정수는 ${list(p)}이고, 둘째 부등식을 만족시키는 정수는 ${list(r)}이다.`,
        `두 부등식을 모두 만족시키는 정수는 두 범위에 함께 드는 정수이므로 ${
          z.both === 1
            ? `$${z.first}$ 하나로 $1$개`
            : `$${z.first}$부터 $${z.last}$까지 $${countOf(z.first, z.last)}=${z.both}$개`
        }이다.`,
        sum,
      ],
    };
  },
  check([T1, T2]) {
    const Z1 = integers(solve([T1]));
    const Z2 = integers(solve([T2]));
    const both = Z1.filter((v) => Z2.includes(v));
    need(both.length > 0, "함께 만족시키는 정수가 없습니다.");
    return res(n(Z1.length + Z2.length - 2 * both.length), [
      Z1.length,
      Z2.length,
      both.length,
      Z1[0],
      Z1.at(-1)!,
      Z2[0],
      Z2.at(-1)!,
    ]);
  },
});

/* ── 심화상 객관식: 정수인 해가 정해질 때 두 자연수의 순서쌍 ─────────────── */

/** px-a (≥, >) c1, qx-b (<, ≤) c2, 정수인 해가 m부터 M까지 */
type Pair = readonly [
  p: number,
  c1: number,
  in1: boolean,
  q: number,
  c2: number,
  in2: boolean,
  m: number,
  M: number,
];
/** lo~hi(등호는 따로)에 든 정수의 개수. natural이면 1 이상만 */
function countIn(
  lo: number,
  loIn: boolean,
  hi: number,
  hiIn: boolean,
  natural: boolean,
) {
  const first = Math.max(loIn ? lo : lo + 1, natural ? 1 : -Infinity);
  const last = hiIn ? hi : hi - 1;
  return { first, last, count: Math.max(0, last - first + 1) };
}
type Ends = "all" | "none";
function pairs(
  [p, c1, in1, q, c2, in2, m, M]: Pair,
  opt: {
    ends?: Ends;
    aEnds?: Ends;
    bEnds?: Ends;
    whole?: boolean;
    unit?: boolean;
  } = {},
) {
  const P = opt.unit ? 1 : p;
  const Q = opt.unit ? 1 : q;
  // m-1 < (a+c1)/P ≤ m (등호 있음) 또는 m-1 ≤ (a+c1)/P < m (등호 없음)
  const aLo = P * (m - 1) - c1;
  const aHi = P * m - c1;
  // M < (b+c2)/Q ≤ M+1 (첫 등호 없음) 또는 M ≤ (b+c2)/Q < M+1
  const bLo = Q * M - c2;
  const bHi = Q * (M + 1) - c2;
  const pick = (
    ends: Ends | undefined,
    dflt: [boolean, boolean],
  ): [boolean, boolean] =>
    ends === "all" ? [true, true] : ends === "none" ? [false, false] : dflt;
  const [aLoIn, aHiIn] = pick(
    opt.aEnds ?? opt.ends,
    in1 ? [false, true] : [true, false],
  );
  const [bLoIn, bHiIn] = pick(
    opt.bEnds ?? opt.ends,
    in2 ? [true, false] : [false, true],
  );
  const nat = !opt.whole;
  const A = countIn(aLo, aLoIn, aHi, aHiIn, nat);
  const B = countIn(bLo, bLoIn, bHi, bHiIn, nat);
  const A0 = countIn(aLo, aLoIn, aHi, aHiIn, false);
  const B0 = countIn(bLo, bLoIn, bHi, bHiIn, false);
  return {
    aLo,
    aHi,
    aLoIn,
    aHiIn,
    bLo,
    bHi,
    bLoIn,
    bHiIn,
    A,
    B,
    bindA: A.count !== A0.count,
    bindB: B.count !== B0.count,
    answer: A.count * B.count,
  };
}
const listT = (m: number, M: number) => range(m, M).join(", ");
const ineqT = (
  lo: number,
  loIn: boolean,
  mid: string,
  hi: number,
  hiIn: boolean,
) => `${lo}${rs(le(loIn))}${mid}${rs(le(hiIn))}${hi}`;
/** (a+c)/p 의 글 */
const overT = (letter: string, c: number, p: number) =>
  p === 1 ? `${letter}${tail(c)}` : `\\dfrac{${letter}${tail(c)}}{${p}}`;

const naturalPairsCount = spec({
  key: "natural-pairs-integer-set",
  format: "객관식",
  difficulty: "심화상",
  title: "정수인 해가 정해질 때 두 자연수의 순서쌍의 개수",
  ability: "problem_solving",
  plan: "정수인 해의 가장 작은 것과 가장 큰 것으로 두 끝점의 범위를 세우고, 각 범위에 드는 자연수를 세어 곱한다.",
  why: "두 끝점 각각에서 등호를 따져 문자의 범위를 세우고, 자연수 조건으로 범위가 잘리는지까지 본 뒤 두 개수를 곱해야 한다.",
  concepts: [3],
  pre: [SYSTEM, LETTER, NATURAL],
  prompt:
    "두 자연수 $a$, $b$에 대하여 연립부등식 $\\begin{cases}@\\\\ @\\end{cases}$를 만족시키는 정수 $x$가 $@$뿐일 때, 순서쌍 $(a, b)$의 개수는?",
  args: [],
  more: {
    domain:
      "px-a (≥, >) c1, qx-b (<, ≤) c2 (p, q는 2~4, c1, c2는 ±7 이하), 정수인 해는 -1~6 사이 1~4개",
    when: "a, b의 개수가 1 이상이고 순서쌍이 2~30개이다. 다섯 보기가 서로 다르다.",
    branch: "자연수 조건이 범위를 자름 / 자르지 않음",
    load: "문자의 범위의 끝 절댓값 30 이하",
    each: () => {
      const all = sample(
        9000,
        42,
        range(2, 4),
        range(-7, 7),
        [true, false],
        range(2, 4),
        range(-7, 7),
        [true, false],
        range(-1, 4),
        range(1, 4),
      ).map(
        ([p, c1, in1, q, c2, in2, m, len]) =>
          [p, c1, in1, q, c2, in2, m, m + len - 1] as Pair,
      );
      // 자연수 조건이 자르는 후보는 드물다. 두 갈래를 번갈아 놓아 변조 미리 보기의 넉넉함 셈에 함께 들게 한다.
      const cut = all.filter((a) => {
        const z = pairs(a);
        return z.bindA || z.bindB;
      });
      const rest = all.filter((a) => !cut.includes(a));
      return range(0, Math.max(cut.length, rest.length) - 1).flatMap((i) =>
        [cut[i], rest[i]].filter(Boolean),
      );
    },
    test: (...a) => {
      const z = pairs(a);
      if (z.A.count < 1 || z.B.count < 1) return "개수";
      if (z.answer < 2 || z.answer > 30) return "답";
      return a[0] === a[3] && a[1] === a[4] && "두 부등식이 같은 꼴";
    },
    // 답이 기대는 것: 두 계수(각 범위의 너비)와 자연수 조건이 자르는지
    twin: (p, c1, in1, q, c2, in2, m, M) => {
      const z = pairs([p, c1, in1, q, c2, in2, m, M]);
      return `${z.A.count}|${z.B.count}|${z.bindA}|${z.bindB}`;
    },
    // 2026-12-24 검토 120 ~ 123: 판단이 integer-set-two-letters~2(85 ~ 89)와 같아 한 갈래로 세면 다섯을 넘는다. 그쪽 다섯을 두고 이것은 내지 않는다.
    count: 0,
  },
  make(
    p: number,
    c1: number,
    in1: boolean,
    q: number,
    c2: number,
    in2: boolean,
    m: number,
    M: number,
  ) {
    const a: Pair = [p, c1, in1, q, c2, in2, m, M];
    const z = pairs(a);
    const bind = z.bindA || z.bindB;
    const all = pairs(a, { ends: "all" }).answer;
    const none = pairs(a, { ends: "none" }).answer;
    const unit = pairs(a, { unit: true }).answer;
    const sum: [number, string] = [
      z.A.count + z.B.count,
      "순서쌍의 개수를 $a$의 개수와 $b$의 개수의 합으로 구했다.",
    ];
    const listed: [number, string][] = [
      [all, "$a$, $b$의 범위에서 양 끝을 모두 넣어 세었다."],
      [none, "$a$, $b$의 범위에서 양 끝을 모두 빼고 세었다."],
      ...(bind
        ? [
            [
              pairs(a, { whole: true }).answer,
              "$a$, $b$가 자연수라는 조건을 빠뜨리고 범위에 드는 정수를 모두 세었다.",
            ] as [number, string],
          ]
        : []),
      sum,
      [
        unit,
        `부등식을 풀 때 $x$의 계수로 나누는 것을 빠뜨려 두 부등식의 해를 $x${rs(in1 ? "\\ge" : ">")}a${tail(c1)}$, $x${rs(in2 ? "\\le" : "<")}b${tail(c2)}$로 보고 세었다.`,
      ],
    ];
    // 오답이 정답과 같으면 그 잘못이 답을 바꾸지 않는 것이라 문항을 버린다. 오답끼리 같으면 앞의 것만 둔다.
    need(
      listed.every(([v]) => v >= 1 && v !== z.answer),
      "오답이 정답과 같습니다.",
    );
    // 정답 자리를 돌릴 때 쓰는 한쪽만의 잘못. 정답과 같으면(자연수 조건이 그 끝을 자르면) 보기로 쓰지 않는다.
    const spare: [number, string][] = (
      [
        [
          pairs(a, { aEnds: "all" }).answer,
          "$a$의 범위에서만 양 끝을 모두 넣어 세었다.",
        ],
        [
          pairs(a, { bEnds: "none" }).answer,
          "$b$의 범위에서만 양 끝을 모두 빼고 세었다.",
        ],
      ] as [number, string][]
    ).filter(([v]) => v >= 1 && v !== z.answer);
    const both = [...listed, ...spare];
    const wrong = both.filter(
      ([v], i) => both.findIndex(([u]) => u === v) === i,
    );
    need(wrong.length >= 4, "보기가 겹칩니다.");
    const T1 = `${p}x-a${rs(in1 ? "\\ge" : ">")}${c1}`;
    const T2 = `${q}x-b${rs(in2 ? "\\le" : "<")}${c2}`;
    const E1 = overT("a", c1, p);
    const E2 = overT("b", c2, q);
    const aT = ineqT(z.aLo, z.aLoIn, "a", z.aHi, z.aHiIn);
    const bT = ineqT(z.bLo, z.bLoIn, "b", z.bHi, z.bHiIn);
    const lower = in1 ? `${m - 1}<${E1}\\le ${m}` : `${m - 1}\\le ${E1}<${m}`;
    const upper = in2 ? `${M}\\le ${E2}<${M + 1}` : `${M}<${E2}\\le ${M + 1}`;
    const times = (letter: string, k: number, c: number) =>
      `${k === 1 ? "" : `각 변에 $${k}$를 곱하고 `}${c === 0 ? "" : c > 0 ? `각 변에서 $${c}$를 빼면 ` : `각 변에 $${-c}$를 더하면 `}`;
    const counted = (
      letter: string,
      r: { first: number; last: number; count: number },
      cut: boolean,
    ) =>
      cut
        ? `$${letter}$는 자연수이므로 $${letter}$는 $${r.first}$부터 $${r.last}$까지 $${r.count}$개이다`
        : r.count === 1
          ? `이를 만족시키는 자연수 $${letter}$는 $${r.first}$ 하나이다`
          : `이를 만족시키는 자연수 $${letter}$는 $${r.first}$부터 $${r.last}$까지 $${r.count}$개이다`;
    // 보기는 작은 수부터 놓이므로, 정답 자리를 조건마다 돌리려고 오답의 차례만 바꾼다(`more.ts`의 `aim`).
    return aim(
      {
        branch: bind
          ? "자연수 조건이 범위를 자름"
          : "자연수 조건이 범위를 자르지 않음",
        slots: [T1, T2, listT(m, M)],
        answer: `$${z.answer}$`,
        steps: [
          `첫째 부등식에서 $${p}x${rs(in1 ? "\\ge" : ">")}a${tail(c1)}$이므로 $x${rs(in1 ? "\\ge" : ">")}${E1}$이고, 둘째 부등식에서 $${q}x${rs(in2 ? "\\le" : "<")}b${tail(c2)}$이므로 $x${rs(in2 ? "\\le" : "<")}${E2}$이다.`,
          `정수인 해가 $${listT(m, M)}$뿐이려면 $${m}$은 첫째 부등식의 해에 속하고 $${m - 1}$은 속하지 않아야 한다. 끝점이 정수와 같을 때 ${in1 ? "등호가 있으므로 그 정수는 해에 속한다" : "등호가 없으므로 그 정수는 해에 속하지 않는다"}. 따라서 $${lower}$이고, ${times("a", p, c1)}$${aT}$이다.`,
          `또 $${M}$은 둘째 부등식의 해에 속하고 $${M + 1}$은 속하지 않아야 하며, 끝점이 정수와 같을 때 ${in2 ? "등호가 있으므로 그 정수는 해에 속한다" : "등호가 없으므로 그 정수는 해에 속하지 않는다"}. 따라서 $${upper}$이고, ${times("b", q, c2)}$${bT}$이다.`,
          `${counted("a", z.A, z.bindA)}. ${counted("b", z.B, z.bindB)}.`,
          `따라서 순서쌍 $(a, b)$의 개수는 $${z.A.count}\\times ${z.B.count}=${z.answer}$이다.`,
        ],
        wrong: wrong.map(([v, why]) => [`$${v}$`, why] as [string, string]),
      },
      seat(a),
    );
  },
  check([T1, T2, list]) {
    const xs = list.split(",").map((s) => Number(s.trim()));
    need(
      xs.every(
        (v, i) => Number.isInteger(v) && (i === 0 || v === xs[i - 1] + 1),
      ),
      "연속한 정수가 아닙니다.",
    );
    const [m, M] = [xs[0], xs.at(-1)!];
    // 첫째 부등식은 a만, 둘째는 b만 든다. 가장 작은 정수와 가장 큰 정수를 따로 맞추면 된다.
    const A = range(1, 200).filter((a) => {
      const r = solve([T1], { a });
      return inside(r, m) && !inside(r, m - 1);
    });
    const B = range(1, 200).filter((b) => {
      const r = solve([T2], { b });
      return inside(r, M) && !inside(r, M + 1);
    });
    need(A.length > 0 && B.length > 0, "순서쌍이 없습니다.");
    return res(n(A.length * B.length), [
      A.length,
      B.length,
      A[0],
      A.at(-1)!,
      B[0],
      B.at(-1)!,
    ]);
  },
});

// 고르기 전에 변조 시험을 미리 돌린다(`xkit.ts`의 `loose`).
// 쌍마다 셋까지만 미리 보아 드문 갈래(자연수 조건이 자름)의 후보도 미리 보기에 들게 한다.
export const X224_EXTRA = sturdyAll([onlyOneInteger, naturalPairsCount], 3);
