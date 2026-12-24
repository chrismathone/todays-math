/**
 * 3-27 각의 이등분선의 발 — 거리 · 비 · 좌표의 과정 (응용 · 서술형 · 그림 ○ 삼각형). 설계 §10.2(원 #16 · #33).
 *
 * 묶음 R «각의 이등분선과 내분점». 3-9 의 과정(두 변의 길이 → 비 → 점 D)을 서술로 적고, 끝에 선분 AD 의 길이를 묻는다.
 * `drop` 은 마지막 거리를 구하지 않고 점 D 의 좌표에서 멈춘 것이다.
 * 갈래: AB 가 AC 보다 짧다 / 길다(3-9 와 같다 — 점 D 가 B, C 가운데 어느 쪽에 가까운지). 두 변의 길이가 모두 자연수인
 * 모양은 좌표 ±10 안에 셋 남짓이라 그것으로는 갈래를 세우지 못했다.
 * 각의 이등분선의 성질은 까닭과 함께 적되, 이름만 쓰고 비를 바르게 세운 답안도 그 기준의 만점이다(재검토 3회차 1).
 */
import { int, n, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  alignedWithA,
  BIS_WHY,
  P,
  bent,
  bisKey,
  denOf,
  dist2,
  drawnOf,
  figure,
  foot,
  ft,
  gcd,
  lengthRatio,
  LEGS,
  lenText,
  pick,
  R_AT,
  ratioText,
  roomy,
  scatter,
  seg,
  shows,
  sqOf,
  wr,
  xy,
} from "./kit";

const KEY = "bisector-length";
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
/** 선분 BC 를 s:t 로 내분하는 점 */
const cutBC = (B: Pt, C: Pt, s: number, t: number): Pt => [
  (t * B[0] + s * C[0]) / (s + t),
  (t * B[1] + s * C[1]) / (s + t),
];
const pair = (p: Pt) => `$${xy(p[0], p[1])}$`;

/** 길이 · 오답에 드는 수 */
function parts(A: Pt, B: Pt, C: Pt) {
  const [m, k] = lengthRatio(A, B, C)!;
  const [s, t] = [dist2(A, B), dist2(A, C)];
  const D = foot(A, B, C);
  const ad2 = dist2(A, D);
  const bc2 = dist2(B, C);
  // 각의 이등분선의 길이(스튜어트): AD² = AB·AC − BD·DC. AB·AC = m·k·G (AB² = m²G, AC² = k²G)
  const G = s / (m * m);
  const prod = m * k * G;
  const bdc = (m * k * bc2) / (m + k) ** 2;
  return {
    m,
    k,
    s,
    t,
    D,
    ad2,
    bc2,
    prod,
    bdc,
    // AD = √(N/d) = √(N·d)/d (분모를 유리화)
    ad: lenText(1 / denOf(ad2), Math.round(ad2 * denOf(ad2) ** 2)),
    bd: lenText(m / (m + k), bc2),
    reversed: cutBC(B, C, k, m),
    squared: cutBC(B, C, s, t),
    undivided: [m * C[0] + k * B[0], m * C[1] + k * B[1]] as Pt,
  };
}

