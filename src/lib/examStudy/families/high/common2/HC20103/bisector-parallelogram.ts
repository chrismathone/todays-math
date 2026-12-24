/**
 * 3-28 각의 이등분선과 평행사변형 (심화상 · 서술형 · 그림 ○ 세 꼭짓점과 두 변). 설계 §10.2(원 #40).
 *
 * 묶음 R «각의 이등분선과 내분점». 더해지는 판단: 평행사변형의 두 대각선의 중점이 같다는 것으로 넷째 꼭짓점 D 를 먼저
 * 구하고, 삼각형 ABD 에서 ∠A 의 이등분선의 성질 BE:ED = AB:AD 를 쓴다. `drop` 은 D 를 구하지 않고 삼각형 ABC 에서
 * ∠A 의 이등분선이 변 BC 와 만나는 점을 답한 것이다.
 * 갈래: 마름모이다(AB = AD — 대각선 AC 가 ∠A 를 이등분해 E 는 두 대각선의 교점) / 마름모가 아니다.
 * 그림에는 D, E 를 그리지 않는다(D 의 좌표가 축의 수로 보인다).
 */
import { int, n, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  alignedWithA,
  bisKey,
  bisWhy,
  bent,
  dist2,
  drawnOf,
  figure,
  foot,
  ft,
  gcd,
  lengthRatio,
  LEGS,
  lenText,
  P,
  pick,
  R_AT,
  ratioText,
  roomy,
  scatter,
  seg,
  shows,
  wr,
  xy,
} from "./kit";

const KEY = "bisector-parallelogram";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];
const ptsOf = (...a: readonly number[]): [Pt, Pt, Pt] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
];
const fourth = (A: Pt, B: Pt, C: Pt): Pt => [
  A[0] + C[0] - B[0],
  A[1] + C[1] - B[1],
];
const pair = (p: Pt) => `$${xy(p[0], p[1])}$`;
/** 선분 PQ 를 s:t 로 내분하는 점 */
const cutPQ = (p: Pt, q: Pt, s: number, t: number): Pt => [
  (t * p[0] + s * q[0]) / (s + t),
  (t * p[1] + s * q[1]) / (s + t),
];

function parts(A: Pt, B: Pt, C: Pt) {
  const D = fourth(A, B, C);
  const [m, k] = lengthRatio(A, B, D)!;
  const E = cutPQ(B, D, m, k);
  const [s, t] = [dist2(A, B), dist2(A, D)];
  return {
    D,
    m,
    k,
    E,
    s,
    t,
    rhombus: m === k,
    wrongD: [A[0] + B[0] - C[0], A[1] + B[1] - C[1]] as Pt,
    squared: cutPQ(B, D, s, t),
    // 마름모는 제곱의 비도 1:1 이라 그 실수가 답을 안 바꾼다 — 거리를 좌표의 차의 절댓값의 합으로 본 실수를 쓴다
    taxi: [
      Math.abs(B[0] - A[0]) + Math.abs(B[1] - A[1]),
      Math.abs(D[0] - A[0]) + Math.abs(D[1] - A[1]),
    ] as const,
    reversed: cutPQ(B, D, k, m),
    midBC: [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2] as Pt,
    undivided: [m * D[0] + k * B[0], m * D[1] + k * B[1]] as Pt,
  };
}

