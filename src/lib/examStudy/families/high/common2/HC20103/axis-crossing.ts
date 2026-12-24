/**
 * 3-5 선분이 좌표축과 만나는 점 — 내분점의 한 좌표가 0 인 조건으로 비를 정한다 (응용 · 단답형 · 그림 ○ 두 끝점). 설계 §7.3(원 #9).
 *
 * 묶음 «내분점의 공식을 거꾸로». 더해지는 판단: 축 위의 점은 한 좌표가 0 이므로 (mb+na)/(m+n)=0 에서 m:n=|a|:|b| 를 정하고,
 * 그 비로 다른 좌표를 구한다. 직선의 방정식(HC20105)은 쓰지 않는다. `drop` 은 비를 거꾸로(|b|:|a|) 읽은 점이다.
 * 갈래: y축과 만남 / x축과 만남.
 *
 * 같은 수: 축은 움직이지 않으므로 평행이동은 축을 따라서만 지운다. 축에 대한 대칭 · 두 끝점의 맞바꿈 · 배수 · x↔y(축이
 * 바뀜)를 지우면 두 끝점에서 축까지의 거리 {|a|, |b|} 와 축을 따른 차 |Δ| 가 남는다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec } from "../../spec";
import { P, drawnOf, figure, ft, gcd, pick, seg, shows, wr, xy } from "./kit";

const KEY = "axis-crossing";
/** 끝점 A, B 와 만나는 축(0 이면 y축, 1 이면 x축) */
type Args = [ax: number, ay: number, bx: number, by: number, axis: number];
const R = [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8];
/** 축까지의 거리(가로지르는 좌표)와 축을 따른 좌표 */
const across = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  axis: number,
) => (axis === 0 ? ([ax, bx, ay, by] as const) : ([ay, by, ax, bx] as const));
const keyOf = (...a: Args) => {
  const [p, q, s, t] = across(...a);
  const [u, v, w] = [Math.abs(p), Math.abs(q), Math.abs(t - s)];
  const g = gcd(gcd(u, v), w);
  const [lo, hi] = [u / g, v / g].sort((x, y) => x - y);
  return `axis:${lo}:${hi}:${w / g}`;
};
/** 만나는 점의 축을 따른 좌표(AP:PB = |p|:|q|) */
const meetOf = (...a: Args) => {
  const [p, q, s, t] = across(...a);
  const [m, k] = [Math.abs(p), Math.abs(q)];
  return (m * t + k * s) / (m + k);
};

/** 계수와 문자의 항(계수 1 · -1 은 적지 않는다) */
const term = (c: number, v: string, first: boolean) =>
  `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${v}`;

