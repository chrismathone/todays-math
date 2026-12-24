/**
 * 1-5 두 점에서 같은 거리에 있는 x축(y축) 위의 점 (기본 · 단답형 · 그림 ○ 두 점, 구하는 점은 그리지 않는다). 설계 §1 #5.
 *
 * 묶음 «축 위의 같은 거리». 판단: 축 위의 점을 (x, 0) 또는 (0, y)로 놓고 거리의 제곱을 같게 하면 이차항이 지워져
 * 일차방정식이 된다.
 * 갈래: 두 점이 그 축의 같은 쪽 / 반대쪽.
 *
 * 같은 수: 그 축을 따라 옮기기 · 두 축에 대한 대칭 · 두 점의 맞바꿈 · 배수를 지운 배치(y축 위의 점은 x↔y 로 바꾸어 같은 열쇠).
 * 두 점의 그 축까지의 거리가 같으면 구하는 점이 두 점의 «가운데»가 되어 판단이 없으므로 뺀다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { P, clear, drawnOf, figure, gcd, pick, wr, xy } from "./kit";

const KEY = "axis-equidistant";
type Args = [ax: number, ay: number, bx: number, by: number, axis: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
const sqL = (letter: string, r: number) => `(${letter}${sgn(-r)})^2`;
/** x축 위의 점이면 [축을 따르는 좌표, 축까지의 좌표]로 바꾼 두 점 */
const along = (ax: number, ay: number, bx: number, by: number, axis: number) =>
  axis === 0
    ? ([
        [ax, ay],
        [bx, by],
      ] as const)
    : ([
        [ay, ax],
        [by, bx],
      ] as const);
/** 축 위의 점의 그 축을 따르는 좌표 */
const footOf = (...a: Args) => {
  const [[u1, v1], [u2, v2]] = along(...a);
  return (u2 * u2 + v2 * v2 - u1 * u1 - v1 * v1) / (2 * (u2 - u1));
};
/** 같은 수 열쇠(축을 따라 옮김 · 대칭 · 맞바꿈 · 배수) — 이 묶음의 유형이 함께 쓴다 */
export const axisKey = (...a: Args) => {
  const [[u1, v1], [u2, v2]] = along(...a);
  let best: string | null = null;
  for (const [p, q] of [
    [
      [u1, v1],
      [u2, v2],
    ],
    [
      [u2, v2],
      [u1, v1],
    ],
  ] as const)
    for (const su of [1, -1])
      for (const sv of [1, -1]) {
        const d = [0, sv * p[1], su * (q[0] - p[0]), sv * q[1]];
        const g = d.reduce((s, x) => gcd(s, x), 0) || 1;
        const t = d.map((x) => x / g).join(",");
        if (best === null || t < best) best = t;
      }
  return `axis:${best}`;
};
/**
 * 축 위의 점까지의 거리만 보는 문항의 열쇠: 한 점을 그 축에 대하여 뒤집어도 축 위의 점까지의 거리는 같으므로 두 점의
 * 축까지의 좌표를 절댓값으로 바꾸어 `axisKey` 를 잡는다(HC20101 검토 5 — 16 과 19 가 같은 문항).
 */
export const footKey = (...a: Args) => {
  const [ax, ay, bx, by, axis] = a;
  return axis === 0
    ? axisKey(ax, Math.abs(ay), bx, Math.abs(by), 0)
    : axisKey(Math.abs(ax), ay, Math.abs(bx), by, 1);
};
const names = ["x", "y"];
/** 고정한 문항(HC20101 검토 — 글자까지 그대로): 검토 차례 11 · 13 · 14 · 16 · 17 · 20 */
const FIXED: readonly Args[] = [
  [5, 5, 3, -3, 1],
  [-6, 4, -2, 6, 1],
  [3, -4, -3, 2, 0],
  [2, 2, 4, -4, 0],
  [3, 5, 6, 2, 0],
  [5, -4, -3, -2, 1],
];
/** 흔한 실수: x좌표와 y좌표를 뒤바꾸어 넣음 — 다른 축의 점을 구한 셈이다 */
const swapped = (...a: Args) => {
  const [ax, ay, bx, by, axis] = a;
  return footOf(ax, ay, bx, by, 1 - axis);
};

