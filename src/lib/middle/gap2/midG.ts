/**
 * 중학 보강 4차 2차 — 중3-1 대수 첫 묶음 M3-122 ~ M3-127 (2026-12-25 · 총괄 처분표 수락 msg_a1bc99e5f5fa).
 *
 * 🔴 검토(fix-mid2a)를 지난 수를 **고정 목록**으로 둔다 — 줄의 차례가 곧 목록의 차례라, 적재기가 모으는 차례
 *    (검토 번호)가 바뀌지 않는다. 줄 끝의 `// 13` 은 검토 번호, «새 식»은 검토가 준 수.
 * 🔴 오답은 **이름 붙은 실수**를 끝까지 계산한 값만 쓴다(`Named`). 1이나 2를 더하거나 빼서 채우지 않는다.
 *    이름 붙은 실수가 넷이 안 되면 오답을 빈 목록으로 둔다 — 적재기가 객관식을 거절해 단답형만 낸다.
 *    핵심 실수(`core`)는 정답과 달라야 한다 — 같으면 목록이 서지 않는다(시험이 문항마다 다시 본다).
 * 🔴 중3 의 도구로만 푼다 — 근과 계수의 관계 공식은 쓰지 않는다(두 근으로 식을 세울 때는 인수의 곱을 전개한다).
 *    «판별식» 대신 «근의 공식에서 근호 안의 값 $b^{2}-4ac$»(은행의 중3 문항이 `$b^2-4ac$` 를 쓴다).
 *
 * 서술형은 여기서 내지 않는다 — 객관식 · 단답 검토 뒤 `examStudy/families/reasoning/gap4`.
 */
import { type Candidate, catalogPicker } from "../../engine/gapCatalog";
import { surd, surdTex } from "../../high/numbers";
import { factorParen, factorTex, term } from "../../high/poly";
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { eulReul, eunNeun, iGa } from "../m2Josa";
import type { TypeEntry } from "../types";
import { midGapEntry, type MidGapBody } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

/** 음수는 괄호에 — 곱이나 거듭제곱 안에 쓴다. */
const pn = (n: number) => (n < 0 ? `(${n})` : `${n}`);
/** 0 이 아닌 항만 — 첫 항은 `+` 없이. 몸통이 빈 문자열이면 상수항. */
function lin(ts: readonly (readonly [number, string])[]): string {
  const out: string[] = [];
  for (const [c, b] of ts) {
    if (c === 0) continue;
    out.push(term(c, b, out.length === 0));
  }
  return out.length ? out.join("") : "0";
}
/** 값의 목록 — 넷까지는 모두, 그보다 많으면 처음 둘과 끝. */
function listTex(xs: readonly number[]): string {
  if (xs.length <= 4) return xs.map((v) => `$${v}$`).join(", ");
  return `$${xs[0]}$, $${xs[1]}$, $\\cdots$, $${xs.at(-1)}$`;
}

