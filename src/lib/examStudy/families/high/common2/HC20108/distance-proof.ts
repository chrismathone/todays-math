/**
 * 8-4 점과 직선 사이의 거리 — 과정 (응용 · 서술형 · 그림 없음). 설계 §2. 직선을 먼저 세우므로 응용(재검토 HC20108a-4).
 *
 * 묶음 «거리의 공식». 8-2 의 «두 점» 갈래와 판단이 같아 과정(직선 세우기 · 한쪽으로 모으기 · 공식 · 유리화)을 채점한다.
 * 갈래: a²+b² 가 제곱수(유리화가 없다) / 아님(유리화한다).
 * 막을 오해: 기울기를 x좌표의 차 / y좌표의 차로 뒤집음(첫 기준의 잦은 오류) · 분모의 제곱근을 빠뜨림(둘째 기준). 두 오해의 답이
 * 모든 문항에서 정답과 다르다(`test`).
 * 같은 수: `pnKey`(8-1 · 8-2 와 함께) — 같은 배치는 차시 전체에서 하나만.
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import {
  DIST_NORMALS,
  P,
  SLIP,
  close,
  dist,
  distChain,
  ft,
  lineText,
  pick,
  pnKey,
  pointSlope,
  pointSlopeText,
  rad,
  sameRad,
  scrub,
  signSlips,
  span,
  through,
  tidy,
} from "./kit";
import { num, qdist, qlineSum, qthrough } from "./read";

const KEY = "distance-proof";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number,
];
const BRANCH = ["유리화가 없음", "유리화함"] as const;

function solve(...[ax, ay, bx, by, px, py]: Args) {
  const A: Pt = [ax, ay];
  const B: Pt = [bx, by];
  const C: Pt = [px, py];
  const L = through(A, B);
  const m = (by - ay) / (bx - ax);
  const d = dist(L, C);
  const inv = (bx - ax) / (by - ay);
  const wrongLine = pointSlope(A, inv);
  const wrongD = dist(wrongLine, C);
  const noRoot = SLIP.noRoot(d.N, d.S);
  return { A, B, C, L, m, d, inv, wrongLine, wrongD, noRoot };
}

function bad(...a: Args): string | false {
  const [ax, ay, bx, by] = a;
  if (ax === bx || ay === by) return "두 점을 지나는 직선이 좌표축에 나란하다";
  const s = solve(...a);
  const { d, C } = s;
  if (close(d.c, 0)) return "점이 직선 위에 있다";
  if (!tidy(d) || d.c * Math.sqrt(d.s) > 9)
    return "거리의 꼴이 깔끔하지 않거나 크다";
  if (close(Math.abs(s.m), 1)) return "기울기가 ±1 이라 뒤집어도 같다";
  if (sameRad(s.wrongD, d)) return "기울기를 뒤집어도 정답이다";
  if (sameRad(s.noRoot, d)) return "제곱근을 빠뜨려도 정답이다";
  if (signSlips(s.L, C).some((r) => sameRad(r, d)))
    return "부호 하나를 바꾸어도 정답이다";
  if (s.L.some((v) => Math.abs(v) > 20)) return "직선의 계수가 크다";
  if ((C[0] === ax && C[1] === ay) || (C[0] === bx && C[1] === by))
    return "점이 주어진 점과 같다";
  return false;
}

function* candidates(): Generator<Args> {
  const XY = span(-4, 4);
  for (const ax of XY)
    for (const ay of XY)
      for (const [u, v] of DIST_NORMALS)
        for (const t of [1, 2]) {
          const [bx, by] = [ax + t * v, ay - t * u];
          if (Math.abs(bx) > 6 || Math.abs(by) > 6) continue;
          for (const px of XY)
            for (const py of XY) yield [ax, ay, bx, by, px, py];
        }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const sq = (a: Args) => solve(...a).d.s === 1;
  return (pool = [
    ...pick(ok.filter(sq), `${KEY}:제곱수`, 1500),
    ...pick(
      ok.filter((a) => !sq(a)),
      `${KEY}:유리화`,
      1500,
    ),
  ]);
};
const wrp = (v: number) => (v < 0 ? `(${ft(v)})` : ft(v));

export const distanceProof = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "두 점을 지나는 직선과 점 사이의 거리 — 과정",
  ability: "calculation",
  plan: "두 점을 지나는 직선의 방정식을 세워 한쪽으로 모은 뒤, 점과 직선 사이의 거리의 공식에 넣고 분모를 유리화한다.",
  why: "직선의 방정식을 세우는 한 걸음 뒤에 거리의 공식을 한 번 쓴다.",
  concepts: [1],
  pre: [],
  bundle: "거리의 공식",
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$을 지나는 직선과 점 $${P("C")}(@, @)$ 사이의 거리를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "두 점은 -4 ~ 6 의 정수(직선의 법선이 a²+b² = 2 · 5 · 10 · 13 · 25 · 169), 점 C 는 -4 ~ 4 의 정수",
    when: "두 점을 지나는 직선은 좌표축에 나란하지 않고 기울기가 ±1 이 아니다. 점 C 는 직선 위에 있지 않다.",
    branch: BRANCH.join(" / "),
    load: "거리는 p√s/t 꼴(t 는 10 이하) · 9 이하, 직선의 계수 20 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`L:${lineText(solve(...a).L)}`],
    same: (...a) => {
      const s = solve(...a);
      return [pnKey(s.L, s.C)];
    },
    count: 8,
    drop: (...a) => `$${rad(solve(...a).noRoot)}$`,
    audit(...a) {
      const s = solve(...a);
      // 다른 길: 직선의 두 점에서 C 까지의 넓이(평행사변형의 넓이 ÷ 밑변)로 거리를 다시 구한다.
      const [ax, ay, bx, by, px, py] = a;
      const cross = Math.abs((bx - ax) * (py - ay) - (by - ay) * (px - ax));
      const v = cross / Math.hypot(bx - ax, by - ay);
      return close(v, s.d.c * Math.sqrt(s.d.s))
        ? false
        : "다른 길로 구한 거리와 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [ax, ay, bx, by, px, py] = a;
    const s = solve(...a);
    const { L, m, d, C } = s;
    const lt = lineText(L);
    const ct = `(${ft(px)}, ${ft(py)})`;
    const C1: Marked = [
      `직선 $${P("AB")}$의 기울기는 $\\dfrac{${ft(by)}-${wrp(ay)}}{${ft(bx)}-${wrp(ax)}}=${ft(m)}$이므로 직선은 $${pointSlopeText([ax, ay], m)}$, 곧 $${lt}=0$이다.`,
      "기울기를 바르게 구했으나 직선의 방정식을 세우지 못했거나, 정리하면서 계수나 상수항 하나를 틀렸다.",
      `두 점을 지나는 직선의 방정식 $(y-${wrp(ay)})(${ft(bx)}-${wrp(ax)})=(${ft(by)}-${wrp(ay)})(x-${wrp(ax)})$을 정리하거나 점 $${P("B")}$를 써서 세워도 같은 직선 $${lt}=0$이므로 만점이다. 직선의 방정식 없이 삼각형 $${P("ABC")}$의 넓이와 $\\overline{${P("AB")}}$의 길이를 바르게 구했으면 만점이다.`,
      `기울기를 $x$좌표의 차를 $y$좌표의 차로 나눈 $${ft(s.inv)}$로 놓으면 직선 $${lineText(s.wrongLine)}=0$을 얻는다. 이 답안은 이 기준에서 $0$점이고, 그 직선으로 다음 기준을 바르게 계산했으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
      undefined,
      { evidence: `기울기 $${ft(m)}$, 직선 $${lt}=0$` },
    ];
    const C2: Marked = [
      `점 $${P("C")}${ct}$와 직선 $${lt}=0$ 사이의 거리는 $${distChain(L, C)}$이다.`,
      "공식에 넣었으나 분자의 부호나 분모의 계산 하나를 틀렸다.",
      `점 $${P("C")}$에서 직선에 내린 수선의 발을 구해 두 점 사이의 거리로 구해도 값이 같으면 만점이다. 삼각형 $${P("ABC")}$의 넓이의 $2$배를 $\\overline{${P("AB")}}$의 길이로 나누어 구해도 만점이다.`,
      `분모의 $\\sqrt{${d.S}}$ 대신 $${d.S}$로 나누면 $${rad(s.noRoot)}$을 얻는다. 이 답안은 이 기준에서 부분 점수를 받고, 답의 기준은 $0$점이다.`,
      undefined,
      { evidence: `$${distChain(L, C)}$` },
    ];
    return scrub({
      branch: BRANCH[d.s === 1 ? 0 : 1],
      slots: [ax, ay, bx, by, px, py].map(ft),
      answer: `$${rad(d)}$`,
      steps: [
        `두 점을 지나는 직선의 방정식을 $ax+by+c=0$ 꼴로 정리한 뒤 점과 직선 사이의 거리의 공식을 쓴다.`,
        C1,
        C2,
        d.s === 1
          ? `분모 $\\sqrt{${d.S}}=${Math.round(Math.sqrt(d.S))}$이 자연수이므로 유리화할 것이 없다.`
          : `분모의 $\\sqrt{${d.S}}$를 유리화하여 $${rad(d)}$로 나타낸다.`,
        `따라서 구하는 거리는 $${rad(d)}$이다.`,
      ],
    });
  },
  check([ax, ay, bx, by, px, py]) {
    const A = [num(ax), num(ay)] as const;
    const B = [num(bx), num(by)] as const;
    const L = qthrough(A, B);

    const ans = qdist(L, [num(px), num(py)]);
    return res(ans, [qlineSum(L)], [ans]);
  },
});
