/**
 * 5-26 직선과 두 좌표축으로 둘러싸인 삼각형의 넓이 (기본 · 단답형 · 그림 없음: 그리면 절편이 보인다). 설계 §2.
 *
 * 판단 하나: 직선과 두 축으로 둘러싸인 삼각형은 원점 · x절편의 점 · y절편의 점이 꼭짓점이라 넓이는 ½|x절편||y절편| 이다.
 * 막을 오해: 음의 절편을 그대로 곱한다 — 두 절편의 부호가 다르면 음의 넓이가 나온다(그런 조건을 갈래로 둔다).
 *
 * 갈래(직선이 주어진 꼴): ax+by+c=0 꼴 / 한 점과 기울기 / 두 점.
 * 같은 수: 세 꼭짓점 O, (X, 0), (0, Y) 의 배치(대칭 여덟 · 배수) — 남는 것은 두 절편의 절댓값의 비이다.
 */
import { E, coef, degree, eq, n, val } from "../../check";
import { spec } from "../../spec";
import {
  close,
  denOf,
  ft,
  gcd,
  general,
  num,
  pick,
  planeKey,
  pointLine,
  whole,
  wr,
} from "./kit";

const KEY = "axes-area";
/** 꼴, x절편 X, y절편 Y, 꼴 1 · 2 의 점 A 의 x좌표 u, 꼴 2 의 점 B 의 x좌표 w */
type Args = [form: number, X: number, Y: number, u: number, w: number];
const CUT = [-9, -8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8, 9];
const AT = [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6];

/** 직선 위에서 x좌표가 t 인 점의 y좌표: y = Y(1 − t/X) */
const yAt = (X: number, Y: number, t: number) => {
  const v = (Y * (X - t)) / X;
  return whole(v) ? Math.round(v) : v;
};
/** ax+by+c=0 꼴의 계수(x 의 계수가 양수 · 최대공약수 1): Yx + Xy − XY = 0 */
function coefs(X: number, Y: number) {
  let [a, b, c] = [Y, X, -X * Y];
  const g = gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(c));
  [a, b, c] = [a / g, b / g, c / g];
  return a < 0 ? [-a, -b, -c] : [a, b, c];
}
const keyOf = (...[, X, Y]: Args) =>
  `G:${planeKey(
    [
      [0, 0],
      [X, 0],
      [0, Y],
    ],
    { scale: true, orders: [[0, 1, 2], [0, 2, 1]] },
  )}`;
const area = (X: number, Y: number) => (Math.abs(X) * Math.abs(Y)) / 2;

