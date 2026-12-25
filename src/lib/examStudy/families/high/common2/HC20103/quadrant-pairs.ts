/**
 * 3-13 내분점이 제몇사분면에 있도록 하는 자연수 m, n 의 순서쌍의 개수 (심화중 · 서술형 · 그림 ✕). 설계 §7.3(원 #32) · ★ HC10224.
 * 그림은 3-12 와 같은 까닭으로 두지 않는다(두 점의 좌표가 발문에 다 있고, 그림이 선분이 지나는 축을 미리 알려 준다).
 *
 * 묶음 S «내분점이 사분면에 있을 조건». 3-12 는 t:(1-t) 의 범위를 물었고, 여기는 비 m:n 을 그대로 두어 두 부등식을
 * m 의 범위(n 의 배수)로 풀고, 상한이 있는 자연수 m, n 의 순서쌍을 n 의 값마다 세어 더한다(연립부등식의 정수해).
 * `drop` 은 세지 않고 m 의 범위에서 멈춘 것이다.
 * 갈래: 비의 범위가 양쪽으로 막힌다(cn<m<dn) / 한쪽으로만 막힌다.
 *
 * m, n 의 상한을 같게 두면 m, n 을 맞바꾸어도 세는 순서쌍이 그대로 옮겨 가서, 비를 거꾸로 놓은 답이 정답과 같아진다.
 * 그래서 두 상한은 다르다.
 * 같은 수: 축 대칭으로 구하는 사분면을 제1사분면에 맞추고, x↔y · 배수를 지운 꼴에 두 상한을 붙인다(두 끝점을 맞바꾸면
 * 두 상한도 맞바뀐다).
 */
import { E, int, n, need, plus, res, scale, times } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import { P, ft, gcd, pick, scatter, seg, wr } from "./kit";

const KEY = "quadrant-pairs";
/** 끝점 A, B · 구하는 사분면(1 ~ 4) · m 의 상한 · n 의 상한 */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  q: number,
  M: number,
  N: number,
];
const R = [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8];
const BOX: readonly (readonly [number, number])[] = [
  [4, 5],
  [5, 4],
  [4, 6],
  [6, 4],
  [5, 6],
  [6, 5],
];
const SIGN: Record<number, readonly [number, number]> = {
  1: [1, 1],
  2: [-1, 1],
  3: [-1, -1],
  4: [1, -1],
};

/** 한 좌표의 조건 s·(b·m + a·n) > 0 → m > c·n(low) 또는 m < c·n, c = −a/b */
type Cond = { s: number; a: number; b: number; c: number; low: boolean };
const condOf = (s: number, a: number, b: number): Cond => ({
  s,
  a,
  b,
  c: -a / b,
  low: s * b > 0,
});
const holds = (x: Cond, m: number, k: number, edge = false) =>
  edge
    ? x.low
      ? m >= x.c * k - 1e-9
      : m <= x.c * k + 1e-9
    : x.low
      ? m > x.c * k + 1e-9
      : m < x.c * k - 1e-9;
/** n = 1 … N 마다 조건을 다 만족하는 m(1 … M)의 개수 */
function rows(conds: readonly Cond[], M: number, N: number, edge = false) {
  const out: number[] = [];
  for (let k = 1; k <= N; k++) {
    let c = 0;
    for (let m = 1; m <= M; m++)
      if (conds.every((x) => holds(x, m, k, edge))) c++;
    out.push(c);
  }
  return out;
}
const sum = (v: readonly number[]) => v.reduce((x, y) => x + y, 0);

