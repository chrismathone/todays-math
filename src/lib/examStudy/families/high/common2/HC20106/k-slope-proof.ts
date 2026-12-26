/**
 * 6-14 k 꼴 직선이 선분과 만나는 k 의 범위 — 기울기로, 과정 (심화상 · 서술형 · 그림 없음). 설계 §2 · ★ HC10223.
 *
 * 묶음 E «k 꼴 직선과 선분». 판단 셋이 얽힌다: ① 정점과 두 끝점까지의 기울기로 선분과 만나는 직선의 기울기의 범위를 정한다
 * (두 끝점이 정점의 양쪽이면 범위는 바깥이고 세로선도 만난다) ② 직선의 기울기를 k 의 분수식으로 놓고 분모의 부호로 경우를
 * 나누어 부등식을 푼다 ③ 분모가 0 이 되는 k(세로선)가 답에 드는지 본다 — 나타내지 못하는 직선의 기울기가 범위 안이면 k 의 범위가
 * 두 구간으로 갈린다.
 * 갈래: k 의 범위가 두 값 사이 / 두 값의 바깥 / 세로선이 되는 k 가 답에 듦(두 끝점이 정점의 양쪽).
 * 채점: 기준 1 기울기의 범위(2) · 기준 2 기울기를 k 의 식으로 놓고 분모가 양수인 경우(2) · 기준 3 분모가 음수인 경우와
 * 세로선(2) · 답(1).
 * 기울기의 식은 분모의 k 의 계수가 양수가 되게 정리한다 — 음의 부호가 겹치지 않는다(총괄 HC20106e 7). 경우 · 흔한 실수의 범위도
 * 그 식으로 셈한다. 발문은 «기울기를 이용하여»를 쓰지 않는다(곱으로 푼 풀이도 바른 풀이다).
 * 다른 풀이: 두 끝점을 넣은 좌변의 값의 곱이 0 이하인 k 를 구하는 풀이(6-13 의 길)는 모든 기준에서 인정한다.
 * 흔한 실수(끝까지 계산): 기울기를 x좌표의 차 / y좌표의 차로 뒤집음(기준 1) · 기울기의 식의 부호를 틀림(기준 2) · 분모가 음수인데
 * 부등호의 방향을 그대로 둠(기준 3) — 그 실수의 답이 정답과 같으면 거른다.
 * 검산(`check`)은 기울기를 쓰지 않는다: 6-13 처럼 두 끝점을 지나는 k 와 그 사이 · 바깥의 k 에서 선분과 만나는지를 본다.
 * 같은 수: 묶음 E 의 열쇠(`ke:` — 6-13 과 직선 쌍이 겹치지 않는다).
 */
