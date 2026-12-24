/**
 * 3-25 평행사변형의 넷째 꼭짓점의 세 경우 — 과정 (응용 · 서술형 · 그림 ○ 세 점). 설계 §10.2(원 #15).
 *
 * 묶음 Q «평행사변형의 넷째 꼭짓점». 3-7 과 같은 판단(맞은편 꼭짓점으로 경우 셋)을 서술로 적는다 — 묻는 것은 점 D 의 좌표 셋
 * 모두다. `drop` 은 차례 ABCD 하나만 본 점이다.
 * 갈래: 세 경우의 점 D 가운데 좌표축 위의 점이 있다 / 없다(축 위의 점도 빠뜨리지 않고 적는지).
 *
 * 같은 수: 세 점의 모양(`triKey` — 3-6 · 3-7 과 같은 열쇠).
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  P,
  drawnOf,
  figure,
  shows,
  ft,
  pick,
  seg,
  triKey,
  triangles,
  wr,
  xy,
} from "./kit";

const KEY = "fourth-vertex-cases";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];
const NAMES = ["A", "B", "C"] as const;
/** 맞은편 꼭짓점이 C, B, A 인 차례(대각선 AB, AC, BC) */
const ORDER = [2, 1, 0] as const;
const caseOf = (v: readonly Pt[], y: number) => {
  const [i, j] = [0, 1, 2].filter((t) => t !== y);
  const d: Pt = [v[i][0] + v[j][0] - v[y][0], v[i][1] + v[j][1] - v[y][1]];
  return { y, i, j, d };
};
const ptsOf = (...a: Args): Pt[] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
];
const answerOf = (v: readonly Pt[]) =>
  ORDER.map((y) => caseOf(v, y).d)
    .map((d) => `$${xy(d[0], d[1])}$`)
    .join(", ");