/** 값에서 결정적으로 0..n-1 — 보기 자리처럼 «답과 무관한 겉모양»에 쓴다. */
function hashOf(nums: readonly number[], n: number): number {
  let h = 0x811c9dc5;
  for (const v of nums) {
    h ^= Math.round(v * 1000) | 0;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % n;
}

/** 이름 붙은 실수와 그 실수를 끝까지 계산한 값 */
export type Named = { readonly name: string; readonly v: number };

/**
 * 값이 서로 다른 오답 넷 — 앞에 둔 실수부터 쓴다. 정수만 쓴다. 음수도 쓴다.
 * 정답보다 뚜렷이 큰 값(정답의 다섯 배와 60 가운데 큰 것을 넘는 값)은 쓰지 않는다.
 * 넷을 못 채우면 **빈 목록** — 적재기의 객관식 파생(`asMultipleChoice`)이 넷이 아니라고 거절해 단답형만 남는다.
 * 🔴 `undefined` 를 돌려주면 파생이 «생성기가 오답을 안 냈다»로 읽고 숫자로 보기를 채운다(fix-mid2a 둘째 지적).
 */
function wrongs4(ans: number, list: readonly Named[]): string[] {
  const seen = [ans];
  const out: string[] = [];
  const cap = Math.max(60, 5 * Math.abs(ans));
  for (const x of list) {
    if (!Number.isInteger(x.v) || Math.abs(x.v) > cap) continue;
    if (seen.some((s) => Math.abs(s - x.v) < 1e-9)) continue;
    seen.push(x.v);
    out.push(M(x.v));
    if (out.length === 4) return out;
  }
  return [];
}

/** 한 줄로 지은 문항 — 실수의 값과 핵심 실수의 이름을 함께 둔다(시험이 읽는다). */
export type Built = Candidate<MidGapBody> & {
  /** 정답의 값(객관식은 정답 보기의 값) */
  answer: number;
  /** 이름 붙은 실수 — 오답은 이 가운데서만 나온다 */
  named: readonly Named[];
  /** 핵심 실수 — 정답과 달라야 한다 */
  core: readonly string[];
};

/** 고정 목록 — 한 줄이라도 서지 않거나, 열쇠가 겹치거나, 핵심 실수가 정답과 같으면 던진다. */
function fixedCatalog<R>(rows: readonly R[], from: (row: R) => Built) {
  const built = () => {
    const seen = new Set<string>();
    return rows.map((row) => {
      const b = from(row);
      for (const key of [b.key, ...(b.distinct ?? [])]) {
        if (seen.has(key)) throw new Error(`같은 문항: ${key}`);
        seen.add(key);
      }
      for (const c of b.core) {
        const hit = b.named.find((x) => x.name === c);
        if (!hit) throw new Error(`핵심 실수가 없다: ${c} ${b.key}`);
        if (Math.abs(hit.v - b.answer) < 1e-9)
          throw new Error(`핵심 실수로도 맞는다: ${c} ${b.key}`);
      }
      return b;
    });
  };
  let memo: Built[] | null = null;
  const all = () => (memo ??= built());
  const picker = catalogPicker(() => ({ items: all(), short: {} }));
  return { ...picker, built: all };
}

// ───────────────────────────── M3-122 완전제곱식의 전개와 부호 조건 ─────────────────────────────

/**
 * 조건은 언제나 «a 가 음수»가 되게 건다 — a>0 이면 제곱근의 양수를 먼저 고르는 버릇으로도 맞는다.
 * `neg` 는 a<0 을 바로, `b` 는 b 의 부호로(2ab 의 부호와 견주어야 a 의 부호가 나온다).
 */
type ExpandRow = { tag: "neg" | "b"; A: number; B: number };
function expandFrom({ tag, A, B }: ExpandRow): Built {
  const a = -A;
  const P = a * a;
  const Q = 2 * A * B;
  const c = B * B;
  const ans = A + B + c;
  const b2 = Q / A;
  const named: Named[] = [
    { name: "a 를 양수로(조건을 안 봄)", v: -A - B + c },
    { name: "b 의 부호", v: A - B + c },
    { name: "a 만 양수로", v: -A + B + c },
    { name: "2ab 의 2 를 빠뜨림", v: A + b2 + b2 * b2 },
    { name: "c 를 −b² 으로", v: A + B - c },
  ];
  const cond = tag === "neg" ? "a<0" : `b${B > 0 ? ">" : "<"}0`;
  const pick2 =
    tag === "neg"
      ? [
          `$a^{2}=${P}$에서 $a=${a}$ 또는 $a=${-a}$이고, $a<0$이므로 $a=${A}$이다.`,
          `$2ab=${Q}$에서 $2\\times${pn(A)}\\times b=${Q}$이므로 $b=${B}$이다.`,
        ]
      : [
          `$a^{2}=${P}$에서 $a=${a}$ 또는 $a=${-a}$이다.`,
          `$2ab=${Q}$에서 $a=${a}$이면 $b=${-B}$, $a=${-a}$이면 $b=${B}$이고, $${cond}$이므로 $a=${A}$, $b=${B}$이다.`,
        ];
  return {
    key: `${a}|${Math.abs(B)}`,
    tag,
    answer: ans,
    named,
    core: ["a 를 양수로(조건을 안 봄)"],
    body: {
      content: `상수 $a$, $b$, $c$에 대하여 $(ax+b)^{2}$을 전개한 식이 $${lin([
        [P, "x^{2}"],
        [Q, "x"],
        [1, "c"],
      ])}$이다. $${cond}$일 때, $a+b+c$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$(ax+b)^{2}=a^{2}x^{2}+2abx+b^{2}$이므로 $a^{2}=${P}$, $2ab=${Q}$, $c=b^{2}$이다.`,
        ...pick2,
        `$c=${pn(B)}^{2}=${c}$이다.`,
        `따라서 $a+b+c=${A}+${pn(B)}+${c}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a: A, b: B, c, P, Q },
    },
  };
}

const EXPAND_ROWS: readonly ExpandRow[] = [
  { tag: "neg", A: -3, B: -4 }, // 6
  { tag: "neg", A: -6, B: -5 }, // 3
  { tag: "neg", A: -5, B: -2 }, // 9
  { tag: "neg", A: -5, B: 4 }, // 5
  { tag: "neg", A: -3, B: -5 }, // 10
  { tag: "neg", A: -5, B: -6 }, // 7
  { tag: "b", A: -4, B: 5 }, // 11
  { tag: "b", A: -6, B: 7 }, // 12
  { tag: "b", A: -4, B: -3 }, // 4
  { tag: "b", A: -2, B: 3 }, // 2
  { tag: "b", A: -3, B: 7 }, // 8
  { tag: "b", A: -5, B: -7 }, // 1
];
export const EXPAND_CATALOG = fixedCatalog(EXPAND_ROWS, expandFrom);

// ───────────────────────────── M3-123 완전제곱식이 될 조건 ─────────────────────────────

/** 045 — 두 식이 모두 완전제곱식일 때 a+b 의 최솟값. 한 식은 ±, 다른 식은 값 하나. */
type SquareMinRow = {
  p: number;
  q: number;
  r: number;
  s: number;
  sg: 1 | -1;
  where: "const" | "lead";
};
function squareMinFrom({ p, q: qq, r, s, sg, where }: SquareMinRow): Built {
  const S1 = 2 * p * qq;
  const S = sg * 2 * r * s;
  const b = where === "const" ? s * s : r * r;
  // 둘째 식의 실수 — 상수항: (일차항 계수의 반)² 을 그대로 · 이차항: 2 를 빠뜨려 √b = |S|/s
  const bWrong = where === "const" ? (r * s) ** 2 : (2 * r) ** 2;
  const first = lin([
    [p * p, "x^{2}"],
    [1, "ax"],
    [qq * qq, ""],
  ]);
  const second =
    where === "const"
      ? lin([
          [r * r, "x^{2}"],
          [S, "x"],
          [1, "b"],
        ])
      : lin([
          [1, "bx^{2}"],
          [S, "x"],
          [s * s, ""],
        ]);
  const ans = -S1 + b;
  const named: Named[] = [
    { name: "± 를 잊고 양수만", v: S1 + b },
    { name: "2 를 빠뜨림", v: -S1 / 2 + b },
    { name: "둘째 식의 실수", v: -S1 + bWrong },
    { name: "두 실수를 함께", v: S1 + bWrong },
    { name: "b 를 제곱하지 않음", v: -S1 + (where === "const" ? s : r) },
    { name: "a, b 를 모두 음수로", v: -S1 - b },
  ];
  const pm = sg > 0 ? "+" : "-";
  const px = p === 1 ? "x" : `${p}x`;
  const secondLines =
    where === "const"
      ? [
          `$${r * r}x^{2}=(${r}x)^{2}$이고 $2\\times ${r}x\\times ${s}=${2 * r * s}x$이므로 $${second}=(${r}x${pm}${s})^{2}$, 즉 $b=${s}^{2}=${b}$이다.`,
        ]
      : [
          `완전제곱식의 이차항과 상수항은 부호가 같으므로 $b>0$이다.`,
          `$${s * s}=${s}^{2}$이므로 $${second}=(\\sqrt{b}\\,x${pm}${s})^{2}$ 꼴이어야 하고, $2\\times\\sqrt{b}\\times ${s}=${2 * r * s}$에서 $\\sqrt{b}=${r}$, 즉 $b=${b}$이다.`,
        ];
  return {
    // 답을 정하는 것은 |a| 와 b — 첫 식이 달라도 둘이 같으면 같은 문항이다.
    key: `min|${S1}|${b}`,
    // 둘째 식은 한 번씩만(같은 둘째 식이면 b 가 같아 풀이의 절반이 겹친다)
    distinct: [`second|${where}|${r}|${s}`],
    tag: "min",
    answer: ans,
    named,
    core: ["± 를 잊고 양수만"],
    body: {
      content: `두 이차식 $${first}$, $${second}$${where === "const" ? "가" : iGa(s * s)} 모두 완전제곱식이 되도록 하는 상수 $a$, $b$에 대하여 $a+b$의 최솟값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$${first}=(${px}\\pm ${qq})^{2}$ 꼴이어야 하므로 $a=\\pm 2\\times ${p}\\times ${qq}=\\pm ${S1}$이다.`,
        ...secondLines,
        `$a+b$는 $a=-${S1}$일 때 가장 작으므로 최솟값은 $-${S1}+${b}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, q: qq, r, s, S, b },
    },
  };
}

/**
 * 036 — 변의 길이가 x · 1 인 조각으로 만든 정사각형의 넓이가 될 수 없는 것(완전제곱식이 아닌 것).
 * 모양은 넓이가 아니라 **변의 길이**로 정한다(넓이만 주면 띠로 잘라 어떤 넓이든 맞출 수 있다 — fix-mid2a 가).
 * 보기 다섯의 일차항 계수는 모두 짝수다 — 답만 홀수면 끝의 두 항을 안 보고 고른다.
 */