function bad(...a: Args): string | false {
  const [A, B, C] = ptsOf(...a);
  if ([B, C].some((t) => t.some((v) => Math.abs(v) > 10))) return "좌표가 멀다";
  if (!roomy(A, B, C)) return "점이 축에 붙는다";
  if (!bent(A, B, C)) return "세 점이 한 직선 위에 있다";
  const pairs: [Pt, Pt][] = [
    [A, B],
    [B, C],
    [C, A],
  ];
  if (pairs.some(([p, q]) => p[0] === -q[0] && p[1] === -q[1]))
    return "두 꼭짓점이 원점에 대해 맞선다(재검토 나)";
  // 축에 나란한 변이 다른 축을 가로지르면 점선이 없어(그림 규칙 2) 축의 수가 실선 위 꼭짓점 이름 곁에 선다
  if (
    pairs.some(
      ([p, q]) =>
        (p[1] === q[1] && p[0] * q[0] < 0) ||
        (p[0] === q[0] && p[1] * q[1] < 0),
    )
  )
    return "축에 나란한 변이 축을 가로지른다";
  const r = lengthRatio(A, B, C);
  if (!r) return "두 변의 길이의 비가 유리수가 아니다";
  const [m, k] = r;
  if (m === k) return "이등변삼각형이라 D 가 중점이다";
  if (m + k > 9) return "비가 크다";
  if (B[0] === C[0] || B[1] === C[1]) return "변 BC 가 축에 나란하다";
  const D = foot(A, B, C);
  if (alignedWithA(A, D))
    return "점 D 가 A 와 x좌표나 y좌표가 같다(재검토 3회차 2)";
  const p = parts(A, B, C);
  if (Math.abs(p.ad2 - (p.m * p.m * p.bc2) / (p.m + p.k) ** 2) < 1e-9)
    return "AD 와 BD 의 길이가 같다(오답 4 가 정답이 된다)";
  return false;
}

/** 한 변의 길이를 구하는 글과 중간값: 축에 나란하면 좌표의 차, 아니면 제곱을 먼저 */
function sideText(name: string, p: Pt, q: Pt) {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  if (dx === 0 || dy === 0) {
    const [u, v] = dx === 0 ? [q[1], p[1]] : [q[0], p[0]];
    const d = Math.abs(dx + dy);
    return {
      text: `$${seg(name)}=|${ft(u)}-${wr(v)}|=${d}$`,
      fact: d,
      len: `${d}`,
    };
  }
  const s = dx * dx + dy * dy;
  const len = lenText(1, s);
  return {
    text: `$${seg(name)}^2=${wr(dx)}^2+${wr(dy)}^2=${s}$에서 $${seg(name)}=${len}$`,
    fact: s,
    len,
  };
}

