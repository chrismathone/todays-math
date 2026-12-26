/**
 * 4-13 세 변의 중점으로 꼭짓점과 무게중심 사이의 거리 — 서술 (응용 · 서술형 · 그림 없음). 설계 §4(원 #15).
 *
 * 판단: 세 변의 중점 D(AB), E(BC), F(CA) 로 꼭짓점 A 를 되살린다 — 세 식을 더해 세 좌표의 합을 얻고, 마주 보는 변 BC 의
 * 식을 뺀다(A = D + F − E). 무게중심은 세 중점을 꼭짓점으로 하는 삼각형의 무게중심과 같다. 그 뒤 선분 AG 의 길이를 잰다.
 * 4-6 과 묻는 것이 같지만 꼭짓점이 주어지지 않아 판단이 다르다.
 * 갈래: 길이가 자연수 / 근호가 남는다.
 *
 * 채점: ① 꼭짓점 A 의 좌표(2점) ② 무게중심과 선분 AG 의 길이(2점, ① 의 값으로) ③ 답(1점). 다른 풀이(사각형 ADEF 가
 * 평행사변형 · AG = 2/3·AE)는 뒤 기준까지 만점이다. A 와 마주 보는 변을 잘못 짚은 잘못은 ① 에서만 깎는다.
 *
 * 같은 수: 세 중점의 삼각형(`triKey`).
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  byLane,
  centroid,
  d2,
  ft,
  isInt,
  isSquare,
  rootText,
  seg,
  triKey,
  triangles,
  wr,
  xy,
  type Pt,
  heldBefore,
} from "./kit";

const KEY = "midpoints-distance";
/** D(AB), E(BC), F(CA) */
type Args = [
  dx: number,
  dy: number,
  ex: number,
  ey: number,
  fx: number,
  fy: number,
];

const parts = (...a: Args) => {
  const D: Pt = [a[0], a[1]];
  const Em: Pt = [a[2], a[3]];
  const F: Pt = [a[4], a[5]];
  const A: Pt = [D[0] + F[0] - Em[0], D[1] + F[1] - Em[1]];
  const B: Pt = [D[0] + Em[0] - F[0], D[1] + Em[1] - F[1]];
  const C: Pt = [Em[0] + F[0] - D[0], Em[1] + F[1] - D[1]];
  const G = centroid(D, Em, F);
  const S: Pt = [D[0] + Em[0] + F[0], D[1] + Em[1] + F[1]];
  return { D, Em, F, A, B, C, G, S, len2: d2(A, G) };
};
function bad(...a: Args): string | false {
  const { A, B, C, G, S, len2 } = parts(...a);
  const [gx, gy] = [G[0] - A[0], G[1] - A[1]];
  return (
    (!G.every(isInt) && "무게중심의 좌표가 정수가 아니다") ||
    ((S[0] === 0 || S[1] === 0) && "세 좌표의 합이 0 이다") ||
    ((gx === 0 || gy === 0) && "무게중심과 A 의 한 좌표가 같다") ||
    (Math.abs(gx) === Math.abs(gy) && "두 좌표의 차가 같다") ||
    ([A, B, C].some((p) => p.some((t) => Math.abs(t) > 12)) &&
      "꼭짓점이 멀다") ||
    (len2 > 170 && "길이가 크다") ||
    (len2 <= 1 && "길이가 1 이하이다") ||
    // 마주 보는 변을 잘못 짚어 B 나 C 를 A 로 본 풀이가 같은 길이를 내면 그 잘못을 못 가린다.
    ((d2(B, G) === len2 || d2(C, G) === len2) &&
      "다른 꼭짓점까지의 거리가 같다")
  );
}
const branchOf = (...a: Args) =>
  isSquare(parts(...a).len2) ? "길이가 자연수" : "근호가 남는다";

