/**
 * HC10213 확장 판의 새 서술형 구조(2026-12-24 조정자 지시 — 서술형 칸을 공개 유형과 판단이 다른 새 유형으로 채운다).
 *
 * - fix-the-vertex-solution(응용): 음이 아닌 두 실수의 이차식의 최솟값을 꼭짓점에서 구한 풀이의 잘못을 찾아 고친다.
 *   잘못은 둘 가운데 하나다 — 범위(0≤x≤s)를 빠뜨렸거나, 볼록한 방향을 잘못 보았다. 공개한 nonnegative-linear-condition은
 *   값을 구하기만 하고, 이 구조는 잘못의 자리와 까닭을 밝힌 뒤 고친다. 같은 식과 범위는 그 유형의 열쇠(`nn:`)를 함께 쓴다.
 * - wall-or-no-wall(심화하): 길이가 정해진 벽을 쓰는 밭과 벽을 쓰지 않는 밭의 넓이의 최댓값을 견준다. 벽의 길이가 범위의
 *   끝을 정하고(꼭짓점이 범위 밖), 두 상황을 따로 풀어 견준다.
 * - wall-length-from-maximum(심화상): 같은 밭에서 넓이의 최댓값이 주어질 때 벽의 길이나 울타리의 길이를 거꾸로 구한다.
 *   벽이 긴 경우와 짧은 경우로 나누고, 각 경우에서 구한 값이 그 경우의 조건에 맞는지 가린다.
 *   두 유형은 «같은 수» 열쇠 `wl:`(벽과 울타리의 길이의 비)을 함께 쓴다 — 조건과 답을 맞바꾼 문항을 두 번 고르지 않는다.
 *
 * 채점 기준의 약속(시험 `highExpansionHC10213.test.ts`가 지킨다): 발문이 요구한 것마다 기준을 둔다. 다른 풀이의 길은
 * 「이름」으로 적고, 그 길이 이어지는 모든 기준(그 기준이 기대는 앞 줄)의 허용 풀이에 같은 이름이 있다. 부분 점수는
 * «…은 했으나, …하지 않았다»처럼 덜 한 상태로 적는다. 흔한 오류는 그대로 풀면 정답이 나오지 않는 것만 쓴다.
 *
 * 비워 둔 칸과 까닭: 기본 서술형(한 번의 판단인 넓이 · 판매 금액의 꼭짓점은 공개한 wire-into-square-and-rectangle ·
 * fence-with-partitions와 같은 판단이다) · 심화중 서술형(정수 조건으로 꼭짓점을 쓸 수 없는 까닭은 공개한
 * whole-steps-two-prices가 이미 쓰고, 두 점이 움직이는 도형은 triangle-in-square · two-moving-points-triangle과 같다).
 */
import { E, coef, eq, int, minus, n, need, put, res, times } from "../../check";
import { sgn } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { grid, span } from "../grid";
import { frac } from "../same";
import { axis, size } from "./check";
import { at, squared, top, type Tri } from "./kit";
import { geo, pick, within } from "./xsame";

const MINIMUM = "m3-04-03-c5";
const RANGE = "h1-02-12-c1";
const X = E("x");
const nz = (lo: number, hi: number) => span(lo, hi).filter((v) => v !== 0);

/* ── 응용: 꼭짓점에서 최솟값을 구한 풀이 고치기 ─────────────────────────── */

