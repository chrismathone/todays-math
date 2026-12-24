/**
 * 3-8 네 점이 평행사변형이 되는 상수의 모든 값 — 과정 (심화상 · 서술형 · 그림 없음 — 문자 좌표). 설계 §7.3(원 #38 · 23 · 35).
 *
 * 묶음 Q «평행사변형의 넷째 꼭짓점». 네 점 A(x₁, y₁), B(x₂, y₂), C(x₃, k), D(k, y₄) 가운데 어느 두 쌍이 대각선이 되느냐로 경우가
 * 셋이고, 경우마다 «두 중점의 x좌표가 같다»와 «y좌표가 같다»가 각각 k 의 일차식을 준다 — 두 값이 같은 경우만 답이다. 더해지는
 * 판단은 «경우 × 문자»: 한 좌표의 식만 보면 세 값을 다 답하게 된다(`drop`).
 * 갈래: 두 경우가 맞는다(두 경우의 식을 더하면 좌표 둘이 같아야 한다 — 예: A 의 x좌표 = B 의 y좌표) / 한 경우만 맞는다.
 * 설계의 «일직선 배제»는 뺐다 — 네 점이 한 직선 위에 놓이는 k 를 가리려면 기울기나 거리가 필요한데 둘 다 이 차시에 없다.
 * 대신 답이 되는 k 에서 네 점이 한 직선 위에 있지 않은 조건만 만든다(`bad`).
 *
 * 같은 수: 여섯 좌표(`pg4:`).
 */
import { int, need, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, pick, scatter, seg, wr } from "./kit";

const KEY = "parallelogram-constant";
type Args = [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y4: number,
];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
/** A 의 자리(재검토 2회차 6 — 넷에서 열로 늘리고 한 유형 안에서 한 번씩만 쓴다) */
const A_AT: readonly Pt[] = [
  [-3, -2],
  [2, -3],
  [-2, 2],
  [1, 4],
  [4, 1],
  [-4, 3],
  [3, 3],
  [-1, -4],
  [5, -2],
  [-5, -1],
];
/** 대각선의 쌍: [첫 대각선의 두 점, 둘째 대각선의 두 점](0 A · 1 B · 2 C · 3 D) */
const PAIRS = [
  [
    [0, 1],
    [2, 3],
  ],
  [
    [0, 2],
    [1, 3],
  ],
  [
    [0, 3],
    [1, 2],
  ],
] as const;
const NAMES = ["A", "B", "C", "D"] as const;
/**
 * 경우마다 두 식에서 얻은 k: 첫 대각선의 좌표의 합 = 둘째 대각선의 좌표의 합. k 는 C 의 y좌표와 D 의 x좌표이다.
 * x 식: 첫 쌍 x 합 − 둘째 쌍 x 합 = 0 에서 k 의 계수는 D 가 든 쪽에 따라 ±1.
 */
function casesOf(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y4: number,
) {
  // 좌표의 «k 를 뺀 값»과 k 의 계수
  const X = [x1, x2, x3, 0];
  const XK = [0, 0, 0, 1];
  const Y = [y1, y2, 0, y4];
  const YK = [0, 0, 1, 0];
  const solve = (v: number[], c: number[], [p, q]: readonly number[]) => {
    const [[a, b], [e, f]] = [p, q] as unknown as [
      [number, number],
      [number, number],
    ];
    const konst = v[a] + v[b] - v[e] - v[f];
    const coef = c[a] + c[b] - c[e] - c[f];
    return -konst / coef;
  };
  return PAIRS.map((pr) => {
    const kx = solve(X, XK, pr as unknown as number[]);
    const ky = solve(Y, YK, pr as unknown as number[]);
    return { pr, kx, ky, ok: kx === ky };
  });
}
const ptsAt = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y4: number,
  k: number,
): Pt[] => [
  [x1, y1],
  [x2, y2],
  [x3, k],
  [k, y4],
];
const collinear = (v: Pt[]) =>
  [2, 3].every(
    (i) =>
      (v[1][0] - v[0][0]) * (v[i][1] - v[0][1]) ===
      (v[1][1] - v[0][1]) * (v[i][0] - v[0][0]),
  );
const answerOf = (ks: number[]) =>
  [...ks]
    .sort((a, b) => a - b)
    .map((k) => `$k=${k}$`)
    .join(" 또는 ");

