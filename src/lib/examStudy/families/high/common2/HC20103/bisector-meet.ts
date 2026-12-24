/**
 * 3-11 두 각의 이등분선의 교점 (심화상 · 단답형 · 그림 ○ 삼각형). 설계 §7.3(원 #37 · #30).
 *
 * 묶음 R «각의 이등분선과 내분점». 더해지는 판단: ∠A 의 이등분선으로 점 D 를 구한 뒤, 삼각형 ABD 에서 ∠B 의 이등분선을
 * 한 번 더 써 AI:ID = BA:BD 를 세운다. `drop` 은 이 둘째 판단 없이 점 D 의 좌표를 답한 것이다.
 * 갈래: 직각삼각형 / 이등변삼각형. 세 변의 길이의 비가 유리수여야 교점의 좌표가 유리수가 되는데, 좌표 ±10 안에서
 * 그런 모양은 이 둘뿐이다(직각 넷 · 이등변 넷 — 나머지는 비가 무리수).
 * 그림에는 점 D, I 를 그리지 않는다 — 그리면 좌표를 눈으로 어림한다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  BIS_WHY,
  P,
  ratioText,
  bent,
  bisKey,
  denOf,
  dist2,
  distText,
  drawnOf,
  figure,
  ft,
  gcd,
  LEGS,
  pick,
  R_AT,
  roomy,
  scatter,
  seg,
  shows,
  triKey,
  wr,
  xy,
} from "./kit";

const KEY = "bisector-meet";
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
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));

/**
 * 세 변 BC, CA, AB 의 길이를 a√g, b√g, c√g 로(a, b, c 는 서로소인 자연수). 비가 유리수가 아니면 null.
 */
function sides(A: Pt, B: Pt, C: Pt) {
  const S = [dist2(B, C), dist2(C, A), dist2(A, B)];
  const g0 = S.reduce(gcd);
  if (!S.every((s) => isSquare(s / g0))) return null;
  const [a, b, c] = S.map((s) => Math.sqrt(s / g0));
  return { a, b, c, g: g0, S };
}
/** 점 D(∠A 의 이등분선의 발)와 점 I(두 이등분선의 교점), AI:ID = p:q */
function meet(A: Pt, B: Pt, C: Pt) {
  const { a, b, c } = sides(A, B, C)!;
  const D: Pt = [
    (b * B[0] + c * C[0]) / (b + c),
    (b * B[1] + c * C[1]) / (b + c),
  ];
  const h = gcd(b + c, a);
  const [p, q] = [(b + c) / h, a / h];
  const I: Pt = [
    (q * A[0] + p * D[0]) / (p + q),
    (q * A[1] + p * D[1]) / (p + q),
  ];
  return { D, I, p, q };
}
/** 길이 r·√g 의 글(r 는 유리수) — `5\sqrt{2}` · `\dfrac{20}{3}` · `\dfrac{10\sqrt{2}}{3}` */
function lenText(r: number, g: number): string {
  let [out, rest] = [1, g];
  for (let f = 2; f * f <= rest; f++)
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  const v = r * out;
  if (rest === 1) return ft(v);
  const d = denOf(v);
  const n = Math.round(v * d);
  const top = `${n === 1 ? "" : n}\\sqrt{${rest}}`;
  return d === 1 ? top : `\\dfrac{${top}}{${d}}`;
}
const kindOf = (S: readonly number[]) =>
  S.some((t, i) => t === S[(i + 1) % 3] + S[(i + 2) % 3])
    ? "직각삼각형"
    : "이등변삼각형";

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
  const s = sides(A, B, C);
  if (!s) return "세 변의 길이의 비가 유리수가 아니다";
  const iso = s.a === s.b || s.b === s.c || s.c === s.a;
  const right = kindOf(s.S) === "직각삼각형" && !iso;
  if (!iso && !right) return "직각삼각형도 이등변삼각형도 아니다";
  if (iso && kindOf(s.S) === "직각삼각형") return "직각이등변삼각형이다";
  if (s.b === s.c) return "AB = AC 라 점 D 가 변 BC 의 중점이다";
  const { D, I } = meet(A, B, C);
  // 이등변(AB ≠ AC)은 BD:DC 가 5:6 · 5:8 꼴이라 D 의 분모가 11 · 13 이다 — 중간값이라 13 까지 둔다.
  if (D.some((v) => denOf(v) > 13)) return "점 D 의 분모가 크다";
  if (I.some((v) => denOf(v) > 3)) return "점 I 의 분모가 크다";
  if (I[0] === I[1]) return "점 I 의 두 좌표가 같다";
  return false;
}