function parts(...a: Args) {
  const [ax, ay, bx, by, q, M, N] = a;
  const [sx, sy] = SIGN[q];
  const cx = condOf(sx, ax, bx);
  const cy = condOf(sy, ay, by);
  const conds = [cx, cy];
  const per = rows(conds, M, N);
  const count = sum(per);
  // 상자 안에서 순서쌍을 하나라도 빼는 조건
  const cuts = conds.filter(
    (x) =>
      sum(
        rows(
          conds.filter((y) => y !== x),
          M,
          N,
        ),
      ) !== count,
  );
  // 오답 2 를 거는 조건: 위 끝을 주는 것이 있으면 그것, 아니면 큰 아래 끝
  const at = cuts.find((x) => !x.low) ?? [...cuts].sort((u, v) => v.c - u.c)[0];
  return { cx, cy, conds, per, count, cuts, at };
}
const branchOf = (p: ReturnType<typeof parts>) =>
  p.cuts.length === 2 && p.cuts[0].low !== p.cuts[1].low
    ? "비의 범위가 양쪽으로 막힌다"
    : "비의 범위가 한쪽으로만 막힌다";
/** 오답 2: 위 끝이면 m 의 계수로 나누며 부등호를 안 뒤집음, 아래 끝이면 n 의 항을 넘기며 부호를 안 바꿈 */
const slipOf = (x: Cond): Cond =>
  x.low ? { ...x, c: -x.c } : { ...x, low: true };
/**
 * 재검토 HC20103i-1: 기준 2 의 흔한 오류는 풀이에 실제로 있는 계산이어야 한다. m 의 계수가 양수면 m 에 대해 풀 때 음수로
 * 나누는 일이 없으므로, 그때는 n 의 항을 이항하며 부호를 바꾸지 않은 실수로 쓴다. m 의 계수가 음수인 위 끝만 «음수로 나눌 때
 * 부등호를 안 뒤집음»이다. 고르는 쪽은 옛 `slipOf` 로도 거르고(고른 조건이 그대로다), 이것으로도 정답과 다른지 본다.
 */
const divides = (x: Cond) => !x.low && x.b < 0;
const realSlip = (x: Cond): Cond =>
  divides(x) ? { ...x, low: true } : { ...x, c: -x.c };
/** n 의 항(a·n)의 글 */
const termN = (a: number) => `${a === 1 ? "" : a === -1 ? "-" : a}n`;

function bad(...a: Args): string | false {
  const [ax, ay, bx, by, q, M, N] = a;
  if (ax === bx || ay === by) return "선분이 축에 나란하다";
  if (ax === -bx && ay === -by) return "두 끝점이 원점에 대해 맞선다";
  if (Math.abs(bx - ax) > 12 || Math.abs(by - ay) > 12) return "두 끝점이 멀다";
  const p = parts(...a);
  const [sx, sy] = SIGN[q];
  if (sx * ax > 0 && sy * ay > 0 && sx * bx > 0 && sy * by > 0)
    return "선분 전체가 그 사분면에 있다";
  if (p.count < 4 || p.count > M * N - 4) return "세는 개수가 너무 적거나 많다";
  if (!p.cuts.length) return "어느 조건도 순서쌍을 빼지 않는다";
  if (p.cx.c === p.cy.c) return "선분이 원점을 지난다";
  // 두 상한이 다 개수를 정한다(하나를 1 늘리거나 줄여도 개수가 그대로면 남는 조건이다 — 변조 시험)
  for (const [i, j] of [
    [M + 1, N],
    [M - 1, N],
    [M, N + 1],
    [M, N - 1],
  ])
    if (sum(rows(p.conds, i, j)) === p.count)
      return "상한 하나가 개수를 바꾸지 않는다";
  // 오답 3: 축 위의 점(경계)이 되는 순서쌍이 상자 안에 있어야 그 실수가 답을 바꾼다
  if (sum(rows(p.conds, M, N, true)) === p.count)
    return "경계에 놓이는 순서쌍이 없다";
  // 오답 1: 비를 거꾸로(두 끝점을 맞바꿈)
  if (parts(bx, by, ax, ay, q, M, N).count === p.count)
    return "비를 거꾸로 놓은 개수가 같다";
  // 오답 2
  if (
    sum(
      rows(
        p.conds.map((x) => (x === p.at ? slipOf(x) : x)),
        M,
        N,
      ),
    ) === p.count
  )
    return "부등식을 잘못 푼 개수가 같다";
  if (
    sum(
      rows(
        p.conds.map((x) => (x === p.at ? realSlip(x) : x)),
        M,
        N,
      ),
    ) === p.count
  )
    return "부등식을 잘못 푼 개수가 같다";
  return false;
}

