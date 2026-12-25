/**
 * 공통수학1 모자란 여섯 단원 보강 ① 연립이차부등식 HC10230 (2026-12-26).
 * 보고서 `docs/planning/tracks/reports/high-common1-six-20261226.md` 1절.
 *
 *   H1-115 — 연립이차부등식의 해가 떨어진 두 구간일 때, 그 위에서 이차함수의 최댓값 · 최솟값
 *            가: 축이 두 구간 사이(해 밖)에 있어 꼭짓점의 값이 답이 아니다 — 가까운 끝(near) · 최댓값과 합(sum)
 *            나: 축 x=t 가 움직일 때 최솟값과 최댓값을 정한 점에서 갖는 t 의 범위(axis)
 *   H1-116 — 두 이차방정식 가운데 하나만 실근을 갖거나(one) 적어도 하나가 허근을 갖는(any) 상수 a
 *
 * 🔴 «같은 문항»: H1-115 는 x 의 평행이동 · 좌우 뒤집기 · 위아래 뒤집기(이차항의 부호) · 꼭짓점의 높이를 없앤 모양으로,
 *    H1-116 은 a 의 평행이동 · 뒤집기 · 두 방정식의 맞바꿈을 없앤 끝점의 모양으로 견준다.
 */
import type { Candidate } from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { q, qAdd, qMul, qSub, qTex, qValue, type Q } from "../numbers";
import { eun, ga } from "../josa";
import { $, pickOne, randInt } from "../pick";
import { polyTex } from "../poly";
import type { HighTypeEntry } from "../types";
import {
  aroundQ,
  around,
  attach,
  fromTwo,
  iv,
  par,
  pickFour,
  pickReal,
  qv,
  rankOf,
  seededCatalog,
  sumTex,
  twoFactors,
  type Valued,
} from "./sixKit";

const SEC = "연립이차부등식";

/** `x-3` · `x+3` · `x` */
const lin = (r: number, v = "x") =>
  r === 0 ? v : r > 0 ? `${v}-${r}` : `${v}+${-r}`;
/** `x-\dfrac{3}{2}` (분수 h) */
const linQ = (h: Q, v = "x") =>
  h.n === 0 ? v : h.n > 0 ? `${v}-${qTex(h)}` : `${v}+${qTex(q(-h.n, h.d))}`;
const sq = (h: Q, v = "x") =>
  h.n === 0
    ? `${v}^{2}`
    : h.d === 1
      ? `(${linQ(h, v)})^{2}`
      : `\\left(${linQ(h, v)}\\right)^{2}`;
/** A(x−h)²+k */
function vertexTex(A: number, h: Q, k: Q): string {
  const lead = A === 1 ? "" : A === -1 ? "-" : String(A);
  const tail = k.n === 0 ? "" : k.n > 0 ? `+${qTex(k)}` : qTex(k);
  return `${lead}${sq(h)}${tail}`;
}
const half = (n: number) => q(n, 2);

// ───────────────────────────── H1-115 ─────────────────────────────

/** 바깥 구간 [q1, q2] 와 빈 틈 (p1, p2) — 해는 [q1, p1] ∪ [p2, q2] */
type Frame = { q1: number; p1: number; p2: number; q2: number };

function systemTex(F: Frame): string {
  const P = polyTex(fromTwo(F.p1, F.p2));
  const Q2 = polyTex(fromTwo(F.q1, F.q2));
  return `$\\begin{cases}${P}\\ge 0\\\\ ${Q2}\\le 0\\end{cases}$`;
}
function solveLines(F: Frame): string[] {
  return [
    `$${polyTex(fromTwo(F.p1, F.p2))}\\ge 0$에서 $${twoFactors(F.p1, F.p2)}\\ge 0$이므로 $x\\le ${F.p1}$ 또는 $x\\ge ${F.p2}$`,
    `$${polyTex(fromTwo(F.q1, F.q2))}\\le 0$에서 $${twoFactors(F.q1, F.q2)}\\le 0$이므로 $${F.q1}\\le x\\le ${F.q2}$`,
    `따라서 연립부등식의 해는 $${F.q1}\\le x\\le ${F.p1}$ 또는 $${F.p2}\\le x\\le ${F.q2}$이다.`,
  ];
}

