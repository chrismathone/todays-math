/**
 * 8-2 직선을 먼저 정한 뒤 점과의 거리 (응용 · 단답형 · 그림 없음). 설계 §2. 직선을 먼저 세우므로 응용(재검토 HC20108a-4).
 *
 * 묶음 «거리의 공식». 8-1 과 주어진 것이 다르다(직선의 식 대신 두 점 · 두 절편 · 한 점과 기울기). 판단 하나: 직선의 방정식을
 * 세워 한쪽으로 모은 뒤 공식.
 * 갈래: 두 점 / 두 절편 / 한 점과 기울기.
 * 막을 오해: 직선을 세울 때의 실수 — 두 점이면 기울기를 x좌표의 차 / y좌표의 차로 뒤집음, 두 절편이면 x/q+y/p=1 로 맞바꿈, 한 점과
 * 기울기면 y−y₁=m(x+x₁) 로 부호를 바꿈. 모든 문항에서 그 직선과의 거리가 정답과 다르다(`test` · `drop`). 계수나 좌표 하나의
 * 부호를 바꾼 거리 · 제곱근을 빠뜨린 값도 정답과 다르다.
 * 같은 수: `pnKey`(직선과 점의 배치 — 8-1 과 함께).
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  DIST_NORMALS,
  SLIP,
  close,
  dist,
  distChain,
  ft,
  lineText,
  norm,
  pick,
  pnKey,
  pointSlope,
  pointSlopeText,
  rad,
  radVal,
  sameRad,
  scrub,
  signSlips,
  span,
  through,
  tidy,
  type Line,
  type Rad,
} from "./kit";
import { num, qdist, qthrough } from "./read";

const KEY = "line-then-distance";
/** kind 0: 두 점 (x1,y1) (x2,y2) · 1: x절편 x1, y절편 y1 · 2: 점 (x1,y1) 과 기울기 x2/y2 */
type Args = [
  kind: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  px: number,
  py: number,
];
const BRANCH = ["두 점", "두 절편", "한 점과 기울기"] as const;

function lineOfArgs(...[kind, x1, y1, x2, y2]: Args): Line {
  if (kind === 0) return through([x1, y1], [x2, y2]);
  if (kind === 1) return norm([y1, x1, -x1 * y1]);
  return pointSlope([x1, y1], x2 / y2);
}
/** 막을 오해대로 세운 직선 */
function slipLine(...[kind, x1, y1, x2, y2]: Args): Line | null {
  if (kind === 0) {
    if (close(y1, y2)) return null;
    const m = (x2 - x1) / (y2 - y1);
    return pointSlope([x1, y1], m);
  }
  if (kind === 1) return norm([x1, y1, -x1 * y1]);
  return norm([x2 / y2, -1, y1 + (x2 / y2) * x1]);
}

function solve(...a: Args) {
  const L = lineOfArgs(...a);
  const P: Pt = [a[5], a[6]];
  const d = dist(L, P);
  const wrongLine = slipLine(...a);
  const miss: Rad | null = wrongLine ? dist(wrongLine, P) : null;
  return { L, P, d, miss, wrongLine };
}

function bad(...a: Args): string | false {
  const [kind, x1, y1, x2, y2] = a;
  if (kind === 0 && (close(x1, x2) || close(y1, y2)))
    return "두 점을 지나는 직선이 좌표축에 나란하다";
  if (kind === 0 && x1 === y1 && x2 === y2) return "두 점이 y=x 위에 있다";
  const s = solve(...a);
  const { d, P, L } = s;
  if (close(d.c, 0)) return "점이 직선 위에 있다";
  if (!tidy(d) || radVal(d) > 9) return "거리의 꼴이 깔끔하지 않거나 크다";
  if (L.some((v) => Math.abs(v) > 20)) return "직선의 계수가 크다";
  if (!s.miss || sameRad(s.miss, d))
    return "막을 오해대로 세운 직선과의 거리도 정답이다";
  if (sameRad(SLIP.noRoot(d.N, d.S), d)) return "제곱근을 빠뜨려도 정답이다";
  if (signSlips(L, P).some((r) => sameRad(r, d)))
    return "부호 하나를 바꾸어도 정답이다";
  if (kind === 1 && close(x1, y1)) return "두 절편이 같아 맞바꾸어도 같다";
  if (kind === 0 && (samePt(P, [x1, y1]) || samePt(P, [x2, y2])))
    return "점이 주어진 점과 같다";
  return false;
}
const samePt = (p: Pt, q: Pt) => close(p[0], q[0]) && close(p[1], q[1]);

