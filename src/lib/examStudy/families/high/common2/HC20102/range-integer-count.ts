/**
 * 2-5 범위에서 PA²+PB² 이 정수가 되는 t 의 개수 (심화중 · 단답형 · 그림 없음). 설계 §2 #29(★ HC10212).
 *
 * 묶음 K «범위와 축의 위치». 2-4 에 더해지는 판단: 값의 범위를 구한 뒤, 축이 범위 안이면 꼭짓점과 가까운 끝 사이의 값은
 * t 가 두 개(축의 양쪽), 가까운 끝에서 먼 끝 사이의 값은 t 가 하나임을 가려 센다. `drop` 은 값 하나에 t 하나로 센 개수이다.
 * 갈래: 축이 범위 안 / 축이 범위 밖 / 두 끝값이 같음. 축이 범위 밖인 갈래는 값마다 t 가 하나라서, 꼭짓점의 값부터 센 개수를
 * `drop` 으로 둔다(축의 위치를 견주지 않은 풀이).
 *
 * 같은 수: 2-4 의 열쇠를 함께 쓴다 — 2-4 가 고른 짜임은 고르지 않는다.
 */
import { E, eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, expandedSquare, ft, minus, pick, seg, wr } from "./kit";
import { keyOf } from "./range-max-min";

const KEY = "range-integer-count";
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  p: number,
  q: number,
];
const BRANCH = ["축이 범위 안", "축이 범위 밖", "두 끝값이 같음"];
const X = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const Y = [-4, -3, -2, -1, 1, 2, 3, 4];

function parts(...x: Args) {
  const [a1, a2, b1, b2, p, q] = x;
  const S = a1 + b1;
  const C = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
  const f = (t: number) => 2 * t * t - 2 * S * t + C;
  const h = S / 2;
  const K = C - (S * S) / 2;
  const inside = h > p && h < q;
  const [fp, fq] = [f(p), f(q)];
  const far = Math.abs(p - h) >= Math.abs(q - h) ? p : q;
  const near = far === p ? q : p;
  const [N, M] = [f(near), f(far)];
  const m = inside ? K : Math.min(fp, fq);
  const branch = !inside ? 1 : fp === fq ? 2 : 0;
  // 정수의 개수: lo < v ≤ hi
  const between = (lo: number, hi: number) => Math.floor(hi) - Math.floor(lo);
  const answer = inside
    ? (Number.isInteger(K) ? 1 : 0) + 2 * between(K, N) + (M - N)
    : M - m + 1;
  // 축을 견주지 않은 셈: 안이면 정수인 값마다 t 하나, 밖이면 꼭짓점이 범위 안이라 보고 값마다 t 둘(최솟값만 하나)
  const once = inside ? M - Math.ceil(K) + 1 : 2 * (M - m) + 1;
  return {
    S,
    C,
    f,
    h,
    K,
    inside,
    near,
    far,
    N,
    M,
    m,
    branch,
    answer,
    once,
    fp,
    fq,
  };
}

function bad(...x: Args): string | false {
  const [a1, a2, b1, b2, p, q] = x;
  const c = parts(...x);
  if (a1 === b1 && a2 === b2) return "두 점이 같다";
  if (q - p < 2 || q - p > 4) return "범위의 폭";
  if (c.h === p || c.h === q) return "축이 범위의 끝이다";
  if (p === 0 || q === 0) return "범위의 끝이 0 이다";
  if (c.M - c.m > 24) return "값의 범위가 넓다";
  if (c.answer > 40) return "개수가 많다";
  if (c.inside && c.N - c.K < 1) return "두 개씩인 값이 없다";
  if (c.branch === 0 && c.M - c.N < 1) return "한 개씩인 값이 없다";
  if (!c.inside && c.h > p - 1 && c.h < q + 1)
    return "축이 범위의 끝에 너무 가깝다";
  // 틀린 셈: 축을 견주지 않음 · 두 끝을 빼고 셈
  const wrong = [c.once, c.answer - (c.inside ? 1 : 2)];
  if (wrong.includes(c.answer)) return "틀린 풀이의 개수가 정답과 같다";
  return false;
}

