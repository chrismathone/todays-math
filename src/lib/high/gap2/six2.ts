/**
 * 공통수학1 모자란 여섯 단원 보강 ② 이차함수의 최대·최소(1)(2) HC10212 · HC10213 (2026-12-26).
 * 보고서 `docs/planning/tracks/reports/high-common1-six-20261226.md` 2절.
 *
 *   H1-117 (최대·최소(1)) — 축 x=a 가 움직일 때 제한된 범위에서의 최솟값 m(a) 가 «m(a) ≥ c» 를 만족시키는 a 의 범위.
 *                           축이 범위의 왼쪽 · 안 · 오른쪽인 세 경우마다 m(a) 의 식이 다르고(일차식 · 이차식 · 일차식),
 *                           경우마다 부등식을 풀어 그 경우의 범위와 겹치는 부분만 모은다.
 *                           two: 양 끝이 모두 일차식 쪽에서 정해짐 · one: 한 끝만 일차식 쪽
 *   H1-118 (최대·최소(2)) — 두 실수 x, y 가 이차의 관계식을 만족시킬 때, x 가 실수라는 조건(판별식)으로 y 의 범위를 찾고
 *                           그 범위에서 y 의 이차식의 최댓값과 최솟값의 합을 구한다.
 *                           out: 축이 범위 밖 · in: 축이 범위 안
 *
 * 🔴 «같은 문항»: H1-117 은 범위의 폭 · 범위에서 잰 두 근(u1, u2)의 자리 · 물음(합 · 개수)으로, H1-118 은
 *    |k| · d · y 범위의 폭 · 범위에서 잰 축의 자리로 견준다(평행이동 · 뒤집기 · 상수 바꿈은 같다).
 */
import type { Candidate } from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { q, qAdd, qSub, qDiv, qTex, qValue, type Q } from "../numbers";
import { eul, eun } from "../josa";
import { $, pickOne, randInt } from "../pick";
import { polyTex } from "../poly";
import type { HighTypeEntry } from "../types";
import {
  around,
  aroundQ,
  attach,
  iv,
  parTex,
  pickFour,
  pickReal,
  qv,
  rankOf,
  seededCatalog,
  twoFactors,
  type Valued,
} from "./sixKit";

const floorQ = (x: Q) => Math.floor(x.n / x.d);
const ceilQ = (x: Q) => Math.ceil(x.n / x.d);
const intsIn = (L: Q, R: Q) => Math.max(0, floorQ(R) - ceilQ(L) + 1);
/** `a-3` · `a+3` · `a` */
const linA = (r: number) => (r === 0 ? "a" : r > 0 ? `a-${r}` : `a+${-r}`);

// ───────────────────────────── H1-117 ─────────────────────────────

/** 범위 [al, be], f(x) = x² − 2ax + (p·a + qq), 조건 m(a) ≥ c. 가운데 식 −a²+pa+qq−c = −(a−u1)(a−u2). */
type M117 = {
  al: number;
  be: number;
  u1: number;
  u2: number;
  c: number;
  ask: "sum" | "count";
};