export const bisectorLength = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "각의 이등분선의 발 — 거리 · 비 · 좌표의 과정",
  ability: "reasoning",
  plan: "두 점 사이의 거리로 AB, AC 를 구해 BD:DC = AB:AC 를 정하고, 점 D 를 선분 BC 의 내분점으로 구한 뒤, 두 점 A, D 사이의 거리로 AD 를 구한다.",
  why: "거리 → 비 → 좌표 → 거리로 이어지는 과정을 한 줄씩 근거와 함께 적는다. 각의 이등분선의 성질이 비를 주는 까닭을 말할 수 있어야 한다.",
  concepts: [4],
  pre: ["m2-07-02-c2", "m2-08-01-c1"],
  bundle: "각의 이등분선과 내분점",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $\\angle ${P("A")}$의 이등분선이 변 $${seg("BC")}$와 만나는 점을 $${P("D")}$라 할 때, 선분 $${seg("AD")}$의 길이를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 2 이상 10 이하의 정수, 두 변 AB, AC 의 길이의 비는 합이 9 이하인 자연수의 비",
    when: "AB ≠ AC. 점 D 는 A 와 x좌표도 y좌표도 다르다(두 좌표가 다 분수여도 된다 — 보기가 없다). 변 BC 가 축에 나란하지 않다. AD ≠ BD. 두 꼭짓점이 원점에 대해 맞서지 않는다. 축에 나란한 변은 다른 축을 가로지르지 않는다.",
    branch:
      "AB 가 AC 보다 짧다 / AB 가 AC 보다 길다(점 D 가 B, C 가운데 어느 쪽에 가까운지)",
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
    count: 6,
    // 마지막 거리를 구하지 않으면 점 D 의 좌표에서 멈춘다.
    drop: (...a) => pair(foot(...ptsOf(...a))),
    audit(...a) {
      const [A, B, C] = ptsOf(...a);
      const p = parts(A, B, C);
      // 점 D 를 다른 길(B 에서 C 쪽으로 BC 의 m/(m+k) 만큼)로
      const e = [
        B[0] + ((C[0] - B[0]) * p.m) / (p.m + p.k),
        B[1] + ((C[1] - B[1]) * p.m) / (p.m + p.k),
      ];
      if (Math.abs(e[0] - p.D[0]) > 1e-9 || Math.abs(e[1] - p.D[1]) > 1e-9)
        return "점 D 를 다른 길로 구한 값과 다르다";
      // 허용 풀이(스튜어트)의 값이 AD² 와 같은가
      if (Math.abs(p.prod - p.bdc - p.ad2) > 1e-9)
        return "AD² = AB·AC − BD·DC 로 구한 값이 다르다";
      // 실수 길이로 다시
      const ad = Math.hypot(p.D[0] - A[0], p.D[1] - A[1]);
      if (Math.abs(ad * ad - p.ad2) > 1e-9) return "AD 가 다르다";
      // 오답마다 점 D 가 정답과 다르다
      for (const w of [p.reversed, p.squared, p.undivided])
        if (Math.abs(w[0] - p.D[0]) < 1e-9 && Math.abs(w[1] - p.D[1]) < 1e-9)
          return "오답대로 구한 점 D 가 정답과 같다";
      return false;
    },
  },
  make(...a) {
    const [A, B, C] = ptsOf(...a);
    const p = parts(A, B, C);
    const { m, k, D } = p;
    const ab = sideText("AB", A, B);
    const ac = sideText("AC", A, C);
    const at = (s: number, t: number) =>
      `\\dfrac{${m}\\times ${wr(t)}+${k}\\times ${wr(s)}}{${m}+${k}}`;
    const go = (s: number, t: number) =>
      `${ft(s)}+\\dfrac{${m}}{${m + k}}\\times ${wr(t - s)}`;
    const [ex, ey] = [D[0] - A[0], D[1] - A[1]];
    const sum = `${sqOf(ex)}+${sqOf(ey)}`;
    return {
      branch: m < k ? "AB 가 AC 보다 짧다" : "AB 가 AC 보다 길다",
      slots: [...A, ...B, ...C],
      answer: `$${p.ad}$`,
      steps: [
        [
          `${ab.text}, ${ac.text}이므로 $${seg("AB")}:${seg("AC")}=${ratioText(ab.len, ac.len, m, k)}$이다.`,
          `두 점 사이의 거리의 식에 좌표의 차를 넣었으나 $${seg("AB")}$, $${seg("AC")}$의 길이를 구해 가장 간단한 비 $${m}:${k}$로 나타내지 않았다.`,
          `$${seg("AB")}^2:${seg("AC")}^2=${ratioText(`${p.s}`, `${p.t}`, m * m, k * k)}$이므로 $${seg("AB")}:${seg("AC")}=${m}:${k}$로 바로 구해도 된다.`,
          `두 변의 길이 대신 그 제곱 $${seg("AB")}^2=${p.s}$, $${seg("AC")}^2=${p.t}$의 비 $${p.s}:${p.t}$를 길이의 비로 써서 점 $${P("D")}$를 ${pair(p.squared)}로 구했다.`,
        ],
        [
          `${BIS_WHY} 앞에서 구한 비를 넣으면 $${seg("BD")}:${seg("DC")}=${m}:${k}$, 곧 $\\dfrac{${seg("BD")}}{${seg("BC")}}=\\dfrac{${m}}{${m + k}}$이다.`,
          `$${seg("BD")}:${seg("DC")}=${seg("AB")}:${seg("AC")}$를 세웠으나 앞에서 구한 길이를 넣어 $${seg("BD")}:${seg("DC")}=${m}:${k}$로 나타내지 않았다.`,
          `까닭을 적지 않고 «삼각형의 내각의 이등분선의 성질»이라는 이름만 쓴 뒤 $${seg("BD")}:${seg("DC")}=${seg("AB")}:${seg("AC")}=${m}:${k}$를 바르게 세워도 이 기준의 만점이다.`,
          `$${seg("BD")}:${seg("DC")}$를 $${seg("AC")}:${seg("AB")}=${k}:${m}$으로 거꾸로 놓아 점 $${P("D")}$를 ${pair(p.reversed)}로 구했다.`,
        ],
        [
          `점 $${P("D")}$는 선분 $${seg("BC")}$를 $${m}:${k}$로 내분하는 점이므로 $x$좌표는 $${at(B[0], C[0])}=${ft(D[0])}$, $y$좌표는 $${at(B[1], C[1])}=${ft(D[1])}$이고, 점 $${P("D")}$의 좌표는 $${xy(D[0], D[1])}$이다.`,
          `내분점의 공식을 세웠으나 점 $${P("D")}$의 $x$좌표와 $y$좌표 가운데 하나만 구했다.`,
          `점 $${P("B")}$에서 점 $${P("C")}$ 쪽으로 선분 $${seg("BC")}$의 $\\dfrac{${m}}{${m + k}}$만큼 가서 $x$좌표 $${go(B[0], C[0])}=${ft(D[0])}$, $y$좌표 $${go(B[1], C[1])}=${ft(D[1])}$로 구해도 된다.`,
          `분자 $${m}\\times ${wr(C[0])}+${k}\\times ${wr(B[0])}$, $${m}\\times ${wr(C[1])}+${k}\\times ${wr(B[1])}$를 $${m}+${k}$로 나누지 않아 점 $${P("D")}$를 ${pair(p.undivided)}로 구했다.`,
        ],
        [
          `$${seg("AD")}^2=${sum}=${ft(p.ad2)}$이므로 $${seg("AD")}=${p.ad}$이다.`,
          `두 점 $${P("A")}$, $${P("D")}$ 사이의 거리의 제곱 $${seg("AD")}^2=${ft(p.ad2)}$까지 구했으나 제곱근을 구하지 않았다.`,
          `각의 이등분선의 길이에 대한 식 $${seg("AD")}^2=${seg("AB")}\\times ${seg("AC")}-${seg("BD")}\\times ${seg("DC")}$로 구해도 된다. $${seg("AB")}\\times ${seg("AC")}=${ft(p.prod)}$, $${seg("BD")}\\times ${seg("DC")}=${ft(p.bdc)}$이므로 $${seg("AD")}^2=${ft(p.prod)}-${wr(p.bdc)}=${ft(p.ad2)}$이다.`,
          `선분 $${seg("AD")}$ 대신 선분 $${seg("BD")}$의 길이 $${seg("BD")}=\\dfrac{${m}}{${m + k}}\\times ${seg("BC")}=${p.bd}$를 구했다.`,
        ],
        `따라서 선분 $${seg("AD")}$의 길이는 $${p.ad}$이다.`,
      ],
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
    // 다른 길: BD:DC = m:k 이면 m²·AC² = k²·AB² — 서로소인 작은 자연수 m, k 를 찾는다. 점 D 는 정수 분자로 정확히.
    const [s2, t2] = [
      (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2,
      (C[0] - A[0]) ** 2 + (C[1] - A[1]) ** 2,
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
    const [nx, ny] = [m * C[0] + k * B[0], m * C[1] + k * B[1]];
    const [ux, uy] = [nx - w * A[0], ny - w * A[1]];
    const top = ux * ux + uy * uy;
    const side = (p: Pt, q: Pt) =>
      p[0] === q[0] || p[1] === q[1]
        ? Math.abs(q[0] - p[0] + q[1] - p[1])
        : (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
    return withGraph(
      res(
        `$${lenText(1 / w, top)}$`,
        [side(A, B), side(A, C)],
        [n(m, w)],
        [n(nx, w), n(ny, w)],
        [n(top, w * w)],
      ),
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