type TileOpt = readonly [number, number] | readonly [number, number, number];
type TileRow = { opts: readonly TileOpt[] };
function tileFrom({ opts }: TileRow): Built {
  const five = opts.map((o) =>
    o.length === 2 ? ([o[0] * o[0], 2 * o[0] * o[1], o[1] * o[1]] as const) : o,
  );
  const at = opts.findIndex((o) => o.length === 3);
  const bad = five[at]!;
  const m0 = Math.round(Math.sqrt(bad[0]));
  const n0 = Math.round(Math.sqrt(bad[2]));
  const Qb = bad[1];
  if (m0 * m0 !== bad[0] || n0 * n0 !== bad[2] || Qb === 2 * m0 * n0)
    throw new Error(`나쁜 보기가 아니다: ${bad.join(",")}`);
  if (five.some((x) => x[1] % 2 !== 0))
    throw new Error(`일차항 계수가 홀수인 보기: ${bad.join(",")}`);
  const texOf = (x: readonly number[]) =>
    lin([
      [x[0]!, "x^{2}"],
      [x[1]!, "x"],
      [x[2]!, ""],
    ]);
  const sqOf = (x: readonly number[]) => {
    const m = Math.round(Math.sqrt(x[0]!));
    const n = Math.round(Math.sqrt(x[2]!));
    return `(${m === 1 ? "" : m}x+${n})^{2}`;
  };
  const lead = m0 === 1 ? "x" : `${m0}x`;
  const reasons = five.map((x, i) =>
    i === at
      ? `${CHOICE_MARKS[i]} $${texOf(x)}$${eunNeun(x[2])} 이차항이 $${m0 === 1 ? "x^{2}" : `(${lead})^{2}`}$, 상수항이 $${n0}^{2}$이지만 $2\\times ${lead}\\times ${n0}=${2 * m0 * n0}x$이고 일차항은 $${Qb}x$이므로 완전제곱식이 아니다.`
      : `${CHOICE_MARKS[i]} $${texOf(x)}=${sqOf(x)}$`,
  );
  return {
    key: `sq|${bad.join(",")}`,
    // 답인 보기의 이차항 · 상수항이 같으면 견주는 값도 같다
    distinct: [`sqEnds|${bad[0]}|${bad[2]}`],
    tag: "sq",
    answer: at,
    named: [],
    core: [],
    body: {
      content: [
        `한 변의 길이가 $x$인 정사각형, 이웃한 두 변의 길이가 $x$, $1$인 직사각형, 한 변의 길이가 $1$인 정사각형 모양의 세 종류의 조각이 충분히 있다. 이 가운데 몇 개를 골라 겹치지 않게 빈틈없이 이어 붙여서 정사각형 하나를 만들 때, 만든 정사각형의 넓이가 될 수 없는 것은?`,
        ...five.map((x, i) => `${CHOICE_MARKS[i]} $${texOf(x)}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: [
        `조각의 변의 길이가 $x$ 또는 $1$이므로 정사각형의 한 변의 길이는 $x$에 대한 일차식이고, 넓이는 그 완전제곱식이다.`,
        ...reasons,
        `따라서 넓이가 될 수 없는 것은 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { P: bad[0], Q: bad[1], R: bad[2], at },
    },
  };
}

type SquareRow = ({ kind: "min" } & SquareMinRow) | ({ kind: "sq" } & TileRow);
const SQUARE_ROWS: readonly SquareRow[] = [
  { kind: "min", p: 3, q: 4, r: 2, s: 5, sg: 1, where: "const" }, // 22
  { kind: "min", p: 3, q: 1, r: 3, s: 1, sg: -1, where: "lead" }, // 16
  { kind: "min", p: 1, q: 4, r: 3, s: 5, sg: -1, where: "lead" }, // 19
  { kind: "min", p: 1, q: 3, r: 4, s: 1, sg: -1, where: "const" }, // 20
  { kind: "min", p: 2, q: 1, r: 4, s: 5, sg: -1, where: "const" }, // 15
  { kind: "min", p: 2, q: 1, r: 2, s: 1, sg: 1, where: "lead" }, // 21
  {
    kind: "sq",
    opts: [
      [1, 2],
      [1, 6, 16],
      [3, 5],
      [2, 1],
      [3, 4],
    ],
  }, // 23
  {
    kind: "sq",
    opts: [
      [16, 10, 1],
      [1, 1],
      [2, 3],
      [3, 2],
      [2, 1],
    ],
  }, // 18 새 식
  {
    kind: "sq",
    opts: [
      [3, 4],
      [3, 5],
      [1, 3],
      [25, 16, 4],
      [2, 5],
    ],
  }, // 17 새 식
  {
    kind: "sq",
    opts: [
      [3, 5],
      [9, 22, 16],
      [3, 1],
      [1, 5],
      [2, 3],
    ],
  }, // 13
  {
    kind: "sq",
    opts: [
      [9, 10, 4],
      [3, 5],
      [1, 3],
      [1, 2],
      [3, 1],
    ],
  }, // 14 새 식
  {
    kind: "sq",
    opts: [
      [1, 5],
      [1, 8, 9],
      [3, 2],
      [3, 4],
      [2, 3],
    ],
  }, // 24
];
export const SQUARE_CATALOG = fixedCatalog(SQUARE_ROWS, (row) =>
  row.kind === "min" ? squareMinFrom(row) : tileFrom(row),
);

// ───────────────────────────── M3-124 숨은 공통식을 치환해 자연수 순서쌍 세기 ─────────────────────────────

type HiddenRow = {
  tag: "xmy" | "axy";
  m: number;
  r1: number;
  r2: number;
  N: number;
  /** 넷째 보기에 «0 을 자연수로 셈»을 먼저 — 검토를 통과한 보기를 그대로 두려고(27 · 31 · 36) */
  zeroFirst?: true;
};
function hiddenFrom({ tag, m, r1, r2, N, zeroFirst }: HiddenRow): Built {
  const B = -(r1 + r2);
  const C = r1 * r2;
  const tt = tag === "xmy" ? `x-${m}y` : `${m}x-y`;
  // 자연수 순서쌍 — xmy: x = r + m y, axy: y = m x - r (나머지 하나를 lo..N 에서 돈다)
  const sols = (r: number, boundBoth = true, lo = 1) => {
    const out: number[] = [];
    for (let v = lo; v <= N; v += 1) {
      const other = tag === "xmy" ? r + m * v : m * v - r;
      if (other < lo) continue;
      if (boundBoth && other > N) continue;
      out.push(v);
    }
    return out;
  };
  const s1 = sols(r1);
  const s2 = sols(r2);
  if (s1.length === 0 || s2.length === 0)
    throw new Error(`순서쌍이 없는 경우: ${tag} ${r1} ${r2}`);
  const ans = s1.length + s2.length;
  const flip: Named = {
    name: "인수분해의 부호를 뒤집음",
    v: sols(-r1).length + sols(-r2).length,
  };
  const zero: Named = {
    name: "0 을 자연수로 셈",
    v: sols(r1, true, 0).length + sols(r2, true, 0).length,
  };
  const named: Named[] = [
    { name: "음수 근을 버림", v: s1.length },
    {
      name: "다른 문자의 범위를 안 봄",
      v: sols(r1, false).length + sols(r2, false).length,
    },
    { name: "양수 근을 버림", v: s2.length },
    ...(zeroFirst ? [zero, flip] : [flip, zero]),
  ];
  const expr =
    tag === "xmy"
      ? lin([
          [1, "x^{2}"],
          [-2 * m, "xy"],
          [m * m, "y^{2}"],
          [B, "x"],
          [-B * m, "y"],
          [C, ""],
        ])
      : lin([
          [m * m, "x^{2}"],
          [-2 * m, "xy"],
          [1, "y^{2}"],
          [B * m, "x"],
          [-B, "y"],
          [C, ""],
        ]);
  const v = tag === "xmy" ? "y" : "x";
  const caseLine = (r: number, s: number[]) => {
    const solved =
      tag === "xmy"
        ? `x=${lin([
            [m, "y"],
            [r, ""],
          ])}`
        : `y=${lin([
            [m, "x"],
            [-r, ""],
          ])}`;
    const other = tag === "xmy" ? "x" : "y";
    const found =
      s.length === 1
        ? `$${s[0]}$ 하나이다`
        : `${listTex(s)}의 $${s.length}$개이다`;
    return `$${tt}=${r}$, 즉 $${solved}$에서 $1\\le ${other}\\le ${N}$인 $${v}$는 ${found}.`;
  };
  // 문자를 맞바꾸면 xmy 는 axy 꼴이 된다(공통식의 부호가 바뀜) — 그 꼴로 맞춘 값.
  // 맞춘 값 하나와 그 경우의 개수가 같은 짝은 풀이의 절반이 같다(fix-mid2a 의 34 · 35).
  const normOf = (r: number) => (tag === "xmy" ? -r : r);
  const norm = [normOf(r1), normOf(r2)].sort((x, y) => x - y);
  return {
    key: `${m}|${norm.join(",")}|${N}`,
    distinct: [
      `case|${m}|${N}|${normOf(r1)}|${s1.length}`,
      `case|${m}|${N}|${normOf(r2)}|${s2.length}`,
    ],
    tag,
    answer: ans,
    named,
    core: ["음수 근을 버림", "인수분해의 부호를 뒤집음"],
    body: {
      content: `$x$, $y$가 $${N}$ 이하의 자연수일 때, 등식 $${expr}=0$을 만족하는 순서쌍 $(x,\\,y)$의 개수를 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$${expr}=(${tt})^{2}${term(B, `(${tt})`)}${term(C, "")}$이다.`,
        `$${tt}=t$로 놓으면 $t^{2}${term(B, "t")}${term(C, "")}=0$, $(t-${r1})(t+${-r2})=0$이므로 $t=${r1}$ 또는 $t=${r2}$이다.`,
        `$x$, $y$가 자연수여도 $${tt}$는 음수일 수 있으므로 두 값을 모두 쓴다.`,
        caseLine(r1, s1),
        caseLine(r2, s2),
        `따라서 순서쌍의 개수는 $${s1.length}+${s2.length}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { m, r1, r2, N },
    },
  };
}

const HIDDEN_ROWS: readonly HiddenRow[] = [
  { tag: "xmy", m: 3, r1: 6, r2: -3, N: 9 }, // 28
  { tag: "xmy", m: 3, r1: 5, r2: -7, N: 12, zeroFirst: true }, // 31
  { tag: "xmy", m: 2, r1: 2, r2: -6, N: 10 }, // 34
  { tag: "xmy", m: 3, r1: 4, r2: -7, N: 10, zeroFirst: true }, // 27
  // 32 — 검토는 «10 이하»만 바꾸라 했으나 그러면 27 과 꼴 · 범위 · 경우별 개수가 같아 다시 뽑았다
  { tag: "xmy", m: 3, r1: 2, r2: -5, N: 10 }, // 32 새 식
  { tag: "xmy", m: 3, r1: 1, r2: -9, N: 9 }, // 33
  { tag: "axy", m: 2, r1: 4, r2: -6, N: 9 }, // 30
  { tag: "axy", m: 3, r1: 8, r2: -4, N: 12, zeroFirst: true }, // 36
  { tag: "axy", m: 3, r1: 2, r2: -1, N: 10 }, // 26 새 범위
  { tag: "axy", m: 3, r1: 7, r2: -1, N: 8 }, // 29
  { tag: "axy", m: 2, r1: 3, r2: -5, N: 10 }, // 35 새 식
  { tag: "axy", m: 2, r1: 1, r2: -4, N: 9 }, // 25
];
export const HIDDEN_CATALOG = fixedCatalog(HIDDEN_ROWS, hiddenFrom);

// ───────────────────────────── M3-125 이차방정식의 근과 미정 계수 ─────────────────────────────

/** 008 — 이차항의 계수에 k. 한 근을 넣어 나온 k 가운데 이차항의 계수를 0 으로 만드는 값을 버린다. */
type ZeroRow = { a: number; be: number; r: number; b: number };
function zeroLeadFrom({ a, be, r, b }: ZeroRow): Built {
  const s = -(a + be) - r * r;
  const t = a * be + a * r * r - b * r;
  const u = be - a;
  const C = be * be + s * be + t;
  const v = -C / r; // (be−a)x²+bx+C = (x−r)(ux+v)
  if (u * r * r + b * r + C !== 0 || v - u * r !== b || v % u !== 0)
    throw new Error(`인수분해가 안 된다: ${a} ${be} ${r} ${b}`);
  const r2 = -v / u;
  const ans = be * r2;
  const named: Named[] = [
    { name: "주어진 근과 곱함", v: be * r },
    { name: "버려야 할 k 를 씀", v: a * r },
    { name: "다른 근의 부호", v: -ans },
    { name: "곱 대신 합", v: be + r2 },
  ];
  const kPart = lin([
    [1, "k^{2}"],
    [s, "k"],
    [t, ""],
  ]);
  const eq = `(k-${a})x^{2}${term(b, "x")}+${kPart}`;
  const kc1 = s + r * r;
  const kc0 = t - a * r * r + b * r;
  return {
    // k 에 대한 식이 같으면 풀이의 절반이 같다 — 일차항(b)만 다른 것은 같은 문항
    key: `z|${a}|${be}|${r}`,
    tag: "z",
    answer: ans,
    named,
    core: ["버려야 할 k 를 씀"],
    body: {
      content: `$x$에 대한 이차방정식 $${eq}=0$의 한 근이 $x=${r}$일 때, 상수 $k$의 값과 나머지 한 근의 곱을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$x=${r}$${eulReul(r)} 대입하여 정리하면 $${lin([
          [1, "k^{2}"],
          [kc1, "k"],
          [kc0, ""],
        ])}=0$, $(${factorTex(a, "k")})(${factorTex(be, "k")})=0$이므로 $k=${a}$ 또는 $k=${be}$이다.`,
        `$k=${a}$이면 $x^{2}$의 계수가 $0$이 되어 이차방정식이 아니므로 $k=${be}$이다.`,
        `이때 방정식은 $${lin([
          [u, "x^{2}"],
          [b, "x"],
          [C, ""],
        ])}=0$, 즉 $${factorParen(r)}(${lin([
          [u, "x"],
          [v, ""],
        ])})=0$이므로 나머지 한 근은 $x=${r2}$이다.`,
        `따라서 구하는 곱은 $${be}\\times ${pn(r2)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, k: be, r, b, r2 },
    },
  };
}

/** 009 — 첫 식의 한 근으로 계수와 다른 근을 구하고, 그 근을 둘째 식에 넣는다. */
type OtherRow = { r1: number; r2: number; d: number; e: number };
function otherRootFrom({ r1, r2, d, e }: OtherRow): Built {
  const c1 = r1 * r2;
  const a = -(r1 + r2);
  const bOf = (r: number) => -(d * r * r + e) / r;
  const b = bOf(r2);
  if (!Number.isInteger(b) || b === 0) throw new Error(`b 가 정수가 아니다`);
  const ans = a + b;
  const named: Named[] = [
    { name: "둘째 식에 주어진 근을 넣음", v: a + bOf(r1) },
    { name: "a 의 부호", v: -a + b },
    { name: "다른 근의 부호를 바꿔 넣음", v: a - b },
    { name: "두 식 모두 이항하며 부호를 틀림", v: -ans },
    { name: "d r² 의 부호만 틀림", v: a + (d * r2 * r2 - e) / r2 },
  ];
  const second = lin([
    [d, "x^{2}"],
    [1, "bx"],
    [e, ""],
  ]);
  return {
    key: `o|${r1}|${r2}|${d}|${e}`,
    tag: "o",
    answer: ans,
    named,
    core: ["둘째 식에 주어진 근을 넣음"],
    body: {
      content: `$x$에 대한 이차방정식 $x^{2}+ax${term(c1, "")}=0$의 한 근이 $x=${r1}$이고, 다른 한 근이 이차방정식 $${second}=0$의 근일 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$x=${r1}$${eulReul(r1)} 대입하면 $${pn(r1)}^{2}+${pn(r1)}a${term(c1, "")}=0$이므로 $a=${a}$이다.`,
        `$${lin([
          [1, "x^{2}"],
          [a, "x"],
          [c1, ""],
        ])}=0$에서 $${factorParen(r1)}${factorParen(r2)}=0$이므로 다른 한 근은 $x=${r2}$이다.`,
        `$x=${r2}$${eulReul(r2)} $${second}=0$에 대입하면 $${d === 1 ? "" : `${d}\\times `}${pn(r2)}^{2}${term(r2, "b")}${term(e, "")}=0$이므로 $b=${b}$이다.`,
        `따라서 $a+b=${a}+${pn(b)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { r1, r2, a, b, d, e },
    },
  };
}

/**
 * 053 — (px−k)² = m 의 한 근이 주어질 때 k 가 될 수 있는 모든 수의 **곱**.
 * 합으로 물으면 두 값의 합이 우변과 상관없이 2pr 로 정해져, 제곱근을 잘못 구해도 맞는다(fix-mid2a).
 */
type SquareRootRow = { p: number; r: number; sq: number };
function squareRootFrom({ p, r, sq }: SquareRootRow): Built {
  const m = sq * sq;
  const k1 = p * r - sq;
  const k2 = p * r + sq;
  const ans = k1 * k2;
  const named: Named[] = [
    { name: "제곱근을 ±m 으로", v: (p * r) ** 2 - m * m },
    { name: "곱 대신 합", v: k1 + k2 },
    { name: "양의 제곱근만(k 하나)", v: k1 },
    { name: "음의 제곱근만(k 하나)", v: k2 },
  ];
  const px = p === 1 ? "x" : `${p}x`;
  return {
    key: `s|${p}|${r}|${sq}`,
    tag: "s",
    answer: ans,
    named,
    core: ["제곱근을 ±m 으로"],
    body: {
      content: `$x$에 대한 이차방정식 $(${px}-k)^{2}=${m}$의 한 근이 $x=${r}$일 때, 상수 $k$의 값이 될 수 있는 모든 수의 곱을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$(${px}-k)^{2}=${m}$에서 $${px}-k=\\pm ${sq}$이다.`,
        `$x=${r}$이므로 $${p * r}-k=${sq}$ 또는 $${p * r}-k=-${sq}$이다.`,
        `따라서 $k=${k1}$ 또는 $k=${k2}$이고, 그 곱은 $${k1}\\times ${pn(k2)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, r, m, k1, k2 },
    },
  };
}

/** 061 — 한 근을 넣어 (m−r)(n−r)=K 로 바꾸고 약수로 자연수 순서쌍을 센다. */
type DivisorRow = { r: number; K: number };
function divisorPairFrom({ r, K }: DivisorRow): Built {
  const divs: number[] = [];
  for (let x = 1; x <= K; x += 1) if (K % x === 0) divs.push(x);
  const dK = divs.length;
  // 두 수가 모두 음수인 쌍 — 각각 1−r 이상이어야 m, n 이 자연수
  const neg = divs.filter((x) => x <= r - 1 && K / x <= r - 1);
  const P = neg.length;
  const ans = dK + P;
  const unordered = (xs: number[]) => xs.filter((x) => x <= K / x).length;
  const named: Named[] = [
    { name: "양수인 쌍만", v: dK },
    { name: "음수인 쌍을 모두", v: 2 * dK },
    { name: "음수인 쌍만", v: P },
    { name: "순서를 안 가리고 셈", v: unordered(divs) + unordered(neg) },
  ];
  return {
    key: `n|${r}|${K}`,
    tag: "n",
    answer: ans,
    named,
    core: ["양수인 쌍만"],
    body: {
      content: `$x$에 대한 이차방정식 $x^{2}-(m+n)x+mn-${K}=0$의 한 근이 $x=${r}$일 때, 자연수 $m$, $n$의 순서쌍 $(m,\\,n)$의 개수를 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$x=${r}$${eulReul(r)} 대입하면 $${r * r}-${r}(m+n)+mn-${K}=0$이므로 $(m-${r})(n-${r})=${K}$이다.`,
        `$m$, $n$이 자연수이므로 $m-${r}\\ge ${1 - r}$, $n-${r}\\ge ${1 - r}$이다.`,
        `두 수가 모두 양수인 경우는 $${K}$의 양의 약수마다 하나씩 $${dK}$개이고 모두 된다.`,
        `두 수가 모두 음수인 경우는 두 수가 모두 $${1 - r}$ 이상이어야 하므로 ${neg.map((x) => `$(${-x},\\,${-K / x})$`).join(", ")}의 $${P}$개이다.`,
        `따라서 순서쌍의 개수는 $${dK}+${P}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { r, K, dK, P },
    },
  };
}

/** 097 — 첫 식을 인수분해해 공통근의 후보 둘을 얻고, 각각을 둘째 식에 넣는다. */
type CommonRow = { p: number; c: number; k2: number; k3: number };
function commonRootFrom({ p, c, k2, k3 }: CommonRow): Built {
  const B = c + k2 + k3;
  const d = k2 * k3;
  const top = -(p * p + B * p + d);
  if (top % c !== 0) throw new Error(`k 가 정수가 아니다`);
  const k1 = top / c;
  const values = [...new Set([k1, k2, k3])].sort((x, y) => x - y);
  const ans = values.reduce((x, y) => x + y, 0);
  const named: Named[] = [
    { name: "겹친 값을 두 번 더함", v: k1 + k2 + k3 },
    { name: "x = p 인 경우만", v: k1 },
    { name: "x = −k 인 경우만", v: k2 + k3 },
    { name: "x = −k 인 경우의 한 값만(앞)", v: k1 + k2 },
    { name: "x = −k 인 경우의 한 값만(뒤)", v: k1 + k3 },
  ];
  const eq1 = `x^{2}+(k${term(-p, "")})x${term(-p, "k")}`;
  const eq2 = lin([
    [1, "x^{2}"],
    [B, "x"],
    [c, "k"],
    [d, ""],
  ]);
  const dup = values.length < 3;
  return {
    key: `c|${p}|${B}|${c}|${d}`,
    tag: "c",
    answer: ans,
    named,
    core: ["x = p 인 경우만", "x = −k 인 경우만"],
    body: {
      content: `두 이차방정식 $${eq1}=0$, $${eq2}=0$이 공통인 근을 가질 때, 상수 $k$의 값이 될 수 있는 모든 수의 합을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$${eq1}=0$에서 $(x${term(-p, "")})(x+k)=0$이므로 $x=${p}$ 또는 $x=-k$이다.`,
        `공통인 근이 $x=${p}$이면 둘째 식에 대입하여 $${lin([
          [c, "k"],
          [p * p + B * p + d, ""],
        ])}=0$, $k=${k1}$이다.`,
        `공통인 근이 $x=-k$이면 둘째 식에 대입하여 $${lin([
          [1, "k^{2}"],
          [c - B, "k"],
          [d, ""],
        ])}=0$, $(${factorTex(k2, "k")})(${factorTex(k3, "k")})=0$이므로 $k=${k2}$ 또는 $k=${k3}$이다.`,
        ...(dup ? [`$k=${k1}$은 두 경우에 모두 나오므로 한 번만 센다.`] : []),
        `따라서 $k$의 값은 ${values.map((x) => `$${x}$`).join(", ")}이고, 그 합은 $${ans}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, B, c, d, k1, k2, k3 },
    },
  };
}

type RootRow =
  | ({ kind: "z" } & ZeroRow)
  | ({ kind: "c" } & CommonRow)
  | ({ kind: "o" } & OtherRow)
  | ({ kind: "s" } & SquareRootRow)
  | ({ kind: "n" } & DivisorRow);
// 다섯 꼴 · 유형 상한 12 — 이차항의 계수를 버리는 꼴(008)과 공통근(097)을 셋씩
const ROOT_ROWS: readonly RootRow[] = [
  { kind: "z", a: 3, be: 7, r: 2, b: 4 }, // 48
  { kind: "z", a: 1, be: 2, r: -3, b: 4 }, // 38
  { kind: "z", a: 3, be: 4, r: -2, b: 3 }, // 42
  { kind: "c", p: 4, c: -2, k2: -5, k3: 6 }, // 40
  { kind: "c", p: 1, c: -2, k2: -3, k3: -5 }, // 43
  { kind: "c", p: 4, c: -3, k2: 3, k3: 2 }, // 39
  { kind: "o", r1: 3, r2: 6, d: 3, e: -12 }, // 46
  { kind: "o", r1: 6, r2: 1, d: 1, e: 7 }, // 45
  { kind: "s", p: 1, r: -1, sq: 5 }, // 44 곱으로
  { kind: "s", p: 2, r: 5, sq: 2 }, // 41 곱으로
  { kind: "n", r: 6, K: 12 }, // 37
  { kind: "n", r: 6, K: 15 }, // 47
];
export const ROOT_CATALOG = fixedCatalog(ROOT_ROWS, (row) => {
  switch (row.kind) {
    case "z":
      return zeroLeadFrom(row);
    case "c":
      return commonRootFrom(row);
    case "o":
      return otherRootFrom(row);
    case "s":
      return squareRootFrom(row);
    case "n":
      return divisorPairFrom(row);
  }
});

// ───────────────────────────── M3-126 근호 안의 값의 부호 ─────────────────────────────

/**
 * 006 — 한 식은 해가 없거나(none) 서로 다른 두 근을 갖고(two), 다른 식은 중근일 때 공통 상수 k.
 * 첫 식은 `x²+2px−k+s=0` — none 이면 k < s−p², two 이면 k > s−p² 이다.
 * 여섯 가운데 셋은 답이 양수 · 셋은 음수다 — 첫 조건을 안 보고 한쪽 부호만 고르면 셋만 맞는다(fix-mid2a).
 */
type NoneDoubleRow = {
  dir: "none" | "two";
  p: number;
  s: number;
  g: number;
  h: number;
};
function noneDoubleFrom({ dir, p, s: sOff, g, h }: NoneDoubleRow): Built {
  const root = Math.sqrt(g * h);
  if (!Number.isInteger(root)) throw new Error(`중근의 k 가 정수가 아니다`);
  const G = 2 * root;
  const L = sOff - p * p;
  const ok = (k: number) => (dir === "two" ? k > L : k < L);
  if (ok(G) === ok(-G)) throw new Error(`두 값이 모두 살거나 모두 죽는다`);
  const ans = ok(G) ? G : -G;
  const named: Named[] = [
    { name: "첫 식의 조건을 안 봄", v: -ans },
    { name: "4 를 빠뜨림", v: ans / 2 },
    { name: "첫 식의 경계를 답으로", v: L },
    { name: "4 를 빠뜨리고 조건도 안 봄", v: -ans / 2 },
  ];
  const A = `x^{2}${term(2 * p, "x")}-k${term(sOff, "")}`;
  const Bq = lin([
    [g, "x^{2}"],
    [1, "kx"],
    [h, ""],
  ]);
  const cmp = dir === "two" ? ">" : "<";
  const inner = `-k${term(sOff, "")}`;
  const gg = gcdInt(g, h);
  return {
    key: `nd|${G}|${L}`,
    // 첫 식(좌우 바꿈은 같은 식) · 둘째 식(전체의 배수는 같은 식)은 한 번씩만
    distinct: [`first|${Math.abs(p)}|${sOff}`, `second|${g / gg}|${h / gg}`],
    tag: "nd",
    answer: ans,
    named,
    core: ["첫 식의 조건을 안 봄"],
    body: {
      content: `$x$에 대한 이차방정식 $${A}=0$은 ${dir === "two" ? "서로 다른 두 근을 갖고" : "해가 없고"}, 이차방정식 $${Bq}=0$은 중근을 가질 때, 상수 $k$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        dir === "two"
          ? `$${A}=0$이 서로 다른 두 근을 가지려면 근의 공식에서 근호 안의 값 $b^{2}-4ac$가 양수여야 한다.`
          : `$${A}=0$이 해가 없으려면 근의 공식에서 근호 안의 값 $b^{2}-4ac$가 음수여야 한다.`,
        `$${pn(2 * p)}^{2}-4\\times 1\\times(${inner})${cmp}0$이므로 $k${cmp}${L}$이다.`,
        `$${Bq}=0$이 중근을 가지려면 $b^{2}-4ac=0$이어야 하므로 $k^{2}-4\\times ${g}\\times ${h}=0$, $k=\\pm ${G}$이다.`,
        `이 가운데 $k${cmp}${L}$인 것은 $k=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, s: sOff, g, h, L, dir: dir === "two" ? 1 : -1 },
    },
  };
}
function gcdInt(a: number, b: number): number {
  return b ? gcdInt(b, a % b) : Math.abs(a);
}

