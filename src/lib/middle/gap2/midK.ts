/**
 * 중학 보강 4차 2차 — 중3-1 그림 유형 첫 묶음 M3-138 · M3-139 · M3-141 · M3-142
 * (규칙 fix-mid2a · fix-mid3a · fix-mid3b · fix-mid4a).
 *
 * 🔴 줄마다 수를 적은 **고정 목록** — 줄의 차례가 적재기가 모으는 차례(검토 번호)다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다(`midKit`). 넷이 안 되면 단답형만.
 * 🔴 보기는 처음부터 «값이 될 수 있는 범위 안의 실수»로만 만든다(총괄 msg_3fe74b80ef4b).
 * 🔴 그림은 FigureSpec v2 — 치수선은 꼭짓점에서 꼭짓점까지 · 라벨이 선과 겹치지 않음 · 답이 그림에 없다.
 *    그림의 길이는 문항의 수에 비례한다(눈으로 재도 어긋나지 않게).
 * 🔴 상황 · 수치는 우리가 지었다 — 기출 · 문제집의 문장과 수를 옮기지 않는다.
 *
 * | 단원 | 쓸 수 있는 도구 | 쓰면 안 되는 도구 |
 * |---|---|---|
 * | 근호를 포함한 식의 계산 | 제곱근의 곱셈 · 나눗셈 · 근호 밖으로 · 덧셈 · 뺄셈 · 중2 의 피타고라스 정리 · 중1 의 입체 | 분모가 두 항인 유리화 · 인수분해 |
 * | 다항식의 곱셈 | 곱셈 공식 · 전개 · 중2 의 넓이 | 인수분해 · 이차방정식 |
 * | 인수분해의 응용 | 공통인수 · 합차 · 완전제곱식으로 묶기 · 수의 계산 | 이차방정식 · 이차함수 |
 */
import { M } from "../chooseShared";
import { dimText } from "../figureDims";
import type { TypeEntry } from "../types";
import {
  type Built,
  fixedCatalog,
  lin,
  type Named,
  near,
  type Opt,
  type WrongOpt,
} from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 굵게 반올림하면 «점이 선분 위에 있다»는 엔진의 검사에 걸린다. */
const r4 = (v: number) => Math.round(v * 1e6) / 1e6;
type XY = readonly [number, number];
const AREA = (n: number | string) => `$${n}\\,\\mathrm{cm}^{2}$`;
const CM = "\\,\\mathrm{cm}";

/** √N 을 가장 간단히 — [바깥, 안] (N = 바깥² × 안) */
function simp(N: number): [number, number] {
  let out = 1;
  let inn = N;
  for (let f = 2; f * f <= inn; f += 1)
    while (inn % (f * f) === 0) {
      inn /= f * f;
      out *= f;
    }
  return [out, inn];
}
/** c√k 의 글 — k=1 이면 c, c=1 이면 √k */
const rt = (c: number, k: number) =>
  k === 1 ? `${c}` : `${c === 1 ? "" : c}\\sqrt{${k}}`;
/** 넓이 k·p² 인 정사각형의 한 변 — «√(kp²)=p√k», p=1 이면 «√k» 하나 */
const sideEq = (k: number, p: number) =>
  p === 1 ? `\\sqrt{${k}}` : `\\sqrt{${k * p * p}}=${rt(p, k)}`;
/** √N 을 간단히 한 글 */
const sq = (N: number) => {
  const [o, i] = simp(N);
  return rt(o, i);
};
/** 분수 p/q (기약) — 정수면 정수 */
function fr(p: number, q: number): string {
  const g = gcd(p, q);
  const [a, b] = [p / g, q / g];
  const s = a * b < 0 ? "-" : "";
  return Math.abs(b) === 1
    ? `${a / b}`
    : `${s}\\dfrac{${Math.abs(a)}}{${Math.abs(b)}}`;
}

/**
 * 이름 붙은 실수의 보기 — 값이 범위 (lo, hi) 안이고 정답과 다른 것만, 앞에서부터 넷.
 * 넷이 안 되면 빈 목록(단답형만).
 */
function wrongsIn(
  right: Opt,
  wrong: readonly WrongOpt[],
  lo: number,
  hi: number,
): string[] {
  const seen: Opt[] = [right];
  const out: string[] = [];
  for (const w of wrong) {
    if (!(w.v > lo + 1e-9 && w.v < hi - 1e-9)) continue;
    if (seen.some((s) => near(s.v, w.v) || s.tex === w.tex)) continue;
    seen.push(w);
    out.push(M(w.tex));
    if (out.length === 4) return out;
  }
  return [];
}
const namedOf = (w: readonly WrongOpt[]): Named[] =>
  w.map((x) => ({ name: x.name, v: x.v }));

// ───────────────────────────── M3-138 근호를 포함한 식의 계산 — 정사각형 ─────────────────────────────

/**
 * 094 `stair` — 넓이가 k·p² 인 정사각형 셋을 밑변을 맞춰 겹치지 않게 이어 붙인 도형의 둘레.
 * 둘레 = 2(p₁+p₂+p₃)√k + (p₁ + p₃ + |p₁−p₂| + |p₂−p₃|)√k — 계단의 세로를 빼먹는 실수가 핵심.
 * 값이 될 수 있는 범위: 밑변의 두 배(2Σ)보다 크고 네 둘레의 합(4Σ)보다 작다.
 */
