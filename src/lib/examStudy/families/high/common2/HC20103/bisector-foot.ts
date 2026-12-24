/**
 * 3-9 각의 이등분선이 대변과 만나는 점 (응용 · 객관식 · 그림 ○ 삼각형). 설계 §7.3(원 #10 · 12 · 16 · 27 · 33).
 *
 * 묶음 R «각의 이등분선과 내분점»의 첫 유형. 판단 둘: 삼각형의 내각의 이등분선의 성질로 BD:DC = AB:AC(중2), 두 변의 길이는
 * 두 점 사이의 거리(피타고라스 정리). 그다음 점 D 는 선분 BC 를 그 비로 내분하는 점이다.
 * 두 변의 길이는 근호여도 되고(√10 과 2√10), 그 비만 유리수이다 — 길이가 자연수인 것만 쓰면 모양이 여섯뿐이었다.
 * 갈래: AB 가 AC 보다 짧다 / 길다(내분의 비의 앞 수가 작은가 · 큰가).
 * 그림에는 이등분선과 점 D 를 그리지 않는다 — 그리면 D 의 자리를 눈으로 어림해 보기를 지운다.
 *
 * 같은 수: 꼭짓점 A 를 앞에 둔 삼각형의 모양(`bisKey` — B, C 맞바꿈 · 대칭 · 평행이동 · 배수).
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  alignedWithA,
  BIS_WHY,
  P,
  ratioText,
  bent,
  bisKey,
  dist2,
  distText,
  drawnOf,
  figure,
  shows,
  foot,
  ft,
  lengthRatio,
  LEGS,
  pick,
  R_AT,
  roomy,
  scatter,
  seg,
  wr,
  xy,
} from "./kit";

const KEY = "bisector-foot";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];
const A_AT = R_AT;
const ptsOf = (...a: Args): [Pt, Pt, Pt] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
];
const pair = (p: readonly number[]) => `$${xy(p[0], p[1])}$`;
const integral = (p: readonly number[]) => p.every((v) => Number.isInteger(v));
/** 선분 BC 를 s:t 로 내분하는 점 */
const cutBC = (B: Pt, C: Pt, s: number, t: number): Pt => [
  (t * B[0] + s * C[0]) / (s + t),
  (t * B[1] + s * C[1]) / (s + t),
];

/** 오답마다 값 · 까닭 · 다른 길로 같은 잘못을 따라간 값 */
function slips(...a: Args) {
  const [A, B, C] = ptsOf(...a);
  const [m, k] = lengthRatio(A, B, C)!;
  const [s, t] = [dist2(A, B), dist2(A, C)];
  const along = (r: number): Pt => [
    B[0] + (C[0] - B[0]) * r,
    B[1] + (C[1] - B[1]) * r,
  ];
  const d = foot(A, B, C);
  return [
    {
      v: cutBC(B, C, k, m),
      why: `$${seg("BD")}:${seg("DC")}$를 $${seg("AC")}:${seg("AB")}=${k}:${m}$로 거꾸로 놓고 내분했다.`,
      again: along(k / (m + k)),
    },
    {
      v: [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2] as Pt,
      why: `각의 이등분선이 변 $${seg("BC")}$를 이등분한다고 보아 변 $${seg("BC")}$의 중점을 구했다.`,
      again: along(1 / 2),
    },
    {
      v: cutBC(B, C, s, t),
      why: `두 변의 길이 대신 그 제곱 $${seg("AB")}^2=${s}$, $${seg("AC")}^2=${t}$의 비로 내분했다.`,
      again: along(s / (s + t)),
    },
    {
      v: [k * B[0] + m * C[0], k * B[1] + m * C[1]] as Pt,
      why: `내분점의 공식에서 분자 $${m}\\times ${wr(C[0])}+${k}\\times ${wr(B[0])}$, $${m}\\times ${wr(C[1])}+${k}\\times ${wr(B[1])}$를 $${m}+${k}$로 나누지 않았다.`,
      again: [
        (m + k) * along(m / (m + k))[0],
        (m + k) * along(m / (m + k))[1],
      ] as Pt,
    },
    {
      v: [d[1], d[0]] as Pt,
      why: "점 $\\mathrm{D}$의 $x$좌표와 $y$좌표를 바꾸어 적었다.",
      again: [along(m / (m + k))[1], along(m / (m + k))[0]] as Pt,
    },
  ];
}
/** 두 끝점 B, C 가 만드는 직사각형 안(경계 포함, 두 끝점은 빼고) — 재검토 가의 «선분 위» */
const within = (B: Pt, C: Pt, v: Pt) =>
  !(v[0] === B[0] && v[1] === B[1]) &&
  !(v[0] === C[0] && v[1] === C[1]) &&
  v[0] >= Math.min(B[0], C[0]) &&
  v[0] <= Math.max(B[0], C[0]) &&
  v[1] >= Math.min(B[1], C[1]) &&
  v[1] <= Math.max(B[1], C[1]);
