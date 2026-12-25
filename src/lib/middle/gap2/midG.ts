/**
 * 중학 보강 4차 2차 — 중3-1 대수 첫 묶음 M3-122 ~ M3-127 (2026-12-25 · 총괄 처분표 수락 msg_a1bc99e5f5fa).
 *
 * 🔴 1차와 같은 틀: 유형마다 «답을 정하는 모양»의 열쇠로 서로 다른 문항 목록을 먼저 짓고(`gapCatalog`),
 *    생성기는 그 목록에서 고른다. 꼴마다 6묶음 · 유형마다 12묶음까지.
 * 🔴 오답은 적힌 실수를 끝까지 계산한 값이다. 핵심 실수로도 정답이 나오는 수는 버린다.
 * 🔴 중3 의 도구로만 푼다 — 근과 계수의 관계 공식은 쓰지 않는다(두 근으로 식을 세울 때는 인수의 곱을 전개한다).
 *    «판별식» 대신 «근의 공식에서 근호 안의 값 $b^{2}-4ac$»(은행의 중3 문항이 `$b^2-4ac$` 를 쓴다).
 *
 * 서술형은 여기서 내지 않는다 — 객관식 · 단답 검토 뒤 `examStudy/families/reasoning/gap4`.
 */
import {
  buildCatalog,
  type Candidate,
  catalogPicker,
} from "../../engine/gapCatalog";
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { surd, surdTex } from "../../high/numbers";
import { factorParen, factorTex, term } from "../../high/poly";
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { eulReul, eunNeun, iGa } from "../m2Josa";
import type { TypeEntry } from "../types";
import { midGapEntry, type MidGapBody } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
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
const signs = (lo: number, hi: number) => {
  const xs: number[] = [];
  for (let v = lo; v <= hi; v += 1) xs.push(v, -v);
  return xs;
};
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

type Wrong = { t: string; v: number };
const w = (v: number): Wrong => ({ t: `${v}`, v });

/**
 * 값이 서로 다른 오답 넷 — 앞에 둔 것(풀이에서 나오는 실수)부터 쓴다. 음수도 쓴다.
 * 정답보다 뚜렷이 큰 값(정답의 다섯 배와 60 가운데 큰 것을 넘는 값)은 풀지 않고 지워지므로 쓰지 않는다.
 */
function wrongs4(ans: number, list: readonly Wrong[]): string[] | null {
  const seen = [ans];
  const out: string[] = [];
  const cap = Math.max(60, 5 * Math.abs(ans));
  for (const x of list) {
    if (!Number.isFinite(x.v) || Math.abs(x.v) > cap) continue;
    if (seen.some((s) => Math.abs(s - x.v) < 1e-9)) continue;
    seen.push(x.v);
    out.push(M(x.t));
    if (out.length === 4) return out;
  }
  return null;
}

// ───────────────────────────── M3-122 완전제곱식의 전개와 부호 조건 ─────────────────────────────

/**
 * 조건은 언제나 «a 가 음수»가 되게 건다 — a>0 이면 제곱근의 양수를 먼저 고르는 버릇으로도 맞는다.
 * `neg` 는 a<0 을 바로, `b` 는 b 의 부호로(2ab 의 부호와 견주어야 a 의 부호가 나온다).
 */
function expandCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const a = intBetween(rng, 2, 6);
  const bAbs = intBetween(rng, 2, 7);
  if (gcd(a, bAbs) !== 1) return null;
  const tag = pick(rng, ["neg", "b"] as const);
  const A = -a;
  const B = pick(rng, [1, -1]) * bAbs;
  const P = a * a;
  const Q = 2 * A * B;
  const c = B * B;
  const ans = A + B + c;
  const w1 = -A - B + c; // ⑴ 제곱근의 양수를 골랐다(조건을 안 봄)
  const b2 = Q / A; // ⑵ 2ab 의 2 를 빠뜨림
  const w2 = A + b2 + b2 * b2;
  const w3 = A - B + c; // ⑶ b 를 구할 때 부호를 틀림
  const w4 = -A + B + c; // ⑷ a 만 양수로
  if ([w1, w2, w3].includes(ans)) return null;
  const distractors = wrongs4(ans, [w1, w3, w4, w2, ans + 2, ans - 2].map(w));
  if (!distractors) return null;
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
    key: `${a}|${bAbs}`,
    tag,
    body: {
      content: `상수 $a$, $b$, $c$에 대하여 $(ax+b)^{2}$을 전개한 식이 $${lin([
        [P, "x^{2}"],
        [Q, "x"],
        [1, "c"],
      ])}$이다. $${cond}$일 때, $a+b+c$의 값을 구하시오.`,
      answer: M(ans),
      distractors,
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

export const EXPAND_CATALOG = catalogPicker(() =>
  buildCatalog(expandCandidate, {
    seedBase: 2026122601,
    tries: 4000,
    quotas: { neg: 6, b: 6 },
  }),
);

// ───────────────────────────── M3-123 완전제곱식이 될 조건 ─────────────────────────────

/** 045 — 두 식이 모두 완전제곱식일 때 a+b 의 최솟값. 한 식은 ±, 다른 식은 값 하나. */
function squareMinCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const p = intBetween(rng, 1, 3);
  const qq = intBetween(rng, 1, 6);
  if (gcd(p, qq) !== 1 || p * qq === 1) return null;
  const S1 = 2 * p * qq;
  const where = pick(rng, ["const", "lead"] as const);
  const r = intBetween(rng, 2, 4);
  const s = intBetween(rng, 1, 5);
  if (gcd(r, s) !== 1) return null;
  const sg = pick(rng, [1, -1]);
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
  const w1 = S1 + b; // ⑴ ± 를 잊고 양수만
  const w2 = -S1 / 2 + b; // ⑵ 2 를 빠뜨림
  const w3 = -S1 + bWrong; // ⑶ 둘째 식의 실수
  if ([w1, w2, w3].includes(ans)) return null;
  const distractors = wrongs4(
    ans,
    [w1, w2, w3, S1 + bWrong, -S1 - b, ans + 1].map(w),
  );
  if (!distractors) return null;
  const pm = sg > 0 ? "+" : "-";
  const px = p === 1 ? "x" : `${p}x`;
  const secondLine =
    where === "const"
      ? `$${r * r}x^{2}=(${r}x)^{2}$이고 $2\\times ${r}x\\times ${s}=${2 * r * s}x$이므로 $${second}=(${r}x${pm}${s})^{2}$, 즉 $b=${s}^{2}=${b}$이다.`
      : `$${s * s}=${s}^{2}$이므로 $${second}=(\\sqrt{b}\\,x${pm}${s})^{2}$ 꼴이어야 하고, $2\\times\\sqrt{b}\\times ${s}=${2 * r * s}$에서 $\\sqrt{b}=${r}$, 즉 $b=${b}$이다.`;
  return {
    // 답을 정하는 것은 |a| 와 b — 첫 식이 달라도 둘이 같으면 같은 문항이다.
    key: `min|${S1}|${b}`,
    tag: "min",
    // 둘째 식은 한 번씩만(같은 둘째 식이면 b 가 같아 풀이의 절반이 겹친다)
    group: `${where}|${r}|${s}`,
    body: {
      content: `두 이차식 $${first}$, $${second}$${where === "const" ? "가" : iGa(s * s)} 모두 완전제곱식이 되도록 하는 상수 $a$, $b$에 대하여 $a+b$의 최솟값을 구하시오.`,
      answer: M(ans),
      distractors,
      solution: [
        `$${first}=(${px}\\pm ${qq})^{2}$ 꼴이어야 하므로 $a=\\pm 2\\times ${p}\\times ${qq}=\\pm ${S1}$이다.`,
        secondLine,
        `$a+b$는 $a=-${S1}$일 때 가장 작으므로 최솟값은 $-${S1}+${b}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, q: qq, r, s, S, b },
    },
  };
}

/** 036 — 넓이 x² · x · 1 인 조각으로 만든 정사각형의 넓이가 될 수 없는 것(완전제곱식이 아닌 것). */
function tileCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const pool: [number, number][] = [];
  for (let m = 1; m <= 3; m += 1)
    for (let n = 1; n <= 5; n += 1) if (gcd(m, n) === 1) pool.push([m, n]);
  const picked: [number, number][] = [];
  while (picked.length < 4) {
    const c = pick(rng, pool);
    if (!picked.some((x) => x[0] === c[0] && x[1] === c[1])) picked.push(c);
  }
  // 이차항 · 상수항은 제곱수인데 일차항이 어긋난 식 — 끝의 두 항만 보면 걸러지지 않는다.
  const m0 = intBetween(rng, 1, 3);
  const n0 = intBetween(rng, 2, 5);
  if (gcd(m0, n0) !== 1) return null;
  const d = pick(rng, [-2, -1, 1, 2]);
  const Qb = 2 * m0 * n0 + d;
  const bad = [m0 * m0, Qb, n0 * n0] as const;
  const polys = picked.map(([m, n]) => [m * m, 2 * m * n, n * n] as const);
  if (polys.some((x) => x[0] === bad[0] && x[1] === bad[1] && x[2] === bad[2]))
    return null;
  // 같은 이차항 · 상수항의 완전제곱식이 보기에 있으면 견주어 바로 지워진다 — 빼지 않으면 판단이 안 드러난다.
  if (polys.some((x) => x[0] === bad[0] && x[2] === bad[2])) return null;
  const at = hashOf([...bad, ...polys.flat()], 5);
  const five: (readonly [number, number, number])[] = [...polys];
  five.splice(at, 0, bad);
  const texOf = (x: readonly [number, number, number]) =>
    lin([
      [x[0], "x^{2}"],
      [x[1], "x"],
      [x[2], ""],
    ]);
  const sqOf = (x: readonly [number, number, number]) => {
    const m = Math.round(Math.sqrt(x[0]));
    const n = Math.round(Math.sqrt(x[2]));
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
    tag: "sq",
    body: {
      content: [
        `넓이가 각각 $x^{2}$, $x$, $1$인 세 종류의 직사각형 조각이 충분히 있다. 이 가운데 몇 개를 골라 겹치지 않게 빈틈없이 붙여서 정사각형 하나를 만들 때, 만든 정사각형의 넓이가 될 수 없는 것은?`,
        ...five.map((x, i) => `${CHOICE_MARKS[i]} $${texOf(x)}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: [
        `정사각형의 넓이는 (한 변의 길이)$^{2}$이므로 넓이를 나타낸 식은 $x$에 대한 일차식의 완전제곱식이어야 한다.`,
        ...reasons,
        `따라서 넓이가 될 수 없는 것은 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { P: bad[0], Q: bad[1], R: bad[2], at },
    },
  };
}
export const SQUARE_CATALOG = catalogPicker(() =>
  buildCatalog(
    (rng) =>
      pick(rng, ["min", "sq"] as const) === "min"
        ? squareMinCandidate(rng)
        : tileCandidate(rng),
    {
      seedBase: 2026122602,
      tries: 6000,
      quotas: { min: 6, sq: 6 },
      groupCap: 1,
    },
  ),
);

// ───────────────────────────── M3-124 숨은 공통식을 치환해 자연수 순서쌍 세기 ─────────────────────────────

function hiddenCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const tag = pick(rng, ["xmy", "axy"] as const);
  const m = intBetween(rng, 2, 3);
  const r1 = intBetween(rng, 1, 9);
  const r2 = -intBetween(rng, 1, 9);
  if (r1 === -r2) return null;
  const N = intBetween(rng, 8, 12);
  const B = -(r1 + r2);
  const C = r1 * r2;
  const tt = tag === "xmy" ? `x-${m}y` : `${m}x-y`;
  // 자연수 순서쌍 — xmy: x = r + m y, axy: y = m x - r (나머지 하나를 1..N 에서 돈다)
  const sols = (r: number, boundBoth = true) => {
    const out: number[] = [];
    for (let v = 1; v <= N; v += 1) {
      const other = tag === "xmy" ? r + m * v : m * v - r;
      if (other < 1) continue;
      if (boundBoth && other > N) continue;
      out.push(v);
    }
    return out;
  };
  const s1 = sols(r1);
  const s2 = sols(r2);
  if (s1.length === 0 || s2.length === 0) return null;
  const ans = s1.length + s2.length;
  const w1 = s1.length; // ⑴ x, y 가 자연수이니 공통식도 양수라 보고 음수 근을 버림
  const w2 = sols(r1, false).length + sols(r2, false).length; // ⑵ 다른 문자의 «N 이하»를 안 봄
  const w3 = s2.length;
  if ([w1, w2].includes(ans)) return null;
  const distractors = wrongs4(ans, [w1, w2, w3, ans + 1, ans - 1].map(w));
  if (!distractors) return null;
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
  return {
    key: `${tag}|${m}|${r1}|${r2}`,
    tag,
    body: {
      content: `$x$, $y$가 $${N}$ 이하의 자연수일 때, 등식 $${expr}=0$을 만족하는 순서쌍 $(x,\\,y)$의 개수를 구하시오.`,
      answer: M(ans),
      distractors,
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

export const HIDDEN_CATALOG = catalogPicker(() =>
  buildCatalog(hiddenCandidate, {
    seedBase: 2026122603,
    tries: 6000,
    quotas: { xmy: 6, axy: 6 },
  }),
);

// ───────────────────────────── M3-125 이차방정식의 근과 미정 계수 ─────────────────────────────

/** 008 — 이차항의 계수에 k. 한 근을 넣어 나온 k 가운데 이차항의 계수를 0 으로 만드는 값을 버린다. */
function zeroLeadCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const a = intBetween(rng, 1, 4);
  const be = pick(rng, signs(1, 7));
  if (be <= a) return null; // 남는 k 에서 이차항의 계수가 양수

  const r = pick(rng, signs(1, 3));
  const b = pick(rng, signs(1, 6));
  const s = -(a + be) - r * r;
  const t = a * be + a * r * r - b * r;
  if (Math.abs(s) > 20 || Math.abs(t) > 40 || t === 0) return null;
  const u = be - a;
  const C = be * be + s * be + t;
  if (C % r !== 0) return null;
  const v = -C / r; // (be−a)x²+bx+C = (x−r)(ux+v)
  if (u * r * r + b * r + C !== 0 || v - u * r !== b) return null;
  if (v === 0 || v % u !== 0) return null;
  const r2 = -v / u;
  if (r2 === r) return null;
  const ans = be * r2;
  const w1 = be * r; // ⑴ 주어진 근과 곱함
  const w2 = a * r; // ⑵ 버려야 할 k 를 씀
  const w3 = -ans; // ⑶ 다른 근의 부호
  const w4 = be + r2;
  if ([w1, w2].includes(ans)) return null;
  const distractors = wrongs4(ans, [w1, w2, w3, w4, ans + 1].map(w));
  if (!distractors) return null;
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
    body: {
      content: `$x$에 대한 이차방정식 $${eq}=0$의 한 근이 $x=${r}$일 때, 상수 $k$의 값과 다른 한 근의 곱을 구하시오.`,
      answer: M(ans),
      distractors,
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
        ])})=0$이므로 다른 한 근은 $x=${r2}$이다.`,
        `따라서 구하는 곱은 $${be}\\times ${pn(r2)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, k: be, r, b, r2 },
    },
  };
}

/** 009 — 첫 식의 한 근으로 계수와 다른 근을 구하고, 그 근을 둘째 식에 넣는다. */
function otherRootCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const r1 = pick(rng, signs(1, 6));
  const r2 = pick(rng, signs(1, 6));
  if (r1 === r2 || r1 === -r2) return null;
  const c1 = r1 * r2;
  const a = -(r1 + r2);
  const d = intBetween(rng, 1, 3);
  const e = pick(rng, signs(1, 12));
  const bOf = (r: number) => -(d * r * r + e) / r;
  const b = bOf(r2);
  if (!Number.isInteger(b) || b === 0) return null;
  const ans = a + b;
  const bR1 = bOf(r1); // ⑴ 둘째 식에 주어진 근을 넣음
  const w1 = a + bR1;
  const w2 = -a + b; // ⑵ a 의 부호
  const w3 = a - b; // ⑶ 다른 근의 부호를 바꿔 넣음
  if ([w1, w2, w3].includes(ans)) return null;
  const distractors = wrongs4(
    ans,
    [
      Number.isInteger(bR1) ? w(w1) : null,
      w(w2),
      w(w3),
      w(ans + 1),
      w(ans - 1),
    ].filter((x): x is Wrong => x !== null),
  );
  if (!distractors) return null;
  const second = lin([
    [d, "x^{2}"],
    [1, "bx"],
    [e, ""],
  ]);
  return {
    key: `o|${r1}|${r2}|${d}|${e}`,
    tag: "o",
    body: {
      content: `$x$에 대한 이차방정식 $x^{2}+ax${term(c1, "")}=0$의 한 근이 $x=${r1}$이고, 다른 한 근이 이차방정식 $${second}=0$의 근일 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
      answer: M(ans),
      distractors,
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

/** 053 — (px−k)² = m 의 한 근이 주어질 때 k 가 될 수 있는 모든 수의 합. */
function squareRootCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const p = intBetween(rng, 1, 3);
  const r = pick(rng, signs(1, 5));
  const sq = intBetween(rng, 2, 6);
  const m = sq * sq;
  const k1 = p * r - sq;
  const k2 = p * r + sq;
  const ans = k1 + k2;
  if (k1 === 0 || k2 === 0) return null;
  const w1 = k1; // ⑴ 양의 제곱근만
  const w2 = k2;
  const w3 = -ans; // ⑵ 부호를 거꾸로 옮김 (k = −pr ± …)
  const w4 = k1 * k2;
  if ([w1, w2, w3].includes(ans)) return null;
  const distractors = wrongs4(ans, [w1, w2, w3, w4, ans + 1].map(w));
  if (!distractors) return null;
  const px = p === 1 ? "x" : `${p}x`;
  return {
    key: `s|${p}|${r}|${sq}`,
    tag: "s",
    body: {
      content: `$x$에 대한 이차방정식 $(${px}-k)^{2}=${m}$의 한 근이 $x=${r}$일 때, 상수 $k$의 값이 될 수 있는 모든 수의 합을 구하시오.`,
      answer: M(ans),
      distractors,
      solution: [
        `$(${px}-k)^{2}=${m}$에서 $${px}-k=\\pm ${sq}$이다.`,
        `$x=${r}$이므로 $${p * r}-k=${sq}$ 또는 $${p * r}-k=-${sq}$이다.`,
        `따라서 $k=${k1}$ 또는 $k=${k2}$이고, 그 합은 $${k1}+${pn(k2)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, r, m, k1, k2 },
    },
  };
}

/** 061 — 한 근을 넣어 (m−r)(n−r)=K 로 바꾸고 약수로 자연수 순서쌍을 센다. */
function divisorPairCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const r = intBetween(rng, 2, 6);
  const K = intBetween(rng, 4, 30);
  const divs: number[] = [];
  for (let x = 1; x <= K; x += 1) if (K % x === 0) divs.push(x);
  const dK = divs.length;
  // 두 수가 모두 음수인 쌍 — 각각 1−r 이상이어야 m, n 이 자연수
  const neg = divs.filter((x) => x <= r - 1 && K / x <= r - 1);
  const P = neg.length;
  if (P === 0 || P >= dK) return null;
  const ans = dK + P;
  const w1 = dK; // ⑴ 양수인 쌍만
  const w2 = 2 * dK; // ⑵ 음수인 쌍을 모두
  const w3 = P;
  if ([w1, w2, w3].includes(ans)) return null;
  const distractors = wrongs4(ans, [w1, w2, w3, ans + 1, ans - 1].map(w));
  if (!distractors) return null;
  return {
    key: `n|${r}|${K}`,
    tag: "n",
    body: {
      content: `$x$에 대한 이차방정식 $x^{2}-(m+n)x+mn-${K}=0$의 한 근이 $x=${r}$일 때, 자연수 $m$, $n$의 순서쌍 $(m,\\,n)$의 개수를 구하시오.`,
      answer: M(ans),
      distractors,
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
function commonRootCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const p = pick(rng, signs(1, 4));
  const k2 = pick(rng, signs(1, 6));
  const k3 = pick(rng, signs(1, 6));
  if (k2 === k3) return null;
  const c = pick(rng, signs(1, 3));
  const B = c + k2 + k3;
  const d = k2 * k3;
  const top = -(p * p + B * p + d);
  if (top % c !== 0) return null;
  const k1 = top / c;
  const values = [...new Set([k1, k2, k3])].sort((x, y) => x - y);
  if (values.length < 2) return null;
  const ans = values.reduce((x, y) => x + y, 0);
  const w1 = k1; // ⑴ x = p 인 경우만
  const w2 = k2 + k3; // ⑵ x = −k 인 경우만
  const w3 = k1 + k2 + k3; // ⑶ 겹친 값을 두 번 더함 (겹치지 않으면 정답과 같아 건너뛴다)
  const w4 = k1 - (B + c); // ⑷ x = k 로 넣음
  if ([w1, w2].includes(ans)) return null;
  const distractors = wrongs4(ans, [w3, w1, w2, w4, ans + 1, ans - 1].map(w));
  if (!distractors) return null;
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
    body: {
      content: `두 이차방정식 $${eq1}=0$, $${eq2}=0$이 공통인 근을 가질 때, 상수 $k$의 값이 될 수 있는 모든 수의 합을 구하시오.`,
      answer: M(ans),
      distractors,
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

const ROOT_MAKERS = {
  z: zeroLeadCandidate,
  o: otherRootCandidate,
  s: squareRootCandidate,
  n: divisorPairCandidate,
  c: commonRootCandidate,
} as const;

export const ROOT_CATALOG = catalogPicker(() =>
  buildCatalog(
    (rng) => ROOT_MAKERS[pick(rng, ["z", "o", "s", "n", "c"] as const)](rng),
    {
      seedBase: 2026122604,
      tries: 20000,
      // 다섯 꼴 · 유형 상한 12 — 이차항의 계수를 버리는 꼴(008)과 공통근(097)을 셋씩
      quotas: { z: 3, c: 3, o: 2, s: 2, n: 2 },
    },
  ),
);

// ───────────────────────────── M3-126 근호 안의 값의 부호 ─────────────────────────────

/**
 * 006 — 한 식은 해가 없고 다른 식은 중근일 때 공통 상수 k.
 * 해가 없을 조건이 «k 가 어떤 수보다 크다»이면 답이 늘 양수라, 첫 식을 안 보고 양수를 골라도 맞는다 —
 * 그래서 «작다»(답이 음수)만 낸다.
 */
function noneDoubleCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const dir = "lt" as "gt" | "lt";
  const p = pick(rng, signs(1, 4));
  const g = intBetween(rng, 1, 3);
  const h = intBetween(rng, 1, 16);
  const root = Math.sqrt(g * h);
  if (!Number.isInteger(root)) return null;
  const G = 2 * root;
  const sOff = pick(rng, signs(1, 12));
  // gt: x²+2px+k+s=0 해 없음 ⟺ k > p²−s · lt: x²+2px−k+s=0 해 없음 ⟺ k < s−p²
  const L = dir === "gt" ? p * p - sOff : sOff - p * p;
  const ok = (k: number) => (dir === "gt" ? k > L : k < L);
  if (ok(G) === ok(-G)) return null;
  const ans = ok(G) ? G : -G;
  if (L === ans / 2 || L === 0) return null;
  const w1 = -ans; // ⑴ 해가 없을 조건을 안 봄
  const w2 = ans / 2; // ⑵ 4 를 빠뜨림
  const w3 = L; // ⑶ 해가 없을 조건의 경계(중근)를 답으로
  if ([w1, w2, w3].includes(ans)) return null;
  const distractors = wrongs4(ans, [w1, w2, w3, -ans / 2, ans * 2].map(w));
  if (!distractors) return null;
  const kTerm = dir === "gt" ? "+k" : "-k";
  const A = `x^{2}${term(2 * p, "x")}${kTerm}${term(sOff, "")}`;
  const Bq = lin([
    [g, "x^{2}"],
    [1, "kx"],
    [h, ""],
  ]);
  const cmp = dir === "gt" ? ">" : "<";
  const inner = dir === "gt" ? `k${term(sOff, "")}` : `-k${term(sOff, "")}`;
  return {
    key: `nd|${G}|${dir === "gt" ? L : -L}`,
    tag: "nd",
    // 중근을 갖는 식은 한 번씩만 — 같으면 ±G 까지 같은 풀이다
    group: `${g}|${h}`,
    body: {
      content: `$x$에 대한 이차방정식 $${A}=0$은 해가 없고, 이차방정식 $${Bq}=0$은 중근을 가질 때, 상수 $k$의 값을 구하시오.`,
      answer: M(ans),
      distractors,
      solution: [
        `$${A}=0$이 해가 없으려면 근의 공식에서 근호 안의 값 $b^{2}-4ac$가 음수여야 한다.`,
        `$${pn(2 * p)}^{2}-4\\times 1\\times(${inner})<0$이므로 $k${cmp}${L}$이다.`,
        `$${Bq}=0$이 중근을 가지려면 $b^{2}-4ac=0$이어야 하므로 $k^{2}-4\\times ${g}\\times ${h}=0$, $k=\\pm ${G}$이다.`,
        `이 가운데 $k${cmp}${L}$인 것은 $k=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, s: sOff, g, h, L, dir: dir === "gt" ? 1 : -1 },
    },
  };
}

/** 050 — 계수의 관계식 c = pb+q 를 넣어 근호 안의 값을 b 하나로 쓰고 부호로 정수 b 를 센다. */
function relationCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const p = pick(rng, signs(1, 4));
  const Mv = intBetween(rng, 1, 16);
  const qv = Mv - p * p;
  if (qv === 0) return null;
  const square = Number.isInteger(Math.sqrt(Mv));
  const ask = square ? pick(rng, ["lt", "le"] as const) : "lt";
  const D = (b: number) => b * b - 4 * (p * b + qv);
  const count = (f: (b: number) => boolean) => {
    let n = 0;
    for (let b = -60; b <= 60; b += 1) if (f(b)) n += 1;
    return n;
  };
  const ans = count((b) => (ask === "lt" ? D(b) < 0 : D(b) <= 0));
  const w1 = count((b) => (ask === "lt" ? D(b) <= 0 : D(b) < 0)); // ⑴ 등호
  const w2 = count((b) =>
    ask === "lt" ? b * b - (p * b + qv) < 0 : b * b - (p * b + qv) <= 0,
  ); // ⑵ 4 를 빠뜨림
  const w3 = count((b) =>
    ask === "lt" ? b * b + 4 * (p * b + qv) < 0 : b * b + 4 * (p * b + qv) <= 0,
  ); // ⑶ −4ac 의 부호
  const w4 = count((b) => b > 0 && (ask === "lt" ? D(b) < 0 : D(b) <= 0));
  if (square && w1 === ans) return null;
  if ([w2].includes(ans)) return null;
  const distractors = wrongs4(
    ans,
    [w1, w2, w3, w4, ans + 2, ans - 2].filter((x) => x > 0).map(w),
  );
  if (!distractors) return null;
  const rel = lin([
    [p, "b"],
    [qv, ""],
  ]);
  const four = 4 * Mv;
  let ww = 0;
  while (ask === "lt" ? (ww + 1) ** 2 < four : (ww + 1) ** 2 <= four) ww += 1;
  const shift = term(-2 * p, "");
  return {
    // 개수는 «제곱이 4M 보다 작은(이하인) 가장 큰 정수» 하나로 정해진다 — 그것이 같으면 같은 문항
    key: `rel|${ww}`,
    tag: "rel",
    body: {
      content: `$x$에 대한 이차방정식 $x^{2}+bx+c=0$에서 $c=${rel}$일 때, 이 이차방정식이 ${ask === "lt" ? "해를 갖지 않도록" : "서로 다른 두 근을 갖지 않도록"} 하는 정수 $b$의 개수를 구하시오.`,
      answer: M(ans),
      distractors,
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

export const DISC_CATALOG = catalogPicker(() =>
  buildCatalog(
    (rng) =>
      pick(rng, ["nd", "rel"] as const) === "nd"
        ? noneDoubleCandidate(rng)
        : relationCandidate(rng),
    {
      seedBase: 2026122605,
      tries: 8000,
      quotas: { nd: 6, rel: 6 },
      groupCap: 1,
    },
  ),
);

// ───────────────────────────── M3-127 근으로 이차방정식 세우기 ─────────────────────────────

/** 분모를 유리화하는 짝 — w²−z²m = e (작은 수). */
const DENS = [
  { m: 2, w: 3, z: 2 },
  { m: 2, w: 1, z: 1 },
  { m: 3, w: 2, z: 1 },
  { m: 5, w: 2, z: 1 },
  { m: 5, w: 3, z: 1 },
  { m: 6, w: 5, z: 2 },
  { m: 7, w: 3, z: 1 },
  { m: 7, w: 8, z: 3 },
] as const;

/** 039 — 분수 꼴 무리수 근을 유리화하고, 근호 부분의 부호만 바꾼 다른 한 근. */
function conjugateCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const { m, w: dw, z } = pick(rng, DENS);
  const e = dw * dw - z * z * m;
  const u = pick(rng, [0, ...signs(1, 4)]);
  const v = pick(rng, signs(1, 3));
  // (u+v√m)/(w+z√m) = (u+v√m)(w−z√m)/e
  const rat = (uu: number, vv: number, ww: number, zz: number) =>
    surd(uu * ww - vv * zz * m, vv * ww - uu * zz, m, ww * ww - zz * zz * m);
  const alpha = rat(u, v, dw, z);
  if (alpha.b === 0) return null;
  const beta = surd(alpha.a, -alpha.b, m, alpha.d);
  const val = (s: ReturnType<typeof surd>) =>
    (s.a + s.b * Math.sqrt(s.r)) / s.d;
  const g1 = alpha; // ⑴ 유리화한 주어진 근을 그대로
  const g2 = surd(-alpha.a, alpha.b, m, alpha.d); // ⑵ 유리수 부분의 부호를 바꿈
  const g3 = rat(u, -v, dw, z); // ⑶ 분자의 근호 부분만 부호를 바꿈
  const g4 = rat(u, v, dw, -z); // ⑷ 분모의 근호 부분만 부호를 바꿈
  const g5 = surd(-alpha.a, -alpha.b, m, alpha.d);
  const target = val(beta);
  const wrong: ReturnType<typeof surd>[] = [];
  for (const g of [g1, g2, g3, g4, g5]) {
    const gv = val(g);
    if (Math.abs(gv - target) < 1e-9) continue;
    if (wrong.some((x) => Math.abs(val(x) - gv) < 1e-9)) continue;
    wrong.push(g);
    if (wrong.length === 4) break;
  }
  if (wrong.length < 4) return null;
  if ([g1, g2].some((g) => Math.abs(val(g) - target) < 1e-9)) return null;
  if (Math.max(Math.abs(alpha.a), Math.abs(alpha.b)) > 30) return null;
  const at = hashOf([u, v, dw, z, m, 7], 5);
  const five = [...wrong];
  five.splice(at, 0, beta);
  const num = surdTex(surd(u, v, m));
  const den = surdTex(surd(dw, z, m));
  const conjDen = surdTex(surd(dw, -z, m));
  const given = `\\dfrac{${num}}{${den}}`;
  return {
    key: `conj|${alpha.a}|${Math.abs(alpha.b)}|${m}|${alpha.d}`,
    tag: "conj",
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
        `근의 공식에서 두 근은 $\\dfrac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}$이므로, 계수가 모두 유리수이면 두 근은 근호가 붙은 부분의 부호만 다르다.`,
        `따라서 다른 한 근은 ${CHOICE_MARKS[at]} $${surdTex(beta)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { u, v, m, w: dw, z, at },
    },
  };
}

/** 090 — 일차함수의 두 절편으로 기울기 · y절편을 구하고, 그 둘을 근으로 하는 이차방정식. */
function interceptCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const a = pick(rng, signs(1, 4));
  const x0 = pick(rng, signs(1, 6));
  const b = -a * x0;
  if (a === b) return null;
  const L = intBetween(rng, 1, 3);
  const coef = (aa: number, bb: number, LL: number) => ({
    p: -LL * (aa + bb),
    q: LL * aa * bb,
  });
  const { p, q } = coef(a, b, L);
  const ans = p + q;
  const m1 = coef(-a, b, L); // ⑴ 기울기의 부호
  const m2 = coef(a, b, 1); // ⑵ x² 의 계수를 안 씀
  const m4 = { p: -p, q }; // ⑶ 전개에서 일차항의 부호
  const w1 = m1.p + m1.q;
  const w2 = m2.p + m2.q;
  const w3 = m4.p + m4.q;
  if ([w1, w2, w3].includes(ans)) return null;
  const distractors = wrongs4(ans, [w1, w2, w3, ans + 1, ans - 1].map(w));
  if (!distractors) return null;
  const Lx = L === 1 ? "" : `${L}`;
  return {
    key: `icpt|${a}|${b}`,
    tag: "icpt",
    body: {
      content: `일차함수 $y=ax+b$의 그래프의 $x$절편이 $${x0}$, $y$절편이 $${b}$이다. $a$, $b$를 두 근으로 하고 $x^{2}$의 계수가 $${L}$인 이차방정식을 $${Lx}x^{2}+px+q=0$이라 할 때, 상수 $p$, $q$에 대하여 $p+q$의 값을 구하시오.`,
      answer: M(ans),
      distractors,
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

export const MAKE_EQ_CATALOG = catalogPicker(() =>
  buildCatalog(
    (rng) =>
      pick(rng, ["conj", "icpt"] as const) === "conj"
        ? conjugateCandidate(rng)
        : interceptCandidate(rng),
    {
      seedBase: 2026122606,
      tries: 8000,
      quotas: { conj: 6, icpt: 6 },
    },
  ),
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
