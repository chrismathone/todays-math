/**
 * 5-5 두 점을 지나는 직선을 ax+by+c=0 꼴로 — 과정 (기본 · 서술형 · 그림 ○ 두 점). 설계 §2.
 *
 * 묶음 «두 점»(5-3 과 같은 판단). 더해지는 판단: 직선의 방정식을 분모 없이, x 의 계수가 양수이고 세 계수의 최대공약수가
 * 1 인 꼴로 정리한다 — 빼면 y=mx+n 꼴에서 멈춘다(`drop`).
 * 갈래: 기울기가 양의 정수 · 음의 정수 / 기울기가 양의 분수 / 기울기가 음의 분수.
 * 막을 오해: 분모를 없앤 식에서 상수항을 옮길 때 부호를 바꾸지 않는다(채점 셋째 기준의 잦은 오류).
 *
 * 같은 수: 5-3 과 두 점의 배치 열쇠를 함께 쓴다(`pairKey` — 평행이동 · 대칭 · 배수 · 맞바꿈을 지운 기울기).
 */
import { E, n, product, total, x } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Marked } from "../../spec";
import {
  P,
  close,
  drawnOf,
  figure,
  ft,
  gcd,
  general,
  konst,
  num,
  term,
  pick,
  planeKey,
  pointLine,
  shows,
  slopeForm,
  wr,
} from "./kit";
import { drawing, pairKey } from "./two-points";

const KEY = "two-points-general";
type Args = [ax: number, ay: number, bx: number, by: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];

/** 기울기 p/q(q > 0, 서로소)와 일반형 계수(x 의 계수가 양수) */
function solved(...[ax, ay, bx, by]: Args) {
  const g = gcd(Math.abs(by - ay), Math.abs(bx - ax));
  let [p, q] = [(by - ay) / g, (bx - ax) / g];
  if (q < 0) [p, q] = [-p, -q];
  // q(y-ay) = p(x-ax) → px - qy + (q·ay - p·ax) = 0
  const s = p < 0 ? -1 : 1;
  return {
    p,
    q,
    m: p / q,
    co: [s * p, -s * q, s * (q * ay - p * ax)] as const,
    s,
  };
}
/** 잦은 오류를 글대로 따라간 직선 */
function slips(...a: Args) {
  const [ax, ay] = a;
  const { p, q, s } = solved(...a);
  return {
    // 상수항 −q·ay 를 오른쪽으로 옮길 때 부호를 바꾸지 않음: qy = px − p·ax − q·ay → px − qy − p·ax − q·ay = 0
    moved: [s * p, -s * q, s * (-p * ax - q * ay)] as const,
    // 점의 x좌표의 부호를 바꿈: y − ay = m(x + ax)
    flipped: [s * p, -s * q, s * (q * ay + p * ax)] as const,
    // 기울기를 거꾸로: q/p
    upside: (() => {
      const [p2, q2] = p < 0 ? [-q, -p] : [q, p];
      return [p2, -q2, q2 * ay - p2 * ax] as const;
    })(),
  };
}
const lineOf = (c: readonly number[]) => general(c[0], c[1], c[2]);
const keyOf = (...a: Args) =>
  `B:${planeKey(
    [
      [a[0], a[1]],
      [a[2], a[3]],
    ],
    { move: true, scale: true, orders: [[0, 1], [1, 0]] },
  )}`;