import { E, res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import {
  NORMALS,
  close,
  denOf,
  dirKey,
  ft,
  kLineText,
  lineText,
  pick,
  poly,
  scrub,
  span,
} from "./kit";
import { kBad, kParts, type KArgs } from "./k-segment-range";
import { num, q as qn, qat, qmeet, qtex, splitK, type QPt } from "./read";

const KEY = "k-slope-proof";
type Args = KArgs;
const BRANCH = [
  "두 값 사이",
  "두 값의 바깥",
  "세로선이 되는 k 가 답에 듦",
] as const;

/* ── 구간 셈(실수의 부분집합을 닫힘 · 열림이 붙은 구간의 합으로) ───────────────────── */
type I = { lo: number; hi: number; lc: boolean; hc: boolean };
type KSet = I[];
const ALL: KSet = [{ lo: -Infinity, hi: Infinity, lc: false, hc: false }];
const empty = (i: I) => i.lo > i.hi || (close(i.lo, i.hi) && !(i.lc && i.hc));
function norm(s: KSet): KSet {
  const xs = s
    .filter((i) => !empty(i))
    .sort((x, y) => x.lo - y.lo || Number(y.lc) - Number(x.lc));
  const out: KSet = [];
  for (const i of xs) {
    const last = out[out.length - 1];
    if (
      last &&
      (i.lo < last.hi - 1e-9 || (close(i.lo, last.hi) && (i.lc || last.hc)))
    ) {
      if (i.hi > last.hi + 1e-9 || i.hi === Infinity) {
        last.hi = i.hi;
        last.hc = i.hc;
      } else if (close(i.hi, last.hi)) last.hc = last.hc || i.hc;
    } else out.push({ ...i });
  }
  return out;
}
const union = (...ss: KSet[]) => norm(ss.flat());
function inter(a: KSet, b: KSet): KSet {
  const out: KSet = [];
  for (const x of a)
    for (const y of b) {
      const lo = Math.max(x.lo, y.lo);
      const hi = Math.min(x.hi, y.hi);
      const lc = close(x.lo, y.lo) ? x.lc && y.lc : x.lo > y.lo ? x.lc : y.lc;
      const hc = close(x.hi, y.hi) ? x.hc && y.hc : x.hi < y.hi ? x.hc : y.hc;
      out.push({ lo, hi, lc, hc });
    }
  return norm(out);
}
const sameSet = (a: KSet, b: KSet) =>
  a.length === b.length &&
  a.every((x, i) => {
    const y = b[i]!;
    const end = (u: number, w: number) =>
      Number.isFinite(u) ? close(u, w) : u === w;
    return end(x.lo, y.lo) && end(x.hi, y.hi) && x.lc === y.lc && x.hc === y.hc;
  });
/** c·k ≥ d (ge) 또는 c·k ≤ d 의 해 */
function half(c: number, d: number, ge: boolean): KSet {
  if (close(c, 0)) return (ge ? 0 >= d - 1e-9 : 0 <= d + 1e-9) ? ALL : [];
  const r = d / c;
  return c > 0 === ge
    ? [{ lo: r, hi: Infinity, lc: true, hc: false }]
    : [{ lo: -Infinity, hi: r, lc: false, hc: true }];
}
function setText(s: KSet, v = "k"): string {
  if (!s.length) return "";
  return s
    .map((i) => {
      const L = Number.isFinite(i.lo)
        ? `${ft(i.lo)}${i.lc ? "\\le " : "<"}`
        : "";
      const H = Number.isFinite(i.hi)
        ? `${i.hc ? "\\le " : "<"}${ft(i.hi)}`
        : "";
      if (L && H && close(i.lo, i.hi)) return `$${v}=${ft(i.lo)}$`;
      if (!L && !H) return "모든 실수";
      return L && H
        ? `$${L}${v}${H}$`
        : L
          ? `$${v}${i.lc ? "\\ge " : ">"}${ft(i.lo)}$`
          : `$${v}${H}$`;
    })
    .join(" 또는 ");
}

/* ── 문항의 셈 ─────────────────────────────────────────────────────────────── */
type Slip = { invert?: boolean; noMinus?: boolean; noFlip?: boolean };

function parts(...a: Args) {
  const k = kParts(...a);
  const { F, A, B, P1, P2 } = k;
  const [p] = F;
  const slope = (X: Pt, inv = false) =>
    inv ? (X[0] - F[0]) / (X[1] - F[1]) : (X[1] - F[1]) / (X[0] - F[0]);
  const across = (P1[0] - p) * (P2[0] - p) < 0;
  const [a0, b0] = [A[0], A[1]];
  const [u, v] = [B[0], B[1]];
  const kv = -b0 / v;
  // 기울기 m = −(uk+a0)/(vk+b0) 를 분모의 k 의 계수가 양수인 꼴 N/D 로: v>0 이면 N=−(uk+a0), v<0 이면 분모 · 분자에 −1 을 곱한다
  const [nk, n0, dk, d0] = v > 0 ? [-u, -a0, v, b0] : [u, a0, -v, -b0];
  /** 기울기의 범위 S 를 만족하는 k(분모 부호 σ 의 경우 안) */
  const solve = (sigma: 1 | -1, slip: Slip = {}) => {
    const s = [slope(P1, slip.invert), slope(P2, slip.invert)];
    const [lo, hi] = [Math.min(...s), Math.max(...s)];
    // m = N/D 와 s 를 견준다: m ≥ s ⇔ N ≥ sD (D>0) — (nk−s·dk)k ≥ s·d0−n0. 부호를 틀리면 m = −N/D
    const cond = (sv: number, ge: boolean) => {
      const geEff = sigma > 0 || slip.noFlip ? ge : !ge;
      return slip.noMinus
        ? half(-nk - sv * dk, sv * d0 + n0, geEff)
        : half(nk - sv * dk, sv * d0 - n0, geEff);
    };
    const region: KSet =
      sigma > 0
        ? [{ lo: kv, hi: Infinity, lc: false, hc: false }]
        : [{ lo: -Infinity, hi: kv, lc: false, hc: false }];
    const inS = across
      ? union(cond(lo, false), cond(hi, true))
      : inter(cond(lo, true), cond(hi, false));
    return { lo, hi, sol: inter(inS, region), cond };
  };
  const plusCase = solve(1);
  const minusCase = solve(-1);
  const vertical: KSet = across ? [{ lo: kv, hi: kv, lc: true, hc: true }] : [];
  const sol = union(plusCase.sol, minusCase.sol, vertical);
  const truth: KSet = k.split
    ? [
        { lo: -Infinity, hi: k.lo, lc: false, hc: true },
        { lo: k.hi, hi: Infinity, lc: true, hc: false },
      ]
    : [{ lo: k.lo, hi: k.hi, lc: true, hc: true }];
  const branch = across ? 2 : k.split ? 1 : 0;
  return {
    ...k,
    across,
    kv,
    u,
    v,
    a0,
    b0,
    nk,
    n0,
    dk,
    d0,
    plusCase,
    minusCase,
    vertical,
    sol,
    truth,
    branch,
    slope,
    solve,
  };
}

/** 흔한 실수의 최종 답(끝까지 계산) */
function slips(...a: Args) {
  const P = parts(...a);
  const all = (slip: Slip) =>
    union(P.solve(1, slip).sol, P.solve(-1, slip).sol, P.vertical);
  return {
    invert: all({ invert: true }),
    noMinus: all({ noMinus: true }),
    noFlip: union(
      P.plusCase.sol,
      P.solve(-1, { noFlip: true }).sol,
      P.vertical,
    ),
  };
}

function bad(...a: Args): string | false {
  const base = kBad(...a);
  if (base) return base;
  const P = parts(...a);
  const [s1, s2] = [P.slope(P.P1), P.slope(P.P2)];
  if (P.P1[0] === P.F[0] || P.P2[0] === P.F[0])
    return "끝점이 정점의 바로 위 · 아래다";
  if (![s1, s2].every((s) => denOf(s) <= 3 && Math.abs(s) <= 6))
    return "기울기가 복잡하다";
  if (denOf(P.kv) > 3) return "세로선이 되는 k 가 복잡하다";
  if (!sameSet(P.sol, P.truth))
    return "기울기로 푼 해가 끝점으로 푼 해와 다르다";
  if (!P.plusCase.sol.length || !P.minusCase.sol.length)
    return "한 경우의 해가 없다(두 경우를 나누는 판단이 답에 닿지 않는다)";
  const S = slips(...a);
  if (Object.values(S).some((s) => sameSet(s, P.truth) || !s.length))
    return "흔한 실수대로 해도 정답이거나 해가 없다";
  const ends = [...P.plusCase.sol, ...P.minusCase.sol]
    .flatMap((i) => [i.lo, i.hi])
    .filter(Number.isFinite);
  if (!ends.every((v) => denOf(v) <= 3 && Math.abs(v) <= 8))
    return "경우의 해가 복잡하다";
  return false;
}

/** 섞는 수(6-13 과 다른 씨) */
const mix = (xs: readonly number[]) =>
  xs.reduce((h, x) => Math.imul(h ^ (x + 131), 2246822519) >>> 0, 3266489917);

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
      for (const n of NORMALS)
        for (const m of NORMALS) {
          if (n[0] * m[1] - m[0] * n[1] === 0) continue;
          for (const x1 of span(-4, 4))
            for (const y1 of span(-4, 4))
              for (const x2 of span(x1, 4))
                for (const y2 of span(-4, 4)) {
                  const a: Args = [
                    p,
                    q,
                    n[0],
                    n[1],
                    m[0],
                    m[1],
                    x1,
                    y1,
                    x2,
                    y2,
                  ];
                  if (mix(a) % 17) continue;
                  yield a;
                }
        }
    }
}
/**
 * 검토를 지난 여섯의 조건(총괄 HC20106e 7 — 글만 바꾼다). 처음에는 후보를 갈래마다 씨앗으로 섞어 골랐다(183f1780e).
 */