/** 050 — 계수의 관계식 c = pb+q 를 넣어 근호 안의 값을 b 하나로 쓰고 부호로 정수 b 를 센다. */
type RelationRow = {
  p: number;
  M: number;
  ask: "lt" | "le";
  /** 끝을 넘기거나 빼고 센 보기(정답 ±2)를 둔다 — 검토를 통과한 57 · 58 의 보기를 그대로 두려고 */
  ends?: true;
};
function relationFrom({ p, M: Mv, ask, ends }: RelationRow): Built {
  const qv = Mv - p * p;
  const D = (b: number) => b * b - 4 * (p * b + qv);
  const count = (f: (b: number) => boolean) => {
    let n = 0;
    for (let b = -60; b <= 60; b += 1) if (f(b)) n += 1;
    return n;
  };
  const four = 4 * Mv;
  let ww = 0;
  while (ask === "lt" ? (ww + 1) ** 2 < four : (ww + 1) ** 2 <= four) ww += 1;
  const ans = count((b) => (ask === "lt" ? D(b) < 0 : D(b) <= 0));
  const named: Named[] = [
    {
      name: "등호를 잘못 넣음",
      v: count((b) => (ask === "lt" ? D(b) <= 0 : D(b) < 0)),
    },
    {
      name: "4 를 빠뜨림",
      v: count((b) =>
        ask === "lt" ? b * b - (p * b + qv) < 0 : b * b - (p * b + qv) <= 0,
      ),
    },
    {
      name: "−4ac 의 부호",
      v: count((b) =>
        ask === "lt"
          ? b * b + 4 * (p * b + qv) < 0
          : b * b + 4 * (p * b + qv) <= 0,
      ),
    },
    {
      name: "양수인 b 만 셈",
      v: count((b) => b > 0 && (ask === "lt" ? D(b) < 0 : D(b) <= 0)),
    },
    ...(ends
      ? [
          { name: "끝을 하나씩 넘겨 셈", v: 2 * ww + 3 },
          { name: "끝의 두 수를 빼고 셈", v: 2 * ww - 1 },
        ]
      : []),
    { name: "제곱해서 작은 정수를 양수 쪽만", v: ww + 1 },
    { name: "끝값의 차를 개수로", v: 2 * ww },
  ].filter((x) => x.v > 0);
  const rel = lin([
    [p, "b"],
    [qv, ""],
  ]);
  const shift = term(-2 * p, "");
  const square = Number.isInteger(Math.sqrt(Mv));
  return {
    // 개수는 «제곱이 4M 보다 작은(이하인) 가장 큰 정수» 하나로 정해진다 — 그것이 같으면 같은 문항
    key: `rel|${ww}`,
    tag: "rel",
    answer: ans,
    named,
    // 우변이 제곱수이면 등호가 답을 가른다
    core: square ? ["등호를 잘못 넣음", "4 를 빠뜨림"] : ["4 를 빠뜨림"],
    body: {
      content: `$x$에 대한 이차방정식 $x^{2}+bx+c=0$에서 $c=${rel}$일 때, 이 이차방정식이 ${ask === "lt" ? "해를 갖지 않도록" : "서로 다른 두 근을 갖지 않도록"} 하는 정수 $b$의 개수를 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `근의 공식에서 근호 안의 값은 $b^{2}-4c=b^{2}-4(${rel})=${lin([
          [1, "b^{2}"],
          [-4 * p, "b"],
          [-4 * qv, ""],
        ])}=(b${shift})^{2}-${four}$이다.`,
        ask === "lt"
          ? `해를 갖지 않으려면 이 값이 음수여야 하므로 $(b${shift})^{2}<${four}$이다.`
          : `서로 다른 두 근을 갖지 않으려면 이 값이 $0$ 이하여야 하므로 $(b${shift})^{2}\\le ${four}$이다.`,
        `제곱이 $${four}$${ask === "lt" ? "보다 작은" : " 이하인"} 정수는 $-${ww}$부터 $${ww}$까지이므로 $${-ww}\\le b${shift}\\le ${ww}$, 즉 $${2 * p - ww}\\le b\\le ${2 * p + ww}$이다.`,
        `따라서 정수 $b$의 개수는 $${ans}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, q: qv, M: Mv, le: ask === "le" ? 1 : 0 },
    },
  };
}