function* candidates(kind: number): Generator<Args> {
  const XY = span(-4, 4);
  const P = span(-4, 4);
  if (kind === 0) {
    for (const x1 of XY)
      for (const y1 of XY)
        for (const [u, v] of DIST_NORMALS) {
          // 방향 (v, −u) 의 한 걸음 · 두 걸음
          for (const t of [1, 2]) {
            const [x2, y2] = [x1 + t * v, y1 - t * u];
            if (Math.abs(x2) > 6 || Math.abs(y2) > 6) continue;
            for (const px of P)
              for (const py of P) yield [0, x1, y1, x2, y2, px, py];
          }
        }
  } else if (kind === 1) {
    const I = span(-6, 6).filter((v) => v);
    for (const p of I)
      for (const q of I)
        for (const px of P) for (const py of P) yield [1, p, q, 0, 1, px, py];
  } else {
    const M: [number, number][] = [
      [2, 1],
      [-2, 1],
      [3, 1],
      [-3, 1],
      [1, 2],
      [-1, 2],
      [1, 3],
      [-1, 3],
      [3, 4],
      [-3, 4],
      [4, 3],
      [-4, 3],
    ];
    for (const x1 of XY)
      for (const y1 of XY)
        for (const [mn, md] of M)
          for (const px of P)
            for (const py of P) yield [2, x1, y1, mn, md, px, py];
  }
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= [0, 1, 2].flatMap((k) =>
    pick(
      [...candidates(k)].filter((a) => !bad(...a)),
      `${KEY}:${k}`,
      1000,
    ),
  ));

export const lineThenDistance = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "직선을 먼저 정한 뒤 점과 직선 사이의 거리",
  ability: "calculation",
  plan: "주어진 조건으로 직선의 방정식을 세워 한쪽으로 모은 뒤, 점과 직선 사이의 거리의 공식에 넣는다.",
  why: "직선의 방정식을 세우는 한 걸음 뒤에 거리의 공식을 한 번 쓴다.",
  concepts: [1],
  pre: [],
  bundle: "거리의 공식",
  prompt: [
    `두 점 $(@, @)$, $(@, @)$을 지나는 직선과 점 $(@, @)$ 사이의 거리를 구하시오.`,
    `$x$절편이 $@$, $y$절편이 $@$인 직선과 점 $(@, @)$ 사이의 거리를 구하시오.`,
    `점 $(@, @)$을 지나고 기울기가 $@$인 직선과 점 $(@, @)$ 사이의 거리를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "두 점 · 지나는 점은 -4 ~ 6 의 정수, 절편은 0 이 아닌 -6 ~ 6, 기울기는 ±2 · ±3 · ±1/2 · ±1/3 · ±3/4 · ±4/3, 거리를 잴 점은 -4 ~ 4 의 정수",
    when: "두 점을 지나는 직선은 좌표축에 나란하지 않다. 점은 직선 위에 있지 않다.",
    branch: BRANCH.join(" / "),
    load: "거리는 p√s/t 꼴(s 는 1 · 2 · 5 · 10 · 13, t 는 10 이하) · 9 이하, 직선의 계수 20 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => {
      const s = solve(...a);
      return [`L:${lineText(s.L)}`];
    },
    same: (...a) => {
      const s = solve(...a);
      return [pnKey(s.L, s.P)];
    },
    count: 10,
    drop: (...a) => `$${rad(solve(...a).miss!)}$`,
  },
  make(...a) {
    const s = solve(...a);
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [kind, x1, y1, x2, y2, px, py] = a;
    const { L, P, d } = s;
    const m = -L[0] / L[1];
    const first =
      kind === 0
        ? `두 점을 지나는 직선의 기울기는 $\\dfrac{${ft(y2)}-${wrp(y1)}}{${ft(x2)}-${wrp(x1)}}=${ft(m)}$이므로 직선은 $${pointSlopeText([x1, y1], m)}$, 곧 $${lineText(L)}=0$이다.`
        : kind === 1
          ? `직선은 $\\dfrac{x}{${ft(x1)}}+\\dfrac{y}{${ft(y1)}}=1$이고, 양변에 $${ft(x1 * y1)}$을 곱해 정리하면 $${lineText(L)}=0$이다.`
          : `직선은 $${pointSlopeText([x1, y1], x2 / y2)}$, 곧 $${lineText(L)}=0$이다.`;
    const slots =
      kind === 0
        ? [x1, y1, x2, y2, px, py]
        : kind === 1
          ? [x1, y1, px, py]
          : [x1, y1, ft(x2 / y2), px, py];
    return scrub({
      branch: BRANCH[kind],
      form: kind,
      slots: slots.map((v) => (typeof v === "number" ? ft(v) : v)),
      answer: `$${rad(d)}$`,
      steps: [
        first,
        `점 $(${ft(P[0])}, ${ft(P[1])})$과 이 직선 사이의 거리는 $${distChain(L, P)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const v = slots.map(num);
    let L;
    let P;
    if (form === 0) {
      L = qthrough([v[0], v[1]], [v[2], v[3]]);
      P = [v[4], v[5]] as const;
    } else if (form === 1) {
      // x/p + y/q = 1 → qx + py − pq = 0
      L = [v[1], v[0], v[0].mul(v[1]).neg()] as const;
      P = [v[2], v[3]] as const;
    } else {
      // y − y₁ = m(x − x₁) → mx − y + (y₁ − m x₁) = 0
      L = [
        v[2],
        v[0].sub(v[0]).sub(num("1")),
        v[1].sub(v[2].mul(v[0])),
      ] as const;
      P = [v[3], v[4]] as const;
    }
    return res(qdist(L, P));
  },
});
/** 빼는 자리의 수(음수는 괄호) */
const wrp = (v: number) => (v < 0 ? `(${ft(v)})` : ft(v));