export const axesArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "직선과 두 좌표축으로 둘러싸인 삼각형의 넓이",
  ability: "calculation",
  plan: "직선의 x절편과 y절편을 구하고, 원점과 두 절편의 점을 꼭짓점으로 하는 삼각형의 넓이 ½|x절편||y절편|을 구한다.",
  why: "직선의 두 절편을 구해 넓이에 쓰는 판단 하나이다. 음의 절편은 절댓값으로 길이를 잡는다.",
  concepts: [7],
  pre: [],
  bundle: "좌표축과 넓이",
  prompt: [
    `직선 $@=0$과 $x$축 및 $y$축으로 둘러싸인 삼각형의 넓이를 구하시오.`,
    `점 $(@, @)$를 지나고 기울기가 $@$인 직선과 $x$축 및 $y$축으로 둘러싸인 삼각형의 넓이를 구하시오.`,
    `두 점 $(@, @)$, $(@, @)$를 지나는 직선과 $x$축 및 $y$축으로 둘러싸인 삼각형의 넓이를 구하시오.`,
  ],
  args: [],
  more: {
    domain: "두 절편은 절댓값 2 ~ 9 의 정수, 지나는 점의 x좌표는 0 이 아닌 -6 ~ 6",
    when: "지나는 점은 축 위에 있지 않고(x좌표 ≠ 0, X) y좌표가 0 이 아닌 정수이다. 꼴 2 의 두 점은 다르다. 기울기의 분모 3 이하(꼴 1).",
    branch: "ax+by+c=0 꼴 / 한 점과 기울기 / 두 점",
    load: "넓이 ≤ 40, 좌표의 절댓값 12 이하",
    each: () =>
      pick(
        [0, 1, 2].flatMap((form) =>
          CUT.flatMap((X) =>
            CUT.flatMap((Y) =>
              (form === 0 ? [0] : AT).flatMap((u) =>
                (form === 2 ? AT : [0]).map((w): Args => [form, X, Y, u, w]),
              ),
            ),
          ),
        ),
        KEY,
      ),
    test: (form, X, Y, u, w) => {
      if (Math.abs(X) === Math.abs(Y)) return "두 절편의 절댓값이 같다";
      if (area(X, Y) > 40) return "넓이가 크다";
      if (form === 0) {
        const [a, b, c] = coefs(X, Y);
        return [a, b, c].some((v) => Math.abs(v) > 30) && "계수가 크다";
      }
      const pts = form === 1 ? [u] : [u, w];
      if (form === 2 && u >= w) return "두 점의 차례";
      for (const t of pts) {
        if (t === X) return "점이 x축 위에 있다";
        const y = yAt(X, Y, t);
        if (!whole(y) || close(y, 0) || Math.abs(y) > 12) return "점의 y좌표";
      }
      if (form === 1) {
        const m = -Y / X;
        if (!whole(m * 2) && !whole(m * 3)) return "기울기의 분모가 크다";
      }
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
  },
  make(form, X, Y, u, w) {
    const S = area(X, Y);
    const m = -Y / X;
    const tail = [
      `$x$축과의 교점은 $(${ft(X)}, 0)$, $y$축과의 교점은 $(0, ${ft(Y)})$이므로 삼각형의 밑변의 길이는 $|${ft(X)}|=${ft(Math.abs(X))}$, 높이는 $|${ft(Y)}|=${ft(Math.abs(Y))}$이다.`,
      `따라서 삼각형의 넓이는 $\\dfrac{1}{2}\\times ${ft(Math.abs(X))}\\times ${ft(Math.abs(Y))}=${ft(S)}$이다.`,
    ];
    if (form === 0) {
      const [a, b, c] = coefs(X, Y);
      const line = general(a, b, c);
      return {
        branch: "ax+by+c=0 꼴",
        form,
        slots: [line.slice(0, -2)],
        answer: `$${ft(S)}$`,
        steps: [
          `직선 $${line}$에 $y=0$을 넣으면 $x=${ft(X)}$이고, $x=0$을 넣으면 $y=${ft(Y)}$이다.`,
          ...tail,
        ],
      };
    }
    const A = [u, yAt(X, Y, u)] as const;
    if (form === 1)
      return {
        branch: "한 점과 기울기",
        form,
        slots: [A[0], A[1], ft(m)],
        answer: `$${ft(S)}$`,
        steps: [
          `점 $(${ft(A[0])}, ${ft(A[1])})$를 지나고 기울기가 $${ft(m)}$인 직선은 $${pointLine(A[0], A[1], m)}$이다.`,
          `$x=0$을 넣으면 $y=${ft(A[1])}+${wr(m)}\\times ${wr(-A[0])}=${ft(Y)}$이고, $y=0$을 넣으면 $x=${ft(X)}$이다.`,
          ...tail,
        ],
      };
    const B = [w, yAt(X, Y, w)] as const;
    return {
      branch: "두 점",
      form,
      slots: [A[0], A[1], B[0], B[1]],
      answer: `$${ft(S)}$`,
      steps: [
        `두 점을 지나는 직선의 기울기는 $\\dfrac{${ft(B[1])}-${wr(A[1])}}{${ft(B[0])}-${wr(A[0])}}=${ft(m)}$이므로 직선은 $${pointLine(A[0], A[1], m)}$이다.`,
        `$x=0$을 넣으면 $y=${ft(A[1])}+${wr(m)}\\times ${wr(-A[0])}=${ft(Y)}$이고, $y=0$을 넣으면 $x=${ft(X)}$이다.`,
        ...tail,
      ],
    };
  },
  check(slots, form) {
    // 다른 길: 직선을 px + qy = r 로 두고 두 절편 r/p, r/q 로 넓이 |r²/(pq)|/2 를 구한다.
    let p: number, q: number, r: number;
    if (form === 0) {
      const [a, b, c] = general2(String(slots[0]));
      [p, q, r] = [a, b, -c];
    } else {
      const v = slots.map((s) => num(String(s)));
      const [x1, y1] = [v[0], v[1]];
      const m = form === 1 ? v[2] : (v[3] - v[1]) / (v[2] - v[0]);
      // y − y1 = m(x − x1) → −m x + y = y1 − m x1
      [p, q, r] = [-m, 1, y1 - m * x1];
    }
    if (close(p, 0) || close(q, 0) || close(r, 0)) throw Error("삼각형이 생기지 않습니다.");
    const S = Math.abs((r * r) / (p * q)) / 2;
    // 두 절편도 해설에 있어야 한다 — 넓이는 절편의 부호를 바꾸어도 같아서, 부호를 바꾼 발문을 넓이만으로는 못 가른다.
    const fr = (v: number) => n(Math.round(v * denOf(v)), denOf(v));
    return {
      answer: `$${ft(S)}$`,
      facts: [[eq("x", fr(r / p)), eq("y", fr(r / q))]],
    };
  },
});

/** `2x-3y+12` 꼴의 글에서 x · y 의 계수와 상수항 — 검산 쪽(일차식만) */
function general2(text: string): [number, number, number] {
  const f = E(text);
  if (degree(f, "x") > 1 || degree(f, "y") > 1) throw Error("일차식이 아닙니다.");
  const q = (s: Parameters<typeof val>[0]) => {
    const v = val(s);
    return Number(v.n) / Number(v.d);
  };
  const a = coef(f, "x", 1);
  const b = coef(f, "y", 1);
  if (degree(a, "y") > 0) throw Error("xy 항이 있습니다.");
  return [q(a), q(b), q(coef(coef(f, "x", 0), "y", 0))];
}