const KEEP: Args[] = [
  [-2, -1, 1, 3, 2, 1, -4, 0, -3, 4],
  [3, 1, 2, -3, 2, -1, 2, 0, 4, -1],
  [-2, -3, 1, 2, 1, -2, -1, -4, -1, -1],
  [-1, 3, 3, -1, 1, -1, -2, -2, 2, -3],
  [2, 1, 2, 3, 2, -3, -4, -1, -1, -3],
  [2, -3, 3, -1, 2, -1, 0, -1, 3, 2],
];
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [0, 1, 2].flatMap((s) =>
    pick(
      ok.filter((a) => parts(...a).branch === s),
      `${KEY}:${BRANCH[s]}`,
      1000,
    ),
  ));
};

export const kSlopeProof = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "k 꼴 직선이 선분과 만나는 k의 값의 범위 — 기울기로, 과정",
  ability: "reasoning",
  plan: "정점과 두 끝점까지의 기울기로 선분과 만나는 직선의 기울기의 범위를 정하고, 직선의 기울기를 k의 분수식으로 놓아 분모의 부호로 경우를 나누어 부등식을 푼 뒤, 분모가 0이 되는 k의 직선이 선분과 만나는지 보아 합친다.",
  why: "기울기의 범위를 정하는 판단, 분모의 부호로 경우를 나누어 부등호의 방향을 정하는 판단, 기울기가 없는 직선과 나타내지 못하는 직선을 따로 보는 판단이 얽힌다.",
  concepts: [2, 3],
  pre: [],
  bundle: "k 꼴 직선과 선분",
  prompt: `두 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$에 대하여 직선 $@=0$이 선분 $\\overline{\\mathrm{AB}}$와 만나도록 하는 실수 $k$의 값의 범위를 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "교점은 좌표가 0 이 아니고 절댓값이 서로 다른 -3 ~ 3 의 정수. 두 식은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수. 끝점은 -4 ~ 4 의 정수이고 정점과 x좌표가 다르다",
    when: "6-13 의 조건에 더해, 두 끝점까지의 기울기는 분모 3 이하 · 절댓값 6 이하, 세로선이 되는 k 는 분모 3 이하. 분모가 양수인 경우 · 음수인 경우 모두 해가 있다. 흔한 실수 셋의 답은 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "기울기 · k 의 분모 3 이하, 경우의 해의 끝은 절댓값 8 이하",
    each: () => KEEP.filter((a) => all().some((b) => b.join() === a.join())),
    test: (...a) => bad(...a),
    twin: (p, q) => [`F:${p},${q}`],
    same: (...a) => {
      const { A, B } = kParts(...a);
      return [`ke:${dirKey([A, B])}`];
    },
    count: 6,
    drop: (...a) => {
      // 묶음의 바탕(6-13)에서 더해지는 판단(분모의 부호)을 빼면: 분모를 양수로 보고 곱한 해
      const P = parts(...a);
      return setText(
        union(P.plusCase.sol, P.solve(-1, { noFlip: true }).sol, P.vertical),
      );
    },
    audit(...a) {
      const P = parts(...a);
      // 다른 길: 경우마다 해의 안쪽 k 를 하나 골라 그 직선의 기울기가 범위 안인지 본다
      for (const c of [P.plusCase, P.minusCase])
        for (const i of c.sol) {
          const k =
            Number.isFinite(i.lo) && Number.isFinite(i.hi)
              ? (i.lo + i.hi) / 2
              : Number.isFinite(i.lo)
                ? i.lo + 1
                : i.hi - 1;
          const m = -(P.a0 + P.u * k) / (P.b0 + P.v * k);
          const ok = P.across
            ? m <= c.lo + 1e-9 || m >= c.hi - 1e-9
            : m >= c.lo - 1e-9 && m <= c.hi + 1e-9;
          if (!ok) return "경우의 해의 직선 기울기가 범위 밖이다";
        }
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const P = parts(...a);
    const {
      F,
      A,
      B,
      P1,
      P2,
      kv,
      nk,
      n0,
      dk,
      d0,
      across,
      plusCase,
      minusCase,
      truth,
    } = P;
    const [tA, tB] = [lineText(A), lineText(B)];
    const N = poly([
      [nk, "k"],
      [n0, ""],
    ]);
    const D = poly([
      [dk, "k"],
      [d0, ""],
    ]);
    /** «… 범위가 X이 된다» — «모든 실수»는 받침이 없다 */
    const becomes = (t: string) =>
      `범위가 ${t}${t.endsWith("실수") ? "가" : "이"} 된다`;
    const [s1, s2] = [P.slope(P1), P.slope(P2)];
    const { lo, hi } = plusCase;
    const S = across
      ? `$m\\le ${ft(lo)}$ 또는 $m\\ge ${ft(hi)}$이고 세로선도 만난다`
      : `$${ft(lo)}\\le m\\le ${ft(hi)}$이다`;
    const answer = setText(truth);
    const S1 = slips(...a);
    const C1: Marked = [
      `직선 $\\mathrm{PA}$, $\\mathrm{PB}$의 기울기가 $${ft(s1)}$, $${ft(s2)}$이고 두 끝점이 점 $\\mathrm{P}$의 ${across ? "양쪽" : "한쪽"}이므로 ${S}.`,
      "기울기나 사이 · 바깥을 틀렸다.",
      "두 끝점을 넣은 값의 곱이 $0$ 이하인 $k$를 구해도 된다(두 일차식이 맞으면 만점).",
      `$\\mathrm{PA}$, $\\mathrm{PB}$의 기울기를 ($x$좌표의 차)$\\div$($y$좌표의 차)로 구하면 ${becomes(setText(S1.invert))}(답 $0$점).`,
      [],
      {
        evidence: across
          ? `$m\\le ${ft(lo)}$ 또는 $m\\ge ${ft(hi)}$`
          : `$${ft(lo)}\\le m\\le ${ft(hi)}$`,
      },
    ];
    const caseText = (sigma: 1 | -1) => {
      const c = sigma > 0 ? plusCase : minusCase;
      const where = sigma > 0 ? `k>${ft(kv)}` : `k<${ft(kv)}`;
      const pieces = (
        across
          ? [c.cond(lo, false), c.cond(hi, true)]
          : [c.cond(lo, true), c.cond(hi, false)]
      ).map((x) => setText(x));
      const got = c.sol.length ? `${setText(c.sol)}이다` : "해가 없다";
      return `$${D}${sigma > 0 ? ">" : "<"}0$($${where}$)이면 ${sigma > 0 ? "부등호가 그대로라" : "부등호가 바뀌어"} ${pieces.join(across ? " 또는 " : ", ")}이므로 ${got}.`;
    };
    const C2: Marked = [
      `기울기 $m=\\dfrac{${N}}{${D}}$에서 ${caseText(1)}`,
      "기울기의 식의 부호 · 부등식 · 교집합 가운데 하나를 틀렸다.",
      "곱으로 풀면 $k$의 이차부등식이 맞을 때 만점이다.",
      `식의 부호를 틀려 $m=-\\dfrac{${N}}{${D}}$로 놓으면 ${becomes(setText(S1.noMinus))}(이 기준은 부분 점수, 그 식으로 바르게 푼 다음 기준은 만점, 답 $0$점).`,
      [0],
      { evidence: plusCase.sol.length ? setText(plusCase.sol) : "해가 없다" },
    ];
    const vText = across
      ? `$k=${ft(kv)}$이면 세로선 $x=${ft(F[0])}$로 선분과 만난다.`
      : `$k=${ft(kv)}$이면 세로선 $x=${ft(F[0])}$로 선분과 만나지 않는다.`;
    const C3: Marked = [
      `${caseText(-1)} ${vText}`,
      "부등호의 방향 · 교집합 · 세로선 가운데 하나를 틀렸다.",
      "곱으로 풀면 두 근과 사이 · 바깥이 맞을 때 만점이다.",
      `분모가 음수인데 부등호를 그대로 두면 ${becomes(setText(S1.noFlip))}(답 $0$점).`,
      [1],
      { evidence: minusCase.sol.length ? setText(minusCase.sol) : "해가 없다" },
    ];
    return scrub({
      branch: BRANCH[P.branch]!,
      slots: [ft(P1[0]), ft(P1[1]), ft(P2[0]), ft(P2[1]), kLineText(A, B)],
      answer,
      steps: [
        `정리하면 $(${tA})+k(${tB})=0$이므로 직선은 $k$의 값에 관계없이 점 $\\mathrm{P}(${ft(F[0])}, ${ft(F[1])})$을 지난다.`,
        C1,
        C2,
        C3,
        P.split
          ? `나타낼 수 없는 직선 $${tB}=0$이 선분과 만나 범위가 두 구간으로 갈린다. 따라서 ${answer}이다.`
          : `나타낼 수 없는 직선 $${tB}=0$은 선분과 만나지 않는다. 따라서 ${answer}이다.`,
      ],
    });
  },
  check([x1, y1, x2, y2, text]) {
    const [A, B] = splitK(text!);
    const P1: QPt = [num(x1!), num(y1!)];
    const P2: QPt = [num(x2!), num(y2!)];
    const zero = qn(0);
    const root = (X: QPt) => qat(A, X).neg().div(qat(B, X));
    const [r1, r2] = [root(P1), root(P2)];
    const [lo, hi] = r1.cmp(r2) <= 0 ? [r1, r2] : [r2, r1];
    const meets = (k: typeof zero) => {
      const f = (X: QPt) => qat(A, X).add(k.mul(qat(B, X)));
      return f(P1).mul(f(P2)).cmp(zero) <= 0;
    };
    const mid = lo.add(hi).div(qn(2));
    const outer = !meets(mid) && meets(hi.add(qn(1))) && meets(lo.sub(qn(1)));
    if (
      !outer &&
      !(meets(mid) && !meets(hi.add(qn(1))) && !meets(lo.sub(qn(1))))
    )
      throw Error("범위가 두 값 사이도 바깥도 아닙니다.");
    const answer = outer
      ? `$k\\le ${qtex(lo)}$ 또는 $k\\ge ${qtex(hi)}$`
      : `$${qtex(lo)}\\le k\\le ${qtex(hi)}$`;
    // 해설이 적는 두 기울기(정점에서 끝점까지)
    const F = qmeet(A, B);
    const slope = (X: QPt) => X[1].sub(F[1]).div(X[0].sub(F[0]));
    // 기준마다 그 기준이 적는 중간값: 1 두 기울기 · 2 · 3 분모가 0 이 되는 k
    const kv = A[1].neg().div(B[1]);
    return res(
      answer,
      [E(qtex(slope(P1))), E(qtex(slope(P2)))],
      [E(qtex(kv))],
      [E(qtex(kv))],
    );
  },
});