/** 가 — 이차함수 f(x)=Ax²+Bx+C, 축 h 는 빈 틈 (p1, p2) 안(가운데가 아님) */
export function gapAxisFrom(
  tag: "near" | "sum",
  F: Frame,
  A: number,
  h2: number,
  C: number,
): Candidate<GapBody> | null {
  const { q1, p1, p2, q2 } = F;
  if (!(q1 < p1 && p1 < p2 && p2 < q2)) return null;
  if (!(2 * p1 < h2 && h2 < 2 * p2) || h2 === p1 + p2) return null;
  const h = half(h2);
  const B = -A * h2; // −2Ah
  const f = (x: number) => A * x * x + B * x + C;
  const k = qSub(q(C), qMul(q(A), qMul(h, h)));
  if ([q1, p1, p2, q2].some((x) => Math.abs(f(x)) > 60)) return null;
  if (f(q1) === f(q2)) return null; // 바깥 두 끝의 값이 같으면 «먼 끝»의 판단이 빠진다
  const up = A > 0;
  // 빈 틈의 두 끝 — 축에서 가까운 쪽(near) · 먼 쪽(far)
  const nearX = Math.abs(h2 - 2 * p1) < Math.abs(2 * p2 - h2) ? p1 : p2;
  const farX = nearX === p1 ? p2 : p1;
  const outX = Math.abs(h2 - 2 * q1) > Math.abs(2 * q2 - h2) ? q1 : q2; // 바깥 끝 가운데 먼 쪽
  const inX = outX === q1 ? q2 : q1;
  const nearV = f(nearX); // 위로 볼록이면 최솟값, 아래로 볼록이면 최댓값
  const outV = f(outX);
  const ans = tag === "near" ? nearV : nearV + outV;
  const kv = qValue(k);
  const mistakes: Valued[] =
    tag === "near"
      ? [qv(k), iv(f(farX)), iv(f(inX)), iv(outV)]
      : [
          qv(qAdd(k, q(outV))), // 꼭짓점의 값을 그대로
          iv(f(farX) + outV), // 빈 틈의 먼 끝
          iv(nearV + f(inX)), // 바깥의 가까운 끝
          // 해를 p1≤x≤p2 로 거꾸로 푼 값 — 꼭짓점과 빈 틈의 먼 끝
          qv(qAdd(k, q(up ? Math.max(f(p1), f(p2)) : Math.min(f(p1), f(p2))))),
        ];
  if (mistakes.slice(0, 2).some((m) => Math.abs(m[1] - ans) < 1e-9))
    return null;
  if (Math.abs(kv - nearV) < 1e-9) return null;
  // 열쇠 — 축에서 잰 네 끝의 자리(뒤집기는 작은 쪽) · |A| · 꼴
  const d = [h2 - 2 * q1, h2 - 2 * p1, 2 * p2 - h2, 2 * q2 - h2];
  const r = [...d].reverse();
  const shape = d.join(",") < r.join(",") ? d : r;
  const key = `A|${tag}|${Math.abs(A)}|${shape.join(",")}`;
  const word = up ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
  const fTex = polyTex([C, B, A]);
  const ask =
    tag === "near"
      ? `${word[0]}을 구하시오.`
      : `최댓값을 $M$, 최솟값을 $m$이라 할 때, $M+m$의 값을 구하시오.`;
  const content = `연립부등식 ${systemTex(F)}의 해에 속하는 실수 $x$에 대하여 이차함수 $f(x)=${fTex}$의 ${ask}`;
  const nearName = up ? "m" : "M";
  const outName = up ? "M" : "m";
  const fv = (x: number) => `f(${x})=${f(x)}`;
  const solution = [
    ...solveLines(F),
    `$f(x)=${vertexTex(A, h, k)}$이므로 그래프의 축은 직선 $x=${qTex(h)}$이다. $${p1}<${qTex(h)}<${p2}$이므로 축은 두 구간 사이에 있어 해에 들지 않고, 꼭짓점의 $y$좌표 $${qTex(k)}$${eun(qTex(k))} ${word[0]}이 아니다.`,
    `$${q1}\\le x\\le ${p1}$에서 $f(x)$는 $x$가 커질수록 ${up ? "작아지고" : "커지고"}, $${p2}\\le x\\le ${q2}$에서는 ${up ? "커진다" : "작아진다"}. 따라서 ${word[0]}은 $${fv(p1)}$, $${fv(p2)}$ 가운데 ${up ? "작은" : "큰"} 값${tag === "near" ? `인 $${nearV}$이다.` : `이므로 $${nearName}=${nearV}$`}`,
    ...(tag === "near"
      ? []
      : [
          `${word[1]}은 양 끝의 값 $${fv(q1)}$, $${fv(q2)}$ 가운데 ${up ? "큰" : "작은"} 값이므로 $${outName}=${outV}$`,
        ]),
    tag === "near"
      ? `따라서 구하는 ${word[0]}은 $${nearV}$`
      : `따라서 $M+m=${up ? `${outV}+${nearV < 0 ? `(${nearV})` : nearV}` : `${nearV}+${outV < 0 ? `(${outV})` : outV}`}=${ans}$`,
  ];
  const distractors = pickFour(ans, mistakes, around(ans, 1, 10), rankOf(key));
  if (!distractors) return null;
  const redo = (b: number) =>
    // 검토 2.2(1 · 5): 꼭짓점의 값을 넘는 수는 있을 수 없는 값이라 채움에 쓰지 않는다(최솟값이면 아래, 최댓값이면 위).
    pickReal(
      ans,
      mistakes,
      around(ans, 1, 10),
      b,
      tag === "near" && up ? kv : -Infinity,
      tag === "near" && !up ? kv : Infinity,
    );
  return attach(
    {
      key,
      tag,
      body: {
        content,
        answer: $(ans),
        distractors,
        solution: solution.join("\n"),
        difficulty: tag === "near" ? "심화하" : "심화중",
        facts: { q1, p1, p2, q2, A, B, C, form: tag === "near" ? 0 : 1 },
      },
    },
    redo,
  );
}

