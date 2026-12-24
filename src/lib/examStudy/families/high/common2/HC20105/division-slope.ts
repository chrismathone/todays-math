/**
 * 5-2 내분점 · 중점 · 무게중심을 지나고 기울기가 주어진 직선 위의 점 (응용 · 단답형 · 그림 ○ 주어진 점 — 구할 점은 그리지
 * 않는다). 설계 §2.
 *
 * 판단: 지나는 점을 앞 차시(HC20103 내분점 · 중점, HC20104 무게중심)로 구한 뒤, 그 점과 기울기로 직선을 세우고(5-1 과 같은
 * 판단) 주어진 좌표를 넣는다. 그림은 일을 한다 — 주어진 점의 좌표는 그림에서만 읽는다(5-3 과 같은 짜임, 첫 묶음 검토 결정 7).
 * 막을 오해: 내분의 비를 거꾸로 · 중점 대신 끝점 · 무게중심 대신 꼭짓점이나 변의 중점 — 그 점으로 구한 값이 정답과 같아지는
 * 조건(주어진 기울기가 선분 AB · 중선의 기울기와 같다)은 고르지 않는다(`test`).
 *
 * 갈래: 내분점 / 중점 / 무게중심. 묻는 것: 점 (c, k) 의 k · 점 (k, c) 의 k.
 * 같은 수: 주어진 점 · 지나는 점 · 구할 점의 배치(평행이동 · 대칭 여덟 · 배수 · 끝점의 맞바꿈과 비의 맞바꿈).
 * 같은 두 끝점(세 꼭짓점)은 이 유형에서 한 번만 쓴다.
 */
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  P,
  close,
  denOf,
  drawnOf,
  figure,
  ft,
  gcd,
  num,
  planeKey,
  pointLine,
  readNamed,
  readText,
  sampled,
  seg,
  sg,
  shows,
  whole,
  wr,
  xPart,
} from "./kit";

const KEY = "division-slope";
/** 갈래(0 내분점 · 1 중점 · 2 무게중심), A, B, C(무게중심만), 비 m:n(내분점만), 기울기 p/q, 묻는 것(0: (c, k) · 1: (k, c)), c */
type Args = [
  kind: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  m: number,
  n: number,
  p: number,
  q: number,
  ask: number,
  c: number,
];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
const RATIOS: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];
const SLOPES: readonly (readonly [number, number])[] = [1, 2, 3].flatMap((q) =>
  [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]
    .filter((p) => gcd(p, q) === 1)
    .map((p) => [p, q] as const),
);
const C6 = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const NAMES = [["A", "B"], ["A", "B"], ["A", "B", "C"]] as const;

const given = (...[kind, ax, ay, bx, by, cx, cy]: Args): Pt[] =>
  kind === 2
    ? [
        [ax, ay],
        [bx, by],
        [cx, cy],
      ]
    : [
        [ax, ay],
        [bx, by],
      ];
