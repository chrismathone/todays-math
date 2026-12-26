/**
 * 공통수학1 모자란 여섯 단원 보강 ④ 삼차방정식의 근과 계수의 관계 HC10217 (2026-12-26).
 * 보고서 `docs/planning/tracks/reports/high-common1-six-20261226.md` 4절.
 *
 *   H1-120 — 삼차방정식 x³ − s x² + kx − P = 0 (k 는 모르는 상수)의 세 근이 어떤 직각삼각형의 세 변의 길이일 때 k(또는 넓이).
 *            빗변을 γ 라 두면 α + β = s − γ, αβ = P/γ, α² + β² = γ² 에서 2sγ² − s²γ + 2P = 0 — γ 의 후보가 둘 나온다.
 *            한 후보는 나머지 두 근이 허근이 되어(또는 양수가 아니어서) 버려진다. 그 까닭을 쓰는 것이 핵심 판단이다.
 *            tag k: 상수 k · area: 넓이
 *
 * 🔴 «같은 문항»: 세 변(빗변 c, 두 변의 합 m)이 같으면 같다(물음이 달라도 — 같은 식이 된다).
 */
import type { Candidate } from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { q, qAdd, qDiv, qMul, qSub, qTex, qValue, type Q } from "../numbers";
import { $, pickOne, randInt } from "../pick";
import type { HighTypeEntry } from "../types";
import {
  around,
  aroundQ,
  attach,
  pickFour,
  pickReal,
  qv,
  rankOf,
  seededCatalog,
  type Valued,
} from "./sixKit";

type M120 = { m: number; c: number; ask: "k" | "area" };

export function rightTriangleRootsFrom(Mx: M120): Candidate<GapBody> | null {
  const { m, c, ask } = Mx;
  // 두 변 a, b: a + b = m, ab = n, a² + b² = c²
  if ((m * m - c * c) % 2 !== 0) return null;
  const n = (m * m - c * c) / 2;
  if (!(c < m && n > 0 && m * m - 4 * n > 0)) return null; // 삼각형 · 두 변이 서로 다른 양의 실수
  const s = m + c;
  const P = c * n;
  const k = n + c * m;
  // 다른 후보 γ' = P/(s·c) = n/s — 나머지 두 근의 합 s − γ', 곱 P/γ' 의 판별식이 음수여야(또는 양수 근이 아니어야) 버려진다
  const g2 = q(n, s);
  // γ' = 1 이면 넓이가 늘 s/2 가 되어 셈 없이 맞힌다 — 쓰지 않는다
  if (qValue(g2) === c || qValue(g2) === 1) return null;
  const sum2 = qSub(q(s), g2);
  const prod2 = qDiv(q(P), g2);
  const disc2 = qSub(qMul(sum2, sum2), qMul(q(4), prod2));
  const imaginary = disc2.n < 0;
  if (!imaginary) return null; // 둘째 후보도 실근이면 답이 둘 — 쓰지 않는다
  const k2 = qAdd(prod2, qMul(g2, sum2)); // 그 후보로 셈한 k(허근이지만 계수는 실수)
  const area = q(n, 2);
  const ansQ = ask === "k" ? q(k) : area;
  // 실수: 둘째 후보를 버리지 않고 그것으로 셈 · 두 후보의 값을 합함 · 넓이를 ab 로(½ 빼먹음)
  const mistakes: Valued[] =
    ask === "k"
      ? [qv(k2), qv(qAdd(q(k), k2))]
      : [qv(qDiv(prod2, q(2))), qv(q(n))];
  if (mistakes.some((x) => Math.abs(x[1] - qValue(ansQ)) < 1e-9)) return null;
  if (k2.d > 12 || prod2.d > 12 || g2.d > 30) return null;
  const key = `${m},${c}`;
  const eq = `x^{3}-${s}x^{2}+kx-${P}=0`;
  const content = `삼차방정식 $${eq}$의 세 근이 어떤 직각삼각형의 세 변의 길이일 때, ${
    ask === "k" ? "상수 $k$의 값을" : "이 직각삼각형의 넓이를"
  } 구하시오.`;
  const sq = (x: Q) =>
    x.d === 1 ? `${qTex(x)}^{2}` : `\\left(${qTex(x)}\\right)^{2}`;
  const g2Tex = qTex(g2);
  const solution = [
    `세 근을 $\\alpha$, $\\beta$, $\\gamma$라 하고 빗변의 길이를 $\\gamma$라 하면, 근과 계수의 관계에서 $\\alpha+\\beta+\\gamma=${s}$, $\\alpha\\beta\\gamma=${P}$이므로 $\\alpha+\\beta=${s}-\\gamma$, $\\alpha\\beta=\\dfrac{${P}}{\\gamma}$`,
    `$\\alpha^{2}+\\beta^{2}=\\gamma^{2}$에서 $(\\alpha+\\beta)^{2}-2\\alpha\\beta=\\gamma^{2}$, 즉 $(${s}-\\gamma)^{2}-\\dfrac{${2 * P}}{\\gamma}=\\gamma^{2}$`,
    `양변에 $\\gamma$를 곱해 정리하면 $${2 * s}\\gamma^{2}-${s * s}\\gamma+${2 * P}=0$, $(\\gamma-${c})(${2 * s}\\gamma-${2 * n})=0$이므로 $\\gamma=${c}$ 또는 $\\gamma=${g2Tex}$`,
    `$\\gamma=${g2Tex}$이면 $\\alpha+\\beta=${qTex(sum2)}$, $\\alpha\\beta=${qTex(prod2)}$이고 $${sq(sum2)}-4\\times ${qTex(prod2)}<0$이므로 $\\alpha$, $\\beta$는 허근이 되어 변의 길이가 될 수 없다.`,
    `따라서 $\\gamma=${c}$이고 $\\alpha+\\beta=${m}$, $\\alpha\\beta=${n}$`,
    ask === "k"
      ? `$k=\\alpha\\beta+\\beta\\gamma+\\gamma\\alpha=\\alpha\\beta+\\gamma(\\alpha+\\beta)=${n}+${c}\\times ${m}=${k}$`
      : `빗변이 아닌 두 변의 길이가 $\\alpha$, $\\beta$이므로 넓이는 $\\dfrac{1}{2}\\alpha\\beta=\\dfrac{1}{2}\\times ${n}=${qTex(area)}$`,
  ];
  const distractors = pickFour(
    qValue(ansQ),
    mistakes,
    aroundQ(ansQ, 10),
    rankOf(key),
    0.5,
  );
  if (!distractors) return null;
  // 검토 2.2: 정수인 정답의 채움에 분수를 섞지 않는다(실수에서 나온 값이 아니다).
  const fill = ansQ.d === 1 ? around(qValue(ansQ), 1, 10) : aroundQ(ansQ, 10);
  const redo = (b: number) => pickReal(qValue(ansQ), mistakes, fill, b, 0.5);
  return attach(
    {
      key,
      tag: ask,
      body: {
        content,
        answer: $(qTex(ansQ)),
        distractors,
        solution: solution.join("\n"),
        difficulty: "심화중",
        facts: { m, c, n, s, P, form: ask === "k" ? 0 : 1 },
      },
    },
    redo,
  );
}