/**
 * 가의 짝(검토 2.1 — 8 · 12): 축이 해의 한 구간 안에 있어 꼭짓점의 값이 최솟값(위로 볼록이면 최댓값)인 M+m.
 * 네 끝값만 대입하면 틀린다. 목록에서 고르지 않고 검토가 준 수로만 만든다.
 */
export function insideAxisFrom(
  F: Frame,
  A: number,
  h2: number,
  C: number,
): Candidate<GapBody> | null {
  const { q1, p1, p2, q2 } = F;
  if (!(q1 < p1 && p1 < p2 && p2 < q2)) return null;
  const inLeft = 2 * q1 < h2 && h2 < 2 * p1;
  const inRight = 2 * p2 < h2 && h2 < 2 * q2;
  if (!inLeft && !inRight) return null;
  const h = half(h2);
  const B = -A * h2;
  const f = (x: number) => A * x * x + B * x + C;
  const k = qSub(q(C), qMul(q(A), qMul(h, h)));
  const up = A > 0;
  const outX = Math.abs(h2 - 2 * q1) > Math.abs(2 * q2 - h2) ? q1 : q2;
  const outV = f(outX);
  const ans = qAdd(k, q(outV));
  const ends = [q1, p1, p2, q2].map(f);
  const endsOnly = up
    ? Math.max(...ends) + Math.min(...ends)
    : Math.min(...ends) + Math.max(...ends);
  const [lo, hi] = inLeft ? [q1, p1] : [p2, q2];
  const inner = up ? Math.max(f(lo), f(hi)) : Math.min(f(lo), f(hi));
  const farGap = inLeft ? p2 : p1;
  const mistakes: Valued[] = [
    iv(endsOnly), // 네 끝값만 대입
    qv(qAdd(k, q(inner))), // 축이 든 구간만 봄
    qv(qAdd(k, q(f(farGap)))), // 다른 값을 빈 틈의 끝에서 고름
  ];
  if (mistakes.some((m) => Math.abs(m[1] - qValue(ans)) < 1e-9)) return null;
  const d = [h2 - 2 * q1, h2 - 2 * p1, h2 - 2 * p2, h2 - 2 * q2];
  const r = d.map((v) => -v).reverse();
  const shape = d.join(",") < r.join(",") ? d : r;
  const key = `A|sum|in|${Math.abs(A)}|${shape.join(",")}`;
  const word = up ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
  const fTex = polyTex([C, B, A]);
  const content = `연립부등식 ${systemTex(F)}의 해에 속하는 실수 $x$에 대하여 이차함수 $f(x)=${fTex}$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $M+m$의 값을 구하시오.`;
  const nearName = up ? "m" : "M";
  const outName = up ? "M" : "m";
  const fv = (x: number) => `f(${x})=${f(x)}`;
  const solution = [
    ...solveLines(F),
    `$f(x)=${vertexTex(A, h, k)}$이므로 그래프의 축은 직선 $x=${qTex(h)}$이다. $${lo}<${qTex(h)}<${hi}$이므로 축이 해의 구간 $${lo}\\le x\\le ${hi}$ 안에 있어, ${word[0]}은 꼭짓점의 $y$좌표이다. 즉 $${nearName}=${qTex(k)}$`,
    `${word[1]}은 축에서 가장 먼 점에서 가지므로 해의 양 끝 $${fv(q1)}$, $${fv(q2)}$ 가운데 ${up ? "큰" : "작은"} 값이다. 즉 $${outName}=${outV}$`,
    `따라서 $M+m=${up ? `${outV}+${k.n < 0 ? `\\left(${qTex(k)}\\right)` : qTex(k)}` : `${qTex(k)}+${outV < 0 ? `(${outV})` : outV}`}=${qTex(ans)}$`,
  ];
  const a = qValue(ans);
  const fill = ans.d === 1 ? around(a, 1, 10) : aroundQ(ans, 10);
  const distractors = pickReal(a, mistakes, fill, rankOf(key));
  if (!distractors) return null;
  return attach(
    {
      key,
      tag: "sum",
      body: {
        content,
        answer: $(qTex(ans)),
        distractors,
        solution: solution.join("\n"),
        difficulty: "심화중",
        facts: { q1, p1, p2, q2, A, B, C, form: 1 },
      },
    },
    (b) => pickReal(a, mistakes, fill, b),
  );
}

