/**
 * 3-15 선분 위를 움직이는 점에서 원점까지 거리의 제곱의 최솟값 (심화하 · 단답형 · 그림 ✕). 설계 §7.3(원 #21 · #39) · ★ HC10212.
 *
 * 묶음 T «내분점과 거리의 최소»의 첫 유형. 선분 AB 위의 점 P 를 t:(1-t) 로 내분하는 점(t=0 이면 A, t=1 이면 B)으로 놓으면
 * OP² 은 t 의 이차식이고, 0≤t≤1 에서의 최솟값은 꼭짓점이 그 범위 안인지 밖인지로 갈린다.
 * 갈래: 꼭짓점이 범위 안(꼭짓점의 값) / 꼭짓점이 범위 밖(끝값 — 가까운 끝점).
 * 그림은 두지 않는다: 두 점의 좌표가 발문에 다 있고, 원점에서 내린 수선의 발이 선분 위에 있는지(곧 갈래)를 그림이 알려 준다.
 *
 * 같은 수: 원점을 지키는 정사각형의 대칭 여덟 · 두 끝점의 맞바꿈 · 배수를 지운 꼴. 답도 한 번만 쓴다.
 */
import { int, n, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, denOf, ft, gcd, pick, scatter, seg, wr } from "./kit";

const KEY = "origin-min";
type Args = [ax: number, ay: number, bx: number, by: number];
const R = [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8];

function parts(...a: Args) {
  const [ax, ay, bx, by] = a;
  const [dx, dy] = [bx - ax, by - ay];
  const dd = dx * dx + dy * dy;
  const ad = ax * dx + ay * dy;
  const aa = ax * ax + ay * ay;
  const bb = bx * bx + by * by;
  const cross = ax * dy - ay * dx;
  const t0 = -ad / dd;
  const vertex = (cross * cross) / dd;
  const inside = t0 > 0 && t0 < 1;
  const answer = inside ? vertex : t0 <= 0 ? aa : bb;
  return { dx, dy, dd, ad, aa, bb, cross, t0, vertex, inside, answer };
}

function bad(...a: Args): string | false {
  const [ax, ay, bx, by] = a;
  const p = parts(...a);
  if (Math.abs(p.dx) > 10 || Math.abs(p.dy) > 10) return "두 끝점이 멀다";
  if (p.dx === 0 || p.dy === 0) return "선분이 축에 나란하다";
  if (p.cross === 0) return "직선 AB 가 원점을 지난다";
  if (ax === -bx && ay === -by) return "두 끝점이 원점에 대해 맞선다";
  if (p.t0 === 0 || p.t0 === 1) return "꼭짓점이 끝점이다";
  // 범위 밖이면 늘 A 쪽(t0<0)으로 둔다 — 먼 끝점이 늘 B 여야 `idle` 의 자리가 하나로 정해진다
  if (p.t0 > 1) return "꼭짓점이 B 쪽 범위 밖이다(끝점을 맞바꾼 꼴로 고른다)";
  if (denOf(p.t0) > 12) return "꼭짓점의 분모가 크다";
  if (denOf(p.vertex) > 10) return "최솟값의 분모가 크다";
  if (p.inside && p.t0 === 0.5) return "꼭짓점이 중점이다(OA = OB)";
  return false;
}

/** 원점을 지키는 대칭 여덟 · 끝점의 맞바꿈 · 배수를 지운 꼴 */
function keyOf(...a: Args) {
  const [ax, ay, bx, by] = a;
  const g = gcd(gcd(ax, ay), gcd(bx, by));
  const maps: ((p: Pt) => Pt)[] = [
    ([x, y]) => [x, y],
    ([x, y]) => [-x, y],
    ([x, y]) => [x, -y],
    ([x, y]) => [-x, -y],
    ([x, y]) => [y, x],
    ([x, y]) => [-y, x],
    ([x, y]) => [y, -x],
    ([x, y]) => [-y, -x],
  ];
  const A: Pt = [ax / g, ay / g];
  const B: Pt = [bx / g, by / g];
  const forms = maps.flatMap((f) => [`${f(A)}|${f(B)}`, `${f(B)}|${f(A)}`]);
  return `om:${forms.sort()[0]}`;
}

/** kt + c 의 글 */
const lin = (k: number, c: number) =>
  `${k === 1 ? "" : k === -1 ? "-" : k}t${c > 0 ? `+${c}` : `${c}`}`;
/** 계수가 정수인 이차식 at²+bt+c 의 글 */
const quad = (a2: number, b1: number, c0: number) =>
  `${a2}t^2${b1 === 0 ? "" : `${b1 > 0 ? "+" : "-"}${Math.abs(b1) === 1 ? "" : Math.abs(b1)}t`}${c0 > 0 ? `+${c0}` : c0 < 0 ? `${c0}` : ""}`;

