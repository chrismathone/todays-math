/**
 * 6-20 두 직선과 두 좌표축으로 둘러싸인 사각형의 넓이 (응용 · 단답형 · 그림 없음). 설계 §2 · 총괄의 답 2.
 *
 * 묶음 «교점으로 만든 도형». 판단: 두 직선의 x절편 · y절편의 차례를 견주어 어느 사각형인지 정하고 넓이를 나누어 구한다.
 * 갈래(교점의 사분면):
 * - 교점이 절편과 같은 사분면: 사각형은 원점 O, 한 직선의 x절편 A, 교점 P, 다른 직선의 y절편 B 를 잇는 OAPB. 선분 OP 로
 *   두 삼각형 OAP · OPB 로 나눈다(큰 삼각형에서 작은 삼각형을 빼도 된다).
 * - 교점이 다른 사분면: 한 직선의 두 절편이 모두 다른 직선의 것보다 원점에 가까워, 사각형은 네 절편을 잇는 꼴. 바깥 삼각형에서
 *   안쪽 삼각형을 뺀다(교점은 쓰지 않는다).
 * 두 갈래 모두 두 직선과 두 좌표축이 만드는 유계 영역 셋 가운데 사각형은 하나다(나머지 둘은 삼각형).
 * 막을 오해: 한 삼각형만 — 그 넓이가 모든 문항에서 정답과 다르다(`test`).
 * 흔한 실수: (첫 갈래) 두 삼각형의 높이를 교점의 다른 좌표로 · (둘째 갈래) 두 삼각형의 넓이를 더함 — 정답과 같으면 거른다.
 * (첫 갈래) 교점을 보지 않고 둘째 갈래처럼 두 삼각형의 넓이를 빼도 정답이면 거른다(총괄 HC20106e 2 — «교점이 사분면 안에
 * 있는가»를 묻지 않고 풀렸다). 둘째 갈래는 빼는 것이 바른 풀이라 이 거름을 쓰지 않는다.
 * 검산(`check`)은 삼각형으로 나누지 않는다: 사각형의 네 꼭짓점을 차례로 잡아 신발끈 공식을 쓴다.
 * 같은 수: 두 직선의 방향 — 6-18 과 같은 열쇠(`g:`)를 함께 돌려 직선 쌍이 겹치지 않는다(총괄의 답 2). 사분면만 다른 것은 대칭이라 같다.
 */
import { eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  close,
  denOf,
  dirKey,
  eliminate,
  ft,
  lineText,
  norm,
  pick,
  scrub,
  span,
  type Line,
} from "./kit";
import { lineOf, q as qn, qmeet, qtex, type QLine } from "./read";

const KEY = "axes-quad-area";
/** 갈래 · 부호(x · y) · 첫째 직선의 절편(x, y) · 둘째 직선의 절편(x, y) — 절편은 양수로 두고 부호를 곱한다 */
type Args = [
  kind: number,
  sx: number,
  sy: number,
  a1: number,
  b1: number,
  a2: number,
  b2: number,
];
const BRANCH = ["교점이 절편과 같은 사분면", "교점이 다른 사분면"] as const;

/** 두 절편 (a, 0), (0, b) 를 지나는 직선 */
const cuts = (a: number, b: number): Line => norm([b, a, -a * b]);

function parts(...[kind, sx, sy, a1, b1, a2, b2]: Args) {
  const L1 = cuts(sx * a1, sy * b1);
  const L2 = cuts(sx * a2, sy * b2);
  const det = L1[0] * L2[1] - L2[0] * L1[1];
  const P: Pt = det
    ? [
        (L1[1] * L2[2] - L2[1] * L1[2]) / det,
        (L2[0] * L1[2] - L1[0] * L2[2]) / det,
      ]
    : [NaN, NaN];
  const [p, q] = [Math.abs(P[0]), Math.abs(P[1])];
  if (kind === 0) {
    // 첫째의 x절편 a1 이 안쪽(a1 < a2), 둘째의 y절편 b2 가 안쪽(b2 < b1): 사각형 O-A(a1)-P-B(b2)
    const area = (a1 * q + b2 * p) / 2;
    const one = Math.min(a1 * q, b2 * p) / 2;
    const other = Math.max(a1 * q, b2 * p) / 2;
    const swapped = (a1 * p + b2 * q) / 2;
    return { L1, L2, P, area, one, other, slip: swapped };
  }
  // 첫째가 안쪽(a1 < a2, b1 < b2): 바깥 삼각형 − 안쪽 삼각형
  const area = (a2 * b2 - a1 * b1) / 2;
  return {
    L1,
    L2,
    P,
    area,
    one: (a1 * b1) / 2,
    other: (a2 * b2) / 2,
    slip: (a2 * b2 + a1 * b1) / 2,
  };
}