type DiscRow =
  ({ kind: "nd" } & NoneDoubleRow) | ({ kind: "rel" } & RelationRow);
const DISC_ROWS: readonly DiscRow[] = [
  { kind: "nd", dir: "two", p: -1, s: 2, g: 1, h: 9 }, // 49 서로 다른 두 근으로
  { kind: "nd", dir: "two", p: 2, s: 5, g: 1, h: 1 }, // 56 서로 다른 두 근으로
  { kind: "nd", dir: "none", p: -3, s: 11, g: 4, h: 9 }, // 55 새 식
  { kind: "nd", dir: "two", p: 1, s: -4, g: 1, h: 16 }, // 60 서로 다른 두 근으로
  { kind: "nd", dir: "none", p: -2, s: 11, g: 2, h: 50 }, // 50 새 식
  { kind: "nd", dir: "none", p: 1, s: 4, g: 1, h: 4 }, // 54
  { kind: "rel", p: -1, M: 4, ask: "lt" }, // 51 우변이 제곱수로
  { kind: "rel", p: -2, M: 6, ask: "lt" }, // 52
  { kind: "rel", p: 3, M: 25, ask: "lt" }, // 59 우변이 제곱수로
  { kind: "rel", p: -2, M: 9, ask: "lt", ends: true }, // 57
  { kind: "rel", p: 2, M: 16, ask: "le", ends: true }, // 58
  { kind: "rel", p: 1, M: 2, ask: "lt" }, // 53
];
export const DISC_CATALOG = fixedCatalog(DISC_ROWS, (row) =>
  row.kind === "nd" ? noneDoubleFrom(row) : relationFrom(row),
);

