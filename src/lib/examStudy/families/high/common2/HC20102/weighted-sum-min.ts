/**
 * 2-21 축 위의 점 P 에 대한 PA²+kPB²(또는 kPA²+PB²)의 최솟값 (응용 · 단답형 · 그림 ✕). 설계 §10.1(새).
 *
 * 묶음 J «거리의 제곱의 합의 최솟값». 더해지는 판단: 계수가 다르면 이차식의 꼭짓점이 두 점의 «가운데»가 아니라
 * 계수의 비로 나눈 자리다. `drop` 은 계수를 빠뜨리고 PA²+PB² 의 최솟값을 구한 값이다.
 * 갈래: x축 위의 점 / y축 위의 점. 그림은 두지 않는다(2-1 과 같은 까닭).
 *
 * 같은 수: 축을 지키는 대칭 · 축 방향의 평행이동. 답도 한 번만 쓴다.
 */
import { int, n, res } from "../../check";
import { spec } from "../../spec";
import { P, ft, minus, pick, quad, seg, sqOf, square } from "./kit";

const KEY = "weighted-sum-min";
/**
 * axis 0: x축 · 1: y축. which 0: PA²+kPB² · 1: kPA²+PB². form = axis × 2 + which.
 * 계수 k 는 2 또는 3.
 */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  k: number,
  axis: number,
  which: number,
];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

function parts(...a: Args) {
  const [ax, ay, bx, by, k, axis, which] = a;
  const [au, av, bu, bv] = axis === 0 ? [ax, ay, bx, by] : [ay, ax, by, bx];
  const [m, w] = which === 0 ? [1, k] : [k, 1]; // m·PA² + w·PB²
  const A2 = m + w;
  const B1 = -2 * (m * au + w * bu);
  const C0 = m * (au * au + av * av) + w * (bu * bu + bv * bv);
  const s0 = (m * au + w * bu) / (m + w);
  const answer = m * av * av + w * bv * bv + (m * w * (au - bu) ** 2) / (m + w);
  const plain = av * av + bv * bv + (au - bu) ** 2 / 2;
  return { au, av, bu, bv, m, w, A2, B1, C0, s0, answer, plain };
}

function bad(...a: Args): string | false {
  const p = parts(...a);
  if (p.au === p.bu) return "두 점이 축에 수직인 한 직선 위에 있다";
  if (!Number.isInteger(p.answer)) return "최솟값이 정수가 아니다";
  if (!Number.isInteger(p.s0) || p.s0 === 0)
    return "꼭짓점의 좌표가 정수가 아니거나 0 이다";
  if (Math.abs(p.au - p.bu) > 9) return "두 점이 멀다";
  if (p.answer > 120) return "최솟값이 크다";
  if (Math.abs(p.plain - p.answer) < 1e-9) return "계수를 빠뜨린 값과 같다";
  return false;
}

function keyOf(...a: Args) {
  const [, , , , k, , which] = a;
  const p = parts(...a);
  const forms: string[] = [];
  for (const su of [1, -1])
    for (const sv of [1, -1])
      forms.push(`${su * (p.bu - p.au)},${sv * p.av},${sv * p.bv}`);
  return `wsm:${k},${which}:${forms.sort()[0]}`;
}

const word = (axis: number) => (axis === 0 ? "$x$축" : "$y$축");
const sumText = (which: number, k: number | string) =>
  which === 0
    ? `${seg("PA")}^2+${k}${seg("PB")}^2`
    : `${k}${seg("PA")}^2+${seg("PB")}^2`;

