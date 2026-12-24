/**
 * 3-2 좌표평면 위 선분의 내분점 · 중점 (기본 · 객관식 · 그림 ○ 두 끝점, 내분점은 그리지 않는다). 설계 §7.3(원 #2 · 3 · 5 · 7).
 *
 * 묶음 «내분점의 공식»(3-1 과 같은 판단). 더해지는 판단: 두 좌표에 따로 공식을 쓴다 — 빼면 수직선처럼 한 좌표만 구한다(`drop`).
 * 갈래: 중점(1:1 — 두 좌표의 평균) / 비가 1:1 이 아닌 내분점.
 *
 * 같은 수: 평행이동 · 축 대칭 · x↔y · 90° 회전 · 배수 · 두 끝점의 맞바꿈을 지우면 비 {m, n} 과 선분의 방향(약분한
 * |Δx|, |Δy|)이 남는다. 3-3(끝점 구하기)과 열쇠를 같이 써서 조건과 답을 맞바꾼 문항을 고르지 않는다. 축에 나란한 선분은
 * 한 좌표만 계산해 3-1 과 같으므로 뺀다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import {
  P,
  close,
  cut,
  drawnOf,
  figure,
  ft,
  gcd,
  latticePairs,
  pick,
  seg,
  wr,
  xy,
} from "./kit";

const KEY = "divide-in-plane";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
];
const RATIOS: readonly (readonly [number, number])[] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
  [1, 4],
  [4, 1],
];
const R = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
const answerOf = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
) => [cut(ax, bx, m, k), cut(ay, by, m, k)] as const;
/** 3-3 과 같은 열쇠(아는 끝점 쪽 비가 앞) — 두 끝점을 맞바꾼 것도 함께 */
const keysOf = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
) => {
  const [dx, dy] = [Math.abs(bx - ax), Math.abs(by - ay)];
  const g = gcd(dx, dy);
  const [u, v] = [dx / g, dy / g].sort((s, t) => s - t);
  return [...new Set([`end:${m}:${k}:${u}:${v}`, `end:${k}:${m}:${u}:${v}`])];
};
const pair = (p: readonly [number, number]) => `$${xy(p[0], p[1])}$`;

