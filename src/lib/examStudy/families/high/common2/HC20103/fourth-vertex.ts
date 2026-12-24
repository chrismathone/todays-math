/**
 * 3-6 평행사변형 ABCD 의 넷째 꼭짓점 (기본 · 단답형 · 그림 ○ 아는 세 점, 모르는 꼭짓점은 그리지 않는다). 설계 §7.3(원 #6).
 *
 * 묶음 Q «평행사변형의 넷째 꼭짓점»의 첫 유형이라 `drop` 이 없다. 판단: 평행사변형의 두 대각선은 서로를 이등분하므로 두 대각선의
 * 중점이 같다. 갈래: 모르는 꼭짓점이 D / A / B(모르는 점이 든 대각선과 아는 대각선이 바뀐다).
 *
 * 같은 수: 아는 세 점의 모양(이름의 차례 · 대칭 · 평행이동 · 배수를 지운다 — `triKey`). 묶음 Q 의 유형이 모두 같은 열쇠를 쓴다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  P,
  drawnOf,
  figure,
  ft,
  half,
  pick,
  roomy,
  seg,
  triKey,
  triangles,
  xy,
} from "./kit";

const KEY = "fourth-vertex";
/** 평행사변형의 세 꼭짓점 A, B, C(D = A + C − B)와 모르는 꼭짓점(0: D, 1: A, 2: B) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  miss: number,
];
const NAMES = ["A", "B", "C", "D"] as const;
/** 모르는 꼭짓점 · 그 맞은편 꼭짓점 · 다른 대각선의 두 끝 · 주어진 세 점(발문의 차례) · 그림의 두 변 */
const ROLE = [
  {
    x: 3,
    y: 1,
    pq: [0, 2],
    known: [0, 1, 2],
    sides: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    x: 0,
    y: 2,
    pq: [1, 3],
    known: [1, 2, 3],
    sides: [
      [1, 2],
      [2, 3],
    ],
  },
  {
    x: 1,
    y: 3,
    pq: [0, 2],
    known: [0, 2, 3],
    sides: [
      [2, 3],
      [3, 0],
    ],
  },
] as const;
const verts = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): Pt[] => [
  [ax, ay],
  [bx, by],
  [cx, cy],
  [ax + cx - bx, ay + cy - by],
];
const diag = (i: number, j: number) =>
  seg(`${NAMES[Math.min(i, j)]}${NAMES[Math.max(i, j)]}`);
const drawOf = (v: readonly Pt[], miss: number) => {
  const r = ROLE[miss];
  return {
    dots: r.known.map((i) => ({ at: v[i], name: NAMES[i] })),
    lines: r.sides.map(([i, j]) => [v[i], v[j]] as const),
  };
};

