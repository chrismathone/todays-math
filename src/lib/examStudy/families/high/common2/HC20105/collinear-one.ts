/**
 * 5-6 세 점이 한 직선 위에 있도록 하는 a — 문자가 한 좌표에 (기본 · 단답형 · 그림 없음: 그리면 일직선이 보인다). 설계 §2.
 *
 * 판단 하나: 세 점이 한 직선 위에 있으면 두 점씩 잡은 기울기가 같다 — 문자가 없는 두 점의 기울기를 구하고, 문자가 든 점과
 * 한 점의 기울기를 그것과 같게 놓은 일차방정식을 푼다.
 * 막을 오해: 한 기울기를 (x좌표의 차)/(y좌표의 차)로 거꾸로 구해 같게 놓는다 — 기울기가 ±1 이 아니면 늘 다른 답이다(`test`).
 *
 * 같은 수: 세 점의 배치(평행이동 · 대칭 여덟 · 배수 · 세 점의 이름 바꿈). 같은 배치에서 문자를 다른 좌표에 둔 문항은
 * 조건과 답을 맞바꾼 같은 문항이다. 5-7 ~ 5-9 와 열쇠의 머리(`C:`)가 같아 묶음 안에서 같은 배치를 다시 쓰지 않는다.
 */
import { eq, n } from "../../check";
import { spec } from "../../spec";
import { P, close, ft, gcd, lin, pick, planeKey, sg, whole, wr } from "./kit";

const KEY = "collinear-one";
/** A, 방향 (dx, dy), B = A + s·방향, C = A + t·방향, 문자의 자리(0: C 의 x · 1: C 의 y · 2: B 의 x · 3: B 의 y) */
type Args = [
  ax: number,
  ay: number,
  dx: number,
  dy: number,
  s: number,
  t: number,
  at: number,
];
const AT = [-4, -3, -2, -1, 1, 2, 3, 4];
const DIRS = [1, 2, 3].flatMap((dx) =>
  [-3, -2, -1, 1, 2, 3]
    .filter((dy) => gcd(dx, dy) === 1)
    .map((dy) => [dx, dy] as const),
);
const STEPS = [-3, -2, -1, 1, 2, 3];
const PERMS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const;

const pointsOf = (...[ax, ay, dx, dy, s, t]: Args) =>
  [
    [ax, ay],
    [ax + s * dx, ay + s * dy],
    [ax + t * dx, ay + t * dy],
  ] as const;
/** 세 점의 배치 열쇠(5-6 ~ 5-9 가 함께 쓴다) */
export const collinearKey = (pts: readonly (readonly [number, number])[]) =>
  `C:${planeKey(pts, { move: true, scale: true, orders: PERMS })}`;
const answerOf = (...args: Args) => {
  const [, B, C] = pointsOf(...args);
  return [C[0], C[1], B[0], B[1]][args[6]];
};
/** 칸의 글: 문자의 자리는 «a» */
const slotsOf = (...args: Args) => {
  const [A, B, C] = pointsOf(...args);
  const cells = [A[0], A[1], B[0], B[1], C[0], C[1]].map(ft);
  cells[[4, 5, 2, 3][args[6]]] = "a";
  return cells;
};

