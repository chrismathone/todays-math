/**
 * 8-21 꼭짓점의 좌표로 구하는 삼각형의 넓이 (응용 · 단답형 · 그림 없음). 설계 §2. 변의 길이 · 직선 · 거리 · 넓이의 네 걸음이라
 * 응용(재검토 HC20108a-4).
 *
 * 묶음 «삼각형의 넓이». 판단 하나: 한 변(BC)을 밑변으로 그 길이(두 점 사이의 거리)와 직선 BC 의 방정식을 구하고, 꼭짓점 A 와
 * 직선 BC 사이의 거리를 높이로 «밑변 × 높이 ÷ 2». 신발끈 공식은 쓰지 않는다. 좌표축에 나란한 변이 없게 한다(높이가 바로
 * 보이면 이 판단이 없다).
 * 갈래: 한 꼭짓점이 원점(원점과 직선 사이의 거리) / 원점이 아님.
 * 막을 오해: 높이를 구할 때 직선 BC 의 계수나 상수항의 부호를 틀림 — 꼭짓점 · 직선의 부호 하나를 바꾼 넓이가 정답과 다르다(`test`).
 * 같은 수: 세 변의 길이의 제곱(합동인 삼각형 — 평행이동 · 대칭 · 맞바꿈을 지운다).
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  P,
  close,
  dist,
  distChain,
  ft,
  lineText,
  pick,
  rad,
  scrub,
  signSlips,
  span,
  through,
  tidy,
  timesRoot,
} from "./kit";
import { R, num, q } from "./read";

const KEY = "triangle-area";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];
const BRANCH = ["한 꼭짓점이 원점", "원점이 아님"] as const;

function solve(...[ax, ay, bx, by, cx, cy]: Args) {
  const [A, B, C]: Pt[] = [
    [ax, ay],
    [bx, by],
    [cx, cy],
  ];
  const L = through(B, C);
  const m = (cx - bx) ** 2 + (cy - by) ** 2;
  const base = timesRoot(1, m);
  const h = dist(L, A);
  // 밑변 √m × 높이 |N|/√S ÷ 2 (직선 BC 를 서로소 계수로 맞추면 S 가 m 의 약수)
  const area = (Math.abs(h.N) * Math.sqrt(m / h.S)) / 2;
  return { A, B, C, L, m, base, h, area };
}
const sq = (p: Pt, r: Pt) => (p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2;

function bad(...a: Args): string | false {
  const s = solve(...a);
  const { A, B, C } = s;
  const pts = [A, B, C];
  if (close(s.area, 0)) return "세 점이 한 직선 위에 있다";
  for (const [p, r] of [
    [A, B],
    [B, C],
    [C, A],
  ] as const)
    if (close(p[0], r[0]) || close(p[1], r[1]))
      return "좌표축에 나란한 변이 있다";
  if (!tidy(s.base) || !tidy(s.h)) return "밑변이나 높이의 꼴이 깔끔하지 않다";
  if (s.area > 30) return "넓이가 크다";
  // 꼭짓점 A 가 원점이면 직선 BC 의 x, y 계수의 부호는 높이를 바꾸지 않는다(상수항만 본다).
  const origin = close(A[0], 0) && close(A[1], 0);
  if (
    !origin &&
    signSlips(s.L, A).some((r) =>
      close((Math.abs(r.c * Math.sqrt(r.s)) * Math.sqrt(s.m)) / 2, s.area),
    )
  )
    return "부호 하나를 바꾸어도 정답이다";
  // 꼭짓점 B · C 의 좌표 하나의 부호를 바꾼 넓이
  for (let i = 1; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      if (close(pts[i][j], 0)) continue;
      const t = pts.map((p) => [p[0], p[1]]);
      t[i][j] = -t[i][j];
      const cross =
        Math.abs(
          (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) -
            (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]),
        ) / 2;
      if (close(cross, s.area)) return "꼭짓점의 부호 하나를 바꾸어도 정답이다";
    }
  return false;
}

function* candidates(origin: boolean): Generator<Args> {
  const XY = span(-5, 5);
  const DIRS: Pt[] = [
    [1, 2],
    [2, 1],
    [1, -2],
    [2, -1],
    [1, 3],
    [3, 1],
    [1, -3],
    [3, -1],
    [3, 4],
    [4, 3],
    [3, -4],
    [4, -3],
    [2, 3],
    [3, 2],
    [2, -3],
    [3, -2],
    [1, 1],
    [1, -1],
    [2, 2],
    [2, -2],
  ];
  for (const bx of XY)
    for (const by of XY)
      for (const [u, v] of DIRS) {
        const [cx, cy] = [bx + u, by + v];
        if (Math.abs(cx) > 6 || Math.abs(cy) > 6) continue;
        if (origin) yield [0, 0, bx, by, cx, cy];
        else
          for (const ax of XY)
            for (const ay of XY) if (ax || ay) yield [ax, ay, bx, by, cx, cy];
      }
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= [
    ...pick(
      [...candidates(true)].filter((a) => !bad(...a)),
      `${KEY}:원점`,
      1500,
    ),
    ...pick(
      [...candidates(false)].filter((a) => !bad(...a)),
      `${KEY}:아님`,
      1500,
    ),
  ]);

export const triangleArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "꼭짓점의 좌표로 구하는 삼각형의 넓이",
  ability: "calculation",
  plan: "변 BC 를 밑변으로 그 길이와 직선 BC 의 방정식을 구하고, 점 A 와 직선 BC 사이의 거리를 높이로 하여 넓이를 구한다.",
  why: "두 점 사이의 거리로 밑변을, 점과 직선 사이의 거리로 높이를 한 번씩 구한다.",
  concepts: [1, 4],
  pre: [],
  bundle: "삼각형의 넓이",
  prompt: `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 넓이를 구하시오.`,
  args: [],
  more: {
    domain:
      "꼭짓점은 -6 ~ 6 의 정수, 변 BC 의 방향은 (1, 2) · (1, 3) · (3, 4) · (2, 3) · (1, 1) · (2, 2) 와 그 대칭",
    when: "세 점이 한 직선 위에 있지 않고, 좌표축에 나란한 변이 없다.",
    branch: BRANCH.join(" / "),
    load: "밑변의 길이와 높이는 p√s/t 꼴(s 는 1 · 2 · 5 · 10 · 13) · 넓이 30 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`area:${solve(...a).area}:${solve(...a).m}`],
    same: (...a) => {
      const s = solve(...a);
      const sides = [sq(s.A, s.B), sq(s.B, s.C), sq(s.C, s.A)].sort(
        (u, v) => u - v,
      );
      return [`tri:${sides.join(",")}`];
    },
    count: 10,
    drop: (...a) => `$${ft(solve(...a).area * 2)}$`,
    audit(...a) {
      const s = solve(...a);
      // 다른 길: 밑변 × 높이 ÷ 2 를 소수로 다시
      const v = (Math.sqrt(s.m) * (Math.abs(s.h.N) / Math.sqrt(s.h.S))) / 2;
      return close(v, s.area) ? false : "밑변 × 높이 ÷ 2 가 넓이와 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const s = solve(...a);
    const [ax, ay, bx, by, cx, cy] = a;
    const { L, base, h, area } = s;
    const mslope = -L[0] / L[1];
    return scrub({
      branch: BRANCH[ax === 0 && ay === 0 ? 0 : 1],
      slots: [ax, ay, bx, by, cx, cy].map(ft),
      answer: `$${ft(area)}$`,
      steps: [
        `변 $${P("BC")}$를 밑변으로 하면 $\\overline{${P("BC")}}=\\sqrt{${wrs(cx - bx)}^2+${wrs(cy - by)}^2}=${rad(base)}$이다.`,
        `직선 $${P("BC")}$의 기울기는 $${ft(mslope)}$이므로 그 방정식을 정리하면 $${lineText(L)}=0$이다.`,
        `높이는 점 $${P("A")}$와 직선 $${P("BC")}$ 사이의 거리 $${distChain(L, s.A)}$이다.`,
        `따라서 넓이는 $\\dfrac{1}{2}\\times ${rad(base)}\\times ${rad(h)}=${ft(area)}$이다.`,
      ],
    });
  },
  check([ax, ay, bx, by, cx, cy]) {
    const [A, B, C] = [
      [num(ax), num(ay)],
      [num(bx), num(by)],
      [num(cx), num(cy)],
    ];
    // 다른 길(검산 안에서만): 두 변의 좌표의 차로 넓이의 두 배를 구한다.
    const twice = B[0]
      .sub(A[0])
      .mul(C[1].sub(A[1]))
      .sub(C[0].sub(A[0]).mul(B[1].sub(A[1])));
    const v = twice.n < BigInt(0) ? twice.neg() : twice;
    return res(R(v.div(q(2))));
  },
});
/** 차의 글(음수는 괄호) */
const wrs = (v: number) => (v < 0 ? `(${ft(v)})` : ft(v));
