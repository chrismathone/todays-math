/**
 * 4-29★ 무게중심의 사분면과 꼭짓점까지의 거리가 함께 주어질 때 (심화상 · 단답형 · 그림 없음). 설계 §4(원 #37 — 공통수학1
 * HC10206 이차방정식 · HC10224 연립일차부등식).
 *
 * 판단: 꼭짓점 A(a, ka + c) 가 a 에 따라 움직인다. 세 조건이 서로 얽힌다 — ① 무게중심 G 의 두 좌표가 a 의 일차식이라 «제n사분면
 * 위»는 a 에 대한 연립일차부등식이다(k 가 음수이면 부등호의 방향이 바뀐다). ② GA² 도 a 의 이차식이라 GA 의 값에서 a 의 값이 둘
 * 나온다. ③ 두 값 가운데 ① 의 범위에 드는 것은 하나뿐이다. 사분면 조건을 쓰지 않으면 값이 둘이고, 부호를 거꾸로 읽으면 다른
 * 값이 남거나 남는 값이 없다.
 * 갈래: 작은 값을 고른다 / 큰 값을 고른다.
 *
 * 같은 수: 두 값에 대한 꼭짓점 A 의 두 자리와 B, C 의 모양(평행이동 · 뒤집기 · 돌리기 · B, C 맞바꿈).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, bent, ft, isSquare, seg, shapeKey, type Pt } from "./kit";

const KEY = "quadrant-distance";
/** A(a, ka + c), B, C, 9GA² = E, 사분면 Q, form 0 은 GA = √E/3, 1 은 L/3, 2 는 자연수 (만들 때만 r1 < r2 와 답) */
type Args = [
  k: number,
  c: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  E: number,
  Q: number,
  form: number,
];
const BRANCH = ["작은 값을 고른다", "큰 값을 고른다"] as const;

const squareFree = (v: number) => {
  for (let p = 2; p * p <= v; p++) if (v % (p * p) === 0) return false;
  return true;
};
const quadOf = (x: number, y: number) =>
  x > 0 && y > 0
    ? 1
    : x < 0 && y > 0
      ? 2
      : x < 0 && y < 0
        ? 3
        : x > 0 && y < 0
          ? 4
          : 0;
/** a 에 대한 이차방정식 4(1+k²)a² − 4(Sx + k(Sy − 2c))a + Sx² + (2c − Sy)² − E = 0 의 정수근 */
const parts = (...[k, c, bx, by, cx, cy, E, Q]: Args) => {
  const [Sx, Sy] = [bx + cx, by + cy];
  const A2 = 4 * (1 + k * k);
  const B1 = -4 * (Sx + k * (Sy - 2 * c));
  const C0 = Sx * Sx + (2 * c - Sy) ** 2 - E;
  const D = B1 * B1 - 4 * A2 * C0;
  const roots: number[] = [];
  if (D > 0 && isSquare(D)) {
    const s = Math.sqrt(D);
    for (const r of [(-B1 - s) / (2 * A2), (-B1 + s) / (2 * A2)])
      if (Number.isInteger(r)) roots.push(r);
  }
  const G = (a: number): Pt => [(a + Sx) / 3, (k * a + c + Sy) / 3];
  const A = (a: number): Pt => [a, k * a + c];
  const fit = roots.filter((a) => quadOf(...G(a)) === Q);
  return { Sx, Sy, A2, B1, C0, roots, G, A, fit };
};
function bad(...x: Args): string | false {
  const [k, c, bx, by, cx, cy, E, Q, form] = x;
  const { roots, G, A, fit } = parts(...x);
  const B: Pt = [bx, by];
  const C: Pt = [cx, cy];
  return (
    (roots.length !== 2 && "a 의 값이 정수 둘이 아니다") ||
    ([c, bx, by, cx, cy].some((v) => v === 0) && "주어진 좌표에 0 이 있다") ||
    (roots.some((r) => r === 0) && "a 의 값에 0 이 있다") ||
    (roots.some((r) => quadOf(...G(r)) === 0) &&
      "무게중심이 좌표축 위에 있다") ||
    (fit.length !== 1 && "사분면에 드는 값이 하나가 아니다") ||
    (roots.some((r) => !bent(A(r), B, C)) && "세 꼭짓점이 한 직선 위에 있다") ||
    (roots.some((r) => Math.abs(k * r + c) > 12) &&
      "꼭짓점 A 의 좌표가 크다") ||
    (form === 0 &&
      (isSquare(E) || !squareFree(E)) &&
      "거리의 근호를 더 간단히 할 수 있다") ||
    (form !== 0 && !isSquare(E) && "거리가 유리수가 아니다") ||
    (form === 1 && Math.sqrt(E) % 3 === 0 && "거리가 자연수다") ||
    (form === 2 && Math.sqrt(E) % 3 !== 0 && "거리가 자연수가 아니다") ||
    (E > 400 && "거리가 크다")
  );
}
const branchOf = (...x: Args) => {
  const { roots, fit } = parts(...x);
  return fit[0] === Math.min(...roots) ? BRANCH[0] : BRANCH[1];
};
const keyOf = (...x: Args) => {
  const { A, fit, roots } = parts(...x);
  const other = roots.find((r) => r !== fit[0])!;
  return `qd:${shapeKey([A(fit[0]), A(other), [x[2], x[3]], [x[4], x[5]]], {
    orders: [
      [0, 1, 2, 3],
      [0, 1, 3, 2],
    ],
  })}`;
};
const sgn = (v: number) => (v > 0 ? `+${v}` : `${v}`);
const lin = (k: number, c: number, v = "a") =>
  `${k === 1 ? "" : k === -1 ? "-" : k}${v}${c === 0 ? "" : sgn(c)}`;