function h120(rng: Rng): Candidate<GapBody> | null {
  // 둘째 후보는 γ' = (m − c)/2 — m − c ≥ 4 여야 1 이 아니고, 두 변이 실수이려면 c > m/√2 (c ≥ 10)
  const c = randInt(rng, 10, 24);
  const m = c + pickOne(rng, [4, 4, 6, 8]);
  if (c * ((m * m - c * c) / 2) > 3000) return null;
  return rightTriangleRootsFrom({ m, c, ask: rng() < 0.5 ? "k" : "area" });
}

/**
 * 독립 검토(SIX1a)가 바꾼 문항 — 열쇠는 목록의 차례, 주석은 검토의 번호.
 * 1.3: 버릴 근이 2 이면 넓이가 발문의 x² 의 계수(의 절댓값)와 같아 풀지 않고 맞힌다 — 버릴 근을 3 이상으로.
 * 2.1(64): 세 변이 5, 12, 13 의 배수라 합만 보고 떠올려도 맞았다.
 */
const H120_FIX = {
  8: () => rightTriangleRootsFrom({ m: 26, c: 20, ask: "area" }), // 검토 63
  6: () => rightTriangleRootsFrom({ m: 28, c: 22, ask: "area" }), // 검토 65
  9: () => rightTriangleRootsFrom({ m: 29, c: 23, ask: "area" }), // 검토 67
  10: () => rightTriangleRootsFrom({ m: 31, c: 23, ask: "area" }), // 검토 69
  11: () => rightTriangleRootsFrom({ m: 36, c: 26, ask: "area" }), // 검토 70
  3: () => rightTriangleRootsFrom({ m: 29, c: 21, ask: "k" }), // 검토 64
};
export const H120_CATALOG = seededCatalog(
  h120,
  1201226,
  { k: 6, area: 6 },
  20000,
  H120_FIX,
);

export const GAP2_SIX_4: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "삼차방정식의 근과 계수의 관계",
    "H1-120",
    "세 근이 직각삼각형의 세 변일 때 빗변을 정하고 모르는 계수와 넓이 구하기",
    H120_CATALOG.pick,
  ),
];