export const weightedSumMin = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "계수가 다른 거리의 제곱의 합의 최솟값",
  ability: "reasoning",
  plan: "점 P 를 축 위의 점으로 놓고 계수를 곱한 거리의 제곱의 합을 이차식으로 정리한 뒤, 완전제곱식으로 고쳐 최솟값을 구한다.",
  why: "계수가 같을 때처럼 두 점의 가운데에서 가장 작다고 보지 않고, 계수를 곱한 채로 이차식을 정리해 꼭짓점을 다시 찾는 판단이다.",
  concepts: [1],
  pre: ["h1-02-12-c1"],
  bundle: "거리의 제곱의 합의 최솟값",
  prompt: [0, 1].flatMap((axis) =>
    [0, 1].map(
      (which) =>
        `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 ${word(axis)} 위의 점 $${P("P")}$에 대하여 $${sumText(which, "@")}$의 최솟값을 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "두 점의 좌표는 절댓값이 1 이상 6 이하인 정수, 계수는 2 또는 3, 축은 x축 또는 y축",
    when: "꼭짓점의 좌표와 최솟값이 정수이고 꼭짓점이 원점이 아니며, 계수를 빠뜨린 값과 다르다.",
    branch: "x축 위의 점 / y축 위의 점",
    load: "두 점의 축을 따른 좌표의 차는 9 이하, 최솟값은 120 이하",
    each: () => {
      const out: Args[] = [];
      for (const axis of [0, 1])
        for (const which of [0, 1])
          for (const k of [2, 3])
            for (const ax of R)
              for (const ay of R)
                for (const bx of R)
                  for (const by of R) {
                    const a: Args = [ax, ay, bx, by, k, axis, which];
                    if (!bad(...a)) out.push(a);
                  }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    twin: (...a) => [
      keyOf(...a),
      `wsm-ans:${parts(...a).answer}`,
      `wsm-A:${a[0]},${a[1]}`,
    ],
    same: (...a) => [keyOf(...a)],
    count: 6,
    drop: (...a) => `$${ft(parts(...a).plain)}$`,
    audit(...a) {
      const [ax, ay, bx, by, , axis] = a;
      const p = parts(...a);
      // 다른 길: 꼭짓점과 양옆의 축 위의 점에서 좌표로 바로 잰다
      const at = (s: number) => {
        const [px, py] = axis === 0 ? [s, 0] : [0, s];
        return (
          p.m * ((px - ax) ** 2 + (py - ay) ** 2) +
          p.w * ((px - bx) ** 2 + (py - by) ** 2)
        );
      };
      if (at(p.s0) !== p.answer) return "꼭짓점에서 잰 값이 답과 다르다";
      if (!(at(p.s0 - 0.5) > p.answer && at(p.s0 + 0.5) > p.answer))
        return "꼭짓점이 가장 작은 자리가 아니다";
      return false;
    },
  },
  make(...a) {
    const [ax, ay, bx, by, k, axis, which] = a;
    const p = parts(...a);
    const x = axis === 0 ? "x" : "y";
    const at = axis === 0 ? `(${x}, 0)` : `(0, ${x})`;
    const one = (u: number, v: number) =>
      axis === 0
        ? `(${minus(x, u)})^2+${sqOf(v)}`
        : `${sqOf(v)}+(${minus(x, u)})^2`;
    const [ka, kb] = which === 0 ? ["", `${k}`] : [`${k}`, ""];
    const wrap = (c: string, t: string) => (c ? `${c}\\{${t}\\}` : `${t}`);
    return {
      branch: axis === 0 ? "x축 위의 점" : "y축 위의 점",
      form: axis * 2 + which,
      slots: [ax, ay, bx, by, k],
      answer: `$${ft(p.answer)}$`,
      steps: [
        `점 $${P("P")}$는 ${word(axis)} 위의 점이므로 $${P("P")}${at}$로 놓는다.`,
        `$${sumText(which, k)}=${wrap(ka, one(p.au, p.av))}+${wrap(kb, one(p.bu, p.bv))}$이다.`,
        `전개하여 정리하면 $${sumText(which, k)}=${quad(x, p.A2, p.B1, p.C0)}=${square(x, p.A2, p.s0, p.answer)}$이다.`,
        `따라서 $${x}=${ft(p.s0)}$일 때 최솟값 $${ft(p.answer)}$을 갖는다.`,
        `그러므로 $${sumText(which, k)}$의 최솟값은 $${ft(p.answer)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [AX, AY, BX, BY, k] = slots.map(int);
    const [axis, which] = [Math.floor(form / 2), form % 2];
    const [m, w] = which === 0 ? [1, k] : [k, 1];
    // 다른 길: 꼭짓점은 두 점을 축에 내린 수선의 발을 w:m 으로 내분하는 점이고, 그 점에서 바로 잰다
    const [au, av, bu, bv] = axis === 0 ? [AX, AY, BX, BY] : [AY, AX, BY, BX];
    const top = m * au + w * bu; // 꼭짓점의 좌표 × (m + w)
    const sum = m + w;
    // (m+w)² × 값 = m[(top − sum·au)² + sum²·av²] + w[(top − sum·bu)² + sum²·bv²]
    const num =
      m * ((top - sum * au) ** 2 + sum * sum * av * av) +
      w * ((top - sum * bu) ** 2 + sum * sum * bv * bv);
    return res(n(num, sum * sum));
  },
});
