/**
 * 4-23 각의 이등분선의 발과 무게중심 (심화중 · 단답형 · 그림 없음). 설계 §4(원 #30).
 *
 * 세 가지를 이어야 한다 — ① 두 점 사이의 거리로 AB, AC 를 잰다 ② 각의 이등분선의 성질 BD : DC = AB : AC 로 점 D 를
 * 변 BC 의 내분점으로 구한다 ③ 삼각형 ABD 의 무게중심을 구한다. 비의 차례(B 쪽이 AB)가 답을 가른다.
 * 갈래: 선분 BD 가 DC 보다 길다 / 짧다(AB 와 AC 가운데 어느 쪽이 긴가).
 *
 * 흔한 오류(모두 정답과 다르게 거른다): D 를 변 BC 의 중점으로 봄 · 비를 AC : AB 로 거꾸로 씀 · 삼각형 ABC 의 무게중심을 답함.
 *
 * 같은 수: 세 꼭짓점의 모양(평행이동 · 대칭 · x↔y — 꼭짓점의 이름은 그대로).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  centroid,
  d2,
  denOf,
  isInt,
  rootText,
  seg,
  shapeKey,
  wr,
  xy,
  type Pt,
} from "./kit";

const KEY = "angle-bisector";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];

/** 길이의 비 AB : AC 를 서로소인 자연수 p : q 로. 유리수가 아니면 null */
function ratio(ab2: number, ac2: number): [number, number] | null {
  for (let q = 1; q <= 12; q++)
    for (let p = 1; p <= 12; p++)
      if (p * p * ac2 === q * q * ab2 && gcd(p, q) === 1) return [p, q];
  return null;
}
const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
const parts = (...a: Args) => {
  const A: Pt = [a[0], a[1]];
  const B: Pt = [a[2], a[3]];
  const C: Pt = [a[4], a[5]];
  const ab2 = d2(A, B);
  const ac2 = d2(A, C);
  const r = ratio(ab2, ac2);
  const at = (p: number, q: number): Pt => [
    (q * B[0] + p * C[0]) / (p + q),
    (q * B[1] + p * C[1]) / (p + q),
  ];
  const D = r ? at(r[0], r[1]) : ([NaN, NaN] as Pt);
  const G = r ? centroid(A, B, D) : ([NaN, NaN] as Pt);
  return { A, B, C, ab2, ac2, r, D, G, at };
};
function slips(...a: Args): Pt[] {
  const { A, B, C, r, at } = parts(...a);
  if (!r) return [];
  const M: Pt = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
  return [centroid(A, B, M), centroid(A, B, at(r[1], r[0])), centroid(A, B, C)];
}
function bad(...a: Args): string | false {
  const { A, B, C, r, D, G } = parts(...a);
  if (!r) return "두 변의 길이의 비가 유리수가 아니다";
  const same = (u: Pt, v: Pt) =>
    Math.abs(u[0] - v[0]) < 1e-9 && Math.abs(u[1] - v[1]) < 1e-9;
  return (
    (r[0] === r[1] && "두 변의 길이가 같다") ||
    (r[0] + r[1] > 9 && "비가 크다") ||
    (!D.every(isInt) && "점 D 가 정수 좌표가 아니다") ||
    (G.some((t) => t === 0 || denOf(t) > 3) &&
      "무게중심이 좌표축 위에 있거나 분모가 크다") ||
    ([A, B, C].some((p, i) =>
      [A, B, C].some((q, j) => i < j && (p[0] === q[0] || p[1] === q[1])),
    ) &&
      "두 꼭짓점의 한 좌표가 같다") ||
    (slips(...a).some((s) => same(s, G)) && "흔한 오류가 정답과 같다")
  );
}
const branchOf = (...a: Args) => {
  const [p, q] = parts(...a).r ?? [0, 0];
  return p > q ? "선분 BD 가 DC 보다 길다" : "선분 BD 가 DC 보다 짧다";
};