export const twoPointsGeneral = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "두 점을 지나는 직선의 방정식을 일반형으로",
  ability: "calculation",
  plan: "두 점으로 기울기를 구하고, 한 점과 기울기로 직선의 방정식을 세운 뒤, 분모를 없애고 한쪽으로 옮겨 정리한다.",
  why: "두 점으로 직선을 세우는 판단 하나에 ax+by+c=0 꼴로 정리하는 계산이 더해진다.",
  concepts: [2, 4],
  pre: [],
  bundle: "두 점",
  figure: { both: "두 점 A, B 의 좌표" },
  prompt: `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 방정식을 $ax+by+c=0$ 꼴로 나타내는 과정을 서술하시오. (단, $a>0$이고 $a$, $b$, $c$는 최대공약수가 $1$인 정수이다.)`,
  args: [],
  more: {
    domain: "두 점의 좌표는 절댓값 2 이상 6 이하의 정수",
    when: "두 점의 x좌표도 y좌표도 다르다. 기울기가 ±1 이 아니다. 상수항이 0 이 아니다(원점을 지나지 않는다). 세 계수의 절댓값 20 이하.",
    branch: "기울기가 정수 / 기울기가 양의 분수 / 기울기가 음의 분수",
    load: "계수의 절댓값 20 이하",
    each: () =>
      pick(
        R.flatMap((ax) =>
          R.flatMap((ay) => R.flatMap((bx) => R.map((by): Args => [ax, ay, bx, by]))),
        ),
        KEY,
      ),
    test: (...a) => {
      const [ax, ay, bx, by] = a;
      if (ax === bx || ay === by) return "두 점의 좌표가 같다";
      if (ax > bx) return "A 를 왼쪽에";
      const { m, co } = solved(...a);
      return (
        (close(Math.abs(m), 1) && "기울기가 ±1") ||
        (close(co[2], 0) && "직선이 원점을 지난다") ||
        (co.some((c) => Math.abs(c) > 20) && "계수가 크다")
      );
    },
    twin: keyOf,
    same: (...a) => [pairKey(...a)],
    count: 8,
    drop: (...a) => {
      const { m, co } = solved(...a);
      return `$${slopeForm(m, -co[2] / co[1])}$`;
    },
    audit: (...a) => {
      const [ax, ay, bx, by] = a;
      const { m, co } = solved(...a);
      const on = (c: readonly number[], x: number, y: number) =>
        close(c[0] * x + c[1] * y + c[2], 0);
      // 다른 길: 점 B 를 넣어 세워도 같은 직선 · y=px+q 에 두 점을 넣은 연립방정식
      if (!on(co, ax, ay) || !on(co, bx, by)) return "정답 직선이 두 점을 지나지 않는다";
      const k = (ay * bx - by * ax) / (bx - ax);
      if (!close(-co[2] / co[1], k) || !close(-co[0] / co[1], m))
        return "연립으로 구한 직선이 정답과 다르다";
      const s = slips(...a);
      // 잦은 오류를 글대로: 각 오류 직선은 정답과 다르다
      for (const [name, c] of Object.entries(s))
        if (c.every((v, i) => close(v, co[i]))) return `오류 ${name} 가 정답과 같다`;
      // 부호를 바꾼 직선은 (−ax, ay) 를 지난다 · 거꾸로 구한 기울기의 직선은 A 를 지나고 기울기가 1/m
      if (!on(s.flipped, -ax, ay)) return "x좌표의 부호를 바꾼 직선이 글과 다르다";
      if (!on(s.upside, ax, ay) || !close(-s.upside[0] / s.upside[1], 1 / m))
        return "기울기를 거꾸로 한 직선이 글과 다르다";
      // 상수항을 옮길 때 부호를 그대로: q(y − ay) = p(x − ax) 의 −q·ay 를 오른쪽에 그대로 −q·ay 로
      const { p, q, s: sg1 } = solved(...a);
      if (!close(s.moved[2], sg1 * (-p * ax - q * ay)))
        return "상수항의 부호를 그대로 둔 직선이 글과 다르다";
      return false;
    },
  },
  make(...a) {
    const [ax, ay, bx, by] = a;
    const { p, q, m, co } = solved(...a);
    const s = slips(...a);
    const line = pointLine(ax, ay, m);
    const answer = lineOf(co);
    const slope = `\\dfrac{${ft(by)}-${wr(ay)}}{${ft(bx)}-${wr(ax)}}=${ft(m)}`;
    // 분모를 없앤 식: q(y − ay) = p(x − ax) 를 전개한 꼴
    const cleared = `${term(q, "y", true)}${konst(-q * ay, false)}=${term(p, "x", true)}${konst(-p * ax, false)}`;
    const steps: (string | Marked)[] = [
      "두 점으로 기울기를 구하고, 한 점과 그 기울기로 직선의 방정식을 세운 뒤 분모를 없애고 모든 항을 한쪽으로 옮긴다.",
      [
        `두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 기울기는 $${slope}$이다.`,
        "기울기를 두 점의 좌표의 차로 나타낸 식을 세웠으나 계산을 틀렸다.",
        `직선을 $y=px+k$로 놓고 두 점의 좌표를 넣은 연립방정식을 풀어 $p=${ft(m)}$, $k=${ft(-co[2] / co[1])}$을 구해도 된다.`,
        `기울기를 $x$좌표의 차를 $y$좌표의 차로 나누어 $${ft(1 / m)}$로 구했다. 그 기울기로 이어서 바르게 정리해 $${lineOf(s.upside)}$를 얻었으면 이어지는 두 기준은 만점, 답의 기준은 $0$점이다.`,
      ],
      [
        `점 $${P("A")}(${ft(ax)}, ${ft(ay)})$를 지나고 기울기가 $${ft(m)}$인 직선이므로 $${line}$이다.`,
        "한 점과 기울기로 직선의 방정식을 세웠으나 점의 좌표를 잘못 넣었다.",
        `점 $${P("B")}(${ft(bx)}, ${ft(by)})$를 넣어 $${pointLine(bx, by, m)}$로 세워도 된다.`,
        `점의 $x$좌표의 부호를 바꾸어 $${pointLine(-ax, ay, m)}$로 세웠다. 이어서 바르게 정리해 $${lineOf(s.flipped)}$를 얻었으면 셋째 기준은 만점, 답의 기준은 $0$점이다.`,
      ],
      [
        q === 1
          ? `괄호를 풀면 $${cleared}$이고, 모든 항을 한쪽으로 옮기면 $${answer}$이다.`
          : `양변에 $${q}$를 곱하면 $${cleared}$이고, 모든 항을 한쪽으로 옮기면 $${answer}$이다.`,
        q === 1
          ? "괄호를 풀었으나 항을 옮겨 정리하는 과정에서 계수를 틀렸다."
          : "분모를 없앴으나 항을 옮겨 정리하는 과정에서 계수를 틀렸다.",
        `$${slopeForm(m, -co[2] / co[1])}$로 정리한 뒤 ${q === 1 ? "" : `양변에 $${q}$를 곱하고 `}모든 항을 한쪽으로 옮겨도 된다.`,
        `상수항 $${ft(-q * ay)}$를 옮길 때 부호를 바꾸지 않아 $${lineOf(s.moved)}$를 얻었다.`,
      ],
      `따라서 구하는 직선의 방정식은 $${answer}$이다.`,
    ];
    return {
      branch: q === 1 ? "기울기가 정수" : p > 0 ? "기울기가 양의 분수" : "기울기가 음의 분수",
      slots: [ax, ay, bx, by],
      answer: `$${answer}$`,
      steps,
      figure: figure(drawing(ax, ay, bx, by)),
    };
  },
  check(slots, _form, _c, g) {
    const [ax, ay, bx, by] = slots.map(num);
    if (ax === bx) throw Error("두 점의 x좌표가 같습니다.");
    if (!shows(g, drawing(ax, ay, bx, by).dots)) throw Error("그림에 두 점이 없습니다.");
    // 다른 길: 두 점을 지나는 직선 (by−ay)(x−ax) − (bx−ax)(y−ay) = 0 을 정리하고 공약수로 나눈다.
    let [A, B, C] = [by - ay, -(bx - ax), -(by - ay) * ax + (bx - ax) * ay];
    const g0 = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(C)) || 1;
    [A, B, C] = [A / g0, B / g0, C / g0];
    if (A < 0) [A, B, C] = [-A, -B, -C];
    return withGraph(
      {
        answer: `$${general(A, B, C)}$`,
        // 채점 줄마다: 기울기 · 점 A 로 세운 식의 오른쪽 m(x − ax) · 정리한 식의 왼쪽
        facts: [
          [n(by - ay, bx - ax)],
          [total(product(x, n(by - ay, bx - ax)), n(-(by - ay) * ax, bx - ax))],
          [total(product(n(A), x), product(n(B), E("y")), n(C))],
        ],
      },
      drawnOf(drawing(ax, ay, bx, by)),
    );
  },
});