function bad(...a: Args): string | false {
  const [kind, , , a1, b1, a2, b2] = a;
  if (kind === 0 ? !(a1 < a2 && b2 < b1) : !(a1 < a2 && b1 < b2))
    return "절편의 차례가 갈래와 다르다";
  const { L1, L2, P, area, one, other, slip } = parts(...a);
  return (
    ([L1, L2].some(
      (l) => Math.abs(l[0]) > 6 || Math.abs(l[1]) > 6 || Math.abs(l[2]) > 12,
    ) &&
      "계수가 크다") ||
    (!Number.isFinite(P[0]) && "두 직선이 만나지 않는다") ||
    (kind === 0 && P.some((v) => denOf(v) > 3) && "교점이 복잡하다") ||
    (kind === 0 &&
      (close(P[0], 0) || close(P[1], 0)) &&
      "교점이 축 위에 있다") ||
    ((denOf(area) > 2 || area > 40) && "넓이가 복잡하다") ||
    ([one, other].some((v) => close(v, area)) &&
      "한 삼각형만 구해도 정답이다") ||
    (close(slip, area) && "흔한 실수대로 해도 정답이다") ||
    (kind === 0 &&
      close(Math.abs(a2 * b2 - a1 * b1) / 2, area) &&
      "교점을 보지 않고 두 삼각형의 넓이를 빼도 정답이다")
  );
}

function* candidates(): Generator<Args> {
  for (const kind of [0, 1])
    for (const [sx, sy] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ])
      for (const a1 of span(1, 6))
        for (const b1 of span(1, 6))
          for (const a2 of span(1, 6))
            for (const b2 of span(1, 6)) yield [kind, sx!, sy!, a1, b1, a2, b2];
}
/**
 * 검토를 지난 다섯(70 · 71 · 72 · 74 · 76)을 앞에 적어 그대로 두고, 뺀 셋(73 · 75 · 77) 자리는 거름을 지난 후보에서 고른다
 * (총괄 HC20106e 2). 검토가 준 세 식(3x+y−6 · x+y−4 / 2x+y−6 · x+y−5 / x+y−3 · x+2y−4)은 다시 셈해 답 5 · 17/2 · 7/2 가
 * 맞았으나, 뒤의 둘은 76(x+2y+4 · x+y+6)과 두 직선의 방향이 같고(x, y 를 맞바꾸면 같은 짝) 첫째는 6-18 의 문항과 방향이 같아
 * 같은 수 열쇠(`g:`)에 걸린다.
 */
const KEEP: Args[] = [
  [1, 1, -1, 1, 4, 4, 6],
  [0, 1, 1, 4, 6, 6, 3],
  [1, 1, 1, 2, 5, 4, 6],
  [1, 1, -1, 4, 1, 5, 5],
  [1, -1, -1, 4, 2, 6, 6],
];
/** 같은 수 열쇠 — 6-18 과 직선 쌍이 겹치지 않게 그 열쇠(두 축)를 함께 쓴다 */
function sameOf(...a: Args): string[] {
  const { L1, L2 } = parts(...a);
  const d = dirKey([L1, L2]);
  return [`g:0:${d}`, `g:1:${d}`, `aq:${a.slice(3).join(",")}`];
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  // 남긴 다섯의 열쇠와 겹치는 후보는 뺀다 — 고르는 쪽이 갈래를 번갈아 돌아, 다른 갈래의 후보가 남긴 문항의 열쇠를 먼저 차지한다
  const kept = new Set(KEEP.flatMap((a) => sameOf(...a)));
  const ok = [...candidates()].filter(
    (a) => !bad(...a) && !sameOf(...a).some((k) => kept.has(k)),
  );
  return (pool = [
    ...KEEP,
    ...[0, 1].flatMap((s) =>
      pick(
        ok.filter((a) => a[0] === s),
        `${KEY}:${BRANCH[s]}`,
        1500,
      ),
    ),
  ]);
};