/** 표준 꼴: 사분면을 제1사분면으로, x↔y · 배수를 지우고 두 상한을 붙인다 */
function keyOf(...a: Args) {
  const [ax, ay, bx, by, q, M, N] = a;
  const [sx, sy] = SIGN[q];
  const [A, B]: [Pt, Pt] = [
    [sx * ax, sy * ay],
    [sx * bx, sy * by],
  ];
  const g = gcd(gcd(A[0], A[1]), gcd(B[0], B[1]));
  const form = (u: Pt, v: Pt, i: number, j: number) =>
    `${u.map((x) => x / g)}|${v.map((x) => x / g)}|${i},${j}`;
  const sw = (u: Pt): Pt => [u[1], u[0]];
  return `qp:${[form(A, B, M, N), form(B, A, N, M), form(sw(A), sw(B), M, N), form(sw(B), sw(A), N, M)].sort()[0]}`;
}

/** b·m + a·n 의 글 */
const lin2 = (b: number, a: number) =>
  `${b === 1 ? "" : b === -1 ? "-" : b}m${a > 0 ? "+" : "-"}${Math.abs(a) === 1 ? "" : Math.abs(a)}n`;
const rel = (x: Cond) => (x.s > 0 ? ">" : "<");
const cn = (c: number) => (c === 1 ? "n" : c === -1 ? "-n" : `${ft(c)}n`);
const bound = (x: Cond) => `m${x.low ? ">" : "<"}${cn(x.c)}`;
const rangeOf = (p: ReturnType<typeof parts>) => {
  const lows = p.cuts.filter((x) => x.low);
  const highs = p.cuts.filter((x) => !x.low);
  const lo = lows.length ? lows.sort((u, v) => v.c - u.c)[0] : undefined;
  const hi = highs.length ? highs.sort((u, v) => u.c - v.c)[0] : undefined;
  return lo && hi ? `${cn(lo.c)}<m<${cn(hi.c)}` : bound((lo ?? hi)!);
};