function bad(...a: Args): string | false {
  const [A, B, C] = ptsOf(...a);
  const D = fourth(A, B, C);
  const all = [A, B, C, D];
  if (all.some((t) => t.some((v) => Math.abs(v) > 10))) return "좌표가 멀다";
  if (!roomy(...all)) return "점이 축에 붙는다";
  if (!bent(A, B, C)) return "세 점이 한 직선 위에 있다";
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++) {
      const [p, q] = [all[i], all[j]];
      if (p[0] === -q[0] && p[1] === -q[1])
        return "두 꼭짓점이 원점에 대해 맞선다(재검토 나)";
    }
  // 그리는 두 변 AB, BC 가 축에 나란하면서 다른 축을 가로지르면 축의 수가 실선 위에 선다(3-27 과 같다)
  if (
    [
      [A, B],
      [B, C],
    ].some(
      ([p, q]) =>
        (p[1] === q[1] && p[0] * q[0] < 0) ||
        (p[0] === q[0] && p[1] * q[1] < 0),
    )
  )
    return "축에 나란한 변이 축을 가로지른다";
  if (dist2(A, B) < 4 || dist2(A, D) < 4) return "변이 짧다(꼭짓점이 붙는다)";
  const axial = (q: Pt) => q[0] === A[0] || q[1] === A[1];
  if (axial(B) && axial(D)) return "두 변 AB, AD 가 모두 축에 나란하다";
  const r = lengthRatio(A, B, D);
  if (!r) return "두 변 AB, AD 의 길이의 비가 유리수가 아니다";
  const [m, k] = r;
  if (m + k > 9) return "비가 크다";
  // 마름모이면서 직각이면 정사각형 — 대각선의 교점이 너무 쉽다
  const right =
    (B[0] - A[0]) * (D[0] - A[0]) + (B[1] - A[1]) * (D[1] - A[1]) === 0;
  if (m === k && right) return "정사각형이다";
  const p = parts(A, B, C);
  if (alignedWithA(A, p.E))
    return "점 E 가 A 와 x좌표나 y좌표가 같다(재검토 3회차 2)";
  if (p.E[0] === p.E[1]) return "점 E 의 두 좌표가 같다";
  return false;
}