export const collinearOne = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "세 점이 한 직선 위에 있도록 하는 상수",
  ability: "calculation",
  plan: "문자가 없는 두 점을 지나는 직선의 기울기를 구하고, 문자가 든 점과 한 점을 잇는 기울기를 그것과 같게 놓는다.",
  why: "세 점이 한 직선 위에 있으면 두 점씩 잡은 기울기가 같다는 판단 하나로 일차방정식을 세운다.",
  concepts: [5],
  pre: [],
  bundle: "세 점이 한 직선 위",
  prompt: `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$가 한 직선 위에 있을 때, 상수 $a$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "A 의 좌표는 0 이 아닌 -4 ~ 4, 방향은 약분한 (1 ~ 3, -3 ~ 3), B 와 C 는 A 에서 방향의 -3 ~ 3 배",
    when: "세 점의 x좌표도 y좌표도 서로 다르다(직선이 좌표축에 나란하지 않다). 기울기가 ±1 이 아니다. a 가 0 이 아니다. 모든 좌표의 절댓값 9 이하.",
    branch: "문자가 끝 점의 x좌표 / 문자가 끝 점의 y좌표 / 문자가 가운데 점",
    load: "모든 좌표의 절댓값 9 이하",
    each: () =>
      pick(
        AT.flatMap((ax) =>
          AT.flatMap((ay) =>
            DIRS.flatMap(([dx, dy]) =>
              STEPS.flatMap((s) =>
                STEPS.flatMap((t) =>
                  [0, 1, 2, 3].map((at): Args => [ax, ay, dx, dy, s, t, at]),
                ),
              ),
            ),
          ),
        ),
        KEY,
      ),
    test: (...args) => {
      const [, , dx, dy, s, t] = args;
      if (s === t) return "두 점이 같다";
      const pts = pointsOf(...args);
      if (pts.flat().some((v) => Math.abs(v) > 9)) return "좌표가 멀다";
      if (close(Math.abs(dy / dx), 1)) return "기울기가 ±1";
      const a = answerOf(...args);
      if (close(a, 0)) return "a 가 0";
      return false;
    },
    twin: (...a) => collinearKey(pointsOf(...a)),
    same: (...a) => [collinearKey(pointsOf(...a))],
    count: 10,
  },
  make(...args) {
    const [, , dx, dy, s, t, at] = args;
    const pts = pointsOf(...args);
    // 문자가 든 점(L)과 문자가 없는 두 점(U, V)
    const li = at < 2 ? 2 : 1;
    const [ui, vi] = [0, 1, 2].filter((i) => i !== li);
    const names = ["A", "B", "C"];
    const [U, V, L] = [pts[ui], pts[vi], pts[li]];
    const m = dy / dx;
    const a = answerOf(...args);
    const inX = at % 2 === 0;
    // 문자가 든 점과 U 를 잇는 기울기의 식
    const lhs = inX
      ? `\\dfrac{${ft(L[1])}-${wr(U[1])}}{a-${wr(U[0])}}`
      : `\\dfrac{a-${wr(U[1])}}{${ft(L[0])}-${wr(U[0])}}`;
    const cross = inX
      ? `${ft(L[1] - U[1])}=${ft(m)}(a${sg(-U[0])})`
      : `a${sg(-U[1])}=${ft(m)}\\times ${wr(L[0] - U[0])}`;
    // 직선 위의 자리: A 는 0, B 는 s, C 는 t. 문자가 든 점의 자리가 다른 두 자리 사이이면 가운데 점이다.
    const [p, o] = li === 1 ? [s, t] : [t, s];
    const middle = (p - 0) * (p - o) < 0;
    return {
      branch: middle
        ? "문자가 가운데 점"
        : inX
          ? "문자가 끝 점의 x좌표"
          : "문자가 끝 점의 y좌표",
      slots: slotsOf(...args),
      answer: `$${ft(a)}$`,
      steps: [
        `두 점 $${P(names[ui])}$, $${P(names[vi])}$를 지나는 직선의 기울기는 $\\dfrac{${ft(V[1])}-${wr(U[1])}}{${ft(V[0])}-${wr(U[0])}}=${ft(m)}$이다.`,
        `세 점이 한 직선 위에 있으므로 두 점 $${P(names[ui])}$, $${P(names[li])}$를 지나는 직선의 기울기도 $${ft(m)}$이다. 즉, $${lhs}=${ft(m)}$이다.`,
        inX
          ? `양변에 $a${sg(-U[0])}$를 곱하면 $${cross}$이므로 $a${sg(-U[0])}=${ft((L[1] - U[1]) / m)}$, $a=${ft(a)}$이다.`
          : `양변에 $${ft(L[0] - U[0])}$를 곱하면 $${cross}=${ft(m * (L[0] - U[0]))}$이므로 $a=${ft(a)}$이다.`,
      ],
    };
  },
  check(slots) {
    // 문자가 든 칸을 찾고, 나머지 두 점으로 직선 y = px + q 를 세워 문자를 구한다.
    const cells = slots.map((c) => lin(c));
    const li = cells.findIndex(([c1]) => !close(c1, 0));
    if (li < 0) throw Error("문자가 없습니다.");
    const point = Math.floor(li / 2);
    const others = [0, 1, 2].filter((i) => i !== point);
    const [[ux], [uy], [vx], [vy]] = others.flatMap((i) => [
      [cells[2 * i][1]],
      [cells[2 * i + 1][1]],
    ]);
    if (close(ux, vx)) throw Error("두 점의 x좌표가 같습니다.");
    const p = (vy - uy) / (vx - ux);
    const q = uy - p * ux;
    const [c1, c0] = cells[li];
    const known = cells[li % 2 === 0 ? li + 1 : li - 1][1];
    // 문자가 x좌표: known = p(c1·a + c0) + q · 문자가 y좌표: c1·a + c0 = p·known + q
    const a =
      li % 2 === 0 ? ((known - q) / p - c0) / c1 : (p * known + q - c0) / c1;
    if (!whole(a * 6)) throw Error("답이 간단한 수가 아닙니다.");
    return { answer: `$${ft(a)}$`, facts: [[eq("a", n(Math.round(a * 6), 6))]] };
  },
});
