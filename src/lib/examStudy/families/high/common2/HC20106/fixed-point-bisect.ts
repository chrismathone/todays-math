/**
 * 6-15 m 꼴 직선(정점을 찾아야 함)이 도형의 넓이를 이등분하는 m (응용 · 객관식 · 그림 없음). 설계 §2.
 *
 * 판단 둘: ① 주어진 식을 정리해 m 의 값에 관계없이 지나는 점 P 를 찾고, 기울기가 m 임을 본다 ② 넓이를 이등분하는 직선이 지나는
 * 점 — 직사각형 · 마름모는 두 대각선의 교점, 삼각형은 정점이 꼭짓점이면 그 대변의 중점.
 * 갈래: 직사각형 / 마름모 / 삼각형(정점이 꼭짓점 A). 설계의 «평행사변형»은 차시의 낱말 거름(뒤 차시 «평행»)에 걸려 마름모로 바꿨다 —
 * 판단(두 대각선의 교점)은 같다.
 * 막을 오해: 정점의 좌표를 부호를 바꿔 읽음 — 그 기울기가 모든 문항에서 정답과 다르다(`test`).
 * 오답(실수를 끝까지 계산한 값): 정점의 부호를 바꿈 · 정점의 두 좌표를 맞바꿈 · 기울기를 x좌표의 차 / y좌표의 차로 뒤집음 ·
 * 중점을 두 끝점 좌표의 차의 절반으로 · (사각형) 대각선의 교점 대신 변 AB 의 중점 · (삼각형) 꼭짓점 B 에서 그은 중선의 기울기.
 * 검산(`check`)은 중점을 쓰지 않는다: 사각형은 두 대각선을 연립한 교점, 삼각형은 무게중심(중선 위의 점)으로 기울기를 잰다.
 * 같은 수: 정점을 원점으로 옮긴 도형의 꼭짓점 배치(대칭 여덟 · 배수).
 */
import { E, eq, res } from "../../check";
import { aim, seat } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import { SYM, close, denOf, ft, pick, placeKey, scrub, span, wr } from "./kit";
import { num, qmeet, qslope, qthrough, qtex, splitK } from "./read";
import { fixedStep, mLine } from "./segment-slope-range";

const KEY = "fixed-point-bisect";
/** 도형(0 직사각형 · 1 마름모 · 2 삼각형) · 정점 P · 도형의 수 넷 */
type Args = [
  shape: number,
  p: number,
  q: number,
  s1: number,
  s2: number,
  s3: number,
  s4: number,
];
const BRANCH = ["직사각형", "마름모", "삼각형(정점이 꼭짓점)"] as const;
const NAME = ["직사각형", "마름모"] as const;

const mid = (X: Pt, Y: Pt): Pt => [(X[0] + Y[0]) / 2, (X[1] + Y[1]) / 2];
const slope = (X: Pt, Y: Pt) =>
  close(X[0], Y[0]) ? NaN : (Y[1] - X[1]) / (Y[0] - X[0]);
const nice = (v: number) =>
  Number.isFinite(v) && denOf(v) <= 3 && Math.abs(v) <= 6;

/** 꼭짓점: 직사각형 (x1, y1) ~ (x2, y2) · 마름모 중심 (c1, c2) 과 대각선의 절반 a, b · 삼각형 A = P, B, C */
function vertices(...[shape, p, q, s1, s2, s3, s4]: Args): Pt[] {
  if (shape === 0)
    return [
      [s1, s2],
      [s3, s2],
      [s3, s4],
      [s1, s4],
    ];
  if (shape === 1)
    return [
      [s1 - s3, s2],
      [s1, s2 - s4],
      [s1 + s3, s2],
      [s1, s2 + s4],
    ];
  return [
    [p, q],
    [s1, s2],
    [s3, s4],
  ];
}