export const bisectorParallelogram = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "각의 이등분선과 평행사변형",
  ability: "reasoning",
  plan: "평행사변형의 두 대각선의 중점이 같다는 것으로 꼭짓점 D 를 구하고, 두 점 사이의 거리로 AB, AD 를 구해 삼각형 ABD 에서 BE:ED = AB:AD 를 세운 뒤, 점 E 를 선분 BD 의 내분점으로 구한다.",
  why: "평행사변형의 성질로 빠진 꼭짓점을 먼저 정하고, 대각선 BD 를 밑변으로 하는 삼각형 ABD 를 찾아 각의 이등분선의 성질을 쓰는 판단이다. 마름모이면 대각선 AC 가 곧 ∠A 의 이등분선이다.",
  concepts: [4, 3],
  pre: ["m2-07-02-c2", "m2-08-01-c1"],
  bundle: "각의 이등분선과 내분점",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표와 두 변 AB, BC" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$에 대하여 사각형 $${P("ABCD")}$가 평행사변형일 때, $\\angle ${P("A")}$의 이등분선이 대각선 $${seg("BD")}$와 만나는 점을 $${P("E")}$라 하자. 점 $${P("E")}$의 좌표를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "세 꼭짓점과 넷째 꼭짓점 D 의 좌표는 절댓값 2 이상 10 이하의 정수, AB:AD 는 합이 9 이하인 자연수의 비",
    when: "정사각형은 뺀다. 두 변 AB, AD 는 길이가 2 이상이고 둘 다 축에 나란하지는 않다. 점 E 는 A 와 x좌표도 y좌표도 다르고 두 좌표가 다르다. 네 꼭짓점 가운데 두 점이 원점에 대해 맞서지 않는다. 그리는 두 변은 축을 가로지르지 않는다.",
    branch: "마름모이다 / 마름모가 아니다",
    load: "좌표의 절댓값 10 이하, 비의 합 9 이하",
    each: () => {
      const out: Args[] = [];
      for (const A of R_AT)
        for (const u of LEGS)
          for (const v of LEGS) {
            const a: Args = [
              A[0],
              A[1],
              A[0] + u[0],
              A[1] + u[1],
              A[0] + u[0] + v[0],
              A[1] + u[1] + v[1],
            ];
            if (!bad(...a)) out.push(a);
          }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    // 같은 모양은 하나 · A 는 한 번만 · 두 점의 쌍도 한 번만(재검토 2회차 6)
    twin: (...a) => [bisKey(...ptsOf(...a)), ...scatter(ptsOf(...a))],
    // 삼각형 ABD 가 3-9 ~ 3-11 · 3-27 의 삼각형과 같은 꼭짓점 A 에서 겹치지 않게
    same: (...a) => {
      const [A, B, C] = ptsOf(...a);
      return [bisKey(A, B, fourth(A, B, C))];
    },
    count: 6,
    // 꼭짓점 D 를 구하지 않고 삼각형 ABC 에서 변 BC 위의 이등분선의 발을 답한다.
    drop: (...a) => {
      const [A, B, C] = ptsOf(...a);
      const f = foot(A, B, C);
      return Number.isNaN(f[0]) ? pair(fourth(A, B, C)) : pair(f);
    },
    audit(...a) {
      const [A, B, C] = ptsOf(...a);
      const p = parts(A, B, C);
      // D: 두 대각선의 중점이 같다(실수로)
      const mid = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
      if (2 * mid[0] - B[0] !== p.D[0] || 2 * mid[1] - B[1] !== p.D[1])
        return "중점으로 구한 D 가 다르다";
      // E: 실수 길이로 B 에서 D 쪽으로 BD 의 AB/(AB+AD)
      const [ab, ad] = [Math.sqrt(p.s), Math.sqrt(p.t)];
      const e = [
        B[0] + ((p.D[0] - B[0]) * ab) / (ab + ad),
        B[1] + ((p.D[1] - B[1]) * ab) / (ab + ad),
      ];
      if (Math.abs(e[0] - p.E[0]) > 1e-9 || Math.abs(e[1] - p.E[1]) > 1e-9)
        return "점 E 를 다른 길로 구한 값과 다르다";
      // 마름모이면 E 는 AC 의 중점이다
      if (p.rhombus && (mid[0] !== p.E[0] || mid[1] !== p.E[1]))
        return "마름모인데 E 가 AC 의 중점이 아니다";
      // 오답대로 구한 점이 정답과 다르다
      const wrongs = [
        p.rhombus ? cutPQ(B, p.D, p.taxi[0], p.taxi[1]) : p.squared,
        p.rhombus ? p.midBC : p.reversed,
        p.undivided,
      ];
      for (const w of wrongs)
        if (Math.abs(w[0] - p.E[0]) < 1e-9 && Math.abs(w[1] - p.E[1]) < 1e-9)
          return "오답대로 구한 점이 정답과 같다";
      if (p.wrongD[0] === p.D[0] && p.wrongD[1] === p.D[1])
        return "잘못 구한 D 가 정답과 같다";
      return false;
    },
  },
  make(...a) {
    const [A, B, C] = ptsOf(...a);
    const p = parts(A, B, C);
    const { D, E, m, k } = p;
    const side = (name: string, q: Pt) => {
      const [dx, dy] = [q[0] - A[0], q[1] - A[1]];
      if (dx === 0 || dy === 0) {
        const [u, v] = dx === 0 ? [q[1], A[1]] : [q[0], A[0]];
        const d = Math.abs(dx + dy);
        return { text: `$${seg(name)}=|${ft(u)}-${wr(v)}|=${d}$`, len: `${d}` };
      }
      const s = dx * dx + dy * dy;
      const len = lenText(1, s);
      return {
        text: `$${seg(name)}^2=${wr(dx)}^2+${wr(dy)}^2=${s}$에서 $${seg(name)}=${len}$`,
        len,
      };
    };
    const ab = side("AB", B);
    const ad = side("AD", D);
    const at = (s: number, t: number) =>
      `\\dfrac{${m}\\times ${wr(t)}+${k}\\times ${wr(s)}}{${m}+${k}}`;
    const go = (s: number, t: number) =>
      `${ft(s)}+\\dfrac{${m}}{${m + k}}\\times ${wr(t - s)}`;
    const rhombusAlt = `사각형 $${P("ABCD")}$는 $${seg("AB")}=${seg("AD")}$인 평행사변형, 곧 마름모이므로 대각선 $${seg("AC")}$가 $\\angle ${P("A")}$를 이등분한다. 따라서 점 $${P("E")}$는 두 대각선의 교점이고 선분 $${seg("AC")}$의 중점 $\\left(\\dfrac{${ft(A[0])}+${wr(C[0])}}{2}, \\dfrac{${ft(A[1])}+${wr(C[1])}}{2}\\right)=${xy(E[0], E[1])}$로 구해도 된다.`;
    return {
      branch: p.rhombus ? "마름모이다" : "마름모가 아니다",
      slots: [...A, ...B, ...C],
      answer: pair(E),
      steps: [
        [
          `평행사변형의 두 대각선 $${seg("AC")}$, $${seg("BD")}$의 중점이 같으므로 점 $${P("D")}$의 $x$좌표는 $${ft(A[0])}+${wr(C[0])}-${wr(B[0])}=${ft(D[0])}$, $y$좌표는 $${ft(A[1])}+${wr(C[1])}-${wr(B[1])}=${ft(D[1])}$이고, 점 $${P("D")}$의 좌표는 $${xy(D[0], D[1])}$이다.`,
          `두 대각선의 중점이 같다는 식을 세웠으나 점 $${P("D")}$의 $x$좌표와 $y$좌표 가운데 하나만 구했다.`,
          `마주 보는 두 변 $${seg("AD")}$, $${seg("BC")}$의 두 끝점의 좌표의 차가 같다는 것으로 $x$좌표 $${ft(A[0])}+(${ft(C[0])}-${wr(B[0])})=${ft(D[0])}$, $y$좌표 $${ft(A[1])}+(${ft(C[1])}-${wr(B[1])})=${ft(D[1])}$로 구해도 된다.`,
          `꼭짓점의 차례를 보지 않고 두 대각선을 $${seg("AB")}$, $${seg("CD")}$로 보아 점 $${P("D")}$를 ${pair(p.wrongD)}로 구했다.`,
        ],
        [
          `${ab.text}, ${ad.text}이므로 $${seg("AB")}:${seg("AD")}=${ratioText(ab.len, ad.len, m, k)}$이다.`,
          `두 점 사이의 거리의 식에 좌표의 차를 넣었으나 $${seg("AB")}$, $${seg("AD")}$의 길이를 구해 가장 간단한 비 $${m}:${k}$로 나타내지 않았다.`,
          `$${seg("AB")}^2:${seg("AD")}^2=${ratioText(`${p.s}`, `${p.t}`, m * m, k * k)}$이므로 $${seg("AB")}:${seg("AD")}=${m}:${k}$로 바로 구해도 된다.`,
          p.rhombus
            ? `두 점 사이의 거리를 좌표의 차의 절댓값의 합으로 보아 $${seg("AB")}=${p.taxi[0]}$, $${seg("AD")}=${p.taxi[1]}$으로 놓고 점 $${P("E")}$를 ${pair(cutPQ(B, D, p.taxi[0], p.taxi[1]))}로 구했다.`
            : `두 변의 길이 대신 그 제곱 $${seg("AB")}^2=${p.s}$, $${seg("AD")}^2=${p.t}$의 비를 길이의 비로 써서 점 $${P("E")}$를 ${pair(p.squared)}로 구했다.`,
        ],
        [
          `삼각형 $${P("ABD")}$에서 ${bisWhy("E", "B", "D")} 앞에서 구한 비를 넣으면 $${seg("BE")}:${seg("ED")}=${m}:${k}$, 곧 $\\dfrac{${seg("BE")}}{${seg("BD")}}=\\dfrac{${m}}{${m + k}}$이다.`,
          `$${seg("BE")}:${seg("ED")}=${seg("AB")}:${seg("AD")}$를 세웠으나 앞에서 구한 길이를 넣어 $${seg("BE")}:${seg("ED")}=${m}:${k}$로 나타내지 않았다.`,
          p.rhombus
            ? `까닭을 적지 않고 «삼각형의 내각의 이등분선의 성질»이라는 이름만 쓴 뒤 $${seg("BE")}:${seg("ED")}=${seg("AB")}:${seg("AD")}=${m}:${k}$를 바르게 세워도 이 기준의 만점이다. ${rhombusAlt}`
            : `까닭을 적지 않고 «삼각형의 내각의 이등분선의 성질»이라는 이름만 쓴 뒤 $${seg("BE")}:${seg("ED")}=${seg("AB")}:${seg("AD")}=${m}:${k}$를 바르게 세워도 이 기준의 만점이다.`,
          p.rhombus
            ? `점 $${P("E")}$를 대각선 $${seg("BD")}$가 아니라 변 $${seg("BC")}$ 위의 점으로 보아 변 $${seg("BC")}$의 중점 ${pair(p.midBC)}를 구했다.`
            : `$${seg("BE")}:${seg("ED")}$를 $${seg("AD")}:${seg("AB")}=${k}:${m}$으로 거꾸로 놓아 점 $${P("E")}$를 ${pair(p.reversed)}로 구했다.`,
        ],
        [
          `점 $${P("E")}$는 선분 $${seg("BD")}$를 $${m}:${k}$로 내분하는 점이므로 $x$좌표는 $${at(B[0], D[0])}=${ft(E[0])}$, $y$좌표는 $${at(B[1], D[1])}=${ft(E[1])}$이다.`,
          `내분점의 공식을 세웠으나 점 $${P("E")}$의 $x$좌표와 $y$좌표 가운데 하나만 구했다.`,
          `점 $${P("B")}$에서 점 $${P("D")}$ 쪽으로 선분 $${seg("BD")}$의 $\\dfrac{${m}}{${m + k}}$만큼 가서 $x$좌표 $${go(B[0], D[0])}=${ft(E[0])}$, $y$좌표 $${go(B[1], D[1])}=${ft(E[1])}$로 구해도 된다.`,
          `분자 $${m}\\times ${wr(D[0])}+${k}\\times ${wr(B[0])}$, $${m}\\times ${wr(D[1])}+${k}\\times ${wr(B[1])}$를 $${m}+${k}$로 나누지 않아 점 $${P("E")}$를 ${pair(p.undivided)}로 구했다.`,
        ],
        `따라서 점 $${P("E")}$의 좌표는 $${xy(E[0], E[1])}$이다.`,
      ],
      figure: figure({
        dots: [
          { at: A, name: "A" },
          { at: B, name: "B" },
          { at: C, name: "C" },
        ],
        lines: [
          [A, B],
          [B, C],
        ],
      }),
    };
  },
  check(slots, _form, _choices, g) {
    const s = slots.map(int);
    const [A, B, C] = ptsOf(...s);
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
    // 다른 길: D 는 변 BC 를 A 로 옮긴 끝(AD 와 BC 가 같은 벡터). AB:AD = m:k 는 m²·AD² = k²·AB² 인 서로소인 작은 자연수.
    const D: Pt = [A[0] + (C[0] - B[0]), A[1] + (C[1] - B[1])];
    const [s2, t2] = [
      (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2,
      (D[0] - A[0]) ** 2 + (D[1] - A[1]) ** 2,
    ];
    const found: [number, number][] = [];
    for (let m = 1; m <= 9; m++)
      for (let k = 1; k <= 9; k++)
        if (gcd(m, k) === 1 && m * m * t2 === k * k * s2) found.push([m, k]);
    need(
      found.length === 1,
      "두 변의 길이의 비가 작은 자연수의 비가 아닙니다.",
    );
    const [m, k] = found[0];
    const w = m + k;
    const [nx, ny] = [m * D[0] + k * B[0], m * D[1] + k * B[1]];
    const sideFact = (q: Pt) =>
      q[0] === A[0] || q[1] === A[1]
        ? Math.abs(q[0] - A[0] + q[1] - A[1])
        : (q[0] - A[0]) ** 2 + (q[1] - A[1]) ** 2;
    return withGraph(
      res(
        `$${xy(nx / w, ny / w)}$`,
        [D[0], D[1]],
        [sideFact(B), sideFact(D)],
        [n(m, w)],
        [n(nx, w), n(ny, w)],
      ),
      drawnOf({
        dots: [
          { at: A, name: "A" },
          { at: B, name: "B" },
          { at: C, name: "C" },
        ],
        lines: [
          [A, B],
          [B, C],
        ],
      }),
    );
  },
});
