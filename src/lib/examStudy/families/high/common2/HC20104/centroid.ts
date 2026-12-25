/**
 * 4-1 세 꼭짓점의 무게중심 (기본 · 객관식 · 그림 ○ 세 꼭짓점, 무게중심은 그리지 않는다). 설계 §4(원 #1 · #4 를 합침).
 *
 * 묶음 «무게중심의 공식»: 무게중심의 x좌표 · y좌표는 세 꼭짓점의 x좌표 · y좌표의 평균이다.
 * #4(무게중심의 좌표의 합)는 같은 계산에서 묻는 값의 글만 다르므로 따로 짓지 않았다.
 * 갈래: 무게중심의 두 좌표가 정수 / 한 좌표만 정수 / 두 좌표가 분수.
 *
 * 보기(HC20103 재검토 가 · 나 · 다, HC20101 첫 검토 1 ~ 3): 오답 넷 가운데 셋 이상은 정답과 한 좌표만 같다(x좌표만 같은 것과
 * y좌표만 같은 것이 모두 있다 — 한 좌표만 구해서는 고를 수 없다). 정답을 넣어 셋 이상이 삼각형을 둘러싼 직사각형 안에 있다.
 * 정답과 부호만 다른 보기는 쓰지 않는다. 오답은 꼭짓점에 따라 값이 달라지는 잘못(음수인 좌표의 부호 · 한 꼭짓점을 빠뜨림 ·
 * 변의 중점 · 중선을 1:2 로)을 쓰고, 정답과 정해진 관계인 잘못(3 으로 나누지 않음 · 2 로 나눔 · 맞바꿈)은 문항마다 많아야
 * 하나다. 보기의 분모는 3 이하.
 *
 * 같은 수: 세 변의 길이의 제곱(`triKey` — 평행이동 · 회전 · 대칭 · 배수 · 이름 바꿈을 지움). 차시 전체에서 같은 삼각형을
 * 다시 쓰지 않는다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import {
  P,
  centroid,
  close,
  denOf,
  drawnOf,
  figure,
  ft,
  hashOf,
  inBox,
  isInt,
  mid,
  pair,
  byLane,
  layoutOf,
  roundRobin,
  roomyTri,
  sameP,
  guessable,
  uncross,
  shareOne,
  signTwin,
  sumOf,
  keptForLater,
  triKey,
  triangles,
  xy,
  type Pt,
} from "./kit";

const KEY = "centroid";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];
const NAMES = ["A", "B", "C"] as const;
const AXIS = ["x", "y"] as const;

type Slip = { v: Pt; why: string; again: Pt };
/** 오답 후보(값 · 까닭 · 다른 길로 같은 잘못을 따라간 값). 차례는 조건마다 돌린다. */
function slips(...a: Args): Slip[] {
  const V: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const g = centroid(V[0], V[1], V[2]);
  // 다른 길: 꼭짓점 A 와 변 BC 의 중점 M 을 이은 선분을 2:1 로 내분한 점
  const m = mid(V[1], V[2]);
  const alt: Pt = [(V[0][0] + 2 * m[0]) / 3, (V[0][1] + 2 * m[1]) / 3];
  const s = [0, 1].map((k) => V[0][k] + V[1][k] + V[2][k]);
  /** 꼭짓점에 따라 값이 달라지는 잘못(정답과 정해진 관계가 아니다) */
  const out: Slip[] = [];
  /** 정답과 정해진 관계인 잘못(3배 · 1.5배 · 맞바꿈) — 문항마다 하나만 쓴다(HC20101 첫 검토 3) */
  const fixed: Slip[] = [];
  const keep = (k: 0 | 1, w: number, again: number): [Pt, Pt] => {
    const o = 1 - k;
    const v: [number, number] = [0, 0];
    const t: [number, number] = [0, 0];
    v[o] = g[o];
    v[k] = w;
    t[o] = alt[o];
    t[k] = again;
    return [v, t];
  };
  // 한 좌표만 잘못한 것(다른 좌표는 바르게)
  for (const k of [0, 1] as const) {
    const o = 1 - k;
    const head = `$${AXIS[o]}$좌표는 바르게 구했으나 $${AXIS[k]}$좌표`;
    const [p1, q1] = keep(k, s[k], 3 * alt[k]);
    fixed.push({
      v: p1,
      why: `${head}는 세 꼭짓점의 $${AXIS[k]}$좌표의 합 $${s[k]}$를 $3$으로 나누지 않았다.`,
      again: q1,
    });
    const [p2, q2] = keep(k, s[k] / 2, (3 * alt[k]) / 2);
    fixed.push({
      v: p2,
      why: `${head}는 세 꼭짓점의 $${AXIS[k]}$좌표의 합 $${s[k]}$를 $3$이 아니라 $2$로 나누었다.`,
      again: q2,
    });
    // 음수인 좌표를 더할 때 부호를 바꿈(음수인 좌표가 여럿이면 어느 것인지는 조건마다)
    const neg = [0, 1, 2].filter((j) => V[j][k] < 0);
    if (neg.length) {
      const j = neg[hashOf([a, k, "neg"], neg.length)];
      const c = V[j][k];
      const [p3, q3] = keep(k, (s[k] - 2 * c) / 3, alt[k] - (2 * c) / 3);
      out.push({
        v: p3,
        why: `${head}에서 점 $${P(NAMES[j])}$의 $${AXIS[k]}$좌표 $${c}$를 더할 때 부호를 바꾸어 $${-c}$를 더해 합을 $${s[k] - 2 * c}$로 놓았다.`,
        again: q3,
      });
    }
    // 한 꼭짓점의 좌표를 빠뜨림
    const j = hashOf([a, k, "omit"], 3);
    const c = V[j][k];
    const [p4, q4] = keep(k, (s[k] - c) / 3, alt[k] - c / 3);
    out.push({
      v: p4,
      why: `${head}에서 점 $${P(NAMES[j])}$의 $${AXIS[k]}$좌표 $${c}$를 빠뜨리고 나머지 두 점의 $${AXIS[k]}$좌표의 합 $${s[k] - c}$를 $3$으로 나누었다.`,
      again: q4,
    });
  }
  // 두 좌표 모두 잘못한 것
  const side = hashOf([a, "side"], 3);
  const [i, j] = [side, (side + 1) % 3];
  const mm = mid(V[i], V[j]);
  out.push({
    v: mm,
    why: `변 $\\overline{${P(NAMES[i] + NAMES[j])}}$의 중점 $${xy(mm[0], mm[1])}$을 무게중심으로 보았다.`,
    again: [
      V[i][0] + (V[j][0] - V[i][0]) / 2,
      V[i][1] + (V[j][1] - V[i][1]) / 2,
    ],
  });
  const top = hashOf([a, "top"], 3);
  const [u, w] = [(top + 1) % 3, (top + 2) % 3];
  const foot = mid(V[u], V[w]);
  const rev: Pt = [
    (2 * V[top][0] + foot[0]) / 3,
    (2 * V[top][1] + foot[1]) / 3,
  ];
  out.push({
    v: rev,
    why: `꼭짓점 $${P(NAMES[top])}$와 변 $\\overline{${P(NAMES[u] + NAMES[w])}}$의 중점 $${xy(foot[0], foot[1])}$을 이은 선분을 $2:1$이 아니라 $1:2$로 내분했다.`,
    again: [
      V[top][0] + (foot[0] - V[top][0]) / 3,
      V[top][1] + (foot[1] - V[top][1]) / 3,
    ],
  });
  fixed.push({
    v: [g[1], g[0]],
    why: "무게중심의 $x$좌표와 $y$좌표를 바꾸어 적었다.",
    again: [alt[1], alt[0]],
  });
  // 정해진 관계인 잘못은 하나를 골라 조건마다 다른 자리에 끼운다(셋에 하나는 끼우지 않는다).
  const r = hashOf(a, out.length);
  const list = [...out.slice(r), ...out.slice(0, r)];
  const f = hashOf([a, "fixed"], fixed.length + 3);
  if (f < fixed.length) list.splice(hashOf([a, "at"], 4), 0, fixed[f]);
  return list;
}
/**
 * 유형 안의 겹침 열쇠: 삼각형의 모양에 더해 꼭짓점 하나하나와 무게중심. 꼭짓점 하나만 한 칸 옮긴 삼각형(답이 같고 보기가
 * 거의 같다)을 같은 유형에서 다시 고르지 않는다.
 */
