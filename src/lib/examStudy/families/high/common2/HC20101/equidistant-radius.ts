/**
 * 1-31 두 점에서 같은 거리에 있고 원점에서의 거리가 r 인 점 (심화중 · 단답형 · 그림 없음). 설계 §1 #31.
 *
 * 판단 둘: ① PA=PB 를 전개하여 이차항이 지워진 일차방정식을 얻는다. ② 그 일차식을 x²+y²=r² 에 대입한 이차방정식의 판별식으로
 * 점의 개수(둘 · 하나)를 가리고 모두 구한다. 갈래: 점이 둘 · 일차식이 축에 나란함 / 점이 둘 · 비스듬함 / 점이 하나(중근).
 * «원»이라는 말을 쓰지 않는다(원의 방정식은 뒤 차시). 그림을 두지 않는다 — 1-16 처럼 두 점의 점선이 겹치는 배치가 많다.
 *
 * 같은 수: 원점이 정해져 있어 평행이동은 쌍둥이가 아니다. 원점을 지키는 90° 회전 · 축 대칭 · y=x 대칭과 A ↔ B 의 맞바꿈을
 * 지운 열쇠(머리 `er:`). 1-16(두 거리 조건)과는 다른 판단이라 열쇠를 함께 쓰지 않는다.
 */
import { int, need, res } from "../../check";
import { sgn } from "../../mp";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, d2, gcd, pick, rt, xy } from "./kit";

const KEY = "equidistant-radius";
/** A(ax, ay), B(bx, by), 원점에서의 거리의 제곱 r2 */
type Args = [ax: number, ay: number, bx: number, by: number, r2: number];
const BRANCH = ["점이 둘 · 일차식이 축에 나란함", "점이 둘 · 일차식이 비스듬함", "점이 하나"];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

/** PA²=PB² 를 전개한 일차식 px+qy=c(공약수로 나누고 첫 계수를 양수로) */
function linearOf(a: Pt, b: Pt) {
  let [p, q, c] = [2 * (b[0] - a[0]), 2 * (b[1] - a[1]), b[0] ** 2 + b[1] ** 2 - a[0] ** 2 - a[1] ** 2];
  const g = gcd(gcd(Math.abs(p), Math.abs(q)), Math.abs(c)) || 1;
  [p, q, c] = [p / g, q / g, c / g];
  if (p < 0 || (p === 0 && q < 0)) [p, q, c] = [-p, -q, -c];
  return [p, q, c] as const;
}
/** 일차식 위에서 x²+y²=r2 인 격자점 */
function hitsOf(a: Pt, b: Pt, r2: number) {
  const out: Pt[] = [];
  for (let x = -12; x <= 12; x++)
    for (let y = -12; y <= 12; y++) if (x * x + y * y === r2 && d2([x, y], a) === d2([x, y], b)) out.push([x, y]);
  return out;
}
const lineText = (p: number, q: number, c: number) => {
  const t = (k: number, v: string, first: boolean) =>
    k === 0 ? "" : `${first ? (k < 0 ? "-" : "") : k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`;
  return `${t(p, "x", true)}${t(q, "y", p === 0)}=${c}`;
};
const vsq = (v: string, c: number) => (c === 0 ? `${v}^2` : `(${v}${sgn(-c)})^2`);
const sortPts = (ps: Pt[]) => [...ps].sort((s, t) => s[0] - t[0] || s[1] - t[1]);
const answerOf = (ps: Pt[]) => sortPts(ps).map((p) => `$${xy(...p)}$`).join(" 또는 ");

function partsOf(...x: Args) {
  const A: Pt = [x[0], x[1]];
  const B: Pt = [x[2], x[3]];
  const r2 = x[4];
  const [p, q, c] = linearOf(A, B);
  const pts = sortPts(hitsOf(A, B, r2));
  const axis = p === 0 || q === 0;
  // 대입: 축에 나란하면 한 문자가 바로 정해지고, 아니면 계수가 ±1 인 문자를 다른 문자의 식으로
  const free: "x" | "y" = axis ? (q === 0 ? "y" : "x") : Math.abs(q) === 1 ? "x" : "y";
  const fi = free === "x" ? 0 : 1;
  return { A, B, r2, p, q, c, pts, axis, free, fi };
}
/** 원점을 지키는 여덟 대칭 · A ↔ B 를 지운 열쇠 */
const keyOf = (...x: Args) => {
  const maps: ((p: Pt) => Pt)[] = [];
  for (const sw of [false, true])
    for (const sx of [1, -1])
      for (const sy of [1, -1]) maps.push(([u, v]) => (sw ? [sx * v, sy * u] : [sx * u, sy * v]));
  const A: Pt = [x[0], x[1]];
  const B: Pt = [x[2], x[3]];
  const keys = maps.flatMap((m) => [
    [m(A), m(B)],
    [m(B), m(A)],
  ]).map(([a, b]) => `${a![0]},${a![1]},${b![0]},${b![1]}`);
  return `er:${x[4]}:${keys.sort()[0]}`;
};