export const midpointsDistance = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "세 변의 중점으로 꼭짓점과 무게중심 사이의 거리",
  ability: "reasoning",
  plan: "세 변의 중점의 좌표로 세 식을 세워 더하고, 마주 보는 변의 식을 빼서 꼭짓점 A 를 구한다. 세 중점의 무게중심으로 G 를 구하고 선분 AG 의 길이를 잰다.",
  why: "꼭짓점이 주어지지 않아 중점의 식에서 되살려야 한다. A 와 마주 보는 변이 BC 라는 것을 가려야 하고, 무게중심은 꼭짓점을 모두 구하지 않아도 세 중점으로 구할 수 있다.",
  concepts: [1, 2],
  pre: ["h2-01-03-c2", "h2-01-01-c2"],
  prompt: `삼각형 $${P("ABC")}$의 세 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CA")}$의 중점을 각각 $${P("D")}(@, @)$, $${P("E")}(@, @)$, $${P("F")}(@, @)$이라 하자. 삼각형 $${P("ABC")}$의 무게중심을 $${P("G")}$라 할 때, 선분 $${seg("AG")}$의 길이를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "세 중점의 좌표는 절댓값 1 ~ 6 의 정수(점끼리 x좌표 · y좌표가 2 이상 다르다), 세 각은 25° 이상, 꼭짓점의 좌표의 절댓값은 12 이하",
    when: "무게중심의 좌표가 정수이고 좌표축 위에 있지 않다. 무게중심과 A 의 x좌표 · y좌표가 다르고 두 차의 절댓값이 다르다. B · C 까지의 거리가 정답과 다르다.",
    branch: "길이가 자연수 / 근호가 남는다",
    load: "선분 AG 의 길이의 제곱 170 이하",
    each: () =>
      byLane(
        triangles(6, 1).map(([p, q, r]): Args => [
          p[0],
          p[1],
          q[0],
          q[1],
          r[0],
          r[1],
        ]),
        (a) => !bad(...a) && branchOf(...a),
        KEY,
        1500,
      ),
    test: (...a) =>
      bad(...a) ||
      heldBefore([triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])]),
    twin: (...a) => triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]]),
    // 4-8 과 같은 열쇠: 세 중점이 같으면 묻는 값만 다른 문항이다.
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 10,
    audit(...a) {
      const { D, Em, F, A, B, C, G, len2 } = parts(...a);
      const half = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (
        ![half(A, B), half(B, C), half(C, A)].every(
          (m, i) => m[0] === [D, Em, F][i][0] && m[1] === [D, Em, F][i][1],
        )
      )
        return "되살린 꼭짓점의 중점이 주어진 중점과 다르다";
      const g = centroid(A, B, C);
      if (g[0] !== G[0] || g[1] !== G[1])
        return "세 꼭짓점의 무게중심이 세 중점의 무게중심과 다르다";
      if (Math.abs((4 / 9) * d2(A, Em) - len2) > 1e-9)
        return "AG = 2/3·AE 로 구한 길이와 다르다";
      return false;
    },
  },
  make(...a) {
    const { D, Em, F, A, B, G, S, len2 } = parts(...a);
    const L = rootText(len2);
    const ae2 = d2(A, Em);
    const [gx, gy] = [G[0] - A[0], G[1] - A[1]];
    const sum = (k: 0 | 1, v: string) =>
      `${v}_1+${v}_2=${2 * D[k]}, ${v}_2+${v}_3=${2 * Em[k]}, ${v}_3+${v}_1=${2 * F[k]}`;
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: `$${L}$`,
      steps: [
        `$${P("A")}(x_1, y_1)$, $${P("B")}(x_2, y_2)$, $${P("C")}(x_3, y_3)$이라 하면 세 중점의 좌표에서 $${sum(0, "x")}$이고 $${sum(1, "y")}$이다.`,
        [
          `$x$좌표의 세 식을 모두 더하면 $2(x_1+x_2+x_3)=${2 * S[0]}$이므로 $x_1+x_2+x_3=${S[0]}$이고, $x_1=${S[0]}-${wr(2 * Em[0])}=${A[0]}$이다. 같은 방법으로 $y_1+y_2+y_3=${S[1]}$이고 $y_1=${S[1]}-${wr(2 * Em[1])}=${A[1]}$이므로 $${P("A")}${xy(A[0], A[1])}$이다.`,
          "세 식을 더해 세 좌표의 합을 구했으나 꼭짓점 $\\mathrm{A}$의 좌표를 틀렸다.",
          `사각형 $${P("ADEF")}$는 두 쌍의 대변이 각각 평행한 평행사변형이므로 두 대각선 $${seg("AE")}$, $${seg("DF")}$의 중점이 같다는 것으로 $${P("A")}${xy(A[0], A[1])}$을 구해도 된다. 꼭짓점 $${P("A")}$를 구하지 않고 세 중점의 무게중심으로 $${P("G")}$를 구한 뒤, $${P("E")}$가 변 $${seg("BC")}$의 중점이라 $${seg("AG")}:${seg("GE")}=2:1$, 곧 $${seg("AG")}=2${seg("GE")}$임을 밝혔으면 이 기준의 만점이다.`,
          `$x_1+x_2+x_3$에서 $x_2+x_3$이 아니라 $x_3+x_1$의 값을 빼고 $y$좌표도 같이 하여 꼭짓점 $${P("A")}$를 $${xy(B[0], B[1])}$로 놓았다. 이 답안은 이 기준에서 부분 점수를 받고, 그 점으로 선분의 길이를 바르게 구했으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
        ],
        `세 중점의 $x$좌표의 합, $y$좌표의 합이 각각 $x_1+x_2+x_3$, $y_1+y_2+y_3$이므로 무게중심 $${P("G")}$는 $${xy(G[0], G[1])}$이다.`,
        [
          `$${seg("AG")}=\\sqrt{(${ft(G[0])}-${wr(A[0])})^2+(${ft(G[1])}-${wr(A[1])})^2}=\\sqrt{${wr(gx)}^2+${wr(gy)}^2}=\\sqrt{${len2}}${L === `\\sqrt{${len2}}` ? "" : `=${L}`}$이다.`,
          `무게중심 $${P("G")}$의 좌표를 구했으나 선분 $${seg("AG")}$의 길이를 틀렸다.`,
          `선분 $${seg("AE")}$는 중선이고 무게중심은 이것을 $2:1$로 내분하므로 $${seg("AE")}=${rootText(ae2)}$의 $\\dfrac{2}{3}$배로 $${seg("AG")}=${L}$을 구해도 된다. 두 점 $${P("G")}$, $${P("E")}$ 사이의 거리를 구해 $${seg("AG")}=2${seg("GE")}$로 구해도 된다.`,
          `무게중심이 중선 $${seg("AE")}$를 $1:2$로 내분한다고 보아 $${seg("AG")}$를 $${seg("AE")}$의 $\\dfrac{1}{3}$배인 $${rootText(ae2, 1, 3)}$로 놓았다.`,
          [0],
        ],
        `따라서 선분 $${seg("AG")}$의 길이는 $${L}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    const [D, M, F]: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    need(
      (M[0] - D[0]) * (F[1] - D[1]) !== (M[1] - D[1]) * (F[0] - D[0]),
      "세 중점이 한 직선 위에 있습니다.",
    );
    // 다른 길: B = D + E − F 를 먼저 구하고 A = 2D − B. 무게중심은 A 와 E 를 이은 중선을 2:1 로 내분한 점.
    const B: Pt = [D[0] + M[0] - F[0], D[1] + M[1] - F[1]];
    const A: Pt = [2 * D[0] - B[0], 2 * D[1] - B[1]];
    const G: Pt = [(A[0] + 2 * M[0]) / 3, (A[1] + 2 * M[1]) / 3];
    const len2 = (G[0] - A[0]) ** 2 + (G[1] - A[1]) ** 2;
    need(Number.isInteger(len2), "길이의 제곱이 정수가 아닙니다.");
    return res(`$${rootText(len2)}$`, [A[0], A[1]], [E(rootText(len2))]);
  },
});