export const axesQuadArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 직선과 두 좌표축으로 둘러싸인 사각형의 넓이",
  ability: "calculation",
  plan: "두 직선의 x절편과 y절편을 구해 차례를 견주어 사각형의 꼭짓점을 정하고, 교점이 그 사분면에 있으면 교점과 원점을 잇는 선분으로 두 삼각형으로 나누고, 아니면 바깥 삼각형에서 안쪽 삼각형을 뺀다.",
  why: "절편의 차례로 어느 사각형인지 정하는 판단과, 교점을 구해 사각형을 두 삼각형으로 나누는 판단이 든다.",
  concepts: [1],
  pre: [],
  bundle: "교점으로 만든 도형",
  prompt: `두 직선 $@=0$, $@=0$과 $x$축, $y$축으로 둘러싸인 사각형의 넓이를 구하시오.`,
  args: [],
  more: {
    domain:
      "두 직선의 절편은 절댓값 1 ~ 6 의 정수이고 x절편끼리 · y절편끼리 부호가 같다. 직선의 계수 절댓값 6 이하 · 상수항 절댓값 12 이하",
    when: "두 직선과 두 좌표축으로 둘러싸인 사각형이 하나다(첫 갈래는 x절편과 y절편의 안팎이 엇갈리고, 둘째 갈래는 한 직선의 두 절편이 모두 안쪽). 한 삼각형만의 넓이와 흔한 실수의 넓이는 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "교점의 분모 3 이하 · 넓이는 분모 2 이하이고 40 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`I:${a.slice(3).join(",")}`],
    same: sameOf,
    count: 8,
    drop: (...a) => `$${ft(parts(...a).one)}$`,
    audit(...a) {
      // 다른 길: 첫 갈래는 큰 삼각형(둘째 직선과 두 축)에서 작은 삼각형(둘째 직선 · 첫째 직선 · x축)을 뺀다
      const [kind, , , a1, , a2, b2] = a;
      const { P, area } = parts(...a);
      if (kind === 0) {
        const s = (a2 * b2) / 2 - ((a2 - a1) * Math.abs(P[1])) / 2;
        return close(s, area) ? false : "큰 삼각형에서 뺀 넓이가 다르다";
      }
      return area > 0 ? false : "넓이가 양수가 아니다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [kind, sx, sy, a1, b1, a2, b2] = a;
    const { L1, L2, P, area } = parts(...a);
    const [t1, t2] = [lineText(L1), lineText(L2)];
    const X = (v: number) => ft(sx * v);
    const Y = (v: number) => ft(sy * v);
    const intercepts = `첫째 직선 $${t1}=0$은 $x$축과 점 $(${X(a1)}, 0)$, $y$축과 점 $(0, ${Y(b1)})$에서 만나고, 둘째 직선 $${t2}=0$은 $x$축과 점 $(${X(a2)}, 0)$, $y$축과 점 $(0, ${Y(b2)})$에서 만난다.`;
    const [p, q] = [Math.abs(P[0]), Math.abs(P[1])];
    const steps =
      kind === 0
        ? [
            intercepts,
            `$x$절편은 첫째 직선이, $y$절편은 둘째 직선이 원점에 가까우므로 두 직선은 두 절편이 있는 사분면에서 만난다. 두 식을 연립한다. ${eliminate(L1, L2)} 곧 교점은 $\\mathrm{P}(${ft(P[0])}, ${ft(P[1])})$이다.`,
            `사각형은 원점 $\\mathrm{O}$, $\\mathrm{A}(${X(a1)}, 0)$, $\\mathrm{P}$, $\\mathrm{B}(0, ${Y(b2)})$를 꼭짓점으로 한다. 선분 $\\mathrm{OP}$로 나누면 삼각형 $\\mathrm{OAP}$는 밑변 $${ft(a1)}$, 높이 $${ft(q)}$이고 삼각형 $\\mathrm{OPB}$는 밑변 $${ft(b2)}$, 높이 $${ft(p)}$이다.`,
            `따라서 넓이는 $\\dfrac{1}{2}\\times ${ft(a1)}\\times ${ft(q)}+\\dfrac{1}{2}\\times ${ft(b2)}\\times ${ft(p)}=${ft(area)}$이다.`,
          ]
        : [
            intercepts,
            `첫째 직선의 두 절편이 모두 둘째 직선의 것보다 원점에 가까우므로, 두 직선은 두 절편이 있는 사분면에서 만나지 않고 사각형은 네 절편을 꼭짓점으로 한다.`,
            `이 사각형은 둘째 직선과 두 좌표축으로 둘러싸인 삼각형에서 첫째 직선과 두 좌표축으로 둘러싸인 삼각형을 뺀 것이다.`,
            `따라서 넓이는 $\\dfrac{1}{2}\\times ${ft(a2)}\\times ${ft(b2)}-\\dfrac{1}{2}\\times ${ft(a1)}\\times ${ft(b1)}=${ft(area)}$이다.`,
          ];
    return scrub({
      branch: BRANCH[kind]!,
      slots: [t1, t2],
      answer: `$${ft(area)}$`,
      steps,
    });
  },
  check([l1, l2]) {
    const [A, B] = [lineOf(l1!), lineOf(l2!)];
    const zero = qn(0);
    const xAxis: QLine = [zero, qn(1), zero];
    const yAxis: QLine = [qn(1), zero, zero];
    const [X1, Y1, X2, Y2] = [
      qmeet(A, xAxis),
      qmeet(A, yAxis),
      qmeet(B, xAxis),
      qmeet(B, yAxis),
    ];
    const abs = (v: typeof zero) => (v.cmp(zero) < 0 ? v.neg() : v);
    const shoe = (W: (readonly [typeof zero, typeof zero])[]) =>
      abs(
        W.reduce(
          (s, V, i) =>
            s.add(
              V[0]
                .mul(W[(i + 1) % W.length]![1])
                .sub(W[(i + 1) % W.length]![0].mul(V[1])),
            ),
          zero,
        ),
      ).div(qn(2));
    const closer = (u: typeof zero, v: typeof zero) => abs(u).cmp(abs(v)) < 0;
    // x절편끼리 · y절편끼리 부호가 같아야 두 직선과 두 좌표축이 사각형 하나를 둘러싼다
    if (X1[0].mul(X2[0]).cmp(zero) <= 0 || Y1[1].mul(Y2[1]).cmp(zero) <= 0)
      throw Error("두 직선의 절편의 부호가 다릅니다.");
    const O = [zero, zero] as const;
    if (closer(X1[0], X2[0]) !== closer(Y1[1], Y2[1])) {
      // x절편과 y절편의 안팎이 엇갈린다: O - 안쪽 x절편 - 교점 - 안쪽 y절편
      const P = qmeet(A, B);
      const ix = closer(X1[0], X2[0]) ? X1 : X2;
      const iy = closer(Y1[1], Y2[1]) ? Y1 : Y2;
      return res(`$${qtex(shoe([O, ix, P, iy]))}$`, [
        eq("x", P[0]),
        eq("y", P[1]),
      ]);
    }
    // 한 직선이 안쪽: 네 절편을 차례로
    const [ix, iy, ox, oy] = closer(X1[0], X2[0])
      ? [X1, Y1, X2, Y2]
      : [X2, Y2, X1, Y1];
    return res(`$${qtex(shoe([ix, ox, oy, iy]))}$`);
  },
});