/** 오답마다 값 · 까닭 · 다른 길로 같은 잘못을 따라간 값(`audit`가 둘이 같은지 본다) */
function slips(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
) {
  const [px, py] = answerOf(ax, ay, bx, by, m, k);
  const out: {
    v: readonly [number, number];
    why: string;
    again: readonly [number, number];
  }[] = [];
  if (m === k) {
    out.push(
      {
        v: [ax + bx, ay + by],
        why: "두 끝점의 좌표를 더하기만 하고 $2$로 나누지 않았다.",
        again: [2 * px, 2 * py],
      },
      {
        v: [(bx - ax) / 2, (by - ay) / 2],
        why: `두 끝점의 좌표의 차를 $2$로 나누어 $\\left(\\dfrac{${wr(bx)}-${wr(ax)}}{2}, \\dfrac{${wr(by)}-${wr(ay)}}{2}\\right)$을 구했다.`,
        again: [px - ax, py - ay],
      },
      {
        v: [py, px],
        why: "중점의 $x$좌표와 $y$좌표를 바꾸어 적었다.",
        again: [(ay + by) / 2, (ax + bx) / 2],
      },
      {
        v: [2 * ax - bx, 2 * ay - by],
        why: `점 $${P("A")}$가 점 $${P("B")}$와 그 점의 중점이 되는 점, 곧 점 $${P("B")}$에서 점 $${P("A")}$ 쪽으로 $${seg("AB")}$만큼 더 간 점을 구했다.`,
        again: [ax - (bx - ax), ay - (by - ay)],
      },
    );
    return out;
  }
  const [tx, ty] = [(bx - ax) / (m + k), (by - ay) / (m + k)];
  out.push(
    {
      v: [cut(ax, bx, k, m), cut(ay, by, k, m)],
      why: `비를 거꾸로 곱해 $\\left(\\dfrac{${m}\\times ${wr(ax)}+${k}\\times ${wr(bx)}}{${m + k}}, \\dfrac{${m}\\times ${wr(ay)}+${k}\\times ${wr(by)}}{${m + k}}\\right)$을 구했다.`,
      again: [ax + k * tx, ay + k * ty],
    },
    {
      v: [m * bx + k * ax, m * by + k * ay],
      why: `분자 $${m}\\times ${wr(bx)}+${k}\\times ${wr(ax)}$, $${m}\\times ${wr(by)}+${k}\\times ${wr(ay)}$를 $${m}+${k}$로 나누지 않았다.`,
      again: [(m + k) * (ax + m * tx), (m + k) * (ay + m * ty)],
    },
    {
      v: [(ax + bx) / 2, (ay + by) / 2],
      why: "비를 보지 않고 두 끝점의 중점을 구했다.",
      again: [ax + ((m + k) * tx) / 2, ay + ((m + k) * ty) / 2],
    },
    {
      v: [cut(ax, bx, m, k), cut(ay, by, k, m)],
      why: `$x$좌표는 바르게 구했으나 $y$좌표에서 비를 거꾸로 곱했다.`,
      again: [ax + m * tx, ay + k * ty],
    },
    {
      v: [py, px],
      why: "내분점의 $x$좌표와 $y$좌표를 바꾸어 적었다.",
      again: [ay + m * ty, ax + m * tx],
    },
  );
  return out;
}
/** 정답과 다르고 서로 다른 오답 */
function distinct(...a: Args) {
  const [px, py] = answerOf(...a);
  const seen = new Set<string>([`${px},${py}`]);
  return slips(...a).filter((s) => {
    const t = `${s.v[0]},${s.v[1]}`;
    return !seen.has(t) && !!seen.add(t);
  });
}
const integral = (p: readonly number[]) => p.every((v) => Number.isInteger(v));