/** ax²+by²에 y=s-x를 넣은 식 */
const subbed = (s: number, a: number, b: number): Tri => [
  a + b,
  -2 * b * s,
  b * s * s,
];
const fixed = (s: number, a: number, b: number) => {
  const g = subbed(s, a, b);
  const [h, k] = top(g);
  const [g0, gs] = [at(g, 0), at(g, s)];
  const up = g[0] > 0;
  // 아래로 볼록이면 축에 가까운 끝, 위로 볼록이면 축에서 먼 끝에서 최솟값
  const near = Math.abs(h) < Math.abs(h - s) ? 0 : s;
  const e = up ? near : s - near;
  const v = at(g, e);
  return { g, h, k, g0, gs, up, e, other: s - e, v };
};
const fixVertex = spec({
  key: "fix-the-vertex-solution",
  format: "서술형",
  difficulty: "응용",
  title: "음이 아닌 두 실수의 이차식의 최솟값을 꼭짓점에서 구한 풀이 고치기",
  ability: "reasoning",
  plan: "풀이의 식은 맞는지 확인한 뒤, x의 범위와 그래프가 볼록한 방향을 살펴 꼭짓점의 값을 최솟값으로 쓸 수 없는 까닭을 밝히고, 범위의 끝에서 최솟값을 다시 구한다.",
  why: "풀이에서 빠진 판단(범위 또는 볼록한 방향)을 찾는 판단과, 범위의 어느 끝에서 최솟값을 가지는지 정하는 판단이 함께 필요하다.",
  concepts: [2],
  pre: [MINIMUM, RANGE],
  prompt: `음이 아닌 두 실수 $x$, $y$가 $x+y=@$를 만족할 때, $@$의 최솟값을 다음과 같이 구한 풀이가 있다. 〈풀이〉 $y=@-x$를 주어진 식에 넣어 정리하면 $@$이므로, $x=@$일 때 최솟값 $@$를 가진다. 이 풀이에서 잘못된 부분을 찾아 그 까닭을 쓰고, 바르게 고쳐 최솟값을 구하시오.`,
  args: [],
  more: {
    // x=0에서 최솟값이면 답이 풀이에 적힌 식의 상수항과 같아(발문에 이미 있는 수) 고르지 않는다. x ↔ y를 바꾼 조건이
    // 같은 열쇠이므로 남는 쪽(x=s에서 최솟값)만으로 충분하다.
    domain: "x+y=s(s는 2~12), 식 ax²+by²(a, b는 ±1~±4)",
    when: "y를 없앤 식의 축이 정수이다. 아래로 볼록이면 축이 범위 0≤x≤s 밖에 있고, 위로 볼록이면 축이 범위 안에 있되 가운데가 아니다(두 끝의 값이 다르다).",
    branch: "범위를 빠뜨린 풀이 / 볼록한 방향을 잘못 본 풀이",
    load: "값의 절댓값 60 이하",
    each: () =>
      pick(grid(span(2, 12), nz(-4, 4), nz(-4, 4)), "fix-the-vertex-solution"),
    test: (s, a, b) => {
      if (a + b === 0) return "이차항이 없음";
      const { g, h, k, g0, gs, up, v } = fixed(s, a, b);
      const inside = 0 < h && h < s;
      return (
        (!Number.isInteger(h) && "축이 정수가 아님") ||
        (h === 0 || h === s ? "축이 끝" : false) ||
        (up && inside && "꼭짓점의 값이 최솟값으로 맞음") ||
        (!up && !inside && "위로 볼록이고 축이 범위 밖") ||
        (2 * h === s && "두 끝의 값이 같음") ||
        (!within(60, g0, gs, k, g[1], g[2]) && "값이 큼") ||
        (v === k && "고친 값이 풀이의 값과 같음")
      );
    },
    // 같은 식과 범위는 공개한 nonnegative-linear-condition의 열쇠(`nn:`)와 같게 쓴다(x ↔ y 대칭은 geo가 지운다).
    twin: (s, a, b) =>
      `nn:${Math.sign(a + b)}|${geo(top(subbed(s, a, b))[0], 0, s)}`,
    same: (s, a, b) => [
      `nn:${Math.sign(a + b)}|${geo(top(subbed(s, a, b))[0], 0, s)}`,
    ],
    count: 4,
  },
  make(s: number, a: number, b: number) {
    const { g, h, k, g0, gs, up, e, other, v } = fixed(s, a, b);
    const expr = `${a === 1 ? "" : a === -1 ? "-" : a}x^2${b === 1 ? "+" : b === -1 ? "-" : sgn(b)}y^2`;
    const left = h < 0;
    const far = s - e;
    const tag = "「y로 나타내는 풀이」";
    const yRoute = `${tag} $x=${s}-y$를 넣어 $y$의 이차함수로 보고 $0\\le y\\le ${s}$에서 최솟값을 가지는 $y$를 찾아도 된다.`;
    // HC10213 마지막 고침 1: 끝은 기준 2에서 정해지므로 기준 3은 그 끝의 값만 구하면 만점이다. 두 끝의 값을
    // 견주는 것은 다른 풀이로 둔다.
    const ends = `두 끝의 값 $g(0)=${g0}$, $g(${s})=${gs}$`;
    const third: [string, string, string, string] = [
      `최솟값을 가지는 끝 $x=${e}$에서 $g(${e})=${v}$이므로 구하는 최솟값은 $${v}$이다.`,
      `$x=${e}$를 넣은 식은 세웠으나, 그 값을 바르게 구하지 않았다.`,
      `${ends}를 모두 구해 작은 값을 최솟값으로 해도 된다. ${tag}로 구한 $y=${other}$에서의 값으로 최솟값을 구해도 된다.`,
      "두 끝의 함숫값 가운데 큰 값을 최솟값으로 답했다.",
    ];
    // 기준 2에서 끝을 정하는 근거는 어느 것이든 점수를 준다.
    const why2 = up
      ? `이 범위에서 $x$의 값이 커지면 $g(x)$의 값이 ${left ? "커짐" : "작아짐"}, 축에 더 가까운 끝임, ${ends}를 견준 것 가운데 어느 것으로 끝을 정해도 된다. ${yRoute}`
      : `${ends}를 견주어 끝을 정해도 된다. ${yRoute}`;
    const steps = up
      ? [
          [
            `풀이는 $x$의 범위를 생각하지 않았다. $x\\ge 0$이고 $y=${s}-x\\ge 0$이므로 $0\\le x\\le ${s}$인데, 풀이가 최솟값을 가진다고 한 $x=${h}$는 이 범위에 속하지 않는다.`,
            "풀이가 범위를 생각하지 않았음은 밝혔으나, $x$의 범위를 구하지 않았다.",
            `$x=${h}$일 때 ${left ? "$x$가" : `$y=${s - h}$가`} 음수가 되어 조건에 맞지 않음을 들어도 된다.`,
            left
              ? `$y\\ge 0$만 보고 $x\\le ${s}$로 두어 $x=${h}$도 범위에 든다고 보았다.`
              : `$x\\ge 0$만 보고 $x=${h}$도 범위에 든다고 보았다.`,
          ] as const,
          [
            `그래프는 아래로 볼록하고 축 $x=${h}$가 범위보다 ${left ? "왼쪽" : "오른쪽"}에 있으므로, 이 범위에서 $x$의 값이 커지면 $g(x)$의 값은 ${left ? "커진다" : "작아진다"}. 따라서 축에 더 가까운 끝 $x=${e}$에서 최솟값을 가진다.`,
            "범위의 끝에서 최솟값을 가짐은 밝혔으나, 두 끝 가운데 어느 쪽인지 밝히지 않았다.",
            why2,
            `축에서 더 먼 끝 $x=${far}$에서 최솟값을 가진다고 보았다.`,
          ] as const,
        ]
      : [
          [
            `풀이는 그래프가 볼록한 방향을 잘못 보았다. $g(x)$의 $x^2$의 계수가 $${g[0]}$로 음수이므로 그래프는 위로 볼록하고, $x=${h}$에서는 최솟값이 아니라 최댓값 $${k}$를 가진다.`,
            "꼭짓점의 값이 최솟값이 아님은 밝혔으나, 그 까닭(이차항의 계수의 부호)을 밝히지 않았다.",
            `$x=${h}$의 양쪽의 값을 넣어 꼭짓점의 값보다 작아짐을 보여도 된다.`,
            "꼭짓점에서 최댓값을 가지므로 최솟값은 없다고 보았다.",
          ] as const,
          [
            `$x\\ge 0$, $y=${s}-x\\ge 0$이므로 $0\\le x\\le ${s}$이다. 축 $x=${h}$가 이 범위에 속하고 그래프가 위로 볼록하므로, 최솟값은 축에서 더 먼 끝 $x=${e}$에서 가진다.`,
            "$x$의 범위는 구했으나, 최솟값을 가지는 끝을 밝히지 않았다.",
            why2,
            `축에 더 가까운 끝 $x=${far}$에서 최솟값을 가진다고 보았다.`,
          ] as const,
        ];
    return {
      branch: up ? "범위를 빠뜨린 풀이" : "볼록한 방향을 잘못 본 풀이",
      slots: [s, expr, s, squared(g), h, k],
      answer: `$${v}$`,
      steps: [
        `주어진 식을 $g(x)$라 하면, $y=${s}-x$를 넣어 정리한 식 $g(x)=${squared(g)}$는 풀이의 식과 같다.`,
        ...steps,
        third,
        `따라서 바르게 고친 최솟값은 $${v}$이고, 이때 $x=${e}$, $y=${other}$이다.`,
      ],
    };
  },
  check([s, f, s2, gt, h, k]) {
    const S = int(s);
    need(int(s2) === S, "풀이가 넣은 식이 조건과 다릅니다.");
    const G = put(E(f), "y", minus(n(S), X));
    // 풀이의 식과 꼭짓점은 맞아야 한다(잘못은 범위나 볼록한 방향에만 있다).
    const sides = gt.split("=").map((t) => E(t));
    need(
      sides.every((t) => !minus(t, G).size),
      "풀이의 식이 다릅니다.",
    );
    const H = size(axis(G));
    need(
      H === int(h) && size(put(G, "x", H)) === int(k),
      "풀이의 꼭짓점이 다릅니다.",
    );
    const A = size(coef(G, "x", 2));
    const [g0, gs] = [size(put(G, "x", 0)), size(put(G, "x", S))];
    const inside = 0 < H && H < S;
    // 0≤x≤s에서 최솟값: 두 끝과(범위 안이면) 꼭짓점의 값 가운데 가장 작은 것
    const v = Math.min(g0, gs, ...(inside ? [size(put(G, "x", H))] : []));
    need(v !== int(k), "풀이의 값이 맞습니다.");
    const e = g0 === v ? 0 : S;
    return res(
      v,
      A > 0 ? [n(S), n(H)] : [n(A), n(int(k))],
      A > 0 ? [n(e)] : [n(S), n(e)],
      [eq(`g(${e})`, v)],
    );
  },
});

