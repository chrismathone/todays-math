/**
 * HC20202 A6 — A = {(x, y) ∣ px + qy ≤ k, x, y 는 자연수} 의 원소의 개수를 y 마다 나누어 센다(응용 서술형 · 묶음 O).
 *
 * 채점 줄 셋: y 의 범위(x ≥ 1 이므로 qy ≤ k − p) → y 마다 x 의 개수 → 합. 줄마다의 흔한 오류(y = 0 도 넣음 · x 를 0 부터
 * 셈 · 가장 큰 y 를 빠뜨림)는 끝까지 이어 가면 정답과 다른 개수가 되고(`audit`), x 마다 y 를 세는 다른 풀이는 같은
 * 개수다. 원소는 순서쌍이라 (x, y) 와 (y, x) 는 다른 원소다.
 *
 * 재검토 HC20202a(결정 11 · 붙임 1 106~115 · 108 …): x 마다 센 풀이와 순서쌍을 모두 나열한 풀이가 기준 1 · 2 · 3 에서 모두
 * 점수를 받는다. «가장 큰 y 를 빠뜨림»은 기준 1 의 끝 값 실수라 기준 1 로 옮기고, 기준 3 에는 더하는 실수(y 의 값의
 * 개수만 답함)를 적는다. 나누어떨어지는 분수는 정수로 쓰고, «따라서»를 잇달아 쓰지 않는다.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { LINEAR_INEQ } from "./pre";

/** [p, q, k] */
type A = [number, number, number];
export function countsA6(p: number, q: number, k: number) {
  const Y = Math.floor((k - p) / q);
  const ys = range(1, Y);
  const cs = ys.map((y) => Math.floor((k - q * y) / p));
  const total = cs.reduce((s, c) => s + c, 0);
  const X = Math.floor((k - q) / p);
  const perX = range(1, X).map((x) => Math.floor((k - p * x) / q));
  const byX = perX.reduce((s, c) => s + c, 0);
  return {
    Y,
    ys,
    cs,
    total,
    perX,
    byX,
    errors: {
      // y = 0 도 넣음: px ≤ k 인 자연수 x 가 더해진다
      yZero: total + Math.floor(k / p),
      // x 를 0 부터 셈: y 마다 하나씩 더
      xZero: total + Y,
      // 가장 큰 y 의 경우를 빠뜨림
      lastY: total - (cs.at(-1) ?? 0),
    },
    // 묶음 O 의 판단(x, y 는 자연수라 0 을 넣지 않는다)을 빼면 0 이상의 정수로 센 개수
    withZero: range(0, Math.floor(k / q))
      .map((y) => Math.floor((k - q * y) / p) + 1)
      .reduce((s, c) => s + c, 0),
  };
}

