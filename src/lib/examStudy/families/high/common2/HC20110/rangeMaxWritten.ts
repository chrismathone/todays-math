/**
 * 10-13 원이 되는 조건과 반지름의 최대(과정) (기본 · 서술형 · 그림 없음). 설계 §3 · 묶음 W.
 *
 * 판단 하나: 완전제곱식으로 r² 을 k 의 이차식으로 나타내고(r² = M − a(k−u)²), r² > 0 에서 원이 되는 정수 k 를 세고, 꼭짓점에서 r² 의 최댓값을 읽는다.
 * 중심이 (pk, −b)(p 는 2 · 3, b 는 상수)로 10-5(중심의 x좌표만 k) · 10-6(중심 (k, sk+m))과 식이 다르다(총괄 ⑤).
 * 묻는 것: 원이 되는 정수 k 의 개수 c, 반지름이 최대일 때의 k 의 값 a, 그때의 넓이 bπ 에 대하여 a+b+c.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① x 의 완전제곱식에서 더한 p²k² 을 빠뜨림 ② r² ≥ 0 으로 셈(경계가 정수일 때).
 * 검산은 인쇄된 식으로 완전제곱식의 두 변을 다시 세우고(`squared`), 정수 k 마다 r² 을 셈해 센다.
 */
import { n, need, put, res, val } from "../../check";
import { spec } from "../../spec";
import { ft, poly, scrub, squared } from "./kit";

const KEY = "circle-range-max-written";
/** 중심 (pk, −b) · r² = M − a(k−u)² */
type Args = [p: number, b: number, a: number, u: number, M: number];

function cText(...[p, b, a, u, M]: Args) {
  const t = poly([
    [-2 * p, "kx"],
    [2 * b, "y"],
    [p * p + a, "k^{2}"],
    [-2 * a * u, "k"],
    [a * u * u + b * b - M, ""],
  ]);
  return t.startsWith("-") ? t : `+${t}`;
}

/** r²(k) 가 양수인 정수 k 의 개수 · 가장 큰 r² 의 k 와 값 */
function scan(r2: (k: number) => number, strict = true) {
  let count = 0;
  let best: { k: number; v: number } | undefined;
  for (let k = -60; k <= 60; k++) {
    const v = r2(k);
    if (strict ? v > 0 : v >= 0) count++;
    if (!best || v > best.v) best = { k, v };
  }
  return { count, best: best! };
}

function solve(...a: Args) {
  const [p, , L, u, M] = a;
  const main = scan((k) => M - L * (k - u) ** 2);
  const answer = main.count + main.best.k + main.best.v;
  // ① 더한 p²k² 을 빠뜨림
  const s1 = scan((k) => M - L * (k - u) ** 2 - p * p * k * k);
  // ② r² ≥ 0
  const s2 = scan((k) => M - L * (k - u) ** 2, false);
  const t = Math.floor(Math.sqrt((M - 1e-9) / L));
  return {
    count: main.count,
    t,
    answer,
    slips: [
      s1.best.v > 0 ? s1.count + s1.best.k + s1.best.v : NaN,
      s2.count + main.best.k + main.best.v,
    ],
  };
}

/** 옛 판의 거름 — 정수 k 의 개수 · 더한 p²k² 을 빠뜨린 실수 */
function drawn(...a: Args): string | false {
  const [, b, , u] = a;
  if (!b || !u) return "b 또는 u 가 0";
  const s = solve(...a);
  if (s.t < 1) return "원이 되는 정수 k 가 하나뿐";
  if (s.slips[0] === s.answer) return "p²k² 을 빠뜨린 값이 정답과 같다";
  if (s.count > 9) return "정수 k 가 많음";
  return false;
}

/** 끝값 M/a 가 제곱수가 되게 M 을 가까운 a·s² 으로 맞춘다 — 반지름의 제곱이 0 이 되는 정수 k 가 있어야 «0 보다 크다»가 갈린다(fix-110a ②) */
const fitM = (L: number, M: number) => L * Math.round(Math.sqrt(M / L)) ** 2;

function bad(...a: Args): string | false {
  const [, , L, , M] = a;
  const f = drawn(...a);
  if (f) return f;
  if (fitM(L, M) !== M) return "반지름의 제곱이 0 이 되는 정수 k 가 없다";
  const s = solve(...a);
  if (s.slips[1] === s.answer) return "등호를 넣은 값이 정답과 같다";
  return false;
}

/**
 * 검토(fix-110a ②)대로 고친 여섯 조건으로 닫는다 — 37 · 38 · 40 · 41 은 검토의 상수항, 39 · 42 는 끝값이 정수가 되게 고른 것. 차시의 다른 유형을 고쳐도 다시 뽑히지 않게.
 */
const REVIEWED: Args[] = [
  [3, -3, 1, 2, 16],
  [3, 3, 2, 1, 18],
  [2, 2, 1, 3, 9],
  [2, 2, 2, -3, 18],
  [2, 2, 1, -1, 16],
  [2, 3, 2, 2, 18],
];