/* ── 심화하: 벽을 쓰는 밭과 쓰지 않는 밭 ──────────────────────────────── */

const WALL = "「벽과 수직인 변으로 놓는 풀이」";
/** 벽의 길이와 울타리의 길이의 비. 벽 유형 둘이 함께 쓴다(조건과 답을 맞바꾼 문항). */
const wl = (L: number, w: number) => `wl:${frac(w, L)}`;
const half = n(1, 2);
/** 벽에 붙는 변이 x일 때의 넓이 x(L-x)/2 */
const wallArea = (L: number) => times(times(X, minus(n(L), X)), half);
const wallOf = (L: number, w: number) => {
  const A1 = (w * (L - w)) / 2;
  const A2 = (L * L) / 16;
  return { A1, A2, d: A1 - A2, top: (L * L) / 8 };
};
const wallOrNot = spec({
  key: "wall-or-no-wall",
  format: "서술형",
  difficulty: "심화하",
  title:
    "길이가 정해진 벽을 쓰는 밭과 벽을 쓰지 않는 밭의 넓이의 최댓값 견주기",
  ability: "reasoning",
  plan: "벽의 길이에서 벽에 붙는 변의 범위를 세우고, 꼭짓점이 그 범위 밖이므로 범위의 끝에서 최댓값을 구한다. 벽을 쓰지 않는 밭의 최댓값을 따로 구해 견준다.",
  why: "벽의 길이가 범위의 끝을 정한다는 조건 해석과, 두 상황을 따로 세워 견주는 판단이 함께 필요하다.",
  concepts: [1, 2],
  pre: [MINIMUM, RANGE],
  prompt: `길이가 $@\\,\\mathrm{m}$인 울타리를 모두 써서 직사각형 모양의 밭을 만들려고 한다. (가) 길이가 $@\\,\\mathrm{m}$인 벽에 밭의 한 변을 붙이고 나머지 세 변에만 울타리를 친다. 이때 벽에 붙는 변은 벽보다 길 수 없다. (나) 벽을 쓰지 않고 네 변에 모두 울타리를 친다. (가)에서 만들 수 있는 밭의 넓이의 최댓값에서 (나)에서 만들 수 있는 밭의 넓이의 최댓값을 뺀 값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "울타리 L(8~40의 4의 배수), 벽 w(1~L/2-1)",
    when: "벽이 울타리 길이의 반보다 짧아(꼭짓점이 범위 밖) 벽의 길이가 답에 쓰이고, 두 최댓값이 다르다. 넓이는 정수이다.",
    branch: "(가)의 최댓값이 더 큼 / (나)의 최댓값이 더 큼",
    load: "넓이 200 이하",
    each: () =>
      pick(
        grid(
          span(2, 10).map((v) => 4 * v),
          span(1, 19),
        ).filter(([L, w]) => w < L / 2),
        "wall-or-no-wall",
      ),
    test: (L, w) => {
      const { A1, d, top } = wallOf(L, w);
      return (
        (!Number.isInteger(A1) && "넓이가 정수가 아님") ||
        (!d && "두 최댓값이 같음") ||
        (top > 200 && "넓이가 큼")
      );
    },
    twin: (L, w) => wl(L, w),
    same: (L, w) => [wl(L, w)],
    count: 4,
  },
  make(L: number, w: number) {
    const { A1, A2, d, top } = wallOf(L, w);
    const side = (L - w) / 2;
    return {
      branch: d > 0 ? "(가)의 최댓값이 더 큼" : "(나)의 최댓값이 더 큼",
      slots: [L, w],
      answer: `$${d}$`,
      steps: [
        `(가)에서 벽에 붙는 변의 길이를 $x\\,\\mathrm{m}$라 하면, 울타리로 치는 나머지 두 변의 길이는 각각 $\\dfrac{${L}-x}{2}\\,\\mathrm{m}$이다.`,
        [
          `벽에 붙는 변은 벽보다 길 수 없으므로 $0<x\\le ${w}$이다. (가)의 넓이를 $S(x)\\,\\mathrm{m}^2$라 하면 $S(x)=x\\times \\dfrac{${L}-x}{2}=-\\dfrac{1}{2}(x-${L / 2})^2+${top}$이다.`,
          "넓이를 $x$의 식으로 나타냈으나, $x$의 범위를 밝히지 않았다.",
          `${WALL} 벽과 수직인 변의 길이를 $y\\,\\mathrm{m}$로 놓으면 $${side}\\le y<${L / 2}$이고 넓이는 $y(${L}-2y)$이다.`,
          `벽의 길이를 생각하지 않고 $x$의 범위를 $0<x<${L}$로 두었다.`,
        ],
        [
          `축 $x=${L / 2}$는 범위 $0<x\\le ${w}$보다 오른쪽에 있으므로, 이 범위에서 $x$의 값이 커지면 넓이도 커진다. 따라서 $x=${w}$일 때 최댓값 $S(${w})=${w}\\times ${side}=${A1}$을 가진다.`,
          "범위의 오른쪽 끝에서 최댓값을 가짐은 밝혔으나, 그 값을 구하지 않았다.",
          `${WALL}로 $y=${side}$에서 최댓값을 가짐을 보여도 된다.`,
          `꼭짓점의 값 $${top}$를 (가)의 최댓값으로 보았다.`,
        ],
        [
          `(나)에서 가로의 길이를 $x\\,\\mathrm{m}$라 하면 세로는 $(${L / 2}-x)\\,\\mathrm{m}$이고, 넓이는 $x(${L / 2}-x)=-(x-${L / 4})^2+${A2}$이다. 축 $x=${L / 4}$가 $0<x<${L / 2}$에 속하므로 (나)의 최댓값은 $${A2}$이다.`,
          "(나)의 넓이를 $x$의 식으로 나타냈으나, 최댓값을 구하지 않았다.",
          "둘레가 같은 직사각형 가운데 정사각형의 넓이가 가장 큼을 써도 된다.",
          `(나)에서 세로를 $(${L}-x)\\,\\mathrm{m}$로 두었다.`,
          [],
        ],
        [
          `따라서 구하는 값은 $${A1}-${A2}=${d}$이다.`,
          "두 최댓값을 구했으나, (가)의 값에서 (나)의 값을 빼지 않았다.",
          `${WALL}로 구한 (가)의 최댓값을 써도 된다.`,
          "(나)의 최댓값에서 (가)의 최댓값을 뺐다.",
          [1, 2],
        ],
        `넓이의 최댓값이 더 큰 쪽은 ${d > 0 ? "(가)" : "(나)"}이다.`,
      ],
    };
  },
  check([l, ww]) {
    const [L, w] = [int(l), int(ww)];
    const F1 = wallArea(L);
    const h1 = size(axis(F1));
    // 벽에 붙는 변은 0<x≤w. 아래로 볼록이 아니므로 축이 범위 안이면 꼭짓점, 밖이면 오른쪽 끝에서 최댓값
    need(h1 > w, "벽이 충분히 깁니다.");
    const A1 = size(put(F1, "x", w));
    const F2 = times(X, minus(n(L, 2), X));
    const A2 = size(put(F2, "x", axis(F2)));
    return res(A1 - A2, [n(w)], [eq(`S(${w})`, A1)], [n(A2)], [n(A1 - A2)]);
  },
});

/* ── 심화상: 넓이의 최댓값에서 벽이나 울타리의 길이를 되찾기 ───────────── */

const wallBack = spec({
  key: "wall-length-from-maximum",
  format: "서술형",
  difficulty: "심화상",
  title: "벽을 쓰는 밭의 넓이의 최댓값에서 거꾸로 구하는 벽이나 울타리의 길이",
  ability: "reasoning",
  plan: "벽이 긴 경우(꼭짓점이 범위 안)와 짧은 경우(범위의 끝에서 최댓값)로 나누어 최댓값을 모르는 길이의 식으로 나타내고, 주어진 최댓값과 같게 놓아 구한 값이 그 경우의 조건에 맞는지 가린다.",
  why: "모르는 길이에 따라 꼭짓점이 범위에 드는지가 바뀌는 것을 보고 경우를 나누는 판단과, 각 경우에서 구한 값을 그 경우의 조건으로 가리는 판단이 함께 필요하다.",
  concepts: [1, 2],
  pre: [MINIMUM, RANGE],
  prompt: [
    `길이가 $@\\,\\mathrm{m}$인 울타리를 모두 써서, 한 벽에 밭의 한 변을 붙이고 나머지 세 변에 울타리를 쳐 직사각형 모양의 밭을 만들려고 한다. 벽에 붙는 변은 벽보다 길 수 없고, 만들 수 있는 밭의 넓이의 최댓값은 $@\\,\\mathrm{m}^2$이다. 벽의 길이는 몇 $\\mathrm{m}$인지 구하고, 그 과정을 서술하시오.`,
    `길이가 $@\\,\\mathrm{m}$인 벽에 밭의 한 변을 붙이고 나머지 세 변에 울타리를 모두 써서 쳐 직사각형 모양의 밭을 만들려고 한다. 벽에 붙는 변은 벽보다 길 수 없고, 만들 수 있는 밭의 넓이의 최댓값은 $@\\,\\mathrm{m}^2$이다. 울타리의 길이는 몇 $\\mathrm{m}$인지 구하고, 그 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "울타리 L(8~40의 4의 배수), 벽 w(1~L/2-1), 넓이의 최댓값 w(L-w)/2. 벽의 길이를 묻거나 울타리의 길이를 묻는다.",
    when: "벽이 울타리 길이의 반보다 짧다(최댓값이 꼭짓점의 값이 아니다). 넓이는 정수이다.",
    branch: "벽의 길이를 구함 / 울타리의 길이를 구함",
    load: "넓이 200 이하",
    each: () => {
      const list = pick(
        grid(
          [0, 1],
          span(2, 10).map((v) => 4 * v),
          span(1, 19),
        ).filter(([, L, w]) => w < L / 2),
        "wall-length-from-maximum",
      );
      // HC10213 마지막 고침 5: 울타리 40 · 벽 12는 울타리 40 · 벽 16과 넓이의 식이 상수항만 달라, 그 자리에
      // 울타리 36 · 벽 10(최댓값 130)을 놓고, 울타리 40 · 벽 12는 후보에서 뺀다.
      const at = (L: number, w: number) =>
        list.findIndex(([f, l, v]) => !f && l === L && v === w);
      const j = at(36, 10);
      if (j < 0) throw Error("바꿀 후보가 없습니다.");
      const [moved] = list.splice(j, 1);
      const i = at(40, 12);
      if (i < 0) throw Error("바꿀 후보가 없습니다.");
      list[i] = moved;
      return list;
    },
    test: (_form, L, w) => {
      const { A1, top } = wallOf(L, w);
      return (
        (!Number.isInteger(A1) && "넓이가 정수가 아님") ||
        (top > 200 && "넓이가 큼")
      );
    },
    twin: (_form, L, w) => wl(L, w),
    same: (_form, L, w) => [wl(L, w)],
    count: 4,
  },
  make(form: number, L: number, w: number) {
    const { A1: S, top } = wallOf(L, w);
    const far = L - w;
    // HC10213 마지막 고침 2: 경우를 나누지 않는 맞는 풀이. 기준 1과 3 모두 이 풀이로 만점이다.
    const plain = `경우를 나누지 않고 다음과 같이 풀어도 된다. 넓이는 $x=${L / 2}$까지 커지고 $x=${w}$에서 $${S}$이다. 벽이 $${w}$보다 길면 최댓값이 $${S}$보다 크고, 짧으면 작으므로 벽의 길이는 $${w}$이다.`;
    // HC10213 마지막 고침 3: 울타리가 2w 이하이면 최댓값이 (2w)²/8=w²/2 이하이다.
    const cap = w % 2 ? `\\dfrac{${w * w}}{2}` : `${(w * w) / 2}`;
    if (!form)
      return {
        branch: "벽의 길이를 구함",
        form: 0,
        slots: [L, S],
        answer: `$${w}$`,
        steps: [
          `벽에 붙는 변의 길이를 $x\\,\\mathrm{m}$, 벽의 길이를 $a\\,\\mathrm{m}$라 하면 나머지 두 변은 각각 $\\dfrac{${L}-x}{2}\\,\\mathrm{m}$이고 $0<x\\le a$이다. 넓이는 $x\\times\\dfrac{${L}-x}{2}=-\\dfrac{1}{2}(x-${L / 2})^2+${top}$이다.`,
          [
            `(i) $a\\ge ${L / 2}$이면 축 $x=${L / 2}$가 범위에 속하므로 최댓값은 $${top}$이다. $${top}\\ne ${S}$이므로 이 경우에는 알맞은 $a$가 없다.`,
            "벽이 긴 경우를 살폈으나, 이때의 최댓값이 주어진 값과 다름을 밝히지 않았다.",
            `${WALL} 벽과 수직인 변의 길이를 $y\\,\\mathrm{m}$로 놓고 넓이 $y(${L}-2y)$의 최댓값을 살펴도 된다. ${plain}`,
            `벽의 길이를 생각하지 않고 최댓값이 늘 $${top}$이라고 보아, 알맞은 벽의 길이가 없다고 했다.`,
          ],
          [
            `(ii) $0<a<${L / 2}$이면 축이 범위보다 오른쪽에 있으므로 $x=a$에서 최댓값 $\\dfrac{a(${L}-a)}{2}$를 가진다. $\\dfrac{a(${L}-a)}{2}=${S}$에서 $a^2-${L}a+${2 * S}=0$, $(a-${w})(a-${far})=0$이므로 $a=${w}$ 또는 $a=${far}$이다.`,
            "$x=a$에서 최댓값을 가짐은 밝혔으나, $a$에 대한 방정식을 풀지 않았다.",
            `${WALL}로 $y=\\dfrac{${L}-a}{2}$에서 최댓값을 가짐을 써서 같은 방정식을 세워도 된다. 경우를 나누지 않는 풀이에서는 넓이가 $${S}$가 되는 $x=${w}$를 $\\dfrac{x(${L}-x)}{2}=${S}$에서 구해도 된다.`,
            `최댓값을 $a(${L}-a)$로 써서 $a^2-${L}a+${S}=0$을 풀었다.`,
          ],
          [
            `$${far}>${L / 2}$이므로 $a=${far}$는 (ii)의 조건 $a<${L / 2}$에 맞지 않아 버린다. 남는 값은 $a=${w}$이다.`,
            "두 값을 구했으나, 각 값이 (ii)의 조건에 맞는지 확인하지 않았다.",
            `${WALL}로 구한 값도 같은 조건으로 가린다. $a=${far}$이면 최댓값이 $${top}$이 됨을 들어 버려도 된다. ${plain}`,
            `두 값 $${w}$, $${far}$를 모두 답했다.`,
          ],
          `따라서 벽의 길이는 $${w}\\,\\mathrm{m}$이다.`,
        ],
      };
    return {
      branch: "울타리의 길이를 구함",
      form: 1,
      slots: [w, S],
      answer: `$${L}$`,
      steps: [
        `울타리의 길이를 $L\\,\\mathrm{m}$, 벽에 붙는 변의 길이를 $x\\,\\mathrm{m}$라 하면 $0<x\\le ${w}$이고, 넓이는 $\\dfrac{x(L-x)}{2}=-\\dfrac{1}{2}\\left(x-\\dfrac{L}{2}\\right)^2+\\dfrac{L^2}{8}$이므로 축은 $x=\\dfrac{L}{2}$이다.`,
        [
          `(i) $\\dfrac{L}{2}\\le ${w}$, 곧 $L\\le ${2 * w}$이면 최댓값은 $\\dfrac{L^2}{8}$이다. $\\dfrac{L^2}{8}=${S}$이면 $L^2=${8 * S}$인데 $${2 * w}^2=${4 * w * w}<${8 * S}$이므로 $L>${2 * w}$가 되어 이 경우에 맞지 않는다.`,
          "벽이 긴 경우의 식을 세웠으나, 구한 값이 그 경우의 조건에 맞는지 확인하지 않았다.",
          `울타리의 길이가 $${2 * w}$ 이하이면 최댓값이 $${cap}$ 이하라 $${S}$가 될 수 없음을 들어도 된다.`,
          `$L^2=${8 * S}$에서 구한 값을 그대로 답했다.`,
        ],
        [
          `(ii) $L>${2 * w}$이면 축이 범위보다 오른쪽에 있으므로 $x=${w}$에서 최댓값 $\\dfrac{${w}(L-${w})}{2}$를 가진다. $\\dfrac{${w}(L-${w})}{2}=${S}$에서 $L-${w}=${far}$, 곧 $L=${L}$이다.`,
          `$x=${w}$에서 최댓값을 가짐은 밝혔으나, $L$에 대한 방정식을 풀지 않았다.`,
          `벽과 수직인 변의 길이를 $y\\,\\mathrm{m}$로 놓고 $y=\\dfrac{L-${w}}{2}$에서 최댓값을 가짐을 써도 된다.`,
          `최댓값을 $${w}(L-${w})$로 써서 $L$에 대한 방정식을 세웠다.`,
        ],
        [
          `$${L}>${2 * w}$이므로 $L=${L}$은 (ii)의 조건에 맞는다.`,
          "$L$의 값을 구했으나, 그 값이 (ii)의 조건에 맞는지 확인하지 않았다.",
          `$L=${L}$일 때 넓이의 최댓값을 다시 구해 $${S}$임을 보여도 된다.`,
          "(i)에서 구한 값도 답에 넣었다.",
        ],
        `따라서 울타리의 길이는 $${L}\\,\\mathrm{m}$이다.`,
      ],
    };
  },
  check([p, q], form) {
    const [P, S] = [int(p), int(q)];
    /** 울타리 L, 벽 w일 때 넓이의 최댓값: 벽에 붙는 변 0<x≤w에서 x(L-x)/2 */
    const best = (L: number, w: number) => {
      const F = wallArea(L);
      const h = size(axis(F));
      return size(put(F, "x", n(2 * Math.min(h, w), 2)));
    };
    if (!form) {
      const L = P;
      const ws = span(1, L - 1).filter((w) => w < L && best(L, w) === S);
      const w = ws.length === 1 ? ws[0] : NaN;
      need(Number.isInteger(w), "벽의 길이가 하나로 정해지지 않습니다.");
      return res(w, [n((L * L) / 8)], [n(w), n(L - w)], [n(w)]);
    }
    const w = P;
    const Ls = span(1, 200).filter((L) => best(L, w) === S);
    const L = Ls.length === 1 ? Ls[0] : NaN;
    need(Number.isInteger(L), "울타리의 길이가 하나로 정해지지 않습니다.");
    return res(L, [n(8 * S)], [n(L)], [n(L)]);
  },
});

export const x13Written: readonly HighSpec[] = [fixVertex, wallOrNot, wallBack];
