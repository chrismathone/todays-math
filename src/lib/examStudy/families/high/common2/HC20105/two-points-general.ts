/**
 * 5-5 두 점을 지나는 직선을 ax+by+c=0 꼴로 — 과정 (기본 · 서술형 · 그림 없음). 설계 §2.
 *
 * 묶음 «두 점»(5-3 과 같은 판단). 더해지는 판단: 직선의 방정식을 분모 없이, x 의 계수가 양수이고 세 계수의 최대공약수가
 * 1 인 꼴로 정리한다 — 빼면 y=mx+n 꼴에서 멈춘다(`drop`).
 * 갈래: 기울기가 정수 / 기울기가 양의 분수 / 기울기가 음의 분수.
 * 막을 오해: 한쪽으로 옮길 때 상수항의 부호를 바꾸지 않는다(채점 둘째 기준의 잦은 오류). 옮기는 쪽은 해설과 같다 —
 * 기울기가 양수이면 좌변의 항을 우변으로(좌변의 상수항 −q·y₁ 이 옮겨진다), 음수이면 우변의 항을 좌변으로(우변의 상수항
 * −p·x₁ 이 옮겨진다)(첫 묶음 검토 18).
 *
 * 첫 묶음 검토의 반영: 그림을 뺐다(23 · 결정 7 의 «그림이 하는 일이 없는 유형»). 좌표를 발문에서 빼면 여덟 문항의 발문
 * 글이 같아지는데, 서술형 틀은 문항을 발문 글로 찾아(`family.ts` 의 `cases.find`) 채점 줄을 남의 것과 견준다 — 그래서
 * 좌표는 발문에 둔다(총괄에 물음 msg_b1d0f9450509). 채점 줄은 둘(기울기 · 정리)이고, 점과 기울기로 세운 식은
 * 배점 없는 줄이다 — 별책 높이 228.6mm. 만점 문장에 점수를 주는 까닭(차의 비 · 조건 a>0 과 최대공약수 1)을 함께 적는다(9 ·
 * 15). 연립방정식으로 푼 답안이 두 기준 모두에서 갈 곳이 있다(14). 기울기를 뒤집은 답안은 첫 기준의 부분 점수다(17).
 * 점 A 의 두 좌표가 같으면 좌표를 바꿔 넣은 실수가 드러나지 않아 두지 않는다(21).
 *
 * 같은 수: 5-3 과 두 점의 배치 열쇠를 함께 쓴다(`pairKey` · `interceptKeys` — 평행이동 · 대칭 · 배수 · 맞바꿈을 지운 기울기).
 * 한 점과 다른 점의 한 좌표가 같은 두 문항(한 좌표만 다르다)도 함께 두지 않는다(20).
 */
import { E, n, product, total, x } from "../../check";
import { spec, type Marked } from "../../spec";
import {
  P,
  close,
  ft,
  gcd,
  general,
  konst,
  num,
  term,
  pick,
  planeKey,
  pointLine,
  slopeForm,
  wr,
} from "./kit";
import { interceptKeys, nearKeys, pairKey } from "./two-points";

const KEY = "two-points-general";
type Args = [ax: number, ay: number, bx: number, by: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];

/** 기울기 p/q(q > 0, 서로소)와 일반형 계수(x 의 계수가 양수 · 세 계수가 서로소) */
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
/**
 * 상수항의 부호를 바꾸지 않고 옮긴 직선. 분모를 없앤 식 qy − q·y₁ = px − p·x₁ 에서
 * 기울기가 양수이면 좌변을 우변으로: 0 = px − p·x₁ − qy − q·y₁ · 음수이면 우변을 좌변으로: qy − q·y₁ − px − p·x₁ = 0.
 * 두 경우 모두 x 의 계수는 양수이고 상수항은 −p·x₁ − q·y₁ 이다.
 */