export const originMin = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "선분 위의 점에서 원점까지 거리의 제곱의 최솟값",
  ability: "reasoning",
  plan: "점 P 를 선분 AB 를 t:(1-t) 로 내분하는 점으로 놓아 OP² 을 t 의 이차식으로 쓰고, 0≤t≤1 에서 꼭짓점의 위치에 따라 최솟값을 정한다.",
  why: "움직이는 점을 내분의 비 t 로 나타내어 거리의 제곱을 t 의 이차식으로 바꾸고, t 의 범위가 정해진 이차함수의 최솟값을 꼭짓점이 범위 안인지 밖인지로 가르는 판단이다.",
  concepts: [2],
  pre: ["h1-02-12-c1"],
  bundle: "내분점과 거리의 최소",
  idle: {
    slots: [2, 3],
    why: "꼭짓점이 범위 밖이면 최솟값은 가까운 끝점 A 에서의 값이다. 먼 끝점 B 는 OP² 이 커지는 방향만 정하므로, 그 좌표를 조금 바꾸어도 답이 그대로다.",
  },
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 원점 $${P("O")}$가 있다. 점 $${P("P")}$가 선분 $${seg("AB")}$ 위를 움직일 때, $${seg("OP")}^2$의 최솟값을 구하시오.`,
  args: [],
  more: {
    domain: "두 끝점의 좌표는 절댓값이 2 이상 8 이하인 정수",
    when: "직선 AB 가 원점을 지나지 않고, 선분이 축에 나란하지 않다. 꼭짓점의 t 가 0 이나 1 이 아니고(원점에서 내린 수선의 발이 끝점), 중점도 아니다. 꼭짓점이 범위 밖이면 늘 A 쪽(t<0)이다. 꼭짓점의 t 와 꼭짓점의 값은 분모가 작은 분수다.",
    branch: "꼭짓점이 범위 안 / 꼭짓점이 범위 밖",
    load: "두 끝점의 좌표의 차는 10 이하, 꼭짓점의 t 는 분모 12 이하, 꼭짓점의 값은 분모 10 이하",
    each: () => {
      const out: Args[] = [];
      for (const ax of R)
        for (const ay of R)
          for (const bx of R)
            for (const by of R) {
              const a: Args = [ax, ay, bx, by];
              if (!bad(...a)) out.push(a);
            }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    twin: (...a) => [
      keyOf(...a),
      `om-ans:${parts(...a).answer}`,
      ...scatter([
        [a[0], a[1]],
        [a[2], a[3]],
      ]),
    ],
    same: (...a) => [keyOf(...a)],
    count: 8,
  },
  make(...a) {
    const [ax, ay, bx, by] = a;
    const p = parts(...a);
    const { dx, dy, dd, ad, aa, t0 } = p;
    const shift = t0 > 0 ? `t-${ft(t0)}` : `t+${ft(-t0)}`;
    const end =
      t0 < 0
        ? `꼭짓점의 $t$의 값 $${ft(t0)}$가 $0$보다 작으므로 $0\\le t\\le 1$에서 $${seg("OP")}^2$은 $t$가 커질수록 커지고, $t=0$일 때 최솟값 $${aa}$를 갖는다.`
        : `꼭짓점의 $t$의 값 $${ft(t0)}$가 $1$보다 크므로 $0\\le t\\le 1$에서 $${seg("OP")}^2$은 $t$가 커질수록 작아지고, $t=1$일 때 최솟값 $${p.bb}$를 갖는다.`;
    return {
      branch: p.inside ? "꼭짓점이 범위 안" : "꼭짓점이 범위 밖",
      slots: [ax, ay, bx, by],
      answer: `$${ft(p.answer)}$`,
      steps: [
        `점 $${P("P")}$를 선분 $${seg("AB")}$를 $t:(1-t)$로 내분하는 점으로 놓는다($t=0$이면 점 $${P("A")}$, $t=1$이면 점 $${P("B")}$). 곧 $0\\le t\\le 1$이다.`,
        `점 $${P("P")}$의 좌표는 $((1-t)\\times ${wr(ax)}+t\\times ${wr(bx)}, (1-t)\\times ${wr(ay)}+t\\times ${wr(by)})$, 곧 $(${lin(dx, ax)}, ${lin(dy, ay)})$이다.`,
        `$${seg("OP")}^2=(${lin(dx, ax)})^2+(${lin(dy, ay)})^2=${quad(dd, 2 * ad, aa)}=${dd}\\left(${shift}\\right)^2+${ft(p.vertex)}$이다.`,
        p.inside
          ? `꼭짓점의 $t$의 값 $${ft(t0)}$가 $0\\le t\\le 1$ 안에 있으므로 $t=${ft(t0)}$일 때 최솟값 $${ft(p.vertex)}$를 갖는다.`
          : end,
        `따라서 $${seg("OP")}^2$의 최솟값은 $${ft(p.answer)}$이다.`,
      ],
    };
  },
  check(slots) {
    const [AX, AY, BX, BY] = slots.map(int);
    // 다른 길: 원점에서 직선 AB 에 내린 수선의 발이 선분 위에 있으면 그 거리의 제곱(평행사변형의 넓이² / 밑변²),
    // 아니면 두 끝점 가운데 가까운 쪽. 정수로만 셈한다.
    const [DX, DY] = [BX - AX, BY - AY];
    const dd = DX * DX + DY * DY;
    const along = -(AX * DX + AY * DY); // 수선의 발의 t × dd
    const area = AX * DY - AY * DX;
    if (along > 0 && along < dd) return res(n(area * area, dd));
    return res(n(Math.min(AX * AX + AY * AY, BX * BX + BY * BY)));
  },
});
