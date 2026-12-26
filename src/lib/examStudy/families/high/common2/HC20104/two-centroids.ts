/**
 * 4-27 꼭짓점 둘을 함께 쓰는 두 삼각형의 무게중심 사이의 거리 (심화중 · 단답형 · 그림 없음). 설계 §4(원 #28 — 공통수학1
 * HC10208 근과 계수의 관계).
 *
 * 판단: 두 점 A, B 는 주어지지 않는다. 두 삼각형 ABC, ABD 의 무게중심 G, H 의 좌표의 차는 (C − D)/3 이라 A, B 가 지워지고
 * GH = CD/3 이다(조건 해석 하나). 점 D 의 x좌표가 k 라 GH 가 주어지면 k 에 대한 이차방정식이 서고, 판별식이 양수라 실근이 둘이며
 * 그 곱을 근과 계수의 관계로 구한다(조건 해석 둘). 근은 무리수일 수도 있다.
 * 갈래: 무게중심 사이의 거리가 무리수 / 자연수.
 *
 * 설계와 다르게 한 것: 원 #28 은 객관식이다. 오답(3 으로 나누지 않음 · 중점으로 봄 · 2 : 1 로 봄)이 모두 «정답 + 정해진 수»
 * 꼴이고, 3 으로 나누지 않은 식은 실근이 없을 때가 많아 보기로 세울 수 없다. 단답형으로 낸다.
 * 거름: 3 으로 나누지 않은 곱 · 2 로 나눈 곱 · 두 근의 합이 정답과 다르다. 곱이 0 이 아니다.
 *
 * 같은 수: 두 점 C, D 의 y좌표의 차의 절댓값과 9GH² (x 방향 평행이동 · 뒤집기 · 배수로 같은 문항).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, ft, gcd, isSquare, seg, wr } from "./kit";

const KEY = "two-centroids";
/** C(cx, cy), D(k, dy), 9GH² = N. form 0 은 GH = √N/3, 1 은 GH = √(N/9) 가 자연수 */
type Args = [cx: number, cy: number, dy: number, N: number, form: number];
const BRANCH = ["거리가 무리수", "거리가 자연수"] as const;