function parts(...a: Args) {
  const [shape, p, q] = a;
  const P: Pt = [p, q];
  const V = vertices(...a);
  const tri = shape === 2;
  // 넓이를 이등분하는 직선이 지나는 점
  const T = tri ? mid(V[1]!, V[2]!) : mid(V[0]!, V[2]!);
  const answer = slope(P, T);
  const [X, Y] = tri ? [V[1]!, V[2]!] : [V[0]!, V[2]!];
  const half: Pt = [(Y[0] - X[0]) / 2, (Y[1] - X[1]) / 2];
  const flip: Pt = [-p, -q];
  const swap: Pt = [q, p];
  const target = tri
    ? `변 $\\mathrm{BC}$의 중점 $(${ft(T[0])}, ${ft(T[1])})$`
    : `두 대각선의 교점 $(${ft(T[0])}, ${ft(T[1])})$`;
  const slips: { v: number; why: () => string }[] = [
    {
      v: slope(flip, T),
      why: () =>
        `정점을 $(${ft(-p)}, ${ft(-q)})$로 읽어, 이 점과 ${target}을 잇는 직선의 기울기 $${ft(slope(flip, T))}$로 답했다.`,
    },
    {
      v: slope(swap, T),
      why: () =>
        `정점의 두 좌표를 맞바꾸어 $(${ft(q)}, ${ft(p)})$로 보고, 이 점과 ${target}을 잇는 직선의 기울기 $${ft(slope(swap, T))}$로 답했다.`,
    },
    {
      v: close(T[1], q) ? NaN : (T[0] - p) / (T[1] - q),
      why: () =>
        `점 $\\mathrm{P}(${ft(p)}, ${ft(q)})$와 ${target}의 $x$좌표의 차 $${ft(T[0] - p)}$를 $y$좌표의 차 $${ft(T[1] - q)}$로 나누어 $${ft((T[0] - p) / (T[1] - q))}$로 답했다.`,
    },
    {
      v: slope(P, half),
      why: () =>
        `${tri ? "변 $\\mathrm{BC}$의 중점" : "두 대각선의 교점(대각선 $\\mathrm{AC}$의 중점)"}을 두 끝점의 좌표의 차의 절반 $(${ft(half[0])}, ${ft(half[1])})$으로 잘못 구해 기울기 $${ft(slope(P, half))}$로 답했다.`,
    },
    tri
      ? (() => {
          const N = mid(P, V[2]!);
          const w = slope(V[1]!, N);
          return {
            v: w,
            why: () =>
              `넓이를 이등분하는 중선을 꼭짓점 $\\mathrm{B}$에서 그어, 점 $\\mathrm{B}$와 변 $\\mathrm{AC}$의 중점 $(${ft(N[0])}, ${ft(N[1])})$을 잇는 직선의 기울기 $${ft(w)}$로 답했다.`,
          };
        })()
      : (() => {
          const N = mid(V[0]!, V[1]!);
          const w = slope(P, N);
          return {
            v: w,
            why: () =>
              `두 대각선의 교점 대신 변 $\\mathrm{AB}$의 중점 $(${ft(N[0])}, ${ft(N[1])})$을 지나면 넓이가 이등분된다고 보아 기울기 $${ft(w)}$로 답했다.`,
          };
        })(),
  ];
  return { P, V, T, tri, answer, slips };
}

/** 정답과 다르고 서로 다른 오답(앞의 것이 먼저) */
function distinct(...a: Args) {
  const { answer, slips } = parts(...a);
  const seen: number[] = [answer];
  return slips.filter((s) => {
    if (!nice(s.v) || seen.some((v) => close(v, s.v))) return false;
    seen.push(s.v);
    return true;
  });
}

function bad(...a: Args): string | false {
  const [shape, p, q, s1, s2, s3, s4] = a;
  if (!p || !q || Math.abs(p) === Math.abs(q))
    return "정점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  const { P, V, T, answer, slips } = parts(...a);
  if (V.flat().some((c) => Math.abs(c) > 5)) return "꼭짓점이 크다";
  if (
    shape === 0 &&
    (s3 - s1 < 2 || s4 - s2 < 2 || (s3 - s1) % 2 || (s4 - s2) % 2)
  )
    return "직사각형의 변";
  if (shape === 1 && (s3 === s4 || s3 < 1 || s4 < 1)) return "마름모의 대각선";
  if (shape === 2) {
    const area2 = (s1 - p) * (s4 - q) - (s3 - p) * (s2 - q);
    if (!area2) return "세 점이 한 직선 위에 있다";
    if (s1 >= s3) return "꼭짓점의 차례를 하나로";
  }
  if (shape < 2 && V.some((X) => close(X[0], p) && close(X[1], q)))
    return "정점이 꼭짓점이다";
  return (
    ((!Number.isInteger(T[0]) || !Number.isInteger(T[1])) &&
      "이등분하는 직선이 지나는 점이 정수가 아니다") ||
    (close(T[0], p) && "넓이를 이등분하는 직선에 기울기가 없다") ||
    (!nice(answer) && "정답이 복잡하다") ||
    (close(answer, 0) && "정답이 0 이다") ||
    (!nice(slips[0]!.v) && "정점의 부호를 바꿔 읽은 값이 서지 않는다") ||
    (close(slips[0]!.v, answer) && "정점의 부호를 바꿔 읽어도 정답이다") ||
    (slips.some((s) => close(s.v, answer)) && "실수대로 풀어도 정답이다") ||
    (slips.some((s) => close(s.v, -answer)) &&
      "정답과 부호만 다른 오답이 있다") ||
    (distinct(...a).length < 4 && "서로 다른 오답이 넷이 안 된다") ||
    (close(P[0], T[0]) && "세로선")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
      for (const x1 of span(-5, 5))
        for (const x2 of span(-5, 5))
          for (const y1 of span(-5, 5))
            for (const y2 of span(-5, 5)) {
              if (x1 < x2 && y1 < y2) yield [0, p, q, x1, y1, x2, y2];
              yield [2, p, q, x1, y1, x2, y2];
            }
      for (const c1 of span(-4, 4))
        for (const c2 of span(-4, 4))
          for (const a of span(1, 3))
            for (const b of span(1, 3)) yield [1, p, q, c1, c2, a, b];
    }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [0, 1, 2].flatMap((s) =>
    pick(
      ok.filter((a) => a[0] === s),
      `${KEY}:${BRANCH[s]}`,
      1500,
    ),
  ));
};