function bad(...a: Args): string | false {
  const cs = casesOf(...a);
  const good = cs.filter((c) => c.ok);
  if (!good.length) return "평행사변형이 되는 k 가 없다";
  if (
    cs.some(
      (c) =>
        c.kx === 0 || c.ky === 0 || Math.abs(c.kx) > 9 || Math.abs(c.ky) > 9,
    )
  )
    return "k 가 0 이거나 멀다";
  if (new Set(good.map((c) => c.kx)).size < good.length)
    return "두 경우의 k 가 같다";
  if (new Set(cs.map((c) => c.kx)).size < 3)
    return "x좌표의 식에서 얻은 k 가 겹친다";
  if (good.some((c) => collinear(ptsAt(...a, c.kx))))
    return "네 점이 한 직선 위에 있다";
  for (const c of good) {
    const v = ptsAt(...a, c.kx);
    if (new Set(v.map((p) => p.join(","))).size < 4) return "두 점이 겹친다";
  }
  // 맞지 않는 경우의 두 값 가운데 하나가 답의 값이면 «한 식만 본» 답이 우연히 맞는다
  const ks = good.map((c) => c.kx);
  if (cs.some((c) => !c.ok && (ks.includes(c.kx) || ks.includes(c.ky))))
    return "맞지 않는 경우의 값이 답과 같다";
  return false;
}

