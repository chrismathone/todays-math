/**
 * 3-12 내분점이 제몇사분면에 있을 비의 범위 (응용 · 서술형 · 그림 ○ 두 점). 설계 §7.3(원 #17 · #14 · #24) · ★ HC10223.
 *
 * 묶음 S «내분점이 사분면에 있을 조건»의 첫 유형. 선분 AB 를 t:(1-t) 로 내분하는 점 P 의 두 좌표를 t 의 일차식으로 쓰고,
 * 사분면의 부호로 일차부등식 둘을 세워 푼 뒤, 내분이라는 데서 오는 0<t<1 과의 공통부분을 구한다.
 * 갈래(답의 꼴이 다르다):
 * - 두 조건이 양쪽을 자른다 — 한 조건은 아래 끝, 다른 조건은 위 끝을 준다(p<t<q).
 * - 한 조건만 자른다 — 다른 좌표는 두 끝점이 같은 쪽이라 늘 성립한다(p<t<1 또는 0<t<q).
 * - 두 조건이 같은 쪽을 자른다 — 두 끝이 다 아래(또는 위)라 큰(작은) 쪽을 고른다.
 *
 * 같은 수: 축 대칭으로 구하는 사분면을 제1사분면에 맞추고, x↔y · 두 끝점의 맞바꿈(t ↔ 1-t) · 배수를 지운 꼴. 답(범위)도
 * t ↔ 1-t 를 지운 꼴로 한 번만 쓴다.
 */
import { E, int, n, need, res, scale, total } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import {
  P,
  drawnOf,
  figure,
  ft,
  gcd,
  pick,
  scatter,
  seg,
  shows,
  wr,
} from "./kit";

const KEY = "quadrant-range";
/** 끝점 A, B 와 구하는 사분면(1 ~ 4) */
type Args = [ax: number, ay: number, bx: number, by: number, q: number];
const R = [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8];
/** 사분면의 두 좌표의 부호 */
const SIGN: Record<number, readonly [number, number]> = {
  1: [1, 1],
  2: [-1, 1],
  3: [-1, -1],
  4: [1, -1],
};

/** 한 좌표의 조건 s·(c + k t) > 0 — 경계 r = −c/k, 아래 끝(t>r)인가 */
type Cond = { s: number; c: number; k: number; r: number; low: boolean };
const condOf = (s: number, c: number, d: number): Cond => {
  const k = d - c;
  return { s, c, k, r: -c / k, low: s * k > 0 };
};
/** 0<t<1 안에서 늘 성립 · 자름 · 한 번도 안 됨 */
const roleOf = (x: Cond) =>
  x.r > 0 && x.r < 1
    ? "cut"
    : (x.low ? x.r <= 0 : x.r >= 1)
      ? "always"
      : "never";

/** 반직선들의 공통부분(끝 −∞ · ∞ 는 그대로) */
function meet(conds: readonly Cond[], unit: boolean): [number, number] {
  let [lo, hi] = unit ? [0, 1] : [-Infinity, Infinity];
  for (const x of conds) {
    if (x.low) lo = Math.max(lo, x.r);
    else hi = Math.min(hi, x.r);
  }
  return [lo, hi];
}
const rangeText = ([lo, hi]: readonly [number, number]) =>
  lo === -Infinity
    ? `t<${ft(hi)}`
    : hi === Infinity
      ? `t>${ft(lo)}`
      : `${ft(lo)}<t<${ft(hi)}`;

function parts(...a: Args) {
  const [ax, ay, bx, by, q] = a;
  const [sx, sy] = SIGN[q];
  const cx = condOf(sx, ax, bx);
  const cy = condOf(sy, ay, by);
  const roles = [roleOf(cx), roleOf(cy)];
  const answer = meet([cx, cy], true);
  // 답을 정하는 조건(오답 2 를 거는 자리): 자르는 조건 가운데 답의 끝을 주는 것, 위 끝을 주는 것이 있으면 그것
  const cuts = [cx, cy].filter((_, i) => roles[i] === "cut");
  const binding = cuts.filter((x) =>
    x.low ? x.r === answer[0] : x.r === answer[1],
  );
  const at = binding.find((x) => !x.low) ?? binding[0];
  return { cx, cy, roles, answer, cuts, at };
}
const branchOf = (p: ReturnType<typeof parts>) =>
  p.cuts.length === 1
    ? "한 조건만 자른다"
    : p.cuts[0].low !== p.cuts[1].low
      ? "두 조건이 양쪽을 자른다"
      : "두 조건이 같은 쪽을 자른다";
