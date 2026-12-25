/**
 * 2-2 점 P(t, ct+d) 에 대한 PA²+PB² 의 최솟값 (응용 · 단답형 · 그림 ✕). 설계 §7.2(원 #10 · #21 · #36).
 * 재검토 HC20102a: 대입한 뒤 완전제곱식 한 번이라 판단이 하나여서 심화하에서 응용으로 옮긴다.
 *
 * 묶음 J «거리의 제곱의 합의 최솟값». 더해지는 판단: 점 P 의 두 좌표가 모두 t 의 일차식이라 PA²+PB² 의 이차항의
 * 계수가 2 가 아니라 2(1+c²) 이다. `drop` 은 P 의 y좌표를 상수 d 로 본(P 가 가로로만 움직인다고 본) 풀이의 값이다.
 * 갈래: 꼭짓점의 t 가 정수 / 분수. 그림은 두지 않는다: P 의 자취를 그리면 직선이고 직선의 방정식은 뒤 차시의 것이다.
 *
 * 같은 수: 세 점을 함께 대칭(x → -x 이면 c → -c) · 두 점의 맞바꿈. 답도 한 번만 쓴다.
 */
import { int, n, res } from "../../check";
import { spec } from "../../spec";
import { P, denOf, ft, lin, minus, pick, quad, seg, square } from "./kit";

const KEY = "moving-sum-min";
/** form 0: P(t, ct+d)(d > 0) · 1: P(t, ct-|d|)(d < 0). 발문에는 |d| 를 적는다. */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  c: number,
  d: number,
];
const R = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
const C = [-3, -2, 2, 3];
const D = [-4, -3, -2, -1, 1, 2, 3, 4];

function parts(...a: Args) {
  const [ax, ay, bx, by, c, d] = a;
  // PA²+PB² = A2 t² + B1 t + C0
  const A2 = 2 * (1 + c * c);
  const B1 = -2 * (ax + bx) + 2 * c * (2 * d - ay - by);
  const C0 = ax * ax + bx * bx + (d - ay) ** 2 + (d - by) ** 2;
  const t0 = -B1 / (2 * A2);
  const answer = C0 - A2 * t0 * t0;
  // P 가 (t, d) 로 가로로만 움직인다고 본 값
  const flat = (d - ay) ** 2 + (d - by) ** 2 + (ax - bx) ** 2 / 2;
  return { A2, B1, C0, t0, answer, flat };
}

function bad(...a: Args): string | false {
  const [ax, ay, bx, by] = a;
  const p = parts(...a);
  if (ax === bx && ay === by) return "두 점이 같다";
  if (p.t0 === 0) return "꼭짓점의 t 가 0 이다";
  if (denOf(p.t0) > 10) return "꼭짓점의 t 의 분모가 크다";
  if (denOf(p.answer) > 5 || p.answer <= 0) return "최솟값의 분모가 크다";
  if (p.answer > 60) return "최솟값이 크다";
  if (Math.abs(p.flat - p.answer) < 1e-9)
    return "가로로만 움직인다고 본 값과 같다";
  return false;
}

function keyOf(...a: Args) {
  const [ax, ay, bx, by, c, d] = a;
  // x → -x 이면 점 P(-t, ct+d) = (s, -cs+d) 이다
  const forms = [
    [ax, ay, bx, by, c],
    [bx, by, ax, ay, c],
    [-ax, ay, -bx, by, -c],
    [-bx, by, -ax, ay, -c],
  ].map((f) => `${f},${d}`);
  return `msm:${forms.sort()[0]}`;
}