/** 분모가 작은 수인가(보기에 쓸 만한 분수) */
const plain = (p: readonly number[]) =>
  p.every((v) => [1, 2, 3, 4, 5, 6, 7, 8, 9].some((d) => integral([v * d])));
/** 정답 · 정답과 부호만 다른 점(재검토 나)과 다르고 서로 다른 오답. 선분 위의 것을 앞에 둔다(재검토 가). */
function distinct(...a: Args) {
  const [, B, C] = ptsOf(...a);
  const d = foot(...ptsOf(...a));
  const key = (p: readonly number[]) => p.map((v) => v.toFixed(6)).join(",");
  const seen = new Set<string>([key(d), key([-d[0], -d[1]])]);
  return slips(...a)
    .filter((s) => {
      const t = key(s.v);
      return plain(s.v) && !seen.has(t) && !!seen.add(t);
    })
    .sort((x, y) => Number(within(B, C, y.v)) - Number(within(B, C, x.v)));
}

function bad(...a: Args): string | false {
  const [A, B, C] = ptsOf(...a);
  if ([B, C].some((t) => t.some((v) => Math.abs(v) > 10))) return "좌표가 멀다";
  const r = lengthRatio(A, B, C);
  if (!r) return "두 변의 길이의 비가 유리수가 아니다";
  const [m, k] = r;
  if (m === k) return "이등변삼각형이라 중점과 같다";
  if (m + k > 9) return "비가 크다";
  if (!roomy(A, B, C)) return "점이 축에 붙는다";
  if (!bent(A, B, C)) return "세 점이 한 직선 위에 있다";
  if (B[0] === C[0] || B[1] === C[1]) return "변 BC 가 축에 나란하다";
  if (B[0] === -C[0] && B[1] === -C[1])
    return "B, C 가 원점에 대해 맞선다(재검토 나)";
  const d = foot(A, B, C);
  // 점 D 의 좌표는 분수여도 된다(k·u + m·v 가 m+n 의 배수인 모양은 좌표 ±10 안에 하나뿐이었다). 둘 다 분수인 것만 뺀다.
  if (!d.some((v) => Number.isInteger(v)))
    return "점 D 의 두 좌표가 모두 분수이다";
  if (d[0] === d[1]) return "D 의 두 좌표가 같다";
  if (alignedWithA(A, d))
    return "점 D 가 A 와 x좌표나 y좌표가 같다(재검토 3회차 2)";
  if (Math.abs(C[0] - B[0]) === m + k && Math.abs(C[1] - B[1]) === m + k)
    return "두 좌표의 차가 모두 비의 합이다(재검토 1)";
  const w = distinct(...a);
  if (w.length < 4) return "서로 다른 오답이 넷이 안 된다";
  if (w.filter((s) => within(B, C, s.v)).length < 2)
    return "정답을 넣어 선분 위의 보기가 셋이 안 된다(재검토 가)";
  return false;
}