export function minIneqFrom(Mx: M117): Candidate<GapBody> | null {
  const { al, be, u1, u2, c, ask } = Mx;
  if (!(al < be && u1 < u2)) return null;
  const p = u1 + u2;
  const qq = c - u1 * u2; // −a²+pa+qq−c = −(a−u1)(a−u2)
  if (Math.abs(qq) > 20 || p === 0) return null;
  // 경우 ①(a<α) · ③(a>β)의 일차식: m = (p−2α)a + α² + qq
  const sL = p - 2 * al;
  const tL = al * al + qq;
  const sR = p - 2 * be;
  const tR = be * be + qq;
  // 가운데 경우의 범위 [max(α,u1), min(β,u2)] — 비면 안 된다(다른 꼴)
  const midLo = Math.max(al, u1);
  const midHi = Math.min(be, u2);
  if (midLo > midHi) return null;
  // 왼쪽 끝: u1 < α 이면 경우 ①에서 정해진다(기울기가 양수여야 유계)
  let L: Q;
  let leftLinear = false;
  if (u1 < al) {
    if (sL <= 0) return null;
    L = qDiv(q(c - tL), q(sL)); // (p−2α)a + α² + qq = c
    leftLinear = true;
  } else L = q(u1);
  let R: Q;
  let rightLinear = false;
  if (u2 > be) {
    if (sR >= 0) return null;
    R = qDiv(q(c - tR), q(sR));
    rightLinear = true;
  } else R = q(u2);
  // 분모가 큰 끝(7 이상)은 지면에 낯설다
  if (L.d > 6 || R.d > 6) return null;
  // 일차식 쪽이 그냥 `a` 이면 «a≥c 에서 a≥c» 가 되어 버린다
  if (
    (leftLinear && sL === 1 && tL === 0) ||
    (rightLinear && sR === -1 && tR === 0)
  )
    return null;
  const tag =
    leftLinear && rightLinear
      ? "two"
      : leftLinear || rightLinear
        ? "one"
        : null;
  if (!tag) return null;
  // 한 끝만 일차식이면 그 끝이 왼쪽이 되게 고정(뒤집기는 같은 문항)
  if (tag === "one" && !leftLinear) return null;
  const sumLR = qAdd(L, R);
  const count = intsIn(L, R);
  const ansQ = ask === "sum" ? sumLR : q(count);
  // 실수: 가운데 식을 모든 a 에 썼다 · 경우의 범위로만 잘랐다(일차식 쪽을 안 봄) · 끝을 정수로 반올림
  const midSum = q(u1 + u2);
  const clipSum = q(midLo + midHi);
  const mistakes: Valued[] =
    ask === "sum"
      ? [qv(midSum), qv(clipSum), qv(qAdd(q(u1), R)), qv(qAdd(L, q(u2)))]
      : [
          iv(u2 - u1 + 1),
          iv(midHi - midLo + 1),
          iv(count - (L.d === 1 ? 1 : 0) - (R.d === 1 ? 1 : 0)), // 양 끝을 빼고 셈
          iv(intsIn(q(u1), R)),
        ];
  if (Math.abs(mistakes[0]![1] - qValue(ansQ)) < 1e-9) return null;
  if (Math.abs(mistakes[1]![1] - qValue(ansQ)) < 1e-9) return null;
  if (count < 2) return null;
  // 열쇠 — 범위의 폭, 범위의 왼쪽 끝에서 잰 두 근의 자리, c 와 무관(평행이동은 a 를 옮길 뿐 아니라 c 도 바꾼다)
  const key = `${tag}|${ask}|${be - al}|${u1 - al},${u2 - al}`;
  const fTex = `x^{2}-2ax${polyTex([qq, p], "a").replace(/^(?!-)/, "+")}`;
  // 검토 2.4: 개수를 묻는 문항은 «만족시키는 정수 a의 개수를 구하시오.»로 끝낸다.
  const content = `$${al}\\le x\\le ${be}$에서 이차함수 $f(x)=${fTex}$의 최솟값을 $m(a)$라 하자. ${
    ask === "sum"
      ? `$m(a)\\ge ${c}$${eul(String(c))} 만족시키는 실수 $a$의 값의 범위가 $\\alpha\\le a\\le\\beta$일 때, $\\alpha+\\beta$의 값을 구하시오.`
      : `$m(a)\\ge ${c}$${eul(String(c))} 만족시키는 정수 $a$의 개수를 구하시오.`
  }`;
  const lineOf = (s: number, t: number) => polyTex([t, s], "a");
  const ineqSolve = (s: number, t: number, B: Q) =>
    `$${lineOf(s, t)}\\ge ${c}$에서 $a${s > 0 ? "\\ge" : "\\le"} ${qTex(B)}$`;
  const solution = [
    `$f(x)=(x-a)^{2}${polyTex([qq, p, -1], "a").replace(/^(?!-)/, "+")}$이므로 그래프의 축은 직선 $x=a$이다. 축이 범위의 왼쪽 · 안 · 오른쪽인 세 경우로 나눈다.`,
    `(i) $a<${al}$일 때 $m(a)=f(${al})=${lineOf(sL, tL)}$${
      leftLinear
        ? `이고 ${ineqSolve(sL, tL, L)}이므로 $${qTex(L)}\\le a<${al}$`
        : `이고, 기울기가 양수이므로 $m(a)<${sL * al + tL === c ? c : `${sL * al + tL}<${c}`}$, 즉 만족시키는 $a$가 없다`
    }`,
    // 검토 1.1: 이차부등식은 뒤 단원이다 — 경우의 범위에서 한 인수의 부호가 정해지는 것으로 일차부등식으로 끝낸다.
    `(ii) $${al}\\le a\\le ${be}$일 때 $m(a)=f(a)=${polyTex([qq, p, -1], "a")}$이고, $${polyTex([qq, p, -1], "a")}\\ge ${c}$${eun(String(c))} 정리하면 $${twoFactors(u1, u2, "a")}\\le 0$이다. ${
      tag === "two"
        ? `$${al}\\le a\\le ${be}$에서 $${linA(u1)}>0$, $${linA(u2)}<0$이므로 이 부등식은 늘 성립한다. 따라서 $${al}\\le a\\le ${be}$`
        : `$${al}\\le a\\le ${be}$에서 $${linA(u1)}>0$이므로 $${linA(u2)}\\le 0$, 즉 $a\\le ${u2}$이다. 따라서 $${midLo}\\le a\\le ${midHi}$`
    }`,
    `(iii) $a>${be}$일 때 $m(a)=f(${be})=${lineOf(sR, tR)}$${
      rightLinear
        ? `이고 ${ineqSolve(sR, tR, R)}이므로 $${be}<a\\le ${qTex(R)}$`
        : `이고, 기울기가 음수이므로 $m(a)<${sR * be + tR === c ? c : `${sR * be + tR}<${c}`}$, 즉 만족시키는 $a$가 없다`
    }`,
    `(i) ~ (iii)을 합하면 $${qTex(L)}\\le a\\le ${qTex(R)}$`,
    ask === "sum"
      ? `따라서 $\\alpha+\\beta=${qTex(L)}+${parTex(qTex(R))}=${qTex(sumLR)}$`
      : `따라서 정수 $a$는 $${ceilQ(L)}$부터 $${floorQ(R)}$까지 $${count}$개`,
  ];
  // (i) · (iii) 에서 «없다»라고 쓴 경우가 정말 없는지 — 기울기의 부호와 끝값
  if (!leftLinear && !(sL > 0 && sL * al + tL <= c)) return null;
  if (!rightLinear && !(sR < 0 && sR * be + tR <= c)) return null;
  const distractors =
    ask === "sum"
      ? pickFour(qValue(ansQ), mistakes, aroundQ(ansQ, 10), rankOf(key))
      : pickFour(count, mistakes, around(count, 1, 10), rankOf(key), 0);
  if (!distractors) return null;
  const redo = (b: number) =>
    ask === "sum"
      ? pickReal(qValue(ansQ), mistakes, aroundQ(ansQ, 10), b)
      : pickReal(count, mistakes, around(count, 1, 10), b, 0);
  return attach(
    {
      key,
      tag,
      body: {
        content,
        answer: $(qTex(ansQ)),
        distractors,
        solution: solution.join("\n"),
        difficulty: tag === "two" ? "심화상" : "심화중",
        facts: { al, be, u1, u2, c, form: ask === "sum" ? 0 : 1 },
      },
    },
    redo,
  );
}