/** 나 — f(x)=x²−2tx 의 축 x=t. x=p2 에서 최솟값, x=q2 에서 최댓값을 갖는 t 의 범위 [ (p1+p2)/2 , (q1+q2)/2 ] */
export function movingAxisFrom(
  F: Frame,
  c0: number,
): Candidate<GapBody> | null {
  const { q1, p1, p2, q2 } = F;
  if (!(q1 < p1 && p1 < p2 && p2 < q2)) return null;
  const mp = half(p1 + p2);
  const mq = half(q1 + q2);
  if (!(qValue(mp) < qValue(mq) && qValue(mq) < p2)) return null;
  const ans = qAdd(mp, mq);
  const mistakes: Valued[] = [
    qv(qAdd(mp, q(p2))), // 최댓값 조건을 빼먹음
    qv(qAdd(q(p1), mq)), // 축이 빈 틈 어디에 있든 x=p2 에서 최소라 봄
    qv(qAdd(mq, q(p2))), // 최댓값 조건을 거꾸로(t ≥ 가운데)
    iv(2 * p2), // 빈 틈을 보지 않아 t=p2 뿐이라 봄
  ];
  if (mistakes.some((m) => Math.abs(m[1] - qValue(ans)) < 1e-9)) return null;
  const key = `B|${p1 - q1},${p2 - p1},${q2 - p2}`;
  const fCoefs = c0 === 0 ? "x^{2}-2tx" : `x^{2}-2tx${c0 > 0 ? "+" : ""}${c0}`;
  const content = `연립부등식 ${systemTex(F)}의 해에 속하는 실수 $x$에 대하여 이차함수 $f(x)=${fCoefs}$${ga(fCoefs)} $x=${p2}$에서 최솟값을 갖고 $x=${q2}$에서 최댓값을 갖도록 하는 실수 $t$의 값의 범위가 $\\alpha\\le t\\le\\beta$일 때, $\\alpha+\\beta$의 값을 구하시오. (단, 최솟값이나 최댓값을 두 점에서 가질 때에도 그 두 점에서 갖는 것으로 본다.)`;
  const tail = c0 === 0 ? "" : c0 > 0 ? `+${c0}` : `${c0}`;
  const solution = [
    ...solveLines(F),
    `$f(x)=(x-t)^{2}-t^{2}${tail}$이므로 그래프의 축은 직선 $x=t$이고, 축에서 멀수록 $f(x)$의 값이 크다.`,
    `최솟값: 축이 해 안에 있으면 최솟값은 $x=t$에서 나오므로 $t=${p2}$이다. $t<${q1}$이면 $x=${q1}$, $t>${q2}$이면 $x=${q2}$, $${q1}\\le t\\le ${p1}$이면 $x=t$에서 최솟값을 가지므로 맞지 않는다. $${p1}<t<${p2}$이면 두 끝 $x=${p1}$, $x=${p2}$ 가운데 축에 가까운 쪽에서 최솟값을 가지므로 $${p2}-t\\le t-${par(p1)}$, 즉 $t\\ge ${qTex(mp)}$이다. 따라서 $${qTex(mp)}\\le t\\le ${p2}$`,
    `최댓값: 해의 양 끝 $x=${q1}$, $x=${q2}$ 가운데 축에서 먼 쪽에서 최댓값을 가지므로 $${q2}-t\\ge t-${par(q1)}$, 즉 $t\\le ${qTex(mq)}$`,
    `$${qTex(mp)}<${qTex(mq)}<${p2}$이므로 두 조건을 함께 만족시키는 범위는 $${qTex(mp)}\\le t\\le ${qTex(mq)}$이다.`,
    `따라서 $\\alpha=${qTex(mp)}$, $\\beta=${qTex(mq)}$이고 $\\alpha+\\beta=${qTex(ans)}$`,
  ];
  const distractors = pickFour(
    qValue(ans),
    mistakes,
    aroundQ(ans, 10),
    rankOf(key),
  );
  if (!distractors) return null;
  const redo = (b: number) =>
    pickReal(qValue(ans), mistakes, aroundQ(ans, 10), b);
  return attach(
    {
      key,
      tag: "axis",
      body: {
        content,
        answer: $(qTex(ans)),
        distractors,
        solution: solution.join("\n"),
        difficulty: "심화상",
        facts: { q1, p1, p2, q2, c0, form: 2 },
      },
    },
    redo,
  );
}