export const bisectorFoot = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "각의 이등분선이 대변과 만나는 점",
  ability: "problem_solving",
  plan: "두 점 사이의 거리로 AB, AC 를 구하고, 삼각형의 내각의 이등분선의 성질로 BD:DC = AB:AC 를 세운 뒤 점 D 를 선분 BC 의 내분점으로 구한다.",
  why: "중학교의 각의 이등분선의 성질이 내분의 비를 주고, 그 비를 좌표의 내분점 공식에 넣는다. 비를 정하는 데 두 점 사이의 거리가 든다.",
  concepts: [4],
  pre: ["m2-07-02-c2", "m2-08-01-c1"],
  bundle: "각의 이등분선과 내분점",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $\\angle ${P("A")}$의 이등분선이 변 $${seg("BC")}$와 만나는 점을 $${P("D")}$라 할 때, 점 $${P("D")}$의 좌표는?`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 2 이상 10 이하의 정수, 두 변 AB, AC 의 길이의 비는 합이 9 이하인 자연수의 비",
    when: "AB ≠ AC(같으면 D 가 BC 의 중점). 점 D 의 두 좌표가 다르고 적어도 하나는 정수이며, D 는 A 와 x좌표도 y좌표도 다르다. 변 BC 가 축에 나란하지 않다. 정답을 넣어 보기 셋 이상이 선분 BC 위(두 끝점이 만드는 직사각형 안)에 있고, 정답과 부호만 다른 보기는 쓰지 않는다.",
    branch: "AB 가 AC 보다 짧다 / AB 가 AC 보다 길다",
    load: "좌표의 절댓값 10 이하, 비의 합 9 이하",
    each: () => {
      const out: Args[] = [];
      for (const A of A_AT)
        for (const u of LEGS)
          for (const v of LEGS) {
            const a: Args = [
              A[0],
              A[1],
              A[0] + u[0],
              A[1] + u[1],
              A[0] + v[0],
              A[1] + v[1],
            ];
            if (!bad(...a)) out.push(a);
          }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    // 같은 모양은 하나 · A 는 한 번만 · 두 점의 쌍도 한 번만(재검토 2회차 6)
    twin: (...a) => [bisKey(...ptsOf(...a)), ...scatter(ptsOf(...a))],
    same: (...a) => [bisKey(...ptsOf(...a))],
    count: 8,
    audit(...a) {
      const [A, B, C] = ptsOf(...a);
      const d = foot(A, B, C);
      // 정답을 다른 길(B 에서 C 쪽으로 BC 의 AB/(AB+AC) 만큼 — 길이를 실수로)로
      const [p, q] = [Math.sqrt(dist2(A, B)), Math.sqrt(dist2(A, C))];
      const e = [
        B[0] + ((C[0] - B[0]) * p) / (p + q),
        B[1] + ((C[1] - B[1]) * p) / (p + q),
      ];
      if (Math.abs(e[0] - d[0]) > 1e-9 || Math.abs(e[1] - d[1]) > 1e-9)
        return "정답을 다른 길로 구한 값과 다르다";
      for (const s of slips(...a))
        if (
          Math.abs(s.v[0] - s.again[0]) > 1e-9 ||
          Math.abs(s.v[1] - s.again[1]) > 1e-9
        )
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...a) {
    const [A, B, C] = ptsOf(...a);
    const [m, k] = lengthRatio(A, B, C)!;
    const d = foot(A, B, C);
    const at = (s: number, t: number) =>
      `\\dfrac{${m}\\times ${wr(t)}+${k}\\times ${wr(s)}}{${m}+${k}}`;
    const wrong: Wrong[] = distinct(...a).map((s) => [pair(s.v), s.why]);
    const ab = distText(A, B);
    const ac = distText(A, C);
    const last = (t: string) => t.split("=").at(-1)!;
    return {
      branch: m < k ? "AB 가 AC 보다 짧다" : "AB 가 AC 보다 길다",
      slots: [...A, ...B, ...C],
      answer: pair(d),
      steps: [
        BIS_WHY,
        `$${seg("AB")}=${ab}$, $${seg("AC")}=${ac}$이므로 $${seg("BD")}:${seg("DC")}=${ratioText(last(ab), last(ac), m, k)}$이고, 점 $${P("D")}$는 선분 $${seg("BC")}$를 $${m}:${k}$로 내분하는 점이다.`,
        `점 $${P("D")}$의 $x$좌표는 $${at(B[0], C[0])}=${ft(d[0])}$, $y$좌표는 $${at(B[1], C[1])}=${ft(d[1])}$이다.`,
        `따라서 점 $${P("D")}$의 좌표는 $${xy(d[0], d[1])}$이다.`,
      ],
      wrong,
      figure: figure({
        dots: [
          { at: A, name: "A" },
          { at: B, name: "B" },
          { at: C, name: "C" },
        ],
        polygons: [[A, B, C]],
      }),
    };
  },
  check(slots, _form, _choices, g) {
    const s = slots.map(int);
    const [A, B, C]: Pt[] = [
      [s[0], s[1]],
      [s[2], s[3]],
      [s[4], s[5]],
    ];
    need(
      (B[0] - A[0]) * (C[1] - A[1]) !== (B[1] - A[1]) * (C[0] - A[0]),
      "세 점이 한 직선 위에 있습니다.",
    );
    need(
      shows(g, [
        { at: A, name: "A" },
        { at: B, name: "B" },
        { at: C, name: "C" },
      ]),
      "그림에 세 꼭짓점이 없습니다.",
    );
    // 다른 길: B 에서 C 쪽으로 BC 의 AB/(AB+AC) 만큼 간다(길이를 실수로 구해 마지막에 정수로 맞춘다).
    const [p, q] = [
      Math.hypot(B[0] - A[0], B[1] - A[1]),
      Math.hypot(C[0] - A[0], C[1] - A[1]),
    ];
    const D = [
      B[0] + ((C[0] - B[0]) * p) / (p + q),
      B[1] + ((C[1] - B[1]) * p) / (p + q),
    ];
    return withGraph(
      res(`$${xy(D[0], D[1])}$`),
      drawnOf({
        dots: [
          { at: A, name: "A" },
          { at: B, name: "B" },
          { at: C, name: "C" },
        ],
        polygons: [[A, B, C]],
      }),
    );
  },
});