function h117(rng: Rng): Candidate<GapBody> | null {
  const al = randInt(rng, -3, 2);
  const be = al + randInt(rng, 2, 5);
  const u1 = randInt(rng, al - 4, al + 1);
  const u2 = randInt(rng, Math.max(u1 + 1, al + 1), be + 4);
  return minIneqFrom({
    al,
    be,
    u1,
    u2,
    c: randInt(rng, -6, 6),
    ask: rng() < 0.5 ? "sum" : "count",
  });
}

/** 독립 검토(SIX1a)가 바꾼 문항 — 열쇠는 목록의 차례, 주석은 검토의 번호 */
const H117_FIX = {
  // 검토 27: 25 와 같은 문항(x→−x−1, a→−a−1)
  4: () => minIneqFrom({ al: 0, be: 2, u1: -2, u2: 5, c: 1, ask: "count" }),
  // 검토 30: 가운데 식의 오른쪽 근이 범위의 끝과 같아 두 끝의 조건만으로 맞았다 — 개수는 «가운데 식만»의 값과 같아져
  // 검토대로 양 끝의 합을 묻는다.
  6: () => minIneqFrom({ al: -1, be: 4, u1: -2, u2: 3, c: 2, ask: "sum" }),
  // 검토 34: 같은 까닭 — 양 끝의 합
  9: () => minIneqFrom({ al: -3, be: 3, u1: -6, u2: 2, c: -1, ask: "sum" }),
};
export const H117_CATALOG = seededCatalog(
  h117,
  1171226,
  { two: 6, one: 6 },
  4000,
  H117_FIX,
);