export const bisectorMeet = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화상",
  title: "두 각의 이등분선의 교점",
  ability: "problem_solving",
  plan: "세 변의 길이를 구해 ∠A 의 이등분선의 발 D 를 BD:DC = AB:AC 로 구하고, 삼각형 ABD 에서 ∠B 의 이등분선의 성질 AI:ID = BA:BD 로 점 I 를 선분 AD 의 내분점으로 구한다.",
  why: "각의 이등분선의 성질을 두 번 쓴다. 둘째 번에는 앞에서 구한 BD 의 길이가 비에 들어가므로, 내분의 비를 길이로 옮기는 판단이 한 번 더 든다.",
  concepts: [4],
  pre: ["m2-07-02-c2", "m2-08-01-c1"],
  bundle: "각의 이등분선과 내분점",
  figure: { both: "세 꼭짓점 A, B, C 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $\\angle ${P("A")}$의 이등분선이 변 $${seg("BC")}$와 만나는 점을 $${P("D")}$, $\\angle ${P("B")}$의 이등분선이 선분 $${seg("AD")}$와 만나는 점을 $${P("I")}$라 할 때, 점 $${P("I")}$의 좌표를 구하시오.`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 2 이상 10 이하의 정수, 세 변의 길이의 비는 자연수의 비",
    when: "직각삼각형(직각이등변은 뺀다) 또는 이등변삼각형(AB = AC 는 뺀다 — D 가 중점이 된다). 점 D 의 좌표의 분모는 13 이하, 점 I 의 좌표의 분모는 3 이하이고 I 의 두 좌표가 다르다. 두 꼭짓점이 원점에 대해 맞서지 않는다.",
    branch: "직각삼각형 / 이등변삼각형",
    load: "좌표의 절댓값 10 이하, 교점의 분모 3 이하",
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
    // 같은 모양(꼭짓점의 이름을 바꾸어도)은 하나 · A 는 한 번만 · 두 점의 쌍도 한 번만(재검토 2회차 6)
    twin: (...a) => [triKey(...ptsOf(...a)), ...scatter(ptsOf(...a))],
    // 3-9 · 3-10 과 같은 삼각형을 같은 꼭짓점 A 에서 쓰지 않는다
    same: (...a) => [bisKey(...ptsOf(...a))],
    count: 6,
    // 둘째 이등분선의 판단을 빼면 점 D 의 좌표에서 멈춘다.
    drop: (...a) => {
      const { D } = meet(...ptsOf(...a));
      return `$${xy(D[0], D[1])}$`;
    },
  },
  make(...a) {
    const [A, B, C] = ptsOf(...a);
    const { a: la, b: lb, c: lc, g, S } = sides(A, B, C)!;
    const { D, I, p, q } = meet(A, B, C);
    const h = gcd(lb, lc);
    const [m, k] = [lc / h, lb / h];
    const last = (t: string) => t.split("=").at(-1)!;
    const [ab, bc, ca] = [distText(A, B), distText(B, C), distText(A, C)];
    const ratio = ratioText;
    const bd = lenText((la * lc) / (lb + lc), g);
    const divD = (s: number, t: number) =>
      `\\dfrac{${m}\\times ${wr(t)}+${k}\\times ${wr(s)}}{${m}+${k}}`;
    const divI = (s: number, t: number) =>
      `\\dfrac{${p}\\times ${wr(t)}+${q}\\times ${wr(s)}}{${p}+${q}}`;
    return {
      branch: kindOf(S),
      slots: [...A, ...B, ...C],
      answer: `$${xy(I[0], I[1])}$`,
      steps: [
        `$${seg("AB")}=${ab}$, $${seg("BC")}=${bc}$, $${seg("AC")}=${ca}$이다.`,
        BIS_WHY,
        `$${seg("BD")}:${seg("DC")}=${seg("AB")}:${seg("AC")}=${ratio(last(ab), last(ca), m, k)}$이므로 점 $${P("D")}$는 선분 $${seg("BC")}$를 $${m}:${k}$로 내분하는 점이고, 점 $${P("D")}$의 $x$좌표는 $${divD(B[0], C[0])}=${ft(D[0])}$, $y$좌표는 $${divD(B[1], C[1])}=${ft(D[1])}$이다.`,
        `$${seg("BD")}=\\dfrac{${m}}{${m}+${k}}\\times ${seg("BC")}=\\dfrac{${m}}{${m + k}}\\times ${last(bc)}=${bd}$이다.`,
        `삼각형 $${P("ABD")}$에서 선분 $${seg("BI")}$는 $\\angle ${P("B")}$의 이등분선이므로 같은 까닭으로 $${seg("AI")}:${seg("ID")}=${seg("BA")}:${seg("BD")}=${ratio(last(ab), bd, p, q)}$이다.`,
        `점 $${P("I")}$는 선분 $${seg("AD")}$를 $${p}:${q}$로 내분하는 점이므로 $x$좌표는 $${divI(A[0], D[0])}=${ft(I[0])}$, $y$좌표는 $${divI(A[1], D[1])}=${ft(I[1])}$이다.`,
        `따라서 점 $${P("I")}$의 좌표는 $${xy(I[0], I[1])}$이다.`,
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
    // 다른 길: ∠B 의 이등분선의 발 E(AE:EC = BA:BC)를 실수로 구해, 두 직선 AD, BE 의 교점을 연립해 구한다.
    const len = (p: Pt, q: Pt) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ab, ac, bc] = [len(A, B), len(A, C), len(B, C)];
    const D = [
      B[0] + ((C[0] - B[0]) * ab) / (ab + ac),
      B[1] + ((C[1] - B[1]) * ab) / (ab + ac),
    ];
    const E = [
      A[0] + ((C[0] - A[0]) * ab) / (ab + bc),
      A[1] + ((C[1] - A[1]) * ab) / (ab + bc),
    ];
    // A + t(D − A) = B + s(E − B)
    const [d1, d2] = [D[0] - A[0], D[1] - A[1]];
    const [e1, e2] = [E[0] - B[0], E[1] - B[1]];
    const det = d1 * -e2 - d2 * -e1;
    need(Math.abs(det) > 1e-9, "두 이등분선이 나란합니다.");
    const [r1, r2] = [B[0] - A[0], B[1] - A[1]];
    const t = (r1 * -e2 - r2 * -e1) / det;
    const I = [A[0] + t * d1, A[1] + t * d2].map(
      (v) => Math.round(v * 3600) / 3600,
    );
    return withGraph(
      res(`$${xy(I[0], I[1])}$`),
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