const moved = (...a: Args) => {
  const [ax, ay] = a;
  const { p, q, s } = solved(...a);
  return [s * p, -s * q, -p * ax - q * ay] as const;
};
const lineOf = (c: readonly number[]) => general(c[0]!, c[1]!, c[2]!);
const keyOf = (...a: Args) =>
  `B:${planeKey(
    [
      [a[0], a[1]],
      [a[2], a[3]],
    ],
    {
      move: true,
      scale: true,
      orders: [
        [0, 1],
        [1, 0],
      ],
    },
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
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$를 지나는 직선의 방정식을 $ax+by+c=0$ 꼴로 나타내는 과정을 서술하시오. (단, $a>0$이고 $a$, $b$, $c$는 최대공약수가 $1$인 정수이다.)`,
  args: [],
  more: {
    domain: "두 점의 좌표는 절댓값 2 이상 6 이하의 정수",
    when: "두 점의 x좌표도 y좌표도 다르다. 기울기가 ±1 이 아니다. 상수항이 0 이 아니다(원점을 지나지 않는다). 세 계수의 절댓값 20 이하. 점 A 의 두 좌표가 다르다.",
    branch: "기울기가 정수 / 기울기가 양의 분수 / 기울기가 음의 분수",
    load: "계수의 절댓값 20 이하",
    each: () =>
      pick(
        R.flatMap((ax) =>
          R.flatMap((ay) =>
            R.flatMap((bx) => R.map((by): Args => [ax, ay, bx, by])),
          ),
        ),
        KEY,
      ),
    test: (...a) => {
      const [ax, ay, bx, by] = a;
      if (ax === bx || ay === by) return "두 점의 좌표가 같다";
      if (ax > bx) return "A 를 왼쪽에";
      if (ax === ay) return "A 의 두 좌표가 같다";
      const { m, co } = solved(...a);
      return (
        (close(Math.abs(m), 1) && "기울기가 ±1") ||
        (close(co[2], 0) && "직선이 원점을 지난다") ||
        (co.some((c) => Math.abs(c) > 20) && "계수가 크다")
      );
    },
    twin: keyOf,
    same: (...a) => [
      pairKey(...a),
      ...interceptKeys(...a),
      ...nearKeys("N5", ...a),
    ],
    count: 8,
    drop: (...a) => {
      const { m, co } = solved(...a);
      return `$${slopeForm(m, -co[2] / co[1])}$`;
    },
    audit: (...a) => {
      const [ax, ay, bx, by] = a;
      const { p, q, m, co } = solved(...a);
      const on = (c: readonly number[], x: number, y: number) =>
        close(c[0]! * x + c[1]! * y + c[2]!, 0);
      // 다른 길: 점 B 를 넣어 세워도 같은 직선 · y=px+q 에 두 점을 넣은 연립방정식
      if (!on(co, ax, ay) || !on(co, bx, by))
        return "정답 직선이 두 점을 지나지 않는다";
      const k = (ay * bx - by * ax) / (bx - ax);
      if (!close(-co[2] / co[1], k) || !close(-co[0] / co[1], m))
        return "연립으로 구한 직선이 정답과 다르다";
      // 오류를 글대로: 분모를 없앤 식의 두 변을 [y 의 계수, x 의 계수, 상수항] 으로 적고, 해설이 옮기는 쪽을 따라
      // 옮겨지는 변의 상수항만 부호를 그대로 둔다.
      const left = { x: 0, y: q, c: -q * ay };
      const right = { x: p, y: 0, c: -p * ax };
      const slip =
        p > 0
          ? [right.x - left.x, right.y - left.y, right.c + left.c] // 좌변을 우변으로: 좌변의 상수항만 그대로
          : [left.x - right.x, left.y - right.y, left.c + right.c]; // 우변을 좌변으로: 우변의 상수항만 그대로
      if (!slip.every((v, i) => close(v, moved(...a)[i]!)))
        return "상수항의 부호를 그대로 둔 직선이 글과 다르다";
      if (moved(...a).every((v, i) => close(v, co[i]!)))
        return "상수항의 부호를 그대로 두어도 정답이다";
      // 빼는 순서를 분자와 분모에서 다르게 한 기울기는 −m 이고 m 과 다르다
      if (close((by - ay) / (ax - bx), m))
        return "빼는 순서를 바꾼 기울기가 정답과 같다";
      return false;
    },
  },
  make(...a) {
    const [ax, ay, bx, by] = a;
    const { p, q, m, co } = solved(...a);
    const line = pointLine(ax, ay, m);
    const answer = lineOf(co);
    const slope = `\\dfrac{${ft(by)}-${wr(ay)}}{${ft(bx)}-${wr(ax)}}=${ft(m)}`;
    // 분모를 없앤 식: q(y − ay) = p(x − ax) 를 전개한 꼴
    const cleared = `${term(q, "y", true)}${konst(-q * ay, false)}=${term(p, "x", true)}${konst(-p * ax, false)}`;
    const first = q === 1 ? "괄호를 풀면" : `양변에 $${q}$를 곱하면`;
    const way =
      p > 0 ? "좌변의 항을 모두 우변으로" : "우변의 항을 모두 좌변으로";
    const kept =
      p > 0
        ? `좌변의 상수항 $${ft(-q * ay)}$`
        : `우변의 상수항 $${ft(-p * ax)}$`;
    const neg = lineOf(co.map((c) => -c));
    const dbl = lineOf(co.map((c) => 2 * c));
    // 별책 높이(228.6mm): 채점 줄은 둘(기울기 · 정리)이다. 재검토 HC20105b-3: 점과 기울기로 세운 식을 기준 2 의 만점 앞에 둔다.
    // 채점 기준표가 앞 기준의 오류를 뒤에서 다시 깎지 않는다고 적으므로, 오류 칸에는 잘못 자체만 적는다.
    const steps: (string | Marked)[] = [
      q === 1
        ? "두 점으로 기울기를 구하고, 한 점과 그 기울기로 세운 직선의 방정식의 괄호를 풀어 한쪽으로 정리한다."
        : "두 점으로 기울기를 구하고, 한 점과 그 기울기로 세운 직선의 방정식의 분모를 없애 한쪽으로 정리한다.",
      [
        `두 점 $${P("A")}$, $${P("B")}$를 지나는 직선의 기울기는 $y$좌표의 차를 $x$좌표의 차로 나눈 $${slope}$이다.`,
        `기울기를 좌표의 차로 나타냈으나 계산을 틀렸거나, $x$좌표의 차를 $y$좌표의 차로 나누어 $${ft(1 / m)}$로 구했다.`,
        "$y=px+k$나 $ax+by+c=0$에 두 점의 좌표를 넣은 연립방정식을 바르게 세워 풀어도 된다.",
        `분자와 분모에서 빼는 순서를 다르게 하여 기울기를 $${ft(-m)}$로 구했다.`,
      ],
      [
        `점 $${P("A")}(${ft(ax)}, ${ft(ay)})$를 지나고 기울기가 $${ft(m)}$인 직선의 방정식 $${line}$의 ${first} $${cleared}$이고, ${way} 옮기면 $${answer}$이다. $x$의 계수가 양수이고 세 계수의 최대공약수가 $1$이므로 조건에 맞다.`,
        `직선의 방정식을 바르게 세웠으나 정리하지 못했거나 계수를 틀렸거나, 점의 좌표를 잘못 넣은 식을 바르게 정리했거나, $${neg}$ 또는 $${dbl}$처럼 $a>0$이나 최대공약수 $1$의 조건만 어긴 식을 답했다.`,
        `$${slopeForm(m, -co[2] / co[1])}$로 고쳐 정리하거나, 연립방정식으로 구한 $a$, $b$, $c$의 비를 조건에 맞게 골라도 된다.`,
        `${kept}의 부호를 바꾸지 않고 옮겨 $${lineOf(moved(...a))}$를 얻었다.`,
      ],
      `이 식에 점 $${P("B")}(${ft(bx)}, ${ft(by)})$의 좌표를 넣어도 등식이 성립하므로 두 점을 모두 지난다.`,
      `따라서 구하는 직선의 방정식은 $${answer}$이다.`,
    ];
    return {
      branch:
        q === 1
          ? "기울기가 정수"
          : p > 0
            ? "기울기가 양의 분수"
            : "기울기가 음의 분수",
      slots: [ax, ay, bx, by],
      answer: `$${answer}$`,
      steps,
    };
  },
  check(slots) {
    const [ax, ay, bx, by] = slots.map(num);
    if (ax === bx) throw Error("두 점의 x좌표가 같습니다.");
    // 다른 길: 두 점을 지나는 직선 (by−ay)(x−ax) − (bx−ax)(y−ay) = 0 을 정리하고 공약수로 나눈다.
    let [A, B, C] = [by - ay, -(bx - ax), -(by - ay) * ax + (bx - ax) * ay];
    const g0 = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(C)) || 1;
    [A, B, C] = [A / g0, B / g0, C / g0];
    if (A < 0) [A, B, C] = [-A, -B, -C];
    return {
      answer: `$${general(A, B, C)}$`,
      // 채점 줄마다: 기울기 · 정리한 식의 왼쪽
      facts: [
        [n(by - ay, bx - ax)],
        [total(product(n(A), x), product(n(B), E("y")), n(C))],
      ],
    };
  },
});