// ───────────────────────────── H1-118 ─────────────────────────────

/** x² + 2kxy + m y² + b y + c = 0, d = m − k² ≥ 1, (d)(y−y1)(y−y2) ≤ 0 이 y 의 범위. h(y) = y² + e y + g. */
type M118 = {
  k: number;
  d: number;
  y1: number;
  y2: number;
  e: number;
  g: number;
};

export function hiddenRangeFrom(Mx: M118): Candidate<GapBody> | null {
  const { k, d, y1, y2, e, g } = Mx;
  if (!(y1 < y2) || d < 1 || k === 0) return null;
  const m = d + k * k;
  const b = -d * (y1 + y2);
  const c = d * y1 * y2;
  if (Math.abs(b) > 24 || Math.abs(c) > 40 || m > 12) return null;
  const h = (y: number) => y * y + e * y + g;
  const axis = q(-e, 2);
  const inside = qValue(axis) > y1 && qValue(axis) < y2;
  const tag = inside ? "in" : "out";
  if (qValue(axis) === y1 || qValue(axis) === y2) return null;
  const vtx = qSub(q(g), q(e * e, 4)); // h(축)
  let M: number;
  let mQ: Q;
  let mistakes: Valued[];
  const far = Math.abs(2 * y1 + e) > Math.abs(2 * y2 + e) ? y1 : y2; // 축에서 먼 끝
  const near = far === y1 ? y2 : y1;
  if (inside) {
    M = h(far);
    mQ = vtx;
    if (h(near) === h(far)) return null;
    mistakes = [
      qv(qAdd(q(h(near)), q(h(far)))), // 두 끝의 값을 최댓값 · 최솟값으로
      qv(qAdd(q(h(near)), vtx)), // 가까운 끝을 최댓값으로
    ];
  } else {
    M = h(far);
    mQ = q(h(near));
    mistakes = [
      qv(qAdd(q(M), vtx)), // 꼭짓점의 값을 최솟값으로
      qv(qAdd(q(h(near)), vtx)),
    ];
  }
  const ans = qAdd(q(M), mQ);
  // 판별식의 부호를 거꾸로(바깥 범위) 보면 최댓값이 없다 — 오답 대신 «범위를 x 의 계수 2k 를 빼고 잡은» 값
  if (mistakes.some((x) => Math.abs(x[1] - qValue(ans)) < 1e-9)) return null;
  const key = `${tag}|${Math.abs(k)}|${d}|${y2 - y1}|${-e - 2 * y1}`;
  const constTex = polyTex([c, b, m], "y");
  const cond = `x^{2}${k > 0 ? "+" : "-"}${Math.abs(2 * k)}xy+${constTex}=0`;
  const hTex = polyTex([g, e, 1], "y");
  const content = `두 실수 $x$, $y$가 $${cond}$${eul("0")} 만족시킬 때, $${hTex}$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M+m$의 값을 구하시오.`;
  const xCoef = `${k > 0 ? "+" : "-"}${Math.abs(2 * k)}yx`;
  const sqY =
    axis.n === 0
      ? "y^{2}"
      : axis.d === 1
        ? `(y${axis.n > 0 ? "-" : "+"}${Math.abs(axis.n)})^{2}`
        : `\\left(y${axis.n > 0 ? "-" : "+"}${qTex(q(Math.abs(axis.n), axis.d))}\\right)^{2}`;
  const vtxTail = vtx.n === 0 ? "" : vtx.n > 0 ? `+${qTex(vtx)}` : qTex(vtx);
  const solution = [
    `주어진 식을 $x$에 대한 이차방정식 $x^{2}${xCoef}+(${constTex})=0$으로 보면, $x$가 실수이므로 이 방정식의 판별식 $D$에 대하여 $\\dfrac{D}{4}\\ge 0$이어야 한다.`,
    `$\\dfrac{D}{4}=${k * k === 1 ? "" : k * k}y^{2}-(${constTex})=${polyTex([-c, -b, -d], "y")}\\ge 0$에서 $${polyTex([c, b, d], "y")}\\le 0$, $${d === 1 ? "" : d}${twoFactors(y1, y2, "y")}\\le 0$이므로 $${y1}\\le y\\le ${y2}$`,
    // 검토 2.3(45 · 46): 일차항이 없으면 같은 식을 두 번 쓰지 않는다.
    `${e === 0 ? `$${hTex}$의 그래프의 축은 $y=0$이고` : `$${hTex}=${sqY}${vtxTail}$이므로 축은 $y=${qTex(axis)}$이고`}, ${
      inside
        ? `$${y1}<${qTex(axis)}<${y2}$이므로 최솟값은 $y=${qTex(axis)}$일 때 $m=${qTex(vtx)}$`
        : `$${qTex(axis)}$${eun(qTex(axis))} 범위의 ${qValue(axis) < y1 ? "왼쪽" : "오른쪽"}에 있어 범위 안에서는 꼭짓점의 값을 갖지 않는다. 최솟값은 축에 가까운 끝 $y=${near}$일 때 $m=${h(near)}$`
    }`,
    `최댓값은 축에서 먼 끝 $y=${far}$일 때 $M=${M}$`,
    `따라서 $M+m=${M}+${parTex(qTex(mQ))}=${qTex(ans)}$`,
  ];
  const distractors = pickFour(
    qValue(ans),
    mistakes,
    aroundQ(ans, 10),
    rankOf(key),
  );
  if (!distractors) return null;
  const redo = (bb: number) =>
    pickReal(qValue(ans), mistakes, aroundQ(ans, 10), bb);
  return attach(
    {
      key,
      tag,
      body: {
        content,
        answer: $(qTex(ans)),
        distractors,
        solution: solution.join("\n"),
        difficulty: tag === "in" ? "심화하" : "심화중",
        facts: { k, d, y1, y2, e, g, form: tag === "in" ? 0 : 1 },
      },
    },
    redo,
  );
}