function randomFrame(rng: Rng): Frame {
  const p1 = randInt(rng, -5, 3);
  const p2 = p1 + randInt(rng, 2, 6);
  return {
    q1: p1 - randInt(rng, 1, 5),
    p1,
    p2,
    q2: p2 + randInt(rng, 1, 5),
  };
}

function h115(rng: Rng): Candidate<GapBody> | null {
  const F = randomFrame(rng);
  const pickTag = rng();
  if (pickTag < 0.34) return movingAxisFrom(F, pickOne(rng, [0, 0, 1, -2, 3]));
  const A = pickOne(rng, [1, 1, 2, -1, -1, -2]);
  const h2 = randInt(rng, 2 * F.p1 + 1, 2 * F.p2 - 1);
  return gapAxisFrom(
    pickTag < 0.67 ? "near" : "sum",
    F,
    A,
    h2,
    randInt(rng, -8, 8),
  );
}

/**
 * 독립 검토(2026-12-26 SIX1a)가 바꾼 문항. 열쇠는 목록의 차례(0 부터), 주석은 검토의 번호(적재 차례 1 ~ 84 —
 * 목록의 차례와 다르다).
 */
const H115_FIX = {
  // 검토 8 · 12: 축이 해의 한 구간 안(네 끝값만으로는 틀린다)
  5: () => insideAxisFrom({ q1: -3, p1: -1, p2: 2, q2: 6 }, 1, 8, 5),
  // 검토가 준 12(f=x²+8x+3)는 8 을 좌우로 뒤집은 것과 같아(같은 틀 · 축 −4) 축을 −5 로 옮겼다.
  6: () => insideAxisFrom({ q1: -6, p1: -2, p2: 1, q2: 3 }, 1, -10, 3),
  // 검토 10: 3 과 같은 문항(x→2x−5) — 새 틀
  8: () => movingAxisFrom({ q1: -3, p1: -1, p2: 3, q2: 6 }, 3),
};
export const H115_CATALOG = seededCatalog(
  h115,
  1151226,
  { near: 4, sum: 4, axis: 4 },
  4000,
  H115_FIX,
);