/** 오답 2: 위 끝이면 부등호를 뒤집지 않음, 아래 끝이면 상수항을 이항하며 부호를 안 바꿈 */
const slipOf = (x: Cond): Cond =>
  x.k < 0 ? { ...x, low: !x.low } : { ...x, r: x.c / x.k };
/** 오답 3: 갈래 «양쪽»은 두 범위를 «또는»으로 이음(0<t<1), 나머지는 0<t<1 을 안 봄 */
const looseOf = (p: ReturnType<typeof parts>): [number, number] =>
  branchOf(p) === "두 조건이 양쪽을 자른다"
    ? [0, 1]
    : meet([p.cx, p.cy], false);

function bad(...a: Args): string | false {
  const [ax, ay, bx, by] = a;
  if (ax === bx || ay === by) return "선분이 축에 나란하다";
  if (ax === -bx && ay === -by) return "두 끝점이 원점에 대해 맞선다";
  if (Math.abs(bx - ax) > 12 || Math.abs(by - ay) > 12) return "두 끝점이 멀다";
  const p = parts(...a);
  if (p.roles.includes("never")) return "선분이 그 사분면을 지나지 않는다";
  if (!p.cuts.length) return "선분 전체가 그 사분면에 있다";
  if (!(p.answer[0] < p.answer[1])) return "범위가 비었다";
  if (p.cuts.length === 2 && p.cuts[0].r === p.cuts[1].r)
    return "선분이 원점을 지난다";
  // 선분이 두 축과 만나는 점이 원점에 가까우면 그림에서 원점을 지나는 것처럼 보여 사분면에 든 토막이 안 보인다
  if (p.cuts.length === 2) {
    const ty = p.cy.r;
    const tx = p.cx.r;
    if (
      Math.abs(ax + ty * (bx - ax)) < 1.5 ||
      Math.abs(ay + tx * (by - ay)) < 1.5
    )
      return "선분이 원점 가까이를 지난다";
  }
  if (p.cuts.some((x) => Math.abs(x.k) > 12)) return "경계의 분모가 크다";
  if (Math.abs(p.answer[0] + p.answer[1] - 1) < 1e-9)
    return "범위가 t ↔ 1-t 에 대해 대칭이다(오답 1 이 정답이 된다)";
  return false;
}

/** 표준 꼴: 사분면을 제1사분면으로, x↔y · A↔B · 배수를 지운다 */
function keyOf(...a: Args) {
  const [ax, ay, bx, by, q] = a;
  const [sx, sy] = SIGN[q];
  const [A, B]: [Pt, Pt] = [
    [sx * ax, sy * ay],
    [sx * bx, sy * by],
  ];
  const g = gcd(gcd(A[0], A[1]), gcd(B[0], B[1]));
  const form = (u: Pt, v: Pt) =>
    `${u.map((x) => x / g)}|${v.map((x) => x / g)}`;
  const sw = (u: Pt): Pt => [u[1], u[0]];
  return `qr:${[form(A, B), form(B, A), form(sw(A), sw(B)), form(sw(B), sw(A))].sort()[0]}`;
}
const answerKey = (...a: Args) => {
  const [lo, hi] = parts(...a).answer;
  return `qr-ans:${[`${lo},${hi}`, `${1 - hi},${1 - lo}`].sort()[0]}`;
};

/** kt + c 의 글(계수 1 · -1 은 적지 않는다) */
const lin = (k: number, c: number) =>
  `${k === 1 ? "" : k === -1 ? "-" : k}t${c > 0 ? `+${c}` : `${c}`}`;
const rel = (x: Cond) => (x.s > 0 ? ">" : "<");

