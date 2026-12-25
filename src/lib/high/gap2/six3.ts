/**
 * 공통수학1 모자란 여섯 단원 보강 ③ 제한된 범위에서 항상 성립하는 이차부등식 HC10229 (2026-12-26).
 * 보고서 `docs/planning/tracks/reports/high-common1-six-20261226.md` 3절.
 *
 *   H1-119 — 이차부등식 x² − 2kx + c ≤ 0 이 «α ≤ x ≤ β 의 모든 x 에서 성립»하고 «해의 길이가 2s 이하»인 k 의 범위.
 *            두 조건을 묶는다: 범위 조건은 두 끝의 함숫값 ≤ 0(둘 가운데 센 쪽이 하한을 정한다 — c 와 αβ 의 크기로 갈린다),
 *            길이 조건은 두 근의 차 2√(k² − c) ≤ 2s 에서 k² ≤ c + s² (상한).
 *            tag a: 왼쪽 끝 α 의 조건이 센 경우(c > αβ) · b: 오른쪽 끝 β 의 조건이 센 경우(c < αβ)
 *
 * 🔴 «같은 문항»: α · β · c · s 와 물음(개수 · 합)이 같으면 같다. 핵심 실수는 «한 끝의 조건만 쓴 것»(센 쪽이 아닌 끝).
 */
import type { Candidate } from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { q, qAdd, qTex, qValue, type Q } from "../numbers";
import { ira } from "../josa";
import { $, randInt } from "../pick";
import type { HighTypeEntry } from "../types";
import {
  around,
  aroundQ,
  attach,
  iv,
  pickFour,
  pickReal,
  qv,
  rankOf,
  seededCatalog,
  type Valued,
} from "./sixKit";

const ceilQ = (x: Q) => Math.ceil(x.n / x.d);

type M119 = {
  al: number;
  be: number;
  M: number;
  s: number;
  ask: "count" | "sum";
};