// ───────────────────────────── H1-116 ─────────────────────────────

type Iv = { lo: number; loIn: boolean; hi: number; hiIn: boolean };
const ivTex = (I: Iv, v = "a") =>
  `${I.lo}${I.loIn ? "\\le" : "<"} ${v}${I.hiIn ? "\\le" : "<"} ${I.hi}`;
const intsOf = (I: Iv) => {
  const out: number[] = [];
  for (let x = Math.ceil(I.lo); x <= Math.floor(I.hi); x += 1) {
    if (x === I.lo && !I.loIn) continue;
    if (x === I.hi && !I.hiIn) continue;
    out.push(x);
  }
  return out;
};
/** 열린 구간 (a, b) 에서 열린 구간 (c, d) 를 뺀 것 */
function minus(a: number, b: number, c: number, d: number): Iv[] {
  const out: Iv[] = [];
  if (d <= a || c >= b) return [{ lo: a, loIn: false, hi: b, hiIn: false }];
  if (a < c) out.push({ lo: a, loIn: false, hi: c, hiIn: true });
  if (d < b) out.push({ lo: d, loIn: true, hi: b, hiIn: false });
  return out;
}

/** 방정식 x² ∓ 2(a+u)x + (c1·a + c0) = 0, D/4 = (a−r1)(a−r2) */
type Eq = { u: number; r1: number; r2: number; sign: 1 | -1 };
const cOf = (E: Eq) => ({
  c1: 2 * E.u + E.r1 + E.r2,
  c0: E.u * E.u - E.r1 * E.r2,
});
function eqTex(E: Eq): string {
  const { c1, c0 } = cOf(E);
  const inner = E.u === 0 ? "a" : `(${lin(-E.u, "a")})`;
  return `x^{2}${E.sign > 0 ? "+" : "-"}2${inner}x${c1 === 0 && c0 === 0 ? "" : `+${polyTex([c0, c1], "a")}`.replace("+-", "-")}=0`;
}
function discLine(E: Eq, n: number): string {
  const { c1, c0 } = cOf(E);
  const sq2 = E.u === 0 ? "a^{2}" : `(${lin(-E.u, "a")})^{2}`;
  return `$\\dfrac{D_{${n}}}{4}=${sq2}-(${polyTex([c0, c1], "a")})=${polyTex([E.r1 * E.r2, -(E.r1 + E.r2), 1], "a")}=${twoFactors(E.r1, E.r2, "a")}$`;
}