export const equidistantRadius = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "두 점에서 같은 거리에 있고 원점에서의 거리가 주어진 점",
  ability: "reasoning",
  plan: "PA²=PB² 를 전개하여 일차방정식을 얻고, x²+y²=r² 에 대입한 이차방정식의 판별식으로 점의 개수를 가린 뒤 모두 구한다.",
  why: "같은 거리의 조건을 일차식으로 바꾸는 판단과, 원점에서의 거리 조건에 대입한 이차방정식의 근의 개수로 점이 둘인지 하나인지 가리는 판단이 이어진다.",
  concepts: [2, 3],
  pre: ["HC10208", "HC10219"],
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에서 같은 거리에 있고 원점 $${P("O")}$에서의 거리가 $@$인 점 $${P("P")}$의 좌표를 모두 구하시오.`,
  args: [],
  more: {
    domain: "A, B 의 좌표는 절댓값 1 ~ 6 의 정수, 구하는 점은 격자점",
    when: "구하는 점이 둘이거나(이차방정식의 두 근) 하나(중근)이다. 비스듬한 일차식은 한 문자의 계수가 ±1 이다. 구하는 점이 좌표축 위에 있지 않다.",
    branch: BRANCH.join(" / "),
    load: "원점에서의 거리의 제곱 50 이하",
    each: () => {
      const out: Args[] = [];
      const norms = new Set<number>();
      for (let x = 1; x <= 7; x++) for (let y = 1; y <= 7; y++) if (x * x + y * y <= 50) norms.add(x * x + y * y);
      for (const ax of R)
        for (const ay of R)
          for (const bx of R)
            for (const by of R) {
              if (ax === bx && ay === by) continue;
              for (const r2 of norms) out.push([ax, ay, bx, by, r2]);
            }
      return pick(out, KEY, 9000);
    },
    test: (...x) => {
      const s = partsOf(...x);
      const { A, B, p, q, c, pts, axis, fi } = s;
      if (!pts.length) return "구하는 격자점이 없다";
      // 격자점이 아닌 교점이 있으면 «모두 구하시오»가 무리수를 낸다 — 두 근이 모두 격자점이거나 중근이어야 한다
      const [ca, co] = fi === 0 ? [p, q] : [q, p];
      // 대입한 이차식 (계수) t² 의 판별식으로 교점의 개수
      let count: number;
      if (axis) {
        const v0 = c / (p || q);
        const rest = s.r2 - v0 * v0;
        count = rest > 0 ? 2 : rest === 0 ? 1 : 0;
      } else {
        // other = α + β t
        const alpha = c / co;
        const beta = -ca / co;
        const A2 = 1 + beta * beta;
        const B2 = 2 * alpha * beta;
        const C2 = alpha * alpha - s.r2;
        const D = B2 * B2 - 4 * A2 * C2;
        count = D > 0 ? 2 : D === 0 ? 1 : 0;
      }
      return (
        (count !== pts.length && "교점 가운데 격자점이 아닌 것이 있다") ||
        (!axis && Math.abs(p) !== 1 && Math.abs(q) !== 1 && "대입한 식에 분수가 나온다") ||
        (pts.some((t) => t[0] === 0 || t[1] === 0) && "구하는 점이 좌표축 위에 있다") ||
        (pts.some((t) => d2(t, A) > 100) && "구하는 점이 멀다") ||
        (axis && pts.length === 1 && "점이 하나인데 일차식이 축에 나란하다") ||
        (c === 0 && "일차식이 원점을 지난다(두 점이 원점에 대하여 대칭)") ||
        (A[0] === B[0] && A[1] === -B[1] && "두 점이 x축에 대하여 대칭") ||
        (A[1] === B[1] && A[0] === -B[0] && "두 점이 y축에 대하여 대칭") ||
        false
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    drop: (...x) => {
      const s = partsOf(...x);
      return s.pts.length === 1 ? "없다" : `$${xy(...s.pts[0]!)}$`;
    },
    audit: (...x) => {
      // 다른 길: 찾은 점마다 PA=PB 와 OP²=r² 를 다시 확인
      const s = partsOf(...x);
      for (const t of s.pts)
        if (d2(t, s.A) !== d2(t, s.B) || t[0] ** 2 + t[1] ** 2 !== s.r2) return "구한 점이 조건을 만족하지 않는다";
      return false;
    },
  },
  make(...x) {
    const s = partsOf(...x);
    const { A, B, p, q, c, pts, axis, free, fi } = s;
    const other = free === "x" ? "y" : "x";
    const branch = pts.length === 1 ? BRANCH[2]! : axis ? BRANCH[0]! : BRANCH[1]!;
    const steps = [
      `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $\\overline{${P("PA")}}=\\overline{${P("PB")}}$이므로 $${vsq("x", A[0])}+${vsq("y", A[1])}=${vsq("x", B[0])}+${vsq("y", B[1])}$이고, 전개하여 정리하면 $${lineText(p, q, c)}$이다.`,
      `또 $\\overline{${P("OP")}}=${rt(s.r2)}$이므로 $x^2+y^2=${s.r2}$이다.`,
    ];
    const roots = [...new Set(pts.map((t) => t[fi]))].sort((u, v) => u - v);
    if (axis) {
      const v0 = c / (p || q);
      const rest = s.r2 - v0 * v0;
      const k = Math.sqrt(rest);
      need(Number.isInteger(k), "근이 정수가 아닙니다.");
      steps.push(
        `$${other}=${v0}$를 $x^2+y^2=${s.r2}$에 대입하면 $${free}^2=${s.r2}-${v0 * v0}=${rest}$이므로 $${free}=${k}$ 또는 $${free}=-${k}$이다.`,
      );
    } else {
      const [ca, co] = fi === 0 ? [p, q] : [q, p];
      const alpha = c / co;
      const beta = -ca / co;
      const A2 = 1 + beta * beta;
      const B2 = 2 * alpha * beta;
      const C2 = alpha * alpha - s.r2;
      const g = gcd(gcd(A2, Math.abs(B2)), Math.abs(C2)) || 1;
      const [qa, qb, qc] = [A2 / g, B2 / g, C2 / g];
      const D4 = (qb / 2) ** 2 - qa * qc;
      const aff = `${other}=${beta === 1 ? free : beta === -1 ? `-${free}` : `${beta}${free}`}${alpha === 0 ? "" : sgn(alpha)}`;
      const quad = `${qa === 1 ? "" : qa}${free}^2${qb === 0 ? "" : `${qb < 0 ? "-" : "+"}${Math.abs(qb) === 1 ? "" : Math.abs(qb)}${free}`}${qc === 0 ? "" : sgn(qc)}=0`;
      const dText = Number.isInteger(qb / 2)
        ? `$\\dfrac{D}{4}=${qb / 2 < 0 ? `(${qb / 2})` : qb / 2}^2-${qa === 1 ? "" : `${qa}\\times `}${qc < 0 ? `(${qc})` : qc}=${D4}$`
        : `$D=${qb < 0 ? `(${qb})` : qb}^2-4\\times ${qa === 1 ? "" : `${qa}\\times `}${qc < 0 ? `(${qc})` : qc}=${4 * D4}$`;
      steps.push(
        `$${aff}$를 $x^2+y^2=${s.r2}$에 대입하여 정리하면 $${quad}$이고, 판별식은 ${dText}이다.`,
        pts.length === 1
          ? `판별식이 $0$이므로 이 이차방정식은 중근 $${free}=${roots[0]}$을 갖는다.`
          : `판별식이 양수이므로 서로 다른 두 실근을 갖고, 풀면 $${free}=${roots[0]}$ 또는 $${free}=${roots[1]}$이다.`,
      );
    }
    const otherOf = (t: number) => pts.find((u) => u[fi] === t)![1 - fi];
    if (!axis)
      steps.push(
        pts.length === 1
          ? `이때 $${other}=${otherOf(roots[0]!)}$이므로 점 $${P("P")}$는 하나뿐이다.`
          : `${roots.map((t) => `$${free}=${t}$일 때 $${other}=${otherOf(t)}$`).join(", ")}이다.`,
      );
    steps.push(`따라서 점 $${P("P")}$의 좌표는 ${answerOf(pts)}이다.`);
    return {
      branch,
      slots: [A[0], A[1], B[0], B[1], rt(s.r2)],
      answer: answerOf(pts),
      steps,
    };
  },
  check(slots) {
    const [ax, ay, bx, by] = slots.slice(0, 4).map(int);
    const rr = String(slots[4]).replace(/\$/g, "");
    const m = /^(\d*)\\sqrt\{(\d+)\}$/.exec(rr);
    const r2 = m ? (m[1] ? Number(m[1]) : 1) ** 2 * Number(m[2]) : int(rr) ** 2;
    const A: Pt = [ax!, ay!];
    const B: Pt = [bx!, by!];
    // 다른 길: 격자점을 차례로 넣어 두 조건을 모두 만족하는 점
    const hits = hitsOf(A, B, r2);
    need(hits.length === 1 || hits.length === 2, "조건을 만족하는 격자점이 하나나 둘이 아닙니다.");
    const [, , c] = linearOf(A, B);
    return res(answerOf(hits), [c, r2]);
  },
});