export const angleBisector = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "각의 이등분선의 발과 무게중심",
  ability: "reasoning",
  plan: "두 점 사이의 거리로 AB, AC 를 구하고, 각의 이등분선의 성질로 점 D 가 변 BC 를 AB : AC 로 내분함을 써서 D 를 구한 뒤 삼각형 ABD 의 무게중심을 구한다.",
  why: "각의 이등분선의 발을 내분점으로 바꾸려면 두 변의 길이의 비를 읽어야 하고, 그 비의 차례를 바르게 놓아야 무게중심이 맞는다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h2-01-03-c2"],
  prompt: `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $\\angle ${P("A")}$의 이등분선이 변 $${seg("BC")}$와 만나는 점을 $${P("D")}$라 할 때, 삼각형 $${P("ABD")}$의 무게중심의 좌표를 구하시오.`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 9 의 정수(세 각 25° 이상), 두 변 AB, AC 의 길이의 비가 유리수",
    when: "두 변의 길이가 다르고 비의 두 수의 합이 9 이하이다. 점 D 가 정수 좌표이고, 무게중심이 좌표축 위에 있지 않고 분모가 3 이하이다. 흔한 오류 셋이 정답과 다르다.",
    branch: "선분 BD 가 DC 보다 길다 / 짧다",
    load: "비의 두 수의 합 9 이하",
    // 재검토 HC20104a-14: 앞 판의 A(2, -4), B(7, 2), C(-8, 8)와 A(8, 4), B(6, -5), C(-6, -8)는 다른 문항과 같은 삼각형에서
    // B 와 C 의 이름만 바꾼 것이라 뺐다. 나머지 여덟은 앞 판 그대로이고 고른 차례도 같다.
    each: (): Args[] => [
      [5, 3, -9, -9, 3, -6],
      [-4, -5, 8, 3, 2, -9],
      [-4, -3, -7, 3, 2, 9],
      [3, 5, 9, -7, -3, 2],
      [8, -9, 6, -2, -6, -5],
      [4, -3, -6, 9, 9, 3],
      [9, 3, -7, 5, 5, -4],
      [2, 7, 6, -3, -4, -8],
    ],
    test: (...a) => bad(...a),
    twin: (...a) => shapeKey([parts(...a).A, parts(...a).B, parts(...a).C]),
    same: (...a) => [shapeKey([parts(...a).A, parts(...a).B, parts(...a).C])],
    count: 10,
    audit(...a) {
      // 다른 길: D 에서 두 변 AB, AC 까지 잰 각이 같은지(코사인으로) 본다.
      const { A, B, C, D } = parts(...a);
      const cos = (U: Pt) => {
        const [ux, uy] = [U[0] - A[0], U[1] - A[1]];
        const [dx, dy] = [D[0] - A[0], D[1] - A[1]];
        return (ux * dx + uy * dy) / Math.hypot(ux, uy) / Math.hypot(dx, dy);
      };
      if (Math.abs(cos(B) - cos(C)) > 1e-9)
        return "AD 가 각을 이등분하지 않는다";
      return false;
    },
  },
  make(...a) {
    const { A, B, C, ab2, ac2, r, D, G } = parts(...a);
    const [p, q] = r!;
    const sumX = `${A[0]}+${wr(B[0])}+${wr(D[0])}`;
    const sumY = `${A[1]}+${wr(B[1])}+${wr(D[1])}`;
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: `$${xy(G[0], G[1])}$`,
      steps: [
        `$${seg("AB")}=\\sqrt{(${B[0]}-${wr(A[0])})^2+(${B[1]}-${wr(A[1])})^2}=${rootText(ab2)}$, $${seg("AC")}=\\sqrt{(${C[0]}-${wr(A[0])})^2+(${C[1]}-${wr(A[1])})^2}=${rootText(ac2)}$이다.`,
        `각의 이등분선의 성질에서 $${seg("BD")}:${seg("DC")}=${seg("AB")}:${seg("AC")}=${p}:${q}$이므로 점 $${P("D")}$는 변 $${seg("BC")}$를 $${p}:${q}$로 내분한다.`,
        `점 $${P("D")}$의 $x$좌표는 $\\dfrac{${q === 1 ? "" : `${q}\\times `}${wr(B[0])}+${p === 1 ? "" : `${p}\\times `}${wr(C[0])}}{${p + q}}=${D[0]}$, $y$좌표는 $\\dfrac{${q === 1 ? "" : `${q}\\times `}${wr(B[1])}+${p === 1 ? "" : `${p}\\times `}${wr(C[1])}}{${p + q}}=${D[1]}$이므로 $${P("D")}${xy(D[0], D[1])}$이다.`,
        `삼각형 $${P("ABD")}$의 무게중심은 $\\left(\\dfrac{${sumX}}{3}, \\dfrac{${sumY}}{3}\\right)=${xy(G[0], G[1])}$이다.`,
      ],
    };
  },
  check(slots) {
    const [ax, ay, bx, by, cx, cy] = slots.map(int);
    // 다른 길: D 는 선분 BC 위에서 두 변 AB, AC 와 이루는 각이 같은 점 — 정수 격자의 후보를 모두 대어 본다.
    const A: Pt = [ax, ay];
    const B: Pt = [bx, by];
    const C: Pt = [cx, cy];
    let D: Pt | null = null;
    const steps = Math.max(Math.abs(cx - bx), Math.abs(cy - by));
    for (let i = 1; i < steps; i++) {
      const T: Pt = [
        bx + ((cx - bx) * i) / steps,
        by + ((cy - by) * i) / steps,
      ];
      if (!isInt(T[0]) || !isInt(T[1])) continue;
      // |AB|·|AT 와 AC 의 사이| 를 견주는 대신 사인 법칙: BT/TC = AB/AC 를 제곱해 정수로
      const bt2 = d2(B, T);
      const tc2 = d2(T, C);
      if (bt2 * d2(A, C) === tc2 * d2(A, B)) D = T;
    }
    need(D !== null, "각의 이등분선의 발이 정수 좌표가 아닙니다.");
    const G = centroid(A, B, D!);
    return res(`$${xy(G[0], G[1])}$`, [D![0], D![1]]);
  },
});