function h118(rng: Rng): Candidate<GapBody> | null {
  const y1 = randInt(rng, -4, 3);
  const y2 = y1 + randInt(rng, 2, 5);
  return hiddenRangeFrom({
    k: pickOne(rng, [1, -1, 2, -2, 1, -1]),
    d: pickOne(rng, [1, 1, 2, 3]),
    y1,
    y2,
    e: randInt(rng, -12, 12),
    g: randInt(rng, -5, 5),
  });
}

/** 독립 검토 1.2 가 바꾼 문항(같은 문항 셋) — 열쇠는 목록의 차례, 주석은 검토의 번호 */
const H118_FIX = {
  // 검토 41(= 38): 관계식은 그대로, 물음을 y²−4y 로
  4: () => hiddenRangeFrom({ k: 1, d: 3, y1: 1, y2: 6, e: -4, g: 0 }),
  // 검토 44(= 37): x²+2xy+4y²+9y=0, y²+y+4
  0: () => hiddenRangeFrom({ k: 1, d: 3, y1: -3, y2: 0, e: 1, g: 4 }),
  // 검토 47(= 46): 관계식은 그대로, 물음을 y²−10y+3 으로
  9: () => hiddenRangeFrom({ k: -1, d: 1, y1: 0, y2: 2, e: -10, g: 3 }),
};
export const H118_CATALOG = seededCatalog(
  h118,
  1181226,
  { in: 6, out: 6 },
  4000,
  H118_FIX,
);

export const GAP2_SIX_2: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "이차함수의 최대·최소(1)",
    "H1-117",
    "축이 움직일 때의 최솟값 m(a)가 부등식을 만족시키는 상수의 범위",
    H117_CATALOG.pick,
  ),
  // 검토 1.1(2026-12-26): 판별식에서 나온 이차부등식을 푸는 것이 이 유형의 핵심이라 이차부등식 단원(HC10226 —
  // «판별식과 이차부등식의 해» · «이차부등식의 활용»)으로 옮겼다.
  gapEntry(
    "공통수학1",
    "이차부등식",
    "H1-118",
    "두 변수의 이차 관계식에서 판별식으로 숨은 범위를 찾은 뒤의 최댓값과 최솟값",
    H118_CATALOG.pick,
  ),
];