export const axisEquidistant = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "두 점에서 같은 거리에 있는 좌표축 위의 점",
  ability: "calculation",
  plan: "축 위의 점을 (x, 0) 또는 (0, y)로 놓고 두 점까지의 거리의 제곱을 같게 놓아 일차방정식을 푼다.",
  why: "거리가 같다는 조건을 거리의 제곱이 같다는 식으로 바꾸어 한 번 푼다. 이차항이 지워진다.",
  concepts: [3],
  pre: [],
  bundle: "축 위의 같은 거리",
  figure: { both: "두 점 A, B 의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에서 같은 거리에 있는 $x$축 위의 점 $${P("P")}$의 좌표를 구하시오.`,
    `그림과 같이 좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에서 같은 거리에 있는 $y$축 위의 점 $${P("P")}$의 좌표를 구하시오.`,
  ],
  args: [],
  more: {
    domain: "두 점의 좌표는 절댓값 2 ~ 6 의 정수",
    when: "구하는 점의 좌표가 0 이 아닌 정수이다. 두 점이 그 축에 수직인 한 직선 위에 있지 않다. 두 점에서 그 축까지의 거리가 다르다(같으면 구하는 점이 두 점의 가운데).",
    branch: "두 점이 그 축의 같은 쪽 / 반대쪽",
    load: "구하는 점의 좌표의 절댓값 9 이하",
    each: () => [
      ...FIXED,
      ...pick(
        [0, 1].flatMap((axis) =>
          R.flatMap((ax) =>
            R.flatMap((ay) =>
              R.flatMap((bx) => R.map((by): Args => [ax, ay, bx, by, axis])),
            ),
          ),
        ),
        KEY,
      ),
    ],
    test: (...a) => {
      const [ax, ay, bx, by] = a;
      const [[u1, v1], [u2, v2]] = along(...a);
      if (u1 === u2) return "두 점이 축에 수직인 한 직선 위에 있다";
      const p = footOf(...a);
      return (
        (Math.abs(v1) === Math.abs(v2) && "축까지의 거리가 같다") ||
        (!Number.isInteger(p) && "구하는 점의 좌표가 정수가 아니다") ||
        ((p === 0 || Math.abs(p) > 9) && "구하는 점이 원점이거나 멀다") ||
        (!clear([
          [ax, ay],
          [bx, by],
        ]) && "그림의 이름표가 붙는다") ||
        (p === (u1 + u2) / 2 && "두 점의 가운데와 같다") ||
        // 재검토 9: 답이 한 점에서 축에 그은 점선의 끝이면 그림이 답의 자리를 보여 준다
        ((p === u1 || p === u2) && "구하는 점이 한 점의 점선 끝과 같다") ||
        (swapped(...a) === p && "x좌표와 y좌표를 뒤바꾸어도 같은 답이다")
      );
    },
    twin: (...a) => footKey(...a),
    same: (...a) => [footKey(...a)],
    count: 10,
    // 묶음에 더하는 판단을 빼면(거리의 제곱을 같게 놓지 않고) 두 점의 그 축 좌표의 가운데를 답한다.
    drop: (...a) => {
      const [[u1], [u2]] = along(...a);
      const m = (u1 + u2) / 2;
      return a[4] === 0 ? `$(${m}, 0)$` : `$(0, ${m})$`;
    },
  },
  make(...a) {
    const [ax, ay, bx, by, axis] = a;
    const [[u1, v1], [u2, v2]] = along(...a);
    const p = footOf(...a);
    const L = names[axis]!;
    const at = axis === 0 ? `(x, 0)` : `(0, y)`;
    const side = (u: number, v: number) => `${sqL(L, u)}+${wr(v)}^2`;
    return {
      branch: v1 * v2 > 0 ? "두 점이 그 축의 같은 쪽" : "두 점이 그 축의 반대쪽",
      form: axis,
      slots: [ax, ay, bx, by],
      answer: axis === 0 ? `$${xy(p, 0)}$` : `$${xy(0, p)}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $${at}$이라 하면 $\\overline{${P("PA")}}=\\overline{${P("PB")}}$에서 $\\overline{${P("PA")}}^2=\\overline{${P("PB")}}^2$이다.`,
        `$${side(u1, v1)}=${side(u2, v2)}$`,
        `전개하면 $${L}^2$이 지워져 $${2 * (u2 - u1)}${L}=${u2 * u2 + v2 * v2 - u1 * u1 - v1 * v1}$이므로 $${L}=${p}$이다.`,
        `따라서 점 $${P("P")}$의 좌표는 $${axis === 0 ? xy(p, 0) : xy(0, p)}$이다.`,
      ],
      figure: figure({
        dots: [
          { at: [ax, ay], name: "A" },
          { at: [bx, by], name: "B" },
        ],
      }),
    };
  },
  check(slots, form, _choices, g) {
    const [AX, AY, BX, BY] = slots.map(int);
    need(
      g.names.includes("A") && g.names.includes("B") && g.marks.length === 2,
      "그림에 두 점 A, B 가 없습니다.",
    );
    // 다른 길: 축 위의 정수 점을 차례로 넣어 두 거리의 제곱이 같은 것을 찾는다(일차방정식이라 하나뿐).
    const hits: number[] = [];
    for (let v = -60; v <= 60; v++) {
      const [x, y] = form === 0 ? [v, 0] : [0, v];
      if ((x - AX) ** 2 + (y - AY) ** 2 === (x - BX) ** 2 + (y - BY) ** 2)
        hits.push(v);
    }
    need(hits.length === 1, "축 위의 점이 하나가 아닙니다.");
    const v = hits[0]!;
    return withGraph(
      res(form === 0 ? `$(${v}, 0)$` : `$(0, ${v})$`, [v]),
      drawnOf({
        dots: [
          { at: [AX, AY], name: "A" },
          { at: [BX, BY], name: "B" },
        ],
      }),
    );
  },
});