type StairRow = {
  tag: "stair";
  k: number;
  p: readonly [number, number, number];
};
function stairFrom({ k, p }: StairRow): Built {
  const [a, b, c] = p;
  const S = a + b + c;
  const steps = Math.abs(a - b) + Math.abs(b - c);
  const P = 2 * S + a + c + steps;
  const right: Opt = { tex: rt(P, k), v: P * Math.sqrt(k) };
  const o = (name: string, n: number): WrongOpt => ({
    name,
    tex: rt(n, k),
    v: n * Math.sqrt(k),
  });
  // 보기는 모두 √k 의 배수 — 근호 안의 수가 다른 보기는 풀지 않고 지워진다(fix-mid5a 고칠 흠 4)
  const wrong: WrongOpt[] = [
    o("계단의 세로(높이의 차)를 빼먹음", 2 * S + a + c),
    o("맞닿은 변을 한 번만 뺌", 4 * S - Math.min(a, b) - Math.min(b, c)),
    o("높이의 차를 두 번씩 셈", P + steps),
    o("높이의 차를 앞의 것 하나만 셈", 2 * S + a + c + Math.abs(a - b)),
    o("높이의 차를 뒤의 것 하나만 셈", 2 * S + a + c + Math.abs(b - c)),
  ];
  const areas = p.map((x) => k * x * x);
  return {
    key: `stair|${k}|${p.join(",")}`,
    tag: "stair",
    answer: right.v,
    named: namedOf(wrong),
    core: ["계단의 세로(높이의 차)를 빼먹음"],
    body: {
      content: `그림은 넓이가 각각 $${areas[0]}${CM}^{2}$, $${areas[1]}${CM}^{2}$, $${areas[2]}${CM}^{2}$인 정사각형 세 개를 밑변이 한 직선 위에 오도록 겹치지 않게 이어 붙인 것이다. 이 도형의 둘레의 길이를 구하시오.`,
      answer: M(`${rt(P, k)}${CM}`),
      distractors: wrongsIn(
        right,
        wrong,
        2 * S * Math.sqrt(k),
        4 * S * Math.sqrt(k),
      ).map((d) => d.replace(/\$$/, `${CM}$`)),
      solution: [
        `세 정사각형의 한 변의 길이는 차례로 ${[a, b, c].map((x) => `$${sideEq(k, x)}$`).join(", ")}이다.`,
        `가로로 놓인 변은 아래쪽에 $${rt(a, k)}+${rt(b, k)}+${rt(c, k)}=${rt(S, k)}$, 위쪽에도 모두 합해 $${rt(S, k)}$이다.`,
        `세로로 놓인 변의 길이는 양 끝에서 $${rt(a, k)}$, $${rt(c, k)}$이고, 두 정사각형이 맞닿은 곳에서 높이의 차인 ${[
          [a, b],
          [b, c],
        ]
          .map(([x, y]) => `$${rt(Math.abs(x - y), k)}$`)
          .join(", ")}이다.`,
        `따라서 둘레의 길이는 $2\\times ${rt(S, k)}+${rt(a, k)}+${rt(c, k)}+${rt(steps, k)}=${rt(P, k)}${CM}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { k, a, b, c, P },
      figureSpec: stairFigure(k, p),
    },
  };
}

function stairFigure(k: number, p: readonly number[]) {
  const top = Math.max(...p);
  const u = Math.min(64, 300 / p.reduce((s, x) => s + x, 0));
  const at = ([x, y]: XY) => [r4(20 + x * u), r4(20 + (top - y) * u)];
  const xs = [0, p[0]!, p[0]! + p[1]!, p[0]! + p[1]! + p[2]!];
  const points: Record<string, number[]> = {};
  const segments: Record<string, [string, string]> = {};
  const labels: Record<string, unknown> = {};
  xs.forEach((x, i) => (points[`B${i}`] = at([x, 0])));
  p.forEach((h, i) => {
    points[`L${i}`] = at([xs[i]!, h]);
    points[`R${i}`] = at([xs[i + 1]!, h]);
    segments[`t${i}`] = [`L${i}`, `R${i}`];
    segments[`b${i}`] = [`B${i}`, `B${i + 1}`];
    // 작은 정사각형은 글자가 변에 닿는다 — 줄이지 않고 정사각형 밖 아래에 같은 크기로(fix-mid5a 고칠 흠 4)
    const inside = h * u >= 70;
    points[`M${i}`] = at([(xs[i]! + xs[i + 1]!) / 2, inside ? h / 2 : 0]);
    labels[`M${i}`] = inside
      ? { text: AREA(k * h * h), dx: 0, dy: 0 }
      : { text: AREA(k * h * h), position: "S" };
  });
  segments.v0 = ["B0", "L0"];
  segments.v3 = ["B3", "R2"];
  // 맞닿은 곳 — 아래에서 낮은 쪽 꼭짓점까지, 거기서 높은 쪽 꼭짓점까지
  for (const j of [1, 2]) {
    const [lo, hi] =
      p[j - 1]! <= p[j]! ? [`R${j - 1}`, `L${j}`] : [`L${j}`, `R${j - 1}`];
    segments[`v${j}a`] = [`B${j}`, lo];
    if (p[j - 1] !== p[j]) segments[`v${j}b`] = [lo, hi];
  }
  return { version: 2, points, segments, labels };
}

/**
 * 037 `overlap` — 정사각형 A, B, C 를 B 의 한 꼭짓점이 A 의 두 대각선의 교점에, C 의 한 꼭짓점이 B 의 두 대각선의
 * 교점에 오도록(변끼리 평행하게) 겹쳐 놓은 도형의 둘레 → C 의 넓이.
 * 둘레 = 4(p+q+r)√k − 2(p + q)√k — 겹친 작은 정사각형의 두 변씩을 빼먹는 실수가 핵심.
 * 값이 될 수 있는 범위: C 의 한 변은 B 의 반보다 길다(그림처럼 겹치려면) → 넓이 > k·q²/4.
 */
type OverlapRow = {
  tag: "overlap";
  k: number;
  p: number;
  q: number;
  r: number;
  /** 넷째 보기 — 근호 안의 수를 안 곱함(기본) 또는 A 의 둘레를 빠뜨림 */
  fourth?: "aPerim";
};
function overlapFrom({ k, p, q, r, fourth }: OverlapRow): Built {
  // C 가 A 와 겹치지 않고(q ≥ p) B 보다 크다(r ≥ q) — 그림에서 C 는 B 보다 크다
  if (!(q >= p && r >= q)) throw new Error(`겹친 꼴이 아니다`);
  const P = 2 * p + 2 * q + 4 * r;
  const [Ap, Aq, Ar] = [k * p * p, k * q * q, k * r * r];
  const right: Opt = { tex: `${Ar}`, v: Ar };
  // 둘레에서 거꾸로 구한 C 의 한 변(√k 의 계수)을 넓이로
  const back = (sideCoef: number, name: string): WrongOpt[] =>
    sideCoef > 0
      ? [
          {
            name,
            tex: fr(k * Math.round(sideCoef * 4) ** 2, 16),
            v: k * sideCoef * sideCoef,
          },
        ]
      : [];
  // 보기는 모두 넓이 — 한 변 · 둘레처럼 넓이가 아닌 값은 쓰지 않는다. 그림에서 C 는 B 보다 크다(fix-mid5a)
  const rootless: WrongOpt = {
    name: "한 변을 제곱할 때 근호 안의 수를 곱하지 않음",
    tex: `${r * r}`,
    v: r * r,
  };
  const aPerim = back((P - 2 * q + 2 * p) / 4, "A 의 둘레를 빠뜨림");
  const wrong: WrongOpt[] = [
    ...back((P - 4 * p - 4 * q) / 4, "겹친 부분을 빼지 않음"),
    ...back((P - 3 * p - 3 * q) / 4, "겹친 부분을 한 변씩만 뺌"),
    ...back(P / 4, "겹친 정사각형의 한 변을 반으로 보지 않음"),
    ...(fourth === "aPerim" ? [...aPerim, rootless] : [rootless, ...aPerim]),
  ];
  return {
    key: `overlap|${k}|${p}|${q}|${r}`,
    tag: "overlap",
    answer: Ar,
    named: namedOf(wrong),
    core: ["겹친 부분을 빼지 않음"],
    body: {
      content: `그림과 같이 세 정사각형 A, B, C를 B의 한 꼭짓점이 A의 두 대각선의 교점에, C의 한 꼭짓점이 B의 두 대각선의 교점에 오도록 변끼리 평행하게 겹쳐 놓았다. A, B의 넓이가 각각 $${Ap}${CM}^{2}$, $${Aq}${CM}^{2}$이고 겹쳐서 만든 도형의 바깥 둘레의 길이가 $${rt(P, k)}${CM}$일 때, C의 넓이를 구하시오.`,
      answer: M(`${Ar}${CM}^{2}`),
      distractors: wrongsIn(right, wrong, Aq, Infinity).map((d) =>
        d.replace(/\$$/, `${CM}^{2}$`),
      ),
      solution: [
        `A, B의 한 변의 길이는 $${sideEq(k, p)}$, $${sideEq(k, q)}$이다. C의 한 변의 길이를 $x${CM}$라 하자.`,
        `A와 B가 겹친 부분은 한 변이 $${rt(p, k)}$의 반인 정사각형이고, 이 부분의 두 변씩이 A와 B의 둘레에서 도형 안으로 들어간다. 그래서 둘레는 A, B의 둘레의 합에서 $${rt(p, k)}\\times 2$만큼 줄어든다.`,
        `B와 C도 마찬가지로 $${rt(q, k)}\\times 2$만큼 줄어든다.`,
        `따라서 $4\\times ${rt(p, k)}+4\\times ${rt(q, k)}+4x-${rt(2 * p, k)}-${rt(2 * q, k)}=${rt(P, k)}$, $4x=${rt(4 * r, k)}$, $x=${rt(r, k)}$이다.`,
        `C의 넓이는 $(${rt(r, k)})^{2}=${Ar}${CM}^{2}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { k, p, q, r, P },
      figureSpec: overlapFigure(p, q, r),
    },
  };
}

function overlapFigure(p: number, q: number, r: number) {
  const L2 = p / 2;
  const L3 = p / 2 + q / 2;
  const ext = L3 + r;
  const u = 300 / ext;
  const at = ([x, y]: XY) => [r4(20 + x * u), r4(20 + (ext - y) * u)];
  const points: Record<string, number[]> = {};
  const segments: Record<string, [string, string]> = {};
  (
    [
      ["a", 0, p],
      ["b", L2, q],
      ["c", L3, r],
    ] as const
  ).forEach(([n, o, s]) => {
    points[`${n}1`] = at([o, o]);
    points[`${n}2`] = at([o + s, o]);
    points[`${n}3`] = at([o + s, o + s]);
    points[`${n}4`] = at([o, o + s]);
    for (let i = 1; i <= 4; i += 1)
      segments[`s${n}${i}`] = [`${n}${i}`, `${n}${(i % 4) + 1}`];
  });
  // 이름표는 겹치지 않은 자리 한가운데
  // A 의 왼쪽 아래 4 분의 1 — x=p/2 에는 B 의 왼쪽 변이 지나간다
  points.LA = at([p / 4, p / 4]);
  points.LB = at([(p + L2 + q) / 2, (p / 2 + L3) / 2]);
  points.LC = at([(L2 + q + L3 + r) / 2, L3 + r / 2]);
  return {
    version: 2,
    points,
    segments,
    labels: {
      LA: { text: "A", dx: 0, dy: 0 },
      LB: { text: "B", dx: 0, dy: 0 },
      LC: { text: "C", dx: 0, dy: 0 },
    },
  };
}

// ───────────────────────────── M3-139 근호를 포함한 식의 계산 — 입체 ─────────────────────────────

/**
 * 069 `cyl` — 원기둥의 전개도에서 옆면인 직사각형의 가로 2πr = 2a√b π, 세로 h = c√d → 부피 πr²h.
 * 가로를 지름 × π 로 보아 반지름을 두 배로 하는 실수가 핵심. 값의 범위는 양수뿐이라 거르지 않는다.
 */
type CylRow = {
  tag: "cyl";
  a: number;
  b: number;
  c: number;
  d: number;
  /** «원뿔처럼 1/3» 대신 «두 밑면이라 2 를 곱함»(정답보다 큰 보기) — 정답의 크기 자리를 옮긴다(fix-mid5a 고칠 흠 11) */
  twice?: true;
};
function cylFrom({ a, b, c, d, twice }: CylRow): Built {
  const R2 = a * a * b; // r² 의 값
  const V = R2 * c; // 부피 = V √d π
  const pi = (coef: string) => `${coef === "1" ? "" : coef}\\pi`;
  const right: Opt = { tex: pi(rt(V, d)), v: V * Math.sqrt(d) * Math.PI };
  const [rdO, rdI] = simp(b * d);
  const wrong: WrongOpt[] = [
    {
      name: "가로를 πr 로 보아 반지름을 두 배로",
      tex: pi(rt(4 * V, d)),
      v: 4 * V * Math.sqrt(d) * Math.PI,
    },
    {
      name: "r² 대신 r 을 곱함",
      tex: pi(rt(a * c * rdO, rdI)),
      v: a * c * Math.sqrt(b * d) * Math.PI,
    },
    twice
      ? {
          name: "밑면이 둘이라 밑넓이에 2 를 곱함",
          tex: pi(rt(2 * V, d)),
          v: 2 * V * Math.sqrt(d) * Math.PI,
        }
      : {
          name: "원뿔처럼 1/3 을 곱함",
          tex: V % 3 === 0 ? pi(rt(V / 3, d)) : `\\dfrac{${rt(V, d)}}{3}\\pi`,
          v: (V * Math.sqrt(d) * Math.PI) / 3,
        },
    {
      name: "옆넓이를 구함",
      tex: pi(rt(2 * a * c * rdO, rdI)),
      v: 2 * a * c * Math.sqrt(b * d) * Math.PI,
    },
    {
      name: "r 을 제곱할 때 근호 안의 수를 제곱하지 않음",
      tex: pi(rt(a * a * c * simp(b * d)[0], simp(b * d)[1])),
      v: a * a * c * Math.sqrt(b) * Math.sqrt(d) * Math.PI,
    },
  ];
  const W = `${rt(2 * a, b)}\\pi`;
  const H = rt(c, d);
  return {
    key: `cyl|${a}|${b}|${c}|${d}`,
    tag: "cyl",
    answer: right.v,
    named: namedOf(wrong),
    core: ["가로를 πr 로 보아 반지름을 두 배로"],
    body: {
      content: `그림은 원기둥의 전개도이다. 옆면인 직사각형의 가로의 길이가 $${W}${CM}$, 세로의 길이가 $${H}${CM}$일 때, 이 원기둥의 부피를 구하시오.`,
      answer: M(`${right.tex}${CM}^{3}`),
      distractors: wrongsIn(right, wrong, 0, Infinity).map((x) =>
        x.replace(/\$$/, `${CM}^{3}$`),
      ),
      solution: [
        `옆면의 가로의 길이는 밑면의 둘레의 길이와 같으므로 밑면의 반지름의 길이를 $r${CM}$라 하면 $2\\pi r=${W}$, $r=${rt(a, b)}$이다.`,
        `밑면의 넓이는 $\\pi\\times(${rt(a, b)})^{2}=${pi(String(R2))}$이고, 높이는 옆면의 세로의 길이 $${H}$이다.`,
        `따라서 부피는 $${pi(String(R2))}\\times ${H}=${right.tex}${CM}^{3}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, c, d, V },
      // 근호는 윗줄이 있는 조판으로, 발문과 같은 차례(2√5π)로 쓴다(fix-mid5a 고칠 흠 5)
      figureSpec: cylFigure(
        a * Math.sqrt(b),
        c * Math.sqrt(d),
        `$${W}${CM}$`,
        `$${H}${CM}$`,
      ),
    },
  };
}

function cylFigure(r: number, h: number, W: string, H: string) {
  const w = 2 * Math.PI * r;
  // 가로 치수는 직사각형 안쪽으로 — 밑의 원과 겹치지 않게. 안쪽에 글자가 들어갈 높이가 있어야 한다
  if (h < 0.25 * w || h > 0.6 * w)
    throw new Error(`전개도의 옆면 비율이 맞지 않다: ${h / w}`);
  const tall = h + 4 * r;
  const u = Math.min(300 / w, 300 / tall);
  const cx = w * 0.3; // 두 밑면은 가로의 왼쪽 30% 자리에 붙인다(치수 글자 자리를 비운다)
  const at = ([x, y]: XY) => [r4(20 + x * u), r4(20 + (tall - 2 * r - y) * u)];
  return {
    version: 2,
    points: {
      A: at([0, h]),
      B: at([0, 0]),
      C: at([w, 0]),
      D: at([w, h]),
      O1: at([cx, h + r]),
      O2: at([cx, -r]),
    },
    circles: {
      top: { center: "O1", radius: r4(r * u) },
      bot: { center: "O2", radius: r4(r * u) },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
    },
    dimensions: {
      dW: {
        points: ["B", "C"],
        label: W,
        stroke: "dot",
        bow: 0.05,
        side: "in",
      },
      dH: {
        points: ["C", "D"],
        label: H,
        stroke: "dot",
        bow: 0.15,
        side: "out",
      },
    },
  };
}

/**
 * 072 `cube` — 겉넓이가 S 인 정육면체의 대각선 → √3 a (a = √(S/6)). 그림 없음.
 * 면의 대각선 √2 a 와 헷갈리는 실수가 핵심. 범위: 한 모서리 이상(«한 모서리» 보기를 넣는다)이고 모서리 셋의 합보다 짧다.
 *
 * 정육면체는 모두 닮음이라 «겉넓이 → 대각선»만으로는 여섯이 한 문항이다(fix-mid5a 고칠 흠 4) — 셋은 묻는 것을 바꾼다:
 * 대각선 → 겉넓이(`area`) · 대각선 → 부피(`vol`) · 밑면이 정사각형인 직육면체의 대각선(`cuboid`).
 */
type CubeRow =
  | { tag: "cube"; ask: "diag"; S: number; edge?: true }
  | { tag: "cube"; ask: "area"; c: number; d: number }
  | { tag: "cube"; ask: "vol"; c: number; d: number }
  | { tag: "cube"; ask: "cuboid"; s: number; vc: number };

function cubeFrom(row: CubeRow): Built {
  if (row.ask === "diag") return diagFrom(row);
  if (row.ask === "area") return areaFrom(row);
  if (row.ask === "vol") return volFrom(row);
  return cuboidFrom(row);
}

/** (N/D)^{3/2} = (N/D)√(N/D) 의 글과 값 */
function pow32(N: number, D: number): Opt {
  const [o, i] = simp(N * D);
  const num = N * o;
  const den = D * D;
  const g = gcd(num, den);
  const [p, q] = [num / g, den / g];
  const body = rt(p, i);
  return {
    tex: q === 1 ? body : `\\dfrac{${body}}{${q}}`,
    v: (N / D) ** 1.5,
  };
}

/** 대각선이 c√d 인 정육면체의 겉넓이 — a² = c²d/3 */
function areaFrom({ c, d }: { c: number; d: number }): Built {
  const D2 = c * c * d;
  if (D2 % 3) throw new Error(`a² 가 정수가 아니다`);
  const a2 = D2 / 3;
  const ans = 6 * a2;
  const named: Named[] = [
    { name: "정육면체의 대각선을 면의 대각선으로 봄", v: 3 * D2 },
    { name: "대각선을 한 모서리로 봄", v: 6 * D2 },
    { name: "옆면 네 개의 넓이만 더함", v: 4 * a2 },
    { name: "한 면의 넓이를 구함", v: a2 },
  ];
  const wrong: WrongOpt[] = named.map((x) => ({ ...x, tex: `${x.v}` }));
  const right: Opt = { tex: `${ans}`, v: ans };
  const diag = rt(c, d);
  return {
    key: `cube-area|${c}|${d}`,
    tag: "cube",
    answer: ans,
    named,
    core: ["정육면체의 대각선을 면의 대각선으로 봄"],
    body: {
      content: `대각선의 길이가 $${diag}${CM}$인 정육면체의 겉넓이를 구하시오.`,
      answer: M(`${ans}${CM}^{2}`),
      distractors: wrongsIn(right, wrong, 0, Infinity).map((x) =>
        x.replace(/\$$/, `${CM}^{2}$`),
      ),
      solution: [
        `한 모서리의 길이를 $a${CM}$라 하면 정육면체의 대각선의 길이는 $\\sqrt{a^{2}+a^{2}+a^{2}}=\\sqrt{3}a$이다.`,
        `$\\sqrt{3}a=${diag}$의 양변을 제곱하면 $3a^{2}=${D2}$, $a^{2}=${a2}$이다.`,
        `따라서 겉넓이는 $6a^{2}=6\\times ${a2}=${ans}${CM}^{2}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c, d, a2 },
    },
  };
}

/** 대각선이 c√d 인 정육면체의 부피 — a² = c²d/3, a³ = a²·a */
function volFrom({ c, d }: { c: number; d: number }): Built {
  const D2 = c * c * d;
  if (D2 % 3) throw new Error(`a² 가 정수가 아니다`);
  const a2 = D2 / 3;
  const right = pow32(a2, 1);
  const [o, i] = simp(a2);
  const wrong: WrongOpt[] = [
    { name: "정육면체의 대각선을 면의 대각선으로 봄", ...pow32(D2, 2) },
    { name: "대각선을 한 모서리로 봄", ...pow32(D2, 1) },
    { name: "√3 대신 3 으로 나눔", ...pow32(D2, 9) },
    {
      name: "세제곱 대신 3 을 곱함",
      tex: rt(3 * o, i),
      v: 3 * Math.sqrt(a2),
    },
  ];
  return {
    key: `cube-vol|${c}|${d}`,
    tag: "cube",
    answer: right.v,
    named: namedOf(wrong),
    core: ["정육면체의 대각선을 면의 대각선으로 봄"],
    body: {
      content: `대각선의 길이가 $${rt(c, d)}${CM}$인 정육면체의 부피를 구하시오.`,
      answer: M(`${right.tex}${CM}^{3}`),
      distractors: wrongsIn(right, wrong, 0, Infinity).map((x) =>
        x.replace(/\$$/, `${CM}^{3}$`),
      ),
      solution: [
        `한 모서리의 길이를 $a${CM}$라 하면 정육면체의 대각선의 길이는 $\\sqrt{a^{2}+a^{2}+a^{2}}=\\sqrt{3}a$이다.`,
        `$\\sqrt{3}a=${rt(c, d)}$의 양변을 제곱하면 $3a^{2}=${D2}$, $a^{2}=${a2}$이므로 $a=${sq(a2)}$이다.`,
        `따라서 부피는 $a^{3}=a^{2}\\times a=${a2}\\times ${sq(a2)}=${right.tex}${CM}^{3}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c, d, a2 },
    },
  };
}

/** 밑면이 한 변 √s 인 정사각형, 부피 vc√s 인 직육면체의 대각선 — 높이 h = (vc/s)√s */
function cuboidFrom({ s, vc }: { s: number; vc: number }): Built {
  if (vc % s) throw new Error(`높이의 계수가 정수가 아니다`);
  const hc = vc / s;
  const h2 = hc * hc * s;
  const D2 = 2 * s + h2;
  const right: Opt = { tex: sq(D2), v: Math.sqrt(D2) };
  const o = (name: string, N: number): WrongOpt => ({
    name,
    tex: sq(N),
    v: Math.sqrt(N),
  });
  const wrong: WrongOpt[] = [
    o("밑면의 대각선을 구함", 2 * s),
    o("옆면의 대각선을 구함", s + h2),
    // «세 모서리의 합» 대신 — 여섯에서 정답의 크기 자리가 한 곳에 몰리지 않게(fix-mid5a 고칠 흠 11)
    o("높이를 밑면의 한 변과 같다고 보아 정육면체로 셈", 3 * s),
    o("높이를 부피의 계수로 봄", 2 * s + vc * vc),
  ];
  return {
    key: `cube-cuboid|${s}|${vc}`,
    tag: "cube",
    answer: right.v,
    named: namedOf(wrong),
    core: ["옆면의 대각선을 구함"],
    body: {
      content: `밑면은 한 변의 길이가 $\\sqrt{${s}}${CM}$인 정사각형이고 부피가 $${rt(vc, s)}${CM}^{3}$인 직육면체의 대각선의 길이를 구하시오.`,
      answer: M(`${right.tex}${CM}`),
      distractors: wrongsIn(right, wrong, 0, Infinity).map((x) =>
        x.replace(/\$$/, `${CM}$`),
      ),
      solution: [
        `밑면의 넓이는 $(\\sqrt{${s}})^{2}=${s}$이므로 높이는 $${rt(vc, s)}\\div ${s}=${rt(hc, s)}$이다.`,
        `직육면체의 대각선의 길이는 $\\sqrt{(\\sqrt{${s}})^{2}+(\\sqrt{${s}})^{2}+(${rt(hc, s)})^{2}}=\\sqrt{${s}+${s}+${h2}}=${sq(D2) === `${Math.sqrt(D2)}` ? `\\sqrt{${D2}}=` : ""}${right.tex}${CM}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { s, vc, D2 },
    },
  };
}

function diagFrom({ S, edge }: { S: number; edge?: true }): Built {
  if (S % 6 !== 0) throw new Error(`S 는 6 의 배수`);
  const a2 = S / 6;
  const a = Math.sqrt(a2);
  const right: Opt = { tex: sq(3 * a2), v: Math.sqrt(3) * a };
  const edgeOpt: WrongOpt = {
    name: "한 모서리의 길이를 답함",
    tex: sq(a2),
    v: a,
  };
  const wrong: WrongOpt[] = [
    { name: "면의 대각선을 구함", tex: sq(2 * a2), v: Math.SQRT2 * a },
    // fix-mid5a — 16 · 19 는 «S/4» 대신 «한 모서리»를 보기에 넣어 정답의 크기 자리를 옮긴다
    ...(edge ? [edgeOpt] : []),
    {
      name: "모서리와 면의 대각선을 더함",
      // 단위가 합 전체에 붙게 괄호로
      tex: `(${sq(a2)}+${sq(2 * a2)})`,
      v: a + Math.SQRT2 * a,
    },
    ...(edge
      ? []
      : [
          (() => {
            // √(3S/4) = √(3S)/2 를 가장 간단히
            const [o, i] = simp(3 * S);
            return {
              name: "한 면의 넓이를 S/4 로 봄",
              tex: o % 2 === 0 ? rt(o / 2, i) : `\\dfrac{${rt(o, i)}}{2}`,
              v: Math.sqrt((3 * S) / 4),
            };
          })(),
        ]),
    { name: "면이 셋인 줄 알고 a²=S/3 으로 봄", tex: sq(S), v: Math.sqrt(S) },
    ...(edge ? [] : [edgeOpt]),
  ];
  return {
    key: `cube|${S}`,
    tag: "cube",
    answer: right.v,
    named: namedOf(wrong),
    core: ["면의 대각선을 구함"],
    body: {
      content: `겉넓이가 $${S}${CM}^{2}$인 정육면체의 대각선의 길이를 구하시오.`,
      answer: M(`${right.tex}${CM}`),
      distractors: wrongsIn(right, wrong, a - 1e-6, 3 * a + 1e-6).map((x) =>
        x.replace(/\$$/, `${CM}$`),
      ),
      solution: [
        `한 모서리의 길이를 $a${CM}$라 하면 $6a^{2}=${S}$, $a^{2}=${a2}$이므로 $a=${sq(a2)}$이다.`,
        `한 면의 대각선의 길이는 $\\sqrt{a^{2}+a^{2}}=\\sqrt{2}a$이고, 정육면체의 대각선은 이 대각선과 모서리 하나를 두 변으로 하는 직각삼각형의 빗변이므로 $\\sqrt{(\\sqrt{2}a)^{2}+a^{2}}=\\sqrt{3}a$이다.`,
        `따라서 대각선의 길이는 $\\sqrt{3}\\times ${sq(a2)}=${right.tex}${CM}$이다.`,
      ].join("\n"),
      // 공식 두 번으로 끝나는 표준 문항(fix-mid5a 난도)
      difficulty: "기본",
      facts: { S, a2 },
    },
  };
}

// ───────────────────────────── M3-141 다항식의 곱셈 — 사다리꼴 ─────────────────────────────

/** ax+b 의 글 */
const lx = ([a, b]: readonly [number, number]) =>
  lin([
    [a, "x"],
    [b, ""],
  ]);
/** (a₁x+b₁)(a₂x+b₂) 의 전개 [x², x, 1] */
const mulL = (
  [a, b]: readonly [number, number],
  [c, d]: readonly [number, number],
): [number, number, number] => [a * c, a * d + b * c, b * d];
const quadTex = ([p, q, r]: readonly number[]) =>
  lin([
    [p!, "x^{2}"],
    [q!, "x"],
    [r!, ""],
  ]);
/** 항이 둘 이상인 식인가 — 첫 글자 뒤에 + 나 − 가 있으면 */
const many = (t: string) => /[+-]/.test(t.slice(1));
/** 홑항은 괄호 없이(fix-mid5a 고칠 흠 5) */
const par = (t: string) => (many(t) ? `(${t})` : t);
/** 두 식의 곱 — 홑항을 앞에 괄호 없이, 홑항끼리는 × 로 */
function prod(a: string, b: string): string {
  if (!many(a) && !many(b)) return `${a}\\times ${b}`;
  if (!many(a)) return `${a}(${b})`;
  if (!many(b)) return `${b}(${a})`;
  return `(${a})(${b})`;
}

/** [x², x, 1] 을 x=t 에서 */
const at2 = ([p, q, r]: readonly number[], t: number) =>
  p! * t * t + q! * t + r!;

/**
 * 017 `trap` — ∠A=∠B=90° 인 사다리꼴 ABCD(윗변 AD, 아랫변 BC, 높이 AB 가 x 의 일차식) 에서
 * 점 M 이 변 CD 의 중점일 때 사각형 ABCM 의 넓이 = 사다리꼴 − △AMD = AB(AD + 2BC)/4.
 * △AMD 의 높이를 AB 로 보는 실수가 핵심(M 이 중점이라 높이는 AB 의 반).
 * 값의 범위: 0 보다 크고 사다리꼴의 넓이보다 작다(x 를 그림의 값에서 견준다).
 */
type TrapRow = {
  tag: "trap";
  AD: readonly [number, number];
  BC: readonly [number, number];
  AB: readonly [number, number];
  /** 그림의 x */
  x0: number;
  /** «△ABM» 대신 «△AMD 에 1/2 을 두 번 곱함»(정답보다 큰 보기) — 정답의 크기 자리를 옮긴다(fix-mid5a 고칠 흠 11) */
  halfTwice?: true;
};
function trapFrom({ AD, BC, AB, x0, halfTwice }: TrapRow): Built {
  // 오답의 계수까지 정수가 되게 — AD 는 짝수, AB 는 4 의 배수(△AMD = AD·AB/8)
  if (AD[0] % 2 || AD[1] % 2 || AB[0] % 4 || AB[1] % 4)
    throw new Error(`AD 는 짝수, AB 는 4 의 배수 계수`);
  const half = (v: readonly [number, number]) =>
    [v[0] / 2, v[1] / 2] as [number, number];
  const hAB = half(AB);
  // ABCM = (AB/2)·(AD/2 + BC)
  const inner: [number, number] = [AD[0] / 2 + BC[0], AD[1] / 2 + BC[1]];
  const ans = mulL(hAB, inner);
  const trap = mulL(hAB, [AD[0] + BC[0], AD[1] + BC[1]]);
  // △AMD = ½ × AD × (AB/2) = (AD/2)(AB/2) — 한 번 더 반으로 나누지 않는다(fix-mid5a 막는 흠 가)
  const tri = mulL(hAB, half(AD));
  const val = (t: readonly number[]) => at2(t, x0);
  const W = (name: string, t: readonly number[]): WrongOpt => ({
    name,
    tex: quadTex(t),
    v: val(t),
  });
  const wrong: WrongOpt[] = [
    // △AMD 를 AD × AB ÷ 2 로 — 사다리꼴에서 빼면 BC × AB ÷ 2
    W("△AMD 의 높이를 AB 로 봄", mulL(hAB, BC)),
    halfTwice
      ? W(
          "△AMD 의 넓이에 1/2 을 두 번 곱함",
          trap.map((v, i) => v - tri[i]! / 2),
        )
      : W(
          "△ABM 의 넓이를 구함",
          mulL(hAB, half([AD[0] + BC[0], AD[1] + BC[1]])),
        ),
    W("△AMD 의 넓이를 구함", tri),
    // 정답이 늘 가장 큰 보기가 되지 않게 «사다리꼴 전체»를 넣는다(fix-mid5a 고칠 흠 5)
    W("사다리꼴의 넓이를 구함", trap),
    W("곱셈 공식에서 x 의 계수(가운데 항)를 빠뜨림", [ans[0], 0, ans[2]]),
  ];
  const right: Opt = { tex: quadTex(ans), v: val(ans) };
  // 계수가 같은지까지 — 값만 같고 식이 다른 보기는 없다(x0 은 하나의 확인일 뿐)
  for (const w of wrong)
    if (w.tex !== right.tex && near(w.v, right.v))
      throw new Error(`그림의 x 에서 값이 같다: ${w.name}`);
  return {
    key: `trap|${AD}|${BC}|${AB}`,
    tag: "trap",
    answer: right.v,
    named: namedOf(wrong),
    core: ["△AMD 의 높이를 AB 로 봄"],
    body: {
      content: `그림과 같이 $\\angle A=\\angle B=90^{\\circ}$인 사다리꼴 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AD}}=${lx(AD)}$, $\\overline{\\mathrm{BC}}=${lx(BC)}$, $\\overline{\\mathrm{AB}}=${lx(AB)}$이고, 점 $\\mathrm{M}$은 $\\overline{\\mathrm{CD}}$의 중점이다. 사각형 $\\mathrm{ABCM}$의 넓이를 $x$에 대한 식으로 나타내시오. (단, $x>0$)`,
      answer: M(right.tex),
      distractors: wrongsIn(right, wrong, 0, val(trap) + 1e-6),
      solution: [
        `사각형 $\\mathrm{ABCM}$의 넓이는 사다리꼴 $\\mathrm{ABCD}$의 넓이에서 $\\triangle \\mathrm{AMD}$의 넓이를 뺀 것이다.`,
        `점 $\\mathrm{M}$은 $\\overline{\\mathrm{CD}}$의 중점이므로 $\\overline{\\mathrm{AD}}$에서 점 $\\mathrm{M}$까지의 거리는 $\\overline{\\mathrm{AB}}$의 반인 $${lx(hAB)}$이다.`,
        `사다리꼴의 넓이는 $\\dfrac{1}{2}\\{${lx(AD)}+${lx(BC)}\\}${par(lx(AB))}=${prod(lx([AD[0] + BC[0], AD[1] + BC[1]]), lx(hAB))}=${quadTex(trap)}$이다.`,
        `$\\triangle \\mathrm{AMD}$의 넓이는 $\\dfrac{1}{2}\\times ${prod(lx(AD), lx(hAB))}=${prod(lx(half(AD)), lx(hAB))}=${quadTex(tri)}$이다.`,
        `따라서 사각형 $\\mathrm{ABCM}$의 넓이는 $${quadTex(trap)}-${par(quadTex(tri))}=${right.tex}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: {
        ad1: AD[0],
        ad0: AD[1],
        bc1: BC[0],
        bc0: BC[1],
        ab1: AB[0],
        ab0: AB[1],
        x0,
      },
      figureSpec: trapFigure(AD, BC, AB, x0),
    },
  };
}

function trapFigure(
  AD: readonly [number, number],
  BC: readonly [number, number],
  AB: readonly [number, number],
  x0: number,
) {
  const v = (t: readonly [number, number]) => t[0] * x0 + t[1];
  const [ad, bc, h] = [v(AD), v(BC), v(AB)];
  // 그림의 x 에서 직사각형처럼 보이거나(두 밑변이 거의 같음) 너무 길쭉하면 다른 x 를 고른다
  if (Math.abs(ad - bc) < 0.2 * Math.max(ad, bc))
    throw new Error(`그림이 직사각형처럼 보인다: ${AD} ${BC} x=${x0}`);
  if (h > 1.8 * Math.max(ad, bc) || h < 0.4 * Math.max(ad, bc))
    throw new Error(`그림이 너무 길쭉하다: ${AD} ${BC} ${AB} x=${x0}`);
  const u = 300 / Math.max(ad, bc, h);
  const at = ([x, y]: XY) => [r4(20 + x * u), r4(20 + (h - y) * u)];
  const lbl = (t: readonly [number, number]) => dimText(lx(t), "");
  return {
    version: 2,
    points: {
      A: at([0, h]),
      B: at([0, 0]),
      C: at([bc, 0]),
      D: at([ad, h]),
      M: at([(ad + bc) / 2, h / 2]),
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CM: { points: ["C", "M"], ticks: 1 },
      MD: { points: ["M", "D"], ticks: 1 },
      DA: ["D", "A"],
      AM: ["A", "M"],
    },
    regions: {
      shade: {
        boundary: [
          { seg: ["A", "B"] },
          { seg: ["B", "C"] },
          { seg: ["C", "M"] },
          { seg: ["M", "A"] },
        ],
        fill: "#e8eef8",
      },
    },
    angles: {
      rA: { vertex: "A", points: ["B", "D"], right: true },
      rB: { vertex: "B", points: ["C", "A"], right: true },
    },
    dimensions: {
      dAD: {
        points: ["A", "D"],
        label: lbl(AD),
        stroke: "dot",
        bow: 0.12,
        side: "out",
      },
      dBC: {
        points: ["B", "C"],
        label: lbl(BC),
        stroke: "dot",
        bow: 0.1,
        side: "out",
      },
      dAB: {
        points: ["A", "B"],
        label: lbl(AB),
        stroke: "dot",
        bow: 0.15,
        side: "out",
      },
    },
    labels: {
      A: { text: "A", position: "NW" },
      B: { text: "B", position: "SW" },
      C: { text: "C", position: "SE" },
      D: { text: "D", position: "NE" },
      // 변 CD 에 닿지 않게 엔진의 첫 자리(7.7 + 0.18 × 16.8 ≈ 10.7px)보다 오른쪽으로 1mm(지면 폭 80mm ≈ 4px/mm).
      // dx 를 주면 엔진은 자리를 고르지 않고 점에서 그만큼 떨어진 곳에 둔다
      M: { text: "M", position: "E", dx: 15, dy: 0 },
    },
  };
}

/**
 * 108 `road` — 가로 L, 세로 W(x 의 일차식)인 직사각형 꽃밭에 폭 k 인 길을 가로 · 세로로 하나씩 낸 뒤 남은 넓이
 * = (L−k)(W−k). 길이 겹친 곳을 두 번 빼는 실수(k² 를 안 더함)가 핵심. 값의 범위: 0 보다 크고 꽃밭 전체보다 작다.
 */
type RoadRow = {
  tag: "road";
  L: readonly [number, number];
  W: readonly [number, number];
  k: number;
  x0: number;
  /** «두 번 더함» 대신 «폭을 두 번씩 뺌»(정답보다 작은 보기) — 정답의 크기 자리를 옮긴다(fix-mid5a 고칠 흠 11) */
  edgeTwice?: true;
};
function roadFrom({ L, W, k, x0, edgeTwice }: RoadRow): Built {
  const Lk: [number, number] = [L[0], L[1] - k];
  const Wk: [number, number] = [W[0], W[1] - k];
  const ans = mulL(Lk, Wk);
  const full = mulL(L, W);
  const val = (t: readonly number[]) => at2(t, x0);
  const T = (name: string, t: readonly number[]): WrongOpt => ({
    name,
    tex: quadTex(t),
    v: val(t),
  });
  // 보기는 모두 이차식 — 일차식인 «길의 넓이»와 가운데 항이 없는 식은 풀지 않고 지워진다(fix-mid5a 고칠 흠 6)
  const wrong: WrongOpt[] = [
    T("길이 겹친 곳을 두 번 뺌", [ans[0], ans[1], ans[2] - k * k]),
    T("세로로 난 길만 뺌", mulL(Lk, W)),
    T("가로로 난 길만 뺌", mulL(L, Wk)),
    edgeTwice
      ? T(
          "가로와 세로에서 길의 폭을 두 번씩 뺌",
          mulL([L[0], L[1] - 2 * k], [W[0], W[1] - 2 * k]),
        )
      : T("길이 겹친 곳을 두 번 더함", [ans[0], ans[1], ans[2] + k * k]),
  ];
  const right: Opt = { tex: quadTex(ans), v: val(ans) };
  for (const w of wrong)
    if (w.tex !== right.tex && near(w.v, right.v))
      throw new Error(`그림의 x 에서 값이 같다: ${w.name}`);
  return {
    key: `road|${L}|${W}|${k}`,
    tag: "road",
    answer: right.v,
    named: namedOf(wrong),
    core: ["길이 겹친 곳을 두 번 뺌"],
    body: {
      content: `그림과 같이 가로의 길이가 $${lx(L)}$, 세로의 길이가 $${lx(W)}$인 직사각형 모양의 꽃밭에 폭이 $${k}$로 일정한 길을 가로와 세로로 하나씩 냈다. 길을 뺀 꽃밭의 넓이를 $x$에 대한 식으로 나타내시오. (단, $x>0$)`,
      answer: M(right.tex),
      distractors: wrongsIn(right, wrong, 0, val(full)),
      solution: [
        `두 길을 꽃밭의 가장자리로 옮겨도 길을 뺀 꽃밭의 넓이는 그대로이다.`,
        `옮기면 길을 뺀 꽃밭은 가로의 길이가 $${lx(L)}-${k}=${lx(Lk)}$, 세로의 길이가 $${lx(W)}-${k}=${lx(Wk)}$인 직사각형이 된다.`,
        `따라서 넓이는 $${prod(lx(Lk), lx(Wk))}=${right.tex}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { l1: L[0], l0: L[1], w1: W[0], w0: W[1], k, x0 },
      figureSpec: roadFigure(L, W, k, x0),
    },
  };
}

function roadFigure(
  L: readonly [number, number],
  W: readonly [number, number],
  k: number,
  x0: number,
) {
  const [l, w] = [L[0] * x0 + L[1], W[0] * x0 + W[1]];
  if (!(w / l >= 0.4 && w / l <= 1 && k / w <= 0.25))
    throw new Error(`꽃밭의 비율이 맞지 않다: ${l} ${w} ${k}`);
  const u = 300 / l;
  const at = ([x, y]: XY) => [r4(20 + x * u), r4(20 + (w - y) * u)];
  // 세로 길은 가로의 60% 자리, 가로 길은 세로의 35% 자리 — 가운데가 아니어도 넓이는 같다
  const vx = l * 0.6;
  const hy = w * 0.35;
  return {
    version: 2,
    points: {
      P: at([0, 0]),
      Q: at([l, 0]),
      R: at([l, w]),
      S: at([0, w]),
      V1: at([vx, 0]),
      V2: at([vx + k, 0]),
      V3: at([vx + k, w]),
      V4: at([vx, w]),
      H1: at([0, hy]),
      H2: at([l, hy]),
      H3: at([l, hy + k]),
      H4: at([0, hy + k]),
    },
    segments: {
      PQ: ["P", "Q"],
      QR: ["Q", "R"],
      RS: ["R", "S"],
      SP: ["S", "P"],
      v1: ["V1", "V4"],
      v2: ["V2", "V3"],
      h1: ["H1", "H2"],
      h2: ["H4", "H3"],
    },
    regions: {
      vRoad: {
        boundary: [
          { seg: ["V1", "V2"] },
          { seg: ["V2", "V3"] },
          { seg: ["V3", "V4"] },
          { seg: ["V4", "V1"] },
        ],
        fill: "#e8eef8",
      },
      hRoad: {
        boundary: [
          { seg: ["H1", "H2"] },
          { seg: ["H2", "H3"] },
          { seg: ["H3", "H4"] },
          { seg: ["H4", "H1"] },
        ],
        fill: "#e8eef8",
      },
    },
    dimensions: {
      dL: {
        points: ["P", "Q"],
        label: dimText(lx(L), ""),
        stroke: "dot",
        bow: 0.08,
        side: "out",
      },
      dW: {
        points: ["S", "P"],
        label: dimText(lx(W), ""),
        stroke: "dot",
        bow: 0.1,
        side: "out",
      },
      dk1: {
        points: ["V4", "V3"],
        label: `${k}`,
        stroke: "dot",
        bow: 0.6,
        side: "out",
      },
      dk2: {
        points: ["H2", "H3"],
        label: `${k}`,
        stroke: "dot",
        bow: 0.6,
        side: "out",
      },
    },
  };
}

// ───────────────────────────── M3-142 인수분해의 응용 ─────────────────────────────

/**
 * 019 `semi` — 선분 AB 위의 점 C 에 대하여 AB · AC · CB 를 지름으로 하는 반원 셋으로 만든 도형의 넓이를
 * 인수분해한 꼴로. AC = 2(x+α), CB = 2(x+β) 또는 2β(상수).
 *  · snake: 큰 반원(위) − AC 반원(위) + CB 반원(아래) = π/8·(AB² − AC² + CB²) = (π/4)·CB·AB
 *  · arbelos: 큰 반원(위) − AC 반원(위) − CB 반원(위) = (π/4)·AC·CB
 * 넓이는 π/8 × (지름의 제곱의 합 · 차) → 공통인수로 묶는다. 지름을 반지름으로 보는 실수(4 배)가 핵심.
 */
type SemiRow = {
  tag: "semi";
  form: "snake" | "arbelos";
  AC: readonly [number, number];
  CB: readonly [number, number];
  x0: number;
};
function semiFrom({ form, AC, CB, x0 }: SemiRow): Built {
  if (AC[0] % 2 || AC[1] % 2 || CB[0] % 2 || CB[1] % 2)
    throw new Error(`지름의 계수는 짝수`);
  const h = (t: readonly [number, number]) =>
    [t[0] / 2, t[1] / 2] as [number, number];
  const AB: [number, number] = [AC[0] + CB[0], AC[1] + CB[1]];
  // (π/4)·P·Q = π·(P/2)(Q/2)
  const [P, Q] = form === "snake" ? [CB, AB] : [AC, CB];
  const f1 = h(P);
  const f2 = h(Q);
  const exp = mulL(f1, f2);
  const val = (t: readonly number[]) => at2(t, x0) * Math.PI;
  /** π(f1)(f2) — 상수 인수는 앞으로 */
  /** (n/d)·π·a·b 를 인수분해한 꼴로 — 각 일차식의 공약수는 앞의 수로 */
  const fac = (
    n: number,
    d: number,
    a: readonly [number, number],
    b: readonly [number, number],
  ) => {
    const parts: string[] = [];
    let k = n;
    for (const t of [a, b]) {
      if (t[0] === 0) k *= t[1];
      else {
        const g = gcd(t[0], t[1]);
        k *= g;
        parts.push(
          t[1] === 0 ? lx([t[0] / g, 0]) : `(${lx([t[0] / g, t[1] / g])})`,
        );
      }
    }
    // 홑 x 는 괄호 없이 앞에 — «πx(2x+1)»
    parts.sort((p, q) => Number(p.startsWith("(")) - Number(q.startsWith("(")));
    const g = gcd(k, d);
    const [kn, kd] = [k / g, d / g];
    const head = kd !== 1 ? `\\dfrac{${kn}}{${kd}}` : kn === 1 ? "" : `${kn}`;
    return `${head}\\pi ${parts.join("")}`.replace(/\\pi $/, "\\pi");
  };
  const W = (
    name: string,
    n: number,
    d: number,
    a: readonly [number, number],
    b: readonly [number, number],
  ): WrongOpt => ({ name, tex: fac(n, d, a, b), v: (n / d) * val(mulL(a, b)) });
  const right: Opt = { tex: fac(1, 1, f1, f2), v: val(exp) };
  const sumH = (p: readonly [number, number], q: readonly [number, number]) =>
    h([p[0] + q[0], p[1] + q[1]]);
  const wrong: WrongOpt[] =
    form === "snake"
      ? [
          W("아래 반원을 더하지 않음", 1, 2, h(CB), sumH(AB, AC)),
          W("아래 반원을 빼서 셈", 1, 1, h(AC), h(CB)),
          W("공통인수로 묶을 때 반만 남김", 1, 2, f1, f2),
          W("반원이 아닌 원으로 봄", 2, 1, f1, f2),
          W("지름을 반지름으로 봄", 4, 1, f1, f2),
        ]
      : [
          W("CB 위의 반원을 빼지 않음", 1, 2, h(CB), sumH(AB, AC)),
          W("AC 위의 반원을 빼지 않음", 1, 2, h(AC), sumH(AB, CB)),
          W("작은 반원 하나를 더해서 셈", 1, 1, h(CB), h(AB)),
          W("공통인수로 묶을 때 반만 남김", 1, 2, f1, f2),
          W("반원이 아닌 원으로 봄", 2, 1, f1, f2),
          W("지름을 반지름으로 봄", 4, 1, f1, f2),
        ];
  const big = val(mulL(h(AB), h(AB))) / 2; // 큰 반원의 넓이 π(AB/2)²/2
  const desc =
    form === "snake"
      ? `$\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{AC}}$를 지름으로 하는 반원을 위쪽에, $\\overline{\\mathrm{CB}}$를 지름으로 하는 반원을 아래쪽에 그렸다`
      : `$\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{CB}}$를 지름으로 하는 반원을 모두 위쪽에 그렸다`;
  // 해설 — 합차로 묶는 풀이(fix-mid5a 고칠 흠 9). 홑항은 괄호 없이, 곱셈 기호를 빠뜨리지 않는다.
  const add = (
    p: readonly [number, number],
    q: readonly [number, number],
    s: 1 | -1,
  ): [number, number] => [p[0] + s * q[0], p[1] + s * q[1]];
  const [Rt, At, Ct] = [h(AB), h(AC), h(CB)];
  // 뱀꼴은 R²−AC² 를 묶어 CB 의 반지름이, 아르벨로스는 R²−CB² 를 묶어 AC 의 반지름이 공통인수로 남는다(검토 38 · 43 · 47 의 꼴)
  const s = form === "snake" ? 1 : -1;
  const [Qt, Ft] = form === "snake" ? [At, Ct] : [Ct, At];
  const Pt = add(Rt, Qt, 1);
  const inner = add(Pt, Ft, s);
  const sq2 = (t: readonly [number, number]) => {
    const x = lx(t);
    return /^(\d+|x)$/.test(x) ? `${x}^{2}` : `(${x})^{2}`;
  };
  const sg = s > 0 ? "+" : "-";
  const half = `\\dfrac{\\pi}{2}`;
  return {
    key: `semi|${form}|${AC}|${CB}`,
    tag: "semi",
    answer: right.v,
    named: namedOf(wrong),
    core: [
      form === "snake" ? "아래 반원을 더하지 않음" : "CB 위의 반원을 빼지 않음",
    ],
    body: {
      content: `그림과 같이 선분 $\\mathrm{AB}$ 위의 점 $\\mathrm{C}$에 대하여 $\\overline{\\mathrm{AC}}=${lx(AC)}$, $\\overline{\\mathrm{CB}}=${lx(CB)}$이고, ${desc}. 색칠한 부분의 넓이를 인수분해한 꼴로 나타내시오. (단, $x>0$)`,
      answer: M(right.tex),
      distractors: wrongsIn(right, wrong, 0, big),
      solution: [
        `세 반원의 반지름의 길이는 $${lx(Rt)}$, $${lx(At)}$, $${lx(Ct)}$이다.`,
        `색칠한 부분의 넓이는 $${half}\\times ${sq2(Rt)}-${half}\\times ${sq2(At)}${sg}${half}\\times ${sq2(Ct)}=${half}\\{${sq2(Rt)}-${sq2(At)}${sg}${sq2(Ct)}\\}$이다.`,
        // 큰 반지름 − AC 반지름은 곧 CB 의 반지름이다 — «x+1=x+1» 같은 같은 글의 등식은 적지 않는다
        `합차 공식으로 $${sq2(Rt)}-${sq2(Qt)}=\\{${par(lx(Rt))}+${par(lx(Qt))}\\}\\{${par(lx(Rt))}-${par(lx(Qt))}\\}=${prod(lx(Pt), lx(Ft))}$이다.`,
        `따라서 색칠한 부분의 넓이는 $${half}\\times ${par(lx(Ft))}\\{${par(lx(Pt))}${sg}${par(lx(Ft))}\\}=${half}\\times ${prod(lx(Ft), lx(inner))}=${right.tex}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: {
        snake: form === "snake" ? 1 : 0,
        ac1: AC[0],
        ac0: AC[1],
        cb1: CB[0],
        cb0: CB[1],
        x0,
      },
      figureSpec: semiFigure(form, AC[0] * x0 + AC[1], CB[0] * x0 + CB[1]),
    },
  };
}

function semiFigure(form: "snake" | "arbelos", ac: number, cb: number) {
  const ab = ac + cb;
  const u = 300 / ab;
  const yTop = ab / 2;
  const at = ([x, y]: XY) => [r4(20 + x * u), r4(20 + (yTop - y) * u)];
  const cBig = { center: "O", radius: r4((ab / 2) * u), draw: false };
  const cL = { center: "O1", radius: r4((ac / 2) * u), draw: false };
  const cR = { center: "O2", radius: r4((cb / 2) * u), draw: false };
  const big = { circle: "big", from: "B", to: "A", dir: "ccw" };
  const left = { circle: "left", from: "C", to: "A", dir: "ccw" };
  const rightUp = { circle: "right", from: "B", to: "C", dir: "ccw" };
  const rightDown = { circle: "right", from: "C", to: "B", dir: "ccw" };
  const rArc = form === "snake" ? rightDown : rightUp;
  return {
    version: 2,
    points: {
      A: at([0, 0]),
      B: at([ab, 0]),
      C: at([ac, 0]),
      O: at([ab / 2, 0]),
      O1: at([ac / 2, 0]),
      O2: at([ac + cb / 2, 0]),
    },
    circles: { big: cBig, left: cL, right: cR },
    arcs: { aBig: big, aLeft: left, aRight: rArc },
    segments: { AB: ["A", "B"] },
    regions: {
      shade: {
        boundary:
          form === "snake"
            ? [
                { arc: { circle: "big", from: "A", to: "B", dir: "cw" } },
                { arc: { circle: "right", from: "B", to: "C", dir: "cw" } },
                { arc: { circle: "left", from: "C", to: "A", dir: "ccw" } },
              ]
            : [
                { arc: { circle: "big", from: "A", to: "B", dir: "cw" } },
                { arc: { circle: "right", from: "B", to: "C", dir: "ccw" } },
                { arc: { circle: "left", from: "C", to: "A", dir: "ccw" } },
              ],
        fill: "#e8eef8",
      },
    },
    labels: {
      A: { text: "A", position: "SW" },
      B: { text: "B", position: "SE" },
      // 뱀꼴에서는 C 위로 작은 반원 · 오른쪽 아래로 아래 반원이 지나간다 — 왼쪽 아래만 비어 있다
      C:
        form === "snake"
          ? // 선분 AB 의 아랫면에 붙지 않게 왼쪽 아래로 1mm 남짓(fix-mid5a 고칠 흠 9)
            // 엔진의 첫 자리(대각 7.6px)에서 1mm 더 — dx 를 주면 점에서 그만큼 떨어진 곳에 둔다
            { text: "C", position: "SW", dx: -12, dy: 11 }
          : { text: "C", position: "S" },
    },
  };
}

/**
 * 051 `hollow` — 바깥 반지름 R, 안쪽 반지름 r, 높이 h 인 속이 빈 원기둥의 겉넓이(안쪽 옆면 포함)
 * = 2π(R² − r²) + 2πRh + 2πrh = 2π(R + r)(R − r + h). 그림 없음.
 * 안쪽 옆넓이를 빼먹는 실수가 핵심. 값의 범위: 양수.
 */
type HollowRow = {
  tag: "hollow";
  R: number;
  r: number;
  h: number;
  /** 두 반지름의 합 · 높이 · 겉넓이로 반지름의 차를 묻는다(인수분해한 식을 써야 한다 — fix-mid5a 고칠 흠 10) */
  ask?: "diff";
};
function hollowFrom(row: HollowRow): Built {
  return row.ask === "diff" ? hollowDiffFrom(row) : hollowAreaFrom(row);
}

function hollowDiffFrom({ R, r, h }: HollowRow): Built {
  const S = R + r;
  const d = R - r;
  const A = 2 * S * (d + h); // 겉넓이 = Aπ
  const named: Named[] = [
    { name: "고리 모양 밑면을 하나만 셈", v: A / S - 2 * h },
    { name: "옆넓이를 빼먹음", v: A / (2 * S) },
    { name: "옆넓이에 2 를 곱하지 않음", v: (A / S - h) / 2 },
    { name: "높이를 더할 것을 뺌", v: A / (2 * S) + h },
  ];
  const wrong: WrongOpt[] = named.map((x) => ({
    ...x,
    tex: Number.isInteger(x.v) ? `${x.v}` : fr(Math.round(x.v * 2), 2),
  }));
  const right: Opt = { tex: `${d}`, v: d };
  return {
    key: `hollow-diff|${S}|${h}|${A}`,
    tag: "hollow",
    answer: d,
    named,
    core: ["고리 모양 밑면을 하나만 셈"],
    body: {
      content: `밑면이 고리 모양이고 위아래로 뚫린 기둥이 있다. 바깥쪽 원과 안쪽 원의 반지름의 길이의 합이 $${S}${CM}$, 높이가 $${h}${CM}$이고 겉넓이가 $${A}\\pi${CM}^{2}$일 때, 두 반지름의 길이의 차를 구하시오.`,
      answer: M(`${d}${CM}`),
      distractors: wrongsIn(right, wrong, 0, S).map((x) =>
        x.replace(/\$$/, `${CM}$`),
      ),
      solution: [
        `바깥쪽 원의 반지름의 길이를 $R${CM}$, 안쪽 원의 반지름의 길이를 $r${CM}$라 하자.`,
        `두 밑면의 넓이의 합은 $2(\\pi R^{2}-\\pi r^{2})=2\\pi(R+r)(R-r)$이고, 바깥쪽과 안쪽 옆넓이의 합은 $2\\pi Rh+2\\pi rh=2\\pi(R+r)\\times ${h}$이다.`,
        `그래서 겉넓이는 $2\\pi(R+r)\\{(R-r)+${h}\\}$이고, $R+r=${S}$이므로 $2\\pi\\times ${S}\\times \\{(R-r)+${h}\\}=${A}\\pi$이다.`,
        `$(R-r)+${h}=${A / (2 * S)}$이므로 두 반지름의 길이의 차는 $R-r=${A / (2 * S)}-${h}=${d}${CM}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { R, r, h, S, A },
    },
  };
}

function hollowAreaFrom({ R, r, h }: HollowRow): Built {
  const ans = 2 * (R + r) * (R - r + h);
  const piT = (n: number) => `${n}\\pi`;
  // 정답이 늘 가장 큰 보기가 되지 않게 «속이 찬 원기둥»을 앞으로(fix-mid5a 고칠 흠 10)
  const named: Named[] = [
    { name: "안쪽 옆넓이를 빼먹음", v: 2 * (R * R - r * r) + 2 * R * h },
    { name: "고리 모양 밑면을 하나만 셈", v: R * R - r * r + 2 * (R + r) * h },
    { name: "속이 찬 원기둥의 겉넓이를 구함", v: 2 * R * R + 2 * R * h },
    { name: "옆넓이에 2 를 곱하지 않음", v: 2 * (R * R - r * r) + (R + r) * h },
    { name: "R²−r² 를 (R−r)² 으로 셈", v: 2 * (R - r) ** 2 + 2 * (R + r) * h },
  ];
  const wrong: WrongOpt[] = named.map((x) => ({
    ...x,
    tex: piT(x.v),
    v: x.v * Math.PI,
  }));
  const right: Opt = { tex: piT(ans), v: ans * Math.PI };
  return {
    key: `hollow|${R}|${r}|${h}`,
    tag: "hollow",
    answer: right.v,
    named: namedOf(wrong),
    core: ["안쪽 옆넓이를 빼먹음"],
    body: {
      content: `밑면은 바깥쪽 원의 반지름의 길이가 $${R}${CM}$, 안쪽 원의 반지름의 길이가 $${r}${CM}$인 고리 모양이고, 높이가 $${h}${CM}$인 기둥이 있다. 안쪽은 위아래로 뚫려 있다. 이 입체도형의 겉넓이를 구하시오.`,
      answer: M(`${piT(ans)}${CM}^{2}`),
      distractors: wrongsIn(right, wrong, 0, Infinity).map((x) =>
        x.replace(/\$$/, `${CM}^{2}$`),
      ),
      solution: [
        `두 밑면의 넓이의 합은 $2(\\pi\\times ${R}^{2}-\\pi\\times ${r}^{2})=2\\pi(${R}^{2}-${r}^{2})=2\\pi(${R}+${r})(${R}-${r})$이다.`,
        `바깥쪽 옆넓이와 안쪽 옆넓이의 합은 $2\\pi\\times ${R}\\times ${h}+2\\pi\\times ${r}\\times ${h}=2\\pi(${R}+${r})\\times ${h}$이다.`,
        `따라서 겉넓이는 $2\\pi(${R}+${r})\\{(${R}-${r})+${h}\\}=2\\pi\\times ${R + r}\\times ${R - r + h}=${piT(ans)}${CM}^{2}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { R, r, h },
    },
  };
}

// ───────────────────────────── 목록 ─────────────────────────────

const SQUARE_ROWS: readonly (StairRow | OverlapRow)[] = [
  { tag: "stair", k: 2, p: [1, 2, 3] },
  { tag: "stair", k: 2, p: [2, 4, 3] },
  { tag: "stair", k: 3, p: [1, 3, 4] },
  { tag: "stair", k: 3, p: [4, 1, 3] },
  { tag: "stair", k: 5, p: [1, 2, 4] },
  { tag: "stair", k: 2, p: [3, 1, 2] },
  // fix-mid5a 고칠 흠 1 — 여섯의 변의 비가 모두 다르고 보기가 모두 B 의 넓이보다 크다
  { tag: "overlap", k: 2, p: 1, q: 3, r: 6 },
  { tag: "overlap", k: 2, p: 3, q: 5, r: 12, fourth: "aPerim" },
  { tag: "overlap", k: 3, p: 3, q: 5, r: 10 },
  { tag: "overlap", k: 3, p: 1, q: 2, r: 4 },
  { tag: "overlap", k: 5, p: 2, q: 2, r: 5 },
  { tag: "overlap", k: 2, p: 1, q: 3, r: 7, fourth: "aPerim" },
];
export const SQUARE_CATALOG = fixedCatalog(SQUARE_ROWS, (row) =>
  row.tag === "stair" ? stairFrom(row) : overlapFrom(row),
);

const SOLID_ROWS: readonly (CylRow | CubeRow)[] = [
  { tag: "cyl", a: 1, b: 2, c: 2, d: 3 },
  // fix-mid5a 고칠 흠 3 — 검토의 «5√2» 는 아래 (3, 2, 5, 3) 과 옆면의 비가 같아(√3/√2 가 맞바뀐다) 5√6 으로
  { tag: "cyl", a: 2, b: 3, c: 5, d: 6, twice: true },
  { tag: "cyl", a: 2, b: 2, c: 3, d: 5, twice: true },
  { tag: "cyl", a: 1, b: 5, c: 3, d: 3 },
  { tag: "cyl", a: 3, b: 2, c: 5, d: 3 },
  { tag: "cyl", a: 3, b: 2, c: 4, d: 6 },
  { tag: "cube", ask: "diag", S: 72, edge: true },
  { tag: "cube", ask: "area", c: 6, d: 2 },
  { tag: "cube", ask: "cuboid", s: 6, vc: 12 },
  { tag: "cube", ask: "diag", S: 30 },
  { tag: "cube", ask: "diag", S: 108, edge: true },
  { tag: "cube", ask: "vol", c: 3, d: 5 },
];
export const SOLID_CATALOG = fixedCatalog(SOLID_ROWS, (row) =>
  row.tag === "cyl" ? cylFrom(row) : cubeFrom(row),
);

const TRAP_ROWS: readonly (TrapRow | RoadRow)[] = [
  { tag: "trap", AD: [2, 0], BC: [1, 3], AB: [4, 0], x0: 1 },
  // x=1 로 그리면 31 과 그림의 비(1:2:2)가 같다 — x=2 로(6, 9, 16)
  { tag: "trap", AD: [2, 2], BC: [1, 7], AB: [8, 0], x0: 2 },
  { tag: "trap", AD: [4, 0], BC: [2, 5], AB: [4, 4], x0: 1 },
  { tag: "trap", AD: [6, 2], BC: [4, 1], AB: [4, 0], x0: 1 },
  { tag: "trap", AD: [4, 6], BC: [3, 1], AB: [4, 0], x0: 2, halfTwice: true },
  { tag: "trap", AD: [4, 6], BC: [4, 1], AB: [8, 4], x0: 1, halfTwice: true },
  { tag: "road", L: [3, 4], W: [2, 5], k: 2, x0: 2, edgeTwice: true },
  { tag: "road", L: [4, 3], W: [1, 6], k: 1, x0: 2 },
  { tag: "road", L: [2, 7], W: [3, 4], k: 2, x0: 2 },
  { tag: "road", L: [5, 2], W: [2, 3], k: 1, x0: 1 },
  // fix-mid5a — 세로 3x+2 는 보기가 작은 x 에서 음수가 됐다
  { tag: "road", L: [3, 5], W: [3, 4], k: 2, x0: 2 },
  { tag: "road", L: [4, 6], W: [2, 4], k: 2, x0: 2, edgeTwice: true },
];
export const TRAP_CATALOG = fixedCatalog(TRAP_ROWS, (row) =>
  row.tag === "trap" ? trapFrom(row) : roadFrom(row),
);

const FACTOR_FIG_ROWS: readonly (SemiRow | HollowRow)[] = [
  { tag: "semi", form: "snake", AC: [2, 2], CB: [2, 0], x0: 2 },
  { tag: "semi", form: "snake", AC: [4, 0], CB: [2, 2], x0: 2 },
  { tag: "semi", form: "snake", AC: [2, 4], CB: [0, 6], x0: 3 },
  { tag: "semi", form: "arbelos", AC: [2, 2], CB: [2, 4], x0: 2 },
  { tag: "semi", form: "arbelos", AC: [4, 2], CB: [0, 4], x0: 1 },
  { tag: "semi", form: "arbelos", AC: [2, 0], CB: [2, 6], x0: 2 },
  { tag: "hollow", R: 13, r: 7, h: 4, ask: "diff" },
  { tag: "hollow", R: 9, r: 6, h: 2 },
  { tag: "hollow", R: 15, r: 9, h: 4 },
  { tag: "hollow", R: 16, r: 14, h: 3, ask: "diff" },
  { tag: "hollow", R: 8, r: 5, h: 4 },
  { tag: "hollow", R: 17, r: 13, h: 6, ask: "diff" },
];
export const FACTOR_FIG_CATALOG = fixedCatalog(FACTOR_FIG_ROWS, (row) =>
  row.tag === "semi" ? semiFrom(row) : hollowFrom(row),
);

export const MID_K_FROM = {
  stairFrom,
  overlapFrom,
  cylFrom,
  cubeFrom,
  trapFrom,
  roadFrom,
  semiFrom,
  hollowFrom,
};

export const GAP2_MID_K: TypeEntry[] = [
  midGapEntry(
    "중3",
    "근호를 포함한 식의 계산",
    "M3-138",
    "넓이가 주어진 정사각형을 잇거나 겹친 도형의 둘레",
    SQUARE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "근호를 포함한 식의 계산",
    "M3-139",
    "무리수 길이의 원기둥 전개도와 정육면체",
    SOLID_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "다항식의 곱셈",
    "M3-141",
    "변의 길이가 일차식인 도형의 넓이 — 중점으로 나눈 사다리꼴 · 길을 낸 꽃밭",
    TRAP_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "인수분해의 응용",
    "M3-142",
    "반원으로 만든 도형 · 속이 빈 원기둥의 넓이를 인수분해로",
    FACTOR_FIG_CATALOG.pick,
  ),
];
