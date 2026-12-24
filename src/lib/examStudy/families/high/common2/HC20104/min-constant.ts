/**
 * 4-25★ 거리의 제곱의 합의 최솟값이 주어질 때 상수 (심화중 · 서술형 · 그림 없음). 설계 §4(원 #32 — 공통수학1 HC10213
 * 이차함수의 최대 · 최소 · 이차방정식).
 *
 * 묶음 «PA²+PB²+PC²»: 꼭짓점 A 의 x좌표가 a 이다. 세 가지를 이어야 한다 — ① 합이 무게중심에서 최소라는 것 ② 그 최솟값을
 * a 의 이차식으로 나타내는 것(x 쪽 최솟값 = Σx² − (Σx)²/3) ③ 최솟값이 m 이라는 이차방정식을 풀어 a 의 값 둘을 모두 구하는 것.
 * 두 근은 두 점 B, C 의 x좌표의 평균에 대하여 대칭이다. `drop` 은 x 쪽 상수항에서 3 으로 나누지 않은 풀이(일차식이 된다)의 답이다.
 * 갈래: 두 값의 부호가 같다 / 다르다.
 *
 * 같은 수: a 의 두 값을 넣은 네 점의 모양(평행이동 · 대칭).
 */
import { E, int, n, need, plus, res, times } from "../../check";
import { spec } from "../../spec";
import { P, ft, seg, shapeKey, type Pt } from "./kit";

const KEY = "min-constant";
/** A(a, y1), B(p, y2), C(q, y3), 최솟값 m — r1 < r2 는 a 의 두 값(만들 때만) */
type Args = [
  y1: number,
  p: number,
  y2: number,
  q: number,
  y3: number,
  m: number,
];

const parts = (...[y1, p, y2, q, y3, m]: Args) => {
  const s = p + q;
  const K = 3 * (p * p + q * q) - s * s;
  const Sy = y1 + y2 + y3;
  const Qy = y1 * y1 + y2 * y2 + y3 * y3;
  const Y = Qy - (Sy * Sy) / 3;
  /** a² − s·a + c = 0 */
  const c = (K + 3 * Y - 3 * m) / 2;
  const D = s * s - 4 * c;
  const r =
    D >= 0 && Number.isInteger(Math.sqrt(D))
      ? [(s - Math.sqrt(D)) / 2, (s + Math.sqrt(D)) / 2]
      : [];
  return { s, K, Sy, Qy, Y, c, D, r };
};
function bad(...x: Args): string | false {
  const [y1, p, y2, q, y3, m] = x;
  const { r, Sy, s } = parts(...x);
  if (r.length !== 2 || !r.every(Number.isInteger))
    return "a 의 값이 정수 둘이 아니다";
  const [r1, r2] = r;
  const tri = (a: number) => (p - a) * (y3 - y1) - (y2 - y1) * (q - a) !== 0;
  return (
    (r1 === r2 && "a 의 값이 하나다") ||
    (r.some((v) => v === 0 || Math.abs(v) > 9) && "a 가 0 이거나 크다") ||
    ([y1, p, y2, q, y3].some((v) => v === 0) && "주어진 좌표에 0 이 있다") ||
    (new Set([y1, y2, y3]).size < 3 && "y좌표가 같은 꼭짓점이 있다") ||
    (p === q && "두 점 B, C 의 x좌표가 같다") ||
    (r.some((v) => v === p || v === q) && "a 가 B 나 C 의 x좌표와 같다") ||
    (!r.every(tri) && "세 꼭짓점이 한 직선 위에 있다") ||
    (Sy === 0 && "무게중심의 y좌표가 0 이다") ||
    (s === 0 && "두 점 B, C 의 x좌표의 합이 0 이다") ||
    ((m <= 0 || m > 150) && "최솟값이 크거나 양수가 아니다") ||
    (Math.abs(r1) === Math.abs(r2) && "두 값이 부호만 다르다")
  );
}
const branchOf = (...x: Args) => {
  const [r1, r2] = parts(...x).r;
  return r1 * r2 > 0 ? "두 값의 부호가 같다" : "두 값의 부호가 다르다";
};
function candidates(): Args[] {
  const out: Args[] = [];
  const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
  let seed = 20125;
  const pick = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return R[Math.floor((seed / 2147483648) * R.length)];
  };
  for (let i = 0; i < 120000 && out.length < 4000; i++) {
    const [y1, p, y2, q, y3] = [pick(), pick(), pick(), pick(), pick()];
    const s = p + q;
    const r1 = pick();
    const r2 = s - r1;
    const K = 3 * (p * p + q * q) - s * s;
    const Qy = y1 * y1 + y2 * y2 + y3 * y3;
    const Sy = y1 + y2 + y3;
    // m = (K + 3Y − 2·r1·r2)/3, 3Y = 3Qy − Sy²
    const m3 = K + 3 * Qy - Sy * Sy - 2 * r1 * r2;
    if (m3 % 3 !== 0) continue;
    const x: Args = [y1, p, y2, q, y3, m3 / 3];
    if (!bad(...x)) out.push(x);
  }
  return out;
}
const keyOf = (...x: Args) => {
  const [y1, p, y2, q, y3] = x;
  const [r1, r2] = parts(...x).r;
  return `mink:${shapeKey([[r1, y1] as Pt, [r2, y1] as Pt, [p, y2] as Pt, [q, y3] as Pt])}`;
};

