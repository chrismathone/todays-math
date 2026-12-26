/**
 * 4-6 무게중심과 꼭짓점 사이의 거리 — 서술 (응용 · 서술형 · 그림 없음 — 재검토 HC20104a-4 로 기본에서 올렸다). 설계 §4(원 #7).
 *
 * 묶음 «무게중심의 공식»: 4-1 과 같은 판단(세 좌표의 합을 3 으로 나눈다)으로 무게중심을 구하고, 묻는 것이 다르다 — 꼭짓점
 * A 와 무게중심 G 사이의 거리(HC20101 의 두 점 사이의 거리). `drop` 은 3 으로 나누지 않은 점까지의 거리이다.
 * 갈래: 길이가 자연수 / 근호가 남는다.
 *
 * 채점: ① 무게중심의 좌표(2점) ② 선분 AG 의 길이(2점, ① 의 값으로) ③ 답(1점). 다른 풀이(중선 AM 을 2:1 로 내분 ·
 * AG = 2/3·AM — G 를 구하지 않아도 ① 이 만점)는 뒤 기준까지 만점이다. 3 으로 나누지 않은 잘못은 ① 에서만 깎는다.
 *
 * 같은 수: 세 꼭짓점의 삼각형(`triKey` — 4-1 · 4-2 와 같은 열쇠).
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  centroid,
  d2,
  ft,
  isInt,
  isSquare,
  mid,
  byLane,
  rootText,
  seg,
  sumOf,
  triKey,
  triangles,
  wr,
  xy,
  type Pt,
  heldBefore,
} from "./kit";

const KEY = "centroid-distance";
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
];

const parts = (...a: Args) => {
  const A: Pt = [a[0], a[1]];
  const B: Pt = [a[2], a[3]];
  const C: Pt = [a[4], a[5]];
  const G = centroid(A, B, C);
  const S: Pt = [A[0] + B[0] + C[0], A[1] + B[1] + C[1]];
  return { A, B, C, G, S, len2: d2(A, G) };
};
function bad(...a: Args): string | false {
  const { A, G, S, len2 } = parts(...a);
  const [dx, dy] = [G[0] - A[0], G[1] - A[1]];
  return (
    ((!isInt(G[0]) || !isInt(G[1])) && "무게중심의 좌표가 정수가 아니다") ||
    ((dx === 0 || dy === 0) && "무게중심과 A 의 한 좌표가 같다") ||
    ((G[0] === 0 || G[1] === 0) &&
      "무게중심이 좌표축 위에 있다(3 으로 나누지 않아도 그 좌표가 같다)") ||
    (Math.abs(dx) === Math.abs(dy) && "두 좌표의 차가 같다") ||
    (len2 > 170 && "길이가 크다") ||
    // 3 으로 나누지 않은 점까지의 거리 · 제곱근을 씌우지 않은 값이 정답과 같으면 그 잘못을 못 가린다.
    (d2(A, S) === len2 && "3 으로 나누지 않아도 길이가 같다") ||
    (len2 <= 1 && "제곱근을 씌우지 않아도 같다") ||
    // 다른 풀이(AG = 2/3·AM)의 글에 쓰는 중선의 길이의 제곱이 정수가 아니면 근호를 간단히 적을 수 없다.
    (!Number.isInteger(d2(parts(...a).A, mid(parts(...a).B, parts(...a).C))) &&
      "중선의 길이의 제곱이 정수가 아니다")
  );
}
const branchOf = (...a: Args) =>
  isSquare(parts(...a).len2) ? "길이가 자연수" : "근호가 남는다";

export const centroidDistance = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "무게중심과 꼭짓점 사이의 거리",
  ability: "calculation",
  plan: "세 꼭짓점의 x좌표의 합, y좌표의 합을 3 으로 나누어 무게중심 G 의 좌표를 구하고, 두 점 사이의 거리의 공식으로 선분 AG 의 길이를 구한다.",
  why: "무게중심의 공식과 두 점 사이의 거리의 공식을 차례로 쓴다. 판단할 것은 세 좌표의 합을 3 으로 나눈다는 것 하나이다.",
  concepts: [1],
  pre: ["h2-01-03-c2", "h2-01-01-c2"],
  bundle: "무게중심의 공식",
  prompt: `좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심을 $${P("G")}$라 할 때, 선분 $${seg("AG")}$의 길이를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 8 의 정수(점끼리 x좌표 · y좌표가 2 이상 다르다), 세 각은 25° 이상",
    when: "무게중심의 좌표가 정수이다. 무게중심과 A 의 x좌표 · y좌표가 다르고 두 차의 절댓값이 다르다. 3 으로 나누지 않은 점까지의 거리와 제곱근을 씌우지 않은 값이 정답과 다르다.",
    branch: "길이가 자연수 / 근호가 남는다",
    load: "선분 AG 의 길이의 제곱 170 이하",
    // 길이가 자연수인 조건이 드물어 갈래마다 따로 모은다.
    each: () =>
      byLane(
        triangles(8, 1).map(([p, q, r]): Args => [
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
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 10,
    // 3 으로 나누지 않으면(세 좌표의 합을 무게중심으로 보면) 다른 길이가 나온다.
    drop: (...a) => {
      const { A, S } = parts(...a);
      return `$${rootText(d2(A, S))}$`;
    },
    audit(...a) {
      const { A, B, C, G, len2 } = parts(...a);
      // 다른 길: 중선 AM 의 길이의 2/3
      const M = mid(B, C);
      if (Math.abs((4 / 9) * d2(A, M) - len2) > 1e-9)
        return "AG = 2/3·AM 으로 구한 길이와 다르다";
      if (Math.abs(G[0] - (A[0] + 2 * M[0]) / 3) > 1e-9)
        return "중선을 2:1 로 내분한 점이 무게중심과 다르다";
      return false;
    },
  },
  make(...a) {
    const { A, B, C, G, S, len2 } = parts(...a);
    const V = [A, B, C];
    const M = mid(B, C);
    const am2 = d2(A, M);
    const [dx, dy] = [G[0] - A[0], G[1] - A[1]];
    const coord = (k: 0 | 1) => `\\dfrac{${sumOf(V.map((p) => p[k]))}}{3}`;
    const L = rootText(len2);
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: `$${L}$`,
      steps: [
        `삼각형의 무게중심의 $x$좌표, $y$좌표는 각각 세 꼭짓점의 $x$좌표의 합, $y$좌표의 합을 $3$으로 나눈 값이다.`,
        [
          `무게중심 $${P("G")}$의 $x$좌표는 $${coord(0)}=${ft(G[0])}$, $y$좌표는 $${coord(1)}=${ft(G[1])}$이므로 $${P("G")}${xy(G[0], G[1])}$이다.`,
          "세 꼭짓점의 $x$좌표의 합과 $y$좌표의 합을 구했으나 $3$으로 나누지 않았거나, 무게중심의 좌표 하나를 틀렸다.",
          `변 $${seg("BC")}$의 중점 $${P("M")}${xy(M[0], M[1])}$을 구하고 무게중심이 선분 $${seg("AM")}$을 $2:1$로 내분하는 점임을 써서 $\\left(\\dfrac{2\\times ${wr(M[0])}+${wr(A[0])}}{3}, \\dfrac{2\\times ${wr(M[1])}+${wr(A[1])}}{3}\\right)$로 구해도 된다. 점 $${P("G")}$의 좌표를 구하지 않고 변 $${seg("BC")}$의 중점 $${P("M")}$을 구한 뒤 $${seg("AG")}=\\dfrac{2}{3}${seg("AM")}$임을 밝혔으면 이 기준의 만점이다.`,
          `세 꼭짓점의 좌표의 합을 $3$으로 나누지 않아 무게중심을 $${xy(S[0], S[1])}$로 놓았다. 이 답안은 이 기준에서 부분 점수를 받고, 그 점으로 선분의 길이를 바르게 구했으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
        ],
        `선분 $${seg("AG")}$의 길이는 두 점 $${P("A")}${xy(A[0], A[1])}$, $${P("G")}${xy(G[0], G[1])}$ 사이의 거리이다.`,
        [
          `$${seg("AG")}=\\sqrt{(${ft(G[0])}-${wr(A[0])})^2+(${ft(G[1])}-${wr(A[1])})^2}=\\sqrt{${wr(dx)}^2+${wr(dy)}^2}=\\sqrt{${len2}}${L === `\\sqrt{${len2}}` ? "" : `=${L}`}$이다.`,
          `두 점 사이의 거리의 식에 점 $${P("A")}$와 무게중심의 좌표를 넣었으나 길이를 틀렸다.`,
          `무게중심이 중선 $${seg("AM")}$을 $2:1$로 내분하므로 $${seg("AM")}=${rootText(am2)}$의 $\\dfrac{2}{3}$배로 $${seg("AG")}=${L}$을 구해도 된다.`,
          `좌표의 차의 제곱의 합 $${len2}$에 제곱근을 씌우지 않아 길이를 $${len2}$로 놓았다.`,
          [0],
        ],
        `따라서 선분 $${seg("AG")}$의 길이는 $${L}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    const [A, B, C]: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    need(
      (B[0] - A[0]) * (C[1] - A[1]) !== (B[1] - A[1]) * (C[0] - A[0]),
      "세 점이 한 직선 위에 있습니다.",
    );
    // 다른 길: 변 BC 의 중점 M 에 대하여 AG = 2/3·AM, G 는 AM 을 2:1 로 내분하는 점
    const M: Pt = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
    const G: Pt = [(A[0] + 2 * M[0]) / 3, (A[1] + 2 * M[1]) / 3];
    const am2 = (M[0] - A[0]) ** 2 + (M[1] - A[1]) ** 2;
    const len2 = (4 * am2) / 9;
    need(
      Number.isInteger(G[0]) &&
        Number.isInteger(G[1]) &&
        Number.isInteger(len2),
      "무게중심의 좌표가 정수가 아닙니다.",
    );
    return res(`$${rootText(len2)}$`, [G[0], G[1]], [E(rootText(len2))]);
  },
});