export function twoEqFrom(
  tag: "one" | "any",
  E1: Eq,
  E2: Eq,
): Candidate<GapBody> | null {
  const { r1, r2 } = E1;
  const [s1, s2] = [E2.r1, E2.r2];
  if (!(r1 < r2 && s1 < s2) || r2 - r1 < 2 || s2 - s1 < 2) return null;
  for (const E of [E1, E2]) {
    const { c1, c0 } = cOf(E);
    if (c1 === 0 || Math.abs(c1) > 12 || Math.abs(c0) > 30) return null;
  }
  // 두 범위가 겹친다(만나지 않으면 «하나만» 과 «적어도 하나» 가 같아진다)
  if (!(s1 < r2 && r1 < s2)) return null;
  if (r1 === s1 && r2 === s2) return null;
  // «적어도 하나»에서 한 범위가 다른 범위 안에 들면 작은 쪽 방정식이 답에 안 쓰인다
  const nested = (r1 <= s1 && s2 <= r2) || (s1 <= r1 && r2 <= s2);
  if (tag === "any" && nested) return null;
  const onlyE1 = minus(r1, r2, s1, s2); // 첫째만 허근(둘째는 실근)
  const onlyE2 = minus(s1, s2, r1, r2);
  const lo = Math.min(r1, s1);
  const hi = Math.max(r2, s2);
  const cnt = (xs: number[]) => xs.length;
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  const symInts = [...onlyE1, ...onlyE2].flatMap(intsOf).sort((x, y) => x - y);
  const both: Iv = {
    lo: Math.max(r1, s1),
    loIn: false,
    hi: Math.min(r2, s2),
    hiIn: false,
  };
  const bothInts = intsOf(both);
  const unionInts: number[] = [];
  for (let x = lo + 1; x < hi; x += 1)
    if ((x > r1 && x < r2) || (x > s1 && x < s2)) unionInts.push(x);
  // 중근을 허근으로 본 실수 — 끝을 넣는다
  const symClosed: number[] = [];
  const unionClosed: number[] = [];
  for (let x = lo; x <= hi; x += 1) {
    const i1 = x >= r1 && x <= r2;
    const i2 = x >= s1 && x <= s2;
    if (i1 !== i2) symClosed.push(x);
    if (i1 || i2) unionClosed.push(x);
  }
  let ans: number;
  let mistakes: Valued[];
  if (tag === "one") {
    ans = sum(symInts);
    mistakes = [iv(sum(symClosed)), iv(sum(bothInts)), iv(sum(unionInts))];
    if (symInts.length < 2) return null;
  } else {
    ans = cnt(unionInts);
    mistakes = [iv(cnt(bothInts)), iv(cnt(unionClosed)), iv(cnt(symInts))];
  }
  if (mistakes.slice(0, 2).some((m) => m[1] === ans)) return null;
  // 열쇠 — 네 끝의 자리를 가장 작은 끝에서 잰 모양(뒤집기 · 맞바꿈은 작은 쪽)
  const pat = (A: number[], B: number[]) => {
    const m = Math.min(...A, ...B);
    const x = [
      A.map((v) => v - m).join("-"),
      B.map((v) => v - m).join("-"),
    ].sort();
    return x.join("/");
  };
  const fwd = pat([r1, r2], [s1, s2]);
  const rev = pat([-r2, -r1], [-s2, -s1]);
  const key = `${tag}|${fwd < rev ? fwd : rev}`;
  const ask =
    tag === "one"
      ? "가운데 하나만 실근을 갖도록 하는 모든 정수 $a$의 값의 합을 구하시오."
      : "가운데 적어도 하나는 허근을 갖도록 하는 정수 $a$의 개수를 구하시오.";
  const content = `$x$에 대한 두 이차방정식 $${eqTex(E1)}$, $${eqTex(E2)}$ ${ask}`;
  const pieces = (xs: Iv[]) =>
    xs.length === 0 ? "없다" : xs.map((I) => `$${ivTex(I)}$`).join(" 또는 ");
  const list = (xs: number[]) => xs.map((x) => `$${x}$`).join(", ");
  const solution = [
    `두 방정식의 판별식을 각각 $D_{1}$, $D_{2}$라 하면 ${discLine(E1, 1)}이므로 첫째 방정식이 허근을 가질 조건은 $${r1}<a<${r2}$이다.`,
    `또 ${discLine(E2, 2)}이므로 둘째 방정식이 허근을 가질 조건은 $${s1}<a<${s2}$이다.`,
    `판별식이 $0$일 때는 중근, 즉 실근을 가지므로 실근을 가질 조건에는 등호가 든다.`,
    ...(tag === "one"
      ? [
          `첫째만 허근을 갖고 둘째는 실근을 갖는 범위는 ${onlyE1.length ? `${pieces(onlyE1)}이고` : "없고"}, 둘째만 허근을 갖고 첫째는 실근을 갖는 범위는 ${onlyE2.length ? `${pieces(onlyE2)}이다` : "없다"}.`,
          `이 범위의 정수 $a$는 ${list(symInts)}이므로 합은 $${sumTex(symInts)}=${ans}$`,
        ]
      : [
          `적어도 하나가 허근을 갖는 것은 «두 방정식이 모두 실근을 갖는다»가 아닌 경우이므로, 두 범위 $${r1}<a<${r2}$, $${s1}<a<${s2}$ 가운데 어느 하나에 드는 $a$이다. 즉 $${Math.min(r1, s1)}<a<${Math.max(r2, s2)}$`,
          `따라서 정수 $a$는 $${unionInts[0]}$부터 $${unionInts.at(-1)}$까지 $${ans}$개`,
        ]),
  ];
  const distractors = pickFour(
    ans,
    mistakes,
    around(ans, 1, 10),
    rankOf(key),
    tag === "any" ? 0 : -Infinity,
  );
  if (!distractors) return null;
  // 검토 2.1 — 한쪽 방정식의 조건만 쓴 값도 보기에 둔다(받아들이는 판정에는 넣지 않는다).
  const firstOnly = intsOf({ lo: r1, loIn: false, hi: r2, hiIn: false });
  const secondOnly = intsOf({ lo: s1, loIn: false, hi: s2, hiIn: false });
  const shown: Valued[] = [
    ...mistakes,
    ...(tag === "one"
      ? [iv(sum(firstOnly)), iv(sum(secondOnly))]
      : [iv(cnt(firstOnly)), iv(cnt(secondOnly)), iv(cnt(symInts))]),
  ];
  const redo = (b: number) =>
    pickReal(ans, shown, around(ans, 1, 10), b, tag === "any" ? 0 : -Infinity);
  return attach(
    {
      key,
      tag,
      body: {
        content,
        answer: $(ans),
        distractors,
        solution: solution.join("\n"),
        difficulty: tag === "one" ? "심화중" : "심화하",
        facts: {
          u1: E1.u,
          r1,
          r2,
          u2: E2.u,
          s1,
          s2,
          form: tag === "one" ? 0 : 1,
        },
      },
    },
    redo,
  );
}