// ───────────────────────────── M3-127 근으로 이차방정식 세우기 ─────────────────────────────

/**
 * 039 — 분수 꼴 무리수 근 (u+v√m)/(w+z√m) 을 유리화하고, 근호 부분의 부호만 바꾼 다른 한 근.
 * 분자가 곧 답이면 분모를 버려도 맞는다 — 분자와 답이 같은 줄은 서지 않는다(fix-mid2a).
 */
type ConjRow = { u: number; v: number; m: number; w: number; z: number };
type S = ReturnType<typeof surd>;
const valOf = (s: S) => (s.a + s.b * Math.sqrt(s.r)) / s.d;
function conjugateFrom({ u, v, m, w: dw, z }: ConjRow): Built {
  const e = dw * dw - z * z * m;
  // (u+v√m)/(w+z√m) = (u+v√m)(w−z√m)/e
  const rat = (uu: number, vv: number, ww: number, zz: number) =>
    surd(uu * ww - vv * zz * m, vv * ww - uu * zz, m, ww * ww - zz * zz * m);
  const alpha = rat(u, v, dw, z);
  const beta = surd(alpha.a, -alpha.b, m, alpha.d);
  const target = valOf(beta);
  const numer = surd(u, v, m);
  if (Math.abs(valOf(numer) - target) < 1e-9)
    throw new Error(`분자가 답과 같다: ${u} ${v} ${m}`);
  const gs: { name: string; s: S }[] = [
    { name: "유리화한 주어진 근을 그대로", s: alpha },
    {
      name: "유리수 부분의 부호를 바꿈",
      s: surd(-alpha.a, alpha.b, m, alpha.d),
    },
    { name: "분자의 근호 부분만 부호를 바꿈", s: rat(u, -v, dw, z) },
    { name: "분모의 근호 부분만 부호를 바꿈", s: rat(u, v, dw, -z) },
    {
      name: "두 부분의 부호를 모두 바꿈",
      s: surd(-alpha.a, -alpha.b, m, alpha.d),
    },
  ];
  const wrong: S[] = [];
  for (const g of gs) {
    const gv = valOf(g.s);
    if (Math.abs(gv - target) < 1e-9) continue;
    if (wrong.some((x) => Math.abs(valOf(x) - gv) < 1e-9)) continue;
    wrong.push(g.s);
    if (wrong.length === 4) break;
  }
  if (wrong.length < 4) throw new Error(`보기가 모자란다`);
  const at = hashOf([u, v, dw, z, m, 7], 5);
  const five = [...wrong];
  five.splice(at, 0, beta);
  const num = surdTex(numer);
  const den = surdTex(surd(dw, z, m));
  const conjDen = surdTex(surd(dw, -z, m));
  const given = `\\dfrac{${num}}{${den}}`;
  return {
    key: `conj|${alpha.a}|${Math.abs(alpha.b)}|${m}|${alpha.d}`,
    tag: "conj",
    answer: target,
    named: gs.map((g) => ({ name: g.name, v: valOf(g.s) })),
    core: ["유리화한 주어진 근을 그대로", "유리수 부분의 부호를 바꿈"],
    body: {
      content: [
        `계수가 모두 유리수인 $x$에 대한 이차방정식의 한 근이 $${given}$일 때, 다른 한 근은?`,
        ...five.map((g, i) => `${CHOICE_MARKS[i]} $${surdTex(g)}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: [
        `분모와 분자에 $${conjDen}$${eulReul(m)} 곱하면 $${given}=${
          e === 1
            ? `(${num})(${conjDen})`
            : e === -1
              ? `-(${num})(${conjDen})`
              : `\\dfrac{(${num})(${conjDen})}{${e}}`
        }=${surdTex(alpha)}$이다.`,
        `근의 공식에서 두 근은 $\\dfrac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}$이다.`,
        `$a$, $b$가 유리수이므로 $-\\dfrac{b}{2a}$는 유리수이고, 두 근은 근호가 붙은 부분의 부호만 다르다.`,
        `따라서 다른 한 근은 ${CHOICE_MARKS[at]} $${surdTex(beta)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { u, v, m, w: dw, z, at },
    },
  };
}

/**
 * 090 — 일차함수의 두 절편으로 기울기 · y절편을 구하고, 그 둘을 근으로 하는 이차방정식.
 * 기울기가 1 이면 p+q 가 −(x² 의 계수)로 정해져 절편을 바꿔 써도 맞는다 — 기울기 1 은 쓰지 않는다(fix-mid2a).
 */
type InterceptRow = { a: number; x0: number; L: number };
function interceptFrom({ a, x0, L }: InterceptRow): Built {
  const b = -a * x0;
  if (a === 1) throw new Error(`기울기가 1 이다`);
  const coef = (aa: number, bb: number, LL: number) => ({
    p: -LL * (aa + bb),
    q: LL * aa * bb,
  });
  const { p, q } = coef(a, b, L);
  const ans = p + q;
  const pq = (c: { p: number; q: number }) => c.p + c.q;
  // 두 절편을 바꿔 씀 — y절편을 x0, x절편을 b 로: 기울기 −x0/b
  const swapA = -x0 / b;
  const named: Named[] = [
    { name: "기울기의 부호", v: pq(coef(-a, b, L)) },
    { name: "x² 의 계수를 안 씀", v: pq(coef(a, b, 1)) },
    { name: "근의 부호를 바꿔 인수를 씀", v: -p + q },
    { name: "두 절편을 바꿔 씀", v: pq(coef(swapA, x0, L)) },
  ];
  const Lx = L === 1 ? "" : `${L}`;
  return {
    key: `icpt|${a}|${b}`,
    tag: "icpt",
    answer: ans,
    named,
    core: ["두 절편을 바꿔 씀", "근의 부호를 바꿔 인수를 씀"],
    body: {
      content: `일차함수 $y=ax+b$의 그래프의 $x$절편이 $${x0}$, $y$절편이 $${b}$이다. $a$, $b$를 두 근으로 하고 $x^{2}$의 계수가 $${L}$인 이차방정식을 $${Lx}x^{2}+px+q=0$이라 할 때, 상수 $p$, $q$에 대하여 $p+q$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$y$절편이 $${b}$이므로 $b=${b}$이다.`,
        `$x$절편이 $${x0}$이므로 $0=a\\times ${pn(x0)}${term(b, "")}$에서 $a=${a}$이다.`,
        `두 근이 $${a}$, $${b}$이고 $x^{2}$의 계수가 $${L}$이므로 이차방정식은 $${Lx}${factorParen(a)}${factorParen(b)}=0$이다.`,
        `전개하면 $${lin([
          [L, "x^{2}"],
          [p, "x"],
          [q, ""],
        ])}=0$이므로 $p=${p}$, $q=${q}$이다.`,
        `따라서 $p+q=${p}+${pn(q)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, x0, L, p, q },
    },
  };
}

type MakeEqRow =
  ({ kind: "conj" } & ConjRow) | ({ kind: "icpt" } & InterceptRow);
const MAKE_EQ_ROWS: readonly MakeEqRow[] = [
  { kind: "conj", u: 1, v: -1, m: 6, w: 5, z: 2 }, // 61
  { kind: "conj", u: 1, v: -2, m: 2, w: 3, z: 2 }, // 70 새 근
  { kind: "conj", u: 1, v: 1, m: 7, w: 8, z: 3 }, // 65 새 근
  { kind: "conj", u: -1, v: 3, m: 5, w: 2, z: 1 }, // 68
  { kind: "conj", u: -1, v: -1, m: 7, w: 3, z: 1 }, // 67
  { kind: "conj", u: -1, v: -2, m: 3, w: 2, z: 1 }, // 71
  { kind: "icpt", a: 2, x0: 3, L: 2 }, // 63 새 식
  { kind: "icpt", a: 4, x0: 3, L: 2 }, // 72
  { kind: "icpt", a: 3, x0: -5, L: 3 }, // 66
  { kind: "icpt", a: -3, x0: -6, L: 3 }, // 64
  { kind: "icpt", a: -2, x0: -4, L: 2 }, // 62
  { kind: "icpt", a: 2, x0: 5, L: 3 }, // 69 새 식
];
export const MAKE_EQ_CATALOG = fixedCatalog(MAKE_EQ_ROWS, (row) =>
  row.kind === "conj" ? conjugateFrom(row) : interceptFrom(row),
);

export const GAP2_MID_G: TypeEntry[] = [
  midGapEntry(
    "중3",
    "다항식의 곱셈",
    "M3-122",
    "완전제곱식의 전개와 부호 조건으로 정하는 계수",
    EXPAND_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "인수분해",
    "M3-123",
    "완전제곱식이 될 조건과 정사각형의 넓이",
    SQUARE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차방정식의 풀이",
    "M3-124",
    "숨은 공통식을 치환한 이차방정식과 자연수 순서쌍",
    HIDDEN_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차방정식의 풀이",
    "M3-125",
    "한 근이 주어진 이차방정식과 미정 계수",
    ROOT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차방정식의 근의 공식과 응용",
    "M3-126",
    "근의 공식에서 근호 안의 값의 부호와 미정 계수",
    DISC_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차방정식의 근의 공식과 응용",
    "M3-127",
    "무리수 근과 절편으로 세우는 이차방정식",
    MAKE_EQ_CATALOG.pick,
  ),
];