const squareFree = (v: number) => {
  for (let p = 2; p * p <= v; p++) if (v % (p * p) === 0) return false;
  return true;
};
const parts = (...[cx, cy, dy, N]: Args) => {
  const dyy = dy - cy;
  const c = cx * cx + dyy * dyy - N;
  return { dyy, c, disc: N - dyy * dyy };
};
function bad(...x: Args): string | false {
  const [cx, cy, dy, N, form] = x;
  const { dyy, c, disc } = parts(...x);
  return (
    ([cx, cy, dy].some((v) => v === 0) && "주어진 좌표에 0 이 있다") ||
    (dyy === 0 && "두 점 C, D 의 y좌표가 같다") ||
    (disc <= 0 && "실근이 둘이 아니다") ||
    (form === 0 &&
      (isSquare(N) || !squareFree(N)) &&
      "거리의 근호를 더 간단히 할 수 있다") ||
    (form === 1 &&
      !(isSquare(N / 9) && Number.isInteger(N / 9)) &&
      "거리가 자연수가 아니다") ||
    (c === 0 && "곱이 0 이다") ||
    (Math.abs(c) > 60 && "곱의 절댓값이 크다") ||
    (c === 2 * cx && "곱이 두 근의 합과 같다") ||
    (isSquare(disc) && form === 0 && "거리가 무리수인데 근이 정수다") ||
    (N > 120 && "거리가 크다")
  );
}
function candidates(): Args[] {
  const out: Args[] = [];
  const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
  for (const cx of R)
    for (const cy of R)
      for (const dy of R) {
        for (let N = 2; N <= 120; N++)
          if (!isSquare(N)) out.push([cx, cy, dy, N, 0]);
        for (let t = 1; t <= 3; t++) out.push([cx, cy, dy, 9 * t * t, 1]);
      }
  // 같은 조건이 앞쪽에 몰리지 않게 섞는다.
  let seed = 20127;
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((seed / 2147483648) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const keyOf = (...x: Args) => {
  let a = Math.abs(parts(...x).dyy);
  let N = x[3];
  for (
    let g = gcd(a, Math.floor(Math.sqrt(N)));
    g > 1;
    g = gcd(a, Math.floor(Math.sqrt(N)))
  ) {
    if (N % (g * g) !== 0) break;
    a /= g;
    N /= g * g;
  }
  return `tc:${a}|${N}`;
};

export const twoCentroids = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "꼭짓점 둘을 함께 쓰는 두 삼각형의 무게중심 사이의 거리",
  ability: "reasoning",
  plan: "두 무게중심의 좌표의 차가 (C − D)/3 이라 GH = CD/3 임을 보이고, k 에 대한 이차방정식을 세워 두 실근의 곱을 근과 계수의 관계로 구한다.",
  why: "주어지지 않은 두 점 A, B 가 무게중심의 차에서 지워진다는 것과, 거리 조건이 k 에 대한 이차방정식이라 실근이 둘이라는 것을 함께 읽어야 한다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-08-c1"],
  prompt: [
    `서로 다른 네 점 $${P("A")}$, $${P("B")}$, $${P("C")}(@, @)$, $${P("D")}(k, @)$에 대하여 삼각형 $${P("ABC")}$와 삼각형 $${P("ABD")}$의 무게중심을 각각 $${P("G")}$, $${P("H")}$라 하자. $${seg("GH")}=\\dfrac{\\sqrt{@}}{3}$일 때, 모든 실수 $k$의 값의 곱을 구하시오.`,
    `서로 다른 네 점 $${P("A")}$, $${P("B")}$, $${P("C")}(@, @)$, $${P("D")}(k, @)$에 대하여 삼각형 $${P("ABC")}$와 삼각형 $${P("ABD")}$의 무게중심을 각각 $${P("G")}$, $${P("H")}$라 하자. $${seg("GH")}=@$일 때, 모든 실수 $k$의 값의 곱을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "C 의 좌표와 D 의 y좌표는 0 이 아닌 -6 ~ 6 의 정수, 9GH² 는 120 이하(무리수이면 제곱인수가 없다)",
    when: "두 점 C, D 의 y좌표가 다르고 k 에 대한 이차방정식이 서로 다른 두 실근을 가진다. 곱은 0 이 아니고 절댓값 60 이하이며 두 근의 합과 다르다.",
    branch: BRANCH.join(" / "),
    load: "곱의 절댓값 60 이하",
    each: () => candidates().slice(0, 6000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 3 으로 나누지 않아 CD = GH 로 놓은 곱
    drop: (...x) => {
      const { dyy } = parts(...x);
      return `$${ft(x[0] * x[0] + dyy * dyy - x[3] / 9)}$`;
    },
    audit(...x) {
      // 다른 길: 두 근을 직접 구해 곱한다.
      const [cx, , , N] = x;
      const { dyy, c } = parts(...x);
      const s = Math.sqrt(N - dyy * dyy);
      if (Math.abs((cx + s) * (cx - s) - c) > 1e-9)
        return "두 근의 곱이 다르다";
      return false;
    },
  },
  make(...x) {
    const [cx, cy, dy, N, form] = x;
    const { dyy, c, disc } = parts(...x);
    const t = Math.sqrt(N / 9);
    const shown = form === 0 ? `\\dfrac{\\sqrt{${N}}}{3}` : `${t}`;
    const sq = `(k${cx > 0 ? `-${cx}` : `+${-cx}`})^2`;
    return {
      branch: BRANCH[form],
      form,
      slots: [cx, cy, dy, form === 0 ? N : t],
      answer: `$${c}$`,
      steps: [
        `$${P("A")}(a, b)$, $${P("B")}(p, q)$라 하면 $${P("G")}\\left(\\dfrac{a+p${cx > 0 ? `+${cx}` : cx}}{3}, \\dfrac{b+q${cy > 0 ? `+${cy}` : cy}}{3}\\right)$, $${P("H")}\\left(\\dfrac{a+p+k}{3}, \\dfrac{b+q${dy > 0 ? `+${dy}` : dy}}{3}\\right)$이다.`,
        `두 점의 $x$좌표의 차는 $\\dfrac{${cx}-k}{3}$, $y$좌표의 차는 $\\dfrac{${cy}-${wr(dy)}}{3}=${ft((cy - dy) / 3)}$이므로 $${seg("GH")}^2=\\dfrac{${sq}+${dyy * dyy}}{9}$이다. 곧 $${seg("GH")}=\\dfrac{1}{3}${seg("CD")}$이다.`,
        `$${seg("GH")}=${shown}$에서 $${sq}+${dyy * dyy}=${N}$, 곧 $k^2${cx > 0 ? `-${2 * cx}` : `+${-2 * cx}`}k${c > 0 ? `+${c}` : c}=0$이다.`,
        `$(k${cx > 0 ? `-${cx}` : `+${-cx}`})^2=${disc}$이고 $${disc}>0$이므로 실근은 둘이다. 근과 계수의 관계에서 두 근의 곱은 $${c}$이다.`,
        `따라서 모든 실수 $k$의 값의 곱은 $${c}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [cx, cy, dy, g] = slots.map(int);
    const N = form === 0 ? g : 9 * g * g;
    // 다른 길: A, B 를 아무렇게나 두고 9GH² 를 k 의 이차식으로 세 값에서 읽어 낸다.
    const A = [1, 7];
    const B = [-2, 3];
    const f = (k: number) => {
      const G = [A[0] + B[0] + cx, A[1] + B[1] + cy];
      const H = [A[0] + B[0] + k, A[1] + B[1] + dy];
      return (G[0] - H[0]) ** 2 + (G[1] - H[1]) ** 2;
    };
    const [f0, f1, fm] = [f(0), f(1), f(-1)];
    const a2 = (f1 + fm - 2 * f0) / 2;
    const b1 = (f1 - fm) / 2;
    const c0 = f0 - N;
    need(a2 === 1, "k² 의 계수가 1 이 아닙니다.");
    need(b1 * b1 - 4 * a2 * c0 > 0, "실근이 둘이 아닙니다.");
    return res(`$${c0 / a2}$`, [n((b1 * b1) / 4 - c0)], [n(c0)]);
  },
});