export const quadrantDistance = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화상",
  title: "무게중심의 사분면과 꼭짓점까지의 거리가 함께 주어질 때",
  ability: "reasoning",
  plan: "무게중심의 좌표를 a 로 나타내 사분면 조건을 연립부등식으로 풀고, GA² 를 a 의 이차식으로 세워 두 값을 구한 뒤, 범위에 드는 값을 고른다.",
  why: "거리 조건만으로는 a 의 값이 둘이고, 사분면 조건만으로는 범위만 정해진다. 두 조건을 함께 써야 값이 하나로 정해지며, 계수가 음수인 부등식에서는 부등호의 방향이 바뀐다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-06-c1", "h1-02-23-c4"],
  signed: true,
  prompt: [
    `세 점 $${P("A")}(a, @a+@)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심 $${P("G")}$가 제$@$사분면 위에 있고 $${seg("GA")}=\\dfrac{\\sqrt{@}}{3}$일 때, 상수 $a$의 값을 구하시오.`,
    `세 점 $${P("A")}(a, @a+@)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심 $${P("G")}$가 제$@$사분면 위에 있고 $${seg("GA")}=\\dfrac{@}{3}$일 때, 상수 $a$의 값을 구하시오.`,
    `세 점 $${P("A")}(a, @a+@)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심 $${P("G")}$가 제$@$사분면 위에 있고 $${seg("GA")}=@$일 때, 상수 $a$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "B, C 의 좌표와 c 는 0 이 아닌 -6 ~ 6 의 정수, k 는 ±2 · ±3, a 의 두 값은 0 이 아닌 -5 ~ 5 의 정수",
    when: "거리 조건에서 a 의 값이 정수 둘이고, 두 값 모두 삼각형을 이루며 무게중심이 좌표축 위에 있지 않다. 주어진 사분면에 드는 값은 하나뿐이다.",
    branch: BRANCH.join(" / "),
    load: "9GA² 400 이하",
    // 재검토 HC20104a-13: 앞 판은 열 가운데 여섯이 무게중심이 아니라 꼭짓점 A 의 사분면으로 골라도 맞았다. 그 가운데 둘
    // (A(a, 2a+2) … 와 A(a, 2a-1) …)을 같은 갈래 · 같은 꼴에서 A 의 사분면으로는 고를 수 없는 것으로 바꾸었다 — 이제 넷.
    // 나머지 여덟은 앞 판(만드는 수열에서 거른 것) 그대로이고 고른 차례도 같다.
    each: (): Args[] => [
      [-2, 6, -1, 6, -2, 2, 265, 1, 0],
      [-3, 1, 1, -5, 6, 6, 290, 1, 0],
      [-2, -4, 4, 3, 4, -2, 205, 4, 0],
      [-2, -6, 4, 2, 3, -3, 370, 1, 0],
      [3, 6, -3, -5, -5, 3, 100, 2, 1],
      [2, -2, 4, -3, 2, 6, 185, 4, 0],
      [-2, 2, 6, 3, 3, -2, 290, 4, 0],
      [-3, 2, -6, -2, 3, -5, 290, 3, 0],
      [-3, 3, -6, -5, 1, 6, 130, 3, 0],
      [3, 1, -3, 1, -5, -3, 400, 3, 1],
    ],
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 사분면 조건을 쓰지 않고 두 값의 합을 낸 답
    drop: (...x) => {
      const { roots } = parts(...x);
      return `$${roots[0] + roots[1]}$`;
    },
    audit(...x) {
      // 다른 길: 두 값에서 무게중심을 구해 GA 를 직접 재고 사분면을 본다.
      const [, , bx, by, cx, cy, E, Q] = x;
      const { roots, A } = parts(...x);
      for (const r of roots) {
        const a = A(r);
        const g = [(a[0] + bx + cx) / 3, (a[1] + by + cy) / 3];
        if (Math.abs(9 * ((g[0] - a[0]) ** 2 + (g[1] - a[1]) ** 2) - E) > 1e-9)
          return "GA 가 다르다";
      }
      return roots.filter((r) => quadOf(...parts(...x).G(r)) === Q).length === 1
        ? false
        : "사분면에 드는 값이 하나가 아니다";
    },
  },
  make(...x) {
    const [k, c, bx, by, cx, cy, E, Q, form] = x;
    const { Sx, Sy, A2, B1, C0, roots, fit } = parts(...x);
    const [r1, r2] = [Math.min(...roots), Math.max(...roots)];
    const ans = fit[0];
    const shown = form === 0 ? E : form === 1 ? Math.sqrt(E) : Math.sqrt(E) / 3;
    const GA =
      form === 0
        ? `\\dfrac{\\sqrt{${E}}}{3}`
        : form === 1
          ? `\\dfrac{${Math.sqrt(E)}}{3}`
          : `${Math.sqrt(E) / 3}`;
    // 사분면: x좌표 a + Sx, y좌표 ka + c + Sy 의 부호
    const xPos = Q === 1 || Q === 4;
    const yPos = Q === 1 || Q === 2;
    const xb = -Sx;
    const yb = -(c + Sy) / k;
    const yDir = yPos === k > 0; // a > yb 이면 true
    const xText = `a${xPos ? ">" : "<"}${xb}`;
    const yText = `a${yDir ? ">" : "<"}${ft(yb)}`;
    const other = roots.find((r) => r !== ans)!;
    return {
      branch: branchOf(...x),
      form,
      slots: [k, c, bx, by, cx, cy, Q, shown],
      answer: `$${ans}$`,
      steps: [
        `무게중심은 $${P("G")}\\left(\\dfrac{a${sgn(Sx)}}{3}, \\dfrac{${lin(k, c + Sy)}}{3}\\right)$이다.`,
        `점 $${P("G")}$가 제$${Q}$사분면 위에 있으므로 $a${sgn(Sx)}${xPos ? ">" : "<"}0$, $${lin(k, c + Sy)}${yPos ? ">" : "<"}0$이고, 각각 풀면 $${xText}$, $${yText}$이다.`,
        `두 점 $${P("G")}$, $${P("A")}$의 $x$좌표의 차는 $\\dfrac{${lin(-2, Sx)}}{3}$, $y$좌표의 차는 $\\dfrac{${lin(-2 * k, Sy - 2 * c)}}{3}$이므로 $${seg("GA")}=${GA}$에서 $(${lin(-2, Sx)})^2+(${lin(-2 * k, Sy - 2 * c)})^2=${E}$이다.`,
        `정리하면 $${A2}a^2${B1 === 0 ? "" : `${sgn(B1)}a`}${C0 === 0 ? "" : sgn(C0)}=0$, $(a${sgn(-r1)})(a${sgn(-r2)})=0$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
        `이 가운데 $${xText}$, $${yText}$를 모두 만족시키는 것은 $a=${ans}$이고, $a=${other}$는 ${(xPos ? other > xb : other < xb) ? `$${yText}$` : `$${xText}$`}를 만족시키지 않는다.`,
        `따라서 $a=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [k, c, bx, by, cx, cy, Q, g] = slots.map(int);
    const E = form === 0 ? g : form === 1 ? g * g : 9 * g * g;
    // 다른 길: a 를 -60 ~ 60 에서 하나씩 넣어 무게중심과 거리를 직접 잰다.
    const hit: number[] = [];
    const both: number[] = [];
    for (let a = -60; a <= 60; a++) {
      const A = [a, k * a + c];
      const G = [(A[0] + bx + cx) / 3, (A[1] + by + cy) / 3];
      if (Math.abs(9 * ((G[0] - A[0]) ** 2 + (G[1] - A[1]) ** 2) - E) > 1e-9)
        continue;
      both.push(a);
      if (quadOf(G[0], G[1]) === Q) hit.push(a);
    }
    need(both.length === 2, "거리 조건을 만족시키는 정수가 둘이 아닙니다.");
    need(hit.length === 1, "사분면에 드는 값이 하나가 아닙니다.");
    return res(`$${hit[0]}$`, [n(both[0]), n(both[1])], [n(hit[0])]);
  },
});
