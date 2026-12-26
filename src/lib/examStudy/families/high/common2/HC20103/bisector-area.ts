/**
 * 3-10 각의 이등분선과 넓이의 비 (심화하 · 단답형 · 그림 ○ 삼각형). 설계 §7.3(원 #22).
 *
 * 묶음 R «각의 이등분선과 내분점». 더해지는 판단: 두 삼각형 ABD, ABC(또는 ADC, ABC)는 꼭짓점 A 에서 변 BC 까지의 높이가 같아
 * 넓이의 비가 밑변의 비 BD:BC 이다. `drop` 은 이 판단 없이 BD:DC 를 그대로 답한 것이다.
 * 갈래: △ABD 를 묻는다 / △ADC 를 묻는다(비의 앞 수를 고르는 쪽이 다르다).
 * 그림에는 점 D 를 그리지 않는다 — 그리면 BD:DC 를 눈으로 어림한다.
 *
 * 같은 수: 3-9 와 같은 열쇠(`bisKey`) — 같은 삼각형을 두 유형이 함께 쓰지 않는다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  alignedWithA,
  BIS_WHY,
  foot,
  P,
  ratioText,
  bent,
  bisKey,
  distText,
  drawnOf,
  figure,
  gcd,
  lengthRatio,
  LEGS,
  pick,
  R_AT,
  roomy,
  scatter,
  seg,
  shows,
} from "./kit";

const KEY = "bisector-area";
/** 세 꼭짓점과 묻는 삼각형(0: △ABD, 1: △ADC) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  ask: number,
];
const A_AT = R_AT;
const ptsOf = (...a: readonly number[]): [Pt, Pt, Pt] => [
  [a[0], a[1]],
  [a[2], a[3]],
  [a[4], a[5]],
];
const NAME = ["ABD", "ADC"] as const;

function bad(...a: Args): string | false {
  const [A, B, C] = ptsOf(...a);
  if ([B, C].some((t) => t.some((v) => Math.abs(v) > 10))) return "좌표가 멀다";
  const r = lengthRatio(A, B, C);
  if (!r) return "두 변의 길이의 비가 유리수가 아니다";
  const [m, k] = r;
  if (m === k) return "이등변삼각형이라 넓이가 반씩이다";
  if (m + k > 9) return "비가 크다";
  if (!roomy(A, B, C)) return "점이 축에 붙는다";
  if (!bent(A, B, C)) return "세 점이 한 직선 위에 있다";
  if (B[0] === C[0] || B[1] === C[1]) return "변 BC 가 축에 나란하다";
  if (alignedWithA(A, foot(A, B, C)))
    return "점 D 가 A 와 x좌표나 y좌표가 같다(재검토 3회차 2)";
  return false;
}
const answerOf = (m: number, k: number, ask: number) =>
  `$${ask === 0 ? m : k}:${m + k}$`;

export const bisectorArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "각의 이등분선과 넓이의 비",
  ability: "reasoning",
  plan: "두 점 사이의 거리로 AB, AC 를 구해 BD:DC = AB:AC 를 정하고, 높이가 같은 두 삼각형의 넓이의 비는 밑변의 비임을 써서 BD:BC(또는 DC:BC)를 답한다.",
  why: "각의 이등분선의 성질로 얻은 내분의 비를 넓이의 비로 옮기는 판단이다. 높이가 같다는 것을 보아야 한다.",
  concepts: [4],
  pre: ["m2-07-02-c2", "m2-08-01-c1"],
  bundle: "각의 이등분선과 내분점",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: NAME.map(
    (n) =>
      `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $\\angle ${P("A")}$의 이등분선이 변 $${seg("BC")}$와 만나는 점을 $${P("D")}$라 하자. 삼각형 $${P(n)}$와 삼각형 $${P("ABC")}$의 넓이의 비를 가장 간단한 자연수의 비로 나타내시오.`,
  ),
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 2 이상 10 이하의 정수, AB:AC 는 합이 9 이하인 자연수의 비",
    when: "AB ≠ AC. 세 점이 한 직선 위에 있지 않다. 변 BC 가 축에 나란하지 않다. 점 D 는 A 와 x좌표도 y좌표도 다르다.",
    branch: "△ABD 를 묻는다 / △ADC 를 묻는다",
    load: "좌표의 절댓값 10 이하, 비의 합 9 이하",
    each: () => {
      const out: Args[] = [];
      for (const A of A_AT)
        for (const u of LEGS)
          for (const v of LEGS)
            for (const ask of [0, 1]) {
              const a: Args = [
                A[0],
                A[1],
                A[0] + u[0],
                A[1] + u[1],
                A[0] + v[0],
                A[1] + v[1],
                ask,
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
    // 넓이의 비를 밑변의 비로 옮기는 판단을 빼면 BD:DC 를 그대로 답한다.
    drop: (...a) => {
      const [m, k] = lengthRatio(...ptsOf(...a))!;
      return a[6] === 0 ? `$${m}:${k}$` : `$${k}:${m}$`;
    },
  },
  make(...a) {
    const [A, B, C] = ptsOf(...a);
    const ask = a[6];
    const [m, k] = lengthRatio(A, B, C)!;
    const ab = distText(A, B);
    const ac = distText(A, C);
    const last = (t: string) => t.split("=").at(-1)!;
    const [part, base] = ask === 0 ? [seg("BD"), m] : [seg("DC"), k];
    return {
      branch: ask === 0 ? "△ABD 를 묻는다" : "△ADC 를 묻는다",
      form: ask,
      slots: [...A, ...B, ...C],
      answer: answerOf(m, k, ask),
      steps: [
        BIS_WHY,
        `$${seg("AB")}=${ab}$, $${seg("AC")}=${ac}$이므로 $${seg("BD")}:${seg("DC")}=${ratioText(last(ab), last(ac), m, k)}$이다.`,
        `두 삼각형 $${P(NAME[ask])}$, $${P("ABC")}$는 밑변 $${part}$, $${seg("BC")}$가 한 직선 위에 있고 꼭짓점 $${P("A")}$를 같이 가지므로 높이가 같다. 따라서 넓이의 비는 밑변의 길이의 비 $${part}:${seg("BC")}=${base}:(${m}+${k})=${base}:${m + k}$이다.`,
        `구하는 넓이의 비는 $${base}:${m + k}$이다.`,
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
  check(slots, form, _choices, g) {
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
    // 다른 길: BD:DC = m:k 이면 m²·AC² = k²·AB² 이다 — 서로소인 작은 자연수 m, k 를 찾아본다.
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
    return withGraph(
      res(form === 0 ? `$${m}:${m + k}$` : `$${k}:${m + k}$`),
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