const twinsOf = (...a: Args) => {
  const g = centroid([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]);
  return [
    triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]),
    `v:${a[0]},${a[1]}`,
    `v:${a[2]},${a[3]}`,
    `v:${a[4]},${a[5]}`,
    `g:${g[0]},${g[1]}`,
  ];
};
/** 보기에 드는 오답 넷(정답 · 서로 · 부호만 다른 것을 빼고 앞에서부터) */
function chosen(...a: Args): Slip[] {
  const g = centroid([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]);
  const out: Slip[] = [];
  for (const s of slips(...a)) {
    if (out.length === 4) break;
    if (sameP(s.v, g) || signTwin(g, s.v)) continue;
    // 분모가 4 이상인 보기(−23/6 등)는 기본 문항의 보기로 쓰지 않는다.
    if (s.v.some((t) => denOf(t) > 3)) continue;
    if (out.some((o) => sameP(o.v, s.v) || signTwin(o.v, s.v))) continue;
    out.push(s);
  }
  return uncross(g, out, slips(...a));
}
function bad(...a: Args): string | false {
  const V: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const g = centroid(V[0], V[1], V[2]);
  const pick4 = chosen(...a);
  const share = shareOne(
    g,
    pick4.map((s) => s.v),
  );
  return (
    ((close(g[0], 0) || close(g[1], 0)) &&
      "무게중심이 좌표축 위에 있어 3 으로 나누지 않아도 그 좌표가 같다") ||
    (close(Math.abs(g[0]), Math.abs(g[1])) &&
      "두 좌표를 바꾸어 적어도 같거나 부호만 다르다") ||
    (pick4.length < 4 && "서로 다른 오답이 넷이 안 된다") ||
    // 재검토 HC20104a-8: 셋 이상 대신 두 쪽이 모두 있으면 되고, 가장 자주 나온 두 좌표의 짝이 정답인 보기를 거른다.
    (!share.both && "정답과 한 좌표만 같은 보기가 한쪽 좌표뿐이다") ||
    (guessable(
      g,
      pick4.map((s) => s.v),
    ) &&
      "가장 자주 나온 x좌표와 y좌표를 짝지으면 정답이다") ||
    (1 + pick4.filter((s) => inBox(V, s.v)).length < 3 &&
      "직사각형 안의 보기가 셋이 안 된다") ||
    (pick4.some((s) => [s.v[0], s.v[1]].some((t) => Math.abs(t) > 30)) &&
      "보기의 수가 크다")
  );
}