export const quadrantPairs = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "내분점이 제몇사분면에 있도록 하는 자연수 m, n 의 순서쌍의 개수",
  ability: "reasoning",
  plan: "분모 m+n 이 양수이므로 내분점의 두 분자의 부호로 두 일차부등식을 세워 m 의 범위를 n 으로 나타내고, n 의 값마다 상한 안의 m 을 세어 더한다.",
  why: "사분면의 조건을 두 분자의 부호로 바꾸어 연립일차부등식으로 풀고, 상한이 있는 두 자연수의 순서쌍을 한 문자의 값마다 나누어 세는 판단이다. 경계(축 위의 점)는 세지 않는다.",
  concepts: [2],
  pre: ["h1-02-23-c3", "h1-02-23-c4"],
  bundle: "내분점이 사분면에 있을 조건",
  prompt: [1, 2, 3, 4].map(
    (q) =>
      `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 선분 $${seg("AB")}$를 $m:n$으로 내분하는 점 $${P("P")}$가 제$${q}$사분면 위에 있도록 하는 $@$ 이하의 자연수 $m$과 $@$ 이하의 자연수 $n$의 순서쌍 $(m, n)$의 개수를 구하고, 그 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 절댓값이 2 이상 8 이하인 정수, 구하는 사분면은 넷 가운데 하나, m · n 의 상한은 4 · 5 · 6 가운데 서로 다른 둘",
    when: "선분 전체가 그 사분면에 있지는 않고, 어느 한 조건은 순서쌍을 뺀다. 세는 개수는 4 이상, 상자(M × N)보다 4 이상 적다. 두 상한은 하나를 1 늘리거나 줄이면 개수가 바뀐다(남는 조건이 없다). 점 P 가 축 위에 오는 순서쌍이 상자 안에 있다(경계를 세는 실수가 답을 바꾼다). 비를 거꾸로 놓거나 부등식을 잘못 푼 개수가 정답과 다르다. 두 끝점이 원점에 대해 맞서지 않고 선분이 원점을 지나지 않는다.",
    branch: "비의 범위가 양쪽으로 막힌다 / 한쪽으로만 막힌다",
    load: "두 끝점의 좌표의 차는 12 이하, 상한은 6 이하",
    each: () => {
      const out: Args[] = [];
      for (const ax of R)
        for (const ay of R)
          for (const bx of R)
            for (const by of R)
              for (const q of [1, 2, 3, 4])
                for (const [M, N] of BOX) {
                  const a: Args = [ax, ay, bx, by, q, M, N];
                  if (!bad(...a)) out.push(a);
                }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    twin: (...a) => [
      keyOf(...a),
      `qp-n:${parts(...a).count}`,
      ...scatter([
        [a[0], a[1]],
        [a[2], a[3]],
      ]),
    ],
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 세지 않으면 m 의 범위에서 멈춘다.
    drop: (...a) => `$${rangeOf(parts(...a))}$`,
    audit(...a) {
      const [ax, ay, bx, by, q, M, N] = a;
      const p = parts(...a);
      const [sx, sy] = SIGN[q];
      // 다른 길: 순서쌍마다 점 P 를 실제로 구해 사분면에 드는지 본다
      let direct = 0;
      for (let m = 1; m <= M; m++)
        for (let k = 1; k <= N; k++) {
          const [x, y] = [
            (m * bx + k * ax) / (m + k),
            (m * by + k * ay) / (m + k),
          ];
          if (sx * x > 0 && sy * y > 0) direct++;
        }
      if (direct !== p.count) return "순서쌍을 직접 센 개수가 다르다";
      // 허용 풀이: m 의 값마다 n 을 센다
      let byM = 0;
      for (let m = 1; m <= M; m++)
        for (let k = 1; k <= N; k++)
          if (p.conds.every((x) => holds(x, m, k))) byM++;
      if (byM !== p.count) return "m 의 값마다 센 개수가 다르다";
      if (parts(bx, by, ax, ay, q, M, N).count === p.count)
        return "비를 거꾸로 놓은 개수가 같다";
      if (
        sum(
          rows(
            p.conds.map((x) => (x === p.at ? slipOf(x) : x)),
            M,
            N,
          ),
        ) === p.count
      )
        return "부등식을 잘못 푼 개수가 같다";
      if (sum(rows(p.conds, M, N, true)) === p.count)
        return "경계를 센 개수가 같다";
      return false;
    },
  },
  make(...a) {
    const [ax, ay, bx, by, q, M, N] = a;
    const p = parts(...a);
    const { cx, cy, at } = p;
    const frac = (b: number, c: number) =>
      `\\dfrac{m\\times ${wr(b)}+n\\times ${wr(c)}}{m+n}`;
    const ineq = (x: Cond) => `$${lin2(x.b, x.a)}${rel(x)}0$`;
    // 경계에 놓이는 순서쌍 하나(오답 3 의 글)
    let edge: [number, number] = [0, 0];
    for (let k = 1; k <= N && !edge[0]; k++)
      for (let m = 1; m <= M; m++)
        if (
          p.conds.every((x) => holds(x, m, k, true)) &&
          !p.conds.every((x) => holds(x, m, k))
        ) {
          edge = [m, k];
          break;
        }
    const onAxis = p.conds.find(
      (x) => Math.abs(edge[0] - x.c * edge[1]) < 1e-9,
    )!;
    const slip = divides(at)
      ? `${ineq(at)}을 풀며 양변을 $${at.b}$로 나눌 때 부등호의 방향을 바꾸지 않았다.`
      : `${ineq(at)}에서 $${termN(at.a)}$을 이항하며 부호를 바꾸지 않았다.`;
    // 별책 한 쪽(약 228.6mm): 점 P 의 좌표(분수)와 분모가 양수라는 까닭은 배점 없는 줄에 두고, 채점 줄에는 세운 식 ·
    // 푼 범위 · 센 개수만 둔다.
    const steps: (string | Marked)[] = [
      `점 $${P("P")}$의 $x$좌표는 $${frac(bx, ax)}$, $y$좌표는 $${frac(by, ay)}$이다.`,
      [
        `$m+n>0$이므로 두 분자의 부호가 두 좌표의 부호와 같고, 점 $${P("P")}$가 제$${q}$사분면 위에 있으므로 ${ineq(cx)}, ${ineq(cy)}이다.`,
        "분모가 양수임을 보고 부호의 조건을 세웠으나 두 부등식 가운데 하나만 세웠다.",
        `두 좌표의 부등식의 양변에 $m+n$을 곱해 세워도 된다. 점 $${P("P")}$가 축 위에 올 때의 $m:n$을 구하고 그 비의 앞뒤에서 좌표의 부호를 따지거나, 순서쌍마다 점 $${P("P")}$의 좌표의 부호를 보아도 된다.`,
        `$m:n$을 거꾸로 놓아 $x$좌표의 분자를 $${lin2(ax, bx)}$로 썼다.`,
      ],
      [
        `${ineq(cx)}에서 $${bound(cx)}$이고, ${ineq(cy)}에서 $${bound(cy)}$이다.`,
        "두 부등식을 세웠으나 하나만 $m$에 대해 풀었다.",
        "$n$에 대해 풀어 $n$의 범위로 나타내어도 된다. 축 위에 올 때의 비와 $\\dfrac{m}{n}$을 견주거나, 두 부등식에 순서쌍을 하나씩 넣어 맞는지 확인해도 된다.",
        slip,
        undefined,
        { points: 3 },
      ],
      [
        `$n=${Array.from({ length: N }, (_, i) => i + 1).join(", ")}$일 때 $${M}$ 이하의 자연수 $m$의 개수는 차례로 $${p.per.join(", ")}$이므로 모두 $${p.count}$개이다.`,
        "$n$의 값마다 $m$의 범위를 구했으나 개수를 끝까지 세지 못했다.",
        "$m$의 값마다 $n$을 세거나, 순서쌍을 좌표평면의 격자점으로 나타내거나 하나씩 넣어 보아 세어도 된다.",
        `$${lin2(onAxis.b, onAxis.a)}=0$인 $(${edge[0]}, ${edge[1]})$처럼 점 $${P("P")}$가 축 위에 오는 순서쌍도 셌다.`,
        undefined,
        { points: 3 },
      ],
      `따라서 구하는 순서쌍 $(m, n)$의 개수는 $${p.count}$이다.`,
    ];
    return {
      branch: branchOf(p),
      form: q - 1,
      slots: [ax, ay, bx, by, M, N],
      answer: `$${p.count}$`,
      steps,
    };
  },
  check(slots, form) {
    const [AX, AY, BX, BY, M, N] = slots.map(int);
    const [sx, sy] = SIGN[form + 1];
    need(BX !== 0 && BY !== 0, "분자의 m 의 계수가 0 입니다.");
    // 다른 길: 순서쌍마다 두 분자 m·B + n·A 의 부호를 직접 본다(분모 m+n 은 양수).
    let count = 0;
    for (let m = 1; m <= M; m++)
      for (let k = 1; k <= N; k++)
        if (sx * (m * BX + k * AX) > 0 && sy * (m * BY + k * AY) > 0) count++;
    const [mm, nn] = [E("m"), E("n")];
    const num = (b: number, a: number) => plus(scale(mm, b), scale(nn, a));
    // m > c·n 의 c = −a/b (부호는 분모로 맞춘다)
    const ratio = (a: number, b: number) =>
      times(b < 0 ? n(a, -b) : n(-a, b), nn);
    return res(
      count,
      [num(BX, AX), num(BY, AY)],
      [ratio(AX, BX), ratio(AY, BY)],
      [n(count)],
    );
  },
});