export const quadrantRange = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "내분점이 제몇사분면에 있을 비의 범위",
  ability: "reasoning",
  plan: "내분점 P 의 두 좌표를 t 의 일차식으로 쓰고, 사분면의 부호로 세운 두 일차부등식을 풀어, 내분이라는 데서 오는 0<t<1 과의 공통부분을 구한다.",
  why: "점이 사분면에 있다는 조건을 두 좌표의 부호로 바꾸고, 내분의 비가 양수라는 조건까지 함께 묶어 연립일차부등식으로 푸는 판단이다.",
  concepts: [2],
  pre: ["h1-02-23-c3", "h1-02-23-c4"],
  bundle: "내분점이 사분면에 있을 조건",
  figure: { both: "두 끝점 A, B 의 좌표" },
  prompt: [1, 2, 3, 4].map(
    (q) =>
      `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 선분 $${seg("AB")}$를 $t:(1-t)$로 내분하는 점 $${P("P")}$가 제$${q}$사분면 위에 있도록 하는 실수 $t$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 절댓값이 2 이상 8 이하인 정수, 구하는 사분면은 넷 가운데 하나",
    when: "선분이 그 사분면을 지나되 선분 전체가 그 안에 있지는 않다. 두 끝점이 원점에 대해 맞서지 않고 선분이 원점을 지나지 않는다(두 경계가 같아진다). 선분이 두 축과 만나면 만나는 두 점은 원점에서 1.5 이상 떨어진다(그림에서 사분면에 든 토막이 보이게). 범위가 t ↔ 1-t 에 대해 대칭이면 비를 거꾸로 놓은 답이 같아 뺀다.",
    branch:
      "두 조건이 양쪽을 자른다 / 한 조건만 자른다 / 두 조건이 같은 쪽을 자른다",
    load: "두 끝점의 좌표의 차는 12 이하",
    each: () => {
      const out: Args[] = [];
      for (const ax of R)
        for (const ay of R)
          for (const bx of R)
            for (const by of R)
              for (const q of [1, 2, 3, 4]) {
                const a: Args = [ax, ay, bx, by, q];
                if (!bad(...a)) out.push(a);
              }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    twin: (...a) => [
      keyOf(...a),
      answerKey(...a),
      ...scatter([
        [a[0], a[1]],
        [a[2], a[3]],
      ]),
    ],
    same: (...a) => [keyOf(...a)],
    count: 8,
    audit(...a) {
      const [ax, ay, bx, by, q] = a;
      const p = parts(...a);
      const [lo, hi] = p.answer;
      const [sx, sy] = SIGN[q];
      // 다른 길: t 를 잘게 나누어 점 P 가 그 사분면에 있는지 직접 본다(경계 위의 t 는 피한다)
      for (let i = 1; i < 1000; i++) {
        const t = i / 1000 + 1 / 7919;
        const inside =
          sx * (ax + t * (bx - ax)) > 0 && sy * (ay + t * (by - ay)) > 0;
        if (inside !== (t > lo && t < hi))
          return `t=${t} 에서 사분면 판정이 범위와 다르다`;
      }
      // 오답 1: 비를 거꾸로 — 두 끝점을 맞바꾼 답
      const rev = parts(bx, by, ax, ay, q).answer;
      if (rev[0] === lo && rev[1] === hi)
        return "비를 거꾸로 놓은 답이 정답과 같다";
      // 오답 2: 답을 정하는 조건 하나를 잘못 푼 답
      const slipped = meet(
        [p.cx, p.cy].map((x) => (x === p.at ? slipOf(x) : x)),
        true,
      );
      if (slipped[0] === lo && slipped[1] === hi)
        return "부등식을 잘못 푼 답이 정답과 같다";
      // 오답 3
      const loose = looseOf(p);
      if (loose[0] === lo && loose[1] === hi)
        return "공통부분을 잘못 잡은 답이 정답과 같다";
      return false;
    },
  },
  make(...a) {
    const [ax, ay, bx, by, q] = a;
    const p = parts(...a);
    const { cx, cy, at } = p;
    const answer = rangeText(p.answer);
    const branch = branchOf(p);
    const sign = (x: Cond, name: string) => `$${name}${rel(x)}0$`;
    const slip =
      at.k < 0
        ? `$${lin(at.k, at.c)}${rel(at)}0$을 풀며 양변을 $${at.k}$로 나눌 때 부등호의 방향을 바꾸지 않았다.`
        : `$${lin(at.k, at.c)}${rel(at)}0$에서 $${at.c}$를 이항하며 부호를 바꾸지 않았다.`;
    const loose =
      branch === "두 조건이 양쪽을 자른다"
        ? "두 범위의 공통부분 대신 두 범위를 «또는»으로 이었다."
        : "$0<t<1$을 보지 않고 두 범위의 공통부분만 답으로 했다.";
    // 별책 한 쪽(약 228.6mm): 채점 줄의 만점 문장은 별책에 세 번 찍히고 분수가 든 줄은 두 배로 높다. 까닭(내분이므로
    // 0<t<1 · 사분면의 부호)은 배점 없는 줄에 두고, 채점 줄에는 세운 식과 그 결론만 둔다.
    const steps: (string | Marked)[] = [
      "내분점의 공식에서 $m=t$, $n=1-t$로 놓는다. 내분하므로 $t>0$, $1-t>0$, 곧 $0<t<1$이다.",
      [
        `점 $${P("P")}$의 $x$좌표는 $(1-t)\\times ${wr(ax)}+t\\times ${wr(bx)}=${lin(cx.k, ax)}$, $y$좌표는 $(1-t)\\times ${wr(ay)}+t\\times ${wr(by)}=${lin(cy.k, ay)}$이다.`,
        "내분점의 공식을 세웠으나 두 좌표 가운데 하나만 구했다.",
        `점 $${P("A")}$에서 점 $${P("B")}$와의 좌표의 차의 $t$배만큼 간 점으로 구해도 된다.`,
        `$t:(1-t)$를 거꾸로 놓아 $x$좌표를 $t\\times ${wr(ax)}+(1-t)\\times ${wr(bx)}$로 썼다.`,
      ],
      `점 $${P("P")}$가 제$${q}$사분면 위에 있으므로 ${sign(cx, "x")}, ${sign(cy, "y")}이다.`,
      [
        `$${lin(cx.k, cx.c)}${rel(cx)}0$에서 $t${cx.low ? ">" : "<"}${ft(cx.r)}$이고, $${lin(cy.k, cy.c)}${rel(cy)}0$에서 $t${cy.low ? ">" : "<"}${ft(cy.r)}$이다.`,
        "부호의 조건으로 두 부등식을 세웠으나 하나만 풀었다.",
        "두 좌표가 $0$이 되는 $t$의 앞뒤에서 부호를 따져도 된다.",
        slip,
        undefined,
        { points: 3 },
      ],
      [
        `세 범위의 공통부분은 $${answer}$이다.`,
        "두 범위의 공통부분을 구했으나 $0<t<1$을 함께 보지 않았다.",
        "세 범위를 수직선 위에 나타내어 찾아도 된다.",
        loose,
      ],
      `따라서 구하는 $t$의 값의 범위는 $${answer}$이다.`,
    ];
    return {
      branch,
      form: q - 1,
      slots: [ax, ay, bx, by],
      answer: `$${answer}$`,
      steps,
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
    const [sx, sy] = SIGN[form + 1];
    need(
      shows(g, [
        { at: [AX, AY], name: "A" },
        { at: [BX, BY], name: "B" },
      ]),
      "그림에 두 점 A, B 가 없습니다.",
    );
    need(BX !== AX && BY !== AY, "선분이 축에 나란합니다.");
    // 다른 길: 점 P 의 좌표가 0 이 되는 t 로 0 ~ 1 을 나누고, 조각마다 가운데 t 에서 사분면에 드는지 본다.
    const frac = (u: number, d: number) => (d < 0 ? n(-u, -d) : n(u, d));
    const zeros = [
      [AX, AX - BX],
      [AY, AY - BY],
    ]
      .map(([u, d]) => ({ v: u / d, f: frac(u, d) }))
      .filter((z) => z.v > 0 && z.v < 1);
    const ends = [{ v: 0, f: n(0) }, ...zeros, { v: 1, f: n(1) }].sort(
      (u, w) => u.v - w.v,
    );
    const good: (typeof ends)[] = [];
    for (let i = 0; i + 1 < ends.length; i++) {
      const t = (ends[i].v + ends[i + 1].v) / 2;
      if (sx * (AX + t * (BX - AX)) > 0 && sy * (AY + t * (BY - AY)) > 0)
        good.push([ends[i], ends[i + 1]]);
    }
    need(good.length === 1, "범위가 한 토막이 아닙니다.");
    const [lo, hi] = good[0];
    const t = E("t");
    return withGraph(
      res(
        `$${ft(lo.v)}<t<${ft(hi.v)}$`,
        [total(n(AX), scale(t, BX - AX)), total(n(AY), scale(t, BY - AY))],
        [frac(-AX, BX - AX), frac(-AY, BY - AY)],
        [lo.f, hi.f],
      ),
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