/** 지나는 점: 내분점 · 중점 · 무게중심 */
function through(kind: number, pts: readonly Pt[], m: number, n: number): Pt {
  const [A, B] = pts as [Pt, Pt];
  if (kind === 0) return [(m * B[0] + n * A[0]) / (m + n), (m * B[1] + n * A[1]) / (m + n)];
  if (kind === 1) return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const C = pts[2]!;
  return [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
}
/** 점 D 를 지나고 기울기가 s 인 직선 위의 점 (c, k) 또는 (k, c) 의 k */
const kOf = (D: Pt, s: number, ask: number, c: number) =>
  ask === 0 ? D[1] + s * (c - D[0]) : D[0] + (c - D[1]) / s;
/** 막을 오해가 지나는 점: 비를 거꾸로 · 중점 · 끝점 · 꼭짓점 · 변의 중점 */
function slipPoints(kind: number, pts: readonly Pt[], m: number, n: number): Pt[] {
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const [A, B] = pts as [Pt, Pt];
  if (kind === 0) return [through(0, pts, n, m), mid(A, B), A, B];
  if (kind === 1) return [A, B];
  const C = pts[2]!;
  return [A, B, C, mid(A, B), mid(B, C), mid(C, A)];
}
const keyOf = (...a: Args) => {
  const [kind, , , , , , , m, n, p, q, ask, c] = a;
  const pts = given(...a);
  const D = through(kind, pts, m, n);
  const k = kOf(D, p / q, ask, c);
  const T: Pt = ask === 0 ? [c, k] : [k, c];
  const orders =
    kind === 2
      ? [
          [0, 1, 2, 3, 4],
          [0, 2, 1, 3, 4],
          [1, 0, 2, 3, 4],
          [1, 2, 0, 3, 4],
          [2, 0, 1, 3, 4],
          [2, 1, 0, 3, 4],
        ]
      : [
          [0, 1, 2, 3],
          [1, 0, 2, 3],
        ];
  return `B2:${kind}:${planeKey([...pts, D, T], {
    move: true,
    scale: true,
    orders,
    tag: ask ? "x" : "y",
    swap: ask ? "y" : "x",
  })}`;
};
/** 같은 끝점(꼭짓점)을 다시 쓰지 않는 열쇠 */
const pointsKey = (...a: Args) =>
  `B2p:${given(...a)
    .map((p) => p.join(","))
    .sort()
    .join(";")}`;
const dotsOf = (pts: readonly Pt[], kind: number) =>
  pts.map((at, i) => ({ at, name: NAMES[kind]![i]! }));
const crowd = (pts: readonly Pt[], kind: number): string | null => {
  try {
    figure({ dots: dotsOf(pts, kind) });
    return null;
  } catch {
    return "그림의 이름표가 붐빈다";
  }
};
const at = (m: number, n: number, a: number, b: number) =>
  `\\dfrac{${m}\\times ${wr(b)}+${n}\\times ${wr(a)}}{${m}+${n}}`;

export const divisionSlope = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "내분점 · 중점 · 무게중심을 지나고 기울기가 주어진 직선 위의 점",
  ability: "calculation",
  plan: "지나는 점(내분점 · 중점 · 무게중심)의 좌표를 구하고, 그 점과 기울기로 직선 y-y₁=m(x-x₁)을 세운 뒤 주어진 좌표를 넣는다.",
  why: "앞 차시의 공식으로 지나는 점을 구하는 판단에, 한 점과 기울기로 직선을 세워 점의 좌표를 구하는 판단이 더해진다.",
  concepts: [1],
  pre: [],
  bundle: "한 점과 기울기",
  figure: { only: "주어진 점 A, B(무게중심은 C 까지)의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}$, $${P("B")}$가 있다. 선분 $${seg("AB")}$를 $@:@$로 내분하는 점을 지나고 기울기가 $@$인 직선이 점 $(@, k)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}$, $${P("B")}$가 있다. 선분 $${seg("AB")}$를 $@:@$로 내분하는 점을 지나고 기울기가 $@$인 직선이 점 $(k, @)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}$, $${P("B")}$가 있다. 선분 $${seg("AB")}$의 중점을 지나고 기울기가 $@$인 직선이 점 $(@, k)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}$, $${P("B")}$가 있다. 선분 $${seg("AB")}$의 중점을 지나고 기울기가 $@$인 직선이 점 $(k, @)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `그림과 같이 좌표평면 위에 세 점 $${P("A")}$, $${P("B")}$, $${P("C")}$가 있다. 삼각형 $${P("ABC")}$의 무게중심을 지나고 기울기가 $@$인 직선이 점 $(@, k)$를 지날 때, 상수 $k$의 값을 구하시오.`,
    `그림과 같이 좌표평면 위에 세 점 $${P("A")}$, $${P("B")}$, $${P("C")}$가 있다. 삼각형 $${P("ABC")}$의 무게중심을 지나고 기울기가 $@$인 직선이 점 $(k, @)$를 지날 때, 상수 $k$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "주어진 점의 두 좌표는 절댓값 2 ~ 6 의 정수, 비는 1:2 · 1:3 · 2:3 과 그 맞바꿈, 기울기는 분모 3 이하 · 분자 절댓값 5 이하, c 는 0 이 아닌 -6 ~ 6 의 정수",
    when: "주어진 점들의 x좌표끼리, y좌표끼리 서로 다르고 1 차이도 아니다(그림의 눈금 수가 밀리지 않게). 지나는 점의 좌표가 0 이 아닌 정수이다. k 가 0 이 아닌 정수이다. 비를 거꾸로 · 중점 · 끝점 · 꼭짓점 · 변의 중점을 지나는 직선으로 구한 값이 정답과 다르다. 그림의 이름표가 붐비지 않는다.",
    branch: "내분점 / 중점 / 무게중심",
    load: "k 의 절댓값 12 이하",
    each: () =>
      sampled(KEY, 9000, (one): Args => {
        const kind = one([0, 1, 2]);
        const [m, n] = kind === 0 ? one(RATIOS) : [1, 1];
        const [p, q] = one(SLOPES);
        return [
          kind,
          one(R),
          one(R),
          one(R),
          one(R),
          kind === 2 ? one(R) : 0,
          kind === 2 ? one(R) : 0,
          m,
          n,
          p,
          q,
          one([0, 1]),
          one(C6),
        ];
      }),
    test: (...a) => {
      const [kind, , , , , , , m, n, p, q, ask, c] = a;
      const pts = given(...a);
      const xs = pts.map((t) => t[0]);
      const ys = pts.map((t) => t[1]);
      if (new Set(xs).size !== xs.length || new Set(ys).size !== ys.length)
        return "주어진 점의 좌표가 겹친다";
      // 눈금이 1 차이로 붙으면 그리는 쪽이 눈금 수를 옆으로 밀어, 수가 다른 점의 점선 밑에 선다(x 4 · 5 · 6 에서 5 와 6 이 자리를 바꿨다).
      const near = (vs: readonly number[]) => vs.some((v, i) => vs.some((w, j) => i !== j && Math.abs(v - w) === 1));
      if (near(xs) || near(ys)) return "주어진 점의 좌표가 1 차이라 그림의 눈금 수가 밀린다";
      if (kind === 2 && (pts[1]![0] - pts[0]![0]) * (pts[2]![1] - pts[0]![1]) === (pts[1]![1] - pts[0]![1]) * (pts[2]![0] - pts[0]![0]))
        return "세 점이 한 직선 위";
      const D = through(kind, pts, m, n);
      if (!D.every(whole) || D.some((v) => v === 0)) return "지나는 점이 정수가 아니거나 축 위";
      const s = p / q;
      if (close(ask === 0 ? c - D[0] : c - D[1], 0)) return "구할 점이 지나는 점과 한 줄";
      const k = kOf(D, s, ask, c);
      if (!whole(k) || close(k, 0) || Math.abs(k) > 12) return "k 가 간단하지 않다";
      for (const W of slipPoints(kind, pts, m, n))
        if (close(kOf(W, s, ask, c), k)) return "오해한 점으로도 같은 값";
      return crowd(pts, kind) ?? false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a), pointsKey(...a)],
    count: 8,
    // 더해지는 판단(지나는 점을 공식으로 구함)을 빼면: 비를 거꾸로 넣거나, 끝점 · 꼭짓점 A 를 지나는 직선으로 본다.
    drop: (...a) => {
      const [kind, , , , , , , m, n, p, q, ask, c] = a;
      const pts = given(...a);
      const W = kind === 0 ? through(0, pts, n, m) : pts[0]!;
      return `$${ft(kOf(W, p / q, ask, c))}$`;
    },
    audit(...a) {
      const [kind, , , , , , , m, n, p, q, ask, c] = a;
      const pts = given(...a);
      const D = through(kind, pts, m, n);
      // 다른 길: 내분점은 A + m/(m+n)·(B−A), 무게중심은 A 에서 변 BC 의 중점까지의 2:1 내분점
      const [A, B] = pts as [Pt, Pt];
      const alt: Pt =
        kind === 0
          ? [A[0] + (m / (m + n)) * (B[0] - A[0]), A[1] + (m / (m + n)) * (B[1] - A[1])]
          : kind === 1
            ? [A[0] + (B[0] - A[0]) / 2, A[1] + (B[1] - A[1]) / 2]
            : [
                A[0] + (2 / 3) * ((B[0] + pts[2]![0]) / 2 - A[0]),
                A[1] + (2 / 3) * ((B[1] + pts[2]![1]) / 2 - A[1]),
              ];
      if (!close(alt[0], D[0]) || !close(alt[1], D[1])) return "다른 길로 구한 지나는 점이 다르다";
      // y=sx+b 로 놓고 b 를 구해 다시 k
      const s = p / q;
      const b = D[1] - s * D[0];
      const k2 = ask === 0 ? s * c + b : (c - b) / s;
      if (!close(k2, kOf(D, s, ask, c))) return "다른 길로 구한 k 가 다르다";
      return false;
    },
  },
  make(...a) {
    const [kind, , , , , , , m, n, p, q, ask, c] = a;
    const pts = given(...a);
    const [A, B] = pts as [Pt, Pt];
    const D = through(kind, pts, m, n);
    const s = p / q;
    const k = kOf(D, s, ask, c);
    const dots = dotsOf(pts, kind);
    const find =
      kind === 0
        ? `선분 $${seg("AB")}$를 $${m}:${n}$으로 내분하는 점의 좌표는 $\\left(${at(m, n, A[0], B[0])}, ${at(m, n, A[1], B[1])}\\right)$, 즉 $(${ft(D[0])}, ${ft(D[1])})$이다.`
        : kind === 1
          ? `선분 $${seg("AB")}$의 중점의 좌표는 $\\left(\\dfrac{${ft(A[0])}+${wr(B[0])}}{2}, \\dfrac{${ft(A[1])}+${wr(B[1])}}{2}\\right)$, 즉 $(${ft(D[0])}, ${ft(D[1])})$이다.`
          : `삼각형 $${P("ABC")}$의 무게중심의 좌표는 $\\left(\\dfrac{${ft(A[0])}+${wr(B[0])}+${wr(pts[2]![0])}}{3}, \\dfrac{${ft(A[1])}+${wr(B[1])}+${wr(pts[2]![1])}}{3}\\right)$, 즉 $(${ft(D[0])}, ${ft(D[1])})$이다.`;
    const last =
      ask === 0
        ? `직선의 방정식에 $x=${ft(c)}$를 넣으면 $y=${ft(D[1])}+${wr(s)}\\times ${wr(c - D[0])}=${ft(k)}$이므로 $k=${ft(k)}$이다.`
        : close(s, 1)
          ? `직선의 방정식에 $y=${ft(c)}$를 넣으면 $${ft(c - D[1])}=${xPart(s, D[0])}$에서 $x=${ft(k)}$이므로 $k=${ft(k)}$이다.`
          : `직선의 방정식에 $y=${ft(c)}$를 넣으면 $${ft(c - D[1])}=${xPart(s, D[0])}$에서 $x${sg(-D[0])}=${ft((c - D[1]) / s)}$, $x=${ft(k)}$이므로 $k=${ft(k)}$이다.`;
    return {
      branch: ["내분점", "중점", "무게중심"][kind]!,
      form: kind * 2 + ask,
      slots: kind === 0 ? [m, n, ft(s), c] : [ft(s), c],
      answer: `$${ft(k)}$`,
      steps: [
        readText(dots),
        find,
        `점 $(${ft(D[0])}, ${ft(D[1])})$를 지나고 기울기가 $${ft(s)}$인 직선의 방정식은 $${pointLine(D[0], D[1], s)}$이다.`,
        last,
      ],
      figure: figure({ dots }),
    };
  },
  check(slots, form, _c, g, raw) {
    const kind = Math.floor(form / 2);
    const ask = form % 2;
    const v = slots.map(num);
    const [m, n, s, c] = kind === 0 ? v : [1, 1, v[0]!, v[1]!];
    const pts = readNamed(g, raw, NAMES[kind]!);
    const dots = dotsOf(pts, kind);
    if (!shows(g, dots)) throw Error("그림에 주어진 점이 다 없습니다.");
    if (denOf(s) > 3 || close(s, 0)) throw Error("기울기가 알맞지 않습니다.");
    // 다른 길: 지나는 점을 벡터로(A + t(B−A) · 무게중심은 세 점의 평균) 구하고, 직선을 y=sx+b 로 놓는다.
    const [A, B] = pts as [Pt, Pt];
    const D: Pt =
      kind === 2
        ? [(A[0] + B[0] + pts[2]![0]) / 3, (A[1] + B[1] + pts[2]![1]) / 3]
        : [A[0] + (m! / (m! + n!)) * (B[0] - A[0]), A[1] + (m! / (m! + n!)) * (B[1] - A[1])];
    const b = D[1] - s! * D[0];
    const k = ask === 0 ? s! * c! + b : (c! - b) / s!;
    return withGraph({ answer: `$${ft(k)}$`, facts: [] }, drawnOf({ dots }));
  },
});