export function rangeAndLengthFrom(Mx: M119): Candidate<GapBody> | null {
  const { al, be, M, s, ask } = Mx;
  if (!(0 < al && al < be && 0 < s && s < M)) return null;
  const c = M * M - s * s;
  if (c === al * be) return null; // 두 끝의 조건이 같은 세기 — 갈리지 않는다
  const gA = q(al * al + c, 2 * al); // f(α) ≤ 0 ⇔ k ≥ gA
  const gB = q(be * be + c, 2 * be);
  const tag = qValue(gA) > qValue(gB) ? "a" : "b";
  const lo = tag === "a" ? gA : gB;
  const weak = tag === "a" ? gB : gA;
  if (qValue(lo) >= M - 1e-9) return null;
  if (lo.d > 8 || weak.d > 8) return null;
  const count = M - ceilQ(lo) + 1;
  if (count < 2) return null;
  const weakCount = M - ceilQ(weak) + 1;
  const sqrtC = Math.round(Math.sqrt(c));
  const ansQ = ask === "count" ? q(count) : qAdd(lo, q(M));
  // 실수: 센 쪽이 아닌 끝만 · 범위를 안 보고 판별식(k² ≥ c)과 길이만 · 길이를 2√(k²−c) 대신 √(k²−c) 로
  const mistakes: Valued[] =
    ask === "count"
      ? [
          iv(weakCount),
          ...(sqrtC * sqrtC === c ? [iv(M - sqrtC + 1)] : []),
          iv(count - (lo.d === 1 ? 1 : 0) - 1),
        ]
      : [qv(qAdd(weak, q(M))), ...(sqrtC * sqrtC === c ? [iv(sqrtC + M)] : [])];
  if (Math.abs(mistakes[0]![1] - qValue(ansQ)) < 1e-9) return null;
  // 길이 조건(M, s)이 같으면 범위만 바뀐 것은 같은 문항으로 본다 — 같은 상수항이 되풀이되지 않게
  const key = `${M},${s}|${ask}`;
  // 검토 2.4: 첫 문장을 끊고(«일 때»가 겹치지 않게), 개수는 «다음 두 조건을 모두 만족시키는 정수 k의 개수»로 묻는다.
  const content = `$x$에 대한 이차부등식 $x^{2}-2kx+${c}\\le 0$의 해를 $p\\le x\\le q$라 하자. ${
    ask === "count"
      ? "다음 두 조건을 모두 만족시키는 정수 $k$의 개수를 구하시오."
      : "다음 두 조건을 모두 만족시키는 실수 $k$의 값의 범위가 $\\alpha\\le k\\le\\beta$일 때, $\\alpha+\\beta$의 값을 구하시오."
  }\n(가) $${al}\\le x\\le ${be}$인 모든 실수 $x$가 이 부등식을 만족시킨다.\n(나) $q-p\\le ${2 * s}$`;
  const fTex = `f(x)=x^{2}-2kx+${c}`;
  const solution = [
    `$${fTex}$${ira(String(c))} 하면 $y=f(x)$의 그래프는 아래로 볼록하므로, (가)는 범위의 두 끝에서 $f(${al})\\le 0$, $f(${be})\\le 0$인 것과 같다.`,
    `$f(${al})=${al * al + c}-${2 * al === 1 ? "" : 2 * al}k\\le 0$에서 $k\\ge ${qTex(gA)}$, $f(${be})=${be * be + c}-${2 * be}k\\le 0$에서 $k\\ge ${qTex(gB)}$`,
    `두 조건을 함께 만족시켜야 하므로 더 큰 쪽을 따라 $k\\ge ${qTex(lo)}$`,
    // 검토 2.3: 근호 안이 0 이상인 까닭을 적고, (나)만으로 −M ≤ k ≤ M 이라 쓰지 않는다.
    `(가)에서 부등식의 해가 있으므로 $k^{2}-${c}\\ge 0$이다. (나) $p$, $q$는 방정식 $f(x)=0$의 두 근이므로 $q-p=2\\sqrt{k^{2}-${c}}$이고, $2\\sqrt{k^{2}-${c}}\\le ${2 * s}$에서 $k^{2}-${c}\\le ${s * s}$, 즉 $k^{2}\\le ${M * M}$이다.`,
    `(가)에서 $k\\ge ${qTex(lo)}$이므로 $k>0$이고, $k^{2}\\le ${M * M}$에서 $k\\le ${M}$이다. 따라서 (가), (나)를 함께 만족시키는 범위는 $${qTex(lo)}\\le k\\le ${M}$`,
    ask === "count"
      ? `따라서 정수 $k$는 $${ceilQ(lo)}$부터 $${M}$까지 $${count}$개`
      : `따라서 $\\alpha+\\beta=${qTex(lo)}+${M}=${qTex(ansQ)}$`,
  ];
  const distractors =
    ask === "count"
      ? pickFour(count, mistakes, around(count, 1, 10), rankOf(key), 0)
      : pickFour(qValue(ansQ), mistakes, aroundQ(ansQ, 10), rankOf(key));
  if (!distractors) return null;
  // 검토 2.2: 두 끝에서 얻은 값 둘을 α, β 로 본 합도 보기에 둔다(받아들이는 판정에는 넣지 않는다).
  const shown: Valued[] =
    ask === "sum" ? [...mistakes, qv(qAdd(gA, gB))] : mistakes;
  const redo = (b: number) =>
    ask === "count"
      ? pickReal(count, shown, around(count, 1, 10), b, 0)
      : pickReal(qValue(ansQ), shown, aroundQ(ansQ, 10), b);
  return attach(
    {
      key,
      tag,
      body: {
        content,
        answer: $(qTex(ansQ)),
        distractors,
        solution: solution.join("\n"),
        difficulty: "심화하",
        facts: { al, be, M, s, c, form: ask === "count" ? 0 : 1 },
      },
    },
    redo,
  );
}

function h119(rng: Rng): Candidate<GapBody> | null {
  const al = randInt(rng, 1, 5);
  const M = randInt(rng, 4, 11);
  return rangeAndLengthFrom({
    al,
    be: al + randInt(rng, 1, 4),
    M,
    s: randInt(rng, 1, M - 1),
    ask: rng() < 0.5 ? "count" : "sum",
  });
}

/** 독립 검토 2.5 — 58 · 59 는 54 · 56 과 부등식 · (나)가 같았다. 다른 문항과 (M, s)가 겹치지 않는 수로 바꾼다. */
const H119_FIX = {
  // 검토 58
  7: () => rangeAndLengthFrom({ al: 6, be: 9, M: 10, s: 8, ask: "count" }),
  // 검토 59
  11: () => rangeAndLengthFrom({ al: 8, be: 11, M: 12, s: 10, ask: "count" }),
};
export const H119_CATALOG = seededCatalog(
  h119,
  1191226,
  { a: 6, b: 6 },
  20000,
  H119_FIX,
);

export const GAP2_SIX_3: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "제한된 범위에서 항상 성립하는 이차부등식",
    "H1-119",
    "범위에서 항상 성립하는 조건과 해의 길이 조건을 함께 만족시키는 상수의 범위",
    H119_CATALOG.pick,
  ),
];
