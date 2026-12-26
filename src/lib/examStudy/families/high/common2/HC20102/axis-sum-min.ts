/**
 * 2-1 축 위의 점 P 에 대한 PA²+PB² 의 최솟값 (응용 · 객관식 · 그림 ✕). 설계 §7.2(원 #1 · #5 · #8).
 * 재검토 HC20102a: 식을 세워 완전제곱식까지 하므로 9 ~ 14(응용)와 단계가 같아 기본에서 응용으로 옮긴다.
 *
 * 묶음 J «거리의 제곱의 합의 최솟값»의 첫 유형. 점 P 를 축 위의 점 (x, 0) 으로 놓으면 PA²+PB² 이 x 의 이차식이고,
 * 완전제곱식으로 고친 꼭짓점에서 최솟값을 갖는다. 갈래: x축 위의 점 / y축 위의 점.
 * 그림은 두지 않는다: 두 점의 좌표가 발문에 다 있어 그림에서 읽을 것이 없다(HC20103 3-12 총괄 확인과 같은 까닭).
 *
 * 같은 수: 축을 지키는 대칭(축 방향의 평행이동 · 두 축에 대한 대칭) · 두 점의 맞바꿈. 답도 한 번만 쓴다.
 */
import { int, n, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type Wrong } from "../../spec";
import { P, ft, minus, pick, quad, seg, sqOf, square } from "./kit";