export const minConstant = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "거리의 제곱의 합의 최솟값이 주어질 때 상수",
  ability: "reasoning",
  plan: "합이 무게중심에서 최소임을 쓰고, x 쪽과 y 쪽의 최솟값을 각각 구해 최솟값을 a 의 이차식으로 나타낸 뒤, 최솟값이 m 이라는 이차방정식을 풀어 a 의 값을 모두 구한다.",
  why: "꼭짓점의 좌표에 문자가 있으면 무게중심도 움직이므로 최솟값이 a 의 이차식이 된다는 것과, 그 식이 m 이라는 방정식의 근이 둘이라는 것을 함께 읽어야 한다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-12-c1", "h1-02-06-c1"],
  bundle: "PA²+PB²+PC²",
  prompt: `세 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$과 좌표평면 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$의 최솟값이 $@$일 때, 상수 $a$의 값을 모두 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "주어진 좌표는 0 이 아닌 -6 ~ 6 의 정수, a 의 두 값은 0 이 아닌 절댓값 9 이하의 서로 다른 정수",
    when: "a 의 두 값이 모두 삼각형을 만들고 B, C 의 x좌표와 다르며 부호만 다르지 않다. 세 y좌표가 다르고 그 합과 B, C 의 x좌표의 합이 0 이 아니다. 최솟값은 150 이하의 자연수.",
    branch: "두 값의 부호가 같다 / 다르다",
    load: "최솟값 150 이하",
    each: () => candidates().slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    // 묶음 «PA²+PB²+PC²» 가 40 문항을 넘지 않도록 4-26 의 넷과 합쳐 열 문항만 낸다(갈래 둘에 셋씩).
    count: 6,
    // x 쪽 상수항에서 3 으로 나누지 않으면 일차방정식이 되어 값이 하나 나온다.
    drop: (...x) => {
      const [, p, , q, , m] = x;
      const { s, Y } = parts(...x);
      return `$${ft((p * p + q * q - s * s + Y - m) / (2 * s))}$`;
    },
    audit(...x) {
      // 다른 길: 두 값 a 에 대하여 무게중심에서의 값 GA² + GB² + GC² 를 직접 잰다.
      const [y1, p, y2, q, y3, m] = x;
      for (const a of parts(...x).r) {
        const V: Pt[] = [
          [a, y1],
          [p, y2],
          [q, y3],
        ];
        const G: Pt = [(a + p + q) / 3, (y1 + y2 + y3) / 3];
        const v = V.reduce(
          (t, u) => t + (u[0] - G[0]) ** 2 + (u[1] - G[1]) ** 2,
          0,
        );
        if (Math.abs(v - m) > 1e-9) return "무게중심에서의 값이 m 이 아니다";
      }
      return false;
    },
  },
  make(...x) {
    const [y1, p, y2, q, y3, m] = x;
    const { s, K, Sy, Qy, Y, c, r } = parts(...x);
    const [r1, r2] = r;
    const Qx = p * p + q * q;
    const term = (k: number, v: string) =>
      k === 0
        ? ""
        : `${k > 0 ? "+" : "-"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`;
    const lin = (k: number) => (k === 0 ? "" : k > 0 ? `+${k}` : `${k}`);
    const sq = (v: string, k: number) =>
      `(${v}${k > 0 ? `-${k}` : `+${-k}`})^2`;
    const xMin = `\\dfrac{2a^2${term(-2 * s, "a")}${lin(K)}}{3}`;
    const factor = (v: number) => `(a${v > 0 ? `-${v}` : `+${-v}`})`;
    const ans = `$a=${r1}$ 또는 $a=${r2}$`;
    const C1 = [
      `$x$에 대한 식의 최솟값은 $a^2+${Qx}-\\dfrac{(a${lin(s)})^2}{3}=${xMin}$이다.`,
      "$x$에 대한 식의 최솟값을 $a$의 식으로 세웠으나 정리를 틀렸다.",
      `무게중심의 $x$좌표 $\\dfrac{a${lin(s)}}{3}$를 넣어 세 꼭짓점과의 $x$좌표의 차의 제곱을 더해도 된다.`,
      `상수항에서 $(a${lin(s)})^2$을 $3$으로 나누지 않아 최솟값을 $a^2+${Qx}-(a${lin(s)})^2$으로 놓았다.`,
    ] as const;
    const C2 = [
      `$y$에 대한 식의 최솟값은 $${ft(Y)}$이다.`,
      "$y$에 대한 식을 정리했으나 최솟값을 틀렸다.",
      `무게중심의 $y$좌표 $${ft(Sy / 3)}$를 넣어 세 꼭짓점과의 $y$좌표의 차의 제곱을 더해도 된다.`,
      `$y$좌표의 제곱의 합 $${Qy}$를 그대로 최솟값으로 놓았다.`,
    ] as const;
    const C3 = [
      `$${xMin}+${ft(Y)}=${m}$에서 $a^2${term(-s, "a")}${lin(c)}=0$, $${factor(r1)}${factor(r2)}=0$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
      "방정식을 세웠으나 $a$의 값 하나를 빠뜨리거나 틀렸다.",
      "근의 공식으로 풀어도 된다.",
      `인수분해한 뒤 $a=${r2}$만 답했다.`,
      [0, 1],
    ] as const;
    return {
      branch: branchOf(...x),
      slots: [y1, p, y2, q, y3, m],
      answer: ans,
      steps: [
        `$${P("P")}(x, y)$라 하면 $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$은 $x$에 대한 식 $(x-a)^2+${sq("x", p)}+${sq("x", q)}$과 $y$에 대한 식 $${sq("y", y1)}+${sq("y", y2)}+${sq("y", y3)}$의 합이다. 두 식은 각각 세 좌표의 평균에서 최소이므로 점 $${P("P")}$가 무게중심일 때 최소이다.`,
        `$x$에 대한 식은 $3x^2-2(a${lin(s)})x+a^2+${Qx}=3\\left(x-\\dfrac{a${lin(s)}}{3}\\right)^2+a^2+${Qx}-\\dfrac{(a${lin(s)})^2}{3}$이다.`,
        C1,
        `$y$에 대한 식은 $3y^2${term(-2 * Sy, "y")}+${Qy}=3\\left(y${Sy > 0 ? `-${ft(Sy / 3)}` : `+${ft(-Sy / 3)}`}\\right)^2+${ft(Y)}$이다.`,
        C2,
        C3,
        `따라서 ${ans}이다.`,
      ],
    };
  },
  check(slots) {
    const [y1, p, y2, q, y3, m] = slots.map(int);
    // 다른 길: a 를 -40 ~ 40 에서 하나씩 넣어 무게중심에서의 값(9 배)이 9m 인 것을 모은다.
    const found: number[] = [];
    for (let a = -40; a <= 40; a++) {
      const S = [a + p + q, y1 + y2 + y3];
      const nine =
        (3 * a - S[0]) ** 2 +
        (3 * p - S[0]) ** 2 +
        (3 * q - S[0]) ** 2 +
        (3 * y1 - S[1]) ** 2 +
        (3 * y2 - S[1]) ** 2 +
        (3 * y3 - S[1]) ** 2;
      if (nine === 9 * m) found.push(a);
    }
    need(found.length === 2, "a 의 값이 둘이 아닙니다.");
    const s = p + q;
    const K = 3 * (p * p + q * q) - s * s;
    const Sy = y1 + y2 + y3;
    const Y3 = 3 * (y1 * y1 + y2 * y2 + y3 * y3) - Sy * Sy;
    const xPart = plus(
      plus(times(times(E("a"), E("a")), n(2, 3)), times(E("a"), n(-2 * s, 3))),
      n(K, 3),
    );
    return res(
      `$a=${found[0]}$ 또는 $a=${found[1]}$`,
      [xPart],
      [n(Y3, 3)],
      [n(found[0]), n(found[1])],
    );
  },
});