export const fixedPointBisect = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "m 꼴 직선이 도형의 넓이를 이등분하는 m의 값",
  ability: "understanding",
  plan: "주어진 식을 정리해 m의 값에 관계없이 지나는 점과 기울기 m을 찾고, 넓이를 이등분하는 직선이 지나는 점(두 대각선의 교점 · 대변의 중점)과 그 점을 잇는 직선의 기울기로 m을 정한다.",
  why: "정점을 찾는 판단과, 도형의 넓이를 이등분하는 직선이 반드시 지나는 점을 찾는 판단이 든다.",
  concepts: [3],
  pre: [],
  prompt: [
    `네 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$, $\\mathrm{C}(@, @)$, $\\mathrm{D}(@, @)$를 꼭짓점으로 하는 직사각형 $\\mathrm{ABCD}$의 넓이를 직선 $@=0$이 이등분할 때, 실수 $m$의 값은?`,
    `네 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$, $\\mathrm{C}(@, @)$, $\\mathrm{D}(@, @)$를 꼭짓점으로 하는 마름모 $\\mathrm{ABCD}$의 넓이를 직선 $@=0$이 이등분할 때, 실수 $m$의 값은?`,
    `세 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$, $\\mathrm{C}(@, @)$를 꼭짓점으로 하는 삼각형 $\\mathrm{ABC}$의 넓이를 직선 $@=0$이 이등분할 때, 실수 $m$의 값은?`,
  ],
  args: [],
  more: {
    domain:
      "정점은 좌표가 0 이 아니고 두 좌표의 절댓값이 다른 -3 ~ 3 의 정수. 꼭짓점은 -5 ~ 5 의 정수. 직선은 y-q=m(x-p) 를 옮긴 mx-y-pm+q=0 꼴",
    when: "사각형은 정점이 꼭짓점이 아니고 두 대각선의 교점과 x좌표가 다르다. 삼각형은 정점이 꼭짓점 A 이고 변 BC 의 중점과 x좌표가 다르다. 정답과 오답의 기울기는 분모 3 이하 · 절댓값 6 이하이고, 정답과 부호만 다른 오답이 없다.",
    branch: BRANCH.join(" / "),
    load: "기울기의 분모 3 이하 · 절댓값 6 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (_s, p, q) => [`P:${p},${q}`],
    same: (...a) => {
      const { P, V } = parts(...a);
      const d = V.map((X): Pt => [X[0] - P[0], X[1] - P[1]]);
      return [`fb:${a[0]}:${placeKey(d, SYM)}`];
    },
    count: 9,
    audit(...a) {
      // 다른 길: 정답의 기울기로 그은 직선이 도형을 나눈 두 쪽의 넓이를 신발끈 공식으로 견준다
      const { P, V, answer } = parts(...a);
      const f = (X: Pt) => answer * (X[0] - P[0]) - (X[1] - P[1]);
      const side: Pt[] = [];
      const other: Pt[] = [];
      V.forEach((X, i) => {
        const Y = V[(i + 1) % V.length]!;
        const [fx, fy] = [f(X), f(Y)];
        if (fx >= -1e-12) side.push(X);
        if (fx <= 1e-12) other.push(X);
        if (fx * fy < -1e-12) {
          const t = fx / (fx - fy);
          const Z: Pt = [X[0] + t * (Y[0] - X[0]), X[1] + t * (Y[1] - X[1])];
          side.push(Z);
          other.push(Z);
        }
      });
      const area = (W: Pt[]) =>
        Math.abs(
          W.reduce(
            (s, X, i) =>
              s +
              X[0] * W[(i + 1) % W.length]![1] -
              W[(i + 1) % W.length]![0] * X[1],
            0,
          ),
        ) / 2;
      return close(area(side), area(other))
        ? false
        : "정답의 직선이 넓이를 이등분하지 않는다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [shape] = a;
    const { P, V, T, tri, answer } = parts(...a);
    const at = (X: Pt) => `(${ft(X[0])}, ${ft(X[1])})`;
    const wrong: Wrong[] = distinct(...a).map((s) => [`$${ft(s.v)}$`, s.why()]);
    const reason = tri
      ? `점 $\\mathrm{P}$는 꼭짓점 $\\mathrm{A}$이다. 꼭짓점 $\\mathrm{A}$를 지나는 직선이 변 $\\mathrm{BC}$와 만나는 점을 $\\mathrm{Q}$라 하면 두 삼각형 $\\mathrm{ABQ}$, $\\mathrm{AQC}$는 높이가 같으므로, 넓이가 같으려면 $\\overline{\\mathrm{BQ}}=\\overline{\\mathrm{QC}}$, 곧 점 $\\mathrm{Q}$는 변 $\\mathrm{BC}$의 중점 $\\mathrm{M}${at(T)}$이어야 한다.`
      : `${NAME[shape as 0 | 1]}은 두 대각선의 교점에 대하여 점대칭이므로, 그 교점을 지나는 직선은 넓이를 이등분하고 교점을 지나지 않는 직선은 넓이를 이등분하지 않는다. 두 대각선의 교점은 대각선 $\\mathrm{AC}$의 중점 $\\mathrm{M}${at(T)}$이다.`;
    const item = scrub({
      branch: BRANCH[shape]!,
      form: shape,
      slots: [...V.flatMap((X) => [ft(X[0]), ft(X[1])]), mLine(P).text],
      answer: `$${ft(answer)}$`,
      steps: [
        fixedStep(P),
        reason,
        `따라서 직선은 두 점 $\\mathrm{P}${at(P)}$, $\\mathrm{M}${at(T)}$을 지나므로 $m=\\dfrac{${ft(T[1])}-${wr(P[1])}}{${ft(T[0])}-${wr(P[0])}}=${ft(answer)}$이다.`,
      ],
      wrong,
    });
    return aim(item, seat(a));
  },
  check(slots, form) {
    const n = form === 2 ? 3 : 4;
    const V = Array.from(
      { length: n },
      (_, i) => [num(slots[2 * i]!), num(slots[2 * i + 1]!)] as const,
    );
    const text = slots[2 * n]!;
    const [F0, F1] = splitK(text, "m");
    const P = qmeet(F0, F1);
    const point = [eq("x", P[0]), eq("y", P[1])];
    let T;
    if (form === 2) {
      // 정점이 꼭짓점 A 가 아니면 이 풀이가 서지 않는다
      if (!(P[0].eq(V[0]![0]) && P[1].eq(V[0]![1])))
        throw Error("정점이 꼭짓점 A 가 아닙니다.");
      // 무게중심은 꼭짓점 A 에서 그은 중선 위에 있다
      const three = num("3");
      T = [
        V[0]![0].add(V[1]![0]).add(V[2]![0]).div(three),
        V[0]![1].add(V[1]![1]).add(V[2]![1]).div(three),
      ] as const;
    } else {
      // 네 점이 그 사각형인지: 두 대각선이 서로 이등분(A+C = B+D)하고, 직사각형은 두 대각선의 길이 · 마름모는 이웃한 두 변의 길이가 같다
      const [A, B, C, D] = V as unknown as [
        (typeof V)[0],
        (typeof V)[0],
        (typeof V)[0],
        (typeof V)[0],
      ];
      const d2 = (X: typeof A, Y: typeof A) => {
        const [u, v] = [X[0].add(Y[0].neg()), X[1].add(Y[1].neg())];
        return u.mul(u).add(v.mul(v));
      };
      if (!(
        A[0].add(C[0]).eq(B[0].add(D[0])) && A[1].add(C[1]).eq(B[1].add(D[1]))
      ))
        throw Error("두 대각선이 서로 이등분하지 않습니다.");
      if (form === 0 ? !d2(A, C).eq(d2(B, D)) : !d2(A, B).eq(d2(B, C)))
        throw Error(`네 점이 ${NAME[form as 0 | 1]}이 아닙니다.`);
      T = qmeet(qthrough(A, C), qthrough(B, D));
    }
    const m = qslope(qthrough(P, T));
    return res(`$${qtex(m)}$`, point, E(qtex(m)));
  },
});