export const fourthVertexCases = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "평행사변형이 되는 넷째 꼭짓점의 세 경우 — 과정",
  ability: "reasoning",
  plan: "점 D 의 맞은편 꼭짓점이 A, B, C 가운데 어느 것이냐로 경우를 셋으로 나누고, 경우마다 두 대각선의 중점이 같다는 식으로 D 의 좌표를 구한다.",
  why: "꼭짓점의 차례가 주어지지 않았음을 읽어 경우를 나누는 판단과, 경우마다 중점의 공식을 쓰는 계산이다.",
  concepts: [3],
  pre: [],
  bundle: "평행사변형의 넷째 꼭짓점",
  figure: { both: "세 점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위에 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$가 있다. 네 점 $${P("A")}$, $${P("B")}$, $${P("C")}$, $${P("D")}$를 꼭짓점으로 하는 사각형이 평행사변형이 되도록 하는 점 $${P("D")}$의 좌표를 모두 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "세 점의 좌표는 절댓값이 2 이상 6 이하인 정수",
    when: "세 점이 한 직선 위에 있지 않다. 세 경우의 점 D 가 모두 다르다(세 점이 한 직선 위에 있지 않으면 늘 다르다).",
    branch: "좌표축 위의 점 D 가 있다 / 없다",
    load: "점 D 의 좌표의 절댓값 12 이하",
    each: () =>
      pick(
        triangles().map(([a, b, c]): Args => [...a, ...b, ...c]),
        KEY,
      ),
    test: (...a) => {
      const ds = ORDER.map((y) => caseOf(ptsOf(...a), y).d);
      return ds.some((d) => d.some((t) => Math.abs(t) > 12)) && "점 D 가 멀다";
    },
    twin: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 6,
    // 묶음에 더하는 판단(경우 셋)을 빼면 차례 ABCD 의 점 D 하나만 구한다.
    drop: (...a) => {
      const d = caseOf(ptsOf(...a), 1).d;
      return `$${xy(d[0], d[1])}$`;
    },
    audit: (...a) => {
      const v = ptsOf(...a);
      // 허용 풀이: 두 대각선의 중점을 따로 구해 같게 놓는다 — D = 2M − (맞은편 꼭짓점)
      for (const y of ORDER) {
        const { i, j, d } = caseOf(v, y);
        const m = [(v[i][0] + v[j][0]) / 2, (v[i][1] + v[j][1]) / 2];
        if (2 * m[0] - v[y][0] !== d[0] || 2 * m[1] - v[y][1] !== d[1])
          return "중점으로 구한 점 D 가 다르다";
        // 허용 풀이(재검토 2회차 5): 평행사변형 i y j D 의 대변 — y − i = j − D 에서 D = j − (y − i)
        const e = [
          v[j][0] - (v[y][0] - v[i][0]),
          v[j][1] - (v[y][1] - v[i][1]),
        ];
        if (e[0] !== d[0] || e[1] !== d[1])
          return "대변의 좌표의 차로 구한 점 D 가 다르다";
      }
      return false;
    },
  },
  make(...a) {
    const v = ptsOf(...a);
    const cs = ORDER.map((y) => caseOf(v, y));
    const onAxis = cs.some((c) => c.d.includes(0));
    const line = (c: (typeof cs)[number]) => {
      const [pi, qj, yy] = [v[c.i], v[c.j], v[c.y]];
      const diag = seg(`${NAMES[c.i]}${NAMES[c.j]}`);
      const y = NAMES[c.y];
      return [
        `점 $${P(y)}$가 점 $${P("D")}$의 맞은편 꼭짓점이면 대각선 $${diag}$의 중점과 대각선 $${seg(`${y}D`)}$의 중점이 같으므로 점 $${P("D")}$의 $x$좌표는 $${ft(pi[0])}+${wr(qj[0])}-${wr(yy[0])}=${c.d[0]}$, $y$좌표는 $${ft(pi[1])}+${wr(qj[1])}-${wr(yy[1])}=${c.d[1]}$이다. 곧 점 $${P("D")}$의 좌표는 $${xy(c.d[0], c.d[1])}$이다.`,
        `대각선 $${diag}$의 중점과 대각선 $${seg(`${y}D`)}$의 중점을 같게 놓았으나 점 $${P("D")}$의 두 좌표 가운데 하나만 구했다.`,
        `대각선 $${diag}$의 중점 $\\left(\\dfrac{${ft(pi[0])}+${wr(qj[0])}}{2}, \\dfrac{${ft(pi[1])}+${wr(qj[1])}}{2}\\right)$을 구한 뒤 이 점이 선분 $${seg(`${y}D`)}$의 중점이 되도록 점 $${P("D")}$를 구해도 된다. 점 $${P("D")}$의 좌표를 $(x, y)$라 하고 평행사변형 $${P(`${NAMES[c.i]}${y}${NAMES[c.j]}D`)}$에서 마주 보는 두 변 $${seg(`${NAMES[c.i]}${y}`)}$, $${seg(`D${NAMES[c.j]}`)}$의 두 끝점의 좌표의 차가 같다는 것으로 $${ft(yy[0])}-${wr(pi[0])}=${ft(qj[0])}-x$, $${ft(yy[1])}-${wr(pi[1])}=${ft(qj[1])}-y$를 세워도 같은 점을 얻는다.`,
        `꼭짓점 $${P(y)}$의 좌표를 빼지 않고 더해 $${xy(pi[0] + qj[0] + yy[0], pi[1] + qj[1] + yy[1])}$을 얻었다.`,
      ] as const;
    };
    return {
      branch: onAxis ? "좌표축 위의 점 D 가 있다" : "좌표축 위의 점 D 가 없다",
      slots: v.flat(),
      answer: answerOf(v),
      steps: [
        [
          `꼭짓점의 차례가 정해지지 않았으므로 점 $${P("D")}$의 맞은편 꼭짓점이 $${P("A")}$, $${P("B")}$, $${P("C")}$ 가운데 어느 것이냐에 따라 경우가 $3$가지이고, 어느 경우든 평행사변형의 두 대각선의 중점이 같다.`,
          "두 대각선의 중점이 같다는 성질은 썼으나 맞은편 꼭짓점에 따라 경우를 나누지 않았다.",
          `세 점을 꼭짓점으로 하는 삼각형의 세 변 $${seg("AB")}$, $${seg("AC")}$, $${seg("BC")}$를 차례로 평행사변형의 대각선으로 보아 경우를 $3$가지로 나누어도 되고, 경우마다 마주 보는 두 변의 두 끝점의 좌표의 차가 같다는 식(점 $${P("D")}(x, y)$에 대하여 평행사변형 $${P("ABCD")}$이면 $${ft(v[1][0])}-${wr(v[0][0])}=${ft(v[2][0])}-x$, $${ft(v[1][1])}-${wr(v[0][1])}=${ft(v[2][1])}-y$)을 세워도 된다.`,
          `꼭짓점이 $${P("A")}$, $${P("B")}$, $${P("C")}$, $${P("D")}$의 차례인 평행사변형 $${P("ABCD")}$만 생각해 경우를 하나로 보았다.`,
        ],
        ...cs.map(line),
        `따라서 점 $${P("D")}$의 좌표는 ${answerOf(v)}이다.`,
      ],
      figure: figure({ dots: v.map((at, i) => ({ at, name: NAMES[i] })) }),
    };
  },
  check(slots, _form, _choices, g) {
    const s = slots.map(int);
    const v: Pt[] = [
      [s[0], s[1]],
      [s[2], s[3]],
      [s[4], s[5]],
    ];
    need(
      (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) !==
        (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]),
      "세 점이 한 직선 위에 있습니다.",
    );
    need(
      shows(
        g,
        v.map((at, i) => ({ at, name: NAMES[i] })),
      ),
      "그림에 세 점이 없습니다.",
    );
    // 다른 길: 한 변을 옮긴다 — D = (맞은편이 아닌 한 점) + (다른 점 − 맞은편 점)
    const ds = ORDER.map((y) => {
      const [i, j] = [0, 1, 2].filter((t) => t !== y);
      return [
        v[i][0] + (v[j][0] - v[y][0]),
        v[i][1] + (v[j][1] - v[y][1]),
      ] as const;
    });
    return withGraph(
      res(
        ds.map((d) => `$${xy(d[0], d[1])}$`).join(", "),
        [3],
        ...ds.map((d) => [d[0], d[1]]),
      ),
      drawnOf({ dots: v.map((at, i) => ({ at, name: NAMES[i] })) }),
    );
  },
});