function h116(rng: Rng): Candidate<GapBody> | null {
  const r1 = randInt(rng, -5, 3);
  const r2 = r1 + randInt(rng, 2, 7);
  const s1 = randInt(rng, r1 - 4, r2 - 1);
  const s2 = Math.max(s1 + 2, randInt(rng, r1 + 1, r2 + 5));
  const E1: Eq = { u: randInt(rng, -3, 3), r1, r2, sign: -1 };
  const E2: Eq = { u: randInt(rng, -3, 3), r1: s1, r2: s2, sign: 1 };
  return twoEqFrom(rng() < 0.5 ? "one" : "any", E1, E2);
}

/** 독립 검토 2.1 이 바꾼 문항 — «하나만» · «적어도 하나» · 한쪽 조건만 쓴 답이 모두 정답과 다르다 */
const H116_FIX = {
  // 검토 15
  5: () =>
    twoEqFrom(
      "one",
      { u: 0, r1: 1, r2: 6, sign: -1 },
      { u: 0, r1: -1, r2: 3, sign: 1 },
    ),
  // 검토 17
  2: () =>
    twoEqFrom(
      "one",
      { u: 2, r1: -4, r2: 1, sign: -1 },
      { u: 3, r1: -7, r2: -1, sign: 1 },
    ),
  // 검토 20
  1: () =>
    twoEqFrom(
      "one",
      { u: 1, r1: -2, r2: 4, sign: -1 },
      { u: 1, r1: 2, r2: 7, sign: 1 },
    ),
  // 검토 23
  9: () =>
    twoEqFrom(
      "any",
      { u: -2, r1: -1, r2: 3, sign: -1 },
      { u: 0, r1: 1, r2: 6, sign: 1 },
    ),
  // 검토 24
  11: () =>
    twoEqFrom(
      "any",
      { u: -1, r1: -5, r2: 0, sign: -1 },
      { u: 2, r1: -3, r2: 4, sign: 1 },
    ),
};
export const H116_CATALOG = seededCatalog(
  h116,
  1161226,
  { one: 6, any: 6 },
  4000,
  H116_FIX,
);

export const GAP2_SIX_1: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    SEC,
    "H1-115",
    "연립이차부등식의 해가 떨어진 두 구간일 때 이차함수의 최댓값 · 최솟값",
    H115_CATALOG.pick,
  ),
  gapEntry(
    "공통수학1",
    SEC,
    "H1-116",
    "두 이차방정식 가운데 하나만 실근을 갖거나 적어도 하나가 허근을 가질 조건",
    H116_CATALOG.pick,
  ),
];
