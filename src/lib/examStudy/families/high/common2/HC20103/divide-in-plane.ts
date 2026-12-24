/**
 * 3-2 좌표평면 위 선분의 내분점 (기본 · 객관식 · 그림 ○ 두 끝점, 내분점은 그리지 않는다). 설계 §7.3(원 #2 · 3 · 5 · 7).
 *
 * 묶음 «내분점의 공식»(3-1 과 같은 판단). 더해지는 판단: 두 좌표에 따로 공식을 쓴다 — 빼면 수직선처럼 한 좌표만 구한다(`drop`).
 * 갈래: A 쪽 비가 작다(m < n) / 크다(m > n).
 *
 * 중점은 뺐다(첫 검토 1-1 · 2-2): 중점 문항의 오답은 «2 로 나누지 않음» · «차를 나눔» 처럼 모두 선분 밖의 점이라 그림의
 * 자리만으로 정답이 하나가 된다. 1:1 이 아닌 비는 «비를 거꾸로» · «중점» 이 선분 위의 오답이 된다. 중점은 3-3 의 갈래에 있다.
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
  shows,
  ft,
  gcd,
  latticePairs,
  pick,
  roomy,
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
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
  [1, 4],
  [4, 1],
  [1, 5],
  [5, 1],
];
const R = [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8];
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
  // 정답과 부호만 다른 점은 쓰지 않는다(재검토 나).
  const seen = new Set<string>([`${px},${py}`, `${-px},${-py}`]);
  // 정수가 아닌 오답(중점이 분수인 때 등)은 보기에서만 뺀다 — 조건째 버리면 열쇠가 모자란다.
  return slips(...a).filter((s) => {
    const t = `${s.v[0]},${s.v[1]}`;
    return integral(s.v) && !seen.has(t) && !!seen.add(t);
  });
}
/** 두 끝점이 만드는 직사각형 안(경계 포함, 두 끝점은 빼고)의 점인가 — 재검토 가의 «선분 위» */
function within(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  v: readonly number[],
) {
  const end = (v[0] === ax && v[1] === ay) || (v[0] === bx && v[1] === by);
  return (
    !end &&
    v[0] >= Math.min(ax, bx) &&
    v[0] <= Math.max(ax, bx) &&
    v[1] >= Math.min(ay, by) &&
    v[1] <= Math.max(ay, by)
  );
}
/** 보기에 드는 오답 넷 가운데 직사각형 안의 것 */
const roomFor = (...a: Args) =>
  distinct(...a)
    .slice(0, 4)
    .filter((s) => within(a[0], a[1], a[2], a[3], s.v)).length;
function integral(p: readonly number[]) {
  return p.every((v) => Number.isInteger(v));
}

export const divideInPlane = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "좌표평면 위 선분의 내분점",
  ability: "calculation",
  plan: "선분 AB 를 m:n 으로 내분하는 점의 x좌표, y좌표를 각각 (mx₂+nx₁)/(m+n), (my₂+ny₁)/(m+n) 으로 구한다.",
  why: "내분점의 공식을 두 좌표에 한 번씩 쓴다. 판단할 것은 비의 앞 수를 끝점 B 쪽에 곱한다는 것 하나이다.",
  concepts: [2],
  pre: [],
  bundle: "내분점의 공식",
  figure: { both: "두 끝점 A, B 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 선분 $${seg("AB")}$를 $@:@$로 내분하는 점 $${P("P")}$의 좌표는?`,
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 절댓값이 2 이상 8 이하인 정수, 비는 1:2 · 2:1 · 1:3 · 3:1 · 2:3 · 3:2 · 1:4 · 4:1 · 1:5 · 5:1",
    when: "내분점의 두 좌표가 정수이다. 선분이 축에 나란하지 않다(나란하면 3-1 과 같다). 내분점이 좌표축 위에 있으면 «나누지 않은» 오답이 정답과 겹칠 수 있어 뺀다. 좌표가 ±1 인 끝점은 그림의 이름표가 다른 축의 수처럼 보여 뺀다(첫 검토 2-15). 두 끝점이 원점에 대해 맞서지 않고, 두 좌표의 차가 모두 m+n 이지 않다. 정답을 넣어 보기 셋 이상이 두 끝점이 만드는 직사각형 안에 있고, 정답과 부호만 다른 보기는 쓰지 않는다(재검토 가 · 나 · 1).",
    branch: "A 쪽 비가 작다(m<n) / A 쪽 비가 크다(m>n)",
    load: "두 끝점의 좌표의 차는 14 이하, 서로 다른 정수 오답 넷 이상",
    each: () => pick(latticePairs(R, RATIOS, 14) as Args[], KEY),
    test: (ax, ay, bx, by, m, k) => {
      const p = answerOf(ax, ay, bx, by, m, k);
      return (
        ((ax === bx || ay === by) && "선분이 축에 나란하다") ||
        (!roomy([ax, ay], [bx, by]) && "끝점이 축에 붙는다") ||
        ((Math.abs(bx - ax) > 14 || Math.abs(by - ay) > 14) &&
          "두 끝점이 멀다") ||
        (!integral(p) && "내분점이 정수가 아니다") ||
        ((p[0] === 0 || p[1] === 0) && "내분점이 좌표축 위에 있다") ||
        (distinct(ax, ay, bx, by, m, k).length < 4 &&
          "서로 다른 정수 오답이 넷이 안 된다") ||
        (ax === -bx &&
          ay === -by &&
          "두 끝점이 원점에 대해 맞선다(재검토 나)") ||
        (Math.abs(bx - ax) === m + k &&
          Math.abs(by - ay) === m + k &&
          "두 좌표의 차가 모두 m+n 이라 비의 합 없이 m 만큼 가도 정답이다(재검토 1)") ||
        (roomFor(ax, ay, bx, by, m, k) < 2 &&
          "정답을 넣어 선분 위의 보기가 셋이 안 된다(재검토 가)")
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
    const at = (a: number, b: number) =>
      `\\dfrac{${m}\\times ${wr(b)}+${k}\\times ${wr(a)}}{${m}+${k}}`;
    return {
      branch: m < k ? "A 쪽 비가 작다(m<n)" : "A 쪽 비가 크다(m>n)",
      slots: [ax, ay, bx, by, m, k],
      answer: pair(p),
      steps: [
        `선분 $${seg("AB")}$를 $${m}:${k}$로 내분하는 점의 $x$좌표, $y$좌표는 각각 끝점 $${P("B")}$의 좌표에 $${m}$을, 끝점 $${P("A")}$의 좌표에 $${k}$를 곱해 더한 뒤 $${m}+${k}$로 나눈 값이다.`,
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
  check(slots, _form, _choices, g) {
    const v = slots.map(int);
    const [AX, AY, BX, BY, M, K] = v;
    need(M > 0 && K > 0 && (AX !== BX || AY !== BY), "내분이 아닙니다.");
    need(
      shows(g, [
        { at: [AX, AY], name: "A" },
        { at: [BX, BY], name: "B" },
      ]),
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