export const axisCrossing = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "선분이 좌표축과 만나는 점의 좌표",
  ability: "reasoning",
  plan: "만나는 점은 축 위에 있어 한 좌표가 0 이므로, 내분점의 그 좌표가 0 이 되는 비 m:n 을 구하고 그 비로 다른 좌표를 구한다.",
  why: "축 위의 점이라는 조건을 내분점의 한 좌표가 0 이라는 식으로 바꾸어 비를 정하고, 정한 비로 다른 좌표를 구하는 두 판단이다.",
  concepts: [2],
  pre: [],
  bundle: "내분점의 공식을 거꾸로",
  figure: { both: "두 끝점 A, B 의 좌표" },
  // 그림에는 A, B 만 있다 — «그림과 같이»는 그 둘만 가리킨다(3-3 · 3-4 와 같은 글).
  prompt: [
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 선분 $${seg("AB")}$가 $y$축과 만나는 점을 $${P("P")}$라 할 때, 점 $${P("P")}$의 좌표를 구하시오.`,
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 선분 $${seg("AB")}$가 $x$축과 만나는 점을 $${P("P")}$라 할 때, 점 $${P("P")}$의 좌표를 구하시오.`,
  ],
  args: [],
  more: {
    domain: "두 끝점의 좌표는 절댓값이 2 이상 8 이하인 정수",
    when: "두 끝점이 그 축의 서로 다른 쪽에 있다. 축까지의 두 거리가 같으면 만나는 점이 중점이라 뺀다. 만나는 점의 좌표가 0 이 아닌 정수이다(원점을 지나면 두 축과 한꺼번에 만난다). 두 끝점의 x좌표의 차와 y좌표의 차의 절댓값이 같으면 비를 구하지 않고 «한 칸에 한 칸»으로 답이 나와 뺀다(첫 검토 2-11). 좌표가 ±1 인 끝점은 그림의 이름표가 다른 축의 수처럼 보여 뺀다. 구하는 좌표(축을 따른 좌표)의 차가 비의 합과 같으면 비의 합으로 나누지 않고 비의 앞 수만큼 가도 답이 나와 뺀다(재검토 2회차 2).",
    branch: "y축과 만남 / x축과 만남",
    load: "축을 따른 두 좌표의 차는 12 이하",
    each: () =>
      pick(
        R.flatMap((ax) =>
          R.flatMap((ay) =>
            R.flatMap((bx) =>
              R.flatMap((by) => [0, 1].map((w): Args => [ax, ay, bx, by, w])),
            ),
          ),
        ),
        KEY,
      ),
    test: (...a) => {
      const [p, q, s, t] = across(...a);
      const c = meetOf(...a);
      // 재검토 2회차 2: 구하는 좌표(축을 따른 좌표)의 차가 비의 합 m+n 이면 비의 합으로 나누지 않고 m 만큼 가도 답이 맞는다.
      const g = gcd(Math.abs(p), Math.abs(q)) || 1;
      return (
        (Math.abs(t - s) === (Math.abs(p) + Math.abs(q)) / g &&
          "구하는 좌표의 차가 비의 합이다") ||
        (p * q >= 0 && "두 끝점이 축의 같은 쪽에 있다") ||
        (Math.abs(p) === Math.abs(q) && "만나는 점이 중점이다") ||
        (s === t && "선분이 축에 수직이다") ||
        (Math.abs(q - p) === Math.abs(t - s) && "두 좌표의 차가 같다") ||
        (Math.abs(t - s) > 12 && "두 끝점이 멀다") ||
        (!Number.isInteger(c) && "만나는 점의 좌표가 정수가 아니다") ||
        (c === 0 && "원점을 지난다")
      );
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    // 비를 거꾸로(AP:PB=|b|:|a|) 읽으면 다른 점이 나온다.
    drop: (...a) => {
      const [p, q, s, t] = across(...a);
      const [m, k] = [Math.abs(q), Math.abs(p)];
      const c = (m * t + k * s) / (m + k);
      return a[4] === 0 ? `$${xy(0, c)}$` : `$${xy(c, 0)}$`;
    },
  },
  make(...a) {
    const [ax, ay, bx, by, axis] = a;
    const [p, q, s, t] = across(...a);
    const [m, k] = [Math.abs(p), Math.abs(q)];
    const g = gcd(m, k);
    const c = meetOf(...a);
    const [zero, other] = axis === 0 ? ["$x$", "$y$"] : ["$y$", "$x$"];
    const answer = axis === 0 ? xy(0, c) : xy(c, 0);
    return {
      branch: axis === 0 ? "y축과 만남" : "x축과 만남",
      form: axis,
      slots: [ax, ay, bx, by],
      answer: `$${answer}$`,
      steps: [
        `점 $${P("P")}$가 선분 $${seg("AB")}$를 $m:n$으로 내분한다고 할 때, 점 $${P("P")}$는 ${axis === 0 ? "$y$축" : "$x$축"} 위에 있으므로 ${zero}좌표가 $0$이다.`,
        `내분점의 ${zero}좌표는 $\\dfrac{m\\times ${wr(q)}+n\\times ${wr(p)}}{m+n}$이므로 $${term(q, "m", true)}${term(p, "n", false)}=0$에서 $${m === 1 ? "" : m}n=${k === 1 ? "" : k}m$, 곧 $m:n=${m}:${k}${g === 1 ? "" : `=${m / g}:${k / g}`}$이다.`,
        `따라서 점 $${P("P")}$의 ${other}좌표는 $\\dfrac{${m / g}\\times ${wr(t)}+${k / g}\\times ${wr(s)}}{${m / g}+${k / g}}=${ft(c)}$이다.`,
        `그러므로 점 $${P("P")}$의 좌표는 $${answer}$이다.`,
      ],
      figure: figure({
        dots: [
          { at: [ax, ay], name: "A" },
          { at: [bx, by], name: "B" },
        ],
        lines: [
          [
            [ax, ay],
            [bx, by],
          ],
        ],
      }),
    };
  },
  check(slots, form, _choices, g) {
    const [AX, AY, BX, BY] = slots.map(int);
    need(
      shows(g, [
        { at: [AX, AY], name: "A" },
        { at: [BX, BY], name: "B" },
      ]),
      "그림에 두 점 A, B 가 없습니다.",
    );
    // 다른 길: A + t(B − A) 의 한 좌표가 0 이 되는 t 를 구하고 0<t<1 을 확인한다.
    const t = form === 0 ? -AX / (BX - AX) : -AY / (BY - AY);
    need(t > 0 && t < 1, "선분이 축과 만나지 않습니다.");
    const c = form === 0 ? AY + t * (BY - AY) : AX + t * (BX - AX);
    return withGraph(
      res(`$${form === 0 ? xy(0, c) : xy(c, 0)}$`),
      drawnOf({
        dots: [
          { at: [AX, AY], name: "A" },
          { at: [BX, BY], name: "B" },
        ],
        lines: [
          [
            [AX, AY],
            [BX, BY],
          ],
        ],
      }),
    );
  },
});