export const movingSumMin = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 좌표가 함께 움직이는 점에 대한 거리의 제곱의 합의 최솟값",
  ability: "reasoning",
  plan: "점 P(t, ct+d) 에서 두 점까지 거리의 제곱을 더해 t 의 이차식으로 정리하고, 완전제곱식으로 고쳐 최솟값을 구한다.",
  why: "점의 두 좌표가 모두 한 문자의 일차식일 때 두 좌표의 차를 함께 제곱해 이차항의 계수를 바르게 모으는 판단이 축 위의 점보다 하나 더해진다.",
  concepts: [1],
  pre: ["h1-02-12-c1"],
  bundle: "거리의 제곱의 합의 최솟값",
  prompt: [
    `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 실수 $t$에 대하여 점 $${P("P")}(t, @t+@)$일 때, $${seg("PA")}^2+${seg("PB")}^2$의 최솟값을 구하시오.`,
    `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 실수 $t$에 대하여 점 $${P("P")}(t, @t-@)$일 때, $${seg("PA")}^2+${seg("PB")}^2$의 최솟값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "두 점의 좌표는 -5 이상 5 이하인 정수, c 는 ±2, ±3, d 는 0 이 아닌 -4 이상 4 이하의 정수",
    when: "꼭짓점의 t 가 0 이 아니고 분모가 10 이하, 최솟값은 분모가 5 이하인 양수이고 60 이하이며, P 가 가로로만 움직인다고 본 값과 다르다.",
    branch: "꼭짓점의 t 가 정수 / 분수",
    load: "최솟값 60 이하",
    each: () => {
      const out: Args[] = [];
      for (const c of C)
        for (const d of D)
          for (const ax of R)
            for (const ay of R)
              for (const bx of R)
                for (const by of R) {
                  const a: Args = [ax, ay, bx, by, c, d];
                  if (!bad(...a)) out.push(a);
                }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    twin: (...a) => [
      keyOf(...a),
      `msm-ans:${parts(...a).answer}`,
      `msm-A:${a[0]},${a[1]}`,
    ],
    same: (...a) => [keyOf(...a)],
    count: 6,
    drop: (...a) => `$${ft(parts(...a).flat)}$`,
    audit(...a) {
      const [ax, ay, bx, by, c, d] = a;
      const p = parts(...a);
      // 다른 길: 꼭짓점의 t 에서 점 P 를 구해 두 거리의 제곱을 좌표로 바로 잰다
      const at = (t: number) => {
        const [px, py] = [t, c * t + d];
        return (
          (px - ax) ** 2 + (py - ay) ** 2 + (px - bx) ** 2 + (py - by) ** 2
        );
      };
      if (Math.abs(at(p.t0) - p.answer) > 1e-9)
        return "꼭짓점에서 잰 값이 답과 다르다";
      if (!(at(p.t0 - 0.01) > p.answer && at(p.t0 + 0.01) > p.answer))
        return "꼭짓점이 가장 작은 자리가 아니다";
      return false;
    },
  },
  make(...a) {
    const [ax, ay, bx, by, c, d] = a;
    const p = parts(...a);
    const yP = lin("t", c, d);
    return {
      branch: Number.isInteger(p.t0)
        ? "꼭짓점의 t 가 정수"
        : "꼭짓점의 t 가 분수",
      form: d > 0 ? 0 : 1,
      slots: [ax, ay, bx, by, c, Math.abs(d)],
      answer: `$${ft(p.answer)}$`,
      steps: [
        `점 $${P("P")}(t, ${yP})$와 두 점 사이의 거리를 쓰면 $${seg("PA")}^2=(${minus("t", ax)})^2+(${lin("t", c, d - ay)})^2$, $${seg("PB")}^2=(${minus("t", bx)})^2+(${lin("t", c, d - by)})^2$이다.`,
        `두 식을 전개하여 더하면 $${seg("PA")}^2+${seg("PB")}^2=${quad("t", p.A2, p.B1, p.C0)}$이다.`,
        `완전제곱식으로 고치면 $${seg("PA")}^2+${seg("PB")}^2=${square("t", p.A2, p.t0, p.answer)}$이다.`,
        `따라서 $t=${ft(p.t0)}$일 때 최솟값 $${ft(p.answer)}$을 갖는다.`,
        `그러므로 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값은 $${ft(p.answer)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [AX, AY, BX, BY, c, e] = slots.map(int);
    const d = form === 0 ? e : -e;
    // 다른 길: 선분 AB 의 중점 M 에 대하여 PA²+PB² = 2PM² + AB²/2 이고, P 가 움직이는 자취(기울기 c 인 직선) 위에서
    // PM² 의 최솟값은 (c·Mx − My + d)² / (1 + c²) 이다. 2Mx = AX+BX, 2My = AY+BY 로 정수만 셈한다.
    const top = c * (AX + BX) - (AY + BY) + 2 * d;
    const AB2 = (AX - BX) ** 2 + (AY - BY) ** 2;
    return res(n(top * top + AB2 * (1 + c * c), 2 * (1 + c * c)));
  },
});