export const rangeMaxWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "원이 되는 조건과 반지름의 최대",
  ability: "reasoning",
  plan: "완전제곱식으로 반지름의 제곱을 k 의 이차식으로 나타내고, 그 값이 양수인 정수 k 를 센 뒤, 이차식을 다시 완전제곱식으로 바꾸어 최댓값을 읽는다.",
  why: "방정식이 원을 나타내려면 반지름의 제곱이 양수여야 한다 — 그 이차식의 꼭짓점에서 반지름이 가장 크다.",
  concepts: [2],
  pre: [],
  bundle: "W",
  prompt: `방정식 $x^{2}+y^{2}@=0$이 원을 나타내도록 하는 정수 $k$의 개수를 $c$, 이 원의 반지름의 길이가 최대일 때의 $k$의 값을 $a$, 그때의 원의 넓이를 $b\\pi$라 할 때, $a+b+c$의 값을 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "중심 (pk, −b): p 는 2 · 3, b 는 0 이 아닌 -3 ~ 3 · r² = M − a(k−u)²: a 는 1 · 2, u 는 0 이 아닌 -3 ~ 3, M 은 a·s² 꼴(끝값이 정수)",
    when: "원이 되는 정수 k 가 셋 이상 아홉 이하이고, 더한 p²k² 을 빠뜨린 값과 등호를 넣어 센 값이 정답과 다르다.",
    branch: "a = 1 / a = 2",
    load: "완전제곱식 두 번 · 이차부등식의 정수해",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (p, b, L, u, M) => [
      `h2f10:w13:${p}|${Math.abs(b)}|${L}|${Math.abs(u)}|${M}`,
    ],
    count: 6,
    audit(...a) {
      const got = byText(cText(...a));
      return got !== solve(...a).answer && "식을 다시 읽어 구한 값과 다르다";
    },
    // 묶음의 바탕(r² > 0)을 ≥ 로 셈한 값 — 같으면 더한 p²k² 을 빠뜨린 값
    drop: (...a) => {
      const s = solve(...a);
      const v = s.slips.find((x) => Number.isFinite(x) && x !== s.answer);
      return `$${ft(v ?? s.answer + 1)}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [p, b, L, u, M] = a;
    const s = solve(...a);
    const t = cText(...a);
    const xIn = poly([
      [1, "x"],
      [-p, "k"],
    ]);
    const yIn = poly([
      [1, "y"],
      [b, ""],
    ]);
    const rhs = poly([
      [-L, "k^{2}"],
      [2 * L * u, "k"],
      [M - L * u * u, ""],
    ]);
    const kIn = `k${u > 0 ? "-" : "+"}${Math.abs(u)}`;
    const vtx = `${M}-${L === 1 ? "" : L}(${kIn})^{2}`;
    const bound = L === 1 ? ft(M) : M % L ? `\\dfrac{${M}}{${L}}` : ft(M / L);
    const lo = u - s.t;
    const hi = u + s.t;
    return scrub({
      branch: L === 1 ? "a = 1" : "a = 2",
      slots: [t],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `완전제곱식으로 반지름의 길이의 제곱을 $k$의 식으로 나타내고, 그 값이 양수인 정수 $k$를 센 뒤 최댓값을 구한다.`,
        [
          `주어진 방정식을 완전제곱식으로 나타내면 $(${xIn})^{2}+(${yIn})^{2}=${rhs}$이다.`,
          `완전제곱식을 만들 때 더한 수를 우변에 더하지 않아 우변의 식이 틀렸다.`,
          `$x^{2}+y^{2}+Ax+By+C=0$에서 반지름의 길이의 제곱 $\\dfrac{A^{2}+B^{2}}{4}-C$를 써서 구해도 된다.`,
          `$x$의 완전제곱식에서 더한 $${p * p}k^{2}$을 빠뜨렸다.`,
          undefined,
          { evidence: "반지름의 길이의 제곱을 나타낸 $k$의 식" },
        ],
        [
          `원이 되려면 $${rhs}>0$, 곧 $(${kIn})^{2}<${bound}$이어야 하므로 정수 $k$는 $${ft(lo)}\\le k\\le ${ft(hi)}$인 $${ft(s.count)}$개이고 $c=${ft(s.count)}$이다.`,
          `부등식을 세웠으나 정수 $k$를 바르게 세지 못했다.`,
          `$k$에 정수를 차례로 넣어 우변이 양수인지 확인해도 된다. 그 밖의 정수에서는 우변이 양수가 아님을 밝혀야 한다.`,
          `반지름의 길이의 제곱이 $0$인 경우까지 원으로 보아 세었다.`,
          undefined,
          { evidence: "원이 되는 정수 $k$의 개수" },
        ],
        [
          `$${rhs}=${vtx}$이므로 $k=${ft(u)}$일 때 반지름의 길이의 제곱은 최댓값 $${M}$을 갖고, 그때의 넓이는 $${M}\\pi$이므로 $a=${ft(u)}$, $b=${M}$이다.`,
          `최대가 되는 $k$의 값이나 그때의 넓이 가운데 하나만 바르게 구했다.`,
          `반지름의 길이의 제곱을 $k$의 이차함수로 보고 그래프의 꼭짓점에서 최대가 됨을 써도 된다. 원이 되는 정수 $k$만 대입해 견준 답에는 이 기준의 부분 점수만 준다.`,
          `넓이 대신 반지름의 길이를 $b$로 놓았다.`,
          undefined,
          { evidence: "최대가 되는 $k$와 그때의 넓이" },
        ],
        `따라서 $a+b+c=${ft(u)}+${M}+${s.count}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([slot]) {
    const { lhs, rhs } = squared(String(slot));
    const at = (k: number) => {
      const r = val(put(rhs, "k", k));
      return Number(r.n) / Number(r.d);
    };
    const s = scan(at);
    need(s.best.v > 0, "원이 되는 k 가 없습니다.");
    return res(
      n(s.count + s.best.k + s.best.v),
      [lhs, rhs],
      [n(s.count)],
      [n(s.best.v)],
    );
  },
});

/** 인쇄된 식에서 다시 세운 r²(k) 로 c + a + b */
function byText(tail: string): number {
  const { rhs } = squared(tail);
  const s = scan((k) => {
    const r = val(put(rhs, "k", k));
    return Number(r.n) / Number(r.d);
  });
  return s.count + s.best.k + s.best.v;
}