export const countOrderedPairs = spec<A>({
  key: "count-ordered-pairs",
  format: "서술형",
  difficulty: "응용",
  title: "부등식을 만족시키는 자연수의 순서쌍의 집합의 원소의 개수",
  ability: "reasoning",
  plan: "한 문자(y)의 범위를 먼저 정하고, 그 값마다 다른 문자(x)의 개수를 세어 더한다.",
  why: "x 가 1 이상이라는 것으로 y 의 범위를 정하고, y 마다 x 의 개수를 세어 더해야 한다. 경우를 나누는 판단이 두 번 든다.",
  concepts: [3],
  pre: [LINEAR_INEQ],
  bundle: "O",
  prompt:
    "집합 $A=\\{(x, y)\\mid @x+@y\\le @,\\ x, y\\text{는 자연수}\\}$에 대하여 $n(A)$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "p, q 는 2 ~ 5(서로 다름) · k 는 14 ~ 40",
    when: "y 의 값이 넷 이상 일곱 이하이고, 흔한 오류 셋의 개수가 서로 다르며 정답과 다르다.",
    branch: "y 의 값이 넷 또는 다섯 / 여섯 이상",
    load: "y 마다 x 의 개수 일곱 번 이하",
    each: () => {
      const out: A[] = [];
      for (let k = 14; k <= 40; k += 1)
        for (const [p, q] of [
          [2, 3],
          [3, 2],
          [2, 5],
          [5, 2],
          [3, 4],
          [4, 3],
          [3, 5],
          [5, 3],
          [4, 5],
          [5, 4],
        ] as const)
          out.push([p, q, k]);
      return out;
    },
    test: (p, q, k) => {
      const c = countsA6(p, q, k);
      const errs = Object.values(c.errors);
      return (
        (c.Y < 4 && "y 의 값이 적음") ||
        (c.Y > 7 && "y 의 값이 많음") ||
        ([p, q, k].includes(c.total) && "답이 발문에 있음") ||
        (new Set([...errs, c.total]).size !== 4 && "오류의 답이 겹친다") ||
        // 기준 3 의 흔한 오류(y 의 값의 개수만 답함)도 정답과 다르다
        ((c.Y === c.total || errs.includes(c.Y)) &&
          "y 의 개수가 다른 답과 같다") ||
        (p === q && "계수가 같음")
      );
    },
    count: 10,
    // x 와 y 를 맞바꾼 것(p, q 를 맞바꿈)은 같은 개수의 같은 문항
    twin: (p, q, k) => `${Math.min(p, q)},${Math.max(p, q)},${k}`,
    same: (p, q, k) => [`pairs:${Math.min(p, q)},${Math.max(p, q)},${k}`],
    drop: (p, q, k) => `$${countsA6(p, q, k).withZero}$`,
    audit: (p, q, k) => {
      const c = countsA6(p, q, k);
      // 이 감사가 순서쌍을 하나씩 대어 센다
      let n = 0;
      for (let x = 1; x <= k; x += 1)
        for (let y = 1; y <= k; y += 1) if (p * x + q * y <= k) n += 1;
      if (n !== c.total) return "하나씩 센 개수와 다르다";
      if (c.byX !== c.total) return "x 마다 센 개수(다른 풀이)가 다르다";
      return (
        Object.values(c.errors).includes(c.total) && "오류의 답이 정답과 같다"
      );
    },
  },
  make(p, q, k) {
    const c = countsA6(p, q, k);
    const per = c.ys
      .map(
        (y, i) => `$y=${y}$일 때 $${p}x\\le ${k - q * y}$에서 $${c.cs[i]}$개`,
      )
      .join(", ");
    // x 마다 센 다른 풀이(기준 2 · 3 의 허용)
    const perX = c.perX.map((n, i) => `$x=${i + 1}$일 때 $${n}$개`).join(", ");
    const sumX = `$${c.perX.join("+")}=${c.byX}$`;
    const bound =
      (k - p) % q === 0 ? `${(k - p) / q}` : `\\dfrac{${k - p}}{${q}}`;
    return {
      branch: c.Y <= 5 ? "y 의 값이 넷 또는 다섯" : "y 의 값이 여섯 이상",
      slots: [p, q, k],
      answer: `$${c.total}$`,
      steps: [
        "$y$의 값의 범위를 먼저 정하고, $y$의 값마다 $x$의 개수를 세어 더한다.",
        [
          `$${p}x+${q}y\\le ${k}$에서 $x\\ge 1$이므로 $${q}y\\le ${k - p}$, 곧 $y\\le ${bound}$이다. $y$는 자연수이므로 $y=${c.ys.join(", ")}$이다.`,
          "$y$의 범위를 구했으나 끝 값이 틀렸다.",
          `$x$의 범위를 먼저 정하고 $x$의 값마다 $y$의 개수를 세거나, 순서쌍을 빠짐없이 나열해도 된다(개수의 합은 $${c.byX}$로 같다).`,
          `$y=0$도 넣어 $${p}x\\le ${k}$인 $x$까지 세었거나(답 $${c.errors.yZero}$), 가장 큰 $y$인 $y=${c.Y}$의 경우를 빠뜨렸다(답 $${c.errors.lastY}$).`,
        ],
        [
          `${per}이다.`,
          "$y$의 값마다 $x$의 개수를 구했으나 하나가 틀렸다.",
          `$y$의 값마다 $x$의 가장 큰 값 $${c.cs.join(", ")}$을 표로 정리하여 세어도 된다. $x$의 값마다 $y$의 개수를 구해도 되고(${perX}), 순서쌍을 빠짐없이 나열해도 된다.`,
          `$x$를 $0$부터 세어 $y$의 값마다 하나씩 더 세었다(답 $${c.errors.xZero}$).`,
        ],
        [
          `순서쌍의 개수는 $${c.cs.join("+")}=${c.total}$이다.`,
          "$y$의 값마다의 개수는 맞으나 더한 값이 틀렸다.",
          `개수가 같은 것끼리 묶어 곱한 뒤 더해도 된다. $x$의 값마다 센 개수를 더하거나(${sumX}) 나열한 순서쌍의 수를 세어도 된다.`,
          `$y$의 값마다 $x$의 개수를 더하지 않고 $y$의 값의 개수만 답했다(답 $${c.Y}$).`,
        ],
        `따라서 $n(A)=${c.total}$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, q, k] = slots.map(int) as [number, number, number];
    need(p >= 2 && q >= 2 && k > p + q);
    const cs = range(1, k).map(
      (y) => range(1, k).filter((x) => p * x + q * y <= k).length,
    );
    const ys = cs.map((c, i) => [i + 1, c] as const).filter(([, c]) => c > 0);
    const total = ys.reduce((s, [, c]) => s + c, 0);
    need(ys.length >= 3);
    // 줄마다: y 의 끝 · y 마다 x 의 개수 · 합
    return res(
      total,
      [ys.at(-1)![0], k],
      ys.map(([, c]) => c),
      [total],
    );
  },
});