export const rangeIntegerCount = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "범위 안의 점에 대한 거리의 제곱의 합이 정수가 되는 점의 개수",
  ability: "reasoning",
  plan: "PA²+PB² 을 t 의 이차식으로 정리하여 범위에서의 값의 범위를 구하고, 축의 양쪽에서 같은 값을 갖는 t 가 두 개인 구간과 하나인 구간을 나누어 정수인 값마다 t 의 개수를 센다.",
  why: "값의 범위를 구하는 것에 더해, 축이 범위 안이면 꼭짓점과 가까운 끝 사이의 값은 t 가 두 개라는 것을 가려 세어야 한다.",
  concepts: [1],
  pre: ["h1-02-12-c1"],
  bundle: "범위와 축의 위치",
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}(t, 0)$에 대하여 $@\\le t\\le @$일 때, $${seg("PA")}^2+${seg("PB")}^2$의 값이 정수가 되도록 하는 실수 $t$의 개수를 구하시오.`,
  args: [],
  more: {
    domain:
      "두 점의 x좌표는 -4 ~ 4, y좌표는 0 이 아닌 -4 ~ 4 의 정수, 범위의 두 끝은 0 이 아닌 정수이고 폭은 2 ~ 4",
    when: "축이 범위의 끝이 아니고, 축이 범위 안이면 t 가 두 개인 값이 있으며, 값의 폭은 24 이하, 개수는 40 이하이다. 값 하나에 t 하나로 센 개수와 정답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "개수 40 이하",
    each: () => {
      const out: Args[] = [];
      for (const a1 of X)
        for (const a2 of Y)
          for (const b1 of X)
            for (const b2 of Y)
              for (let p = -4; p <= 4; p++)
                for (let q = p + 2; q <= p + 4; q++) {
                  const x: Args = [a1, a2, b1, b2, p, q];
                  if (!bad(...x)) out.push(x);
                }
      return pick(out, KEY);
    },
    test: (...x) => bad(...x),
    twin: (...x) => [keyOf(...x), `ric-ans:${parts(...x).answer}`],
    same: (...x) => [keyOf(...x)],
    count: 9,
    drop: (...x) => `$${parts(...x).once}$`,
    audit: (...x) => {
      const [, , , , p, q] = x;
      const c = parts(...x);
      // 다른 길: 정수 v 마다 f(t) = v 의 근을 근의 공식으로 구해 범위 안의 것을 센다
      let count = 0;
      for (let v = Math.ceil(c.K) - 1; v <= c.M + 1; v++) {
        const disc = c.S * c.S - 2 * (c.C - v);
        if (disc < 0) continue;
        const roots =
          disc === 0
            ? [c.h]
            : [c.h - Math.sqrt(disc) / 2, c.h + Math.sqrt(disc) / 2];
        count += roots.filter((t) => t >= p - 1e-9 && t <= q + 1e-9).length;
      }
      return count === c.answer ? false : `근으로 센 개수 ${count} 가 다르다`;
    },
  },
  make(...x) {
    const [a1, a2, b1, b2, p, q] = x;
    const c = parts(...x);
    const sum2 = `${seg("PA")}^2+${seg("PB")}^2`;
    const h = ft(c.h);
    const range = `${p}\\le t\\le ${q}`;
    const two = c.N - Math.ceil(c.K) + (Number.isInteger(c.K) ? 0 : 1);
    const sumText = [
      ...(Number.isInteger(c.K) ? ["1"] : []),
      `2\\times ${two}`,
      ...(c.branch === 2 ? [] : [`${c.M - c.N}`]),
    ].join("+");
    const count =
      c.branch === 1
        ? [
            `축 $t=${h}$가 범위 $${range}$ 밖에 있으므로 이 범위에서 값은 한쪽으로만 변하고, $${c.m}$ 이상 $${c.M}$ 이하의 값을 한 번씩 갖는다.`,
            `정수인 값은 $${c.M}-${c.m}+1=${c.answer}$개이고 값마다 $t$가 하나씩이므로 $t$의 개수는 $${c.answer}$이다.`,
          ]
        : [
            `축 $t=${h}$가 범위 $${range}$ 안에 있으므로 최솟값은 $${ft(c.K)}$이고, ${c.branch === 2 ? `두 끝값은 모두 $${c.N}$이다.` : `가까운 끝 $t=${c.near}$에서 $${c.N}$, 먼 끝 $t=${c.far}$에서 최댓값 $${c.M}$이다.`}`,
            `${Number.isInteger(c.K) ? `값이 $${c.K}$일 때 $t$는 하나이다. ` : ""}$${ft(c.K)}$보다 크고 $${c.N}$ 이하인 정수 $${two}$개는 축의 양쪽에서 $t$가 두 개씩${c.branch === 2 ? "이다." : `이고, $${c.N}$보다 크고 $${c.M}$ 이하인 정수 $${c.M - c.N}$개는 $t$가 하나씩이다.`}`,
            `따라서 $t$의 개수는 $${sumText}=${c.answer}$이다.`,
          ];
    return {
      branch: BRANCH[c.branch]!,
      slots: [a1, a2, b1, b2, p, q],
      answer: `$${c.answer}$`,
      steps: [
        `$${seg("PA")}^2=(${minus("t", a1)})^2+${a2 * a2}$, $${seg("PB")}^2=(${minus("t", b1)})^2+${b2 * b2}$이므로 $${sum2}=${expandedSquare("t", 2, -2 * c.S, c.C, c.h, c.K)}$이다.`,
        ...count,
      ],
    };
  },
  check(slots) {
    const [a1, a2, b1, b2, p, q] = slots.map(int);
    need(p < q, "범위가 거꾸로입니다.");
    // 다른 길: u = 2t−(a1+b1) 로 놓으면 2(PA²+PB²) = u² + D (D = (a2+b2)² + AB²) 이다. 정수 v 마다 u² = 2v−D 의
    // 두 근 ±√(2v−D) 가운데 [2p−S, 2q−S] 안의 것을 센다.
    const S = a1 + b1;
    const D = (a2 + b2) ** 2 + (a1 - b1) ** 2 + (a2 - b2) ** 2;
    const [lo, hi] = [2 * p - S, 2 * q - S];
    const top = Math.max(lo * lo, hi * hi);
    let count = 0;
    for (let v = 0; 2 * v - D <= top; v++) {
      const w = 2 * v - D;
      if (w < 0) continue;
      const r = Math.sqrt(w);
      count += (w === 0 ? [0] : [r, -r]).filter(
        (u) => u >= lo - 1e-9 && u <= hi + 1e-9,
      ).length;
    }
    const low =
      lo <= 0 && hi >= 0 ? D / 2 : Math.min(lo * lo, hi * hi) / 2 + D / 2;
    return res(
      count,
      [E(`2t^2-${wr(2 * S)}t+${a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2}`)],
      [n(low * 2, 2)],
    );
  },
});