const KEY = "axis-sum-min";
/** axis 0: x축 위의 점 P(x, 0) · 1: y축 위의 점 P(0, y). 좌표는 축을 따라 재는 것(u)과 축에서 떨어진 것(v)으로 둔다. */
type Args = [ax: number, ay: number, bx: number, by: number, axis: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

/** 축을 따라 재는 좌표 u 와 축에서 떨어진 좌표 v 로 읽는다 */
function uv(...a: Args) {
  const [ax, ay, bx, by, axis] = a;
  return axis === 0
    ? { au: ax, av: ay, bu: bx, bv: by }
    : { au: ay, av: ax, bu: by, bv: bx };
}

function parts(...a: Args) {
  const { au, av, bu, bv } = uv(...a);
  const m = (au + bu) / 2;
  const C = au * au + av * av + bu * bu + bv * bv;
  const answer = av * av + bv * bv + (au - bu) ** 2 / 2;
  const f = (x: number) => 2 * (x - m) ** 2 + answer;
  return { au, av, bu, bv, m, C, answer, f };
}

/** 다른 길: 축 위의 점 P(좌표 s)에서 두 점까지 거리의 제곱을 좌표로 바로 잰 합 */
function direct(s: number, ...a: Args) {
  const [ax, ay, bx, by, axis] = a;
  const [px, py] = axis === 0 ? [s, 0] : [0, s];
  return (px - ax) ** 2 + (py - ay) ** 2 + (px - bx) ** 2 + (py - by) ** 2;
}

function slips(...a: Args): { v: number; why: string; again: number }[] {
  const p = parts(...a);
  const { au, av, bu, bv, m } = p;
  const x = a[4] === 0 ? "x" : "y";
  const AB2 = (au - bu) ** 2 + (av - bv) ** 2;
  const [mu, mv] = [(au + bu) / 2, (av + bv) / 2];
  return [
    {
      v: av * av + bv * bv,
      why: `$${seg("PA")}^2$, $${seg("PB")}^2$을 따로 가장 작게 하여 더했다. 두 값은 같은 점 $${P("P")}$에서 가장 작아지지 않는다.`,
      // P 가 A 의 수선의 발이면 PA² 은 가장 작고, PB² 에서 축을 따른 차의 제곱을 덜면 B 의 수선의 발에서의 PB² 이다
      again: direct(au, ...a) - (au - bu) ** 2,
    },
    {
      v: (au - bu) ** 2 / 2,
      why: `두 점이 축에서 떨어진 거리의 제곱을 빠뜨리고 축을 따른 좌표의 차만 셈했다.`,
      again: (m - au) ** 2 + (m - bu) ** 2,
    },
    {
      v: AB2 / 2,
      why: `점 $${P("P")}$가 선분 $${seg("AB")}$의 중점일 때의 값을 최솟값으로 보았다. 그 중점은 축 위에 있지 않다.`,
      again: (mu - au) ** 2 + (mv - av) ** 2 + (mu - bu) ** 2 + (mv - bv) ** 2,
    },
    {
      v: p.C - (au + bu) ** 2,
      why: `$${quad(x, 2, -2 * (au + bu), p.C)}$의 이차항의 계수 $2$를 빠뜨리고 완전제곱식으로 고쳤다.`,
      again: (au + bu) ** 2 - 2 * (au + bu) * (au + bu) + p.C,
    },
    {
      v: p.f(0),
      why: `점 $${P("P")}$를 원점에 두었을 때의 값이다.`,
      again: direct(0, ...a),
    },
    {
      v: p.f(au),
      why: `점 $${P("P")}$를 점 $${P("A")}$에서 축에 내린 수선의 발로 놓았다.`,
      again: direct(au, ...a),
    },
    {
      v: p.f(2 * m),
      why: `꼭짓점의 $${x}$좌표를 두 점의 좌표의 합 $${ft(au + bu)}$로 보았다.`,
      again: direct(au + bu, ...a),
    },
    {
      v: p.f(-m),
      why: `완전제곱식 $${square(x, 2, m, p.answer)}$에서 꼭짓점의 $${x}$좌표를 $${ft(-m)}$로 읽었다.`,
      again: direct(-m, ...a),
    },
  ];
}
const distinct = (...a: Args) => {
  const seen = new Set<number>([parts(...a).answer]);
  return slips(...a).filter(
    (s) =>
      Number.isInteger(s.v) && s.v > 0 && !seen.has(s.v) && !!seen.add(s.v),
  );
};

function bad(...a: Args): string | false {
  const p = parts(...a);
  const { au, av, bu, bv, m } = p;
  if (au === bu) return "두 점이 축에 수직인 한 직선 위에 있다";
  if ((au - bu) % 2) return "최솟값이 정수가 아니다";
  if (m === 0) return "꼭짓점이 원점이다";
  if (av + bv === 0) return "선분 AB 의 중점이 축 위에 있다";
  if (Math.abs(au - bu) > 10) return "두 점이 멀다";
  if (p.answer > 80) return "최솟값이 크다";
  const lo = distinct(...a).filter((s) => s.v < p.answer).length;
  if (lo < 1 || distinct(...a).length < 4)
    return "정답보다 작고 큰 오답이 고루 넷이 안 된다";
  return false;
}

function keyOf(...a: Args) {
  const { au, av, bu, bv } = uv(...a);
  const forms: string[] = [];
  for (const [p, q] of [
    [
      [au, av],
      [bu, bv],
    ],
    [
      [bu, bv],
      [au, av],
    ],
  ])
    for (const su of [1, -1])
      for (const sv of [1, -1])
        forms.push(`${su * (q[0] - p[0])},${sv * p[1]},${sv * q[1]}`);
  return `asm:${forms.sort()[0]}`;
}

export const axisSumMin = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "축 위의 점에 대한 거리의 제곱의 합의 최솟값",
  ability: "reasoning",
  plan: "점 P 를 축 위의 점으로 놓고 PA²+PB² 을 한 문자의 이차식으로 정리한 뒤, 완전제곱식으로 고쳐 꼭짓점에서의 값을 구한다.",
  why: "두 점 사이의 거리의 공식으로 거리의 제곱의 합을 이차식으로 만들고 이차식의 최솟값으로 바꾸는 기본 판단이다.",
  concepts: [1],
  pre: ["h1-02-12-c1"],
  bundle: "거리의 제곱의 합의 최솟값",
  prompt: [
    `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값은?`,
    `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $y$축 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값은?`,
  ],
  args: [],
  more: {
    domain: "두 점의 좌표는 절댓값이 1 이상 6 이하인 정수, 축은 x축 또는 y축",
    when: "두 점의 축을 따른 좌표의 차가 짝수(최솟값이 정수)이고 꼭짓점이 원점이 아니며, 선분 AB 의 중점이 축 위에 있지 않다(중점에서의 값과 같아지지 않게). 정답보다 작고 큰 정수 오답이 고루 넷 이상이다.",
    branch: "x축 위의 점 / y축 위의 점",
    load: "두 점의 축을 따른 좌표의 차는 10 이하, 최솟값은 80 이하",
    each: () => {
      const out: Args[] = [];
      for (const axis of [0, 1])
        for (const ax of R)
          for (const ay of R)
            for (const bx of R)
              for (const by of R) {
                const a: Args = [ax, ay, bx, by, axis];
                if (!bad(...a)) out.push(a);
              }
      return pick(out, KEY);
    },
    test: (...a) => bad(...a),
    twin: (...a) => [
      keyOf(...a),
      `asm-ans:${parts(...a).answer}`,
      `asm-A:${a[0]},${a[1]}`,
    ],
    same: (...a) => [keyOf(...a)],
    count: 8,
    audit(...a) {
      const p = parts(...a);
      // 다른 길: 꼭짓점과 그 양옆의 축 위의 점에서 좌표로 바로 잰다
      if (direct(p.m, ...a) !== p.answer)
        return "꼭짓점에서 잰 값이 답과 다르다";
      if (!(
        direct(p.m - 0.5, ...a) > p.answer && direct(p.m + 0.5, ...a) > p.answer
      ))
        return "꼭짓점이 가장 작은 자리가 아니다";
      for (const s of slips(...a))
        if (Math.abs(s.v - s.again) > 1e-9)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...a) {
    const [ax, ay, bx, by, axis] = a;
    const p = parts(...a);
    const { au, av, bu, bv, m, C } = p;
    const x = axis === 0 ? "x" : "y";
    const at = axis === 0 ? `(${x}, 0)` : `(0, ${x})`;
    const word = axis === 0 ? "$x$축" : "$y$축";
    const wrong: Wrong[] = distinct(...a).map((s) => [s.v, s.why]);
    const item = {
      branch: axis === 0 ? "x축 위의 점" : "y축 위의 점",
      form: axis,
      slots: [ax, ay, bx, by],
      answer: `$${p.answer}$`,
      steps: [
        `점 $${P("P")}$는 ${word} 위의 점이므로 $${P("P")}${at}$로 놓는다.`,
        axis === 0
          ? `$${seg("PA")}^2=(${minus(x, au)})^2+${sqOf(av)}$, $${seg("PB")}^2=(${minus(x, bu)})^2+${sqOf(bv)}$이다.`
          : `$${seg("PA")}^2=${sqOf(av)}+(${minus(x, au)})^2$, $${seg("PB")}^2=${sqOf(bv)}+(${minus(x, bu)})^2$이다.`,
        `$${seg("PA")}^2+${seg("PB")}^2=${quad(x, 2, -2 * (au + bu), C)}=${square(x, 2, m, p.answer)}$이다.`,
        `따라서 $${x}=${ft(m)}$일 때 최솟값 $${p.answer}$를 갖는다.`,
        `그러므로 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값은 $${p.answer}$이다.`,
      ],
      wrong,
    };
    return aim(item, seat(a));
  },
  check(slots, form) {
    const [AX, AY, BX, BY] = slots.map(int);
    // 다른 길: 선분 AB 의 중점 M 에 대하여 PA²+PB² = 2PM² + AB²/2 이고, PM² 은 P 가 M 에서 축에 내린 수선의 발일 때 가장 작다.
    const off = form === 0 ? AY + BY : AX + BX; // M 이 축에서 떨어진 좌표의 두 배
    const AB2 = (AX - BX) ** 2 + (AY - BY) ** 2;
    // 2 × (off/2)² + AB²/2 = (off² + AB²) / 2
    return res(n(off * off + AB2, 2));
  },
});