export const fourthVertex = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "평행사변형의 넷째 꼭짓점의 좌표",
  ability: "calculation",
  plan: "평행사변형의 두 대각선은 서로를 이등분하므로 두 대각선의 중점이 같다는 식을 세워 모르는 꼭짓점의 좌표를 구한다.",
  why: "평행사변형의 성질을 «두 대각선의 중점이 같다»로 바꾸어 중점의 공식을 한 번 쓴다. 판단할 것은 모르는 꼭짓점의 맞은편 꼭짓점이 어느 것인가이다.",
  concepts: [3],
  pre: [],
  bundle: "평행사변형의 넷째 꼭짓점",
  figure: { both: "아는 세 꼭짓점의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$를 꼭짓점으로 하는 평행사변형 $${P("ABCD")}$에서 꼭짓점 $${P("D")}$의 좌표를 구하시오.`,
    `그림과 같이 좌표평면 위의 세 점 $${P("B")}(@, @)$, $${P("C")}(@, @)$, $${P("D")}(@, @)$를 꼭짓점으로 하는 평행사변형 $${P("ABCD")}$에서 꼭짓점 $${P("A")}$의 좌표를 구하시오.`,
    `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("C")}(@, @)$, $${P("D")}(@, @)$를 꼭짓점으로 하는 평행사변형 $${P("ABCD")}$에서 꼭짓점 $${P("B")}$의 좌표를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "꼭짓점의 좌표는 0 이 아닌 정수, 아는 세 점은 -6 ~ 6, 모르는 꼭짓점은 -8 ~ 8",
    when: "세 점이 한 직선 위에 있지 않다. 네 꼭짓점의 좌표가 모두 0 이 아니다(좌표축 위의 점은 그림에서 읽기 어렵다).",
    branch: "모르는 꼭짓점이 D / 모르는 꼭짓점이 A / 모르는 꼭짓점이 B",
    load: "모든 좌표의 절댓값 8 이하",
    each: () =>
      pick(
        triangles().flatMap(([a, b, c]) =>
          [0, 1, 2].map((m): Args => [...a, ...b, ...c, m]),
        ),
        KEY,
      ),
    test: (ax, ay, bx, by, cx, cy, miss) => {
      const v = verts(ax, ay, bx, by, cx, cy);
      const [d, x] = [v[3], v[ROLE[miss].x]];
      // 갈래에 따라 D 도 그림에 찍히므로 이름표 거름(`roomy`)을 같이 건다.
      return (
        (!roomy(d) && "넷째 꼭짓점이 축에 붙는다") ||
        (d.some((t) => Math.abs(t) > 8) && "넷째 꼭짓점이 멀다") ||
        (x[0] === x[1] && "답의 두 좌표가 같아 x, y 를 바꾸어도 맞다")
      );
    },
    twin: (...a) => {
      const v = verts(a[0], a[1], a[2], a[3], a[4], a[5]);
      const [i, j, k] = ROLE[a[6]].known;
      return [triKey(v[i], v[j], v[k])];
    },
    same: (...a) => {
      const v = verts(a[0], a[1], a[2], a[3], a[4], a[5]);
      const [i, j, k] = ROLE[a[6]].known;
      return [triKey(v[i], v[j], v[k])];
    },
    count: 8,
  },
  make(ax, ay, bx, by, cx, cy, miss) {
    const v = verts(ax, ay, bx, by, cx, cy);
    const r = ROLE[miss];
    const [X, Y, Pp, Qq] = [v[r.x], v[r.y], v[r.pq[0]], v[r.pq[1]]];
    const x = NAMES[r.x];
    const known = diag(r.pq[0], r.pq[1]);
    const other = diag(r.x, r.y);
    // 대각선의 이름 차례대로 적는다(AC 면 A 의 좌표가 앞).
    const left = (t: number, s: string) =>
      r.x < r.y ? `${s}${t < 0 ? t : `+${t}`}` : `${ft(t)}+${s}`;
    return {
      branch: `모르는 꼭짓점이 ${x}`,
      form: miss,
      slots: r.known.flatMap((i) => v[i]),
      answer: `$${xy(X[0], X[1])}$`,
      steps: [
        `평행사변형의 두 대각선은 서로를 이등분하므로 대각선 $${known}$의 중점과 대각선 $${other}$의 중점이 같다.`,
        `꼭짓점 $${P(x)}$의 좌표를 $(x, y)$라 하면 대각선 $${known}$의 중점의 좌표는 $\\left(${half(Pp[0], Qq[0])}, ${half(Pp[1], Qq[1])}\\right)$, 대각선 $${other}$의 중점의 좌표는 $\\left(\\dfrac{${left(Y[0], "x")}}{2}, \\dfrac{${left(Y[1], "y")}}{2}\\right)$이다.`,
        `두 중점의 좌표가 같고 분모가 모두 $2$이므로 분자끼리 같게 놓으면 $${left(Y[0], "x")}=${Pp[0] + Qq[0]}$, $${left(Y[1], "y")}=${Pp[1] + Qq[1]}$에서 $x=${X[0]}$, $y=${X[1]}$이다.`,
        `따라서 꼭짓점 $${P(x)}$의 좌표는 $${xy(X[0], X[1])}$이다.`,
      ],
      figure: figure(drawOf(v, miss)),
    };
  },
  check(slots, form, _choices, g) {
    const s = slots.map(int);
    const r = ROLE[form];
    need(!!r, "갈래가 없습니다.");
    // 주어진 세 점을 이름 자리에 놓는다.
    const v: (Pt | null)[] = [null, null, null, null];
    r.known.forEach((i, t) => (v[i] = [s[2 * t], s[2 * t + 1]]));
    const at = (i: number) => v[i]!;
    // 다른 길: 평행사변형 ABCD 에서 변 AB 를 옮기면 변 DC 이다 — 모르는 점 = 이웃 꼭짓점 + (맞은편 변의 차)
    const X: Pt =
      form === 0
        ? [at(0)[0] + at(2)[0] - at(1)[0], at(0)[1] + at(2)[1] - at(1)[1]]
        : form === 1
          ? [at(1)[0] - (at(2)[0] - at(3)[0]), at(1)[1] - (at(2)[1] - at(3)[1])]
          : [
              at(0)[0] + (at(2)[0] - at(3)[0]),
              at(0)[1] + (at(2)[1] - at(3)[1]),
            ];
    v[r.x] = X;
    need(
      g.marks.length === 3 && r.known.every((i) => g.names.includes(NAMES[i])),
      "그림에 아는 세 점이 없습니다.",
    );
    return withGraph(
      res(`$${xy(X[0], X[1])}$`),
      drawnOf(drawOf(v as Pt[], form)),
    );
  },
});