export const divideInPlane = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "좌표평면 위 선분의 내분점과 중점",
  ability: "calculation",
  plan: "선분 AB 를 m:n 으로 내분하는 점의 x좌표, y좌표를 각각 (mx₂+nx₁)/(m+n), (my₂+ny₁)/(m+n) 으로 구한다. 중점은 두 좌표의 평균이다.",
  why: "내분점의 공식을 두 좌표에 한 번씩 쓴다. 판단할 것은 비의 앞 수를 끝점 B 쪽에 곱한다는 것 하나이다.",
  concepts: [2, 3],
  pre: [],
  bundle: "내분점의 공식",
  figure: { both: "두 끝점 A, B 의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 선분 $${seg("AB")}$를 $@:@$로 내분하는 점 $${P("P")}$의 좌표는?`,
    `그림과 같이 좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 선분 $${seg("AB")}$의 중점 $${P("M")}$의 좌표는?`,
  ],
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 0 이 아닌 -7 ~ 7 의 정수, 비는 1:1 · 1:2 · 2:1 · 1:3 · 3:1 · 2:3 · 3:2 · 1:4 · 4:1",
    when: "내분점(중점)의 두 좌표가 정수이다. 선분이 축에 나란하지 않다(나란하면 3-1 과 같다). 내분점이 좌표축 위에 있으면 «나누지 않은» 오답이 정답과 겹칠 수 있어 뺀다.",
    branch: "중점(1:1) / 1:1 이 아닌 내분점",
    load: "두 끝점의 좌표의 차는 12 이하, 서로 다른 오답 넷 이상",
    each: () => pick(latticePairs(R, RATIOS, 12) as Args[], KEY),
    test: (ax, ay, bx, by, m, k) => {
      const p = answerOf(ax, ay, bx, by, m, k);
      return (
        ((ax === bx || ay === by) && "선분이 축에 나란하다") ||
        ((Math.abs(bx - ax) > 12 || Math.abs(by - ay) > 12) &&
          "두 끝점이 멀다") ||
        (!integral(p) && "내분점이 정수가 아니다") ||
        ((p[0] === 0 || p[1] === 0) && "내분점이 좌표축 위에 있다") ||
        (distinct(ax, ay, bx, by, m, k).length < 4 &&
          "서로 다른 오답이 넷이 안 된다") ||
        (!distinct(ax, ay, bx, by, m, k)
          .slice(0, 4)
          .every((s) => integral(s.v)) &&
          "오답이 정수가 아니다")
      );
    },
    twin: (...a) => keysOf(...a),
    same: (...a) => keysOf(...a),
    count: 10,
    // 묶음에 더하는 판단(두 좌표에 따로)을 빼면 수직선의 공식을 x좌표에만 쓴다.
    drop: (ax, _ay, bx, _by, m, k) => `$${ft(cut(ax, bx, m, k))}$`,
    audit(...a) {
      const [ax, ay, bx, by, m, k] = a;
      const [px, py] = answerOf(...a);
      // 정답을 다른 길(A 에서 B 쪽으로 AB 의 m/(m+n) 만큼)로
      if (
        !close(px, ax + ((bx - ax) * m) / (m + k)) ||
        !close(py, ay + ((by - ay) * m) / (m + k))
      )
        return "정답을 다른 길로 구한 값과 다르다";
      for (const s of slips(...a))
        if (!close(s.v[0], s.again[0]) || !close(s.v[1], s.again[1]))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(ax, ay, bx, by, m, k) {
    const p = answerOf(ax, ay, bx, by, m, k);
    const wrong: Wrong[] = distinct(ax, ay, bx, by, m, k).map((s) => [
      pair(s.v),
      s.why,
    ]);
    const mid = m === k;
    const at = (a: number, b: number) =>
      mid
        ? `\\dfrac{${ft(a)}+${wr(b)}}{2}`
        : `\\dfrac{${m}\\times ${wr(b)}+${k}\\times ${wr(a)}}{${m}+${k}}`;
    return {
      branch: mid ? "중점(1:1)" : "1:1 이 아닌 내분점",
      form: mid ? 1 : 0,
      slots: mid ? [ax, ay, bx, by] : [ax, ay, bx, by, m, k],
      answer: pair(p),
      steps: [
        mid
          ? `선분 $${seg("AB")}$의 중점의 좌표는 두 끝점의 $x$좌표의 평균과 $y$좌표의 평균이다.`
          : `선분 $${seg("AB")}$를 $${m}:${k}$로 내분하는 점의 $x$좌표, $y$좌표는 각각 끝점 $${P("B")}$의 좌표에 $${m}$을, 끝점 $${P("A")}$의 좌표에 $${k}$를 곱해 더한 뒤 $${m}+${k}$로 나눈 값이다.`,
        `$x$좌표는 $${at(ax, bx)}=${ft(p[0])}$, $y$좌표는 $${at(ay, by)}=${ft(p[1])}$이다.`,
        `따라서 구하는 점의 좌표는 $${xy(p[0], p[1])}$이다.`,
      ],
      wrong,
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
    const v = slots.map(int);
    const [AX, AY, BX, BY] = v;
    const [M, K] = form === 1 ? [1, 1] : [v[4], v[5]];
    need(M > 0 && K > 0 && (AX !== BX || AY !== BY), "내분이 아닙니다.");
    need(
      g.names.includes("A") && g.names.includes("B") && g.marks.length === 2,
      "그림에 두 점 A, B 가 없습니다.",
    );
    // 다른 길: A 에서 B 쪽으로 AB 의 m/(m+n) 만큼 간다.
    const [X, Y] = [
      AX + ((BX - AX) * M) / (M + K),
      AY + ((BY - AY) * M) / (M + K),
    ];
    return withGraph(
      res(`$${xy(X, Y)}$`),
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