function branchOf(...a: Args) {
  const g = centroid([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]);
  const k = g.filter(isInt).length;
  return k === 2
    ? "무게중심의 두 좌표가 정수"
    : k === 1
      ? "한 좌표만 정수"
      : "두 좌표가 분수";
}

export const centroidOf = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "세 꼭짓점이 주어진 삼각형의 무게중심",
  ability: "calculation",
  plan: "무게중심의 x좌표, y좌표를 각각 세 꼭짓점의 x좌표의 합, y좌표의 합을 3 으로 나누어 구한다.",
  why: "무게중심의 공식을 두 좌표에 한 번씩 쓴다. 판단할 것은 세 좌표의 합을 3 으로 나눈다는 것 하나이다.",
  concepts: [1],
  pre: ["h2-01-03-c2"],
  bundle: "무게중심의 공식",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$를 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심의 좌표는?`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값이 3 이상 7 이하인 정수, 점끼리 x좌표 · y좌표가 2 이상 다르다(그림의 점선이 겹치지 않고 축의 수가 붙지 않게), 세 각은 25° 이상",
    when: "무게중심이 좌표축 위에 있지 않고(3 으로 나누지 않아도 같아지는 좌표가 없다) 두 좌표의 절댓값이 다르다(바꾸어 적어도 같거나 부호만 다르지 않다). 보기 거름은 머리 주석.",
    branch: "무게중심의 두 좌표가 정수 / 한 좌표만 정수 / 두 좌표가 분수",
    load: "보기의 수는 절댓값 30 이하",
    each: () =>
      roundRobin(
        byLane(
          triangles(7).map(([p, q, r]): Args => [
            p[0],
            p[1],
            q[0],
            q[1],
            r[0],
            r[1],
          ]),
          (a) =>
            !bad(...a) &&
            roomyTri([
              [a[0], a[1]],
              [a[2], a[3]],
              [a[4], a[5]],
            ]) &&
            branchOf(...a),
          KEY,
          500,
        ),
        (a) =>
          layoutOf([
            [a[0], a[1]],
            [a[2], a[3]],
            [a[4], a[5]],
          ]),
      ),
    test: (...a) =>
      bad(...a) ||
      keptForLater([triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])]),
    twin: (...a) => twinsOf(...a),
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 10,
    // 묶음의 판단(3 으로 나눈다)을 빼면 세 좌표의 합이 답이 된다.
    drop: (...a) => pair([a[0] + a[2] + a[4], a[1] + a[3] + a[5]]),
    audit(...a) {
      const V: Pt[] = [
        [a[0], a[1]],
        [a[2], a[3]],
        [a[4], a[5]],
      ];
      const g = centroid(V[0], V[1], V[2]);
      const m = mid(V[1], V[2]);
      if (!sameP(g, [(V[0][0] + 2 * m[0]) / 3, (V[0][1] + 2 * m[1]) / 3]))
        return "정답을 다른 길로 구한 값과 다르다";
      for (const s of slips(...a))
        if (!sameP(s.v, s.again))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...a) {
    const V: Pt[] = [
      [a[0], a[1]],
      [a[2], a[3]],
      [a[4], a[5]],
    ];
    const g = centroid(V[0], V[1], V[2]);
    const wrong: Wrong[] = chosen(...a).map((s) => [pair(s.v), s.why]);
    const line = (k: 0 | 1) => {
      const vs = V.map((p) => p[k]);
      const s = vs[0] + vs[1] + vs[2];
      return `\\dfrac{${sumOf(vs)}}{3}=${isInt(s / 3) ? `\\dfrac{${s}}{3}=` : ""}${ft(s / 3)}`;
    };
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: pair(g),
      steps: [
        `삼각형의 무게중심의 $x$좌표, $y$좌표는 각각 세 꼭짓점의 $x$좌표의 합, $y$좌표의 합을 $3$으로 나눈 값이다.`,
        `$x$좌표는 $${line(0)}$, $y$좌표는 $${line(1)}$이다.`,
        `따라서 구하는 무게중심의 좌표는 $${xy(g[0], g[1])}$이다.`,
      ],
      wrong,
      figure: figure({
        dots: V.map((at, i) => ({ at, name: NAMES[i] })),
        polygons: [V],
      }),
    };
  },
  check(slots, _form, _choices, g) {
    const v = slots.map(int);
    const V: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    need(
      (V[1][0] - V[0][0]) * (V[2][1] - V[0][1]) !==
        (V[1][1] - V[0][1]) * (V[2][0] - V[0][0]),
      "세 점이 한 직선 위에 있습니다.",
    );
    need(
      ["A", "B", "C"].every((n) => g.names.includes(n)) && g.marks.length === 3,
      "그림에 세 꼭짓점이 없습니다.",
    );
    // 다른 길: 꼭짓점 A 와 변 BC 의 중점을 이은 선분을 2:1 로 내분한다.
    const m: Pt = [(V[1][0] + V[2][0]) / 2, (V[1][1] + V[2][1]) / 2];
    const G: Pt = [(V[0][0] + 2 * m[0]) / 3, (V[0][1] + 2 * m[1]) / 3];
    return withGraph(
      res(`$${xy(G[0], G[1])}$`),
      drawnOf({
        dots: V.map((at, i) => ({ at, name: NAMES[i] })),
        polygons: [V],
      }),
    );
  },
});