export const parallelogramConstant = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "네 점이 평행사변형이 되는 상수의 모든 값 — 과정",
  ability: "reasoning",
  plan: "어느 두 쌍이 대각선이 되느냐로 경우를 셋으로 나누고, 경우마다 두 대각선의 중점의 x좌표와 y좌표가 같다는 두 식에서 각각 k 를 구해 두 값이 같은 경우만 답으로 고른다.",
  why: "꼭짓점의 차례가 없을 때의 경우 나누기에, 미지수 하나가 두 식을 함께 만족해야 한다는 판단을 더한다.",
  concepts: [3],
  pre: [],
  bundle: "평행사변형의 넷째 꼭짓점",
  prompt: `네 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, k)$, $${P("D")}(k, @)$를 꼭짓점으로 하는 사각형이 평행사변형이 되도록 하는 상수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "고정된 여섯 좌표는 0 이 아닌 -6 ~ 6 의 정수(A 는 자리 열 가운데 — 한 유형 안에서 A 와 A, B 의 쌍은 한 번씩만)",
    when: "적어도 한 경우에서 두 식의 k 가 같고, 그 k 에서 네 점이 서로 다르며 한 직선 위에 있지 않다. 세 경우의 x 식의 k 가 서로 다르다.",
    branch: "두 경우가 맞는다 / 한 경우만 맞는다",
    load: "k 의 절댓값 9 이하",
    each: () => {
      const out: Args[] = [];
      for (const [x1, y1] of A_AT)
        for (const x2 of R)
          for (const y2 of R)
            for (const x3 of R)
              for (const y4 of R) {
                const a: Args = [x1, y1, x2, y2, x3, y4];
                if (!bad(...a)) out.push(a);
              }
      // A 의 자리 차례대로 나오면 앞 자리만 쓰인다 — 섞어 놓는다.
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    // 재검토 2회차 6: A 는 한 번만, A 와 B 의 쌍도 한 번만.
    twin: (...a) => [
      `pg4:${a.join(",")}`,
      ...scatter([
        [a[0], a[1]],
        [a[2], a[3]],
      ]),
    ],
    same: (...a) => [`pg4:${a.join(",")}`],
    count: 8,
    // 경우 × 문자의 판단을 빼면 세 경우의 x 식에서 얻은 k 를 다 답한다.
    drop: (...a) => answerOf(casesOf(...a).map((c) => c.kx)),
    audit: (...a) => {
      const cs = casesOf(...a);
      const right = answerOf(cs.filter((c) => c.ok).map((c) => c.kx));
      // 흔한 오류를 적힌 대로 다시 셈한다.
      for (const c of cs) {
        if (c.ok) {
          const flipped = cs
            .filter((d) => d.ok)
            .map((d) => (d === c ? -d.kx : d.kx));
          if (answerOf(flipped) === right)
            return "부호를 바꾼 k 가 답을 바꾸지 않는다";
        } else {
          const added = [...cs.filter((d) => d.ok).map((d) => d.kx), c.kx];
          if (answerOf(added) === right)
            return "x 식의 k 를 넣어도 답이 그대로다";
        }
      }
      // 허용 풀이: 중점을 분수로 둔 채 같게 놓아도 같은 k 가 나온다.
      for (const c of cs) {
        const v = ptsAt(...a, c.kx);
        const [[p, q], [e, f]] = c.pr as unknown as [
          [number, number],
          [number, number],
        ];
        const mx = [(v[p][0] + v[q][0]) / 2, (v[e][0] + v[f][0]) / 2];
        if ((mx[0] === mx[1]) !== true)
          return "x 식의 k 에서 중점의 x좌표가 다르다";
      }
      if (answerOf(cs.map((c) => c.kx)) === right) return "drop 이 답과 같다";
      return false;
    },
  },
  make(x1, y1, x2, y2, x3, y4) {
    const cs = casesOf(x1, y1, x2, y2, x3, y4);
    const good = cs.filter((c) => c.ok);
    const answer = answerOf(good.map((c) => c.kx));
    const xs: string[] = [ft(x1), ft(x2), ft(x3), "k"];
    const ys: string[] = [ft(y1), ft(y2), "k", ft(y4)];
    const sum = (v: string[], i: number, j: number) =>
      `${v[i]}+${v[j] === "k" ? "k" : wr(Number(v[j]))}`;
    const diff = (v: string[], i: number, j: number) =>
      `${v[i]}-${v[j] === "k" ? "k" : wr(Number(v[j]))}`;
    // 재검토 2회차 4: 한 좌표의 식만 본 실수는 기준 2 ~ 4 가운데 처음 나온 기준에서만 깎는다.
    const once =
      "한 좌표의 식만 본 실수는 경우를 다루는 세 기준 가운데 처음 나온 기준에서만 부분 점수로 깎고, 뒤의 기준에서는 같은 실수로 다시 깎지 않는다.";
    const line = (c: (typeof cs)[number]) => {
      const [[p, q], [e, f]] = c.pr as unknown as [
        [number, number],
        [number, number],
      ];
      const d1 = seg(`${NAMES[p]}${NAMES[q]}`);
      const d2 = seg(`${NAMES[e]}${NAMES[f]}`);
      const head = `두 대각선이 $${d1}$, $${d2}$이면 두 중점이 같으므로 분자끼리 같게 놓아 $x$좌표에서 $${sum(xs, p, q)}=${sum(xs, e, f)}$, 곧 $k=${c.kx}$이고 $y$좌표에서 $${sum(ys, p, q)}=${sum(ys, e, f)}$, 곧 $k=${c.ky}$이다.`;
      // 재검토 2회차 5: 대변의 두 끝점의 좌표의 차가 같다는 풀이(평행사변형 p e q f 에서 변 pe 와 변 fq)
      const shape = P(`${NAMES[p]}${NAMES[e]}${NAMES[q]}${NAMES[f]}`);
      const sides = `평행사변형 $${shape}$에서 마주 보는 두 변 $${seg(`${NAMES[p]}${NAMES[e]}`)}$, $${seg(`${NAMES[f]}${NAMES[q]}`)}$의 두 끝점의 좌표의 차가 같다는 것으로 $x$좌표에서 $${diff(xs, e, p)}=${diff(xs, q, f)}$, $y$좌표에서 $${diff(ys, e, p)}=${diff(ys, q, f)}$로 세워도 같은 두 값을 얻는다.`;
      if (c.ok)
        return [
          `${head} 두 값이 같으므로 이 경우는 $k=${c.kx}$이다.`,
          `$x$좌표의 식 또는 $y$좌표의 식 하나만 세워 $k=${c.kx}$를 구하고, 다른 좌표의 식으로 같은 값이 나오는지 확인하지 않았다.`,
          `두 중점의 좌표를 $\\left(\\dfrac{${sum(xs, p, q)}}{2}, \\dfrac{${sum(ys, p, q)}}{2}\\right)$, $\\left(\\dfrac{${sum(xs, e, f)}}{2}, \\dfrac{${sum(ys, e, f)}}{2}\\right)$로 둔 채 성분끼리 같게 놓아도 된다. ${sides}`,
          `$k$를 이항하며 부호를 잘못 써 $k=${-c.kx}$로 놓았다. ${once}`,
        ] as const;
      return [
        `${head} 두 값이 다르므로 이 경우의 평행사변형은 없다.`,
        `두 좌표의 식을 모두 세웠으나 두 $k$의 값이 다르다는 것을 보지 않았거나, $x$좌표의 식만 세워 $k=${c.kx}$를 구했다($y$좌표의 식만 세워 $k=${c.ky}$를 구한 것도 같다).`,
        `$x$좌표의 식에서 얻은 $k=${c.kx}$를 $y$좌표의 식에 넣어 등식이 성립하지 않음을 보여도 된다. ${sides}`,
        `$x$좌표의 식만 보고 $k=${c.kx}$를 답에 넣었다. ${once}`,
      ] as const;
    };
    return {
      branch: good.length === 2 ? "두 경우가 맞는다" : "한 경우만 맞는다",
      slots: [x1, y1, x2, y2, x3, y4],
      answer,
      steps: [
        [
          `꼭짓점의 차례가 정해지지 않았으므로 두 대각선이 되는 쌍에 따라 경우가 $3$가지이고, 어느 경우든 평행사변형의 두 대각선의 중점이 같다.`,
          "두 대각선의 중점이 같다는 성질은 썼으나 대각선이 되는 쌍에 따라 경우를 나누지 않았다.",
          `네 점을 차례대로 이은 사각형 $${P("ABCD")}$, $${P("ABDC")}$, $${P("ACBD")}$로 경우를 $3$가지로 나누고, 경우마다 마주 보는 두 변의 두 끝점의 좌표의 차가 같다는 식(평행사변형 $${P("ABCD")}$이면 $${xs[1]}-${wr(x1)}=${xs[2]}-k$, $${ys[1]}-${wr(y1)}=k-${wr(y4)}$)을 세워도 된다.`,
          `꼭짓점이 $${P("A")}$, $${P("B")}$, $${P("C")}$, $${P("D")}$의 차례인 평행사변형 $${P("ABCD")}$만 생각해 경우를 하나로 보았다.`,
        ],
        ...cs.map(line),
        `따라서 구하는 $k$의 값은 ${answer}이다.`,
      ],
    };
  },
  check(slots) {
    const [X1, Y1, X2, Y2, X3, Y4] = slots.map(int);
    // 다른 길: y좌표의 식을 먼저 풀고, 그 k 에서 한 변을 옮긴 점이 넷째 점과 같은지 본다.
    const facts: number[][] = [];
    const ks: number[] = [];
    for (const [[p, q], [e, f]] of PAIRS as unknown as [
      [number, number],
      [number, number],
    ][]) {
      // y 식: C 의 y좌표가 k
      const yv = (i: number, k: number) => [Y1, Y2, k, Y4][i];
      const xv = (i: number, k: number) => [X1, X2, X3, k][i];
      // k 의 계수(C 가 든 쪽 +1, 다른 쪽 −1)
      const side = (i: number) => (i === 2 ? 1 : 0);
      const cy = side(p) + side(q) - side(e) - side(f);
      const ky = -(yv(p, 0) + yv(q, 0) - yv(e, 0) - yv(f, 0)) / cy;
      const sideD = (i: number) => (i === 3 ? 1 : 0);
      const cx = sideD(p) + sideD(q) - sideD(e) - sideD(f);
      const kx = -(xv(p, 0) + xv(q, 0) - xv(e, 0) - xv(f, 0)) / cx;
      // 첫 대각선의 한 끝에서 둘째 대각선의 한 끝으로 가는 변을 옮겨 나머지 꼭짓점이 맞는가
      const at = (i: number): Pt => [xv(i, ky), yv(i, ky)];
      const fits =
        at(p)[0] + at(q)[0] === at(e)[0] + at(f)[0] &&
        at(p)[1] + at(q)[1] === at(e)[1] + at(f)[1];
      if (fits) {
        need(ky === kx, "두 식의 k 가 어긋납니다.");
        facts.push([ky]);
        ks.push(ky);
      } else facts.push([kx, ky]);
    }
    need(ks.length > 0, "평행사변형이 되는 k 가 없습니다.");
    return res(answerOf(ks), [3], ...facts);
  },
});

const ft = (v: number) => `${v}`;
